/* ---------- settings, look, goals, spending, gestures ---------- */
const NEW_WORDS = [
  ['Your money', 'أموالك', 'Votre argent', 'Tu dinero', 'Dein Geld', 'I tuoi soldi', 'Paranız'],
  ['Your Kesh', 'تطبيقك', 'Votre Kesh', 'Tu Kesh', 'Dein Kesh', 'Il tuo Kesh', 'Kesh ayarlarınız'],
  ['Cloud', 'السحابة', 'Cloud', 'Nube', 'Cloud', 'Cloud', 'Bulut'],
  ['Backup', 'النسخ', 'Sauvegarde', 'Copia', 'Sicherung', 'Backup', 'Yedek'],
  ['Look', 'المظهر', 'Style', 'Aspecto', 'Design', 'Aspetto', 'Görünüm'],
  ['Alerts', 'التنبيهات', 'Alertes', 'Avisos', 'Hinweise', 'Avvisi', 'Uyarılar'],
  ['Preview', 'معاينة', 'Aperçu', 'Vista previa', 'Vorschau', 'Anteprima', 'Önizleme'],
  ['Drag one pocket onto another to move money.', 'اسحبي جيباً فوق آخر لتحويل المال.', 'Glissez une poche sur une autre pour déplacer.', 'Arrastra un bolsillo sobre otro para mover.', 'Ziehe eine Tasche auf eine andere zum Umbuchen.', 'Trascina una tasca su un’altra per spostare.', 'Para aktarmak için bir cebi diğerine sürükleyin.'],
  ['Tap a planet to open it.', 'اضغطي على كوكب لفتحه.', 'Touchez une planète pour l’ouvrir.', 'Toca un planeta para abrirlo.', 'Tippe auf einen Planeten.', 'Tocca un pianeta per aprirlo.', 'Açmak için bir gezegene dokunun.']
];
const WORD_AT = ['ar', 'fr', 'es', 'de', 'it', 'tr'].indexOf(LANG) + 1;
if (WORD_AT) NEW_WORDS.forEach((row) => { AR[row[0]] = row[WORD_AT]; });

/* settings: the profile in the middle, round doors around it */
const door = (screen, icon, label, note) => `<button class="set" data-a="go" data-v="${screen}"><i>${svg(icon)}</i><b>${label}</b><small>${note || ''}</small></button>`;
SCREENS.settings = () => ['Settings', `<button class="me" data-a="go" data-v="profile"><span class="avatar big">${face(photo(), userName())}</span>
    <b>${esc(userName() || 'Your profile')}</b><small>${D.username ? '@' + esc(D.username) : 'Edit profile'}</small></button>
  <span class="doors-title">Your money</span><div class="doors">${door('account', 'user', 'Cloud')}${door('backup', 'wallet', 'Backup')}${door('security', 'shield', 'Security', D.pin ? 'PIN is on' : 'PIN is off')}</div>
  <span class="doors-title">Your Kesh</span><div class="doors">${door('appearance', 'gear', 'Look')}${door('notify', 'bill', 'Alerts')}${door('shortcuts', 'phone', 'Shortcuts')}</div>
  ${version() ? `<span class="muted version">Kesh ${esc(versionText())}</span>` : ''}`];

/* look: everything is a circle you can try */
const SHORT = { en: 'EN', ar: 'ع', fr: 'FR', es: 'ES', de: 'DE', it: 'IT', tr: 'TR' };
SCREENS.appearance = () => ['Appearance', `<div class="moon calm mini">${moonSvg(.55)}<span class="mid"><span class="big">Aa</span><small>Preview</small></span></div>
  <div class="picks3">${[['dark', 'Dark'], ['black', 'Black'], ['light', 'Light']].map(([m, l]) => `<button class="th ${theme.mode === m ? 'on' : ''}" data-a="themeMode" data-v="${m}"><i class="${m}"></i><small>${l}</small></button>`).join('')}</div>
  <div class="swatches">${Object.entries(ACCENTS).map(([k, [c]]) => `<button aria-label="${k}" class="${theme.accent === k ? 'on' : ''}" style="background:${c}" data-a="accent" data-v="${k}"></button>`).join('')}</div>
  <span class="doors-title">Text size</span><div class="sizes">${[[100, 'Normal'], [112, 'Large'], [125, 'Larger']].map(([v, l], i) => `<button class="s${i} ${zoom() === v ? 'on' : ''}" aria-label="${l}" data-a="textZoom" data-v="${v}">A</button>`).join('')}</div>
  <span class="doors-title">Language · اللغة</span><div class="langs">${LANGS.map(([v, l]) => `<button class="${LANG === v ? 'on' : ''}" aria-label="${l}" data-a="lang" data-v="${v}">${SHORT[v]}</button>`).join('')}</div>
  <span class="muted version">${LANGS.find((x) => x[0] === LANG)[1]}</span>`];

