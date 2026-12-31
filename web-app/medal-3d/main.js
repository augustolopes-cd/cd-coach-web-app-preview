// The medals in 3D (Passport > Racing, and Design System > Race). cdMedal (assets/racing.js) leaves a box for each, with the flat medal in it,
// and asks for this file when the first one is needed. Here each box gets a canvas with its medal: it spins in, leans to the pointer and, on
// phones, with the scroll. On its race's page it is turned by dragging, and a tap shows its back. Without WebGL the flat ones show.
//
// build.py makes assets/medal-3d.js from this folder, with three.js inside, when esbuild and three are installed (npm install, in the folder above).
import { THREE, studio, lights } from './kit.js';
import coin from './coin.js';

const REST = [.1, -.32]; // how a medal stands when nothing moves it, in radians: a little from above, and from its side
const calm = matchMedia('(prefers-reduced-motion: reduce)'), touch = matchMedia('(hover: none)');
const clamp = (v, most) => Math.max(-most, Math.min(most, v));

// ---------- One drawing board for all: each medal is drawn there and copied to its own canvas, so a page can have many ----------
let gl, scene, camera, models = {};
function board() {
  try { gl = new THREE.WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'low-power' }); } catch (e) { return false; }
  gl.setPixelRatio(1); gl.toneMapping = THREE.NeutralToneMapping; gl.toneMappingExposure = 1.05; gl.shadowMap.enabled = true; gl.shadowMap.type = THREE.PCFShadowMap;
  scene = new THREE.Scene(); camera = new THREE.PerspectiveCamera(22, 1, .1, 30); camera.position.z = 6.55;
  const sun = new THREE.DirectionalLight('#fff6ea', 1.9); sun.position.set(-2.4, 3.4, 4); sun.castShadow = true; scene.add(sun);
  sun.shadow.mapSize.set(1024, 1024); sun.shadow.bias = -.0006; sun.shadow.normalBias = .012; sun.shadow.radius = 3;
  Object.assign(sun.shadow.camera, { left: -1.4, right: 1.4, top: 1.4, bottom: -1.4, near: .5, far: 10 });
  light();
  // A phone can take the drawing board back while the app is away. The canvases keep their picture; then everything is made again
  gl.domElement.addEventListener('webglcontextrestored', () => { models = {}; light(); items.forEach((it) => { it.made = false; }); run(); });
  return true;
}
function light() { scene.environment = studio(gl, true); lights.soft = studio(gl, false); }
function model(m) { // the climbing is written as in the app: 2,320 or, in Portuguese, 2320
  const up = m.climb.toLocaleString(window.cdI18n && window.cdI18n.lang() === 'pt' ? 'pt-PT' : 'en-US'), key = up + JSON.stringify(m);
  return models[key] || (models[key] = coin({ ...m, up }));
}
function draw(it, x, y) {
  const size = it.canvas.width, medal = model(it.m), ctx = it.canvas.getContext('2d');
  if (gl.domElement.width !== size) gl.setSize(size, size, false);
  medal.rotation.set(x, y, 0); scene.add(medal); gl.render(scene, camera); scene.remove(medal);
  ctx.clearRect(0, 0, size, size); ctx.drawImage(gl.domElement, 0, 0);
}

