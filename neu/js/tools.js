// أدوات إدارة الطلبيات، في الوضعين
import { h, $, fmt, dz, dmy, ltr, sum, toNum, uniq, has, today } from './util.js';
import { st, S, KIND, isMgr, isProd, isCust, can, easy, remain, net, cust, custNames, custStats, items, sizes, def, lost } from './state.js';
import { page, on, act, call, go, box, link, money, pill, empty, toast } from './app.js';
import { icon } from './icons.js';
import { opt, f } from './write.js';
import { row, count } from './orders.js';

const fin = () => isMgr() && can('export');
const openOrd = () => st.orders.filter(o => [S.req, S.prod].includes(o.status)), days = d => Math.max(0, Math.round((Date.parse(today()) - Date.parse(d)) / 864e5));
const ready = () => st.orders.filter(o => [S.deliv, S.rev].includes(o.status) || lost(o));
// [المجموعة، [الإجراء، القيمة، الأيقونة، الاسم، الرقم، شرط الظهور]]
const TOOLS = () => [
  ['الإدخال', [['tlImg', '', 'cam', 'طلبية من صورة', '', can('add')], ['tlText', '', 'paste', 'لصق من الإكسل', '', can('add')], ['custed', 'new', 'cust', 'زبون جديد', '', isMgr() && can('add')], ['item', '', 'sock', 'صنف جديد', '', isMgr() && can('admin')]]],
  ['الإنتاج', [['tneed', '', 'machine', 'المطلوب حياكته', '', 1], ['tlYarn', '', 'thread', 'الخيط اللازم', '', 1], ['tlate', '', 'clock', 'الأقدم انتظاراً', openOrd().length, 1]]],
  ['الحساب', [['custs', '', 'cust', 'الزبائن', custNames().length, 1], ['tlPay', '', 'cash', 'تسجيل دفعة', '', fin()], ['tlStmt', '', 'pdf', 'كشف حساب', '', !isProd()], ['tready', '', 'send', 'جاهزة للتصدير', ready().length, fin()]]],
  ['حاسبات', [['tcalc', '', 'fx', 'حساب سعر طلبية', '', !isProd()], ['tconv', '', 'scale', 'دزينة وزوج وكيلو', '', 1], ['tlFind', '', 'find', 'بحث في كل شيء', '', 1]]]
];
page('tools', {
  title: 'الأدوات', both: true, tab: () => easy() ? 'e' : 'more', back: () => easy() ? ['e'] : ['more'], ok: () => !isCust(),
  view: () => TOOLS().map(([g, L]) => { const V = L.filter(t => t[5]); return V.length > 0 && h`<h2 class="sec">${g}</h2><div class="tl">${V.map(([a, b, i, t, n]) => h`<button data-do="${/^tl[A-Z]/.test(a) ? a : 'go'}" data-a="${/^tl[A-Z]/.test(a) ? '' : a}" ${b ? h`data-b="${b}"` : ''}>${icon(i)}<b>${t}</b>${n > 0 && h`<small>${n}</small>`}</button>`)}</div>`; })
});
const sub = (name, title, view, x = {}) => page(name, { title, both: true, tab: () => easy() ? 'e' : 'more', back: 'tools', ok: () => !isCust(), view, ...x });

sub('tneed', 'المطلوب حياكته', () => {
  const by = {}; for (const o of openOrd()) for (const l of remain(o.id)) if (l.remain > 0) { const x = by[l.item + '␟' + l.size + '␟' + l.color] ||= { ...l, q: 0, from: [] }; x.q += l.remain; x.from.push(o.cust); }
  const G = Object.values(by).sort((a, b) => b.q - a.q), max = G[0]?.q || 1; if (!G.length) return empty('لا يوجد ما ينتظر الحياكة.');
  return h`<div class="card tot"><span>المجموع</span><b>${dz(sum(G, g => g.q))}</b></div><div class="rows">${G.map(g => h`<div class="row"><span class="g"><b>${g.item}</b><small>${ltr(g.size)}${g.color && ' · ' + g.color} · ${uniq(g.from).join('، ')}</small><span class="bar"><i style="width:${g.q / max * 100}%"></i></span></span><span class="e"><b>${fmt(g.q)}</b></span></div>`)}</div>`;
});
sub('tlate', 'الأقدم انتظاراً', () => { const L = openOrd().sort((a, b) => a.date < b.date ? -1 : 1); return L.length ? h`<div class="rows">${L.map(o => { const d = days(o.date); return h`<button class="row" data-do="${easy() ? 'eopen' : 'go'}" data-a="${easy() ? o.id : 'order'}" ${easy() ? '' : h`data-b="${o.id}"`}><span class="g"><b>${o.cust}</b><small>${ltr(o.no)} · باقي ${dz(sum(remain(o.id), l => l.remain))}</small></span><span class="e"><b class="${d > 20 ? 'red' : d > 10 ? 'amb' : ''}">${d ? count(d, 'يوم واحد', 'يومان', 'أيام', 'يوماً') : 'اليوم'}</b><span>${pill(o.status, KIND[o.status])}</span></span></button>`; })}</div>` : empty('لا توجد طلبيات تنتظر.'); });
sub('tready', 'جاهزة للتصدير', () => { const L = ready(); return L.length ? h`<div class="rows">${L.map(o => h`<div class="job"><div class="row"><span class="g"><b>${o.cust}</b><small>${ltr(o.no)} · ${ltr(dmy(o.date))}</small><small class="${cust(o.cust)?.book ? '' : 'amb'}">${cust(o.cust)?.book || 'غير مربوط بمعمل ذوق'}</small></span><span class="e"><b>${money(net(o))}</b><span>${pill(lost(o) ? 'فاتورتها محذوفة' : o.status, KIND[o.status])}</span></span></div><button class="btn" data-do="step" data-a="${o.id}" data-b="export">تصدير إلى معمل ذوق</button></div>`)}</div>` : empty('لا توجد طلبيات جاهزة.'); }, { ok: () => fin() });

