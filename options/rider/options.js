window.CD_OPTIONS = ['A', 'B', 'C'];
// The rider on the bike fits' drawings, in three looks. "Atual" is the app as it is.
//   A: drawn in the same line as the bike, with a helmet, a jersey, shorts and shoes
//   B: a soft silhouette, with the bike seen through it
//   C: only the outline, with the points a bike fitter marks on the body
// The joints are read from the app's rider every time it moves, so the three follow the fit and the pedals as it does.
(function () {
  var R = Math.PI / 180;
  function add(a, b) { return [a[0] + b[0], a[1] + b[1]]; }
  function sub(a, b) { return [a[0] - b[0], a[1] - b[1]]; }
  function mul(a, k) { return [a[0] * k, a[1] * k]; }
  function len(a) { return Math.hypot(a[0], a[1]); }
  function unit(a) { var l = len(a) || 1; return [a[0] / l, a[1] / l]; }
  function left(u) { return [-u[1], u[0]]; }
  function rot(a, t) { var c = Math.cos(t), s = Math.sin(t); return [a[0] * c - a[1] * s, a[0] * s + a[1] * c]; }
  function mix(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; }
  // Two bones: the joint between a and b
  function ik(a, b, l1, l2, side) {
    var d = sub(b, a), dist = Math.min(len(d), (l1 + l2) * 0.999), u = unit(d);
    var x = (l1 * l1 - l2 * l2 + dist * dist) / (2 * dist), h = Math.sqrt(Math.max(0, l1 * l1 - x * x));
    return add(add(a, mul(u, x)), mul(left(u), h * side));
  }
  // A point beside a bone: t along it, o to its front (the back's outside, for the torso)
  function frame(a, b) { var d = sub(b, a), l = len(d), u = unit(d), n = left(u); var f = function (t, o) { return add(add(a, mul(u, l * t)), mul(n, o)); }; f.u = u; f.n = n; f.l = l; return f; }

  // A smooth line through the points; a third value makes a corner. y goes up here and down in the SVG
  function line(pts, closed) {
    var n = pts.length, out = '', N = function (v) { return v.toFixed(1); };
    var at = function (i) { return closed ? pts[(i + n) % n] : pts[i]; };
    var tan = function (i) {
      var p = at(i), a = at(i - 1), b = at(i + 1);
      if (p[2] || !a || !b) return null;
      var la = len(sub(p, a)) || 1, lb = len(sub(b, p)) || 1;
      return unit(add(mul(sub(p, a), lb / la), mul(sub(b, p), la / lb)));
    };
    for (var i = 0; i < n; i++) {
      var p = at(i);
      if (!i) out = 'M' + N(p[0]) + ' ' + N(-p[1]);
      if (i === n - 1 && !closed) break;
      var q = at(i + 1), d = len(sub(q, p)) / 3, t0 = tan(i), t1 = tan(closed ? (i + 1) % n : i + 1), dir = unit(sub(q, p));
      var c0 = add(p, mul(t0 || dir, d)), c1 = sub(q, mul(t1 || dir, d));
      out += 'C' + N(c0[0]) + ' ' + N(-c0[1]) + ' ' + N(c1[0]) + ' ' + N(-c1[1]) + ' ' + N(q[0]) + ' ' + N(-q[1]);
    }
    return out + (closed ? 'Z' : '');
  }

  // ---------- The pose ----------
  // From the app's paths: hip, shoulder, elbow, hand, and where each pedal is and how the foot leans
  function read(d) { return (d.match(/-?\d+(\.\d+)?/g) || []).map(Number).reduce(function (o, v, i) { if (i % 2) o[o.length - 1].push(-v); else o.push([v]); return o; }, []); }
  function pose(near, far, kind) {
    var a = read(near), b = read(far), P = { kind: kind };
    var femur = len(sub(a[1], a[0])), k = P.k = femur / 440;
    P.hip = add(a[0], [-6, 20]);
    P.shoulder = a[7]; P.elbow = a[9]; P.hand = a[11];
    var leg = function (q) {
      var ank = q[3], toe = q[5], v = sub(toe, ank), lean = Math.atan2(v[1], v[0]) - Math.atan2(-92, 120);
      var pedal = sub(toe, rot([62, -8], lean)), ankle = add(pedal, rot([-118, 92], lean)), hip = P.hip;
      return { lean: lean, pedal: pedal, ankle: ankle, knee: ik(hip, ankle, femur, 435 * k, 1) };
    };
    P.near = leg(a); P.far = leg(b);
    return P;
  }

  // ---------- The body ----------
  // Every shape is { c: its class, d: the closed shape, s: the lines drawn on its edge }
  function leg(P, L) {
    var k = P.k, H = P.hip, K = L.knee, A = L.ankle, T = frame(H, K), S = frame(K, A), B = frame(H, P.shoulder), out = [];
    var half = Math.acos(Math.max(-1, Math.min(1, -(T.u[0] * S.u[0] + T.u[1] * S.u[1])))) / 2;
    var w = mul(unit(add(mul(T.u, -1), S.u)), -1); // out of the knee, to the front
    var fold = 56 * k / Math.tan(half), crease = add(K, mul(w, -56 * k / Math.sin(half)));
    var back = function (t) { return Math.max(t, (fold + 34) / S.l); };
    var skinB = [c(T(0.5, -70 * k)), T(Math.min(0.72, 1 - (fold + 60) / T.l), -65 * k), T(Math.min(0.9, 1 - (fold + 26) / T.l), -58 * k), crease, S(back(0.14), -57 * k), S(back(0.14) + 0.14, -66 * k), S(0.48, -57 * k), S(0.7, -40 * k), S(0.88, -33 * k), c(S(1, -35 * k))];
    var skinF = [c(S(1, 36 * k)), S(0.86, 34 * k), S(0.6, 40 * k), S(0.34, 48 * k), S(0.16, 52 * k), add(K, mul(add(w, mul(S.u, 0.55)), 52 * k)), add(K, mul(w, 60 * k)), T(0.9, 62 * k), T(0.72, 72 * k), c(T(0.5, 80 * k))];
    out.push({ c: 'skin', d: line(skinB.concat(skinF), true), s: line(skinB) + line(skinF), edge: 1 });
    // The line of the calf, and the kneecap
    out.push({ c: 'det', d: line([add(K, mul(add(w, mul(S.u, 0.9)), 30 * k)), add(K, mul(w, 36 * k)), add(K, mul(add(w, mul(T.u, -0.9)), 30 * k))]) });
    out.push({ c: 'det', d: line([S(back(0.2) + 0.1, -26 * k), S(0.5, -22 * k), S(0.64, -25 * k)]) });
    // Sock
    var kB = [S(0.72, -41 * k), S(0.88, -36 * k), S(1.02, -38 * k)], kF = [S(1.02, 39 * k), S(0.86, 37 * k), S(0.72, 40 * k)];
    out.push({ c: 'sock', d: line(kB.map(corner01).concat(kF.map(corner01)), true), s: line(kB) + line(kF) + line([S(0.72, -41 * k), S(0.735, 0), S(0.72, 40 * k)]) });
    // Shorts, up to the jersey's hem
    var sB = [B(0.07, 106 * k), B(-0.07, 92 * k), add(H, add(mul(B.n, 46 * k), mul(B.u, -102 * k))), add(H, add(mul(B.n, -18 * k), mul(B.u, -96 * k))), T(0.24, -88 * k), T(0.45, -79 * k), T(0.66, -70 * k)];
    var sF = [T(0.66, 79 * k), T(0.45, 88 * k), T(0.24, 92 * k), mix(T(0.1, 88 * k), B(0.14, -84 * k), 0.5)];
    var hem = [T(0.66, -70 * k), T(0.685, 0), T(0.66, 79 * k)];
    out.push({ c: 'shorts', d: line(sB.slice(0, -1).concat([c(hem[0]), hem[1], c(hem[2])], sF.slice(1, -1), [c(sF[3])]), true).replace(/^M/, 'M'), s: line(sB.slice(2)) + line(sF), edge: 1, h: line(sB.slice(0, 3)) + line(hem) });
    out.push({ c: 'det', d: line([T(0.62, -72 * k), T(0.645, 0), T(0.62, 80 * k)]) });
    return out.concat(shoe(P, L));
  }
  function c(p) { return [p[0], p[1], 1]; }
  function corner01(p, i, all) { return i === 0 || i === all.length - 1 ? c(p) : p; }
  function shoe(P, L) {
    var F = function (x, y) { return add(L.pedal, rot([x, y], L.lean)); };
    var up = [[-176, 30, 1], [-186, 56], [-180, 88], [-172, 110], [-146, 106], [-116, 102], [-88, 112], [-72, 112], [-46, 92], [0, 70], [46, 56], [74, 44], [84, 30], [70, 14, 1], [-10, 10], [-60, 14], [-104, 22], [-140, 18]];
    var sole = [[-178, 32], [-176, 18], [-140, 14], [-104, 18], [-60, 10], [-10, 6], [40, 8], [76, 18], [86, 30]];
    var q = function (a) { return a.map(function (v) { var p = F(v[0], v[1]); if (v[2]) p[2] = 1; return p; }); };
    return [
      { c: 'shoe', d: line(q(up), true), s: line(q(up), true) },
      { c: 'sole', d: line(q(sole.concat([[40, 20], [-10, 18], [-60, 24], [-104, 32], [-140, 28]])), true), s: line(q(sole.concat([[40, 20], [-10, 18], [-60, 24], [-104, 32], [-140, 28]])), true) },
      { c: 'det', d: line(q([[-88, 112], [-76, 84], [-40, 62], [6, 50]])) + line(q([[-172, 74], [-140, 64], [-112, 40]])) },
      { c: 'dot', d: ring(F(-56, 74), 10) }
    ];
  }
  function ring(p, r) { return 'M' + (p[0] - r).toFixed(1) + ' ' + (-p[1]).toFixed(1) + 'a' + r + ' ' + r + ' 0 1 0 ' + 2 * r + ' 0a' + r + ' ' + r + ' 0 1 0 ' + -2 * r + ' 0Z'; }

  function torso(P) {
    var k = P.k, B = frame(P.hip, P.shoulder);
    var back = [B(0.07, 106 * k), B(0.22, 104 * k), B(0.42, 110 * k), B(0.62, 117 * k), B(0.8, 113 * k), B(0.95, 92 * k), B(1.06, 64 * k)];
    var front = [B(1.09, -36 * k), B(0.97, -66 * k), B(0.84, -100 * k), B(0.64, -112 * k), B(0.42, -102 * k), B(0.24, -90 * k), B(0.1, -82 * k)];
    return [
      { c: 'jersey', d: line([c(back[0])].concat(back.slice(1, -1), [c(back[6]), c(front[0])], front.slice(1, -1), [c(front[6])]), true), s: line(back) + line(front) + line([back[6], B(1.1, 14 * k), front[0]]) },
      { c: 'det', d: line([B(0.1, 104 * k), B(0.1, 40 * k), B(0.12, -20 * k), B(0.14, -82 * k)]) + line([B(0.36, 108 * k), B(0.35, 62 * k), B(0.33, 34 * k)]) + line([B(0.1, 34 * k), B(0.33, 34 * k)]) }
    ];
  }

  function head(P) {
    var k = P.k, S = P.shoulder, tt = P.kind === 'tt', mtb = P.kind === 'mtb', indoor = P.kind === 'indoor';
    var C = add(S, mul(tt ? [150, 86] : mtb ? [116, 146] : [136, 110], k)), a = (tt ? -5 : mtb ? -4 : -10) * R, B = frame(P.hip, S);
    var F = function (v) { var p = add(C, rot(mul(v, k), a)); if (v[2]) p[2] = 1; return p; };
    var q = function (l) { return l.map(F); };
    var out = [];
    // Neck
    var nb = [B(1.0, 78 * k), mix(B(1.06, 66 * k), F([-78, -40]), 0.5), F([-80, -20])], nf = [F([26, -84]), mix(F([10, -96]), B(1.1, -38 * k), 0.45), B(1.06, -50 * k)];
    out.neck = { c: 'skin', d: line(nb.concat(nf), true), s: (tt ? '' : line(nb)) + line(nf) };
    // Face, from the forehead to the nape
    var face = [[72, 62], [90, 40], [92, 22], [90, 12, 1], [104, -8], [112, -20], [100, -28, 1], [98, -36], [103, -44], [98, -50, 1], [101, -57], [94, -65], [93, -76], [86, -92], [66, -98], [40, -88], [14, -72], [-6, -48], [-14, -20], [-60, -30], [-92, 0], [-90, 60], [0, 100]];
    out.push({ c: 'skin', d: line(q(face), true), s: line(q(face.slice(0, 19))) });
    out.push({ c: 'det', d: line(q([[-4, 4], [-22, 14], [-30, -4], [-20, -24], [-8, -26]])) }); // ear
    if (indoor) {
      var hair = [[86, 50], [70, 92], [20, 116], [-44, 108], [-92, 66], [-104, 10], [-86, -38], [-58, -52], [-40, -24], [-34, 14], [-14, 26], [4, 10], [14, 40], [50, 62]];
      out.push({ c: 'helmet', d: line(q(hair), true), s: line(q(hair), true) });
      return out;
    }
    // Glasses
    var lens = [[98, 26], [104, 8], [92, -8], [66, -6], [50, 12], [52, 26]];
    out.push({ c: 'lens', d: line(q(lens), true), s: line(q(lens), true) });
    out.push({ c: 'det', d: line(q([[52, 20], [10, 16], [-12, 12]])) });
    if (!tt) out.push({ c: 'det', d: line(q([[-40, 10], [0, -32], [34, -88]])) + line(q([[30, 30], [4, -30]])) });
    var shell = tt ? [[108, 34, 1], [100, 72], [60, 106], [0, 118], [-70, 100], [-150, 50], [-212, -6, 1], [-150, -18], [-100, -34], [-60, -44], [-32, -36], [-18, 0], [10, 24], [50, 30]]
      : mtb ? [[106, 34, 1], [100, 70], [66, 108], [6, 124], [-58, 114], [-108, 76], [-122, 24], [-104, -24], [-78, -34], [-56, -6], [-20, 20], [30, 30], [70, 34]]
      : [[110, 34, 1], [100, 72], [60, 108], [0, 122], [-62, 112], [-112, 76], [-128, 30], [-108, -10], [-88, -16], [-58, 6], [-20, 20], [30, 28], [72, 32]];
    out.push({ c: 'helmet', d: line(q(shell), true), s: line(q(shell), true) });
    if (tt) out.push({ c: 'det', d: line(q([[84, 34], [64, 62], [10, 78], [-60, 62], [-196, -4]])) });
    else out.push({ c: 'det', d: line(q([[92, 54], [40, 72], [-20, 74], [-118, 44]])) + line(q([[70, 84], [20, 98], [-40, 96], [-104, 70]])) + line(q([[40, 50], [10, 58], [-20, 54], [10, 44]]), true) + line(q([[-44, 52], [-70, 46], [-94, 30], [-66, 34]]), true) });
    if (mtb) { var peak = [[88, 74, 1], [150, 56], [158, 46, 1], [106, 44], [84, 48]]; out.push({ c: 'helmet', d: line(q(peak), true), s: line(q(peak), true) }); }
    return out;
  }

  function arm(P) {
    var k = P.k, S = P.shoulder, E = P.elbow, h = P.hand, dir = unit(sub(h, E)), W = sub(h, mul(dir, 74 * k)), U = frame(S, E), F = frame(E, W), B = frame(P.hip, S), out = [];
    var half = Math.acos(Math.max(-1, Math.min(1, -(U.u[0] * F.u[0] + U.u[1] * F.u[1])))) / 2, w = unit(add(mul(U.u, 1), mul(F.u, -1))); // out of the elbow
    var fold = 40 * k / Math.tan(half), crease = add(E, mul(w, -40 * k / Math.sin(half)));
    var aB = [c(U(0.5, -46 * k)), U(0.72, -44 * k), U(0.9, -42 * k), add(E, mul(w, 42 * k)), F(0.14, -43 * k), F(0.4, -41 * k), F(0.75, -29 * k), c(F(0.96, -25 * k))];
    var aF = [c(F(0.96, 26 * k)), F(0.75, 30 * k), F(Math.max(0.4, (fold + 50) / F.l), 41 * k), F(Math.max(0.16, (fold + 18) / F.l), 42 * k), crease, U(Math.min(0.82, 1 - (fold + 18) / U.l), 42 * k), U(0.62, 47 * k), c(U(0.5, 49 * k))];
    out.push({ c: 'skin', d: line(aB.concat(aF), true), s: line(aB) + line(aF), edge: 1 });
    out.push({ c: 'det', d: line([F(0.12, 4 * k), F(0.34, 10 * k), F(0.6, 6 * k)]) });
    var sB = [U(0.06, -66 * k), U(0.3, -58 * k), U(0.58, -52 * k)], sF = [U(0.58, 55 * k), U(0.3, 60 * k), U(0.06, 62 * k)], hem = [U(0.58, -52 * k), U(0.61, 0), U(0.58, 55 * k)];
    out.push({ c: 'sleeve', d: line([c(sB[0]), sB[1], c(hem[0]), hem[1], c(hem[2]), sF[1], sF[2], U(-0.07, 55 * k), U(-0.17, 34 * k), U(-0.22, 0), U(-0.14, -46 * k)], true), s: line(sB.slice(1)) + line(sF.concat([U(-0.07, 55 * k)].concat(P.kind === 'tt' ? [] : [U(-0.17, 34 * k)]))), edge: 1, h: line(hem) });
    out.push({ c: 'det', d: line([U(0.54, -53 * k), U(0.57, 0), U(0.54, 56 * k)]) + line([U(0.3, -58 * k), U(0.1, -66 * k), U(-0.06, -58 * k), B(1.02, 60 * k)]) });
    return out.concat(hand(P, W, dir, F));
  }
  function hand(P, W, dir, F) {
    var k = P.k, h = P.hand, out = [], q = function (l, a) { return l.map(function (v) { var p = add(h, rot(mul(v, k), a)); if (v[2]) p[2] = 1; return p; }); };
    var t = F(0.93, 28 * k), b = F(0.93, -27 * k), sh, lines;
    if (P.kind === 'tt') {
      var a = Math.atan2(dir[1], dir[0]);
      sh = q([[-40, 30], [-8, 36], [22, 30], [36, 10], [32, -18], [8, -30], [-20, -28], [-44, -26]], a); lines = [[[-2, 34], [6, 4], [0, -26]], [[16, 31], [22, 4], [16, -24]]].map(function (l) { return q(l, a); });
    } else if (P.kind === 'mtb') {
      sh = q([[-8, 52], [14, 34], [28, 16], [34, -4], [26, -24], [0, -34], [-24, -26], [-46, 0]], 0); lines = [[[4, 32], [14, 4], [8, -28]], [[-12, 32], [-2, 2], [-8, -30]]].map(function (l) { return q(l, 0); });
    } else {
      sh = q([[-24, 46], [2, 32], [24, 18], [38, -2], [44, -26], [38, -48], [22, -52], [8, -38], [-6, -20], [-38, -10]], 0); lines = [[[8, 20], [20, -14], [16, -42]], [[24, 12], [32, -18], [28, -50]]].map(function (l) { return q(l, 0); });
    }
    out.push({ c: 'glove', d: line([c(b), c(t)].concat(sh), true), s: line([c(b), c(t)].concat(sh), true) });
    out.push({ c: 'det', d: lines.map(function (l) { return line(l); }).join('') });
    return out;
  }

  // ---------- On the page ----------
  var NS = 'http://www.w3.org/2000/svg', count = 0;
  function html(shapes) {
    return shapes.map(function (s) { return '<path class="rd-' + s.c + (s.s ? ' rd-fill' : '') + '" d="' + s.d + '"/>' + (s.s ? '<path class="rd-line' + (s.edge ? ' rd-edge' : '') + '" d="' + s.s + '"/>' : '') + (s.h ? '<path class="rd-line" d="' + s.h + '"/>' : ''); }).join('');
  }
  function kindOf(svg) {
    var t = svg.getAttribute('aria-label') || '';
    if (svg.closest('[data-view="studio-setup"]')) return 'indoor';
    return svg.querySelector('[data-part="pad"]') ? 'tt' : /mountain|btt|mtb|montanha/i.test(t) ? 'mtb' : /indoor/i.test(t) ? 'indoor' : 'road';
  }
  function marker(p, c) { return '<circle class="rd-point' + (c || '') + '" cx="' + p[0].toFixed(1) + '" cy="' + (-p[1]).toFixed(1) + '"/>'; }
  function bones(l) { return 'M' + l.map(function (p) { return p[0].toFixed(1) + ' ' + (-p[1]).toFixed(1); }).join('L'); }
  function draw(svg, g) {
    var near = svg.querySelector('.bf-rider:not(.bf-rider--far):not(.rd) [data-r="bones"]'), far = svg.querySelector('.bf-rider--far:not(.rd) [data-r="bones"]');
    var dn = near.getAttribute('d'), df = far.getAttribute('d');
    if (!dn || !df) return;
    var P = pose(dn, df, kindOf(svg)), N = P.near, L = P.far, H = P.hip;
    var toe = function (l) { return add(l.pedal, rot([10, 40], l.lean)); }, heel = function (l) { return add(l.pedal, rot([-168, 58], l.lean)); };
    var u = unit(sub(H, N.knee)), v = unit(sub(N.ankle, N.knee)), r = 64, a = add(N.knee, mul(u, r)), b = add(N.knee, mul(v, r)), m = unit(add(u, v)), lp = add(N.knee, mul(m, -128));
    var ang = Math.acos(u[0] * v[0] + u[1] * v[1]) / R, hd = head(P), body = html([hd.neck].concat(torso(P), hd, leg(P, N), arm(P))), farBody = html(leg(P, L));
    g.far.innerHTML = cut('far' + svg.rdId, farBody) + cut('near' + svg.rdId, body) + '<g class="rd-behind" mask="url(#rd-cut-near' + svg.rdId + ')"><g class="rd-body" mask="url(#rd-cut-far' + svg.rdId + ')">' + farBody + '</g></g>';
    g.near.innerHTML = '<g class="rd-body" mask="url(#rd-cut-near' + svg.rdId + ')">' + body + '</g><g class="rd-hot">' + hot(svg) + '</g>' +
      '<g class="rd-marks"><path class="rd-bone" d="' + bones([P.hand, P.elbow, P.shoulder, H, N.knee, N.ankle]) + bones([heel(N), N.ankle, toe(N), heel(N)]) + '"/>' +
      [P.hand, P.elbow, P.shoulder, H, N.knee, N.ankle, heel(N), toe(N)].map(function (p) { return marker(p); }).join('') + '</g>' +
      (!svg.querySelector('.bf-rider:not(.rd) .bf-knee-label') ? '' : // a studio setup is not to scale, so it has no angle
      '<path class="rd-angle" d="' + bones([b, N.knee, a]) + 'A' + r + ' ' + r + ' 0 0 ' + (u[0] * v[1] - u[1] * v[0] > 0 ? 0 : 1) + ' ' + b[0].toFixed(1) + ' ' + (-b[1]).toFixed(1) + 'Z"/>' +
      '<text class="bf-knee-label" x="' + lp[0].toFixed(1) + '" y="' + (-lp[1]).toFixed(1) + '">' + Math.round(ang) + '°</text>');
  }
  // B and C: a mask that leaves only what is outside the body. The leg on the other side doesn't show through, and the lines of C make one outline
  function cut(k, shapes) { return document.documentElement.dataset.option === 'A' ? '' : '<mask id="rd-cut-' + k + '" maskUnits="userSpaceOnUse" x="-1400" y="-1500" width="3000" height="2200"><rect x="-1400" y="-1500" width="3000" height="2200" fill="#fff"/><g class="rd-black">' + shapes + '</g></mask>'; }
  // A: the parts of the measurement picked, seen through the body
  function hot(svg) {
    if (document.documentElement.dataset.option !== 'A') return '';
    var base = svg.querySelector('.bf-bike').getCTM().inverse();
    return [].map.call(svg.querySelectorAll('.bf-bike .p.is-hot:not(.f)'), function (e) {
      var m = base.multiply(e.getCTM()), c = e.cloneNode(false);
      c.removeAttribute('style'); c.setAttribute('class', 'rd-seen');
      c.setAttribute('transform', 'matrix(' + [m.a, m.b, m.c, m.d, m.e, m.f].join(' ') + ')');
      return c.outerHTML;
    }).join('');
  }
  // The head is higher than the app's circle: a little more room over it
  function room(svg) {
    var vb = svg.getAttribute('viewBox'); if (!vb || vb === svg.rdBox) return;
    var on = svg.parentNode.classList.contains('is-rider') && document.documentElement.dataset.option !== 'Atual', b = vb.split(/[ ,]+/).map(Number);
    if (!on) return;
    var w = b[2] * 60 / b[3]; svg.rdBox = [b[0] - w / 2, b[1] - 50, b[2] + w, b[3] + 60].map(function (v) { return v.toFixed(1); }).join(' ');
    svg.setAttribute('viewBox', svg.rdBox);
  }
  function start(svg) {
    if (svg.querySelector('.rd') || !svg.querySelector('.bf-dims')) return;
    svg.rdId = ++count;
    var g = {}; ['far', 'near'].forEach(function (k) { g[k] = document.createElementNS(NS, 'g'); g[k].setAttribute('class', 'bf-rider rd rd-' + k); });
    svg.insertBefore(g.far, svg.querySelector('.bf-bike')); svg.insertBefore(g.near, svg.querySelector('.bf-dims'));
    var watch = new MutationObserver(function () { if (document.documentElement.dataset.option !== 'Atual') draw(svg, g); });
    watch.observe(svg.querySelector('.bf-rider:not(.bf-rider--far):not(.rd) [data-r="bones"]'), { attributes: true, attributeFilter: ['d'] });
    new MutationObserver(function () { room(svg); }).observe(svg, { attributes: true, attributeFilter: ['viewBox'] });
    svg.parentNode.addEventListener('click', function () { setTimeout(function () { draw(svg, g); }, 30); });
    room(svg);
    draw(svg, g);
    window.addEventListener('cd-option', function () { if (svg.isConnected) draw(svg, g); });
  }
  function look() { document.querySelectorAll('.bf-svg').forEach(start); }
  new MutationObserver(look).observe(document.body, { childList: true, subtree: true });
  look();
})();
