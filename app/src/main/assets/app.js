const KEY = 'kesh.v1';
const NOTES = [2000, 1000, 500, 200, 100, 50, 20, 10, 5];
const ICON = {
  home:'M3 11l9-8 9 8v9a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1z', plus:'M12 5v14M5 12h14', minus:'M5 12h14', out:'M7 17L17 7M8 7h9v9',
  cash:'M3 6h18v12H3zM12 9a3 3 0 1 0 0 6 3 3 0 1 0 0-6zM6 12h.01M18 12h.01', swap:'M7 4L3 8l4 4M3 8h14M17 12l4 4-4 4M21 16H7',
  target:'M12 3a9 9 0 1 0 0 18 9 9 0 1 0 0-18zM12 8a4 4 0 1 0 0 8 4 4 0 1 0 0-8zM12 12h.01', chart:'M4 20V10M10 20V4M16 20v-7M22 20H2',
  wallet:'M4 7a2 2 0 0 1 2-2h11v4M4 7v10a2 2 0 0 0 2 2h14V9H6a2 2 0 0 1-2-2zM16 14h.01', user:'M12 4a4 4 0 1 0 0 8 4 4 0 1 0 0-8zM4 21c1-4 4-6 8-6s7 2 8 6',
  phone:'M7 2h10v20H7zM11 18h2', car:'M5 17h14v-5l-2-5H7l-2 5zM5 12h14M7 17v3M17 17v3', plane:'M22 2L11 13M22 2l-7 20-4-9-9-4z',
  house:'M3 11l9-8 9 8v9a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1zM9 21v-6h6v6', laptop:'M5 5h14v11H5zM2 19h20', gift:'M4 11h16v10H4zM3 7h18v4H3zM12 7v14M12 7C9 7 7 3 10 3c2 0 2 2 2 4 0-2 0-4 2-4 3 0 1 4-2 4',
  cap:'M2 9l10-5 10 5-10 5zM6 11v5c3 3 9 3 12 0v-5M22 9v6', heart:'M12 21C5 16 3 12 3 9a5 5 0 0 1 9-3 5 5 0 0 1 9 3c0 3-2 7-9 12z',
  game:'M7 7h10a5 5 0 0 1 5 5v2a3 3 0 0 1-5 2l-2-2H9l-2 2a3 3 0 0 1-5-2v-2a5 5 0 0 1 5-5zM7 10v4M5 12h4M16 11h.01M18 13h.01', shield:'M12 3l8 3v6c0 5-4 8-8 9-4-1-8-4-8-9V6z',
  eye:'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM12 9a3 3 0 1 0 0 6 3 3 0 1 0 0-6z', lock:'M5 11h14v10H5zM8 11V7a4 4 0 0 1 8 0v4'
};
const logo = (n) => `<svg viewBox="0 0 512 512" role="img" aria-label="Kesh logo" style="width:${n}px;height:${n}px;stroke:none;flex-shrink:0"><rect width="512" height="512" rx="128" fill="#6A3DF0"/><g fill="none" stroke="#fff" stroke-width="68" stroke-linecap="round"><path d="M166 154V358M338 156L238 256"/><path stroke="#C9B6FF" d="M238 256L338 356"/></g><circle cx="370" cy="256" r="32" fill="#fff"/></svg>`;
const GOAL_ICONS = ['target', 'phone', 'car', 'plane', 'house', 'laptop', 'gift', 'cap', 'heart', 'game', 'shield', 'wallet'];
const goalIcon = (g) => (GOAL_ICONS.includes(g.icon) ? g.icon : 'target');
const CATS = { out: ['Food', 'Transport', 'Bills', 'Shopping', 'Fun', 'Other'], in: ['Salary', 'Gift', 'Other'] };
const fresh = () => ({ ready: false, pin: '', hide: false, seq: 1, pockets: [], txs: [], goals: [], debts: [], budgets: {}, recur: [], assets: [], loanBook: {}, quick: [], circles: [], fx: [], rates: {}, remind: true, view: 'DA', rateMode: 'square', cats: [], cards: {} });

