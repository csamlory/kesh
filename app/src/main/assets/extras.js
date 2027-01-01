// Fingerprint, backup files, budgets, recurring items, search and cloud accounts.
const native = window.Android;
const cloud = window.KESH_CLOUD || {};
const AUTH = 'kesh.auth';
let bioAsked = false, pendingImport = null, uploadTimer = null, busy = false;
let auth = JSON.parse(localStorage.getItem(AUTH) || 'null');

// Data from a file or the cloud is coerced to the expected types before use.
const plain = (x) => (typeof x === 'string' ? x.replace(/[<>]/g, '') : Array.isArray(x) ? x.map(plain)
  : x && typeof x === 'object' ? Object.fromEntries(Object.entries(x).map(([k, v]) => [plain(k), plain(v)])) : x);
function clean(d) {
  d = plain(d);
  const isoText = (x) => (/^\d{4}-\d{2}-\d{2}$/.test(x) ? x : '');
  const n = (x) => Number(x) || 0, s = (x) => String(x ?? '');
  const list = (a) => (Array.isArray(a) ? a : []);
  const out = { ...fresh(), ...d };
  out.pockets = list(d.pockets).map((p) => ({ id: n(p.id), name: s(p.name), v: n(p.v) }));
  out.txs = list(d.txs).map((t) => ({ id: n(t.id), title: s(t.title), cat: s(t.cat), v: n(t.v), pid: n(t.pid), at: n(t.at), note: s(t.note), rc: s(t.rc) }));
  out.goals = list(d.goals).map((g) => ({ id: n(g.id), name: s(g.name), need: n(g.need), have: n(g.have), icon: s(g.icon), deadline: isoText(g.deadline) }));
  out.debts = list(d.debts).map((x) => ({ id: n(x.id), who: s(x.who), v: n(x.v), at: n(x.at), orig: n(x.orig), due: isoText(x.due),
    log: list(x.log).map((p) => ({ a: n(p.a), at: n(p.at) })) }));
  out.assets = list(d.assets).map((a) => ({ id: n(a.id), name: s(a.name), v: n(a.v) }));
  out.recur = list(d.recur).map((r) => ({ id: n(r.id), name: s(r.name), cat: s(r.cat), v: n(r.v), pid: n(r.pid), day: n(r.day), next: n(r.next) }));
  out.budgets = Object.fromEntries(Object.entries(d.budgets || {}).map(([k, v]) => [k, n(v)]));
  out.loanBook = Object.fromEntries(Object.entries(d.loanBook || {}).map(([k, v]) => [k, n(v)]));
  out.quick = list(d.quick).map((q) => ({ id: n(q.id), name: s(q.name), v: n(q.v), cat: s(q.cat), pid: n(q.pid) }));
  out.circles = list(d.circles).map((c) => ({ id: n(c.id), name: s(c.name), amount: n(c.amount), members: list(c.members).map(s), round: n(c.round) || 1, paid: list(c.paid).map(n) }));
  out.fx = list(d.fx).map((x) => ({ id: n(x.id), cur: /^[A-Z]{2,3}$/.test(x.cur) ? x.cur : 'EUR', v: n(x.v) }));
  out.rates = Object.fromEntries(Object.entries(d.rates || {}).map(([k, v]) => [k, n(v)]));
  out.remind = d.remind !== false;
  out.cats = list(d.cats).map((c) => ({ id: n(c.id), name: s(c.name), type: c.type === 'in' ? 'in' : 'out', icon: s(c.icon), color: s(c.color) }));
  out.cards = Object.fromEntries(Object.entries(d.cards || {}).map(([k, v]) => [k, v !== false]));
  out.seq = n(d.seq) || 1;
  return out;
}
D = clean(D);

const portable = () => JSON.stringify({ ...D, pin: '', bio: false });
function replaceData(d) {
  D = { ...clean(d), ready: true, pin: D.pin, bio: D.bio };
  baseSave(); go('home');
}

