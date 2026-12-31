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
const weekDots = () => {
  const days = [6, 5, 4, 3, 2, 1, 0].map((o) => { const d = new Date(); d.setDate(d.getDate() - o); return { d, v: spentDay(d.getTime()) }; });
  const max = Math.max(1, ...days.map((x) => x.v));
  return `<button class="week" data-a="go" data-v="stats" aria-label="Analytics">${days.map((x, i) => {
    const size = x.v ? Math.round(12 + 20 * Math.sqrt(x.v / max)) : 6;
    return `<span class="${i === 6 ? 'now' : ''}"><small>${x.d.toLocaleDateString(LANG === 'ar' ? 'ar-DZ' : LANG, { weekday: 'narrow' })}</small><i style="width:${size}px;height:${size}px"></i></span>`;
  }).join('')}</button>`;
};
const pond = () => {
  const max = Math.max(1, ...D.pockets.map((p) => p.v));
  return `<div class="pond">${D.pockets.map((p, i) => {
    const size = Math.round(100 + 60 * Math.sqrt(Math.max(0, p.v) / max));
    return `<button class="bub b${i % 3}" style="width:${size}px;height:${size}px;animation-delay:-${i * 1.3}s" data-a="open" data-v="${p.id}">${svg(i === 0 ? 'wallet' : i === 1 ? 'house' : 'cash')}<small>${esc(p.name)}</small><b>${money(p.v)}</b></button>`;
  }).join('')}<button class="bub add" data-a="go" data-v="newpocket" aria-label="New pocket">${svg('plus')}</button></div>`;
};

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
    const list = V.curOpen ? `<div class="curlist">${['DA', ...CURRENCIES].map((c) => `<button class="${(view || 'DA') === c ? 'on' : ''}" data-a="view" data-v="${c}"><b>${c}</b><span>${CURNAME[c]}</span></button>`).join('')}</div>` : '';
    const last = D.txs.find((x) => real(x) && x.v < 0);
    const often = [last ? `<button data-a="again" data-v="${last.id}">↻ ${esc(last.note || last.title)} ${money(-last.v)}</button>` : '',
      ...frequent().filter((x) => !last || x.id !== last.id).map((x) => `<button data-a="again" data-v="${x.id}">${esc(x.note || x.title)} ${money(-x.v)}</button>`),
      ...(shows('quick') ? D.quick.map((q) => `<button data-a="useQuick" data-v="${q.id}">${esc(q.name)} ${money(q.v)}</button>`) : [])].join('');
    const pct = goal ? Math.floor(goal.have / goal.need * 100) : 0;
    const parts = {
      quick: shows('quick') ? `<button class="link" data-a="go" data-v="quick">${D.quick.length ? 'Edit quick expenses' : '+ Quick expense buttons'}</button>` : '',
      pockets: pond(),
      month: `<div class="two orbs"><div class="white">Income<br><b>${money(monthSum(0, 1))}</b></div><div class="purple">Spent<br><b>${money(monthSum(0, -1))}</b></div></div>`,
      goal: goal ? `<button class="row card goal" data-a="go" data-v="goals"><span class="ringlet" style="--p:${pct}"><span class="ic">${svg(goalIcon(goal))}</span></span><span class="grow"><b>${esc(goal.name)}</b><br><span class="muted">${num(goal.need - goal.have)} left</span></span><b>${pct}%</b></button>` : '',
      recent: `<div class="row"><span class="section">RECENT TRANSACTIONS</span><button class="link" data-a="go" data-v="history">See all</button></div><div class="recent">${D.txs.slice(0, 5).map(txRow).join('') || '<span class="muted">No activity yet.</span>'}</div>`
    };
    const wallets = P().wallets.map((w) => `<button class="row card goal" data-a="go" data-v="fxpockets"><span class="grow"><b>${esc(w.name)}</b></span><b>${D.hide ? '•••••' : w.v.toLocaleString('en-US')} ${w.cur}</b></button>`).join('');
    return ['My cash account', `<div class="moon">${moonSvg(daily ? moon.level : 1)}<div class="mid"><small>${daily ? 'Safe to spend today' : 'TOTAL BALANCE'}</small><div class="big">${D.hide ? '•••••' : big}</div><em>${unit}</em></div></div>
      <button class="totalpill" data-a="curList" aria-expanded="${!!V.curOpen}"><small>TOTAL BALANCE</small><b>${D.hide ? '•••••' : shownTotal}</b><span>${view ? SIGN[view] : 'DA'} ▾</span></button>${list}
      ${view ? `<span class="muted" style="text-align:center">1 ${view} = ${rateOf(view)} DA · ${official() ? 'Official rate' : 'Parallel market'}</span>` : ''}
      ${weekDots()}
      <div class="actions">${[['add', 'plus', 'Add money'], ['spend', 'out', 'Spend'], ['move', 'swap', 'Move']].map(([sc, i, l]) => `<button data-a="go" data-v="${sc}"><i>${svg(i)}</i>${l}</button>`).join('')}</div>
      ${asks ? alert('loans', 'swap', `${asks} loan request(s) for you`) : ''}${due ? alert('debts', 'user', `${due} debt(s) due soon or overdue`) : ''}
      ${check}${reached().map((c) => alert('eurin', 'cash', `${c} reached ${num(rateOf(c))}`)).join('')}${often ? `<div class="chips often">${often}</div>` : ''}
      ${Object.keys(CARDS).filter((k) => k !== 'safe' && shows(k)).map((k) => parts[k]).join('')}${wallets}
      ${toolLink('tools', 'Tools', 'tools')}
      ${auth ? `<button class="link" data-a="go" data-v="account" id="sync">${syncText()}</button>` : ''}
      <button class="link" data-a="go" data-v="customize">Customise this screen</button>`];
  } finally { viewing = ''; }
};
render();