// ---------- Each medal: x and y are how far it is turned from its rest, toX and toY where it is going ----------
let items = [], running = false, last = 0;
function mount(box) {
  const canvas = document.createElement('canvas'), it = { box, canvas, m: JSON.parse(decodeURIComponent(box.dataset.medal)), own: !!box.closest('.medal-card'), x: 0, y: 0, toX: 0, toY: 0, speed: 0, born: 0, dirty: true };
  box.dataset.on = ''; canvas.setAttribute('aria-hidden', 'true'); box.append(canvas); items.push(it);
  if (it.own) hold(it); else lean(it);
}
function lean(it) { // to the pointer
  const over = it.box.closest('a') || it.box;
  over.addEventListener('pointermove', (e) => {
    if (e.pointerType === 'touch' || calm.matches) return;
    const r = it.box.getBoundingClientRect();
    it.toY = clamp((e.clientX - r.left) / r.width * 2 - 1, 1) * .75 - REST[1] * .6; it.toX = clamp((e.clientY - r.top) / r.height * 2 - 1, 1) * .3; run();
  });
  over.addEventListener('pointerleave', () => { it.toX = it.toY = 0; run(); });
}
function hold(it) { // dragged, it stops on the side that is nearer; a tap turns it over
  const canvas = it.canvas; let from = null, moved = 0;
  canvas.addEventListener('pointerdown', (e) => { from = [e.clientX, e.clientY]; moved = 0; it.held = true; it.speed = 0; it.born = -1; canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener('pointermove', (e) => {
    if (!from) return;
    const dx = e.clientX - from[0], dy = e.clientY - from[1]; from = [e.clientX, e.clientY]; moved += Math.abs(dx) + Math.abs(dy);
    it.speed = dx * .011; it.y += it.speed; it.x = clamp(it.x + dy * .006, .6); it.dirty = true; run();
  });
  const end = (e) => {
    if (!from) return;
    const tap = e.type === 'pointerup' && moved < 5, side = Math.round((it.y + (tap ? 0 : it.speed * 12)) / Math.PI); // cancelled: the finger was scrolling the page
    from = null; it.held = false; it.toX = 0; it.toY = (side + (tap ? 1 : 0)) * Math.PI; run();
  };
  canvas.addEventListener('pointerup', end); canvas.addEventListener('pointercancel', end);
}

// ---------- A frame: only while something moves ----------
const near = (it) => { const r = it.box.getBoundingClientRect(); return r.width > 0 && r.bottom > -80 && r.top < innerHeight + 80; };
function run() { if (!running) { running = true; requestAnimationFrame(frame); } }
function frame(now) {
  const step = Math.min(3, (now - last) / 16.7) || 1; // in sixtieths of a second, so it is as fast on every screen
  running = false; last = now; items = items.filter((it) => it.box.isConnected);
  if (gl.getContext().isContextLost()) return;
  const seen = items.filter(near), next = seen.find((it) => !it.made); let more = false;
  if (next) { model(next.m); next.made = next.dirty = true; more = true; } // one a frame, so the page never stops for long
  seen.filter((it) => it.made).forEach((it) => {
    const size = Math.round(it.canvas.offsetWidth * Math.min(2.5, devicePixelRatio || 1));
    if (it.canvas.width !== size) { it.canvas.width = it.canvas.height = size; it.dirty = true; }
    if (!it.born) { // it waits for the page's loader, then spins in, one after the other
      if (it.box.closest('[aria-busy="true"]')) return;
      it.born = calm.matches ? -1 : now + Math.min(6, items.indexOf(it)) * 70; it.dirty = true;
    }
    let spin = 0;
    if (it.born > 0) { const t = Math.min(1, Math.max(0, (now - it.born) / 1300)); spin = -Math.pow(1 - t, 3.2) * 3.4; it.dirty = true; if (t < 1) more = true; else it.born = -1; }
    if (!it.own && touch.matches && !calm.matches) { const r = it.box.getBoundingClientRect(); it.toY = clamp(((r.top + r.height / 2) / innerHeight - .5) * 1.5, .7); }
    const dx = it.toX - it.x, dy = it.toY - it.y, pace = calm.matches ? 1 : 1 - Math.pow(it.own ? .9 : .86, step);
    if (!it.held && Math.abs(dx) + Math.abs(dy) > .001) { it.x += dx * pace; it.y += dy * pace; it.dirty = more = true; }
    if (!it.dirty) return;
    it.dirty = false; draw(it, REST[0] + it.x, REST[1] + it.y + spin); it.box.classList.add('is-on');
  });
  if (more) run();
}

// ---------- Start ----------
if (board()) {
  const look = () => { document.querySelectorAll('.medal-3d:not([data-on])').forEach(mount); run(); };
  addEventListener('scroll', run, { passive: true });
  addEventListener('resize', run);
  new MutationObserver(look).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['hidden', 'aria-busy'] });
  new MutationObserver(() => { items.forEach((it) => { it.made = false; }); run(); }).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
  look();
} else document.documentElement.dataset.medals = 'flat';
