// Kesh 3: new navigation and home, keypad entry with your own categories, trends, receipts and themes.

/* ---------- themes (per phone) ---------- */
const THEME = 'kesh.theme';
const ACCENTS = { purple: ['#6A3DF0', '#9B72FF', '#241845'], blue: ['#2563EB', '#5B93FF', '#132444'], teal: ['#0D8A7B', '#27B7A4', '#0E2E2B'], orange: ['#D9601A', '#F5893F', '#3A2010'], pink: ['#C93577', '#EC66A1', '#3B1428'] };
let theme = { mode: 'dark', accent: 'purple' };
try { theme = { ...theme, ...JSON.parse(localStorage.getItem(THEME)) }; } catch (e) {}
function applyTheme() {
  const root = document.documentElement, [acc, acc2, tint] = ACCENTS[theme.accent] || ACCENTS.purple, light = theme.mode === 'light';
  root.dataset.theme = light ? 'light' : 'dark';
  root.style.setProperty('--acc', acc);
  root.style.setProperty('--acc2', light ? acc : acc2);
  root.style.setProperty('--tint', light ? acc + '1A' : tint);
  if (window.Android && Android.setBars) Android.setBars(light ? '#F5F4F9' : '#0E0E12', light);
}
ACTIONS.themeMode = (v) => { theme.mode = v; localStorage.setItem(THEME, JSON.stringify(theme)); applyTheme(); };
ACTIONS.accent = (v) => { theme.accent = v; localStorage.setItem(THEME, JSON.stringify(theme)); applyTheme(); };

/* ---------- your own categories ---------- */
const BUILTIN = { out: [...CATS.out], in: [...CATS.in] };
const CAT_ICONS = ['food', 'car', 'bill', 'bag', 'fun', 'work', 'gift', 'heart', 'house', 'phone', 'plane', 'cap', 'game', 'shield', 'laptop', 'dots'];
const CAT_COLORS = ['#FFB26B', '#6BC5FF', '#FF8FA8', '#FF9DE2', '#FFD966', '#72E0A8', '#C3AEFF', '#9FB4FF'];
function syncCats() {
  ['out', 'in'].forEach((type) => {
    CATS[type] = [...BUILTIN[type].filter((c) => c !== 'Other'), ...D.cats.filter((c) => c.type === type).map((c) => c.name), 'Other'];
  });
  D.cats.forEach((c) => (STYLE[c.name] = [CAT_ICONS.includes(c.icon) ? c.icon : 'dots', CAT_COLORS.includes(c.color) ? c.color : CAT_COLORS[0]]));
}
SCREENS.cats = () => {
  V.ctype = V.ctype || 'out'; V.cicon = V.cicon || 'dots';
  return ['My categories', `${chips('ctype', [['out', 'Expense'], ['in', 'Income']], V.ctype)}
    ${D.cats.filter((c) => c.type === V.ctype).map((c) => `<div class="card"><div class="row"><span class="ic" style="color:${styleOf(c.name)[1]}">${svg(styleOf(c.name)[0])}</span><b class="grow">${esc(c.name)}</b><button class="danger" data-a="deleteCat" data-v="${c.id}">Delete</button></div></div>`).join('')}
    <div class="card"><b>New category</b>${field('catname', 'Category name')}<div class="icons">${CAT_ICONS.map((i) => `<button class="${V.cicon === i ? 'on' : ''}" aria-label="${i}" data-a="catIcon" data-v="${i}">${svg(i)}</button>`).join('')}</div><button class="btn" data-a="addCat">Add category</button></div>`];
};
ACTIONS.catIcon = (v) => { V.cicon = v; };
ACTIONS.addCat = () => {
  const name = val('catname').trim();
  if (!name) return toast('Enter a name');
  if ([...CATS.out, ...CATS.in, 'Debt', 'Adjustment'].some((c) => c.toLowerCase() === name.toLowerCase())) return toast('That name is taken');
  D.cats.push({ id: nextId(), name, type: V.ctype, icon: V.cicon, color: CAT_COLORS[D.cats.length % CAT_COLORS.length] });
  V.catname = ''; const box = document.getElementById('catname'); if (box) box.value = '';
  syncCats(); save();
};
ACTIONS.deleteCat = (v) => { D.cats = D.cats.filter((c) => c.id !== +v); syncCats(); save(); };

