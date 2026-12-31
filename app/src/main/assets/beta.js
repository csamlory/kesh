// Kesh 0.5 beta: full backups, shared pockets, trash, foreign pockets, reports, tags and more.
const stored = (k, fallback = '') => { try { return localStorage.getItem(k) ?? fallback; } catch (e) { return fallback; } };
const keepIt = (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} };
const nativeHas = (name) => !!(window.Android && Android[name]);
const needsApp = () => toast('This needs the updated app');

/* ---------- backups with receipt photos, a password and a weekly copy ---------- */
const bytes64 = (b) => { let s = ''; new Uint8Array(b).forEach((x) => (s += String.fromCharCode(x))); return btoa(s); };
const unbytes = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
async function keyFrom(password, salt) {
  const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey({ name: 'PBKDF2', salt, iterations: 150000, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
}
async function fullBackup(password) {
  const receipts = {};
  for (const t of [...D.txs, ...P().warranty, ...P().trash]) {
    if (t.rc) { const data = await store('readonly', (s) => s.get(t.rc)).catch(() => null); if (data) receipts[t.rc] = data; }
  }
  const text = JSON.stringify({ ...JSON.parse(portable()), receipts });
  if (!password) return text;
  const salt = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12));
  const data = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await keyFrom(password, salt), new TextEncoder().encode(text));
  return JSON.stringify({ kesh: 'locked', salt: bytes64(salt), iv: bytes64(iv), data: bytes64(data) });
}
ACTIONS.exportFile = () => {
  const password = val('bpass');
  if (password && password.length < 4) return toast('Use 4 characters or more');
  fullBackup(password).then((text) => Android.saveBackup(text, `kesh-backup-${today()}.json`));
};
const loadPlain = window.loadBackup;
async function restoreReceipts(text) {
  try {
    const d = JSON.parse(text);
    for (const [k, v] of Object.entries(d.receipts || {})) {
      if (/^r\d+$/.test(k) && /^data:image\/jpeg;base64,/.test(v)) await store('readwrite', (s) => s.put(v, k));
    }
    delete d.receipts;
    return JSON.stringify(d);
  } catch (e) { return text; }
}
let lockedFile = null;
window.loadBackup = (text) => {
  try { const d = JSON.parse(text); if (d && d.kesh === 'locked') { lockedFile = d; V.askPass = true; go('backup'); V.askPass = true; render(); return; } } catch (e) {}
  restoreReceipts(text).then(loadPlain);
};
ACTIONS.unlockFile = async () => {
  try {
    const key = await keyFrom(val('rpass'), unbytes(lockedFile.salt));
    const text = new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: unbytes(lockedFile.iv) }, key, unbytes(lockedFile.data)));
    lockedFile = null; V.askPass = false; window.loadBackup(text);
  } catch (e) { toast('Wrong password'); }
};
const backupBefore = SCREENS.backup;
SCREENS.backup = () => {
  const [t, body] = backupBefore(), last = Number(stored('kesh.autoAt')), has = nativeHas('hasFolder') && Android.hasFolder();
  const ask = lockedFile ? `<div class="card"><b>This backup has a password</b><input id="rpass" type="password" aria-label="Password" placeholder="Password"><button class="btn" data-a="unlockFile">Open backup</button></div>` : '';
  const pass = D.ready ? `<input id="bpass" type="password" aria-label="Password (optional)" placeholder="Password (optional)">` : '';
  return [t, ask + body.replace('<button class="btn" data-a="exportFile">', pass + '<button class="btn" data-a="exportFile">')
    + (D.ready ? `<div class="card"><b>Weekly automatic copy</b><span class="muted">Saved when you open Kesh, once a week. The last 4 copies are kept, without a password.</span>
      ${has ? `<span>Last copy: ${last ? day(last) : 'none yet'}</span><div class="two"><button class="ghost" data-a="autoNow">Copy now</button><button class="danger" data-a="autoOff">Turn off</button></div>` : '<button class="btn" data-a="autoFolder">Choose a folder</button>'}</div>` : '')];
};
ACTIONS.autoFolder = () => (nativeHas('pickFolder') ? Android.pickFolder() : needsApp());
ACTIONS.autoOff = () => Android.forgetFolder();
const autoCopy = (force) => {
  if (!D.ready || locked || !nativeHas('hasFolder') || !Android.hasFolder()) return;
  if (!force && Date.now() - Number(stored('kesh.autoAt')) < 7 * 864e5) return;
  fullBackup('').then((text) => Android.writeBackup(text, `kesh-auto-${today()}.json`));
};
ACTIONS.autoNow = () => autoCopy(true);
window.folderChosen = () => { render(); autoCopy(true); };
window.autoBackupDone = (ok) => { if (ok) keepIt('kesh.autoAt', String(Date.now())); toast(ok ? 'Backup saved' : 'Could not save the file'); render(); };

