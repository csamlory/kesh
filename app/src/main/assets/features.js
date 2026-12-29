// Notes and dates, debt instalments, goal deadlines, pocket renaming, net worth, calculators, CSV.
const today = () => isoDay(Date.now());
const isoDay = (t) => { const d = new Date(t); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const fromIso = (s) => (/^\d{4}-\d{2}-\d{2}$/.test(s) ? new Date(s + 'T12:00:00').getTime() : 0);
const dateField = (id, label, extra = '') => `<label class="muted" for="${id}">${label}</label><input id="${id}" type="date" ${extra} value="${esc(V[id] ?? '')}">`;
ICON.tools = 'M14 6a4 4 0 0 0 5 5l-9 9a2.800 2.800 0 0 1-4-4l9-9zM14 6l3-3 4 4-3 3';

/* ---------- transactions: note, date, repeat ---------- */
const txBase = SCREENS.tx;
SCREENS.tx = () => {
  const [t, body] = txBase(), mark = '<button class="btn" data-a="saveTx">';
  V.date = V.date || today();
  return [t, body.replace(mark, `<input id="note" aria-label="Note" placeholder="Note (optional)" maxlength="80" value="${esc(V.note ?? '')}">${dateField('date', 'Date', `max="${today()}"`)}${mark}`)
    + (V.id ? '<button class="ghost" data-a="repeatTx">Repeat this today</button>' : '')];
};
const editBase = ACTIONS.editTx;
ACTIONS.editTx = (v) => { editBase(v); const t = D.txs.find((x) => x.id === +v); V.note = t.note || ''; V.date = isoDay(t.at); };
const saveTxBase = ACTIONS.saveTx;
ACTIONS.saveTx = () => {
  const id = V.id, note = val('note').trim(), date = val('date'), newest = D.seq;
  saveTxBase();
  if (V.screen !== 'home') return;
  const t = D.txs.find((x) => x.id === (id || newest));
  if (!t) return;
  t.note = note;
  if (date && date !== isoDay(t.at) && date <= today()) t.at = fromIso(date);
  D.txs.sort((a, b) => b.at - a.at);
  save();
};
ACTIONS.repeatTx = () => {
  const t = D.txs.find((x) => x.id === V.id);
  if (!change({ [t.pid]: t.v })) return;
  addTx(t.title, t.cat, t.v, t.pid); D.txs[0].note = t.note || ''; save(); go('home'); toast('Added again');
};

/* ---------- debts: due dates and instalments ---------- */
const dueText = (d) => {
  if (!d.due) return '';
  const late = d.due < today();
  return `<span class="${late ? 'late' : 'muted'}">${late ? 'Overdue since' : 'Due'} ${day(fromIso(d.due))}</span>`;
};
SCREENS.debts = () => ['Debts', `<button class="btn" data-a="go" data-v="debtform">${svg('plus')} New debt</button>
  <div class="two"><div class="white">Owed to me<br><b>${money(D.debts.filter((d) => d.v > 0).reduce((a, d) => a + d.v, 0))}</b></div>
  <div class="purple">I owe<br><b>${money(-D.debts.filter((d) => d.v < 0).reduce((a, d) => a + d.v, 0))}</b></div></div>
  ${D.debts.map((d) => {
    const total0 = d.orig || Math.abs(d.v), paid = total0 - Math.abs(d.v);
    return `<div class="card"><div class="row"><span><b>${esc(d.who)}</b><br><span class="muted">${d.v > 0 ? 'Owes me' : 'I owe'} · ${day(d.at)}</span></span><b>${money(Math.abs(d.v))}</b></div>
      ${dueText(d)}${paid ? `<div class="bar"><i style="width:${paid / total0 * 100}%"></i></div><span class="muted">${money(paid)} of ${money(total0)} paid · ${(d.log || []).map((p) => day(p.at) + ': ' + money(p.a)).join(', ')}</span>` : ''}
      <div class="row">${field('pay' + d.id, 'Part payment', true)}<button class="btn" data-a="payDebt" data-v="${d.id}">Pay</button></div>
      <button class="ghost" data-a="settle" data-v="${d.id}">${armed === 'd' + d.id ? 'Tap to confirm' : 'Settle in full'}</button></div>`;
  }).join('') || `<div class="empty">${svg('user')}<span>No debts.</span></div>`}
  ${D.debts.length ? `<span class="muted">Payments use this pocket</span>${pocketChips('pid', V.pid)}` : ''}`];
ACTIONS.payDebt = (v) => {
  const d = D.debts.find((x) => x.id === +v), a = amount('pay' + v);
  if (!a) return toast('Enter an amount');
  if (a > Math.abs(d.v)) return toast('That is more than what is left');
  const signedPart = d.v > 0 ? a : -a;
  if (!change({ [V.pid]: signedPart })) return;
  addTx((d.v > 0 ? 'Repaid by ' : 'Paid back ') + d.who, 'Debt', signedPart, V.pid);
  d.orig = d.orig || Math.abs(d.v); d.v -= signedPart; d.log = [...(d.log || []), { a, at: Date.now() }];
  if (!d.v) { D.debts = D.debts.filter((x) => x !== d); toast('Debt fully paid'); }
  V['pay' + v] = ''; document.getElementById('pay' + v).value = ''; save();
};
const debtFormBase = SCREENS.debtform;
SCREENS.debtform = () => { const [t, body] = debtFormBase(), mark = '<button class="btn" data-a="addDebt">'; return [t, body.replace(mark, dateField('due', 'Due date (optional)') + mark)]; };
const addDebtBase = ACTIONS.addDebt;
ACTIONS.addDebt = () => {
  const due = val('due'), newest = D.seq;
  addDebtBase();
  const d = D.debts.find((x) => x.id >= newest);
  if (d) { d.due = due; d.orig = Math.abs(d.v); save(); }
};

/* ---------- goals: deadline and withdrawal ---------- */
const goalFormBase = SCREENS.goalform;
SCREENS.goalform = () => { const [t, body] = goalFormBase(), mark = '<button class="btn" data-a="saveGoal">'; return [t, body.replace(mark, dateField('deadline', 'Deadline (optional)', `min="${today()}"`) + mark)]; };
const editGoalBase = ACTIONS.editGoal;
ACTIONS.editGoal = (v) => { editGoalBase(v); V.deadline = D.goals.find((g) => g.id === +v).deadline || ''; };
const saveGoalBase = ACTIONS.saveGoal;
ACTIONS.saveGoal = () => {
  const deadline = val('deadline'), id = V.id, newest = D.seq;
  saveGoalBase();
  const g = D.goals.find((x) => x.id === (id || newest));
  if (g && V.screen === 'goals') { g.deadline = deadline; save(); }
};
const goalsBase = SCREENS.goals;
SCREENS.goals = () => {
  const [t, body] = goalsBase(), box = document.createElement('div');
  box.innerHTML = body;
  box.querySelectorAll('[data-a="editGoal"]').forEach((b) => {
    const g = D.goals.find((x) => x.id === +b.dataset.v), left = g.need - g.have, row = b.parentElement;
    if (g.deadline && left > 0) {
      const months = Math.max(1, Math.ceil((fromIso(g.deadline) - Date.now()) / (864e5 * 30.4)));
      row.insertAdjacentHTML('beforebegin', g.deadline < today() ? `<span class="late">Deadline passed: ${day(fromIso(g.deadline))}</span>`
        : `<span class="muted">By ${day(fromIso(g.deadline))}: save ${money(Math.ceil(left / months))} a month</span>`);
    }
    if (g.have > 0) row.insertAdjacentHTML('beforebegin', `<button class="link" data-a="releaseGoal" data-v="${g.id}">Release saved money</button>`);
  });
  return [t, box.innerHTML];
};
ACTIONS.releaseGoal = (v) => { D.goals.find((g) => g.id === +v).have = 0; save(); toast('Money is free to spend again'); };

/* ---------- pockets: rename ---------- */
const pocketBase = SCREENS.pocket;
SCREENS.pocket = () => { const [t, body] = pocketBase(); return [t, `${body}<div class="card"><b>Rename pocket</b><input id="rename" aria-label="Pocket name" maxlength="24" value="${esc(V.rename ?? pocket(V.pid).name)}"><button class="ghost" data-a="renamePocket">Save name</button></div>`]; };
ACTIONS.renamePocket = () => {
  const name = val('rename').trim();
  if (!name) return toast('Enter a name');
  if (D.pockets.some((p) => p.id !== V.pid && p.name.toLowerCase() === name.toLowerCase())) return toast('That name is taken');
  pocket(V.pid).name = name; save(); toast('Renamed');
};

/* ---------- tools hub ---------- */
const toolLink = (screen, label, icon) => `<button class="row card goal" data-a="go" data-v="${screen}"><span class="ic">${svg(icon)}</span><b class="grow">${label}</b><b>›</b></button>`;
SCREENS.tools = () => ['Tools', `${toolLink('worth', 'Net worth', 'chart')}${toolLink('calc', 'Calculators', 'cash')}${toolLink('split', 'Split a bill', 'user')}${toolLink('budgets', 'Budgets', 'target')}${toolLink('recurring', 'Bills and subscriptions', 'swap')}${toolLink('export', 'Export to Excel (CSV)', 'wallet')}`];

SCREENS.worth = () => {
  const owed = D.debts.filter((d) => d.v > 0).reduce((a, d) => a + d.v, 0) + sharedTotal(true), owe = -D.debts.filter((d) => d.v < 0).reduce((a, d) => a + d.v, 0) + sharedTotal(false);
  const things = D.assets.reduce((a, x) => a + x.v, 0) + fxTotal();
  const line = (l, v) => `<div class="row"><span class="muted">${l}</span><b>${money(v)}</b></div>`;
  return ['Net worth', `<div class="total"><span class="tag">NET WORTH</span><div class="amt">${money(total() + things + owed - owe)}</div></div>
    <div class="card">${line('Cash in pockets', total())}${line('Other assets', things)}${line('Owed to me', owed)}${line('I owe', -owe)}</div>
    ${D.assets.map((x) => `<div class="card"><div class="row"><b class="grow">${esc(x.name)}</b><b>${money(x.v)}</b></div><button class="danger" data-a="deleteAsset" data-v="${x.id}">Delete</button></div>`).join('')}
    <div class="card"><b>Add an asset</b>${field('asset', 'Name (car, gold, bank account...)')}${field('worth', 'Estimated value (DA)', true)}<button class="btn" data-a="addAsset">Add</button></div>`];
};
ACTIONS.addAsset = () => {
  const name = val('asset').trim(), v = amount('worth');
  if (!name || !v) return toast('Enter a name and a value');
  D.assets.push({ id: nextId(), name, v }); V.asset = V.worth = ''; save();
  document.getElementById('asset').value = document.getElementById('worth').value = '';
};
ACTIONS.deleteAsset = (v) => { D.assets = D.assets.filter((x) => x.id !== +v); save(); };

const CALCS = {
  loan: { label: 'Loan', fields: [['a', 'Loan amount'], ['r', 'Yearly interest %'], ['m', 'Months']],
    run: (a, r, m) => { if (!a || !m) return ''; const i = r / 1200, pay = i ? a * i / (1 - Math.pow(1 + i, -m)) : a / m; return [['Monthly payment', pay], ['Total paid', pay * m], ['Interest', pay * m - a]]; } },
  savings: { label: 'Savings', fields: [['a', 'Saved each month'], ['r', 'Yearly return % (0 if none)'], ['m', 'Months']],
    run: (a, r, m) => { if (!a || !m) return ''; const i = r / 1200, end = i ? a * (Math.pow(1 + i, m) - 1) / i : a * m; return [['You will have', end], ['You put in', a * m]]; } },
  salary: { label: '50/30/20', fields: [['a', 'Monthly income']], run: (a) => (a ? [['Needs (50%)', a * 0.5], ['Wants (30%)', a * 0.3], ['Savings (20%)', a * 0.2]] : '') },
  hourly: { label: 'Hourly pay', fields: [['a', 'Pay per hour'], ['r', 'Hours per week']], run: (a, r) => (a && r ? [['Per month', a * r * 52 / 12], ['Per year', a * r * 52]] : '') }
};
const decimal = (id) => { const n = Number(String(V[id] ?? '').replace(',', '.')); return isFinite(n) && n > 0 ? n : 0; };
function calcResult() {
  const rows = CALCS[V.kind].run(decimal('c_a'), decimal('c_r'), Math.min(1200, decimal('c_m')));
  return rows ? rows.map(([l, v]) => `<div class="row"><span class="muted">${l}</span><b>${num(Math.round(v))}</b></div>`).join('') : '<span class="muted">Fill in the fields to see the result.</span>';
}
SCREENS.calc = () => {
  V.kind = CALCS[V.kind] ? V.kind : 'loan';
  return ['Calculators', `${chips('kind', Object.entries(CALCS).map(([k, c]) => [k, c.label]), V.kind)}
    ${CALCS[V.kind].fields.map(([k, l]) => `<input data-c="c_${k}" id="c_${k}" aria-label="${l}" placeholder="${l}" inputmode="decimal" value="${esc(V['c_' + k] ?? '')}">`).join('')}
    <div class="card" id="calc">${calcResult()}</div>`];
};
const setBase = ACTIONS.set;
ACTIONS.set = (v, el) => { if (el.dataset.k === 'kind') { V.kind = v; V.c_a = V.c_r = V.c_m = ''; } else setBase(v, el); };
document.addEventListener('input', (e) => {
  if (!e.target.dataset.c) return;
  V[e.target.dataset.c] = e.target.value;
  document.getElementById('calc').innerHTML = calcResult();
});

SCREENS.split = () => ['Split a bill', `${field('bill', 'Bill total (DA)', true)}${field('friends', 'Friends, separated by commas')}
  <span class="muted">You paid the whole bill. It is split equally between you and your friends, and each share is added as a debt owed to you. This does not change your balance, so record the bill itself with Spend.</span>
  <button class="btn" data-a="splitBill">Split</button>`];
ACTIONS.splitBill = () => {
  const bill = amount('bill'), names = val('friends').split(/[,،]/).map((s) => s.trim()).filter(Boolean).slice(0, 30);
  const share = Math.floor(bill / (names.length + 1));
  if (!names.length || !share) return toast('Enter the total and at least one friend');
  names.forEach((who) => D.debts.push({ id: nextId(), who: who.slice(0, 24), v: share, orig: share, at: Date.now() }));
  save(); go('debts'); toast(num(share) + ' each');
};

function csv() {
  // A leading =, +, - or @ in typed text would run as a formula in a spreadsheet.
  const cell = (s) => { let t = String(s ?? ''); if (/^[=+\-@\t\r]/.test(t)) t = "'" + t; return '"' + t.replace(/"/g, '""') + '"'; };
  return '\ufeffDate,Title,Category,Pocket,Amount (DA),Note\r\n' + D.txs.map((t) => [isoDay(t.at), cell(t.title), cell(t.cat), cell((pocket(t.pid) || {}).name), t.v, cell(t.note)].join(',')).join('\r\n');
}
SCREENS.export = () => ['Export', `<div class="card"><b>${D.txs.length} transactions</b><span class="muted">The file opens in Excel or Google Sheets.</span><button class="btn" data-a="exportCsv">Save CSV file</button></div>`];
ACTIONS.exportCsv = () => (window.Android && Android.saveFile ? Android.saveFile(csv(), `kesh-${today()}.csv`, 'text/csv') : toast('Available in the Android app'));

/* ---------- insights and home ---------- */
const statsBase = SCREENS.stats;
SCREENS.stats = () => {
  const [t, body] = statsBase(), now = new Date();
  const sum = (offset, sign) => { const m = new Date(now.getFullYear(), now.getMonth() - offset, 1);
    return D.txs.reduce((a, x) => { const d = new Date(x.at); return d.getMonth() === m.getMonth() && d.getFullYear() === m.getFullYear() && x.v * sign > 0 && x.cat !== 'Debt' && x.cat !== 'Adjustment' ? a + Math.abs(x.v) : a; }, 0); };
  const spent = sum(0, -1), before = sum(1, -1), income = sum(0, 1);
  const line = (l, v) => `<div class="row"><span class="muted">${l}</span><b>${v}</b></div>`;
  return [t, `${body}<span class="section">THIS MONTH</span><div class="card">${line('Daily average', money(Math.round(spent / now.getDate())))}
    ${line('Last month spent', money(before))}${before ? line('Change', `${spent > before ? '+' : ''}${Math.round((spent - before) / before * 100)}%`) : ''}
    ${income ? line('Savings rate', Math.round((income - spent) / income * 100) + '%') : ''}</div>`];
};
const homeBase = SCREENS.home;
SCREENS.home = () => {
  const [t, body] = homeBase(), soon = isoDay(Date.now() + 3 * 864e5);
  const due = D.debts.filter((d) => d.due && d.due <= soon);
  const alert = due.length ? `<button class="row card goal alert" data-a="go" data-v="debts"><span class="ic">${svg('user')}</span><b class="grow">${due.length} debt(s) due soon or overdue</b><b>›</b></button>` : '';
  const mark = '<div class="row"><span class="section">RECENT TRANSACTIONS</span>';
  return [t, body.replace(mark, `${alert}${auth ? `<button class="link" data-a="go" data-v="account" id="sync">${syncText()}</button>` : ''}${toolLink('tools', 'Tools', 'tools')}${mark}`)];
};
const backBase = window.goBack;
window.goBack = () => {
  if (!locked && !party && !stage && ['worth', 'calc', 'split', 'export'].includes(V.screen)) { go('tools'); return true; }
  return backBase();
};
render();
