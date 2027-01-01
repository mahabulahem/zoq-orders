// الوضع السهل: سؤال واحد في كل شاشة. يكتب في المسودة نفسها التي يستعملها الوضع المتطور
import { h, $, fmt, dz, dmy, ltr, sum, toNum, has, uniq, mem } from './util.js';
import { st, S, KIND, isMgr, isProd, isCust, can, easy, order, linesOf, remain, qtyOf, net, editable, canDel, nextStep, items, groups, sizes, colors, grpOf, pickSize, custNames, custPhone, usual, lastQty } from './state.js';
import { page, on, act, link, go, swap, render, back, toast, ask, money, pill, empty } from './app.js';
import { icon } from './icons.js';
import { nLines, count } from './orders.js';
import { M, dropRead } from './read.js';
import { V, openDeliv, saveDeliv } from './deliv.js';
import * as dr from './draft.js';

export const big = (act, a, i, t, s, cls = '') => h`<button class="ezb ${cls}" data-do="${act}" data-a="${a}">${i && h`<i>${icon(i)}</i>`}<span><b>${t}</b>${s && h`<small>${s}</small>`}</span></button>`;
export const hd = (t, s) => h`<div class="ezq"><h1>${t}</h1>${s && h`<p>${s}</p>`}</div>`;
const D = () => dr.D || dr.resume();
const waitingDraft = () => { const d = dr.D && !dr.D.id ? dr.D : mem.get('draft'); return d?.lines?.length ? d : null; };
const todo = s => st.orders.filter(o => o.status === s);

// ——— البداية ———
page('e', {
  title: 'طلبات ذوق', tab: 'e',
  view() {
    const t = new Date().getHours(), d = waitingDraft(), A = todo(S.req), B = todo(S.prod), left = sum([...A, ...B], o => sum(remain(o.id), l => l.remain));
    return h`<div class="ezq"><h1>${t < 12 ? 'صباح الخير' : 'مساء الخير'}</h1><p>${new Date().toLocaleDateString('ar-SY-u-nu-latn', { weekday: 'long', day: 'numeric', month: 'long' })}</p></div>
      <div class="ezn"><button data-do="go" data-a="eorders" data-b="new"><small>بانتظار الإنتاج</small><b>${A.length}</b></button><button data-do="go" data-a="eorders" data-b="run"><small>باقي للتسليم</small><b>${dz(left)}</b></button></div>
      <div class="ezg c2">${M && !isCust() && big('go2', `eread/${M.at || 0}`, 'cam', 'أكمل مراجعة الصورة', h`${M.cust} · ${nLines(M.rows.length)}`, 'wide')}${d && big('go2', 'enew/basket', 'note', 'أكمل الطلبية', h`${d.cust || 'بلا اسم'} · ${nLines(d.lines.length)}`, 'wide')}
        ${can('add') && h`${big('eNew', '', 'plus', 'طلبية جديدة', '', 'star')}${!isCust() && big('eImg', '', 'cam', 'طلبية من صورة', '', 'pure')}${st.orders.length > 0 && big('go', 'eagain', 'undo', 'تكرار طلبية', '', isCust() ? 'pure' : '')}`}
        ${!isCust() && can('edit') && big('go2', 'eorders/new', 'machine', 'بدء الإنتاج', A.length ? count(A.length, 'طلبية واحدة', 'طلبيتان', 'طلبيات', 'طلبية') : '')}
        ${!isCust() && can('add') && big('go2', 'eorders/run', 'truck', 'تسجيل تسليم', B.length ? count(B.length, 'طلبية واحدة', 'طلبيتان', 'طلبيات', 'طلبية') : '')}
        ${big('go', 'eorders', 'sheet', isCust() ? 'طلبياتي' : 'كل الطلبيات')}${isCust() ? big('go', 'items', 'sock', 'الأصناف') : h`${big('go', 'custs', 'cust', 'الزبائن')}${big('go', 'tools', 'merch', 'الأدوات')}`}</div>`;
  }
});
on({
  fromCalc(L) { dr.start(); const d = D(); d.lines = L.map(l => ({ ...pickSize({ ...dr.line(), item: l.item, grp: grpOf(l.item) }, l.size), qty: toNum(l.q) })); dr.touch(); go(...easy() ? ['enew', isCust() ? 'basket' : 'cust'] : ['write', 'new']); },
  go2: a => go(...a.split('/')), eback: a => swap(...a.split('/')),
  eNew() { if (waitingDraft() || M) return ask('طلبية جديدة', 'لديك طلبية لم تُرسل بعد. تُمسح إذا بدأت من جديد.', 'مسح والبدء من جديد', 'eFresh'); fresh(); }, eFresh: () => fresh(), eImg() { if (M) return go('eread', M.at || 0); if (!waitingDraft()) dr.start(); D(); eHow('img'); }, eHow: k => eHow(k)
});
function fresh() { dr.start(); dropRead(); via = ''; go('enew', isCust() ? 'items' : 'how'); }
function eHow(k) { if (k && !st.cfg.gem) return act('readImg'); via = k; step(k && D().cust ? 'shot' : 'cust'); }

