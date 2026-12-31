// What the three medals share: the letters as solid shapes, the metals and enamels, the climbs, the light
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import GLYPHS from './glyphs.json';
export { THREE, mergeGeometries };

export const C = (h) => new THREE.Color(h);
export const mix = (a, b, t) => C(a).lerp(C(b), t);
export const metal = (color, o) => new THREE.MeshPhysicalMaterial(Object.assign({ color, metalness: 1, roughness: .26 }, o));
export const lights = {}; // metal: what a metal shows, with the wall in front. soft: without it, so the enamel keeps its colour
export const enamel = (color, o) => new THREE.MeshPhysicalMaterial(Object.assign({ color, metalness: 0, roughness: .45, clearcoat: 1, clearcoatRoughness: .06, envMap: lights.soft, envMapIntensity: .9 }, o));

// Colours: the category's, or the metal's when it was earned
export const LOOK = {
  road: { base: '#5a38f0', light: '#cfc5ff', deep: '#140a4a', glow: '#9c86ff' }, gravel: { base: '#f0600f', light: '#ffd9bd', deep: '#3d1002', glow: '#ffa257' },
  mtb: { base: '#59637c', light: '#dfe5f2', deep: '#0f131d', glow: '#93a1c0' }, ultra: { base: '#df1d36', light: '#ffc9d0', deep: '#3d020c', glow: '#ff7385' },
  gold: { base: '#f2b32c', light: '#fff0c2', deep: '#3b2300', glow: '#ffcf5e', won: 1 }, silver: { base: '#ccd3df', light: '#ffffff', deep: '#1c222d', glow: '#eef2fa', won: 1 },
  bronze: { base: '#cf7a3c', light: '#ffdcbf', deep: '#331505', glow: '#f0a56c', won: 1 }
};

export function seed(s) { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return () => { h = Math.imul(h ^ (h >>> 15), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); return ((h ^= h >>> 16) >>> 0) / 4294967296; }; }
export function climbs(P) { // [how far 0-1, how high 0-1] as a function
  return (x) => { x = Math.min(1, Math.max(0, x)); let i = 0; while (i < P.length - 2 && x > P[i + 1][0]) i++; const a = P[i], b = P[i + 1], t = (x - a[0]) / (b[0] - a[0]), e = t * t * (3 - 2 * t);
    return a[1] + (b[1] - a[1]) * (e * .55 + t * .45) + (Math.sin(x * 61) + Math.sin(x * 97 + 2)) * .010; };
}

// ---------- Letters ----------
const shapes = {}, solid = {};
function shapeOf(ch) {
  if (shapes[ch]) return shapes[ch];
  const path = new THREE.ShapePath(), d = GLYPHS[ch][1]; let x = 0, y = 0;
  for (const [, c, rest] of d.matchAll(/([MLHVQZ])([^MLHVQZ]*)/g)) {
    const n = (rest.match(/-?\d+/g) || []).map(Number);
    if (c === 'M') { path.moveTo(x = n[0], y = n[1]); for (let i = 2; i < n.length; i += 2) path.lineTo(x = n[i], y = n[i + 1]); }
    if (c === 'L') for (let i = 0; i < n.length; i += 2) path.lineTo(x = n[i], y = n[i + 1]);
    if (c === 'H') n.forEach((v) => path.lineTo(x = v, y));
    if (c === 'V') n.forEach((v) => path.lineTo(x, y = v));
    if (c === 'Q') for (let i = 0; i < n.length; i += 4) path.quadraticCurveTo(n[i], n[i + 1], x = n[i + 2], y = n[i + 3]);
  }
  return (shapes[ch] = path.toShapes());
}
function glyph(ch, size, depth, bevel) {
  const key = [ch, size, depth, bevel].join();
  if (!solid[key]) {
    const s = size / 700, g = new THREE.ExtrudeGeometry(shapeOf(ch), { depth: depth / s, bevelEnabled: bevel > 0, bevelThickness: bevel / s, bevelSize: bevel * .55 / s, bevelSegments: 2, curveSegments: 5 });
    g.scale(s, s, s); solid[key] = g;
  }
  return solid[key];
}
// size: a capital's height. arc: { r, side: 1 top, -1 bottom }. ring: { r, y, at }: standing round a cylinder. Otherwise a line, in the middle
export function text(str, { size, depth = .03, bevel = .006, track = .06, arc, ring, fit }) {
  str = [...str].filter((c) => GLYPHS[c]);
  const adv = str.map((c) => (GLYPHS[c][0] / 700 + track) * size), all = adv.reduce((a, b) => a + b, 0) - track * size, r = arc ? arc.r + (arc.side > 0 ? size / 2 : -size / 2) : ring && ring.r;
  if (fit && r && all / r > fit) return text(str.join(''), { size: size * fit / (all / r), depth, bevel, track, fit: 0, arc, ring });
  if (fit && !r && all > fit) return text(str.join(''), { size: size * fit / all, depth, bevel, track });
  let at = -all / 2; const out = [], m = new THREE.Matrix4(), t = new THREE.Matrix4();
  str.forEach((ch, i) => {
    const w = GLYPHS[ch][0] / 700 * size, mid = at + w / 2; at += adv[i];
    if (ch === ' ') return;
    const g = glyph(ch, size, depth, bevel).clone(); t.makeTranslation(-w / 2, 0, 0);
    if (arc) { const a = mid / r, s = arc.side; m.makeRotationZ(-a * s); m.setPosition(Math.sin(a) * (arc.r) * 1, Math.cos(a) * arc.r * s, 0); if (s < 0) t.makeTranslation(-w / 2, -size / 2, 0); else t.makeTranslation(-w / 2, -size / 2, 0); }
    else if (ring) { const a = mid / r + (ring.at || 0); m.makeRotationY(a); m.setPosition(Math.sin(a) * r, ring.y, Math.cos(a) * r); t.makeTranslation(-w / 2, -size / 2, 0); }
    else m.makeTranslation(mid, -size / 2, 0);
    g.applyMatrix4(t); g.applyMatrix4(m); out.push(g);
  });
  return mergeGeometries(out);
}

