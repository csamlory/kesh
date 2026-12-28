// Interface polish layered over the screens: header, avatar, category colours, day groups, chart.
Object.assign(ICON, {
  gear:'M12 9a3 3 0 1 0 0 6 3 3 0 1 0 0-6zM19 12l2-1-2-4-2 1-2-1V4H9v3L7 8 5 7l-2 4 2 1-2 1 2 4 2-1 2 1v3h6v-3l2-1 2 1 2-4z',
  back:'M15 5l-7 7 7 7', eyeOff:'M3 3l18 18M10 5c7-1 12 7 12 7l-3 4M6 7c-3 2-4 5-4 5s4 7 10 7l4-1',
  food:'M7 3v18M4 3v5a3 3 0 0 0 6 0V3M17 21V3c-3 2-4 5-4 10h4', bag:'M5 8h14l1 13H4zM9 8V6a3 3 0 0 1 6 0v2',
  bill:'M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6', fun:'M5 8h11v6a5 5 0 0 1-5 5h-1a5 5 0 0 1-5-5zM16 9h2a3 3 0 0 1 0 6h-2M8 3v2M12 3v2',
  work:'M4 8h16v12H4zM9 8V5h6v3M4 13h16', dots:'M5 12h.01M12 12h.01M19 12h.01'
});
const STYLE = { Food:['food','#FFB26B'], Transport:['car','#6BC5FF'], Bills:['bill','#FF8FA8'], Shopping:['bag','#FF9DE2'], Fun:['fun','#FFD966'],
  Salary:['work','#72E0A8'], Gift:['gift','#C3AEFF'], Debt:['user','#9FB4FF'], Adjustment:['cash','#A9A3BC'], Other:['dots','#B9A2FF'] };
const styleOf = (cat) => STYLE[cat] || STYLE.Other;

const dayName = (at) => {
  const start = (d) => new Date(d).setHours(0, 0, 0, 0);
  const days = Math.round((start(Date.now()) - start(at)) / 864e5);
  return days === 0 ? 'Today' : days === 1 ? 'Yesterday' : new Date(at).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
};
function decorateRows() {
  let last = '', box = null;
  document.querySelectorAll('main [data-a="editTx"]').forEach((row) => {
    const t = D.txs.find((x) => x.id === +row.dataset.v);
    if (!t) return;
    const [icon, color] = styleOf(t.cat), ic = row.querySelector('.ic');
    ic.innerHTML = svg(icon); ic.style.color = color; ic.style.background = color + '22';
    if (t.v > 0) row.lastElementChild.style.color = '#72E0A8';
    const name = dayName(t.at);
    if (row.parentElement !== box || name !== last) row.insertAdjacentHTML('beforebegin', `<span class="dayhead">${name}</span>`);
    box = row.parentElement; last = name;
  });
}

const userName = () => (D.name || (auth && (auth.name || auth.email.split('@')[0])) || '').trim();
const MAIN = ['home', 'count', 'debts', 'goals', 'stats', 'login', 'welcome'];
let countedFor = 0;
function countUp() {
  const el = document.querySelector('.total .amt');
  if (!el || D.hide || countedFor === enteredAt || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  countedFor = enteredAt;
  const goal = total(), start = performance.now();
  const step = (now) => {
    const k = Math.min(1, (now - start) / 600);
    if (!el.isConnected) return;
    el.firstChild.textContent = Math.round(goal * (1 - Math.pow(1 - k, 3))).toLocaleString('en-US') + ' ';
    if (k < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

const statsWithBudgets = SCREENS.stats;
SCREENS.stats = () => {
  const [title, body] = statsWithBudgets();
  const now = new Date(), by = {};
  D.txs.forEach((t) => { const d = new Date(t.at); if (t.v < 0 && t.cat !== 'Debt' && t.cat !== 'Adjustment' && d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear()) by[t.cat] = (by[t.cat] || 0) - t.v; });
  const sum = Object.values(by).reduce((a, v) => a + v, 0);
  if (!sum) return [title, body];
  let from = 0;
  const parts = Object.entries(by).sort((a, b) => b[1] - a[1]).map(([cat, v]) => { const to = from + v / sum * 100, p = { cat, color: styleOf(cat)[1], from, to }; from = to; return p; });
  return [title, `<div class="donut" style="background:conic-gradient(${parts.map((p) => `${p.color} ${p.from}% ${p.to}%`).join(',')})"><div><span class="muted">Spent</span><b>${money(sum)}</b></div></div>
    <div class="legend">${parts.map((p) => `<span><i style="background:${p.color}"></i>${esc(p.cat)} ${Math.round(p.to - p.from)}%</span>`).join('')}</div>${body}`];
};
const settingsBase = SCREENS.settings;
SCREENS.settings = () => { const [t, body] = settingsBase(); return [t, `<div class="card"><b>Your name</b>${`<input id="uname" aria-label="Your name" placeholder="Your name" maxlength="24" value="${esc(V.uname ?? userName())}">`}<button class="btn" data-a="saveName">Save name</button></div>${body}`]; };
ACTIONS.saveName = () => { D.name = val('uname').trim(); save(); toast('Name saved'); };
ACTIONS.back = () => window.goBack();

const signedInBase = signedIn;
signedIn = (r, email) => { if (r.displayName) V.displayName = r.displayName; const name = r.displayName; return signedInBase(r, email).then(() => { if (name && auth) keepAuth({ ...auth, name }); render(); }); };

const plainRender = render;
render = () => {
  plainRender();
  if (locked) return;
  const header = document.querySelector('header');
  if (V.screen === 'login') header.remove();
  else if (D.ready && V.screen !== 'welcome') {
    header.querySelector('[aria-label="Security and backup"]').innerHTML = svg('gear');
    header.querySelector('[aria-label="Security and backup"]').setAttribute('aria-label', 'Settings');
    header.querySelector('[data-a="hide"]').innerHTML = svg(D.hide ? 'eyeOff' : 'eye');
    const title = header.querySelector('small').textContent;
    if (V.screen === 'home') {
      const name = userName();
      header.querySelector('svg').outerHTML = `<button class="avatar" aria-label="Your profile" data-a="go" data-v="settings">${esc((name[0] || 'K').toUpperCase())}</button>`;
      header.querySelector('div').innerHTML = `<small>${new Date().getHours() < 12 ? 'Good morning' : new Date().getHours() < 18 ? 'Good afternoon' : 'Good evening'}</small><b>${esc(name || 'Kesh')}</b>`;
    } else if (!MAIN.includes(V.screen)) {
      header.querySelector('svg').outerHTML = `<button class="ib" aria-label="Back" data-a="back">${svg('back')}</button>`;
      header.querySelector('div').innerHTML = `<b>${esc(title)}</b>`;
    }
  }
  decorateRows();
  countUp();
};
document.addEventListener('input', (e) => { if (e.target.dataset.f) decorateRows(); });
render();
