// الزبائن وحساباتهم
import { h, $, fmt, ltr, dmy, sum, today, toNum, has } from './util.js';
import { st, isMgr, isCust, can, custNames, custStats, custPhone, net } from './state.js';
import { page, on, call, link, render, toast, ask, box, closeBox, money, empty } from './app.js';
import { icon } from './icons.js';
import { row, nOrders } from './orders.js';
import { f } from './write.js';
import { share } from './doc.js';

let q = '';
const bal = b => b > .01 ? h`<b class="red">${money(b)}</b><small>عليه</small>` : b < -.01 ? h`<b class="grn">${money(-b)}</b><small>له</small>` : h`<small class="grn">مسدَّد</small>`;
const list = () => { const L = custNames().filter(c => !q || has(c + ' ' + custPhone(c), q)).map(c => [c, custStats(c)]).sort((a, b) => b[1].last < a[1].last ? -1 : 1); return L.length ? L.map(([c, s]) => h`<a class="row" href="${link('cust', c)}"><span class="g"><b>${c}</b><small>${nOrders(s.orders.length)}${s.last && h` · آخرها ${ltr(dmy(s.last))}`}</small></span><span class="e">${bal(s.balance)}</span></a>`) : empty('لا يوجد زبائن.'); };
page('custs', {
  title: 'الزبائن', dark: true, tab: 'custs', ok: () => !isCust(),
  view() {
    const A = custNames().map(custStats), owe = sum(A, s => Math.max(0, s.balance));
    return h`<section class="hero"><small>الباقي على الزبائن</small><strong>${money(owe)}</strong><div class="duo"><span><small>قيمة الطلبيات</small><b>${money(sum(A, s => s.net))}</b></span><span><small>المقبوض</small><b>${money(sum(A, s => s.paid))}</b></span></div></section>
      <label class="find">${icon('find')}<input type="search" data-in="custFind" value="${q}" placeholder="اسم أو رقم هاتف" aria-label="بحث في الزبائن"></label><div class="rows" id="list">${list()}</div>`;
  }
});
page('cust', {
  title: c => c, back: 'custs', tab: 'custs', ok: c => !isCust() && custNames().includes(c),
  view(c) {
    const s = custStats(c), ph = custPhone(c), rec = s.orders.map(o => o.reconAt).sort().at(-1), fin = isMgr() && can('export');
    return h`<section class="card head"><div><h2>${s.balance < -.01 ? 'له' : 'الباقي عليه'}</h2><b class="huge ${s.balance > .01 ? 'red' : 'grn'}">${money(Math.abs(s.balance))}</b></div><dl><div><dt>الطلبيات</dt><dd>${money(s.net)}</dd></div><div><dt>المقبوض</dt><dd>${money(s.paid)}</dd></div>${s.rejects > 0 && h`<div><dt>النخب</dt><dd class="red">${money(-s.rejects)}</dd></div>`}${ph && h`<div><dt>الهاتف</dt><dd><a href="tel:${ph}">${ltr(ph)}</a></dd></div>`}${rec && h`<div><dt>آخر مطابقة</dt><dd>${ltr(dmy(rec))}</dd></div>`}</dl></section>
      <div class="acts">${fin && h`<button class="btn" data-do="payAdd" data-a="${c}">${icon('cash')}تسجيل دفعة</button><button class="btn sec" data-do="recon" data-a="${c}">${icon('ok')}مطابقة</button>`}<button class="btn sec" data-do="stmt" data-a="${c}">${icon('pdf')}كشف حساب</button>${ph && h`<a class="btn sec" href="https://wa.me/${ph.replace(/\D/g, '').replace(/^00/, '').replace(/^0(?=9\d{8}$)/, '963')}" target="_blank" rel="noopener">${icon('whats')}واتساب</a>`}</div>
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