let D = load();
let V = { screen: D.ready ? 'home' : 'welcome' };
let locked = !!D.pin, typed = '', party = '', armed = '', qty = {}, enteredAt = 0;

function load() {
  try { const d = JSON.parse(localStorage.getItem(KEY)); if (valid(d)) return d; } catch (e) {}
  return fresh();
}
function valid(d) { return d && ['pockets', 'txs', 'goals', 'debts'].every((k) => Array.isArray(d[k])); }
function save() { localStorage.setItem(KEY, JSON.stringify(D)); }

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[c]));
const svg = (n) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${ICON[n]}"/></svg>`;
const num = (n) => (n < 0 ? '−' : '') + Math.abs(n).toLocaleString('en-US') + ' DA';
let money = (n) => D.hide ? '••••• DA' : num(n);
const signed = (n) => (n > 0 ? '+' : '') + money(n);
const pocket = (id) => D.pockets.find((p) => p.id === id);
const total = () => D.pockets.reduce((a, p) => a + p.v, 0);
const reserved = () => D.goals.reduce((a, g) => a + g.have, 0);
const val = (id) => (document.getElementById(id) || {}).value || '';
const amount = (id) => Number(val(id).replace(/\D/g, '').slice(0, 10));
const day = (t) => new Date(t).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
const nextId = () => D.seq++;

function toast(msg) {
  const t = document.getElementById('toast');
  t.textContent = msg; t.style.display = 'block';
  clearTimeout(toast.t); toast.t = setTimeout(() => (t.style.display = 'none'), 2500);
}

// Every balance change goes through here, so that no pocket drops below zero.
function change(deltas) {
  for (const [id, d] of Object.entries(deltas)) {
    if (pocket(+id).v + d < 0) { toast('Not enough cash in ' + pocket(+id).name); return false; }
  }
  for (const [id, d] of Object.entries(deltas)) pocket(+id).v += d;
  return true;
}
const addTx = (title, cat, v, pid) => D.txs.unshift({ id: nextId(), title, cat, v, pid, at: Date.now() });

const chips = (name, options, current) => `<div class="chips">${options.map(([v, label]) =>
  `<button class="${v === current ? 'on' : ''}" data-a="set" data-k="${name}" data-v="${esc(v)}">${esc(label)}</button>`).join('')}</div>`;
const pocketChips = (name, current) => chips(name, D.pockets.map((p) => [p.id, p.name]), current);
const field = (id, label, numeric, cls = '') =>
  `<input id="${id}" class="${cls}" aria-label="${label}" placeholder="${label}" ${numeric ? 'inputmode="numeric"' : 'maxlength="24"'} value="${esc(V[id] ?? '')}">`;
const txRow = (t) => `<button class="row" data-a="editTx" data-v="${t.id}"><span class="ic">${svg(t.v > 0 ? 'plus' : 'minus')}</span>
  <span class="grow"><b>${esc(t.title)}</b><br><span class="muted">${day(t.at)} · ${esc((pocket(t.pid) || {}).name || '')}</span></span><b>${signed(t.v)}</b></button>`;

