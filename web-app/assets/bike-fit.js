// Bike fit: a bike drawn from real geometry, with every fit measurement on it.
// - One page for every fit: road, aero road, gravel, mountain (MTB) and time trial (TT) bikes. Each kind is its own drawing (bike-drawings.js),
//   and each fit moves its parts to its own measurements
// - Indoor bikes (Wahoo KICKR BIKE, Wattbike Atom, Zwift Ride): the drawings of the studio setups, with the saddle and the handlebar where the fit
//   puts them, and each setting also on the bike's own scale ("Setting on the bike")
// - The bike draws itself in when it first comes into view
// - Picking a measurement (diagram, list, arrows, swipe on phones) highlights it and moves the camera to it
// - "Show rider" puts a rider on the bike and pedals: made of parts, in a light outline the bike shows through, with the knee angle worked out live
// - Fits on the same bike: a new fit on a bike that already has one takes its place, and the earlier ones are kept in its
//   history. Each can be compared with it: its position dashed on the drawing, and what changed beside every measurement
// - More (⋯, next to the title): Delete this bike fit asks first (delete.js), then goes back to Bike fit, where it is gone
// - The page of a studio setup (studio-setup.js) is this one too: the same drawing, rider, markers, cards and list, with the settings in
//   place of the measurements
// view: the page. pre: what its ids start with. Returns { render: a fit by its id, show: a setup }
window.cdBikePage = function (view, pre) {

  var R = Math.PI / 180;
  var NS = 'http://www.w3.org/2000/svg';
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  var phone = window.matchMedia('(max-width: 639px)');

  // Rider segment lengths (mm) for 173 cm
  var BODY = (window.CD_P && window.CD_P.body) || { femur: 440, tibia: 435, torso: 540, upperArm: 300, forearm: 340, head: 92 };

  // ---------- Fits ----------
  // Geometry in mm and degrees. The measurements on the page are read off this geometry, so they always match the drawing.
  // art: which drawing (bike-drawings.js)
  var FITS = {
    road: {
      art: 'road', kind: 'Road bike', bike: 'Scott Addict RC 20', size: 'Bike size 49', location: 'iBike Studio', city: 'Amarante, Portugal',
      date: '14 Jun 2025', ago: 'a year ago', doc: 'Bike-Fit-Augusto-14-06-2025.pdf', uploaded: 'Uploaded a year ago',
      G: { cockpit: 'drop', stack: 512, reach: 375, hta: 72, sta: 74, ht: 120, st: 485, cs: 408, bbDrop: 72, fc: 575, wheel: 340,
        saddleH: 720, saddleFwd: 138, saddleBack: 130, tilt: -1.0, stem: 110, stemAngle: -17, spacers: 20, headset: 8, stemClamp: 40, crank: 170 }
    },
    aero: {
      art: 'aero', kind: 'Aero road bike', bike: 'Scott Foil RC', size: 'Bike size 49', location: 'Cycling District Studio', city: 'Porto, Portugal',
      date: '22 Aug 2026', ago: '3 months ago', doc: 'Bike-Fit-Augusto-22-08-2026.pdf', uploaded: 'Uploaded 3 months ago',
      // An aero frame: lower at the front than the other road bike, with the saddle a little higher and further forward
      G: { cockpit: 'drop', stack: 505, reach: 382, hta: 72, sta: 74.5, ht: 115, st: 495, cs: 410, bbDrop: 70, fc: 580, wheel: 340,
        saddleH: 723, saddleFwd: 138, saddleBack: 130, tilt: -1.5, stem: 110, stemAngle: -17, spacers: 10, headset: 8, stemClamp: 40, crank: 170 }
    },
    gravel: {
      art: 'gravel', kind: 'Gravel bike', bike: 'Scott Addict Gravel 10', size: 'Bike size 49', location: 'Cyclos Bike Studio', city: 'Coimbra, Portugal',
      date: '30 Oct 2026', ago: '3 weeks ago', doc: 'Bike-Fit-Augusto-30-10-2026.pdf', uploaded: 'Uploaded 3 weeks ago',
      // Endurance-leaning geometry: taller stack, longer chainstays, 700x45 tyres, flared drop bar, a little higher at the front than the road bike
      G: { cockpit: 'drop', stack: 556, reach: 372, hta: 70.5, sta: 74, ht: 135, st: 470, cs: 425, bbDrop: 74, forkOffset: 50, wheel: 356,
        saddleH: 716, saddleFwd: 138, saddleBack: 130, tilt: -1.0, stem: 90, stemAngle: -6, spacers: 15, headset: 8, stemClamp: 40, crank: 170 },
      // The earlier fits on this bike, newest first, with only what was different: a longer stem, more spacers, the saddle lower and
      // further back
      history: [
        { date: '8 Mar 2026', ago: '8 months ago', location: 'iBike Studio', city: 'Amarante, Portugal', doc: 'Bike-Fit-Augusto-08-03-2026.pdf',
          G: { saddleH: 708, saddleFwd: 128, tilt: -2.0, stem: 100, spacers: 25 } },
        { date: '22 Nov 2025', ago: 'a year ago', location: 'iBike Studio', city: 'Amarante, Portugal', doc: 'Bike-Fit-Augusto-22-11-2025.pdf',
          G: { saddleH: 702, saddleFwd: 124, tilt: -2.5, stem: 100, spacers: 30, crank: 172.5 } }
      ]
    },
    mtb: {
      art: 'mtb', kind: 'Mountain bike', bike: 'Scott Spark RC', size: 'Bike size M', location: 'ProjectoPEDAL', city: 'Porto, Portugal',
      date: '2 Mar 2026', ago: '8 months ago', doc: 'Bike-Fit-Augusto-02-03-2026.pdf', uploaded: 'Uploaded 8 months ago',
      // 29er XC race bike: slack head angle, 120 mm fork, 760 mm flat bar with the grips swept back
      G: { cockpit: 'flat', stack: 600, reach: 440, hta: 67.2, sta: 76, ht: 100, st: 420, cs: 435, bbDrop: 55, forkOffset: 44, wheel: 372,
        saddleH: 712, saddleFwd: 138, saddleBack: 130, tilt: -2.0, stem: 70, stemAngle: -12, spacers: 5, headset: 10, stemClamp: 40, crank: 170, gripBack: 45 }
    },
    tt: {
      art: 'tt', kind: 'TT bike', bike: 'Scott Plasma RC', size: 'Bike size S', location: 'Cyclos Bike Studio', city: 'Coimbra, Portugal',
      date: '18 Sep 2026', ago: '2 months ago', doc: 'Bike-Fit-Augusto-18-09-2026.pdf', uploaded: 'Uploaded 2 months ago',
      // UCI time trial position: saddle nose 50 mm behind the bottom bracket, elbows on the pads, forearms on the extensions
      G: { cockpit: 'aero', stack: 500, reach: 410, hta: 72.5, sta: 77.8, ht: 110, st: 515, cs: 405, bbDrop: 70, forkOffset: 45, wheel: 340,
        saddleH: 715, saddleFwd: 100, saddleBack: 140, tilt: -1.5, stem: 90, stemAngle: -17, spacers: 0, headset: 8, stemClamp: 40, crank: 165,
        padX: 440, padY: 585, extLen: 330, extAngle: 12 }
    },
    // Indoor bikes: the fit is the bike's settings. The handlebar is placed straight from the bottom bracket (barX, barY);
    // set: the same settings on the bike's own scale, shown under each value
    kickr: {
      kind: 'Indoor bike', bike: 'Wahoo KICKR BIKE', size: 'One size, fully adjustable', location: 'Cycling District Studio', city: 'Porto, Portugal',
      date: '16 Nov 2026', ago: 'a week ago', doc: 'Bike-Fit-Augusto-16-11-2026.pdf', uploaded: 'Uploaded a week ago',
      G: { studio: 'kickr', cockpit: 'drop', sta: 73.5,
        saddleH: 718, saddleFwd: 138, saddleBack: 130, tilt: -1.0, barX: 455, barY: 600, crank: 170,
        set: { height: '71.8', setback: '6.6', barH: '60.0', barX: '45.5' } }
    }
  };

  // Other demo profiles (profiles.js) bring their own fits
  if (window.CD_P && window.CD_P.fits) FITS = window.CD_P.fits;

  // The fits of one bike, newest first, each of them whole. The first is the bike's fit, the others its earlier ones; a
  // deleted one (its report is gone, delete.js) is left out, so the one before it takes its place
  function mix() {
    var o = {};
    [].forEach.call(arguments, function (a) { for (var k in a) o[k] = a[k]; });
    return o;
  }
  function chain(id) {
    var f = FITS[id];
    return [f].concat((f.history || []).map(function (h) { return mix(f, h, { G: mix(f.G, h.G), uploaded: 'Uploaded ' + h.ago }); }))
      .filter(function (x) { return !(window.cdDeleted && window.cdDeleted.has('doc', x.doc)); });
  }

  function add(a, b) { return [a[0] + b[0], a[1] + b[1]]; }
  function sub(a, b) { return [a[0] - b[0], a[1] - b[1]]; }
  function mul(a, k) { return [a[0] * k, a[1] * k]; }
  function len(a) { return Math.sqrt(a[0] * a[0] + a[1] * a[1]); }
  function unit(a) { var l = len(a) || 1; return [a[0] / l, a[1] / l]; }
  function rot(a, t) { var c = Math.cos(t), s = Math.sin(t); return [a[0] * c - a[1] * s, a[0] * s + a[1] * c]; }
  function lerp(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; }
  function perp(a) { return [-a[1], a[0]]; }
  // Bike space is y-up with the bottom bracket at 0,0; SVG is y-down
  function P(a) { return a[0].toFixed(1) + ',' + (-a[1]).toFixed(1); }

  // ---------- Geometry ----------
  function geo(G) {
    var p = {}, h = G.hta * R;
    p.bb = [0, 0];
    p.floor = G.bbDrop - G.wheel;
    if (G.studio) return studioGeo(G, p);
    p.rear = [-Math.sqrt(G.cs * G.cs - G.bbDrop * G.bbDrop), G.bbDrop];
    p.htTop = [G.reach, G.stack];
    p.hDown = [Math.cos(h), -Math.sin(h)]; p.hUp = mul(p.hDown, -1);
    p.htBot = add(p.htTop, mul(p.hDown, G.ht));
    if (G.fc) p.front = [G.fc, G.bbDrop];
    else {
      // Fork length that puts the front axle level with the rear one, with the fork offset
      var fwd = [Math.sin(h), Math.cos(h)], L = (p.htBot[1] + G.forkOffset * Math.cos(h) - G.bbDrop) / Math.sin(h);
      p.forkAxis = add(p.htBot, mul(p.hDown, L));
      p.front = add(p.forkAxis, mul(fwd, G.forkOffset));
    }
    p.stDir = [-Math.cos(G.sta * R), Math.sin(G.sta * R)];
    p.sTop = mul(p.stDir, G.saddleH);
    p.sDir = [Math.cos(G.tilt * R), Math.sin(G.tilt * R)];
    p.nose = add(p.sTop, mul(p.sDir, G.saddleFwd));
    p.tail = add(p.sTop, mul(p.sDir, -G.saddleBack));
    p.spTop = add(p.htTop, mul(p.hUp, G.spacers));
    p.capTop = add(p.spTop, mul(p.hUp, G.headset));
    p.stemC = add(p.capTop, mul(p.hUp, G.stemClamp / 2));
    p.steerTop = add(p.capTop, mul(p.hUp, G.stemClamp + 4));
    p.stemDir = rot([Math.sin(h), Math.cos(h)], G.stemAngle * R);
    p.bar = add(p.stemC, mul(p.stemDir, G.stem));
    if (G.cockpit === 'drop') { p.hand = [p.bar[0] + 86, p.bar[1] + 24]; p.ref = p.bar; p.refTop = p.bar[1] + 16; }
    if (G.cockpit === 'flat') { p.grip = [p.bar[0] - G.gripBack, p.bar[1]]; p.hand = [p.grip[0], p.grip[1] + 8]; p.ref = p.grip; p.refTop = p.grip[1] + 16; }
    if (G.cockpit === 'aero') {
      p.pad = [G.padX, G.padY];
      var ed = [Math.cos(G.extAngle * R), Math.sin(G.extAngle * R)];
      p.extDir = ed;
      p.extStart = [G.padX - 30, G.padY - 22];
      p.extEnd = add(p.extStart, mul(ed, G.extLen));
      p.elbow = [G.padX - 12, G.padY + 40];
      p.hand = add(p.elbow, mul(ed, BODY.forearm - 20));
    }
    return p;
  }

  // A setup is not to scale, because a letter has no length: every bike is drawn with the saddle and the handlebar where they suit the rider.
  // Its settings are marked on the posts, where they are read (at, in bike-drawings.js)
  function setupG(bike, crank) {
    var k = (BODY.femur + BODY.tibia) / 875;
    return { studio: bike, cockpit: 'drop', sta: 73.5, saddleH: 718 * k, saddleFwd: 138, saddleBack: 130, tilt: 0, barX: 455 * k, barY: 600 * k, crank: crank || 170 };
  }
  function dSetting(key) {
    var b = CD_BIKES.indoor[G.studio], f = b.fit, a = b.at[key], saddle = key === 'height' || key === 'setback';
    var was = saddle ? f.saddle : f.bar, to = saddle ? p.sTop : p.bar;
    var at = function (x, y) { return add(to, [(x - was[0]) * f.s, (was[1] - y) * f.s]); };
    return { a: at(a[0], a[1]), b: at(a[2], a[3]), mk: at(a[4], a[5]) };
  }
  var SETTING_PARTS = { height: ['seatpost', 'saddle'], setback: ['saddle'], barH: ['post', 'bar'], barX: ['stem', 'bar'], crank: ['crank'] };

  // Indoor bikes: the saddle as on a bike, and the handlebar where the fit puts it. The floor and the ends of the bike (p.rear, p.front: for
  // the framing) come from its drawing
  function studioGeo(G, p) {
    var b = CD_BIKES.indoor[G.studio], f = b.fit;
    p.stDir = [-Math.cos(G.sta * R), Math.sin(G.sta * R)];
    p.sTop = mul(p.stDir, G.saddleH);
    p.sDir = [Math.cos(G.tilt * R), Math.sin(G.tilt * R)];
    p.nose = add(p.sTop, mul(p.sDir, G.saddleFwd));
    p.tail = add(p.sTop, mul(p.sDir, -G.saddleBack));
    p.floor = (f.bb[1] - f.floor) * f.s;
    p.bar = [G.barX, G.barY];
    p.rear = [(b.box[0] - f.bb[0]) * f.s + 40, p.floor]; p.front = [(b.box[0] + b.box[2] - f.bb[0]) * f.s - 40, p.floor];
    p.hand = [p.bar[0] + 86, p.bar[1] + 24]; p.ref = p.bar; p.refTop = p.bar[1] + 16;
    return p;
  }

  // ---------- Measurements ----------
  var SET, FIT, G, p, M, CRANK, hip, shoulder, elbow, hand, headC, BOX;
  var DESC = {
    height: 'From the centre of the bottom bracket to the top of the saddle, measured along the seat tube.',
    setback: 'How far the saddle sits behind a vertical line through the bottom bracket.',
    stack: 'Vertical distance from the bottom bracket to the top of the head tube. Set by the frame size.',
    reach: 'Horizontal distance from the bottom bracket to the top of the head tube. Set by the frame size.',
    stem: 'From the centre of the steerer to the centre of the handlebar clamp.',
    spacers: 'Spacers under the stem. Taking them out lowers the front of the bike.',
    crank: 'From the centre of the bottom bracket to the centre of the pedal axle.',
    tilt: 'Angle of the saddle against level ground. Negative means the nose points slightly down.',
    barH: 'Vertical distance from the bottom bracket to the centre of the handlebar.',
    barX: 'Horizontal distance from the bottom bracket to the centre of the handlebar.'
  };
  // Dimension specs: a/b = the measured line, ext = extension lines, mk = marker position, off = shift for the line
  function dHeight() { return { a: p.bb, b: p.sTop, off: mul(perp(p.stDir), -34), mk: lerp(p.bb, p.sTop, 0.52) }; }
  function dSetback() {
    var y = p.sTop[1] + 96;
    return { a: [0, y], b: [p.nose[0], y], ext: [[p.bb, [0, y]], [p.nose, [p.nose[0], y]]], mk: [p.nose[0] / 2, y + 52] };
  }
  function dReachTo(t) {
    var y = p.sTop[1] + 176;
    return { a: [p.nose[0], y], b: [t[0], y], ext: [[[p.nose[0], p.sTop[1] + 116], [p.nose[0], y]], [t, [t[0], y]]], mk: [(p.nose[0] + t[0]) / 2, y] };
  }
  // Straight line from the saddle nose to t, drawn just above it (Saddle to handlebar)
  function dLineTo(t) {
    var n = perp(unit([t[0] - p.nose[0], t[1] - p.nose[1]]));
    if (n[1] < 0) n = mul(n, -1);
    return { a: add(p.nose, mul(n, 60)), b: add(t, mul(n, 60)), ext: [[add(p.nose, mul(n, 16)), add(p.nose, mul(n, 72))], [add(t, mul(n, 16)), add(t, mul(n, 72))]], mk: add(lerp(p.nose, t, 0.5), mul(n, 60)) };
  }
  function dDropTo(t, topY, x) {
    return { a: [x, p.sTop[1]], b: [x, topY], ext: [[p.nose, [x, p.sTop[1]]], [[t[0] + 40, topY], [x, topY]]], mk: [x, (p.sTop[1] + topY) / 2] };
  }
  // Indoor bikes: the handlebar's height and reach from the bottom bracket
  function dBarH() {
    var x = p.bar[0] + 330;
    return { a: [x, 0], b: [x, G.barY], ext: [[[130, 0], [x, 0]], [[p.bar[0] + 100, G.barY], [x, G.barY]]], mk: [x, G.barY * 0.4] };
  }
  function dBarX() {
    var y = Math.max(p.sTop[1], G.barY) + 230;
    return { a: [0, y], b: [G.barX, y], ext: [[[0, 110], [0, y]], [[G.barX, G.barY + 40], [G.barX, y]]], mk: [G.barX * 0.5, y] };
  }
  function dStack() { return { a: [G.reach, 0], b: [G.reach, G.stack], ext: [[[90, 0], [G.reach, 0]]], mk: [G.reach, G.stack * 0.36] }; }
  function dReach() { return { a: [0, G.stack], b: [G.reach, G.stack], ext: [[[0, 110], [0, G.stack]]], mk: [G.reach * 0.42, G.stack] }; }
  function dStem() {
    var n = perp(p.stemDir);
    return { a: add(p.stemC, mul(n, 52)), b: add(p.bar, mul(n, 52)), ext: [[add(p.stemC, mul(n, 20)), add(p.stemC, mul(n, 60))], [add(p.bar, mul(n, 20)), add(p.bar, mul(n, 60))]], mk: add(lerp(p.stemC, p.bar, 0.5), mul(n, 52)) };
  }
  function dSpacers() {
    var n = perp(p.hUp);
    return { a: add(p.htTop, mul(n, 46)), b: add(p.spTop, mul(n, 46)), ext: [[add(p.htTop, mul(n, 14)), add(p.htTop, mul(n, 54))], [add(p.spTop, mul(n, 14)), add(p.spTop, mul(n, 54))]], mk: add(lerp(p.htTop, p.spTop, 0.5), mul(n, 98)) };
  }
  function dCrank(theta) {
    var pedal = [G.crank * Math.cos(theta), G.crank * Math.sin(theta)], n = unit(perp(unit(pedal)));
    return { a: add(p.bb, mul(n, 44)), b: add(pedal, mul(n, 44)), mk: add(lerp(p.bb, pedal, 0.55), mul(n, 86)) };
  }
  function dTilt() { return { arc: true, mk: [p.nose[0] + 96, p.nose[1] + 4] }; }
  function dPadStack() {
    var x = p.extEnd[0] + 90;
    return { a: [x, 0], b: [x, G.padY], ext: [[[G.reach + 60, 0], [x, 0]], [[G.padX + 50, G.padY], [x, G.padY]]], mk: [x, G.padY * 0.42] };
  }
  function dPadReach() {
    var y = G.padY + 150;
    return { a: [0, y], b: [G.padX, y], ext: [[[0, 110], [0, y]], [[G.padX, G.padY + 10], [G.padX, y]]], mk: [G.padX * 0.62, y] };
  }
  function dPadDrop() {
    var x = G.padX - 120;
    return { a: [x, p.sTop[1]], b: [x, G.padY], ext: [[p.nose, [x, p.sTop[1]]], [[G.padX - 45, G.padY], [x, G.padY]]], mk: [x, (p.sTop[1] + G.padY) / 2] };
  }
  function dExt() {
    var n = perp(p.extDir), a = add(p.pad, mul(n, 0)), b = add(p.pad, mul(p.extDir, G.extLen - 30));
    return { a: add(a, mul(n, 70)), b: add(b, mul(n, 70)), ext: [[add(a, mul(n, 20)), add(a, mul(n, 80))], [add(b, mul(n, 20)), add(b, mul(n, 80))]], mk: add(lerp(a, b, 0.5), mul(n, 70)) };
  }

  function measurements() {
    if (FIT.settings) return FIT.settings.map(function (x) {
      return { key: x.key, label: x.label, desc: x.desc, v: x.v, text: x.text, html: x.html, unit: x.unit, parts: SETTING_PARTS[x.key], dim: x.key === 'crank' ? dCrank : function () { return dSetting(x.key); } };
    });
    var common = {
      height: { key: 'height', label: 'Saddle height', v: G.saddleH, unit: 'mm', parts: ['seattube', 'seatpost', 'saddle'], desc: DESC.height, dim: dHeight },
      setback: { key: 'setback', label: 'Saddle setback', v: Math.round(-p.nose[0]), unit: 'mm', parts: ['saddle'], desc: DESC.setback, dim: dSetback },
      stack: { key: 'stack', label: 'Frame stack', v: G.stack, unit: 'mm', parts: ['headtube'], desc: DESC.stack, dim: dStack },
      reach: { key: 'reach', label: 'Frame reach', v: G.reach, unit: 'mm', parts: ['headtube'], desc: DESC.reach, dim: dReach },
      stem: { key: 'stem', label: 'Stem length', v: G.stem, unit: 'mm', parts: ['stem'], desc: DESC.stem, dim: dStem },
      spacers: { key: 'spacers', label: 'Spacers', v: G.spacers, unit: 'mm', parts: ['spacers'], desc: DESC.spacers, dim: dSpacers },
      crank: { key: 'crank', label: 'Crank length', v: G.crank, unit: 'mm', parts: ['crank'], desc: DESC.crank, dim: dCrank },
      tilt: { key: 'tilt', label: 'Saddle tilt', v: G.tilt, unit: '°', dec: 1, parts: ['saddle'], desc: DESC.tilt, dim: dTilt }
    };
    var xDrop = Math.max(p.ref ? p.ref[0] : 0, p.bar[0]) + 200;
    if (G.studio) return [common.height, common.setback,
      { key: 'barReach', label: 'Saddle to handlebar', v: Math.round(len([p.bar[0] - p.nose[0], p.bar[1] - p.nose[1]])), unit: 'mm', parts: ['saddle', 'bar', 'stem'],
        desc: 'Straight-line distance from the saddle to the centre of the handlebar.', dim: function () { return dLineTo(p.bar); } },
      { key: 'barDrop', label: 'Handlebar drop', v: Math.round(p.sTop[1] - p.refTop), unit: 'mm', parts: ['saddle', 'bar'],
        desc: 'How much lower the handlebar sits than the top of the saddle.', dim: function () { return dDropTo(p.bar, p.refTop, xDrop); } },
      { key: 'barH', label: 'Handlebar stack', v: G.barY, unit: 'mm', parts: ['post', 'bar'], desc: DESC.barH, dim: dBarH },
      { key: 'barX', label: 'Handlebar reach', v: G.barX, unit: 'mm', parts: ['stem', 'bar'], desc: DESC.barX, dim: dBarX },
      common.crank, common.tilt];
    if (G.cockpit === 'drop') return [common.height, common.setback,
      { key: 'barReach', label: 'Saddle to handlebar', v: Math.round(len([p.bar[0] - p.nose[0], p.bar[1] - p.nose[1]])), unit: 'mm', parts: ['saddle', 'bar', 'stem'],
        desc: 'Straight-line distance from the saddle to the centre of the handlebar.', dim: function () { return dLineTo(p.bar); } },
      { key: 'barDrop', label: 'Handlebar drop', v: Math.round(p.sTop[1] - p.refTop), unit: 'mm', parts: ['saddle', 'bar'],
        desc: 'How much lower the handlebar sits than the top of the saddle.', dim: function () { return dDropTo(p.bar, p.refTop, xDrop); } },
      common.stack, common.reach, common.stem, common.spacers, common.crank, common.tilt];
    if (G.cockpit === 'flat') return [common.height, common.setback,
      { key: 'gripReach', label: 'Saddle to grip reach', v: Math.round(p.grip[0] - p.nose[0]), unit: 'mm', parts: ['saddle', 'bar', 'stem'],
        desc: 'Horizontal distance from the saddle nose to the centre of the grips.', dim: function () { return dReachTo(p.grip); } },
      { key: 'gripDrop', label: 'Saddle to grip drop', v: Math.round(p.sTop[1] - p.refTop), unit: 'mm', parts: ['saddle', 'bar'],
        desc: 'How much lower the top of the grips sits than the top of the saddle.', dim: function () { return dDropTo(p.grip, p.refTop, xDrop); } },
      common.stack, common.reach, common.stem, common.spacers, common.crank, common.tilt];
    return [common.height, common.setback,
      { key: 'padStack', label: 'Pad stack', v: G.padY, unit: 'mm', parts: ['pad'],
        desc: 'Vertical distance from the bottom bracket to the top of the arm pads.', dim: dPadStack },
      { key: 'padReach', label: 'Pad reach', v: G.padX, unit: 'mm', parts: ['pad'],
        desc: 'Horizontal distance from the bottom bracket to the centre of the arm pads.', dim: dPadReach },
      { key: 'padDrop', label: 'Saddle to pad drop', v: Math.round(p.sTop[1] - G.padY), unit: 'mm', parts: ['saddle', 'pad'],
        desc: 'How much lower the arm pads sit than the top of the saddle.', dim: dPadDrop },
      { key: 'ext', label: 'Extension length', v: G.extLen, unit: 'mm', parts: ['ext'],
        desc: 'Length of the aero extensions, from the centre of the arm pads to the tips.', dim: dExt },
      common.stack, common.reach, common.crank, common.tilt];
  }
  function fmt(m, v) { return m.html ? m.text : (v === undefined ? m.v : v).toFixed(m.dec || (m.v % 1 ? 1 : 0)).replace('-', '−'); }
  function dims(theta) { return M.map(function (m) { return m.dim(theta); }); }

  // ---------- Rider (two-link IK) ----------
  function ik(a, b, l1, l2, side) {
    var d = sub(b, a), dist = Math.min(len(d), (l1 + l2) * 0.999), u = unit(d);
    var x = (l1 * l1 - l2 * l2 + dist * dist) / (2 * dist), h = Math.sqrt(Math.max(0, l1 * l1 - x * x));
    return add(add(a, mul(u, x)), mul(perp(u), h * side));
  }
  function angleAt(o, a, b) {
    var u = unit(sub(a, o)), v = unit(sub(b, o));
    return Math.acos(Math.max(-1, Math.min(1, u[0] * v[0] + u[1] * v[1]))) / R;
  }
  function legAt(theta) {
    var pedal = [G.crank * Math.cos(theta), G.crank * Math.sin(theta)];
    // Ankling: the heel drops a little through the power phase
    var a = 0.22 + 0.16 * Math.sin(theta + 0.6), at = function (x, y) { return add(pedal, rot([x, y], -a)); };
    var ankle = at(-118, 92), knee = ik(hip, ankle, BODY.femur, BODY.tibia, 1);
    return { ankle: ankle, toe: at(66, 34), heel: at(-152, 44), knee: knee, kneeAng: angleAt(knee, hip, ankle) };
  }
  // The hip from the top of the saddle, and the head from the shoulder, on each kind of handlebar
  var SIT = { drop: { hip: [-20, 66], head: [122, 94] }, flat: { hip: [-20, 66], head: [88, 130] }, aero: { hip: [2, 66], head: [142, 62] } };

  // Pick a fit: geometry, measurements, rider pose and camera framing
  function load(set) {
    SET = set; FIT = SET[0];
    G = FIT.G; p = geo(G); M = measurements();
    M.forEach(function (m) { m.set = G.set && G.set[m.key]; });
    CRANK = M.map(function (m) { return m.key; }).indexOf('crank');
    hip = add(p.sTop, SIT[G.cockpit].hip);
    if (G.cockpit === 'aero') {
      // Elbows on the pads, forearms along the extensions
      elbow = p.elbow; hand = p.hand;
      shoulder = ik(hip, elbow, BODY.torso, BODY.upperArm, 1);
    } else {
      // Hands on the hoods or grips. Road and gravel ride a racier, more aerodynamic position on the hoods:
      // elbows bent and flared out (so the arms look shorter from the side), torso about 10° lower than
      // sitting up, but not a flat-back tuck. The MTB keeps arms almost straight (about 160°).
      hand = p.hand;
      var drop = G.cockpit === 'drop';
      var ua = BODY.upperArm * (drop ? 0.92 : 1), fa = BODY.forearm * (drop ? 0.85 : 1), bend = drop ? 140 : 160;
      var span = Math.sqrt(ua * ua + fa * fa - 2 * ua * fa * Math.cos(bend * R));
      shoulder = ik(hip, hand, BODY.torso, span, 1);
      elbow = ik(shoulder, hand, ua, fa, -1);
    }
    headC = add(shoulder, mul(SIT[G.cockpit].head, BODY.femur / 440));
    var x0 = G.studio ? p.rear[0] - 60 : p.rear[0] - G.wheel - 40, x1 = G.studio ? p.front[0] + 160 : Math.max(p.front[0] + G.wheel, p.extEnd ? p.extEnd[0] + 140 : 0) + 40, y0 = p.floor - 30;
    BOX = { bike: [x0, y0, x1, Math.max(p.sTop[1], p.bar[1], G.padY || 0) + 260], rider: [x0 + 20, y0 + 10, x1 - 20, headC[1] + BODY.head + 50] };
  }

  // ---------- Earlier fits on the same bike ----------
  // An earlier fit worked out with the same code as this one: its measurements, and the outline of the parts a fit moves
  // (seatpost and saddle, spacers, stem and handlebar)
  var CMP = null; // the one being compared
  function earlier(f) {
    var keep = [FIT, G, p], e = { fit: f };
    FIT = f; G = f.G; p = geo(G); e.M = measurements();
    ghost = true;
    e.svg = G.studio ? indoor() : moving();
    ghost = false;
    FIT = keep[0]; G = keep[1]; p = keep[2];
    return e;
  }
  // What changed in measurement i from b to a: "+8", "−1.0", or nothing
  function change(a, b, i) {
    var m = a[i], d = Math.round((m.v - b[i].v) * 10) / 10;
    return d ? (d > 0 ? '+' : '−') + Math.abs(d).toFixed(m.dec || (d % 1 ? 1 : 0)) : '';
  }
  function inUnit(x, m) { return m.html ? x : x + (m.unit === '°' ? '°' : ' ' + m.unit); }

  // ---------- SVG ----------
  var stage = view.querySelector('.bf-stage');
  var cardsEl = view.querySelector('.bf-cards');
  var listEl = view.querySelector('.bf-list');
  var toggleEl = view.querySelector('[data-bf-rider]');

  // ---------- Drawing ----------
  // A drawing is in its photo's pixels (bike-drawings.js). Here each part goes to where this fit puts it: the frame and the fork bend to the
  // frame's own points, and the seatpost, the saddle, the spacers, the stem, the handlebar and the pads follow the fit. Everything after
  // that is in SVG space: mm from the bottom bracket, y down
  var CD_BIKES = window.CD_BIKES, ghost = false; // ghost: only the outlines, for an earlier fit
  function Y(a) { return [a[0], -a[1]]; }
  // A smooth map that takes each point of a list to its own in the other list, and bends what is around them as little as it can
  // (a thin-plate spline). With two points it only moves, turns and scales
  function bend(from, to) {
    if (from.length === 2) {
      var u = sub(from[1], from[0]), v = sub(to[1], to[0]), l = u[0] * u[0] + u[1] * u[1];
      var c = (u[0] * v[0] + u[1] * v[1]) / l, d = (u[0] * v[1] - u[1] * v[0]) / l;
      return function (q) { var x = q[0] - from[0][0], y = q[1] - from[0][1]; return [to[0][0] + x * c - y * d, to[0][1] + x * d + y * c]; };
    }
    var n = from.length, N = n + 3, A = [], f = from.map(function (q) { return mul(q, 0.004); }), i, j, k;
    function U(a, b) { var x = a[0] - b[0], y = a[1] - b[1], r = x * x + y * y; return r ? r * Math.log(r) : 0; }
    for (i = 0; i < N; i++) {
      A.push([]);
      for (j = 0; j < N; j++) A[i].push(i < n && j < n ? U(f[i], f[j]) : i < n ? [1].concat(f[i])[j - n] : j < n ? [1].concat(f[j])[i - n] : 0);
      A[i] = A[i].concat(i < n ? to[i] : [0, 0]);
    }
    for (i = 0; i < N; i++) {
      for (k = i, j = i + 1; j < N; j++) if (Math.abs(A[j][i]) > Math.abs(A[k][i])) k = j;
      var t = A[i]; A[i] = A[k]; A[k] = t;
      A = A.map(function (row, r) { if (r === i) return row; var m = row[i] / A[i][i]; return row.map(function (x, c) { return x - m * A[i][c]; }); });
    }
    var W = A.map(function (row, r) { return [row[N] / row[r], row[N + 1] / row[r]]; });
    return function (q) {
      var a = mul(q, 0.004), o = add(W[n], add(mul(W[n + 1], a[0]), mul(W[n + 2], a[1])));
      f.forEach(function (b, r) { o = add(o, mul(W[r], U(a, b))); });
      return o;
    };
  }
  function put(at, to, s) { return function (q) { return add(to, mul(sub(q, at), s)); }; } // moves and scales

  // The list of shapes of a part, taken through a map. part: what a measurement lights up; delay: when its outline starts to draw itself
  function shapes(list, map, s, part, delay) {
    return list.map(function (x) {
      var small = x[0].indexOf('f') >= 0 || x[0] === 'b';
      if (ghost && (small || x[0] === 'c')) return '';
      var cls = ghost ? 'p' : 'p ' + (x[0] === 'c' ? 'k' : x[0] === 'b' ? 'f' : x[0]) + (small ? '' : ' dr');
      var a = ' class="' + cls + '"' + (small || ghost ? '' : ' pathLength="1" style="--d:' + (delay || 0) + 's"') + (part && !small && !ghost ? ' data-part="' + part + '"' : '');
      if (x.length > 2) { var c = map([x[1], x[2]]); return '<circle' + a + ' cx="' + c[0].toFixed(1) + '" cy="' + c[1].toFixed(1) + '" r="' + ((x[3] || 3) * s).toFixed(1) + '"/>'; }
      return '<path' + a + ' d="' + x[1].replace(/(-?[\d.]+) (-?[\d.]+)/g, function (m, qx, qy) { var q = map([+qx, +qy]); return q[0].toFixed(1) + ' ' + q[1].toFixed(1); }) + '"/>';
    }).join('');
  }
  function disc(r, cls, extra) { return '<circle class="p ' + cls + '" r="' + r.toFixed(1) + '"' + (extra || '') + '/>'; }
  function hoop(r, r2) { // a ring, seen through in the middle
    var c = function (q) { return 'M' + q + ' 0A' + q + ' ' + q + ' 0 1 0 ' + -q + ' 0A' + q + ' ' + q + ' 0 1 0 ' + q + ' 0Z'; };
    return c(r.toFixed(1)) + (typeof r2 === 'string' ? r2 : c(r2.toFixed(1)));
  }
  function polar(r, a) { return (r * Math.cos(a)).toFixed(1) + ' ' + (r * Math.sin(a)).toFixed(1); }

  // A wheel: the tyre, and what turns (rim, spokes, hub, and the brake disc or the cassette)
  function wheel(A, c, i, s) {
    var R0 = G.wheel, r1 = A.rim[0] * s, r2 = A.rim[1] * s, n = A.spokes, t = 2 * Math.PI, k, spokes = '', rim = r2, rotor = '';
    if (A.wave) { // a rim with waves: deeper between the spokes
      rim = '';
      for (k = 0; k <= 240; k++) rim += (k ? 'L' : 'M') + polar(r2 - A.wave * s * (1 - Math.cos(n * t * k / 240)) / 2, t * k / 240);
      rim += 'Z';
    }
    for (k = 0; k < n; k++) spokes += 'M' + polar(21, t * k / n + (k % 2 ? 1.25 : -1.25)) + 'L' + polar(r2, t * k / n);
    if (i) for (k = 0; k < 6; k++) rotor += 'M' + polar(24, t * k / 6) + 'L' + polar(63, t * k / 6 + 0.5);
    return '<g class="bf-wheel" transform="translate(' + c[0].toFixed(1) + ' ' + c[1].toFixed(1) + ')">' +
      '<path class="p k e t dr" pathLength="1" style="--d:' + (0.1 + i * 0.15) + 's" d="' + hoop(R0, r1) + '"/>' +
      '<g class="bf-spin">' + (A.knobs ? disc(R0 - 7, 'f bf-knobs') : '') + '<path class="p k e" d="' + hoop(r1, rim) + '"/>' +
        (i ? disc(80, 'f') + disc(64, 'f') + '<path class="p f" d="' + rotor + '"/>' : '') +
        '<path class="p f" d="' + spokes + 'M0 ' + (-r2).toFixed(1) + 'V' + (34 - r2).toFixed(1) + '"/>' + disc(21, 'k f') +
        (i ? '' : A.cogs.map(function (r, k) { return (k ? '' : disc(r * s, 'f bf-teeth')) + disc(r * s - 3, k ? 'f' : 'k f'); }).join('')) +
      '</g></g>';
  }
  // The chain, in two straight runs and around the chainring, and the chainring and the crank, which turn together
  // (back: the part behind the frame, from the cassette to just before the seat tube)
  function drive(A, s, back) {
    var c = Y(p.rear), r = A.ring * s, q = [c[0] + (A.pulley[0] - A.rear[0]) * s, c[1] + (A.pulley[1] - A.rear[1] + A.chain[1] - 2) * s];
    var at = function (a) { return a[0].toFixed(1) + ' ' + a[1].toFixed(1); }, cog = [c[0], c[1] - A.chain[0] * s], top = [0, -r], mid = lerp(cog, top, 0.72);
    var d = back ? 'M' + at(cog) + 'L' + at(mid) : 'M' + at(mid) + 'L' + at(top) + 'A' + r.toFixed(1) + ' ' + r.toFixed(1) + ' 0 0 1 ' + at([0, r]) + 'L' + at(q);
    return '<path class="bf-chain" d="' + d + '"/><path class="bf-chain bf-chain-in" d="' + d + '"/>';
  }
  function crankArm(far) {
    var L = G.crank, d = 'M0 -25C' + (L * 0.3) + ' -21 ' + (L * 0.6) + ' -17 ' + L + ' -15A15 15 0 0 1 ' + L + ' 15C' + (L * 0.6) + ' 18 ' + (L * 0.3) + ' 23 0 25A25 25 0 0 1 0 -25Z';
    return '<g class="bf-turn' + (far ? ' bf-far' : '') + '"><path class="p k' + (far ? ' f' : ' dr') + '"' + (far ? ' transform="rotate(180)"' : ' pathLength="1" style="--d:.9s" data-part="crank"') + ' d="' + d + '"/>' +
      (far ? '' : disc(11, 'f') + disc(6, 'f', ' cx="' + L + '"')) + '</g>';
  }
  function pedal(far) {
    return '<g class="bf-pedal' + (far ? ' bf-far' : '') + '"><path class="p k' + (far ? ' f' : '') + '"' + (far ? '' : ' data-part="crank"') + ' d="M-46 -5C-36 -10 -18 -9 0 -9L32 -9C42 -9 47 -6 46 -1L38 7L-34 7C-42 5 -46 0 -46 -5Z"/>' + disc(4, 'f') + '</g>';
  }
  function chainring(A, s) {
    var r = A.ring * s, t = 2 * Math.PI, k, d = '';
    for (k = 0; k < A.arms; k++) [-0.16, 0.16].forEach(function (w) { d += 'M' + polar(r * 0.46, t * k / A.arms + w * 1.9) + 'L' + polar(r * 0.84, t * k / A.arms + w); });
    return '<g class="bf-turn">' + disc(r, 'f bf-teeth') + disc(r - 3, 'k dr', ' pathLength="1" style="--d:.5s"') + disc(r * 0.84, 'f') + (d ? '<path class="p f" d="' + d + '"/>' : disc(r * 0.7, 'f')) + disc(r * 0.46, 'k f') + '</g>';
  }

  // The parts a fit moves, at the front and at the back. Their photo's points are tied to this fit's
  function seat(A, s, frame) {
    var S = A.saddle, top = bend([S.tail, S.nose], [Y(p.tail), Y(p.nose)]), at = A.post.at;
    return shapes(A.post.d, bend(at, [frame(at[0]), frame(at[1]), top(at[2]), top(at[3])]), s, 'seatpost', 0.8) + shapes(A.clamp, top, s, 'seatpost', 0.9) +
      shapes((S.from || S).d, S.from ? function (q) { return top([S.tail[0] + (q[0] - S.from.tail[0]) * (S.nose[0] - S.tail[0]) / (S.from.nose[0] - S.from.tail[0]), q[1]]); } : top, s, 'saddle', 1);
  }
  function front(A, s) {
    var st = A.stem, fwd = [Math.sin(G.hta * R), Math.cos(G.hta * R)], out = '', i;
    // Spacers: one ring for each 10 mm
    var n = Math.ceil(G.spacers / 10), corner = function (h, w) { return P(add(add(p.htTop, mul(p.hUp, h)), mul(fwd, w * s))); };
    for (i = 0; i < n; i++) out += '<path class="p' + (ghost ? '' : ' k" data-part="spacers') + '" d="M' + [[i, 0], [i, 1], [i + 1, 1], [i + 1, 0]].map(function (c) { return corner(G.spacers * c[0] / n, A.spacer[c[1]]); }).join('L') + 'Z"/>';
    // The stem: its clamp on the steerer, and its end at the handlebar
    var up = unit(sub(st.to, st.from)), w = mul([-up[1], up[0]], 20), W = mul(fwd, 20 * s), v = [0, 8];
    var top = add(p.stemC, mul(p.hUp, 14)), V = st.end ? [0, 8 * s] : mul(perp(p.stemDir), -8 * s);
    var from = [sub(st.from, w), add(st.from, w), sub(st.to, w), add(st.to, w), sub(st.bar, v), add(st.bar, v)];
    var to = [sub(p.spTop, W), add(p.spTop, W), sub(top, W), add(top, W)].map(Y).concat(st.end ? [sub(Y(p.bar), V), add(Y(p.bar), V)] : [sub(Y(p.bar), Y(V)), add(Y(p.bar), Y(V))]);
    if (st.end) { var e = add(Y(p.bar), mul(sub(st.end, st.bar), s)); from.push(sub(st.end, v), add(st.end, v)); to.push(sub(e, V), add(e, V)); } // the base bar: always level
    var stem = bend(from, to);
    if (A.pad) { // the tower of the pads, from the base bar up to under them
      var t = A.pad.tower, X = function (q) { return p.pad[0] + (q[0] - A.pad.at[0]) * s; }, low = -p.bar[1], high = -p.pad[1] + 12;
      out += shapes(A.pad.post, bend(t, [[X(t[0]), low], [X(t[1]), low], [X(t[2]), high], [X(t[3]), high]]), s, 'pad', 1);
    }
    out += shapes(st.d, stem, s, st.end ? 'bar' : 'stem', 0.9);
    if (A.bar) out += shapes(A.bar.d, put(A.bar.at, Y(p.grip || p.bar), s), s, 'bar', 1);
    if (A.pad) {
      // The pads and the extensions: from the middle of the pads to the tips
      var pads = bend([A.pad.at, A.pad.tip], [Y(p.pad), Y(add(p.pad, mul(p.extDir, G.extLen)))]);
      out += shapes(A.pad.ext, pads, s, 'ext', 1.1) + shapes(A.pad.d, pads, s, 'pad', 1.05);
    }
    return out;
  }
  function frameMap(A, s) {
    // The top of the seat tube: as far from the bottom bracket as the frame's, and as far from the line to the saddle as in the photo
    var S = A.saddle, k = G.saddleBack / (G.saddleBack + G.saddleFwd), u = unit(sub(lerp(S.tail, S.nose, k), A.bb)), q = sub(A.seat, A.bb);
    var d = Y(p.stDir), top = add(mul(d, G.st), mul(perp(d), (q[1] * u[0] - q[0] * u[1]) * s));
    return bend([A.rear, A.bb, A.seat, A.htTop, A.htBot, A.front], [Y(p.rear), [0, 0], top, Y(p.htTop), Y(p.htBot), Y(p.front)]);
  }
  function scaleOf(A) { return G.wheel / A.wheel; }
  function moving() { var A = CD_BIKES.out[FIT.art], s = scaleOf(A); return front(A, s) + seat(A, s, frameMap(A, s)); }
  function outdoor() {
    var A = CD_BIKES.out[FIT.art], s = scaleOf(A), map = frameMap(A, s), rd = typeof A.rd === 'string' ? CD_BIKES.out[A.rd] : A;
    return crankArm(true) + pedal(true) + wheel(A, Y(p.rear), 0, s) + wheel(A, Y(p.front), 1, s) + shapes(A.fork, map, s, 'fork', 0.65) + drive(A, s, true) +
      shapes(A.frame, map, s, '', 0.3) + '<path class="p bf-light" data-part="seattube" d="' + light(A.seattube, map) + '"/><path class="p bf-light" data-part="headtube" d="' + light(A.headtube, map) + '"/>' +
      shapes(A.fd || [], put(A.bb, [0, 0], s), s) + drive(A, s) + shapes(rd.rd, put(rd.rear, Y(p.rear), s), s) +
      shapes([['b', A.pulley[0], A.pulley[1], A.pulley[2]], ['b', A.pulley[0], A.pulley[1]]], put(A.rear, Y(p.rear), s), s) +
      chainring(A, s) + crankArm() + pedal() + front(A, s) + seat(A, s, map);
  }
  function light(d, map) { return d.replace(/(-?[\d.]+) (-?[\d.]+)/g, function (m, x, y) { var q = map([+x, +y]); return q[0].toFixed(1) + ' ' + q[1].toFixed(1); }); }

  // An indoor bike: the drawing as it is, with the saddle's parts and the handlebar's moved to this fit
  var PARTS = { height: 'seatpost', setback: 'saddle', barH: 'post', barX: 'bar' };
  function indoor() {
    var b = CD_BIKES.indoor[G.studio], f = b.fit, c = f.bb, n = 0;
    var by = function (q, to) { return [to[0] / f.s + c[0] - q[0], -to[1] / f.s + c[1] - q[1]]; };
    var ds = by(f.saddle, p.sTop), db = by(f.bar, p.bar), go = { s: ds, sx: [ds[0], 0], b: db, bx: [db[0], 0] };
    var draw = b.draw.replace(/<(path|circle)([^>]*)\/>/g, function (m, tag, a) {
      var cls = (a.match(/class="([^"]*)"/) || [])[1] || '', k = (a.match(/data-k="(\w+)"/) || [])[1], how = (a.match(/data-m="(\w+)"/) || [])[1] || (k && (k === 'height' || k === 'setback' ? 's' : 'b'));
      var small = cls.indexOf('f') >= 0;
      if (ghost && (small || !k)) return '';
      return '<' + tag + ' class="p ' + (ghost ? '' : cls + (small ? '' : ' dr') + (how === 'fly' ? ' bf-knobs bf-spin' : '')) + '"' + (small || ghost ? '' : ' pathLength="1" style="--d:' + (0.05 * n++).toFixed(2) + 's"') +
        (k && !small && !ghost ? ' data-part="' + PARTS[k] + '"' : '') + (go[how] ? ' transform="translate(' + go[how][0].toFixed(1) + ' ' + go[how][1].toFixed(1) + ')"' : '') +
        (how === 'fly' ? ' data-at=" ' + a.match(/cx="([^"]*)"/)[1] + ' ' + a.match(/cy="([^"]*)"/)[1] + '"' : '') + a.replace(/ (class|data-k|data-m)="[^"]*"/g, '') + '/>';
    });
    draw = '<g transform="scale(' + f.s + ') translate(' + -c[0] + ' ' + -c[1] + ')">' + draw + '</g>';
    if (ghost) return draw;
    var arm = sub(f.pedal, c);
    return crankArm(true) + pedal(true) + draw + '<g class="bf-turn"><g transform="rotate(' + (-Math.atan2(arm[1], arm[0]) / R).toFixed(1) + ') scale(' + (G.crank / len(arm)).toFixed(3) + ') translate(' + -c[0] + ' ' + -c[1] + ')">' +
      b.crank.replace(/<path[^>]*data-m="pedal"[^>]*\/>/, '').replace(/class="k" data-k="crank"/g, 'class="p k" data-part="crank"').replace(/class="f"/g, 'class="p f"') + '</g></g>' + pedal();
  }
  function dimSvg(d) {
    var s = '';
    (d.ext || []).forEach(function (e) {
      s += '<line class="bf-ext" x1="' + e[0][0].toFixed(1) + '" y1="' + (-e[0][1]).toFixed(1) + '" x2="' + e[1][0].toFixed(1) + '" y2="' + (-e[1][1]).toFixed(1) + '"/>';
    });
    if (d.arc) {
      // Saddle tilt: level reference against the saddle line, with an arc between them
      var c = p.tail, rr = G.saddleBack + G.saddleFwd + 60;
      var lvl = [c[0] + rr, c[1]], sad = add(c, mul(p.sDir, rr));
      s += '<line class="bf-ext" x1="' + c[0].toFixed(1) + '" y1="' + (-c[1]).toFixed(1) + '" x2="' + lvl[0].toFixed(1) + '" y2="' + (-lvl[1]).toFixed(1) + '"/>';
      var dd = 'M' + P(add(c, mul(p.sDir, rr - 40))) + ' L' + P(sad) + ' M' + P([c[0] + rr - 8, c[1]]) + ' A' + (rr - 8) + ' ' + (rr - 8) + ' 0 0 1 ' + P(add(c, mul(p.sDir, rr - 8)));
      s += '<path class="bf-dl" d="' + dd + '"/><path class="bf-dl-hot" pathLength="1" d="' + dd + '"/>';
      s += '<path class="bf-hit" d="' + dd + '"/>';
    } else {
      var a = d.off ? add(d.a, d.off) : d.a, b = d.off ? add(d.b, d.off) : d.b;
      var t = mul(unit(perp(sub(b, a))), 14);
      var dd2 = 'M' + P(a) + ' L' + P(b);
      var ticks = 'M' + P(add(a, t)) + ' L' + P(sub(a, t)) + ' M' + P(add(b, t)) + ' L' + P(sub(b, t));
      s += '<path class="bf-dl" d="' + dd2 + '"/><path class="bf-tick" d="' + ticks + '"/>' +
        '<path class="bf-dl-hot" pathLength="1" d="' + dd2 + '"/><path class="bf-hit" d="' + dd2 + '"/>';
    }
    return s;
  }

  var svg, mkEls = [], dimEls = [], partEls = {}, riderEls = {}, crankEls = {}, spins = [];
  function build() {
    partEls = {};
    var d0 = dims(-1.0);
    var bike = G.studio ? indoor() : outdoor();

    var dimsHtml = d0.map(function (d, i) { return '<g class="bf-dim" data-i="' + i + '">' + dimSvg(d) + '</g>'; }).join('');
    var marks = d0.map(function (d, i) {
      return '<g class="bf-mk" data-i="' + i + '"><g class="bf-mk-in"><circle r="11"/><text dy="0.35em">' + (i + 1) + '</text></g></g>';
    }).join('');
    stage.innerHTML = '<svg class="bf-svg" xmlns="' + NS + '" role="img" aria-label="Diagram of your ' + FIT.kind.toLowerCase() + ' with ' + (FIT.settings ? 'its settings' : 'the fit measurements') + '" style="--bf-glow:url(#' + pre + '-glow)">' +
      '<defs>' +
        '<pattern id="' + pre + '-grid" width="50" height="50" patternUnits="userSpaceOnUse"><path class="bf-grid-line" d="M50 0H0V50"/></pattern>' +
        '<filter id="' + pre + '-glow" filterUnits="userSpaceOnUse" x="-3000" y="-3000" width="6000" height="6000"><feGaussianBlur stdDeviation="6" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>' +
      '</defs>' +
      '<rect class="bf-grid" x="-3000" y="-3000" width="6000" height="6000" fill="url(#' + pre + '-grid)"/>' +
      '<line class="bf-ground" x1="-1400" y1="' + (-p.floor) + '" x2="1700" y2="' + (-p.floor) + '"/>' +
      riderSvg('far') + '<g class="bf-bike">' + bike + '</g><g class="bf-ghost" aria-hidden="true"></g>' + riderSvg('near') +
      '<g class="bf-dims">' + dimsHtml + '</g><g class="bf-marks">' + marks + '</g></svg>';

    svg = stage.querySelector('svg');
    mkEls = [].slice.call(svg.querySelectorAll('.bf-mk'));
    dimEls = [].slice.call(svg.querySelectorAll('.bf-dim'));
    svg.querySelectorAll('[data-part]').forEach(function (el) {
      (partEls[el.dataset.part] = partEls[el.dataset.part] || []).push(el);
    });
    riderEls = {};
    svg.querySelectorAll('[data-r]').forEach(function (el) { (riderEls[el.dataset.r] = riderEls[el.dataset.r] || []).push(el); });
    sit();
    crankEls.turn = [].slice.call(svg.querySelectorAll('.bf-turn'));
    crankEls.pedals = [].slice.call(svg.querySelectorAll('.bf-pedal')); // the far one first
    spins = [].slice.call(svg.querySelectorAll('.bf-spin'));
    crankEls.dim = dimEls[CRANK];
    mkPos = d0.map(function (d) { return d.mk; });
    vb = null;
    setCrank(-1.0);
  }

  // ---------- Crank + rider pose ----------
  var mkPos = [];
  function setCrank(theta) {
    var pedal = [G.crank * Math.cos(theta), G.crank * Math.sin(theta)];
    crankEls.turn.forEach(function (g) { g.setAttribute('transform', 'rotate(' + (-theta / R).toFixed(2) + ')'); });
    crankEls.pedals.forEach(function (g, i) { g.setAttribute('transform', 'translate(' + P(mul(pedal, i ? 1 : -1)) + ')'); });
    var d = dCrank(theta);
    crankEls.dim.innerHTML = dimSvg(d);
    mkPos[CRANK] = d.mk;
    placeMark(CRANK);
  }
  function pose(theta) {
    setCrank(theta);
    leg('near', legAt(theta)); leg('far', legAt(theta + Math.PI));
  }

  // ---------- The rider's parts ----------
  // Limbs with a round end at each joint, in the order they are painted: each one covers the ones before it. The bike shows through them all, so
  // the outline is a mask: the parts painted solid in it leave only the lines that would be seen (.bf-lit), and the leg on the other side also
  // loses what is behind the body (.bf-cut). A soft tone fills the near side
  var LEG = ['foot', 'shin', 'thigh', 'ankle', 'knee', 'hip'], NEAR = ['neck', 'back', 'head'].concat(LEG, ['fore', 'upper', 'shoulder', 'elbow']);
  var JOINTS = ['ankle', 'knee', 'hip', 'shoulder', 'elbow'];
  function riderSvg(side) {
    var far = side === 'far', id = pre + '-rider-' + side;
    var x = -460, y = -headC[1] - 130, w = Math.max(hand[0], headC[0]) + 140 - x, h = 300 - y, box = ' x="' + x + '" y="' + y.toFixed(0) + '" width="' + w.toFixed(0) + '" height="' + h.toFixed(0) + '"';
    var parts = function (of, list) { return list.map(function (k) { return '<path' + (JOINTS.indexOf(k) < 0 ? '' : ' class="bf-joint"') + ' data-r="' + of + '-' + k + '"/>'; }).join(''); };
    var solid = parts('near', NEAR.filter(function (k) { return JOINTS.indexOf(k) < 0; }));
    return '<g class="bf-rider' + (far ? ' bf-rider--far' : '') + '"><mask id="' + id + '" maskUnits="userSpaceOnUse"' + box + '>' +
      (far ? '<g class="bf-lit">' + parts('far', LEG) + '</g><g class="bf-cut">' + solid + '</g>' : '<g class="bf-lit">' + parts('near', NEAR) + '</g>') + '</mask>' +
      (far ? '' : '<g class="bf-tone">' + solid + '</g>') + '<rect class="bf-outline" mask="url(#' + id + ')"' + box + '/>' +
      (far || FIT.settings ? '' : '<path class="bf-knee-arc" data-r="arc"/><text class="bf-knee-label" data-r="label"></text>') + '</g>'; // a setup is not to scale, so its angle would mean nothing
  }
  function part(k, d) { (riderEls[k] || []).forEach(function (el) { el.setAttribute('d', d); }); }
  function ring(c, r) { return 'M' + P(add(c, [-r, 0])) + 'a' + r.toFixed(1) + ' ' + r.toFixed(1) + ' 0 1 0 ' + (2 * r).toFixed(1) + ' 0a' + r.toFixed(1) + ' ' + r.toFixed(1) + ' 0 1 0 ' + (-2 * r).toFixed(1) + ' 0Z'; }
  function arcTo(r, big, b) { return 'A' + r.toFixed(1) + ' ' + r.toFixed(1) + ' 0 ' + big + ' 1 ' + P(b); }
  // A limb: a circle of r0 at a, another of r1 at b, and the two lines that touch both
  function limb(a, b, r0, r1) {
    var d = sub(b, a), u = unit(d), f = Math.acos(Math.max(-1, Math.min(1, (r0 - r1) / len(d)))), m = rot(u, f), n = rot(u, -f);
    return 'M' + P(add(a, mul(m, r0))) + 'L' + P(add(b, mul(m, r1))) + arcTo(r1, 0, add(b, mul(n, r1))) + 'L' + P(add(a, mul(n, r0))) + arcTo(r0, 1, add(a, mul(m, r0))) + 'Z';
  }
  // The back: the same from the hip to the shoulder, along a curve, because a rider's back is a little round
  function backOf(r0, r1, round) {
    var d = sub(shoulder, hip), c = add(add(hip, mul(d, 0.55)), mul(perp(unit(d)), round)), over = [], under = [];
    for (var i = 0; i <= 12; i++) {
      var t = i / 12, at = add(add(mul(hip, (1 - t) * (1 - t)), mul(c, 2 * t * (1 - t))), mul(shoulder, t * t));
      var n = mul(perp(unit(add(mul(sub(c, hip), 1 - t), mul(sub(shoulder, c), t)))), r0 + (r1 - r0) * t);
      over.push(add(at, n)); under.unshift(sub(at, n));
    }
    return 'M' + over.map(P).join('L') + arcTo(r1, 0, under[0]) + 'L' + under.slice(1).map(P).join('L') + arcTo(r0, 0, over[0]) + 'Z';
  }
  // What doesn't move when the rider pedals
  function sit() {
    var k = BODY.femur / 440, d = sub(headC, shoulder);
    part('near-neck', limb(shoulder, add(shoulder, mul(unit(d), len(d) - BODY.head * 0.57)), 26 * k, 24 * k));
    part('near-back', backOf(54 * k, 60 * k, 40 * k));
    part('near-head', ring(headC, BODY.head));
    part('near-fore', limb(elbow, hand, 27 * k, 20 * k)); part('near-upper', limb(shoulder, elbow, 36 * k, 27 * k));
    part('near-shoulder', ring(shoulder, 13 * k)); part('near-elbow', ring(elbow, 10 * k));
    part('near-hip', ring(hip, 15 * k)); // the one on the other side is always behind the body
  }
  function leg(side, l) {
    var k = BODY.femur / 440;
    part(side + '-foot', limb(l.heel, l.toe, 26 * k, 17 * k)); part(side + '-shin', limb(l.knee, l.ankle, 38 * k, 25 * k)); part(side + '-thigh', limb(hip, l.knee, 54 * k, 38 * k));
    part(side + '-ankle', ring(l.ankle, 9 * k)); part(side + '-knee', ring(l.knee, 13 * k));
    if (side === 'far' || !riderEls.label) return;
    // The knee's angle, where it is measured: behind the knee, with the number in front of it
    var u = unit(sub(hip, l.knee)), v = unit(sub(l.ankle, l.knee)), r = 70, at = add(l.knee, mul(unit(add(u, v)), -122)), label = riderEls.label[0];
    part('arc', 'M' + P(l.knee) + 'L' + P(add(l.knee, mul(u, r))) + 'A' + r + ' ' + r + ' 0 0 ' + (u[0] * v[1] - u[1] * v[0] > 0 ? 0 : 1) + ' ' + P(add(l.knee, mul(v, r))) + 'Z');
    label.setAttribute('x', at[0].toFixed(1)); label.setAttribute('y', (-at[1]).toFixed(1));
    label.textContent = Math.round(l.kneeAng) + '°';
  }

  // ---------- Camera ----------
  var vb = null, camAnim = 0;
  function box(m, rider) {
    if (m < 0) return rider ? BOX.rider : BOX.bike;
    var d = M[m].dim(theta), pts = [];
    if (d.arc) pts = [p.tail, add(p.tail, mul(p.sDir, G.saddleBack + G.saddleFwd + 70))];
    else pts = [d.a, d.b, d.mk].concat((d.ext || []).reduce(function (s, e) { return s.concat(e); }, []));
    var x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    pts.forEach(function (q) { x0 = Math.min(x0, q[0]); x1 = Math.max(x1, q[0]); y0 = Math.min(y0, q[1]); y1 = Math.max(y1, q[1]); });
    var pad = 170;
    return [x0 - pad, y0 - pad, x1 + pad, y1 + pad];
  }
  function fit(b) {
    // On smaller screens the stage runs up behind the title (--bf-overlap-top) and, on phones,
    // down behind the cards (--bf-overlap): frame the bike in the visible part, the drawing carries on underneath
    var cs = getComputedStyle(stage);
    var ovT = parseFloat(cs.getPropertyValue('--bf-overlap-top')) || 0, ovB = parseFloat(cs.getPropertyValue('--bf-overlap')) || 0;
    var W = stage.clientWidth || 700, H = stage.clientHeight || 525, Hv = Math.max(1, H - ovT - ovB), A = W / Hv;
    var w = b[2] - b[0], h = b[3] - b[1], cx = (b[0] + b[2]) / 2, cy = (b[1] + b[3]) / 2;
    var minW = 1050; // never zoom in more than about 1.7x, so the bike stays recognisable
    if (w < minW) w = minW;
    if (w / h < A) w = h * A; else h = w / A;
    var k = h / Hv; // SVG units per pixel
    return [cx - w / 2, -(cy + h / 2) - ovT * k, w, H * k];
  }
  function applyVB(v) {
    vb = v;
    svg.setAttribute('viewBox', v.map(function (n) { return n.toFixed(1); }).join(' '));
    var u = v[2] / (stage.clientWidth || 700);
    svg.style.setProperty('--u', u.toFixed(4));
    for (var i = 0; i < mkEls.length; i++) placeMark(i, u);
  }
  function placeMark(i, u) {
    if (!mkEls[i] || !mkPos[i]) return;
    u = u || (vb ? vb[2] / (stage.clientWidth || 700) : 2.5);
    mkEls[i].setAttribute('transform', 'translate(' + P(mkPos[i]) + ') scale(' + u.toFixed(4) + ')');
  }
  function camTo(target, instant) {
    cancelAnimationFrame(camAnim);
    if (!vb || instant || reduce.matches) { applyVB(target); return; }
    var from = vb.slice(), t0 = performance.now(), dur = 750;
    (function step(now) {
      var t = Math.min(1, (now - t0) / dur), e = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
      applyVB(from.map(function (n, k) { return n + (target[k] - n) * e; }));
      if (t < 1) camAnim = requestAnimationFrame(step);
    })(t0);
  }
  function camera(instant) { camTo(fit(box(rider ? -1 : sel, rider)), instant); }

  // ---------- UI ----------
  // While comparing, beside the value: what changed and what it was
  function was(m, i) {
    if (!CMP) return '';
    var d = change(M, CMP.M, i);
    return '<p class="bf-was">' + (d ? '<b>' + inUnit(d, m) + '</b> · was ' + inUnit(fmt(CMP.M[i]), m) : 'No change') + '</p>';
  }
  function cards() {
    cardsEl.innerHTML = M.map(function (m, i) {
      return '<div class="bf-card" data-i="' + i + '" aria-hidden="true">' +
        '<div class="bf-card-head"><span class="bf-num">' + (i + 1) + '</span>' + m.label +
          // Desktop: the description sits behind the info icon; phones show it in the card
          '<span class="bf-tip-wrap"><button class="bf-info-btn" type="button" aria-label="About ' + m.label.toLowerCase() + '" aria-describedby="' + pre + '-tip-' + i + '">' +
            CD_ICON('info', 'text-body-subtle') +
          '</button><span class="tooltip-wide bf-tip" role="tooltip" id="' + pre + '-tip-' + i + '">' + m.desc + '</span></span></div>' +
        '<div class="bf-values"><div class="bf-value"><b>' + (m.html || fmt(m)) + '</b><span>' + (m.html ? '' : m.unit) + '</span></div>' + was(m, i) + '</div>' +
        (m.set ? '<p class="bf-set">Setting on the bike: <b>' + m.set + '</b></p>' : '') +
        '<p class="bf-card-desc">' + m.desc + '</p></div>';
    }).join('');
    listEl.innerHTML = M.map(function (m, i) {
      return '<button class="bf-li" type="button" data-i="' + i + '" aria-pressed="false">' +
        '<span class="bf-num">' + (i + 1) + '</span><span class="bf-li-label">' + m.label + '</span>' +
        (CMP && change(M, CMP.M, i) ? '<span class="bf-delta">' + change(M, CMP.M, i) + '</span>' : '') +
        '<span class="bf-li-val">' + inUnit(m.html || fmt(m), m) + '</span></button>';
    }).join('');
    var dots = view.querySelector('.bf-dots');
    if (dots) dots.innerHTML = M.map(function () { return '<span></span>'; }).join('');
  }

  var sel = 0, theta = -1.0, rider = false, counting = 0;
  function countUp(i) {
    cancelAnimationFrame(counting);
    var b = cardsEl.children[i].querySelector('b'), m = M[i];
    if (m.html) return;
    if (reduce.matches) { b.textContent = fmt(m); return; }
    var t0 = performance.now();
    (function step(now) {
      var t = Math.min(1, (now - t0) / 650), e = 1 - Math.pow(1 - t, 3);
      b.textContent = fmt(m, m.v * e);
      if (t < 1) counting = requestAnimationFrame(step);
    })(t0);
  }
  function hot(i, on) {
    Object.keys(partEls).forEach(function (k) { partEls[k].forEach(function (el) { el.classList.remove('is-hot'); }); });
    if (on && i >= 0) M[i].parts.forEach(function (k) { (partEls[k] || []).forEach(function (el) { el.classList.add('is-hot'); }); });
  }
  var programmatic = 0;
  function select(i, opts) {
    opts = opts || {};
    i = (i + M.length) % M.length;
    var changed = i !== sel;
    sel = i;
    dimEls.forEach(function (g, k) {
      var on = k === i;
      if (on && (changed || opts.force)) { g.classList.remove('is-selected'); void g.getBoundingClientRect(); }
      g.classList.toggle('is-selected', on);
    });
    mkEls.forEach(function (g, k) { g.classList.toggle('is-selected', k === i); });
    hot(i, true);
    [].forEach.call(cardsEl.children, function (c, k) { c.classList.toggle('is-active', k === i); c.setAttribute('aria-hidden', String(k !== i)); });
    [].forEach.call(listEl.children, function (b, k) { b.classList.toggle('is-selected', k === i); b.setAttribute('aria-pressed', String(k === i)); });
    var dots = view.querySelector('.bf-dots');
    if (dots) [].forEach.call(dots.children, function (d, k) { d.classList.toggle('is-on', k === i); });
    view.querySelector('#' + pre + '-live').textContent = M[i].label + ': ' + (M[i].html ? M[i].text : fmt(M[i]) + ' ' + M[i].unit);
    if (changed || opts.force) countUp(i);
    if (!rider) camera(opts.instant);
    // Phones: bring the matching card into the middle of the carousel
    if (phone.matches && opts.from !== 'scroll') {
      var c = cardsEl.children[i];
      programmatic = Date.now();
      cardsEl.scrollTo({ left: c.offsetLeft - (cardsEl.clientWidth - c.offsetWidth) / 2, behavior: reduce.matches || opts.instant ? 'auto' : 'smooth' });
    }
  }
  function peek(i) {
    dimEls.forEach(function (g, k) { g.classList.toggle('is-peek', k === i); });
    mkEls.forEach(function (g, k) { g.classList.toggle('is-peek', k === i); });
    [].forEach.call(listEl.children, function (b, k) { b.classList.toggle('is-peek', k === i); });
    stage.classList.toggle('is-peeking', i >= 0 && i !== sel);
    hot(i >= 0 ? i : sel, true);
  }

  // ---------- Rider mode + pedalling loop ----------
  var loop = 0, last = 0, visible = true;
  function tick(now) {
    var dt = last ? Math.min(50, now - last) : 16; last = now;
    theta -= dt * 0.0042; // about 40 rpm so the eye can follow the legs
    pose(theta);
    // Wheels spin and the ground slides by
    var wa = (-theta * 2.6 / R) % 360;
    spins.forEach(function (w) { w.setAttribute('transform', 'rotate(' + wa.toFixed(1) + (w.dataset.at || '') + ')'); });
    if (!G.studio) svg.style.setProperty('--ground', ((-theta * 2.6 * G.wheel) % 120).toFixed(1)); // an indoor bike stays put
    loop = requestAnimationFrame(tick);
  }
  function run() {
    cancelAnimationFrame(loop); last = 0;
    if (rider && visible && !reduce.matches) loop = requestAnimationFrame(tick);
  }
  function setRider(on) {
    rider = on;
    stage.classList.toggle('is-rider', on);
    toggleEl.setAttribute('aria-checked', String(on));
    if (on) {
      if (reduce.matches) theta = -100 * R;
      pose(theta);
    } else {
      theta = -1.0; setCrank(theta);
      spins.forEach(function (w) { w.removeAttribute('transform'); });
    }
    camera();
    run();
  }

  // ---------- Events ----------
  function idxFrom(el) { var g = el && el.closest && el.closest('[data-i]'); return g ? +g.dataset.i : -1; }
  stage.addEventListener('click', function (e) { var i = idxFrom(e.target); if (i >= 0) select(i); });
  stage.addEventListener('pointerover', function (e) { if (e.pointerType === 'mouse') peek(idxFrom(e.target)); });
  stage.addEventListener('pointerleave', function () { peek(-1); });
  stage.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') { e.preventDefault(); select(sel + 1); }
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') { e.preventDefault(); select(sel - 1); }
  });
  listEl.addEventListener('click', function (e) {
    var i = idxFrom(e.target);
    if (i < 0) return;
    select(i);
    // Phones: the diagram is above the list, so bring it back into view
    if (phone.matches) stage.scrollIntoView({ behavior: reduce.matches ? 'auto' : 'smooth', block: 'center' });
  });
  listEl.addEventListener('pointerover', function (e) { if (e.pointerType === 'mouse') peek(idxFrom(e.target)); });
  listEl.addEventListener('pointerleave', function () { peek(-1); });
  toggleEl.addEventListener('click', function () { setRider(!rider); });
  // Info icon: hover or focus shows the description; a tap opens or closes it (app.js, for every tooltip)
  // Swipe through the measurement cards on phones
  var scrollRaf = 0;
  cardsEl.addEventListener('scroll', function () {
    if (!phone.matches) return;
    cancelAnimationFrame(scrollRaf);
    scrollRaf = requestAnimationFrame(function () {
      if (Date.now() - programmatic < 700) return;
      var mid = cardsEl.scrollLeft + cardsEl.clientWidth / 2, best = 0, bd = Infinity;
      [].forEach.call(cardsEl.children, function (c, k) {
        var d = Math.abs(c.offsetLeft + c.offsetWidth / 2 - mid);
        if (d < bd) { bd = d; best = k; }
      });
      if (best !== sel) select(best, { from: 'scroll' });
    });
  }, { passive: true });

  // Draw the bike in the first time it is on screen; pause pedalling when it is not
  var drawn = false;
  function reveal() {
    if (drawn || !built) return;
    drawn = true;
    stage.classList.add('is-in');
    select(sel, { instant: true, force: true });
  }
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (es) {
      es.forEach(function (en) {
        visible = en.isIntersecting;
        if (visible) reveal();
        run();
      });
    }, { threshold: 0.25 }).observe(stage);
  }
  window.addEventListener('resize', function () { if (svg) camera(true); });
  phone.addEventListener && phone.addEventListener('change', function () { if (svg) select(sel, { instant: true }); });

  var built = false, current = null;
  // Page title, info cards and document come from the fit
  function fillInfo() {
    view.querySelectorAll('[data-bf]').forEach(function (el) {
      var v = FIT[el.dataset.bf];
      if (v !== undefined) el.textContent = v;
    });
    if (!window.__cdRouter && !FIT.settings) document.title = 'Passport · Bike fit · ' + FIT.bike + ' - CD Coach';
  }
  // ---------- Fits on this bike ----------
  // This fit and the earlier ones, each with how many measurements changed from the one before it. Compare shows an
  // earlier fit against this one, and the line beside Show rider says which one is dashed, with a button to stop
  var histEl = view.querySelector('[data-bf-history]'), keyEl = view.querySelector('[data-bf-compare]');
  function history() {
    if (!histEl) return; // a setup has no history
    histEl.hidden = SET.length < 2;
    var all = histEl.hidden ? [] : SET.map(earlier);
    histEl.querySelector('[data-bf-history-title]').textContent = 'Fits on this bike (' + all.length + ')';
    histEl.querySelector('[data-bf-history-rows]').innerHTML = all.map(function (e, i) {
      var old = all[i + 1], n = old ? e.M.filter(function (m, k) { return change(e.M, old.M, k); }).length : 0;
      return '<li class="series-row"><span class="series-row-date">' + e.fit.date + '</span><span class="series-row-what">' + e.fit.location + '</span>' +
        '<span class="series-row-more">' + (!old ? 'First fit' : n === 1 ? '1 change' : n + ' changes') + '</span><span class="series-row-act">' +
        (i ? '<button class="btn btn-md btn-secondary" type="button" data-bf-cmp="' + i + '"><span data-bf-cmp-text>Compare</span><span class="sr-only">' + e.fit.date + '</span></button>'
          : '<span class="tag tag-success whitespace-nowrap">Current</span>') + '</span></li>';
    }).join('');
  }
  // i: which one of the bike's fits; 0 stops comparing
  function compare(i, show) {
    CMP = i ? earlier(SET[i]) : null;
    svg.querySelector('.bf-ghost').innerHTML = CMP ? CMP.svg : '';
    keyEl.hidden = !CMP;
    if (CMP) keyEl.querySelector('[data-bf-compare-date]').textContent = CMP.fit.date;
    histEl.querySelectorAll('[data-bf-cmp]').forEach(function (b) {
      var on = +b.dataset.bfCmp === i;
      b.toggleAttribute('data-on', on);
      b.querySelector('[data-bf-cmp-text]').textContent = on ? 'Stop comparing' : 'Compare';
    });
    cards();
    select(sel, { instant: true });
    if (show && CMP) stage.scrollIntoView({ behavior: reduce.matches ? 'auto' : 'smooth', block: 'center' });
  }
  if (histEl) histEl.addEventListener('click', function (e) {
    var b = e.target.closest('[data-bf-cmp]');
    if (b) compare(b.hasAttribute('data-on') ? 0 : +b.dataset.bfCmp, true);
  });
  if (keyEl) keyEl.querySelector('button').addEventListener('click', function () { compare(0); stage.focus({ preventScroll: true }); });

  // Every time the page opens: rider on, first measurement (saddle height) picked, nothing compared
  function reset() {
    if (CMP) compare(0);
    theta = -1.0;
    setRider(true);
    select(0, { instant: true, force: drawn });
  }
  // The fits not deleted (delete.js)
  function live() { return Object.keys(FITS).filter(function (k) { return !(window.cdDeleted && window.cdDeleted.has('fit', k)) && chain(k).length; }); }
  function render(id) {
    var ids = live();
    if (!ids.length) { if (window.__cdRouter) { if (location.hash.indexOf('#bike-fit-detail') === 0) location.replace('#bike-fit'); } else location.replace('bike-fit.html'); return; } // no fits (Jason, or all deleted)
    id = ids.indexOf(id) >= 0 ? id : ids[0];
    if (!stage.clientWidth) return; // hidden view: render once it is shown
    if (built && id === current) { reset(); return; }
    current = id; keyEl.hidden = true;
    start(chain(id), 0);
  }
  // A setup: { id, kind, bike: which drawing, crank, settings: [{ key, label, desc, and v (a number) or text and html }] }, and the one to start on (without it,
  // the one already picked)
  function show(s, first) {
    if (!stage.clientWidth) return;
    current = s.id;
    start([mix(s, { G: setupG(s.bike, s.crank) })], first === undefined ? sel : first);
  }
  function start(set, first) {
    built = true; CMP = null;
    load(set);
    fillInfo();
    build();
    cards();
    history();
    sel = first; theta = -1.0;
    // A different bike draws itself in again
    drawn = false; stage.classList.remove('is-in');
    setRider(true);
    select(sel, { instant: true, force: true });
    if (visible || !('IntersectionObserver' in window)) requestAnimationFrame(reveal);
  }
  document.addEventListener('cd-deleted', function () { built = false; }); // a bike's fit may be another one now

  // More: Delete this bike fit, which asks first. Its report goes too (Scans & documents); then back to Bike fit. With an
  // earlier fit on the same bike, only this one goes and that one takes its place
  var moreBtn = view.querySelector('[data-bf-more]');
  if (moreBtn) moreBtn.addEventListener('click', function () {
    window.cdMore(moreBtn, { title: FIT.bike, items: [{ label: 'Delete this bike fit', icon: 'trash', danger: true, act: function () {
      window.cdConfirmDelete({
        title: 'Delete this bike fit?',
        html: 'The measurements from <span class="text-body" translate="no">' + window.cdDeleteEsc(FIT.location) + '</span> and the report they came from will be deleted.' +
          (SET.length > 1 ? ' <span>The earlier fit, from ' + SET[1].date + ', takes its place.</span>' : ''),
        opener: moreBtn,
        onDelete: function () {
          window.cdDeleted.flash('Bike fit deleted.');
          if (SET.length < 2) window.cdDeleted.add('fit', current);
          if (FIT.doc) window.cdDeleted.add('doc', FIT.doc);
          if (!window.__cdRouter) { location.href = 'bike-fit.html'; return; }
          location.hash = '#bike-fit';
          // The artifact changes view in place: focus goes to the Bike fits title, where the list starts
          setTimeout(function () { var h = document.querySelector('[data-view="bike-fit"] h1'); if (h) { h.tabIndex = -1; h.focus(); } }, 50);
        }
      });
    } }] });
  });
  // Coming back with the browser's back button can restore the old page as it was left
  window.addEventListener('pageshow', function (e) { if (e.persisted && built) reset(); });
  return { render: render, show: show };
};
(function () {
  var view = document.querySelector('[data-view="bike-fit-detail"]');
  if (!view) return;
  var page = window.cdBikePage(view, 'bf');
  window.__bfRender = page.render;
  page.render(window.__cdRouter ? null : new URLSearchParams(location.search).get('fit'));
})();
