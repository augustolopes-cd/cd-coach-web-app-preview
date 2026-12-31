// The medal: heavy metal with a milled edge, a deep dish with the race's climbs in layers of enamel, and the times on the back.
// Its radius is 1 and it looks at +z. m: as cdMedal's (assets/racing.js), and up: the climbing as it is written
import { THREE, C, mix, metal, enamel, LOOK, seed, climbs, text, add, under, slab, wire, band, lathed } from './kit.js';

const DISH = .725, THICK = .13; // the dish's radius; from the middle of the medal to its face

export default function coin(m) {
  const look = LOOK[m.metal || m.kind], medal = new THREE.Group();
  const body = metal(C(look.base), { roughness: .3 }), shine = metal(mix(look.base, look.won ? look.light : '#ffffff', look.won ? .55 : .74), { roughness: .2, metalness: .82 });
  const words = (group, str, size, r, side, fit, z, solid) => add(group, text(str, { size, arc: { r, side }, fit, ...solid }), shine, z);

  // ---------- The body: the wall of the dish, its bead, the ring for the words, the outer edge and the back ----------
  const T = THICK, R = DISH;
  add(medal, band([[R, -.08], [R, T - .055], [R + .006, T - .012], [R + .02, T], [R + .036, T], [R + .05, T - .012], [R + .056, T - .03], [.925, T - .03], [.932, T - .012], [.945, T], [.965, T], [.988, T - .014],
    [1, T - .045], [1, -T + .045], [.988, -T + .014], [.965, -T], [.945, -T], [.932, -T + .012], [.925, -T + .03], [0, -T + .03]]), body);
  add(medal, new THREE.RingGeometry(R + .052, .928, 128), enamel(mix(look.deep, look.base, look.won ? .1 : .18), { roughness: .35 }), T - .029, false);
  const milled = new THREE.InstancedMesh(new THREE.CapsuleGeometry(.013, .15, 3, 6), body, 120), at = new THREE.Matrix4();
  for (let i = 0; i < 120; i++) { const a = i / 60 * Math.PI; at.makeRotationX(Math.PI / 2); at.setPosition(Math.cos(a) * .999, Math.sin(a) * .999, 0); milled.setMatrixAt(i, at); }
  medal.add(milled);
  words(medal, m.name.toUpperCase(), .098, .851, 1, 3.5, T - .024, { track: .2 });
  words(medal, m.years.join(' · '), .088, .851, -1, 2, T - .024, { track: .2 });

  // ---------- The sky, from dark at the top to a glow behind the climbs, and the sun, low on the side where they are lower ----------
  const canvas = document.createElement('canvas'); canvas.width = 4; canvas.height = 256;
  const ctx = canvas.getContext('2d'), fade = ctx.createLinearGradient(0, 0, 0, 256);
  [[0, look.deep], [.42, '#' + mix(look.deep, look.base, .55).getHexString()], [.72, look.glow], [1, look.glow]].forEach(([stop, color]) => fade.addColorStop(stop, color));
  ctx.fillStyle = fade; ctx.fillRect(0, 0, 4, 256);
  const sky = new THREE.CanvasTexture(canvas); sky.colorSpace = THREE.SRGBColorSpace;
  add(medal, new THREE.CircleGeometry(R, 96), enamel('#ffffff', { map: sky, roughness: .5, clearcoatRoughness: .2 }), -.055, false);
  const high = climbs(m.climbs), left = high(.22) < high(.78);
  add(medal, slab(new THREE.Shape().absarc(left ? -.34 : .34, -.02, .15, 0, Math.PI * 2), .014, .006), shine, -.052);

  // ---------- The climbs: the race's own at the back, against the sky, and three hills in front ----------
  const tall = .62 * (.72 + .28 * Math.min(1, m.climb / 2700)), shift = seed(m.name)() * 9, across = (x) => (x / R + 1) / 2;
  const hill = (k) => (x) => -.36 - k * .15 + tall * (.34 - k * .07) * (high(across(x) + (k % 2 ? .12 : -.1)) * .7 + .5 + Math.sin(x * (5 + k * 1.7) + shift + k * 2) * .3);
  const lines = [(x) => -.36 + tall * high(across(x)), hill(0), hill(1), hill(2)], level = (i) => -.04 + i * .036;
  const colors = [mix(look.base, look.glow, .35), C(look.base), mix(look.base, look.deep, .5), mix(look.base, look.deep, .86)];
  lines.forEach((line, i) => {
    const land = under(line, R - .002);
    add(medal, slab(land.shape, .02, .004, 1), enamel(colors[i]), level(i));
    add(medal, wire(land.crest, i ? .005 : .0085), shine, level(i) + .024);
  });

  // ---------- The road that goes up them, wide at your feet and narrow far away: a piece on each hill ----------
  const middle = (y) => { const t = (y + .7) / 1.1; return .02 + .26 * Math.pow(1 - t, .8) * Math.sin(t * 13 + 1.2) * (left ? 1 : -1) * Math.min(1, t * 3 + .25); };
  const wide = (y) => .012 + .055 * Math.pow(Math.max(0, 1 - (y + .7) / .95), 1.6);
  for (let i = 3; i > 0; i--) {
    const one = [], other = [];
    for (let y = -.69; y < .4; y += .008) {
      const x = middle(y), w = wide(y);
      if (y > lines[i](x) - .004) break; // over its crest
      if ((i < 3 && y < lines[i + 1](x) - .06) || Math.hypot(x, y) > R - w - .01) continue; // behind the hill in front, or out of the dish
      one.push(new THREE.Vector2(x - w, y)); other.unshift(new THREE.Vector2(x + w, y));
    }
    if (one.length > 2) add(medal, new THREE.ShapeGeometry(new THREE.Shape(one.concat(other))), enamel('#ffffff', { roughness: .5 }), level(i) + .0255, false);
  }

  // ---------- How far ----------
  const km = text(String(Math.round(m.km)), { size: .25, depth: .05, bevel: .011, track: .05 }); km.computeBoundingBox();
  add(medal, km, shine).position.set(-.075, .42, .03);
  add(medal, text('KM', { size: .075, depth: .03, bevel: .006, track: .16 }), shine).position.set(km.boundingBox.max.x + .05, .3325, .03);

  // ---------- The back: the time of each of the last three editions, the name, the climbing and how far ----------
  const back = new THREE.Group(); back.rotation.y = Math.PI; medal.add(back);
  add(back, new THREE.CircleGeometry(.925, 96), metal(mix(look.base, look.deep, .35), { roughness: .42, anisotropy: .8, anisotropyMap: lathed() }), T - .029);
  const rows = (m.times || []).slice(0, 3), several = rows.length > 1, gap = rows.length > 2 ? .29 : .34, small = { depth: .012, bevel: .005, track: .25 };
  rows.forEach(([year, time], i) => {
    const y = (rows.length - 1) * gap / 2 - i * gap + .04;
    add(back, text(time, { size: several ? .145 : .24 }), shine, T - .026).position.y = y;
    add(back, text(year, { size: .055, depth: .012, bevel: .004, track: .25 }), shine, T - .026).position.y = y - (several ? .135 : .19);
  });
  words(back, m.name.toUpperCase(), .062, .82, 1, 4, T - .03, small);
  words(back, m.up + ' M · ' + Math.round(m.km) + ' KM', .062, .82, -1, 4, T - .03, small);
  return medal;
}
