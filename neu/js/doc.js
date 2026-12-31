// ملفات PDF ونصوص واتساب. تُصنع على الجهاز نفسه
import { h, $, fmt, dmy, sum } from './util.js';
import { st, isProd, order, linesOf, delivOf, batches, custStats, net } from './state.js';
import { box, toast, on } from './app.js';
import { icon } from './icons.js';

let libs;
const load = () => libs ||= (async () => {
  const js = f => new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'lib/' + f; s.onload = ok; s.onerror = no; document.head.append(s); }), bin = f => fetch('lib/' + f).then(r => { if (!r.ok) throw new Error(f); return r.arrayBuffer(); });
  const [a, b, logo] = await Promise.all([bin('a400.ttf'), bin('a700.ttf'), bin('logo.jpg'), js('pdf-lib.min.js'), js('fontkit.js')]); return { a, b, logo };
})().catch(e => { libs = null; throw e; });

const AR = /[\u0600-\u065f\u066a-\u06ef\u06fa-\u06ff\u0750-\u077f]/, SPLIT = /[\u0600-\u065f\u066a-\u06ef\u06fa-\u06ff\u0750-\u077f]+(?:[ ،]+[\u0600-\u065f\u066a-\u06ef\u06fa-\u06ff\u0750-\u077f]+)*|[^\u0600-\u065f\u066a-\u06ef\u06fa-\u06ff\u0750-\u077f]+/g;
// ترتيب المقاطع كما تُرى من اليسار إلى اليمين في سطر عربي
export const runs = s => !AR.test(s) ? [s] : s.match(SPLIT).reverse().map(x => AR.test(x) ? x : x.replace(/^(\s*)(.*?)(\s*)$/s, (_, a, m, b) => b + ((m.match(/\(/g) || []).length === (m.match(/\)/g) || []).length ? m : m.replace(/[()]/g, c => c === '(' ? ')' : '(')) + a));

