const repository = 'oneluiz/compas-studio-releases';
const assets = document.querySelector('#release-assets');
const releaseDate = document.querySelector('#release-date');
const versions = document.querySelectorAll('[data-version]');
const quickDownloads = document.querySelectorAll('.quick-downloads');
const cardTemplate = document.querySelector('#platform-template');
const quickTemplate = document.querySelector('#quick-template');
const platforms = [
  { name: 'Mac con chip Apple', type: 'macOS / Apple Silicon', title: 'Descargar para Mac', suffix: 'macos-arm64.dmg', format: 'DMG' },
  { name: 'Mac con Intel', type: 'macOS / Intel', title: 'Descargar para Mac', suffix: 'macos-x64.dmg', format: 'DMG' },
  { name: 'Windows de 64 bits', type: 'Windows / x64', title: 'Descargar para Windows', suffix: 'windows-x64.exe', format: 'EXE' },
];
const fileSize = new Intl.NumberFormat('es', { maximumFractionDigits: 0 });

async function loadDownloads() {
  try {
    const response = await fetch('https://api.github.com/repos/' + repository + '/releases/latest', {
      signal: AbortSignal.timeout(10_000),
    });
    if (!response.ok) throw new Error();
    const release = await response.json();
    if (!/^v\d+\.\d+\.\d+$/.test(release.tag_name)) throw new Error();
    const version = release.tag_name.slice(1);
    const quickLinks = document.createDocumentFragment();

    for (const { name, type, title, suffix, format } of platforms) {
      const filename = 'Compas-Studio-' + version + '-' + suffix;
      const url = 'https://github.com/' + repository + '/releases/download/' + release.tag_name + '/' + filename;
      const asset = release.assets.find(entry =>
        entry.name === filename && entry.state === 'uploaded' && entry.browser_download_url === url);
      if (!asset) continue;

      const card = cardTemplate.content.firstElementChild.cloneNode(true);
      const link = quickTemplate.content.firstElementChild.cloneNode(true);
      for (const action of [card, link]) {
        action.href = url;
        action.setAttribute('aria-label', 'Descargar para ' + name);
      }
      card.classList.toggle('primary', suffix.endsWith('.exe'));
      card.querySelector('.platform-type').textContent = type;
      card.querySelector('.platform-title').textContent = title;
      card.querySelector('.platform-detail').textContent = Number.isSafeInteger(asset.size) && asset.size > 0
        ? format + ' · ' + fileSize.format(asset.size / 1_000_000) + ' MB' : format;
      assets.append(card);
      link.querySelector('span').textContent = name;
      quickLinks.append(link);
    }

    if (!assets.children.length) throw new Error();
    for (const container of quickDownloads) container.replaceChildren(quickLinks.cloneNode(true));
    for (const element of versions) element.textContent = release.tag_name;
    const published = new Date(release.published_at);
    if (Number.isFinite(published.getTime())) {
      releaseDate.textContent = new Intl.DateTimeFormat('es-CR', {
        day: '2-digit', month: 'short', year: 'numeric', timeZone: 'UTC',
      }).format(published);
    }
  } catch {
    versions[0].textContent = 'Ver historial';
  }
}

void loadDownloads();

const hero = document.querySelector('.hero');
const slideTrack = hero.querySelector('.slide-track');
const slides = [...hero.querySelectorAll('.hero-slide')];
const slideControls = [...hero.querySelectorAll('[data-slide]')];
const slideToggle = hero.querySelector('.slide-toggle');
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
let activeSlide = 0;
let slideTimer;
let paused = false;

function showSlide(index) {
  activeSlide = index;
  slideTrack.style.transform = 'translateX(-' + (index * 100 / slides.length) + '%)';
  slideControls.forEach((control, controlIndex) => {
    const isActive = controlIndex === index;
    control.classList.toggle('active', isActive);
    control.setAttribute('aria-current', String(isActive));
    slides[controlIndex].inert = !isActive;
  });
}

function syncCarousel() {
  window.clearInterval(slideTimer);
  slideToggle.hidden = reducedMotion.matches;
  slideToggle.textContent = paused ? 'Reanudar' : 'Pausar';
  if (paused || reducedMotion.matches || hero.matches(':hover, :focus-within')) return;
  slideTimer = window.setInterval(() => showSlide((activeSlide + 1) % slides.length), 7000);
}

slideControls.forEach(control => control.addEventListener('click', () => showSlide(Number(control.dataset.slide))));
slideToggle.addEventListener('click', () => {
  paused = !paused;
  syncCarousel();
});
for (const event of ['mouseenter', 'mouseleave', 'focusin', 'focusout']) {
  hero.addEventListener(event, () => queueMicrotask(syncCarousel));
}
reducedMotion.addEventListener('change', syncCarousel);
syncCarousel();
