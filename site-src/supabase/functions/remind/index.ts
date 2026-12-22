// Sends the day's reminder text to each person's phones. Called hourly by the database, or by a signed-in person for a test.
import { createClient } from "npm:@supabase/supabase-js@2";
import webpush from "npm:web-push@3.6.7";
const key = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS") || "{}").default;
const db = createClient(Deno.env.get("SUPABASE_URL")!, key, { auth: { persistSession: false } });
const cors = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, apikey, content-type" };
const out = (b: unknown, status = 200) => new Response(JSON.stringify(b), { status, headers: { ...cors, "Content-Type": "application/json" } });
Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  let { data: c } = await db.rpc("push_secrets");
  const cron = !!c?.cron && req.headers.get("x-cron") === c.cron;
  let list: { user_id: string; body: string }[] = [];
  if (!cron) {
    const { data } = await db.auth.getUser((req.headers.get("authorization") || "").replace("Bearer ", ""));
    if (!data?.user) return out({ error: "not allowed" }, 401);
    const b = await req.json().catch(() => ({}));
    list = [{ user_id: data.user.id, body: String(b.body || "HISAB").slice(0, 300) }];
  }
  if (!c.vapid_public) { const k = webpush.generateVAPIDKeys(); await db.rpc("set_vapid", { pub: k.publicKey, priv: k.privateKey }); c = (await db.rpc("push_secrets")).data; }
  if (cron) list = (await db.rpc("push_due")).data || [];
  webpush.setVapidDetails("https://github.com/farukmathx", c.vapid_public, c.vapid_private);
  let sent = 0;
  for (const n of list) {
    const { data: subs } = await db.from("push_subs").select("*").eq("user_id", n.user_id);
    for (const s of subs || []) try { await webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, JSON.stringify({ title: "HISAB", body: n.body }), { TTL: 43200 }); sent++; }
    catch (e) { if ([404, 410].includes((e as { statusCode?: number }).statusCode || 0)) await db.from("push_subs").delete().eq("endpoint", s.endpoint); }
  }
  return out({ sent });
});
