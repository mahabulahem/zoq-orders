// قائمة الطلبيات، وصفحة الطلبية بكل خطواتها
import { h, dmy, fmt, ltr, dz, sum, has, mem } from './util.js';
import { st, S, KIND, isMgr, isProd, isCust, can, order, linesOf, remain, qtyOf, net, editable, canDel, batches, nextStep, waiting, cust, lost } from './state.js';
import { page, on, act, call, go, link, back, render, toast, ask, box, closeBox, money, pill, empty } from './app.js';
import { icon } from './icons.js';
import { share } from './doc.js';
import { swipe } from './swipe.js';
import './photo.js';

export const count = (n, one, two, few, many) => n === 1 ? one : n === 2 ? two : `${n} ${n % 100 >= 3 && n % 100 <= 10 ? few : many}`;
export const nLines = n => count(n, 'بند واحد', 'بندان', 'بنود', 'بنداً');
export const nOrders = n => count(n, 'طلبية واحدة', 'طلبيتان', 'طلبيات', 'طلبية');

let flt = '', find = '', max = 60;
const pass = o => flt === 'wait' ? waiting(o) : flt === 'ok' ? !!o.reconAt : !flt || o.status === flt;
const ez = () => document.body.classList.contains('ez');
export const row = o => swipe(h`<a class="row" data-k0="${o.id}" href="${link('order', o.id)}"><span class="g"><b>${o.cust}</b><small>${ltr(o.no)} · ${ltr(dmy(o.date))} · ${dz(qtyOf(o.id))}</small></span><span class="e">${!isProd() && h`<b>${money(net(o))}</b>`}<span>${o.reconAt && pill(icon('ok'), 'okk')}${pill(lost(o) ? 'فاتورتها محذوفة' : o.status, KIND[o.status])}</span></span></a>`, [['wa', 'واتساب', 'whats', 'blue', o.id, 'order'], can('add') && ['again', 'تكرار', 'undo', 'gold', o.id], editable(o) && ['edit', 'تعديل', 'edit', '', o.id]]);
const list = () => {
  const L = st.orders.filter(o => pass(o) && (!find || has([o.cust, o.no, o.note, ...linesOf(o.id).flatMap(l => [l.item, l.clause, l.ref])].join(' '), find)));
  return L.length ? h`${L.slice(0, max).map(row)}${L.length > max && h`<button class="btn sec" data-do="moreRows">عرض المزيد (${L.length - max})</button>`}` : empty(st.orders.length ? 'لا توجد نتيجة.' : 'لا توجد طلبيات بعد.');
};
page('orders', {
  title: () => isCust() ? 'طلبياتي' : 'الطلبيات', dark: true, tab: 'orders',
  view() {
    const open = st.orders.filter(o => [S.req, S.prod].includes(o.status)), n = k => st.orders.filter(o => o.status === k).length, w = isMgr() ? st.orders.filter(waiting).length : 0, ok = isMgr() ? st.orders.filter(o => o.reconAt).length : 0;
    const left = sum(open, o => sum(remain(o.id), l => l.remain)), chip = (k, t, c) => c ? h`<button class="chip" aria-pressed="${String(flt === k)}" data-do="flt" data-a="${k}">${t} <b>${c}</b></button>` : '';
    return h`<section class="hero"><small>قيد التنفيذ</small><strong>${fmt(left)}<i>دزينة باقية</i></strong>
      <div class="duo"><button data-do="flt" data-a="${S.req}"><small>بانتظار الإنتاج</small><b>${n(S.req)}</b></button><button data-do="flt" data-a="${S.prod}"><small>بالإنتاج</small><b>${n(S.prod)}</b></button></div></section>
      ${st.orders.length > 0 && h`<label class="find">${icon('find')}<input type="search" data-in="find" value="${find}" placeholder="زبون أو رقم أو صنف" aria-label="بحث في الطلبيات" enterkeyhint="search"></label>
      <div class="chips">${chip('', 'الكل', st.orders.length)}${Object.values(S).map(k => chip(k, k, n(k)))}${chip('wait', 'بانتظار المطابقة', w)}${chip('ok', 'مطابَقة', ok)}</div>`}
      <div class="rows" id="list">${list()}</div>`;
  }
});
const redraw = () => { document.querySelector('#list').innerHTML = list(); };
on({
  flt(a) { flt = flt === a ? '' : a; max = 60; render(true); }, find(v) { find = v; max = 60; redraw(); }, moreRows() { max += 100; redraw(); }
});

