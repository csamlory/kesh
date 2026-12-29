// Every account has a profile (name, username, photo) stored with it, and can be managed here.
const IDENTITY = 'https://identitytoolkit.googleapis.com/v1/accounts';
const identity = async (method, body) => post(`${IDENTITY}:${method}?key=${cloud.apiKey}`, { ...body });
const USERNAME = /^[a-z0-9_.]{3,20}$/;
const handleOf = (s) => String(s || '').trim().replace(/^@/, '').toLowerCase();
let info = null;

function applyProfile() {
  const p = auth && auth.profile;
  if (!p) return;
  D.name = p.name; D.username = p.username; D.photo = p.photo;
  localStorage.setItem(KEY, JSON.stringify(D));
}
async function readProfile() {
  try {
    const f = (await authed(docUrl())).fields || {};
    const s = (k) => (f[k] && f[k].stringValue) || '';
    return s('username') ? { username: s('username'), name: s('name'), photo: s('photo') } : null;
  } catch (e) { if (e.status === 404) return null; throw e; }
}
// Only the profile fields are written, so the backup stored beside them is left alone.
async function writeProfile(p) {
  const mask = ['name', 'username', 'photo'].map((k) => 'updateMask.fieldPaths=' + k).join('&');
  await authed(`${docUrl()}?${mask}`, 'PATCH', { fields: { name: str(p.name), username: str(p.username), photo: str(p.photo) } });
}
// Claims the username, stores the profile with the account and frees the old username.
async function saveAccountProfile(p) {
  const old = auth.handle;
  let claimed = true;
  try { await claim(p.username); } catch (e) {
    if (e.status !== 403) throw e;
    claimed = false; // The database rules are not published yet; do not lock the person out.
  }
  await writeProfile(p);
  if (claimed && old && old !== p.username) await authed(`${base()}/usernames/${encodeURIComponent(old)}`, 'DELETE').catch(() => {});
  keepAuth({ ...auth, profile: p, needProfile: false });
  applyProfile(); save();
  if (!claimed) toast('Username saved. Shared loans need the database rules.');
}
async function loadProfile() {
  const p = await readProfile();
  if (p) { keepAuth({ ...auth, profile: p, needProfile: false }); applyProfile(); await claim(p.username).catch(() => {}); }
  else keepAuth({ ...auth, needProfile: true });
}
const signedInBeforeAccount = signedIn;
signedIn = async (r, email) => {
  info = null;
  await signedInBeforeAccount(r, email);
  await loadProfile();
  render();
};

SCREENS.onboard = () => {
  const src = V.photo ?? photo();
  const name = V.uname ?? (D.name || auth.name || '');
  return ['Create your profile', `<div class="total"><span class="avatar big">${face(src, name)}</span><button class="link" data-a="pickPhoto">Add a photo</button></div>
    <label class="muted" for="uname">Name</label><input id="uname" placeholder="Your name" maxlength="24" value="${esc(name)}">
    <label class="muted" for="handle">Username</label><input id="handle" placeholder="username" maxlength="20" autocapitalize="none" value="${esc(V.handle ?? D.username ?? '')}">
    <span class="muted">People use your username to send you shared loans.</span>
    <button class="btn" data-a="createProfile">Continue</button><button class="link" data-a="signOut">Sign out</button>`];
};
ACTIONS.createProfile = () => {
  const name = val('uname').trim(), username = handleOf(val('handle'));
  if (!name) return toast('Enter your name');
  if (!USERNAME.test(username)) return toast('Username: 3-20 letters, numbers, _ or .');
  const picture = V.photo ?? photo();
  online(async () => {
    await saveAccountProfile({ name, username, photo: picture });
    go(!auth.auto && D.ready ? 'account' : D.ready ? 'home' : 'welcome');
  });
};
const startBeforeAccount = ACTIONS.start;
ACTIONS.start = () => { startBeforeAccount(); applyProfile(); save(); };

const saveProfileBefore = ACTIONS.saveProfile;
ACTIONS.saveProfile = () => {
  if (!auth) return saveProfileBefore();
  const name = val('uname').trim(), username = handleOf(val('handle')), picture = V.photo ?? photo();
  if (!name || !USERNAME.test(username)) return toast('Enter your name and a username of 3-20 characters');
  online(async () => { await saveAccountProfile({ name, username, photo: picture }); go('account'); toast('Profile saved'); });
};

