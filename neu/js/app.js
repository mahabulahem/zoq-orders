// الشبكة والتنقل والنوافذ. الصفحات تسجّل نفسها عبر page، والأزرار عبر on
import { h, $, mem, latin, fmt, ltr } from './util.js';
import { st, setState, easy } from './state.js';
import { icon } from './icons.js';

const API = 'https://ewfypvpukfbrngdigoje.supabase.co/functions/v1/orders';
const url = () => /^(localhost|127\.0\.0\.1)$/.test(location.hostname) ? '/api' : API;

// ——— الخادم ———
let busy = 0;
export const call = (fn, ...args) => post(fn, args);
// more: ما يُرسل مع الطلب خارج معاملاته، مثل صور الطلبية
export async function post(fn, args, more) {
  const quiet = fn === 'state';
  if (busy && !quiet) return null; // ضغطة مكررة
  if (!quiet) { busy++; document.body.classList.add('busy'); }
  let r;
  try { r = await (await fetch(url(), { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ fn, args, t: mem.get('t'), ...more }), signal: AbortSignal.timeout(fn === 'scan' ? 12e4 : 45e3) })).json(); }
  catch { r = { ok: 0, err: navigator.onLine ? 'لم يصل ردّ من الخادم. تأكد من آخر عملية قبل إعادتها.' : 'لا يوجد اتصال بالإنترنت.' }; }
  finally { if (!quiet) { busy--; if (!busy) document.body.classList.remove('busy'); } }
  if (!r.ok) { if (r.out) signOut(); if (!quiet || r.out) toast(r.err, true); return null; }
  if (r.t) mem.set('t', r.t);
  if (r.st) setState(r.st);
  return r;
}
export function signOut() { mem.clear(); setState(null); closeBox(); render(); }
export async function refresh(say) { if (st && await call('state')) { if (!typing()) render(true); if (say) toast('تم التحديث'); } }
const typing = () => $('#box.on') || /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName) || pages[route().name]?.form;

// ——— التنقل ———
const pages = {}, acts = {};
export const page = (name, p) => { pages[name] = p; };
export const act = (name, a, b) => acts[name](a, { dataset: { b } });
export const on = (map) => Object.assign(acts, map);
export const route = () => { const [name = '', ...a] = location.hash.slice(1).split('/').map(x => { try { return decodeURIComponent(x); } catch { return x; } }); return { name, a }; };
export const link = (...p) => '#' + p.map(encodeURIComponent).join('/');
// كل خطوة تحمل رقمها في سجل المتصفح، فلا يخرج زر الرجوع من البرنامج
let at = history.state?.n || 0, way = 'fwd'; // way: اتجاه حركة الصفحة
export const go = (...p) => { const to = link(...p); if (to === location.hash) render(); else location.hash = to; };
export const swap = (...p) => { history.replaceState({ n: at }, '', link(...p)); render(); };
export const back = (...home) => { if (at > 0) history.back(); else { way = 'back'; swap(...home); } };
export const home = () => easy() ? 'e' : 'orders';

