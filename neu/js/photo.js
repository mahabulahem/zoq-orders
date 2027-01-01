// صور الطلبية: تصغيرها، حفظها مع المسودة، وعرضها مع التكبير والانتقال إلى الخانة المطلوبة
import { h, $, mem } from './util.js';
import { call, on, box } from './app.js';
import { icon } from './icons.js';

export let pics = mem.get('pics') || []; // صور المسودة الحالية (base64)
export const setPics = L => { pics = L; mem.set('pics', L.length ? L : null); };
export const shrink = file => new Promise(ok => {
  const u = URL.createObjectURL(file), i = new Image(), end = v => { URL.revokeObjectURL(u); ok(v); };
  i.onerror = () => end(null);
  i.onload = () => { const s = Math.min(1, 1700 / Math.max(i.naturalWidth, i.naturalHeight)), c = document.createElement('canvas'); c.width = Math.round(i.naturalWidth * s); c.height = Math.round(i.naturalHeight * s); const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(i, 0, 0, c.width, c.height); end(c.toDataURL('image/jpeg', .84).split(',')[1]); };
  i.src = u;
});

export let noPic = false; // أخفى المستخدم الصورة أثناء المراجعة
let P = { L: [], i: 0, z: 0, x: null, y: null };
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export const pane = (L, hide) => { if (P.L !== L) P = { L, i: 0, z: 0, x: null, y: null }; return h`<div class="ph"><div class="phs"><div class="phi"><img src="data:image/jpeg;base64,${L[P.i]}" alt="صورة الطلبية" draggable="false"><i class="hl"></i></div></div><div class="pht">${L.length > 1 && h`<b>${P.i + 1}/${L.length}</b><button class="ib" data-do="phNext" aria-label="الصورة التالية">${icon('back')}</button>`}<button class="ib" data-do="phZ" data-a="0.7" aria-label="تصغير">${icon('zout')}</button><button class="ib" data-do="phZ" data-a="1.45" aria-label="تكبير">${icon('zin')}</button>${hide && h`<button class="ib" data-do="phHide" aria-label="إظهار الصورة أو إخفاؤها">${icon('eye')}</button>`}</div></div>`; };
// بعد كل رسم: التكبير والموضع كما كانا. أول مرة: بحجم يُقرأ، من يمين الجدول
export function paneOn() {
  const s = $('.phs'), f = $('.phi'), img = $('.phi img'); if (!s) return;
  const go = () => { if (!P.z) P.z = clamp(img.naturalWidth * .56 / s.clientWidth, 1, 4); f.style.width = P.z * 100 + '%'; s.scrollLeft = P.x ?? s.scrollWidth; s.scrollTop = P.y ?? 0; if (P.at) spot(...P.at); };
  img.complete && img.naturalWidth ? go() : img.onload = go;
  s.onscroll = () => { P.x = s.scrollLeft; P.y = s.scrollTop; };
  let d0 = 0, z0 = 1; const dist = t => Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY);
  s.addEventListener('touchstart', e => { if (e.touches.length === 2) { d0 = dist(e.touches); z0 = P.z; } }, { passive: true });
  s.addEventListener('touchmove', e => { if (e.touches.length !== 2 || !d0) return; e.preventDefault(); const r = s.getBoundingClientRect(); zoom(z0 * dist(e.touches) / d0, (e.touches[0].clientX + e.touches[1].clientX) / 2 - r.left, (e.touches[0].clientY + e.touches[1].clientY) / 2 - r.top); }, { passive: false });
  s.addEventListener('wheel', e => { if (!e.ctrlKey) return; e.preventDefault(); const r = s.getBoundingClientRect(); zoom(P.z * (e.deltaY < 0 ? 1.1 : .91), e.clientX - r.left, e.clientY - r.top); }, { passive: false });
  s.ondblclick = e => { const r = s.getBoundingClientRect(); zoom(P.z > 1.05 ? 1 : 2.4, e.clientX - r.left, e.clientY - r.top); };
  let m = null; s.onpointerdown = e => { if (e.pointerType === 'mouse') { m = [e.clientX, e.clientY, s.scrollLeft, s.scrollTop]; s.setPointerCapture(e.pointerId); } }; s.onpointermove = e => { if (m) { s.scrollLeft = m[2] - e.clientX + m[0]; s.scrollTop = m[3] - e.clientY + m[1]; } }; s.onpointerup = () => { m = null; };
}
function zoom(z, x, y) { const s = $('.phs'), f = $('.phi'); if (!s) return; x ??= s.clientWidth / 2; y ??= s.clientHeight / 2; const a = (s.scrollLeft + x) / P.z, b = (s.scrollTop + y) / P.z; P.z = clamp(z, 1, 6); f.style.width = P.z * 100 + '%'; s.scrollLeft = a * P.z - x; s.scrollTop = b * P.z - y; }
// الانتقال إلى سطر أو خانة. rowBox: [أعلى، يسار، أسفل، يمين] من 1000، و col: [يسار، يمين]
export function spot(img, rowBox, col) {
  const nums = (a, n) => Array.isArray(a) && a.length === n && a.every(v => Number.isFinite(+v)); if (P.i !== img && P.L[img]) { P.i = img; P.at = [img, rowBox, col]; $('.phi img').src = 'data:image/jpeg;base64,' + P.L[img]; return paneOn(); }
  P.at = null; const s = $('.phs'), f = $('.phi'), H = $('.hl'); if (!s || !nums(rowBox, 4)) return H?.classList.remove('on');
  const c = nums(col, 2) ? [Math.min(...col), Math.max(...col)] : null, [t, l, b, r] = rowBox.map(Number), L = c ? c[0] : l, R = c ? c[1] : r, w = f.clientWidth, hh = f.clientHeight;
  Object.assign(H.style, { left: L / 10 + '%', width: (R - L) / 10 + '%', top: t / 10 + '%', height: (b - t) / 10 + '%' }); H.classList.add('on');
  const cx = c ? (L + R) / 2000 * w : null; s.scrollTo({ top: (t + b) / 2000 * hh - s.clientHeight / 2, ...(cx !== null && { left: cx - s.clientWidth / 2 }), behavior: 'smooth' });
}
export const viewPics = L => { box('صورة الطلبية', pane(L)); $('#box .sheet').style.maxWidth = '1100px'; paneOn(); };
on({
  phZ: k => zoom(P.z * k), phNext() { P.i = (P.i + 1) % P.L.length; P.z = 0; P.x = P.y = null; const b = $('.pht b'); b.textContent = `${P.i + 1}/${P.L.length}`; $('.hl').classList.remove('on'); $('.phi img').src = 'data:image/jpeg;base64,' + P.L[P.i]; paneOn(); },
  phHide: () => { noPic = $('.rd').classList.toggle('nopic'); }, draftPics: () => viewPics(pics),
  async ordPics(id) { const r = await call('pics', id); if (r?.v.length) viewPics(r.v); }
});
