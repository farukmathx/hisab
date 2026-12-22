/* html`...` : a small JSX-like template tag for React, so the app needs no build step.
   <div class="a" onClick=${f}>text ${value}</div>   <${Comp} x=${1} />   <${Comp}>...<//>
   Void tags need the slash (<input />). Static text and label/title/placeholder/hint text pass through H.tr(),
   so adding a Bangla dictionary (H.dict = {'Save': '...'}) translates the app without touching the pages. */
{
const cache = new Map(), T = /<!--[\s\S]*?-->|<(\/?)(\x01\d+\x02|[\w-]*)((?:"[^"]*"|'[^']*'|[^>"'])*?)(\/?)>/g,
  A = /\.\.\.\x01(\d+)\x02|([\w:-]+)(?:=(?:"([^"]*)"|\x01(\d+)\x02))?/g, TRP = ['label', 'title', 'placeholder', 'hint', 'aria-label', 'sub', 'text'];
const parts = s => s.split(/\x01(\d+)\x02/).map((x, i) => i % 2 ? { v: +x } : x).filter(x => x !== '');
function parse(src) {
  const root = { c: [] }, stack = [root]; let at = 0, m; T.lastIndex = 0;
  const text = s => { s = s.replace(/^\s*\n\s*|\s*\n\s*$/g, '').replace(/\s*\n\s*/g, ' '); if (s) { const p = parts(s), c = stack[stack.length - 1].c; if (p.some(x => typeof x === 'string')) { const v = []; c.push({ tx: s.replace(/\x01(\d+)\x02/g, (_, i) => `{${v.push(+i) - 1}}`), p, v }); } else c.push(...p); } };
  while ((m = T.exec(src))) {
    text(src.slice(at, m.index)); at = T.lastIndex; if (m[0].startsWith('<!--')) continue;
    const [, close, tag, attrs, self] = m;
    if (close || (!tag && self)) { const n = stack.pop(); if (!stack.length || (tag && tag !== n.tag)) throw Error('html: </' + tag + '> closes <' + (n && n.tag) + '> in ' + src.slice(Math.max(0, m.index - 120), m.index + 20)); continue; }
    const n = { tag, p: [], c: [] }; let a; A.lastIndex = 0;
    while ((a = A.exec(attrs))) n.p.push(a[1] ? { s: +a[1] } : { k: a[2] === 'class' ? 'className' : a[2] === 'for' ? 'htmlFor' : a[2], v: a[4] != null ? { v: +a[4] } : a[3] != null ? parts(a[3]) : true });
    stack[stack.length - 1].c.push(n); if (!self) stack.push(n);
  }
  text(src.slice(at)); if (stack.length > 1) throw Error('html: <' + stack[stack.length - 1].tag + '> not closed: ' + src.slice(0, 160));
  return root.c;
}
const run = (n, V) => {
  if (n.tx != null) {
    if (!H.dict) return n.p.length === 1 ? n.p[0] : React.createElement(React.Fragment, null, ...n.p.map(x => typeof x === 'string' ? x : V[x.v]));
    const k = n.tx.trim(), m = H.dict[k], s = m == null ? n.tx : n.tx.replace(k, () => m); if (!n.v.length) return s;
    return React.createElement(React.Fragment, null, ...s.split(/\{(\d+)\}/).map((x, i) => i % 2 ? H.tv(V[n.v[x]]) : x));
  }
  if (n.tag == null && 'v' in n) return H.tv(V[n.v]);
  const p = {}; let x;
  for (const a of n.p) if ('s' in a) Object.assign(p, V[a.s]); else { x = a.v; const T = TRP.includes(a.k); x = x === true ? true : Array.isArray(x) ? (x.length === 1 && typeof x[0] === 'string' ? (T ? H.tr(x[0]) : x[0]) : x.map(y => typeof y === 'string' ? y : V[y.v] === false || V[y.v] == null ? '' : V[y.v]).join('')) : T ? H.tv(V[x.v]) : V[x.v]; p[a.k] = x; }
  const t = n.tag[0] === '\x01' ? V[+n.tag.slice(1, -1)] : n.tag;
  return React.createElement(t, p, ...n.c.map(c => run(c, V)));
};
H.parseHtml = parse;
globalThis.html = (s, ...V) => {
  let t = cache.get(s); if (!t) cache.set(s, t = parse(s.reduce((a, b, i) => a + (i ? '\x01' + (i - 1) + '\x02' : '') + b, '')));
  return t.length === 1 ? run(t[0], V) : React.createElement(React.Fragment, null, ...t.map(n => run(n, V)));
};
}
