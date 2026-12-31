// الأصناف والأسعار
import { h, $, fmt, ltr, uniq, has, toNum } from './util.js';
import { st, isMgr, isProd, isCust, can, groups, sizes } from './state.js';
import { page, on, call, go, link, back, render, toast, ask, closeBox, money, empty } from './app.js';
import { icon } from './icons.js';
import { opt, f } from './write.js';

let q = '';
const adm = () => isMgr() && can('admin');
const of = item => st.cat.filter(c => c.item === item);
function list() {
  const I = uniq(st.cat.map(c => c.item)).filter(i => !q || has(i + ' ' + of(i)[0].grp + ' ' + of(i)[0].cust, q)); if (!I.length) return empty(st.cat.length ? 'لا توجد نتيجة.' : 'لا توجد أصناف بعد.');
  return uniq(I.map(i => of(i)[0].grp)).map(g => h`<h2 class="sec">${g || 'بلا مجموعة'}</h2><div class="rows">${I.filter(i => of(i)[0].grp === g).map(i => {
    const R = of(i), P = R.map(r => +r.price), a = Math.min(...P), b = Math.max(...P), body = h`<span class="g"><b>${i}</b><small>${R.map((r, k) => h`${k > 0 && ' · '}${ltr(r.size)}`)}</small>${isMgr() && (R[0].cust || R.some(r => !(+r.weight > 0))) && h`<small>${R[0].cust && R[0].cust + ' فقط'} ${R.some(r => !(+r.weight > 0)) && h`<em class="amb">ينقصه الوزن</em>`}</small>`}</span>${!isProd() && h`<span class="e"><b>${money(a)}</b>${b > a && h`<small>حتى ${money(b)}</small>`}</span>`}`;
    return adm() ? h`<a class="row" href="${link('item', i)}">${body}</a>` : h`<div class="row">${body}</div>`;
  })}</div>`);
}
page('items', {
  title: 'الأصناف', tab: 'items', both: true,
  view: () => h`<div class="tools"><label class="find">${icon('find')}<input type="search" data-in="catFind" value="${q}" placeholder="صنف أو مجموعة" aria-label="بحث في الأصناف"></label>${adm() && h`<a class="btn" href="${link('item')}">${icon('plus')}صنف جديد</a>`}</div><div id="list">${list()}</div>`
});
let C = null;
const blank = () => ({ size: '', weight: '', price: '', cost: '', color: null, spx: '', pol: '' });
page('item', {
  title: i => i || 'صنف جديد', back: 'items', tab: 'items', both: true, form: true, ok: i => adm() && (!i || of(i).length > 0),
  view(i = '') {
    if (!C || C.orig !== i) { const R = of(i); C = { orig: i, item: i, grp: R[0]?.grp || '', cust: R[0]?.cust || '', rows: i ? R.map(r => ({ ...r })) : [blank()] }; }
    const n = (k, r, j, t) => f(t, h`<input data-in="catR" data-i="${j}" data-k="${k}" inputmode="decimal" value="${r[k] ?? ''}">`), pc = (k, r, j, t) => f(t, h`<input data-in="catR" data-i="${j}" data-k="${k}" inputmode="decimal" value="${r[k] ?? ''}" placeholder="${st.cfg[k]}">`);
    return h`<section class="card grid top">${f('اسم الصنف', h`<input data-in="catH" data-k="item" value="${C.item}">`, 'w2')}${f('المجموعة', h`<input data-in="catH" data-k="grp" value="${C.grp}" list="gl"><datalist id="gl">${groups().map(g => h`<option value="${g}">`)}</datalist>`)}${f('لأي زبون', h`<select data-ch="catH" data-k="cust">${opt(uniq(st.users.map(u => u.cust).filter(Boolean)), C.cust, 'كل الزبائن')}</select>`)}</section>
      <h2 class="sec">القياسات <small>${C.rows.length}</small></h2><div class="lns">${C.rows.map((r, j) => h`<div class="ln"><i class="no">${j + 1}</i><div class="grid">${f('القياس', h`<input data-in="catR" data-i="${j}" data-k="size" value="${r.size}">`)}${n('weight', r, j, 'الوزن (غ/دزينة)')}${n('price', r, j, 'السعر')}${n('cost', r, j, 'الكلفة')}${f('اللون', h`<select data-ch="catR" data-i="${j}" data-k="color"><option value="">يُختار بالطلبية</option>${opt(['أبيض', 'ملون'], r.color || '')}</select>`)}${pc('spx', r, j, 'السباندكس')}${pc('pol', r, j, 'البولستر')}</div><div class="lnx"><button class="ib red" data-do="catRm" data-i="${j}" aria-label="حذف القياس">${icon('del')}</button></div></div>`)}</div>
      <button class="btn sec" data-do="catRow">${icon('plus')}إضافة قياس</button>
      <footer class="save"><div></div><div>${i && h`<button class="btn sec red" data-do="catDel">حذف الصنف</button>`}<button class="btn" data-do="catSave">حفظ</button></div></footer>`;
  }
});
on({
  catFind(v) { q = v; $('#list').innerHTML = h`${list()}`; }, catH(v, el) { C[el.dataset.k] = v; }, catR(v, el) { C.rows[el.dataset.i][el.dataset.k] = v; },
  catRow() { const p = C.rows.at(-1); C.rows.push({ ...blank(), ...(p && { weight: p.weight, price: p.price, cost: p.cost, color: p.color, spx: p.spx, pol: p.pol }) }); render(true); }, catRm(a, el) { C.rows.splice(el.dataset.i, 1); render(true); },
  async catSave() {
    const R = C.rows.filter(r => String(r.size).trim()), dup = R.length !== uniq(R.map(r => String(r.size).trim())).length; if (!C.item.trim() || !R.length) return toast('اكتب اسم الصنف وقياساً واحداً على الأقل', true); if (dup) return toast('يوجد قياس مكرر', true);
    const o = v => v === '' || v == null ? '' : toNum(v);
    if (await call('catSave', C.orig, C.item, R.map(r => ({ size: r.size, weight: toNum(r.weight), price: toNum(r.price), cost: o(r.cost), color: r.color, spx: o(r.spx), pol: o(r.pol), note: r.note })), C.grp, C.cust)) { C = null; toast('حُفظ الصنف'); back('items'); }
  },
  catDel: () => ask('حذف الصنف', `يُحذف «${C.orig}» بكل قياساته. الطلبيات القديمة لا تتأثر.`, 'حذف', 'catDelGo'), async catDelGo() { closeBox(); if (await call('catDrop', C.orig)) { C = null; toast('حُذف الصنف'); back('items'); } }
});
