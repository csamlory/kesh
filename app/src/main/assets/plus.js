// Kesh 0.1 alpha: foreign income, clients, subscriptions, habits, calendar, voice entry and shortcuts.
const L = (en, ar) => { if (LANG === 'ar') AR[en] = ar; return en; };

/* ---------- data: everything new lives in D.plus ---------- */
const LISTS = {
  income: { cur: 'c', v: 'n', rate: 'n', who: 's', at: 'n', tx: 'n' }, jobs: { who: 's', v: 'n', cur: 'c', at: 'n' },
  subs: { name: 's', cur: 'c', v: 'n', day: 'n', trial: 'd' }, warranty: { name: 's', until: 'd', rc: 's' },
  events: { name: 's', date: 'd', v: 'n' }, shop: { name: 's', v: 'n', done: 'n' }, wish: { name: 's', v: 'n', at: 'n' },
  trash: { title: 's', cat: 's', v: 'n', pid: 'n', at: 'n', note: 's', rc: 's', gone: 'n' }, wallets: { name: 's', cur: 'c', v: 'n' },
  trip: { name: 's', v: 'n', at: 'n', tx: 'n' }, rateLog: { day: 'd', cur: 'c', r: 'n' }
};
const asKind = (t, v) => (t === 'c' ? (/^[A-Z]{2,3}$/.test(v) ? v : 'EUR') : t === 'd' ? (/^\d{4}-\d{2}-\d{2}$/.test(v) ? v : '') : v);
function cleanPlus(p) {
  p = p && typeof p === 'object' ? p : {};
  const out = {};
  Object.entries(LISTS).forEach(([key, shape]) => (out[key] = (Array.isArray(p[key]) ? p[key] : []).map((x) =>
    ({ id: Number(x.id) || 0, ...Object.fromEntries(Object.entries(shape).map(([f, t]) => [f, t === 'n' ? Number(x[f]) || 0 : asKind(t, String(x[f] ?? ''))])) }))));
  const map = (m, fn) => Object.fromEntries(Object.entries(m || {}).map(([k, v]) => [k, fn(v)]));
  out.target = map(p.target, (v) => Number(v) || 0);
  out.split = map(p.split, (v) => Math.max(0, Math.min(100, Number(v) || 0)));
  out.looks = map(p.looks, (v) => ({ icon: String((v || {}).icon || ''), color: String((v || {}).color || '') }));
  out.weeks = (Array.isArray(p.weeks) ? p.weeks : []).map(Number);
  ['weekStep', 'wage', 'round', 'roundGoal', 'stash', 'tripBudget'].forEach((k) => (out[k] = Number(p[k]) || 0));
  out.tripName = String(p.tripName || '');
  out.order = String(p.order || '');
  out.evening = !!p.evening;
  out.checked = String(p.checked || '');
  return out;
}
const cleanBeforePlus = clean;
clean = (d) => { const out = cleanBeforePlus(d); out.plus = cleanPlus(d.plus); return out; };
D.plus = cleanPlus(D.plus);
const P = () => D.plus || (D.plus = cleanPlus());

/* ---------- helpers ---------- */
const FX = ['EUR', 'USD', 'GBP'];
const dec = (id, label) => `<input id="${id}" aria-label="${label}" placeholder="${label}" inputmode="decimal" value="${esc(V[id] ?? '')}">`;
const dateBox = (id, label) => `<span class="muted">${label}</span><input id="${id}" type="date" aria-label="${label}" value="${esc(V[id] ?? '')}">`;
const pick = (k, options, current) => `<div class="chips">${options.map(([v, l]) => `<button class="${String(v) === String(current) ? 'on' : ''}" data-a="opt" data-k="${k}" data-v="${esc(v)}">${esc(l)}</button>`).join('')}</div>`;
ACTIONS.opt = (v, el) => { V[el.dataset.k] = v; };
const line = (title, value, note, buttons = '') => `<div class="card"><div class="row"><span class="grow"><b>${title}</b>${note ? `<br><span class="muted">${note}</span>` : ''}</span><b>${value}</b></div>${buttons}</div>`;
const remove = (list, id) => `<button class="danger" data-a="drop" data-v="${list}:${id}">${armed === `${list}:${id}` ? 'Tap again to delete' : 'Delete'}</button>`;
ACTIONS.drop = (v) => {
  if (armed !== v) { armed = v; return; }
  armed = '';
  const [list, id] = v.split(':'), item = P()[list].find((x) => x.id === +id), t = item && item.tx && D.txs.find((x) => x.id === item.tx);
  if (t) { if (!change({ [t.pid]: -t.v })) return; D.txs = D.txs.filter((x) => x !== t); }
  P()[list] = P()[list].filter((x) => x !== item); save();
};
// Deleting the transaction itself also removes the record that made it.
const deleteTxBefore = ACTIONS.deleteTx;
ACTIONS.deleteTx = () => {
  const id = V.id;
  deleteTxBefore();
  if (D.txs.some((t) => t.id === id)) return;
  ['income', 'trip'].forEach((k) => (P()[k] = P()[k].filter((x) => x.tx !== id))); save();
};
const push = (list, item) => { P()[list].unshift({ id: nextId(), ...item }); save(); };
const today0 = () => new Date(new Date().setHours(0, 0, 0, 0)).getTime();
const daysTo = (iso) => Math.round((new Date(fromIso(iso)).setHours(0, 0, 0, 0) - today0()) / 864e5);
const spentOn = (t) => real(t) && t.v < 0;
const monthName = (t) => new Date(t).toLocaleDateString('en-GB', { month: 'long', year: 'numeric' });
const book = (title, cat, v, pid, note) => {
  if (!change({ [pid]: v })) return false;
  addTx(title, cat, v, pid); if (note) D.txs[0].note = note; save(); return true;
};
const curOf = (id = 'cur') => (FX.includes(V[id]) ? V[id] : 'EUR');
const pidOf = () => (pocket(+V.pid) || D.pockets[0]).id;

/* ---------- foreign income, profit and loss, rate history ---------- */
SCREENS.eurin = () => {
  const cur = curOf(), now = rateOf(cur), mine = P().income;
  const month = mine.filter((x) => inMonth(x, 0)).reduce((a, x) => a + x.v * x.rate, 0);
  const gain = mine.reduce((a, x) => a + (rateOf(x.cur) ? x.v * (rateOf(x.cur) - x.rate) : 0), 0);
  const log = P().rateLog.filter((x) => x.cur === cur).slice(0, 30).reverse();
  const lo = Math.min(...log.map((x) => x.r)), hi = Math.max(...log.map((x) => x.r));
  const chart = log.length > 1 ? `<svg viewBox="0 0 300 80" class="spark" preserveAspectRatio="none"><polyline points="${log.map((x, i) => `${i / (log.length - 1) * 300},${hi === lo ? 40 : 74 - (x.r - lo) / (hi - lo) * 68}`).join(' ')}"/></svg>
    <div class="row"><span class="muted">${num(lo)}</span><span class="muted">${num(hi)}</span></div>` : '<span class="muted">The chart appears after the rate changes.</span>';
  return ['Foreign income', `<div class="two"><div class="white">This month<br><b>${money(Math.round(month))}</b></div><div class="purple">Gain or loss today<br><b>${money(Math.round(gain))}</b></div></div>
    <div class="card"><b>I received</b>${pick('cur', FX.map((c) => [c, c]), cur)}${dec('fv', 'Amount')}<span class="muted">Rate: ${num(now)}</span>${dec('fr', 'Your rate (DA), or leave empty')}${field('who', 'From whom (optional)')}
      <span class="muted">Pocket</span>${pocketChips('pid', pidOf())}<button class="btn" data-a="addIncome">Add to my cash</button></div>
    <div class="card"><b>Rate history</b>${chart}${dec('tgt', 'Tell me when the rate reaches')}<button class="ghost" data-a="setTarget">${P().target[cur] ? 'Alert at ' + num(P().target[cur]) : 'Set alert'}</button></div>
    ${mine.slice(0, 20).map((x) => line(`${x.v.toLocaleString('en-US')} ${x.cur}`, money(Math.round(x.v * x.rate)), `${day(x.at)} · ${num(x.rate)}${x.who ? ' · ' + esc(x.who) : ''}`, remove('income', x.id))).join('')}`];
};
ACTIONS.addIncome = () => {
  const cur = curOf(), v = decimalOf('fv'), rate = decimalOf('fr') || rateOf(cur), who = val('who').trim();
  if (!v || !rate) return toast('Enter an amount');
  if (!book(who || cur, 'Salary', Math.round(v * rate), pidOf(), `${v} ${cur} × ${rate}`)) return;
  push('income', { cur, v, rate, who, at: Date.now(), tx: D.txs[0].id });
  if (V.job) P().jobs = P().jobs.filter((j) => j.id !== +V.job);
  save(); clearFields('fv', 'fr', 'who'); V.job = ''; toast('Added');
};
ACTIONS.setTarget = () => { P().target[curOf()] = decimalOf('tgt'); save(); clearFields('tgt'); };