const SCREENS = {
  welcome: () => ['Set up your cash', `<div class="total">${logo(104)}<div>Kesh</div><p class="muted">Enter the cash you have today.</p></div>
    ${field('wallet', 'In my wallet (DA)', true)}${field('house', 'At home (DA)', true)}
    <button class="btn" data-a="start">Get started</button><button class="ghost" data-a="go" data-v="backup">Restore a backup</button>`],
  home: () => {
    const g = D.goals.filter((x) => x.have < x.need).sort((a, b) => b.have / b.need - a.have / a.need)[0];
    const card = (p) => `<button data-a="open" data-v="${p.id}"><span class="badge">${svg(p === D.pockets[0] ? 'wallet' : p === D.pockets[1] ? 'house' : 'cash')}</span>
      <span class="grow"><b>${esc(p.name)}</b><small>POCKET</small></span><div>${money(p.v)}</div></button>`;
    return ['My cash account', `<div class="total"><span class="tag">TOTAL BALANCE</span>
      <div class="amt">${D.hide ? '•••••' : total().toLocaleString('en-US')} <em>DA</em></div><span class="muted">Free to spend: ${money(total() - reserved())}</span></div>
    <div class="actions">${[['add', 'plus', 'Add money'], ['spend', 'out', 'Spend'], ['move', 'swap', 'Move']]
      .map(([sc, i, l]) => `<button data-a="go" data-v="${sc}"><i>${svg(i)}</i>${l}</button>`).join('')}</div>
    <div class="pockets">${D.pockets.map(card).join('')}<button class="new" data-a="go" data-v="newpocket">+ New pocket</button></div>
    ${g ? `<button class="row card goal" data-a="go" data-v="goals"><span class="ic">${svg(goalIcon(g))}</span><span class="grow"><b>${esc(g.name)}</b><br><span class="muted">${num(g.need - g.have)} left</span></span><b>›</b></button>` : ''}
    <div class="row"><span class="section">RECENT TRANSACTIONS</span><button class="link" data-a="go" data-v="history">See all</button></div>
    <div class="card">${D.txs.slice(0, 5).map(txRow).join('') || '<span class="muted">No activity yet.</span>'}</div>`];
  },
  history: () => ['All transactions', `<div class="card">${D.txs.map(txRow).join('') || '<span class="muted">No activity yet.</span>'}</div>`],
  tx: () => [V.id ? 'Edit transaction' : V.type === 'in' ? 'Add money' : 'Add expense',
    `${chips('type', [['out', 'Expense'], ['in', 'Income']], V.type)}${field('amt', 'Amount (DA)', true, 'big')}
    <span class="muted">Category</span>${chips('cat', [...new Set([...CATS[V.type], V.cat])].map((c) => [c, c]), V.cat)}
    <span class="muted">Pocket</span>${pocketChips('pid', V.pid)}<button class="btn" data-a="saveTx">Save</button>
    ${V.id ? `<button class="danger" data-a="deleteTx">${armed === 'tx' ? 'Tap again to delete' : 'Delete transaction'}</button>` : ''}`],
  move: () => ['Move money', `<span class="muted">From</span>${pocketChips('from', V.from)}<span class="muted">To</span>${pocketChips('to', V.to)}
    ${field('amt', 'Amount (DA)', true, 'big')}<button class="btn" data-a="move">Move money</button>`],
  count: () => {
    const counted = NOTES.reduce((a, n) => a + n * (qty[n] || 0), 0), diff = counted - pocket(V.pid).v;
    return ['Cash counter', `<div class="purple">Counted<div style="font-size:32px;font-weight:800">${num(counted)}</div>
      ${diff ? `${num(Math.abs(diff))} ${diff > 0 ? 'more' : 'less'} than recorded` : 'Matches the recorded balance'}</div>${pocketChips('pid', V.pid)}
    ${NOTES.map((n) => `<div class="card" style="flex-direction:row;align-items:center;padding:8px 12px"><b class="grow">${num(n)}</b>
      <button class="step" aria-label="Remove one" data-a="qty" data-v="${n}" data-d="-1">−</button><b style="width:36px;text-align:center">${qty[n] || 0}</b>
      <button class="step" aria-label="Add one" data-a="qty" data-v="${n}" data-d="1">+</button></div>`).join('')}
    <button class="btn" data-a="applyCount">Update ${esc(pocket(V.pid).name)} balance</button>`];
  },
  debts: () => ['Debts', `<button class="btn" data-a="go" data-v="debtform">${svg('plus')} New debt</button><div class="two"><div class="white">Owed to me<br><b>${money(D.debts.filter((d) => d.v > 0).reduce((a, d) => a + d.v, 0))}</b></div>
    <div class="purple">I owe<br><b>${money(-D.debts.filter((d) => d.v < 0).reduce((a, d) => a + d.v, 0))}</b></div></div>
    ${D.debts.map((d) => `<div class="card"><div class="row"><span><b>${esc(d.who)}</b><br><span class="muted">${d.v > 0 ? 'Owes me' : 'I owe'} ${money(Math.abs(d.v))} · ${day(d.at)}</span></span>
      <button class="ghost" data-a="settle" data-v="${d.id}">${armed === 'd' + d.id ? 'Tap to confirm' : 'Settle'}</button></div></div>`).join('')}
    ${D.debts.length ? `<span class="muted">Settle with pocket</span>${pocketChips('pid', V.pid)}` : `<div class="empty">${svg('user')}<span>No debts.</span></div>`}`],
  debtform: () => ['New debt', `<div class="card">${chips('dir', [[1, 'Owes me'], [-1, 'I owe']], V.dir)}${chips('moved', [[1, 'Cash moved now'], [0, 'Record only']], V.moved)}
    <span class="muted">Pocket</span>${pocketChips('pid', V.pid)}${field('who', 'Person')}${field('amt', 'Amount (DA)', true)}<button class="btn" data-a="addDebt">Add debt</button></div><button class="ghost" data-a="go" data-v="debts">Cancel</button>`],
  goals: () => {
    const list = D.goals.map((g) => { const done = g.have >= g.need, pct = Math.min(100, Math.floor(g.have / g.need * 100));
      return `<div class="card"><div class="row"><span class="ic">${svg(goalIcon(g))}</span><b class="grow">${esc(g.name)}</b><b style="color:#B9A2FF">${pct}%</b></div>
      <div class="bar"><i style="width:${pct}%"></i></div><span class="muted">${money(g.have)} of ${num(g.need)}</span>
      ${done ? '<b style="color:#C3AEFF">Completed ✓</b>' : `<div class="row">${field('g' + g.id, 'Amount to save', true)}<button class="btn" data-a="saveTo" data-v="${g.id}">Save</button></div>`}
      <div class="two"><button class="ghost" data-a="editGoal" data-v="${g.id}">Edit</button><button class="danger" data-a="deleteGoal" data-v="${g.id}">${armed === 'g' + g.id ? 'Tap again to delete' : 'Delete'}</button></div></div>`; }).join('');
    return ['Savings goals', `<button class="btn" data-a="go" data-v="goalform">${svg('plus')} New goal</button>${list || `<div class="empty">${svg('target')}<span>No goals yet.</span></div>`}`];
  },
  goalform: () => [V.id ? 'Edit goal' : 'New goal', `<div class="card">${field('gname', 'Goal name')}${field('need', 'Target amount (DA)', true)}<span class="muted">Icon</span>
      <div class="icons">${GOAL_ICONS.map((i) => `<button class="${(V.gicon || 'target') === i ? 'on' : ''}" aria-label="${i} icon" data-a="pickIcon" data-v="${i}">${svg(i)}</button>`).join('')}</div>
      <button class="btn" data-a="saveGoal">${V.id ? 'Save changes' : 'Create goal'}</button></div><button class="ghost" data-a="go" data-v="goals">Cancel</button>`],
  stats: () => {
    const now = new Date();
    const month = D.txs.filter((t) => { const d = new Date(t.at); return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear() && t.cat !== 'Debt' && t.cat !== 'Adjustment'; });
    const by = {}; let inc = 0, out = 0;
    month.forEach((t) => { if (t.v > 0) inc += t.v; else { out -= t.v; by[t.cat] = (by[t.cat] || 0) - t.v; } });
    const max = Math.max(1, ...Object.values(by));
    return [now.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' }), `<div class="two"><div class="white">Income<br><b>${money(inc)}</b></div><div class="purple">Spent<br><b>${money(out)}</b></div></div>
    <b>Where it went</b><div class="card">${Object.entries(by).sort((a, b) => b[1] - a[1]).map(([k, v]) => `<div class="row"><b>${esc(k)}</b><span class="muted">${money(v)}</span></div><div class="bar"><i style="width:${v / max * 100}%"></i></div>`).join('') || '<span class="muted">No expenses this month.</span>'}</div>`];
  },
  pocket: () => { const p = pocket(V.pid); return [p.name, `<div class="purple">${esc(p.name)}<div style="font-size:34px;font-weight:800">${money(p.v)}</div></div>
    <button class="btn" data-a="go" data-v="move">Move money from here</button><b>Activity</b><div class="card">${D.txs.filter((t) => t.pid === p.id).map(txRow).join('') || '<span class="muted">No activity yet.</span>'}</div>
    ${D.pockets.length > 2 && p.v === 0 && p.id !== D.pockets[0].id ? '<button class="danger" data-a="deletePocket">Delete empty pocket</button>' : ''}`]; },
  newpocket: () => ['New pocket', `${field('pname', 'Pocket name')}${field('amt', 'Starting amount (DA)', true)}<button class="btn" data-a="createPocket">Create pocket</button>`],
  settings: () => ['Security & backup', `<div class="card"><b>PIN lock</b>${field('newpin', 'New 4-digit PIN', true)}<button class="btn" data-a="setPin">${D.pin ? 'Change PIN' : 'Turn on PIN'}</button>
    ${D.pin ? '<button class="danger" data-a="removePin">Turn PIN off</button>' : ''}<span class="muted">If you forget the PIN, you must clear the app data, which erases everything.</span></div>
    <button class="ghost" data-a="go" data-v="backup">Backup and restore</button>`],
  backup: () => ['Backup and restore', `${D.ready ? `<div class="card"><b>Your backup</b><textarea id="out" readonly>${esc(JSON.stringify({ ...D, pin: '' }))}</textarea><button class="btn" data-a="copy">Copy backup</button><span class="muted">Keep it somewhere safe, such as a note.</span></div>` : ''}
    <div class="card"><b>Restore</b><textarea id="in" aria-label="Paste a backup" placeholder="Paste a backup here"></textarea><button class="ghost" data-a="restore">${armed === 'restore' ? 'Tap again to replace all data' : 'Restore'}</button></div>`]
};

function render() {
  const app = document.getElementById('app');
  if (locked) {
    app.innerHTML = `<main style="justify-content:center;align-items:center">${logo(72)}<b style="font-size:24px">Enter PIN</b><div style="font-size:28px;letter-spacing:12px">${'●'.repeat(typed.length)}${'○'.repeat(4 - typed.length)}</div>
      <div class="keys">${[1,2,3,4,5,6,7,8,9,'',0,'⌫'].map((k) => k === '' ? '<span></span>' : `<button data-a="key" data-v="${k}">${k}</button>`).join('')}</div></main>`;
    return;
  }
  const old = app.querySelector('main'), top = old && app.dataset.screen === V.screen ? old.scrollTop : 0;
  const [title, body] = SCREENS[V.screen]();
  const nav = D.ready ? `<nav>${[['home', 'home', 'Home'], ['count', 'cash', 'Count'], ['debts', 'user', 'Debts'], ['goals', 'target', 'Goals'], ['stats', 'chart', 'Insights']]
    .map(([s, i, l]) => `<button class="${V.screen.replace('goalform', 'goals').replace('debtform', 'debts') === s ? 'on' : ''}" data-a="go" data-v="${s}">${svg(i)}${l}</button>`).join('')}</nav>` : '';
  if (app.dataset.screen !== V.screen) enteredAt = Date.now();
  const enter = Date.now() - enteredAt < 80 ? 'enter' : '';
  app.innerHTML = `<header>${logo(40)}<div><b>Kesh</b><small>${esc(title)}</small></div><span class="sp"></span>${D.ready ? `<button class="ib" aria-label="Hide or show amounts" data-a="hide">${svg('eye')}</button><button class="ib" aria-label="Security and backup" data-a="go" data-v="settings">${svg('lock')}</button>` : ''}</header>
    <main class="${enter}">${body}</main>${nav}${party ? `<div class="over">${Array.from({ length: 36 }, (_, i) => `<span class="conf" style="left:${i * 37 % 100}%;background:${['#fff','#8F66FF','#C3AEFF','#FF9DE2'][i % 4]};animation-delay:${i % 9 * .15}s"></span>`).join('')}
    <div class="party"><b style="font-size:26px">Goal reached!</b><span>You saved the full amount for <b>${esc(D.goals.find((g) => g.id === party).name)}</b>.</span><button class="btn" data-a="removeDone">Done, remove goal</button><button class="ghost" data-a="keepDone">Keep it in the list</button></div></div>` : ''}`;
  app.dataset.screen = V.screen;
  app.querySelector('main').scrollTop = top;
}

function go(screen) {
  const first = D.pockets[0] && D.pockets[0].id;
  const from = V.screen === 'pocket' ? V.pid : (D.pockets[1] || {}).id;
  if (screen === 'add' || screen === 'spend') V = { screen: 'tx', type: screen === 'add' ? 'in' : 'out', cat: screen === 'add' ? 'Salary' : 'Food', pid: first };
  else V = { screen, pid: first, from, to: from === first ? (D.pockets[1] || {}).id : first, dir: 1, moved: 1 };
  armed = ''; qty = {};
  render();
}

// Keep what was typed when a tap redraws the screen.
function keep() { document.querySelectorAll('main input').forEach((i) => (V[i.id] = i.value)); }

const ACTIONS = {
  go: (v) => go(v),
  set: (v, el) => { const k = el.dataset.k; V[k] = ['type', 'cat'].includes(k) ? v : +v; if (k === 'type') V.cat = CATS[v][0]; },
  hide: () => { D.hide = !D.hide; save(); },
  start: () => {
    D = { ...fresh(), ready: true };
    D.pockets = [{ id: nextId(), name: 'Wallet', v: amount('wallet') }, { id: nextId(), name: 'Home', v: amount('house') }];
    save(); go('home');
  },
  saveTx: () => {
    const v = amount('amt') * (V.type === 'in' ? 1 : -1);
    if (!v) return toast('Enter an amount');
    const old = D.txs.find((t) => t.id === V.id);
    const deltas = { [V.pid]: v };
    if (old) deltas[old.pid] = (deltas[old.pid] || 0) - old.v;
    if (!change(deltas)) return;
    if (old) Object.assign(old, { v, pid: V.pid, cat: V.cat, title: old.cat === V.cat ? old.title : V.cat });
    else addTx(V.cat, V.cat, v, V.pid);
    save(); go('home');
  },
  editTx: (v) => { const t = D.txs.find((x) => x.id === +v); V = { screen: 'tx', id: t.id, type: t.v > 0 ? 'in' : 'out', cat: t.cat, pid: t.pid, amt: String(Math.abs(t.v)) }; armed = ''; },
  deleteTx: () => {
    if (armed !== 'tx') { armed = 'tx'; return; }
    const t = D.txs.find((x) => x.id === V.id);
    if (!change({ [t.pid]: -t.v })) return;
    D.txs = D.txs.filter((x) => x !== t); save(); go('home');
  },
  move: () => {
    const a = amount('amt');
    if (!a) return toast('Enter an amount');
    if (V.from === V.to) return toast('Choose two different pockets');
    if (change({ [V.from]: -a, [V.to]: a })) { save(); go('home'); toast('Money moved'); }
  },
  qty: (v, el) => { qty[v] = Math.max(0, (qty[v] || 0) + Number(el.dataset.d)); },
  applyCount: () => {
    const counted = NOTES.reduce((a, n) => a + n * (qty[n] || 0), 0), diff = counted - pocket(V.pid).v;
    if (!Object.keys(qty).length) return toast('Count your cash first');
    if (diff) { change({ [V.pid]: diff }); addTx('Cash count adjustment', 'Adjustment', diff, V.pid); save(); }
    go('home');
  },
  addDebt: () => {
    const who = val('who').trim(), v = amount('amt') * V.dir;
    if (!who || !v) return toast('Enter a name and an amount');
    if (V.moved) {
      if (!change({ [V.pid]: -v })) return;
      addTx((v > 0 ? 'Lent to ' : 'Borrowed from ') + who, 'Debt', -v, V.pid);
    }
    D.debts.push({ id: nextId(), who, v, at: Date.now() }); save(); go('debts');
  },
  settle: (v) => {
    if (armed !== 'd' + v) { armed = 'd' + v; return; }
    const d = D.debts.find((x) => x.id === +v);
    if (!change({ [V.pid]: d.v })) return;
    addTx((d.v > 0 ? 'Repaid by ' : 'Paid back ') + d.who, 'Debt', d.v, V.pid);
    D.debts = D.debts.filter((x) => x !== d); armed = ''; save();
  },
  saveGoal: () => {
    const name = val('gname').trim(), need = amount('need');
    if (!name || !need) return toast('Enter a name and a target');
    const g = D.goals.find((x) => x.id === V.id);
    if (g) Object.assign(g, { name, need, icon: V.gicon || 'target', have: Math.min(g.have, need) });
    else D.goals.push({ id: nextId(), name, need, have: 0, icon: V.gicon || 'target' });
    save(); go('goals');
  },
  editGoal: (v) => { const g = D.goals.find((x) => x.id === +v); V = { screen: 'goalform', id: g.id }; V.gicon = goalIcon(g); V.gname = g.name; V.need = String(g.need); },
  pickIcon: (v) => { V.gicon = v; },
  deleteGoal: (v) => {
    if (armed !== 'g' + v) { armed = 'g' + v; return; }
    D.goals = D.goals.filter((g) => g.id !== +v); save(); go('goals');
  },
  saveTo: (v) => {
    const g = D.goals.find((x) => x.id === +v), a = Math.min(amount('g' + v), g.need - g.have);
    if (!a) return toast('Enter an amount');
    if (a > total() - reserved()) return toast('Not enough free cash');
    g.have += a; V['g' + v] = ''; document.getElementById('g' + v).value = ''; save();
    if (g.have >= g.need) party = g.id;
  },
  removeDone: () => { D.goals = D.goals.filter((g) => g.id !== party); party = ''; save(); },
  keepDone: () => { party = ''; },
  open: (v) => { V = { screen: 'pocket', pid: +v }; },
  createPocket: () => {
    const name = val('pname').trim();
    if (!name) return toast('Enter a name');
    if (D.pockets.some((p) => p.name.toLowerCase() === name.toLowerCase())) return toast('That name is taken');
    D.pockets.push({ id: nextId(), name, v: amount('amt') }); save(); go('home');
  },
  deletePocket: () => {
    const id = V.pid, main = D.pockets[0].id;
    D.txs.forEach((t) => { if (t.pid === id) t.pid = main; });
    D.pockets = D.pockets.filter((p) => p.id !== id); save(); go('home');
  },
  setPin: () => {
    const pin = val('newpin');
    if (!/^\d{4}$/.test(pin)) return toast('The PIN must be 4 digits');
    D.pin = pin; save(); go('home'); toast('PIN lock is on');
  },
  removePin: () => { D.pin = ''; save(); toast('PIN lock is off'); },
  key: (v) => {
    typed = v === '⌫' ? typed.slice(0, -1) : (typed + v).slice(0, 4);
    if (typed.length === 4) {
      if (typed === D.pin) locked = false; else toast('Wrong PIN');
      typed = '';
    }
  },
  copy: () => { const t = document.getElementById('out'); t.select(); document.execCommand('copy'); toast('Backup copied'); },
  restore: () => {
    let d;
    try { d = JSON.parse(val('in') || V.text); } catch (e) {}
    if (!valid(d)) return toast('This is not a Kesh backup');
    if (D.ready && armed !== 'restore') { armed = 'restore'; V.text = val('in'); return; }
    D = { ...fresh(), ...d, ready: true, pin: D.pin }; save(); go('home'); toast('Backup restored');
  }
};

document.addEventListener('click', (e) => {
  const el = e.target.closest('[data-a]');
  if (!el) return;
  if (!locked) keep();
  const a = el.dataset.a;
  ACTIONS[a](el.dataset.v, el);
  if (a !== 'go' && a !== 'copy') render();
});

window.lockApp = () => { if (D.pin) { locked = true; typed = ''; render(); } };
window.goBack = () => {
  if (locked || V.screen === 'home' || V.screen === 'welcome') return false;
  if (party) { party = ''; render(); } else if (!D.ready) { V = { screen: 'welcome' }; render(); } else go({ goalform: 'goals', debtform: 'debts' }[V.screen] || 'home');
  return true;
};
