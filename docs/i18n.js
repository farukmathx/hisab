/* Language. H.dict = null shows English; H.dict = H.BN shows Bangla. Keys are the English text itself,
   with {0}, {1} for values, so a missing key simply stays in English. say`...` translates text built in code. */
globalThis.H = globalThis.H || {};
{
const D = '০১২৩৪৫৬৭৮৯';
H.dict = null;
H.dg = s => H.dict ? String(s).replace(/\d/g, c => D[c]) : String(s);
const find = s => { const k = s.trim().replace(/^· /, ''), v = H.dict[k]; return v == null ? null : s.replace(k, () => v); };
H.tr = s => {
  if (!H.dict || typeof s !== 'string' || !/[A-Za-z]{2}/.test(s)) return s; const v = find(s); if (v != null) return v;
  if (s.includes(' · ')) return s.split(' · ').map(H.tr).join(' · ');
  for (const [r, to] of H.BN_RULES) { const m = r.exec(s); if (m) return to.replace('$1', () => H.tr(m[1])); }
  return s;
};
H.tv = v => typeof v === 'string' ? H.tr(v) : typeof v === 'number' ? H.dg(v) : v;
H.setLang = l => { H.lang = l; H.dict = l === 'bn' ? H.BN || null : null; };
H.inEnglish = f => { const d = H.dict; H.dict = null; try { return f(); } finally { H.dict = d; } };
globalThis.say = (s, ...v) => { const k = s.reduce((a, b, i) => a + (i ? `{${i - 1}}` : '') + b, ''), m = H.dict && find(k); return (m != null ? m : k).replace(/\{(\d+)\}/g, (_, i) => v[i] == null || v[i] === false ? '' : H.tv(v[i])); };
}
