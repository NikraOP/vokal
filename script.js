// Заполните после согласования. Для MAX и ВК нужны полные ссылки.
const contacts = { tel: '', max: '', vk: '' };

const find = selector => document.querySelector(selector);
for (const [key, value] of Object.entries(contacts)) {
  if (!value) continue;
  const slot = document.getElementById(key);
  const link = document.createElement('a');
  link.href = key === 'tel' ? 'tel:' + value.replace(/[^\d+]/g, '') : value;
  link.textContent = key === 'tel' ? value : slot.textContent;
  slot.replaceWith(link);
}

const menu = find('.menu');
const header = find('header');
menu.hidden = false;
function showMenu(open) {
  menu.setAttribute('aria-expanded', String(open));
  menu.firstChild.textContent = open ? 'Закрыть' : 'Меню';
}
menu.addEventListener('click', () => showMenu(menu.getAttribute('aria-expanded') !== 'true'));
document.addEventListener('click', event => {
  if (!menu.contains(event.target)) showMenu(false);
});
header.addEventListener('focusout', event => {
  if (event.relatedTarget && !header.contains(event.relatedTarget)) showMenu(false);
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && menu.getAttribute('aria-expanded') === 'true') {
    showMenu(false);
    menu.focus();
  }
});
matchMedia('(max-width:760px)').addEventListener('change', () => showMenu(false));

const frames = [
  ['dance.webp', 'Талантум в красных костюмах'],
  ['ensemble.webp', 'Вокальный ансамбль на сцене'],
  ['backstage.webp', 'За кулисами после концерта'],
  ['open-stage.webp', 'Открытая сцена в парке «Остров мечты»'],
  ['concert.webp', 'Концертный номер группы «Талантум»'],
  ['voices.jpg', 'Выступление юных вокалистов'],
  ['talantum.webp', 'Роман Лаврецкий и группа «Талантум»'],
  ['archive.webp', 'Из архива Романа Лаврецкого']
];
const dialog = find('dialog');
const player = find('video');
const photo = find('.viewer img');
const title = find('#title');
const controls = find('.controls');
const fallback = find('.fallback');
let current = 0;

