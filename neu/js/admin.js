// المزيد: الحساب والحسابات والإعدادات والسجل
import { h, ltr, dmy, fmt, mem, toNum } from './util.js';
import { st, isMgr, isCust, can, PERMS, custNames, easy } from './state.js';
import { page, on, act, call, go, link, render, swap, back, toast, ask, box, closeBox, signOut, home, money, empty } from './app.js';
import { icon } from './icons.js';
import { opt, f } from './write.js';
import { themeName } from './theme.js';
import { splash, splashReady } from './splash.js';

export const VERSION = '1.10';
const adm = () => isMgr() && can('admin');
const seg = (act, v, L) => h`<div class="seg">${L.map(([k, t]) => h`<button data-do="${act}" data-a="${k}" aria-pressed="${String(v === k)}">${t}</button>`)}</div>`;


page('more', {
  title: 'المزيد', tab: 'more', both: true,
  view() {
    const go = (p, i, t, s) => h`<a class="row" href="${link(p)}">${icon(i)}<span class="g"><b>${t}</b></span>${s && h`<small>${s}</small>`}</a>`, b = (a, i, t, c = '') => h`<button class="row ${c}" data-do="${a}">${icon(i)}<span class="g"><b>${t}</b></span></button>`;
    return h`<section class="card head"><div><h2>${st.me.name}</h2><small>${st.me.role} · ${PERMS[st.me.perm][0]}</small></div></section>
      <h2 class="sec">طريقة العمل</h2>${seg('mode', easy() ? 'easy' : 'adv', [['easy', 'الوضع السهل'], ['adv', 'الوضع المتطور']])}
      <h2 class="sec">الخط</h2>${seg('bigger', mem.get('big') ? '1' : '', [['', 'عادي'], ['1', 'كبير']])}
      <div class="rows gap">${go('look', 'drop', 'الألوان والتصميم', themeName())}${!isCust() && h`${go('tools', 'merch', 'الأدوات')}${easy() && go('custs', 'cust', 'الزبائن')}`}${isMgr() && can('edit') && go('learn', 'idea', 'ما تعلّمه البرنامج')}${b('intro', 'eye', 'عرض الانترو')}${adm() && h`${go('users', 'cust', 'الحسابات', st.users.length)}${go('settings', 'cfg', 'إعدادات المعمل')}${go('log', 'clock', 'آخر التغييرات')}`}${b('pin', 'key', 'تغيير رمز الدخول')}${st.me.owner && st.cfg.trial && b('bring', 'sync', 'جلب آخر البيانات من البرنامج القديم')}${b('out', 'out', 'تسجيل الخروج', 'red')}</div>
      <p class="ver">${st.cfg.fact} · ${VERSION}</p>`;
  }
});
export const pinForm = first => h`<form data-go="pinGo">${f('الرمز الجديد', h`<input name="a" type="password" inputmode="numeric" autocomplete="new-password" minlength="6" maxlength="8" required>`)}${f('الرمز مرة ثانية', h`<input name="b" type="password" inputmode="numeric" autocomplete="new-password" minlength="6" maxlength="8" required>`)}<small class="mut">من 6 إلى 8 أرقام</small><button class="btn">حفظ الرمز</button></form>`;
on({
  mode(m) { mem.set('mode', m); swap(home()); }, bigger(v) { mem.set('big', v ? 1 : null); render(true); }, intro() { splash(); splashReady(); },
  pin: () => box('تغيير رمز الدخول', pinForm()), async pinGo(d) { if (d.a !== d.b) return toast('الرمزان غير متطابقين', true); if (await call('myPin', d.a)) { closeBox(); render(); toast('تغيّر رمز الدخول'); act('entered'); } },
  out: () => ask('تسجيل الخروج', 'تحتاج رمز الدخول للعودة.', 'خروج', 'outGo'), async outGo() { closeBox(); await call('logout'); signOut(); },
  bring: () => box('جلب آخر البيانات', h`<p class="note">تُستبدل كل بيانات هذه النسخة ببيانات البرنامج القديم، ويُمحى ما أُدخل هنا للتجربة.</p><form data-go="bringGo">${f('رمز المدير في البرنامج القديم', h`<input name="p" type="password" inputmode="numeric" autocomplete="off" required>`)}<button class="btn red">استبدال البيانات</button></form>`),
  async bringGo(d) { const r = await call('bring', d.p); if (r) { render(true); moved(r.v); } }
});
export const moved = m => box('وصلت البيانات', h`<div class="rows">${[['الطلبيات', m.orders], ['البنود', m.lines], ['سطور التسليم', m.deliv], ['الكمية المطلوبة', fmt(m.qty) + ' دزينة'], ['قيمة الطلبيات', money(m.total)], ['الدفعات', m.pays], ['الأصناف', m.items], ['الحسابات', m.users]].map(([k, v]) => h`<div class="row"><span class="g">${k}</span><b>${v}</b></div>`)}</div>${m.lostUsers > 0 && h`<p class="note">${m.lostUsers} حساب لم يُنقل لأن رمزه مكرر.</p>`}<button class="btn" data-do="entered">تمام</button>`);

