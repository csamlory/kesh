// Exchange rates and the currency the home screen is shown in.
// Parallel-market defaults (mid-December 2026) can be edited; official rates are fetched once a day.
const SQUARE = { EUR: 277, USD: 251, GBP: 315, SAR: 67 };
const SIGN = { EUR: '€', USD: '$', GBP: '£', SAR: 'SAR' };
const LIVE = 'kesh.live';
const CURNAME = { DA: 'Algerian dinar', EUR: 'Euro', USD: 'US dollar', GBP: 'British pound', SAR: 'Saudi riyal' };
let live = null, fetching = false, viewing = '';
try { live = JSON.parse(localStorage.getItem(LIVE)); } catch (e) {}

const official = () => D.rateMode === 'official';
const rateOf = (c) => (official() ? (live && live.rates[c]) || 0 : D.rates[c] || SQUARE[c] || 0);
const foreign = (n, c) => (n < 0 ? '−' : '') + (Math.abs(n) / rateOf(c)).toLocaleString('en-US', { maximumFractionDigits: 2 }) + ' ' + SIGN[c];

async function refreshRates(manual) {
  if (fetching || (!manual && live && Date.now() - live.at < 432e5)) return;
  fetching = true;
  try {
    const r = await (await fetch('https://open.er-api.com/v6/latest/USD')).json();
    const dzd = Number(r.rates.DZD);
    const rates = Object.fromEntries(CURRENCIES.map((c) => [c, Math.round(dzd / Number(r.rates[c]) * 100) / 100]));
    if (!Object.values(rates).every((v) => v > 0)) throw new Error();
    live = { at: Date.now(), rates };
    localStorage.setItem(LIVE, JSON.stringify(live));
    if (manual) toast('Rates updated');
    if (!locked && ['home', 'currency', 'worth'].includes(V.screen)) { keep(); render(); }
  } catch (e) { if (manual) toast('Could not update the rates'); }
  fetching = false;
}

/* ---------- the home screen in another currency ---------- */
const dzdMoney = money;
money = (n) => (viewing && !D.hide ? foreign(n, viewing) : dzdMoney(n));
const homeBeforeRates = SCREENS.home;
SCREENS.home = () => {
  const view = CURRENCIES.includes(D.view) && rateOf(D.view) ? D.view : '';
  viewing = view;
  let result;
  try { result = homeBeforeRates(); } finally { viewing = ''; }
  let [t, body] = result;
  // The currency beside the balance is a button that opens the list.
  const shown = !view || D.hide ? null : (total() / rateOf(view)).toLocaleString('en-US', { maximumFractionDigits: 2 });
  const list = V.curOpen ? `<div class="curlist">${['DA', ...CURRENCIES].map((c) => `<button class="${(view || 'DA') === c ? 'on' : ''}" data-a="view" data-v="${c}"><b>${c}</b><span>${CURNAME[c]}</span></button>`).join('')}</div>` : '';
  body = body.replace(/<div class="amt">([\s\S]*?) <em>DA<\/em><\/div>/, (all, amount) => `<div class="amt">${shown ?? amount} <button class="curbtn" aria-expanded="${!!V.curOpen}" data-a="curList"><em>${view ? SIGN[view] : 'DA'}</em><i>▾</i></button></div>${list}`);
  const note = view ? `<span class="muted" style="text-align:center">1 ${view} = ${rateOf(view)} DA · ${official() ? 'Official rate' : 'Parallel market'}</span>` : '';
  return [t, body.replace('<div class="actions">', note + '<div class="actions">')];
};
ACTIONS.curList = () => { V.curOpen = !V.curOpen; };
ACTIONS.view = (v) => {
  V.curOpen = false;
  if (v !== 'DA' && !rateOf(v)) { refreshRates(true); return; }
  D.view = v; save();
};

/* ---------- the currencies screen ---------- */
SCREENS.currency = () => {
  V.cur = CURRENCIES.includes(V.cur) ? V.cur : 'EUR';
  const rate = rateOf(V.cur);
  return ['Currencies', `${chips('mode', [['square', 'Parallel market'], ['official', 'Official rate']], official() ? 'official' : 'square')}
    ${chips('cur', CURRENCIES.map((c) => [c, c]), V.cur)}
    ${official() ? `<div class="card"><b>1 ${V.cur} = ${rate || '—'} DA</b><span class="muted">${live ? 'Updated ' + day(live.at) : 'No rate yet. Connect to the internet.'}</span>
        <button class="ghost" data-a="refreshRates">Refresh rates</button><a class="muted" href="https://www.exchangerate-api.com">Rates By Exchange Rate API</a></div>`
      : `<div class="card"><b>Your rate: 1 ${V.cur} in DA</b><input id="rate" aria-label="Rate in DA" placeholder="Rate in DA" inputmode="decimal" value="${esc(V.rate ?? rate)}"><button class="btn" data-a="saveRate">Save rate</button>
        ${D.rates[V.cur] ? '<button class="link" data-a="resetRate">Back to the default rate</button>' : ''}<span class="muted">Default rates are estimates from December 2026. Check the market and edit them.</span></div>`}
    <div class="card"><b>Convert</b><input id="conv" data-conv="1" aria-label="Amount to convert" placeholder="Amount to convert" inputmode="decimal" value="${esc(V.conv ?? '')}"><span id="converted" class="muted"></span></div>
    <div class="card"><b>Money you hold in ${V.cur}</b><input id="fxv" aria-label="Amount held" placeholder="Amount held" inputmode="decimal" value="${esc(V.fxv ?? '')}"><button class="ghost" data-a="addFx">Add</button></div>
    ${D.fx.map((x) => `<div class="card"><div class="row"><b class="grow">${x.v.toLocaleString('en-US')} ${esc(x.cur)}</b><span>${money(Math.round(x.v * rateOf(x.cur)))}</span></div><button class="danger" data-a="deleteFx" data-v="${x.id}">Delete</button></div>`).join('')}
    <span class="muted">Holdings count towards your net worth.</span>`];
};
ACTIONS.refreshRates = () => { refreshRates(true); };
ACTIONS.resetRate = () => { delete D.rates[V.cur]; V.rate = undefined; const box = document.getElementById('rate'); if (box) box.value = SQUARE[V.cur]; save(); };
const setBeforeRates = ACTIONS.set;
ACTIONS.set = (v, el) => {
  if (el.dataset.k !== 'mode') return setBeforeRates(v, el);
  D.rateMode = v; V.rate = undefined; save(); if (v === 'official') refreshRates();
};
const goBeforeRates = ACTIONS.go;
ACTIONS.go = (v, el) => { goBeforeRates(v, el); if (v === 'currency') refreshRates(); };
render();
refreshRates();
