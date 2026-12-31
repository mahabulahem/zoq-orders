// توزيع المسلَّم على بنود الطلبية. الملف نفسه يعمل في الخادم وفي المتصفح.
export const r2 = x => Math.round((Number(x) || 0) * 100) / 100;
export const catKey = (item, size) => String(item ?? '').trim() + '␟' + String(size ?? '').trim();
const base = x => catKey(x.item, x.size) + '␟' + (x.color || '');
const full = x => base(x) + '␟' + String(x.clause || '').trim() + '␟' + String(x.ref || '').trim();

// ١) المسلَّم يذهب أولاً للبند الذي له رقم البند ورقم الطلبية نفسهما
// ٢) الباقي على البنود من الصنف والقياس واللون نفسه، كل بند لحدّ كميته
// ٣) الزائد يُحسب على آخر بند من الصنف نفسه  ٤) ما ليس له بند يرجع في extras
export function alloc(lines, deliv) {
  const left = {}, baseOf = {}, rest = {}, first = {}, last = {};
  for (const d of deliv) {
    const f = full(d), b = base(d);
    left[f] = (left[f] || 0) + (+d.qty || 0); baseOf[f] = b; first[b] ||= d;
  }
  const got = lines.map((l, i) => {
    const f = full(l), t = Math.max(0, Math.min(+l.qty || 0, left[f] || 0));
    if (left[f]) left[f] -= t;
    last[base(l)] = i;
    return t;
  });
  for (const f in left) if (left[f] > 0) rest[baseOf[f]] = (rest[baseOf[f]] || 0) + left[f];
  lines.forEach((l, i) => {
    const b = base(l), t = Math.max(0, Math.min((+l.qty || 0) - got[i], rest[b] || 0));
    got[i] += t; if (rest[b]) rest[b] -= t;
  });
  const extras = [];
  for (const b in rest) {
    if (!(rest[b] > 0.0001)) continue;
    if (last[b] !== undefined) got[last[b]] += rest[b]; else extras.push({ src: first[b], qty: r2(rest[b]) });
  }
  return { got: got.map(r2), extras };
}

export function remainOf(lines, deliv) {
  const { got } = alloc(lines, deliv);
  return lines.map((l, i) => ({ ...l, ordered: +l.qty || 0, delivered: got[i], remain: Math.max(0, r2(l.qty - got[i])) }));
}