const W = 595.28, H = 841.89, X = 36, R = W - 36, m2 = x => (x < 0 ? '-' : '') + st.cfg.cur + fmt(Math.abs(x), 2);
async function paper(title, no, meta) {
  const L = await load(), { PDFDocument, rgb } = window.PDFLib, doc = await PDFDocument.create(); doc.registerFontkit(window.fontkit);
  const reg = await doc.embedFont(L.a, { subset: true }), bold = await doc.embedFont(L.b, { subset: true }), logo = await doc.embedJpg(L.logo);
  const green = rgb(0, .149, .137), gold = rgb(.478, .412, .275), ink = rgb(.05, .12, .11), soft = rgb(.36, .42, .41), hair = rgb(.85, .87, .86), red = rgb(.29, .08, .118), white = rgb(1, 1, 1), pale = rgb(.957, .961, .953);
  const ok = s => String(s ?? '').normalize('NFC').replace(/[\u064b-\u0652]/g, '').replace(/\s+/g, ' ').replace(/[^\u0020-\u007e\u00a0-\u017f\u0600-\u06ff\u0750-\u077f\u2010-\u2027\u20ac]/g, ''), wid = (s, z, f) => sum(runs(ok(s)), x => f.widthOfTextAtSize(x, z));
  let page, y;
  const put = (s, x, yy, { z = 9.5, f = reg, c = ink, al = 'r' } = {}) => { s = ok(s); if (!s) return; const w = wid(s, z, f); let at = al === 'r' ? x - w : al === 'c' ? x - w / 2 : x; for (const r of runs(s)) { page.drawText(r, { x: at, y: H - yy, size: z, font: f, color: c }); at += f.widthOfTextAtSize(r, z); } };
  const wrap = (s, w, z, f = reg) => { const out = []; let l = ''; for (const q of ok(s).split(' ')) { if (l && wid(l + ' ' + q, z, f) > w) { out.push(l); l = q; } else l = l ? l + ' ' + q : q; } if (l) out.push(l); return out; };
  const box = (x, yy, w, hh, c) => page.drawRectangle({ x, y: H - yy - hh, width: w, height: hh, color: c }), rule = yy => page.drawLine({ start: { x: X, y: H - yy }, end: { x: R, y: H - yy }, thickness: .6, color: hair });
  const next = () => { page = doc.addPage([W, H]); y = 40; }; next();
  box(0, 0, W, 92, green); page.drawImage(logo, { x: R - 56, y: H - 74, width: 56, height: 56 }); put(st.cfg.fact, R - 68, 42, { z: 15, f: bold, c: white }); put([st.cfg.addr, st.cfg.phone].filter(Boolean).join(' · '), R - 68, 60, { z: 9, c: rgb(.79, .72, .57) });
  put(title, X, 40, { z: 11, c: rgb(.79, .72, .57), al: 'l' }); put(no, X, 60, { z: 15, f: bold, c: white, al: 'l' }); y = 122;
  const step = (R - X) / meta.length; meta.forEach(([k, v], i) => { put(k, R - i * step, y, { z: 8, c: soft }); wrap(v, step - 8, 11, bold).slice(0, 2).forEach((l, j) => put(l, R - i * step, y + 16 + j * 14, { z: 11, f: bold })); }); y += 52;
  // cols: [عنوان، عرض، محاذاة]، صف: [{t, sub, f, c}] أو نص
  const table = (cols, rows, foot = []) => {
    const at = []; let x = R; for (const c of cols) { at.push(x); x -= c[1]; }
    const px = (i) => cols[i][2] === 'c' ? at[i] - cols[i][1] / 2 : cols[i][2] === 'l' ? at[i] - cols[i][1] + 6 : at[i] - 6, head = () => { if (!cols.some(c => c[0])) return; box(X, y, R - X, 22, green); cols.forEach((c, i) => put(c[0], px(i), y + 14.5, { z: 8.5, f: bold, c: white, al: cols[i][2] || 'r' })); y += 22; };
    if (y > H - 120) next(); head();
    const draw = (row, n, o = {}) => { const C = row.map((v, i) => { const q = v?.t !== undefined ? v : { t: v }; return { ...q, l: wrap(q.t, cols[i][1] - 10, 9.5, q.f || o.f || reg), s: q.sub ? wrap(q.sub, cols[i][1] - 10, 7.8) : [] }; }), hh = Math.max(...C.map(c => c.l.length * 13 + c.s.length * 10.5)) + 9; if (y + hh > H - 50) { next(); head(); } if (o.bg || n % 2) box(X, y, R - X, hh, o.bg || pale);
      C.forEach((c, i) => { let yy = y + 14; for (const l of c.l) { put(l, px(i), yy, { f: c.f || o.f || reg, c: c.c || o.c || ink, al: cols[i][2] || 'r' }); yy += 13; } for (const l of c.s) { put(l, px(i), yy - 1, { z: 7.8, c: soft, al: cols[i][2] || 'r' }); yy += 10.5; } }); y += hh; rule(y); };
    rows.forEach((r, n) => draw(r, n)); foot.forEach(r => draw(r, 0, { f: bold, bg: rgb(.914, .937, .929) })); y += 22;
  };
  const head = t => { if (y > H - 130) next(); put(t, R, y, { z: 12, f: bold, c: gold }); y += 10; };
  const note = t => { for (const l of wrap(t, R - X, 9.5)) { put(l, R, y, { c: soft }); y += 14; } y += 6; };
  return { table, head, note, bold, red, sign: L => { if (y > H - 90) next(); y += 34; const w = (R - X) / L.length; L.forEach((t, i) => { page.drawLine({ start: { x: R - i * w - 20, y: H - y }, end: { x: R - (i + 1) * w + 20, y: H - y }, thickness: .6, color: soft }); put(t, R - i * w - w / 2, y + 14, { z: 9, c: soft, al: 'c' }); }); },
    async save() { const P = doc.getPages(); P.forEach((p, i) => { page = p; put(`${i + 1} / ${P.length}`, W / 2, H - 22, { z: 8, c: soft, al: 'c' }); }); doc.setTitle(`${title} ${no}`); return new Blob([await doc.save()], { type: 'application/pdf' }); } };
}
const spec = l => [l.ref && 'طلبية ' + l.ref, l.clause, l.note].filter(Boolean).join(' · ');
export async function orderPdf(id, which) {
  const o = order(id), L = which === 'deliv' ? delivOf(id) : linesOf(id), pr = !isProd(), q = sum(L, l => l.qty), t = sum(L, l => l.total), rej = +o.rejects || 0;
  const p = await paper(which === 'deliv' ? 'كشف التسليم' : pr ? 'طلبية' : 'أمر عمل', o.no, [['الزبون', o.cust], ['التاريخ', dmy(o.date)], ['الهاتف', o.phone || '—'], ['الحالة', o.status]]); if (o.note) p.note('ملاحظة: ' + o.note);
  const cols = [['#', 26, 'c'], ['الصنف', pr ? 196 : 300], ['القياس', 62, 'c'], ['اللون', 48, 'c'], ['الكمية (دزينة)', 72, 'c'], ...(pr ? [['السعر', 50, 'l'], ['الإجمالي', 69.28, 'l']] : [['', 15.28]])], end = pr ? [] : [''];
  p.table(cols, L.map((l, i) => [i + 1, { t: l.item, sub: spec(l), f: p.bold }, l.size, l.color, fmt(l.qty), ...(pr ? [m2(l.price), m2(l.total)] : [''])]),
    [['', 'المجموع', '', '', fmt(q), ...(pr ? ['', m2(t)] : end)], ...(pr && rej ? [['', { t: 'النخب', c: p.red }, '', '', '', '', { t: m2(-rej), c: p.red }], ['', 'الصافي', '', '', '', '', m2(t - rej)]] : [])]);
  if (which === 'deliv') { p.head('الدفعات'); p.table([['الدفعة', 80, 'c'], ['التاريخ', 160, 'c'], ['الكمية (دزينة)', 140, 'c'], [pr ? 'القيمة' : '', 143.28, 'c']], batches(id).map(b => [b.batch, dmy(b.date), fmt(b.qty), pr ? m2(b.total) : ''])); }
  p.sign(['توقيع الزبون', 'مدير الإنتاج', 'إدارة المعمل']); return p.save();
}
export async function statementPdf(c, from, to) {
  const s = custStats(c), inn = x => (!from || x.date >= from) && (!to || x.date <= to), O = s.orders.filter(inn).reverse(), P = s.pays.filter(inn).reverse(), t = sum(O, o => o.total), rej = sum(O, o => o.rejects), paid = sum(P, p => p.amount), b = Math.round((t - rej - paid) * 100) / 100;
  // الرصيد قبل المدة يدخل في الحساب، وإلا ظهر الباقي ناقصاً
  const old = from ? Math.round((sum(s.orders.filter(o => o.date < from), net) - sum(s.pays.filter(p => p.date < from), p => p.amount)) * 100) / 100 : 0, all = Math.round((b + old) * 100) / 100;
  const p = await paper('كشف حساب', dmy(to || new Date().toISOString()), [['الزبون', c], ['المدة', from || to ? `${from ? dmy(from) : '…'} - ${to ? dmy(to) : 'اليوم'}` : 'كل الحركات'], [all < -.01 ? 'له' : 'الباقي عليه', m2(Math.abs(all))]]);
  if (O.length) { p.head('الطلبيات'); p.table([['التاريخ', 62, 'c'], ['الرقم', 62, 'c'], ['البنود', 209.28], ['الإجمالي', 66, 'l'], ['النخب', 58, 'l'], ['الصافي', 66, 'l']], O.map(o => [dmy(o.date), o.no, { t: o.status, sub: linesOf(o.id).map(l => `${fmt(l.qty)} دزينة ${l.item} ${l.size}`).join(' ، ') }, m2(o.total), +o.rejects ? { t: m2(-o.rejects), c: p.red } : '', { t: m2(net(o)), f: p.bold }]), [['', '', 'المجموع', m2(t), rej ? m2(-rej) : '', m2(t - rej)]]); }
  if (P.length) { p.head('الدفعات'); p.table([['التاريخ', 90, 'c'], ['ملاحظة', 303.28], ['المبلغ', 130, 'l']], P.map(x => [dmy(x.date), x.note, m2(x.amount)]), [['', 'المجموع', m2(paid)]]); }
  p.head('الخلاصة'); p.table([['', 393.28], ['', 130, 'l']], [...(old ? [['الرصيد قبل المدة', m2(old)]] : []), ['الطلبيات بعد النخب', m2(t - rej)], ['المقبوض', m2(-paid)]], [[all < -.01 ? 'له' : 'الباقي عليه', m2(Math.abs(all))]]); return p.save();
}
export function waText(id, which) {
  const o = order(id), L = which === 'deliv' ? delivOf(id) : linesOf(id), pr = !isProd(), t = sum(L, l => l.total), rej = +o.rejects || 0;
  return [`*${which === 'deliv' ? 'كشف التسليم' : 'طلبية'}* — ${st.cfg.fact}`, `رقم: ${o.no} · ${dmy(o.date)}`, `الزبون: ${o.cust}`, '', ...L.map((l, i) => `${i + 1}. ${[l.item, l.size, l.color, spec(l)].filter(Boolean).join(' · ')}: ${fmt(l.qty)} دزينة${pr ? ` × ${m2(l.price)} = ${m2(l.total)}` : ''}`), '', `*المجموع: ${fmt(sum(L, l => l.qty))} دزينة${pr ? ` · ${m2(t)}` : ''}*`, pr && rej > 0 && `النخب: ${m2(-rej)}\n*الصافي: ${m2(t - rej)}*`, o.note && `ملاحظة: ${o.note}`].filter(x => x || x === '').join('\n');
}

