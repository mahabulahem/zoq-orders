// الألوان وشكل النوافذ: الخيارات نفسها الموجودة في معمل ذوق
import { h, mem } from './util.js';
import { st } from './state.js';
import { page, on, call, render } from './app.js';
import { icon } from './icons.js';

const T = [ // [المفتاح، الاسم، الأساس، الرأس، الكتابة عليه، اللون الرئيسي، وهو في الداكن]
  ['zoq', 'هوية ذوق · حسب الجهاز', 'auto'], ['zoq-w', 'هوية ذوق · خلفية بيضاء', 'light'], ['zoq-b', 'هوية ذوق · خلفية سوداء', 'dark'],
  ['device', 'حسب إعداد الجهاز', 'auto', '#1F3864', '#ffffff', '#1F3864', '#8fb0e8'],
  ['navy-d', 'أزرق داكن · خلفية سوداء', 'dark', '#2c4373', '#ffffff', '#8fb0e8'], ['navy-l', 'أزرق داكن · خلفية بيضاء', 'light', '#1F3864', '#ffffff', '#1F3864'],
  ['green-d', 'أخضر داكن · خلفية سوداء', 'dark', '#1B5E3A', '#ffffff', '#59c98a'], ['green-l', 'أخضر داكن · خلفية بيضاء', 'light', '#14532D', '#ffffff', '#14532D'],
  ['gold-d', 'ذهبي لامع · خلفية سوداء', 'dark', '#D9A441', '#17130A', '#E0B84E'], ['gold-l', 'ذهبي داكن · خلفية بيضاء', 'light', '#8A6A1F', '#ffffff', '#7A5D1B'],
  ['wine-d', 'نبيذي · خلفية سوداء', 'dark', '#7A2E3B', '#ffffff', '#e08a99'], ['wine-l', 'نبيذي · خلفية بيضاء', 'light', '#6B2230', '#ffffff', '#6B2230'],
  ['teal-d', 'تركوازي · خلفية سوداء', 'dark', '#0E6E68', '#ffffff', '#3fbdb4'], ['teal-l', 'تركوازي · خلفية بيضاء', 'light', '#0C5A55', '#ffffff', '#0C5A55'],
  ['coal-d', 'فحمي · خلفية سوداء', 'dark', '#2A2E36', '#ffffff', '#aab3c0'], ['coal-l', 'فحمي · خلفية بيضاء', 'light', '#33383F', '#ffffff', '#33383F']
];
const BASE = {
  light: { bg: '#f2f3f6', card: '#ffffff', up: '#f7f8fa', ink: '#15171c', mut: '#5b6373', line: '#e2e5ec', red: '#b3261e', grn: '#146c2e', amb: '#8a5a00' },
  dark: { bg: '#101216', card: '#181b21', up: '#1f232b', ink: '#e9ecf2', mut: '#98a1b3', line: '#282d37', red: '#e58279', grn: '#5fc47e', amb: '#d9a441' }
};
const DUO = { light: ['#ffffff', '#002623', '#f4f5f3', '#e0e4e2'], dark: ['#161616', '#002623', '#222423', '#363a38'] };
const SKINS = [['أساسي', ''], ['بلّوري', 'glass'], ['ثلاثي الأبعاد', 'd3']], night = matchMedia('(prefers-color-scheme: dark)');
const OLD = { light: 'zoq-w', dark: 'zoq-b' }, cur = () => { const k = mem.get('theme'); return T.find(t => t[0] === (OLD[k] || k)) || T[0]; }, base = t => t[2] === 'auto' ? night.matches ? 'dark' : 'light' : t[2];
export const skin = () => (SKINS.find(s => s[0] === mem.get('skin')) || SKINS[0])[1];

export function theme() {
  const t = cur(), b = base(t), r = document.documentElement, set = (k, v) => v ? r.style.setProperty('--' + k, v) : r.style.removeProperty('--' + k), duo = !t[3], acc = b === 'dark' && t[6] || t[5];
  r.dataset.theme = b; r.dataset.duo = duo ? '1' : '';
  for (const k in BASE.light) set(k, duo ? '' : BASE[b][k]);
  for (const [k, v] of Object.entries({ nav: t[3], navInk: t[4], tile: `color-mix(in srgb,${t[3]} 86%,${t[4]})`, acc, on: b === 'dark' ? '#101216' : '#ffffff', gold: acc, gold2: `color-mix(in srgb,${t[4]} 78%,${t[3]})`, star: t[4], starInk: t[3] })) set(k, duo ? '' : v);
  document.querySelector('meta[name=theme-color]').content = t[3] || '#002623';
}
night.addEventListener('change', theme);
// ما اختاره الحساب على جهاز آخر
export function fromAccount() { const l = st?.me.look; if (l && (l.theme !== mem.get('theme') || l.skin !== mem.get('skin'))) { mem.set('theme', l.theme || 'zoq'); mem.set('skin', l.skin || 'أساسي'); theme(); render(true); } }

page('look', {
  title: 'المظهر والخط', back: 'more', tab: 'more', both: true,
  view: () => h`<h2 class="sec">الخط</h2><div class="seg">${[['', 'عادي'], ['1', 'كبير']].map(([k, n]) => h`<button data-do="bigger" data-a="${k}" aria-pressed="${String(k === (mem.get('big') ? '1' : ''))}">${n}</button>`)}</div>
    <h2 class="sec">لون الواجهة <small>${T.length} خيار</small></h2><div class="ths">${T.map(t => { const b = base(t), p = t[3] ? [BASE[b].bg, t[3], BASE[b].card, BASE[b].line] : DUO[b]; return h`<button class="th" data-do="theme" data-a="${t[0]}" aria-pressed="${String(t === cur())}"><span class="thb" style="background:${p[0]}"><i style="background:${p[1]}"></i><i style="background:${p[2]};border:1px solid ${p[3]}"></i></span><b>${t[1]}</b></button>`; })}</div>
    <h2 class="sec">شكل النوافذ</h2><div class="ths c3">${SKINS.map(([n, k]) => h`<button class="th" data-do="skin" data-a="${n}" aria-pressed="${String(k === skin())}"><span class="sk ${k}"><i></i></span><b>${n}</b></button>`)}</div><button class="btn sec" data-do="intro">${icon('eye')}عرض الانترو</button>`
});
const save = () => { theme(); render(true); call('lookSave', { theme: cur()[0], skin: mem.get('skin', 'أساسي') }); };
on({ theme(v) { mem.set('theme', v); save(); }, skin(v) { mem.set('skin', v); save(); } });
