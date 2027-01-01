// نقطة البداية: الهيكل وشاشة الدخول
import { h, $, mem } from './util.js';
import { st, isCust, isMgr, easy } from './state.js';
import { setShell, render, refresh, call, on, link, go, box, toast, closeBox, swap, back, home } from './app.js';
import { icon } from './icons.js';
import './orders.js'; import './write.js'; import './deliv.js'; import './cust.js'; import './cat.js'; import './read.js'; import './easy.js'; import './easy-read.js'; import { setRender } from './tools.js';
import { moved, pinForm } from './admin.js';
import { theme, fromAccount } from './theme.js';
import { splash, splashReady, splashStop } from './splash.js';
import { fan } from './swipe.js';


const tabs = () => easy() ? [['e', 'home', 'الرئيسية'], ['eorders', 'sheet', isCust() ? 'طلبياتي' : 'الطلبيات'], ['items', 'sock', 'الأصناف'], ['more', 'cfg', 'المزيد']]
  : [['orders', 'sheet', isCust() ? 'طلبياتي' : 'الطلبيات'], ...(isCust() ? [] : [['work', 'machine', 'الإنتاج'], ['custs', 'cust', 'الزبائن']]), ['items', 'sock', 'الأصناف'], ['more', 'more', 'المزيد']];
function shell({ title, body, p }) {
  const a = location.hash.slice(1).split('/').slice(1).map(decodeURIComponent), tab = typeof p.tab === 'function' ? p.tab(...a) : p.tab, b = p.up ? p.up(...a) : typeof p.back === 'function' ? p.back(...a).join('/') : p.back;
  const T = tabs(), add = st.me.perm !== 'view' && !easy(), t = ([k, i, n]) => h`<a href="${link(k)}" ${k === tab ? h`aria-current="page"` : ''}>${icon(i)}<span>${n}</span></a>`, mid = Math.ceil(T.length / 2);
  return h`<aside id="side"><div class="logo"><img src="lib/logo.jpg" alt="" width="44" height="44"><b>طلبات ذوق</b></div>${add && h`<a class="btn gold" href="${link('write', 'new')}">${icon('plus')}طلبية جديدة</a>`}<nav>${T.map(t)}</nav></aside>
    <div id="main"><header id="top">${b && h`<button class="ib" data-do="${p.up ? 'eback' : 'backTo'}" data-a="${b}" aria-label="رجوع">${icon('back')}</button>`}<h1>${title}</h1>${st.cfg.trial && h`<span class="pill trial">تجريبي</span>`}<button class="ib" data-do="reload" aria-label="تحديث">${icon('sync')}</button></header><main id="view">${body}</main></div>
    <nav id="bar">${T.slice(0, mid).map(t)}${add && h`<button class="add" data-do="fan" aria-label="إضافة">${icon('plus')}</button>`}${T.slice(mid).map(t)}</nav>`;
}
const login = () => mem.get('t') ? h`<div id="login"><img src="lib/logo.jpg" alt="ذوق" width="120" height="120"></div>` : h`<form id="login" data-go="login"><img src="lib/logo.jpg" alt="ذوق" width="120" height="120"><h1>طلبات ذوق</h1><label><span>رمز الدخول</span><input name="pin" type="password" inputmode="numeric" autocomplete="current-password" maxlength="8" required></label><button class="btn gold">دخول</button></form>`;
setShell(shell, login);
let news = null; // نتيجة نقل البيانات، تُعرض بعد اختيار الرمز
function enter() {
  fromAccount();
  const m = news;
  if (st.me.weak) return box('اختر رمز دخول جديداً', h`<p class="lead">رمز المدير الحالي سهل التخمين.</p>${pinForm()}`);
  if (m) { news = null; return moved(m); }
  if (!mem.get('mode')) box('كيف تفضّل العمل؟', h`<div class="ezg pick"><button class="ezb star" data-do="mode2" data-a="easy"><i>${icon('ok')}</i><span><b>الوضع السهل</b><small>سؤال واحد في كل شاشة</small></span></button><button class="ezb" data-do="mode2" data-a="adv"><i>${icon('more')}</i><span><b>الوضع المتطور</b><small>كل التفاصيل في شاشة واحدة</small></span></button></div>`);
}
on({
  entered() { closeBox(); enter(); }, hard: () => location.reload(),
  async login(d, form) { const b = $('button', form); b.disabled = true; b.textContent = 'لحظة…'; const r = await call('login', d.pin); if (r) { news = r.moved; render(); splashStop(); enter(); } else { b.disabled = false; b.textContent = 'دخول'; form.pin.value = ''; form.pin.focus(); } },
  mode2(m) { mem.set('mode', m); closeBox(); swap(home()); }, backTo: a => back(...a.split('/'))
});
on({ fan() { isCust() ? go('write', 'new') : fan([['go', 'طلبية', 'plus', 'write', 'new'], ['tlImg', 'من صورة', 'cam'], ['tlText', 'من الإكسل', 'paste'], ...isMgr() ? [['go', 'زبون', 'cust', 'custed', 'new'], ...st.me.perm === 'full' ? [['catAdd', 'صنف', 'sock']] : []] : []]); } });
setRender(render); theme(); render(); splash(); 
if (!mem.get('t')) splashReady();
if (mem.get('t')) { const r = await call('state'); splashReady(); if (r) { render(); enter(); } else if (mem.get('t')) { $('#app').innerHTML = h`<div id="login"><img src="lib/logo.jpg" alt="" width="120" height="120"><button class="btn gold" data-do="hard">إعادة المحاولة</button></div>`; toast('تعذّر الاتصال بالخادم', true); } }
let seen = Date.now(); document.addEventListener('visibilitychange', () => { if (document.hidden) seen = Date.now(); else if (st && Date.now() - seen > 3e4) refresh(); });
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js');
