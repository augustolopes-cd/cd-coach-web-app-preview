// C: a chainring. A tooth for every four kilometres, cut through so the climbs stand against what is behind, and another ring for each edition
import { THREE, C, mix, metal, enamel, LOOK, seed, climbs, text, add, under, slab, wire, lathed, flatUV } from './kit.js';
function toothed(n, root, h) { const p = [], S = 14; for (let i = 0; i < n * S; i++) { const f = (i % S) / S, d = Math.abs(2 * f - 1), y = Math.min(.82, Math.pow(d, 1.7) * 1.05), a = i / (n * S) * Math.PI * 2 + Math.PI / 2; p.push(new THREE.Vector2(Math.cos(a) * (root + h * y), Math.sin(a) * (root + h * y))); } return new THREE.Shape(p); }
export default function (m) {
  const L = LOOK[m.metal || m.kind], g = new THREE.Group(), rnd = seed(m.name), h = climbs(m.climbs), won = !!L.won, R = .665, k = Math.min(3, m.years.length);
  const cnc = (c, o) => metal(c, Object.assign({ roughness: .36, anisotropy: .92, anisotropyMap: lathed() }, o)), base = cnc(C(L.base)), shine = metal(mix(L.base, '#ffffff', won ? .55 : .8), { roughness: .2, metalness: .8 }), dark = cnc(mix(L.base, L.deep, .7));
  const white = enamel(won ? L.light : '#ffffff', { roughness: .4 });
  const teeth = Math.max(18, Math.round(m.km / 4));
  for (let i = 0; i < k; i++) { // the first is in front; the others are larger, behind it
    const back = i / Math.max(1, k - 1), root = .915 - (k - 1 - i) * .055 - (k > 1 ? 0 : 0), s = toothed(teeth + i * 2, root, .3 / Math.sqrt(teeth) * 1.35); s.holes.push(new THREE.Path().absarc(0, 0, i ? R + .03 : R, 0, Math.PI * 2, true));
    add(g, flatUV(slab(s, .05, .012, 3)), i ? cnc(mix(L.base, i % 2 ? '#0c0d14' : L.light, i % 2 ? .72 : .5)) : base, .03 - i * .085);
  }
  const front = .092, edge = .915 - (k - 1) * .055; // the front ring's face, and its teeth's root
  const mid = (R + edge) / 2 + .002, size = Math.min(.098, (edge - R) * .5);
  // two fine grooves, and the words between them
  [R + .022, edge - .02].forEach((r) => add(g, new THREE.TorusGeometry(r, .006, 8, 160), shine, front));
  add(g, text(m.name.toUpperCase(), { size, depth: .014, bevel: .006, track: .18, arc: { r: mid, side: 1 }, fit: 3.7 }), white, front - .002);
  add(g, text(m.years.join(' · '), { size: size * .92, depth: .014, bevel: .006, track: .18, arc: { r: mid, side: -1 }, fit: 2 }), white, front - .002);
  // the climbs, cut in three plates one behind the other, with the light through them
  const amp = .84 * (.7 + .3 * Math.min(1, m.climb / 2700)), P = R + .012, own = (x) => -.3 + amp * h((x / R + 1) / 2), ph = rnd() * 9, lines = [own, (x) => -.27 + amp * .3 * h((x / R + 1) / 2 + .1) + .05 * Math.sin(x * 6 + ph), (x) => -.19 + amp * .07 * h(1 - (x / R + 1) / 2) + .025 * Math.sin(x * 8 + ph * 2)];
  lines.forEach((l, i) => { const u = under(l, P); add(g, flatUV(slab(u.shape, .022, .006, 2)), [dark, cnc(mix(L.base, L.deep, .32)), cnc(C(L.base))][i], -.02 + i * .042); add(g, wire(u.crest, i ? .005 : .008), shine, .004 + i * .042); });
  // the number on the hill in front, and on the back every edition's time
  const face = -.02 + 2 * .042 + .026;
  add(g, text(String(Math.round(m.km)), { size: .235, depth: .03, bevel: .01, track: .05 }), white, face).position.y = -.33;
  add(g, text('KM', { size: .062, depth: .016, bevel: .006, track: .28 }), white, face).position.y = -.53;
  const back = new THREE.Group(); back.rotation.y = Math.PI; g.add(back);
  m.times.slice(0, 3).forEach((r, i, all) => { const y = -.3 - (i - (all.length - 1) / 2) * .13; add(back, text(all.length > 1 ? r[0] + '  ' + r[1] : r[1], { size: all.length > 1 ? .075 : .13, depth: .014, bevel: .005, track: .08 }), white, .018).position.y = y; });
  g.userData = { flips: true, rest: [.12, -.36] }; return g;
}
