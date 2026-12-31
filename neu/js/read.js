// قراءة طلبية من صورة أو من جدول إكسل، ثم مطابقتها مع أصنافنا
import { h, $, latin, norm, toNum, uniq, ltr } from './util.js';
import { st, isMgr, isCust, can, easy, sizes, colors, grpOf, pickSize, custNames, custPhone } from './state.js';
import { page, on, call, go, swap, render, toast, box, closeBox } from './app.js';
import { icon } from './icons.js';
import { opt, f } from './write.js';
import * as dr from './draft.js';

const COLS = { clause: ['البند', 'الكود', 'الرمز'], item: ['الصنف', 'النوع'], yarn: ['الخيط'], elastic: ['المطاط'], pack: ['التعبئه'], color: ['اللون'], pattern: ['النقش'], qty: ['العدد', 'الكميه'], total: ['الاجمالي', 'المجموع'] };
const val = v => { v = String(v ?? '').trim(); return ['\\', '-', '/', '—'].includes(v) ? '' : v; };
export function parse(text) {
  const rows = String(text).replace(/\r/g, '').split('\n').filter(l => l.trim()), cut = l => l.includes('\t') ? l.split('\t') : l.split(/\s{2,}|[,،]/); if (!rows.length) return [];
  const head = cut(rows[0]).map(norm), at = {}; for (const k in COLS) { const i = head.findIndex(c => COLS[k].some(n => c.includes(norm(n)))); if (i >= 0) at[k] = i; }
  const titled = Object.keys(at).length > 0; if (!titled) Object.keys(COLS).forEach((k, i) => { at[k] = i; });
  return rows.slice(titled ? 1 : 0).map(l => { const c = cut(l), g = k => at[k] === undefined ? '' : String(c[at[k]] || '').trim(); return { ...Object.fromEntries(Object.keys(COLS).map(k => [k, g(k)])), qty: toNum(g('qty')) || toNum(g('total')) }; }).filter(r => (val(r.item) || r.qty) && !/^(المجموع|الاجمالي)/.test(norm(r.clause + ' ' + r.item)));
}
const spec = r => [['خيط', r.yarn], ['مطاط', r.elastic], ['تعبئة', r.pack], ['نقش', r.pattern]].filter(([, v]) => val(v)).map(([k, v]) => `${k}: ${val(v)}`).concat(val(r.extra) || []).join(' · ');
const key = r => [r.item, r.yarn, r.color, r.pattern].map(v => norm(val(v))).join('|');
const words = s => norm(s).split(/[\s/-]+/).map(w => w.replace(/^ال/, '')).filter(w => w.length > 1 || /\d/.test(w));
const cands = cust => st.cat.filter(c => c.active && (cust === '*' || !c.cust || c.cust === cust));
// الصنف الأقرب: ما اختاره المستخدم سابقاً لهذا الزبون أولاً، ثم تشابه الكلمات واللون
export function guess(r, cust) {
  const was = st.imap?.[cust]?.[key(r)]; if (was?.item && sizes(was.item).length) return { item: was.item, size: was.size || '', sure: true };
  const name = words(val(r.item)), rest = words(val(r.yarn) + ' ' + val(r.pattern)), col = norm(val(r.color)), white = /^ابيض/.test(col); let best, top = 0;
  for (const c of cands(cust)) {
    const w = words(c.item + ' ' + c.grp), n = norm(c.item + ' ' + c.color); let s = name.filter(x => w.includes(x)).length * 2 + rest.reduce((a, x) => a + (w.includes(x) ? /\d/.test(x) ? 1.5 : 1 : 0), 0);
    if (col) s += /ابيض/.test(n) ? white ? 1.5 : -2 : /ملون/.test(n) ? white ? -2 : 1.5 : 0; if (c.cust && c.cust === cust) s += .5; if (s > top) { top = s; best = c; }
  }
  return best && top >= 1 ? { item: best.item, size: best.size, sure: false } : { item: '', size: '', sure: false };
}
let M = null;
export function review(rows) {
  let cust = dr.D.cust.trim();
  if (!cust) { const v = {}; for (const r of rows) { const g = guess(r, '*'); for (const c of uniq(st.cat.filter(c => c.item === g.item && c.cust).map(c => c.cust))) v[c] = (v[c] || 0) + 1; } cust = Object.keys(v).sort((a, b) => v[b] - v[a])[0] || ''; }
  // رقم الطلبية لكل صورة: المكتوب عليها، وإلا البادئة المشتركة لأرقام البنود (jm129-14 ← jm129)
  const refs = {}; for (const i of uniq(rows.map(r => r.img || 0))) { const L = rows.filter(r => (r.img || 0) === i), pre = uniq(L.map(r => val(r.clause)).filter(Boolean).map(c => /^(.*?[^\s\-_/.])[\s\-_/.]+\d+$/.exec(c)?.[1] || '')); refs[i] = L.map(r => val(r.ref)).find(Boolean) || (pre.length === 1 ? pre[0] : ''); }
  M = { cust, refs, rows: rows.map(r => ({ raw: r, img: r.img || 0, ...guess(r, cust), qty: toNum(r.qty) || '', on: true, mine: false })) }; go('read');
}
page('read', {
  title: 'مراجعة المقروء', both: true, form: true, tab: 'orders', back: () => easy() ? ['enew', 'items'] : ['write', 'new'], ok: () => !!M && !isCust(),
  view() {
    const N = custNames(), I = uniq(cands(M.cust).map(c => c.item)), many = Object.keys(M.refs).length > 1; let img = -1;
    return h`<section class="card grid top">${dr.D.id ? '' : f('الزبون', h`<input data-ch="rdCust" value="${M.cust}" list="rc"><datalist id="rc">${N.map(n => h`<option value="${n}">`)}</datalist>`, 'w2')}</section><div class="lns">${M.rows.map((r, i) => h`${r.img !== img && (img = r.img, h`<div class="refr">${f(`رقم طلبية الزبون${many ? ` (الصورة ${r.img + 1})` : ''}`, h`<input data-in="rdRef" data-i="${r.img}" value="${M.refs[r.img]}">`)}</div>`)}<div class="ln ${!r.on && 'offl'}"><input type="checkbox" data-ch="rdOn" data-i="${i}" ${r.on ? h`checked` : ''} aria-label="تضمين السطر ${i + 1}"><div class="grid"><p class="w2 src"><b>${val(r.raw.item) || '—'}${val(r.raw.color) && ' · ' + val(r.raw.color)}</b><small>${val(r.raw.clause) && ltr(val(r.raw.clause))} ${spec(r.raw)}</small></p>
      ${f(h`الصنف عندنا ${r.sure ? h`<em class="grn">محفوظ</em>` : r.item ? r.mine ? '' : h`<em class="amb">تأكّد</em>` : h`<em class="red">اختر</em>`}`, h`<select data-ch="rdItem" data-i="${i}">${opt(I, r.item, 'اختر')}</select>`, 'w2')}${f('القياس', h`<select data-ch="rd" data-i="${i}" data-k="size">${opt(r.item ? sizes(r.item) : [], r.size)}</select>`)}${f('الكمية (دزينة)', h`<input data-in="rd" data-i="${i}" data-k="qty" inputmode="decimal" value="${r.qty}">`)}</div></div>`)}</div>
      <footer class="save"><div></div><div><button class="btn" data-do="rdGo">إضافة إلى الطلبية</button></div></footer>`;
  }
});
const shrink = file => new Promise(ok => { const u = URL.createObjectURL(file), i = new Image(); i.onload = () => { const s = Math.min(1, 1400 / Math.max(i.naturalWidth, i.naturalHeight)), c = document.createElement('canvas'); c.width = Math.round(i.naturalWidth * s); c.height = Math.round(i.naturalHeight * s); const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(i, 0, 0, c.width, c.height); URL.revokeObjectURL(u); ok(c.toDataURL('image/jpeg', .85).split(',')[1]); }; i.onerror = () => { URL.revokeObjectURL(u); ok(null); }; i.src = u; });
on({
  readImg() {
    if (!st.cfg.gem) return toast(isMgr() && can('admin') ? 'أضف مفتاح Gemini من إعدادات المعمل أولاً' : 'قراءة الصور غير مفعّلة، راجع المدير', true);
    const i = document.createElement('input'); i.type = 'file'; i.accept = 'image/*'; i.multiple = true;
    i.onchange = async () => { const all = await Promise.all([...i.files].slice(0, 10).map(shrink)), L = all.filter(Boolean); if (!L.length) return toast('تعذّر فتح الصور', true); if (!dr.D) dr.resume();
      box('قراءة الصور', h`<div class="empty spin">${icon('cam')}<p>${L.length > 1 ? `تُقرأ ${L.length} صور…` : 'تُقرأ الصورة…'}</p></div>`); const r = await call('scan', L); closeBox(); if (r) r.v.length ? review(r.v) : toast('لم أجد أسطراً في الصورة', true); }; i.click();
  },
  readText: () => { box('لصق من الإكسل', h`<form data-go="readGo">${f('انسخ الأسطر مع سطر العناوين والصقها هنا', h`<textarea name="t" rows="7" dir="auto" required></textarea>`)}<button class="btn">قراءة</button></form>`); $('#box textarea').focus(); },
  readGo(d) { const R = parse(d.t); if (!R.length) return toast('لم أجد أسطراً. انسخ مع سطر العناوين', true); if (!dr.D) dr.resume(); closeBox(); review(R); },
  rdCust(v) { M.cust = v.trim(); for (const r of M.rows) if (!r.mine) Object.assign(r, guess(r.raw, M.cust)); render(true); }, rdRef(v, el) { M.refs[el.dataset.i] = v; }, rd(v, el) { M.rows[el.dataset.i][el.dataset.k] = v; }, rdOn(v, el) { M.rows[el.dataset.i].on = el.checked; render(true); },
  rdItem(v, el) { const r = M.rows[el.dataset.i], z = v ? sizes(v) : []; Object.assign(r, { item: v, mine: true, sure: false, size: z.includes(r.size) ? r.size : z[0] || '' }); render(true); },
  rdGo() {
    const L = M.rows.filter(r => r.on); if (!M.cust && !dr.D.cust) return toast('اختر الزبون', true); if (!L.length) return toast('لا توجد أسطر مختارة', true);
    if (L.some(r => !r.item || !r.size)) return toast('اختر «الصنف عندنا» لكل سطر', true); if (L.some(r => !(toNum(r.qty) > 0))) return toast('الكمية ناقصة في أحد الأسطر', true);
    const learn = {}, D = dr.D; if (!D.id) { D.cust = M.cust; D.phone ||= custPhone(M.cust); }
    D.lines = dr.filled().concat(L.map(r => { const l = pickSize({ ...dr.line(), item: r.item, grp: grpOf(r.item) }, r.size), c = norm(val(r.raw.color)), w = /^ابيض/.test(c) ? 'أبيض' : 'ملون'; if (c && colors(l.item, l.size).includes(w)) l.color = w; learn[key(r.raw)] = { item: r.item, size: r.size };
      return { ...l, qty: toNum(r.qty), clause: val(r.raw.clause), ref: M.refs[r.img].trim(), note: [val(r.raw.color) && 'لون: ' + val(r.raw.color), spec(r.raw)].filter(Boolean).join(' · ') }; }));
    dr.touch(); const cust = D.cust; M = null; easy() ? swap('enew', 'basket') : swap('write', D.id || 'new'); toast('أُضيفت البنود، راجعها ثم أرسل'); call('imapSave', cust, learn);
  }
});