// ——— إدخال الطلبية ———
let cur = null, q = '', grp = '', val = '', typed = false, fromBasket = false; // typed: أول رقم يُكتب يحلّ محل الكمية المعروضة
const same = (l, x = cur) => l.item === x.item && l.size === x.size && (l.color || '') === (x.color || '') && !l.clause && !l.ref;
// لوحة الأرقام لكل شاشة كمية
export const padSet = v => { val = v; typed = false; }, padVal = () => val;
export const pad = (last, act, label) => h`<div class="ezamt" id="amt" aria-live="polite">${amt()}</div>
      <div class="eztip">${last.length ? last.map(n => h`<button data-do="eSet" data-a="${n}"><small>آخر مرة</small> ${fmt(n)}</button>`) : [10, 50, 100].map(n => h`<button data-do="eSet" data-a="${n}">${n}</button>`)}<button data-do="ePlus" data-a="10">+10</button></div>
      <div class="ezpad">${[1, 2, 3, 4, 5, 6, 7, 8, 9, '.', 0].map(k => h`<button data-do="eKey" data-a="${k}">${k}</button>`)}<button data-do="eKey" data-a="x" aria-label="مسح آخر رقم">${icon('bksp')}</button></div><button class="ezb star mid" data-do="${act}"><span><b>${label}</b></span></button>`;
