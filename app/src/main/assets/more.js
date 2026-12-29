// Quick expenses, savings circles, foreign currencies, the monthly report, reminders and the home-screen widget.
const CURRENCIES = ['EUR', 'USD', 'GBP', 'SAR'];
const fxTotal = () => Math.round(D.fx.reduce((a, x) => a + x.v * (D.rates[x.cur] || 0), 0));
const decimalOf = (id) => { const n = Number(val(id).replace(',', '.')); return isFinite(n) && n > 0 ? Math.min(n, 1e9) : 0; };
const clearFields = (...ids) => ids.forEach((id) => { V[id] = ''; const el = document.getElementById(id); if (el) el.value = ''; });

/* ---------- quick expenses ---------- */
SCREENS.quick = () => {
  V.qcat = CATS.out.includes(V.qcat) ? V.qcat : 'Food';
  return ['Quick expenses', `${D.quick.map((q) => `<div class="card"><div class="row"><b class="grow">${esc(q.name)}</b><b>${money(q.v)}</b></div><button class="danger" data-a="deleteQuick" data-v="${q.id}">Delete</button></div>`).join('')}
    <div class="card"><b>New button</b>${field('qname', 'Name (coffee, bus...)')}${field('qamt', 'Amount (DA)', true)}<span class="muted">Category</span>${chips('qcat', CATS.out.map((c) => [c, c]), V.qcat)}
    <span class="muted">Pocket</span>${pocketChips('pid', V.pid)}<button class="btn" data-a="addQuick">Add button</button></div>`];
};
ACTIONS.addQuick = () => {
  const name = val('qname').trim(), v = amount('qamt');
  if (!name || !v) return toast('Enter a name and an amount');
  if (D.quick.length >= 8) return toast('Eight buttons at most');
  D.quick.push({ id: nextId(), name, v, cat: V.qcat, pid: V.pid }); save(); clearFields('qname', 'qamt');
};
ACTIONS.deleteQuick = (v) => { D.quick = D.quick.filter((q) => q.id !== +v); save(); };
ACTIONS.useQuick = (v) => {
  const q = D.quick.find((x) => x.id === +v), pid = (pocket(q.pid) || D.pockets[0]).id;
  if (!change({ [pid]: -q.v })) return;
  addTx(q.name, q.cat, -q.v, pid); save(); toast(`${q.name}: ${num(-q.v)}`);
};

/* ---------- savings circle ---------- */
SCREENS.circles = () => ['Savings circles', `<button class="btn" data-a="go" data-v="circleform">${svg('plus')} New circle</button>
  ${D.circles.map((c) => {
    const done = c.round > c.members.length;
    return `<div class="card"><div class="row"><b class="grow">${esc(c.name)}</b><b>${money(c.amount * c.members.length)}</b></div>
      ${done ? '<b style="color:#C3AEFF">Circle completed ✓</b>' : `<span class="muted">Round ${c.round} of ${c.members.length}</span><span>Receives now: <b>${esc(c.members[c.round - 1])}</b></span>
      <span class="muted">Tap a name when they pay ${money(c.amount)}</span><div class="chips">${c.members.map((m, i) => `<button class="${c.paid.includes(i) ? 'on' : ''}" data-a="circlePaid" data-v="${c.id}:${i}">${c.paid.includes(i) ? '✓ ' : ''}${esc(m)}</button>`).join('')}</div>
      <button class="ghost" data-a="circleNext" data-v="${c.id}">Next round</button>`}
      <button class="danger" data-a="deleteCircle" data-v="${c.id}">${armed === 'c' + c.id ? 'Tap again to delete' : 'Delete'}</button></div>`;
  }).join('') || `<div class="empty">${svg('swap')}<span>No circles yet.</span></div>`}
  <span class="muted">This tracks who paid. It does not move money in your pockets.</span>`];
SCREENS.circleform = () => ['New circle', `${field('cname', 'Circle name')}${field('camt', 'Each person pays (DA)', true)}
  <textarea id="cmembers" aria-label="Members in order of receiving" placeholder="Members in order of receiving, separated by commas">${esc(V.cmembers ?? '')}</textarea><button class="btn" data-a="addCircle">Create circle</button>`];
ACTIONS.addCircle = () => {
  const name = val('cname').trim(), a = amount('camt');
  const members = ((document.getElementById('cmembers') || {}).value || '').split(/[,،\n]/).map((s) => s.trim().slice(0, 24)).filter(Boolean).slice(0, 50);
  if (!name || !a || members.length < 2) return toast('Enter a name, an amount and at least two members');
  D.circles.push({ id: nextId(), name, amount: a, members, round: 1, paid: [] }); save(); go('circles');
};
const circle = (id) => D.circles.find((c) => c.id === +id);
ACTIONS.circlePaid = (v) => { const [id, i] = v.split(':'), c = circle(id); c.paid = c.paid.includes(+i) ? c.paid.filter((x) => x !== +i) : [...c.paid, +i]; save(); };
ACTIONS.circleNext = (v) => {
  const c = circle(v);
  if (c.paid.length < c.members.length) return toast('Not everyone has paid yet');
  c.round++; c.paid = []; save();
};
ACTIONS.deleteCircle = (v) => { if (armed !== 'c' + v) { armed = 'c' + v; return; } armed = ''; D.circles = D.circles.filter((c) => c.id !== +v); save(); };

