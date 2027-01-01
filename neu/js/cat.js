// الأصناف والأسعار
import { h, $, fmt, ltr, uniq, has, toNum, latin } from './util.js';
import { st, isMgr, isProd, isCust, can, easy, groups, sizes, custNames } from './state.js';
import { page, on, act, call, go, link, back, render, toast, ask, box, closeBox, shine, money, empty } from './app.js';
import { icon } from './icons.js';
import { opt, f } from './write.js';
import { swipe } from './swipe.js';

let q = '', flt = ''; // flt: مجموعة، أو @price و@weight و@off
const sgn = v => (/^\s*[-−]/.test(latin(v)) || /[-−]\s*$/.test(latin(v)) ? -1 : 1) * toNum(v);
const adm = () => isMgr() && can('admin');
const of = item => st.cat.filter(c => c.item === item);
const lack = { '@price': R => R.some(r => !(+r.price > 0)), '@weight': R => R.some(r => !(+r.weight > 0)) };
const shown = () => uniq(st.cat.map(c => c.item)).filter(i => { const R = of(i), on = R.some(r => r.active); return (flt === '@off' ? !on : on && (!flt || (lack[flt] ? lack[flt](R) : R[0].grp === flt))) && (!q || has(i + ' ' + R[0].grp + ' ' + R[0].cust, q)); });
function list() {
  const I = shown(); if (!I.length) return empty(st.cat.length ? 'لا توجد نتيجة.' : 'لا توجد أصناف بعد.');
  return uniq(I.map(i => of(i)[0].grp)).map(g => h`<h2 class="sec">${g || 'بلا مجموعة'}</h2><div class="rows">${I.filter(i => of(i)[0].grp === g).map(i => {
    const R = of(i), P = R.map(r => +r.price), a = Math.min(...P), b = Math.max(...P), body = h`<span class="g"><b>${i}</b><small>${R.map((r, k) => h`${k > 0 && ' · '}${ltr(r.size)}`)}</small>${isMgr() && (R[0].cust || lack['@price'](R) || lack['@weight'](R)) && h`<small>${R[0].cust && R[0].cust + ' فقط'} ${[lack['@price'](R) && 'السعر', lack['@weight'](R) && 'الوزن'].some(Boolean) && h`<em class="amb">ينقصه ${[lack['@price'](R) && 'السعر', lack['@weight'](R) && 'الوزن'].filter(Boolean).join(' و')}</em>`}</small>`}</span>${!isProd() && h`<span class="e"><b>${money(a)}</b>${b > a && h`<small>حتى ${money(b)}</small>`}</span>`}`;
    return adm() ? swipe(h`<a class="row" data-k0="${i}" href="${link('item', i)}">${body}</a>`, [['catCopy', 'نسخ', 'copy', 'gold', i], R[0].active ? ['catOff', 'إيقاف', 'x', '', i] : ['catOff', 'تفعيل', 'ok', 'blue', i, '1'], ['go', 'تعديل', 'edit', 'blue', 'item', i]]) : h`<div class="row">${body}</div>`;
  })}</div>`);
}
page('items', {
  title: 'الأصناف', tab: 'items', both: true,
  view: () => { const A = uniq(st.cat.map(c => c.item)), on = A.filter(i => of(i).some(r => r.active)), chip = (k, t, n) => n > 0 && h`<button class="chip" aria-pressed="${String(flt === k)}" data-do="catFlt" data-a="${k}">${t} <b>${n}</b></button>`; return h`<div class="tools"><label class="find">${icon('find')}<input type="search" data-in="catFind" value="${q}" placeholder="صنف أو مجموعة" aria-label="بحث في الأصناف"></label>${adm() && h`<button class="btn" data-do="catAdd">${icon('plus')}صنف</button>`}</div>${A.length > 6 && h`<div class="chips">${chip('', 'الكل', on.length)}${adm() && h`${chip('@price', 'ينقصه السعر', on.filter(i => lack['@price'](of(i))).length)}${chip('@weight', 'ينقصه الوزن', on.filter(i => lack['@weight'](of(i))).length)}`}${groups().map(g => chip(g, g, on.filter(i => of(i)[0].grp === g).length))}${adm() && chip('@off', 'موقوف', A.length - on.length)}</div>`}${adm() && on.length > 0 && h`<button class="btn sec" data-do="catBulk">${icon('tag')}تغيير الأسعار دفعة واحدة</button>`}<div id="list">${list()}</div>`; }
});
let C = null;
const blank = () => ({ size: '', weight: '', price: '', cost: '', color: null, spx: '', pol: '' });
page('item', {
  title: i => i || 'صنف جديد', back: 'items', tab: 'items', both: true, form: true, ok: i => adm() && (!i || of(i).length > 0),
  view(i = '') {
    if (!C || C.orig !== i) { const R = of(i); C = { orig: i, on: !i || R[0].active, item: i, grp: R[0]?.grp || '', cust: R[0]?.cust || '', rows: i ? R.map(r => ({ ...r })) : [blank()] }; }
    const n = (k, r, j, t) => f(t, h`<input data-in="catR" data-i="${j}" data-k="${k}" inputmode="decimal" value="${r[k] ?? ''}">`), pc = (k, r, j, t) => f(t, h`<input data-in="catR" data-i="${j}" data-k="${k}" inputmode="decimal" value="${r[k] ?? ''}" placeholder="${st.cfg[k]}">`);
    return h`<section class="card grid top">${f('اسم الصنف', h`<input data-in="catH" data-k="item" value="${C.item}">`, 'w2')}${f('المجموعة', h`<input data-in="catH" data-k="grp" value="${C.grp}" list="gl"><datalist id="gl">${groups().map(g => h`<option value="${g}">`)}</datalist>`)}${f('لأي زبون', h`<select data-ch="catH" data-k="cust">${opt(custNames(), C.cust, 'كل الزبائن')}</select>`)}</section>
      <h2 class="sec">القياسات <small>${C.rows.length}</small></h2><div class="lns">${C.rows.map((r, j) => h`<div class="ln"><i class="no">${j + 1}</i><div class="grid">${f('القياس', h`<input data-in="catR" data-i="${j}" data-k="size" value="${r.size}">`)}${n('weight', r, j, 'الوزن (غ/دزينة)')}${n('price', r, j, 'السعر')}${n('cost', r, j, 'الكلفة')}${f('اللون', h`<select data-ch="catR" data-i="${j}" data-k="color"><option value="">يُختار بالطلبية</option>${opt(['أبيض', 'ملون'], r.color || '')}</select>`)}${pc('spx', r, j, 'السباندكس')}${pc('pol', r, j, 'البولستر')}</div><div class="lnx"><button class="ib red" data-do="catRm" data-i="${j}" aria-label="حذف القياس">${icon('del')}</button></div></div>`)}</div>
      <button class="btn sec" data-do="catRow">${icon('plus')}إضافة قياس</button>
      <footer class="save"><div></div><div>${i && h`<button class="btn sec red" data-do="catDel" aria-label="حذف الصنف">${icon('del')}</button><button class="btn sec" data-do="catCopy" data-a="${i}">نسخ</button><button class="btn sec" data-do="catOff" data-a="${i}" data-b="${C.on ? '' : '1'}">${C.on ? 'إيقاف' : 'تفعيل'}</button>`}<button class="btn" data-do="catSave">حفظ</button></div></footer>`;
  }
});
on({
  catFind(v) { q = v; $('#list').innerHTML = h`${list()}`; }, catH(v, el) { C[el.dataset.k] = v; }, catR(v, el) { C.rows[el.dataset.i][el.dataset.k] = v; },
  catRow() { const p = C.rows.at(-1); C.rows.push({ ...blank(), ...(p && { weight: p.weight, price: p.price, cost: p.cost, color: p.color, spx: p.spx, pol: p.pol }) }); render(true); }, catRm(a, el) { C.rows.splice(el.dataset.i, 1); render(true); },
  async catSave() {
    const R = C.rows.filter(r => String(r.size).trim()), dup = R.length !== uniq(R.map(r => String(r.size).trim())).length; if (!C.item.trim() || !R.length) return toast('اكتب اسم الصنف وقياساً واحداً على الأقل', true); if (dup) return toast('يوجد قياس مكرر', true);
    const o = v => v === '' || v == null ? '' : toNum(v);
    if (await call('catSave', C.orig, C.item, R.map(r => ({ size: r.size, weight: toNum(r.weight), price: toNum(r.price), cost: o(r.cost), color: r.color, spx: o(r.spx), pol: o(r.pol), note: r.note })), C.grp, C.cust)) { shine(C.item.trim()); C = null; flt = ''; q = ''; toast('حُفظ الصنف'); back('items'); }
  },
  catAdd() { C = null; go('item'); }, catFlt(k) { flt = flt === k ? '' : k; render(true); },
  catCopy(i) { const R = of(i); C = { orig: '', on: true, item: i + ' (نسخة)', grp: R[0].grp, cust: R[0].cust, rows: R.map(({ id, ...r }) => ({ ...r })) }; go('item'); },
  async catOff(i, el) { const on = !!el.dataset.b; if (await call('catShow', i, on)) { C = null; toast(on ? 'عاد الصنف إلى الطلبيات' : 'أُوقف الصنف، ولا يظهر في الطلبيات الجديدة'); location.hash.startsWith('#items') ? render(true) : back('items'); } },
  catBulk() { const L = shown(); if (!L.length) return; box('تغيير الأسعار', h`<p class="lead">${L.length} صنف${flt || q ? ' من المعروض الآن' : ''}</p><form data-go="catBulkGo"><div class="two">${f('نسبة ٪', h`<input name="pct" data-in="catSee" placeholder="5 أو -5" dir="ltr" autocomplete="off">`)}${f(`أو مبلغ (${st.cfg.cur})`, h`<input name="add" data-in="catSee" placeholder="0.25 أو -0.25" dir="ltr" autocomplete="off">`)}</div><div class="rows" id="see"></div><button class="btn">تغيير الأسعار</button></form>`); act('catSee'); },
  catSee() { const F = $('#box form'), p = sgn(F.pct.value), a = sgn(F.add.value), R = shown().flatMap(of).filter(r => +r.price > 0); $('#see').innerHTML = h`${R.slice(0, 5).map(r => h`<div class="row"><span class="g"><b>${r.item}</b><small>${ltr(r.size)}</small></span><b>${money(r.price)}${(p || a) ? h` ← ${money(Math.round((r.price * (1 + p / 100) + a) * 100) / 100)}` : ''}</b></div>`)}`; },
  async catBulkGo(d) { const L = shown().filter(i => of(i).every(r => +r.price > 0)); if (!L.length) return toast('لا يوجد سعر لتغييره', true); if (await call('catPrice', L, { pct: sgn(d.pct), add: sgn(d.add) })) { closeBox(); render(true); toast('تغيّرت الأسعار'); } },
  catDel: () => ask('حذف الصنف', `يُحذف «${C.orig}» بكل قياساته. الطلبيات القديمة لا تتأثر.`, 'حذف', 'catDelGo'), async catDelGo() { closeBox(); if (await call('catDrop', C.orig)) { C = null; toast('حُذف الصنف'); back('items'); } }
});