/* ---------- clients who still owe you for work ---------- */
SCREENS.jobs = () => ['Clients', `${P().jobs.map((j) => line(esc(j.who), `${j.v.toLocaleString('en-US')} ${j.cur}`, `Waiting since ${day(j.at)}`,
  `<div class="two"><button class="btn" data-a="jobPaid" data-v="${j.id}">Received</button>${remove('jobs', j.id)}</div>`)).join('') || '<div class="empty"><span>No one owes you for work.</span></div>'}
  <div class="card"><b>New unpaid work</b>${field('jwho', 'Client')}${dec('jv', 'Amount')}${pick('cur', ['DA', ...FX].map((c) => [c, c]), V.cur || 'EUR')}<button class="btn" data-a="addJob">Add</button></div>`];
ACTIONS.addJob = () => {
  const who = val('jwho').trim(), v = decimalOf('jv');
  if (!who || !v) return toast('Enter a name and an amount');
  push('jobs', { who, v, cur: V.cur || 'EUR', at: Date.now() }); clearFields('jwho', 'jv');
};
ACTIONS.jobPaid = (v) => {
  const j = P().jobs.find((x) => x.id === +v);
  if (j.cur === 'DA') { if (book(j.who, 'Salary', j.v, D.pockets[0].id)) { P().jobs = P().jobs.filter((x) => x !== j); save(); toast('Added'); } return; }
  V = { screen: 'eurin', cur: j.cur, fv: String(j.v), who: j.who, job: j.id };
};

/* ---------- subscriptions in foreign currency, with free trials ---------- */
SCREENS.subs = () => ['Bills and subscriptions', `${billTabs('subs')}<div class="card"><div class="row"><span class="muted">Every month</span><b>${money(Math.round(P().subs.reduce((a, s) => a + s.v * rateOf(s.cur), 0)))}</b></div></div>
  ${P().subs.map((s) => line(esc(s.name), money(Math.round(s.v * rateOf(s.cur))), `${s.v} ${s.cur} · Day ${s.day}${s.trial && daysTo(s.trial) >= 0 ? ' · Free until ' + s.trial : ''}`,
    `<div class="two"><button class="ghost" data-a="paySub" data-v="${s.id}">Paid now</button>${remove('subs', s.id)}</div>`)).join('')}
  <div class="card"><b>New subscription</b>${field('sname', 'Name')}${dec('sv', 'Price')}${pick('cur', FX.map((c) => [c, c]), curOf())}${field('sday', 'Day of the month', true)}${dateBox('strial', 'Free trial ends (optional)')}<button class="btn" data-a="addSub">Add</button></div>`];
ACTIONS.addSub = () => {
  const name = val('sname').trim(), v = decimalOf('sv');
  if (!name || !v) return toast('Enter a name and an amount');
  push('subs', { name, v, cur: curOf(), day: Math.min(28, amount('sday') || 1), trial: val('strial') }); clearFields('sname', 'sv', 'sday', 'strial');
};
ACTIONS.paySub = (v) => { const s = P().subs.find((x) => x.id === +v); if (!rateOf(s.cur)) return toast('No rate yet for this currency'); if (book(s.name, 'Bills', -Math.round(s.v * rateOf(s.cur)), D.pockets[0].id)) toast('Added'); };

const billTabs = (on) => `<div class="chips">${[['recurring', 'In dinars'], ['subs', 'In foreign currency']].map(([sc, l]) => `<button class="${on === sc ? 'on' : ''}" data-a="go" data-v="${sc}">${l}</button>`).join('')}</div>`;
const recurringBefore = SCREENS.recurring;
SCREENS.recurring = () => { const [, body] = recurringBefore(); return ['Bills and subscriptions', billTabs('recurring') + body]; };

/* ---------- warranties and occasions ---------- */
SCREENS.warranty = () => ['Warranties', `${P().warranty.map((w) => line(esc(w.name), daysTo(w.until) >= 0 ? `${daysTo(w.until)} days` : 'Ended', `Until ${w.until}`,
  `${w.rc ? `<button class="ghost" data-a="seeReceipt" data-v="${esc(w.rc)}">See receipt</button>` : ''}${remove('warranty', w.id)}`)).join('')}
  ${V.see ? '<img id="receipt" class="receipt" alt="">' : ''}
  <div class="card"><b>New warranty</b>${field('wname', 'What you bought')}${dateBox('wuntil', 'Warranty ends')}
  <div class="two"><button class="ghost" data-a="addReceipt" data-v="camera">Photo of receipt</button><button class="ghost" data-a="addReceipt" data-v="gallery">From gallery</button></div>${V.rc ? '<span class="muted">Photo added</span>' : ''}<button class="btn" data-a="addWarranty">Add</button></div>`];
ACTIONS.addWarranty = () => {
  const name = val('wname').trim(), until = val('wuntil');
  if (!name || !until) return toast('Enter a name and a date');
  push('warranty', { name, until, rc: V.rc || '' }); V.rc = ''; clearFields('wname', 'wuntil');
};
ACTIONS.seeReceipt = (v) => { V.see = v; setTimeout(() => store('readonly', (s) => s.get(v)).then((d) => { const img = document.getElementById('receipt'); if (img && d) img.src = d; }), 50); };
SCREENS.events = () => ['Occasions', `${P().events.map((e) => line(esc(e.name), money(e.v), `${e.date} · ${Math.max(0, daysTo(e.date))} days left`, remove('events', e.id))).join('')}
  <div class="card"><b>New occasion</b>${field('ename', 'Birthday, gift...')}${dateBox('edate', 'Date')}${field('ev', 'Budget (DA)', true)}<button class="btn" data-a="addEvent">Add</button></div>`];
ACTIONS.addEvent = () => {
  const name = val('ename').trim(), date = val('edate');
  if (!name || !date) return toast('Enter a name and a date');
  push('events', { name, date, v: amount('ev') }); clearFields('ename', 'edate', 'ev');
};

/* ---------- shopping list ---------- */
SCREENS.shop = () => {
  const sum = P().shop.reduce((a, x) => a + x.v, 0), got = P().shop.filter((x) => x.done).reduce((a, x) => a + x.v, 0);
  return ['Shopping list', `<div class="two"><div class="white">List total<br><b>${money(sum)}</b></div><div class="purple">In the basket<br><b>${money(got)}</b></div></div>
    ${P().shop.length ? `<div class="group">${P().shop.map((x) => `<button class="item" data-a="tick" data-v="${x.id}"><i class="switch ${x.done ? 'on' : ''}"></i><b class="grow">${esc(x.name)}</b><span>${money(x.v)}</span></button>`).join('')}</div>
      <button class="btn" data-a="buy">Record the ticked items</button>` : ''}
    <div class="card">${field('iname', 'Item')}${field('iv', 'Price (DA)', true)}<button class="ghost" data-a="addItem">Add item</button></div>`];
};
ACTIONS.addItem = () => { const name = val('iname').trim(); if (!name) return toast('Enter a name'); push('shop', { name, v: amount('iv'), done: 0 }); clearFields('iname', 'iv'); };
ACTIONS.tick = (v) => { const x = P().shop.find((i) => i.id === +v); x.done = x.done ? 0 : 1; save(); };
ACTIONS.buy = () => {
  const items = P().shop.filter((x) => x.done), sum = items.reduce((a, x) => a + x.v, 0);
  if (!sum) return toast('Tick what you bought');
  if (!book('Shopping', 'Shopping', -sum, D.pockets[0].id, items.map((x) => x.name).join(', ').slice(0, 80))) return;
  P().shop = P().shop.filter((x) => !x.done); save(); toast('Added');
};

