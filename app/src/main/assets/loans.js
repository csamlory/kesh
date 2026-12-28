// Loans shared between two Kesh accounts, a daily spending figure and sharing as text.
// What each side may change is enforced by firestore.rules, not only here.
const LOANS = 'kesh.loans';
let loans = [], loansError = '', loansBusy = false;
const base = () => `https://firestore.googleapis.com/v1/projects/${cloud.projectId}/databases/(default)/documents`;
const authed = async (url, method = 'GET', body) => call(url, { method, headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + (await token()) }, body: body && JSON.stringify(body) });
const str = (v) => ({ stringValue: String(v) }), int = (v) => ({ integerValue: String(v) });

(() => { try { const c = JSON.parse(localStorage.getItem(LOANS)); if (auth && c.uid === auth.uid) loans = c.list; } catch (e) {} })();

function parseLoan(doc) {
  const f = doc.fields, s = (k) => (f[k] && f[k].stringValue) || '', n = (k) => Number(f[k] && f[k].integerValue) || 0;
  return { id: doc.name.split('/').pop(), lender: s('lender'), borrower: s('borrower'), lenderName: s('lenderName'), borrowerName: s('borrowerName'),
    creator: s('creator'), status: s('status'), note: s('note'), due: /^\d{4}-\d{2}-\d{2}$/.test(s('due')) ? s('due') : '', amount: n('amount'), paid: n('paid'), updated: n('updated') };
}
const myLoans = () => (auth ? loans.filter((l) => l.lender === auth.uid || l.borrower === auth.uid) : []);
const lent = (l) => l.lender === auth.uid;
const other = (l) => (lent(l) ? l.borrowerName : l.lenderName);
const incoming = () => myLoans().filter((l) => l.status === 'pending' && l.creator !== auth.uid);
const sharedTotal = (mine) => myLoans().filter((l) => l.status === 'accepted' && lent(l) === mine).reduce((a, l) => a + l.amount - l.paid, 0);

async function refreshLoans(announce) {
  if (!auth || !cloud.apiKey || loansBusy) return;
  loansBusy = true;
  const uid = auth.uid, seen = incoming().length;
  try {
    const rows = await authed(base() + ':runQuery', 'POST', { structuredQuery: { from: [{ collectionId: 'loans' }],
      where: { fieldFilter: { field: { fieldPath: 'members' }, op: 'ARRAY_CONTAINS', value: str(uid) } } } });
    if (auth && auth.uid === uid) {
      loans = rows.filter((r) => r.document).map((r) => parseLoan(r.document)).sort((a, b) => b.updated - a.updated);
      localStorage.setItem(LOANS, JSON.stringify({ uid, list: loans }));
      loansError = '';
      if (announce && incoming().length > seen) toast('You have a new loan request');
    }
  } catch (e) { loansError = e.status === 403 ? 'Shared loans are not switched on in the database yet.' : e.status ? e.message : 'No internet connection'; }
  loansBusy = false;
  if (!locked && ['home', 'loans', 'debts', 'worth'].includes(V.screen)) { keep(); render(); }
}

// A username belongs to whoever creates its record first.
async function claim(name) {
  if (auth.handle === name) return;
  try {
    await authed(`${base()}/usernames?documentId=${encodeURIComponent(name)}`, 'POST', { fields: { uid: str(auth.uid) } });
  } catch (e) {
    if (e.status !== 409) throw e;
    const taken = await authed(`${base()}/usernames/${encodeURIComponent(name)}`);
    if (taken.fields.uid.stringValue !== auth.uid) throw Object.assign(new Error(`@${name} is taken. Change your username.`), { status: 409 });
  }
  keepAuth({ ...auth, handle: name });
}
ACTIONS.claim = () => online(async () => { await claim(D.username); toast('People can now send loans to @' + D.username); });

