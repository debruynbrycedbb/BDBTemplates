/* =========================================================================
   The lens, shared by every page.
   - Bokeh lights behind the page that shrink to points as you scroll down
     (focus racks from close up to infinity), as on my Focus hub.
   - Any [data-focus] frame is sharp when it sits in the middle of the screen
     and blurs as it moves away; its autofocus corners turn red when locked.
   - The yellow readout in the HUD shows the focus distance.
   ========================================================================= */

(function () {
  'use strict';

  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  /* ------------------------------------------------------------ bokeh */

  const canvas = document.querySelector('[data-bokeh]');
  const ctx = canvas && canvas.getContext('2d');
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  let W = 0;
  let H = 0;
  let mobile = false;

  let seed = 7;
  const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const lights = Array.from({ length: 40 }, () => ({
    x: rand(),
    y: rand() * 0.9 + 0.05,
    size: 0.35 + rand() * 0.65,
    warm: rand() < 0.62,
    base: 0.55 + rand() * 0.45,
    phase: rand() * Math.PI * 2,
  }));

  function measure() {
    W = window.innerWidth;
    H = window.innerHeight;
    mobile = W < 900;
    if (canvas) {
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
    }
    dirty = true;
  }

  // 0 at the top of the page, 1 at the bottom.
  function progress() {
    const max = document.documentElement.scrollHeight - H;
    return max > 0 ? clamp(window.scrollY / max, 0, 1) : 0;
  }

  let driftTime = 0;
  function drawBokeh(time, q) {
    if (!ctx) return;
    const open = Math.pow(1 - q, 1.35);
    const maxR = (mobile ? 30 : 50) * open;
    const count = mobile ? 24 : lights.length;
    driftTime = time;
    const t = reduceMotion ? 0 : driftTime * 0.00008;

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < count; i++) {
      const L = lights[i];
      const x = (L.x + Math.sin(t + L.phase) * 0.012) * W;
      const y = (L.y + Math.cos(t * 0.8 + L.phase) * 0.01 - q * 0.08) * H;
      const r = 1.1 + maxR * L.size;
      const sharp = 1 - clamp((r - 1.1) / 30, 0, 1);
      const a = L.base * (0.07 + 0.83 * Math.pow(sharp, 3)) * 0.85;
      const col = L.warm ? '255, 178, 102' : '120, 205, 230';
      if (r < 3) {
        const g = ctx.createRadialGradient(x, y, 0, x, y, r * 3.2);
        g.addColorStop(0, `rgba(255, 246, 228, ${a})`);
        g.addColorStop(0.3, `rgba(${col}, ${a * 0.5})`);
        g.addColorStop(1, `rgba(${col}, 0)`);
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(x, y, r * 3.2, 0, Math.PI * 2);
        ctx.fill();
      } else {
        // An out-of-focus point light: a flat disc with a brighter rim.
        const g = ctx.createRadialGradient(x, y, 0, x, y, r);
        g.addColorStop(0, `rgba(${col}, ${a * 0.55})`);
        g.addColorStop(0.82, `rgba(${col}, ${a * 0.7})`);
        g.addColorStop(0.95, `rgba(${col}, ${a})`);
        g.addColorStop(1, `rgba(${col}, 0)`);
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.globalCompositeOperation = 'source-over';
  }

  /* ------------------------------------------------------------ focus frames + readout */

  const frames = [...document.querySelectorAll('[data-focus]')];
  const readDist = document.querySelector('[data-readout-dist]');
  const readF = document.querySelector('[data-readout-f]');
  const cue = document.querySelector('[data-cue]');

  function drawFocus(q) {
    const mid = H / 2;
    frames.forEach((el) => {
      const r = el.getBoundingClientRect();
      if (r.bottom < -200 || r.top > H + 200) return;
      const off = Math.abs(r.top + r.height / 2 - mid) / H; // 0 = dead centre
      const img = el.querySelector('img');
      if (img && !reduceMotion) {
        const blur = clamp((off - (mobile ? 0.24 : 0.12)) * (mobile ? 16 : 22), 0, mobile ? 6 : 9);
        img.style.filter = blur > 0.2 ? `blur(${blur.toFixed(1)}px)` : '';
      }
      el.classList.toggle('is-locked', off < (mobile ? 0.26 : 0.14));
    });

    if (readDist) {
      // Rack focus from 0.35 m at the top of the page to infinity at the bottom (even in dioptres).
      const dioptres = (1 / 0.35) * (1 - q);
      const m = 1 / dioptres;
      readDist.textContent = dioptres < 0.05 ? '∞' : m < 1 ? `${m.toFixed(2)} m` : m < 10 ? `${m.toFixed(1)} m` : `${Math.round(m)} m`;
    }
    if (readF) readF.textContent = q < 0.33 ? 'f/1.4' : q < 0.66 ? 'f/2.8' : 'f/8';
    if (cue) cue.style.opacity = String(1 - clamp(window.scrollY / (H * 0.25), 0, 1));
  }

  /* ------------------------------------------------------------ loop */

  let dirty = true;
  let lastScroll = -1;
  function frame(now) {
    const y = window.scrollY;
    const q = progress();
    if (dirty || y !== lastScroll) {
      drawFocus(q);
      lastScroll = y;
      dirty = false;
    }
    if (document.visibilityState === 'visible') drawBokeh(now, q);
    requestAnimationFrame(frame);
  }

  let timer = 0;
  window.addEventListener('resize', () => {
    clearTimeout(timer);
    timer = setTimeout(measure, 120);
  });
  measure();
  requestAnimationFrame(frame);
})();