/* ---------- wishlist, what if, and hours of work ---------- */
SCREENS.wish = () => {
  const price = amount('what') || Number(String(V.what || '').replace(/\D/g, ''));
  return ['Want to buy', `<div class="card"><b>What if I buy it?</b>${field('what', 'Price (DA)', true)}<button class="ghost" data-a="whatIf">Show</button>
    ${price ? `<div class="row"><span class="muted">End of month without it</span><b>${money(forecast())}</b></div><div class="row"><span class="muted">With it</span><b>${money(forecast() - price)}</b></div>
    ${P().wage ? `<div class="row"><span class="muted">Hours of work</span><b>${(price / P().wage).toFixed(1)}</b></div>` : ''}` : ''}
    ${field('wage', 'What you earn per hour (DA)', true)}<button class="ghost" data-a="setWage">${P().wage ? num(P().wage) : 'Save'}</button></div>
    ${P().wish.map((w) => line(esc(w.name), money(w.v), `${Math.floor((Date.now() - w.at) / 864e5) >= 3 ? 'Do you still want it?' : 'Wait 3 days before buying'}${P().wage ? ' · ' + (w.v / P().wage).toFixed(1) + ' h' : ''}`,
      `<div class="two"><button class="ghost" data-a="bought" data-v="${w.id}">Bought it</button>${remove('wish', w.id)}</div>`)).join('')}
    <div class="card"><b>Add a wish</b>${field('xname', 'Name')}${field('xv', 'Price (DA)', true)}<button class="btn" data-a="addWish">Add</button></div>`];
};
ACTIONS.whatIf = () => {};
ACTIONS.setWage = () => { P().wage = amount('wage'); save(); clearFields('wage'); };
ACTIONS.addWish = () => { const name = val('xname').trim(), v = amount('xv'); if (!name || !v) return toast('Enter a name and an amount'); push('wish', { name, v, at: Date.now() }); clearFields('xname', 'xv'); };
ACTIONS.bought = (v) => { const w = P().wish.find((x) => x.id === +v); if (book(w.name, 'Shopping', -w.v, D.pockets[0].id)) { P().wish = P().wish.filter((x) => x !== w); save(); toast('Added'); } };

/* ---------- travel budget ---------- */
SCREENS.trip = () => {
  const p = P(), spent = p.trip.reduce((a, x) => a + x.v, 0), pct = p.tripBudget ? Math.min(100, spent / p.tripBudget * 100) : 0;
  return ['Travel budget', p.tripBudget ? `<div class="card"><b>${esc(p.tripName)}</b><div class="bar"><i style="width:${pct}%"></i></div><span class="muted">${money(spent)} of ${num(p.tripBudget)}</span></div>
      <div class="card">${field('tname', 'What for')}${field('tv', 'Amount (DA)', true)}<span class="muted">Pocket</span>${pocketChips('pid', pidOf())}<button class="btn" data-a="addTrip">Add trip expense</button></div>
      ${p.trip.map((x) => line(esc(x.name), money(x.v), day(x.at), remove('trip', x.id))).join('')}<button class="danger" data-a="endTrip">End this trip</button>`
    : `<div class="card">${field('tn', 'Trip name')}${field('tb', 'Budget (DA)', true)}<button class="btn" data-a="startTrip">Start</button></div>`];
};
ACTIONS.startTrip = () => { const name = val('tn').trim(), b = amount('tb'); if (!name || !b) return toast('Enter a name and an amount'); P().tripName = name; P().tripBudget = b; P().trip = []; save(); clearFields('tn', 'tb'); };
ACTIONS.addTrip = () => { const name = val('tname').trim() || P().tripName, v = amount('tv'); if (!v) return toast('Enter an amount'); if (book(name, 'Other', -v, pidOf(), P().tripName)) { push('trip', { name, v, at: Date.now(), tx: D.txs[0].id }); clearFields('tname', 'tv'); } };
ACTIONS.endTrip = () => { if (armed !== 'trip') { armed = 'trip'; toast('Tap again to delete'); return; } armed = ''; P().tripBudget = 0; P().trip = []; save(); };

/* ---------- habits: no-spend days, weekly challenge, round-up ---------- */
function noSpend() {
  const spent = new Set(D.txs.filter(spentOn).map((t) => isoDay(t.at)));
  const first = D.txs.length ? Math.min(...D.txs.map((t) => t.at)) : Date.now();
  let streak = 0;
  for (let t = Date.now(); t >= first - 864e5 && !spent.has(isoDay(t)) && streak < 999; t -= 864e5) streak++;
  const now = new Date();
  let month = 0;
  for (let d = 1; d <= now.getDate(); d++) if (!spent.has(isoDay(new Date(now.getFullYear(), now.getMonth(), d, 12).getTime()))) month++;
  return { streak, month };
}
SCREENS.habits = () => {
  const p = P(), n = noSpend(), step = p.weekStep || 100, saved = p.weeks.reduce((a, w) => a + w * step, 0);
  return ['Saving habits', `<div class="two"><div class="white">Days in a row without spending<br><b>${n.streak}</b></div><div class="purple">Such days this month<br><b>${n.month}</b></div></div>
    <div class="card"><b>52-week challenge</b><span class="muted">Week 1 saves ${num(step)}, week 2 twice that, and so on.</span><span>Saved: <b>${money(saved)}</b> of ${num(step * 1378)}</span>
      <div class="weeks">${Array.from({ length: 52 }, (_, i) => `<button class="${p.weeks.includes(i + 1) ? 'on' : ''}" data-a="week" data-v="${i + 1}">${i + 1}</button>`).join('')}</div>${field('step', 'First week amount (DA)', true)}<button class="ghost" data-a="setStep">Save</button></div>
    <div class="card"><b>Round up spending</b><span class="muted">The difference goes to a goal.</span>${pick('rnd', [[0, 'Off'], [50, '50'], [100, '100'], [500, '500']], p.round)}
      ${D.goals.length ? pick('rg', D.goals.map((g) => [g.id, g.name]), p.roundGoal) : '<button class="ghost" data-a="go" data-v="goalform">New goal</button>'}</div>`];
};
ACTIONS.week = (v) => { const p = P(); p.weeks = p.weeks.includes(+v) ? p.weeks.filter((w) => w !== +v) : [...p.weeks, +v]; save(); };
ACTIONS.setStep = () => { P().weekStep = amount('step'); save(); clearFields('step'); };
const optBefore = ACTIONS.opt;
ACTIONS.opt = (v, el) => {
  const k = el.dataset.k;
  if (k === 'rnd') { P().round = +v; if (!P().roundGoal && D.goals[0]) P().roundGoal = D.goals[0].id; save(); }
  else if (k === 'rg') { P().roundGoal = +v; save(); }
  else optBefore(v, el);
};
const saveTxBeforeRound = ACTIONS.saveTx;
ACTIONS.saveTx = () => {
  const fresh = !V.id && V.type === 'out', v = Number(V.amt || 0);
  saveTxBeforeRound();
  const p = P(), g = D.goals.find((x) => x.id === p.roundGoal);
  if (!fresh || V.screen !== 'home' || !p.round || !g) return;
  const extra = Math.min(Math.ceil(v / p.round) * p.round - v, g.need - g.have, total() - reserved());
  if (extra > 0) { g.have += extra; save(); toast(`+${num(extra)} → ${g.name}`); }
};