// ---------- The light: a studio, with a large lamp top left, a strip on the right and a purple one from below ----------
export function studio(renderer, wallOn) {
  const s = new THREE.Scene(), box = (w, h, p, c, i) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: C(c).multiplyScalar(i), side: THREE.DoubleSide })); m.position.set(...p); m.lookAt(0, 0, 0); s.add(m); };
  s.add(new THREE.Mesh(new THREE.SphereGeometry(20, 32, 16), new THREE.MeshBasicMaterial({ color: C('#2b2e3a'), side: THREE.BackSide })));
  box(7, 5, [-6, 7, 6], '#ffffff', 8); box(1.6, 9, [8, 1, 3.5], '#ffffff', 7); box(13, 7, [-1, 9, -6], '#eef1ff', 1.7); box(2, 6, [-9, -1, 1], '#dfe6ff', 3); box(9, 3, [1, -8, 4], '#cfd6ff', 1.1);
  // in front, a wide soft wall: what the flat faces show. Bright on the left, where a medal at rest looks, and darker to the right
  if (wallOn) {
  const wall = new THREE.PlaneGeometry(16, 10, 8, 1), col = []; for (let i = 0; i < wall.attributes.position.count; i++) { const u = wall.attributes.uv.getX(i), v = wall.attributes.uv.getY(i), k = (.55 + 1.6 * Math.pow(1 - u, 1.6)) * (.85 + .3 * v); col.push(k, k, k * 1.03); }
  wall.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); const w = new THREE.Mesh(wall, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide })); w.position.set(-1, -.5, 11); s.add(w); }
  else [[-5.0, .42, 5.5], [-5.75, .16, 4]].forEach(([x, wd, i]) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(wd, 16), new THREE.MeshBasicMaterial({ color: C('#ffffff').multiplyScalar(i), side: THREE.DoubleSide })); m.position.set(x, -1.8, 9.2); m.lookAt(0, 0, 0); m.rotateZ(-.42); s.add(m); }); // a window's streak over the enamel, that crosses it as it turns
  const p = new THREE.PMREMGenerator(renderer), t = p.fromScene(s, .02).texture; p.dispose(); return t;
}
let turned;
export function lathed() { // the fine circles a lathe leaves: they stretch the light round the centre
  if (turned) return turned;
  const n = 256, c = document.createElement('canvas'); c.width = c.height = n; const x = c.getContext('2d'), d = x.createImageData(n, n);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const a = Math.atan2(-(j - n / 2 + .5), i - n / 2 + .5) + Math.PI / 2, k = (j * n + i) * 4; d.data[k] = Math.cos(a) * 127 + 128; d.data[k + 1] = Math.sin(a) * 127 + 128; d.data[k + 2] = 255; d.data[k + 3] = 255; }
  x.putImageData(d, 0, 0); turned = new THREE.CanvasTexture(c); turned.wrapS = turned.wrapT = THREE.ClampToEdgeWrapping; return turned;
}
export function flatUV(g, r = 1.05) { const p = g.attributes.position, u = new Float32Array(p.count * 2); for (let i = 0; i < p.count; i++) { u[i * 2] = p.getX(i) / r / 2 + .5; u[i * 2 + 1] = p.getY(i) / r / 2 + .5; } g.setAttribute('uv', new THREE.BufferAttribute(u, 2)); return g; }
export function add(group, geo, mat, z = 0, o = {}) { const m = new THREE.Mesh(geo, mat); m.position.z = z; m.castShadow = o.cast !== false; m.receiveShadow = o.receive !== false; group.add(m); return m; }

// A piece of the landscape: under the line y(x), inside the circle
export function under(line, R, step = 90) {
  const top = [], half = (x) => Math.sqrt(Math.max(0, R * R - x * x));
  for (let i = 0; i <= step; i++) { const x = -R + 2 * R * i / step, h = half(x), y = Math.min(line(x), h); if (y > -h - 1e-6) top.push(new THREE.Vector2(x, Math.max(y, -h))); }
  const a = top[0], b = top[top.length - 1], s = new THREE.Shape(top); let a0 = Math.atan2(b.y, b.x), a1 = Math.atan2(a.y, a.x); if (a1 > a0) a1 -= Math.PI * 2;
  const n = 60, arc = []; for (let i = 1; i < n; i++) { const t = a0 + (a1 - a0) * i / n; arc.push(new THREE.Vector2(Math.cos(t) * R, Math.sin(t) * R)); }
  const crest = top.filter((p) => p.y < half(p.x) - .004);
  return { shape: new THREE.Shape(top.concat(arc)), crest };
}
export const slab = (shape, depth, bevel = .006, seg = 2) => new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelOffset: -bevel, bevelSegments: seg, curveSegments: 48 });
export function wire(points, r, z = 0) { return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(p.x, p.y, p.z || z))), points.length * 2, r, 8); }
export function band(profile, seg = 256) { const g = new THREE.LatheGeometry(profile.map((p) => new THREE.Vector2(p[0], p[1])).reverse(), seg); g.rotateX(Math.PI / 2); return g; } // [radius, z], turned round the axis that looks at you
