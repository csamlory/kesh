/* ---------- the moon home: circles only ---------- */
const spentDay = (t) => -D.txs.filter((x) => x.v < 0 && x.cat !== 'Debt' && x.cat !== 'Adjustment' && isoDay(x.at) === isoDay(t)).reduce((a, x) => a + x.v, 0);
// What today allowed when it started, and how much of it is still unspent.
function todayMoon() {
  const spent = spentDay(Date.now()), now = new Date(), end = new Date(now.getFullYear(), now.getMonth() + 1, 1).getTime();
  const bills = -D.recur.filter((r) => r.v < 0 && r.next < end).reduce((a, r) => a + r.v, 0);
  const days = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate() - now.getDate() + 1;
  const start = Math.max(0, Math.floor((total() - reserved() - bills + spent) / days));
  return { left: Math.max(0, start - spent), level: start ? Math.max(0, start - spent) / start : 0 };
}
const moonSvg = (level) => {
  const y = Math.round(248 - Math.max(.08, Math.min(.86, level)) * 236);
  const wave = (h) => `M0 ${y}q65 ${-h} 130 0t130 0t130 0t130 0V270H0Z`;
  return `<svg class="liq" viewBox="0 0 260 260" aria-hidden="true"><defs><clipPath id="moonclip"><circle cx="130" cy="130" r="118"/></clipPath>
    <linearGradient id="moonfill" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color:var(--acc2)"/><stop offset="1" style="stop-color:var(--acc)"/></linearGradient></defs>
    <circle class="ring" cx="130" cy="130" r="127"/><circle class="disc" cx="130" cy="130" r="118"/>
    <g clip-path="url(#moonclip)"><g class="rise"><path class="wave back" d="${wave(-26)}"/><path class="wave" d="${wave(22)}" fill="url(#moonfill)"/></g></g></svg>`;
};
// The last seven days orbit the top of the moon: the more spent, the bigger the dot.
const weekOrbit = () => {
  const days = [6, 5, 4, 3, 2, 1, 0].map((o) => { const d = new Date(); d.setDate(d.getDate() - o); return { d, v: spentDay(d.getTime()) }; });
  const max = Math.max(1, ...days.map((x) => x.v));
  const at = (r, deg) => [50 + r * Math.sin(deg * Math.PI / 180), 55 - r * Math.cos(deg * Math.PI / 180) * 340 / 300];
  return days.map((x, i) => {
    const deg = -69 + i * 23, size = x.v ? Math.round(11 + 13 * Math.sqrt(x.v / max)) : 7, [dx, dy] = at(42, deg), [lx, ly] = at(48, deg);
    return `<i class="wd${i === 6 ? ' now' : ''}" style="left:${dx.toFixed(1)}%;top:${dy.toFixed(1)}%;width:${size}px;height:${size}px"></i>
      <small class="wl" style="left:${lx.toFixed(1)}%;top:${ly.toFixed(1)}%">${x.d.toLocaleDateString(LANG === 'ar' ? 'ar-DZ' : LANG, { weekday: 'narrow' })}</small>`;
  }).join('');
};
const COLOURS = ['b0', 'b1', 'b2'];
const pond = () => `<div class="pond">${D.pockets.map((p, i) => {
  const look = P().looks[p.id] || {}, icon = POCKET_ICONS.includes(look.icon) ? look.icon : i === 0 ? 'wallet' : i === 1 ? 'house' : 'cash';
  const colour = COLORS.includes(look.color) ? ` style="background:${look.color};color:#fff"` : '';
  return `<button class="pk" data-a="open" data-v="${p.id}" data-pocket="${p.id}"><span class="pc ${COLOURS[i % 3]}"${colour}>${svg(icon)}</span><b>${money(p.v)}</b><small>${esc(p.name)}</small></button>`;
}).join('')}<button class="pk" data-a="go" data-v="newpocket" aria-label="New pocket"><span class="pc add">${svg('plus')}</span><small>New</small></button></div>`;
const moodOf = (level) => (level < .25 ? 'low' : level < .5 ? 'uneasy' : 'calm');