/* ---------- receipt photos: kept on this phone only, outside the synced data ---------- */
const photos = new Promise((resolve, reject) => {
  const open = indexedDB.open('kesh-receipts', 1);
  open.onupgradeneeded = () => open.result.createObjectStore('r');
  open.onsuccess = () => resolve(open.result);
  open.onerror = reject;
});
const store = async (mode, run) => {
  const db = await photos;
  return new Promise((resolve, reject) => { const q = run(db.transaction('r', mode).objectStore('r')); q.onsuccess = () => resolve(q.result); q.onerror = reject; });
};
const receiptInput = (camera) => {
  const el = document.createElement('input');
  el.type = 'file'; el.accept = 'image/*'; el.hidden = true; el.id = camera ? 'cameraFile' : 'receiptFile';
  if (camera) el.setAttribute('capture', 'environment');
  document.body.appendChild(el);
  el.addEventListener('change', async () => {
    if (!el.files[0]) return;
    try {
      const image = await readPicture(el.files[0]);
      const scale = Math.min(1, 1000 / Math.max(image.naturalWidth, image.naturalHeight)), canvas = document.createElement('canvas');
      canvas.width = Math.round(image.naturalWidth * scale); canvas.height = Math.round(image.naturalHeight * scale);
      canvas.getContext('2d').drawImage(image, 0, 0, canvas.width, canvas.height);
      const key = 'r' + Date.now();
      await store('readwrite', (s) => s.put(canvas.toDataURL('image/jpeg', 0.7), key));
      if (!locked) keep();
      V.rc = key; render();
    } catch (e) { toast('Could not read that picture. Try another one.'); }
  });
  return el;
};
const gallery = receiptInput(false), camera = receiptInput(true);
ACTIONS.addReceipt = (v) => { const el = v === 'camera' ? camera : gallery; el.value = ''; el.click(); };
ACTIONS.dropReceipt = () => { V.rc = ''; };
const showReceipt = () => {
  const img = document.getElementById('receipt');
  if (img) store('readonly', (s) => s.get(V.rc)).then((data) => { if (data) img.src = data; else img.alt = tr('The photo is on the phone that took it'); });
};