// ——— ما على الإنتاج الآن ———
page('work', {
  title: 'الإنتاج', tab: 'work', ok: () => !isCust(),
  view() {
    const L = st.orders.filter(o => o.status === S.prod), by = {};
    for (const o of L) for (const l of remain(o.id)) if (l.remain > 0) { const k = l.item + '␟' + l.size + '␟' + (l.color || ''), x = by[k] ||= { ...l, qty: 0, from: [] }; x.qty += l.remain; x.from.push(o.cust); }
    const G = Object.values(by).sort((a, b) => b.qty - a.qty), neu = st.orders.filter(o => o.status === S.req);
    const card = o => { const s = nextStep(o); return h`<div class="job">${row(o)}${s && h`<button class="btn" data-do="step" data-a="${o.id}" data-b="${s[0]}">${s[1]}</button>`}</div>`; };
    return h`${neu.length > 0 && h`<h2 class="sec">طلبيات جديدة <small>${neu.length}</small></h2><div class="rows">${neu.map(card)}</div>`}
      ${L.length > 0 && h`<h2 class="sec">بالإنتاج <small>${L.length}</small></h2><div class="rows">${L.map(card)}</div>`}
      ${G.length > 0 && h`<h2 class="sec">المطلوب حياكته <small>${dz(sum(G, g => g.qty))}</small></h2><div class="rows">${G.map(g => h`<div class="row"><span class="g"><b>${g.item}</b><small>${ltr(g.size)}${g.color && ' · ' + g.color}</small></span><span class="e"><b>${fmt(g.qty)}</b></span></div>`)}</div>`}
      ${!neu.length && !L.length && empty('لا توجد طلبيات بانتظار الإنتاج.')}`;
  }
});

