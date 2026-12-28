// Profile screen: photo, name and username.
const PHOTO = /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/;
const photo = () => (PHOTO.test(D.photo || '') ? D.photo : '');
const face = (src, name) => (src ? `<img src="${src}" alt="">` : esc((name[0] || 'K').toUpperCase()));

SCREENS.profile = () => {
  const src = V.photo ?? photo();
  return ['Edit profile', `<div class="total"><span class="avatar big">${face(src, userName())}</span>
      <button class="link" data-a="pickPhoto">Change photo</button>
      ${src ? '<button class="danger" data-a="removePhoto">Remove photo</button>' : ''}</div>
    <label class="muted" for="uname">Name</label><input id="uname" placeholder="Your name" maxlength="24" value="${esc(V.uname ?? userName())}">
    <label class="muted" for="handle">Username</label><input id="handle" placeholder="username" maxlength="20" autocapitalize="none" value="${esc(V.handle ?? D.username ?? '')}">
    ${auth ? `<span class="muted">Signed in as ${esc(auth.email)}</span>` : ''}<button class="btn" data-a="saveProfile">Save</button>`];
};
ACTIONS.removePhoto = () => { V.photo = ''; };
ACTIONS.saveProfile = () => {
  const handle = val('handle').trim().replace(/^@/, '').toLowerCase();
  if (handle && !/^[a-z0-9_.]{3,20}$/.test(handle)) return toast('Username: 3-20 letters, numbers, _ or .');
  D.name = val('uname').trim(); D.username = handle;
  if (V.photo !== undefined) D.photo = V.photo;
  save(); go('settings'); toast('Profile saved');
};

// The file field lives outside the redrawn screen: returning from the gallery redraws the app,
// and a field inside the screen would be gone before it could report the chosen picture.
const picker = document.getElementById('photoFile');
ACTIONS.pickPhoto = () => { picker.value = ''; picker.click(); };
function readPicture(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader(), image = new Image();
    reader.onload = () => (image.src = reader.result);
    reader.onerror = image.onerror = reject;
    image.onload = () => resolve(image);
    reader.readAsDataURL(file);
  });
}
// The chosen picture is cropped square and shrunk, so it stays small in backups.
picker.addEventListener('change', async () => {
  if (!picker.files[0]) return;
  try {
    const image = await readPicture(picker.files[0]);
    const side = Math.min(image.naturalWidth, image.naturalHeight), canvas = document.createElement('canvas');
    canvas.width = canvas.height = 192;
    canvas.getContext('2d').drawImage(image, (image.naturalWidth - side) / 2, (image.naturalHeight - side) / 2, side, side, 0, 0, 192, 192);
    if (!locked) keep();
    V.photo = canvas.toDataURL('image/jpeg', 0.82);
    render();
  } catch (err) { toast('Could not read that picture. Try another one.'); }
});
// Keep the typed name and username when the app comes back to the front.
const resumeBeforeProfile = window.resumeApp;
window.resumeApp = () => { if (!locked && V.screen === 'profile') keep(); resumeBeforeProfile(); };

const settingsBeforeProfile = SCREENS.settings;
SCREENS.settings = () => {
  const [t, body] = settingsBeforeProfile();
  return [t, `<button class="row card goal" data-a="go" data-v="profile"><span class="avatar">${face(photo(), userName())}</span>
    <span class="grow"><b>${esc(userName() || 'Your profile')}</b><br><span class="muted">${D.username ? '@' + esc(D.username) : 'Edit profile'}</span></span><b>›</b></button>${body}`];
};

const renderBeforeProfile = render;
render = () => {
  renderBeforeProfile();
  const avatar = document.querySelector('header .avatar');
  if (avatar && photo()) avatar.innerHTML = face(photo(), '');
};
const backBeforeProfile = window.goBack;
window.goBack = () => { if (!locked && !party && V.screen === 'profile') { go('settings'); return true; } return backBeforeProfile(); };
render();