function displayPhoto(src, description) {
  fallback.href = src;
  fallback.hidden = true;
  title.textContent = photo.alt = description;
  photo.src = src;
}
function go(index) {
  current = (index + frames.length) % frames.length;
  const [file, description] = frames[current];
  displayPhoto('assets/' + file, description);
  find('.controls span').textContent = (current + 1) + ' / ' + frames.length;
}
const playlist = find('.playlist');
const recordings = new Map();
for (const link of document.querySelectorAll('[data-video]')) {
  const name = link.dataset.title || link.querySelector('span')?.textContent ||
    link.getAttribute('aria-label') || link.textContent.trim();
  const cover = link.dataset.poster || link.querySelector('img')?.src;
  const entry = recordings.get(link.href) || {name, cover};
  entry.name ||= name;
  entry.cover ||= cover;
  recordings.set(link.href,entry);
}
function setRecording(url) {
  const entry = recordings.get(url);
  title.textContent = entry.name || 'Концертная запись';
  player.setAttribute('aria-label',title.textContent);
  player.poster = entry.cover || '';
  fallback.hidden = true;
  fallback.href = player.src = url;
  playlist.querySelectorAll('button').forEach(button => button.setAttribute('aria-current',String(button.dataset.url === url)));
}
function playRecording() {
  player.play().catch(() => { if (dialog.open && player.error) fallback.hidden = false; });
}
for (const [url,entry] of recordings) {
  const button = document.createElement('button');
  button.type = 'button';
  button.dataset.url = url;
  const label = document.createElement('span');
  label.textContent = entry.name || 'Концертная запись';
  if (entry.cover) {
    const cover = new Image();
    cover.src = entry.cover;
    cover.alt = '';
    button.append(cover);
  }
  button.append(label);
  button.onclick = () => {
    if (player.src !== url) setRecording(url);
    playRecording();
  };
  playlist.append(button);
}
find('[data-library]').addEventListener('click', event => {
  if (event.ctrlKey || event.metaKey || event.shiftKey || !dialog.showModal || !recordings.size) return;
  event.preventDefault();
  controls.hidden = photo.hidden = true;
  player.hidden = playlist.hidden = false;
  setRecording(recordings.keys().next().value);
  dialog.showModal();
});
document.querySelectorAll('[data-frame], [data-poster], [data-video]').forEach(link => {
  link.addEventListener('click', event => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || !dialog.showModal) return;
    event.preventDefault();
    playlist.hidden = true;
    const isVideo = link.hasAttribute('data-video');
    controls.hidden = !link.dataset.frame;
    photo.hidden = isVideo;
    player.hidden = !isVideo;
    fallback.hidden = true;
    if (isVideo) {
      setRecording(link.href);
    } else if (link.dataset.frame) {
      go(frames.findIndex(([file]) => file.startsWith(link.dataset.frame + '.')));
    } else {
      displayPhoto(link.href, 'Мастер-класс по вокалу, 5 декабря 2026 года');
    }
    dialog.showModal();
    if (isVideo) playRecording();
  });
});
find('.close').onclick = () => dialog.close();
dialog.addEventListener('click', event => {
  if (event.target !== dialog) return;
  const box = dialog.getBoundingClientRect();
  if (event.clientX < box.left || event.clientX > box.right ||
      event.clientY < box.top || event.clientY > box.bottom) dialog.close();
});
dialog.addEventListener('close', () => { player.pause(); playlist.hidden = true; schedule(); });
photo.onerror = player.onerror = () => { fallback.hidden = false; };
controls.firstElementChild.onclick = () => go(current - 1);
controls.lastElementChild.onclick = () => go(current + 1);
dialog.addEventListener('keydown', event => {
  if (controls.hidden) return;
  if (event.key === 'ArrowRight') go(current + 1);
  if (event.key === 'ArrowLeft') go(current - 1);
});
let swipe;
photo.addEventListener('touchstart', event => {
  swipe = event.touches.length === 1 ? event.touches[0] : null;
}, { passive:true });
photo.addEventListener('touchend', event => {
  if (!swipe || controls.hidden) return;
  const dx = event.changedTouches[0].clientX - swipe.clientX;
  const dy = event.changedTouches[0].clientY - swipe.clientY;
  if (Math.abs(dx) > Math.max(48, Math.abs(dy))) go(current + (dx < 0 ? 1 : -1));
  swipe = null;
});
const bioPhoto = find('.bio-photo');
new ResizeObserver(() => {
  if (!find('#bio details[open]') && window.innerWidth > 760)
    bioPhoto.style.setProperty('--portrait-height',bioPhoto.offsetHeight+'px');
}).observe(bioPhoto);