/* ---------- split a salary between pockets and goals ---------- */
SCREENS.salary = () => {
  const src = D.pockets[0];
  const rows = [...D.pockets.slice(1).map((x) => ['p' + x.id, x.name]), ...D.goals.filter((g) => g.have < g.need).map((g) => ['g' + g.id, g.name])];
  return ['Split my salary', `<div class="card"><span class="muted">Share of each, in percent. The rest stays in ${esc(src.name)}.</span>
    ${rows.map(([k, name]) => `<label class="row"><b class="grow">${esc(name)}</b><input id="sp_${k}" style="width:90px" inputmode="numeric" placeholder="0%" value="${esc(V['sp_' + k] ?? (P().split[k] || ''))}"></label>`).join('')}
    ${field('sal', 'Amount to split (DA)', true)}<button class="btn" data-a="splitSalary">Split</button></div>`];
};
ACTIONS.splitSalary = () => {
  const sum = amount('sal'), src = D.pockets[0];
  const rows = [...document.querySelectorAll('main input[id^=sp_]')].map((i) => [i.id.slice(3), Math.min(100, Number(i.value.replace(/\D/g, '')) || 0)]);
  if (rows.reduce((a, r) => a + r[1], 0) > 100) return toast('More than 100 percent');
  P().split = Object.fromEntries(rows); save();
  if (!sum) return toast('Shares saved');
  if (sum > src.v) return toast('Not enough cash in ' + src.name);
  rows.forEach(([k, pct]) => {
    const part = Math.floor(sum * pct / 100), id = +k.slice(1);
    if (!part) return;
    if (k[0] === 'p') change({ [src.id]: -part, [id]: part });
    else { const g = D.goals.find((x) => x.id === id); g.have += Math.max(0, Math.min(part, g.need - g.have, total() - reserved())); }
  });
  save(); clearFields('sal'); toast('Money moved');
};

/* ---------- banknotes and the hidden stash ---------- */
SCREENS.banknotes = () => {
  const p = pocket(+V.pid) || D.pockets[0];
  let left = p.v;
  return ['Banknotes', `${pocketChips('pid', p.id)}<span class="muted">The fewest notes and coins that make ${money(p.v)}.</span><div class="card">${NOTES.map((n) => {
    const c = Math.floor(left / n); left -= c * n;
    return c ? `<div class="row"><b>${num(n)}</b><b>× ${D.hide ? '•' : c}</b></div>` : '';
  }).join('')}</div>`];
};
SCREENS.stash = () => ['Hidden money', !D.pin ? '<div class="card"><span class="muted">Turn on a PIN first, so that only you can open this.</span><button class="btn" data-a="go" data-v="security">Security</button></div>'
  : !V.open ? `<div class="card">${field('spin', 'PIN', true)}<button class="btn" data-a="openStash">Open</button>${bioSupported() ? '<button class="ghost" data-a="bioStash">Use fingerprint</button>' : ''}</div>`
  : `<div class="purple">Not part of your balance<div style="font-size:32px;font-weight:800">${num(P().stash)}</div></div><div class="card">${field('hv', 'Amount (DA)', true)}<div class="two"><button class="btn" data-a="hideCash">Hide from wallet</button><button class="ghost" data-a="takeCash">Take back</button></div></div>`];
ACTIONS.openStash = () => { if (val('spin') !== D.pin) return toast('Wrong PIN'); V.open = true; V.spin = ''; };
ACTIONS.bioStash = () => { V.asking = true; Android.bioPrompt(); };
const bioBefore = window.bioResult;
window.bioResult = () => { if (!locked && V.screen === 'stash' && V.asking) { V.open = true; V.asking = false; render(); } else bioBefore(); };
ACTIONS.hideCash = () => { const v = amount('hv'); if (v && change({ [D.pockets[0].id]: -v })) { P().stash += v; addTx('Hidden money', 'Adjustment', -v, D.pockets[0].id); save(); clearFields('hv'); } };
ACTIONS.takeCash = () => { const v = Math.min(amount('hv'), P().stash); if (v && change({ [D.pockets[0].id]: v })) { P().stash -= v; addTx('Hidden money', 'Adjustment', v, D.pockets[0].id); save(); clearFields('hv'); } };

/* ---------- calendar, smart notes, monthly wrapped, questions ---------- */
SCREENS.calendar = () => {
  const off = +V.off || 0, base = new Date(), first = new Date(base.getFullYear(), base.getMonth() - off, 1);
  const count = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate(), by = {};
  D.txs.filter(spentOn).forEach((t) => (by[isoDay(t.at)] = (by[isoDay(t.at)] || 0) - t.v));
  const keys = Array.from({ length: count }, (_, i) => isoDay(new Date(first.getFullYear(), first.getMonth(), i + 1, 12).getTime()));
  const max = Math.max(1, ...keys.map((k) => by[k] || 0)), sel = keys.includes(V.sel) ? V.sel : '';
  return ['Calendar', `<div class="row"><button class="ghost" data-a="month" data-v="1">‹</button><b>${monthName(first.getTime())}</b><button class="ghost" data-a="month" data-v="-1">›</button></div>
    <div class="cal">${['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'].map((d) => `<small class="muted">${d}</small>`).join('')}${'<span></span>'.repeat(first.getDay())}${keys.map((k, i) => `<button class="${k === sel ? 'on' : ''}" data-a="opt" data-k="sel" data-v="${k}" style="${by[k] ? `background:color-mix(in srgb,var(--acc) ${25 + by[k] / max * 75}%,transparent)` : ''}">${i + 1}</button>`).join('')}</div>
    ${sel ? `<div class="card"><div class="row"><b>${sel}</b><b>${money(by[sel] || 0)}</b></div>${D.txs.filter((t) => isoDay(t.at) === sel).map(txRow).join('') || '<span class="muted">No activity yet.</span>'}</div>` : '<span class="muted">Tap a day.</span>'}`];
};
ACTIONS.month = (v) => { V.off = Math.max(0, (+V.off || 0) + Number(v)); };
const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
function facts(off) {
  const mine = D.txs.filter((t) => inMonth(t, off)), out = mine.filter(spentOn), by = {}, week = [0, 0, 0, 0, 0, 0, 0];
  out.forEach((t) => { by[t.cat] = (by[t.cat] || 0) - t.v; week[new Date(t.at).getDay()] -= t.v; });
  return { income: monthSum(off, 1), out: monthSum(off, -1), count: out.length, top: Object.entries(by).sort((a, b) => b[1] - a[1])[0],
    big: [...out].sort((a, b) => a.v - b.v)[0], day: Math.max(...week) ? week.indexOf(Math.max(...week)) : -1 };
}
SCREENS.wrapped = () => {
  const f = facts(0), prev = facts(1), tile = (color, label, value) => `<div class="wrap-card" style="background:${color}"><span>${label}</span><b>${value}</b></div>`;
  return ['Month in review', `${tile('#6A3DF0', 'You spent', money(f.out))}${tile('#0D8A7B', 'You received', money(f.income))}
    ${f.top ? tile('#C93577', 'Most went to', `${esc(f.top[0])} · ${money(f.top[1])}`) : ''}${f.big ? tile('#D9601A', 'Biggest expense', `${esc(f.big.title)} · ${money(-f.big.v)}`) : ''}
    ${f.day >= 0 ? tile('#2563EB', 'Your heaviest spending day', DAYS[f.day]) : ''}${tile('#3B1D78', 'Days without spending', noSpend().month)}
    ${prev.out ? tile('#444050', 'Compared with last month', `${f.out > prev.out ? '▲' : '▼'} ${Math.round(Math.abs(f.out - prev.out) / prev.out * 100)}%`) : ''}
    <button class="btn" data-a="shareWrapped">Share</button>`];
};
ACTIONS.shareWrapped = () => { const text = [...document.querySelectorAll('.wrap-card')].map((c) => `${c.children[0].textContent}: ${c.children[1].textContent}`).join('\n'); if (window.Android && Android.share) Android.share('Kesh\n' + text); };

const WORDS = [['Food', /قهوة|أكل|اكل|فطور|غداء|عشاء|خبز|مطعم|coffee|food|lunch|dinner/i], ['Transport', /تاكسي|طاكسي|حافلة|ترام|ميترو|بنزين|taxi|bus|fuel|transport/i],
  ['Bills', /فاتورة|كهرباء|انترنت|إنترنت|هاتف|فليكسي|bill|internet|electricity/i], ['Shopping', /ملابس|تسوق|حذاء|shopping|clothes|shoes/i], ['Fun', /سينما|لعبة|ترفيه|cinema|game|fun/i],
  ['Salary', /راتب|أجرة|salary/i], ['Gift', /هدية|gift/i]];