// ——— الحاسبات ———
let K = { c: '', L: [{}] }, V = { item: '', size: '', w: '', q: '', from: 'dz' };
const calcSum = () => { const L = K.L.filter(l => l.item && l.size && toNum(l.q)), t = sum(L, l => toNum(l.q) * (def(l.item, l.size)?.price || 0)), kg = sum(L, l => toNum(l.q) * (def(l.item, l.size)?.weight || 0)) / 1000; return h`<div class="tot"><span>الكمية</span><b>${dz(sum(L, l => toNum(l.q)))}</b></div>${kg > 0 && h`<div class="tot"><span>الوزن</span><b>${fmt(kg)} كغ</b></div>`}<div class="tot"><span>الإجمالي</span><b>${money(t)}</b></div>`; };
sub('tcalc', 'حساب سعر طلبية', () => h`${K.L.map((l, i) => h`<section class="card grid top">${f('الصنف', h`<select data-ch="tcItem" data-i="${i}">${opt(items(), l.item, 'اختر')}</select>`, 'w2')}${f('القياس', h`<select data-ch="tcK" data-i="${i}" data-k="size">${opt(l.item ? sizes(l.item) : [], l.size, 'اختر')}</select>`)}${f('الكمية (دزينة)', h`<input data-in="tcK" data-i="${i}" data-k="q" inputmode="decimal" value="${l.q}">`)}</section>`)}<button class="btn sec" data-do="tcAdd">${icon('plus')}صنف آخر</button><section class="card" id="tcs">${calcSum()}</section>${can('add') && h`<button class="btn" data-do="tcOrd">تحويلها إلى طلبية</button>`}`, { form: true });
const conv = () => { const q = toNum(V.q), w = toNum(V.w), d = V.from === 'dz' ? q : V.from === 'pr' ? q / 12 : w ? q * 1000 / w : 0; return h`${[['دزينة', d], ['زوج', d * 12], ['كيلو', w ? d * w / 1000 : null]].map(([t, v]) => h`<div class="tot"><span>${t}</span><b>${v === null ? '—' : fmt(v)}</b></div>`)}`; };
sub('tconv', 'دزينة وزوج وكيلو', () => h`<section class="card grid top">${f('الصنف', h`<select data-ch="tvItem">${opt(items().filter(i => sizes(i).some(z => +def(i, z).weight > 0)), V.item, 'بلا تحديد')}</select>`, 'w2')}${V.item && f('القياس', h`<select data-ch="tvSize">${opt(sizes(V.item), V.size)}</select>`)}${f('وزن الدزينة (غ)', h`<input data-in="tvK" data-k="w" inputmode="decimal" value="${V.w}">`)}${f('العدد', h`<input data-in="tvK" data-k="q" inputmode="decimal" value="${V.q}">`)}</section><div class="seg">${[['dz', 'دزينة'], ['pr', 'زوج'], ['kg', 'كيلو']].map(([k, t]) => h`<button data-do="tvFrom" data-a="${k}" aria-pressed="${String(V.from === k)}">${t}</button>`)}</div><section class="card" id="tvs">${conv()}</section>`, { form: true });
const redo = () => { location.hash.startsWith('#t') && document.dispatchEvent(new Event('redraw')); };