const slider = find('.slides');
const slides = [...slider.querySelectorAll('img')];
const strip = slider.querySelector('.slide-controls');
let active = 0, timer, visible = false;
let paused = matchMedia('(prefers-reduced-motion: reduce)').matches;
const dots = slides.map((img,i) => {
  const button = document.createElement('button');
  button.setAttribute('aria-label','Фото '+(i+1)+'. '+img.alt);
  button.onclick = () => { selectSlide(i); schedule(); };
  strip.querySelector('.steps').append(button);
  return button;
});
const pause = strip.querySelector('.pause');
function moveSlide(delta) {
  selectSlide((active + delta + slides.length) % slides.length);
  schedule();
}
strip.querySelector('.prev').onclick = () => moveSlide(-1);
strip.querySelector('.next').onclick = () => moveSlide(1);
slider.addEventListener('keydown', e => {
  if (!['ArrowLeft','ArrowRight'].includes(e.key)) return;
  e.preventDefault();
  moveSlide(e.key === 'ArrowLeft' ? -1 : 1);
});
let dragStart;
slider.addEventListener('pointerdown', e => {
  if (e.target.closest('.slide-controls') || !e.isPrimary || e.button !== 0) return;
  slider.setPointerCapture(e.pointerId);
  clearInterval(timer);
  dragStart = [e.clientX,e.clientY];
});
slider.addEventListener('pointerup', e => {
  if (!dragStart) return;
  const dx = e.clientX-dragStart[0], dy = e.clientY-dragStart[1];
  dragStart = null;
  if (Math.abs(dx) > Math.max(36, Math.abs(dy))) moveSlide(dx<0 ? 1 : -1);
  else schedule();
});
slider.addEventListener('pointercancel', () => { dragStart=null; schedule(); });
function selectSlide(i) {
  active = i;
  strip.querySelector('.frame-number').textContent = String(i+1).padStart(2,'0')+' / '+String(slides.length).padStart(2,'0');
  slides.forEach((img,n) => {
    img.setAttribute('aria-hidden',String(n!==i));
    dots[n].setAttribute('aria-current',String(n===i));
  });
}
dialog.addEventListener('toggle', schedule);
function schedule() {
  clearInterval(timer);
  pause.dataset.stopped = paused;
  pause.setAttribute('aria-label',paused?'Продолжить показ':'Приостановить показ');
  if (visible && !paused && !document.hidden && !dialog.open)
    timer = setInterval(() => selectSlide((active+1)%slides.length),1500);
}
pause.onclick = () => { paused = !paused; schedule(); };
selectSlide(0);
new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; schedule(); }).observe(slider);
document.addEventListener('visibilitychange',schedule);

// Avoid moving the text caret to the heading on pointer navigation.
document.querySelectorAll('a[href^="#"]').forEach(link => {
  const section = document.getElementById(link.hash.slice(1));
  if (!section) return;
  link.addEventListener('click', event => {
    if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button) return;
    if (event.detail === 0) return;
    event.preventDefault();
    if (location.hash !== link.hash) history.pushState(null,'',link.hash);
    section.scrollIntoView({block:'start', behavior:matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth'});
  });
});
// Keep the last reading position on reload, independently of the menu hash.
const bioPanels = [...document.querySelectorAll('#bio details')];
function rememberPosition() {
  const reading = { y:window.scrollY, open:bioPanels.map(panel => panel.open) };
  history.replaceState({...history.state, reading}, '');
}
const reading = history.state?.reading;
if (performance.getEntriesByType('navigation')[0]?.type === 'reload' && reading) {
  bioPanels.forEach((panel,index) => { panel.open = reading.open[index]; });
  let interrupted = false;
  const cancel = () => { interrupted = true; };
  const gestures = ['wheel','touchstart','pointerdown','keydown'];
  gestures.forEach(name => window.addEventListener(name,cancel,{passive:true}));
  const restore = () => {
    if (!interrupted) window.scrollTo({top:reading.y,behavior:'instant'});
  };
  restore();
  window.addEventListener('pageshow', () => {
    restore();
    document.fonts.ready.then(() => requestAnimationFrame(() => {
      restore();
      gestures.forEach(name => window.removeEventListener(name,cancel));
    }));
  },{once:true});
}
window.addEventListener('pagehide',rememberPosition);


if ('IntersectionObserver' in window && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
  const show = new IntersectionObserver(entries => {
    let n=0;
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      const item = entry.target;
      show.unobserve(item);
      const delay = item.matches('.bio-photo,.bio-copy') ? 75 : Math.min(n++,3)*75;
      item.style.setProperty('--lag',delay+'ms');
      item.classList.add('enter-view');
      item.addEventListener('animationend', () => item.classList.remove('enter-view'),{once:true});
    }
  });
  document.querySelectorAll('#afisha h2, #afisha .programme, #afisha .event, #bio .bio-title, #bio .bio-photo, #bio .bio-copy, #bio .bio-visual h3, #portfolio .portfolio-summary h2').forEach(item=>show.observe(item));
}