let via = ''; // الطلبية من صورة: بعد الزبون تأتي الصورة بدل الأصناف
const afterCust = () => step(via === 'img' ? 'shot' : D().lines.length ? 'basket' : 'items');
const steps = {
  how: () => h`${hd('كيف تُدخل الطلبية؟')}<div class="ezg">${big('eHow', 'img', 'cam', 'من صورة', '', 'star')}${big('eHow', '', 'edit', 'خطوة بخطوة')}${st.orders.length > 0 && big('go', 'eagain', 'undo', 'تكرار طلبية سابقة')}</div>`,
  shot: () => h`${hd('أين صورة الطلبية؟', D().cust)}<div class="ezg">${big('shot', '1', 'cam', 'الكاميرا', '', 'star')}${big('shot', '', 'sheet', 'اختيار صورة')}</div>`,
  cust() {
    const last = uniq(st.orders.map(o => o.cust)), N = uniq([...last, ...custNames()]).filter(n => custNames().includes(n));
    return h`${hd('لمن الطلبية؟')}${N.length > 8 && finder('زبون')}<div class="ezg">${big('eCustNew', '', 'plus', 'زبون جديد')}</div><div class="ezg" id="list">${custList(N)}</div>`;
  },
  name: () => h`${hd('ما اسم الزبون؟')}<form class="ezg" data-go="eName"><input class="ezin" name="cust" required autocomplete="off" placeholder="الاسم" aria-label="اسم الزبون"><input class="ezin" name="phone" inputmode="tel" autocomplete="off" placeholder="الهاتف، اختياري" aria-label="الهاتف"><button class="ezb star mid"><span><b>التالي</b></span></button></form>`,
  items() {
    const G = groups(D().cust); return h`${hd('ما الصنف؟', D().cust)}${finder('صنف')}${G.length > 1 && h`<div class="chips">${['', ...G].map(g => h`<button class="chip" aria-pressed="${String(grp === g)}" data-do="eGrp" data-a="${g}">${g || (usual(D().cust).length ? 'المعتاد أولاً' : 'الكل')}</button>`)}</div>`}<div class="ezg" id="list">${itemList()}</div>`;
  },
  size: () => h`${hd('أي قياس؟', cur.item)}<div class="ezg c2">${sizes(cur.item).map(z => { const n = sum(D().lines.filter(l => l.item === cur.item && l.size === z), l => toNum(l.qty)); return big('eSize', z, '', ltr(z), n > 0 && h`${icon('ok')} ${dz(n)}`, 'mid' + (n > 0 ? ' done' : '')); })}</div>${D().lines.some(l => l.item === cur.item) && big('go2', 'enew/basket', '', 'انتهيت من هذا الصنف', '', 'star mid')}`,
  color: () => h`${hd('أي لون؟', h`${cur.item} · ${ltr(cur.size)}`)}<div class="ezg c2">${colors(cur.item, cur.size).map(c => big('eColor', c, '', c, '', 'mid'))}</div>`,
  qty() {
    const L = lastQty(D().cust, cur.item, cur.size);
    return h`${hd('كم دزينة؟', h`${cur.item} · ${ltr(cur.size)}${cur.color && ' · ' + cur.color}`)}${pad(L, 'eAdd', fromBasket ? 'حفظ' : 'إضافة')}`;
  },
  basket() {
    via = ''; const d = D(), t = dr.total(), draft = !d.id || d.status === S.draft;
    return h`${hd(d.id ? 'تعديل الطلبية' : 'مراجعة الطلبية')}${!isCust() && (d.id ? h`<div class="ezitem"><b>${d.cust}</b></div>` : big('go2', 'enew/cust', 'cust', d.cust || 'اختر الزبون', 'الزبون'))}
      <div class="ezrows">${d.lines.map((l, i) => h`<div class="ezitem"><div><span>${ltr(l.size)}${l.color && ' · ' + l.color}${l.clause && ' · ' + l.clause}${l.ref && ' · طلبية ' + l.ref}</span><b>${l.item}</b>${l.note && h`<span>${l.note}</span>`}</div><strong>${dz(toNum(l.qty))}</strong><p><button data-do="eEdit" data-a="${i}">${icon('edit')}الكمية</button><button data-do="eDel" data-a="${i}">${icon('del')}حذف</button></p></div>`)}</div>
      ${d.pics && big('draftPics', '', 'eye', 'عرض صورة الطلبية')}${big('eMore', '', 'plus', d.lines.length ? 'صنف آخر' : 'أضف صنفاً')}<textarea class="ezin" rows="1" data-in="d" data-k="note" placeholder="ملاحظة، اختياري" aria-label="ملاحظة">${d.note}</textarea>
      ${d.lines.length > 0 && h`<div class="ezsum"><div><span>الكمية</span><b>${dz(t.qty)}</b></div>${!isProd() && h`<div><span>الإجمالي</span><b>${money(t.sum)}</b></div>`}</div>${big('eSend', draft ? '1' : '', 'send', d.id && !draft ? 'حفظ التعديل' : 'إرسال الطلبية', '', 'star')}${big('eDrop', '', 'del', d.id ? 'تراجع عن التعديل' : 'إلغاء الطلبية', '', 'no')}`}`;
  }
};
const parent = { how: 'e', shot: 'enew/cust', cust: () => D().lines.length ? 'enew/basket' : 'enew/how', name: 'enew/cust', items: () => D().lines.length || D().id ? 'enew/basket' : isCust() ? 'e' : 'enew/cust', size: 'enew/items', color: 'enew/size', qty: () => fromBasket ? 'enew/basket' : sizes(cur.item).length > 1 ? 'enew/size' : 'enew/items', basket: () => dr.D?.id ? 'eorder/' + dr.D.id : 'e' };
page('enew', {
  title: () => dr.D?.id ? 'تعديل طلبية' : 'طلبية جديدة', tab: 'e', form: true, up: s => { const p = parent[s]; return typeof p === 'function' ? p() : p; },
  ok: (s, id) => s === 'copy' ? !!order(id) && can('add') : !!steps[s] && (can('add') || !!dr.D?.id) && !(isCust() && ['how', 'shot', 'cust', 'name'].includes(s)) && (!['size', 'color', 'qty'].includes(s) || !!cur),
  view(s, id) { if (s === 'copy') { dr.copy(id); s = 'basket'; history.replaceState(history.state, '', link('enew', 'basket')); } D(); return h`${steps[s]()}${D().pics && s !== 'basket' && big('draftPics', '', 'eye', 'عرض صورة الطلبية')}`; },
  after(s) { if (s === 'name') $('.ezin').focus(); }
});
const finder = what => h`<label class="find">${icon('find')}<input type="search" data-in="eFind" value="${q}" placeholder="ابحث عن ${what}" aria-label="ابحث عن ${what}" enterkeyhint="search"></label>`;
const custList = N => { const L = N.filter(n => !q || has(n, q)); return L.length ? L.map(n => big('eCust', n, '', n)) : empty('لا توجد نتيجة.'); };
const itemList = () => { const c = D().cust, U = usual(c), I = items(grp, c), L = (q ? items('', c).filter(i => has(i + ' ' + grpOf(i), q)) : [...U.filter(i => I.includes(i)), ...I.filter(i => !U.includes(i))]); return L.length ? L.map(i => { const n = sum(D().lines.filter(l => l.item === i), l => toNum(l.qty)); return big('eItem', i, '', i, n > 0 ? h`${icon('ok')} ${dz(n)}` : sizes(i).length > 1 ? count(sizes(i).length, '', 'قياسان', 'قياسات', 'قياساً') : ltr(sizes(i)[0]), n > 0 ? 'done' : ''); }) : empty('لا توجد نتيجة.'); };
const amt = () => h`<bdi>${val || '0'}</bdi> <i>دزينة</i>`, show = () => { const a = $('#amt'); a.innerHTML = amt(); a.classList.remove('hop'); void a.offsetWidth; a.classList.add('hop'); };
const step = s => { q = ''; typed = false; go('enew', s); };
const askQty = () => { const l = D().lines.find(l => same(l)); val = l ? String(l.qty) : ''; step('qty'); };
const afterSize = () => { const c = colors(cur.item, cur.size); if (c.length > 1) step('color'); else { cur.color = c[0]; askQty(); } };
on({
  eFind(v) { q = v; const s = location.hash.split('/')[1]; $('#list').innerHTML = h`${s === 'cust' ? custList(custNames()) : itemList()}`; }, eGrp(g) { grp = g; q = ''; render(true); },
  eCust(n) { const d = D(); d.cust = n; d.phone = custPhone(n); dr.touch(); afterCust(); }, eCustNew: () => step('name'),
  eName(f) { const d = D(); if (!f.cust.trim()) return; d.cust = f.cust.trim(); d.phone = f.phone; dr.touch(); afterCust(); },
  eItem(i) { const z = sizes(i); fromBasket = false; cur = { ...dr.line(), item: i, grp: grpOf(i) }; if (z.length > 1) step('size'); else { cur.size = z[0]; afterSize(); } },
  eSize(z) { cur = { ...dr.line(), item: cur.item, grp: cur.grp, size: z }; afterSize(); }, eColor(c) { cur.color = c; askQty(); },
  eKey(k) { if (!typed && k !== 'x') val = ''; typed = true; if (k === 'x') val = val.slice(0, -1); else if (k === '.') { if (!val.includes('.')) val = (val || '0') + '.'; } else if (val.replace('.', '').length < 6) val = (val === '0' ? '' : val) + k; show(); }, eSet(n) { typed = false; val = String(n); show(); }, ePlus(n) { typed = false; val = String(toNum(val) + +n); show(); },
  eAdd() {
    if (!(toNum(val) > 0)) { toast('اكتب الكمية', true); return; } const d = D(), l = fromBasket ? cur : d.lines.find(l => same(l));
    if (l) l.qty = toNum(val); else { const c = cur.color; pickSize(cur, cur.size); if (c) cur.color = c; d.lines.push({ ...cur, qty: toNum(val) }); }
    dr.touch(); swap('enew', !fromBasket && sizes(cur.item).length > 1 ? 'size' : 'basket');
  },
  eMore: () => step('items'), eEdit(i) { cur = D().lines[i]; fromBasket = true; val = String(cur.qty); step('qty'); }, eDel(i) { D().lines.splice(i, 1); dr.touch(); render(true); },
  eDrop() { if (D().id) { const id = D().id; dr.drop(); swap('eorder', id); } else ask('إلغاء الطلبية', 'تُمسح كل الأصناف التي أدخلتها.', 'إلغاء الطلبية', 'eDropGo'); }, eDropGo() { dr.drop(); swap('e'); },
  async eSend(send) { const d = D(), isNew = !d.id; if (!d.cust.trim()) return step('cust'); const id = await dr.save(!!send); if (id) { cur = null; swap('eok', id, isNew || send ? 'new' : 'edit'); } }
});
page('eok', {
  title: 'تم', tab: 'e', ok: id => !!order(id),
  view(id, k) { const o = order(id); return h`<div class="eztick"><svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="21"/><path d="m14.5 25 6.5 6.5 13-14"/></svg></div><div class="ezq mid"><h1>${k === 'new' ? 'أُرسلت الطلبية' : k === 'done' ? 'تمت الطلبية' : k === 'part' ? 'حُفظ التسليم' : 'حُفظ التعديل'}</h1><p>${o.cust} · ${ltr(o.no)}</p></div>
    <div class="ezg">${waBtn(id, ['done', 'part'].includes(k) ? 'deliv' : 'order')}${k === 'new' && can('add') && big('eNew', '', 'plus', 'طلبية جديدة', '', 'star')}${['done', 'part'].includes(k) && big('go2', 'eorders/run', 'truck', 'تسليم طلبية أخرى', '', 'star')}${big('go', 'e', 'home', 'الرئيسية')}</div>`; }
});
const waBtn = (id, w) => h`<button class="ezb" data-do="wa" data-a="${id}" data-b="${w}"><i>${icon('whats')}</i><span><b>إرسال على واتساب</b></span></button>`;

