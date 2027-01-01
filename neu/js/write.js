// محرّر الطلبية في الوضع المتطور
import { h, $, fmt, ltr, toNum, uniq, has } from './util.js';
import { st, S, isMgr, isProd, isCust, can, order, editable, items, groups, sizes, colors, def, grpOf, pickSize, custNames, custPhone, clauses, lastQty, usual } from './state.js';
import { page, on, act, swap, render, back, toast, ask, box, closeBox, money, empty } from './app.js';
import { icon } from './icons.js';
import * as dr from './draft.js';

export const opt = (L, v, first) => h`${first !== undefined && h`<option value="">${first}</option>`}${uniq(v && !L.includes(v) ? [v, ...L] : L).map(x => h`<option value="${x}" ${x === v ? h`selected` : ''}>${x}</option>`)}`;
export const f = (label, inner, cls = '') => h`<label class="f ${cls}"><span>${label}</span>${inner}</label>`;
const sumBar = () => { const t = dr.total(); return h`<span><small>الكمية</small><b>${fmt(t.qty)}</b></span>${isMgr() && h`<span><small>الوزن</small><b>${fmt(t.kg)} كغ</b></span>`}${!isProd() && h`<span><small>الإجمالي</small><b>${money(t.sum)}</b></span>`}`; };