/* ---------- budgets ---------- */
const spentThisMonth = (cat) => {
  const now = new Date();
  return -D.txs.filter((t) => { const d = new Date(t.at); return t.cat === cat && t.v < 0 && d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear(); })
    .reduce((a, t) => a + t.v, 0);
};
function budgetBars() {
  const rows = Object.entries(D.budgets).filter(([, limit]) => limit > 0).map(([cat, limit]) => {
    const used = spentThisMonth(cat), pct = Math.min(100, Math.round(used / limit * 100));
    const color = used > limit ? '#FF8FA8' : used >= limit * 0.8 ? '#FFC978' : '#8F66FF';
    return `<div class="row"><b>${esc(cat)}</b><span class="muted">${money(used)} / ${num(limit)}</span></div><div class="bar"><i style="width:${pct}%;background:${color}"></i></div>`;
  }).join('');
  return rows || '<span class="muted">No budgets set.</span>';
}
SCREENS.budgets = () => ['Monthly budgets', `<div class="card">${budgetBars()}</div>
  <div class="card">${CATS.out.map((c) => `<label class="row"><b class="grow">${c}</b><input id="b_${c}" style="width:150px" inputmode="numeric" placeholder="No limit" value="${esc(V['b_' + c] ?? (D.budgets[c] || ''))}"></label>`).join('')}
  <button class="btn" data-a="saveBudgets">Save budgets</button></div>`];
ACTIONS.saveBudgets = () => {
  CATS.out.forEach((c) => (D.budgets[c] = amount('b_' + c)));
  save(); toast('Budgets saved');
};
const baseStats = SCREENS.stats;
SCREENS.stats = () => { const [title, body] = baseStats(); return [title, `${body}<div class="row"><span class="section">BUDGETS</span><button class="link" data-a="go" data-v="budgets">Edit</button></div><div class="card">${budgetBars()}</div>`]; };
const baseSaveTx = ACTIONS.saveTx;
ACTIONS.saveTx = () => {
  const cat = V.cat, expense = V.type === 'out';
  baseSaveTx();
  const limit = D.budgets[cat];
  if (V.screen !== 'home' || !expense || !limit) return;
  const used = spentThisMonth(cat);
  if (used > limit) toast(`${cat} budget exceeded by ${num(used - limit)}`);
  else if (used >= limit * 0.8) toast(`${cat}: ${num(limit - used)} left this month`);
};

/* ---------- recurring ---------- */
const dateFor = (year, month, day) => new Date(year, month, Math.min(day, new Date(year, month + 1, 0).getDate()), 0, 0, 0).getTime();
const following = (at, day) => { const d = new Date(at); return dateFor(d.getFullYear(), d.getMonth() + 1, day); };
function runRecurring() {
  if (!D.ready) return;
  let added = 0, waiting = '';
  for (const r of D.recur) {
    const p = pocket(r.pid) || D.pockets[0];
    while (r.next && r.next <= Date.now()) {
      if (p.v + r.v < 0) { waiting = r.name; break; }
      p.v += r.v;
      D.txs.unshift({ id: nextId(), title: r.name, cat: r.cat, v: r.v, pid: p.id, at: r.next });
      r.next = following(r.next, r.day);
      added++;
    }
  }
  if (added) { D.txs.sort((a, b) => b.at - a.at); save(); }
  if (waiting) toast(`${waiting} is waiting: not enough cash`);
  else if (added) toast(`${added} recurring item(s) added`);
}
SCREENS.recurring = () => ['Recurring', `<button class="btn" data-a="go" data-v="recurform">${svg('plus')} New recurring item</button>
  ${D.recur.map((r) => `<div class="card"><div class="row"><span class="grow"><b>${esc(r.name)}</b><br><span class="muted">Every month on day ${r.day} · next ${day(r.next)}</span></span><b>${signed(r.v)}</b></div>
  <button class="danger" data-a="deleteRecur" data-v="${r.id}">${armed === 'r' + r.id ? 'Tap again to delete' : 'Delete'}</button></div>`).join('') || `<div class="empty">${svg('swap')}<span>Nothing recurring yet.</span></div>`}`];