function loanCard(l) {
  const mine = lent(l), left = l.amount - l.paid, asked = l.creator !== auth.uid;
  const target = l.status === 'accepted' || l.status === 'paid' ? (mine ? l.paid - l.amount : l.amount - l.paid) : null;
  const delta = target === null ? 0 : target - (D.loanBook[l.id] || 0);
  const state = l.status === 'pending' ? (asked ? 'Waiting for your answer' : 'Waiting for their answer') : l.status === 'rejected' ? 'Rejected' : l.status === 'paid' ? 'Fully paid' : 'Accepted';
  const id = esc(l.id);
  return `<div class="card"><div class="row"><span><b>@${esc(other(l))}</b><br><span class="muted">${mine ? 'Owes you' : 'You owe'} · ${state}</span></span><b>${money(left)}</b></div>
    ${l.note ? `<span class="muted">${esc(l.note)}</span>` : ''}${l.status === 'accepted' ? dueText(l) : ''}
    ${l.paid ? `<div class="bar"><i style="width:${Math.min(100, l.paid / l.amount * 100)}%"></i></div><span class="muted">${money(l.paid)} of ${money(l.amount)} paid</span>` : ''}
    ${l.status === 'pending' && asked ? `<div class="two"><button class="btn" data-a="answer" data-v="accepted:${id}">Accept</button><button class="ghost" data-a="answer" data-v="rejected:${id}">Reject</button></div>` : ''}
    ${l.status === 'accepted' && mine ? `${field('lp' + id, 'Amount you received', true)}<button class="btn" data-a="received" data-v="${id}">Record payment</button><button class="ghost" data-a="remind" data-v="${id}">Send a reminder</button>` : ''}
    ${delta ? `<button class="ghost" data-a="book" data-v="${id}">${delta > 0 ? 'Add ' + money(delta) + ' to my pocket' : 'Take ' + money(-delta) + ' from my pocket'}</button>` : ''}
    ${(l.status === 'pending' && !asked) || l.status === 'rejected' ? `<button class="danger" data-a="removeLoan" data-v="${id}">${armed === 'l' + l.id ? 'Tap again to remove' : 'Remove'}</button>` : ''}</div>`;
}
SCREENS.loans = () => {
  if (!auth) return ['Shared loans', `<div class="empty">${svg('user')}<span>Sign in to share loans with other Kesh users.</span></div><button class="btn" data-a="go" data-v="login">Sign in</button>`];
  if (!D.username) return ['Shared loans', `<div class="empty">${svg('user')}<span>Pick a username so people can find you.</span></div><button class="btn" data-a="go" data-v="profile">Choose a username</button>`];
  return ['Shared loans', `${auth.handle === D.username ? `<button class="btn" data-a="go" data-v="loanform">${svg('plus')} New shared loan</button><span class="muted">Your username: @${esc(D.username)}</span>`
    : `<button class="btn" data-a="claim">Activate @${esc(D.username)}</button>`}
    ${loansError ? `<span class="late">${esc(loansError)}</span>` : ''}<button class="link" data-a="reloadLoans">Refresh</button>
    ${myLoans().map(loanCard).join('') || `<div class="empty">${svg('swap')}<span>No shared loans yet.</span></div>`}
    ${myLoans().length ? `<span class="muted">Pocket used for payments</span>${pocketChips('pid', V.pid)}` : ''}`];
};
SCREENS.loanform = () => {
  V.side = V.side || 'lent';
  return ['New shared loan', `${chips('side', [['lent', 'I lent'], ['borrowed', 'I borrowed']], V.side)}${field('to', 'Their username')}${field('lamt', 'Amount (DA)', true)}
    <input id="lnote" aria-label="Note" placeholder="Note (optional)" maxlength="80" value="${esc(V.lnote ?? '')}">${dateField('ldue', 'Due date (optional)')}
    <span class="muted">They have to accept it before it counts.</span><button class="btn" data-a="sendLoan">Send request</button>`];
};
const setBeforeLoans = ACTIONS.set;
ACTIONS.set = (v, el) => { if (el.dataset.k === 'side') V.side = v; else setBeforeLoans(v, el); };
ACTIONS.reloadLoans = () => refreshLoans();
ACTIONS.sendLoan = () => {
  const to = val('to').trim().replace(/^@/, '').toLowerCase(), a = amount('lamt'), note = val('lnote').trim(), due = val('ldue'), iLent = V.side === 'lent';
  if (!/^[a-z0-9_.]{3,20}$/.test(to) || !a) return toast('Enter their username and an amount');
  if (to === D.username) return toast('That is your own username');
  online(async () => {
    let them;
    try { them = (await authed(`${base()}/usernames/${encodeURIComponent(to)}`)).fields.uid.stringValue; } catch (e) { if (e.status === 404) return toast('No user called @' + to); throw e; }
    if (them === auth.uid) return toast('That is your own username');
    const me = { id: auth.uid, name: auth.handle }, you = { id: them, name: to }, [from, debtor] = iLent ? [me, you] : [you, me];
    await authed(base() + '/loans', 'POST', { fields: { lender: str(from.id), lenderName: str(from.name), borrower: str(debtor.id), borrowerName: str(debtor.name),
      members: { arrayValue: { values: [str(auth.uid), str(them)] } }, creator: str(auth.uid), status: str('pending'), amount: int(a), paid: int(0), note: str(note), due: str(due), updated: int(Date.now()) } });
    V.to = V.lamt = V.lnote = V.ldue = ''; go('loans'); toast('Request sent'); refreshLoans();
  });
};
const patchLoan = (id, fields) => authed(`${base()}/loans/${encodeURIComponent(id)}?${Object.keys(fields).map((k) => 'updateMask.fieldPaths=' + k).join('&')}&currentDocument.exists=true`, 'PATCH', { fields });
ACTIONS.answer = (v) => {
  const [status, id] = v.split(':');
  online(async () => { await patchLoan(id, { status: str(status), updated: int(Date.now()) }); await refreshLoans(); });
};
ACTIONS.received = (v) => {
  const l = loans.find((x) => x.id === v), a = amount('lp' + v);
  if (!a || a > l.amount - l.paid) return toast('Enter an amount up to ' + num(l.amount - l.paid));
  online(async () => {
    const paid = l.paid + a;
    await patchLoan(v, { paid: int(paid), status: str(paid === l.amount ? 'paid' : 'accepted'), updated: int(Date.now()) });
    V['lp' + v] = ''; const box = document.getElementById('lp' + v); if (box) box.value = '';
    await refreshLoans();
  });
};
ACTIONS.book = (v) => {
  const l = loans.find((x) => x.id === v), target = lent(l) ? l.paid - l.amount : l.amount - l.paid, delta = target - (D.loanBook[v] || 0);
  if (!delta || !change({ [V.pid]: delta })) return;
  addTx('Shared loan with @' + other(l), 'Debt', delta, V.pid); D.loanBook[v] = target; save(); toast('Balance updated');
};
ACTIONS.removeLoan = (v) => {
  if (armed !== 'l' + v) { armed = 'l' + v; return; }
  armed = '';
  online(async () => { await authed(`${base()}/loans/${encodeURIComponent(v)}`, 'DELETE'); await refreshLoans(); });
};

