const root = document.documentElement;
const menu = document.querySelector('#menu');
const nav = document.querySelector('#nav');
const theme = document.querySelector('#theme');
const audio = document.querySelector('#audio');
const player = document.querySelector('#player');
const bubble = player.querySelector('.bubble');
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
  const active = atBottom ? sections.length - 1 : sections.findIndex(section => {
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
  play(root.dataset.theme === 'night' ? [660, 523, 392] : [392, 523, 660]);
});

// Only create the audio device after a deliberate click.
let context;
let soundOn = false;
function play(notes) {
  if (!soundOn) return;
  if (context.state === 'suspended') context.resume();
  notes.forEach((hz, i) => {
    const start = context.currentTime + i * .085;
    const tone = context.createOscillator();
    const volume = context.createGain();
    tone.type = 'square';
    tone.frequency.value = hz;
    volume.gain.setValueAtTime(.028, start);
    volume.gain.exponentialRampToValueAtTime(.0001, start + .135);
    tone.connect(volume).connect(context.destination);
    tone.start(start);
    tone.stop(start + .14);
  });
}
audio.hidden = !window.AudioContext;
audio.addEventListener('click', () => {
  context ??= new AudioContext();
  soundOn = !soundOn;
  audio.setAttribute('aria-pressed', String(soundOn));
  audio.title = soundOn ? 'Mute game sounds' : 'Turn on game sounds';
  icon(audio, soundOn ? 'sound' : 'mute');
  play([523, 659, 784]);
});
document.addEventListener('click', event => {
  if (event.target.closest('a, summary, #menu')) play([494, 659]);
});

const greetings = ['Hey, I’m Ahan!', 'Yes, that’s my jacket.', 'Try the night switch!', 'Thanks for stopping by!'];
let greeting = 0;
let clearBubble;
player.addEventListener('click', () => {
  play([587, 784, 988, 1175]);
  const line = greeting++ % greetings.length;
  bubble.textContent = line === 2 && root.dataset.theme === 'night' ? 'Nice night for a walk.' : greetings[line];
  player.classList.add('talking');
  clearTimeout(clearBubble);
  clearBubble = setTimeout(() => {
    bubble.textContent = '';
    player.classList.remove('talking');
  }, 3000);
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