/* ---------- currencies ---------- */
SCREENS.currency = () => {
  V.cur = CURRENCIES.includes(V.cur) ? V.cur : 'EUR';
  const rate = D.rates[V.cur] || 0;
  return ['Currencies', `${chips('cur', CURRENCIES.map((c) => [c, c]), V.cur)}
    <div class="card"><b>Your rate: 1 ${V.cur} in DA</b><input id="rate" aria-label="Rate in DA" placeholder="Rate in DA" inputmode="decimal" value="${esc(V.rate ?? (rate || ''))}"><button class="btn" data-a="saveRate">Save rate</button></div>
    <div class="card"><b>Convert</b><input id="conv" data-conv="1" aria-label="Amount to convert" placeholder="Amount to convert" inputmode="decimal" value="${esc(V.conv ?? '')}"><span id="converted" class="muted"></span></div>
    <div class="card"><b>Money you hold in ${V.cur}</b><input id="fxv" aria-label="Amount held" placeholder="Amount held" inputmode="decimal" value="${esc(V.fxv ?? '')}"><button class="ghost" data-a="addFx">Add</button></div>
    ${D.fx.map((x) => `<div class="card"><div class="row"><b class="grow">${x.v.toLocaleString('en-US')} ${esc(x.cur)}</b><span>${money(Math.round(x.v * (D.rates[x.cur] || 0)))}</span></div><button class="danger" data-a="deleteFx" data-v="${x.id}">Delete</button></div>`).join('')}
    <span class="muted">Rates are the ones you type. Holdings count towards your net worth.</span>`];
};
document.addEventListener('input', (e) => {
  if (!e.target.dataset.conv) return;
  const n = decimalOf('conv'), r = D.rates[V.cur] || 0;
  document.getElementById('converted').textContent = n && r ? `${num(Math.round(n * r))} · ${(n / r).toFixed(2)} ${V.cur}` : '';
});
ACTIONS.saveRate = () => { const r = decimalOf('rate'); if (!r) return toast('Enter a rate'); D.rates[V.cur] = r; save(); toast('Rate saved'); };
ACTIONS.addFx = () => { const v = decimalOf('fxv'); if (!v) return toast('Enter an amount'); D.fx.push({ id: nextId(), cur: V.cur, v }); save(); clearFields('fxv'); };
ACTIONS.deleteFx = (v) => { D.fx = D.fx.filter((x) => x.id !== +v); save(); };
const setBeforeMore = ACTIONS.set;
ACTIONS.set = (v, el) => { const k = el.dataset.k; if (k === 'qcat') V.qcat = v; else if (k === 'cur') { V.cur = v; V.rate = undefined; V.conv = ''; } else setBeforeMore(v, el); };

