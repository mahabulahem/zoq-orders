// قراءة طلبية من صورة أو من جدول إكسل، ومراجعتها بجانب الصورة، والتعلّم من التعديلات
import { h, $, norm, toNum, uniq, ltr, fmt, sum, mem } from './util.js';
import { st, isMgr, isCust, can, easy, sizes, colors, grpOf, groups, pickSize, custNames, custPhone, linesOf, lastQty } from './state.js';
import { page, on, act, call, go, swap, render, toast, box, closeBox, back, empty } from './app.js';
import { icon } from './icons.js';
import { opt, f } from './write.js';
import { shrink, pane, paneOn, spot, setPics, pics } from './photo.js';
import * as dr from './draft.js';

const COLS = { clause: ['البند', 'الكود', 'الرمز'], item: ['الصنف', 'النوع'], yarn: ['الخيط'], elastic: ['المطاط'], pack: ['التعبئه'], color: ['اللون'], pattern: ['النقش'], qty: ['العدد', 'الكميه'], total: ['الاجمالي', 'المجموع'] };
export const NAME = { clause: 'البند', item: 'الصنف', yarn: 'الخيط', elastic: 'المطاط', pack: 'التعبئة', color: 'اللون', pattern: 'النقش', extra: 'معلومات أخرى', qty: 'الكمية' }, RAW = Object.keys(NAME).filter(k => k !== 'qty');
const val = v => { v = String(v ?? '').trim(); return ['\\', '-', '/', '—'].includes(v) ? '' : v; };
export function parse(text) {
  const rows = String(text).replace(/\r/g, '').split('\n').filter(l => l.trim()), cut = l => l.includes('\t') ? l.split('\t') : l.split(/\s{2,}|[,،]/); if (!rows.length) return [];
  const head = cut(rows[0]).map(norm), at = {}; for (const k in COLS) { const i = head.findIndex(c => COLS[k].some(n => c.includes(norm(n)))); if (i >= 0) at[k] = i; }
  const titled = Object.keys(at).length > 0; if (!titled) Object.keys(COLS).forEach((k, i) => { at[k] = i; });
  return rows.slice(titled ? 1 : 0).map(l => { const c = cut(l), g = k => at[k] === undefined ? '' : String(c[at[k]] || '').trim(); return { ...Object.fromEntries(Object.keys(COLS).map(k => [k, g(k)])), qty: toNum(g('qty')) || toNum(g('total')) }; }).filter(r => (val(r.item) || r.qty) && !/^(المجموع|الاجمالي)/.test(norm(r.clause + ' ' + r.item)));
}
// كل ما في سطر الزبون يبقى مع البند: الخيط والمطاط والتعبئة واللون والنقش والمقاسات
const spec = r => [['لون', r.color], ['خيط', r.yarn], ['مطاط', r.elastic], ['تعبئة', r.pack], ['نقش', r.pattern], ['مقاسات', sizeText(r)]].filter(([, v]) => val(v)).map(([k, v]) => `${k}: ${val(v)}`).concat(val(r.extra) || []).join(' · ');
export const sizeText = r => (Array.isArray(r.sizes) ? r.sizes : []).filter(z => z?.size).map(z => '\u200E' + z.size + (toNum(z.qty) ? `: ${toNum(z.qty)}` : '')).join('، ');
const key = r => [r.item, r.yarn, r.color, r.pattern].map(v => norm(val(v))).join('|');
export const words = s => norm(s).split(/[\s/-]+/).map(w => w.replace(/^ال/, '')).filter(w => w.length > 1 || /\d/.test(w));
export const cands = cust => st.cat.filter(c => c.active && (cust === '*' || !c.cust || c.cust === cust));
export const isWhite = c => { const L = norm(val(c)).split(/\s*[+،,]\s*/).filter(Boolean); return L.length > 0 && L.every(x => /^ابيض/.test(x)); };
// الصنف الأقرب: ما اختاره المستخدم سابقاً لهذا الزبون أولاً، ثم تشابه الكلمات والخيط واللون.
// اسم فيه كلمة لا يعرفها أي صنف عندنا هو صنف جديد
export function guess(r, cust) {
  const was = st.imap?.[cust]?.[key(r)]; if (was?.item && sizes(was.item).length) return { item: was.item, size: was.size || '', sure: true, neu: false };
  const name = words(val(r.item)), rest = words(val(r.yarn) + ' ' + val(r.pattern)), col = norm(val(r.color)), white = isWhite(r.color); let best, top = 0, full = false;
  for (const c of cands(cust)) {
    const w = words(c.item + ' ' + c.grp), n = norm(c.item + ' ' + c.color), hit = name.filter(x => w.includes(x)).length; let s = hit * 2 + rest.reduce((a, x) => a + (w.includes(x) ? /\d/.test(x) ? 1.5 : 1 : 0), 0);
    if (col) s += /ابيض/.test(n) ? white ? 1.5 : -2 : /ملون/.test(n) ? white ? -2 : 1.5 : 0; if (c.cust && c.cust === cust) s += .5; const all = hit === name.length; if (all && !full || all === full && s > top) { top = s; best = c; full = all; }
  }
  if (best && top >= 1 && full && name.length) return { item: best.item, size: best.size, sure: false, neu: false };
  return val(r.item) && cust !== '*' && !isCust() ? { ...fresh(r, cust), sure: false, neu: true } : { item: '', size: '', sure: false, neu: false };
}
// صنف جديد: القياس والمجموعة كما في أصنافنا القريبة منه (رجالي، نسائي، ولادي، وسماكة الخيط)
function fresh(r, cust) {
  const w = words(val(r.item)), C = cands(cust).length ? cands(cust) : st.cat, most = L => { const n = {}; for (const x of L) n[x] = (n[x] || 0) + 1; return Object.keys(n).sort((a, b) => n[b] - n[a])[0] || ''; }, near = C.filter(c => words(c.item).some(x => w.includes(x))), y = (norm(val(r.yarn)).match(/\d+/) || [])[0];
  const z = (Array.isArray(r.sizes) ? r.sizes : []).map(q => String(q?.size || '').trim()).filter(Boolean), a = /^\d+/.exec(z[0])?.[0], b = /(\d+)\D*$/.exec(z.at(-1))?.[1], y2 = /[a-z]+$/i.exec(z.at(-1))?.[0] || '';
  return { item: val(r.item), size: z.length > 1 && a && b ? `${a}-${b}${y2}` : z[0] || most(near.map(c => c.size)), grp: (y && groups().find(g => words(g).includes(y))) || most(near.map(c => c.grp)), price: '', weight: '' };
}