const INCOME = /راتب|دخل|استلمت|وصلني|قبضت|salary|income|received|got paid/i;
SCREENS.ask = () => ['Ask Kesh', `<div class="card"><input id="q" maxlength="100" aria-label="How much did I spend on coffee this month?" placeholder="How much did I spend on coffee this month?" value="${esc(V.q ?? '')}"><div class="two"><button class="btn" data-a="askNow">Ask</button><button class="ghost" data-a="listen" data-v="ask">Speak</button></div></div>
  ${V.answer ? `<div class="purple">${esc(V.period)}<div style="font-size:32px;font-weight:800">${money(V.answer[0])}</div>${V.answer[1]} transactions</div>` : ''}`];
function answer(q) {
  const text = q.toLowerCase(), income = INCOME.test(text) && !/صرفت|spen[dt]/i.test(text);
  let off = null, period = 'All time', from = 0;
  if (/last month|الشهر الماضي|الشهر الفائت/.test(text)) { off = 1; period = 'Last month'; }
  else if (/month|الشهر|شهر/.test(text)) { off = 0; period = 'This month'; }
  else if (/week|الأسبوع|الاسبوع|أسبوع/.test(text)) { from = Date.now() - 7 * 864e5; period = 'Last 7 days'; }
  else if (/today|اليوم/.test(text)) { from = today0(); period = 'Today'; }
  const cat = (WORDS.find(([, re]) => re.test(text)) || [])[0] || [...CATS.out, ...CATS.in].find((c) => text.includes(c.toLowerCase()));
  const word = (text.match(/(?:on|على|في)\s+(?!the\b|this\b|last\b)(\S+)/) || [])[1];
  const term = word && !/شهر|أسبوع|اسبوع|month|week/.test(word) ? word.replace(/^ال/, '').replace(/[?؟]/g, '') : '';
  let list = D.txs.filter((t) => real(t) && (income ? t.v > 0 : t.v < 0) && t.at >= from && (off === null || inMonth(t, off)));
  const named = term ? list.filter((t) => `${t.title} ${t.note || ''}`.toLowerCase().includes(term)) : [];
  if (named.length) list = named; else if (cat) list = list.filter((t) => t.cat === cat); else if (term) list = [];
  return { period, answer: [list.reduce((a, t) => a + Math.abs(t.v), 0), list.length] };
}
ACTIONS.askNow = () => { const q = val('q').trim(); if (q) Object.assign(V, answer(q)); };

/* ---------- voice entry ---------- */
ACTIONS.listen = (v) => {
  if (!window.Android || !Android.listen) return toast('Voice entry needs the updated app');
  V.voice = v || 'tx';
  Android.listen({ ar: 'ar-DZ', fr: 'fr-FR', es: 'es-ES', de: 'de-DE', it: 'it-IT', tr: 'tr-TR' }[LANG] || 'en-US');
};
const NUMBERS = {};
[['واحد', 1], ['وحدة', 1], ['زوج', 2], ['اثنين', 2], ['ثلاثة', 3], ['ثلاث', 3], ['تلاتة', 3], ['أربعة', 4], ['اربعة', 4], ['أربع', 4], ['ربعة', 4], ['خمسة', 5], ['خمس', 5], ['ستة', 6], ['ست', 6], ['سبعة', 7], ['سبع', 7], ['ثمانية', 8], ['ثمان', 8], ['تمنية', 8], ['تسعة', 9], ['تسع', 9], ['عشرة', 10], ['عشر', 10],
  ['عشرين', 20], ['ثلاثين', 30], ['تلاتين', 30], ['أربعين', 40], ['اربعين', 40], ['ربعين', 40], ['خمسين', 50], ['ستين', 60], ['سبعين', 70], ['ثمانين', 80], ['تمانين', 80], ['تسعين', 90],
  ['ميتين', 200], ['مئتين', 200], ['مائتين', 200], ['ثلاثمئة', 300], ['ثلاثمية', 300], ['تلتمية', 300], ['أربعمئة', 400], ['ربعمية', 400], ['خمسمئة', 500], ['خمسمية', 500], ['خمسمائة', 500], ['ستمئة', 600], ['ستمية', 600], ['سبعمئة', 700], ['سبعمية', 700], ['ثمانمئة', 800], ['تمنمية', 800], ['تسعمئة', 900], ['تسعمية', 900],
  ['one', 1], ['two', 2], ['three', 3], ['four', 4], ['five', 5], ['six', 6], ['seven', 7], ['eight', 8], ['nine', 9], ['ten', 10], ['eleven', 11], ['twelve', 12], ['fifteen', 15], ['twenty', 20], ['thirty', 30], ['forty', 40], ['fifty', 50], ['sixty', 60], ['seventy', 70], ['eighty', 80], ['ninety', 90]].forEach(([w, n]) => (NUMBERS[w] = n));
const numberWord = (w) => (/^\d+$/.test(w) ? ['add', +w] : /^(مية|ميه|مئة|مائة|hundred)$/.test(w) ? ['hundred', 100] : /^(ألف|الف|آلاف|الاف|thousand|k)$/i.test(w) ? ['thousand', 1000]
  : /^(ألفين|الفين)$/.test(w) ? ['add', 2000] : NUMBERS[w.toLowerCase()] ? ['add', NUMBERS[w.toLowerCase()]] : null);
// Reads each run of number words as one amount and keeps the largest; the other words are the note.
function spoken(text) {
  const words = text.replace(/(\d)(k|ألف|الف)\b/gi, '$1 $2').split(/\s+/).filter(Boolean);
  const runs = [];
  let run = null;
  words.forEach((w, i) => {
    const bare = numberWord(w) ? w : w.replace(/^[وب]/, ''), n = numberWord(bare);
    if (!n) { if (run && w !== 'و' && w.toLowerCase() !== 'and') run = null; return; }
    if (!run) runs.push((run = { total: 0, cur: 0, at: [] }));
    run.at.push(i);
    if (n[0] === 'add') run.cur += n[1];
    else if (n[0] === 'hundred') run.cur = (run.cur || 1) * 100;
    else { run.total += (run.cur || 1) * 1000; run.cur = 0; }
  });
  const best = runs.sort((x, y) => y.total + y.cur - x.total - x.cur)[0];
  return { v: best ? best.total + best.cur : 0, rest: words.filter((w, i) => !best || !best.at.includes(i)).join(' ') };
}
function heard(said) {
  const text = String(said).replace(/[٠-٩]/g, (d) => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/(\d)[,\s](?=\d{3}\b)/g, '$1');
  const { v, rest } = spoken(text);
  const note = rest.replace(/\b(DA|dinars?)\b|دينار|دج/gi, '').replace(/\s+/g, ' ').trim().slice(0, 80);
  const type = INCOME.test(text) || /هدية من|gift from/i.test(text) ? 'in' : 'out';
  const past = D.txs.find((t) => (t.v > 0 ? 'in' : 'out') === type && note && (t.note === note || t.title === note));
  const cat = past ? past.cat : (WORDS.find(([c, re]) => CATS[type].includes(c) && re.test(text)) || [])[0] || (type === 'in' ? 'Salary' : 'Other');
  return { v, note, type, cat };
}
window.voiceResult = (said) => {
  if (locked || !said) return;
  if (V.voice === 'ask') { V.q = said; Object.assign(V, answer(said)); render(); return; }
  const h = heard(said);
  if (!h.v) return toast('I did not hear an amount');
  V = { screen: 'tx', type: h.type, cat: h.cat, pid: D.pockets[0].id, amt: String(h.v).slice(0, 10), note: h.note, step: 2 };
  render();
};

/* ---------- suggest the category you used before for this amount ---------- */
const toDetailsBefore = ACTIONS.toDetails;
ACTIONS.toDetails = () => {
  if (!V.id && Number(V.amt)) {
    const v = Number(V.amt) * (V.type === 'in' ? 1 : -1), same = D.txs.filter((t) => t.v === v && real(t));
    const count = {};
    same.forEach((t) => (count[t.cat] = (count[t.cat] || 0) + 1));
    const best = Object.entries(count).sort((a, b) => b[1] - a[1])[0];
    if (best && CATS[V.type].includes(best[0])) V.cat = best[0];
  }
  toDetailsBefore();
};