/* ---------- entering a transaction with a keypad ---------- */
// Step 1 is only the amount; step 2 says what it was, where and when.
SCREENS.tx = () => {
  V.date = V.date || today();
  const income = V.type === 'in', title = V.id ? 'Edit transaction' : income ? 'Add money' : 'Add expense';
  if (V.step !== 2) {
    const p = pocket(V.pid) || D.pockets[0];
    const picks = [500, 1000, 2000].map((n) => [String(n), n.toLocaleString('en-US')]);
    if (!income && p.v > 0) picks.push([String(p.v), 'Max']);
    return [title, `<div class="entry">
      <div class="seg ${income ? 'in' : ''}"><button class="${income ? '' : 'on'}" data-a="set" data-k="type" data-v="out">Expense</button><button class="${income ? 'on' : ''}" data-a="set" data-k="type" data-v="in">Income</button></div>
      <button class="pill-pocket" data-a="pocketList">${svg('wallet')}<span>${esc(p.name)}</span><i>▾</i></button>
      <div class="figure"><div><input id="amt" class="${String(V.amt || '').length > 5 ? 'long' : ''}" aria-label="Amount (DA)" placeholder="0" readonly style="width:${Math.max(1, String(V.amt || '').length) + 0.3}ch" value="${esc(V.amt ?? '')}"><em>DA</em></div>
        <span>Current balance: ${money(p.v)}</span></div>
      <div class="picks">${picks.map(([v, l]) => `<button class="${V.amt === v ? 'on' : ''}" data-a="pick" data-v="${v}">${l}</button>`).join('')}</div>
      <div class="pad">${[1, 2, 3, 4, 5, 6, 7, 8, 9, 'next', 0, '⌫'].map((k) => (k === 'next' ? '<button class="next" data-a="toDetails">Next</button>'
        : `<button data-a="pad" data-v="${k}" ${k === '⌫' ? 'aria-label="Delete digit"' : ''}>${k}</button>`)).join('')}</div></div>`];
  }
  const cats = [...new Set([...CATS[V.type], V.cat])], yesterday = isoDay(Date.now() - 864e5);
  return [title, `<button class="summary" data-a="toAmount"><b>${income ? '+' : '−'}${num(Number(V.amt || 0))}</b><span class="muted">Edit amount</span></button>
    <input id="amt" type="hidden" value="${esc(V.amt ?? '')}">
    <b>${income ? 'Where did it come from?' : 'What was it for?'}</b>
    <div class="catgrid">${cats.map((c) => { const [icon, color] = styleOf(c); return `<button class="${c === V.cat ? 'on' : ''}" data-a="set" data-k="cat" data-v="${esc(c)}"><i style="color:${color};background:${color}22">${svg(icon)}</i><span>${esc(c)}</span></button>`; }).join('')}
      <button data-a="go" data-v="cats"><i>${svg('plus')}</i><span>New</span></button></div>
    <input id="note" aria-label="Note" placeholder="Describe it (optional)" maxlength="80" value="${esc(V.note ?? '')}">
    <b>${income ? 'Received in' : 'Paid from'}</b>${pocketChips('pid', V.pid)}
    <b>When</b><div class="chips"><button class="${V.date === today() ? 'on' : ''}" data-a="setDate" data-v="${today()}">Today</button><button class="${V.date === yesterday ? 'on' : ''}" data-a="setDate" data-v="${yesterday}">Yesterday</button></div>
    <input id="date" aria-label="Date" type="date" max="${today()}" value="${esc(V.date)}">
    ${V.rc ? '<div class="card"><img id="receipt" class="receipt" alt=""><button class="danger" data-a="dropReceipt">Remove photo</button></div>'
      : '<div class="two"><button class="ghost" data-a="addReceipt" data-v="camera">Photo of receipt</button><button class="ghost" data-a="addReceipt" data-v="gallery">From gallery</button></div>'}
    <button class="btn save" data-a="saveTx">Save</button>
    ${V.id ? `<button class="ghost" data-a="repeatTx">Repeat this today</button><button class="danger" data-a="deleteTx">${armed === 'tx' ? 'Tap again to delete' : 'Delete transaction'}</button>` : ''}`];
};
const top0 = () => setTimeout(() => { const m = document.querySelector('main'); if (m) m.scrollTop = 0; });
ACTIONS.toDetails = () => { if (!Number(V.amt)) return toast('Enter an amount'); V.step = 2; top0(); };
ACTIONS.toAmount = () => { V.step = 1; top0(); };
ACTIONS.setDate = (v) => { V.date = v; };
ACTIONS.pad = (k) => {
  const old = String(V.amt || '').replace(/\D/g, '');
  V.amt = (k === '⌫' ? old.slice(0, -1) : (old + k).replace(/^0+/, '')).slice(0, 10);
  const box = document.getElementById('amt'); if (box) { box.value = V.amt; box.style.width = Math.max(1, V.amt.length) + 0.3 + 'ch'; }
  typedNow = true;
};
let typedNow = false;
ACTIONS.pick = (v) => { V.amt = v; typedNow = true; };
ACTIONS.pocketList = () => { V.pocketOpen = !V.pocketOpen; };
ACTIONS.pickPocket = (v) => { V.pid = +v; V.pocketOpen = false; };
const pocketSheet = () => `<div class="modal" data-a="pocketList"><div class="dialog" role="dialog" aria-label="Choose a pocket" data-a="stay"><b>Choose a pocket</b>
  ${D.pockets.map((p) => `<button class="${p.id === V.pid ? 'on' : ''}" data-a="pickPocket" data-v="${p.id}"><b>${esc(p.name)}</b><span>${money(p.v)}</span></button>`).join('')}</div></div>`;
const editTxBefore = ACTIONS.editTx;
ACTIONS.editTx = (v) => { editTxBefore(v); V.step = 2; V.rc = D.txs.find((x) => x.id === +v).rc || ''; };
const saveTxBefore = ACTIONS.saveTx;
ACTIONS.saveTx = () => {
  const id = V.id, rc = V.rc || '', newest = D.seq;
  saveTxBefore();
  if (V.screen !== 'home') return;
  const t = D.txs.find((x) => x.id === (id || newest));
  if (t) { t.rc = rc; save(); }
};

