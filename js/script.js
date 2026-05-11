function initFloatingNav() {
  const header = document.querySelector('.site-floating-header');
  if (!header) return;

  let threshold = 0;
  let ticking = false;

  function calcThreshold() {
    const hero = document.getElementById('hero');
    threshold = hero
      ? hero.offsetHeight * 0.6
      : Math.min(window.innerHeight * 0.6, 480);
  }

  function updateNav() {
    if (window.scrollY > threshold) {
      header.classList.add('visible');
    } else {
      header.classList.remove('visible');
    }
    ticking = false;
  }

  function onScroll() {
    if (!ticking) {
      requestAnimationFrame(updateNav);
      ticking = true;
    }
  }

  calcThreshold();
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', calcThreshold, { passive: true });
}

function initStarfield() {
  const canvas = document.getElementById('starfield');
  if (!canvas) return;

  const ctx = canvas.getContext('2d');
  const DPR = Math.min(window.devicePixelRatio || 1, 2);
  let stars = [];
  let meteors = [];
  let rafId = null;
  let resizeTimer = null;
  let nextMeteorAt = 0;

  const PALETTE = [
    { c: 'rgba(245,240,232,0.72)', w: 0.60 }, // --text-muted
    { c: '#f5f0e8',                w: 0.25 }, // --text-primary
    { c: '#ffd23f',                w: 0.08 }, // --accent-star
    { c: '#5ce0d8',                w: 0.04 }, // --cosmic-cyan
    { c: '#6a3cbc',                w: 0.02 }, // --cosmic-purple
    { c: '#c8508c',                w: 0.01 }, // --cosmic-rose
  ];

  function pickColor() {
    const r = Math.random();
    let acc = 0;
    for (const p of PALETTE) {
      acc += p.w;
      if (r < acc) return p.c;
    }
    return PALETTE[0].c;
  }

  function createStar(w, h) {
    const rnd    = Math.random();
    const radius = (rnd < 0.70)  ? Math.random() * 0.5 + 0.2   // 70% small  0.2–0.7
                 : (rnd < 0.90)  ? Math.random() * 0.7 + 0.7   // 20% medium 0.7–1.4
                 :                  Math.random() * 1.0 + 1.5;  // 10% large  1.5–2.5
    const large  = radius >= 1.5;
    return {
      x:          Math.random() * w,
      y:          Math.random() * h,
      radius,
      opacity:    Math.random() * 0.5 + 0.5,
      phase:      Math.random() * Math.PI * 2,
      speed:      Math.random() * 0.008 + 0.003,
      driftX:     (Math.random() - 0.5) * 0.015,
      driftY:     (Math.random() - 0.5) * 0.015,
      color:      pickColor(),
      pulsePhase: large ? Math.random() * Math.PI * 2 : 0,
      // period 2–5 s at 60 fps → speed = 2π / (period × 60)
      pulseSpeed: large ? (Math.PI * 2) / ((2 + Math.random() * 3) * 60) : 0,
    };
  }

  function createMeteor(w, h) {
    // 30–60° from vertical → diagonal top-left to bottom-right
    const angle = Math.PI / 6 + Math.random() * (Math.PI / 6);
    const nx    = Math.sin(angle);
    const ny    = Math.cos(angle);
    const speed = 9 + Math.random() * 4;   // 9–13 px/frame
    const len   = 80 + Math.random() * 50; // 80–130px trail
    return {
      x:  Math.random() * (w + 200) - 100, // spread across full width + slight bleed
      y:  -len,
      vx: nx * speed,
      vy: ny * speed,
      nx, ny, len,
    };
  }

  function resize() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    canvas.width        = Math.round(w * DPR);
    canvas.height       = Math.round(h * DPR);
    canvas.style.width  = w + 'px';
    canvas.style.height = h + 'px';
    ctx.scale(DPR, DPR);
    const count = Math.max(160, Math.min(600, Math.floor((w * h) / 5000)));
    stars   = Array.from({ length: count }, () => createStar(w, h));
    meteors = [];
  }

  function draw(timestamp) {
    const w = canvas.width / DPR;
    const h = canvas.height / DPR;
    ctx.clearRect(0, 0, w, h);

    // Stars
    for (let i = 0; i < stars.length; i++) {
      const s = stars[i];
      s.phase += s.speed;
      const twinkle = 0.5 + 0.5 * Math.sin(s.phase);
      let alpha = s.opacity * (0.4 + 0.6 * twinkle);

      if (s.pulseSpeed > 0) {
        s.pulsePhase += s.pulseSpeed;
        alpha = Math.min(1, alpha * (1 + 0.35 * Math.sin(s.pulsePhase)));
      }

      s.x += s.driftX;
      s.y += s.driftY;
      if (s.x < 0)      s.x = w;
      else if (s.x > w) s.x = 0;
      if (s.y < 0)      s.y = h;
      else if (s.y > h) s.y = 0;

      ctx.globalAlpha = alpha;
      ctx.fillStyle   = s.color;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.radius, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.globalAlpha = 1;

    // Spawn meteor: 1 every 2–3 s
    if (timestamp >= nextMeteorAt) {
      meteors.push(createMeteor(w, h));
      nextMeteorAt = timestamp + 2000 + Math.random() * 1000;
    }

    // Meteors
    for (let i = meteors.length - 1; i >= 0; i--) {
      const m = meteors[i];
      m.x += m.vx;
      m.y += m.vy;

      // Remove once tail clears both bottom and right edges
      if (m.y > h + m.len + 10 || m.x > w + m.len + 10) {
        meteors.splice(i, 1);
        continue;
      }

      const tx = m.x - m.nx * m.len;
      const ty = m.y - m.ny * m.len;

      const grad = ctx.createLinearGradient(tx, ty, m.x, m.y);
      grad.addColorStop(0,   'rgba(245,240,232,0)');
      grad.addColorStop(0.6, 'rgba(245,240,232,0.35)');
      grad.addColorStop(1,   'rgba(245,240,232,0.90)');

      ctx.strokeStyle = grad;
      ctx.lineWidth   = 1.5;
      ctx.lineCap     = 'round';
      ctx.globalAlpha = 1;
      ctx.beginPath();
      ctx.moveTo(tx, ty);
      ctx.lineTo(m.x, m.y);
      ctx.stroke();
    }

    rafId = requestAnimationFrame(draw);
  }

  function onResize() {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(resize, 150);
  }

  function onVisibility() {
    if (document.hidden) {
      cancelAnimationFrame(rafId);
      rafId = null;
    } else if (!rafId) {
      rafId = requestAnimationFrame(draw);
    }
  }

  resize();
  rafId = requestAnimationFrame(draw);
  window.addEventListener('resize', onResize, { passive: true });
  document.addEventListener('visibilitychange', onVisibility);
}