SCREENS.recurform = () => {
  V.rtype = V.rtype || 'out'; V.rcat = CATS[V.rtype].includes(V.rcat) ? V.rcat : CATS[V.rtype][0];
  return ['New recurring item', `${chips('rtype', [['out', 'Expense'], ['in', 'Income']], V.rtype)}${field('rname', 'Name (rent, salary...)')}${field('amt', 'Amount (DA)', true)}
    ${field('rday', 'Day of the month (1-31)', true)}<span class="muted">Category</span>${chips('rcat', CATS[V.rtype].map((c) => [c, c]), V.rcat)}
    <span class="muted">Pocket</span>${pocketChips('pid', V.pid)}<button class="btn" data-a="saveRecur">Save</button>`];
};
const baseSet = ACTIONS.set;
ACTIONS.set = (v, el) => { const k = el.dataset.k; if (k === 'rtype' || k === 'rcat') V[k] = v; else baseSet(v, el); };
ACTIONS.saveRecur = () => {
  const name = val('rname').trim(), a = amount('amt'), dom = amount('rday');
  if (!name || !a || dom < 1 || dom > 31) return toast('Enter a name, an amount and a day');
  const now = new Date(), today = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  let next = dateFor(now.getFullYear(), now.getMonth(), dom);
  if (next < today) next = following(next, dom);
  D.recur.push({ id: nextId(), name, cat: V.rcat, v: V.rtype === 'in' ? a : -a, pid: V.pid, day: dom, next });
  save(); go('recurring'); runRecurring();
};
ACTIONS.deleteRecur = (v) => {
  if (armed !== 'r' + v) { armed = 'r' + v; return; }
  D.recur = D.recur.filter((r) => r.id !== +v); armed = ''; save();
};

