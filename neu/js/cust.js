// الزبائن وحساباتهم
import { h, $, fmt, ltr, dmy, sum, today, toNum, has } from './util.js';
import { st, isMgr, isCust, can, easy, cust, custNames, custStats, custPhone, net } from './state.js';
import { page, on, act, call, link, go, back, shine, render, toast, ask, box, closeBox, money, empty } from './app.js';
import { icon } from './icons.js';
import { row, count, nOrders } from './orders.js';
import { f } from './write.js';
import { share } from './doc.js';
import { swipe } from './swipe.js';
import * as dr from './draft.js';

let q = '', only = '';
const mgr = c => isMgr() && can(c);
const tie = c => mgr('export') && (c.book ? h`<small class="linked grn">${icon('link')}${c.book === c.name ? 'مربوط' : c.book}</small>` : h`<small class="linked amb">${icon('link')}غير مربوط</small>`);
const bal = b => b > .01 ? h`<b class="red">${money(b)}</b><small>عليه</small>` : b < -.01 ? h`<b class="grn">${money(-b)}</b><small>له</small>` : h`<small class="grn">مسدَّد</small>`;
const pass = c => only === 'hidden' ? c.hidden : !c.hidden && (only !== 'free' || !c.book);
const list = () => { const L = custNames(true).filter(c => pass(cust(c)) && (!q || has(c + ' ' + custPhone(c), q))).map(c => [c, custStats(c)]).sort((a, b) => b[1].last < a[1].last ? -1 : 1); return L.length ? L.map(([c, s]) => swipe(h`<a class="row" data-k0="${cust(c).id}" href="${link('cust', c)}"><span class="g"><b>${c}</b><small>${nOrders(s.orders.length)}${s.last && h` · آخرها ${ltr(dmy(s.last))}`}</small>${tie(cust(c))}</span><span class="e">${bal(s.balance)}</span></a>`, [mgr('export') && ['payAdd', 'دفعة', 'cash', 'gold', c], mgr('edit') && ['go', 'تعديل', 'edit', 'blue', 'custed', cust(c).id], mgr('delete') && !cust(c).hidden && ['custDel', 'حذف', 'del', 'red', cust(c).id]])) : empty('لا يوجد زبائن.'); };
page('custs', {
  title: 'الزبائن', dark: true, both: true, tab: () => easy() ? 'e' : 'custs', back: () => easy() ? ['tools'] : [], ok: () => !isCust(),
  view() {
    const A = custNames(true).map(custStats), free = custNames().filter(c => !cust(c).book).length, hid = st.custs.filter(c => c.hidden).length, chip = (k, t, n) => n > 0 && h`<button class="chip" aria-pressed="${String(only === k)}" data-do="custOnly" data-a="${k}">${t} <b>${n}</b></button>`, owe = sum(A, s => Math.max(0, s.balance));
    return h`<section class="hero"><small>الباقي على الزبائن</small><strong>${money(owe)}</strong><div class="duo"><span><small>قيمة الطلبيات</small><b>${money(sum(A, s => s.net))}</b></span><span><small>المقبوض</small><b>${money(sum(A, s => s.paid))}</b></span></div></section>
      <div class="tools"><label class="find">${icon('find')}<input type="search" data-in="custFind" value="${q}" placeholder="اسم أو رقم هاتف" aria-label="بحث في الزبائن"></label>${mgr('add') && h`<a class="btn" href="${link('custed', 'new')}">${icon('plus')}زبون</a>`}</div>${(free > 0 && mgr('export') || hid > 0) && h`<div class="chips">${chip('', 'الكل', custNames().length)}${mgr('export') && chip('free', 'غير مربوط', free)}${chip('hidden', 'محذوف', hid)}</div>`}<div class="rows" id="list">${list()}</div>`;
  }
});
page('cust', {
  title: c => c, back: 'custs', both: true, tab: () => easy() ? 'e' : 'custs', ok: c => !isCust() && !!cust(c),
  view(c) {
    const me = cust(c), s = custStats(c), ph = custPhone(c), rec = s.orders.map(o => o.reconAt).sort().at(-1), fin = isMgr() && can('export');
    return h`<section class="card head"><div><h2>${s.balance < -.01 ? 'له' : 'الباقي عليه'}</h2><b class="huge ${s.balance > .01 ? 'red' : 'grn'}">${money(Math.abs(s.balance))}</b></div><dl><div><dt>الطلبيات</dt><dd>${money(s.net)}</dd></div><div><dt>المقبوض</dt><dd>${money(s.paid)}</dd></div>${s.rejects > 0 && h`<div><dt>النخب</dt><dd class="red">${money(-s.rejects)}</dd></div>`}${ph && h`<div><dt>الهاتف</dt><dd><a href="tel:${ph}">${ltr(ph)}</a></dd></div>`}${rec && h`<div><dt>آخر مطابقة</dt><dd>${ltr(dmy(rec))}</dd></div>`}</dl></section>
      ${mgr('export') && h`<button class="row lk" data-do="linkBox" data-a="${me.id}">${icon('link')}<span class="g"><small>السجل في معمل ذوق</small><b class="${me.book ? '' : 'amb'}">${me.book || 'اربط الزبون بسجله'}</b></span>${icon('edit')}</button>`}${me.note && h`<p class="note">${me.note}</p>`}
      <div class="acts">${me.hidden ? mgr('edit') && h`<button class="btn" data-do="custBack" data-a="${me.id}">${icon('undo')}استرجاع الزبون</button>` : can('add') && h`<button class="btn" data-do="ordFor" data-a="${c}">${icon('plus')}طلبية جديدة</button>`}${fin && h`<button class="btn sec" data-do="payAdd" data-a="${c}">${icon('cash')}تسجيل دفعة</button><button class="btn sec" data-do="recon" data-a="${c}">${icon('ok')}مطابقة</button>`}${mgr('edit') && h`<a class="btn sec" href="${link('custed', me.id)}">${icon('edit')}تعديل</a>`}<button class="btn sec" data-do="stmt" data-a="${c}">${icon('pdf')}كشف حساب</button>${ph && h`<a class="btn sec" href="https://wa.me/${ph.replace(/\D/g, '').replace(/^00/, '').replace(/^0(?=9\d{8}$)/, '963')}" target="_blank" rel="noopener">${icon('whats')}واتساب</a>`}</div>
      ${s.orders.length > 0 && h`<h2 class="sec">الطلبيات <small>${s.orders.length}</small></h2><div class="rows">${s.orders.map(row)}</div>`}
      ${s.pays.length > 0 && h`<h2 class="sec">الدفعات <small>${s.pays.length}</small></h2><div class="rows">${s.pays.map(p => h`<div class="row"><span class="g"><b class="grn">${money(p.amount)}</b><small>${ltr(dmy(p.date))}${p.note && ' · ' + p.note}${p.by && ' · ' + p.by}</small></span>${isMgr() && can('delete') && h`<button class="ib red" data-do="payDel" data-a="${p.id}" aria-label="حذف الدفعة">${icon('del')}</button>`}</div>`)}</div>`}`;
  }
});
on({
  custFind(v) { q = v; $('#list').innerHTML = h`${list()}`; },
  payAdd: c => { box('دفعة من ' + c, h`<form data-go="payGo"><input type="hidden" name="cust" value="${c}">${f(`المبلغ (${st.cfg.cur})`, h`<input name="amount" inputmode="decimal" required autocomplete="off">`)}${f('التاريخ', h`<input type="date" name="date" value="${today()}">`)}${f('ملاحظة', h`<input name="note">`)}<button class="btn">حفظ الدفعة</button></form>`); $('#box input[name=amount]').focus(); },
  async payGo(d) { if (!(toNum(d.amount) > 0)) return toast('اكتب مبلغاً أكبر من صفر', true); if (await call('paySave', { ...d, amount: toNum(d.amount) })) { closeBox(); render(true); toast('حُفظت الدفعة'); } },
  payDel: id => { const p = st.payments.find(p => p.id === id); ask('حذف الدفعة', h`تُحذف دفعة ${money(p.amount)} بتاريخ ${ltr(dmy(p.date))}.`, 'حذف', 'payDelGo', id); }, async payDelGo(id) { closeBox(); if (await call('payDrop', id)) { render(true); toast('حُذفت الدفعة'); } },
  stmt: c => box('كشف حساب', h`<form data-go="stmtGo"><input type="hidden" name="c" value="${c}"><div class="two">${f('من', h`<input type="date" name="from">`)}${f('إلى', h`<input type="date" name="to">`)}</div><button class="btn">إصدار الكشف</button></form>`), stmtGo: d => share.statement(d.c, d.from, d.to),
  recon: c => { const L = custStats(c).orders.filter(o => !o.reconAt); if (!L.length) return toast('كل الطلبيات مطابَقة'); box('مطابقة ' + c, h`<form data-go="reconGo" data-c="${c}"><div class="rows">${L.map(o => h`<label class="row"><input type="checkbox" name="${o.id}" checked><span class="g"><b>${ltr(o.no)}</b><small>${ltr(dmy(o.date))} · ${o.status}</small></span><b>${money(net(o))}</b></label>`)}</div><button class="btn">تمت المطابقة</button></form>`); },
  async reconGo(d, form) { const ids = Object.keys(d); if (!ids.length) return toast('حدّد طلبية واحدة على الأقل', true); if (await call('reconcile', form.dataset.c, ids)) { closeBox(); render(true); toast('تمت المطابقة'); } }
});