// ——— صفحة الطلبية ———
const spec = l => [l.ref && 'طلبية ' + l.ref, l.clause, l.note].filter(Boolean).join(' · ');
page('order', {
  title: id => 'طلبية ' + order(id).no, back: 'orders', tab: 'orders', ok: id => !!order(id),
  view(id) {
    const o = order(id), R = remain(id), B = batches(id), s = nextStep(o), started = ![S.draft, S.req].includes(o.status), show = !isProd(), q = sum(R, l => l.ordered), got = sum(R, l => l.delivered);
    const B2 = (t, i, act, b = '', c = 'sec') => h`<button class="btn ${c}" data-do="${act}" data-a="${id}" data-b="${b}">${icon(i)}${t}</button>`;
    return h`<section class="card head"><div><h2>${o.cust}</h2>${pill(o.status, KIND[o.status])}</div>
      <dl><div><dt>التاريخ</dt><dd>${ltr(dmy(o.date))}</dd></div>${o.phone && h`<div><dt>الهاتف</dt><dd><a href="tel:${o.phone}">${ltr(o.phone)}</a></dd></div>`}<div><dt>الكمية</dt><dd>${dz(q)}</dd></div>${show && h`<div><dt>الإجمالي</dt><dd>${money(o.total)}</dd></div>`}${show && +o.rejects > 0 && h`<div><dt>النخب</dt><dd class="red">${money(-o.rejects)}</dd></div><div><dt>الصافي</dt><dd>${money(net(o))}</dd></div>`}${o.invId && h`<div><dt>الفاتورة</dt><dd>${ltr(o.invId)}</dd></div>`}${o.reconAt && h`<div><dt>المطابقة</dt><dd>${ltr(dmy(o.reconAt))}</dd></div>`}</dl>
      ${started && q > 0 && h`<div class="bar"><i style="width:${Math.min(100, got / q * 100)}%"></i></div><small class="mut">سُلّم ${fmt(got)} من ${fmt(q)}</small>`}
      ${o.note && h`<p class="note">${o.note}</p>`}</section>
      ${s && h`<button class="btn big" data-do="step" data-a="${id}" data-b="${s[0]}">${s[1]}</button>`}
      <h2 class="sec">البنود <small>${R.length}</small></h2>
      <div class="rows lines">${R.map((l, i) => h`<div class="row"><i class="no">${i + 1}</i><span class="g"><b>${l.item}</b><small>${ltr(l.size)}${l.color && ' · ' + l.color}${show && h` · ${money(l.price)}`}</small>${spec(l) && h`<small>${spec(l)}</small>`}</span><span class="e"><b>${dz(l.ordered)}</b>${started && o.status === S.prod ? h`<small class="${l.remain > 0 ? 'amb' : 'grn'}">${l.remain > 0 ? h`باقي ${fmt(l.remain)}` : 'اكتمل'}</small>` : show && h`<small>${money(l.total)}</small>`}</span></div>`)}</div>
      ${B.length > 0 && h`<h2 class="sec">التسليم <small>${B.length}</small></h2><div class="rows">${B.map(b => h`<div class="row"><i class="no">${b.batch}</i><span class="g"><b>${ltr(dmy(b.date))}</b><small>${nLines(b.lines.length)}</small></span><span class="e"><b>${dz(b.qty)}</b>${show && h`<small>${money(b.total)}</small>`}</span></div>`)}</div>`}
      <div class="acts">${editable(o) && B2('تعديل', 'edit', 'edit')}
        ${!isCust() && can('edit') && [S.prod, S.deliv].includes(o.status) && (B.length > 0 || o.status === S.deliv) && B2('دفعات التسليم', 'truck', 'deliv')}
        ${B2('ملف PDF', 'pdf', 'pdf', 'order')}${B2('واتساب', 'whats', 'wa', 'order')}
        ${B.length > 0 && h`${B2('PDF التسليم', 'pdf', 'pdf', 'deliv')}${B2('واتساب التسليم', 'whats', 'wa', 'deliv')}`}
        ${can('add') && B2('تكرار الطلبية', 'undo', 'again')}
        ${isMgr() && can('export') && ([S.deliv, S.exp].includes(o.status) || lost(o)) && B2(o.status === S.deliv ? 'تصدير مباشرة' : 'إعادة التصدير', 'send', 'step', 'export')}
        ${st.pics.includes(id) && B2('صورة الطلبية', 'cam', 'ordPics')}
        ${isMgr() && can('export') && o.status === S.post && o.bookAt && !lost(o) && B2('إلغاء التصدير', 'back', 'unpost')}
        ${isMgr() && can('export') && [S.rev, S.exp].includes(o.status) && B2('إعادة فتح للتعديل', 'back', 'setSt', S.deliv)}
        ${o.status === S.req && can('edit') && !isProd() && B2('إعادة إلى مسودة', 'back', 'setSt', S.draft)}
        ${canDel(o) && B2('حذف الطلبية', 'del', 'delOrd', '', 'sec red')}</div>`;
  }
});

