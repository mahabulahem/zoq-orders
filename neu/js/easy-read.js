// الوضع السهل: مراجعة ما قُرئ من الصورة، كل بند بخطوة، وكل تعديل بشاشة، والصورة فوقها دائماً
import { h, $, toNum, uniq, ltr, fmt, sum, dz, has, norm } from './util.js';
import { st, isMgr, isCust, sizes, colors, groups, usual, lastQty } from './state.js';
import { page, on, go, swap, render, toast, empty } from './app.js';
import { icon } from './icons.js';
import { pane, paneOn, spot, pics, noPic } from './photo.js';
import { M, keep, NAME, cands, words, sizeText, isWhite, issues, tableIssues, iss, addRow, setItem } from './read.js';
import { big, hd, pad, padSet, padVal } from './easy.js';
import * as dr from './draft.js';

let q = '';
const at = () => +location.hash.split('/')[1], X = () => M.rows[at()], home = () => swap('eread', at());
const lab = x => x.item && x.size && !x.neu ? colors(x.item, x.size) : [], labOf = x => x.color ?? (isWhite(x.r.color) ? 'أبيض' : 'ملون');
const cell = (k, name, v, cls = '', tag = '') => h`<button class="${cls}" data-do="erF" data-a="${k}"><small>${name}${tag}</small><b>${v || '—'}</b></button>`;
const field = (name, t, v, more = '') => h`<input class="ezin" name="${name}" value="${v}" placeholder="${t}" aria-label="${t}" autocomplete="off" ${more}>`;
const done = b => h`<button class="ezb star mid"><span><b>${b}</b></span></button>`;
function row(x) {
  const w = k => x.doubt.has(k) ? 'warn' : '', raw = (k, c = '') => cell(k, NAME[k], k === 'clause' && x.r[k] ? ltr(x.r[k]) : x.r[k], `${c} ${w(k)}`), long = k => x.r[k].length > 16 ? 'w2' : '', L = lab(x);
  return h`${iss(issues(x))}<div class="erf">${cell(x.neu ? 'neu' : 'pick', 'الصنف', x.item, 'w2' + (x.item ? '' : ' miss'), x.sure || x.mine ? '' : x.neu ? h`<em class="amb">جديد</em>` : x.item ? h`<em class="amb">تأكّد</em>` : h`<em class="red">اختر</em>`)}
    ${cell('qty', 'الكمية', toNum(x.qty) > 0 && dz(toNum(x.qty)), 'q ' + (toNum(x.qty) > 0 ? w('qty') : 'miss'))}${cell(x.neu ? 'neu' : 'size', 'القياس', x.size && ltr(x.size), x.size ? '' : 'miss')}
    ${raw('clause')}${raw('color', long('color'))}${L.length > 1 && cell('lab', 'لون المعمل', labOf(x))}${x.neu && isMgr() && cell('neu', 'السعر', toNum(x.price) > 0 && ltr(st.cfg.cur + fmt(toNum(x.price))))}
    ${['yarn', 'elastic', 'pack', 'pattern'].map(k => raw(k, long(k)))}${raw('item', 'w2')}${(x.r.extra || x.doubt.has('extra')) && raw('extra', 'w2')}${sizeText(x.r) && h`<button class="w2" disabled><small>المقاسات</small><b>${sizeText(x.r)}</b></button>`}</div>
    ${big('erSkip', '', 'del', 'حذف هذا البند', '', 'no')}<footer class="save">${big('erNext', '', 'ok', 'صحيح، التالي', '', 'star mid')}</footer>`;
}
const list = x => { const w = words(x.r.item), hit = i => words(i).filter(t => w.includes(t)).length, I = uniq(cands(M.cust).map(c => c.item)), U = usual(M.cust), L = I.filter(i => !q || has(i, q)).sort((a, b) => (b === x.item) - (a === x.item) || hit(b) - hit(a) || U.includes(b) - U.includes(a)); return L.length ? L.map(i => big('erItem', i, '', i, '', i === x.item && !x.neu ? 'done' : '')) : empty('لا توجد نتيجة.'); };
const ask = {
  pick: x => h`${hd('ما الصنف عندنا؟', x.r.item)}<label class="find">${icon('find')}<input type="search" data-in="erFind" value="${q}" placeholder="ابحث عن صنف" aria-label="ابحث عن صنف" enterkeyhint="search"></label>${big('erNew', '', 'plus', 'صنف جديد', x.r.item)}<div class="ezg" id="list">${list(x)}</div>`,
  neu: x => h`${hd('الصنف الجديد', x.r.item)}<form class="ezg" data-go="erNeu">${field('item', 'اسم الصنف', x.item, 'required')}${field('size', 'القياس', x.size, 'required list="ers"')}${field('grp', 'المجموعة', x.grp, 'list="erg"')}${isMgr() && h`${field('price', `السعر (${st.cfg.cur})`, x.price, 'inputmode="decimal"')}${field('weight', 'الوزن (غ/دزينة)', x.weight, 'inputmode="decimal"')}`}${done('حفظ')}</form>${big('erF', 'pick', 'sock', 'اختيار صنف موجود')}
    <datalist id="ers">${uniq(st.cat.map(c => c.size)).map(z => h`<option value="${z}">`)}</datalist><datalist id="erg">${groups().map(g => h`<option value="${g}">`)}</datalist>`,
  size: x => h`${hd('أي قياس؟', x.item)}<div class="ezg c2">${sizes(x.item).map(z => big('erSize', z, '', ltr(z), '', 'mid' + (z === x.size ? ' done' : '')))}</div>`,
  lab: x => h`${hd('أي لون في المعمل؟', x.r.color)}<div class="ezg c2">${lab(x).map(c => big('erLab', c, '', c, '', 'mid' + (c === labOf(x) ? ' done' : '')))}</div>`,
  qty: x => h`${hd('كم دزينة؟', x.item)}${pad(x.item && !x.neu ? lastQty(M.cust, x.item, x.size) : [], 'erQty', 'حفظ')}`
};
const text = (x, k) => { const V = uniq(M.rows.filter(y => y !== x).map(y => y.r[k])).filter(v => v && v !== x.r[k]).slice(0, 8); return h`${hd(k === 'item' ? 'ما الاسم في الصورة؟' : `ما ${{ clause: 'رقم البند', extra: 'المعلومات الأخرى' }[k] || NAME[k]}؟`)}<form class="ezg" data-go="erText">${field('v', NAME[k], x.r[k], k === 'clause' ? 'dir="ltr" autocapitalize="none" spellcheck="false"' : '')}${done('حفظ')}</form>${k !== 'clause' && V.length > 0 && h`<div class="chips">${V.map(v => h`<button class="chip" data-do="erPut" data-a="${v}">${v}</button>`)}</div>`}`; };
function end() {
  const L = M.rows.filter(x => x.on), G = Object.keys(M.refs);
  return h`${hd('هل اكتملت الطلبية؟', h`${M.cust} · ${dz(sum(L, x => toNum(x.qty)))}`)}${G.map(i => iss(tableIssues(+i)))}
    ${G.map(i => h`<label class="f"><span>رقم الطلبية${G.length > 1 && ` (الصورة ${+i + 1})`}</span><input class="ezin" data-in="rdRef" data-i="${i}" value="${M.refs[i]}" dir="ltr"></label>`)}
    <div class="ezrows">${M.rows.map((x, i) => h`<button class="ezrow ${!x.on && 'offl'}" data-do="erOpen" data-a="${i}"><span><small>${ltr(x.r.clause)}${x.size && h` · ${ltr(x.size)}`}</small><b>${x.item || x.r.item}</b></span><b>${x.on ? fmt(toNum(x.qty)) : 'محذوف'}</b></button>`)}</div>
    ${big('erAdd', '', 'plus', 'إضافة بند ناقص')}<footer class="save">${big('rdGo', '', 'ok', 'نعم، التالي', '', 'star mid')}</footer>`;
}
page('eread', {
  title: i => i === 'end' ? 'مراجعة الصورة' : `البند ${+i + 1} من ${M.rows.length}`, tab: 'e', form: true,
  up: (i, k) => k ? `eread/${i}` : i === 'end' ? `eread/${M.rows.length - 1}` : +i > 0 ? `eread/${i - 1}` : 'e',
  ok: (i, k) => !!M && !isCust() && !!(dr.D || dr.resume()) && (i === 'end' || !!M.rows[i]) && (!k || !!ask[k] || !!NAME[k]),
  view(i, k) {
    M.at = i; keep(); const x = M.rows[i];
    return h`<div class="rd er ${k === 'qty' && 'erq'} ${noPic && 'nopic'}">${pics.length > 0 && pane(pics, true)}<div class="erp" aria-hidden="true">${M.rows.map((y, j) => h`<i class="${j === +i ? 'at' : y.seen || !y.on ? 'ok' : ''}"></i>`)}</div>${i === 'end' ? end() : k ? ask[k] ? ask[k](x) : text(x, k) : row(x)}</div>`;
  },
  after(i, k) { paneOn(); const x = M.rows[i]; if (x && $('.phs')) spot(x.img, x.box, M.cols[x.img]?.[{ pick: 'item', neu: 'item' }[k] || k]); if (NAME[k] && !ask[k]) $('form .ezin').focus({ preventScroll: true }); }
});
// الصنف نفسه في أسطر لم تُراجع بعد يأخذ الاختيار نفسه
const twins = x => M.rows.filter(y => y !== x && y.on && !y.seen && !y.mine && norm(y.r.item) === norm(x.r.item) && norm(y.r.yarn) === norm(x.r.yarn));
const next = i => { const n = M.rows.findIndex((y, j) => j > i && y.on && !y.seen); go('eread', n < 0 ? 'end' : n); };
on({
  erF(k) { q = ''; if (k === 'qty') padSet(toNum(X().qty) > 0 ? String(toNum(X().qty)) : ''); go('eread', at(), k); },
  erOpen(i) { M.rows[i].on = true; go('eread', i); },
  erNext() {
    const x = X(), miss = !(toNum(x.qty) > 0) ? ['qty', 'اكتب الكمية'] : !x.item ? ['pick', 'اختر الصنف'] : !String(x.size).trim() ? [x.neu ? 'neu' : 'size', 'اختر القياس'] : null;
    if (miss) { padSet(''); q = ''; go('eread', at(), miss[0]); return toast(miss[1], true); } x.on = x.seen = true; x.doubt.clear(); next(at());
  },
  erSkip() { X().on = false; next(at()); }, erAdd: () => go('eread', addRow()),
  erFind(v) { q = v; $('#list').innerHTML = h`${list(X())}`; },
  erItem(v) { const x = X(), T = twins(x).filter(y => norm(y.r.color) === norm(x.r.color)); for (const y of [x, ...T]) setItem(y, v); for (const y of T) y.mine = false; sizes(v).length > 1 ? swap('eread', at(), 'size') : home(); },
  erNew() { if (!X().neu) setItem(X(), '+'); swap('eread', at(), 'neu'); },
  erNeu(f) {
    const x = X(), was = x.size, v = Object.fromEntries(['item', 'size', 'grp', 'price', 'weight'].filter(k => k in f).map(k => [k, f[k].trim()])); if (!v.item || !v.size) return toast('اكتب اسم الصنف وقياسه', true);
    for (const y of twins(x)) if (y.neu) Object.assign(y, v, { size: y.size === was ? v.size : y.size }); Object.assign(x, v, { neu: true, mine: true }); home();
  },
  erSize(z) { const x = X(); x.size = z; x.mine = true; home(); }, erLab(c) { X().color = c; home(); },
  erQty() { if (!(toNum(padVal()) > 0)) return toast('اكتب الكمية', true); const x = X(); x.qty = toNum(padVal()); x.doubt.delete('qty'); home(); },
  erText(f) { const x = X(), k = location.hash.split('/')[2], v = f.v.trim(); if (x.neu && !x.mine && k === 'item' && v) x.item = v; x.r[k] = v; x.doubt.delete(k); x.auto = x.auto.filter(a => a !== k); home(); },
  erPut(v) { $('form .ezin').value = v; $('form').requestSubmit(); }
});