/* ---------- trends ---------- */
const real = (t) => t.cat !== 'Debt' && t.cat !== 'Adjustment';
const inMonth = (t, offset) => { const now = new Date(), m = new Date(now.getFullYear(), now.getMonth() - offset, 1), d = new Date(t.at); return d.getMonth() === m.getMonth() && d.getFullYear() === m.getFullYear(); };
const monthSum = (offset, sign) => D.txs.filter((t) => real(t) && t.v * sign > 0 && inMonth(t, offset)).reduce((a, t) => a + Math.abs(t.v), 0);
function forecast() {
  const now = new Date(), end = new Date(now.getFullYear(), now.getMonth() + 1, 1).getTime();
  const left = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate() - now.getDate();
  // Recurring items are counted on their own date, so they stay out of the daily average.
  const names = new Set(D.recur.map((r) => r.name));
  const usual = D.txs.filter((t) => real(t) && t.v < 0 && inMonth(t, 0) && !names.has(t.title)).reduce((a, t) => a - t.v, 0) / now.getDate();
  const coming = D.recur.filter((r) => r.next < end).reduce((a, r) => a + r.v, 0);
  return Math.round(total() - usual * left + coming);
}
const statsBeforeTrends = SCREENS.stats;
SCREENS.stats = () => {
  const [t, body] = statsBeforeTrends(), now = new Date();
  const months = [5, 4, 3, 2, 1, 0].map((o) => ({ label: new Date(now.getFullYear(), now.getMonth() - o, 1).toLocaleDateString('en-GB', { month: 'short' }), in: monthSum(o, 1), out: monthSum(o, -1) }));
  const max = Math.max(1, ...months.flatMap((m) => [m.in, m.out]));
  const cats = {};
  D.txs.filter((x) => real(x) && x.v < 0).forEach((x) => [0, 1].forEach((o) => { if (inMonth(x, o)) { cats[x.cat] = cats[x.cat] || [0, 0]; cats[x.cat][o] -= x.v; } }));
  return [t, `<div class="card"><span class="muted">Expected balance at the end of the month</span><b style="font-size:26px">${money(forecast())}</b><span class="muted">Based on this month's daily spending and your recurring items.</span></div>
    <div class="card"><b>Last 6 months</b><div class="months">${months.map((m) => `<div><span><i style="height:${m.in / max * 100}%;background:#72E0A8"></i><i style="height:${m.out / max * 100}%;background:var(--acc2)"></i></span><small>${m.label}</small></div>`).join('')}</div>
      <div class="legend"><span><i style="background:#72E0A8"></i>Income</span><span><i style="background:var(--acc2)"></i>Spent</span></div></div>
    ${body}${Object.keys(cats).length ? `<span class="section">COMPARED WITH LAST MONTH</span><div class="card">${Object.entries(cats).map(([c, [a, b]]) => `<div class="row"><b class="grow">${esc(c)}</b><span class="muted">${money(b)} → ${money(a)}</span><b style="color:${a > b ? '#FF8FA8' : '#72E0A8'}">${a > b ? '▲' : a < b ? '▼' : '='}</b></div>`).join('')}</div>` : ''}`];
};