// ——— الحسابات ———
page('users', { title: 'الحسابات', back: 'more', tab: 'more', both: true, ok: adm, view: () => h`<button class="btn" data-do="usr">${icon('plus')}حساب جديد</button><div class="rows gap">${st.users.length ? st.users.map(u => h`<button class="row" data-do="usr" data-a="${u.id}"><span class="g"><b>${u.name}</b><small>${u.role}${u.cust && u.cust !== u.name && ' · ' + u.cust} · ${PERMS[u.perm]?.[0]}</small></span></button>`) : empty('لا توجد حسابات بعد.')}</div>` });
let U = null;
const usrBox = () => box(U.id ? U.name : 'حساب جديد', h`<form data-go="usrGo">${f('الاسم', h`<input name="name" value="${U.name}" required data-in="usrK">`)}${f('الدور', h`<select name="role" data-ch="usrRole">${opt(['زبون', 'إنتاج', 'مدير'], U.role)}</select>`)}${U.role === 'زبون' && f('اسم الزبون في الطلبيات', h`<input name="cust" value="${U.cust}" list="uc" required data-in="usrK"><datalist id="uc">${custNames().map(c => h`<option value="${c}">`)}</datalist>`)}${f('الصلاحية', h`<select name="perm" data-ch="usrK">${Object.entries(PERMS).filter(([k]) => U.role === 'مدير' || ['view', 'add', 'edit'].includes(k)).map(([k, v]) => h`<option value="${k}" ${k === U.perm ? h`selected` : ''}>${v[0]}</option>`)}</select>`)}${f('الهاتف', h`<input name="phone" inputmode="tel" value="${U.phone}" data-in="usrK">`)}${f(U.id ? 'رمز جديد (اتركه فارغاً ليبقى كما هو)' : 'رمز الدخول (6 إلى 8 أرقام)', h`<input name="pin" inputmode="numeric" autocomplete="off" maxlength="8" ${U.id ? '' : h`required`}>`)}<button class="btn">حفظ</button>${U.id && U.id !== st.me.id && h`<button type="button" class="btn sec red" data-do="usrDel">حذف الحساب</button>`}</form>`);
on({
  usr(id) { U = id ? { ...st.users.find(u => u.id === id) } : { id: '', name: '', role: 'زبون', perm: 'edit', cust: '', phone: '' }; usrBox(); }, usrK(v, el) { U[el.name] = v; }, usrRole(v) { U.role = v; U.perm = v === 'مدير' ? 'full' : 'edit'; usrBox(); },
  async usrGo(d) { if (await call('usrSave', { ...d, id: U.id })) { closeBox(); render(true); toast('حُفظ الحساب'); } },
  usrDel: () => ask('حذف الحساب', `لن يستطيع ${U.name} الدخول بعد الآن. الطلبيات تبقى.`, 'حذف', 'usrDelGo'), async usrDelGo() { closeBox(); if (await call('usrDrop', U.id)) { render(true); toast('حُذف الحساب'); } }
});

// ——— إعدادات المعمل ———
page('settings', { title: 'إعدادات المعمل', back: 'more', tab: 'more', both: true, form: true, ok: adm, view: () => h`<form class="card grid top" data-go="cfgGo">${f('اسم المعمل', h`<input name="fact" value="${st.cfg.fact}">`, 'w2')}${f('الهاتف', h`<input name="phone" inputmode="tel" value="${st.cfg.phone}">`)}${f('العنوان', h`<input name="addr" value="${st.cfg.addr}">`)}${f('العملة', h`<input name="cur" value="${st.cfg.cur}">`)}${f('نسبة السباندكس', h`<input name="spx" inputmode="decimal" value="${st.cfg.spx}">`)}${f('نسبة البولستر', h`<input name="pol" inputmode="decimal" value="${st.cfg.pol}">`)}${f(h`مفتاح Gemini لقراءة الصور ${st.cfg.gem ? h`<em class="grn">محفوظ</em>` : h`<em class="amb">غير محفوظ</em>`}`, h`<input name="gemKey" type="password" autocomplete="off" placeholder="${st.cfg.gem ? '••••••••' : ''}">`, 'w2')}<button class="btn w2">حفظ</button></form>` });
on({ async cfgGo(d) { if (await call('cfgSave', { ...d, spx: toNum(d.spx), pol: toNum(d.pol) })) { toast('حُفظت الإعدادات'); back('more'); } } });

// ——— السجل ———
let logs = null;
const ACT = { add: 'أضاف', update: 'عدّل', delete: 'حذف', status: 'غيّر حالة', deliv: 'سجّل تسليم', pin: 'غيّر رمز الدخول', settings: 'غيّر الإعدادات', reconcile: 'طابق حساب', restore: 'استرجع', export: 'صدّر إلى معمل ذوق', unexport: 'ألغى تصدير', hide: 'أخفى', show: 'أظهر', price: 'غيّر أسعار' }, KEY = { ord: 'الطلبية', dln: 'دفعة تسليم للطلبية', cat: 'الصنف', cust: 'الزبون', usr: 'الحساب', pay: 'دفعة من', cfg: '' };
const say = l => { const i = l.info || {}; return [i.no || i.item || i.name || i.cust || '', i.no && i.cust, i.from && i.to && `${i.from} ← ${i.to}`, i.amount && fmt(i.amount)].filter(Boolean).join(' · '); };
page('log', {
  title: 'آخر التغييرات', back: 'more', tab: 'more', both: true, ok: adm,
  view: () => logs ? h`<div class="rows">${logs.length ? logs.map(l => h`<div class="row"><span class="g"><b>${ACT[l.act] || l.act} ${['pin', 'settings', 'reconcile', 'deliv'].includes(l.act) ? '' : KEY[l.key]} ${say(l)}</b><small>${l.user} · ${ltr(dmy(l.at))} ${ltr(l.at.slice(11, 16))}</small></span>${l.back && h`<button class="btn sec sm" data-do="restore" data-a="${l.id}">استرجاع</button>`}</div>`) : empty('لا توجد تغييرات بعد.')}</div>` : h`<div class="empty"><p>لحظة…</p></div>`,
  async after() { if (logs) { return; } const r = await call('logList'); logs = r ? r.v : []; if (location.hash === '#log') render(true); setTimeout(() => { logs = null; }, 0); }
});
on({ async restore(id) { if (await call('restore', id)) { toast('تم الاسترجاع'); render(true); } } });
