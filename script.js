window.addEventListener('DOMContentLoaded', () => {
  requestAnimationFrame(() => document.body.classList.add('is-ready'));
});

const root = document.documentElement;
const music = document.querySelector('#music');
const musicButton = document.querySelector('.music');
const liquidMain = document.querySelector('#liquid-main');
const liquidTail1 = document.querySelector('#liquid-tail-1');
const liquidTail2 = document.querySelector('#liquid-tail-2');
const liquidDrop1 = document.querySelector('#liquid-drop-1');
const liquidDrop2 = document.querySelector('#liquid-drop-2');
const liquidDrop3 = document.querySelector('#liquid-drop-3');
const pondRings = [...document.querySelectorAll('.pond-ring')];

let started = false;
let playing = false;
let tx = innerWidth / 2;
let ty = innerHeight / 2;
let x1 = tx, y1 = ty;
let x2 = tx, y2 = ty;
let x3 = tx, y3 = ty;
let x4 = tx, y4 = ty;
let x5 = tx, y5 = ty;

function setPlaying(value) {
  playing = value;
  musicButton.classList.toggle('playing', playing);
}

async function startMusic() {
  if (started) return;
  started = true;
  try {
    music.volume = 0.34;
    await music.play();
    setPlaying(true);
  } catch (_) {
    started = false;
  }
}

window.addEventListener('pointermove', (event) => {
  tx = event.clientX;
  ty = event.clientY;
  root.style.setProperty('--x', `${tx}px`);
  root.style.setProperty('--y', `${ty}px`);
  root.style.setProperty('--px', `${(tx / innerWidth - .5) * -14}px`);
  root.style.setProperty('--py', `${(ty / innerHeight - .5) * -10}px`);
  startMusic();
}, { passive: true });

function drift() {
  // The cursor orb is immediate. The liquid opening deliberately trails by roughly 1–3 seconds.
  x1 += (tx - x1) * .018;
  y1 += (ty - y1) * .018;
  x2 += (x1 - x2) * .010;
  y2 += (y1 - y2) * .010;
  x3 += (x2 - x3) * .007;
  y3 += (y2 - y3) * .007;
  x4 += (x3 - x4) * .006;
  y4 += (y3 - y4) * .006;
  x5 += (x4 - x5) * .005;
  y5 += (y4 - y5) * .005;

  if (liquidMain) {
    const now = performance.now();
    const breathe = Math.sin(now / 520) * 5.5;
    const sway = Math.sin(now / 760) * 3.5;
    liquidMain.setAttribute('cx', x1 + sway);
    liquidMain.setAttribute('cy', y1 + Math.cos(now / 690) * 2.5);
    liquidMain.setAttribute('rx', (172 + breathe).toFixed(2));
    liquidMain.setAttribute('ry', (132 + breathe * .62).toFixed(2));
    liquidTail1.setAttribute('cx', x2 - 58);
    liquidTail1.setAttribute('cy', y2 + 36);
    liquidTail2.setAttribute('cx', x3 + 48);
    liquidTail2.setAttribute('cy', y3 - 38);
    liquidDrop1.setAttribute('cx', x3 - 105);
    liquidDrop1.setAttribute('cy', y3 + 78);
    liquidDrop2.setAttribute('cx', x4 + 112);
    liquidDrop2.setAttribute('cy', y4 - 72);
    liquidDrop3.setAttribute('cx', x5 - 142);
    liquidDrop3.setAttribute('cy', y5 + 104);

    // Continuous pond ripples: each ring expands from the moving opening,
    // fades, then restarts at a different phase so motion never stops.
    pondRings.forEach((ring, index) => {
      const cycle = 3600;
      const phase = ((now + index * (cycle / pondRings.length)) % cycle) / cycle;
      const eased = 1 - Math.pow(1 - phase, 2.2);
      const rx = 178 + eased * 165;
      const ry = 136 + eased * 112;
      const opacity = Math.sin(Math.PI * phase) * .62;
      ring.setAttribute('cx', x1 + sway * .55);
      ring.setAttribute('cy', y1 + Math.cos(now / 690) * 1.5);
      ring.setAttribute('rx', rx.toFixed(1));
      ring.setAttribute('ry', ry.toFixed(1));
      ring.setAttribute('stroke-width', (10 - eased * 7).toFixed(1));
      ring.setAttribute('opacity', Math.max(0, opacity).toFixed(3));
    });
  }
  requestAnimationFrame(drift);
}
drift();

