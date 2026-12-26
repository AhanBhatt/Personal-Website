const root = document.documentElement;
const menu = document.querySelector('#menu');
const nav = document.querySelector('#nav');
const theme = document.querySelector('#theme');
const scene = document.querySelector('.scene');
const preview = document.querySelector('dialog');

root.classList.add('js');
document.querySelector('#year').textContent = new Date().getFullYear();

function icon(button, name) {
  button.querySelector('use').setAttribute('href', '#' + name);
}

function setMenu(open) {
  nav.classList.toggle('open', open);
  menu.setAttribute('aria-expanded', String(open));
  icon(menu, open ? 'close' : 'burger');
}

menu.addEventListener('click', () => {
  setMenu(!nav.classList.contains('open'));
  if (nav.classList.contains('open')) nav.querySelector('a').focus({preventScroll:true});
});
document.addEventListener('click', event => {
  if (!menu.contains(event.target)) setMenu(false);
});
document.addEventListener('focusin', event => {
  if (!nav.contains(event.target) && !menu.contains(event.target)) setMenu(false);
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && nav.classList.contains('open')) {
    setMenu(false);
    menu.focus();
  }
});
matchMedia('(max-width: 980px)').addEventListener('change', () => setMenu(false));

const links = [...nav.querySelectorAll('a')];
const sections = links.map(link => document.querySelector(link.hash));
let currentSection;
function markSection() {
  const atBottom = window.innerHeight + window.scrollY >= root.scrollHeight - 1;
  // Skills is nested in About, so the last matching section is the most specific.
  const active = atBottom ? sections.length - 1 : sections.findLastIndex(section => {
    const box = section.getBoundingClientRect();
    return box.top <= 115 && box.bottom > 115;
  });
  if (currentSection === active) return;
  currentSection = active;
  links.forEach((link, i) => {
    if (active === i) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  });
}
window.addEventListener('scroll', markSection, {passive:true});
window.addEventListener('resize', markSection);
markSection();

function applyTheme(night) {
  root.dataset.theme = night ? 'night' : 'day';
  theme.setAttribute('aria-pressed', String(night));
  theme.title = night ? 'Switch to day' : 'Switch to night';
  icon(theme, night ? 'sun' : 'moon');
  document.querySelector('meta[name=theme-color]').content = night ? '#10152b' : '#fff9e9';
}
applyTheme(root.dataset.theme === 'night');
theme.addEventListener('click', () => {
  applyTheme(root.dataset.theme !== 'night');
  try { localStorage.setItem('coast', root.dataset.theme); } catch {}
});

let sceneVisible = false;
function updateMotion() {
  scene.classList.toggle('paused', !sceneVisible || document.hidden);
}

new IntersectionObserver(([entry]) => {
  sceneVisible = entry.isIntersecting;
  updateMotion();
}).observe(scene);
document.addEventListener('visibilitychange', updateMotion);

const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

document.querySelectorAll('.cap button').forEach(button => {
  const media = document.getElementById(button.getAttribute('aria-controls'));
  const poster = media.getAttribute('src');
  const name = button.closest('article').querySelector('h3').textContent.trim();
  const isVideo = media instanceof HTMLVideoElement;
  let visible = false;
  let enabled = !reducedMotion.matches;

  function label() {
    const action = enabled ? 'Stop' : 'Play';
    button.textContent = action;
    button.setAttribute('aria-label', action + ' ' + name + ' animation');
  }

  function update() {
    const playing = visible && enabled && !document.hidden && !preview.open;
    if (isVideo) {
      if (playing) {
        media.play().catch(error => {
          if (error.name !== 'AbortError') {
            enabled = false;
            label();
          }
        });
      } else {
        media.pause();
      }
    } else {
      // Restore the static preview offscreen so the GIF stops decoding.
      const src = playing ? media.dataset.gif : poster;
      if (media.getAttribute('src') !== src) media.src = src;
    }
    label();
  }

  if (isVideo) media.controls = false;
  button.hidden = false;
  button.addEventListener('click', () => {
    enabled = !enabled;
    update();
  });
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    update();
  }).observe(media);
  reducedMotion.addEventListener('change', () => {
    enabled = !reducedMotion.matches;
    update();
  });
  document.addEventListener('visibilitychange', update);
  preview.addEventListener('close', update);
  preview.addEventListener('toggle', update);
});

if (preview.showModal) {
  document.querySelectorAll('.preview').forEach(link => {
    link.addEventListener('click', event => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      const image = preview.querySelector('img');
      image.src = link.href;
      image.alt = link.querySelector('img').alt;
      preview.querySelector('a').href = link.href;
      document.querySelector('#image-caption').textContent = link.parentElement.querySelector('h3').textContent.trim();
      preview.showModal();
    });
  });
  preview.addEventListener('click', event => {
    if (event.target !== preview) return;
    const box = preview.getBoundingClientRect();
    if (event.clientX < box.left || event.clientX > box.right ||
        event.clientY < box.top || event.clientY > box.bottom) preview.close();
  });
}
