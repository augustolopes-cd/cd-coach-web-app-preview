window.CD_OPTIONS = ['B', 'B1', 'B2', 'B3', 'B4'];
// The rider on the bike fits' and the studio setups' drawings, third round: quieter versions of the B of the second round,
// a rider made of parts. "Atual" is the app as it is.
//   B: as it was   B1: see-through, only a light outline   B2: no outline, a soft tone   B3: slim   B4: only the leg that is measured is drawn
// The joints are read from the app's rider every time it moves, so all of them follow the fit and the pedals as it does.
(function () {
  var R = Math.PI / 180;
  function add(a, b) { return [a[0] + b[0], a[1] + b[1]]; }
  function sub(a, b) { return [a[0] - b[0], a[1] - b[1]]; }
  function mul(a, k) { return [a[0] * k, a[1] * k]; }
  function len(a) { return Math.hypot(a[0], a[1]); }
  function unit(a) { var l = len(a) || 1; return [a[0] / l, a[1] / l]; }
  function left(u) { return [-u[1], u[0]]; }
  function rot(a, t) { var c = Math.cos(t), s = Math.sin(t); return [a[0] * c - a[1] * s, a[0] * s + a[1] * c]; }
  // Two bones: the joint between a and b
  function ik(a, b, l1, l2, side) {
    var d = sub(b, a), dist = Math.min(len(d), (l1 + l2) * 0.999), u = unit(d);
    var x = (l1 * l1 - l2 * l2 + dist * dist) / (2 * dist), h = Math.sqrt(Math.max(0, l1 * l1 - x * x));
    return add(add(a, mul(u, x)), mul(left(u), h * side));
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
    P.head = add(P.shoulder, mul(kind === 'tt' ? [142, 62] : kind === 'mtb' ? [88, 130] : [122, 94], k));
    P.near = leg(a); P.far = leg(b);
    return P;
  }

  // ---------- The shapes ----------
  function n(v) { return v.toFixed(1); }
  function at(p) { return n(p[0]) + ' ' + n(-p[1]); }
  // A limb: two circles, r0 at a and r1 at b, and the lines that touch both
  function limb(a, b, r0, r1) {
    var d = sub(b, a), l = len(d), u = unit(d), f = Math.acos(Math.max(-1, Math.min(1, (r0 - r1) / l)));
    var p = rot(u, f), q = rot(u, -f);
    return 'M' + at(add(a, mul(p, r0))) + 'L' + at(add(b, mul(p, r1))) + 'A' + n(r1) + ' ' + n(r1) + ' 0 0 1 ' + at(add(b, mul(q, r1))) + 'L' + at(add(a, mul(q, r0))) + 'A' + n(r0) + ' ' + n(r0) + ' 0 1 1 ' + at(add(a, mul(p, r0))) + 'Z';
  }
  function ring(c, r) { return 'M' + n(c[0] - r) + ' ' + n(-c[1]) + 'a' + n(r) + ' ' + n(r) + ' 0 1 0 ' + n(2 * r) + ' 0a' + n(r) + ' ' + n(r) + ' 0 1 0 ' + n(-2 * r) + ' 0Z'; }
  function lines(l) { return 'M' + l.map(at).join('L'); }
  // The body: a back that is a little round, r0 at the hip, r1 at the shoulder
  function trunk(P, o, r0, r1) {
    var d = sub(P.shoulder, P.hip), m = add(add(P.hip, mul(d, 0.55)), mul(left(unit(d)), o * P.k)), a = [], b = [], N = 12, e;
    for (var i = 0; i <= N; i++) {
      var t = i / N, p = add(add(mul(P.hip, (1 - t) * (1 - t)), mul(m, 2 * t * (1 - t))), mul(P.shoulder, t * t)), u = left(unit(add(mul(sub(m, P.hip), 1 - t), mul(sub(P.shoulder, m), t)))), w = r0 + (r1 - r0) * t;
      a.push(add(p, mul(u, w))); b.unshift(add(p, mul(u, -w)));
    }
    e = function (r, p) { return 'A' + n(r) + ' ' + n(r) + ' 0 0 1 ' + at(p); };
    return lines(a) + e(r1, b[0]) + 'L' + b.slice(1).map(at).join('L') + e(r0, a[0]) + 'Z';
  }
  function path(c, d, w) { return '<path class="' + c + '" d="' + d + '"' + (w ? ' style="stroke-width:' + n(w) + 'px"' : '') + '/>'; }
  function foot(L, x, y) { return add(L.pedal, rot([x, y], L.lean)); }

  // ---------- The parts ----------
  // The jointed rider. w: how wide the parts are, hd: how big the head is. top: body, head and arm; near and far: the legs
  function parts(P, w, hd) {
    var k = P.k * w, S = P.shoulder, H = P.hip, h = P.head, r = 92 * P.k * hd;
    var leg = function (L) {
      var toe = foot(L, 66, 34), heel = foot(L, -152 + 26 * (1 - w), 44 - 6 * (1 - w));
      return path('k', limb(heel, toe, 26 * k, 17 * k)) + path('k', limb(L.knee, L.ankle, 38 * k, 25 * k)) + path('k', limb(H, L.knee, 54 * k, 38 * k)) + path('j', ring(L.ankle, 9 * k)) + path('j', ring(L.knee, 13 * k));
    };
    return {
      top: path('k', limb(S, add(S, mul(unit(sub(h, S)), len(sub(h, S)) - r * 0.57)), 26 * k, 24 * k)) + path('k', trunk(P, 40, 54 * k, 60 * k)) + path('k', ring(h, r)),
      arm: path('k', limb(P.elbow, P.hand, 27 * k, 20 * k)) + path('k', limb(S, P.elbow, 36 * k, 27 * k)) + path('j', ring(S, 13 * k)) + path('j', ring(P.elbow, 10 * k)),
      near: leg(P.near) + path('j', ring(H, 15 * k)), far: leg(P.far)
    };
  }
  // Only the lines you would see if the parts were solid, so the bike shows through them
  function outline(id, lit, over) {
    return '<mask id="' + id + '" maskUnits="userSpaceOnUse" x="-1400" y="-1500" width="3000" height="2200"><g class="lit">' + lit + '</g>' + (over ? '<g class="cut">' + over + '</g>' : '') + '</mask><path class="ink" mask="url(#' + id + ')" d="M-1400 -1500h3000v2200h-3000z"/>';
  }
  var LOOK = {
    // The one picked in the second round
    B: function (P) { var p = parts(P, 1, 1); return { far: p.far, near: p.top + p.near + p.arm }; },
    // See-through: only the outline, lighter than the bike's
    B1: function (P) { var p = parts(P, 1, 1), all = p.top + p.near + p.arm; return { far: outline('rd-f' + P.id, p.far, all), near: '<g class="tone">' + all + '</g>' + outline('rd-n' + P.id, all) }; },
    // No outline: the same parts in a soft tone, with a fine gap between them
    B2: function (P) { var p = parts(P, 1, 1); return { far: '<g class="tone">' + p.far + '</g>', near: '<g class="tone">' + p.top + p.near + p.arm + '</g>' }; },
    // Slim: half as wide, with a smaller head
    B3: function (P) { var p = parts(P, 0.5, 0.76); return { far: p.far, near: p.top + p.near + p.arm }; },
    // Only the leg that is measured is drawn. The rest is a soft tone
    B4: function (P) { var p = parts(P, 1, 1); return { far: '<g class="tone">' + p.far + '</g>', near: '<g class="tone">' + p.top + p.arm + '</g>' + p.near }; }
  };

  // ---------- On the page ----------
  var NS = 'http://www.w3.org/2000/svg', count = 0;
  function now() { return document.documentElement.dataset.option; }
  function kindOf(svg) {
    var t = svg.getAttribute('aria-label') || '';
    if (svg.closest('[data-view="studio-setup"]')) return 'indoor';
    return svg.querySelector('[data-part="pad"]') ? 'tt' : /mountain|btt|mtb|montanha/i.test(t) ? 'mtb' : /indoor/i.test(t) ? 'indoor' : 'road';
  }
  // The knee's angle, where it is measured. A studio setup is not to scale, so it has none
  function angle(P) {
    var N = P.near, u = unit(sub(P.hip, N.knee)), v = unit(sub(N.ankle, N.knee)), r = 70, a = add(N.knee, mul(u, r)), b = add(N.knee, mul(v, r)), lp = add(N.knee, mul(unit(add(u, v)), -122));
    return '<path class="rd-angle" d="' + lines([b, N.knee, a]) + 'A' + r + ' ' + r + ' 0 0 ' + (u[0] * v[1] - u[1] * v[0] > 0 ? 0 : 1) + ' ' + at(b) + 'Z"/>' +
      '<text class="bf-knee-label" x="' + n(lp[0]) + '" y="' + n(-lp[1]) + '">' + Math.round(Math.acos(u[0] * v[0] + u[1] * v[1]) / R) + '°</text>';
  }
  // The solid ones: the parts of the measurement picked, seen through the body
  function hot(svg) {
    if (!/^B[34]?$/.test(now())) return '';
    var base = svg.querySelector('.bf-bike').getCTM().inverse();
    return [].map.call(svg.querySelectorAll('.bf-bike .p.is-hot:not(.f)'), function (e) {
      var m = base.multiply(e.getCTM()), c = e.cloneNode(false);
      c.removeAttribute('style'); c.setAttribute('class', 'rd-seen');
      c.setAttribute('transform', 'matrix(' + [m.a, m.b, m.c, m.d, m.e, m.f].join(' ') + ')');
      return c.outerHTML;
    }).join('');
  }
  function draw(svg, g) {
    var q = function (c) { return svg.querySelector(c + ':not(.rd) [data-r="bones"]').getAttribute('d'); }, look = LOOK[now()];
    var near = q('.bf-rider:not(.bf-rider--far)'), far = q('.bf-rider--far');
    if (!look || !near || !far) return;
    var P = pose(near, far, kindOf(svg)), o;
    P.id = svg.rdId; o = look(P);
    g.far.innerHTML = o.far;
    g.near.innerHTML = o.near + hot(svg) + (svg.querySelector('.bf-rider:not(.rd) .bf-knee-label') ? angle(P) : '');
  }
  function start(svg) {
    if (svg.querySelector('.rd') || !svg.querySelector('.bf-dims')) return;
    svg.rdId = ++count;
    var g = {}; ['far', 'near'].forEach(function (k) { g[k] = document.createElementNS(NS, 'g'); g[k].setAttribute('class', 'bf-rider rd rd-' + k); });
    svg.insertBefore(g.far, svg.querySelector('.bf-bike')); svg.insertBefore(g.near, svg.querySelector('.bf-dims'));
    new MutationObserver(function () { draw(svg, g); }).observe(svg.querySelector('.bf-rider:not(.bf-rider--far):not(.rd) [data-r="bones"]'), { attributes: true, attributeFilter: ['d'] });
    svg.parentNode.addEventListener('click', function () { setTimeout(function () { draw(svg, g); }, 30); });
    draw(svg, g);
    window.addEventListener('cd-option', function () { if (svg.isConnected) draw(svg, g); });
  }
  function look() { document.querySelectorAll('.bf-svg').forEach(start); }
  new MutationObserver(look).observe(document.body, { childList: true, subtree: true });
  look();
})();