/* ---------- account management ---------- */
const PROVIDER = { password: 'Email and password', 'google.com': 'Google', 'github.com': 'GitHub' };
async function loadInfo() {
  if (!auth || info) return;
  try {
    const u = (await identity('lookup', { idToken: await token() })).users[0];
    info = { verified: !!u.emailVerified, providers: (u.providerUserInfo || []).map((p) => p.providerId) };
    if (V.screen === 'account' && !locked) { keep(); render(); }
  } catch (e) {}
}
const accountBefore = SCREENS.account;
SCREENS.account = () => {
  const [t, body] = accountBefore();
  if (!auth) return [t, body];
  const password = info && info.providers.includes('password');
  return [t, `<button class="row card goal" data-a="go" data-v="profile"><span class="avatar">${face(photo(), userName())}</span>
      <span class="grow"><b>${esc(userName())}</b><br><span class="muted">${D.username ? '@' + esc(D.username) : ''}</span></span><b>›</b></button>${body}
    <div class="card"><b>Sign-in and security</b>
      ${info ? `<span class="muted">Signed in with ${esc(info.providers.map((p) => PROVIDER[p] || p).join(', '))}</span>
      <span class="muted">${info.verified ? 'Email is verified' : 'Email is not verified'}</span>` : ''}
      ${info && !info.verified ? '<button class="ghost" data-a="verifyEmail">Send verification email</button>' : ''}
      ${password ? `<input id="newemail" type="email" aria-label="New email" placeholder="New email" value="${esc(V.newemail ?? '')}"><button class="ghost" data-a="changeEmail">Change email</button>
      <input id="newpass" type="password" aria-label="New password" placeholder="New password" value="${esc(V.newpass ?? '')}"><button class="ghost" data-a="changePass">Change password</button>` : ''}</div>
    <div class="card"><b>Delete account</b><span class="muted">Removes your account, username and cloud backup. Data on this phone stays.</span>
      <button class="danger" data-a="deleteAccount">${armed === 'account' ? 'Tap again to delete forever' : 'Delete my account'}</button></div>`];
};
const RECENT = 'For your safety, sign out, sign in again, then retry';
const account = (work) => online(async () => {
  try { await work(); } catch (e) {
    if (/CREDENTIAL_TOO_OLD|TOKEN_EXPIRED/.test(e.message)) return toast(RECENT);
    if (/WEAK_PASSWORD/.test(e.message)) return toast('Choose a stronger password');
    throw e;
  }
});
ACTIONS.verifyEmail = () => account(async () => { await identity('sendOobCode', { requestType: 'VERIFY_EMAIL', idToken: await token() }); toast('Check your email'); });
ACTIONS.changeEmail = () => {
  const email = val('newemail').trim();
  if (!/^\S+@\S+\.\S+$/.test(email)) return toast('Check the email address');
  account(async () => { await identity('sendOobCode', { requestType: 'VERIFY_AND_CHANGE_EMAIL', idToken: await token(), newEmail: email }); V.newemail = ''; toast('Open the link sent to the new email, then sign in again'); });
};
ACTIONS.changePass = () => {
  const password = val('newpass');
  if (password.length < 6) return toast('The password needs 6+ characters');
  account(async () => {
    const r = await identity('update', { idToken: await token(), password, returnSecureToken: true });
    keepAuth({ ...auth, idToken: r.idToken, refreshToken: r.refreshToken, expires: Date.now() + (r.expiresIn - 60) * 1000 });
    V.newpass = ''; const box = document.getElementById('newpass'); if (box) box.value = '';
    toast('Password changed');
  });
};
ACTIONS.deleteAccount = () => {
  if (armed !== 'account') { armed = 'account'; return; }
  armed = '';
  account(async () => {
    const idToken = await token();
    const signedAt = JSON.parse(atob(idToken.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))).auth_time;
    // Checked first, so nothing is erased if the account itself cannot be deleted.
    if (Date.now() / 1000 - signedAt > 280) return toast(RECENT);
    await authed(docUrl(), 'DELETE').catch((e) => { if (e.status !== 404) throw e; });
    if (auth.handle) await authed(`${base()}/usernames/${encodeURIComponent(auth.handle)}`, 'DELETE').catch(() => {});
    await identity('delete', { idToken });
    keepAuth(null); info = null; localStorage.removeItem(LOANS); go('home'); toast('Account deleted');
  });
};
const signOutBefore = ACTIONS.signOut;
ACTIONS.signOut = () => { info = null; signOutBefore(); if (V.screen === 'onboard') go('login'); };
const goBeforeAccount = ACTIONS.go;
ACTIONS.go = (v, el) => { goBeforeAccount(v, el); if (v === 'account') loadInfo(); };

const renderBeforeAccount = render;
render = () => {
  // A signed-in account without a profile has to create one first.
  if (!locked && auth && auth.needProfile && V.screen !== 'onboard') V = { screen: 'onboard' };
  if (V.screen === 'onboard' && !auth) V = { screen: 'login' };
  renderBeforeAccount();
  if (!locked && V.screen === 'onboard') document.querySelectorAll('nav, header .ib').forEach((el) => el.remove());
};
const backBeforeAccount = window.goBack;
window.goBack = () => (V.screen === 'onboard' && !locked ? false : backBeforeAccount());
// Accounts from earlier versions have no stored profile yet.
if (auth && !auth.profile && cloud.apiKey) loadProfile().then(() => render()).catch(() => {});
render();
