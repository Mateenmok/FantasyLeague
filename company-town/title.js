(() => {
  const byId = id => document.getElementById(id);
  const panel = byId('panel');
  const panelBody = byId('panel-body');
  const panelHeading = byId('panel-heading');
  const number = value => String(value).padStart(2, '0');
  const logoPath = corp => 'assets/corporations/' + corp.logo + '.webp';
  const background = corp => corp.color || '#fdfefd';
  const wide = matchMedia('(min-width: 1200px)');
  const medium = matchMedia('(min-width: 700px)');
  let first = 0;
  let channel = 0;

  function card(corp) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'corp';
    const art = document.createElement('span');
    art.className = 'corp-art';
    art.style.backgroundColor = background(corp);
    const image = new Image();
    image.src = logoPath(corp);
    image.alt = '';
    art.append(image);
    const label = document.createElement('span');
    label.className = 'corp-label';
    label.textContent = corp.name;
    button.append(art, label);
    button.addEventListener('click', () => dossier(corp));
    return button;
  }

  function showPanel(title) {
    panelHeading.textContent = title;
    panelBody.replaceChildren();
    if (!panel.open) panel.showModal();
    panelHeading.focus();
    panel.scrollTop = 0;
  }
  function directory() {
    showPanel('Corporation directory');
    const grid = document.createElement('div');
    grid.className = 'full-grid';
    grid.append(...corporations.map(card));
    panelBody.append(grid);
  }
  function dossier(corp) {
    showPanel(corp.name);
    const screen = document.createElement('div');
    screen.className = 'dossier-art';
    screen.style.backgroundColor = background(corp);
    const image = new Image();
    image.src = logoPath(corp);
    image.alt = corp.name + ' corporate logo';
    screen.append(image);
    const sector = document.createElement('p');
    sector.className = 'sector';
    sector.textContent = 'Industry / ' + corp.sector;
    const back = document.createElement('button');
    back.type = 'button';
    back.className = 'back';
    back.textContent = '← All corporations';
    back.addEventListener('click', directory);
    panelBody.append(screen, sector, back);
  }
  function shelfSize() { return wide.matches ? 6 : medium.matches ? 4 : 2; }
  function renderShelf() {
    const count = shelfSize();
    first = Math.floor(first / count) * count;
    const slice = corporations.slice(first, first + count);
    byId('shelf').replaceChildren(...slice.map(card));
    byId('page-label').textContent = number(first + 1) + '–' + number(first + slice.length) + ' / ' + number(corporations.length);
    byId('prev').disabled = byId('next').disabled = count >= corporations.length;
  }
  function page(direction) {
    const count = shelfSize();
    const pages = Math.ceil(corporations.length / count);
    first = ((first / count + direction + pages) % pages) * count;
    renderShelf();
  }
  function tune() {
    const corp = corporations[channel];
    byId('ad-logo').src = logoPath(corp);
    byId('ad-detail').style.backgroundColor = background(corp);
    byId('ad-detail').setAttribute('aria-label', 'View ' + corp.name);
    byId('ad-name').textContent = corp.name;
    byId('channel').textContent = 'CH.' + number(channel + 1);
  }
  byId('next').addEventListener('click', () => page(1));
  byId('prev').addEventListener('click', () => page(-1));
  wide.addEventListener('change', renderShelf);
  medium.addEventListener('change', renderShelf);
  byId('tune').addEventListener('click', () => { channel = (channel + 1) % corporations.length; tune(); });
  byId('ad-detail').addEventListener('click', () => dossier(corporations[channel]));
  byId('directory').addEventListener('click', directory);
  byId('briefing').addEventListener('click', () => {
    showPanel('Season briefing');
    const copy = document.createElement('div');
    copy.className = 'brief-copy';
    const lead = document.createElement('h3');
    lead.textContent = 'Welcome to Company Town.';
    const text = document.createElement('p');
    text.textContent = 'In Season 2, each PokéLeague GM owns a corporation. Look up from the train platform and you’ll see their names on every tower. Tune the city broadcast or open the directory to meet the companies behind the league.';
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'primary';
    button.textContent = 'Open corporation directory →';
    button.addEventListener('click', directory);
    copy.append(lead, text, button);
    panelBody.append(copy);
  });
  byId('close').addEventListener('click', () => panel.close());
  panel.addEventListener('click', event => { if (event.target === panel) panel.close(); });

  // A quiet two-note city hum, enabled only by the listener.
  const sound = byId('sound');
  let audio;
  if (!window.AudioContext) sound.hidden = true;
  sound.addEventListener('click', async () => {
    sound.disabled = true;
    try {
      if (!audio) {
        audio = new AudioContext();
        for (const frequency of [55, 82.41]) {
          const tone = audio.createOscillator();
          const gain = audio.createGain();
          tone.type = 'sine';
          tone.frequency.value = frequency;
          gain.gain.value = 0.034;
          tone.connect(gain).connect(audio.destination);
          tone.start();
        }
      }
      const on = sound.getAttribute('aria-pressed') !== 'true';
      await (on ? audio.resume() : audio.suspend());
      sound.setAttribute('aria-pressed', String(on));
      sound.querySelector('span').textContent = on ? 'Sound on' : 'Sound off';
    } catch { sound.hidden = true; }
    finally { sound.disabled = false; }
  });
  tune();
  renderShelf();
})();