/* ---------- search and filter ---------- */
const monthKey = (t) => { const d = new Date(t); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0'); };
function results() {
  const q = (V.q || '').trim().toLowerCase();
  const rows = D.txs.filter((t) => (!q || (t.title + ' ' + t.cat + ' ' + Math.abs(t.v)).toLowerCase().includes(q)) &&
    (!V.fm || monthKey(t.at) === V.fm) && (!V.fc || t.cat === V.fc) && (!V.fp || t.pid === +V.fp));
  const sum = rows.reduce((a, t) => a + t.v, 0);
  return `<span class="muted">${rows.length} result(s) · net ${signed(sum)}</span>${rows.map(txRow).join('')}`;
}
const select = (key, all, options) => `<select data-f="${key}" aria-label="${all}"><option value="">${all}</option>${options.map(([v, l]) =>
  `<option value="${esc(v)}" ${String(V[key]) === String(v) ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select>`;
SCREENS.history = () => ['All transactions', `<input id="q" data-f="q" aria-label="Search" placeholder="Search" value="${esc(V.q || '')}">
  <div class="filters">${select('fm', 'All months', [...new Set(D.txs.map((t) => monthKey(t.at)))].map((m) => [m, new Date(m + '-15').toLocaleDateString('en-GB', { month: 'short', year: 'numeric' })]))}
  ${select('fc', 'All categories', [...new Set(D.txs.map((t) => t.cat))].map((c) => [c, c]))}${select('fp', 'All pockets', D.pockets.map((p) => [p.id, p.name]))}</div>
  <div class="card" id="results">${results()}</div>`];
document.addEventListener('input', (e) => {
  const key = e.target.dataset.f;
  if (!key) return;
  V[key] = e.target.value;
  document.getElementById('results').innerHTML = results();
});

/* ---------- settings, fingerprint, backup files ---------- */
const bioSupported = () => !!(native && native.bioAvailable());
const link = (screen, label, icon) => `<button class="row card goal" data-a="go" data-v="${screen}"><span class="ic">${svg(icon)}</span><b class="grow">${label}</b><b>›</b></button>`;
SCREENS.settings = () => ['Settings', `${link('account', 'Account and cloud backup', 'user')}${link('budgets', 'Monthly budgets', 'chart')}${link('recurring', 'Recurring items', 'swap')}${link('backup', 'Backup file', 'wallet')}
  <div class="card"><b>PIN lock</b>${field('newpin', 'New 4-digit PIN', true)}<button class="btn" data-a="setPin">${D.pin ? 'Change PIN' : 'Turn on PIN'}</button>
  ${D.pin && bioSupported() ? `<button class="ghost" data-a="toggleBio">Fingerprint unlock: ${D.bio ? 'On' : 'Off'}</button>` : ''}
  ${D.pin ? '<button class="danger" data-a="removePin">Turn PIN off</button>' : ''}<span class="muted">If you forget the PIN, you must clear the app data, which erases everything on this phone.</span></div>`];
ACTIONS.toggleBio = () => { D.bio = !D.bio; save(); };
ACTIONS.removePin = () => { D.pin = ''; D.bio = false; save(); toast('PIN lock is off'); };
ACTIONS.bio = () => native.bioPrompt();
window.bioResult = () => { if (D.bio && locked) { locked = false; typed = ''; render(); } };
function askBio() { if (locked && D.bio && bioSupported() && !bioAsked) { bioAsked = true; native.bioPrompt(); } }
const baseLock = window.lockApp;
window.lockApp = () => { bioAsked = false; baseLock(); sync(false); };
window.resumeApp = () => { runRecurring(); render(); askBio(); sync(true); };

SCREENS.backup = () => ['Backup file', `${D.ready ? `<div class="card"><b>Save a backup</b><span class="muted">Choose Downloads or Google Drive to keep the file.</span><button class="btn" data-a="exportFile">Save backup file</button></div>` : ''}
  <div class="card"><b>Restore</b><button class="ghost" data-a="importFile">Choose backup file</button>
  ${pendingImport ? '<button class="btn" data-a="confirmImport">Replace all data with this file</button>' : ''}</div>`];
ACTIONS.exportFile = () => native.saveBackup(portable(), `kesh-backup-${new Date().toISOString().slice(0, 10)}.json`);
ACTIONS.importFile = () => native.openBackup();
ACTIONS.confirmImport = () => { replaceData(pendingImport); pendingImport = null; toast('Backup restored'); };
window.backupSaved = (ok) => toast(ok ? 'Backup saved' : 'Could not save the file');
window.loadBackup = (text) => {
  let d = null;
  try { d = JSON.parse(text); } catch (e) {}
  if (!d || !valid(d)) return toast('This is not a Kesh backup');
  if (D.ready) pendingImport = d; else { replaceData(d); toast('Backup restored'); }
  render();
};

/* ---------- account and cloud backup ---------- */
async function call(url, options) {
  const res = await fetch(url, options);
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw Object.assign(new Error((body.error && body.error.message) || 'Request failed'), { status: res.status });
  return body;
}
const post = (url, body) => call(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
const keepAuth = (a) => { auth = a; if (a) localStorage.setItem(AUTH, JSON.stringify(a)); else localStorage.removeItem(AUTH); };
async function token() {
  if (Date.now() < auth.expires) return auth.idToken;
  const r = await call(`https://securetoken.googleapis.com/v1/token?key=${cloud.apiKey}`, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: 'grant_type=refresh_token&refresh_token=' + encodeURIComponent(auth.refreshToken) });
  keepAuth({ ...auth, idToken: r.id_token, refreshToken: r.refresh_token, expires: Date.now() + (r.expires_in - 60) * 1000 });
  return auth.idToken;
}
const docUrl = () => `https://firestore.googleapis.com/v1/projects/${cloud.projectId}/databases/(default)/documents/users/${auth.uid}`;
async function remote() {
  try {
    const doc = await call(docUrl(), { headers: { Authorization: 'Bearer ' + (await token()) } });
    // The document may hold only the profile, before the first backup.
    if (!doc.fields.data) return null;
    return { data: doc.fields.data.stringValue, updated: Number(doc.fields.updated.integerValue) };
  } catch (e) { if (e.status === 404) return null; throw e; }
}
// What counts as a change worth syncing: everything except per-phone settings.
const snapshot = () => JSON.stringify({ ...D, pin: '', bio: false, hide: false });
const dirty = () => auth.snap !== snapshot();
async function put() {
  const updated = Date.now(), data = portable(), snap = snapshot();
  await call(docUrl() + '?updateMask.fieldPaths=data&updateMask.fieldPaths=updated', { method: 'PATCH', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + (await token()) },
    body: JSON.stringify({ fields: { data: { stringValue: data }, updated: { integerValue: String(updated) } } }) });
  keepAuth({ ...auth, synced: updated, snap, auto: true });
}
function conflict() { keepAuth({ ...auth, auto: false }); toast('Cloud copy changed. Open Account to choose.'); }
async function upload(force) {
  if (!auth || !D.ready) return;
  const cur = await remote();
  // Another phone saved after our last sync: do not overwrite it silently.
  if (!force && cur && cur.updated !== auth.synced) return conflict();
  await put();
}
async function download() {
  const cur = await remote();
  if (!cur) return toast('No cloud backup yet');
  replaceData(JSON.parse(cur.data));
  keepAuth({ ...auth, synced: cur.updated, snap: snapshot(), auto: true });
}

