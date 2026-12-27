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
  document.querySelector('meta[name="theme-color"]').content = dark ? '#060911' : '#eef2f6';
  if (typeof window.__refreshLiveBgTheme === 'function') {
    window.__refreshLiveBgTheme();
  }
}

let savedTheme = null;
try { savedTheme = localStorage.getItem('midnight-archive-astral-theme'); } catch (_) {}
applyTheme(savedTheme || 'dark');

themeButton.addEventListener('click', () => {
  const next = root.dataset.theme === 'dark' ? 'light' : 'dark';
  applyTheme(next);
  try { localStorage.setItem('midnight-archive-astral-theme', next); } catch (_) {}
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
let scrollVelocity = 0;
let prevScrollY = cachedScrollY;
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
  const nextY = window.scrollY || 0;
  scrollVelocity = Math.max(-45, Math.min(45, nextY - prevScrollY));
  prevScrollY = nextY;
  cachedScrollY = nextY;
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

// New atmospheric motion engine:
// 1. Flowing harmonic silk wave ribbons responding to scroll & cursor
// 2. Rotating concentric orbital compass arcs with depth parallax
// 3. Multi-plane rising ember/cyan bokeh sparks curving on sine currents (with motion trails)
// 4. Interactive expanding sonar ripple rings on cursor movement & clicks
(function initLiveBackground() {
  const canvas = document.getElementById('live-bg');
  if (!canvas) return;
  const ctx = canvas.getContext('2d', { alpha: true });
  if (!ctx) return;

  const palettes = {
    dark: {
      waves: [
        { rgb: '114, 224, 218', alpha: 0.22 },
        { rgb: '141, 127, 240', alpha: 0.19 },
        { rgb: '75, 135, 166', alpha: 0.17 },
        { rgb: '240, 164, 110', alpha: 0.15 },
        { rgb: '114, 224, 218', alpha: 0.13 },
        { rgb: '141, 127, 240', alpha: 0.11 }
      ],
      sparks: ['114, 224, 218', '141, 127, 240', '240, 164, 110'],
      ringRgb: '114, 224, 218',
      ringAltRgb: '141, 127, 240',
      ringAlpha: 0.11,
      rippleRgb: '114, 224, 218',
      rippleWarmRgb: '240, 164, 110',
      rippleAlpha: 0.28,
      cursorRgb: '114, 224, 218',
      cursorAlpha: 0.13
    },
    light: {
      waves: [
        { rgb: '20, 91, 110', alpha: 0.16 },
        { rgb: '75, 79, 168', alpha: 0.14 },
        { rgb: '53, 109, 140', alpha: 0.12 },
        { rgb: '184, 94, 50', alpha: 0.12 },
        { rgb: '20, 91, 110', alpha: 0.09 },
        { rgb: '75, 79, 168', alpha: 0.08 }
      ],
      sparks: ['20, 91, 110', '75, 79, 168', '184, 94, 50'],
      ringRgb: '20, 91, 110',
      ringAltRgb: '75, 79, 168',
      ringAlpha: 0.10,
      rippleRgb: '20, 91, 110',
      rippleWarmRgb: '184, 94, 50',
      rippleAlpha: 0.20,
      cursorRgb: '20, 91, 110',
      cursorAlpha: 0.09
    }
  };

  let width = 0;
  let height = 0;
  let lastWidth = 0;
  let lastHeight = 0;
  let dpr = 1;
  let isMobile = false;
  let sparks = [];
  let ripples = [];
  let rafId = null;
  let paused = false;
  let resizeTimer = null;
  let time = 0;
  let lastFrameTime = 0;
  let lastRippleTime = 0;
  let smoothedScrollVel = 0;

  let cachedTheme = null;
  let sparkSprites = [];
  let pointerSprite = null;

  const pointer = {
    x: -9999,
    y: -9999,
    targetX: -9999,
    targetY: -9999,
    nx: 0,
    ny: 0,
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
    if (cachedTheme === theme && sparkSprites.length) return;
    cachedTheme = theme;
    const palette = getPalette();

    sparkSprites = palette.sparks.map(rgb =>
      makeRadialSprite(64, [
        [0, `rgba(${rgb}, 0.96)`],
        [0.16, `rgba(${rgb}, 0.52)`],
        [0.48, `rgba(${rgb}, 0.14)`],
        [1, `rgba(${rgb}, 0)`]
      ])
    );

    pointerSprite = makeRadialSprite(192, [
      [0, `rgba(${palette.cursorRgb}, ${palette.cursorAlpha})`],
      [0.45, `rgba(${palette.rippleWarmRgb}, ${(palette.cursorAlpha * 0.45).toFixed(3)})`],
      [1, `rgba(${palette.cursorRgb}, 0)`]
    ]);
  }

  function createSparks(preservePositions) {
    const targetCount = isMobile ? 20 : 38;
    if (preservePositions && sparks.length && lastWidth > 0 && lastHeight > 0) {
      const sx = width / lastWidth;
      const sy = height / lastHeight;
      sparks.forEach(s => {
        s.x *= sx;
        s.y *= sy;
      });
      if (sparks.length > targetCount) sparks.length = targetCount;
    } else {
      sparks = [];
    }

    while (sparks.length < targetCount) {
      const idx = sparks.length;
      const layer = (idx % 3) + 1; // 1 = far, 2 = mid, 3 = near
      sparks.push({
        x: Math.random() * width,
        y: Math.random() * height,
        layer,
        speedY: (0.28 + Math.random() * 0.34) * (0.45 + layer * 0.45),
        driftAmp: 0.35 + layer * 0.25,
        freq: 0.4 + Math.random() * 0.85,
        phase: Math.random() * Math.PI * 2,
        pulseSpeed: 1.0 + Math.random() * 1.4,
        radius: 6 + layer * 5 + Math.random() * 6,
        colorIndex: idx % 3
      });
    }
  }

  function spawnRipple(x, y, maxRadius, warm) {
    if (ripples.length > 7) ripples.shift();
    ripples.push({
      x,
      y,
      r: 8,
      maxR: maxRadius,
      life: 1,
      warm: Boolean(warm)
    });
  }

  function resize(force) {
    const nextW = window.innerWidth;
    const nextH = window.innerHeight;
    const mobileNow = nextW <= 768 || !finePointer;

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
    createSparks(hadSize);

    lastWidth = width;
    lastHeight = height;
    renderFrame();
  }

  // Layer 1: Slowly rotating concentric orbital rings with cursor parallax
  function drawOrbitalRings(t, palette) {
    const cx = width * 0.68 - pointer.nx * 28;
    const cy = height * 0.44 - pointer.ny * 22 - (cachedScrollY * 0.04) % (height * 0.35);
    const maxR = Math.min(width, height) * 0.56;

    const specs = [
      { r: maxR * 0.42, rot: t * 0.09, spans: [[0, 2.2], [3.0, 4.7]], dash: [], color: palette.ringRgb, lw: 1.0, a: 1.15 },
      { r: maxR * 0.62, rot: -t * 0.06, spans: [[0.4, 2.9], [3.6, 5.4]], dash: [6, 10], color: palette.ringAltRgb, lw: 0.9, a: 0.95 },
      { r: maxR * 0.84, rot: t * 0.04, spans: [[0.2, 1.7], [2.4, 4.2], [4.9, 5.9]], dash: [], color: palette.ringRgb, lw: 0.75, a: 0.78 },
      { r: maxR * 1.04, rot: -t * 0.025, spans: [[0.8, 2.6], [3.9, 5.6]], dash: [2, 14], color: palette.rippleWarmRgb, lw: 0.85, a: 0.72 }
    ];

    ctx.save();
    ctx.translate(cx, cy);
    for (let i = 0; i < specs.length; i++) {
      const s = specs[i];
      ctx.save();
      ctx.rotate(s.rot);
      ctx.strokeStyle = `rgba(${s.color}, ${(palette.ringAlpha * s.a).toFixed(3)})`;
      ctx.lineWidth = s.lw;
      ctx.setLineDash(s.dash);
      for (let j = 0; j < s.spans.length; j++) {
        ctx.beginPath();
        ctx.arc(0, 0, s.r, s.spans[j][0], s.spans[j][1]);
        ctx.stroke();
      }
      // Subtle orbiting bead on the leading arc
      const beadAngle = s.spans[0][1];
      const bx = Math.cos(beadAngle) * s.r;
      const by = Math.sin(beadAngle) * s.r;
      ctx.setLineDash([]);
      ctx.fillStyle = `rgba(${s.color}, ${(palette.ringAlpha * 2.6).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(bx, by, i % 2 === 0 ? 2.2 : 1.7, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  }

  // Layer 2: Multi-harmonic flowing wave ribbons reacting to scroll & pointer
  function drawFlowWaves(t, palette) {
    const waveCount = isMobile ? 4 : palette.waves.length;
    const step = isMobile ? 28 : 22;
    const scrollPhase = cachedScrollY * 0.0018;
    const velBoost = Math.abs(smoothedScrollVel) * 0.9;

    ctx.save();
    for (let i = 0; i < waveCount; i++) {
      const w = palette.waves[i];
      const baseRatio = 0.16 + (i / (waveCount - 1)) * 0.72;
      const baseY = height * baseRatio;
      const amp = (24 + i * 9 + velBoost) * (isMobile ? 0.72 : 1);
      const speed = 0.34 + i * 0.065;
      const freq1 = 0.0031 + i * 0.00045;
      const freq2 = 0.0068 - i * 0.00035;
      const phaseShift = i * 1.15 + scrollPhase * (i % 2 === 0 ? 1 : -1);

      ctx.beginPath();
      for (let x = -20; x <= width + 24; x += step) {
        let y =
          baseY +
          Math.sin(x * freq1 + t * speed + phaseShift) * amp +
          Math.cos(x * freq2 - t * speed * 0.72 + phaseShift * 0.6) * (amp * 0.42);

        // Diagonal gentle tilt across viewport
        y += (x / width - 0.5) * (height * (i % 2 === 0 ? -0.14 : 0.12));

        // Soft magnetic wave bend toward cursor
        if (pointer.active) {
          const dx = x - pointer.x;
          const dy = y - pointer.y;
          const distSq = dx * dx + dy * dy;
          if (distSq < 90000) {
            const pull = (1 - Math.sqrt(distSq) / 300);
            y -= pull * pull * 34 * (dy > 0 ? 1 : -1);
          }
        }

        if (x === -20) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }

      ctx.lineWidth = i === 0 || i === 3 ? 1.55 : 1.05;
      ctx.strokeStyle = `rgba(${w.rgb}, ${w.alpha})`;
      ctx.stroke();

      // Subtle translucent glow ribbon beneath the primary waves
      if (i < 2) {
        ctx.lineTo(width + 24, height + 30);
        ctx.lineTo(-20, height + 30);
        ctx.closePath();
        const grad = ctx.createLinearGradient(0, baseY - amp, 0, Math.min(height, baseY + height * 0.28));
        grad.addColorStop(0, `rgba(${w.rgb}, ${(w.alpha * 0.26).toFixed(3)})`);
        grad.addColorStop(1, `rgba(${w.rgb}, 0)`);
        ctx.fillStyle = grad;
        ctx.fill();
      }
    }
    ctx.restore();
  }

  // Layer 3: Rising depth-layered bokeh embers curving on sinusoidal currents
  function drawSparks(t, palette) {
    const scrollBoost = smoothedScrollVel * 0.22;

    for (let i = 0; i < sparks.length; i++) {
      const s = sparks[i];
      if (!reduceMotion) {
        const swayX = Math.sin(t * s.freq + s.phase) * s.driftAmp;
        const moveY = s.speedY + scrollBoost * (s.layer * 0.35);
        s.x += swayX + pointer.nx * (s.layer * 0.14);
        s.y -= moveY;

        if (s.y < -40) {
          s.y = height + 35;
          s.x = Math.random() * width;
        } else if (s.y > height + 40) {
          s.y = -35;
          s.x = Math.random() * width;
        }
        if (s.x < -30) s.x = width + 30;
        if (s.x > width + 30) s.x = -30;
      }

      const twinkle = 0.48 + 0.52 * Math.sin(t * s.pulseSpeed + s.phase);
      const r = s.radius * (0.85 + twinkle * 0.25);

      // Subtle curved ascent trail for closer sparks
      if (s.layer >= 2 && !reduceMotion) {
        const trailLen = 10 + s.layer * 7;
        ctx.strokeStyle = `rgba(${palette.sparks[s.colorIndex]}, ${(0.18 * twinkle).toFixed(3)})`;
        ctx.lineWidth = s.layer === 3 ? 1.25 : 0.85;
        ctx.beginPath();
        ctx.moveTo(s.x, s.y);
        ctx.lineTo(s.x - Math.sin(t * s.freq + s.phase) * 5, s.y + trailLen);
        ctx.stroke();
      }

      ctx.globalAlpha = (0.32 + s.layer * 0.16) * (0.55 + twinkle * 0.45);
      ctx.drawImage(sparkSprites[s.colorIndex], s.x - r, s.y - r, r * 2, r * 2);
    }
    ctx.globalAlpha = 1;
  }

  // Layer 4: Expanding cursor sonar ripples
  function drawRipples(palette) {
    if (!ripples.length) return;
    ctx.save();
    for (let i = ripples.length - 1; i >= 0; i--) {
      const rp = ripples[i];
      rp.r += (rp.maxR - rp.r) * 0.045 + 0.5;
      rp.life -= 0.018;
      if (rp.life <= 0) {
        ripples.splice(i, 1);
        continue;
      }
      const rgb = rp.warm ? palette.rippleWarmRgb : palette.rippleRgb;
      ctx.strokeStyle = `rgba(${rgb}, ${(rp.life * rp.life * palette.rippleAlpha).toFixed(3)})`;
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.arc(rp.x, rp.y, rp.r, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }

  function renderFrame() {
    const palette = getPalette();
    ctx.clearRect(0, 0, width, height);

    smoothedScrollVel *= 0.90;
    scrollVelocity *= 0.85;
    smoothedScrollVel += scrollVelocity * 0.12;

    if (pointer.active) {
      pointer.x += (pointer.targetX - pointer.x) * 0.14;
      pointer.y += (pointer.targetY - pointer.y) * 0.14;
      pointer.nx = width > 0 ? (pointer.x / width - 0.5) * 2 : 0;
      pointer.ny = height > 0 ? (pointer.y / height - 0.5) * 2 : 0;
    } else {
      pointer.nx *= 0.95;
      pointer.ny *= 0.95;
    }

    drawOrbitalRings(time, palette);
    drawFlowWaves(time, palette);

    if (pointer.active && pointerSprite) {
      const pr = 210;
      ctx.drawImage(pointerSprite, pointer.x - pr, pointer.y - pr, pr * 2, pr * 2);
    }

    drawSparks(time, palette);
    drawRipples(palette);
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

    const minFrameMs = isMobile ? 33 : 18;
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

      const now = performance.now();
      if (!reduceMotion && now - lastRippleTime > 380) {
        lastRippleTime = now;
        spawnRipple(event.clientX, event.clientY, 105, Math.random() > 0.6);
      }
    }, { passive: true });

    window.addEventListener('pointerdown', event => {
      if (!reduceMotion) {
        spawnRipple(event.clientX, event.clientY, 170, true);
      }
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
