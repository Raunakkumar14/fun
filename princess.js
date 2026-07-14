/* ========================================================
   princess.js — Secret Princess Mode Engine
   An original enchanted fairy-tale world for someone special
   ======================================================== */
(function () {
  'use strict';

  /* ─────────────────────────────────────────────────────
     CONFIGURATION
  ───────────────────────────────────────────────────── */
  const CFG = {
    PRINCESS_NAME: 'Naz',
    // Set to a local mp3 filename (e.g. 'princess_music.mp3') to use your own audio.
    // If null or file not found, the Web Audio API ambient synthesizer takes over.
    AUDIO_FILE: null,
  };

  /* ─────────────────────────────────────────────────────
     STATE
  ───────────────────────────────────────────────────── */
  const S = {
    active: false,
    fairyAnimId: null,
    fwAnimId: null,
    stars: [], lanterns: [], fireflies: [],
    petals: [], butterflies: [], particles: [],
    sparks: [],
    audioCtx: null,
    masterGain: null,
    musicMuted: false,
    mirrorDone: false,
    finaleDone: false,
    bgMusic: null,       // site's original audio element
    bgMusicVol: 1,
    butterfliesBuilt: false,
  };

  /* ─────────────────────────────────────────────────────
     UTILITY
  ───────────────────────────────────────────────────── */
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const rand = (min, max) => Math.random() * (max - min) + min;
  const pick = arr => arr[Math.floor(Math.random() * arr.length)];

  async function typewrite(el, text, spd = 45) {
    el.textContent = '';
    for (const ch of text) {
      el.textContent += ch;
      await sleep(spd);
    }
  }

  function floatSparkle(x, y) {
    const el = document.createElement('span');
    const dur = rand(1.4, 2.6).toFixed(2);
    el.className = 'p-floating-sparkle';
    el.textContent = pick(['✨', '⭐', '🌟', '💛', '✦', '🌸']);
    el.style.cssText =
      `left:${x}px;top:${y}px;font-size:${rand(12, 22)}px;--dur:${dur}s`;
    document.body.appendChild(el);
    setTimeout(() => el.remove(), dur * 1000 + 200);
  }

  /* ─────────────────────────────────────────────────────
     INIT — attach listeners after DOM ready
  ───────────────────────────────────────────────────── */
  function init() {
    S.bgMusic = document.getElementById('bg-music');

    /* Hook into the existing "Click Me ❤️" button — 
       wait 2.5 s so the existing confetti runs first */
    const revBtn = document.getElementById('reveal-btn');
    if (revBtn) {
      revBtn.addEventListener('click', () => {
        setTimeout(activatePrincessMode, 2500);
      });
    }

    /* Music toggle */
    document.getElementById('p-music-btn')
      ?.addEventListener('click', toggleMusic);

    /* Mirror */
    document.getElementById('magic-mirror')
      ?.addEventListener('click', handleMirrorClick);

    /* Return button */
    document.getElementById('princess-return-btn')
      ?.addEventListener('click', exitPrincessMode);

    /* Lightbox close */
    document.querySelector('#royal-lightbox .lb-close-btn')
      ?.addEventListener('click', closeLightbox);
    document.getElementById('royal-lightbox')
      ?.addEventListener('click', e => {
        if (e.target === document.getElementById('royal-lightbox')) closeLightbox();
      });

    /* Build garden & gallery in background */
    buildGarden();
    buildRoyalGallery();
    setupVideoMemory();

    /* IntersectionObserver to auto-start finale */
    const finaleSection = document.getElementById('section-finale');
    if (finaleSection) {
      const obs = new IntersectionObserver(entries => {
        if (entries[0].isIntersecting) {
          startGrandFinale();
          obs.disconnect();
        }
      }, { threshold: 0.25 });
      obs.observe(finaleSection);
    }
  }

  /* ─────────────────────────────────────────────────────
     ACTIVATE PRINCESS MODE
  ───────────────────────────────────────────────────── */
  function activatePrincessMode() {
    if (S.active) return;
    S.active = true;

    const overlay = document.getElementById('princess-overlay');
    if (!overlay) return;

    overlay.classList.add('p-show');
    requestAnimationFrame(() => requestAnimationFrame(() => {
      overlay.classList.add('p-fading-in');
    }));

    fadeBgMusicOut();
    startIntroSparkles();
    runIntroSequence();
  }

  /* ─────────────────────────────────────────────────────
     FADE OUT SITE MUSIC
  ───────────────────────────────────────────────────── */
  function fadeBgMusicOut() {
    const m = S.bgMusic;
    if (!m || m.paused) return;
    S.bgMusicVol = m.volume;
    const step = setInterval(() => {
      if (m.volume > 0.06) m.volume = Math.max(0, m.volume - 0.06);
      else { m.volume = 0; m.pause(); clearInterval(step); }
    }, 100);
  }

  function restoreBgMusic() {
    const m = S.bgMusic;
    if (!m) return;
    m.volume = 0;
    m.play().catch(() => {});
    const step = setInterval(() => {
      if (m.volume < S.bgMusicVol - 0.06) m.volume = Math.min(S.bgMusicVol, m.volume + 0.06);
      else { m.volume = S.bgMusicVol; clearInterval(step); }
    }, 100);
  }

  /* ─────────────────────────────────────────────────────
     INTRO SPARKLES CANVAS
  ───────────────────────────────────────────────────── */
  function startIntroSparkles() {
    const canvas = document.getElementById('intro-sparkle-canvas');
    if (!canvas) return;
    canvas.width  = window.innerWidth;
    canvas.height = window.innerHeight;
    const ctx = canvas.getContext('2d');

    const dots = Array.from({ length: 130 }, () => ({
      x: rand(0, canvas.width), y: rand(0, canvas.height),
      r: rand(0.4, 2.2), op: rand(0, 1),
      spd: rand(0.008, 0.03), dir: Math.random() > 0.5 ? 1 : -1,
      col: pick(['#ffd700', '#fff', '#e8d5f8', '#ffaac5', '#7effef']),
    }));

    (function tick() {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      dots.forEach(d => {
        d.op += d.spd * d.dir;
        if (d.op >= 1) { d.op = 1; d.dir = -1; }
        if (d.op <= 0) { d.op = 0; d.dir = 1; d.x = rand(0, canvas.width); d.y = rand(0, canvas.height); }
        ctx.save();
        ctx.globalAlpha = d.op * 0.9;
        ctx.fillStyle = d.col;
        ctx.shadowBlur = 8; ctx.shadowColor = d.col;
        ctx.beginPath(); ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      });
      if (S.active) requestAnimationFrame(tick);
    })();
  }

  /* ─────────────────────────────────────────────────────
     CINEMATIC INTRO TEXT
  ───────────────────────────────────────────────────── */
  async function runIntroSequence() {
    const wrap = document.getElementById('intro-text-wrapper');
    if (!wrap) return;

    const lines = [
      { text: 'Wait...', hold: 1600 },
      { text: 'I have one last surprise...', hold: 2000 },
      { text: `Welcome to a magical kingdom...`, hold: 2600 },
    ];

    await sleep(800);
    for (const l of lines) {
      const el = document.createElement('span');
      el.className = 'intro-line';
      wrap.appendChild(el);
      await sleep(80);
      el.classList.add('p-visible');
      el.textContent = l.text;
      await sleep(l.hold);
    }

    await sleep(600);

    /* Fade intro screen */
    const introScreen = document.getElementById('princess-intro-screen');
    if (introScreen) introScreen.classList.add('p-fade-out');

    await sleep(2200);

    /* Show fairy world */
    const world = document.getElementById('fairy-world');
    if (world) world.classList.add('p-visible');

    initFairyCanvas();
    startPrincessMusic();
    await sleep(900);
    dropCrown();
  }

  /* ─────────────────────────────────────────────────────
     FAIRY CANVAS — full animated background
  ───────────────────────────────────────────────────── */
  function initFairyCanvas() {
    const canvas = document.getElementById('fairy-bg-canvas');
    if (!canvas) return;

    function resize() {
      canvas.width  = window.innerWidth;
      canvas.height = window.innerHeight;
    }
    resize();
    window.addEventListener('resize', resize);

    const ctx = canvas.getContext('2d');
    const w = () => canvas.width, h = () => canvas.height;

    buildStars(); buildLanterns(); buildFireflies();
    buildPetals(); buildFairyBflies(); buildParticles();

    (function tick() {
      const W = w(), H = h(), t = performance.now() * 0.001;
      drawSky(ctx, W, H);
      drawMoon(ctx, W, H, t);
      drawStars(ctx, t);
      drawCastle(ctx, W, H, t);
      drawFog(ctx, W, H, t);
      drawPetals(ctx, W, H);
      drawLanterns(ctx, W, H, t);
      drawFireflies(ctx, W, H, t);
      drawParticles(ctx, W, H);
      drawFairyBflies(ctx, W, H, t);
      if (S.active) S.fairyAnimId = requestAnimationFrame(tick);
    })();
  }

  /* SKY */
  function drawSky(ctx, W, H) {
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0,    '#04040e');
    g.addColorStop(0.32, '#0a0d30');
    g.addColorStop(0.62, '#18185a');
    g.addColorStop(0.85, '#2e1b6a');
    g.addColorStop(1,    '#1a0d3d');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);

    /* ambient magical haze */
    const haze = ctx.createRadialGradient(W * 0.5, H * 0.3, 0, W * 0.5, H * 0.3, W * 0.55);
    haze.addColorStop(0, 'rgba(90,70,200,0.07)');
    haze.addColorStop(1, 'transparent');
    ctx.fillStyle = haze; ctx.fillRect(0, 0, W, H);
  }

  /* MOON */
  function drawMoon(ctx, W, H, t) {
    const mx = W * 0.78, my = H * 0.17, mr = 54;

    /* outer glow halo */
    const halo = ctx.createRadialGradient(mx, my, mr * 0.4, mx, my, mr * 3.2);
    halo.addColorStop(0, 'rgba(220,220,175,0.14)');
    halo.addColorStop(1, 'transparent');
    ctx.fillStyle = halo;
    ctx.beginPath(); ctx.arc(mx, my, mr * 3.2, 0, Math.PI * 2); ctx.fill();

    /* moon disc */
    const disc = ctx.createRadialGradient(mx - 14, my - 13, 4, mx, my, mr);
    disc.addColorStop(0,   '#fffff2');
    disc.addColorStop(0.5, '#eeeece');
    disc.addColorStop(1,   '#c8c8a0');
    ctx.shadowBlur = 28; ctx.shadowColor = 'rgba(255,255,220,0.6)';
    ctx.fillStyle = disc;
    ctx.beginPath(); ctx.arc(mx, my, mr, 0, Math.PI * 2); ctx.fill();
    ctx.shadowBlur = 0;
  }

  /* STARS */
  function buildStars() {
    S.stars = Array.from({ length: 220 }, () => ({
      x: rand(0, 1), y: rand(0, 0.78),
      r: rand(0.3, 1.8), base: rand(0.15, 0.75),
      op: rand(0.15, 0.75), spd: rand(0.005, 0.025),
      dir: Math.random() > 0.5 ? 1 : -1,
    }));
  }
  function drawStars(ctx, t) {
    S.stars.forEach(s => {
      const canvas = document.getElementById('fairy-bg-canvas');
      const W = canvas.width, H = canvas.height;
      s.op += s.spd * s.dir;
      if (s.op > s.base + 0.3) s.dir = -1;
      if (s.op < s.base - 0.2) s.dir = 1;
      s.op = Math.max(0.04, Math.min(1, s.op));
      ctx.save();
      ctx.globalAlpha = s.op;
      ctx.fillStyle = '#fff';
      ctx.shadowBlur = s.r * 4; ctx.shadowColor = 'rgba(200,220,255,0.85)';
      ctx.beginPath(); ctx.arc(s.x * W, s.y * H, s.r, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    });
  }

  /* CASTLE */
  function drawCastle(ctx, W, H, t) {
    const cx = W * 0.22;

    /* ambient castle glow */
    const cg = ctx.createRadialGradient(cx, H - 200, 30, cx, H - 200, 260);
    cg.addColorStop(0, 'rgba(255,215,0,0.07)');
    cg.addColorStop(1, 'transparent');
    ctx.fillStyle = cg; ctx.fillRect(0, 0, W, H);

    const col = '#0a0820';
    /* outer wall */
    ctx.fillStyle = col;
    ctx.fillRect(cx - 100, H - 78, 200, 78);

    /* side towers */
    drawTower(ctx, cx - 95, H, 48, 128, 40, t, col);
    drawTower(ctx, cx + 47, H, 48, 128, 40, t, col);

    /* main keep */
    drawTower(ctx, cx - 38, H, 76, 200, 58, t, col);

    /* glowing windows */
    const wa = 0.52 + Math.sin(t * 0.7) * 0.14;
    ctx.fillStyle = `rgba(255,195,70,${wa})`;
    ctx.shadowBlur = 14; ctx.shadowColor = '#ffd700';

    /* main keep windows */
    const keepTop = H - 200;
    [[cx - 10, keepTop + 48, 20, 18],
     [cx - 9,  keepTop + 98, 18, 15],
     [cx - 9,  keepTop + 145, 18, 15]].forEach(([x, y, ww, wh]) => {
      ctx.beginPath();
      ctx.arc(x + ww / 2, y + 5, ww / 2, Math.PI, 0);
      ctx.rect(x, y + 5, ww, wh);
      ctx.fill();
    });

    /* side tower windows */
    [cx - 71, cx + 71].forEach(tx => {
      ctx.beginPath();
      ctx.arc(tx, H - 98, 7, Math.PI, 0);
      ctx.rect(tx - 7, H - 98, 14, 12);
      ctx.fill();
    });
    ctx.shadowBlur = 0;
  }

  function drawTower(ctx, x, ground, w, h, peak, t, col) {
    ctx.fillStyle = col;
    ctx.fillRect(x, ground - h, w, h);
    ctx.beginPath();
    ctx.moveTo(x + w / 2, ground - h - peak);
    ctx.lineTo(x, ground - h);
    ctx.lineTo(x + w, ground - h);
    ctx.closePath(); ctx.fill();

    /* spire glow */
    const tx = x + w / 2, ty = ground - h - peak;
    const sg = ctx.createRadialGradient(tx, ty, 0, tx, ty, 20);
    sg.addColorStop(0, `rgba(255,215,0,${0.3 + Math.sin(t * 1.6 + x * 0.01) * 0.1})`);
    sg.addColorStop(1, 'transparent');
    ctx.fillStyle = sg;
    ctx.beginPath(); ctx.arc(tx, ty, 20, 0, Math.PI * 2); ctx.fill();
  }

  /* FOG */
  function drawFog(ctx, W, H, t) {
    [{ y: 0.82, h: 0.18, a: 0.32 }, { y: 0.9, h: 0.1, a: 0.48 }].forEach(l => {
      const g = ctx.createLinearGradient(0, H * l.y, 0, H * (l.y + l.h));
      const pulse = l.a + Math.sin(t * 0.35) * 0.04;
      g.addColorStop(0, 'rgba(90,70,160,0)');
      g.addColorStop(0.5, `rgba(70,50,130,${pulse})`);
      g.addColorStop(1, `rgba(35,15,70,${pulse})`);
      ctx.fillStyle = g; ctx.fillRect(0, H * l.y, W, H * l.h);
    });
  }

  /* PETALS */
  function buildPetals() {
    const canvas = document.getElementById('fairy-bg-canvas');
    const W = canvas?.width || window.innerWidth, H = canvas?.height || window.innerHeight;
    S.petals = Array.from({ length: 45 }, () => makePetal(W, H, true));
  }
  function makePetal(W, H, randY) {
    return {
      x: rand(0, W), y: randY ? rand(-20, H) : -24,
      vy: rand(0.5, 1.4), vx: rand(-0.6, 0.6),
      rot: rand(0, Math.PI * 2), rspd: rand(-0.04, 0.04),
      op: rand(0.3, 0.75), sz: rand(6, 14),
      col: pick(['#FFB7C5', '#FFD1DC', '#FFA0B5', '#FFC8D8', '#FFE4E1']),
    };
  }
  function drawPetals(ctx, W, H) {
    S.petals.forEach((p, i) => {
      p.y += p.vy; p.x += p.vx + Math.sin(p.y * 0.018) * 0.3;
      p.rot += p.rspd;
      if (p.y > H + 30) S.petals[i] = makePetal(W, H, false);
      ctx.save();
      ctx.globalAlpha = p.op;
      ctx.translate(p.x, p.y); ctx.rotate(p.rot);
      ctx.fillStyle = p.col;
      ctx.shadowBlur = 5; ctx.shadowColor = p.col;
      ctx.beginPath(); ctx.ellipse(0, 0, p.sz, p.sz * 0.55, 0, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    });
  }

  /* LANTERNS */
  function buildLanterns() {
    const canvas = document.getElementById('fairy-bg-canvas');
    const W = canvas?.width || window.innerWidth, H = canvas?.height || window.innerHeight;
    S.lanterns = Array.from({ length: 12 }, () => makeLantern(W, H, true));
  }
  function makeLantern(W, H, randY) {
    const cols = ['#ffd700', '#ff9f43', '#a29bfe', '#fd79a8', '#55efc4', '#fdcb6e'];
    return {
      x: rand(0, W), y: randY ? rand(H * 0.08, H * 0.78) : H + 40,
      vy: rand(0.22, 0.5), vx: rand(-0.18, 0.18),
      op: rand(0.28, 0.7), sz: rand(10, 22),
      col: pick(cols), glow: rand(12, 24), ph: rand(0, Math.PI * 2),
    };
  }
  function drawLanterns(ctx, W, H, t) {
    S.lanterns.forEach((l, i) => {
      l.y -= l.vy; l.x += l.vx + Math.sin(t * 0.5 + l.ph) * 0.28; l.ph += 0.01;
      if (l.y < -55) S.lanterns[i] = makeLantern(W, H, false);
      ctx.save();
      ctx.globalAlpha = l.op;
      ctx.shadowBlur = l.glow; ctx.shadowColor = l.col;
      ctx.fillStyle = l.col;

      /* body */
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(l.x - l.sz / 2, l.y - l.sz * 0.65, l.sz, l.sz * 1.3, 3);
      else ctx.rect(l.x - l.sz / 2, l.y - l.sz * 0.65, l.sz, l.sz * 1.3);
      ctx.fill();

      /* inner glow */
      const ig = ctx.createRadialGradient(l.x, l.y, 0, l.x, l.y, l.sz * 0.7);
      ig.addColorStop(0, 'rgba(255,255,200,0.8)');
      ig.addColorStop(1, 'transparent');
      ctx.fillStyle = ig;
      ctx.beginPath(); ctx.arc(l.x, l.y, l.sz * 0.7, 0, Math.PI * 2); ctx.fill();

      /* string */
      ctx.strokeStyle = 'rgba(255,255,255,0.2)';
      ctx.lineWidth = 0.8;
      ctx.beginPath(); ctx.moveTo(l.x, l.y - l.sz * 0.65); ctx.lineTo(l.x, l.y - l.sz * 0.65 - 14); ctx.stroke();
      ctx.restore();
    });
  }

  /* FIREFLIES */
  function buildFireflies() {
    S.fireflies = Array.from({ length: 32 }, () => ({
      x: rand(0, 1), y: rand(0.15, 0.88),
      op: rand(0, 0.9), spd: rand(0.008, 0.025), dir: Math.random() > 0.5 ? 1 : -1,
      vx: rand(-0.5, 0.5), vy: rand(-0.4, 0.4),
      sz: rand(1, 2.8), timer: Math.floor(rand(0, 100)),
    }));
  }
  function drawFireflies(ctx, W, H, t) {
    S.fireflies.forEach(f => {
      f.timer++;
      f.op += f.spd * f.dir;
      if (f.op >= 0.88) f.dir = -1;
      if (f.op <= 0) { f.dir = 1; f.x = rand(0, 1); f.y = rand(0.15, 0.88); }
      f.x += f.vx / W; f.y += f.vy / H;
      if (f.timer % 85 === 0) { f.vx = rand(-0.5, 0.5); f.vy = rand(-0.4, 0.4); }
      f.x = ((f.x % 1) + 1) % 1;
      if (f.y < 0.08) f.vy = Math.abs(f.vy);
      if (f.y > 0.9)  f.vy = -Math.abs(f.vy);
      ctx.save();
      ctx.globalAlpha = Math.max(0, f.op);
      ctx.shadowBlur = 14; ctx.shadowColor = '#7dffa0';
      ctx.fillStyle = '#c8ffb2';
      ctx.beginPath(); ctx.arc(f.x * W, f.y * H, f.sz, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    });
  }

  /* FAIRY PARTICLES */
  function buildParticles() {
    const canvas = document.getElementById('fairy-bg-canvas');
    const W = canvas?.width || window.innerWidth, H = canvas?.height || window.innerHeight;
    S.particles = Array.from({ length: 65 }, () => makeParticle(W, H, true));
  }
  function makeParticle(W, H, randY) {
    return {
      x: rand(0, W), y: randY ? rand(0, H) : H * 0.65 + rand(0, H * 0.35),
      vy: -rand(0.2, 0.9), vx: rand(-0.25, 0.25),
      op: rand(0.08, 0.55), sz: rand(0.5, 2.2),
      col: pick(['#ffd700', '#fff', '#c77dff', '#ff80ab', '#7effef']),
    };
  }
  function drawParticles(ctx, W, H) {
    S.particles.forEach((p, i) => {
      p.y += p.vy; p.x += p.vx; p.op -= 0.0028;
      if (p.op <= 0 || p.y < 0) S.particles[i] = makeParticle(W, H, false);
      ctx.save();
      ctx.globalAlpha = Math.max(0, p.op);
      ctx.fillStyle = p.col;
      ctx.shadowBlur = 7; ctx.shadowColor = p.col;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.sz, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    });
  }

  /* BUTTERFLIES (canvas layer) */
  function buildFairyBflies() {
    S.butterflies = Array.from({ length: 5 }, () => ({
      x: rand(0, 1), y: rand(0.08, 0.72),
      vx: rand(-0.8, 0.8) || 0.3, vy: rand(-0.5, 0.5),
      wingPh: rand(0, Math.PI * 2), wingSpd: rand(0.09, 0.18),
      sz: rand(8, 16), op: rand(0.35, 0.7),
      emoji: pick(['🦋', '🦋', '🦋']),
    }));
  }
  function drawFairyBflies(ctx, W, H, t) {
    S.butterflies.forEach(b => {
      b.x += b.vx / W; b.y += b.vy / H + Math.sin(t * 2.1 + b.x * 10) * 0.0015;
      b.wingPh += b.wingSpd;
      if (b.x < -0.05) { b.x = 1.05; }
      if (b.x > 1.05)  { b.x = -0.05; }
      if (b.y < 0.04) b.vy = Math.abs(b.vy);
      if (b.y > 0.82) b.vy = -Math.abs(b.vy);
      const scaleX = 1 + Math.sin(b.wingPh) * 0.22;
      ctx.save();
      ctx.globalAlpha = b.op;
      ctx.translate(b.x * W, b.y * H);
      ctx.scale(scaleX, 1);
      ctx.font = `${b.sz}px serif`;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(b.emoji, 0, 0);
      ctx.restore();
    });
  }

  /* ─────────────────────────────────────────────────────
     WEB AUDIO — FAIRY-TALE AMBIENT MUSIC
  ───────────────────────────────────────────────────── */
  function startPrincessMusic() {
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      if (!S.audioCtx) S.audioCtx = new AudioCtx();
      if (S.audioCtx.state === 'suspended') S.audioCtx.resume();

      const ctx = S.audioCtx;
      const master = ctx.createGain();
      master.gain.setValueAtTime(0, ctx.currentTime);
      S.masterGain = master;

      /* Reverb impulse */
      const conv = ctx.createConvolver();
      const rLen = ctx.sampleRate * 3.8;
      const imp  = ctx.createBuffer(2, rLen, ctx.sampleRate);
      for (let ch = 0; ch < 2; ch++) {
        const d = imp.getChannelData(ch);
        for (let i = 0; i < rLen; i++)
          d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / rLen, 2.4);
      }
      conv.buffer = imp;

      const revGain = ctx.createGain(); revGain.gain.value = 0.48;
      const lpf = ctx.createBiquadFilter(); lpf.type = 'lowpass'; lpf.frequency.value = 1700; lpf.Q.value = 0.4;

      /* Sustained pad chord: C major + 7th */
      [130.81, 164.81, 196.00, 246.94].forEach((f, i) => {
        const o = ctx.createOscillator(), g = ctx.createGain();
        o.type = 'sine'; o.frequency.value = f;
        g.gain.value = 0.11 / (i + 1);
        o.connect(g); g.connect(lpf); o.start();
      });
      /* Upper harmonics for fairy shimmer */
      [523.25, 659.25, 783.99, 987.77].forEach((f, i) => {
        const o = ctx.createOscillator(), g = ctx.createGain();
        o.type = 'triangle'; o.frequency.value = f;
        g.gain.value = 0.025 / (i + 1);
        o.connect(g); g.connect(lpf); o.start();
      });

      lpf.connect(conv); lpf.connect(master);
      conv.connect(revGain); revGain.connect(master);
      master.connect(ctx.destination);

      /* Fade in */
      master.gain.linearRampToValueAtTime(0.6, ctx.currentTime + 4);

      /* Melodic bell arpeggio */
      const notes = [523.25, 587.33, 659.25, 783.99, 880.00, 1046.50];
      const pattern = [0, 2, 4, 2, 5, 4, 2, 0, 3, 1];
      let ni = 0, schedTime = ctx.currentTime + 2.5;

      (function schedBell() {
        if (!S.active) return;
        if (!S.musicMuted) {
          const freq = notes[pattern[ni % pattern.length]];
          const o = ctx.createOscillator(), env = ctx.createGain();
          o.type = 'sine'; o.frequency.value = freq;
          env.gain.setValueAtTime(0, schedTime);
          env.gain.linearRampToValueAtTime(0.038, schedTime + 0.06);
          env.gain.exponentialRampToValueAtTime(0.001, schedTime + 2.8);
          o.connect(env); env.connect(lpf);
          o.start(schedTime); o.stop(schedTime + 2.8);
        }
        ni++;
        const iv = rand(900, 2200);
        schedTime += iv / 1000;
        const ms = Math.max(80, (schedTime - ctx.currentTime) * 1000 - 250);
        setTimeout(schedBell, ms);
      })();

    } catch (e) {
      console.warn('Princess audio error:', e);
    }
  }

  function toggleMusic() {
    S.musicMuted = !S.musicMuted;
    const btn   = document.getElementById('p-music-btn');
    const label = document.getElementById('p-music-label');
    const icon  = document.getElementById('p-music-icon');
    if (S.masterGain && S.audioCtx) {
      if (S.musicMuted) {
        S.masterGain.gain.linearRampToValueAtTime(0, S.audioCtx.currentTime + 0.6);
        if (label) label.textContent = 'Unmute';
        if (icon) icon.textContent = '🔇';
      } else {
        S.masterGain.gain.linearRampToValueAtTime(0.6, S.audioCtx.currentTime + 0.6);
        if (label) label.textContent = 'Mute';
        if (icon) icon.textContent = '🎵';
      }
    }
  }

  function pauseMusic() {
    if (!S.masterGain || !S.audioCtx || S.musicMuted) return;
    S.masterGain.gain.linearRampToValueAtTime(0, S.audioCtx.currentTime + 1.2);
  }
  function resumeMusic() {
    if (!S.masterGain || !S.audioCtx || S.musicMuted) return;
    S.masterGain.gain.linearRampToValueAtTime(0.6, S.audioCtx.currentTime + 1.5);
  }

  /* ─────────────────────────────────────────────────────
     SECTION 1 — CROWN DROP + PRINCESS NAME + STORYBOOK
  ───────────────────────────────────────────────────── */
  async function dropCrown() {
    await sleep(400);
    const crown = document.getElementById('floating-crown');
    if (crown) crown.classList.add('p-dropped');
    await sleep(1300);
    const nameEl = document.querySelector('.princess-name-title');
    if (nameEl) nameEl.classList.add('p-revealed');
    await sleep(1600);
    runStorybook();
  }

  async function runStorybook() {
    const el = document.getElementById('storybook-text');
    if (!el) return;

    const story =
`Once upon a time...

In a kingdom where stars never stopped shining and flowers bloomed all year long...

There lived a princess named ${CFG.PRINCESS_NAME}.

Her kindness warmed every heart she touched.

Her laughter filled the palace halls with joy.

And her smile...

...was brighter than every star in the night sky. ✨`;

    await typewrite(el, story, 32);
    await sleep(500);
    const hint = document.querySelector('#section-reveal .p-scroll-hint');
    if (hint) hint.classList.add('p-visible');
  }

  /* ─────────────────────────────────────────────────────
     SECTION 2 — MAGIC MIRROR
  ───────────────────────────────────────────────────── */
  function handleMirrorClick() {
    if (S.mirrorDone) return;
    S.mirrorDone = true;
    const mirror = document.getElementById('magic-mirror');
    const textEl = document.getElementById('mirror-prompt-text');
    if (!mirror || !textEl) return;
    mirror.classList.add('mirror-active');

    /* burst of sparkles around mirror */
    const rect = mirror.getBoundingClientRect();
    for (let i = 0; i < 22; i++) {
      setTimeout(() => floatSparkle(
        rect.left + rand(0, rect.width),
        rect.top  + rand(0, rect.height)
      ), i * 70);
    }
    /* scatter screen sparkles */
    for (let i = 0; i < 12; i++) {
      setTimeout(() =>
        floatSparkle(rand(0, window.innerWidth), rand(0, window.innerHeight * 0.8)),
      i * 130 + 600);
    }

    textEl.textContent = '';
    setTimeout(async () => {
      const msg =
`Mirror, Mirror...

After searching every kingdom...

The most radiant soul I found...

is Princess ${CFG.PRINCESS_NAME}. 👑`;
      await typewrite(textEl, msg, 38);
    }, 900);
  }

  /* ─────────────────────────────────────────────────────
     SECTION 3 — ENCHANTED GARDEN
  ───────────────────────────────────────────────────── */
  const flowerData = [
    { emoji: '🌸', name: 'Cherry Blossom' },
    { emoji: '🌺', name: 'Hibiscus'       },
    { emoji: '🌹', name: 'Rose'           },
    { emoji: '🌷', name: 'Tulip'          },
    { emoji: '🌼', name: 'Daisy'          },
    { emoji: '🏵️', name: 'Rosette'       },
    { emoji: '🌻', name: 'Sunflower'      },
    { emoji: '🪷', name: 'Lotus'          },
  ];
  const gardenCompliments = [
    '"Your smile lights up every room." ✨',
    '"You make ordinary days extraordinary." 🌸',
    '"The kindest heart in every kingdom." 💖',
    '"Never stop being wonderfully you." 🌟',
    '"Your heart is worth more than gold." 👑',
    '"Every garden needs a flower like you." 🌹',
    '"You are a wonder of this world." 🦋',
    '"Your laughter is pure magic." 🌺',
  ];

  function buildGarden() {
    const grid = document.getElementById('flower-grid');
    if (!grid || grid.children.length > 0) return;

    flowerData.forEach((f, i) => {
      const wrap = document.createElement('div');
      wrap.className = 'enchanted-flower';

      const bloom = document.createElement('div');
      bloom.className = 'flower-bloom';
      bloom.textContent = f.emoji;

      const stem  = document.createElement('div');
      stem.className = 'flower-stem';

      const label = document.createElement('div');
      label.className = 'flower-label';
      label.textContent = f.name;

      wrap.appendChild(bloom); wrap.appendChild(stem); wrap.appendChild(label);

      wrap.addEventListener('click', () => {
        showCompliment(gardenCompliments[i % gardenCompliments.length]);
        const r = wrap.getBoundingClientRect();
        floatSparkle(r.left + r.width / 2, r.top);
      });
      grid.appendChild(wrap);
    });

    /* Garden butterflies */
    const container = document.querySelector('.garden-container');
    if (container && !S.butterfliesBuilt) {
      S.butterfliesBuilt = true;
      [{ e: '🦋', x: 18, y: 32, vx: 0.6, vy: 0.3 },
       { e: '🦋', x: 65, y: 65, vx: -0.5, vy: 0.4 }].forEach(b => {
        const el = document.createElement('div');
        el.className = 'garden-butterfly';
        el.textContent = b.e;
        el.style.left = b.x + '%';
        el.style.top  = b.y + '%';
        container.appendChild(el);
        let x = b.x, y = b.y, vx = b.vx, vy = b.vy, t = 0;
        (function fly() {
          t += 0.02; x += vx + Math.sin(t * 1.4) * 0.28; y += vy + Math.cos(t * 1.1) * 0.18;
          if (x < 0 || x > 94) vx *= -1; if (y < 0 || y > 88) vy *= -1;
          x = Math.max(0, Math.min(94, x)); y = Math.max(0, Math.min(88, y));
          el.style.left = x + '%'; el.style.top = y + '%';
          if (S.active) requestAnimationFrame(fly);
        })();
      });
    }
  }

  function showCompliment(text) {
    const p = document.getElementById('garden-compliment-popup');
    if (!p) return;
    p.textContent = text;
    p.classList.add('p-show');
    clearTimeout(p._timer);
    p._timer = setTimeout(() => p.classList.remove('p-show'), 3600);
  }

  /* ─────────────────────────────────────────────────────
     SECTION 4 — ROYAL GALLERY
  ───────────────────────────────────────────────────── */
  const galleryItems = [
    { src: 'gallery_1.jpeg', caption: 'A Starlit Path'          },
    { src: 'gallery_2.png',  caption: 'Cozy Golden Days'        },
    { src: 'gallery_3.png',  caption: 'Chasing Constellations'  },
    { src: 'gallery_4.png',  caption: 'The Warmest Memories'    },
  ];

  function buildRoyalGallery() {
    const grid = document.getElementById('royal-gallery-grid');
    if (!grid || grid.children.length > 0) return;

    galleryItems.forEach(item => {
      const wrap = document.createElement('div');
      wrap.className = 'royal-frame-wrapper';

      const frame = document.createElement('div');
      frame.className = 'royal-frame';

      const img = document.createElement('img');
      img.src = item.src; img.alt = item.caption; img.loading = 'lazy';

      const cap = document.createElement('div');
      cap.className = 'royal-frame-caption';
      cap.textContent = item.caption;

      frame.appendChild(img);
      wrap.appendChild(frame);
      wrap.appendChild(cap);

      wrap.addEventListener('mouseenter', () => frameSparkle(wrap));
      wrap.addEventListener('click', () => openLightbox(item.src, item.caption));

      grid.appendChild(wrap);
    });
  }

  function frameSparkle(wrap) {
    ['✨', '⭐', '💛'].forEach((s, i) => {
      setTimeout(() => {
        const el = document.createElement('span');
        el.className = 'frame-sparkle-el';
        el.textContent = s;
        el.style.left = rand(5, 90) + '%';
        el.style.top  = rand(5, 80) + '%';
        wrap.appendChild(el);
        setTimeout(() => el.remove(), 1650);
      }, i * 110);
    });
  }

  function openLightbox(src, caption) {
    const lb    = document.getElementById('royal-lightbox');
    const lbImg = document.getElementById('lb-img');
    const lbCap = document.getElementById('lb-caption');
    if (!lb || !lbImg) return;
    lbImg.src = src; lbImg.alt = caption;
    if (lbCap) lbCap.textContent = caption;
    lb.style.display = 'flex';
    requestAnimationFrame(() => lb.classList.add('lb-show'));
    spawnLbElements(lb.querySelector('.lb-content'));
  }

  function spawnLbElements(container) {
    if (!container) return;
    const petals = ['🌸', '🌺', '🌹'], hearts = ['💖', '💕', '💗'];
    function spawn() {
      if (!document.getElementById('royal-lightbox').classList.contains('lb-show')) return;
      const isPetal = Math.random() > 0.45;
      const el = document.createElement('div');
      el.className = isPetal ? 'lb-petal' : 'lb-heart';
      el.textContent = isPetal ? pick(petals) : pick(hearts);
      const dur = rand(2, 3.5).toFixed(2);
      el.style.cssText = `left:${rand(0, 100)}%;top:${isPetal ? '0%' : '80%'};animation-duration:${dur}s;font-size:${rand(12, 22)}px`;
      container.appendChild(el);
      setTimeout(() => el.remove(), parseFloat(dur) * 1000 + 200);
      setTimeout(spawn, rand(250, 500));
    }
    spawn();
  }

  function closeLightbox() {
    const lb = document.getElementById('royal-lightbox');
    if (!lb) return;
    lb.classList.remove('lb-show');
    setTimeout(() => { lb.style.display = 'none'; }, 520);
  }

  /* ─────────────────────────────────────────────────────
     SECTION 5 — ROYAL MEMORY (VIDEO)
  ───────────────────────────────────────────────────── */
  function setupVideoMemory() {
    const watchBtn = document.getElementById('watch-memory-btn');
    const video    = document.getElementById('memory-video');
    const border   = document.querySelector('.memory-frame-border');
    const postMsg  = document.getElementById('post-video-msg');
    const postText = document.getElementById('post-video-text');

    if (!watchBtn || !video) return;

    watchBtn.addEventListener('click', () => {
      if (border) border.classList.add('glow-active');

      /* sparkles burst */
      const rect = border ? border.getBoundingClientRect() : { left: 0, top: 0, width: 0, height: 0 };
      for (let i = 0; i < 18; i++)
        setTimeout(() => floatSparkle(rect.left + rand(0, rect.width), rect.top + rand(0, rect.height)), i * 90);

      setTimeout(() => {
        watchBtn.closest('.video-placeholder-inner').style.display = 'none';
        video.style.display = 'block';
        video.play().catch(() => {});
        pauseMusic();
      }, 1100);
    });

    video.addEventListener('ended', () => {
      resumeMusic();
      if (postMsg) {
        postMsg.classList.add('p-show');
        requestAnimationFrame(() => requestAnimationFrame(() => postMsg.classList.add('p-fade-in')));
        /* star burst */
        for (let i = 0; i < 28; i++)
          setTimeout(() =>
            floatSparkle(rand(0, window.innerWidth), rand(0, window.innerHeight * 0.85)),
          i * 200);
        /* post-video typewriter */
        if (postText) {
          setTimeout(() => typewrite(postText,
            `Some memories are too precious\nto stay only inside our hearts.\n\nThey deserve a little magic, too. ✨`, 40),
          1000);
        }
      }
    });
  }

  /* ─────────────────────────────────────────────────────
     SECTION 6 — GRAND FINALE (fireworks + text)
  ───────────────────────────────────────────────────── */
  function startGrandFinale() {
    if (S.finaleDone) return;
    S.finaleDone = true;
    initFireworks();
    runFinaleText();
  }

  function initFireworks() {
    const canvas = document.getElementById('fireworks-canvas');
    if (!canvas) return;
    canvas.width  = canvas.offsetWidth || window.innerWidth;
    canvas.height = canvas.offsetHeight || window.innerHeight;
    const ctx = canvas.getContext('2d');
    S.sparks = [];

    function burst() {
      const x = rand(canvas.width * 0.1, canvas.width * 0.9);
      const y = rand(canvas.height * 0.05, canvas.height * 0.6);
      const col = pick(['#ffd700', '#ff80ab', '#c77dff', '#7efff5', '#fff', '#ff9f43']);
      for (let i = 0; i < 70; i++) {
        const angle = (i / 70) * Math.PI * 2;
        const spd = rand(1.8, 5.5);
        S.sparks.push({
          x, y,
          vx: Math.cos(angle) * spd,
          vy: Math.sin(angle) * spd,
          op: 1, col, sz: rand(1, 3.5),
        });
      }
    }
    burst();
    const iv = setInterval(() => { if (!S.active || !S.finaleDone) { clearInterval(iv); return; } burst(); }, 850);

    (function frame() {
      ctx.fillStyle = 'rgba(0,0,0,0.14)';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      S.sparks = S.sparks.filter(s => s.op > 0.015);
      S.sparks.forEach(s => {
        s.x += s.vx; s.y += s.vy;
        s.vy += 0.07; s.vx *= 0.97; s.vy *= 0.97;
        s.op -= 0.017;
        ctx.save();
        ctx.globalAlpha = s.op;
        ctx.fillStyle = s.col;
        ctx.shadowBlur = 9; ctx.shadowColor = s.col;
        ctx.beginPath(); ctx.arc(s.x, s.y, s.sz, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      });
      if (S.active && S.finaleDone) S.fwAnimId = requestAnimationFrame(frame);
    })();
  }

  async function runFinaleText() {
    const el = document.getElementById('finale-text');
    if (!el) return;
    await sleep(800);

    await typewrite(el,
`Every fairy tale has a princess.

This story has Princess ${CFG.PRINCESS_NAME}. 👑`, 42);

    await sleep(1800);
    await typewrite(el, el.textContent +
`\n\n"Thank you for letting me create\na little magical world just for you."

— Made with love & magic 💖`, 38);

    await sleep(2200);
    const retBtn = document.getElementById('princess-return-btn');
    if (retBtn) retBtn.classList.add('p-show');

    /* Butterfly cascade across screen */
    for (let i = 0; i < 12; i++)
      setTimeout(() =>
        floatSparkle(rand(0, window.innerWidth), rand(30, window.innerHeight * 0.8)),
      i * 280);
  }

  /* ─────────────────────────────────────────────────────
     RETURN TO REALITY
  ───────────────────────────────────────────────────── */
  function exitPrincessMode() {
    const overlay = document.getElementById('princess-overlay');
    if (!overlay) return;

    /* Fade music */
    if (S.masterGain && S.audioCtx) {
      S.masterGain.gain.linearRampToValueAtTime(0, S.audioCtx.currentTime + 2.5);
    }

    overlay.classList.remove('p-fading-in');
    overlay.classList.add('p-fading-out');

    setTimeout(() => {
      /* Reset all state */
      S.active = false; S.finaleDone = false; S.mirrorDone = false;
      if (S.fairyAnimId) cancelAnimationFrame(S.fairyAnimId);
      if (S.fwAnimId)    cancelAnimationFrame(S.fwAnimId);
      S.butterfliesBuilt = false;

      /* Reset DOM */
      overlay.classList.remove('p-show', 'p-fading-out');
      overlay.style.opacity = '';

      const world = document.getElementById('fairy-world');
      if (world) { world.classList.remove('p-visible'); world.scrollTop = 0; }

      const intro = document.getElementById('princess-intro-screen');
      if (intro) {
        intro.classList.remove('p-fade-out');
        intro.style.opacity = '1';
        const wrap = document.getElementById('intro-text-wrapper');
        if (wrap) wrap.innerHTML = '';
      }

      const crown = document.getElementById('floating-crown');
      if (crown) crown.classList.remove('p-dropped');

      const name = document.querySelector('.princess-name-title');
      if (name) name.classList.remove('p-revealed');

      const story = document.getElementById('storybook-text');
      if (story) story.textContent = '';

      const scrollHint = document.querySelector('#section-reveal .p-scroll-hint');
      if (scrollHint) scrollHint.classList.remove('p-visible');

      const mirror = document.getElementById('magic-mirror');
      if (mirror) mirror.classList.remove('mirror-active');

      const mirrorTxt = document.getElementById('mirror-prompt-text');
      if (mirrorTxt) mirrorTxt.textContent = 'Click the mirror to reveal its secret...';

      /* Reset flower grid so it can be rebuilt */
      const grid = document.getElementById('flower-grid');
      if (grid) grid.innerHTML = '';

      const royalGrid = document.getElementById('royal-gallery-grid');
      if (royalGrid) royalGrid.innerHTML = '';

      const postMsg = document.getElementById('post-video-msg');
      if (postMsg) { postMsg.classList.remove('p-show', 'p-fade-in'); }

      const finaleText = document.getElementById('finale-text');
      if (finaleText) finaleText.textContent = '';

      const retBtn = document.getElementById('princess-return-btn');
      if (retBtn) retBtn.classList.remove('p-show');

      /* Restore site music */
      restoreBgMusic();

    }, 2700);
  }

  /* ─────────────────────────────────────────────────────
     BOOT
  ───────────────────────────────────────────────────── */
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

})();