/* goals are planets; their rings close as you save */
SCREENS.goals = () => {
  const list = D.goals, open = list.find((g) => g.id === V.planet) || list[0];
  const pctOf = (g) => Math.min(100, Math.floor(g.have / g.need * 100));
  const planets = list.map((g, i) => `<button class="planet p${i % 3} ${open === g ? 'on' : ''}" data-a="planet" data-v="${g.id}"><span class="globe" style="--p:${pctOf(g)}"><i>${svg(goalIcon(g))}</i></span><b>${esc(g.name)}</b><small>${pctOf(g)}%</small></button>`).join('');
  let detail = '';
  if (open) {
    const done = open.have >= open.need, left = open.need - open.have;
    const months = open.deadline ? Math.max(1, Math.ceil((fromIso(open.deadline) - Date.now()) / (864e5 * 30.4))) : 0;
    detail = `<div class="card"><div class="row"><b class="grow">${esc(open.name)}</b><span class="muted">${money(open.have)} of ${num(open.need)}</span></div>
      ${open.deadline && left > 0 ? (open.deadline < today() ? `<span class="late">Deadline passed: ${day(fromIso(open.deadline))}</span>` : `<span class="muted">By ${day(fromIso(open.deadline))}: save ${money(Math.ceil(left / months))} a month</span>`) : ''}
      ${done ? '<b style="color:var(--acc2)">Completed ✓</b>' : `${field('g' + open.id, 'Amount to save', true)}<button class="btn" data-a="saveTo" data-v="${open.id}">Save</button>`}
      ${open.have > 0 ? `<button class="link" data-a="releaseGoal" data-v="${open.id}">Release saved money</button>` : ''}
      <div class="two"><button class="ghost" data-a="editGoal" data-v="${open.id}">Edit</button><button class="danger" data-a="deleteGoal" data-v="${open.id}">${armed === 'g' + open.id ? 'Tap again to delete' : 'Delete'}</button></div></div>`;
  }
  return ['Savings goals', list.length ? `<div class="planets">${planets}<button class="planet new" data-a="go" data-v="goalform" aria-label="New goal"><span class="globe"><i>${svg('plus')}</i></span></button></div><span class="muted version">Tap a planet to open it.</span>${detail}`
    : `<div class="empty">${svg('target')}<span>No goals yet.</span></div><button class="btn" data-a="go" data-v="goalform">${svg('plus')} New goal</button>`];
};
ACTIONS.planet = (v) => { V.planet = +v; armed = ''; };

/* spending: one bubble for each category, as big as its share */
const statsRings = SCREENS.stats;
SCREENS.stats = () => {
  const [t, body] = statsRings(), box = document.createElement('div');
  box.innerHTML = body;
  const by = {};
  D.txs.forEach((x) => { if (x.v < 0 && x.cat !== 'Debt' && x.cat !== 'Adjustment' && inMonth(x, 0)) by[x.cat] = (by[x.cat] || 0) - x.v; });
  const rows = Object.entries(by).sort((a, b) => b[1] - a[1]), sum = rows.reduce((a, r) => a + r[1], 0), max = rows.length ? rows[0][1] : 1;
  const donut = box.querySelector('.donut');
  if (donut) { donut.nextElementSibling.remove(); donut.remove(); }
  const title = [...box.querySelectorAll('b')].find((b) => b.textContent === 'Where it went');
  if (title && rows.length) {
    title.nextElementSibling.outerHTML = `<div class="spent">${rows.map(([cat, v], i) => {
      const size = Math.round(82 + 100 * Math.sqrt(v / max));
      return `<div class="drop-b" style="width:${size}px;height:${size}px;--c:${styleOf(cat)[1]};animation-delay:-${i * 1.1}s"><small>${esc(cat)}</small><b>${money(v)}</b><small>${Math.round(v / sum * 100)}%</small></div>`;
    }).join('')}</div>`;
  }
  box.querySelectorAll('.two').forEach((el) => el.classList.add('orbs'));
  return [t, box.innerHTML];
};

