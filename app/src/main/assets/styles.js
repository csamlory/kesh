/* ---------- five looks for the whole app (per phone) ---------- */
const STYLE_KEY = 'kesh.style';
// name, theme and accent a style starts with, and the colour of the system bars (dark, light).
const LOOKS = {
  moon: ['Moon', 'dark', 'purple', '#0E0E12', '#F5F4F9'],
  cloud: ['Soft cloud', 'light', 'purple', '#15132A', '#F6F3FF'],
  line: ['Fine line', 'black', 'purple', '#000000', '#FFFFFF'],
  glass: ['Glass', 'dark', 'purple', '#2A1650', '#EDE7FF'],
  sunset: ['Sunset', 'dark', 'orange', '#3A1650', '#FFF1EA']
};
const styleNow = () => (LOOKS[stored(STYLE_KEY)] ? stored(STYLE_KEY) : 'moon');
const STYLE_WORDS = [
  ['Style', 'الشكل', 'Style', 'Estilo', 'Stil', 'Stile', 'Stil'],
  ['Moon', 'القمر', 'Lune', 'Luna', 'Mond', 'Luna', 'Ay'],
  ['Soft cloud', 'الغيمة', 'Nuage', 'Nube', 'Wolke', 'Nuvola', 'Bulut'],
  ['Fine line', 'الخط الرفيع', 'Trait fin', 'Línea fina', 'Feine Linie', 'Linea sottile', 'İnce çizgi'],
  ['Glass', 'الزجاج', 'Verre', 'Cristal', 'Glas', 'Vetro', 'Cam'],
  ['Sunset', 'الغروب', 'Crépuscule', 'Atardecer', 'Abendrot', 'Tramonto', 'Gün batımı']
];
if (WORD_AT) STYLE_WORDS.forEach((row) => { AR[row[0]] = row[WORD_AT]; });

const applyThemeBeforeStyles = applyTheme;
applyTheme = () => {
  applyThemeBeforeStyles();
  const style = styleNow(), light = theme.mode === 'light';
  document.documentElement.dataset.style = style;
  if (style !== 'moon' && window.Android && Android.setBars) Android.setBars(LOOKS[style][light ? 4 : 3], light);
};
ACTIONS.style = (v) => {
  if (!LOOKS[v]) return;
  keepIt(STYLE_KEY, v);
  theme.mode = LOOKS[v][1]; theme.accent = LOOKS[v][2];
  localStorage.setItem(THEME, JSON.stringify(theme));
  applyTheme();
};

const totalIn = () => {
  const view = CURRENCIES.includes(D.view) && rateOf(D.view) ? D.view : '';
  return { amount: D.hide ? '•••••' : view ? (total() / rateOf(view)).toLocaleString('en-US', { maximumFractionDigits: 2 }) : total().toLocaleString('en-US'), unit: view ? SIGN[view] : 'DA' };
};
const todayLine = () => (shows('safe') ? `<span class="todayline"><span>Safe to spend today</span> <b>${D.hide ? '•••••' : money(todayMoon().left)}</b></span>` : '');
const totalButton = () => { const t = totalIn(); return `<button class="centre" data-a="curList"><small>TOTAL BALANCE</small><span class="big">${t.amount}</span><em>${t.unit} ▾</em></button>`; };
const HEROES = {
  // Each pocket takes an arc of the ring as large as its share.
  cloud: () => {
    const full = D.pockets.reduce((a, p) => a + Math.max(0, p.v), 0), shades = ['var(--acc)', 'var(--text)', 'var(--acc2)', '#FF9DC4'];
    let from = 0;
    const arcs = D.pockets.map((p, i) => {
      const part = full ? Math.max(0, p.v) / full * 100 : 0, arc = part > 2 ? `<circle cx="120" cy="120" r="106" pathLength="100" style="stroke:${shades[i % 4]};stroke-dasharray:${(part - 2).toFixed(2)} 100;stroke-dashoffset:${(-from).toFixed(2)}"/>` : '';
      from += part;
      return arc;
    }).join('');
    return `<div class="herox ringx"><svg viewBox="0 0 240 240" aria-hidden="true"><circle class="track" cx="120" cy="120" r="106"/>${arcs}</svg>${totalButton()}</div>${todayLine()}`;
  },
  line: () => `<div class="herox plainx">${totalButton()}</div>${todayLine()}`,
  // The pockets themselves are the picture.
  glass: () => {
    const max = Math.max(1, ...D.pockets.map((p) => p.v));
    return `<div class="herox glassx">${D.pockets.map((p, i) => {
      const size = Math.round(108 + 66 * Math.sqrt(Math.max(0, p.v) / max));
      return `<button class="pk" data-a="open" data-v="${p.id}" data-pocket="${p.id}"><span class="pc g${i % 3}" style="width:${size}px;height:${size}px;animation-delay:-${i * 1.4}s"><small>${esc(p.name)}</small><b>${money(p.v)}</b></span></button>`;
    }).join('')}<button class="pk" data-a="go" data-v="newpocket" aria-label="New pocket"><span class="pc add">${svg('plus')}</span></button></div>${todayLine()}`;
  },
  // The sun goes down as today's money is spent.
  sunset: () => {
    const moon = todayMoon(), daily = shows('safe'), level = daily ? moon.level : 1;
    return `<button class="herox sunx" data-a="go" data-v="stats" aria-label="Analytics"><span class="sun" style="--down:${Math.round((1 - level) * 62)}px"></span>
      <span class="centre"><small>${daily ? 'Safe to spend today' : 'TOTAL BALANCE'}</small><span class="big">${D.hide ? '•••••' : daily ? moon.left.toLocaleString('en-US') : total().toLocaleString('en-US')}</span><em>DA</em></span></button>`;
  }
};
const homeBeforeStyles = SCREENS.home;
SCREENS.home = () => {
  const [t, body] = homeBeforeStyles(), style = styleNow();
  if (!HEROES[style]) return [t, body];
  const box = document.createElement('div');
  box.innerHTML = body;
  const orbit = box.querySelector('.orbit');
  if (!orbit) return [t, body];
  orbit.outerHTML = HEROES[style]();
  if (style === 'cloud' || style === 'line') box.querySelector('.totalpill').remove();
  if (style === 'glass') { const pondEl = box.querySelector('.pond'); if (pondEl) pondEl.remove(); }
  return [t, box.innerHTML];
};
const appearanceBeforeStyles = SCREENS.appearance;
SCREENS.appearance = () => {
  const [t, body] = appearanceBeforeStyles(), box = document.createElement('div');
  box.innerHTML = body;
  const preview = box.querySelector('.moon.mini');
  if (preview) preview.outerHTML = `<span class="doors-title">Style</span><div class="stylesx">${Object.entries(LOOKS).map(([k, [name]]) => `<button class="${styleNow() === k ? 'on' : ''}" data-a="style" data-v="${k}"><i class="look-${k}"></i><small>${name}</small></button>`).join('')}</div>`;
  return [t, box.innerHTML];
};
applyTheme();
localisePatterns();
render();