/* ---------- home: repeat, frequent purchases, alerts ---------- */
function frequent() {
  const seen = {};
  D.txs.filter((t) => spentOn(t) && t.at > Date.now() - 60 * 864e5).forEach((t) => { const k = `${t.note || t.title}|${t.v}`; (seen[k] = seen[k] || [t, 0])[1]++; });
  return Object.values(seen).filter(([, n]) => n >= 3).sort((a, b) => b[1] - a[1]).slice(0, 4).map(([t]) => t);
}
ACTIONS.again = (v) => { const t = D.txs.find((x) => x.id === +v); if (book(t.title, t.cat, t.v, (pocket(t.pid) || D.pockets[0]).id, t.note)) toast(`${t.note || t.title}: ${num(t.v)}`); };
const reached = () => FX.filter((c) => P().target[c] && rateOf(c) >= P().target[c]);
const homeBeforePlus = SCREENS.home;
SCREENS.home = () => {
  const [t, body] = homeBeforePlus();
  const last = D.txs.find((x) => real(x) && x.v < 0);
  const chipsRow = [last ? `<button data-a="again" data-v="${last.id}">↻ ${esc(last.note || last.title)} ${money(-last.v)}</button>` : '',
    ...frequent().filter((x) => !last || x.id !== last.id).map((x) => `<button data-a="again" data-v="${x.id}">${esc(x.note || x.title)} ${money(-x.v)}</button>`)].join('');
  const card = (screen, text) => `<button class="row card goal alert" data-a="go" data-v="${screen}"><b class="grow">${text}</b><b>›</b></button>`;
  const check = P().evening && new Date().getHours() >= 20 && P().checked !== today() ? `<div class="card"><b>Is there ${money(D.pockets[0].v)} in your wallet?</b><div class="two"><button class="btn" data-a="checkedYes">Yes</button><button class="ghost" data-a="go" data-v="count">No, count it</button></div></div>` : '';
  const extra = check + reached().map((c) => card('eurin', `${c} reached ${num(rateOf(c))}`)).join('') + (chipsRow ? `<div class="chips often">${chipsRow}</div>` : '');
  return [t, body.replace(/(<div class="actions">[\s\S]*?<\/div>)/, (m) => m + extra)];
};
ACTIONS.checkedYes = () => { P().checked = today(); save(); toast('Good'); };

/* ---------- a friendly reminder for someone who owes you ---------- */
const debtsBeforePlus = SCREENS.debts;
SCREENS.debts = () => {
  const [t, body] = debtsBeforePlus(), owe = D.debts.filter((d) => d.v > 0);
  return [t, body + (owe.length ? `<span class="section">SEND A REMINDER</span><div class="group">${owe.map((d) => `<button class="item" data-a="nudge" data-v="${d.id}"><b class="grow">${esc(d.who)}</b><span>${money(d.v)}</span><b>›</b></button>`).join('')}</div>` : '')];
};
ACTIONS.nudge = (v) => {
  const d = D.debts.find((x) => x.id === +v);
  const text = LANG === 'ar' ? `مرحباً ${d.who}، تذكير لطيف بمبلغ ${d.v} دج من يوم ${isoDay(d.at)}. شكراً!` : `Hi ${d.who}, a friendly reminder about the ${d.v} DA from ${isoDay(d.at)}. Thank you!`;
  if (window.Android && Android.share) Android.share(text);
};

/* ---------- your own icon and colour for each pocket ---------- */
const POCKET_ICONS = ['wallet', 'house', 'cash', 'gift', 'plane', 'car', 'phone', 'laptop', 'heart', 'shield', 'cap', 'game'];
const COLORS = ['#6A3DF0', '#2563EB', '#0D8A7B', '#D9601A', '#C93577', '#B91C1C'];
const pocketBefore = SCREENS.pocket;
SCREENS.pocket = () => {
  const [t, body] = pocketBefore(), p = pocket(V.pid), look = P().looks[p.id] || {};
  return [t, `${body}<div class="card"><b>Look</b>${field('rename', 'New name')}<button class="ghost" data-a="rename">Rename</button>
    <div class="icons">${POCKET_ICONS.map((i) => `<button class="${look.icon === i ? 'on' : ''}" aria-label="${i}" data-a="look" data-v="icon:${i}">${svg(i)}</button>`).join('')}</div>
    <div class="swatches">${COLORS.map((c) => `<button aria-label="${c}" class="${look.color === c ? 'on' : ''}" style="background:${c}" data-a="look" data-v="color:${c}"></button>`).join('')}</div></div>`];
};
ACTIONS.look = (v) => { const [k, value] = v.split(':'); P().looks[V.pid] = { ...P().looks[V.pid], [k]: value }; save(); };
ACTIONS.rename = () => { const name = val('rename').trim(); if (!name) return toast('Enter a name'); if (D.pockets.some((p) => p.name.toLowerCase() === name.toLowerCase())) return toast('That name is taken'); pocket(V.pid).name = name; save(); clearFields('rename'); };

/* ---------- settings: shake, open on the add screen, evening check ---------- */
const OPEN_ADD = 'kesh.openAdd', SHAKE = 'kesh.shake', SHAKE_HIDE = 'kesh.shakeHide';
const local = (k) => { try { return localStorage.getItem(k) || ''; } catch (e) { return ''; } };
const shakeLevel = () => Number(local(SHAKE)) || 0;
const setShake = (level) => { localStorage.setItem(SHAKE, String(level)); if (window.Android && Android.setShake) Android.setShake(level); };
SCREENS.shortcuts = () => ['Shortcuts', `<div class="group">${toggle('openAdd', 'Open on the add money screen', 'Every time Kesh is opened', !!local(OPEN_ADD))}
    ${toggle('shake', 'Shake to open Kesh', 'Two shakes from outside the app', shakeLevel() > 0)}${toggle('shakeHide', 'Shake to hide balances', 'While Kesh is open', !!local(SHAKE_HIDE))}
    ${toggle('evening', 'Evening check', 'At 9 pm, confirm the cash in your wallet', P().evening)}</div>
  ${shakeLevel() ? `<div class="card"><b>Shake strength</b>${pick('shk', [[1, 'Light'], [2, 'Medium'], [3, 'Strong']], shakeLevel())}<span class="muted">A small notification stays while this is on. It does not work while the screen is off or locked.</span>
    ${window.Android && Android.canReopen && !Android.canReopen() ? '<button class="btn" data-a="askReopen">Allow display over other apps</button>' : ''}</div>` : ''}
  <span class="muted">You can also add the Kesh tile to quick settings, or press and hold the Kesh icon.</span>`];
ACTIONS.openAdd = () => localStorage.setItem(OPEN_ADD, local(OPEN_ADD) ? '' : '1');
ACTIONS.shake = () => { if (!window.Android || !Android.setShake) return toast('This needs the updated app'); setShake(shakeLevel() ? 0 : 2); };
ACTIONS.shakeHide = () => localStorage.setItem(SHAKE_HIDE, local(SHAKE_HIDE) ? '' : '1');
ACTIONS.evening = () => { P().evening = !P().evening; save(); };
const optBeforeShake = ACTIONS.opt;
ACTIONS.opt = (v, el) => (el.dataset.k === 'shk' ? setShake(+v) : optBeforeShake(v, el));
let jolt = 0;
window.addEventListener('devicemotion', (e) => {
  const a = e.accelerationIncludingGravity;
  if (!a || !local(SHAKE_HIDE) || locked || !D.ready || Math.hypot(a.x, a.y, a.z) < 26) return;
  const now = Date.now();
  if (now - jolt > 200 && now - jolt < 900) { D.hide = !D.hide; save(); render(); jolt = now + 900; } else if (now - jolt >= 900) jolt = now;
});
const settingsBeforePlus = SCREENS.settings;
SCREENS.settings = () => { const [t, body] = settingsBeforePlus(); return [t, body.replace(item('notify', 'bill', 'Notifications and updates'), (m) => m + item('shortcuts', 'phone', 'Shortcuts and gestures'))]; };