/* ---------- automatic sync ---------- */
let syncing = false, syncError = '';
function syncText() {
  if (!auth.auto) return 'Cloud: choose which copy to keep';
  if (syncError) return syncError;
  return dirty() ? 'Cloud: saving...' : 'Cloud: everything is backed up';
}
const paintSync = () => { const el = document.getElementById('sync'); if (el && auth) el.textContent = syncText(); };
// With pull set, the cloud is read even when this phone has nothing new to send.
async function sync(pull) {
  // Never synced and not automatic: an earlier version left new accounts like this.
  if (syncing || busy || !auth || (!auth.auto && auth.synced) || !D.ready || (!pull && !dirty())) return;
  syncing = true;
  try {
    const cur = await remote();
    if (!cur) await put();
    else if (!auth.auto) { /* the person still has to choose */ }
    else if (cur.updated !== auth.synced) {
      if (dirty()) conflict();
      // Data is only swapped under screens that hold no half-filled form.
      else if (V.screen === 'home' || V.screen === 'account') {
        D = { ...clean(JSON.parse(cur.data)), ready: true, pin: D.pin, bio: D.bio, hide: D.hide };
        baseSave(); keepAuth({ ...auth, synced: cur.updated, snap: snapshot() }); render();
      }
    } else if (dirty()) await put();
    syncError = '';
  } catch (e) { syncError = e.status ? 'Cloud: backup failed (' + e.message + ')' : 'Cloud: waiting for internet'; }
  syncing = false;
  paintSync();
}
const FRIENDLY = { EMAIL_EXISTS: 'That email already has an account', INVALID_LOGIN_CREDENTIALS: 'Wrong email or password', INVALID_EMAIL: 'Check the email address', MISSING_PASSWORD: 'Enter a password' };
async function online(work) {
  if (busy) return;
  busy = true;
  try { await work(); } catch (e) { toast(FRIENDLY[e.message] || (e.status ? e.message : 'No internet connection')); }
  busy = false; render();
}
async function enter(method) {
  const email = val('email').trim(), password = val('password');
  if (!email || password.length < 6) return toast('Enter an email and a password of 6+ characters');
  await online(async () => {
    const r = await post(`https://identitytoolkit.googleapis.com/v1/accounts:${method}?key=${cloud.apiKey}`, { email, password, returnSecureToken: true });
    await signedIn(r, email);
  });
}
async function signedIn(r, email) {
  keepAuth({ email, uid: r.localId, idToken: r.idToken, refreshToken: r.refreshToken, expires: Date.now() + (r.expiresIn - 60) * 1000, synced: 0, auto: false });
  V.password = '';
  const cur = await remote();
  if (cur && !D.ready) await download();
  else if (cur) go('account');
  // A new account has nothing to overwrite, so syncing starts at once (or as soon as setup ends).
  else { keepAuth({ ...auth, auto: true }); if (D.ready) await put(); go(D.ready ? 'home' : 'welcome'); }
  toast('Signed in');
}

/* Google and GitHub: the phone gets a provider token, which Firebase exchanges for an account. */
ACTIONS.google = () => (native ? native.googleSignIn() : toast('Available in the Android app'));
ACTIONS.github = () => (native ? native.githubSignIn() : toast('Available in the Android app'));
window.oauthResult = (providerId, kind, value) => online(async () => {
  const r = await post(`https://identitytoolkit.googleapis.com/v1/accounts:signInWithIdp?key=${cloud.apiKey}`, {
    postBody: `${kind}=${encodeURIComponent(value)}&providerId=${providerId}`, requestUri: 'http://localhost', returnSecureToken: true, returnIdpCredential: true });
  if (r.needConfirmation || !r.idToken) return toast('This email already uses another sign-in method');
  await signedIn(r, r.email || 'Signed in account');
});
window.oauthError = (message) => toast(message);