/* ---------- trash and undo ---------- */
const purge = () => (P().trash = P().trash.filter((x) => x.gone > Date.now() - 30 * 864e5));
function restoreTx(id) {
  const x = P().trash.find((i) => i.id === id);
  if (!x) return;
  const pid = (pocket(x.pid) || D.pockets[0]).id;
  if (!change({ [pid]: x.v })) return;
  D.txs.push({ id: x.id, title: x.title, cat: x.cat, v: x.v, pid, at: x.at, note: x.note, rc: x.rc });
  D.txs.sort((a, b) => b.at - a.at);
  P().trash = P().trash.filter((i) => i !== x); save(); toast('Restored');
}
const deleteBeforeTrash = ACTIONS.deleteTx;
ACTIONS.deleteTx = () => {
  const t = D.txs.find((x) => x.id === V.id);
  deleteBeforeTrash();
  if (!t || D.txs.includes(t)) return;
  P().trash.unshift({ ...t, note: t.note || '', rc: t.rc || '', gone: Date.now() }); purge(); save();
  showUndo(t.id);
};
function showUndo(id) {
  const old = document.getElementById('undo'); if (old) old.remove();
  const b = document.createElement('button');
  b.id = 'undo'; b.textContent = tr('Deleted · Undo');
  b.onclick = () => { restoreTx(id); b.remove(); render(); };
  document.body.appendChild(b);
  setTimeout(() => b.remove(), 6000);
}
SCREENS.trash = () => { purge(); return ['Trash', `<span class="muted">Deleted transactions stay here for 30 days.</span>
  ${P().trash.map((x) => line(esc(x.note || x.title), money(x.v), day(x.at), `<button class="ghost" data-a="untrash" data-v="${x.id}">Restore</button>`)).join('') || '<div class="empty"><span>Nothing here.</span></div>'}`]; };
ACTIONS.untrash = (v) => restoreTx(+v);

/* ---------- one payment split over two categories ---------- */
const txBefore = SCREENS.tx;
SCREENS.tx = () => {
  const [t, body] = txBefore();
  if (V.step !== 2 || V.id || V.type !== 'out') return [t, body];
  const extra = V.splitOn ? `<div class="card"><b>Second category</b>${pick('cat2', CATS.out.map((c) => [c, c]), V.cat2 || 'Other')}${field('part', 'Amount of this part (DA)', true)}</div>`
    : '<button class="link" data-a="splitTx">Split over two categories</button>';
  return [t, body.replace('<input id="note"', extra + '<input id="note"')];
};
ACTIONS.splitTx = () => { V.splitOn = true; };
const saveBeforeSplit = ACTIONS.saveTx;
ACTIONS.saveTx = () => {
  const total0 = Number(V.amt || 0), part = V.splitOn ? amount('part') : 0, cat2 = V.cat2 || 'Other', pid = V.pid;
  if (part && part >= total0) return toast('The part must be smaller than the total');
  if (part && total0 > pocket(pid).v) return toast('Not enough cash in ' + pocket(pid).name);
  // The save below reads the amount from the form, so the form is changed too.
  const box = document.getElementById('amt'), use = (n) => { V.amt = String(n); if (box) box.value = V.amt; };
  if (part) use(total0 - part);
  saveBeforeSplit();
  if (V.screen !== 'home') { if (part) use(total0); return; }
  if (part) { change({ [pid]: -part }); addTx(cat2, cat2, -part, pid); save(); }
};

