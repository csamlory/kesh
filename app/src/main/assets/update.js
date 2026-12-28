// In-app updates from this repository's GitHub releases.
const RELEASES = 'https://api.github.com/repos/csamlory/kesh/releases/latest';
let update = null, progress = -1, later = false, checkedAt = 0;
const version = () => (window.Android && Android.versionCode ? Android.versionCode() : 0);

async function checkUpdate(manual) {
  if (!version() || (!manual && Date.now() - checkedAt < 36e5)) return;
  try {
    const res = await fetch(RELEASES, { headers: { Accept: 'application/vnd.github+json' } });
    if (!res.ok) throw new Error();
    const r = await res.json();
    checkedAt = Date.now();
    const n = Number(String(r.tag_name).replace(/^v/, ''));
    update = n > version() ? { n, label: String(r.name || '').replace('Kesh ', ''), notes: r.body || '' } : null;
    if (manual) { later = false; toast(update ? 'Update available' : 'You have the latest version'); }
    render();
  } catch (e) { if (manual) toast('Could not check for updates'); }
}

const updateCard = () => `<div class="card update" id="update"><b>Update available · version ${esc(update.label)}</b><span class="muted">${esc(update.notes.slice(0, 200))}</span>
  ${progress >= 0 ? `<div class="bar"><i style="width:${progress}%"></i></div><span class="muted">Downloading ${progress}%</span>`
    : '<div class="two"><button class="btn" data-a="installUpdate">Update</button><button class="ghost" data-a="laterUpdate">Later</button></div>'}</div>`;
ACTIONS.installUpdate = () => { progress = 0; Android.installUpdate(update.n); };
ACTIONS.laterUpdate = () => { later = true; };
ACTIONS.checkUpdate = () => { checkUpdate(true); };
window.updateProgress = (p) => { progress = p; render(); };
window.updateStopped = (message) => { progress = -1; if (message) toast(message); render(); };

const settingsBeforeUpdate = SCREENS.settings;
SCREENS.settings = () => { const [t, body] = settingsBeforeUpdate(); return [t, body + (version() ? `<button class="ghost" data-a="checkUpdate">Check for updates · version ${esc(Android.versionName ? Android.versionName() : version())}</button>` : '')]; };

const renderBeforeUpdate = render;
render = () => {
  renderBeforeUpdate();
  if (!locked && update && (!later || V.screen === 'settings') && ['home', 'settings'].includes(V.screen)) document.querySelector('main').insertAdjacentHTML('afterbegin', updateCard());
};
const resumeBeforeUpdate = window.resumeApp;
window.resumeApp = () => { resumeBeforeUpdate(); checkUpdate(); };
checkUpdate();