/* ---------- monthly report (printed or saved as PDF by Android) ---------- */
function reportHtml() {
  const now = new Date(), rows = D.txs.filter((t) => { const d = new Date(t.at); return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear(); });
  const real = rows.filter((t) => t.cat !== 'Debt' && t.cat !== 'Adjustment');
  const out = -real.filter((t) => t.v < 0).reduce((a, t) => a + t.v, 0), income = real.filter((t) => t.v > 0).reduce((a, t) => a + t.v, 0);
  const x = (s) => esc(tr(String(s)));
  const month = tr(now.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' }));
  return `<!doctype html><html dir="${LANG === 'ar' ? 'rtl' : 'ltr'}"><meta charset="utf-8"><style>body{font-family:sans-serif;color:#1a1330;padding:12px}h1{color:#6A3DF0}table{width:100%;border-collapse:collapse;font-size:12px}td,th{border-bottom:1px solid #ddd;padding:6px;text-align:start}.s td{font-size:15px;font-weight:bold}</style>
    <h1>Kesh</h1><h2>${esc(month)}</h2><table class="s"><tr><td>${x('Income')}</td><td>${x(num(income))}</td></tr><tr><td>${x('Spent')}</td><td>${x(num(out))}</td></tr><tr><td>${x('TOTAL BALANCE')}</td><td>${x(num(total()))}</td></tr></table><h3>${x('All transactions')}</h3>
    <table>${rows.map((t) => `<tr><td>${x(day(t.at))}</td><td>${x(t.title)}${t.note ? ' · ' + esc(t.note) : ''}</td><td>${esc(tr((pocket(t.pid) || {}).name || ''))}</td><td dir="ltr">${x(num(t.v))}</td></tr>`).join('')}</table></html>`;
}
ACTIONS.printReport = () => (window.Android && Android.printReport ? Android.printReport(reportHtml(), 'Kesh ' + isoDay(Date.now()).slice(0, 7)) : toast('Available in the Android app'));

/* ---------- links ---------- */
const toolsBeforeMore = SCREENS.tools;
SCREENS.tools = () => { const [t, body] = toolsBeforeMore(); return [t, `${toolLink('quick', 'Quick expenses', 'plus')}${toolLink('circles', 'Savings circles', 'swap')}${toolLink('currency', 'Currencies', 'cash')}<button class="row card goal" data-a="printReport"><span class="ic">${svg('chart')}</span><b class="grow">Monthly report (PDF)</b><b>›</b></button>${body}`]; };
const homeBeforeMore = SCREENS.home;
SCREENS.home = () => {
  const [t, body] = homeBeforeMore(), mark = '<div class="pockets">';
  const quick = D.quick.length ? `<div class="chips">${D.quick.map((q) => `<button data-a="useQuick" data-v="${q.id}">${esc(q.name)} ${money(q.v)}</button>`).join('')}</div>` : '';
  return [t, body.replace(mark, `${quick}<button class="link" data-a="go" data-v="quick">${D.quick.length ? 'Edit quick expenses' : '+ Quick expense buttons'}</button>${mark}`)];
};
const settingsBeforeMore = SCREENS.settings;
SCREENS.settings = () => {
  const [t, body] = settingsBeforeMore();
  return [t, `${body}<div class="card"><b>Language · اللغة</b><div class="chips"><button class="${LANG === 'en' ? 'on' : ''}" data-a="lang" data-v="en">English</button><button class="${LANG === 'ar' ? 'on' : ''}" data-a="lang" data-v="ar">العربية</button></div></div>
    <div class="card"><b>Reminders</b><span class="muted">A notification the day before and on the day a debt or bill is due.</span><button class="ghost" data-a="toggleRemind">Reminders: ${D.remind ? 'On' : 'Off'}</button></div>`];
};
ACTIONS.toggleRemind = () => { D.remind = !D.remind; save(); };
ACTIONS.lang = (v) => { localStorage.setItem('kesh.lang', v); location.reload(); };

/* ---------- reminders and widget: handed to Android, which works while the app is closed ---------- */
function reminders() {
  if (!D.ready || !D.remind) return [];
  const list = [], secret = D.hide || D.pin;
  const add = (key, iso, title, v) => {
    const due = fromIso(iso);
    if (!due) return;
    [['before', due - 864e5, 'Due tomorrow'], ['day', due, 'Due today']].forEach(([when, t, text]) =>
      list.push({ key: `${key}-${iso}-${when}`, at: new Date(t).setHours(9, 0, 0, 0), title: tr(title), text: tr(text) + (secret ? '' : ' · ' + tr(num(Math.abs(v)))) }));
  };
  D.debts.forEach((d) => add('debt' + d.id, d.due, d.who, d.v));
  D.recur.filter((r) => r.v < 0).forEach((r) => add('bill' + r.id, isoDay(r.next), r.name, r.v));
  myLoans().filter((l) => l.status === 'accepted').forEach((l) => add('loan' + l.id, l.due, '@' + other(l), l.amount - l.paid));
  return list;
}
let published = '';
function publish() {
  const native = window.Android;
  if (!native || !native.setWidget) return;
  const balance = !D.ready ? 'Kesh' : D.hide || D.pin ? '•••••' : tr(num(total()));
  const next = JSON.stringify([balance, reminders(), LANG]);
  if (next === published) return;
  published = next;
  native.setWidget(balance, tr('TOTAL BALANCE'), tr('Add money'), tr('Spend'));
  native.setReminders(JSON.stringify(reminders()));
}
// The widget's buttons open the matching screen, after the PIN if there is one.
let shortcut = '';
function takeShortcut() { if (window.Android && Android.takeScreen) shortcut = Android.takeScreen() || shortcut; }
const renderBeforeMore = render;
render = () => {
  if (shortcut && !locked && D.ready) { const to = shortcut; shortcut = ''; if (to === 'add' || to === 'spend') return go(to); }
  renderBeforeMore();
  publish();
};
const resumeBeforeMore = window.resumeApp;
window.resumeApp = () => { takeShortcut(); resumeBeforeMore(); };
const backBeforeMore = window.goBack;
window.goBack = () => {
  const parent = { quick: 'tools', circles: 'tools', currency: 'tools', circleform: 'circles' }[V.screen];
  if (!locked && !party && !stage && parent) { go(parent); return true; }
  return backBeforeMore();
};
takeShortcut();
render();