let openLine = null; // البند المفتوح كاملاً، والباقي سطر واحد فيه الكمية
function lineForm(l, i) {
  if (l !== openLine && l.item && l.size) return h`<div class="ln"><i class="no">${i + 1}</i><div class="mini"><button class="g" data-do="lnOpen" data-i="${i}"><b>${l.item}</b><small>${ltr(l.size)}${l.color && ' · ' + l.color}${l.clause && h` · ${ltr(l.clause)}`}${isMgr() && ' · ' + (toNum(l.price) ? st.cfg.cur + fmt(l.price) : 'بلا سعر')}</small>${l.note && h`<small>${l.note}</small>`}</button><label class="f q"><input data-in="ln" data-i="${i}" data-k="qty" inputmode="decimal" value="${l.qty ?? ''}" aria-label="الكمية بالدزينة"></label>${!isProd() && h`<b data-t="${i}">${money(toNum(l.qty) * toNum(l.price))}</b>`}</div><button class="ib red" data-do="lnDel" data-i="${i}" aria-label="حذف البند ${i + 1}">${icon('del')}</button></div>`;
  const c = l.item && l.size ? colors(l.item, l.size) : [], one = c.length === 1 && c[0] === l.color, G = groups(isMgr() ? undefined : dr.D.cust), inp = (k, x = {}) => h`<input data-in="ln" data-i="${i}" data-k="${k}" value="${l[k] ?? ''}" ${x.num ? h`inputmode="decimal"` : ''} ${x.list ? h`list="cl"` : ''}>`;
  return h`<div class="ln"><i class="no">${i + 1}</i><div class="grid">
    ${G.length > 1 && f('المجموعة', h`<select data-ch="lnGrp" data-i="${i}">${opt(G, l.grp, 'الكل')}</select>`)}
    ${f('الصنف', h`<select data-ch="lnItem" data-i="${i}">${opt(items(l.grp, dr.D.cust), l.item, 'اختر')}</select>`, 'w2')}
    ${f('القياس', h`<select data-ch="lnSize" data-i="${i}" ${l.item ? '' : h`disabled`}>${opt(l.item ? sizes(l.item) : [], l.size, 'اختر')}</select>`)}
    ${!one && l.size && f('اللون', h`<select data-ch="ln" data-i="${i}" data-k="color">${opt(c, l.color, '—')}</select>`)}
    ${f('الكمية (دزينة)', inp('qty', { num: 1 }), 'q')}
    ${isMgr() && h`${f('الوزن (غ)', inp('weight', { num: 1 }))}${f('السعر', inp('price', { num: 1 }))}`}
    ${!isProd() && h`${f('البند', inp('clause', { list: 1 }))}${(isMgr() || l.ref) && f('رقم طلبية الزبون', inp('ref'))}`}
    ${(isMgr() || l.note) && f('ملاحظة', inp('note'))}
  </div><div class="lnx">${!isProd() && h`<b data-t="${i}">${money(toNum(l.qty) * toNum(l.price))}</b>`}<button class="ib" data-do="lnCopy" data-i="${i}" aria-label="نسخ البند ${i + 1}">${icon('plus')}</button><button class="ib red" data-do="lnDel" data-i="${i}" aria-label="حذف البند ${i + 1}">${icon('del')}</button></div></div>`;
}
page('write', {
  title: id => id === 'new' ? 'طلبية جديدة' : 'تعديل ' + order(id).no, back: 'orders', tab: 'orders', form: true, ok: id => id === 'new' ? can('add') : !!order(id) && editable(order(id)),
  view(id, from) {
    if (from) { dr.copy(from); history.replaceState(history.state, '', '#write/new'); }
    const D = id === 'new' ? dr.resume() : dr.open(id), N = isCust() ? [] : custNames(); if (!D.lines.length) D.lines.push(openLine = dr.line());
    return h`${!isCust() && h`<div class="two"><button class="btn sec" data-do="readImg">${icon('cam')}قراءة من صورة</button><button class="btn sec" data-do="readText">${icon('paste')}لصق من الإكسل</button></div>`}${D.pics && h`<button class="btn sec" data-do="draftPics">${icon('eye')}عرض صورة الطلبية</button>`}
      <section class="card grid top">
        ${isCust() ? '' : f('الزبون', h`<input data-in="dCust" value="${D.cust}" list="cu" autocomplete="off"><datalist id="cu">${N.map(n => h`<option value="${n}">`)}</datalist>`, 'w2')}
        ${isMgr() && f('الهاتف', h`<input data-in="d" data-k="phone" inputmode="tel" value="${D.phone}">`)}
        ${isMgr() && f('التاريخ', h`<input type="date" data-in="d" data-k="date" value="${D.date}">`)}
        ${isMgr() && D.id && f(`النخب (${st.cfg.cur})`, h`<input data-in="d" data-k="rejects" inputmode="decimal" value="${D.rejects}">`)}
        ${f('ملاحظة', h`<textarea data-in="d" data-k="note" rows="1">${D.note}</textarea>`, 'w2')}</section>
      <h2 class="sec">البنود <small>${D.lines.length}</small></h2>
      ${st.cat.length ? h`<div class="lns">${D.lines.map(lineForm)}</div><div class="two"><button class="btn sec" data-do="qgOpen">${icon('bolt')}إدخال سريع</button><button class="btn sec" data-do="lnAdd">${icon('plus')}بند مفصّل</button></div>` : empty('لا توجد أصناف معرّفة بعد.')}
      <datalist id="cl">${clauses(D.cust).map(c => h`<option value="${c}">`)}</datalist>
      <footer class="save"><div id="sums">${sumBar()}</div><div>${D.dirty && !D.id && h`<button class="btn sec red" data-do="dropAsk" aria-label="تجاهل الطلبية">${icon('del')}</button>`}${D.id || isProd() ? '' : h`<button class="btn sec" data-do="save">حفظ كمسودة</button>`}<button class="btn" data-do="save" data-a="${D.id && D.status !== S.draft ? '' : '1'}">${D.id ? D.status === S.draft ? 'حفظ وإرسال' : 'حفظ' : 'إرسال الطلبية'}</button></div></footer>`;
  }
});
const L = el => dr.D.lines[el.dataset.i], sums = () => { $('#sums').innerHTML = sumBar(); };
const last = () => { render(true); const n = [...document.querySelectorAll('.ln')].at(-1); n?.scrollIntoView({ block: 'center', behavior: 'smooth' }); n?.querySelector('select')?.focus({ preventScroll: true }); };
on({
  d(v, el) { dr.D[el.dataset.k] = v; dr.touch(); if (el.dataset.k === 'rejects') sums(); },
  dCust(v) { const known = custNames().includes(v.trim()), D = dr.D; D.cust = v; if (known && !D.id) { D.phone = custPhone(v.trim()); const p = $('[data-k=phone]'); if (p) p.value = D.phone; } dr.touch(); },
  ln(v, el) { L(el)[el.dataset.k] = v; dr.touch(); sums(); const t = $(`[data-t="${el.dataset.i}"]`); if (t) t.innerHTML = money(toNum(L(el).qty) * toNum(L(el).price)); },
  lnGrp(v, el) { const l = L(el); l.grp = v; if (v && l.item && grpOf(l.item) !== v) Object.assign(l, { item: '', size: '', color: '', weight: '', price: '' }); dr.touch(); render(true); },
  lnItem(v, el) { const l = L(el), z = v ? sizes(v) : []; Object.assign(l, { item: v, size: '', color: '', weight: '', price: '' }); if (v) l.grp = grpOf(v); if (z.length === 1) pickSize(l, z[0]); dr.touch(); render(true); $(`[data-i="${el.dataset.i}"][data-${z.length === 1 ? 'k=qty' : 'ch=lnSize'}]`)?.focus({ preventScroll: true }); },
  lnSize(v, el) { pickSize(L(el), v); dr.touch(); render(true); $(`[data-i="${el.dataset.i}"][data-k=qty]`)?.focus({ preventScroll: true }); },
  lnOpen(a, el) { openLine = L(el); render(true); }, lnAdd() { dr.D.lines.push(openLine = dr.line()); dr.touch(); last(); },
  lnCopy(a, el) { const { id, ...l } = L(el); dr.D.lines.splice(+el.dataset.i + 1, 0, openLine = { ...l, size: '', qty: '', color: '' }); dr.touch(); render(true); },
  lnDel(a, el) { dr.D.lines.splice(el.dataset.i, 1); dr.touch(); render(true); },
  dropAsk: () => ask('تجاهل الطلبية', 'يُمسح كل ما كتبته في هذه الطلبية.', 'مسح', 'dropGo'), dropGo() { dr.drop(); closeBox(); back('orders'); },
  async save(send) { const isNew = !dr.D.id, id = await dr.save(!!send); if (id) { toast(send && isNew ? 'أُرسلت الطلبية' : 'تم الحفظ'); isNew ? swap('order', id) : back('order', id); } }
});