// ——— المراجعة ———
// تبقى المراجعة محفوظة على الجهاز في الوضع السهل، فلا تضيع القراءة إذا أُغلق البرنامج في منتصفها
export let M = mem.get('read'); if (M) for (const x of M.rows) x.doubt = new Set(x.doubt);
export const keep = () => mem.set('read', M && !dr.D?.id ? { ...M, rows: M.rows.map(x => ({ ...x, doubt: [...x.doubt] })) } : null);
export const dropRead = () => { M = null; keep(); };
const make = (raw, x = {}) => { const r = { ...Object.fromEntries(RAW.map(k => [k, val(raw[k])])), sizes: raw.sizes }; return { r, orig: { ...r }, img: raw.img || 0, box: raw.box, doubt: new Set(Array.isArray(raw.doubt) ? raw.doubt : []), auto: [], ...guess(r, M.cust), color: null, qty: toNum(raw.qty) || sum(raw.sizes || [], z => toNum(z.qty)) || '', on: true, mine: false, ...x }; };
export function review(rows, cust = '') {
  const v = {}; cust ||= dr.D.cust.trim(); if (!cust) { for (const r of rows) { const g = guess(r, '*'); for (const c of uniq(st.cat.filter(c => c.item === g.item && c.cust).map(c => c.cust))) v[c] = (v[c] || 0) + 1; } cust = Object.keys(v).sort((a, b) => v[b] - v[a])[0] || ''; }
  // رقم الطلبية لكل صورة: المكتوب عليها، وإلا البادئة المشتركة لأرقام البنود (jm129-14 ← jm129)
  M = { cust, refs: {}, total: {}, cols: {}, rows: [], cur: -1 };
  for (const i of uniq(rows.map(r => r.img || 0))) { const L = rows.filter(r => (r.img || 0) === i), pre = uniq(L.map(r => val(r.clause)).filter(Boolean).map(c => /^(.*?[^\s\-_/.])[\s\-_/.]+\d+$/.exec(c)?.[1] || '')); M.refs[i] = L.map(r => val(r.ref)).find(Boolean) || (pre.length === 1 ? pre[0] : ''); M.total[i] = toNum(L[0].total); M.cols[i] = L[0].cols || {}; }
  const fix = (st.learn?.[cust]?.fix || []).filter(x => x[3] > 1 && !['clause', 'qty'].includes(x[0])); // صُحّح مرتين: يُطبَّق وحده
  M.rows = rows.map(raw => { const c = { ...raw }, auto = []; for (const [k, a, b] of fix) if (val(raw[k]) === a) { c[k] = b; auto.push(k); } const x = make(c, { auto }); for (const k of auto) x.orig[k] = val(raw[k]); return x; });
  // عمود لكل قياس، والقياسات نفسها موجودة عندنا: سطر لكل قياس
  M.rows = M.rows.flatMap(x => { const z = (x.r.sizes || []).filter(z => toNum(z.qty) > 0); return z.length > 1 && !x.neu && x.item && z.every(q => sizes(x.item).includes(q.size)) ? z.map(q => ({ ...x, r: { ...x.r, sizes: [] }, orig: { ...x.orig }, doubt: new Set(x.doubt), size: q.size, qty: toNum(q.qty) })) : [x]; });
  easy() ? go('eread', 0) : go('read');
}
const pre = c => /^(.*?)[\s\-_/.]+\d+$/.exec(c)?.[1]?.toLowerCase() || '';
export function issues(x) {
  const out = [], c = x.r.clause, L = M.rows.filter(y => y.on && y.img === x.img), q = toNum(x.qty), last = x.item && !x.neu ? lastQty(M.cust, x.item, x.size) : [];
  if (!(q > 0)) out.push('الكمية غير مقروءة'); if (x.doubt.size) out.push('خط غير واضح: ' + [...x.doubt].map(k => NAME[k] || k).join('، '));
  if (c && L.some(y => y !== x && y.r.clause === c && y.r.color === x.r.color && y.size === x.size)) out.push('رقم البند مكرر');
  if (c && L.length > 2) { const P = L.map(y => pre(y.r.clause)), m = P.filter(p => p === pre(c)).length; if (m === 1 && P.some(p => P.filter(y => y === p).length > 1)) out.push('رقم البند لا يشبه باقي البنود'); }
  if (!c && L.some(y => y.r.clause)) out.push('رقم البند ناقص');
  const old = c && !dr.D?.id && st.orders.find(o => o.cust === M.cust && linesOf(o.id).some(l => l.clause === c)); if (old) out.push(`هذا البند موجود في الطلبية ${old.no}`);
  if (last.length && (q > 4 * Math.max(...last) || q * 6 < Math.min(...last))) out.push(`الكمية بعيدة عن المعتاد (آخر مرة ${fmt(last[0])})`);
  if (x.auto.length) out.push('صُحّح كما في المرات السابقة: ' + x.auto.map(k => NAME[k]).join('، '));
  return out;
}
export function tableIssues(img) {
  const L = M.rows.filter(x => x.on && x.img === img), out = [], t = M.total[img], q = Math.round(sum(L, x => toNum(x.qty)) * 100) / 100; if (t && t !== q) out.push(`مجموع الجدول ${fmt(t)}، والمقروء ${fmt(q)}`);
  const N = L.map(x => /^(.*?)[\s\-_/.]+(\d+)$/.exec(x.r.clause)).filter(Boolean), by = {}; for (const [, p, n] of N) (by[p] ||= []).push(+n);
  for (const p in by) { const a = Math.min(...by[p]), b = Math.max(...by[p]), miss = []; if (by[p].length > 3 && b - a < by[p].length * 1.6) for (let i = a; i < b; i++) if (!by[p].includes(i)) miss.push(`${p}-${i}`); if (miss.length) out.push('أرقام بنود غير موجودة: ' + miss.join('، ')); }
  return out;
}
export const iss = L => L.length > 0 && h`<div class="iss">${L.map(t => h`<span>${t}</span>`)}</div>`;
function rowView(x, i) {
  const I = uniq(cands(M.cust).map(c => c.item)), T = issues(x), cl = k => x.doubt.has(k) ? 'warn' : '', raw = (k, c) => f(NAME[k], h`<input data-in="rdRaw" data-i="${i}" data-k="${k}" data-fc="${k}" value="${x.r[k]}" ${k === 'clause' ? h`dir="ltr" autocapitalize="none" spellcheck="false"` : ''}>`, (c || '') + ' ' + cl(k)), z = x.item && !x.neu ? sizes(x.item) : [], co = x.item && x.size && !x.neu ? colors(x.item, x.size) : [], long = Math.max(x.r.item.length, x.r.color.length) > 17;
  return h`<div class="rv ${!x.on && 'offl'} ${i === M.cur && 'cur'}" data-row="${i}"><div class="rvh"><input type="checkbox" data-ch="rdOn" data-i="${i}" ${x.on ? h`checked` : ''} aria-label="تضمين السطر ${i + 1}">${raw('clause')}${f('الكمية', h`<input data-in="rd" data-i="${i}" data-k="qty" data-fc="qty" inputmode="decimal" value="${x.qty}">`, 'q ' + (toNum(x.qty) > 0 ? cl('qty') : 'miss'))}</div><div data-iss="${i}">${iss(T)}</div>
    <div class="grid">${raw('item', long && 'w2')}${raw('color', long && 'w2')}</div>
    <div class="${x.neu ? 'new' : ''}"><div class="grid">${f(h`الصنف عندنا ${x.sure ? h`<em class="grn">محفوظ</em>` : x.neu ? h`<em class="amb">جديد</em>` : x.item ? x.mine ? '' : h`<em class="amb">تأكّد</em>` : h`<em class="red">اختر</em>`}`, h`<select data-ch="rdItem" data-i="${i}">${opt([], '', x.neu || x.item ? undefined : 'اختر')}<option value="+" ${x.neu ? h`selected` : ''}>＋ صنف جديد</option>${opt(I, x.neu ? '' : x.item)}</select>`, x.neu || x.item ? 'w2' : 'w2 miss')}
      ${x.neu ? h`${f('اسم الصنف الجديد', h`<input data-in="rd" data-i="${i}" data-k="item" value="${x.item}">`, 'w2')}${f('القياس', h`<input data-in="rd" data-i="${i}" data-k="size" value="${x.size}" list="rz">`, x.size ? '' : 'miss')}${f('المجموعة', h`<input data-in="rd" data-i="${i}" data-k="grp" value="${x.grp}" list="rg">`)}${isMgr() && h`${f(`السعر (${st.cfg.cur})`, h`<input data-in="rd" data-i="${i}" data-k="price" inputmode="decimal" value="${x.price}">`)}${f('الوزن (غ/دزينة)', h`<input data-in="rd" data-i="${i}" data-k="weight" inputmode="decimal" value="${x.weight}">`)}`}`
      : h`${z.length > 1 && f('القياس', h`<select data-ch="rd" data-i="${i}" data-k="size">${opt(z, x.size)}</select>`)}${co.length > 1 && f('لون المعمل', h`<select data-ch="rd" data-i="${i}" data-k="color">${opt(co, x.color ?? (isWhite(x.r.color) ? 'أبيض' : 'ملون'))}</select>`)}`}</div></div>
    <div class="grid">${raw('yarn')}${raw('elastic')}${raw('pack')}${raw('pattern')}${(x.r.extra || x.doubt.has('extra')) && raw('extra', 'w2')}${sizeText(x.r) && f('المقاسات', h`<input value="${sizeText(x.r)}" readonly>`, 'w2')}</div></div>`;
}
page('read', {
  title: 'مراجعة الطلبية', both: true, form: true, tab: () => easy() ? 'e' : 'orders', back: () => easy() ? ['e'] : ['write', 'new'], ok: () => !!M && !isCust() && !!(dr.D || dr.resume()),
  view() {
    const N = custNames(), G = Object.keys(M.refs), im = pics.length > 0, on1 = M.rows.filter(x => x.on);
    return h`<div class="rd ${im && 'two2'}">${im && pane(pics, true)}
      <section class="card grid top">${!dr.D.id && f('الزبون', h`<input data-ch="rdCust" value="${M.cust}" list="rc" autocomplete="off"><datalist id="rc">${N.map(n => h`<option value="${n}">`)}</datalist>`, M.cust ? '' : 'miss')}${G.map(i => f(`رقم الطلبية${G.length > 1 ? ` (الصورة ${+i + 1})` : ''}`, h`<input data-in="rdRef" data-i="${i}" value="${M.refs[i]}" dir="ltr">`))}</section>
      <div id="tiss">${G.map(i => iss(tableIssues(+i)))}</div>
      <div class="rvs">${M.rows.map(rowView)}</div><button class="btn sec" data-do="rdAdd">${icon('plus')}سطر ناقص</button>
      <datalist id="rz">${uniq(st.cat.map(c => c.size)).map(z => h`<option value="${z}">`)}</datalist><datalist id="rg">${groups().map(g => h`<option value="${g}">`)}</datalist>
      <footer class="save"><div id="rsum">${rsum(on1)}</div><div><button class="btn" data-do="rdGo">إضافة إلى الطلبية</button></div></footer></div>`;
  },
  after: () => { paneOn(); if (M.cur >= 0) focusRow(M.cur); }
});
export const addRow = () => { const l = M.rows.at(-1); return M.rows.push(make({ img: l?.img || 0, item: l?.r.item, clause: '' }, { orig: null })) - 1; };
export const setItem = (x, v) => { const z = v && v !== '+' ? sizes(v) : []; Object.assign(x, v === '+' ? { ...fresh(x.r, M.cust), neu: true } : { item: v, neu: false, size: z.includes(x.size) ? x.size : z[0] || '' }, { mine: v !== '+', sure: false, color: null }); };
const rsum = L => h`<span><b>${fmt(sum(L, x => toNum(x.qty)))}</b> دزينة في ${L.length} ${L.length > 10 ? 'سطراً' : 'أسطر'}</span>`;
const focusRow = (i, k) => { const x = M.rows[i]; if (!x) return; M.cur = +i; document.querySelectorAll('.rv').forEach(e => e.classList.toggle('cur', e.dataset.row === String(i))); if (pics.length && $('.phs')) spot(x.img, x.box, M.cols[x.img]?.[k]); };
document.addEventListener('focusin', e => { const e2 = e.target.closest?.('[data-fc]'); if (M && e2) focusRow(e2.dataset.i, e2.dataset.fc); });
document.addEventListener('click', e => { const r = e.target.closest?.('.rv'); if (M && r && !e.target.closest('input,select,label')) focusRow(r.dataset.row); });
const recheck = () => { M.rows.forEach((x, i) => { const e = $(`[data-iss="${i}"]`); if (e) e.innerHTML = h`${iss(issues(x))}`; }); $('#tiss').innerHTML = h`${Object.keys(M.refs).map(i => iss(tableIssues(+i)))}`; $('#rsum').innerHTML = rsum(M.rows.filter(x => x.on)); };