/* + opens into three circles; a tap keeps them open, a slide picks one */
const fanShut = () => { const f = document.getElementById('fan'); if (f) f.remove(); return !!f; };
const fanOpen = () => {
  fanShut();
  document.getElementById('app').insertAdjacentHTML('beforeend', `<div id="fan"><div class="arc">${[['add', 'plus', 'Add money'], ['spend', 'out', 'Spend'], ['move', 'swap', 'Move']]
    .map(([s, i, l]) => `<button data-to="${s}"><i>${svg(i)}</i><span>${l}</span></button>`).join('')}</div></div>`);
};
const fanPick = (to) => { fanShut(); go(to); };
const under = (e, sel) => { const el = document.elementFromPoint(e.clientX, e.clientY); return el && el.closest(sel); };
let gesture = null, swallow = false;
document.addEventListener('pointerdown', (e) => {
  swallow = false;
  const plus = e.target.closest('nav .plus'), pocketEl = e.target.closest('[data-pocket]');
  if (plus) {
    const open = !!document.getElementById('fan');
    if (open) fanShut(); else fanOpen();
    gesture = { plus: true, id: e.pointerId };
  } else if (pocketEl) gesture = { from: +pocketEl.dataset.pocket, el: pocketEl, x: e.clientX, y: e.clientY, id: e.pointerId };
});
document.addEventListener('pointermove', (e) => {
  if (!gesture || gesture.id !== e.pointerId) return;
  if (gesture.plus) {
    const hot = under(e, '#fan button');
    document.querySelectorAll('#fan button').forEach((b) => b.classList.toggle('hot', b === hot));
    return;
  }
  if (!gesture.ghost) {
    if (Math.hypot(e.clientX - gesture.x, e.clientY - gesture.y) < 14) return;
    gesture.ghost = gesture.el.querySelector('.pc').cloneNode(true);
    gesture.ghost.classList.add('ghost-pc');
    document.body.appendChild(gesture.ghost);
  }
  gesture.ghost.style.left = e.clientX + 'px';
  gesture.ghost.style.top = e.clientY + 'px';
  const target = under(e, '[data-pocket]');
  document.querySelectorAll('[data-pocket]').forEach((b) => b.classList.toggle('over', b === target && +b.dataset.pocket !== gesture.from));
});
const finish = (e, cancelled) => {
  const g = gesture;
  if (!g || g.id !== e.pointerId) return;
  gesture = null;
  if (g.plus) {
    const hot = !cancelled && under(e, '#fan button');
    if (hot) { swallow = true; fanPick(hot.dataset.to); }
    return;
  }
  if (!g.ghost) return;
  g.ghost.remove();
  swallow = true;
  document.querySelectorAll('[data-pocket]').forEach((b) => b.classList.remove('over'));
  const target = !cancelled && under(e, '[data-pocket]');
  if (!target || +target.dataset.pocket === g.from) return;
  localStorage.setItem('kesh.dragged', '1');
  go('move');
  V.from = g.from; V.to = +target.dataset.pocket; render();
  const amt = document.getElementById('amt');
  if (amt) amt.focus();
};
document.addEventListener('pointerup', (e) => finish(e, false));
document.addEventListener('pointercancel', (e) => finish(e, true));
// The click that follows a slide must not also open something.
window.addEventListener('click', (e) => {
  if (swallow) { swallow = false; e.stopPropagation(); e.preventDefault(); return; }
  const choice = e.target.closest('#fan button');
  if (choice) { e.stopPropagation(); return fanPick(choice.dataset.to); }
  if (e.target.closest('#fan')) fanShut();
  // A keyboard press on + has no pointer before it.
  if (e.target.closest('nav .plus') && e.detail === 0) fanOpen();
}, true);
const backBeforeOrbit = window.goBack;
window.goBack = () => (fanShut() ? true : backBeforeOrbit());

/* a small buzz and a falling drop for each new entry, and a sky that follows the clock */
let entries = D.txs.length, falling = false;
const skyNow = () => { const h = new Date().getHours(); return h >= 5 && h < 11 ? 'morning' : h < 17 && h >= 11 ? 'day' : h >= 17 && h < 20 ? 'evening' : 'night'; };
const renderBeforeOrbit = render;
render = () => {
  renderBeforeOrbit();
  const app = document.getElementById('app'), newest = D.txs[0];
  if (D.txs.length > entries && newest && Date.now() - newest.at < 5000) { falling = true; if (navigator.vibrate) navigator.vibrate(18); }
  entries = D.txs.length;
  app.dataset.sky = !locked && V.screen === 'home' ? skyNow() : '';
  if (locked) return;
  const plus = document.querySelector('nav .plus');
  if (plus) { delete plus.dataset.a; delete plus.dataset.v; }
  if (V.screen !== 'home' && V.screen !== 'settings') return;
  const gear = document.querySelector('header .ib[data-v="settings"]');
  if (gear) gear.remove();
  if (V.screen !== 'home') return;
  const moon = document.querySelector('.orbit .moon');
  if (moon && falling) { moon.insertAdjacentHTML('beforeend', '<i class="raindrop"></i>'); falling = false; }
  const pondEl = document.querySelector('.pond');
  if (pondEl && D.pockets.length > 1 && !localStorage.getItem('kesh.dragged')) pondEl.insertAdjacentHTML('afterend', '<span class="muted version">Drag one pocket onto another to move money.</span>');
};
localisePatterns();
render();
