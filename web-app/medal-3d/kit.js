// What a medal is made of: the colours, the metal and the enamel, the letters as solid shapes, the climbs and the light.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import LETTERS from './letters.json'; // Barlow Bold's capitals and figures: [width, outline], 1000 units an em, a capital is 700
export { THREE };

export const C = (hex) => new THREE.Color(hex);
export const mix = (a, b, t) => C(a).lerp(C(b), t);

// ---------- The colours: the category's or, when it was earned, the metal's ----------
// Lighter than --color-medal-* and the category's own (tailwind.css): on a solid the light takes some of the colour away. won: gold, silver, bronze
export const LOOK = {
  road: { base: '#5a38f0', light: '#cfc5ff', deep: '#140a4a', glow: '#9c86ff' },
  gravel: { base: '#f0600f', light: '#ffd9bd', deep: '#3d1002', glow: '#ffa257' },
  mtb: { base: '#59637c', light: '#dfe5f2', deep: '#0f131d', glow: '#93a1c0' },
  ultra: { base: '#df1d36', light: '#ffc9d0', deep: '#3d020c', glow: '#ff7385' },
  gold: { base: '#f2b32c', light: '#fff0c2', deep: '#3b2300', glow: '#ffcf5e', won: true },
  silver: { base: '#ccd3df', light: '#ffffff', deep: '#1c222d', glow: '#eef2fa', won: true },
  bronze: { base: '#cf7a3c', light: '#ffdcbf', deep: '#331505', glow: '#f0a56c', won: true }
};

// ---------- What it is made of ----------
export const lights = {}; // soft: the studio without its wall in front, so the enamel keeps its colour (studio, below)
export const metal = (color, more) => new THREE.MeshPhysicalMaterial({ color, metalness: 1, roughness: .26, ...more });
export const enamel = (color, more) => new THREE.MeshPhysicalMaterial({ color, metalness: 0, roughness: .45, clearcoat: 1, clearcoatRoughness: .06, envMap: lights.soft, envMapIntensity: .9, ...more });

// The fine circles a lathe leaves on the back: they stretch the light round the centre
let turned;
export function lathed() {
  if (turned) return turned;
  const n = 256, canvas = document.createElement('canvas'); canvas.width = canvas.height = n;
  const ctx = canvas.getContext('2d'), image = ctx.createImageData(n, n);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const a = Math.atan2(-(j - n / 2 + .5), i - n / 2 + .5) + Math.PI / 2;
    image.data.set([Math.cos(a) * 127 + 128, Math.sin(a) * 127 + 128, 255, 255], (j * n + i) * 4);
  }
  ctx.putImageData(image, 0, 0);
  return (turned = new THREE.CanvasTexture(canvas));
}

// ---------- The climbs: [how far 0-1, how high 0-1], as a function ----------
export function climbs(points) {
  return (x) => {
    x = Math.min(1, Math.max(0, x));
    let i = 0; while (i < points.length - 2 && x > points[i + 1][0]) i++;
    const a = points[i], b = points[i + 1], t = (x - a[0]) / (b[0] - a[0]), eased = t * t * (3 - 2 * t);
    return a[1] + (b[1] - a[1]) * (eased * .55 + t * .45) + (Math.sin(x * 61) + Math.sin(x * 97 + 2)) * .01;
  };
}
// The same numbers for the same name, always: each race's hills are its own
export function seed(name) {
  let h = 2166136261;
  for (const c of name) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return () => { h = Math.imul(h ^ (h >>> 15), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); return ((h ^= h >>> 16) >>> 0) / 4294967296; };
}

// ---------- Letters ----------
const shapes = {}, solids = {};
function shapeOf(ch) {
  if (shapes[ch]) return shapes[ch];
  const path = new THREE.ShapePath(); let x = 0, y = 0;
  for (const [, command, rest] of LETTERS[ch][1].matchAll(/([MLHVQZ])([^MLHVQZ]*)/g)) {
    const n = (rest.match(/-?\d+/g) || []).map(Number);
    if (command === 'M') { path.moveTo(x = n[0], y = n[1]); for (let i = 2; i < n.length; i += 2) path.lineTo(x = n[i], y = n[i + 1]); }
    if (command === 'L') for (let i = 0; i < n.length; i += 2) path.lineTo(x = n[i], y = n[i + 1]);
    if (command === 'H') n.forEach((v) => path.lineTo(x = v, y));
    if (command === 'V') n.forEach((v) => path.lineTo(x, y = v));
    if (command === 'Q') for (let i = 0; i < n.length; i += 4) path.quadraticCurveTo(n[i], n[i + 1], x = n[i + 2], y = n[i + 3]);
  }
  return (shapes[ch] = path.toShapes());
}
function solid(ch, size, depth, bevel) {
  const key = [ch, size, depth, bevel].join();
  if (!solids[key]) {
    const s = size / 700;
    solids[key] = new THREE.ExtrudeGeometry(shapeOf(ch), { depth: depth / s, bevelEnabled: true, bevelThickness: bevel / s, bevelSize: bevel * .55 / s, bevelSegments: 2, curveSegments: 5 }).scale(s, s, s);
  }
  return solids[key];
}
// A line of text, in its middle. size: a capital's height. arc: { r, side: 1 along the top, -1 along the bottom }. fit: the longest it can be, in radians
export function text(words, { size, depth = .016, bevel = .007, track = .06, arc, fit }) {
  const chars = [...words].map((c) => LETTERS[c] ? c : c.normalize('NFD')[0]).filter((c) => LETTERS[c]); // a letter that isn't there goes without its accent
  const steps = chars.map((c) => (LETTERS[c][0] / 700 + track) * size), length = steps.reduce((a, b) => a + b, 0) - track * size;
  if (fit && length / arc.r > fit) return text(words, { size: size * fit / (length / arc.r), depth, bevel, track, arc });
  const out = [], place = new THREE.Matrix4(), centre = new THREE.Matrix4(); let at = -length / 2;
  chars.forEach((ch, i) => {
    const width = LETTERS[ch][0] / 700 * size, mid = at + width / 2; at += steps[i];
    if (ch === ' ') return;
    centre.makeTranslation(-width / 2, arc ? -size / 2 : 0, 0);
    if (arc) { const a = mid / (arc.r + arc.side * size / 2); place.makeRotationZ(-a * arc.side); place.setPosition(Math.sin(a) * arc.r, Math.cos(a) * arc.r * arc.side, 0); }
    else place.makeTranslation(mid, -size / 2, 0);
    out.push(solid(ch, size, depth, bevel).clone().applyMatrix4(centre).applyMatrix4(place));
  });
  return mergeGeometries(out);
}

