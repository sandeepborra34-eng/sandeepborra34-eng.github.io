// Theme preference, mobile navigation, scroll progress, and gentle reveals.
const root = document.documentElement;
const themeButton = document.getElementById('theme-toggle');
const themeIcon = themeButton.querySelector('.theme-icon');
const themeLabel = themeButton.querySelector('.theme-label');

function applyTheme(theme) {
  root.dataset.theme = theme;
  const dark = theme === 'dark';
  themeIcon.textContent = dark ? '☼' : '☾';
  themeLabel.textContent = dark ? 'LIGHT' : 'DARK';
  themeButton.setAttribute('aria-label', dark ? 'Switch to light theme' : 'Switch to dark theme');
  document.querySelector('meta[name="theme-color"]').content = dark ? '#090a0c' : '#e8e5dc';
  if (typeof window.__refreshLiveBgTheme === 'function') {
    window.__refreshLiveBgTheme();
  }
}
let savedTheme = null;
try { savedTheme = localStorage.getItem('midnight-archive-theme'); } catch (_) {}
applyTheme(savedTheme || 'dark');
themeButton.addEventListener('click', () => {
  const next = root.dataset.theme === 'dark' ? 'light' : 'dark';
  applyTheme(next);
  try { localStorage.setItem('midnight-archive-theme', next); } catch (_) {}
});

const menuButton = document.getElementById('menu-toggle');
const nav = document.getElementById('main-nav');
menuButton.addEventListener('click', () => {
  const open = nav.classList.toggle('open');
  menuButton.setAttribute('aria-expanded', String(open));
  menuButton.setAttribute('aria-label', open ? 'Close navigation' : 'Open navigation');
});
nav.querySelectorAll('a').forEach(link => link.addEventListener('click', () => {
  nav.classList.remove('open');
  menuButton.setAttribute('aria-expanded', 'false');
  menuButton.setAttribute('aria-label', 'Open navigation');
}));

const progress = document.getElementById('scroll-progress-bar');
let maxScroll = 0;
let cachedScrollY = window.scrollY || 0;
let scrollTicking = false;

function recalcMaxScroll() {
  maxScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
  updateScrollProgress();
}
function updateScrollProgress() {
  if (!progress) return;
  const ratio = maxScroll > 0 ? Math.min(1, Math.max(0, cachedScrollY / maxScroll)) : 0;
  progress.style.transform = `scaleX(${ratio.toFixed(4)})`;
}
function onScroll() {
  cachedScrollY = window.scrollY || 0;
  if (scrollTicking) return;
  scrollTicking = true;
  requestAnimationFrame(() => {
    updateScrollProgress();
    scrollTicking = false;
  });
}
window.addEventListener('scroll', onScroll, { passive: true });
window.addEventListener('resize', recalcMaxScroll, { passive: true });
window.addEventListener('load', recalcMaxScroll, { passive: true });
recalcMaxScroll();

const revealItems = document.querySelectorAll('.reveal');
if ('IntersectionObserver' in window && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
  const observer = new IntersectionObserver((entries, current) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('visible');
        current.unobserve(entry.target);
      }
    });
  }, { threshold: 0.12 });
  revealItems.forEach(item => observer.observe(item));
} else {
  revealItems.forEach(item => item.classList.add('visible'));
}


// Pointer-driven 3D card tilt, spotlight glow, and hero corridor parallax.
const reduceMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
const finePointerQuery = window.matchMedia('(hover: hover) and (pointer: fine)');
const reduceMotion = reduceMotionQuery.matches;
const finePointer = finePointerQuery.matches;

const attachRafPointer = (el, onUpdate, onReset) => {
  let raf = 0;
  let lastEvent = null;
  el.addEventListener('pointermove', event => {
    lastEvent = event;
    if (raf) return;
    raf = requestAnimationFrame(() => {
      raf = 0;
      if (!lastEvent) return;
      const rect = el.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const x = (lastEvent.clientX - rect.left) / rect.width;
      const y = (lastEvent.clientY - rect.top) / rect.height;
      onUpdate(x, y);
    });
  }, { passive: true });
  if (onReset) {
    el.addEventListener('pointerleave', () => {
      lastEvent = null;
      if (raf) {
        cancelAnimationFrame(raf);
        raf = 0;
      }
      onReset();
    });
  }
};

