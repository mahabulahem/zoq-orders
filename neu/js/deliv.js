// دفعات التسليم في الوضع المتطور
import { h, $, fmt, dz, dmy, ltr, toNum, sum, today } from './util.js';
import { st, S, isMgr, isProd, can, order, remain, batches, items, sizes, colors, def, grpOf, pickSize } from './state.js';
import { page, on, call, render, swap, back, toast, ask, box, closeBox, money, empty } from './app.js';
import { icon } from './icons.js';
import { line } from './draft.js';
import { opt, f } from './write.js';

export let V = null;
export const openDeliv = (id, batch = 0) => {
  const b = batch && batches(id).find(b => b.batch === batch);
  V = { id, batch, date: b ? b.date : today(), lines: b ? b.lines.map(l => ({ ...l, own: false })) : remain(id).filter(l => l.remain > 0).map(l => ({ ...l, id: '', qty: l.remain, want: l.remain })) };
  return V;
};
export async function saveDeliv(final) {
  const L = V.lines.filter(l => toNum(l.qty) > 0); if (L.some(l => !l.item || !l.size)) { toast('اختر الصنف والقياس لكل بند', true); return false; }
  if (!L.length && !final && !V.batch) { toast('اكتب كمية واحدة على الأقل', true); return false; }
  const r = await call('delivSave', V.id, L.map(({ grp, item, size, color, qty, weight, price, clause, ref, note }) => ({ grp, item, size, color, qty: toNum(qty), weight, price, clause, ref, note })), { final, date: V.date, batch: V.batch });
  if (r) V = null; return !!r;
}
const bar = () => h`<span><small>هذه الدفعة</small><b>${dz(sum(V.lines, l => toNum(l.qty)))}</b></span>${!isProd() && h`<span><small>القيمة</small><b>${money(sum(V.lines, l => toNum(l.qty) * toNum(l.price)))}</b></span>`}`;
page('deliv', {
  title: id => 'تسليم ' + order(id).no, back: id => ['order', id], tab: 'orders', form: true, ok: id => !!order(id) && can('add') && [S.prod, S.deliv].includes(order(id).status) && (isMgr() || isProd()),
  view(id) {
    if (V?.id !== id) openDeliv(id); const o = order(id), R = remain(id), B = batches(id), want = sum(R, l => l.ordered), got = sum(R, l => l.delivered);
    return h`<section class="card head"><div><h2>${o.cust}</h2><b>${fmt(got)} / ${fmt(want)}</b></div><div class="bar"><i style="width:${want ? Math.min(100, got / want * 100) : 0}%"></i></div></section>
      ${B.length > 0 && h`<h2 class="sec">الدفعات المسجّلة <small>${B.length}</small></h2><div class="rows">${B.map(b => h`<div class="row ${V.batch === b.batch && 'sel'}"><i class="no">${b.batch}</i><span class="g"><b>${ltr(dmy(b.date))}</b><small>${dz(b.qty)}</small></span>${can('edit') && h`<button class="ib" data-do="dvEdit" data-a="${b.batch}" aria-label="تعديل الدفعة ${b.batch}">${icon('edit')}</button><button class="ib red" data-do="dvDel" data-a="${b.batch}" aria-label="حذف الدفعة ${b.batch}">${icon('del')}</button>`}</div>`)}</div>`}
      <h2 class="sec">${V.batch ? `تعديل الدفعة ${V.batch}` : 'دفعة جديدة'}<input type="date" data-in="dv" data-k="date" value="${V.date}" aria-label="تاريخ الدفعة"></h2>
      ${V.lines.length ? h`<div class="rows">${V.lines.map((l, i) => l.own ? h`<div class="ln"><div class="grid">${f('الصنف', h`<select data-ch="dvItem" data-i="${i}">${opt(items('', o.cust), l.item, 'اختر')}</select>`, 'w2')}${f('القياس', h`<select data-ch="dvSize" data-i="${i}">${opt(l.item ? sizes(l.item) : [], l.size, 'اختر')}</select>`)}${l.size && colors(l.item, l.size).length > 1 && f('اللون', h`<select data-ch="dvLn" data-i="${i}" data-k="color">${opt(colors(l.item, l.size), l.color, '—')}</select>`)}${f('الكمية', h`<input data-in="dvLn" data-i="${i}" data-k="qty" inputmode="decimal" value="${l.qty}">`)}</div><div class="lnx"><button class="ib red" data-do="dvRm" data-i="${i}" aria-label="حذف">${icon('del')}</button></div></div>`
        : h`<label class="row q"><span class="g"><b>${l.item}</b><small>${ltr(l.size)}${l.color && ' · ' + l.color}${l.clause && ' · ' + l.clause}${l.want && h` · باقي ${fmt(l.want)}`}</small></span><input data-in="dvLn" data-i="${i}" data-k="qty" inputmode="decimal" value="${l.qty}" aria-label="كمية ${l.item} ${l.size}">${isMgr() && h`<input class="p" data-in="dvLn" data-i="${i}" data-k="price" inputmode="decimal" value="${l.price}" aria-label="سعر ${l.item} ${l.size}">`}</label>`)}</div>` : empty('سُلّم كل المطلوب.')}
      <button class="btn sec" data-do="dvAdd">${icon('plus')}صنف خارج الطلبية</button>
      <footer class="save"><div id="sums">${bar()}</div><div>${V.batch ? h`<button class="btn sec" data-do="dvNew">إلغاء التعديل</button><button class="btn" data-do="dvSave">حفظ الدفعة</button>` : h`${o.status === S.prod && can('edit') && h`<button class="btn sec" data-do="dvEnd">إتمام الطلبية</button>`}${V.lines.length > 0 && h`<button class="btn" data-do="dvSave">حفظ الدفعة</button>`}`}</div></footer>`;
  }
});
const L = el => V.lines[el.dataset.i], re = () => { $('#sums').innerHTML = bar(); };
on({
  dv(v, el) { V[el.dataset.k] = v; }, dvLn(v, el) { L(el)[el.dataset.k] = v; re(); },
  dvItem(v, el) { const l = L(el), z = v ? sizes(v) : []; Object.assign(l, { item: v, size: '', color: '', grp: grpOf(v) }); if (z.length === 1) pickSize(l, z[0]); render(true); }, dvSize(v, el) { pickSize(L(el), v); render(true); },
  dvAdd() { V.lines.push({ ...line(), own: true }); render(true); }, dvRm(a, el) { V.lines.splice(el.dataset.i, 1); render(true); },
  dvEdit(b) { openDeliv(V.id, +b); render(true); }, dvNew() { openDeliv(V.id); render(true); },
  dvDel: b => ask('حذف الدفعة', `تُحذف الدفعة ${b} ويُحسب الباقي من جديد.`, 'حذف', 'dvDelGo', b),
  async dvDelGo(b) { closeBox(); const id = V.id; if (await call('delivDrop', id, +b)) { openDeliv(id); render(true); toast('حُذفت الدفعة'); } },
  async dvSave() { const id = V.id; if (await saveDeliv(false)) { toast('حُفظت الدفعة'); back('order', id); } },
  dvEnd() {
    const now = V.lines.filter(l => l.want), open = remain(V.id).filter(l => l.remain > 0).map(l => ({ ...l, left: l.remain - sum(now.filter(n => n.item === l.item && n.size === l.size && n.color === l.color && n.clause === l.clause && n.ref === l.ref), n => toNum(n.qty)) })).filter(l => l.left > 0);
    box('إتمام الطلبية', h`${open.length > 0 && h`<p class="note">تُغلق الطلبية على الكميات المسلَّمة، وهذه لن تُسلَّم:</p><div class="rows">${open.map(l => h`<div class="row"><span class="g"><b>${l.item}</b><small>${ltr(l.size)}</small></span><b>${dz(l.left)}</b></div>`)}</div>`}<button class="btn" data-do="dvEndGo">إتمام الطلبية</button>`);
  },
  async dvEndGo() { closeBox(); const id = V.id; if (await saveDeliv(true)) { toast('تمت الطلبية'); back('order', id); } }
});