musicButton.addEventListener('click', async () => {
  if (music.paused) {
    try {
      await music.play();
      setPlaying(true);
      started = true;
    } catch (_) {}
  } else {
    music.pause();
    setPlaying(false);
  }
});

// Letter-by-letter and word-by-word rise for all approved visible text.
function wrapKineticText(element) {
  if (!element || element.dataset.kineticReady === 'true') return;
  element.dataset.kineticReady = 'true';
  element.classList.add('kinetic-surface');
  let wordIndex = 0;

  function process(node) {
    if (node.nodeType === Node.TEXT_NODE) {
      const text = node.nodeValue;
      if (!text || !text.trim()) return;
      const fragment = document.createDocumentFragment();
      const parts = text.split(/(\s+)/);
      parts.forEach((part) => {
        if (/^\s+$/.test(part)) {
          fragment.appendChild(document.createTextNode(part));
          return;
        }
        const word = document.createElement('span');
        word.className = 'word';
        word.style.setProperty('--word-index', wordIndex++);
        [...part].forEach((char, glyphIndex) => {
          const glyph = document.createElement('span');
          glyph.className = 'glyph';
          glyph.style.setProperty('--word-index', wordIndex - 1);
          glyph.style.setProperty('--glyph-index', glyphIndex);
          glyph.textContent = char;
          word.appendChild(glyph);
        });
        fragment.appendChild(word);
      });
      node.replaceWith(fragment);
      return;
    }
    [...node.childNodes].forEach(process);
  }

  [...element.childNodes].forEach(process);
}

const kineticTargets = [
  ...document.querySelectorAll('.identity h1, .identity p, .product, .pills a, .music')
];
kineticTargets.forEach(wrapKineticText);

kineticTargets.forEach((target) => {
  target.addEventListener('pointerdown', () => {
    target.classList.remove('is-kinetic-click');
    void target.offsetWidth;
    target.classList.add('is-kinetic-click');
    window.setTimeout(() => target.classList.remove('is-kinetic-click'), 900);
  });
});

// A restrained electric ripple reveals the archive every 6–7 seconds.
const shockGroup = document.querySelector('#shock-ripple');
const shockRings = [...document.querySelectorAll('.shock-ring')];
const shockCore = document.querySelector('.shock-core');
let shockStart = -1;
let shockX = innerWidth / 2;
let shockY = innerHeight / 2;

function scheduleShock() {
  window.setTimeout(() => {
    shockX = x1;
    shockY = y1;
    shockStart = performance.now();
    if (shockGroup) shockGroup.setAttribute('opacity', '1');
    scheduleShock();
  }, 6000 + Math.random() * 1000);
}
scheduleShock();

function animateShock(now) {
  if (shockStart < 0 || !shockGroup) return;
  const elapsed = now - shockStart;
  const duration = 1050;
  const baseProgress = elapsed / duration;
  if (baseProgress >= 1) {
    shockGroup.setAttribute('opacity', '0');
    shockStart = -1;
    return;
  }

  shockRings.forEach((ring, index) => {
    const delay = index * .11;
    const p = Math.max(0, Math.min(1, (baseProgress - delay) / (1 - delay)));
    const eased = 1 - Math.pow(1 - p, 3);
    const radius = 18 + eased * (170 + index * 38);
    const opacity = Math.sin(Math.PI * p) * (.82 - index * .13);
    ring.setAttribute('cx', shockX);
    ring.setAttribute('cy', shockY);
    ring.setAttribute('r', radius.toFixed(1));
    ring.setAttribute('stroke-width', (14 - p * 10).toFixed(1));
    ring.setAttribute('opacity', Math.max(0, opacity).toFixed(3));
  });

  if (shockCore) {
    const pulse = Math.sin(Math.PI * Math.min(1, baseProgress * 2));
    shockCore.setAttribute('cx', shockX);
    shockCore.setAttribute('cy', shockY);
    shockCore.setAttribute('r', (8 + pulse * 22).toFixed(1));
    shockCore.setAttribute('opacity', (pulse * .52).toFixed(3));
  }
}

// Extend the existing animation loop without changing its liquid lag.
const originalDrift = drift;
// drift is already running; add a synchronized visual loop only for the shock.
function shockLoop(now) {
  animateShock(now);
  requestAnimationFrame(shockLoop);
}
requestAnimationFrame(shockLoop);
