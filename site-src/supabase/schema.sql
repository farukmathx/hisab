-- HISAB: one row per small group of records, readable and writable only by its owner.
create table public.shards (user_id uuid not null default auth.uid() references auth.users(id) on delete cascade, id text not null check (id ~ '^[a-z0-9-]{2,40}$'), data jsonb not null default '{}', updated_at timestamptz not null default clock_timestamp(), primary key (user_id, id));
create table public.push_subs (endpoint text primary key check (endpoint like 'https://%' and length(endpoint) < 1000), user_id uuid not null references auth.users(id) on delete cascade, p256dh text not null, auth text not null, created_at timestamptz not null default now());
create table public.push_plan (user_id uuid primary key references auth.users(id) on delete cascade, hour int not null default 20 check (hour between 0 and 23), days jsonb not null default '{}', last_entry bigint not null default 0, nudge text not null default '', sent_on date);
create index push_subs_user on public.push_subs(user_id);
create index shards_time on public.shards(user_id, updated_at);
alter table public.shards enable row level security; alter table public.push_subs enable row level security; alter table public.push_plan enable row level security;
create policy own_read on public.shards for select to authenticated using ((select auth.uid()) = user_id);
create policy own_insert on public.shards for insert to authenticated with check ((select auth.uid()) = user_id);
create policy own_update on public.shards for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy own_read on public.push_subs for select to authenticated using ((select auth.uid()) = user_id);
create policy own_delete on public.push_subs for delete to authenticated using ((select auth.uid()) = user_id);
create policy own_all on public.push_plan for all to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
revoke all on public.shards, public.push_subs, public.push_plan from anon;
grant select, insert, update on public.shards to authenticated; grant select, delete on public.push_subs to authenticated; grant select, insert, update on public.push_plan to authenticated; grant select, delete on public.push_subs to service_role;

-- merge only the changed records, in one step; a null removes a record
create function public.merge_shard(p_id text, p_items jsonb) returns void language plpgsql security invoker set search_path = '' as $$
declare gone text[] := array(select key from jsonb_each(p_items) where value = 'null'::jsonb); begin
  if jsonb_typeof(p_items) <> 'object' or pg_column_size(p_items) > 2000000 then raise exception 'bad items'; end if;
  insert into public.shards as s (user_id, id, data) values (auth.uid(), p_id, p_items - gone)
  on conflict (user_id, id) do update set data = (s.data || p_items) - gone, updated_at = clock_timestamp(); end $$;

-- server settings that no visitor can read
create schema if not exists private; revoke all on schema private from public, anon, authenticated;
create table private.config (k text primary key, v text not null); alter table private.config enable row level security;
insert into private.config values ('cron', encode(extensions.gen_random_bytes(24), 'hex'));
create function public.push_key() returns text language sql stable security definer set search_path = '' as $$ select v from private.config where k = 'vapid_public' $$;
create function public.save_push(p_endpoint text, p_p256dh text, p_auth text) returns void language plpgsql security definer set search_path = '' as $$ begin
  if auth.uid() is null then raise exception 'sign in'; end if;
  insert into public.push_subs(endpoint, user_id, p256dh, auth) values (p_endpoint, auth.uid(), p_p256dh, p_auth) on conflict (endpoint) do update set user_id = auth.uid(), p256dh = excluded.p256dh, auth = excluded.auth; end $$;
create function public.save_plan(p_hour int, p_days jsonb, p_last bigint, p_nudge text) returns void language sql security invoker set search_path = '' as $$
  insert into public.push_plan(user_id, hour, days, last_entry, nudge) values (auth.uid(), p_hour, p_days, p_last, left(p_nudge, 300)) on conflict (user_id) do update set hour = excluded.hour, days = excluded.days, last_entry = excluded.last_entry, nudge = excluded.nudge $$;

-- used only by the sending function
create function public.push_secrets() returns jsonb language sql stable security definer set search_path = '' as $$ select coalesce(jsonb_object_agg(k, v), '{}') from private.config $$;
create function public.set_vapid(pub text, priv text) returns void language sql security definer set search_path = '' as $$ insert into private.config values ('vapid_public', pub), ('vapid_private', priv) on conflict do nothing $$;
create function public.push_due() returns table(user_id uuid, body text) language sql security definer set search_path = '' as $$
  with n as (select (now() at time zone 'Asia/Dhaka') t), d as (
    update public.push_plan p set sent_on = n.t::date from n where p.hour = extract(hour from n.t) and p.sent_on is distinct from n.t::date
    returning p.user_id, nullif(concat_ws(E'\n', p.days ->> to_char(n.t, 'YYYY-MM-DD'), case when p.nudge <> '' and to_timestamp(p.last_entry / 1000.0) at time zone 'Asia/Dhaka' < date_trunc('day', n.t) then p.nudge end), '') body)
  select d.user_id, d.body from d where d.body is not null $$;
revoke execute on all functions in schema public from public, anon;
grant execute on function public.merge_shard, public.push_key, public.save_push, public.save_plan to authenticated;
revoke execute on function public.push_secrets, public.set_vapid, public.push_due from authenticated;
grant execute on function public.push_secrets, public.set_vapid, public.push_due to service_role;