const SKIP = 'kesh.skipLogin';
SCREENS.login = () => ['Sign in', `<div class="total">${logo(88)}<b style="font-size:26px">Welcome to Kesh</b><span class="muted">Sign in to keep a cloud backup of your cash.</span></div>
  <button class="btn provider" data-a="google"><b>G</b> Continue with Google</button>
  <button class="ghost provider" data-a="github"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 19c-5 1.5-5-2.500-7-3M16 22v-4a3.400 3.400 0 0 0-1-2.600c3-.300 6-1.500 6-6.500a5 5 0 0 0-1.400-3.500 4.600 4.600 0 0 0-.100-3.500s-1.100-.300-3.500 1.300a12 12 0 0 0-6 0C7.600 1.600 6.500 1.900 6.500 1.900a4.600 4.600 0 0 0-.100 3.500A5 5 0 0 0 5 8.900c0 5 3 6.200 6 6.500a3.400 3.400 0 0 0-1 2.600v4"/></svg> Continue with GitHub</button>
  <span class="muted" style="text-align:center">or use your email</span>
  <input id="email" type="email" aria-label="Email" placeholder="Email" value="${esc(V.email || '')}"><input id="password" type="password" aria-label="Password" placeholder="Password" value="${esc(V.password || '')}">
  <div class="two"><button class="btn" data-a="signIn">Sign in</button><button class="ghost" data-a="signUp">Create account</button></div>
  <button class="link" data-a="reset">Forgot password?</button><button class="link" data-a="skip">Continue without an account</button>`];
ACTIONS.skip = () => { localStorage.setItem(SKIP, '1'); go(D.ready ? 'home' : 'welcome'); };
SCREENS.account = () => ['Account', !cloud.apiKey ? `<div class="empty">${svg('user')}<span>Accounts are not set up in this version yet.</span></div>`
  : auth ? `<div class="card"><b>${esc(auth.email)}</b><span class="muted" id="sync">${syncText()}</span><span class="muted">${auth.auto ? 'Automatic cloud sync is on.' : ''}${auth.synced ? ' Last sync: ' + new Date(auth.synced).toLocaleString('en-GB') : ''}</span>
    ${D.ready ? `<button class="btn" data-a="upload">${armed === 'up' ? 'Tap again to replace the cloud copy' : 'Upload this phone to cloud'}</button>` : ''}
    <button class="ghost" data-a="download">${armed === 'down' ? 'Tap again to replace this phone' : 'Download cloud copy'}</button></div><button class="danger" data-a="signOut">Sign out</button>`
  : `<div class="empty">${svg('user')}<span>You are not signed in.</span></div><button class="btn" data-a="go" data-v="login">Sign in</button>`];
ACTIONS.signIn = () => enter('signInWithPassword');
ACTIONS.signUp = () => enter('signUp');
ACTIONS.signOut = () => { keepAuth(null); toast('Signed out. Data stays on this phone.'); };
ACTIONS.reset = () => {
  const email = val('email').trim();
  if (!email) return toast('Enter your email first');
  online(async () => { await post(`https://identitytoolkit.googleapis.com/v1/accounts:sendOobCode?key=${cloud.apiKey}`, { requestType: 'PASSWORD_RESET', email }); toast('Check your email'); });
};
ACTIONS.upload = () => { if (armed !== 'up') { armed = 'up'; return; } armed = ''; online(async () => { await upload(true); toast('Uploaded'); }); };
ACTIONS.download = () => { if (D.ready && armed !== 'down') { armed = 'down'; return; } armed = ''; online(download); };

const baseSave = save;
save = () => {
  baseSave();
  if (!auth || (!auth.auto && auth.synced)) return;
  paintSync();
  clearTimeout(uploadTimer);
  uploadTimer = setTimeout(() => sync(false), 2000);
};

const baseWelcome = SCREENS.welcome;
SCREENS.welcome = () => { const [t, body] = baseWelcome(); return [t, body + (cloud.apiKey && !auth ? '<button class="link" data-a="go" data-v="login">Sign in to an account</button>' : '')]; };

const baseRender = render;
render = () => {
  baseRender();
  if (!locked && V.screen === 'login') document.querySelectorAll('nav, header .ib').forEach((el) => el.remove());
  if (locked && D.bio && bioSupported()) document.querySelector('main').insertAdjacentHTML('beforeend', '<button class="ghost" data-a="bio">Use fingerprint</button>');
};

const PARENT = { account: 'settings', budgets: 'settings', recurring: 'settings', backup: 'settings', recurform: 'recurring', history: 'home' };
const baseBack = window.goBack;
window.goBack = () => {
  if (!locked && !party && D.ready && PARENT[V.screen]) { go(PARENT[V.screen]); return true; }
  return baseBack();
};

runRecurring();
if (cloud.apiKey && !auth && !localStorage.getItem(SKIP)) V = { screen: 'login' };
render();
askBio();
sync(true);
window.addEventListener('online', () => sync(true));
setInterval(() => sync(false), 60000);
