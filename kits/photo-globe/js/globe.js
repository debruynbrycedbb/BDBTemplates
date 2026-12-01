// Photo Globe: a photography portfolio on a 3D Earth.
// Your places and photos are listed in locations.json. three.js from a CDN, no build step.
// The settings below are safe to change: try them one at a time.
import * as THREE from 'three';

const V = 1;                  // bump this when you change locations.json or photos, so browsers fetch the new ones
const ACCENT = [0.243, 0.941, 0.694]; // marker and rim colour (#3ef0b1) as 0–1 RGB; also change --accent in css/style.css
const SPIN_SPEED = 2.2;       // idle spin, degrees per second (0 = no spin)
const RESUME_AFTER = 3500;    // ms of quiet before the globe starts spinning again
const FLY_TIME = 1.5;         // seconds for the camera to fly down to a place
const FOV = 35;

const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const DEG = Math.PI / 180;
const $ = (id) => document.getElementById(id);
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const wrap = (d) => ((((d % 360) + 540) % 360) - 180); // shortest way round, in degrees

// Latitude/longitude (degrees) to a point on the sphere; matches the texture layout.
function latLng(lat, lng, r = 1, out = new THREE.Vector3()) {
  const la = lat * DEG;
  const lo = lng * DEG;
  return out.set(Math.cos(la) * Math.cos(lo) * r, Math.sin(la) * r, -Math.cos(la) * Math.sin(lo) * r);
}

// Where the Sun is overhead right now, so day and night on the globe are real.
function subsolarPoint(date = new Date()) {
  const d = date.getTime() / 86400000 + 2440587.5 - 2451545.0;
  const g = (357.529 + 0.98560028 * d) * DEG;
  const q = 280.459 + 0.98564736 * d;
  const L = (q + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g)) * DEG;
  const e = (23.439 - 0.00000036 * d) * DEG;
  const ra = Math.atan2(Math.cos(e) * Math.sin(L), Math.cos(L)) / DEG;
  const dec = Math.asin(Math.sin(e) * Math.sin(L)) / DEG;
  const gmst = (280.46061837 + 360.98564736629 * d) % 360;
  return { lat: dec, lng: wrap(ra - gmst) };
}

// ---------- data ----------
const places = await fetch(`locations.json?v=${V}`).then((r) => r.json());
const photoTotal = places.reduce((n, p) => n + p.photos.length, 0);
$('count').textContent = `${places.length} places · ${photoTotal} photos`;

// ---------- interface: strip, panel ----------
const strip = $('strip');
places.forEach((p, i) => {
  const li = document.createElement('li');
  li.innerHTML = `<button class="strip-item" type="button"><span class="strip-dot" aria-hidden="true"></span>${p.name}</button>`;
  li.firstChild.addEventListener('click', () => select(i, true));
  strip.append(li);
});

let selected = -1;
let galleryOpen = false;
let current = null;   // the place whose gallery is open
let markerMat = null; // set up with the 3D scene below
function select(i, fly) {
  selected = i;
  const p = places[i];
  $('panel-name').textContent = p.name;
  $('panel-country').textContent = p.country || '';
  $('panel-desc').textContent = p.description || '';
  [...strip.children].forEach((li, k) => li.firstChild.setAttribute('aria-current', k === i ? 'true' : 'false'));
  if (markerMat) markerMat.uniforms.uSelected.value = i;
  if (fly) flyTo(p.lat, p.lng, view.dist, 1.0);
  touched();
}
$('panel-open').addEventListener('click', () => openPlace(selected));

// ---------- three.js ----------
const canvas = $('globe');
let renderer;
try {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
} catch (err) {
  $('fallback').hidden = false;
  throw err;
}
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.setClearColor(0x04080a, 1);

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(FOV, 1, 0.05, 200);
const sunDir = (() => { const s = subsolarPoint(); return latLng(s.lat, s.lng); })();
const accent = new THREE.Vector3(...ACCENT);

