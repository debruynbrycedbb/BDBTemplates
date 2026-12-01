// Rotating Carousel: a curved wall of photos seen from its centre, turning slowly.
// Your photos are listed in photos.json. three.js from a CDN, no build step.
// The settings below are safe to change: try them one at a time.
import * as THREE from 'three';

const V = 1;                 // bump this when you change photos.json or photos, so browsers fetch the new ones
const R = 10;                // radius of the curved wall (camera sits at its centre)
const FOV = 40;              // vertical field of view in degrees
const CAM_BACK = 0.6;        // camera sits this far (× R) behind the centre: makes the side photos swing in larger
const GAP = 0.05;            // gap between photos, as a share of photo height
const AUTO_SPEED = 0.11;     // drift speed, in photo heights per second
const RESUME_AFTER = 2600;   // ms of quiet before the wall starts turning again
const TEX_CACHE = 36;        // how many photo textures to keep in memory

const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const canvas = document.getElementById('stage');
const $ = (id) => document.getElementById(id);
const labelCount = $('label-count');
const labelTitle = $('label-title');
const labelPlace = $('label-place');
const toggleBtn = $('toggle');
const hint = $('hint');
const viewer = $('viewer');

// ---------- three.js setup ----------
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setClearColor(0x000000, 0);

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 100);
camera.position.set(0, 0, R * CAM_BACK);
camera.lookAt(0, 0, -R);

const maxAniso = renderer.capabilities.getMaxAnisotropy();
const loader = new THREE.TextureLoader();

const vertexShader = /* glsl */`
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;
// Photos are drawn with rounded corners; seen from inside the cylinder the
// texture would be mirrored, so u is flipped. Raw sRGB pass-through (no conversion).
const fragmentShader = /* glsl */`
  uniform sampler2D map;
  uniform vec2 uSize;
  uniform float uRadius;
  uniform float uOpacity;
  uniform float uHasTex;
  uniform float uHover;
  varying vec2 vUv;
  float roundedBox(vec2 p, vec2 b, float r) {
    vec2 q = abs(p) - b + r;
    return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
  }
  void main() {
    vec2 uv = vec2(1.0 - vUv.x, vUv.y);
    vec2 p = (uv - 0.5) * uSize;
    float d = roundedBox(p, uSize * 0.5, uRadius);
    float aa = fwidth(d);
    float mask = 1.0 - smoothstep(-aa, aa, d);
    vec3 placeholder = vec3(0.84, 0.83, 0.80);
    vec3 col = mix(placeholder, texture2D(map, uv).rgb, uHasTex);
    col = mix(col, col * 1.06 + 0.02, uHover);
    gl_FragColor = vec4(col, mask * uOpacity);
  }