/* ---------- home with cards you choose ---------- */
const CARDS = { quick: 'Quick expenses', pockets: 'Pockets', safe: 'Safe to spend today', month: 'This month', goal: 'Closest goal', recent: 'Recent transactions' };
const shows = (card) => D.cards[card] !== false;
SCREENS.home = () => {
  const view = CURRENCIES.includes(D.view) && rateOf(D.view) ? D.view : '';
  viewing = view;
  try {
    const amountText = D.hide ? '•••••' : view ? (total() / rateOf(view)).toLocaleString('en-US', { maximumFractionDigits: 2 }) : total().toLocaleString('en-US');
    const asks = incoming().length, soon = isoDay(Date.now() + 3 * 864e5), due = D.debts.filter((d) => d.due && d.due <= soon).length;
    const goal = D.goals.filter((x) => x.have < x.need).sort((a, b) => b.have / b.need - a.have / a.need)[0];
    const alert = (screen, icon, text) => `<button class="row card goal alert" data-a="go" data-v="${screen}"><span class="ic">${svg(icon)}</span><b class="grow">${text}</b><b>›</b></button>`;
    const pocketCard = (p) => `<button data-a="open" data-v="${p.id}"><span class="badge">${svg(p === D.pockets[0] ? 'wallet' : p === D.pockets[1] ? 'house' : 'cash')}</span>
      <span class="grow"><b>${esc(p.name)}</b><small>POCKET</small></span><div>${money(p.v)}</div></button>`;
    const parts = {
      quick: D.quick.length ? `<div class="chips">${D.quick.map((q) => `<button data-a="useQuick" data-v="${q.id}">${esc(q.name)} ${money(q.v)}</button>`).join('')}</div>` : '',
      pockets: `<div class="pockets">${D.pockets.map(pocketCard).join('')}<button class="new" data-a="go" data-v="newpocket">+ New pocket</button></div>`,
      safe: `<div class="card"><div class="row"><span class="muted">Safe to spend today</span><b>${money(safeToday())}</b></div></div>`,
      month: `<div class="two"><div class="white">Income<br><b>${money(monthSum(0, 1))}</b></div><div class="purple">Spent<br><b>${money(monthSum(0, -1))}</b></div></div>`,
      goal: goal ? `<button class="row card goal" data-a="go" data-v="goals"><span class="ic">${svg(goalIcon(goal))}</span><span class="grow"><b>${esc(goal.name)}</b><br><span class="muted">${num(goal.need - goal.have)} left</span></span><b>›</b></button>` : '',
      recent: `<div class="row"><span class="section">RECENT TRANSACTIONS</span><button class="link" data-a="go" data-v="history">See all</button></div><div class="card">${D.txs.slice(0, 5).map(txRow).join('') || '<span class="muted">No activity yet.</span>'}</div>`
    };
    return ['My cash account', `<div class="total"><span class="tag">TOTAL BALANCE</span>
        <div class="amt">${amountText} <button class="curbtn" aria-expanded="${!!V.curOpen}" data-a="curList"><em>${view ? SIGN[view] : 'DA'}</em><i>▾</i></button></div>
        <span class="muted">Free to spend: ${money(total() - reserved())}</span></div>
      ${view ? `<span class="muted" style="text-align:center">1 ${view} = ${rateOf(view)} DA · ${official() ? 'Official rate' : 'Parallel market'}</span>` : ''}
      <div class="actions">${[['add', 'plus', 'Add money'], ['spend', 'out', 'Spend'], ['move', 'swap', 'Move']].map(([sc, i, l]) => `<button data-a="go" data-v="${sc}"><i>${svg(i)}</i>${l}</button>`).join('')}</div>
      ${asks ? alert('loans', 'swap', `${asks} loan request(s) for you`) : ''}${due ? alert('debts', 'user', `${due} debt(s) due soon or overdue`) : ''}
      ${Object.keys(CARDS).filter(shows).map((k) => parts[k]).join('')}
      ${auth ? `<button class="link" data-a="go" data-v="account" id="sync">${syncText()}</button>` : ''}
      <button class="link" data-a="go" data-v="customize">Customise this screen</button>`];
  } finally { viewing = ''; }
};
SCREENS.customize = () => ['Home screen', `<span class="muted">Choose what appears on the home screen.</span>
  ${Object.entries(CARDS).map(([k, label]) => `<button class="row card goal" data-a="toggleCard" data-v="${k}"><b class="grow">${label}</b><span class="switch ${shows(k) ? 'on' : ''}"></span></button>`).join('')}`];
ACTIONS.toggleCard = (v) => { D.cards[v] = !shows(v); save(); };