// ——— الطلبيات ———
const card = (o, act = 'eopen') => h`<button class="ezrow" data-do="${act}" data-a="${o.id}"><span><b>${o.cust}</b><small>${ltr(o.no)} · ${ltr(dmy(o.date))} · ${dz(qtyOf(o.id))}</small></span>${act === 'eopen' && pill(o.status, KIND[o.status])}</button>`;
let n = 40;
page('eorders', {
  title: k => k === 'new' ? 'بدء الإنتاج' : k === 'run' ? 'تسجيل تسليم' : isCust() ? 'طلبياتي' : 'الطلبيات', tab: k => k ? 'e' : 'eorders', back: k => k ? ['e'] : [],
  view(k) {
    const L = k === 'new' ? todo(S.req) : k === 'run' ? todo(S.prod) : st.orders; const s = k && L[0] && nextStep(L[0]);
    return h`<div class="ezrows">${L.length ? L.slice(0, n).map(o => k && s ? h`<div class="ezitem"><div><span>${ltr(o.no)} · ${ltr(dmy(o.date))}</span><b>${o.cust}</b></div><strong>${dz(sum(remain(o.id), l => l.remain))}</strong><p><button data-do="eopen" data-a="${o.id}">${icon('sheet')}عرض</button><button class="yes" data-do="step" data-a="${o.id}" data-b="${s[0]}">${icon(k === 'new' ? 'machine' : 'truck')}${s[1]}</button></p></div>` : card(o)) : empty(k ? 'لا توجد طلبيات هنا الآن.' : 'لا توجد طلبيات بعد.')}</div>${L.length > n && big('eMoreRows', '', '', 'عرض المزيد', '', 'mid')}`;
  }
});
page('eagain', { title: 'تكرار طلبية', tab: 'e', back: 'e', ok: () => can('add'), view: () => h`${hd('أي طلبية نكرّر؟')}<div class="ezrows">${st.orders.slice(0, n).map(o => card(o, 'again'))}</div>${st.orders.length > n && big('eMoreRows', '', '', 'عرض المزيد', '', 'mid')}` });
page('eorder', {
  title: id => 'طلبية ' + order(id).no, tab: 'eorders', back: 'eorders', ok: id => !!order(id),
  view(id) {
    const o = order(id), s = nextStep(o), R = remain(id), run = o.status === S.prod;
    return h`${hd(o.cust, h`${ltr(dmy(o.date))} · ${o.status}`)}${o.note && h`<div class="ezitem"><b>${o.note}</b></div>`}<div class="ezrows">${R.map(l => h`<div class="ezitem"><div><span>${ltr(l.size)}${l.color && ' · ' + l.color}${l.clause && ' · ' + l.clause}</span><b>${l.item}</b>${l.note && h`<span>${l.note}</span>`}</div><strong>${dz(l.ordered)}</strong>${run && l.delivered > 0 && h`<span>سُلّم ${fmt(l.delivered)} · باقي ${fmt(l.remain)}</span>`}</div>`)}</div>
      <div class="ezsum"><div><span>الكمية</span><b>${dz(qtyOf(id))}</b></div>${!isProd() && h`<div><span>الإجمالي</span><b>${money(net(o))}</b></div>`}</div>
      <div class="ezg">${s && h`<button class="ezb star" data-do="step" data-a="${id}" data-b="${s[0]}"><i>${icon({ send: 'send', start: 'machine', deliver: 'truck', review: 'ok', export: 'link' }[s[0]])}</i><span><b>${s[1]}</b></span></button>`}
        ${st.pics.includes(id) && big('ordPics', id, 'cam', 'صورة الطلبية')}${editable(o) && [S.draft, S.req].includes(o.status) && big('eChange', id, 'edit', 'تعديل الطلبية')}${waBtn(id, 'order')}${h`<button class="ezb" data-do="pdf" data-a="${id}" data-b="order"><i>${icon('pdf')}</i><span><b>ملف PDF</b></span></button>`}${can('add') && big('again', id, 'undo', 'تكرار الطلبية')}
        ${canDel(o) && big('delOrd', id, 'del', 'حذف الطلبية', '', 'no')}</div>`;
  }
});
on({ eopen: id => go('eorder', id), eMoreRows() { n += 60; render(true); }, eChange(id) { dr.open(id); go('enew', 'basket'); } });

