// مسودة الطلبية قيد الكتابة. واحدة للوضعين السهل والمتطور، وتبقى محفوظة على الجهاز إذا أُغلق البرنامج
import { mem, today, toNum, uniq, sum } from './util.js';
import { st, isCust, isMgr, order, linesOf, custPhone, sizes, def, pickSize, S } from './state.js';
import { call, post, toast, shine } from './app.js';
import { pics, setPics } from './photo.js';

export let D = null;
const blank = () => ({ id: '', cust: isCust() ? st.me.cust || st.me.name : '', phone: '', date: today(), note: '', rejects: '', lines: [], dirty: false });
export const line = () => ({ grp: '', item: '', size: '', color: '', qty: '', weight: '', price: '', clause: '', ref: '', note: '' });
export const touch = () => { D.dirty = true; if (!D.id) mem.set('draft', D); };
export function start(cust = '') { setPics([]); D = blank(); if (cust) { D.cust = cust; D.phone = custPhone(cust); } mem.set('draft', null); return D; }
export function resume() { if (D && !D.id) return D; D = mem.get('draft') || blank(); return D; }
export function open(id) {
  if (D?.id === id) return D; const o = order(id);
  return D = { id, cust: o.cust, phone: o.phone, date: o.date, note: o.note, rejects: +o.rejects || '', status: o.status, lines: linesOf(id).map(l => ({ ...l })), dirty: false };
}
// نسخ طلبية سابقة بأسعار اليوم
export function copy(id) {
  const o = order(id); start(isCust() ? '' : o.cust);
  D.lines = linesOf(id).filter(l => sizes(l.item).length).map(l => { const x = { ...line(), grp: l.grp, item: l.item, size: l.size, color: l.color, qty: +l.qty, clause: l.clause, weight: l.weight, price: l.price }; return def(l.item, l.size) ? pickSize(x, l.size) : x; });
  touch(); return D;
}
export const drop = () => { const own = D && !D.id || D?.pics; if (!D?.id) mem.set('draft', null); D = null; if (own) setPics([]); }; // تعديل طلبية لا يمسح مسودة أخرى لم تُرسل
export const filled = () => D.lines.filter(l => l.item || l.size || toNum(l.qty));
export const total = () => ({ qty: sum(D.lines, l => toNum(l.qty)), kg: sum(D.lines, l => toNum(l.qty) * toNum(l.weight)) / 1000, sum: sum(D.lines, l => toNum(l.qty) * toNum(l.price)) - toNum(D.rejects) });
export const refs = () => uniq(D.lines.map(l => l.ref).filter(Boolean));

export async function save(send) {
  const L = filled(); let bad = !D.cust.trim() ? 'اسم الزبون مطلوب' : !L.length ? 'أضف بنداً واحداً على الأقل' : '';
  D.lines.forEach((l, i) => { if (!bad && L.includes(l)) bad = !l.item || !l.size ? `البند ${i + 1}: اختر الصنف والقياس` : !(toNum(l.qty) > 0) ? `البند ${i + 1}: اكتب الكمية` : ''; });
  if (bad) { toast(bad, true); return null; }
  const lines = L.map(({ k, k2, ...l }) => ({ ...l, qty: toNum(l.qty), ...(isMgr() && { weight: toNum(l.weight), price: toNum(l.price) }) }));
  if (!D.id && !D.key) { D.key = [...crypto.getRandomValues(new Uint8Array(6))].map(b => b.toString(16).padStart(2, '0')).join(''); mem.set('draft', D); }
  const r = await post('ordSave', [ { id: D.id, key: D.key, cust: D.cust.trim(), phone: D.phone, date: D.date, note: D.note, rejects: toNum(D.rejects), ...(send && { status: S.req }) }, lines], D.pics && pics.length ? { pics } : {});
  if (!r) return null; const { learn, cust } = D; drop(); shine(r.v.id);
  // آخر ما استقرّ عليه كل بند هو ما يُحفظ للقراءة التالية
  if (learn) { const map = {}; for (const l of L) for (const k of [l.k, l.k2]) if (k) map[k] = { item: l.item, size: l.size }; await call('scanLearn', cust.trim(), { ...learn, map, ord: r.v.id }); }
  return r.v.id;
}