/* ---------- sharing as text ---------- */
function share(text) {
  if (window.Android && Android.share) Android.share(text);
  else navigator.clipboard.writeText(text).then(() => toast('Copied'), () => toast('Could not copy'));
}
ACTIONS.remind = (v) => {
  const l = loans.find((x) => x.id === v);
  share(`Hi @${l.borrowerName}, a friendly reminder about ${num(l.amount - l.paid)}${l.note ? ' (' + l.note + ')' : ''}${l.due ? ', due ' + day(fromIso(l.due)) : ''}. Thank you!`);
};
ACTIONS.shareMonth = () => {
  const now = new Date(), rows = D.txs.filter((t) => { const d = new Date(t.at); return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear() && t.cat !== 'Debt' && t.cat !== 'Adjustment'; });
  const out = -rows.filter((t) => t.v < 0).reduce((a, t) => a + t.v, 0), income = rows.filter((t) => t.v > 0).reduce((a, t) => a + t.v, 0);
  share(`My ${now.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })} in Kesh\nIncome: ${num(income)}\nSpent: ${num(out)}\nDifference: ${num(income - out)}`);
};
const statsBeforeLoans = SCREENS.stats;
SCREENS.stats = () => { const [t, body] = statsBeforeLoans(); return [t, body + '<button class="ghost" data-a="shareMonth">Share this month\'s summary</button>']; };

/* ---------- safe to spend today, and links ---------- */
function safeToday() {
  const now = new Date(), end = new Date(now.getFullYear(), now.getMonth() + 1, 1).getTime();
  const bills = -D.recur.filter((r) => r.v < 0 && r.next < end).reduce((a, r) => a + r.v, 0);
  const days = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate() - now.getDate() + 1;
  return Math.max(0, Math.floor((total() - reserved() - bills) / days));
}
const homeBeforeLoans = SCREENS.home;
SCREENS.home = () => {
  const [t, body] = homeBeforeLoans(), mark = '<div class="row"><span class="section">RECENT TRANSACTIONS</span>', asks = incoming().length;
  return [t, body.replace(mark, `${asks ? `<button class="row card goal alert" data-a="go" data-v="loans"><span class="ic">${svg('swap')}</span><b class="grow">${asks} loan request(s) for you</b><b>›</b></button>` : ''}
    <div class="card"><div class="row"><span class="muted">Safe to spend today</span><b>${money(safeToday())}</b></div><span class="muted">After goals and this month's bills, spread over the days left.</span></div>${mark}`)];
};
const debtsBeforeLoans = SCREENS.debts;
SCREENS.debts = () => { const [t, body] = debtsBeforeLoans(), asks = incoming().length; return [t, toolLink('loans', `Shared loans with Kesh users${asks ? ' (' + asks + ' new)' : ''}`, 'swap') + body]; };
const goBeforeLoans = ACTIONS.go;
ACTIONS.go = (v, el) => { goBeforeLoans(v, el); if (v === 'loans') refreshLoans(); };
const resumeBeforeLoans = window.resumeApp;
window.resumeApp = () => { resumeBeforeLoans(); refreshLoans(true); };
const backBeforeLoans = window.goBack;
window.goBack = () => {
  const parent = { loans: 'debts', loanform: 'loans' }[V.screen];
  if (!locked && !party && !stage && parent) { go(parent); return true; }
  return backBeforeLoans();
};
render();
refreshLoans(true);