// ——— التسليم ———
let at = -1;
page('edeliv', {
  title: 'تسجيل تسليم', tab: 'e', form: true, up: (id, s) => s ? 'edeliv/' + id : 'eorders/run', ok: id => !!order(id) && order(id).status === S.prod && !isCust() && can('add'),
  view(id, s) {
    if (V?.id !== id || V.batch) openDeliv(id); const o = order(id), L = V.lines, left = sum(remain(id), l => l.remain), now = sum(L, l => toNum(l.qty));
    if (s === 'qty' && L[at]) return h`${hd('كم دزينة سُلّمت؟', h`${L[at].item} · ${ltr(L[at].size)} · باقي ${fmt(L[at].want)}`)}<div class="ezamt" id="amt" aria-live="polite">${amt()}</div><div class="eztip"><button data-do="eSet" data-a="${L[at].want}">كل الباقي ${fmt(L[at].want)}</button><button data-do="eSet" data-a="0">لم يُسلَّم</button></div><div class="ezpad">${[1, 2, 3, 4, 5, 6, 7, 8, 9, '.', 0].map(k => h`<button data-do="eKey" data-a="${k}">${k}</button>`)}<button data-do="eKey" data-a="x" aria-label="مسح آخر رقم">${icon('bksp')}</button></div>${big('dvQ', '', '', 'حفظ', '', 'star mid')}`;
    if (s === 'end') return h`${hd('هل انتهت الطلبية؟', now < left ? h`يبقى ${dz(left - now)} دون تسليم` : 'سُلّم كل المطلوب')}<div class="ezg">${big('dvDone', '1', 'ok', 'نعم، انتهت', now < left ? 'تُغلق على ما سُلّم فقط' : '', now < left ? '' : 'star')}${big('dvDone', '', 'clock', 'لا، يبقى تسليم لاحقاً', '', now < left ? 'star' : '')}</div>`;
    return h`${hd('ماذا سُلّم اليوم؟', h`${o.cust} · ${ltr(o.no)}`)}<div class="ezrows">${L.map((l, i) => h`<button class="ezrow" data-do="dvPick" data-a="${i}"><span><b>${l.item}</b><small>${ltr(l.size)}${l.color && ' · ' + l.color}${l.clause && ' · ' + l.clause} · باقي ${fmt(l.want)}</small>${l.note && h`<small>${l.note}</small>`}</span><b class="${toNum(l.qty) ? '' : 'zero'}">${fmt(l.qty)}</b>${icon('edit')}</button>`)}</div>
      <div class="ezsum"><div><span>المجموع</span><b>${dz(now)}</b></div></div>${now > 0 || !L.length ? big('go2', `edeliv/${id}/end`, 'ok', 'التالي', '', 'star') : ''}${big('dvZero', '', '', now > 0 ? 'ابدأ من الصفر' : 'كل الباقي', '', 'mid')}`;
  }
});
on({
  dvPick(i) { at = +i; typed = false; val = V.lines[i].qty ? String(V.lines[i].qty) : ''; go('edeliv', V.id, 'qty'); }, dvQ() { V.lines[at].qty = toNum(val); swap('edeliv', V.id); }, dvZero() { const on = sum(V.lines, l => toNum(l.qty)) > 0; for (const l of V.lines) l.qty = on ? 0 : l.want; render(true); },
  async dvDone(f) { const id = V.id; if (f && !can('edit')) return toast('حسابك لا يسمح بإتمام الطلبية', true); if (await saveDeliv(!!f)) swap('eok', id, f ? 'done' : 'part'); }
});
