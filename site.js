'use strict';

const root = document.documentElement;
const intro = document.querySelector('.intro');
const film = document.querySelector('.intro-video');
const brand = document.querySelector('.brand');
const brandButton = brand.querySelector('.brand-button');
const brandMenu = brand.querySelector('.brand-menu');
const more = document.querySelector('.more');
const travel = document.querySelector('.travel');
const clips = document.querySelector('.travel-clips');
const about = document.querySelector('.about');
const pigeonFilm = about.querySelector('video');
const how = document.querySelector('.how');
const howGrid = how.querySelector('.how-cards');
const howCards = [...howGrid.querySelectorAll('.how-card')];
const steps = document.querySelector('.steps');
const stepsMemory = steps.querySelector('.steps-memory');
const stepsFilm = stepsMemory.querySelector('video');
const stepsCharacters = [];
for (const line of stepsMemory.querySelectorAll('.steps-phrase > span')) {
  for (const part of [...line.childNodes]) {
    if (part.nodeType === Node.ELEMENT_NODE) {
      part.classList.add('steps-character');
      stepsCharacters.push(part);
      continue;
    }

    part.replaceWith(...Array.from(part.textContent, character => {
      if (!character.trim()) return document.createTextNode(character);
      const span = document.createElement('span');
      span.className = 'steps-character';
      span.textContent = character;
      stepsCharacters.push(span);
      return span;
    }));
  }
}
const stepItems = [...steps.querySelectorAll('.steps-list li')];
const benefits = document.querySelector('.benefits');
const benefitsStage = benefits.querySelector('.benefits-stage');
const benefitsList = benefits.querySelector('.benefits-list');
const faq = document.querySelector('.faq');
const faqItems = [...faq.querySelectorAll('.faq-item')];
const order = document.querySelector('.order');
const orderStage = order.querySelector('.order-stage');
const orderCard = order.querySelector('.order-card');
const orderContent = order.querySelector('.order-card-content');
const orderFilm = order.querySelector('.order-pigeon');
const orderButton = order.querySelector('.order-button');
const orderStatus = order.querySelector('.order-status');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const pointerMotion = matchMedia('(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)');

let stepsPlaybackActive = false;
let stepsTypingTimer;
let typedCharacters = 0;

function typeStepsPhrase() {
  if (typedCharacters === stepsCharacters.length) {
    stepsCharacters.forEach(character => character.classList.remove('is-typed'));
    typedCharacters = 0;
  } else {
    stepsCharacters[typedCharacters].classList.add('is-typed');
    typedCharacters += 1;
  }
  const delay = typedCharacters === stepsCharacters.length ? 2200 : 110;
  stepsTypingTimer = setTimeout(typeStepsPhrase, delay);
}

function setStepsPlayback(active) {
  if (stepsPlaybackActive === active) return;
  stepsPlaybackActive = active;
  stepsMemory.classList.toggle('is-typing', active);

  if (!active) {
    clearTimeout(stepsTypingTimer);
    stepsFilm.pause();
    stepsCharacters.forEach(character => character.classList.remove('is-typed'));
    typedCharacters = 0;
    return;
  }

  if (!stepsFilm.hasAttribute('src')) {
    const useHevc = navigator.vendor === 'Apple Computer, Inc.' &&
      stepsFilm.canPlayType('video/mp4; codecs="hvc1"');
    stepsFilm.src = useHevc ? stepsFilm.dataset.hevc : stepsFilm.dataset.webm;
  }
  stepsFilm.play().catch(() => {});
  typeStepsPhrase();
}

function addPanelParallax(stage, panel, isReady = () => true) {
  function reset() {
    for (const property of ['--panel-x', '--panel-y', '--panel-tilt-x', '--panel-tilt-y', '--panel-scale']) {
      panel.style.removeProperty(property);
    }
  }

  stage.addEventListener('pointermove', event => {
    if (!pointerMotion.matches || event.pointerType !== 'mouse' || !isReady()) return;
    const bounds = stage.getBoundingClientRect();
    const x = (event.clientX - bounds.left) / bounds.width - 0.5;
    const y = (event.clientY - bounds.top) / bounds.height - 0.5;
    panel.style.setProperty('--panel-x', `${x * 28}px`);
    panel.style.setProperty('--panel-y', `${y * 22}px`);
    panel.style.setProperty('--panel-tilt-x', `${-y * 11}deg`);
    panel.style.setProperty('--panel-tilt-y', `${x * 11}deg`);
    panel.style.setProperty('--panel-scale', '1.025');
  });
  stage.addEventListener('pointerleave', reset);
  pointerMotion.addEventListener('change', reset);
  return reset;
}