/* ---------- pockets in other currencies ---------- */
SCREENS.fxpockets = () => ['Currency pockets', `<span class="muted">For balances you keep elsewhere. You update them yourself; they are not part of the DA total.</span>
  ${P().wallets.map((w) => line(esc(w.name), `${w.v.toLocaleString('en-US')} ${w.cur}`, rateOf(w.cur) ? `≈ ${money(Math.round(w.v * rateOf(w.cur)))}` : '',
    `${dec('w' + w.id, 'New balance')}<div class="two"><button class="btn" data-a="setWallet" data-v="${w.id}">Update</button>${remove('wallets', w.id)}</div>`)).join('')}
  <div class="card"><b>New currency pocket</b>${field('wn', 'Name')}${pick('cur', FX.map((c) => [c, c]), curOf())}${dec('wv', 'Balance')}<button class="btn" data-a="addWallet">Add</button></div>`];
ACTIONS.addWallet = () => { const name = val('wn').trim(); if (!name) return toast('Enter a name'); push('wallets', { name, cur: curOf(), v: decimalOf('wv') }); clearFields('wn', 'wv'); };
ACTIONS.setWallet = (v) => { const w = P().wallets.find((x) => x.id === +v), raw = val('w' + v); if (raw === '') return toast('Enter an amount'); w.v = Number(raw.replace(',', '.')) || 0; save(); clearFields('w' + v); };

/* ---------- a pocket shared with another Kesh user ---------- */
let shared = [], sharedError = '';
const parseShared = (d) => {
  const f = d.fields, s = (k) => (f[k] && f[k].stringValue) || '';
  let log = [];
  try { log = JSON.parse(s('log')); } catch (e) {}
  return { id: d.name.split('/').pop(), name: s('name'), owner: s('owner'), ownerName: s('ownerName'), guestName: s('guestName'), balance: Number(f.balance && f.balance.integerValue) || 0, log: Array.isArray(log) ? log : [], version: d.updateTime };
};
async function loadShared() {
  if (!auth || !cloud.apiKey) return;
  try {
    const rows = await authed(base() + ':runQuery', 'POST', { structuredQuery: { from: [{ collectionId: 'pockets' }], where: { fieldFilter: { field: { fieldPath: 'members' }, op: 'ARRAY_CONTAINS', value: str(auth.uid) } } } });
    shared = rows.filter((r) => r.document).map((r) => parseShared(r.document)); sharedError = '';
  } catch (e) { sharedError = e.status === 403 ? 'Publish the new database rules to switch this on.' : e.status ? e.message : 'No internet connection'; }
  if (!locked && V.screen === 'shared') { keep(); render(); }
}
SCREENS.shared = () => {
  if (!auth || !D.username) return ['Shared pocket', '<div class="empty"><span>Sign in and choose a username first.</span></div><button class="btn" data-a="go" data-v="account">Account and cloud backup</button>'];
  return ['Shared pocket', `${sharedError ? `<span class="late">${esc(sharedError)}</span>` : ''}<button class="link" data-a="sharedReload">Refresh</button>
    ${shared.map((s) => `<div class="card"><div class="row"><span class="grow"><b>${esc(s.name)}</b><br><span class="muted">@${esc(s.ownerName)} · @${esc(s.guestName)}</span></span><b>${money(s.balance)}</b></div>
      ${field('s' + s.id, 'Amount (DA)', true)}<div class="two"><button class="btn" data-a="sharedMove" data-v="${esc(s.id)}:1">Put in</button><button class="ghost" data-a="sharedMove" data-v="${esc(s.id)}:-1">Take out</button></div>
      ${s.log.slice(0, 8).map((x) => `<div class="row"><span class="muted">@${esc(x.who)} · ${day(Number(x.at))}</span><b>${signed(Number(x.v) || 0)}</b></div>`).join('')}</div>`).join('')}
    <div class="card"><b>New shared pocket</b>${field('sname', 'Pocket name')}${field('suser', 'Their username')}<button class="btn" data-a="sharedNew">Create</button></div>`];
};
ACTIONS.sharedReload = () => { loadShared(); };
ACTIONS.sharedNew = () => online(async () => {
  const name = val('sname').trim(), user = val('suser').trim().replace(/^@/, '').toLowerCase();
  if (!name || !/^[a-z0-9_.]{3,20}$/.test(user) || user === D.username) return toast('Enter a name and their username');
  await claim(D.username);
  let guest;
  try { guest = (await authed(`${base()}/usernames/${encodeURIComponent(user)}`)).fields.uid.stringValue; } catch (e) { if (e.status === 404) return toast('No user called ' + user); throw e; }
  await authed(`${base()}/pockets`, 'POST', { fields: { name: str(name), owner: str(auth.uid), ownerName: str(D.username), guest: str(guest), guestName: str(user),
    members: { arrayValue: { values: [str(auth.uid), str(guest)] } }, balance: int(0), log: str('[]'), updated: int(Date.now()) } });
  clearFields('sname', 'suser'); await loadShared();
});
ACTIONS.sharedMove = (v) => online(async () => {
  const [id, sign] = v.split(':'), s = shared.find((x) => x.id === id), a = amount('s' + id), move = a * Number(sign);
  if (!a) return toast('Enter an amount');
  if (s.balance + move < 0) return toast('Not enough in the shared pocket');
  const wallet = D.pockets[0];
  if (move > 0 && wallet.v < a) return toast('Not enough cash in ' + wallet.name);
  const log = JSON.stringify([{ who: D.username, v: move, at: Date.now() }, ...s.log].slice(0, 40));
  const mask = ['balance', 'log', 'updated'].map((f) => 'updateMask.fieldPaths=' + f).join('&');
  try {
    // The write is refused if the other person changed the pocket in the meantime.
    await authed(`${base()}/pockets/${encodeURIComponent(id)}?${mask}&currentDocument.updateTime=${encodeURIComponent(s.version)}`, 'PATCH', { fields: { balance: int(s.balance + move), log: str(log), updated: int(Date.now()) } });
  } catch (e) { await loadShared(); if (e.status === 400 || e.status === 409) return toast('It changed just now. Try again.'); throw e; }
  change({ [wallet.id]: -move }); addTx(s.name, 'Adjustment', -move, wallet.id); save(); clearFields('s' + id); await loadShared();
});