function initCharacters() {
  const mario = document.querySelector('.hero-media--mario');
  const yoshi = document.querySelector('.hero-media--yoshi');
  if (!mario || !yoshi) return;

  let rafId = null;

  function update() {
    // Drift downward at 20% of scroll speed — characters stay in viewport
    // throughout the full page and visibly react to scroll up/down
    const drift = window.scrollY * 0.2;
    mario.style.setProperty('--char-drift', `${drift}px`);
    yoshi.style.setProperty('--char-drift', `${drift}px`);
    rafId = null;
  }

  window.addEventListener('scroll', () => {
    if (!rafId) {
      rafId = requestAnimationFrame(update);
    }
  }, { passive: true });

  update();
}

function initPersonagensBg() {
  const section = document.getElementById('personagens');
  if (!section) return;

  let rafId = null;

  function update() {
    const rect = section.getBoundingClientRect();
    const progress = (window.innerHeight - rect.top) / (window.innerHeight + rect.height);
    const clamped  = Math.max(0, Math.min(1, progress));
    const shift    = (clamped - 0.5) * 80;
    section.style.setProperty('--personagens-bg-y', `${shift}px`);
    rafId = null;
  }

  window.addEventListener('scroll', () => {
    if (!rafId) rafId = requestAnimationFrame(update);
  }, { passive: true });
  window.addEventListener('resize', update, { passive: true });
  update();
}

function initScrollAnim() {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  if (typeof ScrollParallax === 'undefined') return;

  ScrollParallax.create({
    trigger: '#hero',
    targets: '.hero-luma--left',
    lerp:    0.08,
    speed:  -0.15,
    rotate: -4,
  });

  ScrollParallax.create({
    trigger: '#hero',
    targets: '.hero-luma--right',
    lerp:    0.08,
    speed:  -0.20,
    rotate:  4,
  });

  ScrollParallax.create({
    trigger: '#hero',
    targets: '.hero-luma--scroll',
    lerp:    0.06,
    speed:   0.25,
  });

  const charSpeeds = [
    ['.character--mario',    -0.12],
    ['.character--luigi',    -0.18],
    ['.character--peach',    -0.10],
    ['.character--rosalina', -0.15],
    ['.character--yoshi',    -0.08],
    ['.character--bowser-jr',-0.13],
  ];

  charSpeeds.forEach(([sel, speed]) => {
    ScrollParallax.create({
      trigger: '#personagens',
      targets: sel,
      lerp:    0.10,
      speed,
    });
  });
}

function initCountdown() {
  const section = document.querySelector('.countdown-section');
  if (!section) return;

  const targetStr = section.dataset.targetDate;
  if (!targetStr || targetStr.startsWith('[')) return;

  const target    = new Date(targetStr + 'T00:00:00');
  const label     = document.getElementById('countdown-label');
  const premiered = document.getElementById('countdown-premiered');

  const units = {
    days:    section.querySelector('[data-countdown="days"]'),
    hours:   section.querySelector('[data-countdown="hours"]'),
    minutes: section.querySelector('[data-countdown="minutes"]'),
    seconds: section.querySelector('[data-countdown="seconds"]'),
  };

  function pad(n) { return String(Math.max(0, n)).padStart(2, '0'); }

  if (new Date() >= target) {
    // Já estreou — anima 05→00 nos segundos e exibe aviso
    if (label) label.textContent = 'ESTREOU EM';
    let sec = 5;
    function animateToZero() {
      units.seconds.textContent = pad(sec);
      if (sec > 0) {
        sec--;
        setTimeout(animateToZero, 500);
      } else if (premiered) {
        setTimeout(() => premiered.classList.add('visible'), 400);
      }
    }
    setTimeout(animateToZero, 700);
    return;
  }

  // Countdown normal (estreia futura)
  function tick() {
    const remaining = target - new Date();
    if (remaining <= 0) {
      ['days', 'hours', 'minutes', 'seconds'].forEach(k => { units[k].textContent = '00'; });
      if (label) label.textContent = 'ESTREOU EM';
      if (premiered) premiered.classList.add('visible');
      return;
    }
    units.days.textContent    = pad(Math.floor(remaining / 86400000));
    units.hours.textContent   = pad(Math.floor((remaining % 86400000) / 3600000));
    units.minutes.textContent = pad(Math.floor((remaining % 3600000) / 60000));
    units.seconds.textContent = pad(Math.floor((remaining % 60000) / 1000));
    setTimeout(tick, 1000);
  }
  tick();
}

document.addEventListener('DOMContentLoaded', () => {
  initFloatingNav();
  initStarfield();
  initCharacters();
  initPersonagensBg();
  initScrollAnim();
  initCountdown();
});