// ——— إدخال سريع: كل قياسات الصنف وألوانه في شبكة واحدة ———
let qq = '', Q = null;
const same = (l, z, c) => l.item === Q && l.size === z && (l.color || '') === (c || '') && !l.clause && !l.ref;
const qItems = () => { const c = dr.D.cust.trim(), U = usual(c), I = items('', c), S = [...U.filter(i => I.includes(i)), ...I.filter(i => !U.includes(i))].filter(i => !qq || has(i + ' ' + grpOf(i), qq)); return S.length ? S.slice(0, 40).map(i => { const n = dr.D.lines.filter(l => l.item === i).reduce((a, l) => a + toNum(l.qty), 0); return h`<button class="row" data-do="qgItem" data-a="${i}"><span class="g"><b>${i}</b><small>${sizes(i).join(' · ')}</small></span>${n > 0 && h`<b class="grn">${fmt(n)}</b>`}</button>`; }) : empty('لا توجد نتيجة.'); };
on({
  qgOpen() { qq = ''; Q = null; box('إدخال سريع', h`<label class="find">${icon('find')}<input type="search" data-in="qgFind" placeholder="ابحث عن صنف" aria-label="ابحث عن صنف"></label><div class="rows" id="qgl">${qItems()}</div>`); },
  qgFind(v) { qq = v; $('#qgl').innerHTML = h`${qItems()}`; },
  qgItem(i) { Q = i; const c = dr.D.cust.trim(); box(i, h`<form class="qg" data-go="qgGo">${sizes(i).flatMap(z => colors(i, z).map(k => { const was = dr.D.lines.find(l => same(l, z, k)), last = lastQty(c, i, z)[0]; return h`<label class="row q"><span class="g"><b>${ltr(z)}</b><small>${k}${last && ` · آخر مرة ${fmt(last)}`}</small></span><input name="${z}␟${k}" inputmode="decimal" autocomplete="off" value="${was?.qty}" placeholder="0"></label>`; }))}<div class="two"><button type="button" class="btn sec" data-do="qgOpen">صنف آخر</button><button class="btn">إضافة</button></div></form>`); $('.qg input').focus(); },
  qgGo(d) {
    const D = dr.D; let n = 0; for (const k in d) { const [z, c] = k.split('␟'), q = toNum(d[k]), was = D.lines.find(l => same(l, z, c)); if (was) { if (q) was.qty = q; else D.lines.splice(D.lines.indexOf(was), 1); n++; } else if (q) { const l = pickSize({ ...dr.line(), item: Q, grp: grpOf(Q) }, z); l.color = c; D.lines.push({ ...l, qty: q }); n++; } }
    if (!n) return toast('اكتب كمية واحدة على الأقل', true); D.lines = D.lines.filter(l => l.item || toNum(l.qty)); dr.touch(); render(true); act('qgOpen'); toast('أُضيف');
  }
});