/* ---------- reports for any period, the year, and tags ---------- */
SCREENS.report = () => {
  V.d1 = V.d1 || today().slice(0, 8) + '01'; V.d2 = V.d2 || today();
  const rows = D.txs.filter((t) => isoDay(t.at) >= V.d1 && isoDay(t.at) <= V.d2);
  const sum = (sign) => rows.filter((t) => real(t) && t.v * sign > 0).reduce((a, t) => a + Math.abs(t.v), 0);
  return ['PDF report', `<div class="card">${dateBox('d1', 'From')}${dateBox('d2', 'To')}<button class="ghost" data-a="showReport">Show</button></div>
    <div class="two"><div class="white">Income<br><b>${money(sum(1))}</b></div><div class="purple">Spent<br><b>${money(sum(-1))}</b></div></div>
    <button class="btn" data-a="periodPdf">Save as PDF (${rows.length})</button>`];
};
ACTIONS.showReport = () => {};
ACTIONS.periodPdf = () => {
  if (!nativeHas('printReport')) return needsApp();
  const rows = D.txs.filter((t) => isoDay(t.at) >= V.d1 && isoDay(t.at) <= V.d2), x = (s) => esc(tr(String(s)));
  Android.printReport(`<html dir="${LANG === 'ar' ? 'rtl' : 'ltr'}"><body style="font-family:sans-serif"><h2>Kesh · ${esc(V.d1)} → ${esc(V.d2)}</h2><table style="width:100%;border-collapse:collapse">
    ${rows.map((t) => `<tr style="border-bottom:1px solid #ddd"><td>${isoDay(t.at)}</td><td>${x(t.note || t.title)}</td><td>${x(t.cat)}</td><td style="text-align:end">${x(num(t.v))}</td></tr>`).join('')}</table></body></html>`, 'Kesh report');
};
SCREENS.year = () => {
  const y = new Date().getFullYear() - (+V.back || 0), rows = D.txs.filter((t) => real(t) && new Date(t.at).getFullYear() === y);
  const months = Array.from({ length: 12 }, (_, m) => ({ m, in: 0, out: 0 }));
  rows.forEach((t) => (months[new Date(t.at).getMonth()][t.v > 0 ? 'in' : 'out'] += Math.abs(t.v)));
  const income = months.reduce((a, m) => a + m.in, 0), out = months.reduce((a, m) => a + m.out, 0), max = Math.max(1, ...months.flatMap((m) => [m.in, m.out]));
  const label = (m) => new Date(y, m, 1).toLocaleDateString('en-GB', { month: 'short' });
  const top = (k) => [...months].sort((a, b) => b[k] - a[k])[0];
  return ['Year in numbers', `<div class="row"><button class="ghost" data-a="yearBack" data-v="1">‹</button><b>${y}</b><button class="ghost" data-a="yearBack" data-v="-1">›</button></div>
    <div class="two"><div class="white">Income<br><b>${money(income)}</b></div><div class="purple">Spent<br><b>${money(out)}</b></div></div>
    <div class="card"><div class="months">${months.map((m) => `<div><span><i style="height:${m.in / max * 100}%;background:#72E0A8"></i><i style="height:${m.out / max * 100}%;background:var(--acc2)"></i></span><small>${label(m.m)[0]}</small></div>`).join('')}</div></div>
    <div class="card"><div class="row"><span class="muted">Saved this year</span><b>${money(income - out)}</b></div>
    ${out ? `<div class="row"><span class="muted">Highest spending</span><b>${label(top('out').m)} · ${money(top('out').out)}</b></div>` : ''}
    ${income ? `<div class="row"><span class="muted">Highest income</span><b>${label(top('in').m)} · ${money(top('in').in)}</b></div>` : ''}</div>`];
};
ACTIONS.yearBack = (v) => { V.back = Math.max(0, (+V.back || 0) + Number(v)); };
SCREENS.tags = () => {
  const tags = {};
  D.txs.forEach((t) => (t.note || '').match(/#[\p{L}\p{N}_]+/gu)?.forEach((g) => (tags[g] = tags[g] || []).push(t)));
  return ['Tags', `<span class="muted">Write #work or #family in a note to group expenses.</span>${pick('tag', Object.keys(tags).map((g) => [g, g]), V.tag)}
    ${tags[V.tag] ? `<div class="card"><div class="row"><b>${esc(V.tag)}</b><b>${signed(tags[V.tag].reduce((a, t) => a + t.v, 0))}</b></div>${tags[V.tag].map(txRow).join('')}</div>` : ''}`];
};

/* ---------- look: black theme, text size, home order ---------- */
const LANGS = [['en', 'English'], ['ar', 'العربية'], ['fr', 'Français'], ['es', 'Español'], ['de', 'Deutsch'], ['it', 'Italiano'], ['tr', 'Türkçe']];
const applyThemeBefore = applyTheme;
applyTheme = () => {
  applyThemeBefore();
  const black = theme.mode === 'black';
  document.documentElement.classList.toggle('black', black);
  if (black && window.Android && Android.setBars) Android.setBars('#000000', false);
};
const zoom = () => Number(stored('kesh.zoom')) || 100;
const applyZoom = () => { if (nativeHas('setTextZoom')) Android.setTextZoom(zoom()); };
SCREENS.appearance = () => ['Appearance', `<div class="card"><b>Theme</b>${chipRow('themeMode', [['dark', 'Dark'], ['black', 'Black'], ['light', 'Light']], theme.mode)}
    <div class="swatches">${Object.entries(ACCENTS).map(([k, [c]]) => `<button aria-label="${k}" class="${theme.accent === k ? 'on' : ''}" style="background:${c}" data-a="accent" data-v="${k}"></button>`).join('')}</div></div>
  <div class="card"><b>Text size</b>${chipRow('textZoom', [[100, 'Normal'], [112, 'Large'], [125, 'Larger']], zoom())}</div>
  <div class="card"><b>Language · اللغة</b>${chipRow('lang', LANGS, LANG)}</div>`];
ACTIONS.textZoom = (v) => { if (!nativeHas('setTextZoom')) return needsApp(); keepIt('kesh.zoom', v); applyZoom(); };
ACTIONS.lang = (v) => { keepIt('kesh.lang', v); location.reload(); };
function orderCards() {
  (P().order || '').split(',').concat(Object.keys(CARDS)).filter((k, i, a) => CARDS[k] && a.indexOf(k) === i)
    .forEach((k) => { const label = CARDS[k]; delete CARDS[k]; CARDS[k] = label; });
}
SCREENS.customize = () => ['Home screen', `<span class="muted">Choose what appears on the home screen.</span>
  ${Object.entries(CARDS).map(([k, label]) => `<div class="card"><div class="row"><b class="grow">${label}</b><button class="ib" aria-label="Move up" data-a="cardUp" data-v="${k}">↑</button><button data-a="toggleCard" data-v="${k}" aria-label="${label}"><i class="switch ${shows(k) ? 'on' : ''}" style="display:block"></i></button></div></div>`).join('')}`];
ACTIONS.cardUp = (k) => {
  const keys = Object.keys(CARDS), i = keys.indexOf(k);
  if (i > 0) { [keys[i - 1], keys[i]] = [keys[i], keys[i - 1]]; P().order = keys.join(','); save(); orderCards(); }
};
const homeBeforeBeta = SCREENS.home;
SCREENS.home = () => {
  orderCards();
  const [t, body] = homeBeforeBeta();
  const wallets = P().wallets.map((w) => `<button class="row card goal" data-a="go" data-v="fxpockets"><span class="grow"><b>${esc(w.name)}</b></span><b>${D.hide ? '•••••' : w.v.toLocaleString('en-US')} ${w.cur}</b></button>`).join('');
  return [t, body.replace('<button class="link" data-a="go" data-v="customize">', wallets + '<button class="link" data-a="go" data-v="customize">')];
};

/* ---------- lock after a delay, and the quick-add notification ---------- */
const delay = () => Number(stored('kesh.lockAfter')) || 0;
const lockNow = window.lockApp;
let hiddenAt = 0;
window.lockApp = () => { hiddenAt = Date.now(); if (D.pin && delay()) { wasAway = true; sync(false); } else lockNow(); };
const resumeBeforeBeta = window.resumeApp;
window.resumeApp = () => {
  if (D.pin && delay() && hiddenAt && Date.now() - hiddenAt > delay() * 1000) { locked = true; typed = ''; bioAsked = false; }
  hiddenAt = 0;
  resumeBeforeBeta(); autoCopy();
};
const securityBefore = SCREENS.security;
SCREENS.security = () => { const [t, body] = securityBefore(); return [t, body + (D.pin ? `<div class="card"><b>Lock after leaving Kesh</b>${chipRow('lockAfter', [[0, 'At once'], [60, '1 minute'], [300, '5 minutes']], delay())}</div>` : '')]; };
ACTIONS.lockAfter = (v) => keepIt('kesh.lockAfter', v);
const quickOn = () => !!stored('kesh.quickNote');
const applyQuick = () => { if (nativeHas('setQuickNote')) Android.setQuickNote(quickOn(), tr('Spend'), tr('Add money')); };
const shortcutsBefore = SCREENS.shortcuts;
SCREENS.shortcuts = () => { const [t, body] = shortcutsBefore(); return [t, body.replace('<div class="group">', '<div class="group">' + toggle('quickNote', 'Quick add notification', 'Spend and Add money buttons stay in your notifications', quickOn()))]; };
ACTIONS.quickNote = () => { if (!nativeHas('setQuickNote')) return needsApp(); keepIt('kesh.quickNote', quickOn() ? '' : '1'); applyQuick(); };

/* ---------- tools: search, recent, and the new pages ---------- */
TOOLS['MONEY IN'].push(['fxpockets', 'Currency pockets', 'wallet']);
TOOLS.SAVING.push(['shared', 'Shared pocket', 'user']);
TOOLS.MORE.unshift(['year', 'Year in numbers', 'chart'], ['report', 'PDF report', 'out'], ['tags', 'Tags', 'dots'], ['trash', 'Trash', 'bill']);
const recentTools = () => stored('kesh.recent').split(',').filter(Boolean);
const toolsBefore = SCREENS.tools;
SCREENS.tools = () => {
  const [t, body] = toolsBefore(), all = Object.values(TOOLS).flat(), recent = recentTools().map((s) => all.find((x) => x[0] === s)).filter(Boolean);
  const top = `<input id="toolq" aria-label="Search tools" placeholder="Search tools" value="${esc(V.toolq || '')}">`;
  const recentRow = recent.length && !V.editFav ? `<span class="section recent">RECENT</span><div class="chips often recent">${recent.map(([s, l]) => `<button data-a="go" data-v="${s}">${l}</button>`).join('')}</div>` : '';
  return [t, top + recentRow + body.replace('<button class="ghost" data-a="printReport">Monthly report (PDF)</button>', '')];
};
const filterTools = () => {
  const q = (V.toolq || '').trim().toLowerCase();
  document.querySelectorAll('.tiles').forEach((box) => {
    let any = false;
    box.querySelectorAll('.tile').forEach((el) => { const hit = !q || el.textContent.toLowerCase().includes(q); el.hidden = !hit; any = any || hit; });
    box.hidden = !any; box.previousElementSibling.hidden = !any;
  });
  document.querySelectorAll('.recent').forEach((el) => (el.hidden = !!q));
};
document.addEventListener('input', (e) => { if (e.target.id === 'toolq') { V.toolq = e.target.value; filterTools(); } });
const goBeforeBeta = ACTIONS.go;
ACTIONS.go = (v, el) => {
  if (V.screen === 'tools' && Object.values(TOOLS).flat().some((x) => x[0] === v)) keepIt('kesh.recent', [v, ...recentTools().filter((x) => x !== v)].slice(0, 4).join(','));
  goBeforeBeta(v, el);
  if (v === 'shared') loadShared();
};

/* ---------- a short tour, once ---------- */
const TOUR = [['plus', 'A new look', 'Smoother screens, a floating bar and a black theme under Appearance.'], ['user', 'Say it', 'Tap the microphone on the amount screen and say "coffee 150".'],
  ['wallet', 'Your money, safer', 'Full backups with receipt photos, a weekly copy, and a trash for mistakes.'], ['tools', 'Find anything', 'Search in Tools, and pick your favourites.']];
let tourAt = stored('kesh.tour') ? -1 : 0;
ACTIONS.tourNext = () => { tourAt = tourAt >= TOUR.length - 1 ? -1 : tourAt + 1; if (tourAt < 0) keepIt('kesh.tour', '1'); };
ACTIONS.tourSkip = () => { tourAt = -1; keepIt('kesh.tour', '1'); };

/* ---------- navigation and transitions ---------- */
const BETA_PARENT = { trash: 'tools', fxpockets: 'tools', shared: 'tools', report: 'tools', year: 'tools', tags: 'tools' };
const backBeforeBeta = window.goBack;
window.goBack = () => {
  if (!locked && tourAt >= 0) { ACTIONS.tourSkip(); render(); return true; }
  if (!locked && !party && !stage && BETA_PARENT[V.screen]) { go(BETA_PARENT[V.screen]); return true; }
  return backBeforeBeta();
};
const DEPTH = (s) => (['home', 'stats', 'debts', 'tools'].includes(s) ? 0 : ['settings', 'tx', 'goals', 'history', 'pocket'].includes(s) ? 1 : 2);
let lastScreen = '';
const renderBeforeBeta = render;
render = () => {
  if (shortcut === 'voice' && !locked && D.ready) { shortcut = ''; go('add'); ACTIONS.listen('tx'); return; }
  if (V.screen !== lastScreen) { document.documentElement.dataset.dir = DEPTH(V.screen) < DEPTH(lastScreen) ? 'back' : DEPTH(V.screen) > DEPTH(lastScreen) ? 'forward' : 'side'; lastScreen = V.screen; }
  renderBeforeBeta();
  if (locked) return;
  if (V.screen === 'tools' && V.toolq) filterTools();
  if (tourAt >= 0 && D.ready && V.screen === 'home') {
    const [icon, title, text] = TOUR[tourAt];
    document.getElementById('app').insertAdjacentHTML('beforeend', `<div class="modal"><div class="dialog tour" role="dialog" aria-label="${title}"><span class="ic">${svg(icon)}</span><b>${title}</b><p>${text}</p>
      <div class="dots">${TOUR.map((_, i) => `<i class="${i === tourAt ? 'on' : ''}"></i>`).join('')}</div><button class="btn" data-a="tourNext">${tourAt === TOUR.length - 1 ? 'Start' : 'Next'}</button><button class="link" data-a="tourSkip">Skip</button></div></div>`);
  }
};
applyTheme();
applyZoom();
applyQuick();
render();
setTimeout(() => autoCopy(), 2000);

[['Use 4 characters or more', 'استعمل 4 أحرف أو أكثر'], ['Wrong password', 'كلمة سر خاطئة'], ['This backup has a password', 'هذه النسخة محمية بكلمة سر'], ['Password', 'كلمة السر'], ['Password (optional)', 'كلمة سر (اختياري)'], ['Open backup', 'فتح النسخة'],
  ['Weekly automatic copy', 'نسخة أسبوعية تلقائية'], ['Saved when you open Kesh, once a week. The last 4 copies are kept, without a password.', 'تحفظ عند فتح Kesh مرة في الأسبوع. تبقى آخر 4 نسخ دون كلمة سر.'], ['Copy now', 'انسخ الآن'], ['Turn off', 'إيقاف'], ['Choose a folder', 'اختر مجلداً'],
  ['Restored', 'تم الاسترجاع'], ['Deleted · Undo', 'حُذفت · تراجع'], ['Trash', 'سلة المحذوفات'], ['Deleted transactions stay here for 30 days.', 'تبقى العمليات المحذوفة هنا 30 يوماً.'], ['Nothing here.', 'لا شيء هنا.'],
  ['Second category', 'التصنيف الثاني'], ['Amount of this part (DA)', 'مبلغ هذا الجزء (دج)'], ['Split over two categories', 'قسمها على تصنيفين'], ['The part must be smaller than the total', 'يجب أن يكون الجزء أقل من المجموع'],
  ['Currency pockets', 'جيوب بالعملة'], ['For balances you keep elsewhere. You update them yourself; they are not part of the DA total.', 'لأرصدة تحتفظ بها خارج Kesh. تحدثها بنفسك ولا تدخل في مجموع الدينار.'], ['New balance', 'الرصيد الجديد'], ['Update', 'تحديث'], ['New currency pocket', 'جيب عملة جديد'], ['Balance', 'الرصيد'],
  ['Shared pocket', 'جيب مشترك'], ['Sign in and choose a username first.', 'سجل الدخول واختر اسم مستخدم أولاً.'], ['Publish the new database rules to switch this on.', 'انشر قواعد قاعدة البيانات الجديدة لتفعيلها.'], ['Put in', 'إيداع'], ['Take out', 'سحب'], ['New shared pocket', 'جيب مشترك جديد'], ['Their username', 'اسم مستخدم الطرف الآخر'], ['Create', 'إنشاء'], ['Enter a name and their username', 'أدخل اسماً واسم مستخدمه'], ['Not enough in the shared pocket', 'لا يكفي ما في الجيب المشترك'], ['It changed just now. Try again.', 'تغير للتو. حاول مجدداً.'], ['Refresh', 'تحديث'],
  ['PDF report', 'تقرير PDF'], ['From', 'من'], ['To', 'إلى'], ['Year in numbers', 'السنة بالأرقام'], ['Saved this year', 'المدخر هذه السنة'], ['Highest spending', 'أعلى صرف'], ['Highest income', 'أعلى دخل'], ['Tags', 'الوسوم'], ['Write #work or #family in a note to group expenses.', 'اكتب #عمل أو #عائلة في الملاحظة لتجميع المصاريف.'],
  ['Black', 'أسود'], ['Text size', 'حجم الخط'], ['Normal', 'عادي'], ['Large', 'كبير'], ['Larger', 'أكبر'], ['Move up', 'للأعلى'], ['Lock after leaving Kesh', 'القفل بعد الخروج'], ['At once', 'فوراً'], ['1 minute', 'دقيقة'], ['5 minutes', '5 دقائق'],
  ['Quick add notification', 'إشعار الإضافة السريعة'], ['Spend and Add money buttons stay in your notifications', 'زرا الصرف والإضافة في الإشعارات'], ['Search tools', 'ابحث في الأدوات'], ['RECENT', 'الأخيرة'],
  ['A new look', 'شكل جديد'], ['Smoother screens, a floating bar and a black theme under Appearance.', 'انتقالات أنعم وشريط عائم وثيم أسود في المظهر.'], ['Say it', 'قلها'], ['Tap the microphone on the amount screen and say "coffee 150".', 'اضغط الميكروفون في شاشة المبلغ وقل "قهوة 150".'], ['Your money, safer', 'مالك أكثر أماناً'], ['Full backups with receipt photos, a weekly copy, and a trash for mistakes.', 'نسخ كاملة مع صور الوصولات ونسخة أسبوعية وسلة للأخطاء.'], ['Find anything', 'اعثر على أي شيء'], ['Search in Tools, and pick your favourites.', 'ابحث في الأدوات واختر المفضلة.'], ['Next', 'التالي'], ['Skip', 'تخطي']
].forEach(([en, ar]) => L(en, ar));
render();

localisePatterns();