/* ---------- tools, grouped ---------- */
const TOOLS = {
  'MONEY IN': [['eurin', 'Foreign income', 'plus'], ['jobs', 'Clients', 'user'], ['salary', 'Split my salary', 'swap'], ['currency', 'Currencies', 'wallet']],
  SPENDING: [['ask', 'Ask Kesh', 'eye'], ['calendar', 'Calendar', 'chart'], ['recurring', 'Bills and subscriptions', 'swap'], ['shop', 'Shopping list', 'cash'], ['wish', 'Want to buy', 'gift'], ['quick', 'Quick expenses', 'plus'], ['split', 'Split a bill', 'food'], ['budgets', 'Budgets', 'chart'], ['trip', 'Travel budget', 'plane']],
  SAVING: [['goals', 'Goals', 'target'], ['habits', 'Saving habits', 'heart'], ['circles', 'Savings circles', 'user'], ['stash', 'Hidden money', 'lock'], ['wrapped', 'Month in review', 'gift']],
  MORE: [['count', 'Cash counter', 'cash'], ['banknotes', 'Banknotes', 'cash'], ['worth', 'Net worth', 'shield'], ['warranty', 'Warranties', 'shield'], ['events', 'Occasions', 'gift'], ['calc', 'Calculators', 'bill'], ['cats', 'My categories', 'dots'], ['export', 'Export to Excel (CSV)', 'out']]
};
const FAV = 'kesh.fav';
const favourites = () => { try { const f = JSON.parse(local(FAV)); return Array.isArray(f) ? f : []; } catch (e) { return []; } };
SCREENS.tools = () => {
  const fav = favourites(), all = Object.values(TOOLS).flat();
  const tile = ([s, l, i]) => (V.editFav ? `<button class="tile ${fav.includes(s) ? 'fav' : ''}" data-a="fav" data-v="${s}"><span class="ic">${svg(i)}</span><b>${fav.includes(s) ? '★ ' : ''}${l}</b></button>` : link3(s, l, i));
  const group = (title, tiles) => `<span class="section">${title}</span><div class="tiles">${tiles.map(tile).join('')}</div>`;
  const chosen = all.filter(([s]) => fav.includes(s));
  return ['Tools', `<button class="ghost" data-a="editFav">${V.editFav ? 'Done' : 'Choose favourites'}</button>${V.editFav ? '<span class="muted">Tap the tools you use most.</span>' : chosen.length ? group('FAVOURITES', chosen) : ''}
    ${Object.entries(TOOLS).map(([title, tiles]) => group(title, tiles)).join('')}
    <button class="ghost" data-a="printReport">Monthly report (PDF)</button>`];
};
ACTIONS.editFav = () => { V.editFav = !V.editFav; };
ACTIONS.fav = (s) => { const f = favourites(); localStorage.setItem(FAV, JSON.stringify(f.includes(s) ? f.filter((x) => x !== s) : [...f, s])); };

/* ---------- reminders ---------- */
const remindersBefore = reminders;
reminders = () => {
  const list = remindersBefore();
  if (!D.ready || !D.remind) return list;
  const p = P(), secret = D.hide || D.pin, at = (t, h) => new Date(t).setHours(h, 0, 0, 0);
  const add = (key, t, title, text) => list.push({ key, at: t, title: tr(title), text: tr(text) });
  const friday = Date.now() + ((5 - new Date().getDay() + 7) % 7) * 864e5;
  const spent = D.txs.filter((t) => spentOn(t) && t.at > Date.now() - 7 * 864e5).reduce((a, t) => a - t.v, 0);
  const before = D.txs.filter((t) => spentOn(t) && t.at <= Date.now() - 7 * 864e5 && t.at > Date.now() - 14 * 864e5).reduce((a, t) => a - t.v, 0);
  add('week-' + isoDay(friday), at(friday, 20), 'Your week in Kesh', secret ? 'Tap to see your week' : `${num(spent)} · ${LANG === 'ar' ? 'الأسبوع السابق' : 'week before'} ${num(before)}`);
  if (p.evening) [0, 1, 2].forEach((i) => { const t = Date.now() + i * 864e5; if (p.checked !== isoDay(t)) add('check-' + isoDay(t), at(t, 21), 'Evening check', 'Is your wallet balance right?'); });
  p.subs.filter((s) => s.trial).forEach((s) => add(`trial${s.id}-${s.trial}`, at(fromIso(s.trial) - 864e5, 10), s.name, 'The free trial ends tomorrow'));
  p.warranty.forEach((w) => add(`war${w.id}-${w.until}`, at(fromIso(w.until) - 7 * 864e5, 10), w.name, 'The warranty ends in a week'));
  p.events.forEach((e) => add(`event${e.id}-${e.date}`, at(fromIso(e.date) - 3 * 864e5, 10), e.name, 'In 3 days'));
  p.wish.forEach((w) => add('wish' + w.id, at(w.at + 3 * 864e5, 18), w.name, 'Do you still want it?'));
  reached().forEach((c) => add(`rate-${c}-${p.target[c]}`, at(Date.now(), new Date().getHours()), c, `Reached ${rateOf(c)} DA`));
  return list;
};

/* ---------- navigation, header microphone, pocket looks ---------- */
const PLUS_PARENT = { eurin: 'tools', jobs: 'tools', subs: 'tools', warranty: 'tools', events: 'tools', shop: 'tools', wish: 'tools', trip: 'tools', habits: 'tools', salary: 'tools', banknotes: 'tools', stash: 'tools', calendar: 'tools', wrapped: 'tools', ask: 'tools', shortcuts: 'settings' };
const backBeforePlus = window.goBack;
window.goBack = () => {
  if (!locked && !party && !stage && PLUS_PARENT[V.screen]) { go(PLUS_PARENT[V.screen]); return true; }
  return backBeforePlus();
};
const renderBeforePlus = render;
render = () => {
  // Today's rate is remembered for the history chart.
  if (D.ready && !locked) FX.forEach((c) => {
    const r = rateOf(c), p = P(), newest = p.rateLog.find((x) => x.cur === c);
    if (r && (!newest || newest.r !== r)) { p.rateLog = [{ id: 0, day: today(), cur: c, r }, ...p.rateLog.filter((x) => x.cur !== c || x.day !== today())].slice(0, 200); save(); }
  });
  renderBeforePlus();
  if (locked) return;
  if (V.screen === 'tx' && V.step !== 2) document.querySelector('header').insertAdjacentHTML('beforeend', `<span class="sp"></span><button class="ib" aria-label="Speak" data-a="listen" data-v="tx"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3a3 3 0 0 0-3 3v5a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3zM5 11a7 7 0 0 0 14 0M12 18v3"/></svg></button>`);
  document.querySelectorAll('.pockets button[data-a=open]').forEach((b) => {
    const look = P().looks[b.dataset.v], badge = b.querySelector('.badge');
    if (!look || !badge) return;
    if (POCKET_ICONS.includes(look.icon)) badge.innerHTML = svg(look.icon);
    if (COLORS.includes(look.color)) { badge.style.background = look.color; badge.style.color = '#fff'; }
  });
};

/* ---------- opening straight on the add screen ---------- */
let wasAway = false;
const lockBefore = window.lockApp;
window.lockApp = () => { wasAway = true; lockBefore(); };
const resumeBeforePlus = window.resumeApp;
window.resumeApp = () => {
  resumeBeforePlus();
  if (wasAway && local(OPEN_ADD) && !shortcut && D.ready && V.screen === 'home') shortcut = 'add';
  wasAway = false;
  if (shortcut) render();
};
if (local(OPEN_ADD) && !shortcut && D.ready) shortcut = 'add';
if (shakeLevel()) setShake(shakeLevel());