if (!reduceMotion && finePointer) {
  document.querySelectorAll('.tilt-card').forEach(card => {
    attachRafPointer(
      card,
      (x, y) => {
        const rotateY = (x - 0.5) * 8;
        const rotateX = (0.5 - y) * 6;
        card.style.setProperty('--tilt-x', `${rotateX.toFixed(2)}deg`);
        card.style.setProperty('--tilt-y', `${rotateY.toFixed(2)}deg`);
        card.style.setProperty('--mx', `${(x * 100).toFixed(1)}%`);
        card.style.setProperty('--my', `${(y * 100).toFixed(1)}%`);
      },
      () => {
        card.style.setProperty('--tilt-x', '0deg');
        card.style.setProperty('--tilt-y', '0deg');
      }
    );
  });

  document.querySelectorAll('.profile-link-card').forEach(card => {
    attachRafPointer(card, (x, y) => {
      card.style.setProperty('--mx', `${(x * 100).toFixed(1)}%`);
      card.style.setProperty('--my', `${(y * 100).toFixed(1)}%`);
    });
  });

  const heroArt = document.querySelector('.hero-art');
  if (heroArt) {
    attachRafPointer(
      heroArt,
      (x, y) => {
        const rx = (0.5 - y) * 6;
        const ry = (x - 0.5) * 8;
        heroArt.style.setProperty('--corridor-rx', `${rx.toFixed(2)}deg`);
        heroArt.style.setProperty('--corridor-ry', `${ry.toFixed(2)}deg`);
      },
      () => {
        heroArt.style.setProperty('--corridor-rx', '0deg');
        heroArt.style.setProperty('--corridor-ry', '0deg');
      }
    );
  }
}

// Portrait flips on hover; click/tap also toggles it on touch devices.
const portraitFlip = document.getElementById('portrait-flip');
if (portraitFlip) {
  portraitFlip.addEventListener('click', () => {
    const flipped = portraitFlip.classList.toggle('is-flipped');
    portraitFlip.setAttribute('aria-pressed', String(flipped));
  });
}

// Clickable doorway logo opens the resume dossier overlay.
(function initDoorResume() {
  const doorway = document.getElementById('hero-doorway');
  const triggers = [
    document.getElementById('door-resume-trigger'),
    document.getElementById('stamp-resume-trigger')
  ].filter(Boolean);
  const modal = document.getElementById('resume-modal');
  const closeBtn = document.getElementById('resume-close-btn');

  if (!modal || !triggers.length) return;

  let lastTrigger = null;
  let openTimer = null;

  function showModal() {
    modal.hidden = false;
    document.body.classList.add('modal-open');
    if (typeof window.__setLiveBgPaused === 'function') window.__setLiveBgPaused(true);
    requestAnimationFrame(() => {
      modal.classList.add('is-open');
      if (closeBtn) {
        try { closeBtn.focus({ preventScroll: true }); } catch (_) { closeBtn.focus(); }
      }
    });
  }

  function openResume(triggerEl) {
    lastTrigger = triggerEl || triggers[0];
    if (openTimer) clearTimeout(openTimer);

    if (doorway) doorway.classList.add('is-opening');

    const delay = reduceMotion ? 0 : 420;
    openTimer = setTimeout(() => {
      showModal();
      openTimer = null;
    }, delay);
  }

  function closeResume() {
    if (openTimer) {
      clearTimeout(openTimer);
      openTimer = null;
    }
    modal.classList.remove('is-open');
    document.body.classList.remove('modal-open');
    if (typeof window.__setLiveBgPaused === 'function') window.__setLiveBgPaused(false);
    if (doorway) doorway.classList.remove('is-opening');

    const finishClose = () => {
      if (!modal.classList.contains('is-open')) modal.hidden = true;
    };
    if (reduceMotion) {
      finishClose();
    } else {
      setTimeout(finishClose, 280);
    }
    if (lastTrigger) lastTrigger.focus();
  }

  triggers.forEach(trigger => {
    trigger.addEventListener('click', event => {
      event.preventDefault();
      openResume(trigger);
    });
  });

  // Also allow tapping anywhere inside the corridor on small/touch screens.
  const corridor = doorway ? doorway.querySelector('.corridor') : null;
  if (corridor) {
    corridor.style.cursor = 'pointer';
    corridor.addEventListener('click', event => {
      if (event.target.closest('#door-resume-trigger')) return;
      openResume(triggers[0]);
    });
  }

  if (closeBtn) closeBtn.addEventListener('click', closeResume);

  modal.addEventListener('click', event => {
    if (event.target.closest('[data-close-resume="true"]')) {
      closeResume();
    }
  });

  document.addEventListener('keydown', event => {
    if (modal.hidden) return;
    if (event.key === 'Escape') {
      event.preventDefault();
      closeResume();
      return;
    }
    if (event.key === 'Tab') {
      const focusables = Array.from(
        modal.querySelectorAll('a[href]:not([hidden]), button:not([disabled]):not([hidden])')
      );
      if (!focusables.length) return;
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }
  });
})();