// ——— إضافة زبون وتعديله ———
let C = null;
const load = id => { if (!C || C.k !== id) C = { k: id, make: false, ...(st.custs.find(c => c.id === id) || { id: '', name: '', book: '', phone: '', addr: '', note: '' }) }; return C; };
page('custed', {
  title: id => id === 'new' ? 'زبون جديد' : 'تعديل الزبون', back: 'custs', both: true, form: true, tab: () => easy() ? 'e' : 'custs', ok: id => id === 'new' ? mgr('add') : mgr('edit') && st.custs.some(c => c.id === id),
  view(id) {
    const c = load(id), i = (k, t, x = '', cls = '') => f(t, h`<input data-in="cuF" data-k="${k}" value="${c[k]}" ${x}>`, cls);
    return h`<section class="card grid top">${i('name', 'الاسم', h`autocomplete="off"`, 'w2')}${i('phone', 'الهاتف', h`inputmode="tel"`)}${i('addr', 'العنوان')}${f('ملاحظة', h`<textarea data-in="cuF" data-k="note" rows="1">${c.note}</textarea>`, 'w2')}</section>
      ${mgr('export') && h`<h2 class="sec">السجل في معمل ذوق</h2><button class="row lk" data-do="linkBox" data-a="${id}" data-b="form">${icon('link')}<span class="g"><b class="${c.book ? '' : 'amb'}">${c.book || 'اختر السجل'}</b>${c.make && h`<small>سجل جديد يُضاف عند الحفظ</small>`}</span>${icon('edit')}</button>`}
      <footer class="save"><div></div><div>${c.id && mgr('delete') && !c.hidden && h`<button class="btn sec red" data-do="custDel" data-a="${c.id}">حذف</button>`}<button class="btn" data-do="custGo">حفظ</button></div></footer>`;
  }
});
// ——— الربط بدفتر معمل ذوق ———
let L = null; // {id, next, names, q}: next = طلبية يُكمل تصديرها بعد الربط، أو form
const near = (a, b) => { const A = a.split(/\s+/), B = b.split(/\s+/); return A.filter(w => w.length > 2 && B.some(x => has(x, w) || has(w, x))).length; };
const books = () => { const c = L.c, N = L.names.filter(n => !L.q || has(n.name + ' ' + (n.phone || ''), L.q)).map(n => ({ ...n, s: near(c.name || '', n.name) + (c.phone && n.phone && n.phone.replace(/\D/g, '').slice(-8) === c.phone.replace(/\D/g, '').slice(-8) ? 3 : 0) })).sort((a, b) => b.s - a.s || b.sales - a.sales); return N.map(n => h`<button class="row ${n.name === c.book && 'sel'}" data-do="linkGo" data-a="${n.name}"><span class="g"><b>${n.name}</b><small>${n.sales ? h`${count(n.sales, 'بيعة واحدة', 'بيعتان', 'بيعات', 'بيعة')}${n.last && h` · آخرها ${ltr(dmy(n.last))}`}` : 'بلا مبيعات بعد'}</small></span>${n.name === c.book ? icon('ok') : n.s > 0 && h`<span class="pill okk">الأقرب</span>`}</button>`); };
async function saveLink(book, make) {
  const { c, next, id } = L; if (next === 'form') { Object.assign(load(id), { book, make }); closeBox(); return render(true); }
  if (!await call('custSave', { ...c, book, make })) return; closeBox(); render(true); toast(book ? 'رُبط الزبون بسجله' : 'أُلغي الربط'); if (next && book) act('exportAsk', next);
}
on({
  custOnly(k) { only = k; render(true); }, cuF(v, el) { C[el.dataset.k] = v; }, ordFor(c) { dr.start(c); go(...easy() ? ['enew', 'items'] : ['write', 'new']); },
  async custGo() { if (!C.name.trim()) return toast('اكتب اسم الزبون', true); const isNew = !C.id, r = await call('custSave', { ...C, k: undefined }); if (r) { C = null; only = ''; shine(r.v.id); toast('حُفظ الزبون'); back('custs'); } },
  custDel: id => { const c = st.custs.find(c => c.id === id), n = custStats(c.name).orders.length; ask('حذف الزبون', n ? h`يُحذف «${c.name}» من القوائم، وتبقى طلبياته وحسابه. يمكن استرجاعه من «محذوف».` : h`يُحذف «${c.name}». يمكن استرجاعه من «آخر التغييرات».`, 'حذف', 'custDelGo', id); },
  async custDelGo(id) { closeBox(); if (await call('custDrop', id)) { C = null; toast('حُذف الزبون'); location.hash.startsWith('#custs') ? render(true) : go('custs'); } }, async custBack(id) { if (await call('custShow', id)) { render(true); toast('عاد الزبون إلى القائمة'); } },
  async linkBox(id, el) {
    const next = el?.dataset?.b || (typeof el === 'string' ? el : ''), r = await call('bookNames'); if (!r) return; const c = next === 'form' ? load(id) : st.custs.find(c => c.id === id); L = { id, next, c, names: r.v, q: '' };
    box('السجل في معمل ذوق', h`${c.name && h`<p class="lead">أي سجل هو «${c.name}»؟</p>`}<label class="find">${icon('find')}<input type="search" data-in="linkFind" placeholder="ابحث في سجلات معمل ذوق" aria-label="بحث"></label><div class="rows" id="books">${books()}</div>${c.name && !r.v.some(n => n.name === c.name.trim()) && h`<button class="btn sec" data-do="linkNew">${icon('plus')}إنشاء سجل جديد باسم «${c.name}»</button>`}${c.book && h`<button class="btn sec red" data-do="linkGo" data-a="">إلغاء الربط</button>`}`);
  },
  linkFind(v) { L.q = v; $('#books').innerHTML = h`${books()}`; }, linkGo: b => saveLink(b, false), linkNew: () => saveLink(L.c.name.trim(), true)
});
