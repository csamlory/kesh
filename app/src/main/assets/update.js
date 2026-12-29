// In-app updates from this repository's GitHub releases, shown full screen.
const RELEASES = 'https://api.github.com/repos/csamlory/kesh/releases/latest';
const SEEN = 'kesh.seenVersion';
let update = null, stage = null, progress = 0, checkedAt = 0, offered = 0, wanted = false;
const version = () => (window.Android && Android.versionCode ? Android.versionCode() : 0);
const versionText = () => (window.Android && Android.versionName ? Android.versionName() : String(version()));

async function checkUpdate(manual) {
  if (!version() || (!manual && !wanted && Date.now() - checkedAt < 36e5)) return;
  try {
    const res = await fetch(RELEASES, { headers: { Accept: 'application/vnd.github+json' } });
    if (!res.ok) throw new Error();
    const r = await res.json();
    checkedAt = Date.now();
    const n = Number(String(r.tag_name).replace(/^v/, ''));
    update = n > version() ? { n, label: String(r.name || '').replace('Kesh ', ''), notes: String(r.body || '') } : null;
    // Offer each new version full screen once; after "Later" the home card remains.
    if (update && !stage && (manual || wanted || offered !== n)) { stage = 'available'; offered = n; }
    if (manual && !update) toast('You have the latest version');
    wanted = false;
    render();
  } catch (e) { if (manual) toast('Could not check for updates'); }
}

const STEP = { downloading: 0, installing: 1, done: 3 };
function screenText() {
  const label = update ? esc(update.label) : '';
  return {
    available: ['Version ' + label + ' is here', 'You are on ' + esc(versionText()) + '. Your data stays on your phone.', ['startUpdate', 'Update now'], ['closeUpdate', 'Later']],
    downloading: ['Downloading <span id="pct">' + progress + '</span>%', 'Keep Kesh open until it finishes.', null, ['cancelUpdate', 'Cancel']],
    installing: ['Almost there', 'Tap Install when Android asks you.', null, ['closeUpdate', 'Cancel']],
    done: ['You are up to date', 'Kesh ' + esc(versionText()) + ' is ready to use.', ['closeUpdate', 'Open Kesh'], null],
    failed: ['Download stopped', 'Check your internet connection and try again.', ['startUpdate', 'Try again'], ['closeUpdate', 'Back to Kesh']]
  }[stage];
}
let drawn = '';
function drawUpdate() {
  const box = document.getElementById('upd');
  // The offer waits behind the PIN screen.
  const show = stage && !(locked && (stage === 'available' || stage === 'done'));
  box.hidden = !show;
  if (!show) { drawn = ''; return; }
  if (drawn === stage) {
    if (stage === 'downloading') {
      document.getElementById('pct').textContent = progress;
      document.getElementById('ring').style.strokeDashoffset = 679 * (1 - progress / 100);
    }
    return;
  }
  drawn = stage;
  const [title, subtitle, main, second] = screenText(), at = STEP[stage];
  const ring = stage === 'downloading' || stage === 'done'
    ? `<svg class="ring" viewBox="0 0 240 240" aria-hidden="true"><circle cx="120" cy="120" r="108"/><circle id="ring" cx="120" cy="120" r="108" style="stroke-dashoffset:${679 * (1 - (stage === 'done' ? 100 : progress) / 100)}"/></svg>` : '';
  box.innerHTML = `<div class="eyebrow">KESH UPDATE</div>
    <div class="orb"><i class="halo"></i>${ring}${stage === 'installing' ? '<i class="spin"></i>' : ''}<span class="float ${stage === 'failed' ? 'off' : ''}">${logo(120)}</span></div>
    <h1>${title}</h1><p role="status">${subtitle}</p>
    ${stage === 'available' && update.notes ? `<div class="news"><b>WHAT'S NEW</b>${update.notes.slice(0, 300).split(';').map((l) => `<div><i>●</i>${esc(l.trim())}</div>`).join('')}</div>` : ''}
    ${at !== undefined ? `<div class="steps">${['Download', 'Install', 'Done'].map((s, i) => `<span class="${i <= at ? 'on' : ''}"><i></i>${s}</span>`).join('')}</div>` : ''}
    <div class="space"></div>
    ${stage === 'available' && window.Android && Android.canReopen && !Android.canReopen() ? '<button class="quiet" data-a="askReopen">Open Kesh automatically after installing</button>' : ''}
    ${main ? `<button class="btn" data-a="${main[0]}">${main[1]}</button>` : ''}${second ? `<button class="quiet" data-a="${second[0]}">${second[1]}</button>` : ''}`;
}

ACTIONS.startUpdate = () => { stage = 'downloading'; progress = 0; Android.installUpdate(update.n); };
ACTIONS.cancelUpdate = () => { Android.cancelUpdate(); stage = null; };
ACTIONS.closeUpdate = () => { stage = null; };
ACTIONS.checkUpdate = () => { checkUpdate(true); };
window.updateProgress = (p) => { if (stage === 'downloading') { progress = p; drawUpdate(); } };
window.updateInstalling = () => { stage = 'installing'; drawUpdate(); };
window.updateFailed = () => { if (stage) { stage = 'failed'; drawUpdate(); } };
window.updateStopped = (message) => { stage = null; if (message) toast(message); render(); };

// Tapping the notification opens the update screen.
function fromNotification() {
  if (window.Android && Android.takeOpenUpdate && Android.takeOpenUpdate()) { wanted = true; checkUpdate(); }
}

const settingsBeforeUpdate = SCREENS.settings;
SCREENS.settings = () => { const [t, body] = settingsBeforeUpdate(); return [t, body + (version() ? `<button class="ghost" data-a="checkUpdate">Check for updates · version ${esc(versionText())}</button>` : '')]; };

const settingsBeforeReopen = SCREENS.settings;
SCREENS.settings = () => {
  const [t, body] = settingsBeforeReopen();
  if (!window.Android || !Android.canReopen) return [t, body];
  return [t, `${body}<div class="card"><b>Reopen after updating</b><span class="muted">Android asks for the permission to display over other apps before an app may open itself.</span>
    <button class="ghost" data-a="askReopen">${Android.canReopen() ? 'Automatic reopening: On' : 'Turn on automatic reopening'}</button></div>`];
};
ACTIONS.askReopen = () => { Android.askReopen(); };

const renderBeforeUpdate = render;
render = () => {
  renderBeforeUpdate();
  if (!locked && update && ['home', 'settings'].includes(V.screen)) document.querySelector('main').insertAdjacentHTML('afterbegin',
    `<div class="card update" id="update"><b>Update available · version ${esc(update.label)}</b><button class="btn" data-a="startUpdate">Update</button></div>`);
  drawUpdate();
};
const resumeBeforeUpdate = window.resumeApp;
// Redraws the offer, so the automatic-opening link goes away once the permission is given.
window.resumeApp = () => { drawn = ''; resumeBeforeUpdate(); fromNotification(); checkUpdate(); };
const backBeforeUpdate = window.goBack;
window.goBack = () => {
  if (!stage || document.getElementById('upd').hidden) return backBeforeUpdate();
  if (stage !== 'downloading') { stage = null; render(); }
  return true;
};

if (version()) {
  const seen = Number(localStorage.getItem(SEEN));
  if (seen ? seen < version() : D.ready) stage = 'done';
  localStorage.setItem(SEEN, String(version()));
}
fromNotification();
checkUpdate();