`;
const blankTex = new THREE.DataTexture(new Uint8Array([214, 212, 204, 255]), 1, 1);
blankTex.needsUpdate = true;

// ---------- state ----------
let photos = [];
let H = 3;                   // photo height in world units (set on resize)
let items = [];              // per photo: { w, center } along the strip
let loopLen = 1;
let worldPerPx = 0.01;
let yOffset = 0;

let s = 0;                   // strip position at the centre of the screen
let vel = 0;                 // glide velocity after a drag (world units / s)
let target = null;           // strip position to ease to (prev / next)
let paused = reduceMotion;
let lastInteract = -Infinity;
let current = -1;            // global index of the photo in front
let hovered = null;

const meshes = new Map();    // global index -> mesh
const geoCache = new Map();  // photo index -> geometry
const texCache = new Map();  // photo index -> { tex, used }

// ---------- data ----------
async function init() {
  const res = await fetch(`photos.json?v=${V}`);
  photos = await res.json();
  // "w" and "h" are optional in photos.json: any photo without them is measured here.
  await Promise.all(photos.map(measure));
  resize();
  updateToggle();
  requestAnimationFrame(tick);
  setTimeout(() => hint.classList.add('is-gone'), 6000);
}

function measure(p) {
  if (p.w && p.h) return Promise.resolve();
  return new Promise((done) => {
    const img = new Image();
    img.onload = () => { p.w = img.naturalWidth || 3; p.h = img.naturalHeight || 2; done(); };
    img.onerror = () => { p.w = 3; p.h = 2; done(); };
    img.src = `${p.src}?v=${V}`;
  });
}

function layout() {
  const gap = H * GAP;
  let x = 0;
  items = photos.map((p) => {
    const w = H * (p.w / p.h);
    const it = { w, center: x + w / 2 };
    x += w + gap;
    return it;
  });
  loopLen = x;
}

function resize() {
  const w = window.innerWidth;
  const h = window.innerHeight;
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();

  const visH = 2 * R * (1 + CAM_BACK) * Math.tan(THREE.MathUtils.degToRad(FOV / 2));
  const visW = visH * camera.aspect;
  const narrow = camera.aspect < 0.9;
  H = Math.min(visH * 0.5, visW * (narrow ? 0.92 : 0.6) / 1.5);
  yOffset = narrow ? visH * 0.07 : visH * 0.01;
  worldPerPx = visH / h;

  // keep the same photo in front after a resize
  const keep = current >= 0 ? current : 0;
  for (const m of meshes.values()) scene.remove(m);
  meshes.clear();
  for (const g of geoCache.values()) g.dispose();
  geoCache.clear();
  layout();
  if (photos.length) s = centerOf(keep);
  target = null;
}

const mod = (n, m) => ((n % m) + m) % m;
const centerOf = (n) => items[mod(n, photos.length)].center + Math.floor(n / photos.length) * loopLen;

function geometryFor(i) {
  let g = geoCache.get(i);
  if (!g) {
    const theta = items[i].w / R;
    const segs = Math.max(8, Math.ceil(theta * 48));
    g = new THREE.CylinderGeometry(R, R, H, segs, 1, true, -theta / 2, theta);
    geoCache.set(i, g);
  }
  return g;
}

function textureFor(i, mat) {
  let entry = texCache.get(i);
  if (entry) {
    entry.used = performance.now();
    if (entry.tex.image) setTex(mat, entry.tex);
    else entry.waiting.push(mat);
    return;
  }
  entry = { tex: null, used: performance.now(), waiting: [mat] };
  texCache.set(i, entry);
  entry.tex = loader.load(`${photos[i].src}?v=${V}`, (tex) => {
    tex.anisotropy = maxAniso;
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.generateMipmaps = true;
    tex.needsUpdate = true;
    entry.waiting.forEach((m) => setTex(m, tex));
    entry.waiting = [];
  });
  trimTextures();
}

function setTex(mat, tex) {
  mat.uniforms.map.value = tex;
  mat.uniforms.uHasTex.value = 1;
}

function trimTextures() {
  if (texCache.size <= TEX_CACHE) return;
  const inUse = new Set([...meshes.values()].map((m) => m.userData.photo));
  const old = [...texCache.entries()]
    .filter(([i]) => !inUse.has(i))
    .sort((a, b) => a[1].used - b[1].used);
  while (texCache.size > TEX_CACHE && old.length) {
    const [i, e] = old.shift();
    e.tex.dispose();
    texCache.delete(i);
  }
}

function makeMesh(n) {
  const i = mod(n, photos.length);
  const mat = new THREE.ShaderMaterial({
    vertexShader,
    fragmentShader,
    transparent: true,
    side: THREE.DoubleSide,
    depthWrite: false,
    uniforms: {
      map: { value: blankTex },
      uSize: { value: new THREE.Vector2(items[i].w, H) },
      uRadius: { value: H * 0.022 },
      uOpacity: { value: 0 },
      uHasTex: { value: 0 },
      uHover: { value: 0 },
    },
  });
  const mesh = new THREE.Mesh(geometryFor(i), mat);
  mesh.userData = { n, photo: i };
  textureFor(i, mat);
  scene.add(mesh);
  meshes.set(n, mesh);
  return mesh;
}

// Show every photo whose angle from the centre is within view, endlessly.
function syncMeshes(dt) {
  const N = photos.length;
  const base = Math.floor(s / loopLen);
  const limit = Math.PI * 0.8;
  const want = new Set();
  let best = null;
  let bestD = Infinity;

  for (let loop = base - 1; loop <= base + 1; loop++) {
    for (let i = 0; i < N; i++) {
      const n = loop * N + i;
      const c = items[i].center + loop * loopLen;
      const d = c - s;
      if (Math.abs(d) < bestD) { bestD = Math.abs(d); best = n; }
      const edge = (Math.abs(d) - items[i].w / 2) / R;
      if (edge < limit) want.add(n);
    }
  }

  for (const [n, m] of meshes) {
    if (!want.has(n)) { scene.remove(m); m.material.dispose(); meshes.delete(n); }
  }
  for (const n of want) {
    const m = meshes.get(n) || makeMesh(n);
    const a = (centerOf(n) - s) / R;
    m.rotation.y = Math.PI - a;
    m.position.y = yOffset;
    const u = m.material.uniforms;
    const goal = u.uHasTex.value ? 1 : 0;
    u.uOpacity.value += (goal - u.uOpacity.value) * Math.min(1, dt * 4);
    const hv = hovered === n ? 1 : 0;
    u.uHover.value += (hv - u.uHover.value) * Math.min(1, dt * 10);
  }

  if (best !== current) { current = best; updateLabel(); }
}

// ---------- labels ----------
function nameOf(p) { return p.title || p.place || 'Untitled'; }

function updateLabel() {
  const i = mod(current, photos.length);
  const p = photos[i];
  labelCount.textContent = `${String(i + 1).padStart(3, '0')} / ${photos.length}`;
  labelTitle.textContent = nameOf(p);
  labelPlace.textContent = p.place || '\u00a0';
}

// ---------- loop ----------
let last = performance.now();
function tick(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;

  if (!dragging) {
    if (target !== null) {
      const diff = target - s;
      s += reduceMotion ? diff : diff * Math.min(1, dt * 6);
      if (Math.abs(diff) < 0.0005) { s = target; target = null; }
    } else if (Math.abs(vel) > 0.001) {
      s += vel * dt;
      vel *= Math.pow(0.04, dt);
    } else {
      vel = 0;
      if (!paused && now - lastInteract > RESUME_AFTER && !viewer.open) s += AUTO_SPEED * H * dt;
    }
  }

  syncMeshes(dt);
  renderer.render(scene, camera);
  requestAnimationFrame(tick);
}

// ---------- interaction ----------
let dragging = false;
let downX = 0;
let downY = 0;
let lastX = 0;
let lastT = 0;
let moved = 0;
const pointer = new THREE.Vector2();
const ray = new THREE.Raycaster();

function touched() {
  lastInteract = performance.now();
  hint.classList.add('is-gone');
}

function hitAt(x, y) {
  pointer.set((x / window.innerWidth) * 2 - 1, -(y / window.innerHeight) * 2 + 1);
  ray.setFromCamera(pointer, camera);
  const hits = ray.intersectObjects([...meshes.values()], false);
  return hits.length ? hits[0].object.userData.n : null;
}

canvas.addEventListener('pointerdown', (e) => {
  dragging = true;
  moved = 0;
  downX = lastX = e.clientX;
  downY = e.clientY;
  lastT = performance.now();
  vel = 0;
  target = null;
  canvas.setPointerCapture(e.pointerId);
  canvas.classList.add('is-dragging');
  touched();
});

canvas.addEventListener('pointermove', (e) => {
  if (dragging) {
    const dx = e.clientX - lastX;
    const t = performance.now();
    const ds = -dx * worldPerPx * 1.4;
    s += ds;
    vel = ds / Math.max(0.008, (t - lastT) / 1000);
    lastX = e.clientX;
    lastT = t;
    moved = Math.max(moved, Math.hypot(e.clientX - downX, e.clientY - downY));
    touched();
  } else if (e.pointerType === 'mouse') {
    hovered = hitAt(e.clientX, e.clientY);
    canvas.classList.toggle('is-over', hovered !== null);
  }
});

function endDrag(e) {
  if (!dragging) return;
  dragging = false;
  canvas.classList.remove('is-dragging');
  if (performance.now() - lastT > 80) vel = 0;
  if (moved < 6 && e.type === 'pointerup') {
    vel = 0;
    const n = hitAt(e.clientX, e.clientY);
    if (n !== null) openPhoto(n);
  }
  touched();
}
canvas.addEventListener('pointerup', endDrag);
canvas.addEventListener('pointercancel', endDrag);
canvas.addEventListener('pointerleave', () => { if (!dragging) { hovered = null; canvas.classList.remove('is-over'); } });

window.addEventListener('wheel', (e) => {
  if (viewer.open) return;
  const d = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
  target = null;
  vel = 0;
  s += d * worldPerPx * 0.8;
  touched();
}, { passive: true });

function step(dir) {
  const from = target !== null ? target : s;
  // nearest photo to where we are (or are heading), then one along
  let n = current;
  let best = Infinity;
  for (let k = current - 2; k <= current + 2; k++) {
    const d = Math.abs(centerOf(k) - from);
    if (d < best) { best = d; n = k; }
  }
  const c = centerOf(n);
  if (dir > 0 && c > from + 0.01) target = c;
  else if (dir < 0 && c < from - 0.01) target = c;
  else target = centerOf(n + dir);
  vel = 0;
  touched();
}

$('prev').addEventListener('click', () => step(-1));
$('next').addEventListener('click', () => step(1));
$('open').addEventListener('click', () => openPhoto(current));

function updateToggle() {
  toggleBtn.setAttribute('aria-pressed', String(paused));
  toggleBtn.setAttribute('aria-label', paused ? 'Turn the wall again' : 'Pause the turning wall');
}
toggleBtn.addEventListener('click', () => {
  paused = !paused;
  updateToggle();
  if (paused) step(0); else lastInteract = -Infinity;
});

window.addEventListener('keydown', (e) => {
  if (viewer.open) return;
  if (e.target.closest && e.target.closest('button, a')) {
    if (e.key === 'Enter' || e.key === ' ') return;
  }
  if (e.key === 'ArrowRight') { e.preventDefault(); step(1); }
  if (e.key === 'ArrowLeft') { e.preventDefault(); step(-1); }
});

// ---------- photo viewer ----------
const vImg = $('viewer-img');
let returnFocus = null;

function openPhoto(n) {
  const p = photos[mod(n, photos.length)];
  returnFocus = document.activeElement;
  vImg.src = `${p.src}?v=${V}`;
  vImg.alt = p.alt || nameOf(p);
  vImg.width = p.w;
  vImg.height = p.h;
  $('viewer-title').textContent = nameOf(p);
  $('viewer-place').textContent = p.place || '';
  // Optional: a "link" in photos.json shows a "Read more" link under the photo.
  $('viewer-link').hidden = !p.link;
  if (p.link) $('viewer-link').href = p.link;
  target = centerOf(n);
  viewer.showModal();
}
$('viewer-close').addEventListener('click', () => viewer.close());
viewer.addEventListener('click', (e) => { if (e.target === viewer) viewer.close(); });
viewer.addEventListener('close', () => {
  touched();
  if (returnFocus && returnFocus !== document.body) returnFocus.focus();
});

window.addEventListener('resize', resize);

init().catch((err) => {
  labelTitle.textContent = 'The photos could not be loaded';
  console.error(err);
});