[['Foreign income', 'دخل العملات'], ['Clients', 'الزبائن'], ['Foreign subscriptions', 'اشتراكات بالعملة'], ['Warranties', 'الضمانات'], ['Occasions', 'المناسبات'], ['Shopping list', 'قائمة التسوق'],
  ['Want to buy', 'أريد شراءه'], ['Travel budget', 'ميزانية السفر'], ['Saving habits', 'عادات الادخار'], ['Split my salary', 'توزيع الراتب'], ['Banknotes', 'فئات الأوراق'], ['Hidden money', 'المال المخبأ'],
  ['Calendar', 'التقويم'], ['Month in review', 'حصاد الشهر'], ['Ask Kesh', 'اسأل Kesh'], ['Shortcuts and gestures', 'الاختصارات والإيماءات'], ['Shortcuts', 'الاختصارات'], ['In dinars', 'بالدينار'], ['In foreign currency', 'بالعملة الأجنبية'], ['Choose favourites', 'اختيار المفضلة'], ['Done', 'تم'], ['Tap the tools you use most.', 'اضغط على الأدوات الأكثر استعمالاً.'], ['FAVOURITES', 'المفضلة'], ['No rate yet for this currency', 'لا يوجد سعر لهذه العملة بعد'], ['Su', 'أحد'], ['Mo', 'اثن'], ['Tu', 'ثلا'], ['We', 'أرب'], ['Th', 'خمي'], ['Fr', 'جمع'], ['Sa', 'سبت'], ['MONEY IN', 'الدخل'], ['SPENDING', 'المصاريف'], ['SAVING', 'الادخار'], ['MORE', 'المزيد'],
  ['This month', 'هذا الشهر'], ['Gain or loss today', 'الربح أو الخسارة اليوم'], ['I received', 'استلمت'], ['Amount', 'المبلغ'], ['Your rate (DA), or leave empty', 'سعرك (دج) أو اتركه فارغاً'], ['From whom (optional)', 'ممن (اختياري)'],
  ['Add to my cash', 'أضف إلى مالي'], ['Rate history', 'تاريخ السعر'], ['Set alert', 'اضبط التنبيه'], ['Tell me when the rate reaches', 'نبهني عندما يصل السعر إلى'], ['The chart appears after the rate changes.', 'يظهر الرسم بعد تغير السعر.'], ['Added', 'تمت الإضافة'],
  ['Received', 'استلمت المبلغ'], ['New unpaid work', 'عمل لم يدفع بعد'], ['Client', 'الزبون'], ['No one owes you for work.', 'لا أحد مدين لك بعمل.'], ['Add', 'إضافة'], ['Every month', 'كل شهر'], ['Paid now', 'دفعت الآن'], ['New subscription', 'اشتراك جديد'], ['Name', 'الاسم'], ['Price', 'السعر'], ['Price (DA)', 'السعر (دج)'],
  ['Day of the month', 'يوم الشهر'], ['Free trial ends (optional)', 'نهاية التجربة المجانية (اختياري)'], ['New warranty', 'ضمان جديد'], ['What you bought', 'ماذا اشتريت'], ['Warranty ends', 'نهاية الضمان'], ['See receipt', 'عرض الوصل'], ['Photo added', 'أضيفت الصورة'], ['Ended', 'انتهى'],
  ['New occasion', 'مناسبة جديدة'], ['Birthday, gift...', 'عيد ميلاد، هدية...'], ['Date', 'التاريخ'], ['Budget (DA)', 'الميزانية (دج)'], ['List total', 'مجموع القائمة'], ['In the basket', 'في السلة'], ['Record the ticked items', 'سجل المشتريات المؤشرة'], ['Item', 'الغرض'], ['Add item', 'أضف غرضاً'], ['Tick what you bought', 'أشر على ما اشتريته'],
  ['What if I buy it?', 'ماذا لو اشتريته؟'], ['Show', 'اعرض'], ['End of month without it', 'آخر الشهر دونه'], ['With it', 'معه'], ['Hours of work', 'ساعات العمل'], ['What you earn per hour (DA)', 'أجرك في الساعة (دج)'], ['Save', 'حفظ'], ['Do you still want it?', 'هل ما زلت تريده؟'], ['Wait 3 days before buying', 'انتظر 3 أيام قبل الشراء'], ['Bought it', 'اشتريته'], ['Add a wish', 'أضف رغبة'],
  ['Trip name', 'اسم الرحلة'], ['Start', 'ابدأ'], ['What for', 'على ماذا'], ['Add trip expense', 'أضف مصروف رحلة'], ['End this trip', 'إنهاء الرحلة'], ['Days in a row without spending', 'أيام متتالية بلا صرف'], ['Such days this month', 'أيام بلا صرف هذا الشهر'], ['52-week challenge', 'تحدي 52 أسبوعاً'], ['First week amount (DA)', 'مبلغ الأسبوع الأول (دج)'], ['Round up spending', 'تقريب المصاريف'], ['The difference goes to a goal.', 'يذهب الفرق إلى هدف.'], ['Off', 'متوقف'],
  ['Amount to split (DA)', 'المبلغ المراد توزيعه (دج)'], ['Split', 'وزع'], ['Shares saved', 'حفظت النسب'], ['More than 100 percent', 'أكثر من 100 بالمئة'], ['Turn on a PIN first, so that only you can open this.', 'فعّل رمز القفل أولاً حتى لا يفتحه غيرك.'], ['Open', 'افتح'], ['Use fingerprint', 'استعمل البصمة'], ['Not part of your balance', 'خارج رصيدك'], ['Hide from wallet', 'أخفِ من المحفظة'], ['Take back', 'استرجع'],
  ['Tap a day.', 'اضغط على يوم.'], ['You spent', 'صرفت'], ['You received', 'استلمت'], ['Most went to', 'أكثره ذهب إلى'], ['Biggest expense', 'أكبر مصروف'], ['Your heaviest spending day', 'أكثر يوم تصرف فيه'], ['Days without spending', 'أيام بلا صرف'], ['Compared with last month', 'مقارنة بالشهر الماضي'], ['Share', 'مشاركة'],
  ['How much did I spend on coffee this month?', 'كم صرفت على القهوة هذا الشهر؟'], ['Ask', 'اسأل'], ['Speak', 'تحدث'], ['All time', 'كل الوقت'], ['Last month', 'الشهر الماضي'], ['Last 7 days', 'آخر 7 أيام'], ['I did not hear an amount', 'لم أسمع مبلغاً'], ['Voice entry needs the updated app', 'الإدخال الصوتي يحتاج التطبيق المحدّث'],
  ['Yes', 'نعم'], ['No, count it', 'لا، سأعدّه'], ['Good', 'ممتاز'], ['SEND A REMINDER', 'إرسال تذكير'], ['Look', 'الشكل'], ['New name', 'اسم جديد'], ['Rename', 'تغيير الاسم'],
  ['Open on the add money screen', 'الفتح على شاشة الإضافة'], ['Every time Kesh is opened', 'كلما فتحت Kesh'], ['Shake to open Kesh', 'هز الهاتف لفتح Kesh'], ['Two shakes from outside the app', 'هزتان من خارج التطبيق'], ['Shake to hide balances', 'هز لإخفاء الأرصدة'], ['While Kesh is open', 'أثناء فتح Kesh'], ['Evening check', 'مطابقة المساء'], ['At 9 pm, confirm the cash in your wallet', 'الساعة 9 مساءً تأكد من محفظتك'],
  ['Shake strength', 'قوة الهزة'], ['Light', 'خفيفة'], ['Medium', 'متوسطة'], ['Strong', 'قوية'], ['Allow display over other apps', 'اسمح بالظهور فوق التطبيقات'], ['This needs the updated app', 'هذا يحتاج التطبيق المحدّث'],
  ['A small notification stays while this is on. It does not work while the screen is off or locked.', 'يبقى إشعار صغير ما دام مفعلاً. لا يعمل والشاشة مطفأة أو مقفلة.'], ['You can also add the Kesh tile to quick settings, or press and hold the Kesh icon.', 'يمكنك أيضاً إضافة زر Kesh إلى الإعدادات السريعة، أو الضغط المطول على أيقونته.']
].forEach(([en, ar]) => L(en, ar));
render();

[['username', 'اسم المستخدم'], ['Saved:', 'المدخر:'], ['Sunday', 'الأحد'], ['Monday', 'الاثنين'], ['Tuesday', 'الثلاثاء'], ['Wednesday', 'الأربعاء'], ['Thursday', 'الخميس'], ['Friday', 'الجمعة'], ['Saturday', 'السبت']].forEach(([en, ar]) => L(en, ar));
PATTERNS.unshift([/^Rate: (.+)$/, 'السعر: $1'], [/^Waiting since (.+)$/, 'ينتظر منذ $1'], [/^Week 1 saves (.+), week 2 twice that, and so on\.$/, 'الأسبوع الأول تدخر $1، والثاني ضعفه، وهكذا.'],
  [/^Share of each, in percent\. The rest stays in (.+)\.$/, (m) => `حصة كل واحد بالمئة. الباقي يبقى في ${m[1] === 'Wallet' ? 'المحفظة' : m[1]}.`], [/^The fewest notes and coins that make (.+)\.$/, 'أقل عدد من الأوراق والقطع يساوي $1.']);
render();