/* ---------- navigation ---------- */
const link3 = (screen, label, icon) => `<button class="tile" data-a="go" data-v="${screen}"><span class="ic">${svg(icon)}</span><b>${label}</b></button>`;
SCREENS.tools = () => ['Tools', `<div class="tiles">${link3('goals', 'Goals', 'target')}${link3('count', 'Cash counter', 'cash')}${link3('budgets', 'Budgets', 'chart')}${link3('recurring', 'Bills and subscriptions', 'swap')}
  ${link3('quick', 'Quick expenses', 'plus')}${link3('circles', 'Savings circles', 'user')}${link3('currency', 'Currencies', 'wallet')}${link3('worth', 'Net worth', 'shield')}
  ${link3('calc', 'Calculators', 'bill')}${link3('split', 'Split a bill', 'food')}${link3('cats', 'My categories', 'dots')}${link3('export', 'Export to Excel (CSV)', 'out')}
  <button class="tile" data-a="printReport"><span class="ic">${svg('gift')}</span><b>Monthly report (PDF)</b></button></div>`];
// Settings is one short list; each group of options has its own screen.
const item = (screen, icon, label, note = '') => `<button class="item" data-a="go" data-v="${screen}"><span class="ic">${svg(icon)}</span><span class="grow"><b>${label}</b>${note ? `<small>${note}</small>` : ''}</span><b>›</b></button>`;
const toggle = (action, label, note, on) => `<button class="item" data-a="${action}" aria-pressed="${on}"><span class="grow"><b>${label}</b><small>${note}</small></span><i class="switch ${on ? 'on' : ''}"></i></button>`;
const chipRow = (action, options, current) => `<div class="chips">${options.map(([v, l]) => `<button class="${current === v ? 'on' : ''}" data-a="${action}" data-v="${v}">${l}</button>`).join('')}</div>`;
SCREENS.settings = () => ['Settings', `<button class="row card goal" data-a="go" data-v="profile"><span class="avatar">${face(photo(), userName())}</span>
    <span class="grow"><b>${esc(userName() || 'Your profile')}</b><br><span class="muted">${D.username ? '@' + esc(D.username) : 'Edit profile'}</span></span><b>›</b></button>
  <div class="group">${item('account', 'user', 'Account and cloud backup')}${item('security', 'shield', 'Security', D.pin ? 'PIN is on' : 'PIN is off')}${item('backup', 'wallet', 'Backup file')}</div>
  <div class="group">${item('appearance', 'gear', 'Appearance and language')}${item('notify', 'bill', 'Notifications and updates')}</div>
  ${version() ? `<span class="muted version">Kesh ${esc(versionText())}</span>` : ''}`];
SCREENS.security = () => ['Security', `<div class="card"><b>PIN lock</b>${field('newpin', 'New 4-digit PIN', true)}<button class="btn" data-a="setPin">${D.pin ? 'Change PIN' : 'Turn on PIN'}</button>
  ${D.pin && bioSupported() ? `<button class="ghost" data-a="toggleBio">Fingerprint unlock: ${D.bio ? 'On' : 'Off'}</button>` : ''}
  ${D.pin ? '<button class="danger" data-a="removePin">Turn PIN off</button>' : ''}<span class="muted">If you forget the PIN, you must clear the app data, which erases everything on this phone.</span></div>`];
SCREENS.appearance = () => ['Appearance', `<div class="card"><b>Theme</b>${chipRow('themeMode', [['dark', 'Dark'], ['light', 'Light']], theme.mode)}
    <div class="swatches">${Object.entries(ACCENTS).map(([k, [c]]) => `<button aria-label="${k}" class="${theme.accent === k ? 'on' : ''}" style="background:${c}" data-a="accent" data-v="${k}"></button>`).join('')}</div></div>
  <div class="card"><b>Language · اللغة</b>${chipRow('lang', [['en', 'English'], ['ar', 'العربية']], LANG)}</div>`];