let vt = 0, mark = '', shell = () => '', last = '', loginPage = () => '';
export const setShell = (f, l) => { shell = f; loginPage = l; };
export function render(same) {
  const app = $('#app'), b = document.body;
  if (!st) { b.className = 'out'; app.innerHTML = loginPage(); return; }
  let { name, a } = route(), p = pages[name];
  if (!p || p.ok && !p.ok(...a) || (easy() ? !name.startsWith('e') && !p.both : name.startsWith('e'))) { name = home(); a = []; p = pages[name]; history.replaceState({ n: at }, '', link(name)); }
  const key = location.hash, y = scrollY, keep = same === true || key === last;
  b.className = [easy() ? 'ez' : 'adv', mem.get('big') && 'big', b.classList.contains('busy') && 'busy', mem.get('skin') === 'بلّوري' ? 'glass' : mem.get('skin') === 'ثلاثي الأبعاد' && 'd3', p.dark && 'dark-head'].filter(Boolean).join(' ');
  app.innerHTML = shell({ name, title: typeof p.title === 'function' ? p.title(...a) : p.title, body: p.view(...a), p });
  document.title = 'طلبات ذوق'; last = key;
  if (keep) scrollTo(0, y); else { scrollTo(0, 0); const v = $('#view'); v?.classList.add('in', way); clearTimeout(vt); vt = setTimeout(() => v?.classList.remove('in', 'fwd', 'back', 'tab'), 900); }
  way = 'fwd'; flash();
  p.after?.(...a);
}
// السطر الذي أُضيف أو تغيّر يلمع عند ظهوره
export const shine = k => { mark = String(k); };
function flash() { if (!mark) return; const e = document.querySelector(`#view [data-k0="${CSS.escape(mark)}"]`); if (e) { e.classList.add('flash'); e.scrollIntoView({ block: 'nearest' }); mark = ''; } }
document.addEventListener('click', e => { if (e.target.closest?.('#bar a,#side nav a')) way = 'tab'; }, true);
addEventListener('hashchange', () => { if (history.state) { if (history.state.n < at) way = 'back'; at = history.state.n; } else history.replaceState({ n: ++at }, ''); closeBox(); render(); });

// ——— الأحداث: data-do للضغط، data-in للكتابة، data-ch للاختيار ———
const fire = (kind, e) => { const el = e.target.closest?.(`[data-${kind}]`); if (!el || el.disabled) return; const f = acts[el.dataset[kind]]; if (!f) return console.error('إجراء ناقص: ' + el.dataset[kind]); f(kind === 'do' ? el.dataset.a : el.value, el, e); };
document.addEventListener('click', e => { if (e.target.id === 'box') return closeBox(); fire('do', e); });
document.addEventListener('input', e => { const el = e.target; if (/^(decimal|numeric|tel)$/.test(el.inputMode) && latin(el.value) !== el.value) el.value = latin(el.value); fire('in', e); });
document.addEventListener('change', e => fire('ch', e));
document.addEventListener('submit', e => { e.preventDefault(); acts[e.target.dataset.go]?.(Object.fromEntries(new FormData(e.target)), e.target); });
document.addEventListener('keydown', e => { if (e.key === 'Escape') closeBox(); });

// ——— نافذة ورسالة ———
let from = null, bt = 0;
export function box(title, body) {
  const b = $('#box'); if (!b.classList.contains('on')) from = document.activeElement;
  b.innerHTML = h`<div class="sheet" role="dialog" aria-modal="true" aria-label="${title}"><header><h2>${title}</h2><button class="ib" data-do="close" aria-label="إغلاق">${icon('x')}</button></header><div class="in">${body}</div></div>`;
  clearTimeout(bt); b.classList.remove('off'); b.classList.add('on'); $('.sheet', b).tabIndex = -1; $('.sheet', b).focus({ preventScroll: true });
}
export function closeBox() { const b = $('#box'); if (!b?.classList.contains('on')) return; b.classList.remove('on'); b.classList.add('off'); bt = setTimeout(() => { b.classList.remove('off'); b.innerHTML = ''; }, 190); from?.focus?.({ preventScroll: true }); }
export const ask = (title, text, btn, act, a = '', cls = 'red') => box(title, h`<p class="lead">${text}</p><button class="btn ${cls}" data-do="${act}" data-a="${a}">${btn}</button>`);
let tt;
export function toast(m, bad) { const t = $('#toast'); t.textContent = m; t.className = 'on' + (bad ? ' bad' : ''); clearTimeout(tt); tt = setTimeout(() => { t.className = ''; }, bad ? 5500 : 2600); }
document.addEventListener('zo', e => acts[e.detail]?.());
on({ close: closeBox, back: a => back(a || home()), go: (a, el) => go(...[a, el.dataset.b].filter(x => x !== undefined)), reload: () => refresh(true) });

export const money = x => ltr((x < 0 ? '-' : '') + (st.cfg.cur || '$') + fmt(Math.abs(x), 2));
export const pill = (text, kind) => h`<span class="pill ${kind}">${text}</span>`;
export const empty = (text, more) => h`<div class="empty">${icon('box')}<p>${text}</p>${more}</div>`;