addPanelParallax(benefitsStage, benefitsList);
const resetOrderParallax = addPanelParallax(orderStage, orderCard, () => orderCard.classList.contains('is-ready'));
orderButton.addEventListener('click', () => {
  orderStatus.textContent = 'Демо. Заказ не оформлен, оплаты нет.';
});

function setBrandMenu(open) {
  brandMenu.hidden = !open;
  brandButton.setAttribute('aria-expanded', String(open));
}

for (const item of brandMenu.querySelectorAll('a')) {
  const section = document.getElementById(item.dataset.section);
  if (!section) {
    item.setAttribute('aria-disabled', 'true');
    continue;
  }
  item.href = `#${section.id}`;
  item.addEventListener('click', () => {
    setBrandMenu(false);
    section.tabIndex = -1;
    section.focus({ preventScroll: true });
  });
}
brandButton.addEventListener('click', () => {
  if (brand.classList.contains('landed')) setBrandMenu(brandMenu.hidden);
});
document.addEventListener('pointerdown', event => {
  if (!brandMenu.hidden && !brand.contains(event.target)) setBrandMenu(false);
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && !brandMenu.hidden) {
    setBrandMenu(false);
    brandButton.focus();
  }
});

function bounceLetters(letters, property, offset) {
  const position = value => property === 'translate' ? `0 ${value}px` : `${value}px`;
  letters.forEach((letter, index) => {
    letter.getAnimations().forEach(animation => animation.cancel());
    letter.animate([
      { [property]: position(0) },
      { [property]: position(offset), offset: 0.42 },
      { [property]: position(0) }
    ], { duration: 320, delay: index * 30, easing: 'ease-in-out' });
  });
}

for (const heading of document.querySelectorAll('main h2')) {
  const letters = [];
  for (const node of [...heading.childNodes]) {
    if (node.nodeType !== Node.TEXT_NODE) continue;
    const fragment = document.createDocumentFragment();
    for (const character of node.textContent) {
      if (/\s/.test(character)) {
        fragment.append(character);
        continue;
      }
      const letter = document.createElement('span');
      letter.className = 'heading-letter';
      letter.textContent = character;
      letters.push(letter);
      fragment.append(letter);
    }
    node.replaceWith(fragment);
  }
  heading.addEventListener('pointerenter', event => {
    if (pointerMotion.matches && event.pointerType === 'mouse') bounceLetters(letters, 'top', -6);
  });
}

for (const image of brand.querySelectorAll('img')) {
  fetch(image.src).then(async response => {
    if (!response.ok) return;
    const svg = new DOMParser().parseFromString(await response.text(), 'image/svg+xml').documentElement;
    if (svg.localName !== 'svg') return;
    svg.setAttribute('class', image.className);
    svg.setAttribute('aria-hidden', 'true');
    image.replaceWith(svg);
    const paths = [...svg.querySelectorAll('path')].sort((a, b) =>
      a.transform.baseVal.getItem(0).matrix.e - b.transform.baseVal.getItem(0).matrix.e);
    svg.addEventListener('pointerenter', event => {
      if (pointerMotion.matches && event.pointerType === 'mouse') {
        const scale = svg.viewBox.baseVal.width / svg.getBoundingClientRect().width;
        const height = svg.classList.contains('brand-small') ? 5 : 6;
        bounceLetters(paths, 'translate', -height * scale);
      }
    });
  }).catch(() => {});
}

