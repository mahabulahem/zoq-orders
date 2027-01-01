// سحب السطر يكشف خياراته، ونصف دائرة فوق زر الإضافة. على الكمبيوتر زر ⋮ يكشف الخيارات نفسها
import { h } from './util.js';
import { icon } from './icons.js';
import { on } from './app.js';
// L: [الإجراء، النص، الأيقونة، اللون، القيمة، قيمة ثانية]
export const swipe = (row, L) => { L = L.filter(Boolean); return L.length ? h`<div class="swx"><div class="swa">${L.map(([a, t, i, c, v, b]) => h`<button class="${c}" data-do="${a}" data-a="${v}" data-b="${b}" tabindex="-1">${icon(i)}<span>${t}</span></button>`)}</div><div class="swr" style="--n:${L.length}">${row}<button class="swd" data-do="swOpen" aria-label="خيارات">${icon('dots')}</button></div></div>` : row; };
let el = null, open = null, x0, y0, base, w, drag, vx, lx, lt, just = 0;
const set = (e, px, anim) => { e.style.transition = anim ? 'transform .32s cubic-bezier(.32,.72,0,1)' : 'none'; e.style.transform = px ? `translateX(${px}px)` : ''; };
const shut = () => { if (open) { set(open, 0, 1); open = null; } }, wide = e => e.previousElementSibling.offsetWidth;
document.addEventListener('touchstart', e => { const r = e.target.closest?.('.swr'); if (e.target.closest?.('.swa')) return; if (!r) return shut(); if (open && open !== r) shut(); el = r; w = wide(r); x0 = lx = e.touches[0].clientX; y0 = e.touches[0].clientY; base = open === r ? w : 0; drag = false; vx = 0; lt = Date.now(); }, { passive: true });
document.addEventListener('touchmove', e => {
  if (!el) return; const x = e.touches[0].clientX, dx = x - x0, dy = e.touches[0].clientY - y0;
  if (!drag) { if (Math.abs(dx) < 10 && Math.abs(dy) < 10) return; if (Math.abs(dy) > Math.abs(dx)) { el = null; return; } drag = true; }
  let p = base + dx; if (p > w) p = w + (p - w) / 3; if (p < 0) p = Math.max(p / 4, -18); const t = Date.now(); if (t > lt) vx = .8 * (x - lx) / (t - lt) + .2 * vx; lx = x; lt = t; el.dataset.p = p; set(el, p);
}, { passive: true });
const end = () => { const e = el; el = null; if (!e || !drag) return; just = Date.now(); const go = Math.abs(vx) > .35 ? vx > 0 : +e.dataset.p > w / 2; set(e, go ? w : 0, 1); open = go ? e : open === e ? null : open; };
document.addEventListener('touchend', end, { passive: true }); document.addEventListener('touchcancel', end, { passive: true });
document.addEventListener('click', e => { if (Date.now() - just < 450 && e.target.closest?.('.swr')) { e.preventDefault(); e.stopPropagation(); just = 0; } else if (!e.target.closest?.('.swd')) setTimeout(shut); }, true);
on({ swOpen(a, b) { const r = b.closest('.swr'), was = open === r; shut(); if (!was) { set(r, wide(r), 1); open = r; } } });

// ——— نصف الدائرة ———
let F = null;
export const fan = L => { if (F) return fanOff(); F = document.createElement('div'); F.id = 'fan'; const n = L.length; F.innerHTML = h`${L.map(([a, t, i, v = '', b], k) => { const g = Math.PI * (k + .5) / n; return h`<button data-do="${a}" data-a="${v}" data-b="${b}" style="--x:${(Math.cos(g) * 1).toFixed(3)};--y:${(-Math.sin(g)).toFixed(3)};--i:${k}"><i>${icon(i)}</i><span>${t}</span></button>`; })}`; document.body.append(F); requestAnimationFrame(() => F?.classList.add('on')); document.body.classList.add('fanned'); };
export const fanOff = () => { if (!F) return; const f = F; F = null; f.classList.remove('on'); document.body.classList.remove('fanned'); setTimeout(() => f.remove(), 220); };
document.addEventListener('click', e => { if (F && !e.target.closest('[data-do=fan]')) fanOff(); });
addEventListener('hashchange', () => { fanOff(); shut(); });