const tex = new THREE.TextureLoader();
const mask = tex.load('assets/earth-mask.png');
const detail = tex.load('assets/earth-detail.jpg');
[mask, detail].forEach((t) => { t.anisotropy = 4; });

// The Earth: land and sea from the mask, relief and city lights from the detail map.
const earth = new THREE.Mesh(
  new THREE.SphereGeometry(1, 128, 64),
  new THREE.ShaderMaterial({
    uniforms: {
      uMask: { value: mask },
      uDetail: { value: detail },
      uTexel: { value: new THREE.Vector2(1 / 2048, 1 / 1024) },
      uSunDir: { value: sunDir },
      uAccent: { value: accent },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv; varying vec3 vNormal; varying vec3 vWorld;
      void main() {
        vUv = uv;
        vNormal = normalize(mat3(modelMatrix) * normal);
        vec4 w = modelMatrix * vec4(position, 1.0);
        vWorld = w.xyz;
        gl_Position = projectionMatrix * viewMatrix * w;
      }`,
    fragmentShader: /* glsl */ `
      uniform sampler2D uMask; uniform sampler2D uDetail; uniform vec2 uTexel;
      uniform vec3 uSunDir; uniform vec3 uAccent;
      varying vec2 vUv; varying vec3 vNormal; varying vec3 vWorld;
      void main() {
        vec3 N = normalize(vNormal);
        vec3 V = normalize(cameraPosition - vWorld);
        float ndv = max(dot(N, V), 0.0);
        vec2 m = texture2D(uMask, vUv).rg;
        float land = smoothstep(0.25, 0.75, m.r);
        vec3 det = texture2D(uDetail, vUv).rgb;
        float hE = texture2D(uDetail, vUv + vec2(uTexel.x, 0.0)).r;
        float hW = texture2D(uDetail, vUv - vec2(uTexel.x, 0.0)).r;
        float hN = texture2D(uDetail, vUv - vec2(0.0, uTexel.y)).r;
        float hS = texture2D(uDetail, vUv + vec2(0.0, uTexel.y)).r;
        float hill = clamp(0.5 + ((hW - hE) + (hN - hS)) * 5.0, 0.0, 1.0);
        float sunDot = dot(N, uSunDir);
        float day = smoothstep(-0.10, 0.22, sunDot);
        float light = mix(0.26, 1.05, day);
        vec3 ocean = mix(vec3(0.006, 0.017, 0.023), vec3(0.014, 0.052, 0.062), pow(1.0 - ndv, 2.0));
        ocean += uAccent * m.g * (1.0 - land) * 0.10;
        float surf = clamp(det.b * 1.15 + det.r * 0.5, 0.0, 1.0);
        vec3 landCol = mix(vec3(0.046, 0.168, 0.122), vec3(0.118, 0.395, 0.282), surf) * mix(0.62, 1.38, hill);
        vec3 col = mix(ocean, landCol, land) * light;
        float city = smoothstep(0.09, 0.46, det.g);
        col += vec3(1.0, 0.84, 0.55) * land * mix(pow(city, 1.3) * 1.5, pow(det.g, 2.4) * 0.1, day) * 1.35;
        col += uAccent * exp(-pow(sunDot / 0.07, 2.0)) * 0.045;
        col += uAccent * pow(1.0 - ndv, 3.2) * 0.32;
        gl_FragColor = vec4(col, 1.0);
      }`,
  }),
);
scene.add(earth);

// A soft glow just outside the edge of the Earth.
const atmosphere = new THREE.Mesh(
  new THREE.SphereGeometry(1, 64, 32),
  new THREE.ShaderMaterial({
    side: THREE.BackSide,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: { uColor: { value: new THREE.Vector3(0.3, 0.85, 0.72) } },
    vertexShader: /* glsl */ `
      varying vec3 vN; varying vec3 vP;
      void main() {
        vN = normalize(normalMatrix * normal);
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vP = mv.xyz;
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor; varying vec3 vN; varying vec3 vP;
      void main() {
        float d = dot(normalize(vN), normalize(-vP));
        float glow = pow(clamp(-d / 0.42, 0.0, 1.0), 5.0) * 0.55;
        gl_FragColor = vec4(uColor * glow, glow);
      }`,
  }),
);
atmosphere.scale.setScalar(1.08);
scene.add(atmosphere);

// Stars.
{
  const n = 1400;
  const pos = new Float32Array(n * 3);
  const size = new Float32Array(n);
  const v = new THREE.Vector3();
  for (let i = 0; i < n; i++) {
    v.randomDirection().multiplyScalar(60);
    pos.set([v.x, v.y, v.z], i * 3);
    size[i] = Math.pow(Math.random(), 3) * 2.4 + 0.6;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('aSize', new THREE.BufferAttribute(size, 1));
  scene.add(new THREE.Points(g, new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { uPR: { value: renderer.getPixelRatio() } },
    vertexShader: /* glsl */ `
      attribute float aSize; uniform float uPR; varying float vA;
      void main() { vA = 0.35 + aSize * 0.22; gl_PointSize = aSize * uPR; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: /* glsl */ `
      varying float vA;
      void main() { float d = length(gl_PointCoord - 0.5) * 2.0; float a = smoothstep(1.0, 0.0, d) * vA; gl_FragColor = vec4(vec3(0.85, 0.95, 0.92) * a, a); }`,
  })));
}

// Place markers.
const markerPos = places.map((p) => latLng(p.lat, p.lng, 1.004));
markerMat = new THREE.ShaderMaterial({
  transparent: true,
  depthWrite: false,
  blending: THREE.AdditiveBlending,
  uniforms: {
    uColor: { value: accent },
    uSelected: { value: -1 },
    uHover: { value: -1 },
    uTime: { value: 0 },
    uPR: { value: renderer.getPixelRatio() },
  },
  vertexShader: /* glsl */ `
    attribute float aIndex; uniform float uSelected; uniform float uHover; uniform float uPR;
    varying float vFacing; varying float vActive; varying float vIndex;
    void main() {
      vec4 w = modelMatrix * vec4(position, 1.0);
      vec4 mv = viewMatrix * w;
      vFacing = dot(normalize(w.xyz), normalize(cameraPosition - w.xyz));
      float sel = 1.0 - step(0.5, abs(aIndex - uSelected));
      float hov = 1.0 - step(0.5, abs(aIndex - uHover));
      vActive = max(sel, hov * 0.7);
      vIndex = aIndex;
      gl_PointSize = 26.0 * (1.0 + sel * 0.5 + hov * 0.3) * uPR * clamp(4.5 / -mv.z, 0.7, 1.4);
      gl_Position = projectionMatrix * mv;
    }`,
  fragmentShader: /* glsl */ `
    uniform vec3 uColor; uniform float uTime;
    varying float vFacing; varying float vActive; varying float vIndex;
    void main() {
      float d = length(gl_PointCoord - 0.5) * 2.0;
      float core = smoothstep(0.30, 0.18, d);
      float pulse = 0.5 + 0.5 * sin(uTime * 2.2 + vIndex * 1.7);
      float halo = exp(-d * d * 7.0) * 0.55 * (0.6 + 0.4 * pulse + vActive * 0.5);
      float ring = smoothstep(0.08, 0.0, abs(d - 0.8)) * vActive;
      float a = (core + halo + ring) * smoothstep(0.02, 0.3, vFacing);
      vec3 col = mix(uColor, vec3(1.0), core * (0.3 + vActive * 0.55));
      gl_FragColor = vec4(col * a, a);
    }`,
});
{
  const g = new THREE.BufferGeometry().setFromPoints(markerPos);
  g.setAttribute('aIndex', new THREE.BufferAttribute(new Float32Array(places.map((_, i) => i)), 1));
  scene.add(new THREE.Points(g, markerMat));
}

// ---------- camera: it circles the globe at a latitude, longitude and distance ----------
const view = { lat: 20, lng: 0, dist: 4 };
let baseDist = 4;
let fly = null;
let W = 1;
let H = 1;

function resize() {
  W = window.innerWidth;
  H = window.innerHeight;
  renderer.setSize(W, H, false);
  camera.aspect = W / H;
  const wide = camera.aspect >= 1;
  const span = 2 * Math.tan((FOV / 2) * DEG);
  baseDist = wide ? 2.5 / span / 0.9 : 2.75 / (span * camera.aspect);
  // Desktop: globe sits to the right of the text. Phone: globe sits a little high, above the panel.
  if (wide && W > 900) camera.setViewOffset(W, H, -W * 0.17, 0, W, H);
  else camera.setViewOffset(W, H, 0, H * 0.07, W, H);
  camera.updateProjectionMatrix();
  if (!fly && !galleryOpen) view.dist = baseDist;
}
window.addEventListener('resize', resize);
resize();

function placeCamera() {
  latLng(view.lat, view.lng, view.dist, camera.position);
  camera.lookAt(0, 0, 0);
}

function flyTo(lat, lng, dist, time = FLY_TIME, done) {
  const to = { lat: clamp(lat, -70, 70), lng: view.lng + wrap(lng - view.lng), dist };
  if (reduceMotion) { Object.assign(view, to); fly = null; if (done) done(); return; }
  fly = { from: { ...view }, to, t: 0, time, done };
}

// ---------- input: drag, inertia, zoom ----------
const pointers = new Map();
const vel = { lat: 0, lng: 0 };
let dragDist = 0;
let pinch = 0;
let lastInteract = -Infinity;
let spinning = !reduceMotion && SPIN_SPEED > 0;
const touched = () => { lastInteract = performance.now(); };
const degPerPx = () => (view.dist - 0.9) * 0.05;

canvas.addEventListener('pointerdown', (e) => {
  canvas.setPointerCapture(e.pointerId);
  pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (pointers.size === 1) dragDist = 0;
  if (pointers.size === 2) pinch = pinchLen();
  vel.lat = vel.lng = 0;
  fly = null;
  touched();
});
canvas.addEventListener('pointermove', (e) => {
  const p = pointers.get(e.pointerId);
  if (!p) { hoverAt(e.clientX, e.clientY); return; }
  const dx = e.clientX - p.x;
  const dy = e.clientY - p.y;
  p.x = e.clientX;
  p.y = e.clientY;
  if (pointers.size === 1) {
    dragDist += Math.abs(dx) + Math.abs(dy);
    const k = degPerPx();
    view.lng -= dx * k;
    view.lat = clamp(view.lat + dy * k, -70, 70);
    vel.lng = -dx * k;
    vel.lat = dy * k;
  } else if (pointers.size === 2) {
    const d = pinchLen();
    zoomBy(pinch / d);
    pinch = d;
    dragDist += 100;
  }
  touched();
});
function endPointer(e) {
  if (!pointers.has(e.pointerId)) return;
  pointers.delete(e.pointerId);
  if (!pointers.size && e.type === 'pointerup' && dragDist < 6) {
    const hit = pick(e.clientX, e.clientY);
    if (hit >= 0) (hit === selected ? openPlace(hit) : select(hit, true));
  }
}
canvas.addEventListener('pointerup', endPointer);
canvas.addEventListener('pointercancel', endPointer);
canvas.addEventListener('pointerleave', () => { hover(-1); });
const pinchLen = () => { const [a, b] = [...pointers.values()]; return Math.hypot(a.x - b.x, a.y - b.y) || 1; };
function zoomBy(f) { view.dist = clamp(view.dist * f, 1.5, baseDist * 1.5); }
canvas.addEventListener('wheel', (e) => {
  e.preventDefault();
  fly = null;
  zoomBy(Math.exp(clamp(e.deltaY, -100, 100) * 0.0015));
  touched();
}, { passive: false });

window.addEventListener('keydown', (e) => {
  if (galleryOpen || lightbox.open) return;
  if (e.target.closest && e.target.closest('button, a') && (e.key === 'Enter' || e.key === ' ')) return;
  const k = 6;
  if (e.key === 'ArrowLeft') view.lng -= k;
  else if (e.key === 'ArrowRight') view.lng += k;
  else if (e.key === 'ArrowUp') view.lat = clamp(view.lat + k, -70, 70);
  else if (e.key === 'ArrowDown') view.lat = clamp(view.lat - k, -70, 70);
  else if (e.key === '+' || e.key === '=') zoomBy(0.9);
  else if (e.key === '-') zoomBy(1.1);
  else return;
  e.preventDefault();
  fly = null;
  touched();
});

const spinBtn = $('spin');
function updateSpin() {
  spinBtn.setAttribute('aria-pressed', String(!spinning));
  spinBtn.setAttribute('aria-label', spinning ? 'Pause the spinning globe' : 'Spin the globe again');
}
spinBtn.addEventListener('click', () => { spinning = !spinning; updateSpin(); });
if (reduceMotion || SPIN_SPEED <= 0) spinBtn.hidden = true;
updateSpin();

// ---------- picking markers on screen ----------
const tmp = new THREE.Vector3();
function screenOf(i) {
  const p = markerPos[i];
  const facing = p.clone().normalize().dot(tmp.copy(camera.position).sub(p).normalize());
  if (facing < 0.15) return null;
  tmp.copy(p).project(camera);
  return { x: (tmp.x * 0.5 + 0.5) * W, y: (-tmp.y * 0.5 + 0.5) * H };
}
function pick(x, y) {
  let best = -1;
  let bestD = 24;
  places.forEach((_, i) => {
    const s = screenOf(i);
    if (!s) return;
    const d = Math.hypot(s.x - x, s.y - y);
    if (d < bestD) { bestD = d; best = i; }
  });
  return best;
}
const tip = $('tip');
let hovered = -1;
function hover(i) {
  hovered = i;
  markerMat.uniforms.uHover.value = i;
  canvas.classList.toggle('is-over', i >= 0);
  tip.classList.toggle('is-on', i >= 0);
  if (i >= 0) tip.textContent = places[i].name;
}
function hoverAt(x, y) { hover(pick(x, y)); }

// ---------- gallery ----------
const gallery = $('gallery');
const grid = $('grid');

function openPlace(i, instant = false) {
  if (i < 0) return;
  select(i, false);
  current = places[i];
  const show = () => {
    $('gallery-title').textContent = current.name;
    $('gallery-country').textContent = current.country || '';
    $('gallery-desc').textContent = current.description || '';
    grid.innerHTML = '';
    current.photos.forEach((ph, k) => {
      const li = document.createElement('li');
      li.innerHTML = `<button class="tile" type="button" aria-label="Open photo ${k + 1}: ${ph.title || current.name}">
        <img src="${ph.src}?v=${V}" alt="${ph.alt || ''}" ${ph.w ? `width="${ph.w}" height="${ph.h}"` : ''} loading="lazy" decoding="async"></button>`;
      li.firstChild.addEventListener('click', () => openPhoto(k));
      grid.append(li);
    });
    galleryOpen = true;
    gallery.hidden = false;
    document.body.classList.add('in-gallery');
    gallery.scrollTop = 0;
    $('back').focus({ preventScroll: true });
    if (location.hash !== `#${current.id}`) history.pushState({ place: current.id }, '', `#${current.id}`);
  };
  if (instant) {
    Object.assign(view, { lat: current.lat, lng: current.lng, dist: 1.55 });
    show();
  } else {
    document.body.classList.add('is-flying');
    flyTo(current.lat, current.lng, 1.55, FLY_TIME, () => { document.body.classList.remove('is-flying'); show(); });
  }
}

function closePlace(fromHistory = false) {
  if (!galleryOpen) return;
  galleryOpen = false;
  gallery.hidden = true;
  document.body.classList.remove('in-gallery');
  flyTo(view.lat, view.lng, baseDist, FLY_TIME * 0.8);
  const btn = strip.children[selected] && strip.children[selected].firstChild;
  if (btn) btn.focus({ preventScroll: true });
  if (!fromHistory && location.hash) history.pushState({}, '', location.pathname + location.search);
  touched();
}
$('back').addEventListener('click', () => closePlace());
window.addEventListener('keydown', (e) => { if (e.key === 'Escape' && galleryOpen && !lightbox.open) closePlace(); });
window.addEventListener('popstate', () => {
  const i = places.findIndex((p) => `#${p.id}` === location.hash);
  if (i >= 0) openPlace(i, true);
  else closePlace(true);
});

// ---------- lightbox ----------
const lightbox = $('lightbox');
const lbImg = $('lb-img');
let lbIndex = 0;
function openPhoto(k) {
  lbIndex = (k + current.photos.length) % current.photos.length;
  const ph = current.photos[lbIndex];
  lbImg.src = `${ph.src}?v=${V}`;
  lbImg.alt = ph.alt || '';
  if (ph.w) { lbImg.width = ph.w; lbImg.height = ph.h; }
  $('lb-title').textContent = ph.title || current.name;
  $('lb-count').textContent = `${lbIndex + 1} / ${current.photos.length}`;
  if (!lightbox.open) lightbox.showModal();
}
$('lb-prev').addEventListener('click', () => openPhoto(lbIndex - 1));
$('lb-next').addEventListener('click', () => openPhoto(lbIndex + 1));
$('lb-close').addEventListener('click', () => lightbox.close());
lightbox.addEventListener('click', (e) => { if (e.target === lightbox) lightbox.close(); });
lightbox.addEventListener('keydown', (e) => {
  if (e.key === 'ArrowLeft') openPhoto(lbIndex - 1);
  if (e.key === 'ArrowRight') openPhoto(lbIndex + 1);
});

// ---------- loop ----------
let last = performance.now();
function tick(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  markerMat.uniforms.uTime.value = reduceMotion ? 0 : now / 1000;

  if (fly) {
    fly.t += dt / fly.time;
    const t = ease(Math.min(1, fly.t));
    view.lat = fly.from.lat + (fly.to.lat - fly.from.lat) * t;
    view.lng = fly.from.lng + (fly.to.lng - fly.from.lng) * t;
    view.dist = fly.from.dist + (fly.to.dist - fly.from.dist) * t;
    if (fly.t >= 1) { const done = fly.done; fly = null; if (done) done(); }
  } else if (!pointers.size) {
    view.lng += vel.lng;
    view.lat = clamp(view.lat + vel.lat, -70, 70);
    vel.lng *= 0.92;
    vel.lat *= 0.92;
    if (spinning && !galleryOpen && now - lastInteract > RESUME_AFTER) view.lng += SPIN_SPEED * dt;
  }

  placeCamera();
  if (hovered >= 0) {
    const s = screenOf(hovered);
    if (s) tip.style.transform = `translate(${s.x}px, ${s.y}px)`;
    else hover(-1);
  }
  renderer.render(scene, camera);
  requestAnimationFrame(tick);
}

// ---------- start ----------
const fromHash = places.findIndex((p) => `#${p.id}` === location.hash);
select(Math.max(0, fromHash), false);
Object.assign(view, { lat: places[selected].lat * 0.6, lng: places[selected].lng - 25, dist: baseDist });
if (fromHash >= 0) openPlace(fromHash, true);
requestAnimationFrame(tick);