for (const card of howCards) {
  card.addEventListener('pointermove', event => {
    if (!pointerMotion.matches || event.pointerType !== 'mouse') return;
    if (Number(card.style.getPropertyValue('--card-opacity')) < 0.6) return;
    const gridBounds = howGrid.getBoundingClientRect();
    const x = (event.clientX - gridBounds.left - card.offsetLeft) / card.offsetWidth;
    const y = (event.clientY - gridBounds.top - card.offsetTop) / card.offsetHeight;
    const horizontal = Math.min(1, Math.max(0, x)) - 0.5;
    const vertical = Math.min(1, Math.max(0, y)) - 0.5;
    card.style.setProperty('--tilt-x', `${-vertical * 6}deg`);
    card.style.setProperty('--tilt-y', `${horizontal * 6}deg`);
    card.style.setProperty('--card-content-x', `${horizontal * 7}px`);
    card.style.setProperty('--card-content-y', `${vertical * 7}px`);
    card.classList.add('is-hovered');
  });
  card.addEventListener('pointerleave', () => {
    card.classList.remove('is-hovered');
    card.style.removeProperty('--tilt-x');
    card.style.removeProperty('--tilt-y');
    card.style.removeProperty('--card-content-x');
    card.style.removeProperty('--card-content-y');
  });
}

const titleTime = 0.8;
const compositionWidth = 1304;
const firstScreenHeight = 757;
const delayBetweenClips = 100;

// Coordinates and sizes as percentages of the screen. The first eight
// rectangles meet beyond their edges to cover the screen under the collage.
const collage = [
  [-3, -3, 39, 38], [35, -2, 34, 41], [68, -3, 35, 40],
  [-2, 34, 44, 35], [41, 36, 62, 33],
  [-3, 68, 34, 35], [30, 67, 45, 37], [74, 68, 29, 34],
  [60, 9, 21, 33], [8, 24, 28, 27], [78, 42, 25, 30],
  [37, 65, 28, 28], [16, -4, 19, 30], [-5, 56, 23, 36],
  [46, 26, 29, 25], [74, 2, 23, 22], [15, 73, 27, 24],
  [52, 48, 23, 27], [31, 14, 24, 29], [84, 75, 19, 28],
  [2, 3, 25, 24], [65, 69, 25, 31], [21, 43, 26, 39],
  [76, 25, 26, 23], [43, -4, 19, 25], [-3, 37, 19, 29],
  [57, 27, 20, 33], [36, 62, 24, 22], [71, 54, 29, 25],
  [29, 29, 28, 33]
];

let introRevealed = false;
let collageStarted = false;
let scrollFrame = 0;

function revealIntro() {
  if (introRevealed) return;
  introRevealed = true;
  root.classList.remove('opening');
  setTimeout(() => root.classList.add('caption-ready'), 150);
  setTimeout(() => root.classList.add('more-ready'), 510);
}

function handleFrame(_now, frame) {
  if (frame.mediaTime >= titleTime) revealIntro();
  else if (!introRevealed) film.requestVideoFrameCallback(handleFrame);
}

if ('requestVideoFrameCallback' in film) {
  film.requestVideoFrameCallback(handleFrame);
} else {
  film.addEventListener('timeupdate', () => {
    if (film.currentTime >= titleTime) revealIntro();
  });
}
film.addEventListener('error', () => setTimeout(revealIntro, titleTime * 1000), { once: true });
film.play().catch(() => setTimeout(revealIntro, titleTime * 1000));

function showClip(index) {
  const [left, top, width, height] = collage[index];
  const number = String(index + 1).padStart(2, '0');
  const video = document.createElement('video');
  video.className = 'travel-clip';
  video.poster = `assets/travel/${number}.webp`;
  video.src = `assets/travel/${number}.mp4`;
  video.muted = true;
  video.defaultMuted = true;
  video.loop = true;
  video.playsInline = true;
  video.preload = 'auto';
  video.style.left = `${left}%`;
  video.style.top = `${top}%`;
  video.style.width = `${width}%`;
  video.style.height = `${height}%`;
  video.style.zIndex = String(index);
  clips.append(video);
  if (!document.hidden) video.play().catch(() => {});
}

