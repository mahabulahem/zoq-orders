// أدوات صغيرة بلا حالة
class Raw { constructor(s) { this.s = s; } toString() { return this.s; } }
export const raw = s => new Raw(s);
const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const out = v => v == null || v === false || v === true ? '' : v instanceof Raw ? v.s : Array.isArray(v) ? v.map(out).join('') : esc(v);
// كل قيمة داخل القالب تُنظَّف تلقائياً، إلا ما صنعه h نفسه
export const h = (s, ...v) => new Raw(s.reduce((a, x, i) => a + x + (i < v.length ? out(v[i]) : ''), ''));

export const $ = (q, el = document) => el.querySelector(q);
export const latin = s => String(s ?? '').replace(/[٠-٩۰-۹]/g, c => c.charCodeAt(0) & 15).replace(/٫/g, '.').replace(/٬/g, '');
export const toNum = s => { const n = Number(latin(s).replace(/,(?=\d{3}(\D|$))/g, '').replace(',', '.').replace(/[^\d.]/g, '')); return Number.isFinite(n) ? n : 0; };
export const sum = (L, f) => L.reduce((a, x) => a + (Number(f(x)) || 0), 0);
export const uniq = L => [...new Set(L)];
export const today = () => { const d = new Date(); return new Date(d - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10); };
export const dmy = s => /^\d{4}-\d\d-\d\d/.test(s || '') ? s.slice(0, 10).split('-').reverse().map(Number).join('.') : s || '';
export const fmt = (x, d) => (Number(x) || 0).toLocaleString('en-US', { minimumFractionDigits: d || 0, maximumFractionDigits: d ?? 2 });
export const ltr = s => h`<bdi dir="ltr">${s}</bdi>`;
export const dz = q => h`<bdi>${fmt(q)}</bdi> دزينة`;
// بحث لا يفرّق بين أشكال الألف والتاء المربوطة والياء، ولا بين الأرقام العربية واللاتينية
export const norm = s => latin(s).toLowerCase().replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/[\u064b-\u0652\u0640]/g, '').replace(/\s+/g, ' ').trim();
export const has = (text, q) => norm(q).split(' ').every(w => norm(text).includes(w));

const P = 'zo.'; // العنوان مشترك مع برامج أخرى، فلكل مفتاح بادئة
export const mem = {
  get(k, d = null) { try { return JSON.parse(localStorage.getItem(P + k)) ?? d; } catch { return d; } },
  set(k, v) { try { v == null ? localStorage.removeItem(P + k) : localStorage.setItem(P + k, JSON.stringify(v)); } catch { /* التخزين ممتلئ أو ممنوع */ } },
  clear() { try { for (const k of Object.keys(localStorage)) if (k.startsWith(P) && !['mode', 'big', 'theme', 'skin'].includes(k.slice(P.length))) localStorage.removeItem(k); } catch { /* كذلك */ } }
};
