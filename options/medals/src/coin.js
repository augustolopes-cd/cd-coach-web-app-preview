// A: a struck medal. Heavy metal, a deep dish with the climbs in layers of enamel, one behind the other, and the number over them
import { THREE, C, mix, metal, enamel, LOOK, seed, climbs, text, add, under, slab, wire, band, lathed, flatUV, mergeGeometries } from './kit.js';
export default function (m) {
  const L = LOOK[m.metal || m.kind], g = new THREE.Group(), rnd = seed(m.name), h = climbs(m.climbs), R = .725, won = !!L.won;
  const body = metal(C(L.base), { roughness: .3 }), shine = metal(mix(L.base, won ? L.light : '#ffffff', won ? .55 : .74), { roughness: .2, metalness: .82 });
  // the body: a round edge, the ring for the words, a bead and the wall down to the dish
  const T = .13;
  add(g, band([[R, -.08], [R, T - .055], [R + .006, T - .012], [R + .02, T], [R + .036, T], [R + .05, T - .012], [R + .056, T - .03], [.925, T - .03], [.932, T - .012], [.945, T], [.965, T], [.988, T - .014], [1, T - .045], [1, -T + .045], [.988, -T + .014], [.965, -T], [.945, -T], [.932, -T + .012], [.925, -T + .03], [0, -T + .03]]), body);
  add(g, new THREE.RingGeometry(R + .052, .928, 128), enamel(mix(L.deep, L.base, won ? .1 : .18), { roughness: .35 }), T - .029, { cast: false });
  const grip = new THREE.InstancedMesh(new THREE.CapsuleGeometry(.013, .15, 3, 6), body, 120), mt = new THREE.Matrix4(); // the milled edge
  for (let i = 0; i < 120; i++) { const a = i / 120 * Math.PI * 2; mt.makeRotationX(Math.PI / 2); mt.setPosition(Math.cos(a) * .999, Math.sin(a) * .999, 0); grip.setMatrixAt(i, mt); } g.add(grip);
  add(g, text(m.name.toUpperCase(), { size: .098, depth: .016, bevel: .007, track: .2, arc: { r: .851, side: 1 }, fit: 3.5 }), shine, T - .024);
  add(g, text(m.years.join(' · '), { size: .088, depth: .016, bevel: .007, track: .2, arc: { r: .851, side: -1 }, fit: 2 }), shine, T - .024);
  // the sky: from deep at the top to a glow behind the climbs
  const cv = document.createElement('canvas'); cv.width = 4; cv.height = 256; const x = cv.getContext('2d'), gr = x.createLinearGradient(0, 0, 0, 256);
  gr.addColorStop(0, L.deep); gr.addColorStop(.42, '#' + mix(L.deep, L.base, .55).getHexString()); gr.addColorStop(.72, L.glow); gr.addColorStop(1, L.glow); x.fillStyle = gr; x.fillRect(0, 0, 4, 256);
  const sky = new THREE.CanvasTexture(cv); sky.colorSpace = THREE.SRGBColorSpace;
  add(g, new THREE.CircleGeometry(R, 96), enamel('#ffffff', { map: sky, roughness: .5, clearcoatRoughness: .2 }), -.055, { cast: false });
  // the sun, low behind the climbs, on the side where they are lower
  const lowLeft = h(.22) < h(.78), sx = lowLeft ? -.34 : .34; const sun = new THREE.Group(); g.add(sun);
  add(sun, slab(new THREE.Shape().absarc(sx, -.02, .15, 0, Math.PI * 2), .014, .006), shine, -.052);
  // the climbs: the race's own at the back, against the sky, and three hills in front of it
  const amp = .62 * (.72 + .28 * Math.min(1, m.climb / 2700)), own = (px) => -.36 + amp * h((px / R + 1) / 2), ph = rnd() * 9;
  const hill = (k) => (px) => -.36 - k * .15 + (amp * (.34 - k * .07)) * (h((px / R + 1) / 2 + (k % 2 ? .12 : -.1)) * .7 + .5 + Math.sin(px * (5 + k * 1.7) + ph + k * 2) * .3);
  const lines = [own, hill(0), hill(1), hill(2)], cols = [mix(L.base, L.glow, .35), C(L.base), mix(L.base, L.deep, .5), mix(L.base, L.deep, .86)];
  lines.forEach((line, i) => {
    const u = under(line, R - .002), z = -.04 + i * .036; add(g, slab(u.shape, .02, .004, 1), enamel(cols[i]), z);
    add(g, wire(u.crest, i ? .005 : .0085, 0), shine, z + .024);
  });
  // the road that goes up them
  const mid = (y) => { const t = (y + .7) / 1.1; return .02 + (.26 * Math.pow(1 - t, .8)) * Math.sin(t * 13 + 1.2) * (lowLeft ? 1 : -1) * Math.min(1, t * 3 + .25); }, wide = (y) => .012 + .055 * Math.pow(Math.max(0, 1 - (y + .7) / .95), 1.6);
  for (let i = 3; i > 0; i--) { const lo = i === 3 ? -.69 : null, L1 = [], L2 = []; for (let y = lo === null ? -.69 : lo; y < .4; y += .008) { const cx = mid(y), w = wide(y); if (y > lines[i](cx) - .004) break; if (i < 3 && y < lines[i + 1](cx) - .06) continue; if (Math.hypot(cx, y) > R - w - .01) continue; L1.push(new THREE.Vector2(cx - w, y)); L2.unshift(new THREE.Vector2(cx + w, y)); }
    if (L1.length > 2) add(g, new THREE.ShapeGeometry(new THREE.Shape(L1.concat(L2))), enamel('#ffffff', { roughness: .5 }), -.04 + i * .036 + .0255, { cast: false }); }
  // how far
  add(g, text(String(Math.round(m.km)), { size: .25, depth: .05, bevel: .011, track: .05 }), shine, .03).position.set(-.075, .42, .03);
  const wd = text(String(Math.round(m.km)), { size: .25, depth: .05, bevel: .011, track: .05 }); wd.computeBoundingBox();
  add(g, text('KM', { size: .075, depth: .03, bevel: .006, track: .16 }), shine, .03).position.set(wd.boundingBox.max.x - .075 + .125, .3325, .03);
  // the back: every edition and its time
  const back = new THREE.Group(); back.rotation.y = Math.PI; g.add(back);
  add(back, flatUV(new THREE.CircleGeometry(.925, 96)), metal(mix(L.base, L.deep, .35), { roughness: .42, anisotropy: .8, anisotropyMap: lathed() }), T - .029);
  const rows = m.times.slice(-3), H = rows.length > 2 ? .29 : .34; rows.forEach((r, i) => { const y = (rows.length - 1) * H / 2 - i * H + .04; add(back, text(r[1], { size: rows.length > 1 ? .145 : .24, depth: .016, bevel: .007 }), shine, T - .026).position.y = y; add(back, text(String(r[0]), { size: .055, depth: .012, bevel: .004, track: .25 }), shine, T - .026).position.y = y - (rows.length > 1 ? .135 : .19); });
  add(back, text(m.name.toUpperCase(), { size: .062, depth: .012, bevel: .005, track: .25, arc: { r: .82, side: 1 }, fit: 4 }), shine, T - .03);
  add(back, text(m.climb.toLocaleString('en-US') + ' M · ' + Math.round(m.km) + ' KM', { size: .062, depth: .012, bevel: .005, track: .25, arc: { r: .82, side: -1 }, fit: 4 }), shine, T - .03);
  g.userData = { flips: true, rest: [.1, -.32] }; return g;
}
