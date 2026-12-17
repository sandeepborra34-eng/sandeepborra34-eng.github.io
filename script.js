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
function updateScrollProgress() {
  const max = document.documentElement.scrollHeight - window.innerHeight;
  const percent = max > 0 ? (window.scrollY / max) * 100 : 0;
  progress.style.width = `${Math.min(100, Math.max(0, percent))}%`;
}
window.addEventListener('scroll', updateScrollProgress, { passive: true });
window.addEventListener('resize', updateScrollProgress);
updateScrollProgress();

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

if (!reduceMotion && finePointer) {
  document.querySelectorAll('.tilt-card').forEach(card => {
    card.addEventListener('pointermove', event => {
      const rect = card.getBoundingClientRect();
      const x = (event.clientX - rect.left) / rect.width;
      const y = (event.clientY - rect.top) / rect.height;
      const rotateY = (x - 0.5) * 10;
      const rotateX = (0.5 - y) * 8;
      card.style.setProperty('--tilt-x', `${rotateX.toFixed(2)}deg`);
      card.style.setProperty('--tilt-y', `${rotateY.toFixed(2)}deg`);
      card.style.setProperty('--mx', `${(x * 100).toFixed(2)}%`);
      card.style.setProperty('--my', `${(y * 100).toFixed(2)}%`);
    });
    card.addEventListener('pointerleave', () => {
      card.style.setProperty('--tilt-x', '0deg');
      card.style.setProperty('--tilt-y', '0deg');
    });
  });

  document.querySelectorAll('.profile-link-card').forEach(card => {
    card.addEventListener('pointermove', event => {
      const rect = card.getBoundingClientRect();
      const x = (event.clientX - rect.left) / rect.width;
      const y = (event.clientY - rect.top) / rect.height;
      card.style.setProperty('--mx', `${(x * 100).toFixed(2)}%`);
      card.style.setProperty('--my', `${(y * 100).toFixed(2)}%`);
    });
  });

  const heroArt = document.querySelector('.hero-art');
  if (heroArt) {
    heroArt.addEventListener('pointermove', event => {
      const rect = heroArt.getBoundingClientRect();
      const x = (event.clientX - rect.left) / rect.width;
      const y = (event.clientY - rect.top) / rect.height;
      const rx = (0.5 - y) * 7;
      const ry = (x - 0.5) * 9;
      heroArt.style.setProperty('--corridor-rx', `${rx.toFixed(2)}deg`);
      heroArt.style.setProperty('--corridor-ry', `${ry.toFixed(2)}deg`);
    });
    heroArt.addEventListener('pointerleave', () => {
      heroArt.style.setProperty('--corridor-rx', '0deg');
      heroArt.style.setProperty('--corridor-ry', '0deg');
    });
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

// Live glowing atmospheric background matching dark & light portfolio palettes.
(function initLiveBackground() {
  const canvas = document.getElementById('live-bg');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const palettes = {
    dark: {
      auroras: [
        { rgb: '154, 184, 156', alpha: 0.16, radius: 0.44 },
        { rgb: '182, 155, 120', alpha: 0.14, radius: 0.40 },
        { rgb: '212, 224, 214', alpha: 0.08, radius: 0.34 }
      ],
      motes: ['182, 196, 178', '182, 155, 120', '224, 232, 223'],
      lineRgb: '182, 196, 178',
      lineAlpha: 0.14,
      cursorPrimary: '182, 196, 178',
      cursorSecondary: '182, 155, 120',
      cursorAlpha: 0.15
    },
    light: {
      auroras: [
        { rgb: '54, 96, 68', alpha: 0.16, radius: 0.46 },
        { rgb: '148, 108, 64', alpha: 0.15, radius: 0.42 },
        { rgb: '255, 251, 238', alpha: 0.46, radius: 0.38 }
      ],
      motes: ['39, 68, 50', '117, 83, 47', '70, 97, 78'],
      lineRgb: '39, 68, 50',
      lineAlpha: 0.13,
      cursorPrimary: '39, 68, 50',
      cursorSecondary: '117, 83, 47',
      cursorAlpha: 0.12
    }
  };

  let width = 0;
  let height = 0;
  let dpr = 1;
  let motes = [];
  let rafId = null;
  let time = 0;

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

  function createMotes() {
    const count = Math.min(54, Math.max(24, Math.floor((width * height) / 28000)));
    motes = Array.from({ length: count }, (_, index) => ({
      x: Math.random() * width,
      y: Math.random() * height,
      vx: (Math.random() - 0.5) * 0.28,
      vy: (Math.random() - 0.5) * 0.24 - 0.05,
      size: 1.2 + Math.random() * 2.2,
      glowRadius: 12 + Math.random() * 22,
      phase: Math.random() * Math.PI * 2,
      pulseSpeed: 0.012 + Math.random() * 0.018,
      colorIndex: index % 3
    }));
  }

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    createMotes();
    if (reduceMotion) renderFrame();
  }

  function drawAurora(t, palette) {
    const scrollShift = (window.scrollY || 0) * 0.04;
    const baseSize = Math.max(width, height);
    const centers = [
      {
        x: width * (0.22 + Math.sin(t * 0.23) * 0.14),
        y: height * (0.26 + Math.cos(t * 0.19) * 0.12) - (scrollShift % 120) * 0.35
      },
      {
        x: width * (0.78 + Math.cos(t * 0.17) * 0.13),
        y: height * (0.68 + Math.sin(t * 0.21) * 0.14) + (scrollShift % 140) * 0.25
      },
      {
        x: width * (0.52 + Math.sin(t * 0.14 + 1.8) * 0.18),
        y: height * (0.44 + Math.cos(t * 0.16 + 0.9) * 0.16)
      }
    ];

    palette.auroras.forEach((orb, idx) => {
      const c = centers[idx];
      const r = baseSize * orb.radius;
      const grad = ctx.createRadialGradient(c.x, c.y, 0, c.x, c.y, r);
      grad.addColorStop(0, `rgba(${orb.rgb}, ${orb.alpha})`);
      grad.addColorStop(0.5, `rgba(${orb.rgb}, ${(orb.alpha * 0.38).toFixed(3)})`);
      grad.addColorStop(1, `rgba(${orb.rgb}, 0)`);
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(c.x, c.y, r, 0, Math.PI * 2);
      ctx.fill();
    });
  }

  function drawPointerAura(palette) {
    if (!pointer.active) return;
    pointer.x += (pointer.targetX - pointer.x) * 0.09;
    pointer.y += (pointer.targetY - pointer.y) * 0.09;

    const r = 240;
    const grad = ctx.createRadialGradient(pointer.x, pointer.y, 0, pointer.x, pointer.y, r);
    grad.addColorStop(0, `rgba(${palette.cursorPrimary}, ${palette.cursorAlpha})`);
    grad.addColorStop(0.42, `rgba(${palette.cursorSecondary}, ${(palette.cursorAlpha * 0.55).toFixed(3)})`);
    grad.addColorStop(1, `rgba(${palette.cursorPrimary}, 0)`);
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(pointer.x, pointer.y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  function renderFrame() {
    const palette = getPalette();
    ctx.clearRect(0, 0, width, height);

    drawAurora(time, palette);
    drawPointerAura(palette);

    const maxLinkDist = 135;
    const cursorLinkDist = 175;

    for (let i = 0; i < motes.length; i++) {
      const m = motes[i];
      if (!reduceMotion) {
        m.x += m.vx;
        m.y += m.vy;
        m.phase += m.pulseSpeed;

        if (pointer.active) {
          const dx = m.x - pointer.x;
          const dy = m.y - pointer.y;
          const distSq = dx * dx + dy * dy;
          if (distSq > 4 && distSq < 19600) {
            const dist = Math.sqrt(distSq);
            const push = (1 - dist / 140) * 0.045;
            m.x += (dx / dist) * push;
            m.y += (dy / dist) * push;
          }
        }

        if (m.x < -30) m.x = width + 30;
        if (m.x > width + 30) m.x = -30;
        if (m.y < -30) m.y = height + 30;
        if (m.y > height + 30) m.y = -30;
      }

      const rgb = palette.motes[m.colorIndex];
      const pulse = 0.52 + 0.48 * Math.sin(m.phase);
      const glowR = m.glowRadius * (0.85 + pulse * 0.35);

      // Soft outer glow halo
      const halo = ctx.createRadialGradient(m.x, m.y, 0, m.x, m.y, glowR);
      halo.addColorStop(0, `rgba(${rgb}, ${(0.34 * pulse).toFixed(3)})`);
      halo.addColorStop(0.45, `rgba(${rgb}, ${(0.12 * pulse).toFixed(3)})`);
      halo.addColorStop(1, `rgba(${rgb}, 0)`);
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(m.x, m.y, glowR, 0, Math.PI * 2);
      ctx.fill();

      // Crisp luminous core
      ctx.fillStyle = `rgba(${rgb}, ${(0.55 + 0.35 * pulse).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(m.x, m.y, m.size, 0, Math.PI * 2);
      ctx.fill();

      // Filaments between nearby motes
      for (let j = i + 1; j < motes.length; j++) {
        const other = motes[j];
        const dx = m.x - other.x;
        const dy = m.y - other.y;
        const dist = Math.hypot(dx, dy);
        if (dist < maxLinkDist) {
          const lineStrength = (1 - dist / maxLinkDist) * palette.lineAlpha;
          ctx.strokeStyle = `rgba(${palette.lineRgb}, ${lineStrength.toFixed(3)})`;
          ctx.lineWidth = 0.8;
          ctx.beginPath();
          ctx.moveTo(m.x, m.y);
          ctx.lineTo(other.x, other.y);
          ctx.stroke();
        }
      }

      // Subtle filament to active pointer lantern
      if (pointer.active) {
        const cdx = m.x - pointer.x;
        const cdy = m.y - pointer.y;
        const cdist = Math.hypot(cdx, cdy);
        if (cdist < cursorLinkDist) {
          const strength = (1 - cdist / cursorLinkDist) * (palette.lineAlpha * 1.45);
          ctx.strokeStyle = `rgba(${palette.cursorSecondary}, ${strength.toFixed(3)})`;
          ctx.lineWidth = 0.9;
          ctx.beginPath();
          ctx.moveTo(m.x, m.y);
          ctx.lineTo(pointer.x, pointer.y);
          ctx.stroke();
        }
      }
    }
  }

  function animate() {
    if (!document.hidden) {
      time += 0.016;
      renderFrame();
    }
    rafId = requestAnimationFrame(animate);
  }

  window.__refreshLiveBgTheme = () => {
    renderFrame();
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

  window.addEventListener('resize', resize);
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && !reduceMotion && rafId === null) {
      rafId = requestAnimationFrame(animate);
    }
  });

  resize();
  if (reduceMotion) {
    renderFrame();
  } else {
    rafId = requestAnimationFrame(animate);
  }
})();