// Lightweight, flicker-free glowing atmospheric background (offscreen-cached sprites).
(function initLiveBackground() {
  const canvas = document.getElementById('live-bg');
  if (!canvas) return;
  const ctx = canvas.getContext('2d', { alpha: true });
  if (!ctx) return;

  const palettes = {
    dark: {
      auroras: [
        { rgb: '154, 184, 156', alpha: 0.14, radius: 0.42 },
        { rgb: '182, 155, 120', alpha: 0.12, radius: 0.38 },
        { rgb: '212, 224, 214', alpha: 0.07, radius: 0.32 }
      ],
      motes: ['182, 196, 178', '182, 155, 120', '224, 232, 223'],
      lineRgb: '182, 196, 178',
      lineAlpha: 0.12,
      cursorPrimary: '182, 196, 178',
      cursorSecondary: '182, 155, 120',
      cursorAlpha: 0.14
    },
    light: {
      auroras: [
        { rgb: '54, 96, 68', alpha: 0.14, radius: 0.44 },
        { rgb: '148, 108, 64', alpha: 0.13, radius: 0.40 },
        { rgb: '255, 251, 238', alpha: 0.40, radius: 0.36 }
      ],
      motes: ['39, 68, 50', '117, 83, 47', '70, 97, 78'],
      lineRgb: '39, 68, 50',
      lineAlpha: 0.11,
      cursorPrimary: '39, 68, 50',
      cursorSecondary: '117, 83, 47',
      cursorAlpha: 0.10
    }
  };

  let width = 0;
  let height = 0;
  let lastWidth = 0;
  let lastHeight = 0;
  let dpr = 1;
  let isMobile = false;
  let motes = [];
  let rafId = null;
  let paused = false;
  let resizeTimer = null;
  let time = 0;
  let lastFrameTime = 0;

  let cachedTheme = null;
  let auroraSprites = [];
  let moteSprites = [];
  let pointerSprite = null;

  const pointer = {
    x: -9999,
    y: -9999,
    targetX: -9999,
    targetY: -9999,
    active: false
  };

  function getPalette() {
    return root.dataset.theme === 'light' ? palettes.light : palettes.dark;
  }

  function makeRadialSprite(size, stops) {
    const off = document.createElement('canvas');
    off.width = size;
    off.height = size;
    const octx = off.getContext('2d');
    const half = size * 0.5;
    const grad = octx.createRadialGradient(half, half, 0, half, half, half);
    stops.forEach(([pos, color]) => grad.addColorStop(pos, color));
    octx.fillStyle = grad;
    octx.fillRect(0, 0, size, size);
    return off;
  }

  function buildSprites() {
    const theme = root.dataset.theme === 'light' ? 'light' : 'dark';
    if (cachedTheme === theme && auroraSprites.length) return;
    cachedTheme = theme;
    const palette = getPalette();

    auroraSprites = palette.auroras.map(orb =>
      makeRadialSprite(192, [
        [0, `rgba(${orb.rgb}, ${orb.alpha})`],
        [0.48, `rgba(${orb.rgb}, ${(orb.alpha * 0.36).toFixed(3)})`],
        [1, `rgba(${orb.rgb}, 0)`]
      ])
    );

    moteSprites = palette.motes.map(rgb =>
      makeRadialSprite(64, [
        [0, `rgba(${rgb}, 0.92)`],
        [0.12, `rgba(${rgb}, 0.48)`],
        [0.46, `rgba(${rgb}, 0.14)`],
        [1, `rgba(${rgb}, 0)`]
      ])
    );

    pointerSprite = makeRadialSprite(192, [
      [0, `rgba(${palette.cursorPrimary}, ${palette.cursorAlpha})`],
      [0.42, `rgba(${palette.cursorSecondary}, ${(palette.cursorAlpha * 0.52).toFixed(3)})`],
      [1, `rgba(${palette.cursorPrimary}, 0)`]
    ]);
  }

  function createMotes(preservePositions) {
    const targetCount = isMobile
      ? Math.min(16, Math.max(10, Math.floor((width * height) / 38000)))
      : Math.min(28, Math.max(16, Math.floor((width * height) / 48000)));

    if (preservePositions && motes.length && lastWidth > 0 && lastHeight > 0) {
      const sx = width / lastWidth;
      const sy = height / lastHeight;
      motes.forEach(m => {
        m.x *= sx;
        m.y *= sy;
      });
      if (motes.length > targetCount) motes.length = targetCount;
    } else {
      motes = [];
    }

    while (motes.length < targetCount) {
      const index = motes.length;
      motes.push({
        x: Math.random() * width,
        y: Math.random() * height,
        vx: (Math.random() - 0.5) * 0.24,
        vy: (Math.random() - 0.5) * 0.20 - 0.04,
        spriteRadius: 14 + Math.random() * 18,
        phase: Math.random() * Math.PI * 2,
        pulseSpeed: 0.015 + Math.random() * 0.018,
        colorIndex: index % 3
      });
    }
  }

  function resize(force) {
    const nextW = window.innerWidth;
    const nextH = window.innerHeight;
    const mobileNow = nextW <= 768 || !finePointer;

    // Ignore mobile browser URL-bar height jitter so scrolling never flashes the canvas.
    if (!force && mobileNow && lastWidth === nextW && Math.abs(nextH - lastHeight) < 120) {
      return;
    }

    isMobile = mobileNow;
    dpr = isMobile ? 1 : Math.min(window.devicePixelRatio || 1, 1.5);
    const hadSize = lastWidth > 0 && lastHeight > 0;
    width = nextW;
    height = nextH;

    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    buildSprites();
    createMotes(hadSize);

    lastWidth = width;
    lastHeight = height;
    renderFrame();
  }

  function drawAurora(t, palette) {
    const scrollShift = cachedScrollY * 0.03;
    const baseSize = Math.max(width, height);
    const centers = [
      {
        x: width * (0.22 + Math.sin(t * 0.21) * 0.12),
        y: height * (0.26 + Math.cos(t * 0.17) * 0.10) - (scrollShift % 120) * 0.28
      },
      {
        x: width * (0.78 + Math.cos(t * 0.16) * 0.11),
        y: height * (0.68 + Math.sin(t * 0.19) * 0.12) + (scrollShift % 140) * 0.22
      },
      {
        x: width * (0.52 + Math.sin(t * 0.13 + 1.8) * 0.14),
        y: height * (0.44 + Math.cos(t * 0.15 + 0.9) * 0.13)
      }
    ];

    for (let i = 0; i < auroraSprites.length; i++) {
      const r = baseSize * palette.auroras[i].radius;
      const c = centers[i];
      ctx.drawImage(auroraSprites[i], c.x - r, c.y - r, r * 2, r * 2);
    }
  }

  function renderFrame() {
    const palette = getPalette();
    ctx.clearRect(0, 0, width, height);

    drawAurora(time, palette);

    if (pointer.active && pointerSprite) {
      pointer.x += (pointer.targetX - pointer.x) * 0.12;
      pointer.y += (pointer.targetY - pointer.y) * 0.12;
      const pr = 220;
      ctx.drawImage(pointerSprite, pointer.x - pr, pointer.y - pr, pr * 2, pr * 2);
    }

    const maxLinkDist = isMobile ? 115 : 135;
    const maxLinkDistSq = maxLinkDist * maxLinkDist;
    const cursorLinkDistSq = 165 * 165;

    // Move motes and draw pre-rendered glow sprites
    for (let i = 0; i < motes.length; i++) {
      const m = motes[i];
      if (!reduceMotion) {
        m.x += m.vx;
        m.y += m.vy;
        m.phase += m.pulseSpeed;

        if (m.x < -30) m.x = width + 30;
        if (m.x > width + 30) m.x = -30;
        if (m.y < -30) m.y = height + 30;
        if (m.y > height + 30) m.y = -30;
      }

      const pulse = 0.56 + 0.44 * Math.sin(m.phase);
      const r = m.spriteRadius * (0.9 + pulse * 0.22);
      ctx.globalAlpha = 0.45 + 0.5 * pulse;
      ctx.drawImage(moteSprites[m.colorIndex], m.x - r, m.y - r, r * 2, r * 2);
    }
    ctx.globalAlpha = 1;

    // Batch connecting filaments into a single stroke pass
    ctx.lineWidth = 0.8;
    ctx.strokeStyle = `rgba(${palette.lineRgb}, ${palette.lineAlpha})`;
    ctx.beginPath();
    for (let i = 0; i < motes.length; i++) {
      const m = motes[i];
      for (let j = i + 1; j < motes.length; j++) {
        const other = motes[j];
        const dx = m.x - other.x;
        const dy = m.y - other.y;
        if (dx * dx + dy * dy < maxLinkDistSq) {
          ctx.moveTo(m.x, m.y);
          ctx.lineTo(other.x, other.y);
        }
      }
    }
    ctx.stroke();

    if (pointer.active) {
      ctx.lineWidth = 0.9;
      ctx.strokeStyle = `rgba(${palette.cursorSecondary}, ${(palette.lineAlpha * 1.3).toFixed(3)})`;
      ctx.beginPath();
      for (let i = 0; i < motes.length; i++) {
        const m = motes[i];
        const dx = m.x - pointer.x;
        const dy = m.y - pointer.y;
        if (dx * dx + dy * dy < cursorLinkDistSq) {
          ctx.moveTo(m.x, m.y);
          ctx.lineTo(pointer.x, pointer.y);
        }
      }
      ctx.stroke();
    }
  }

  function stopLoop() {
    if (rafId !== null) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
  }

  function startLoop() {
    if (reduceMotion || paused || document.hidden || rafId !== null) return;
    lastFrameTime = performance.now();
    rafId = requestAnimationFrame(animate);
  }

  function animate(now) {
    rafId = null;
    if (reduceMotion || paused || document.hidden) return;

    const minFrameMs = isMobile ? 33 : 20;
    const elapsed = now - lastFrameTime;
    if (elapsed >= minFrameMs) {
      lastFrameTime = now - (elapsed % minFrameMs);
      time += Math.min(0.05, elapsed * 0.001);
      renderFrame();
    }
    rafId = requestAnimationFrame(animate);
  }

  window.__refreshLiveBgTheme = () => {
    buildSprites();
    renderFrame();
  };

  window.__setLiveBgPaused = value => {
    paused = Boolean(value);
    if (paused) stopLoop();
    else startLoop();
  };

  if (finePointer) {
    window.addEventListener('pointermove', event => {
      if (!pointer.active) {
        pointer.x = event.clientX;
        pointer.y = event.clientY;
      }
      pointer.targetX = event.clientX;
      pointer.targetY = event.clientY;
      pointer.active = true;
    }, { passive: true });
    document.addEventListener('pointerleave', () => {
      pointer.active = false;
    });
  }

  window.addEventListener('resize', () => {
    if (resizeTimer) clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => resize(false), 140);
  }, { passive: true });

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) stopLoop();
    else startLoop();
  });

  resize(true);
  startLoop();
})();
