// Bike fit: a bike drawn from real geometry, with every fit measurement on it.
// - One page for every fit: road, gravel, mountain (MTB) and time trial (TT) bikes, each with its own frame, cockpit and measurements
// - Indoor bikes (Wahoo KICKR BIKE, Wattbike Atom): no wheels, the bike's own frame and flywheel, the handlebar set
//   straight from the bottom bracket, and each setting also on the bike's own scale ("Setting on the bike")
// - The bike draws itself in when it first comes into view
// - Picking a measurement (diagram, list, arrows, swipe on phones) highlights it and moves the camera to it
// - "Show rider" puts a rider on the bike and pedals, with the knee angle worked out live
// - Fits on the same bike: a new fit on a bike that already has one takes its place, and the earlier ones are kept in its
//   history. Each can be compared with it: its position dashed on the drawing, and what changed beside every measurement
// - More (⋯, next to the title): Delete this bike fit asks first (delete.js), then goes back to Bike fit, where it is gone
(function () {
  var view = document.querySelector('[data-view="bike-fit-detail"]');
  if (!view) return;

  var R = Math.PI / 180;
  var NS = 'http://www.w3.org/2000/svg';
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  var phone = window.matchMedia('(max-width: 639px)');

  // Rider segment lengths (mm) for 173 cm
  var BODY = (window.CD_P && window.CD_P.body) || { femur: 440, tibia: 435, torso: 540, upperArm: 300, forearm: 340, head: 98 };

  // ---------- Fits ----------
  // Geometry in mm and degrees. The measurements on the page are read off this geometry, so they always match the drawing.
  var FITS = {
    road: {
      kind: 'Road bike', bike: 'Scott Addict RC 20', size: 'Bike size 49', location: 'iBike Studio', city: 'Amarante, Portugal',
      date: '14 Jun 2025', ago: 'a year ago', doc: 'Bike-Fit-Augusto-14-06-2025.pdf', uploaded: 'Uploaded a year ago',
      G: { cockpit: 'drop', stack: 512, reach: 375, hta: 72, sta: 74, ht: 120, st: 485, cs: 408, bbDrop: 72, fc: 575, wheel: 340, rim: 300,
        saddleH: 720, saddleFwd: 138, saddleBack: 130, tilt: -1.0, stem: 110, stemAngle: -17, spacers: 20, headset: 8, stemClamp: 40, crank: 170 },
      hipOff: [-14, 46], headOff: [118, 112]
    },
    gravel: {
      kind: 'Gravel bike', bike: 'Scott Addict Gravel 10', size: 'Bike size 49', location: 'Cyclos Bike Studio', city: 'Coimbra, Portugal',
      date: '30 Oct 2026', ago: '3 weeks ago', doc: 'Bike-Fit-Augusto-30-10-2026.pdf', uploaded: 'Uploaded 3 weeks ago',
      // Endurance-leaning geometry: taller stack, longer chainstays, 700x45 tyres, flared drop bar, a little higher at the front than the road bike
      G: { cockpit: 'drop', stack: 556, reach: 372, hta: 70.5, sta: 74, ht: 135, st: 470, cs: 425, bbDrop: 74, forkOffset: 50, wheel: 356, rim: 311, tyreIn: true,
        saddleH: 716, saddleFwd: 138, saddleBack: 130, tilt: -1.0, stem: 90, stemAngle: -6, spacers: 15, headset: 8, stemClamp: 40, crank: 170 },
      hipOff: [-14, 46], headOff: [116, 116],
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
      kind: 'Mountain bike', bike: 'Scott Spark RC', size: 'Bike size M', location: 'ProjectoPEDAL', city: 'Porto, Portugal',
      date: '2 Mar 2026', ago: '8 months ago', doc: 'Bike-Fit-Augusto-02-03-2026.pdf', uploaded: 'Uploaded 8 months ago',
      // 29er XC race bike: slack head angle, 120 mm fork, 760 mm flat bar with the grips swept back
      G: { cockpit: 'flat', stack: 600, reach: 440, hta: 67.2, sta: 76, ht: 100, st: 420, cs: 435, bbDrop: 55, forkOffset: 44, wheel: 372, rim: 318, susp: true,
        saddleH: 712, saddleFwd: 138, saddleBack: 130, tilt: -2.0, stem: 70, stemAngle: -12, spacers: 5, headset: 10, stemClamp: 40, crank: 170, gripBack: 45 },
      hipOff: [-14, 46], headOff: [110, 120]
    },
    tt: {
      kind: 'TT bike', bike: 'Scott Plasma RC', size: 'Bike size S', location: 'Cyclos Bike Studio', city: 'Coimbra, Portugal',
      date: '18 Sep 2026', ago: '2 months ago', doc: 'Bike-Fit-Augusto-18-09-2026.pdf', uploaded: 'Uploaded 2 months ago',
      // UCI time trial position: saddle nose 50 mm behind the bottom bracket, elbows on the pads, forearms on the extensions
      G: { cockpit: 'aero', stack: 500, reach: 410, hta: 72.5, sta: 77.8, ht: 110, st: 470, cs: 405, bbDrop: 70, forkOffset: 45, wheel: 340, rim: 262, disc: true,
        saddleH: 715, saddleFwd: 100, saddleBack: 140, tilt: -1.5, stem: 90, stemAngle: -17, spacers: 15, headset: 8, stemClamp: 40, crank: 165,
        padX: 440, padY: 585, extLen: 330, extAngle: 12 },
      hipOff: [8, 46], headOff: [132, 70]
    },
    // Indoor bikes: the fit is the bike's settings. The handlebar is placed straight from the bottom bracket (barX, barY);
    // set: the same settings on the bike's own scale, shown under each value
    kickr: {
      kind: 'Indoor bike', bike: 'Wahoo KICKR BIKE', size: 'One size, fully adjustable', location: 'Cycling District Studio', city: 'Porto, Portugal',
      date: '16 Nov 2026', ago: 'a week ago', doc: 'Bike-Fit-Augusto-16-11-2026.pdf', uploaded: 'Uploaded a week ago',
      G: { studio: 'kickr', cockpit: 'drop', sta: 73.5, st: 430, bbDrop: 50, wheel: 340,
        saddleH: 718, saddleFwd: 138, saddleBack: 130, tilt: -1.0, barX: 455, barY: 600, stemLen: 110, crank: 170,
        set: { height: '71.8', setback: '6.6', barH: '60.0', barX: '45.5' } },
      hipOff: [-14, 46], headOff: [118, 112]
    },
    wattbike: {
      kind: 'Indoor bike', bike: 'Wattbike Atom', size: 'One size, fully adjustable', location: 'Cycling District Studio', city: 'Porto, Portugal',
      date: '22 Aug 2026', ago: '3 months ago', doc: 'Bike-Fit-Augusto-22-08-2026.pdf', uploaded: 'Uploaded 3 months ago',
      G: { studio: 'wattbike', cockpit: 'drop', sta: 73, st: 400, bbDrop: 50, wheel: 340,
        saddleH: 716, saddleFwd: 138, saddleBack: 130, tilt: -1.5, barX: 470, barY: 615, stemLen: 120, crank: 170,
        set: { height: '14', setback: 'D', barH: '9', barX: 'F' } },
      hipOff: [-14, 46], headOff: [118, 112]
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
    p.stTop = mul(p.stDir, G.st);
    p.sTop = mul(p.stDir, G.saddleH);
    p.sDir = [Math.cos(G.tilt * R), Math.sin(G.tilt * R)];
    p.nose = add(p.sTop, mul(p.sDir, G.saddleFwd));
    p.tail = add(p.sTop, mul(p.sDir, -G.saddleBack));
    p.clamp = add(p.sTop, mul(p.stDir, -44));
    p.spTop = add(p.htTop, mul(p.hUp, G.spacers));
    p.capTop = add(p.spTop, mul(p.hUp, G.headset));
    p.stemC = add(p.capTop, mul(p.hUp, G.stemClamp / 2));
    p.steerTop = add(p.capTop, mul(p.hUp, G.stemClamp + 4));
    p.stemDir = rot([Math.sin(h), Math.cos(h)], G.stemAngle * R);
    p.bar = add(p.stemC, mul(p.stemDir, G.stem));
    p.ttFront = add(p.htTop, mul(p.hDown, 18));
    p.dtFront = add(p.htBot, mul(p.hUp, 22));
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

  // Indoor bikes: the seat mast and saddle as on a bike; the handlebar where the fit puts it, on a stem that slides on a
  // post; feet on the floor instead of wheels (p.rear and p.front are the ends of the feet, for the framing)
  function studioGeo(G, p) {
    p.stDir = [-Math.cos(G.sta * R), Math.sin(G.sta * R)];
    p.stTop = mul(p.stDir, G.st);
    p.sTop = mul(p.stDir, G.saddleH);
    p.sDir = [Math.cos(G.tilt * R), Math.sin(G.tilt * R)];
    p.nose = add(p.sTop, mul(p.sDir, G.saddleFwd));
    p.tail = add(p.sTop, mul(p.sDir, -G.saddleBack));
    p.clamp = add(p.sTop, mul(p.stDir, -44));
    p.floor = G.bbDrop - G.wheel;
    p.bar = [G.barX, G.barY];
    p.postTop = [G.barX - G.stemLen, G.barY - 20];
    p.postBase = G.studio === 'wattbike' ? [410, 150] : [530, p.floor + 100]; // the post leans back towards the rider, as a head tube does
    p.rear = [-560, p.floor]; p.front = [660, p.floor];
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
  function fmt(m, v) { return (v === undefined ? m.v : v).toFixed(m.dec || (m.v % 1 ? 1 : 0)).replace('-', '−'); }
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
    var a = 0.22 + 0.16 * Math.sin(theta + 0.6);
    var ankle = add(pedal, rot([-58, 84], -a));
    var toe = add(pedal, rot([62, -8], -a));
    var heel = add(ankle, rot([-52, -46], -a));
    var knee = ik(hip, ankle, BODY.femur, BODY.tibia, 1);
    return { pedal: pedal, ankle: ankle, toe: toe, heel: heel, knee: knee, kneeAng: angleAt(knee, hip, ankle) };
  }

  // Pick a fit: geometry, measurements, rider pose and camera framing
  function load(id) {
    SET = chain(id); FIT = SET[0];
    G = FIT.G; p = geo(G); M = measurements();
    M.forEach(function (m) { m.set = G.set && G.set[m.key]; });
    CRANK = M.map(function (m) { return m.key; }).indexOf('crank');
    hip = add(p.sTop, FIT.hipOff);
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
    // With the lower torso the head sits further forward and lower, looking up the road
    headC = add(shoulder, G.cockpit === 'drop' ? [FIT.headOff[0] + 16, FIT.headOff[1] - 34] : FIT.headOff);
    var x0 = G.studio ? p.rear[0] - 60 : p.rear[0] - G.wheel - 40, x1 = G.studio ? p.front[0] + 160 : Math.max(p.front[0] + G.wheel, p.extEnd ? p.extEnd[0] + 140 : 0) + 40, y0 = G.bbDrop - G.wheel - 30;
    BOX = { bike: [x0, y0, x1, Math.max(p.sTop[1], p.bar[1], G.padY || 0) + 260], rider: [x0 + 20, y0 + 10, x1 - 20, headC[1] + BODY.head + 50] };
  }

  // ---------- Earlier fits on the same bike ----------
  // An earlier fit worked out with the same code as this one: its measurements, and a drawing of the parts a fit moves
  // (seatpost and saddle, spacers, stem and handlebar)
  var CMP = null; // the one being compared
  function earlier(f) {
    var keep = [G, p], e = { fit: f };
    G = f.G; p = geo(G); e.M = measurements();
    e.svg = ((G.studio ? line(add(p.postTop, [-30, 0]), p.bar) : line(p.htTop, p.spTop) + line(p.spTop, p.steerTop) + line(p.stemC, p.bar)) +
      cockpit() + line(p.stTop, p.clamp) + path(saddle())).replace(/ data-part="[^"]*"| pathLength="1"| style="[^"]*"/g, '').replace(/class="p dr/g, 'class="p');
    G = keep[0]; p = keep[1];
    return e;
  }
  // What changed in measurement i from b to a: "+8", "−1.0", or nothing
  function change(a, b, i) {
    var m = a[i], d = Math.round((m.v - b[i].v) * 10) / 10;
    return d ? (d > 0 ? '+' : '−') + Math.abs(d).toFixed(m.dec || (d % 1 ? 1 : 0)) : '';
  }
  function inUnit(x, m) { return x + (m.unit === '°' ? '°' : ' ' + m.unit); }

  // ---------- SVG ----------
  var stage = view.querySelector('.bf-stage');
  var cardsEl = view.querySelector('.bf-cards');
  var listEl = view.querySelector('.bf-list');
  var toggleEl = view.querySelector('[data-bf-rider]');

  var drawN = 0;
  function dr(delay) { return ' pathLength="1" class="p dr" style="--d:' + (delay !== undefined ? delay : (0.06 * drawN++)).toFixed(2) + 's"'; }
  function line(a, b, part, delay, extra) {
    return '<line x1="' + a[0].toFixed(1) + '" y1="' + (-a[1]).toFixed(1) + '" x2="' + b[0].toFixed(1) + '" y2="' + (-b[1]).toFixed(1) + '"' +
      dr(delay).replace('class="p dr"', 'class="p dr' + (extra ? ' ' + extra : '') + '"') + (part ? ' data-part="' + part + '"' : '') + '/>';
  }
  function path(d, part, delay, extra) {
    return '<path d="' + d + '"' + dr(delay).replace('class="p dr"', 'class="p dr' + (extra ? ' ' + extra : '') + '"') + (part ? ' data-part="' + part + '"' : '') + '/>';
  }
  function wheel(c, i) {
    var disc = G.disc && i === 0; // TT: rear disc wheel
    return '<g class="bf-wheel" data-cx="' + c[0] + '" data-cy="' + (-c[1]) + '">' +
      (disc ? '<circle class="bf-disc" cx="' + c[0].toFixed(1) + '" cy="' + (-c[1]).toFixed(1) + '" r="' + G.wheel + '"/>' : '') +
      '<circle cx="' + c[0].toFixed(1) + '" cy="' + (-c[1]).toFixed(1) + '" r="' + G.wheel + '"' + dr(0.1 + i * 0.15).replace('class="p dr"', 'class="p dr bf-tyre"') + '/>' +
      (G.tyreIn || G.wheel - G.rim > 50 ? '<circle cx="' + c[0].toFixed(1) + '" cy="' + (-c[1]).toFixed(1) + '" r="' + (G.wheel - (G.susp ? 54 : 32)) + '"' + dr(0.2 + i * 0.15).replace('class="p dr"', 'class="p dr bf-tyre-in"') + '/>' : '') +
      '<circle class="bf-rim" cx="' + c[0].toFixed(1) + '" cy="' + (-c[1]).toFixed(1) + '" r="' + G.rim + '"/>' +
      '<circle class="bf-hub" cx="' + c[0].toFixed(1) + '" cy="' + (-c[1]).toFixed(1) + '" r="14"/>' +
    '</g>';
  }
  function saddle() {
    var under = add(p.sTop, mul(perp(p.sDir), -24));
    return 'M' + P(p.tail) + ' L' + P(p.nose) + ' Q' + P(add(under, mul(p.sDir, 70))) + ' ' + P(add(under, mul(p.sDir, -30))) +
      ' Q' + P(add(p.tail, mul(perp(p.sDir), -26))) + ' ' + P(p.tail);
  }
  function fork() {
    if (G.susp) {
      // Suspension fork: stanchions into fatter lowers, with the crown under the head tube
      var mid = lerp(p.htBot, p.forkAxis, 0.48);
      return line(p.htBot, mid, 'fork', 0.75, 'bf-thick') + line(mid, p.forkAxis, 'fork', 0.8, 'bf-fat') + line(p.forkAxis, p.front, 'fork', 0.85) +
        line(add(p.htBot, [-34, -10]), add(p.htBot, [34, 10]), 'fork', 0.75, 'bf-thick');
    }
    return path('M' + P(p.htBot) + ' C' + P(add(p.htBot, mul(p.hDown, 160))) + ' ' + P([p.front[0] - 30, p.front[1] + 70]) + ' ' + P(p.front), 'fork', 0.75);
  }
  function cockpit() {
    var b = p.bar;
    if (G.cockpit === 'drop') return path('M' + P(b) + ' C' + P([b[0] + 40, b[1] + 10]) + ' ' + P([b[0] + 82, b[1] + 8]) + ' ' + P([b[0] + 86, b[1] - 34]) +
      ' C' + P([b[0] + 92, b[1] - 92]) + ' ' + P([b[0] + 70, b[1] - 128]) + ' ' + P([b[0] + 14, b[1] - 128]), 'bar', 1.0);
    if (G.cockpit === 'flat') return line(b, p.grip, 'bar', 1.0) + line(add(p.grip, [-26, 0]), add(p.grip, [26, 0]), 'bar', 1.05, 'bf-fat') +
      line(add(p.grip, [10, 6]), add(p.grip, [78, -22]), 'bar', 1.1); // grip + brake lever
    // Aero: base bar, pad risers, arm pads and the extensions with a ski-tip end
    var tip = add(p.extEnd, rot(mul(p.extDir, 46), 26 * R));
    return path('M' + P(b) + ' L' + P([b[0] + 70, b[1]]) + ' Q' + P([b[0] + 118, b[1]]) + ' ' + P([b[0] + 124, b[1] - 46]), 'bar', 1.0) +
      line([G.padX, b[1]], [G.padX, G.padY - 10], 'pad', 1.05) +
      line([G.padX - 48, G.padY], [G.padX + 48, G.padY], 'pad', 1.1, 'bf-fat') +
      path('M' + P(p.extStart) + ' L' + P(p.extEnd) + ' Q' + P(add(p.extEnd, mul(p.extDir, 24))) + ' ' + P(tip), 'ext', 1.15, 'bf-thick');
  }
  // Indoor bike frame: feet on the floor, the legs and the beam, the post with the sliding stem, and the flywheel
  // (spins with the pedals, as the wheels do). KICKR BIKE: the flywheel behind the cranks; Wattbike: in front, in its housing
  function studioFrame() {
    var f = p.floor + 14, mast = lerp(p.bb, p.stTop, 0.55), atom = G.studio === 'wattbike';
    var fly = atom ? [250, -40] : [-230, -60], r = atom ? 190 : 150;
    var s = '<g class="bf-wheel" data-cx="' + fly[0] + '" data-cy="' + (-fly[1]) + '">' +
      '<circle class="bf-disc" cx="' + fly[0] + '" cy="' + (-fly[1]) + '" r="' + (r + 28) + '"/>' +
      '<circle cx="' + fly[0] + '" cy="' + (-fly[1]) + '" r="' + (r + 28) + '"' + dr(0.1).replace('class="p dr"', 'class="p dr bf-tyre"') + ' data-part="flywheel"/>' +
      '<circle class="bf-rim" cx="' + fly[0] + '" cy="' + (-fly[1]) + '" r="' + r + '"/><circle class="bf-hub" cx="' + fly[0] + '" cy="' + (-fly[1]) + '" r="14"/></g>';
    s += line([p.rear[0] + 40, f], [p.rear[0] + 300, f], 'feet', 0.2, 'bf-fat') + line([p.front[0] - 300, f], [p.front[0] - 40, f], 'feet', 0.25, 'bf-fat');
    if (atom) {
      // One deep beam from the rear foot, under the seat mast, to the flywheel housing and the front foot
      s += path('M' + P([p.rear[0] + 170, f]) + ' C' + P([-300, 60]) + ' ' + P([-140, 80]) + ' ' + P(mast), 'frame', 0.35, 'bf-thick') +
        path('M' + P(mast) + ' C' + P([60, 200]) + ' ' + P([200, 220]) + ' ' + P(p.postBase), 'frame', 0.45, 'bf-thick') +
        line([fly[0] + 90, fly[1] - r - 10], [p.front[0] - 170, f], 'frame', 0.5, 'bf-thick');
    } else {
      // A bike-like frame: the rear leg, the down beam to the front post and its foot, a top beam to the post
      s += path('M' + P([p.rear[0] + 170, f]) + ' C' + P([-380, -120]) + ' ' + P([-120, -20]) + ' ' + P(p.bb), 'frame', 0.35, 'bf-thick') +
        line(p.bb, p.postBase, 'frame', 0.4, 'bf-thick') + line(p.postBase, [p.front[0] - 170, f], 'frame', 0.45, 'bf-thick') +
        line(add(p.stTop, mul(p.stDir, -60)), lerp(p.postBase, p.postTop, 0.55), 'frame', 0.5);
    }
    s += line(p.postBase, p.postTop, 'post', 0.65, 'bf-thick') +
      line(add(p.postTop, [-30, 0]), p.bar, 'stem', 0.9, 'bf-thick') +
      line(p.bb, p.stTop, 'seattube', 0.3, 'bf-thick');
    return s;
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

  var svg, mkEls = [], dimEls = [], partEls = {}, riderEls = {}, crankEls = {};
  function build() {
    drawN = 0;
    partEls = {};
    var d0 = dims(-1.0);
    var aero = G.cockpit === 'aero';
    var bike = G.studio ? studioFrame() + cockpit() +
      line(p.stTop, p.clamp, 'seatpost', 0.9) +
      path(saddle(), 'saddle', 1.05) +
      '<circle cx="0" cy="0" r="100"' + dr(0.5).replace('class="p dr"', 'class="p dr bf-ring"') + '/>' +
      '<g class="bf-crank" data-part="crank"><line class="p" data-part="crank" x1="0" y1="0" x2="0" y2="0"/><line class="p bf-pedal" data-part="crank" x1="0" y1="0" x2="0" y2="0"/></g>' +
      '<circle class="bf-bbdot" cx="0" cy="0" r="12"/>' : '' +
      wheel(p.rear, 0) + wheel(p.front, 1) +
      line(p.rear, p.bb, 'chainstay', 0.35) +
      line(p.rear, add(p.stTop, mul(p.stDir, -26)), 'seatstay', 0.45) +
      line(p.bb, p.stTop, 'seattube', 0.3, aero ? 'bf-thick' : '') +
      line(p.stTop, p.ttFront, 'toptube', 0.55) +
      line(p.bb, p.dtFront, 'downtube', 0.4, aero || G.susp ? 'bf-thick' : '') +
      line(p.htBot, p.htTop, 'headtube', 0.65, 'bf-thick') +
      fork() +
      line(p.htTop, p.spTop, 'spacers', 0.85, 'bf-thick') +
      line(p.spTop, p.steerTop, 'stem', 0.9) +
      line(p.stemC, p.bar, 'stem', 0.95, 'bf-thick') +
      cockpit() +
      line(p.stTop, p.clamp, 'seatpost', 0.9, G.susp ? 'bf-thick' : '') +
      path(saddle(), 'saddle', 1.05) +
      '<circle cx="0" cy="0" r="' + (G.susp ? 70 : 100) + '"' + dr(0.5).replace('class="p dr"', 'class="p dr bf-ring"') + '/>' +
      '<g class="bf-crank" data-part="crank"><line class="p" data-part="crank" x1="0" y1="0" x2="0" y2="0"/><line class="p bf-pedal" data-part="crank" x1="0" y1="0" x2="0" y2="0"/></g>' +
      '<circle class="bf-bbdot" cx="0" cy="0" r="12"/>';

    var dimsHtml = d0.map(function (d, i) { return '<g class="bf-dim" data-i="' + i + '">' + dimSvg(d) + '</g>'; }).join('');
    var marks = d0.map(function (d, i) {
      return '<g class="bf-mk" data-i="' + i + '"><g class="bf-mk-in"><circle r="11"/><text dy="0.35em">' + (i + 1) + '</text></g></g>';
    }).join('');
    var rider = function (far) {
      return '<g class="bf-rider' + (far ? ' bf-rider--far' : '') + '">' +
        (far ? '' : '<path class="bf-limb bf-torso" data-r="torso"/><path class="bf-limb bf-arm" data-r="upper"/><path class="bf-limb bf-arm" data-r="fore"/>' +
          '<circle class="bf-head" data-r="head" r="' + BODY.head + '"/>') +
        '<path class="bf-limb bf-thigh" data-r="thigh"/><path class="bf-limb bf-shin" data-r="shin"/><path class="bf-limb bf-foot" data-r="foot"/>' +
        '<path class="bf-bone" data-r="bones"/>' +
        (far ? '' : '<path class="bf-knee-arc" data-r="arc"/><text class="bf-knee-label" data-r="label"></text>') +
        '</g>';
    };
    stage.innerHTML = '<svg class="bf-svg" xmlns="' + NS + '" role="img" aria-label="Diagram of your ' + FIT.kind.toLowerCase() + ' with the fit measurements">' +
      '<defs>' +
        '<pattern id="bf-grid" width="50" height="50" patternUnits="userSpaceOnUse"><path class="bf-grid-line" d="M50 0H0V50"/></pattern>' +
        '<filter id="bf-glow" filterUnits="userSpaceOnUse" x="-3000" y="-3000" width="6000" height="6000"><feGaussianBlur stdDeviation="6" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>' +
      '</defs>' +
      '<rect class="bf-grid" x="-3000" y="-3000" width="6000" height="6000" fill="url(#bf-grid)"/>' +
      '<line class="bf-ground" x1="-1400" y1="' + (G.wheel - G.bbDrop) + '" x2="1700" y2="' + (G.wheel - G.bbDrop) + '"/>' +
      rider(true) + '<g class="bf-ghost" aria-hidden="true"></g><g class="bf-bike">' + bike + '</g>' + rider(false) +
      '<g class="bf-dims">' + dimsHtml + '</g><g class="bf-marks">' + marks + '</g></svg>';

    svg = stage.querySelector('svg');
    mkEls = [].slice.call(svg.querySelectorAll('.bf-mk'));
    dimEls = [].slice.call(svg.querySelectorAll('.bf-dim'));
    svg.querySelectorAll('[data-part]').forEach(function (el) {
      (partEls[el.dataset.part] = partEls[el.dataset.part] || []).push(el);
    });
    ['near', 'far'].forEach(function (k) {
      var g = svg.querySelector(k === 'far' ? '.bf-rider--far' : '.bf-rider:not(.bf-rider--far)'), o = {};
      g.querySelectorAll('[data-r]').forEach(function (el) { o[el.dataset.r] = el; });
      riderEls[k] = o;
    });
    crankEls.arm = svg.querySelector('.bf-crank .p:not(.bf-pedal)');
    crankEls.pedal = svg.querySelector('.bf-pedal');
    crankEls.dim = dimEls[CRANK];
    mkPos = d0.map(function (d) { return d.mk; });
    vb = null;
    setCrank(-1.0);
  }

  // ---------- Crank + rider pose ----------
  var mkPos = [];
  function seg(a, b) { return 'M' + P(a) + ' L' + P(b); }
  function setCrank(theta) {
    var pedal = [G.crank * Math.cos(theta), G.crank * Math.sin(theta)];
    crankEls.arm.setAttribute('x2', pedal[0].toFixed(1)); crankEls.arm.setAttribute('y2', (-pedal[1]).toFixed(1));
    crankEls.pedal.setAttribute('x1', (pedal[0] - 46).toFixed(1)); crankEls.pedal.setAttribute('y1', (-pedal[1]).toFixed(1));
    crankEls.pedal.setAttribute('x2', (pedal[0] + 46).toFixed(1)); crankEls.pedal.setAttribute('y2', (-pedal[1]).toFixed(1));
    var d = dCrank(theta);
    crankEls.dim.innerHTML = dimSvg(d);
    mkPos[CRANK] = d.mk;
    placeMark(CRANK);
  }
  function pose(theta) {
    setCrank(theta);
    ['near', 'far'].forEach(function (k) {
      var e = riderEls[k], l = legAt(k === 'far' ? theta + Math.PI : theta);
      e.thigh.setAttribute('d', seg(hip, l.knee));
      e.shin.setAttribute('d', seg(l.knee, l.ankle));
      e.foot.setAttribute('d', 'M' + P(l.heel) + ' L' + P(l.toe));
      var bones = seg(hip, l.knee) + seg(l.knee, l.ankle) + seg(l.heel, l.toe);
      if (k === 'near') {
        bones += seg(hip, shoulder) + seg(shoulder, elbow) + seg(elbow, hand);
        e.torso.setAttribute('d', seg(hip, shoulder));
        e.upper.setAttribute('d', seg(shoulder, elbow));
        e.fore.setAttribute('d', seg(elbow, hand));
        e.head.setAttribute('cx', headC[0].toFixed(1)); e.head.setAttribute('cy', (-headC[1]).toFixed(1));
        // Knee angle arc + live label
        var r0 = 96, u = unit(sub(hip, l.knee)), v = unit(sub(l.ankle, l.knee));
        var s0 = add(l.knee, mul(u, r0)), s1 = add(l.knee, mul(v, r0));
        var sweep = u[0] * v[1] - u[1] * v[0] > 0 ? 1 : 0;
        e.arc.setAttribute('d', 'M' + P(s0) + ' A' + r0 + ' ' + r0 + ' 0 0 ' + sweep + ' ' + P(s1));
        var mid = unit(add(u, v)), lp = add(l.knee, mul(mid, -150));
        e.label.setAttribute('x', lp[0].toFixed(1)); e.label.setAttribute('y', (-lp[1]).toFixed(1));
        e.label.textContent = Math.round(l.kneeAng) + '°';
      }
      e.bones.setAttribute('d', bones);
    });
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
          '<span class="bf-tip-wrap"><button class="bf-info-btn" type="button" aria-label="About ' + m.label.toLowerCase() + '" aria-describedby="bf-tip-' + i + '">' +
            CD_ICON('info', 'text-body-subtle') +
          '</button><span class="tooltip-wide bf-tip" role="tooltip" id="bf-tip-' + i + '">' + m.desc + '</span></span></div>' +
        '<div class="bf-values"><div class="bf-value"><b>' + fmt(m) + '</b><span>' + m.unit + '</span></div>' + was(m, i) + '</div>' +
        (m.set ? '<p class="bf-set">Setting on the bike: <b>' + m.set + '</b></p>' : '') +
        '<p class="bf-card-desc">' + m.desc + '</p></div>';
    }).join('');
    listEl.innerHTML = M.map(function (m, i) {
      return '<button class="bf-li" type="button" data-i="' + i + '" aria-pressed="false">' +
        '<span class="bf-num">' + (i + 1) + '</span><span class="bf-li-label">' + m.label + '</span>' +
        (CMP && change(M, CMP.M, i) ? '<span class="bf-delta">' + change(M, CMP.M, i) + '</span>' : '') +
        '<span class="bf-li-val">' + inUnit(fmt(m), m) + '</span></button>';
    }).join('');
    var dots = view.querySelector('.bf-dots');
    if (dots) dots.innerHTML = M.map(function () { return '<span></span>'; }).join('');
  }

  var sel = 0, theta = -1.0, rider = false, counting = 0;
  function countUp(i) {
    cancelAnimationFrame(counting);
    var b = cardsEl.children[i].querySelector('b'), m = M[i];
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
    view.querySelector('#bf-live').textContent = M[i].label + ': ' + fmt(M[i]) + ' ' + M[i].unit;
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
    svg.querySelectorAll('.bf-wheel').forEach(function (w) {
      w.querySelector('.bf-rim').setAttribute('transform', 'rotate(' + wa.toFixed(1) + ' ' + w.dataset.cx + ' ' + w.dataset.cy + ')');
    });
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
      svg.querySelectorAll('.bf-rim').forEach(function (r) { r.removeAttribute('transform'); });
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
    if (!window.__cdRouter) document.title = 'Passport · Bike fit · ' + FIT.bike + ' - CD Coach';
  }
  // ---------- Fits on this bike ----------
  // This fit and the earlier ones, each with how many measurements changed from the one before it. Compare shows an
  // earlier fit against this one, and the line beside Show rider says which one is dashed, with a button to stop
  var histEl = view.querySelector('[data-bf-history]'), keyEl = view.querySelector('[data-bf-compare]');
  function history() {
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
  histEl.addEventListener('click', function (e) {
    var b = e.target.closest('[data-bf-cmp]');
    if (b) compare(b.hasAttribute('data-on') ? 0 : +b.dataset.bfCmp, true);
  });
  keyEl.querySelector('button').addEventListener('click', function () { compare(0); stage.focus({ preventScroll: true }); });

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
    built = true; current = id; CMP = null; keyEl.hidden = true;
    load(id);
    fillInfo();
    build();
    cards();
    history();
    sel = 0; theta = -1.0;
    // A different bike draws itself in again
    drawn = false; stage.classList.remove('is-in');
    setRider(true);
    select(0, { instant: true, force: true });
    if (visible || !('IntersectionObserver' in window)) requestAnimationFrame(reveal);
  }
  window.__bfRender = render;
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
  render(window.__cdRouter ? null : new URLSearchParams(location.search).get('fit'));
})();
