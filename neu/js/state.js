// بيانات الخادم والأسئلة عنها. لا رسم هنا ولا شبكة
import { remainOf } from './alloc.js';
import { sum, uniq, mem } from './util.js';

export let st = null;
export const setState = s => { st = s; };

// فاتورة الطلبية حُذفت من دفتر معمل ذوق بعد تصديرها
export const lost = o => o.status === S.post && !!o.invId && isMgr() && !st.inv.includes(o.invId);
export const S = { draft: 'مسودة', req: 'تم الطلب', prod: 'بالإنتاج', deliv: 'مسلّمة', rev: 'مراجَعة', exp: 'مصدّرة', post: 'مثبّتة' };
export const KIND = { [S.draft]: 'draft', [S.req]: 'req', [S.prod]: 'prod', [S.deliv]: 'deliv', [S.rev]: 'rev', [S.exp]: 'exp', [S.post]: 'post' };
export const PERMS = { view: ['اطّلاع فقط', []], add: ['إدخال فقط', ['add']], edit: ['إدخال وتعديل', ['add', 'edit']], export: ['مع المراجعة والمالية', ['add', 'edit', 'export']], full: ['إدارة كاملة', ['add', 'edit', 'export', 'delete', 'admin']] };

export const isMgr = () => st.me.owner || st.me.role === 'مدير';
export const isProd = () => !isMgr() && st.me.role === 'إنتاج';
export const isCust = () => !isMgr() && st.me.role === 'زبون';
export const can = c => PERMS[st.me.perm][1].includes(c);
export const easy = () => mem.get('mode') === 'easy';

export const order = id => st.orders.find(o => o.id === id);
export const linesOf = id => st.lines[id] || [];
export const delivOf = id => st.deliv[id] || [];
export const remain = id => remainOf(linesOf(id), delivOf(id));
export const qtyOf = id => sum(linesOf(id), l => l.qty);
export const net = o => (+o.total || 0) - (+o.rejects || 0);
export const editable = o => !o ? can('add') : can('edit') && o.status !== S.post && (isMgr() || [S.draft, S.req].includes(o.status));
// الإنتاج يحذف حتى التسليم، والمدير في كل المراحل
export const canDel = o => isMgr() ? can('delete') : can('edit') && (isProd() ? [S.draft, S.req, S.prod, S.deliv] : [S.draft, S.req]).includes(o.status);
export function batches(id) {
  const by = {}; for (const d of delivOf(id)) { const b = by[d.batch] ||= { batch: d.batch, date: d.date, qty: 0, total: 0, lines: [] }; b.qty += +d.qty; b.total += +d.total; b.lines.push(d); }
  return Object.values(by).sort((a, b) => a.batch - b.batch);
}

// الخطوة التالية للطلبية: [الحالة، نص الزر]، أو null
export function nextStep(o) {
  if (o.status === S.draft && can('add') && !isProd()) return ['send', 'إرسال الطلبية'];
  if (isCust()) return null;
  if (o.status === S.req && can('edit')) return ['start', 'ابدأ الإنتاج'];
  if (o.status === S.prod && can('add')) return ['deliver', 'تسجيل تسليم'];
  if (isMgr() && can('export')) { if (o.status === S.deliv) return ['review', 'تمت المراجعة']; if (o.status === S.rev) return ['export', 'تصدير إلى معمل ذوق']; }
  return null;
}

// ——— الأصناف ———
export const items = (grp, cust) => uniq(st.cat.filter(c => c.active && (!grp || c.grp === grp) && (cust === undefined || !c.cust || c.cust === cust)).map(c => c.item));
export const groups = cust => uniq(st.cat.filter(c => c.active && (cust === undefined || !c.cust || c.cust === cust)).map(c => c.grp).filter(Boolean));
export const sizes = item => uniq(st.cat.filter(c => c.item === item).map(c => c.size));
export const def = (item, size) => st.cat.find(c => c.item === item && c.size === size);
export const grpOf = item => st.cat.find(c => c.item === item)?.grp || '';
export const colors = (item, size) => { const d = def(item, size); return d?.color ? [d.color] : ['أبيض', 'ملون']; };
export function pickSize(l, size) { // الوزن والسعر واللون من اللائحة
  const d = def(l.item, size), c = colors(l.item, size); l.size = size;
  if (d) { l.weight = d.weight; l.price = d.price; }
  if (!c.includes(l.color)) l.color = c.length === 1 ? c[0] : ''; return l;
}

// ——— الزبائن ———
export const cust = c => st.custs.find(x => x.name === c);
export const custNames = all => st.custs.filter(c => all || !c.hidden).map(c => c.name).sort((a, b) => a.localeCompare(b, 'ar'));
export const custPhone = c => cust(c)?.phone || st.users.find(u => u.cust === c && u.phone)?.phone || st.orders.find(o => o.cust === c && o.phone)?.phone || '';
export function custStats(c) {
  const O = st.orders.filter(o => o.cust === c), P = st.payments.filter(p => p.cust === c), t = sum(O, o => o.total), rej = sum(O, o => o.rejects), paid = sum(P, p => p.amount);
  return { orders: O, pays: P.slice().sort((a, b) => a.date < b.date ? 1 : -1), rejects: rej, net: t - rej, paid, balance: Math.round((t - rej - paid) * 100) / 100, last: O[0]?.date || '' };
}
// ما يطلبه الزبون عادة، والأكثر تكراراً أولاً، مع آخر كمية
export function usual(cust) {
  const by = new Map();
  for (const o of st.orders) if (o.cust === cust) for (const l of linesOf(o.id)) { const k = l.item, x = by.get(k) || by.set(k, { item: k, n: 0 }).get(k); x.n++; }
  return [...by.values()].filter(x => sizes(x.item).length).sort((a, b) => b.n - a.n).map(x => x.item);
}
export const lastQty = (cust, item, size) => uniq(st.orders.filter(o => o.cust === cust).flatMap(o => linesOf(o.id)).filter(l => l.item === item && l.size === size).map(l => +l.qty)).slice(0, 2);
export const clauses = cust => uniq(st.orders.filter(o => o.cust === cust).flatMap(o => linesOf(o.id)).map(l => l.clause).filter(Boolean));
export const waiting = o => !o.reconAt && [S.deliv, S.rev, S.exp, S.post].includes(o.status);
