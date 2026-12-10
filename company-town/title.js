(() => {
  const byId = id => document.getElementById(id);
  const panel = byId('panel');
  const panelBody = byId('panel-body');
  const panelHeading = byId('panel-heading');
  const number = value => String(value).padStart(2, '0');
  const iconFolder = 'assets/Prospera-Registry-Icons/webp';
  const wide = matchMedia('(min-width: 1200px)');
  const medium = matchMedia('(min-width: 700px)');
  let first = 0;
  let channel = 0;

  function setIcon(image, corp, sizes) {
    const path = size => `${iconFolder}/${size}/${corp.id}.webp`;
    image.width = image.height = 512;
    image.sizes = sizes;
    image.srcset = [128, 256, 512].map(size => `${path(size)} ${size}w`).join(', ');
    image.src = path(256);
  }

  function card(corp) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'corp';
    button.setAttribute('aria-label', corp.name);
    const image = new Image();
    image.alt = '';
    setIcon(image, corp, '(max-width: 699px) 44vw, 220px');
    button.append(image);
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
    const briefing = document.createElement('p');
    briefing.className = 'district-briefing';
    briefing.textContent = 'In Prospera, each PokéLeague GM owns a corporation. Select a company to view its profile.';
    const grid = document.createElement('div');
    grid.className = 'full-grid';
    grid.append(...corporations.map(card));
    panelBody.append(briefing, grid);
  }
  function dossier(corp) {
    showPanel(corp.name);
    const screen = document.createElement('div');
    screen.className = 'dossier-art';
    const image = new Image();
    setIcon(image, corp, '(max-width: 480px) 82vw, 440px');
    image.alt = corp.name + ' registry artwork';
    screen.append(image);
    const sector = document.createElement('p');
    sector.className = 'sector';
    sector.textContent = 'Industry / ' + corp.sector;
    const back = document.createElement('button');
    back.type = 'button';
    back.className = 'back';
    back.textContent = '← All corporations';
    back.addEventListener('click', directory);
    const form = byId('gm-access').content.firstElementChild.cloneNode(true);
    const input = form.elements.code;
    const submit = form.querySelector('button');
    const status = form.querySelector('[role=status]');
    form.addEventListener('submit', async event => {
      event.preventDefault();
      if (submit.disabled) return;
      const gm = { corporation: corp.id, code: input.value.trim() };
      submit.disabled = true;
      status.textContent = 'Checking access…';
      try {
        await ProsperaGM.profile(gm);
        if (!form.isConnected || !panel.open) return;
        ProsperaGM.signIn(gm);
        location.assign('studio/index.html?corporation=' + encodeURIComponent(corp.id));
      } catch (error) {
        status.textContent = error.message || 'Could not open the studio. Try again.';
        input.select();
      } finally { submit.disabled = false; }
    });
    panelBody.append(screen, sector, form, back);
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
    setIcon(byId('ad-logo'), corp, '(max-width: 699px) 240px, (min-width: 1200px) 14vw, 160px');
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
  byId('close').addEventListener('click', () => panel.close());
  panel.addEventListener('click', event => { if (event.target === panel) panel.close(); });

  tune();
  renderShelf();
  const returning = corporations.find(corp => '#' + corp.id === location.hash);
  if (returning) dossier(returning);
})();