let F = null;
async function make(name, f) {
  toast('يُجهَّز الملف…'); let b; try { b = await f(); } catch (e) { console.error(e); return toast('تعذّر تجهيز الملف. تأكد من الاتصال وحاول ثانية.', true); }
  if (F) URL.revokeObjectURL(F.url); F = { name: name.replace(/[\\/:*?"<>|]/g, ' ') + '.pdf', b, url: URL.createObjectURL(b) }; const file = new File([b], F.name, { type: b.type }); F.file = file;
  box('الملف جاهز', h`<p class="lead">${F.name}</p><div class="acts">${navigator.canShare?.({ files: [file] }) && h`<button class="btn" data-do="fileShare">${icon('share')}مشاركة</button>`}<a class="btn sec" href="${F.url}" target="_blank" rel="noopener">${icon('pdf')}فتح</a><a class="btn sec" href="${F.url}" download="${F.name}">${icon('sheet')}تنزيل</a></div>`);
}
on({ fileShare: () => navigator.share({ files: [F.file], title: F.name }).catch(() => {}) });
export const share = {
  pdf: (id, which) => make(`${which === 'deliv' ? 'كشف-تسليم' : 'طلبية'}-${order(id).no}-${order(id).cust}`, () => orderPdf(id, which)), statement: (c, a, b) => make('كشف-حساب-' + c, () => statementPdf(c, a, b)),
  whats: (id, which) => { open('https://wa.me/?text=' + encodeURIComponent(waText(id, which)), '_blank', 'noopener'); }
};