// ——— اختيار الصورة ———
const canKey = () => isMgr() && can('admin');
let S = null; // نافذة الاختيار مفتوحة: {cust}
function askKey(next) { box('تفعيل قراءة الصور', h`<p class="lead">القراءة تحتاج مفتاح Gemini، وهو مجاني من غوغل.</p><a class="btn sec" href="https://aistudio.google.com/apikey" target="_blank" rel="noopener">${icon('key')}الحصول على المفتاح</a><form data-go="gemGo"><input type="hidden" name="next" value="${next || ''}">${f('المفتاح', h`<input name="k" type="password" autocomplete="off" required>`)}<button class="btn">حفظ المفتاح</button></form>`); }
async function readFiles(files) {
  const c = ($('#shotc')?.value ?? S?.cust ?? '').trim(); if (!c && !dr.D?.cust) return toast('اكتب اسم الزبون أولاً', true);
  const L = (await Promise.all([...files].filter(x => x.type.startsWith('image/')).slice(0, 10).map(shrink))).filter(Boolean); if (!L.length) return toast('تعذّر فتح الصورة', true);
  if (!dr.D) dr.resume(); const cust = dr.D.id ? dr.D.cust : c || dr.D.cust; S = null;
  box('قراءة الصورة', h`<div class="scan"><img src="data:image/jpeg;base64,${L[0]}" alt=""><i></i></div><p class="lead" style="text-align:center">${L.length > 1 ? `تُقرأ ${L.length} صور…` : 'تُقرأ الصورة…'}</p>`);
  const r = await call('scan', L, cust); closeBox(); if (!r) return; if (!r.v.length) return toast('لم أجد جدولاً في الصورة', true); setPics(L); review(r.v, cust);
}
const pick = cam => { const i = document.createElement('input'); i.type = 'file'; i.accept = 'image/*'; if (cam) i.capture = 'environment'; else i.multiple = true; i.onchange = () => readFiles(i.files); i.click(); };
document.addEventListener('paste', e => { const F = [...e.clipboardData?.files || []]; if (S && $('#box.on') && F.length) { e.preventDefault(); readFiles(F); } });
document.addEventListener('dragover', e => { if (S) e.preventDefault(); }); document.addEventListener('drop', e => { if (S && e.dataTransfer?.files.length) { e.preventDefault(); readFiles(e.dataTransfer.files); } });
on({
  readImg() {
    if (!st.cfg.gem) return canKey() ? askKey('readImg') : toast('قراءة الصور تحتاج تفعيلاً من المدير', true);
    if (!dr.D) dr.resume(); if (easy()) return act('eHow', 'img'); S = { cust: dr.D.cust }; const N = custNames();
    box('طلبية من صورة', h`${dr.D.id ? '' : f('الزبون', h`<input id="shotc" value="${dr.D.cust}" list="sc" autocomplete="off"><datalist id="sc">${N.map(n => h`<option value="${n}">`)}</datalist>`)}${!dr.D.cust && N.length > 0 && h`<div class="chips">${uniq([...st.orders.map(o => o.cust), ...N]).filter(n => N.includes(n)).slice(0, 6).map(n => h`<button class="chip" data-do="shotC" data-a="${n}">${n}</button>`)}</div>`}<div class="two"><button class="btn sec" data-do="shot" data-a="1">${icon('cam')}الكاميرا</button><button class="btn" data-do="shot">${icon('sheet')}اختيار صورة</button></div>`);
  },
  shot: cam => { if (!($('#shotc')?.value ?? dr.D?.cust ?? '').trim()) return toast('اكتب اسم الزبون أولاً', true); pick(!!cam); }, shotC(n) { $('#shotc').value = n; },
  async gemGo(d) { if (!d.k.trim()) return; const r = await call('cfgSave', { gemKey: d.k.trim() }); if (r) { closeBox(); render(true); toast('حُفظ المفتاح'); if (d.next) setTimeout(() => document.dispatchEvent(new CustomEvent('zo', { detail: d.next })), 250); } }, gemKey: () => askKey(),
  readText: () => { box('لصق من الإكسل', h`<form data-go="readGo">${f('انسخ الأسطر مع سطر العناوين والصقها هنا', h`<textarea name="t" rows="7" dir="auto" required></textarea>`)}<button class="btn">قراءة</button></form>`); $('#box textarea').focus(); },
  readGo(d) { const R = parse(d.t); if (!R.length) return toast('لم أجد أسطراً. انسخ مع سطر العناوين', true); if (!dr.D) dr.resume(); closeBox(); setPics([]); review(R); },
  rdCust(v) { M.cust = v.trim(); for (const x of M.rows) if (!x.mine) Object.assign(x, guess(x.r, M.cust)); render(true); }, rdRef(v, el) { M.refs[el.dataset.i] = v; },
  rd(v, el) { const x = M.rows[el.dataset.i], k = el.dataset.k; x[k] = v; if (k === 'qty') { x.doubt.delete('qty'); el.closest('.f').className = 'f q ' + (toNum(v) > 0 ? '' : 'miss'); recheck(); } else { x.mine = true; if (k === 'size') el.closest('.f').classList.toggle('miss', !v); } },
  rdRaw(v, el) { const x = M.rows[el.dataset.i], k = el.dataset.k; x.r[k] = v; x.doubt.delete(k); x.auto = x.auto.filter(a => a !== k); el.closest('.f').classList.remove('warn'); recheck(); if (x.neu && !x.mine && k === 'item') { x.item = v; const e = $(`[data-in=rd][data-i="${el.dataset.i}"][data-k=item]`); if (e) e.value = v; } },
  rdOn(v, el) { M.rows[el.dataset.i].on = el.checked; render(true); },
  rdAdd() { addRow(); M.cur = -1; render(true); [...document.querySelectorAll('.rv')].at(-1).scrollIntoView({ block: 'center', behavior: 'smooth' }); },
  rdItem(v, el) { setItem(M.rows[el.dataset.i], v); render(true); },
  async rdGo() {
    const L = M.rows.filter(x => x.on), D = dr.D, stop = (x, m) => { if (easy()) go('eread', M.rows.indexOf(x)); focusRow(M.rows.indexOf(x)); $(`[data-row="${M.rows.indexOf(x)}"]`)?.scrollIntoView({ behavior: 'smooth' }); toast(m, true); };
    if (!M.cust && !D.cust) return toast('اختر الزبون', true); if (!L.length) return toast('لا توجد أسطر مختارة', true);
    const a = L.find(x => !(toNum(x.qty) > 0)), b = L.find(x => !String(x.item).trim() || !String(x.size).trim()); if (a) return stop(a, 'الكمية ناقصة في هذا السطر'); if (b) return stop(b, b.neu ? 'اكتب اسم الصنف الجديد وقياسه' : 'اختر «الصنف عندنا» لهذا السطر');
    if (!D.id) { D.cust = M.cust; D.phone ||= custPhone(M.cust); }
    const neu = [...new Map(L.filter(x => x.neu).map(x => [x.item.trim() + '|' + x.size.trim(), { item: x.item.trim(), size: x.size.trim(), grp: x.grp, price: toNum(x.price), weight: toNum(x.weight) }])).values()].filter(n => !st.cat.some(c => c.item === n.item && c.size === n.size));
    if (neu.length && !await call('catNew', neu, D.cust)) return;
    const seen = L.filter(x => x.orig), same = x => RAW.every(k => x.r[k] === x.orig[k]);
    D.lines = dr.filled().concat(L.map(x => { const l = pickSize({ ...dr.line(), item: x.item.trim(), grp: grpOf(x.item.trim()) }, x.size.trim()), w = x.color ?? (isWhite(x.r.color) ? 'أبيض' : 'ملون'); if (x.r.color && colors(l.item, l.size).includes(w)) l.color = w; if (x.neu && isMgr()) Object.assign(l, { price: toNum(x.price) || l.price, weight: toNum(x.weight) || l.weight }); return { ...l, qty: toNum(x.qty), clause: x.r.clause.trim(), ref: M.refs[x.img].trim(), note: spec(x.r), k: key(x.r), k2: x.orig ? key(x.orig) : '' }; }));
    // يُحفظ ما تعلّمه البرنامج مع حفظ الطلبية، فيشمل ما يُعدَّل بعد هذه الصفحة أيضاً
    const F = seen.flatMap(x => RAW.filter(k => x.r[k] !== x.orig[k] && x.orig[k]).map(k => [k, x.orig[k], x.r[k]]));
    D.learn = { fix: F, keep: seen.flatMap(x => RAW.filter(k => x.r[k] === x.orig[k] && x.r[k]).map(k => [k, x.r[k]])), rows: seen.length, right: seen.filter(same).length, sample: L.filter(x => x.img === 0).map(x => ({ ...x.r, qty: toNum(x.qty), sizes: x.r.sizes || [] })) };
    if (pics.length) D.pics = true; dr.touch(); dropRead(); easy() ? swap('enew', 'basket') : swap('write', D.id || 'new'); toast(neu.length ? `أُضيفت البنود، ومعها ${neu.length === 1 ? 'صنف جديد' : neu.length + ' أصناف جديدة'}` : 'أُضيفت البنود، راجعها ثم أرسل');
  }
});

