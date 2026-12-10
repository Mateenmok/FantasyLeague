const corporation = new URLSearchParams(location.search).get('corporation');
const registry = '../index.html' + (corporation ? '#' + encodeURIComponent(corporation) : '');
const access = document.querySelector('#studio-access');
access.querySelector('a').href = registry;
const back = document.querySelector('#registry-link');
back.href = '../hub/index.html?corporation=' + encodeURIComponent(corporation);


document.querySelector('.return-district').href = back.href;

async function enter() {
  const gm = ProsperaGM.session(corporation);
  if (!gm) { location.replace(registry); return; }
  try {
    const profile = await ProsperaGM.profile(gm);
    const { startStudio } = await import('./app.js');
    access.hidden = true;
    document.querySelector('main').hidden = false;
    await startStudio(gm, profile);
  } catch (error) {
    if (error.code === '42501') {
      ProsperaGM.signOut();
      location.replace(registry);
      return;
    }
    document.querySelector('main').hidden = true;
    access.hidden = false;
    access.querySelector('p').textContent = 'Could not open GM Studio. Reload to try again.';
  }
}
window.addEventListener('pageshow', event => { if (event.persisted) location.reload(); });
enter();