function startCollage() {
  collageStarted = true;
  const center = collage.length - 1;
  const remaining = Array.from({ length: center }, (_, index) => index);
  for (let index = remaining.length - 1; index > 0; index -= 1) {
    const swap = Math.floor(Math.random() * (index + 1));
    [remaining[index], remaining[swap]] = [remaining[swap], remaining[index]];
  }

  const order = [center, ...remaining];
  let next = 0;
  function showNext() {
    showClip(order[next]);
    next += 1;
    if (next < order.length) setTimeout(showNext, delayBetweenClips);
  }
  setTimeout(showNext, 420);
}

function scrubWalk(video, progress, shouldLoad) {
  if (shouldLoad && !video.hasAttribute('src')) video.src = video.dataset.src;
  if (!Number.isFinite(video.duration)) return;
  const time = Math.max(0, video.duration - 0.05) * progress;
  if (Math.abs(video.currentTime - time) > 0.02) video.currentTime = time;
}

function updateScroll() {
  scrollFrame = 0;
  const height = intro.clientHeight;
  const width = intro.clientWidth;
  const progress = Math.min(1, Math.max(0, window.scrollY / height));
  const flightProgress = Math.min(1, progress / 0.65);
  const lift = 1 - (1 - flightProgress) ** 2.2;
  const subtitleFade = Math.max(0, 1 - progress / 0.42);
  const firstTop = height * 297 / firstScreenHeight;
  const finalTop = travel.clientHeight * 33 / 754;
  const firstWidth = width * 448 / compositionWidth;
  const finalWidth = Math.max(39, width * 66.6167 / compositionWidth);
  brand.style.setProperty('--brand-top', `${firstTop + lift * (finalTop - firstTop)}px`);
  brand.style.setProperty('--brand-width', `${firstWidth + lift * (finalWidth - firstWidth)}px`);
  const aboutTop = about.getBoundingClientRect().top;
  const still = reducedMotion.matches;
  about.classList.toggle('scroll-reveal', !still);
  const distance = -aboutTop / height;
  const entrance = Math.min(1, Math.max(0, (distance + 0.55) / 0.4));
  const lighten = still ? 1 : Math.min(1, Math.max(0, (distance - 0.06) / 0.37));
  const details = still ? 1 : Math.min(1, Math.max(0, (distance - 0.43) / 0.20));
  const walk = still ? 1 : Math.min(1, Math.max(0, (distance - 0.67) / 0.46));
  about.style.setProperty('--question-entrance', String(still ? 1 : entrance));
  about.style.setProperty('--question-fill', String(1 - lighten));
  about.style.setProperty('--question-stroke', String(0.29 * lighten));
  about.style.setProperty('--details-opacity', String(details));
  about.style.setProperty('--walk-progress', String(walk));
  scrubWalk(pigeonFilm, walk, !still && aboutTop < height * 0.5);
  how.classList.toggle('scroll-reveal', !still);
  const howDistance = -how.getBoundingClientRect().top / height;
  const howEntrance = Math.min(1, Math.max(0, (howDistance + 0.55) / 0.4));
  const riseStart = 0.06;
  const riseEnd = 0.54;
  const rise = still ? 1 : Math.min(1, Math.max(0, (howDistance - riseStart) / (riseEnd - riseStart)));
  how.style.setProperty('--how-entrance', String(still ? 1 : howEntrance));
  how.style.setProperty('--how-rise', String(rise));
  how.style.setProperty('--how-fill', String(1 - rise));
  how.style.setProperty('--how-stroke', String(0.29 * rise));
  howCards.forEach((card, index) => {
    const revealStart = riseEnd + index * 0.06;
    const opacity = still ? 1 : Math.min(1, Math.max(0, (howDistance - revealStart) / 0.14));
    card.style.setProperty('--card-opacity', String(opacity));
  });
  const stageProgress = (distance, start, end) => still ? 1 :
    Math.min(1, Math.max(0, (distance - start) / (end - start)));
  steps.classList.toggle('scroll-reveal', !still);
  const stepsBounds = steps.getBoundingClientRect();
  const stepsDistance = -stepsBounds.top / height;
  const memoryOpacity = stageProgress(stepsDistance, 0.46, 0.65);
  steps.style.setProperty('--steps-entrance', String(stageProgress(stepsDistance, -0.55, -0.15)));
  steps.style.setProperty('--steps-rise', String(stageProgress(stepsDistance, 0.06, 0.46)));
  steps.style.setProperty('--steps-memory', String(memoryOpacity));
  setStepsPlayback(!still && !document.hidden && memoryOpacity > 0 && stepsBounds.bottom > height * 0.6);
  stepItems.forEach((item, index) => {
    const start = 0.66 + index * 0.13;
    item.style.setProperty('--step-opacity', String(stageProgress(stepsDistance, start, start + 0.18)));
  });
  benefits.classList.toggle('scroll-reveal', !still);
  const benefitsDistance = -benefits.getBoundingClientRect().top / height;
  const panel = stageProgress(benefitsDistance, 0.73, 1.06);
  benefits.style.setProperty('--benefits-entrance', String(stageProgress(benefitsDistance, -0.55, -0.15)));
  benefits.style.setProperty('--benefits-rise', String(stageProgress(benefitsDistance, 0.06, 0.46)));
  benefits.style.setProperty('--benefits-photo', String(stageProgress(benefitsDistance, 0.46, 0.73)));
  benefits.style.setProperty('--benefits-panel', String(panel));
  benefitsList.inert = panel === 0;
  faq.classList.toggle('scroll-reveal', !still);
  const faqDistance = -faq.getBoundingClientRect().top / height;
  faq.style.setProperty('--faq-entrance', String(stageProgress(faqDistance, -0.55, -0.15)));
  faq.style.setProperty('--faq-rise', String(stageProgress(faqDistance, 0.06, 0.48)));
  faqItems.forEach((item, index) => {
    const start = 0.49 + index * 0.085;
    const opacity = stageProgress(faqDistance, start, start + 0.14);
    item.style.setProperty('--faq-item-opacity', String(opacity));
    item.inert = opacity === 0;
  });
  order.classList.toggle('scroll-reveal', !still);
  const orderDistance = -order.getBoundingClientRect().top / height;
  const orderWalk = stageProgress(orderDistance, 0.43, 0.96);
  const cardOpacity = stageProgress(orderDistance, 0.96, 1.24);
  order.style.setProperty('--order-entrance', String(stageProgress(orderDistance, -0.55, -0.15)));
  order.style.setProperty('--order-rise', String(stageProgress(orderDistance, 0.06, 0.43)));
  order.style.setProperty('--order-pigeon-opacity', String(stageProgress(orderDistance, 0.43, 0.53)));
  order.style.setProperty('--order-walk', String(orderWalk));
  order.style.setProperty('--order-card-opacity', String(cardOpacity));
  const orderReady = cardOpacity === 1;
  if (!orderReady && orderCard.classList.contains('is-ready')) resetOrderParallax();
  orderCard.classList.toggle('is-ready', orderReady);
  orderContent.inert = !orderReady;
  scrubWalk(orderFilm, orderWalk, !still && orderDistance > -0.45);
  const landed = flightProgress === 1;
  brand.classList.toggle('landed', landed);
  brandButton.tabIndex = landed ? 0 : -1;
  if (!landed && !brandMenu.hidden) setBrandMenu(false);
  intro.style.setProperty('--fade', String(subtitleFade));
  more.inert = subtitleFade <= 0.02;
  if (!collageStarted && travel.getBoundingClientRect().top <= height * 0.36) startCollage();
}

function requestScrollUpdate() {
  if (scrollFrame === 0) scrollFrame = requestAnimationFrame(updateScroll);
}

window.addEventListener('scroll', requestScrollUpdate, { passive: true });
window.addEventListener('resize', requestScrollUpdate);
window.addEventListener('pageshow', requestScrollUpdate);
pigeonFilm.addEventListener('loadedmetadata', requestScrollUpdate);
orderFilm.addEventListener('loadedmetadata', requestScrollUpdate);
reducedMotion.addEventListener('change', requestScrollUpdate);
document.addEventListener('visibilitychange', () => {
  for (const video of clips.querySelectorAll('video')) {
    if (document.hidden) video.pause();
    else video.play().catch(() => {});
  }
  requestScrollUpdate();
});
updateScroll();
