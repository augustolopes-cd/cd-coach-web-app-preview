window.CD_OPTIONS = ['A', 'B', 'C', 'D'];
// The rider on the bike fits' and the studio setups' drawings, second round: four stick men. "Atual" is the app as it is.
//   A: today's, refined: a soft body in one tone, limbs that taper, and a thin line through them
//   B: jointed, made of parts drawn in the same line as the bike
//   C: a pictogram, thick rounded limbs in one colour
//   D: only a line, with a dot on each joint
// The joints are read from the app's rider every time it moves, so the four follow the fit and the pedals as it does.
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
  // The back is a little round: a curve from the hip to the shoulder
  function spine(P, o) { var d = sub(P.shoulder, P.hip), m = add(add(P.hip, mul(d, 0.55)), mul(left(unit(d)), o * P.k)); return 'M' + at(P.hip) + 'Q' + at(m) + ' ' + at(P.shoulder); }
  // The same curve with a body: r0 at the hip, r1 at the shoulder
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

  var LOOK = {
    // ---------- A ----------
    A: function (P) {
      var k = P.k, S = P.shoulder, H = P.hip;
      var leg = function (L) {
        return path('b', limb(H, L.knee, 74 * k, 50 * k)) + path('b', limb(L.knee, L.ankle, 48 * k, 30 * k)) + path('b', limb(foot(L, -150, 46), foot(L, 56, 32), 28 * k, 18 * k)) + path('b', limb(L.ankle, foot(L, 0, 40), 30 * k, 20 * k));
      };
      var thin = function (L) { return path('l', lines([H, L.knee, L.ankle, foot(L, 62, 30)])); };
      var body = path('b', trunk(P, 46, 76 * k, 64 * k)) + path('b', limb(S, P.elbow, 46 * k, 34 * k)) + path('b', limb(P.elbow, P.hand, 34 * k, 24 * k)) + path('b', limb(S, P.head, 34 * k, 34 * k)) + path('b', ring(P.head, 98 * k)) + leg(P.near), id = 'rd-cut' + P.id;
      // The leg on the other side shows only outside the body, so no part is darker than the rest
      return { far: '<mask id="' + id + '" maskUnits="userSpaceOnUse" x="-1400" y="-1500" width="3000" height="2200"><path fill="#fff" d="M-1400 -1500h3000v2200h-3000z"/><g class="cut">' + body + '</g></mask><g mask="url(#' + id + ')"><g class="tone">' + leg(P.far) + '</g></g>' + thin(P.far),
        near: '<g class="tone">' + body + '</g>' + path('l', spine(P, 46)) + path('l', lines([S, P.elbow, P.hand])) + thin(P.near) };
    },
    // ---------- B ----------
    B: function (P) {
      var k = P.k, S = P.shoulder, H = P.hip;
      var leg = function (L) {
        var toe = foot(L, 66, 34), heel = foot(L, -152, 44);
        return path('k', limb(heel, toe, 26 * k, 17 * k)) + path('k', limb(L.knee, L.ankle, 38 * k, 25 * k)) + path('k', limb(H, L.knee, 54 * k, 38 * k)) + path('j', ring(L.ankle, 9 * k)) + path('j', ring(L.knee, 13 * k));
      };
      var h = P.head, r = 92 * k, tilt = P.kind === 'tt' ? -4 : -10;
      // The helmet: the top of the head, down to a line that looks where the rider looks
      var cap = function () { var a = add(h, rot([r, 0], (tilt + 10) * R)), b = add(h, rot([r, 0], (tilt + 194) * R)); return 'M' + at(a) + 'A' + n(r) + ' ' + n(r) + ' 0 0 0 ' + at(b) + 'Z'; };
      return { far: leg(P.far),
        near: path('k', limb(S, add(S, mul(unit(sub(h, S)), len(sub(h, S)) - 40 * k)), 26 * k, 24 * k)) + path('k', trunk(P, 40, 58 * k, 60 * k)) + path('k', ring(h, r)) + (P.kind === 'indoor' ? '' : path('k c', cap())) +
          leg(P.near) + path('j', ring(H, 15 * k)) + path('k', limb(P.elbow, P.hand, 27 * k, 20 * k)) + path('k', limb(S, P.elbow, 36 * k, 27 * k)) + path('j', ring(S, 13 * k)) + path('j', ring(P.elbow, 10 * k)) };
    },
    // ---------- C ----------
    C: function (P) {
      var k = P.k, S = P.shoulder, H = P.hip;
      var leg = function (L) { return [lines([H, L.knee, foot(L, -112, 62), foot(L, 52, 40)]), 58]; };
      var all = function (l) { // the gap around it first, so it parts from the bike and not from itself
        return l.map(function (x) { return path('h', x[0], x[1] * k + 18); }).join('') + l.map(function (x) { return path('b', x[0], x[1] * k); }).join('');
      };
      return { far: all([leg(P.far)]), near: all([[spine(P, 56), 88], leg(P.near), [lines([S, P.elbow, P.hand]), 48]]) + path('o', ring(P.head, 84 * k)) };
    },
    // ---------- D ----------
    D: function (P) {
      var S = P.shoulder, H = P.hip, k = P.k, neck = add(P.head, mul(unit(sub(S, P.head)), 84 * k));
      var leg = function (L) { return path('l', lines([H, L.knee, L.ankle, foot(L, -160, 30), foot(L, 66, 24), L.ankle])); };
      var dot = function (p) { return '<circle class="d" cx="' + n(p[0]) + '" cy="' + n(-p[1]) + '"/>'; };
      return { far: leg(P.far), near: path('l', spine(P, 60)) + path('l', lines([S, neck])) + path('l o', ring(P.head, 84 * k)) + path('l', lines([S, P.elbow, P.hand])) + leg(P.near) + [S, P.elbow, P.hand, H, P.near.knee, P.near.ankle].map(dot).join('') };
    }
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
  // B and C: the parts of the measurement picked, seen through the body
  function hot(svg) {
    if (now() !== 'B' && now() !== 'C') return '';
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
