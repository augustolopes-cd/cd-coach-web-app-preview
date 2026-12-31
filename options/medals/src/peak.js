// B: the mountain itself. The race's climbs as a model in layers, as tall as what was climbed, on a base with a ring for each edition
import { THREE, C, mix, metal, enamel, LOOK, seed, climbs, text, add, slab, band, mergeGeometries } from './kit.js';
import { contours } from 'd3-contour';
export default function (m) {
  const L = LOOK[m.metal || m.kind], g = new THREE.Group(), o = new THREE.Group(), rnd = seed(m.name), h = climbs(m.climbs), won = !!L.won; g.add(o);
  const N = 132, R = .86, top = .34 + .62 * Math.min(1, m.climb / 2700), a = rnd() * 6, b = rnd() * 6, c = rnd() * 6;
  const crest = (x) => -.1 + .13 * Math.sin(x * 3.1 + a) + .05 * Math.sin(x * 7.3 + b), smooth = (e0, e1, v) => { const t = Math.min(1, Math.max(0, (v - e0) / (e1 - e0))); return t * t * (3 - 2 * t); };
  const rough = (x, z) => { let s = 0, f = 4.2, k = .5; for (let i = 0; i < 4; i++) { s += k * (1 - Math.abs(Math.sin(x * f + a * (i + 1) + Math.sin(z * f * .8 + b) * .9) * Math.cos(z * f * 1.15 + c * (i + 1) + Math.sin(x * f * .6) * .8)) * 1.5); f *= 1.95; k *= .48; } return s; };
  const H = (x, z) => { const r = Math.hypot(x, z) / R, p = h((x / R + 1) / 2) * .93 + .05, d = Math.abs(z - crest(x)), slope = Math.pow(Math.max(0, 1 - d / (.42 + .62 * p)), 1.12); return Math.max(0, (p * slope * (.66 + .42 * rough(x, z)) + .035 * rough(x * 1.4, z * 1.4)) * smooth(1, .8, r)); };
  const val = new Float64Array(N * N); let max = 0; for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const v = H((i / (N - 1) * 2 - 1), (j / (N - 1) * 2 - 1)); val[j * N + i] = v; if (v > max) max = v; }
  const n = Math.round(9 + 9 * top), dh = top / n, ramp = won ? [mix(L.base, L.deep, .55), mix(L.base, L.deep, .25), C(L.base), mix(L.base, L.light, .45), C(L.light)] : [mix(L.deep, L.base, .3), mix(L.deep, L.base, .75), C(L.base), C(L.glow), C(L.light), C('#ffffff')];
  const shade = (t) => { const k = Math.min(.9999, Math.max(0, t)) * (ramp.length - 1), i = Math.floor(k); return ramp[i].clone().lerp(ramp[i + 1], k - i); };
  const S = (v) => (v - .5) / (N - 1) * 2 - 1;
  contours().size([N, N]).thresholds(Array.from({ length: n }, (_, k) => .012 + (max - .012) * k / n))(val).forEach((lv, k) => {
    const sh = lv.coordinates.filter((p) => p[0].length > 7).map((p) => { const ring = (r) => r.slice(0, -1).map((q) => new THREE.Vector2(S(q[0]), -S(q[1]))), s = new THREE.Shape(ring(p[0])); p.slice(1).forEach((q) => q.length > 7 && s.holes.push(new THREE.Path(ring(q)))); return s; });
    if (!sh.length || (k === n - 1 && sh.reduce((t, q) => t + Math.abs(THREE.ShapeUtils.area(q.getPoints())), 0) < .004)) return;
    const geo = new THREE.ExtrudeGeometry(sh, { depth: dh * .98, bevelEnabled: false }); geo.rotateX(-Math.PI / 2);
    const col = shade(k / (n - 1) * (won ? 1 : .55 + .45 * Math.min(1, m.climb / 2300))), me = add(o, geo, won ? metal(col, { roughness: .4, metalness: .72 }) : enamel(col, { roughness: .55, clearcoat: .35, clearcoatRoughness: .4 })); me.position.y = k * dh;
  });
  // the route over it
  const pts = [], at = (v) => .012 + v / max * top; for (let i = 0; i <= 90; i++) { const x = (-.8 + 1.6 * i / 90) * R, z = crest(x) + .02; pts.push(new THREE.Vector3(x, at(H(x, z)) + .03, z)); }
  const soft = pts.map((p, i) => { let s = 0, w = 0; for (let k = -3; k <= 3; k++) if (pts[i + k]) { s += pts[i + k].y; w++; } return new THREE.Vector3(p.x, Math.max(s / w, p.y - .01), p.z); });
  const lime = new THREE.MeshStandardMaterial({ color: '#b6f53a', emissive: '#92d018', emissiveIntensity: .75, roughness: .4 }), line = add(o, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(soft), 220, .0115, 8), lime); line.castShadow = true;
  [soft[0], soft[90]].forEach((p) => { const s = add(o, new THREE.SphereGeometry(.03, 20, 12), lime); s.position.copy(p); });
  // the base: the name round it, and a ring under it for each edition
  const dark = metal(won ? mix(L.base, L.deep, .2) : C('#171a26'), { roughness: .32 }), hue = metal(C(L.base), { roughness: .26 }), white = metal(won ? C(L.light) : C('#ffffff'), { roughness: .3, metalness: .55 });
  const disc = (r, y0, y1, mat, e = .014) => { const q = new THREE.LatheGeometry([[0, y1], [r - e, y1], [r - e * .3, y1 - e * .3], [r, y1 - e], [r, y0 + e], [r - e * .3, y0 + e * .3], [r - e, y0], [0, y0]].reverse().map((p) => new THREE.Vector2(p[0], p[1])), 160); return add(o, q, mat); };
  disc(.93, -.27, 0, dark); disc(.925, -.01, .004, metal(won ? mix(L.base, L.deep, .35) : mix(L.deep, L.base, .3), { roughness: .5, metalness: .6 }), .002); const lip = add(o, new THREE.TorusGeometry(.928, .012, 10, 160), hue); lip.rotation.x = Math.PI / 2;
  add(o, text(m.name.toUpperCase(), { size: .13, depth: .012, bevel: .005, track: .14, ring: { r: .932, y: -.135, at: .33 }, fit: 2.25 }), white);
  add(o, text(m.climb.toLocaleString('en-US') + ' M · ' + Math.round(m.km) + ' KM', { size: .13, depth: .012, bevel: .005, track: .14, ring: { r: .932, y: -.135, at: .33 + Math.PI }, fit: 2.25 }), white); // the other side
  let y = -.27; [...m.years].reverse().forEach((yr, i) => { const tm = (m.times.find((q) => q[0] === yr) || [])[1]; const r = .965 + i * .035; disc(r, y - .115, y - .008, hue); add(o, text(tm ? yr + ' · ' + tm : String(yr), { size: .066, depth: .008, bevel: .004, track: .2, ring: { r: r + .002, y: y - .055, at: .33 } }), white); y -= .115; });
  const tall = top - y, k = Math.min(.98, 1.42 / tall); o.scale.setScalar(k); o.position.y = -(top + y) / 2 * k + .02; g.userData = { turns: true, rest: [.4, -.35] }; return g;
}