const status = async (id, to, say) => { if (await call(to === S.rev ? 'ordReview' : 'ordStatus', id, to)) { render(true); toast(say); } };
export const steps = {
  send: id => status(id, S.req, 'أُرسلت الطلبية'), start: id => status(id, S.prod, 'بدأ الإنتاج'), deliver: id => go(document.body.classList.contains('ez') ? 'edeliv' : 'deliv', id), review: id => status(id, S.rev, 'تمت المراجعة'),
  // المعاينة قبل التصدير: لأي حساب في الدفتر، وبأي أسطر ومجموع
  async export(id) {
    const o = order(id), c = cust(o.cust), D = batches(id).flatMap(b => b.lines), zero = D.filter(l => !(+l.price > 0)); if (!D.length) return toast('لا يوجد تسليم مسجّل لهذه الطلبية', true);
    if (!c?.book) return act('linkBox', c.id, id);
    const r = await call('yarnFor', id); if (!r) return;
    box('تصدير إلى معمل ذوق', h`<div class="card"><small class="mut">الحساب في معمل ذوق</small><div class="tot"><b>${c.book}</b><button class="btn sec sm" data-do="linkBox" data-a="${c.id}" data-b="${id}">تغيير</button></div></div>
      ${o.status === S.exp && h`<p class="note">سبق تصدير هذه الطلبية من البرنامج القديم. تأكد أن فاتورتها غير موجودة في معمل ذوق.</p>`}${zero.length > 0 && h`<p class="note">${nLines(zero.length)} بلا سعر: ${zero.map(l => l.item).join('، ')}</p>`}
      <div class="rows">${D.map(l => h`<div class="row"><span class="g"><b>${l.item}</b><small>${ltr(l.size)}${l.color && ' · ' + l.color}${l.clause && h` · ${ltr(l.clause)}`}</small></span><span class="e"><b>${money(l.total)}</b><small>${fmt(l.qty)} × ${money(l.price)}</small></span></div>`)}</div>
      ${+o.rejects > 0 && h`<div class="tot"><span>النخب</span><b class="red">${money(-o.rejects)}</b></div>`}<div class="tot"><span>${dz(sum(D, l => l.qty))}</span><b>${money(sum(D, l => l.total) - (+o.rejects || 0))}</b></div>
      ${r.v.rows.length > 0 && h`<h3>الخيط المقدَّر</h3><div class="rows">${r.v.rows.map(y => h`<div class="row"><span class="g">${y.type} ${y.color}</span><b>${fmt(y.kg)} كغ</b></div>`)}</div>`}
      <form data-go="exportGo"><input type="hidden" name="id" value="${id}"><label class="f"><span>تاريخ الفاتورة</span><input type="date" name="date" value="${D.map(l => l.date).sort().at(-1) || o.date}"></label><button class="btn">تصدير الفاتورة</button></form>`);
  }
};
on({
  exportAsk: id => steps.export(id), step: (id, el) => steps[el.dataset.b](id), setSt: (id, el) => status(id, el.dataset.b, 'تغيّرت الحالة'), edit: id => ez() ? act('eChange', id) : go('write', id), deliv: id => go('deliv', id), again: id => go(document.body.classList.contains('ez') ? 'enew' : 'write', document.body.classList.contains('ez') ? 'copy' : 'new', id),
  async exportGo(d) { const r = await call('ordExport', d.id, d.date); if (r) { closeBox(); render(true); toast(`صارت الفاتورة رقم ${order(d.id).invId} في معمل ذوق`); } },
  unpost: id => ask('إلغاء التصدير', `تُحذف الفاتورة ${order(id).invId} من معمل ذوق، وتعود الطلبية إلى «مراجَعة».`, 'حذف الفاتورة', 'unpostGo', id), async unpostGo(id) { closeBox(); if (await call('ordUnpost', id)) { render(true); toast('أُلغي التصدير'); } },
  pdf: (id, el) => share.pdf(id, el.dataset.b), wa: (id, el) => share.whats(id, el.dataset.b),
  delOrd: id => ask('حذف الطلبية', `تُحذف طلبية ${order(id).cust} رقم ${order(id).no} مع بنودها وتسليماتها.${order(id).status === S.post && order(id).invId && !lost(order(id)) ? ` فاتورتها رقم ${order(id).invId} تبقى في معمل ذوق.` : ''}${isMgr() ? ' يمكن استرجاعها من «آخر التغييرات».' : isProd() ? ' يمكن للمدير استرجاعها.' : ''}`, 'حذف', 'delOrdGo', id),
  async delOrdGo(id) { closeBox(); if (await call('ordDelete', id)) { toast('حُذفت الطلبية'); back(document.body.classList.contains('ez') ? 'eorders' : 'orders'); } }
});