// ——— بحث في الطلبيات والزبائن والأصناف ———
let q = '';
const hits = () => { if (q.trim().length < 2) return ''; const O = st.orders.filter(o => has([o.cust, o.no, o.note, ...(st.lines[o.id] || []).flatMap(l => [l.item, l.clause, l.ref, l.note])].join(' '), q)).slice(0, 25), C = custNames(true).filter(c => has(c + ' ' + (cust(c).phone || ''), q)).slice(0, 8), I = items().filter(i => has(i, q)).slice(0, 8); const sec = (t, L) => L.length > 0 && h`<h2 class="sec">${t} <small>${L.length}</small></h2><div class="rows">${L}</div>`;
  return h`${sec('الزبائن', C.map(c => h`<a class="row" href="${link('cust', c)}"><span class="g"><b>${c}</b></span>${!isProd() && h`<b>${money(custStats(c).balance)}</b>`}</a>`))}${sec('الطلبيات', O.map(o => { const l = (st.lines[o.id] || []).find(l => has([l.item, l.clause, l.ref].join(' '), q)); return h`<a class="row" href="${link(easy() ? 'eorder' : 'order', o.id)}"><span class="g"><b>${o.cust}</b><small>${ltr(o.no)} · ${ltr(dmy(o.date))}</small>${l && h`<small>${l.item}${l.clause && h` · ${ltr(l.clause)}`} · ${dz(l.qty)}</small>`}</span>${pill(o.status, KIND[o.status])}</a>`; }))}${sec('الأصناف', I.map(i => h`<div class="row"><span class="g"><b>${i}</b><small>${sizes(i).join(' · ')}</small></span>${!isProd() && h`<b>${money(def(i, sizes(i)[0]).price)}</b>`}</div>`))}${!O.length && !C.length && !I.length && empty('لا توجد نتيجة.')}`; };
sub('tfind', 'بحث', () => h`<label class="find">${icon('find')}<input type="search" id="tf" data-in="tfIn" value="${q}" placeholder="زبون، رقم بند، رقم طلبية، صنف" aria-label="بحث"></label><div id="tfr">${hits()}</div>`, { after: () => $('#tf').focus() });

const pickCust = (title, act2, only) => { const N = custNames().filter(c => !only || custStats(c).orders.length); N.length ? box(title, h`<div class="rows">${N.map(c => h`<button class="row" data-do="${act2}" data-a="${c}"><span class="g"><b>${c}</b></span>${!isProd() && h`<small>${money(custStats(c).balance)}</small>`}</button>`)}</div>`) : toast('لا يوجد زبائن بعد', true); };
const item = (o, v) => { const z = v ? sizes(v) : []; Object.assign(o, { item: v, size: z[0] || '' }); };
export const setRender = r => document.addEventListener('redraw', () => r(true));
on({
  tlImg: () => act('eImg'), tlText: () => act('readText'), tlPay: () => pickCust('دفعة من زبون', 'payAdd'), tlStmt: () => pickCust('كشف حساب', 'stmt', 1), tlFind: () => { q = ''; go('tfind'); },
  async tlYarn() { const r = await call('yarnOpen'); if (!r) return; box('الخيط اللازم', r.v.rows.length ? h`<div class="rows">${r.v.rows.map(y => h`<div class="row"><span class="g">${y.type} ${y.color}</span><b>${fmt(y.kg)} كغ</b></div>`)}</div><div class="tot"><span>المجموع</span><b>${fmt(r.v.total)} كغ</b></div>${openOrd().some(o => remain(o.id).some(l => l.remain > 0 && !(+l.weight > 0))) && h`<p class="note">توجد بنود بلا وزن، ولم تدخل في الحساب.</p>`}` : empty('لا توجد كميات لها وزن بانتظار الإنتاج.')); },
  tcItem(v, el) { item(K.L[el.dataset.i], v); redo(); }, tcK(v, el) { K.L[el.dataset.i][el.dataset.k] = v; $('#tcs').innerHTML = calcSum(); }, tcAdd() { K.L.push({}); redo(); },
  tcOrd() { const L = K.L.filter(l => l.item && l.size && toNum(l.q)); if (!L.length) return toast('اختر صنفاً وكمية', true); act('fromCalc', L); K = { L: [{}] }; },
  tvItem(v) { item(V, v); V.w = v ? def(v, V.size).weight || '' : ''; redo(); }, tvSize(v) { V.size = v; V.w = def(V.item, v).weight || ''; redo(); }, tvK(v, el) { V[el.dataset.k] = v; $('#tvs').innerHTML = conv(); }, tvFrom(k) { V.from = k; redo(); },
  tfIn(v) { q = v; $('#tfr').innerHTML = h`${hits()}`; }
});