// ---------- Shapes ----------
export function add(group, geometry, material, z = 0, shadow = true) {
  const mesh = new THREE.Mesh(geometry, material); mesh.position.z = z; mesh.castShadow = shadow; mesh.receiveShadow = true; group.add(mesh);
  return mesh;
}
// A profile, [radius, z], turned round the axis that looks at you
export const band = (profile) => new THREE.LatheGeometry(profile.map((p) => new THREE.Vector2(p[0], p[1])).reverse(), 256).rotateX(Math.PI / 2);
export const slab = (shape, depth, bevel, segments = 2) => new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelOffset: -bevel, bevelSegments: segments, curveSegments: 48 });
export const wire = (points, r) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(p.x, p.y, 0))), points.length * 2, r, 8);
// A piece of the landscape: what is under the line y(x), inside a circle, and its crest
export function under(line, R) {
  const top = [], half = (x) => Math.sqrt(Math.max(0, R * R - x * x));
  for (let i = 0; i <= 90; i++) { const x = -R + 2 * R * i / 90, h = half(x), y = Math.min(line(x), h); if (y > -h - 1e-6) top.push(new THREE.Vector2(x, Math.max(y, -h))); }
  const first = top[0], last = top[top.length - 1], from = Math.atan2(last.y, last.x), arc = []; let to = Math.atan2(first.y, first.x);
  if (to > from) to -= Math.PI * 2;
  for (let i = 1; i < 60; i++) { const a = from + (to - from) * i / 60; arc.push(new THREE.Vector2(Math.cos(a) * R, Math.sin(a) * R)); }
  return { shape: new THREE.Shape(top.concat(arc)), crest: top.filter((p) => p.y < half(p.x) - .004) };
}

// ---------- The light: a studio with a large lamp on the top left and a strip on the right ----------
// wall: in front, a wide soft wall, which is what the flat metal shows. Without it, a window's streak that crosses the enamel as it turns
export function studio(renderer, wall) {
  const scene = new THREE.Scene();
  const lamp = (w, h, at, color, power) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: C(color).multiplyScalar(power), side: THREE.DoubleSide })); m.position.set(...at); m.lookAt(0, 0, 0); scene.add(m); return m; };
  scene.add(new THREE.Mesh(new THREE.SphereGeometry(20, 32, 16), new THREE.MeshBasicMaterial({ color: C('#2b2e3a'), side: THREE.BackSide })));
  lamp(7, 5, [-6, 7, 6], '#ffffff', 8); lamp(1.6, 9, [8, 1, 3.5], '#ffffff', 7); lamp(13, 7, [-1, 9, -6], '#eef1ff', 1.7); lamp(2, 6, [-9, -1, 1], '#dfe6ff', 3); lamp(9, 3, [1, -8, 4], '#cfd6ff', 1.1);
  if (wall) { // bright on the left, where a medal at rest looks, and darker to the right
    const plane = new THREE.PlaneGeometry(16, 10, 8, 1), uv = plane.attributes.uv, colors = [];
    for (let i = 0; i < uv.count; i++) { const k = (.55 + 1.6 * Math.pow(1 - uv.getX(i), 1.6)) * (.85 + .3 * uv.getY(i)); colors.push(k, k, k * 1.03); }
    plane.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    const m = new THREE.Mesh(plane, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide })); m.position.set(-1, -.5, 11); scene.add(m);
  } else { lamp(.42, 16, [-5, -1.8, 9.2], '#ffffff', 5.5).rotateZ(-.42); lamp(.16, 16, [-5.75, -1.8, 9.2], '#ffffff', 4).rotateZ(-.42); }
  const maker = new THREE.PMREMGenerator(renderer), texture = maker.fromScene(scene, .02).texture; maker.dispose();
  return texture;
}