SCREENS.home = () => {
  orderCards();
  const view = CURRENCIES.includes(D.view) && rateOf(D.view) ? D.view : '';
  viewing = view;
  try {
    const moon = todayMoon(), daily = shows('safe'), shownTotal = view ? (total() / rateOf(view)).toLocaleString('en-US', { maximumFractionDigits: 2 }) : total().toLocaleString('en-US');
    const big = daily ? moon.left.toLocaleString('en-US') : shownTotal, unit = daily || !view ? 'DA' : SIGN[view];
    const goal = D.goals.filter((x) => x.have < x.need).sort((a, b) => b.have / b.need - a.have / a.need)[0];
    const asks = incoming().length, soon = isoDay(Date.now() + 3 * 864e5), due = D.debts.filter((d) => d.due && d.due <= soon).length;
    const alert = (screen, icon, text) => `<button class="row card goal alert" data-a="go" data-v="${screen}"><span class="ic">${svg(icon)}</span><b class="grow">${text}</b><b>›</b></button>`;
    const check = P().evening && new Date().getHours() >= 20 && P().checked !== today() ? `<div class="card"><b>Is there ${money(D.pockets[0].v)} in your wallet?</b><div class="two"><button class="btn" data-a="checkedYes">Yes</button><button class="ghost" data-a="go" data-v="count">No, count it</button></div></div>` : '';
    const last = D.txs.find((x) => real(x) && x.v < 0);
    const often = [last ? `<button data-a="again" data-v="${last.id}">↻ ${esc(last.note || last.title)} ${money(-last.v)}</button>` : '',
      ...frequent().filter((x) => !last || x.id !== last.id).map((x) => `<button data-a="again" data-v="${x.id}">${esc(x.note || x.title)} ${money(-x.v)}</button>`),
      ...(shows('quick') ? D.quick.map((q) => `<button data-a="useQuick" data-v="${q.id}">${esc(q.name)} ${money(q.v)}</button>`) : [])].join('');
    const pct = goal ? Math.floor(goal.have / goal.need * 100) : 0;
    const parts = {
      quick: shows('quick') ? `<button class="link" data-a="go" data-v="quick">${D.quick.length ? 'Edit quick expenses' : '+ Quick expense buttons'}</button>` : '',
      pockets: '',
      month: `<div class="two orbs"><div class="white">Income<br><b>${money(monthSum(0, 1))}</b></div><div class="purple">Spent<br><b>${money(monthSum(0, -1))}</b></div></div>`,
      goal: goal ? `<button class="row card goal" data-a="go" data-v="goals"><span class="ringlet" style="--p:${pct}"><span class="ic">${svg(goalIcon(goal))}</span></span><span class="grow"><b>${esc(goal.name)}</b><br><span class="muted">${num(goal.need - goal.have)} left</span></span><b>${pct}%</b></button>` : '',
      recent: `<div class="row"><span class="section">RECENT TRANSACTIONS</span><button class="link" data-a="go" data-v="history">See all</button></div><div class="recent">${D.txs.slice(0, 5).map(txRow).join('') || '<span class="muted">No activity yet.</span>'}</div>`
    };
    const order = Object.keys(CARDS).filter((k) => k !== 'safe' && k !== 'pockets' && shows(k));
    // What happened lately stays at the top of the sheet.
    order.sort((a, b) => (b === 'recent') - (a === 'recent'));
    const wallets = P().wallets.map((w) => `<button class="row card goal" data-a="go" data-v="fxpockets"><span class="grow"><b>${esc(w.name)}</b></span><b>${D.hide ? '•••••' : w.v.toLocaleString('en-US')} ${w.cur}</b></button>`).join('');
    return ['My cash account', `<div class="orbit">${weekOrbit()}<button class="moon ${daily ? moodOf(moon.level) : 'calm'}" data-a="go" data-v="stats" aria-label="Analytics">${moonSvg(daily ? moon.level : 1)}<span class="mid"><small>${daily ? 'Safe to spend today' : 'TOTAL BALANCE'}</small><span class="big">${D.hide ? '•••••' : big}</span><em>${unit}</em></span></button></div>
      <button class="totalpill" data-a="curList" aria-expanded="${!!V.curOpen}"><small>TOTAL BALANCE</small><b>${D.hide ? '•••••' : shownTotal}</b><span>${view ? SIGN[view] : 'DA'} ▾</span></button>
      ${view ? `<span class="muted" style="text-align:center">1 ${view} = ${rateOf(view)} DA · ${official() ? 'Official rate' : 'Parallel market'}</span>` : ''}
      ${shows('pockets') ? pond() : ''}
      <div class="sheet"><i class="grab"></i>
      ${asks ? alert('loans', 'swap', `${asks} loan request(s) for you`) : ''}${due ? alert('debts', 'user', `${due} debt(s) due soon or overdue`) : ''}
      ${check}${reached().map((c) => alert('eurin', 'cash', `${c} reached ${num(rateOf(c))}`)).join('')}${often ? `<div class="chips often">${often}</div>` : ''}
      ${order.map((k) => parts[k]).join('')}${wallets}
      ${auth ? `<button class="link" data-a="go" data-v="account" id="sync">${syncText()}</button>` : ''}
      <button class="link" data-a="go" data-v="customize">Customise this screen</button></div>`];
  } finally { viewing = ''; }
};
render();