// ——— ما تعلّمه البرنامج من كل زبون ———
page('learn', {
  title: c => c || 'ما تعلّمه البرنامج', back: c => c ? ['learn'] : ['manage'], tab: 'more', both: true, ok: () => isMgr() && can('edit'),
  view(c) {
    const A = uniq([...Object.keys(st.imap || {}), ...Object.keys(st.learn || {})]), n = x => Object.keys(st.imap?.[x] || {}).length + (st.learn?.[x]?.fix.length || 0);
    if (!c) return A.filter(n).length ? h`<div class="rows">${A.filter(n).map(x => { const R = st.learn?.[x]?.runs || [], a = sum(R.slice(-5), r => r[1]), b = sum(R.slice(-5), r => r[2]); return h`<button class="row" data-do="go" data-a="learn" data-b="${x}"><span class="g"><b>${x}</b><small>${n(x)} قاعدة${a > 0 && ` · ${Math.round(b / a * 100)}٪ من آخر القراءات صحيحة دون تعديل`}</small></span></button>`; })}</div>` : empty('لا شيء بعد. يتعلّم من كل طلبية تُقرأ من صورة وتُحفظ.');
    const I = Object.entries(st.imap?.[c] || {}), X = st.learn?.[c]?.fix || [];
    return h`${X.length > 0 && h`<h2 class="sec">تصحيح القراءة</h2><div class="rows">${X.map((x, i) => h`<div class="row"><span class="g"><small>${NAME[x[0]]}</small><b><s class="mut">${x[1]}</s> ← ${x[2]}</b></span><button class="ib red" data-do="unlearn" data-a="fix" data-b="${i}" data-c="${c}" aria-label="حذف">${icon('del')}</button></div>`)}</div>`}
      ${I.length > 0 && h`<h2 class="sec">أسماء الزبون وأصنافنا</h2><div class="rows">${I.map(([k, v]) => h`<div class="row"><span class="g"><small>${k.split('|').filter(Boolean).join(' · ')}</small><b>${v.item} ${ltr(v.size)}</b></span><button class="ib red" data-do="unlearn" data-a="map" data-b="${k}" data-c="${c}" aria-label="حذف">${icon('del')}</button></div>`)}</div>`}
      <button class="btn sec red" data-do="unlearn" data-a="all" data-c="${c}">نسيان كل شيء عن هذا الزبون</button>`;
  }
});
on({ async unlearn(kind, el) { if (await call('scanForget', el.dataset.c, kind, el.dataset.b)) { kind === 'all' ? back('learn') : render(true); toast('حُذف'); } } });