SCREENS.notify = () => {
  const reopen = window.Android && Android.canReopen;
  return ['Notifications', `<div class="group">${toggle('toggleRemind', 'Reminders', 'For debts and bills that are due', D.remind)}
    ${reopen ? toggle('askReopen', 'Open after updating', 'Needs the display over other apps permission', Android.canReopen()) : ''}</div>
    ${version() ? '<button class="ghost" data-a="checkUpdate">Check for updates</button>' : ''}`];
};
MAIN.splice(0, MAIN.length, 'home', 'stats', 'debts', 'tools', 'login', 'welcome');
const TAB = { goals: 'tools', goalform: 'tools', count: 'tools', debtform: 'debts', loans: 'debts', loanform: 'debts' };
const renderBefore3 = render;
render = () => {
  renderBefore3();
  if (locked) return;
  const nav = document.querySelector('nav');
  if (nav) {
    const current = TAB[V.screen] || V.screen;
    const tab = (s, i, l) => `<button class="${current === s ? 'on' : ''}" data-a="go" data-v="${s}">${svg(i)}<span>${l}</span></button>`;
    nav.innerHTML = tab('home', 'home', 'Home') + tab('stats', 'chart', 'Insights') + `<button class="plus" aria-label="New transaction" data-a="go" data-v="spend">${svg('plus')}</button>` + tab('debts', 'user', 'Debts') + tab('tools', 'tools', 'Tools');
  }
  if (V.screen === 'tx') { showReceipt(); if (nav) nav.remove(); }
  const amountStep = V.screen === 'tx' && V.step !== 2, app = document.getElementById('app');
  app.classList.toggle('amount', amountStep);
  // The amount screen keeps only the back arrow, to give the keypad the room.
  if (amountStep) document.querySelectorAll('header [data-a="hide"], header [data-v="settings"]').forEach((el) => el.remove());
  if (amountStep && V.pocketOpen) app.insertAdjacentHTML('beforeend', pocketSheet());
  if (amountStep && typedNow) app.querySelector('.figure input').classList.add('bump');
  typedNow = false;
  if (V.screen === 'home' && V.curOpen) document.getElementById('app').insertAdjacentHTML('beforeend', currencySheet());
  publishSession();
};
const currencySheet = () => {
  const current = CURRENCIES.includes(D.view) && rateOf(D.view) ? D.view : 'DA';
  return `<div class="modal" data-a="curList"><div class="dialog" role="dialog" aria-label="Choose a currency" data-a="stay"><b>Choose a currency</b>
    ${['DA', ...CURRENCIES].map((c) => `<button class="${current === c ? 'on' : ''}" data-a="view" data-v="${c}"><b>${c}</b><span>${CURNAME[c]}</span></button>`).join('')}</div></div>`;
};
ACTIONS.stay = () => {};
const backBefore3 = window.goBack;
window.goBack = () => {
  if (!locked && V.screen === 'tx' && V.pocketOpen) { V.pocketOpen = false; render(); return true; }
  if (!locked && !stage && V.screen === 'home' && V.curOpen) { V.curOpen = false; render(); return true; }
  if (!locked && !stage && V.screen === 'tx' && V.step === 2 && !V.id) { V.step = 1; render(); return true; }
  const parent = { count: 'tools', goals: 'tools', budgets: 'tools', recurring: 'tools', security: 'settings', appearance: 'settings', notify: 'settings', cats: 'tools', customize: 'home', tools: 'home' }[V.screen];
  if (!locked && !party && !stage && D.ready && parent) { go(parent); return true; }
  return backBefore3();
};

/* ---------- loan requests while the app is closed ---------- */
let session = null;
function publishSession() {
  if (!window.Android || !Android.setSession) return;
  const next = auth ? JSON.stringify({ apiKey: cloud.apiKey, projectId: cloud.projectId, uid: auth.uid, refreshToken: auth.refreshToken, title: tr('You have a new loan request'), text: tr('Tap to open') }) : '';
  if (next !== session) Android.setSession((session = next));
}

document.addEventListener('pointerdown', (e) => {
  const b = e.target.closest('.btn, .tile, .pad button, .card.goal, .actions button');
  if (!b) return;
  const r = b.getBoundingClientRect(), dot = document.createElement('i');
  dot.className = 'ripple';
  dot.style.left = e.clientX + 'px'; dot.style.top = e.clientY + 'px';
  document.body.appendChild(dot);
  setTimeout(() => dot.remove(), 500);
});

applyTheme();
syncCats();
// Data replaced by a restore or a sync brings its own categories.
const cleanBefore3 = clean;
clean = (d) => { const out = cleanBefore3(d); setTimeout(syncCats); return out; };
render();
