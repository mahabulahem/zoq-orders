// الانترو: أسطوانة ماكينة الجوارب. الخيط يدخل ويدور، والإبر ترتفع، ثم يقفز الشعار وتنحاك الصفوف تحته.
// يبقى حتى تكتمل الحركة وتصل البيانات، ثم يخرج بفتحة دائرية من الشعار. الضغطة المطوّلة تتخطّاه
import { h, raw } from './util.js';
const el = document.getElementById('splash'), MIN = 3000; let min = false, ready = false, gone = true, t1, played = false;
function draw() {
  let s = '', row = '';
  for (let i = 0; i < 32; i++) s += `<g transform="rotate(${(i * 11.25).toFixed(2)})"><g class="nd" style="--i:${i}"><path d="M0 -106V-133"/><path d="M0 -133q0 -6 4 -6t4 6v3"/></g></g>`;
  for (let r = 0; r < 3; r++) for (let c = 0; c < 9; c++) row += `<path style="--k:${r * 9 + (r % 2 ? 8 - c : c)}" transform="translate(${c * 22} ${r * 15})" d="M2 2Q7 2.5 11 16Q15 2.5 20 2"/>`;
  el.innerHTML = h`<div class="spGlow"></div><div class="spBox"><svg class="spCyl" viewBox="-170 -170 340 340" aria-hidden="true"><defs><linearGradient id="spG" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#c9b896"/><stop offset=".5" stop-color="#988561"/><stop offset="1" stop-color="#6f6044"/></linearGradient></defs><g class="turn"><circle class="rim" r="102"/><circle class="rim b" r="147"/>${raw(s)}</g><path class="yarn" pathLength="100" d="M420 -330C250 -250 210 -60 118 0A118 118 0 1 1 117.900 -4"/><circle class="yarn two" pathLength="100" r="112" transform="rotate(-90)"/></svg><div class="spMark"><img alt="" src="lib/logo.jpg"></div></div><div class="spName">طلبات ذوق</div><svg class="spRow" viewBox="-2 -2 202 52" aria-hidden="true">${raw(row)}</svg>`;
}
function leave() {
  if (gone || !min || !ready) return; gone = true; clearTimeout(t1); el.classList.remove('wait'); el.classList.add('out');
  setTimeout(countUp, 280); setTimeout(() => { el.hidden = true; el.className = ''; }, 820);
}
export function splash() {
  el.hidden = false; gone = false; min = false; ready = false; el.className = ''; if (!el.firstChild) draw(); void el.offsetWidth;
  // الآيفون يحمّل الصفحة وهي مخفية: تبدأ الحركة عندما تُرسم فعلاً
  let n = 0, last = 0, on = false; const start = () => { if (on) return; on = true; el.classList.add('go'); t1 = setTimeout(() => { min = true; leave(); if (!gone) el.classList.add('wait'); }, MIN); };
  const tick = t => { if (on) return; n = last && t - last < 50 && !document.hidden ? n + 1 : 0; last = t; n >= 4 ? start() : requestAnimationFrame(tick); }; requestAnimationFrame(tick); setTimeout(start, 2500);
}
export const splashReady = () => { ready = true; leave(); };
export const splashStop = () => { if (gone) return; min = ready = true; leave(); };
let down = 0; el.addEventListener('pointerdown', () => { down = Date.now(); }); el.addEventListener('pointerup', () => { if (Date.now() - down > 450) { min = ready = true; leave(); } });

// الأرقام الكبيرة تعدّ من صفر إلى قيمتها، مرة واحدة عند فتح البرنامج
export function countUp() {
  if (played) return; const L = [];
  for (const e of document.querySelectorAll('.hero strong,.hero b,.ezn b')) for (const n of [...e.childNodes, ...e.querySelectorAll('bdi')].flatMap(x => x.nodeType === 3 ? [x] : x.tagName === 'BDI' ? [...x.childNodes] : [])) {
    const m = n.nodeValue.match(/[\d,]*\.?\d+/), v = m && Number(m[0].replace(/,/g, '')); if (!(v >= 2) || L.some(x => x.n === n)) continue; L.push({ n, v, txt: n.nodeValue, m, d: (m[0].split('.')[1] || '').length });
  }
  if (!L.length) return; played = true; let t0 = null;
  const step = t => { t0 ??= t; const k = Math.min(1, (t - t0) / 900), z = 1 - (1 - k) ** 3; for (const x of L) if (x.n.isConnected) x.n.nodeValue = k === 1 ? x.txt : x.txt.replace(x.m[0], (x.v * z).toLocaleString('en-US', { minimumFractionDigits: x.d, maximumFractionDigits: x.d })); if (k < 1) requestAnimationFrame(step); };
  requestAnimationFrame(step);
}
