// Workout modal (web app, prototype only): the redesign of the window that opens for a ride. Opened from Admin tools >
// Workout example. It opens for a ride that was done, is planned or was missed, and also from a ride's Coach's note in Coach. Everything in it is an example: the rider is Augusto (FTP 250 w, LTHR 174 bpm,
// max HR 195 bpm, as in the Passport) and the rides come from fixed seeds, so every visit shows the same ones.
//
// One ride is one object (RIDES, by id) and the window is drawn from it (render):
//   done     a recovery ride that came out surgier than planned, with a route, a plan, similar rides and Coach's note
//   planned  tomorrow's VO2 max: what to do, its steps, Modify with Coach, the .zwo file
//   missed   a ride that didn't happen: the same page, with no platforms
//   indoor   a MyWhoosh race: its result, no map, no plan
//   nopower  a ride with a heart rate strap and no power meter: everything by heart rate
//   mountain a long ride over hills, with its climbs, which are found in the ride itself (climbsOf)
// Every number that appears in more than one place comes from the same streams (one sample every 5 s), so they always agree.
// cdWorkout.open(id, opener) opens one; any button with data-workout="id" that opens the window does too.
(function () {
  if (!document.body || document.getElementById('workout-modal')) return;
  var ICON = window.CD_ICON || function () { return ''; };

  // ---------- Coach's answer, written out (Augusto, 2026-12-21: "mais smooth") ----------
  // Shared by Coach's page, the panel (coach.js) and this window's chat, so they all write the same way.
  // write(body, o): what is in body comes one word after another, each fading in from a slight blur (.coach-w), with a
  //   short breath after a sentence; what isn't text (a card) rises in whole. The words stay inline text, so a line breaks
  //   where it will in the end and nothing written moves. A long answer is written faster: about 2s of words at most.
  //   o.moved(): there is something new, o.done(): all of it is in. stop(): what wasn't written goes, the rest stays
  // rise(el, late): an element of the chat comes in, late ms after
  // follow(box, slack): the scroller glides to its end as the text grows, a little behind it, instead of jumping a line at a
  //   time. It lets go when the rider scrolls up and takes over again within slack px of the end
  // With reduced motion the words come without the fade and the scroller jumps.
  window.cdPen = (function () {
    var calm = window.matchMedia('(prefers-reduced-motion: reduce)'), FADE = 420; // --duration-slow
    function rise(el, late) {
      el.style.setProperty('--late', (late || 0) + 'ms');
      el.classList.add('coach-rise');
      el.addEventListener('animationend', function (e) { if (e.target === el) { el.classList.remove('coach-rise'); el.style.removeProperty('--late'); } });
    }
    function write(body, o) {
      var steps = [], texts = [], hid = [], i = 0, at = 0, timer = 0, words = 0, t0 = performance.now();
      var hide = function (el) { el.hidden = true; hid.push(el); };
      [].slice.call(body.children).forEach(function (b) {
        hide(b);
        if (!/^(P|H[1-6]|UL|OL)$/.test(b.tagName)) { steps.push({ el: b, card: true }); return; }
        [].forEach.call(b.querySelectorAll('li'), hide);
        var w = document.createTreeWalker(b, NodeFilter.SHOW_TEXT), nodes = [], n;
        while ((n = w.nextNode())) if (n.nodeValue.trim()) nodes.push(n);
        nodes.forEach(function (node) { // the text node stays, empty, and gets its text back at the end (i18n.js knows it by itself)
          var x = { node: node, spans: [] };
          node.nodeValue.match(/\s*\S+\s*/g).forEach(function (word) {
            var s = document.createElement('span');
            s.className = 'coach-w'; s.textContent = word; s.hidden = true;
            node.parentNode.insertBefore(s, node);
            x.spans.push(s); words++;
            steps.push({ el: s, block: b, li: node.parentNode.closest('li'), end: /[.!?:]\s*$/.test(word) });
          });
          node.nodeValue = '';
          texts.push(x);
        });
      });
      var pace = Math.min(20, 1800 / Math.max(1, words));
      steps.forEach(function (s, k) { // when each one comes, in ms
        var before = steps[k - 1];
        if (before) at += before.card ? 200 : s.block !== before.block ? 110 : before.end ? pace * 3.5 : pace;
        s.at = at;
      });
      function plain() { // plain text again, with the words that were written
        texts.forEach(function (x) {
          x.node.nodeValue = x.spans.map(function (s) { return s.hidden ? '' : s.textContent; }).join('');
          x.spans.forEach(function (s) { s.remove(); });
        });
        [].forEach.call(body.querySelectorAll('.coach-li'), function (li) { li.classList.remove('coach-li'); if (!li.className) li.removeAttribute('class'); });
      }
      (function tick() { // by the clock, so a slow frame or a tab in the background catches up
        var now = performance.now() - t0, more = false;
        while (i < steps.length && steps[i].at <= now) {
          var s = steps[i++];
          more = true; s.el.hidden = false;
          if (s.card) rise(s.el); else { s.block.hidden = false; if (s.li && s.li.hidden) { s.li.hidden = false; s.li.classList.add('coach-li'); } }
        }
        if (more) o.moved();
        timer = i < steps.length ? setTimeout(tick, Math.max(4, steps[i].at - now)) : setTimeout(function () { plain(); o.done(); }, calm.matches ? 0 : FADE);
      })();
      return { stop: function () { clearTimeout(timer); plain(); hid.forEach(function (el) { if (el.hidden) el.remove(); }); } };
    }
    function follow(box, slack) {
      var stick = true, raf = 0, at = 0, then = 0, last = 0;
      var end = function () { return box.scrollHeight - box.clientHeight; };
      function step(now) {
        raf = 0; if (!stick) return;
        var to = end(); at += (to - at) * (1 - Math.exp(-Math.max(1, now - then) / 110)); then = now;
        if (to - at < .5) at = to;
        box.scrollTop = at; last = box.scrollTop;
        if (at < to) raf = requestAnimationFrame(step);
      }
      return {
        start: function () { stick = true; },
        halt: function () { cancelAnimationFrame(raf); raf = 0; },
        go: function () {
          if (!stick || raf) return;
          if (calm.matches || document.hidden) { box.scrollTop = box.scrollHeight; last = box.scrollTop; return; }
          at = last = box.scrollTop; then = performance.now(); raf = requestAnimationFrame(step);
        },
        scrolled: function () {
          var t = box.scrollTop, left = end() - t;
          if (left < 2 || t > last + 1 && left < slack) stick = true; else if (t < last - 1) stick = false;
          last = t;
        }
      };
    }
    return { write: write, rise: rise, follow: follow };
  })();

  // ---------- The rider ----------
  var FTP = 250, LTHR = 174, KG = 60, STEP = 5;
  // Where each zone starts, by the Passport's rule (power-profile.js): the value after the previous zone's last
  var PZ = [0, 139, 189, 226, 264, 301, 376], HZ = [0, 142, 156, 165, 175];
  var COLORS = ['zone-gray', 'zone-blue', 'zone-emerald', 'zone-amber', 'zone-orange', 'zone-red', 'chart-power'].map(function (c) { return 'var(--color-' + c + ')'; });
  var zoneOf = function (floors, v) { for (var i = floors.length - 1; i > 0; i--) if (v >= floors[i]) return i; return 0; };
  var pzone = function (w) { return zoneOf(PZ, w); }, hzone = function (b) { return zoneOf(HZ, b); };
  var ZNAMES = ['active recovery', 'endurance', 'tempo', 'threshold', 'VO2 max', 'anaerobic', 'neuromuscular'];
  // The app's types for a ride (activityModal.category): name, the zone that gives its colour, the zones it is made of
  var TYPES = [['Recovery', 0, [0]], ['Endurance', 1, [0, 1]], ['Tempo', 2, [2]], ['Sweet spot', 3, [2, 3]], ['Threshold', 3, [3]], ['VO₂max', 4, [4]], ['Anaerobic', 5, [5]],
    ['Sprint', 6, [6]], ['Race', 5, [3, 4, 5, 6]], ['Group ride', 2, [1, 2, 3]], ['Test', 3, [3, 4]], ['Other', 0, []]];
  var typeOf = function (name) { return TYPES.filter(function (t) { return t[0] === name; })[0]; };

  // ---------- Helpers ----------
  var pad = function (n) { return (n < 10 ? '0' : '') + n; };
  var dur = function (s) {
    s = Math.round(s);
    var h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), x = s % 60;
    return h ? h + 'h' + pad(m) + 'm' : m ? m + 'm' + (x ? pad(x) + 's' : '') : x + 's';
  };
  var clock = function (s) { s = Math.round(s); return Math.floor(s / 3600) + ':' + pad(Math.floor(s % 3600 / 60)) + ':' + pad(s % 60); };
  var cdur = function (s) { return s < 60 ? s + 's' : s < 3600 ? s / 60 + 'm' : s / 3600 + 'h'; };
  var thousands = function (n) { return String(Math.round(n)).replace(/\B(?=(\d{3})+$)/g, ','); };
  var sum = function (a) { return a.reduce(function (s, v) { return s + v; }, 0); };
  var clamp = function (v, a, b) { return Math.min(b, Math.max(a, v)); };
  var seed = 0;
  var rnd = function () { seed |= 0; seed = seed + 0x6D2B79F5 | 0; var t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  var between = function (a, b) { return a + (b - a) * rnd(); };

  // ---------- Rides from a seed ----------
  // The steady power that would have cost the same: 30 s rolling average, to the fourth
  var np = function (arr) {
    var k = 30 / STEP, out = 0, run = 0;
    arr.forEach(function (v, i) { run += v; if (i >= k) run -= arr[i - k]; out += Math.pow(run / Math.min(k, i + 1), 4); });
    return Math.pow(out / arr.length, .25);
  };
  // The streams of a ride from its intervals ([type, seconds, avg w, NP, max w, avg HR, max HR, cadence, TL, start]), brought to
  // the ride's own totals (o): average power, average and highest heart rate, cadence, distance, climbing, the lowest W′bal
  function streams(R, o) {
    var n = R.n = Math.ceil(R.total / STEP), iv = R.iv, S = { power: [], hr: [], cadence: [], speed: [], elevation: [], wbal: [] }, stopped = [], of = [], bi = 0, free = 0, i;
    (o.stops || []).forEach(function (x) { for (var j = 0; j < x[1]; j++) stopped[x[0] + j] = true; }); // [first sample, how many]
    for (i = 0; i < n; i++) {
      var s = i * STEP; while (bi < iv.length - 1 && s >= iv[bi][9] + iv[bi][1]) bi++;
      var r = iv[bi], burst = r[1] < 40; of.push(bi);
      free = burst ? 0 : free ? free - 1 : rnd() < o.coast ? Math.round(between(2, 7)) : 0; // freewheeling: a few samples in a row
      S.power.push(stopped[i] || free ? 0 : burst ? r[2] * (1.22 - .44 * (s - r[9]) / r[1]) : r[2] * between(1 - o.noise, 1 + o.noise));
    }
    iv.forEach(function (r, j) { // each interval keeps its average
      var got = 0, k = 0; S.power.forEach(function (v, x) { if (of[x] === j && !stopped[x]) { got += v; k++; } });
      if (got) S.power.forEach(function (v, x) { if (of[x] === j) S.power[x] = v * r[2] * k / got; });
    });
    var moving = n - sum((o.stops || []).map(function (x) { return x[1]; })), steady = 0, rest = 0;
    S.power.forEach(function (v, x) { if (iv[of[x]][1] < 40) rest += v; else steady += v; });
    S.power = S.power.map(function (v, x) { return Math.round(iv[of[x]][1] < 40 ? v : v * (o.power * moving - rest) / steady); });
    var hr = Math.min(118, o.hr - 20), wb = 20000, slope = 0;
    for (i = 0; i < n; i++) {
      var p = S.power[i];
      hr += (98 + p * .3 + i / n * 9 - hr) * (STEP / 32);
      wb = clamp(p > FTP ? wb - (p - FTP) * STEP : wb + (FTP - p) * STEP * (20000 - wb) / 20000 * .35, 0, 20000);
      S.hr.push(hr + between(-1.5, 1.5)); S.wbal.push(wb / 200);
      S.cadence.push(p === 0 ? 0 : (iv[of[i]][1] < 40 ? 93 : 82) + between(-8, 8));
      var t = i * STEP; S.elevation.push(38 * Math.sin(t / 900) + 22 * Math.sin(t / 260 + 1) + 9 * Math.sin(t / 75));
      slope = i ? S.elevation[i] - S.elevation[i - 1] : 0;
      S.speed.push(stopped[i] ? 0 : Math.max(6, (p === 0 ? 20 : 17 + p * .055) - slope * 4 + between(-2, 2)));
    }
    S.hr = pulse(S.hr, o.hr, o.top);
    var turning = S.cadence.filter(Boolean), cad = o.cadence - sum(turning) / turning.length;
    S.cadence = S.cadence.map(function (v) { return v ? Math.round(v + cad) : 0; });
    var k = o.km * 3600 / STEP / sum(S.speed); S.speed = S.speed.map(function (v) { return +(v * k).toFixed(1); });
    var gain = 0; S.elevation.forEach(function (v, x) { if (x) gain += Math.max(0, v - S.elevation[x - 1]); });
    var low = Math.min.apply(null, S.elevation); S.elevation = S.elevation.map(function (v) { return 4 + (v - low) * o.climb / gain; });
    var least = Math.min.apply(null, S.wbal); S.wbal = S.wbal.map(function (v) { return Math.round(100 - (100 - v) * (100 - o.wbal) / (100 - least)); });
    if (o.temp) S.temp = S.power.map(function (v, x) { return +(o.temp[0] + o.temp[1] * (x / (n - 1) - .5) + .3 * Math.sin(x / 70)).toFixed(1); }); // [on average, how much it changes from start to end]
    settle(R, S, stopped);
  }
  // Heart rate brought to the average and the top as given
  function pulse(arr, avg, top) {
    for (var i = 0; i < 6; i++) { var m = sum(arr) / arr.length, up = (top - avg) / (Math.max.apply(null, arr) - m); arr = arr.map(function (v) { return avg + (v - m) * (v > m ? up : 1); }); }
    return arr.map(function (v) { return Math.round(v); });
  }
  // What follows from the streams: the distance at every sample, the intervals' heart rate, the time in zones
  function settle(R, S, stopped) {
    R.s = S; R.dist = [0]; S.speed.forEach(function (v) { R.dist.push(R.dist[R.dist.length - 1] + v * STEP / 3600); });
    R.iv.forEach(function (r) {
      if (r[5]) return;
      var a = Math.floor(r[9] / STEP), own = S.hr.slice(a, Math.max(a + 1, Math.ceil((r[9] + r[1]) / STEP)));
      if (!own.length) own = [S.hr[R.n - 1]];
      r[5] = Math.round(sum(own) / own.length); r[6] = Math.max.apply(null, own);
    });
    R.pz = times(S.power, PZ, stopped); R.hz = times(S.hr, HZ, stopped);
  }
  // A ride over hills, from its road (o.road: [km, metres up, the power kept from there]): the slope and the power give the speed
  // (rider and bike, 69 kg), and the intervals are cut from the streams. o.rests: [km, samples stopped], o.bursts: [km, samples, w]
  function hills(R, o) {
    var S = { power: [], hr: [], cadence: [], speed: [], elevation: [], wbal: [], temp: [] }, road = o.road, end = road[road.length - 1][0], base = road[0][1], stopped = [], cuts = [[0]], gone = 0;
    var km = 0, v = 8, k = 0, free = 0, burst = 0, hr = 96, wb = 20000, rests = o.rests.slice(), bursts = o.bursts.slice();
    var line = function (x) { x = clamp(x, 0, end); var j = 1; while (x > road[j][0]) j++; var a = road[j - 1], b = road[j]; return a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0]); };
    var high = function (x) { return (line(x - .25) + line(x) + line(x + .25)) / 3 + 5 * Math.sin(x * 2.1) + 2.5 * Math.sin(x * 5.3); };
    var add = function (p, speed, cad) {
      hr += ((p || speed ? 98 : 84) + p * .33 - hr) * (STEP / 34);
      wb = clamp(p > FTP ? wb - (p - FTP) * STEP : wb + (FTP - p) * STEP * (20000 - wb) / 20000 * .35, 0, 20000);
      S.power.push(Math.round(p)); S.speed.push(+speed.toFixed(1)); S.cadence.push(Math.round(cad)); S.hr.push(hr + between(-1.5, 1.5)); S.wbal.push(Math.round(wb / 200)); S.elevation.push(high(km));
      gone += speed ? 1 : 0; S.temp.push(+(o.temp[0] + o.temp[1] * S.power.length / 3300 - (high(km) - base) * .0065).toFixed(1)); // colder higher up
      km += S.speed[S.speed.length - 1] * STEP / 3600;
    };
    while (km < end) {
      if (rests.length && km >= rests[0][0]) { cuts.push([S.power.length, true]); for (var j = rests.shift()[1]; j > 0; j--) { stopped[S.power.length] = true; add(0, 0, 0); } cuts.push([S.power.length]); v = 8; }
      if (km >= road[k + 1][0]) { k++; cuts.push([S.power.length]); }
      if (bursts.length && km >= bursts[0][0]) { burst = bursts.shift(); cuts.push([S.power.length]); }
      var slope = (high(km + .05) - high(km - .05)) / 100, down = slope < -.025, want = road[k][2], lo = 0, top = 25, p;
      free = free ? free - 1 : rnd() < (down ? .45 : .012) ? Math.round(between(2, down ? 9 : 4)) : 0; // freewheeling
      p = free ? 0 : want * (down ? .75 : clamp(1 + slope * (want > 170 ? 1.6 : 5), .85, 1.2)) * between(.87, 1.13);
      if (burst) { p = burst[2] * between(.94, 1.06); if (!--burst[1]) { burst = 0; cuts.push([S.power.length + 1]); } }
      for (var j2 = 0; j2 < 22; j2++) { var m = (lo + top) / 2; if (m * (69 * 9.81 * (slope + .008) + .2 * m * m) < p * .97) lo = m; else top = m; }
      v += (clamp(lo * 3.6, 7, 52) - v) * .3;
      add(p, v, p ? (slope > .03 ? 76 : 88) + between(-6, 6) : 0);
    }
    R.n = S.power.length; R.total = R.n * STEP; R.moving = gone * STEP; S.hr = pulse(S.hr, o.hr, o.top); S.elevation = S.elevation.map(function (e) { return +e.toFixed(1); });
    R.iv = [];
    cuts.forEach(function (c, x) {
      var b = cuts[x + 1] ? cuts[x + 1][0] : R.n, parts = Math.ceil((b - c[0]) / 130); if (c[1]) return; // a long stretch is cut in pieces of ten minutes or so
      for (var i = 0; i < parts; i++) {
        var a = Math.round(c[0] + (b - c[0]) * i / parts), z = Math.round(c[0] + (b - c[0]) * (i + 1) / parts), w = S.power.slice(a, z), turn = S.cadence.slice(a, z).filter(Boolean), avg = Math.round(sum(w) / w.length), N = Math.round(np(w)), s = (z - a) * STEP;
        R.iv.push([avg >= 175 ? 'Work' : 'Recovery', s, avg, s < 40 ? null : N, Math.round(Math.max.apply(null, w) * 1.12), 0, 0, turn.length ? Math.round(sum(turn) / turn.length) : 0, s < 40 ? null : Math.round(s * Math.pow(N / FTP, 2) / 36), a * STEP]);
      }
    });
    settle(R, S, stopped);
  }
  // The climbs, found in the ride itself as a bike computer does: at least 500 m long and 3% on average, and big enough together (metres
  // × gradient from 8000, about 80 m up). A dip of less than 25 m, or a flat of less than 1.5 km, doesn't end one
  function climbsOf(R) {
    var E = R.s.elevation, D = R.dist, out = [], a = 0, top = 0, grade = function (x, y) { return (E[y] - E[x]) / (D[y] - D[x] || 1) / 10; };
    var by = function (i, km, way) { var j = i; while (j > 0 && j < R.n - 1 && Math.abs(D[j] - D[i]) < km) j += way; return j; };
    var close = function () {
      var look = clamp((D[top] - D[a]) / 8, .3, 1); // the flat before and after isn't part of it
      while (a < top && grade(a, by(a, look, 1)) < 2.5) a++; while (top > a && grade(by(top, look, -1), top) < 2.5) top--;
      var km = D[top] - D[a], g = km ? grade(a, top) : 0;
      if (km >= .5 && g >= 3 && km * 1000 * g >= 8000) { var x = stretch(R, a, top + 1); out.push({ a: a, b: top + 1, from: D[a], km: km, grade: g, up: E[top] - E[a], time: x.time, power: x.power, hr: x.hr }); }
    };
    for (var i = 1; i < R.n; i++) {
      if (E[i] > E[top]) top = i;
      else if (top === a && E[i] <= E[a]) a = top = i;
      else if (E[top] - E[i] > 25 || D[i] - D[top] > 1.5) { close(); a = top = i; }
    }
    close();
    return out;
  }
  function times(arr, floors, skip) { var out = floors.map(function () { return 0; }); arr.forEach(function (v, i) { if (!skip[i]) out[zoneOf(floors, v)] += STEP; }); return out; }
  // A stretch of the ride, from one sample to another: what the card beside the map says
  function stretch(R, a, b) {
    var S = R.s, cut = function (k) { return S[k].slice(a, b); }, avg = function (list) { return list.length ? sum(list) / list.length : 0; };
    var moving = cut('speed').filter(function (v) { return v > 0; }).length, km = R.dist[b] - R.dist[a], up = 0;
    for (var i = a + 1; i < b; i++) up += Math.max(0, S.elevation[i] - S.elevation[i - 1]);
    return { time: moving * STEP, span: (b - a) * STEP, km: km, up: up, speed: moving ? km / (moving * STEP / 3600) : 0, hr: avg(cut('hr')), hrTop: Math.max.apply(null, cut('hr')),
      power: R.noPower ? 0 : sum(cut('power')) / Math.max(1, moving), powerTop: R.noPower ? 0 : Math.max.apply(null, cut('power')), cadence: avg(cut('cadence').filter(Boolean)) };
  }
  // The best average for each duration of the curves
  var CD = [1, 2, 5, 10, 15, 20, 30, 45, 60, 90, 120, 180, 300, 480, 600, 720, 1200, 1800, 2700, 3600, 5400, 7200];
  function bests(arr, total, peak) {
    var last = Infinity;
    return CD.map(function (s) {
      if (s > total) return null;
      var k = Math.max(1, Math.round(s / STEP)), run = 0, best = 0;
      arr.forEach(function (v, i) { run += v; if (i >= k) run -= arr[i - k]; if (i >= k - 1) best = Math.max(best, run / k); });
      if (peak && s < 5) best = peak * (s === 1 ? 1 : .97);
      return last = Math.min(last, Math.round(best));
    });
  }
  // The best over 90 days, a year and of all time (power: the Passport's power curve)
  var BEST = {
    power: { d90: [740, 725, 680, 622, 579, 532, 461, 410, 378, 357, 345, 327, 307, 291, 284, 278, 263, 256, 248, 242, 229, 219],
      y1: [758, 743, 697, 636, 591, 543, 470, 417, 384, 363, 350, 331, 310, 294, 287, 281, 266, 259, 251, 245, 232, 222],
      all: [778, 762, 715, 650, 603, 554, 479, 425, 390, 368, 355, 335, 313, 298, 291, 285, 269, 262, 253, 247, 235, 225] },
    hr: { d90: [193, 193, 193, 192, 192, 192, 191, 191, 190, 189, 188, 187, 186, 184, 183, 182, 179, 177, 175, 174, 170, 164],
      y1: [194, 194, 194, 193, 193, 193, 192, 192, 191, 190, 189, 188, 187, 185, 184, 183, 180, 178, 176, 175, 171, 165],
      all: [195, 195, 195, 194, 194, 194, 193, 193, 192, 191, 190, 189, 188, 186, 185, 184, 181, 179, 177, 176, 172, 167] }
  };
  var RANGES = [['d90', '90 days', '90-day best'], ['y1', '1 year', '1-year best'], ['all', 'All-time', 'All-time best']];
  var BEST_DATES = { d90: ['11 Oct 2026', '27 Sep 2026', '8 Nov 2026', '18 Sep 2026'], y1: ['18 Apr 2026', '14 Jun 2026', '5 Jul 2026', '19 Jul 2026'] };
  BEST_DATES.all = BEST_DATES.y1;
  var BEST_ROWS = [5, 10, 60, 120, 300, 600, 720, 1200, 3600, 7200]; // the app's

  // ---------- Planned workouts ----------
  // A step: [name, seconds, % of FTP at its start, at its end, rpm]; { times, steps } repeats some
  var flat = function (steps) { return steps.reduce(function (out, s) { if (!s.times) return out.concat([s]); for (var i = 0; i < s.times; i++) out = out.concat(s.steps); return out; }, []); };
  function plan(steps) {
    var t = 0, P = { steps: steps, flat: flat(steps).map(function (s) { var x = { name: s[0], from: t, to: t + s[1], a: s[2], b: s[3], rpm: s[4] }; t = x.to; return x; }) }, arr = [];
    P.total = t;
    P.at = function (s) { var p = P.flat.filter(function (x) { return s < x.to; })[0]; return p ? { w: Math.round((p.a + (p.b - p.a) * (s - p.from) / (p.to - p.from)) / 100 * FTP), name: p.name } : null; };
    for (var s = 0; s < t; s += STEP) arr.push(P.at(s).w);
    P.pz = times(arr, PZ, []); P.np = Math.round(np(arr)); P.int = P.np / FTP; P.tl = Math.round(t / 3600 * P.int * P.int * 100); P.avg = sum(arr) / arr.length;
    return P;
  }
  // The .zwo file the indoor apps read
  function zwo(name, P) {
    var pct = function (v) { return (v / 100).toFixed(2); };
    var one = function (s) { return s[2] === s[3] ? '<SteadyState Duration="' + s[1] + '" Power="' + pct(s[2]) + '"' + (s[4] ? ' Cadence="' + s[4] + '"' : '') + '/>'
      : '<' + (s[2] < s[3] ? 'Warmup' : 'Cooldown') + ' Duration="' + s[1] + '" PowerLow="' + pct(s[2]) + '" PowerHigh="' + pct(s[3]) + '"/>'; };
    return '<?xml version="1.0" encoding="UTF-8"?>\n<workout_file>\n  <author>CD Coach</author>\n  <name>' + name + '</name>\n  <sportType>bike</sportType>\n  <workout>\n' +
      P.steps.map(function (s) { return '    ' + (s.times ? '<IntervalsT Repeat="' + s.times + '" OnDuration="' + s.steps[0][1] + '" OffDuration="' + s.steps[1][1] + '" OnPower="' + pct(s.steps[0][2]) + '" OffPower="' + pct(s.steps[1][2]) + '" Cadence="' + (s.steps[0][4] || 90) + '"/>' : one(s)); }).join('\n') +
      '\n  </workout>\n</workout_file>\n';
  }

  // ---------- The rides ----------
  // A comparison: an arrow and a word, coloured by what it means for this ride (good / warn / neutral), not by its direction
  var delta = function (dir, text, tone) {
    return '<span class="wo-delta is-' + (tone || 'neutral') + '">' + (dir === 'ok' ? ICON('check') : dir ? ICON(dir === 'up' ? 'trend-up' : dir === 'down' ? 'trend-down' : 'trend-flat') : '') + text + '</span>';
  };
  var STRAVA = ['View on Strava', 'https://www.strava.com'], INTERVALS = ['View on Intervals.icu', 'https://intervals.icu'];
  var RACE_HREF = (window.__cdRouter ? '#race/' : 'race.html?race=') + '2026-11-19';
  var TIPS = {
    tl: 'How much this ride adds to your fatigue: time × intensity².', np: 'The steady power that would have cost you the same effort.',
    above: 'Work done above your threshold. On a recovery day it should be close to zero.', wbal: 'The lowest your anaerobic reserve went. 100% means it was never touched.',
    dec: 'How much your heart rate drifted against power from the first half to the second. Under 5% is good.', z2: 'Time in power zone 2.',
    hrr: 'How much your heart rate dropped in the minute after your last hard effort. 25 bpm or more means you recover fast.',
    plan: 'This ride’s training load against the plan’s. 80% to 120% is a normal day.', fit: 'Your training load over the last 6 weeks: how big your engine is.', fat: 'Your training load over the last 7 days. Above your fitness, you are carrying load.',
    then: 'The value used for this ride’s numbers. It stays the same when yours changes.',
    wind: 'How much of the ride you had the wind against you, from your route and where the wind came from.'
  };
  // The weather during the ride (R.weather: [feels like, wind speed, where it comes from, its degrees, humidity]). The temperature is the stream's
  var weather = function (R) {
    var w = R.weather, t = R.s.temp;
    return ['Weather', [['Temperature', (sum(t) / t.length).toFixed(1) + ' °C', delta(null, Math.round(Math.min.apply(null, t)) + '–' + Math.round(Math.max.apply(null, t)) + ' °C')], ['Feels like', w[0].toFixed(1) + ' °C'], ['Wind', w[1] + ' km/h', delta(null, w[2])],
      ['Headwind', against(R, w[3]) + '%', delta(null, 'Of the ride'), TIPS.wind], ['Humidity', w[4] + '%']]];
  };
  function against(R, deg) { // headwind: the road points within 60° of where the wind comes from. North is up on the map
    var on = 0, all = 0, k = 24, a = deg * Math.PI / 180;
    for (var i = 0; i + k < R.n; i += k) {
      var p = routeAt(R, R.dist[i] / R.dist[R.n]), q = routeAt(R, R.dist[i + k] / R.dist[R.n]), x = q[0] - p[0], y = p[1] - q[1], l = Math.hypot(x, y);
      if (l) { all++; if ((x * Math.sin(a) + y * Math.cos(a)) / l >= .5) on++; }
    }
    return Math.round(on / all * 100);
  }
  // The ride's intervals start one after the other
  var starts = function (iv) { var t = 0; iv.forEach(function (r) { r[9] = t; t += r[1]; }); return iv; };
  var barsOf = function (iv) { return iv.map(function (r) { var z = pzone(r[2]); return { t: r[9], s: r[1], a: r[2], b: r[2], z: z, tip: '<b>Z' + (z + 1) + '</b><span>' + r[2] + ' w</span><span class="text-body-subtle">' + Math.round(r[2] / FTP * 100) + '%</span><span class="wo-ztip-hr">' + r[5] + ' bpm</span>' }; }); };
  var finish = function (R) { // what follows from the streams
    R.curve = { hr: bests(R.s.hr, R.total), power: R.noPower ? null : bests(R.s.power, R.total, Math.max.apply(null, R.iv.map(function (r) { return r[4]; }))) };
    if (!R.noPower) { R.bars = barsOf(R.iv); R.efforts = R.iv.filter(function (r) { return r[2] >= 263; }); } // above 105% of FTP
    R.whole = stretch(R, 0, R.n); R.climbs = climbsOf(R);
    return R;
  };

  var ROUTE = [[559, 422], [549, 420], [532, 418], [524, 390], [516, 350], [514, 320], [509, 290], [502, 270], [494, 255], [492, 240], [482, 225], [464, 205], [449, 185], [439, 160], [429, 150], [414, 130], [399, 100], [379, 70], [369, 55], [376, 50], [424, 52], [439, 58], [444, 100], [442, 130], [439, 150], [446, 170], [464, 200], [484, 220], [494, 245], [504, 270], [522, 285], [539, 287], [546, 295], [544, 330], [549, 350], [544, 390], [549, 418], [559, 422]];
  var COAST = [[559, 422], [538, 427], [518, 425], [498, 428], [478, 430], [460, 427], [446, 418], [437, 404], [430, 388], [425, 370], [420, 352], [412, 332], [408, 312], [406, 292], [410, 272], [418, 262], [432, 268], [446, 280], [460, 290], [474, 304], [484, 322], [492, 342], [502, 360], [514, 376], [526, 392], [540, 406], [559, 422]];

  var FREITA_ROUTE = [[397, 227], [408, 214], [402, 200], [418, 190], [430, 196], [442, 182], [436, 168], [452, 158], [470, 162], [478, 148], [494, 150], [504, 136], [522, 138], [532, 124], [554, 116], [560, 126], [548, 132], [562, 138], [550, 145], [564, 152], [548, 156], [534, 150], [526, 158], [538, 164], [526, 170], [512, 164], [504, 172], [514, 180],
    [522, 199], [536, 208], [530, 222], [546, 230], [556, 246], [576, 263], [566, 276], [548, 272], [540, 286], [522, 292], [516, 308], [498, 312], [492, 328], [474, 334], [468, 350], [448, 358], [442, 374], [422, 387], [410, 376], [416, 362], [402, 352], [408, 336], [394, 326], [400, 308], [388, 296], [394, 278], [384, 264], [392, 246], [397, 227]];

  // A recovery ride, done: the intervals the app detected, 63 of them
  var done = (function () {
    var R = { id: 'done', name: 'Volta de bicicleta vespertina', when: 'Wed, 2 Dec 2026 · 2:35 PM', short: 'Wed, 2 Dec', where: 'Outdoor ride', link: STRAVA, type: 'Endurance', plannedAs: 'Recovery', total: 7147, route: ROUTE,
      routeText: 'Route: a loop from Porto north to Vila do Conde and back, 51 km' };
    seed = 20261202;
    var iv = [['Recovery', 480, 52, 74, 331, 121, 151, 55, 1], ['Recovery', 6, 199, null, 205, 138, 142, 85, null], ['Recovery', 57, 103, 86, 266, 146, 159, 75, 0], ['Recovery', 6, 218, null, 248, 133, 134, 90, null],
      ['Recovery', 27, 162, null, 252, 152, 161, 87, null], ['Recovery', 4, 252, null, 274, 163, 164, 94, null], ['Recovery', 183, 77, 95, 302, 143, 170, 62, 1], ['Work', 26, 236, null, 281, 149, 167, 87, null]], rows = [];
    var used = sum(iv.map(function (r) { return r[1]; }));
    for (var i = 0; i < 55; i++) {
      if (i % 2 === 0) { var w = Math.round(between(80, 172)); rows.push(['Recovery', between(60, 900), w, Math.round(w * between(1.02, 1.12)), Math.round(between(220, 500)), 0, 0, Math.round(between(62, 88)), 0]); }
      else { var b = Math.round(between(160, 335)); rows.push([b > 225 ? 'Work' : 'Recovery', Math.round(between(4, 31)), b, null, Math.round(b * between(1.05, 1.6)), 0, 0, Math.round(between(84, 97)), null]); }
    }
    var long = rows.filter(function (r) { return r[3] !== null; }), k = (R.total - used - sum(rows.filter(function (r) { return r[3] === null; }).map(function (r) { return r[1]; }))) / sum(long.map(function (r) { return r[1]; }));
    long.forEach(function (r) { r[1] = Math.max(40, Math.round(r[1] * k)); r[2] = 126 + (r[2] - 126) * 1.35; r[3] = 126 + (r[3] - 126) * 1.35; });
    rows[rows.length - 1][1] += R.total - used - sum(rows.map(function (r) { return r[1]; }));
    var joules = function (l) { return sum(l.map(function (r) { return r[1] * r[2]; })); }, f = (127 * R.total - joules(iv) - joules(rows) + joules(long)) / joules(long); // 127 w on average
    long.forEach(function (r) { r[2] = Math.round(r[2] * f); r[3] = Math.round(r[3] * f); r[8] = Math.round(r[1] * Math.pow(r[3] / FTP, 2) / 36); });
    R.iv = starts(iv.concat(rows));
    streams(R, { power: 127, noise: .25, coast: .016, hr: 147, top: 190, cadence: 81, km: 51.3, climb: 556, wbal: 73, temp: [16, -2.6], stops: [[300, 9], [780, 9], [1180, 8]] });
    R.plan = plan([['Warm up', 600, 45, 60], ['Endurance', 5700, 62, 62, 90], ['Cool down', 600, 55, 45]]);
    R.ceil = 163; // the plan's ceiling: 65% of FTP
    R.planName = 'Recovery Z1–Z2 spin'; R.planTl = 70;
    R.instructions = 'This is a day after threshold, so keep it easy. Stay under 65% of FTP (about 163 w) and spin lightly at 90 rpm. The goal is to flush the legs for Thursday’s VO2 max.';
    R.stats = [['Duration', '1h57m', delta('ok', 'Plan 1h55m', 'good')], ['Training load', '71', delta('ok', 'Plan 70', 'good'), TIPS.tl],
      ['Avg power', '127 w', delta('ok', 'Under 163 w', 'good'), 'The plan asked you to stay under 65% of FTP (163 w) on average.'], ['Avg HR', '147 bpm', delta('up', '7 bpm above usual', 'warn'), 'Compared with your endurance rides of the last 3 months.']];
    R.signals = [['heart', 'Heart rate drift of 6.3%, the highest of your last 5 similar rides.'], ['bolt', '12 hard efforts on a day planned as recovery.']];
    R.notes = 'Vento contra até Vila do Conde, a favor no regresso. As pernas ainda estavam pesadas de ontem.';
    R.weather = [14, 21, 'From the north', 0, 68]; R.tl = 71; R.week = ['30 Nov – 6 Dec', 94];
    R.usual = { Distance: delta('up', '6.8 km'), 'Avg cadence': delta(null, 'Plan 90 rpm', 'warn') }; // against the usual, or the plan: beside the map
    R.details = function () {
      return [['Effort', [['Normalized power', '151 w', delta('down', '6 w'), TIPS.np], ['Intensity', '0.60', delta('down', '0.02'), 'Normalized power over FTP. A recovery ride sits under 0.65.'],
        ['Variability', '1.19', delta('up', 'Surgy', 'warn'), 'Normalized over average power. Under 1.05 is steady; this ride was full of surges.'], ['Work done', '896 kcal', delta('up', '54 kcal')], ['Work above FTP', '16 kcal', delta('up', '5 kcal', 'warn'), TIPS.above], ['W′bal low', '73%', delta('down', '9.5', 'warn'), TIPS.wbal]]],
      ['Body response', [['Decoupling', '+6.3%', delta('up', '6.2', 'warn'), TIPS.dec], ['Efficiency', '1.03', delta('down', '0.08', 'warn'), 'Normalized power per heartbeat. Lower than usual: tired legs, heat or a surgy ride.'], ['Efficiency (Z2)', '1.06', delta('down', '0.07', 'warn'), 'The same, in zone 2 only.'],
        ['HR recovery', '24 bpm', delta('down', '4 bpm', 'warn'), TIPS.hrr], ['Polarization', '0.20', delta('up', '0.19'), 'How much of the ride was very easy or very hard rather than in between.'], ['Zone 2 time', dur(Math.round(R.pz[1] / 60) * 60), delta('down', '11m'), TIPS.z2]]],
      weather(R),
      ['Training context', [['Plan compliance', '101%', delta('ok', 'On plan', 'good'), TIPS.plan], ['Fitness (CTL)', '55', '', TIPS.fit], ['Fatigue (ATL)', '73', '', TIPS.fat], ['FTP at time', '250 w', '', TIPS.then], ['LTHR at time', '174 bpm']]]];
    };
    // Similar rides: [name, date, seconds, TL, NP, avg HR, decoupling]
    R.similar = [[R.name, '2 Dec 2026', 7020, 71, 151, 147, '+6.3%', true], [R.name, '18 Sep 2026', 8760, 92, 158, 141, '+3.1%'], [R.name, '24 Jul 2026', 5400, 48, 139, 138, '+2.4%'], [R.name, '17 Aug 2026', 4980, 69, 162, 144, '+4.0%'], [R.name, '23 Sep 2026', 5400, 51, 142, 139, '+1.8%']];
    return finish(R);
  })();

  // An indoor race (MyWhoosh), the same as in Racing: 14th of 47, 28:24, 234 w, 170 bpm, best minute 352 w, 5 minutes 281 w, 20 minutes 238 w
  var indoor = (function () {
    var R = { id: 'indoor', name: 'MyWhoosh - Crit Racing', when: 'Thu, 19 Nov 2026 · 7:10 PM', short: 'Thu, 19 Nov', where: 'Indoor race', link: STRAVA, type: 'Race', total: 1704, icon: 'indoor', ranks: { 60: 3 } };
    seed = 1911;
    R.iv = starts([[30, 430, 612], [150, 215, 388], [10, 385, 431], [130, 205, 362], [15, 360, 418], [170, 190, 341], [180, 220, 396], [20, 390, 447], [200, 225, 402], [20, 370, 433], [210, 222, 379], [25, 330, 402], [245, 190, 371], [100, 250, 392], [20, 330, 408], [120, 263, 401], [30, 300, 452], [29, 404, 598]].map(function (x) {
      return [x[1] >= 263 ? 'Work' : 'Recovery', x[0], x[1], x[0] < 40 ? null : Math.round(x[1] * 1.04), x[2], 0, 0, x[1] >= 300 ? 101 : 92, x[0] < 40 ? null : Math.round(x[0] * Math.pow(x[1] * 1.04 / FTP, 2) / 36)];
    }));
    streams(R, { power: 234, noise: .22, coast: .004, hr: 170, top: 187, cadence: 92, km: 20.1, climb: 33, wbal: 41 });
    var p = Math.round(np(R.s.power)), i = p / FTP;
    R.tl = Math.round(R.total / 36 * i * i); R.week = ['16–22 Nov', 160];
    R.race = { pos: 14, of: 47, rows: [['Official time', '28:24'], ['Gap to winner', '+0:09'], ['Avg power', '3.9 w/kg']], href: RACE_HREF };
    R.stats = [['Duration', '28m24s', delta(null, '20.1 km')], ['Training load', String(R.tl), delta(null, 'No plan that day'), TIPS.tl], ['Avg power', '234 w', delta('up', '3 w above usual', 'good'), 'Compared with your races of the last 3 months.'], ['Avg HR', '170 bpm', delta('flat', 'As usual'), 'Compared with your races of the last 3 months.']];
    R.signals = [['trophy', 'Your 3rd best minute in the last 90 days: 352 w, at the finish.'], ['bolt', 'W′bal went down to 41%: you still had something left for the sprint.']];
    R.details = function () {
      return [['Effort', [['Normalized power', p + ' w', delta('up', '4 w', 'good'), TIPS.np], ['Intensity', i.toFixed(2), delta('up', '0.02'), 'Normalized power over FTP. A short race sits around 1.00.'], ['Variability', (p / 234).toFixed(2), delta('flat', 'As usual'), 'Normalized over average power. Races are never steady: attacks and corners push it up.'],
        ['Work done', Math.round(234 * 1.704) + ' kcal'], ['W′bal low', '41%', delta('down', '6', 'neutral'), TIPS.wbal]]],
      ['Body response', [['Decoupling', '+2.1%', delta('down', '0.8', 'good'), TIPS.dec], ['Efficiency', (p / 170).toFixed(2), delta('up', '0.02', 'good'), 'Normalized power per heartbeat.'], ['HR recovery', '31 bpm', delta('up', '3 bpm', 'good'), TIPS.hrr]]],
      ['Training context', [['Fitness (CTL)', '53', '', TIPS.fit], ['Fatigue (ATL)', '68', '', TIPS.fat], ['FTP at time', '250 w', '', TIPS.then], ['LTHR at time', '174 bpm']]]];
    };
    return finish(R);
  })();

  // A ride with no power meter: time in zones, load and curve come from the heart rate
  var nopower = (function () {
    var R = { id: 'nopower', name: 'Gravel até Leça, com calma', when: 'Sun, 22 Nov 2026 · 9:12 AM', short: 'Sun, 22 Nov', where: 'Outdoor ride', link: INTERVALS, type: 'Endurance', total: 5130, route: COAST, noPower: true, routeText: 'Route: a loop from Porto along the coast to Leça da Palmeira and back, 24 km' };
    seed = 2211; var iv = [], t = 0;
    while (t < R.total) { var s = Math.min(R.total - t, Math.round(between(90, 420))); if (R.total - t - s < 60) s = R.total - t; iv.push(['Recovery', s, Math.round(between(70, 185)), 0, 0, 0, 0, 78, 0]); t += s; }
    R.iv = starts(iv);
    streams(R, { power: 128, noise: .4, coast: .02, hr: 139, top: 171, cadence: 78, km: 24.3, climb: 212, wbal: 100, temp: [12, 2.4], stops: [[410, 30]] });
    R.bars = []; for (var a = 0; a < R.n; a += 24) { var part = R.s.hr.slice(a, a + 24), b = Math.round(sum(part) / part.length), z = hzone(b); R.bars.push({ t: a * STEP, s: Math.min(R.total - a * STEP, 120), a: b, b: b, z: z, tip: '<b>Z' + (z + 1) + '</b><span>' + b + ' bpm</span>' }); } // every 2 minutes
    R.weather = [10.5, 12, 'From the northwest', 315, 74]; R.tl = 68; R.week = ['16–22 Nov', 520];
    R.stats = [['Duration', '1h23m', delta(null, 'No plan that day')], ['Training load', '68', delta(null, 'From heart rate'), 'With no power meter, it is worked out from your heart rate: take it as an estimate.'], ['Avg HR', '139 bpm', delta('flat', 'As usual'), 'Compared with your endurance rides of the last 3 months.'], ['Distance', '24.3 km', delta(null, '212 m of climbing')]];
    R.usual = { Distance: delta('down', '20 km') }; // against the usual, or the plan: beside the map
    R.details = function () {
      return [['Body response', [['HR recovery', '28 bpm', delta('flat', 'As usual'), TIPS.hrr], ['Time in Z1–Z2', dur(Math.round((R.hz[0] + R.hz[1]) / 60) * 60)]]],
      weather(R),
      ['Training context', [['Fitness (CTL)', '54', '', TIPS.fit], ['Fatigue (ATL)', '64', '', TIPS.fat], ['LTHR at time', '174 bpm', '', TIPS.then]]]];
    };
    return finish(R);
  })();

  // A long ride over hills, with no plan: Vale de Cambra, Arouca, Serra da Freita, Manhouce, Sever do Vouga and back. The places are
  // real; the road, its height and the ride are made up
  var mountain = (function () {
    var R = { id: 'mountain', name: 'Volta à Serra da Freita', when: 'Sat, 28 Nov 2026 · 8:40 AM', short: 'Sat, 28 Nov', where: 'Outdoor ride', link: STRAVA, type: 'Endurance', route: FREITA_ROUTE, map: 'freita',
      routeText: 'Route: a loop from Vale de Cambra through Arouca, Serra da Freita and Sever do Vouga, 104 km' };
    seed = 2812;
    hills(R, { hr: 141, top: 176, temp: [8, 6], rests: [[46.2, 24], [58.8, 168]], bursts: [[8.9, 6, 318], [36.4, 8, 306], [42.8, 10, 296], [65.6, 6, 322], [93.8, 7, 310]],
      road: [[0, 250, 112], [4, 262, 176], [10.2, 600, 103], [17, 360, 120], [21.5, 420, 103], [26.6, 290, 120], [28, 300, 178], [43.5, 1040, 143], [46.1, 1065, 121], [50, 1000, 96], [58.7, 640, 115], [62, 610, 175], [66.3, 800, 96], [82.8, 160, 115], [88, 190, 177], [94.5, 470, 96], [99, 330, 103], [104, 250, 0]] });
    finish(R);
    var W = R.whole, p = Math.round(np(R.s.power.filter(function (v, x) { return R.s.speed[x] > 0; }))), i = p / FTP;
    R.tl = Math.round(R.moving / 36 * i * i); R.week = ['23–29 Nov', 170]; R.weather = [6.5, 17, 'From the northwest', 315, 81];
    R.stats = [['Duration', dur(Math.floor(R.moving / 60) * 60), delta(null, W.km.toFixed(1) + ' km')], ['Training load', String(R.tl), delta(null, 'No plan that day'), TIPS.tl], ['Avg power', Math.round(W.power) + ' w', delta('flat', 'As usual'), 'Compared with your endurance rides of the last 3 months.'],
      ['Avg HR', Math.round(W.hr) + ' bpm', delta('down', '3 bpm'), 'Compared with your endurance rides of the last 3 months.']];
    R.signals = [['trend-up', 'The last climb was your strongest: 190 w for 22 minutes, after more than 3 hours on the bike.'], ['heart', 'Heart rate drift of −1.5%: you finished the ride as strong as you started it.']];
    R.notes = 'Nevoeiro em Arouca e sol lá em cima. Paragem em Manhouce para um café e uma sandes.';
    R.usual = { Distance: delta('up', '52 km'), Elevation: delta('up', '1,080 m') }; // against the usual, or the plan: beside the map
    R.details = function () {
      return [['Effort', [['Normalized power', p + ' w', delta('up', '11 w'), TIPS.np], ['Intensity', i.toFixed(2), delta('up', '0.04'), 'Normalized power over FTP. A long endurance ride sits under 0.75.'], ['Variability', (p / W.power).toFixed(2), delta(null, 'Hilly'), 'Normalized over average power. In the hills it is always high: you push on the way up and rest on the way down.'],
        ['Work done', thousands(W.power * R.moving / 1000) + ' kcal', delta('up', '1,060 kcal')], ['W′bal low', Math.min.apply(null, R.s.wbal) + '%', delta('up', '4', 'good'), TIPS.wbal]]],
      ['Body response', [['Decoupling', '−1.5%', delta('down', '2.6', 'good'), TIPS.dec], ['Efficiency', (p / W.hr).toFixed(2), delta('up', '0.05', 'good'), 'Normalized power per heartbeat.'], ['HR recovery', '33 bpm', delta('up', '5 bpm', 'good'), TIPS.hrr], ['Zone 2 time', dur(Math.round(R.pz[1] / 60) * 60), delta('up', '22m', 'good'), TIPS.z2]]],
      weather(R),
      ['Training context', [['Fitness (CTL)', '55', '', TIPS.fit], ['Fatigue (ATL)', '72', '', TIPS.fat], ['FTP at time', '250 w', '', TIPS.then], ['LTHR at time', '174 bpm']]]];
    };
    return R;
  })();

  // Still to do, and not done: no streams, the plan is the workout
  var VO2 = function (times, on, off, pct, warm, cool) { return plan([['Warm up', warm, 50, 75], { times: times, steps: [['VO2 max', on, pct, pct, 100], ['Recovery', off, 50, 50]] }, ['Cool down', cool, 60, 45]]); };
  var planned = { id: 'planned', state: 'planned', name: 'VO2 max 5×4', when: 'Thu, 3 Dec 2026', short: 'Thu, 3 Dec', icon: 'calendar', type: 'VO₂max', plan: VO2(5, 240, 240, 115, 900, 600),
    instructions: 'Five reps of 4 minutes at 115% of FTP (288 w), on a flat or gently rising road. Keep the cadence around 100 rpm and spin easy between reps, so that each one starts fresh. If you can’t hold the power on two reps in a row, stop there.' };
  var missed = { id: 'missed', state: 'missed', name: 'Z2 endurance', target: '40 km', when: 'Mon, 30 Nov 2026', short: 'Mon, 30 Nov', icon: 'calendar', type: 'Endurance', plan: plan([['Warm up', 600, 45, 60], ['Endurance', 4200, 65, 65, 90], ['Cool down', 600, 55, 45]]),
    instructions: 'A steady ride in zone 2, around 163 w. You should be able to talk the whole way. Keep the cadence near 90 rpm.' };
  // What Coach can turn the planned one into (Modify): a name, a type, its steps and the instructions
  var PLANS = {
    first: [planned.name, 'VO₂max', planned.plan, planned.instructions],
    easier: ['VO2 max 4×4', 'VO₂max', VO2(4, 240, 240, 110, 900, 600), 'Four reps of 4 minutes at 110% of FTP (275 w). Same feeling of hard but under control, with one rep less. Spin easy between reps.'],
    shorter: ['VO2 max 4×3', 'VO₂max', VO2(4, 180, 180, 115, 720, 480), 'Four reps of 3 minutes at 115% of FTP (288 w), with the same rest. Less time, and the part that counts stays.'],
    harder: ['VO2 max 6×4', 'VO₂max', VO2(6, 240, 180, 115, 900, 600), 'Six reps of 4 minutes at 115% of FTP (288 w), with 3 minutes of rest. Only go for the sixth if the fifth was still at 288 w.'],
    half: ['VO2 max 4×2', 'VO₂max', VO2(4, 120, 120, 120, 480, 360), 'Half an hour, no more: four reps of 2 minutes at 120% of FTP (300 w), with the same rest. Short, but it keeps the week’s hard day.'],
    easy: ['Endurance', 'Endurance', plan([['Warm up', 600, 50, 65], ['Endurance', 2700, 68, 68, 90], ['Cool down', 600, 60, 45]]), 'No reps today: 45 minutes in zone 2, around 170 w, with a smooth cadence.']
  };
  [planned, missed].forEach(function (R) { R.draw = function () {
    var P = R.plan; R.total = P.total; R.pz = P.pz;
    R.stats = [['Duration', dur(P.total), R.target ? delta(null, 'Distance target ' + R.target) : ''], ['Training load', String(P.tl), '', TIPS.tl], ['Intensity', P.int.toFixed(2), '', 'Normalized power over FTP. 1.00 is the hardest you could hold for an hour.'], ['Avg power', Math.round(P.avg) + ' w', ''], ['Normalized power', P.np + ' w', '', TIPS.np], ['Work', Math.round(P.avg * P.total / 1000) + ' kcal', '']];
    R.bars = P.flat.map(function (x) { var w = [Math.round(x.a / 100 * FTP), Math.round(x.b / 100 * FTP)]; return { t: x.from, s: x.to - x.from, a: w[0], b: w[1], z: pzone((w[0] + w[1]) / 2), tip: '<b>' + x.name + '</b><span>' + (x.a === x.b ? w[0] : w[0] + '–' + w[1]) + ' w</span><span class="text-body-subtle">' + (x.a === x.b ? x.a : x.a + '–' + x.b) + '%</span>' }; });
  }; R.draw(); });
  var RIDES = { done: done, mountain: mountain, planned: planned, missed: missed, indoor: indoor, nopower: nopower };

  // ---------- The window's header ----------
  var R = done, uid = 0;
  var tip = function (label, text) {
    var id = 'wo-tip-' + (++uid);
    return '<span class="info-tip"><button class="info-tip-btn" type="button" aria-label="About ' + label + '" aria-describedby="' + id + '">' + ICON('info', 'text-body-subtle') + '</button>' +
      '<span class="info-tip-bubble tooltip-wide" role="tooltip" id="' + id + '">' + text + '</span></span>';
  };
  var named = function (R) { return R.state ? '<span>' + R.name + '</span>' : '<span translate="no">' + R.name + '</span>'; }; // a ride's own name is the rider's
  // The maps, drawn: the land under the route and the places on it ([x, y, name, a big one, text-anchor]). hero: where the banner's view starts, to move the route along it
  var MAPS = {
    porto: { land: '<path class="wo-map-sea" d="M-6100 -100H368L354 50L364 100L384 150L399 230L394 290L409 350L424 420L440 800H-6100Z"/>' +
        '<path class="wo-map-road" d="M434 600L470 380L520 300L560 200L600 120L680 -100M560 420L700 400L1000 380L2600 330M520 300L700 260L1000 240L2600 120M470 380L600 300L760 330L1000 300L2600 240M440 150L620 170L1000 120L2600 -90"/>',
      places: [[300, 44, 'Vila do Conde'], [566, 262, 'Maia', true], [572, 446, 'Porto', true], [446, 398, 'Matosinhos'], [610, 75, 'Trofa'], [620, 230, 'Alfena']] },
    freita: { hero: -6070, land: '<path class="wo-map-hill" d="M424 108C470 84 540 92 590 70C650 44 760 60 1000 20L2600 0V340L1000 330C880 300 800 322 720 300C650 282 600 300 552 262C520 236 470 236 446 204C428 178 404 132 424 108Z"/><path class="wo-map-hill" d="M470 150C500 128 552 140 584 128C640 106 720 120 1000 92L2600 80V240L1000 232C860 214 760 236 690 222C630 212 590 236 548 212C512 194 446 184 470 150Z"/>' +
        '<path class="wo-map-hill" d="M-6100 330C-3000 300 -600 350 180 318C260 308 330 340 352 400C364 440 340 520 300 800H-6100Z"/>' +
        '<path class="wo-map-river" d="M2600 330L1000 356C860 340 760 372 660 352C600 340 560 372 508 366C470 362 452 396 418 400C380 404 360 436 300 440C100 470 -800 430 -6100 520"/>' +
        '<path class="wo-map-road" d="M397 227L340 236L250 220L-400 250L-6100 210M397 227L470 210L500 120L554 116L640 96L760 20L900 -100M554 116L520 40L470 -100M576 263L660 290L1000 300L2600 250M422 387L436 440L420 600M422 387L330 380L200 400L-6100 400"/>',
      places: [[386, 222, 'Vale de Cambra', false, 'end'], [564, 106, 'Arouca', true], [466, 218, 'Serra da Freita', false, 'middle'], [584, 268, 'Manhouce'], [412, 399, 'Sever do Vouga', false, 'end'], [592, 332, 'Rio Vouga']] }
  };
  var mapOf = function (R) { return MAPS[R.map || 'porto']; };
  var tabsOf = function (R) { return R.state ? [] : [['summary', 'Summary'], ['data', 'Ride data'], ['zones', 'Curves']].concat(R.similar ? [['similar', 'Similar']] : []); };
  // The ride's bars by zone as one drawing (the banner when there is no route, a similar ride's shape)
  function shape(bars, h, cls) {
    var total = sum(bars.map(function (b) { return b.s; })), x = 0, lo = R.noPower ? 90 : 0, top = Math.max.apply(null, bars.map(function (b) { return Math.max(b.a, b.b); }));
    return '<svg class="' + cls + '" viewBox="0 0 1000 ' + h + '" preserveAspectRatio="none" aria-hidden="true">' + bars.map(function (b) {
      var w = b.s / total * 1000, y = function (v) { return (h - Math.max(3, (v - lo) / (top - lo) * h)).toFixed(1); }, x1 = (x + Math.max(1.5, w - 2)).toFixed(1), x0 = x.toFixed(1); x += w;
      return '<path fill="' + COLORS[b.z] + '" d="M' + x0 + ' ' + h + 'V' + y(b.a) + 'L' + x1 + ' ' + y(b.b) + 'V' + h + 'Z"/>';
    }).join('') + '</svg>';
  }
  var header = function (R) {
    var pts = R.route && R.route.map(function (p) { return p[0] + ',' + p[1]; }).join(' ');
    return '<header class="wo-head">' +
      '<div class="wo-hero">' +
        // The route as a banner: the land runs on to the left behind the title, the loop on the right. It is always there: as the header folds, it gets smaller with it. Without a route, the workout's own shape, which fades out
        (pts ? '<div class="wo-hero-map" aria-hidden="true"><svg viewBox="' + (mapOf(R).hero || -6000) + ' 10 6700 440">' + mapOf(R).land +
          '<g class="wo-hero-route"><polyline class="wo-map-route-edge" points="' + pts + '"/><polyline class="wo-map-route" points="' + pts + '"/><circle class="wo-map-start" cx="' + R.route[0][0] + '" cy="' + R.route[0][1] + '" r="9"/></g></svg></div>'
          : '<div class="wo-hero-map is-shape" aria-hidden="true">' + shape(R.bars, 100, 'wo-hero-shape') + '</div>') +
        // Folded, without a map: the kind of workout next to the title; Back's place, when it is there
        (from || pts ? '' : '<span class="wo-hero-icon" aria-hidden="true">' + ICON(R.icon) + '</span>') +
        '<div class="wo-head-text">' +
        '<h2 class="wo-title" id="wo-title"' + (R.state ? '' : ' translate="no"') + '>' + R.name + '</h2>' +
        '<p class="wo-meta-line"><span>' + R.when + '</span><span class="wo-sep" aria-hidden="true">·</span>' +
          (R.state ? '<span>Cycling</span><span class="wo-sep" aria-hidden="true">·</span><span class="tag tag-outline">' + (R.state === 'missed' ? 'Missed' : 'Planned') + '</span>'
            : '<span>' + R.where + '</span><span class="wo-sep is-last" aria-hidden="true">·</span><a class="wo-source" href="' + R.link[1] + '" target="_blank" rel="noopener">' + R.link[0] + ICON('external') + '</a>') + '</p>' +
      '</div></div>' +
      (R.state ? '' : '<div class="wo-tabs" role="tablist" aria-label="Workout">' + tabsOf(R).map(function (t, i) {
        return '<button class="tab" type="button" role="tab" id="wo-t-' + t[0] + '" aria-controls="wo-p-' + t[0] + '" aria-selected="' + (i === 0) + '" tabindex="' + (i ? -1 : 0) + '">' + t[1] + '</button>';
      }).join('') + '</div>') +
    '</header>';
  };
  // More and Close: a sticky strip of no height at the top of the window, so they stay 24px from the top and the right
  // edge however far it scrolls (no scroll handler). Back, when this one was opened from another (the note's VO2 max)
  var ACTS = function (R) { return R.state ? [['delete', 'Delete workout', 'trash']] : [['rename', 'Rename', 'edit'], ['delete', 'Delete workout', 'trash']]; };
  var actions = function (R) {
    return '<div class="wo-head-actions">' + (from ? '<button class="icon-btn wo-back" type="button" aria-label="Back to your ride" data-wo-back>' + ICON('chevron-left', 'text-body-subtle') + '</button>' : '') +
        '<div class="wo-more"><button class="icon-btn" type="button" aria-label="More actions" aria-haspopup="menu" aria-expanded="false" aria-controls="wo-more-menu" data-wo-more>' + ICON('more', 'text-body-subtle') + '</button>' +
          '<div class="dropdown wo-more-menu" id="wo-more-menu" role="menu" hidden>' + ACTS(R).map(function (a) {
            return (a[0] === 'delete' && !R.state ? '<span class="dropdown-divider" role="separator"></span>' : '') + '<button class="dropdown-item' + (a[0] === 'delete' ? ' dropdown-item-danger' : '') + '" role="menuitem" type="button" data-wo-act="' + a[0] + '">' + ICON(a[2]) + a[1] + '</button>'; }).join('') +
          '</div></div>' +
        '<button class="icon-btn modal-close" type="button" data-close aria-label="Close">' + ICON('close', 'text-body-subtle') + '</button>' +
      '</div>';
  };

  // ---------- Pieces ----------
  var card = function (title, inner, o) { // a card with its name (o: aside, what is said of all of it; tabs; cls; attrs)
    o = o || {}; var id = 'wo-h-' + (++uid), h = '<h3 class="font-label" id="' + id + '">' + title + '</h3>';
    var name = o.aside || o.tip ? '<div class="card-name">' + (o.tip ? '<span class="wo-name">' + h + tip(o.about || title.toLowerCase(), o.tip) + '</span>' : h) + (o.aside || '') + '</div>' : h;
    return '<section class="card wo-card' + (o.cls ? ' ' + o.cls : '') + '" aria-labelledby="' + id + '"' + (o.attrs || '') + '>' + (o.tabs ? '<div class="card-head">' + name + o.tabs + '</div>' : name) + inner + '</section>';
  };
  var lineTabs = function (label, key, list, on) { return '<div class="line-tabs" role="group" aria-label="' + label + '" data-wo-tabs="' + key + '">' + list.map(function (t) { return '<button class="line-tab" type="button" aria-pressed="' + (t[0] === on) + '" data-value="' + t[0] + '">' + t[1] + '</button>'; }).join('') + '<i aria-hidden="true"></i></div>'; };
  var head = function (title, sub, by) { return '<div class="wo-group-head"><div class="section-head"><h3 class="font-title-4-mobile lg:font-title-4">' + title + '</h3>' + (by || '') + '</div>' + (sub ? '<p class="wo-sub">' + sub + '</p>' : '') + '</div>'; };
  var COACH_MARK = window.CD_COACH_MARK || ''; // icons.js
  var score = function (n) { return '<span class="wo-score" aria-label="Coach rates this ride ' + n + ' out of 10"><b>' + n + '</b>/10</span>'; };

  // ---------- Summary ----------
  // The workout's type: in its zone's colour, read from the time in zones (the bar beside it, its own zones stand out). Coach
  // detects it, and the rider can't change it. The zones also have their own cards: the repetition is meant
  var kindInner = function (R) {
    var t = typeOf(R.type), secs = R.noPower ? R.hz : R.pz, all = sum(secs), pct = secs.map(function (s) { return Math.round(s / all * 100); }), own = t[2], share = Math.round(sum(own.map(function (i) { return secs[i] || 0; })) / all * 100);
    var bits = [];
    if (own.length) bits.push('<span><b>' + share + '%</b> <span>of the time in ' + (own.length > 1 ? 'Z' + (own[0] + 1) + '–Z' + Math.min(secs.length, own[own.length - 1] + 1) : 'Z' + (own[0] + 1)) + '</span></span>');
    if (R.plannedAs) bits.push('<span><span>Planned as</span> <b>' + R.plannedAs + '</b></span>');
    return '<div class="wo-kind-bar" role="img" aria-label="Time in ' + (R.noPower ? 'heart rate' : 'power') + ' zones: ' + pct.map(function (v, i) { return 'Z' + (i + 1) + ' ' + v + '%'; }).join(', ') + '">' +
      secs.map(function (v, i) { return v ? '<i' + (own.length && own.indexOf(i) < 0 ? ' class="is-dim"' : '') + ' style="flex-grow:' + v + ';background:' + COLORS[i] + '"></i>' : ''; }).join('') + '</div>' +
      '<p class="wo-kind-note">' + bits.join('<span class="wo-sep" aria-hidden="true">·</span>') + '</p>';
  };
  var zoneRows = function (floors, unit, secs, used) { // used: only the zones with time in them
    var all = sum(secs), top = Math.max.apply(null, secs);
    return '<ul class="wo-zone-rows">' + secs.map(function (s, i) {
      if (used && !s) return '';
      var range = i === floors.length - 1 ? floors[i] + '+' : floors[i] + '–' + (floors[i + 1] - 1);
      return '<li><span class="wo-zone-name"><b>Z' + (i + 1) + '</b> ' + range + ' ' + unit + '</span><span class="wo-zone-track"><i style="width:' + (s ? Math.max(1, s / top * 100) : 0) + '%;background:' + COLORS[i] + '"></i></span><span class="wo-zone-time">' + (s >= 600 ? dur(Math.round(s / 60) * 60) : dur(s)) + '</span><span class="wo-zone-pct">' + (s && s / all < .005 ? '&lt;1' : Math.round(s / all * 100)) + '%</span></li>';
    }).join('') + '</ul>';
  };
  var kindCard = function (R) {
    return '<section class="card wo-kind' + (R.state ? ' is-plan' : '') + '" style="--wo-kind:' + COLORS[typeOf(R.type)[1]] + '" aria-labelledby="wo-kind-h">' +
      '<div class="wo-kind-main"><h3 class="font-label" id="wo-kind-h">Workout type</h3>' +
        '<p class="wo-kind-type">' + R.type + '</p></div>' +
      '<div class="wo-kind-zones">' + (R.state ? '<h3 class="font-label">Time in zone</h3>' + zoneRows(PZ, 'w', R.pz, true) : kindInner(R)) + '</div></section>';
  };
  var statCards = function (R) {
    return '<div class="wo-stats">' + R.stats.map(function (s) { return '<div class="card wo-stat"><div class="wo-card-head"><h3 class="font-label">' + s[0] + '</h3>' + (s[3] ? tip(s[0].toLowerCase(), s[3]) : '') + '</div><span class="wo-stat-value">' + s[1] + '</span>' + s[2] + '</div>'; }).join('') + '</div>';
  };
  // Time in the power zones and in the heart rate zones, side by side (one under the other on phones)
  var zoneCards = function (R) {
    return '<div class="wo-zone-grid">' + (R.noPower ? '' : card('Power zones', zoneRows(PZ, 'w', R.pz), { tip: 'Time in power zones' })) + card('Heart rate zones', zoneRows(HZ, 'bpm', R.hz), { tip: 'Time in heart rate zones' }) + '</div>';
  };
  // The climbs on the ride's profile, then one by one: length and gradient, then time, power and heart rate. Each opens its stretch in Ride data
  var climbsCard = function (R) {
    return card('Climbs <span class="wo-count">' + R.climbs.length + '</span>', '<div class="wo-profile" data-wo-profile aria-hidden="true"><svg class="wo-plan-svg" preserveAspectRatio="none"></svg><div class="wo-plan-labels"></div></div>' +
      '<ol class="wo-climbs">' + R.climbs.map(function (c, i) {
        return '<li><button class="wo-climb" type="button" data-wo-climb="' + i + '"><span class="wo-climb-no">' + (i + 1) + '</span><span class="wo-climb-main"><b>' + climbSize(c) + '</b><small>From km ' + c.from.toFixed(1) + ' · ' + Math.round(c.up) + ' m up</small></span>' +
          '<span class="wo-climb-facts"><b>' + dur(c.time) + '</b>' + (R.noPower ? '' : '<span><b>' + Math.round(c.power) + ' w</b> <span>' + (c.power / KG).toFixed(1) + ' w/kg</span></span>') + '<b>' + Math.round(c.hr) + ' bpm</b></span>' + ICON('chevron-right', 'text-body-subtle') + '</button></li>';
      }).join('') + '</ol>', { aside: '<p>' + thousands(R.whole.up) + ' m of climbing</p>', cls: 'wo-climbs-card' });
  };
  var climbSize = function (c) { return '<span>' + c.km.toFixed(1) + ' km</span> · <span>' + c.grade.toFixed(1) + '%</span>'; };
  // The load of the ride's week, Monday to Sunday: what was there before this ride, this ride, and where a usual week ends up
  var USUAL = [450, 560];
  var weekCard = function (R) {
    var before = R.week[1], total = before + R.tl, top = Math.max(total, USUAL[1]) * 1.06, pct = function (v) { return (v / top * 100).toFixed(1) + '%'; };
    var row = function (key, name, value, more, t) { return '<div><dt>' + (key ? '<i class="wo-week-key is-' + key + '" aria-hidden="true"></i>' : '') + '<span>' + name + '</span>' + (t ? tip(name.toLowerCase(), t) : '') + '</dt><dd>' + (more || '') + '<span>' + value + '</span></dd></div>'; };
    return card('Weekly training load', '<div class="wo-week" aria-hidden="true"><span class="wo-week-usual" style="left:' + pct(USUAL[0]) + ';width:' + pct(USUAL[1] - USUAL[0]) + '"></span><span class="wo-week-bar"><i class="is-before" style="width:' + pct(before) + '"></i><i class="is-this" style="width:' + pct(R.tl) + '"></i></span></div>' +
      '<dl class="racing-dl">' + row('before', 'Before this ride', before) + row('this', 'This ride', R.tl, delta(null, Math.round(R.tl / total * 100) + '% of the week so far')) + row('', 'Week so far', total, total > USUAL[1] ? delta('up', 'Above your usual', 'warn') : total >= USUAL[0] ? delta('ok', 'As usual', 'good') : '') +
      row('usual', 'Your usual week', USUAL[0] + '–' + USUAL[1], '', 'Where most of your weeks of the last 3 months ended, from Monday to Sunday.') + '</dl>', { cls: 'wo-group', aside: '<p>' + R.week[0] + '</p>' });
  };
  var raceCard = function (R) { // the race timing's word on it; the same race as in Racing
    var r = R.race;
    return card('Race result', '<div class="wo-race"><p class="racing-rank tabular-nums"><b>' + r.pos + '</b> of ' + r.of + '</p><span class="tag tag-outline">Top ' + Math.round(r.pos / r.of * 100) + '%</span></div>' +
      '<dl class="wo-race-facts">' + r.rows.map(function (x) { return '<div><dt>' + x[0] + '</dt><dd>' + x[1] + '</dd></div>'; }).join('') + '</dl>' +
      '<a class="btn btn-md btn-secondary btn-icon-end wo-race-link" href="' + r.href + '" data-close><span>View race result</span>' + ICON('chevron-right') + '</a>', { cls: 'wo-race-card' });
  };
  // Coach's message, as in the Passport (Card > Coach's message): the mark, then the words, with no title on screen. Never cut here:
  // the button is the way to the rest. It sits at the end of the words, and under them on phones
  var say = function (title, words, btn) { return '<section class="card wo-coach">' + COACH_MARK + '<h3 class="sr-only">' + title + '</h3><p>' + words + '</p>' + (btn || '') + '</section>'; };
  var coachCard = function (R) { // always first
    var plan = R.state === 'planned';
    return say(plan ? 'Coach’s instructions' : 'Coach’s note', plan ? R.instructions : R.talk.lead, '<button class="btn btn-md btn-primary btn-icon-end" type="button" aria-haspopup="dialog" data-wo-coach-open' + (plan ? ' aria-label="Modify with Coach"' : '') + '><span>' +
      (plan ? 'Modify' : R.state === 'missed' ? 'Talk to Coach' : 'Read full note') + '</span>' + ICON('chevron-right') + '</button>');
  };
  // How did it feel? A slim strip under the numbers: one tap on a face saves it, then an optional effort (RPE) and note.
  // The app's own words for both (feedback.feelLabels, rpeLabels)
  var FEELS = [['Great', 'feel-great'], ['Good', 'feel-good'], ['Normal', 'feel-okay'], ['Bad', 'feel-bad'], ['Very bad', 'feel-very-bad']];
  var RPE_WORDS = ['Nothing at all', 'Very easy', 'Easy', 'Comfortable', 'Slightly challenging', 'Difficult', 'Hard', 'Very hard', 'Extremely hard', 'Max effort'];
  var feelCard = function (R) {
    var f = R.feel = R.feel || {};
    return '<section class="wo-feel" aria-labelledby="wo-feel-h" data-wo-feel>' +
      '<div class="wo-feel-row"><h3 class="wo-feel-q" id="wo-feel-h">How did it feel?</h3>' +
        '<div class="wo-faces" role="radiogroup" aria-labelledby="wo-feel-h">' + FEELS.map(function (x, i) {
          return '<button class="wo-face" type="button" role="radio" aria-checked="' + (f.feel === x[0]) + '" tabindex="' + ((f.feel ? f.feel === x[0] : !i) ? 0 : -1) + '" aria-label="' + x[0] + '" title="' + x[0] + '" data-wo-feel-opt="' + x[0] + '">' + ICON(x[1]) + '</button>';
        }).join('') + '</div>' +
        '<span class="wo-feel-status" aria-live="polite"></span></div>' +
      '<div class="wo-feel-row wo-feel-extra"' + (f.feel ? '' : ' hidden') + '><span class="wo-feel-q" id="wo-rpe-l">Effort</span>' +
        '<div class="wo-rpe" role="radiogroup" aria-labelledby="wo-rpe-l">' + RPE_WORDS.map(function (w, i) {
          return '<button type="button" role="radio" aria-checked="' + (f.rpe === i + 1) + '" tabindex="' + ((f.rpe ? f.rpe === i + 1 : !i) ? 0 : -1) + '" aria-label="' + (i + 1) + ' of 10, ' + w.toLowerCase() + '" title="' + w + '" data-wo-rpe-opt="' + (i + 1) + '">' + (i + 1) + '</button>';
        }).join('') + '</div>' +
        '<button class="btn btn-sm btn-ghost wo-note-btn" type="button" data-wo-comment>' + (f.note ? 'Edit note' : 'Add a note') + '</button></div>' +
      '<form class="wo-feel-note" data-wo-note hidden><label class="sr-only" for="wo-comment">Note</label><input class="input" id="wo-comment" type="text" placeholder="Nutrition, legs, sleep the night before…" autocomplete="off">' +
        '<button class="btn btn-sm btn-tertiary" type="submit">Save</button></form>' +
    '</section>';
  };
  var signalsCard = function (R) {
    return card('Noteworthy', '<ul class="wo-signals">' + R.signals.map(function (s) { return '<li>' + ICON(s[0], 'text-accent-ink') + '<span>' + s[1] + '</span></li>'; }).join('') + '</ul>',
      { tip: 'Every ride is checked for patterns: a personal best, a drift in heart rate, a jump in load. Most rides have none, and that is fine.' });
  };
  var notesCard = function (R) { return card('Notes', '<p class="wo-notes" translate="no">' + R.notes + '</p>', { tip: 'What you wrote about this ride in the app it came from.' }); };

  // The workout over time, two views: every interval as a bar (width its length, height its average power, colour its zone),
  // or the power over the planned workout. With no power meter, the heart rate every two minutes; not ridden yet, the plan's steps
  var legend = function (items) { return '<ul class="wo-legend">' + items.join('') + '</ul>'; };
  var overChart = function (R) {
    var n = R.iv ? R.iv.length : 0, hr = R.noPower;
    var aria = R.state ? 'The steps of the workout, each as wide as it lasts and as tall as its power. Use the arrow keys to read them.' : hr ? 'The ride by heart rate zone, two minutes at a time. Use the arrow keys to read them.'
      : 'The ride by zone: ' + n + ' intervals, each as wide as it lasted and as tall as its average power. Use the arrow keys to read them.';
    var used = {}; R.bars.forEach(function (b) { used[b.z] = true; });
    var zonesView = '<div class="wo-zchart" data-wo-zchart tabindex="0" role="img" aria-label="' + aria + '"><svg class="wo-plan-svg" preserveAspectRatio="none" aria-hidden="true"></svg><canvas class="wo-zbars" aria-hidden="true"></canvas><div class="wo-plan-labels" aria-hidden="true"></div><div class="tooltip wo-ztip" role="status" hidden></div></div>' +
      legend((hr ? HZ : PZ).map(function (x, i) { return used[i] ? '<li><span class="wo-dot" style="background:' + COLORS[i] + '"></span>' + (hr ? 'Z' + (i + 1) : 'Z' + (i + 1) + ' ' + ZNAMES[i]) + '</li>' : ''; }).concat('<li><span class="wo-key wo-key-best"></span>' + (hr ? 'LTHR (' + LTHR + ' bpm)' : 'FTP (' + FTP + ' w)') + '</li>'));
    if (R.state) return card('Steps', zonesView + stepList(R.plan), { aside: '<p>' + FTP + ' w FTP</p>' });
    var sub = hr ? 'Average of every 2 minutes' : n + ' intervals, by average power';
    if (!R.plan) return card(hr ? 'Heart rate zones over time' : 'Zones over time', '<div class="wo-view">' + zonesView + '</div>', { aside: '<p>' + sub + '</p>' });
    return card('<span data-wo-for="zones">Zones over time</span><span data-wo-for="plan">Plan vs ride</span>', '<div data-wo-for="zones" class="wo-view">' + zonesView + '</div>' +
      '<div data-wo-for="plan" class="wo-view">' +
      '<div class="wo-plan-chart" data-wo-plan tabindex="0" role="img" aria-label="Your power, averaged over a minute, against the planned workout. ' + R.efforts.length + ' hard efforts went above the plan’s ' + R.ceil + ' w ceiling."><svg class="wo-plan-svg" preserveAspectRatio="none" aria-hidden="true"></svg><div class="wo-plan-labels" aria-hidden="true"></div><div class="tooltip wo-plan-tip" hidden></div></div>' +
      legend(['<li><span class="wo-key"></span>Your power (1 min average)</li>', '<li><span class="wo-key wo-key-plan"></span>Planned</li>', '<li><span class="wo-key wo-key-over"></span>Above the plan’s ceiling (' + R.ceil + ' w)</li>']) +
      '<details class="wo-plan-text"><summary>' + ICON('chevron-right', 'wo-acc-chev text-body-subtle') + 'Planned workout</summary>' +
        '<p class="wo-plan-name"><b>' + R.planName + '</b><span>' + dur(R.plan.total) + '</span><span>TL ' + R.planTl + '</span></p><p>' + R.instructions + '</p>' + stepList(R.plan) + '</details></div>',
      { aside: '<p data-wo-for="zones">' + sub + '</p><p data-wo-for="plan">' + Math.round(71 / R.planTl * 100) + '% of plan</p>', tabs: lineTabs('Chart', 'view', [['zones', 'Zones'], ['plan', 'Plan']], 'zones'), cls: 'wo-ride-chart', attrs: ' data-wo-view="zones"' });
  };
  // The steps in words: what, how long, how hard. Repeats are one group with how many times
  var stepList = function (P) {
    var row = function (s) {
      var w = function (p) { return Math.round(p / 100 * FTP); }, even = s[2] === s[3];
      return '<li><span class="wo-dot" style="background:' + COLORS[pzone((w(s[2]) + w(s[3])) / 2)] + '"></span><b>' + s[0] + '</b><span>' + dur(s[1]) + '</span><span class="wo-step-w">' + (even ? w(s[2]) : w(s[2]) + '–' + w(s[3])) + ' w</span><small>' + (even ? s[2] : s[2] + '–' + s[3]) + '% FTP' + (s[4] ? ' · ' + s[4] + ' rpm' : '') + '</small></li>';
    };
    return '<ol class="wo-steps">' + P.steps.map(function (s) { return s.times ? '<li class="wo-repeat"><span class="wo-times">' + s.times + '×</span><ol>' + s.steps.map(row).join('') + '</ol></li>' : row(s); }).join('') + '</ol>';
  };
  var detailCards = function (R) {
    return head('Ride details', 'Comparisons are vs your last 3 months of ' + R.type + ' workouts.') +
      '<div class="wo-groups">' + R.details().map(function (g) {
        return card(g[0], '<dl class="racing-dl">' + g[1].map(function (r) { return '<div><dt>' + '<span>' + r[0] + '</span>' + (r[3] ? tip(r[0].toLowerCase(), r[3]) : '') + '</dt><dd>' + (r[2] || '') + '<span>' + r[1] + '</span></dd></div>'; }).join('') + '</dl>', { cls: 'wo-group' });
      }).join('') + weekCard(R) + '</div>';
  };
  var FIRST = 6; // hard efforts in view before Show more
  var effortsCard = function (R) {
    var n = R.efforts.length, more = n - FIRST > 2 ? n - FIRST : 0;
    return card('Hard efforts <span class="wo-count">' + n + '</span>', '<ul class="wo-efforts">' + R.efforts.map(function (r, i) {
        var z = pzone(r[2]), a = Math.floor(r[9] / STEP), top = Math.max.apply(null, R.s.hr.slice(a, a + Math.ceil(r[1] / STEP) + 6)); // the heart is late: up to half a minute after
        return '<li class="wo-effort-row"' + (more && i >= FIRST ? ' hidden' : '') + '><button class="wo-effort" type="button" data-wo-effort="' + i + '"><span class="wo-effort-time">' + clock(r[9]) + '</span><span class="wo-zone-tag" style="--c:' + COLORS[z] + '"><i aria-hidden="true"></i>Z' + (z + 1) + '</span>' +
          '<span class="wo-effort-main"><b>' + r[2] + ' w</b> <span>for ' + dur(r[1]) + '</span></span><span class="wo-effort-sub">Max ' + r[4] + ' w · HR up to ' + top + ' bpm</span>' + ICON('chevron-right', 'text-body-subtle') + '</button></li>';
      }).join('') + '</ul>' + (more ? '<button class="show-more" type="button" aria-expanded="false" data-wo-efforts><span>Show ' + more + ' more</span>' + ICON('chevron-down') + '</button>' : ''), { aside: '<p>Above 105% of FTP (263 w)</p>' });
  };
  var intervalsCard = function (R) {
    var v = function (x) { return x === null ? '—' : x; };
    return '<details class="card wo-card wo-all"><summary><h3 class="font-label">Detected intervals <span class="wo-count">' + R.iv.length + '</span></h3>' + ICON('chevron-down', 'wo-all-chev text-body-subtle') + '</summary>' +
      '<div class="wo-table-wrap" tabindex="0" role="group" aria-label="Detected intervals"><table class="wo-table wo-table-iv"><thead><tr><th scope="col">Start</th><th scope="col">Interval</th><th scope="col">Time</th><th scope="col">Avg W</th><th scope="col" class="is-wide">NP</th><th scope="col" class="is-wide">Max W</th><th scope="col"><span class="is-wide">Avg HR / Max HR</span><span class="is-narrow">HR</span></th><th scope="col" class="is-wide">Cadence</th><th scope="col" class="is-wide">TL</th></tr></thead><tbody>' +
      R.iv.map(function (r) {
        return '<tr><td class="wo-td-start">' + clock(r[9]) + '</td><th scope="row"><span class="wo-dot" style="background:' + COLORS[pzone(r[2])] + '"></span>' + r[0] + '</th><td>' + dur(r[1]) + '</td><td>' + r[2] + '</td><td class="is-wide">' + v(r[3]) + '</td><td class="is-wide">' + r[4] + '</td><td>' + r[5] + '<span class="is-wide"> / ' + r[6] + '</span></td><td class="is-wide">' + r[7] + '</td><td class="is-wide">' + v(r[8]) + '</td></tr>';
      }).join('') + '</tbody></table></div></details>';
  };
  var summary = function (R) {
    return '<div class="wo-cards">' + coachCard(R) + kindCard(R) + (R.race ? raceCard(R) : '') + statCards(R) + feelCard(R) + zoneCards(R) + (R.climbs.length ? climbsCard(R) : '') + (R.signals ? signalsCard(R) : '') + (R.notes ? notesCard(R) : '') + overChart(R) + '</div>';
  };
  // Where to ride it: the apps and devices that already have the workout first, then the ones to connect, then the file. What is
  // connected is the Profile's (cdApps); Intervals.icu passes the workout on to Garmin and MyWhoosh, and to Zwift from its own settings
  var APPS_AT = window.__cdRouter ? '#profile/apps' : 'profile.html#apps';
  var platforms = function () {
    var on = window.cdApps ? window.cdApps() : [], has = function (x) { return on.indexOf(x) >= 0; }, via = has('intervals');
    var apps = [
      ['Garmin', via, 'Sync your Garmin before you ride: the workout is in Training, under Workouts.', true], ['MyWhoosh', via, 'It is in your calendar there: open MyWhoosh and start riding.', true],
      ['Wahoo', has('wahoo'), 'It goes to your ELEMNT, BOLT or ROAM on its own.'], ['Rouvy', has('rouvy'), 'It is in your workouts there.'], ['Zwift', false, '', true]
    ];
    var row = function (x) {
      var out = x[0] === 'Zwift' && via;
      return '<li class="pf-row wo-platform"><div class="pf-row-main"><p class="flex flex-wrap items-center gap-2"><span class="font-text-default-semibold" translate="no">' + x[0] + '</span>' + (x[1] ? '<span class="tag tag-success">Workout ready</span>' : '') + (x[3] ? '<span class="font-text-small text-body-muted">via Intervals.icu</span>' : '') + '</p>' + (x[1] ? '<p class="font-text-small text-body-muted">' + x[2] + '</p>' : '') + '</div>' +
        (x[1] ? '' : '<div class="pf-row-end"><a class="btn btn-md btn-secondary' + (out ? ' btn-icon-end' : '') + '" aria-label="Connect ' + x[0] + (out ? ' in Intervals.icu' : '') + '" ' + (out ? 'href="https://intervals.icu/settings" target="_blank" rel="noopener"><span>Connect</span>' + ICON('external') : 'href="' + APPS_AT + '" data-wo-apps>Connect') + '</a></div>') + '</li>';
    };
    return '<section class="card wo-card wo-platforms" aria-labelledby="wo-platforms-h"><div class="wo-platforms-head"><h3 class="font-label" id="wo-platforms-h">Riding platforms</h3><a class="btn btn-md btn-ghost" href="' + APPS_AT + '" data-wo-apps>Manage apps</a></div>' +
      '<ul class="pf-list">' + apps.filter(function (x) { return x[1]; }).concat(apps.filter(function (x) { return !x[1]; })).map(row).join('') +
      '<li class="pf-row wo-file"><div class="pf-row-main"><p class="font-text-default-semibold">Workout file</p><p class="font-text-small text-body-muted">Use it in MyWhoosh, Zwift, TrainerDay, FulGaz, or any indoor app that imports .zwo workouts.</p></div><div class="pf-row-end"><button class="btn btn-md btn-secondary btn-icon-start" type="button" data-wo-zwo>' + ICON('download') + '<span>Download .zwo</span></button></div></li></ul></section>';
  };
  // A workout that is still to do, or that didn't happen: what it asks for, its steps and the file for the indoor apps
  var toDo = function (R) {
    return '<div class="wo-cards">' + coachCard(R) + kindCard(R) + statCards(R) +
      (R.state === 'missed' ? card('Coach’s instructions', '<p class="wo-notes">' + R.instructions + '</p>') : '') + overChart(R) +
      (R.state === 'planned' ? platforms() : '') + '</div>';
  };

  // ---------- Ride data: map and streams, linked, then the details, the hard efforts and every interval ----------
  var STREAMS = [['power', 'Power', 'w', 'var(--color-chart-power)'], ['hr', 'Heart rate', 'bpm', 'var(--color-chart-heart-rate)'], ['cadence', 'Cadence', 'rpm', 'var(--color-chart-cadence)'],
    ['speed', 'Speed', 'km/h', 'var(--color-zone-blue)'], ['elevation', 'Elevation', 'm', 'var(--color-zone-emerald)'], ['wbal', 'W′bal', '%', 'var(--color-zone-amber)'], ['temp', 'Temperature', '°C', 'var(--color-zone-orange)']];
  var streamsOf = function (R) { return STREAMS.filter(function (s) { return R.s[s[0]] && (!R.noPower || (s[0] !== 'power' && s[0] !== 'wbal')); }); };
  var iconBtn = function (attr, icon, label) { return '<button class="icon-btn" type="button" ' + attr + ' aria-label="' + label + '" title="' + label + '">' + ICON(icon) + '</button>'; };
  var mapCard = function (R) {
    var floors = R.noPower ? HZ : PZ, start = ' cx="' + R.route[0][0] + '" cy="' + R.route[0][1] + '"';
    return '<div class="card wo-map-card"><div class="wo-map" data-wo-map><svg class="wo-map-svg" viewBox="286 16 368 454" preserveAspectRatio="xMidYMid meet" role="img" aria-label="' + R.routeText + '">' + mapOf(R).land +
        '<polyline class="wo-map-route-edge" points="' + R.route.map(function (p) { return p[0] + ',' + p[1]; }).join(' ') + '"/><g class="wo-map-zones"></g>' +
        '<g translate="no">' + mapOf(R).places.map(function (x) { return '<text x="' + x[0] + '" y="' + x[1] + '" class="wo-map-place' + (x[3] ? ' is-big' : '') + '"' + (x[4] ? ' text-anchor="' + x[4] + '"' : '') + '>' + x[2] + '</text>'; }).join('') + '</g>' +
        '<circle class="wo-map-start"' + start + '/><circle class="wo-map-dot"' + start + ' visibility="hidden"/></svg>' +
        '<div class="wo-map-tools" role="group" aria-label="Map">' + iconBtn('data-wo-mapzoom="in"', 'plus', 'Zoom in') + iconBtn('data-wo-mapzoom="out"', 'minus', 'Zoom out') + iconBtn('data-wo-mapzoom="big" aria-pressed="false"', 'expand', 'Larger map') + '</div>' +
        '<p class="wo-map-note">Map drawing for the prototype</p></div>' +
      '<div class="wo-map-key"><span>' + (R.noPower ? 'Heart rate zones' : 'Power zones') + '</span><ul class="wo-legend">' + floors.map(function (x, i) { return '<li><span class="wo-dot" style="background:' + COLORS[i] + '"></span>Z' + (i + 1) + '</li>'; }).join('') + '</ul></div></div>';
  };
  var data = function (R) {
    return '<div class="wo-data-top' + (R.route ? '' : ' is-single') + '">' + (R.route ? mapCard(R) : '') +
      '<section class="card wo-card wo-data-card" aria-labelledby="wo-data-h"><h3 class="font-label" id="wo-data-h" aria-live="polite" data-wo-what></h3><dl class="wo-data-stats"></dl></section></div>' +
      '<section class="card wo-card wo-stream-card" aria-labelledby="wo-str-h"><div class="card-head"><h3 class="font-label" id="wo-str-h">Streams</h3>' + lineTabs('Charts by', 'axis', [['time', 'Time'], ['km', 'Distance']], byKm ? 'km' : 'time') + '</div>' +
      '<div class="wo-choices" role="group" aria-label="Which streams">' + streamsOf(R).map(function (s) {
        return '<button class="pill wo-stream-btn" type="button" aria-pressed="true" data-wo-stream="' + s[0] + '" style="--c:' + s[3] + '"><i aria-hidden="true"></i>' + s[1] + '</button>'; }).join('') + '</div>' +
      '<div class="wo-stream-head"><p class="wo-hint"><span class="wo-hint-mouse">Drag across the charts to look closer at a stretch.</span><span class="wo-hint-touch">Pinch the charts to look closer at a stretch.</span></p><div class="wo-stream-tools" role="group" aria-label="Zoom">' +
        iconBtn('data-wo-zoom="out"', 'minus', 'Zoom out') + iconBtn('data-wo-zoom="in"', 'plus', 'Zoom in') + '<button class="btn btn-md btn-ghost" type="button" data-wo-zoom="all">Reset zoom</button></div></div>' +
      '<div class="wo-streams" data-wo-plot tabindex="0" role="group" aria-label="The ride’s streams. Arrow keys read a moment, plus and minus zoom, zero goes back to the whole ride.">' + streamsOf(R).map(function (s) {
        return '<div class="wo-stream" data-wo-s="' + s[0] + '" style="--c:' + s[3] + '"><p class="wo-stream-name"><span>' + s[1] + '</span><b></b><small></small></p><div class="wo-stream-plot"><svg class="wo-stream-svg" viewBox="0 0 1000 100" preserveAspectRatio="none" aria-hidden="true"></svg></div><span class="wo-stream-max"></span><span class="wo-stream-min"></span></div>';
      }).join('') + '<div class="wo-time-axis" aria-hidden="true"></div><span class="wo-lit" hidden></span><span class="wo-cursor" hidden><span></span></span><span class="wo-picked" hidden></span></div>' +
      '<div class="wo-window" data-wo-window hidden><i></i></div></section>' +
      '<div class="wo-cards wo-data-more">' + detailCards(R) + (R.noPower ? '' : (R.efforts.length ? effortsCard(R) : '') + intervalsCard(R)) + '</div>';
  };

  // ---------- Curves ----------
  var curveCard = function (id, title, tipText, tabs) {
    return card(title, '<div class="wo-curve" tabindex="0" role="img" aria-label="' + title + ' of this ride against your best"><svg class="wo-curve-svg" preserveAspectRatio="none" aria-hidden="true"></svg><div class="wo-curve-labels" aria-hidden="true"></div><div class="tooltip wo-curve-tip" role="status" hidden></div></div>',
      { tip: tipText, aside: '<p class="is-avg" data-wo-range-name></p>', attrs: ' data-wo-curve="' + id + '"', tabs: tabs });
  };
  var zones = function (R) {
    return '<div class="wo-cards">' + head('Against your best', '', '<div class="section-by">' + lineTabs('Compare with your best over', 'range', RANGES, range) + '</div>') +
      (R.noPower ? '' : curveCard('power', 'Power curve', 'Your best power for every duration in this ride (solid line) against your best in the period (dashed).', lineTabs('Power in', 'unit', [['w', '<span translate="no">w</span>'], ['kg', '<span translate="no">w/kg</span>']], perKg ? 'kg' : 'w')) +
        card('Best power', '<div data-wo-best></div>', { tip: 'This ride against your best in the period, for the durations Coach tracks. A gold, silver or bronze medal means it is one of your three best of the last 90 days.' })) +
      curveCard('hr', 'Heart rate curve', 'Your highest heart rate held for every duration (solid) against your best in the period (dashed).') + '</div>';
  };
  var watts = function (v) { return perKg ? (v / KG).toFixed(1) + ' w/kg' : v + ' w'; }; // for the power curve and its table
  var MEDALS = ['gold', 'silver', 'bronze'];
  var bestTable = function () {
    return '<table class="wo-table wo-table-best"><thead><tr><th scope="col">Duration</th><th scope="col">This ride</th><th scope="col">' + RANGES.filter(function (r) { return r[0] === range; })[0][2] + '</th><th scope="col"><span class="sr-only">Share of your best</span></th></tr></thead><tbody>' +
      BEST_ROWS.map(function (b) {
        var i = CD.indexOf(b), v = R.curve.power[i], best = BEST.power[range][i], pct = v ? Math.round(v / best * 100) : 0, rank = range === 'd90' && R.ranks && R.ranks[b];
        return '<tr><th scope="row">' + cdur(b) + '</th><td>' + (rank ? '<span class="wo-medal" style="--m:var(--color-medal-' + MEDALS[rank - 1] + ')" role="img" aria-label="Rank ' + rank + ' in the last 90 days" title="Rank ' + rank + ' in the last 90 days">' + rank + '</span>' : '') + (v ? watts(v) : '—') + '</td><td>' + watts(best) + '</td><td class="wo-td-bar">' + (v ? '<span class="wo-bar"><i style="width:' + pct + '%"></i></span><span class="wo-bar-pct">' + pct + '%</span>' : '') + '</td></tr>';
      }).join('') + '</tbody></table>';
  };

  // ---------- Similar ----------
  var similar = function (R) {
    var mine = R.similar[0][3];
    return '<div class="wo-cards">' + head('Similar rides', 'Endurance rides of a similar length and route in the last 6 months.') +
      say('Coach’s note', 'Against these rides, today had the highest heart rate drift and the most time above FTP. Your recovery rides go better when you keep them under 160 w.') +
      '<div class="card wo-card wo-similar"><table class="wo-table wo-table-similar"><thead><tr><th scope="col">Ride</th><th scope="col">Duration</th><th scope="col">TL</th><th scope="col" class="is-wide">NP</th><th scope="col" class="is-wide">Avg HR</th><th scope="col">Decoupling</th><th scope="col" class="is-wide"><span class="sr-only">Shape</span></th></tr></thead><tbody>' +
      R.similar.map(function (w, i) {
        seed = 900 + i * 77; var bars = [], off = Math.round((w[3] / mine - 1) * 100);
        if (w[7]) bars = R.bars; else for (var t = 0; t < w[2];) { var long = bars.length % 2 === 0, s = long ? between(300, 1500) : between(5, 40), p = long ? between(70, 175) : between(170, 420); bars.push({ s: s, a: p, b: p, z: pzone(p) }); t += s; }
        return '<tr' + (w[7] ? ' class="is-current"' : '') + '><th scope="row">' + (w[7] ? '<b>This ride</b>' : '<b translate="no">' + w[0] + '</b>') + '<span>' + w[1] + '</span></th><td>' + dur(w[2]) + '</td><td>' + w[3] + (w[7] ? '' : '<small>' + (off > 0 ? '+' : '−') + Math.abs(off) + '%</small>') + '</td><td class="is-wide">' + w[4] + ' w</td><td class="is-wide">' + w[5] + ' bpm</td><td' + (parseFloat(w[6]) >= 5 ? ' class="is-warn"' : '') + '>' + w[6] + '</td><td class="wo-td-shape is-wide">' + shape(bars, 24, 'wo-shape') + '</td></tr>';
      }).join('') + '</tbody></table></div></div>';
  };

  // ---------- Coach ----------
  // A conversation about one workout. note: Coach's first message; suggest: [what the rider can say, Coach's answer, the plan it
  // leaves (PLANS)]; other: the answer to anything else typed. The answers are examples
  var low = function (t) { return String(t).trim().toLowerCase(); };
  function talk(o) {
    var T = o, labels = o.suggest.map(function (x) { return x[0]; });
    T.msgs = [{ role: 'coach', msg: { html: o.note, suggest: labels.slice() }, at: o.at }];
    // A suggestion's own answer (for anything typed, the other one or the first), then the suggestions not asked yet
    T.answer = function (q) {
      var i = labels.map(low).indexOf(low(q)), hit = o.suggest[i], asked = T.msgs.filter(function (m) { return m.role === 'user'; }).map(function (m) { return low(m.text); }).concat(low(q));
      var left = labels.filter(function (l, j) { return o.again ? l !== (hit && hit[0]) && o.suggest[j][2] !== 'first' : asked.indexOf(low(l)) < 0; });
      if (o.again && hit && hit[2] !== 'first') left = left.slice(0, 3).concat(o.suggest.filter(function (x) { return x[2] === 'first'; })[0][0]);
      if (!hit && o.other) return { html: o.other, suggest: left };
      return { html: (hit || o.suggest[0])[1], suggest: left, plan: hit && hit[2] };
    };
    if (o.again) T.msgs[0].msg.suggest = labels.filter(function (l, j) { return o.suggest[j][2] !== 'first'; });
    T.save = function () { if (o.key) try { sessionStorage.setItem(o.key, JSON.stringify(T.msgs.slice(1))); } catch (e) {} };
    T.reset = function () { T.msgs.length = 1; T.save(); };
    if (o.key) try { (JSON.parse(sessionStorage.getItem(o.key)) || []).forEach(function (m) { m.at = new Date(m.at); T.msgs.push(m); }); } catch (e) {}
    return T;
  }
  var stats = function (list) {
    return '<div class="card coach-stats" data-cols="4" style="--cols:4">' + list.map(function (x) {
      return '<div class="coach-stat"><span class="font-label text-body-muted">' + x[0] + '</span><span class="font-title-4-mobile lg:font-title-4">' + x[1] + '</span><span class="font-caption-default-semibold ' + (x[3] === 'good' ? 'text-good' : 'text-body-subtle') + '">' + x[2] + '</span></div>';
    }).join('') + '</div>';
  };
  // This one is also a chat in Coach (coach.js lists it first, "Coach’s note: …"): the window and the chat page share its
  // messages, kept for the tab in sessionStorage so they follow the rider between pages
  done.talk = window.CD_RIDE_CHAT = talk({
    id: 'ride-2-dec', title: 'Coach’s note: ' + done.name, name: done.name, meta: 'Wed, 2 Dec · 51.3 km · 1h57m · 127 w', key: 'cd-ride-chat-2-dec', at: new Date(2026, 11, 2, 16, 41), score: '6.5',
    href: window.__cdRouter ? '#coach/ride-2-dec' : 'coach.html#ride-2-dec',
    lead: 'You nailed the volume, but it wasn’t the easy spin the day called for: sharp punches over 300 w pushed your heart rate to 190 bpm, one day before your VO2 max session.',
    note: '<p>You nailed the volume, but it wasn’t the <strong>easy spin</strong> the day called for.</p>' +
      stats([['Duration', '1h57m', 'Plan 1h55m', 'good'], ['Load', '71', 'Plan 70', 'good'], ['Cadence', '81 rpm', 'Plan 90'], ['Max HR', '190 bpm', '+6 vs usual']]) +
      '<ul><li>Cadence settled at 81 rpm instead of a smooth 90.</li>' +
        '<li>The effort was surgy: over an hour easy, but several punches over 300 w spiked your heart rate to 190 bpm.</li>' +
        '<li>With the weekend’s fatigue, heart rate crept up 6.3% across the second half.</li></ul>' +
      '<p>With <button class="wo-chip" type="button">VO2 max 5×4</button> on the calendar tomorrow, keeping today <strong>flat and disciplined</strong> would have left your legs fresher for the reps that count.</p>' +
      '<p>Were those spikes forced by the terrain, or were the legs just itching to push?</p>',
    suggest: [
      ['The terrain forced it', '<p>That makes sense: most of the spikes line up with the <strong>short climbs around Maia</strong>.</p><ul><li>Shift down early and let the speed drop on the ramps.</li><li>On a recovery day it’s fine to crawl up them.</li></ul><p>For tomorrow’s VO2 max, have a light dinner and get to bed early.</p>'],
      ['My legs felt good', '<p>Good sign that the legs are coming round, but <strong>save it for tomorrow</strong>: the 5×4 is where that freshness pays off.</p><p>On easy days, if you feel great, the job is to stay bored.</p>'],
      ['Should I move tomorrow’s VO2 max?', '<p><strong>No need to move it.</strong> Heart rate was high, but the load was right on plan.</p><ul><li>Sleep well and keep breakfast light.</li><li>Warm up for 15 min before the first rep.</li><li>If your resting heart rate is 5 bpm above usual in the morning, tell me and I’ll swap it for threshold.</li></ul>']
    ]
  });
  done.talk.open = function (opener) { open('done', opener); }; // the ride window, from the chat
  indoor.talk = talk({ at: new Date(2026, 10, 19, 19, 52), score: '8',
    lead: 'A well-raced crit: you stayed in the front group all the way and crossed the line 9 seconds behind the winner, with your strongest minute saved for the end.',
    note: '<p>A well-raced crit: you stayed in the front group all the way and crossed the line 9 seconds behind the winner.</p>' +
      '<ul><li>You averaged 234 w, a little under your FTP, and let the others do the chasing.</li><li>The last minute, at 352 w, is your 3rd best of the last 90 days.</li><li>Your heart rate came down 31 bpm in the minute after the line: you recover fast.</li></ul>' +
      '<p>Was the sprint late because you were boxed in, or were you waiting for it?</p>',
    suggest: [['I was boxed in', '<p>It happens in a group of 47. With two minutes to go, <strong>move up before the last corner</strong>: it costs you a few watts there and saves you a sprint from behind.</p>'],
      ['I was waiting', '<p>Good patience. Your W′bal was still at 41%, so next time you can open <strong>10 seconds earlier</strong> and still hold it to the line.</p>']] });
  nopower.talk = talk({ at: new Date(2026, 10, 22, 11, 2), score: '7.5',
    lead: 'Just what a Sunday needs: nearly an hour and a half of easy riding, with your heart rate under threshold the whole way.',
    note: '<p>Just what a Sunday needs: nearly an hour and a half of easy riding, with your heart rate under threshold the whole way.</p>' +
      '<p>There was no power meter on this ride, so the load comes from your heart rate. It is a good estimate for steady rides like this one, and less so for short, hard efforts.</p>',
    suggest: [['Does it count for my fitness?', '<p><strong>It does.</strong> Its load goes into your fitness and your fatigue like any other ride’s. Only your power curve stays as it was.</p>']] });
  mountain.talk = talk({ at: new Date(2026, 10, 28, 14, 20), score: '9',
    lead: 'Four climbs, and you rode them all alike: between 181 and 190 w, with the strongest one at the end. That is how a long day in the hills should be paced.',
    note: '<p>Four climbs, and you rode them all alike. That is how a long day in the hills <strong>should be paced</strong>.</p>' +
      stats([['Climbing', '1,704 m', 'In 4 climbs'], ['Load', '185', 'No plan that day'], ['Last climb', '190 w', 'The strongest', 'good'], ['Decoupling', '−1.5%', 'Under 5%', 'good']]) +
      '<ul><li>You spent an hour on the way up to Serra da Freita at 184 w, or 3.1 w/kg, well under your FTP.</li><li>Your heart rate stayed between 158 and 159 bpm on average on every climb, so you never paid for the one before.</li><li>It was 6 °C at the top: a cold descent after a long climb costs more than it looks.</li></ul>' +
      '<p>Did you eat on the way, or only when you stopped in Manhouce?</p>',
    suggest: [['I ate all the way', '<p>It shows in the last climb. <strong>Keep that habit</strong>: 60 to 90 g of carbs an hour on any ride over three hours.</p>'],
      ['Only when I stopped', '<p>Then there is more to gain. Try <strong>something small every 30 minutes</strong> on the next long one, from the first hour, and the last climb will feel easier.</p>'],
      ['Could I have gone harder?', '<p><strong>On one of them, yes.</strong> At 184 w you were at 74% of your FTP. On the next one, ride the first three like today and take the last one at 210 w.</p>']] });
  var PUT_BACK = 'Put it back as it was';
  planned.talk = talk({ at: new Date(2026, 11, 2, 18, 5), again: true, ask: 'Or describe how you want the workout changed…',
    note: '<p>Tell me what to change and I’ll rebuild the workout around it. The rest of your week stays the same.</p>',
    other: '<p>I can make it easier, shorter or harder, fit it in half an hour or swap it for endurance. Which one suits you?</p>',
    suggest: [['I’m tired, make it easier', '<p>Then let’s take the edge off and keep the day. It is now <strong>four reps of 4 minutes at 110%</strong> (275 w), one less than before.</p>', 'easier'],
      ['Make it shorter', '<p>Done: <strong>four reps of 3 minutes at 115%</strong> (288 w). You save 21 minutes and keep the part that counts.</p>', 'shorter'],
      ['Make it harder', '<p>Here it is: <strong>six reps of 4 minutes at 115%</strong> (288 w), with 3 minutes of rest. Your fatigue is above your fitness, so stop at five if the power drops.</p>', 'harder'],
      ['I only have 30 minutes', '<p>Half an hour is enough for <strong>four reps of 2 minutes at 120%</strong> (300 w). Short, but it keeps the week’s hard day.</p>', 'half'],
      ['Skip the intervals, just endurance', '<p>No reps then: <strong>45 minutes in zone 2</strong>, around 170 w, with the same warm up and cool down. We’ll fit the VO2 max in next week.</p>', 'easy'],
      [PUT_BACK, '<p>Back to the <strong>five reps of 4 minutes at 115%</strong> (288 w).</p>', 'first']] });
  missed.talk = talk({ at: new Date(2026, 11, 1, 7, 0), // the same story as Coach's chat "Missed workout: Z2 endurance"
    lead: 'This one didn’t happen, and that’s fine. If you want, I can adjust your plan to keep the week balanced.',
    note: '<p>Looks like yesterday’s <strong>Z2 endurance</strong> didn’t happen. That’s fine. If you want, I can adjust your plan to keep the week balanced.</p>',
    suggest: [['Adjust my plan', '<p>Z2 endurance moved to Saturday, and Sunday’s long ride is 30 minutes shorter, so the week’s load stays the same.</p>'],
      ['Leave it as it is', '<p>No problem, your plan stays as it is. Ask me any time if you change your mind.</p>'],
      ['I wasn’t feeling well', '<p>Then you did well to stay off the bike. <strong>Tell me how you wake up tomorrow</strong> and we’ll decide on the next hard one.</p>']] });

  // ---------- Dialogs ----------
  var make = function (cls, id, by, html) { var x = document.createElement('dialog'); x.className = cls; x.id = id; x.setAttribute('aria-labelledby', by); x.innerHTML = html || ''; document.body.appendChild(x); return x; };
  var d = make('modal wo-modal', 'workout-modal', 'wo-title');
  var confirmD = make('modal coach-confirm wo-confirm', 'workout-delete-modal', 'wo-del-title');
  // More, on phones and tablets: a bottom sheet over the window (the DS sheet: title, rows, Delete in red), rising and stacking like the Coach's note
  var moreSheet = make('sheet wo-more-sheet', 'workout-more-sheet', 'wo-more-sheet-title');
  // Coach, second level: the whole note and the conversation about this workout, over the window. Built from the Coach chat's
  // own pieces (coach.js / prototype.css "Coach (chat)")
  var chatD = make('modal wo-chat-modal', 'workout-coach-modal', 'wo-chat-title', '<header class="wo-coach-head wo-chat-head"></header><div class="wo-chat-body coach-thread" data-wo-chat-scroll aria-live="polite"></div>' +
    '<form class="coach-dock wo-chat-dock" data-wo-composer><div class="coach-dock-row"><div class="coach-box"><textarea rows="1" aria-label="Message Coach" id="wo-msg"></textarea>' +
      '<button class="coach-send" type="submit" aria-label="Send" disabled>' + ICON('arrow-up') + '</button></div></div></form>');
  var timeHTML = function (at) { // under the rider's bubble, beside Copy / Good / Bad, as in the chat
    var t = at.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
    return '<time class="coach-time" datetime="' + at.toISOString() + '" aria-label="Sent at ' + t + '">' + t + '</time>';
  };
  var tools = function (at) {
    var b = function (tool, label, icon, press) { return '<button class="coach-tool" type="button" data-wo-tool="' + tool + '" aria-label="' + label + '"' + (press ? ' aria-pressed="false"' : '') + '>' + ICON(icon) + '</button>'; };
    return '<div class="coach-tools">' + b('copy', 'Copy', 'copy') + b('good', 'Good answer', 'thumb-up', 1) + b('bad', 'Bad answer', 'thumb-down', 1) + timeHTML(at) + '</div>';
  };
  var pills = function () {
    var last = R.talk.msgs[R.talk.msgs.length - 1], list = last.role === 'coach' && last.msg.suggest || [];
    return list.length ? '<div class="coach-suggest">' + list.map(function (q) { return '<button class="pill coach-pill" type="button" data-wo-ask="' + q.replace(/"/g, '&quot;') + '">' + q + '</button>'; }).join('') + '</div>' : '';
  };
  var userTurn = function (text, at) { var p = document.createElement('p'); p.textContent = text; return '<div class="coach-user-turn"><div class="coach-user">' + p.outerHTML + '</div>' + timeHTML(at) + '</div>'; };
  var coachTurn = function (m, note) { return '<article class="coach-turn' + (note ? ' wo-note-turn' : '') + '"><div class="coach-body"><div class="coach-msg">' + (m.msg.html || '') + '</div>' + tools(m.at) + '</div></article>'; };

  // ---------- Opening one ----------
  // range: what the curves are compared with; perKg: power in w/kg there; byKm: Ride data's charts by distance instead of time
  var range = 'd90', perKg = false, byKm = false, from = null, next = null, loadTimer = 0, collapseBy = 0, undo = [];
  var $ = function (s) { return d.querySelector(s); }, $$ = function (s) { return [].slice.call(d.querySelectorAll(s)); };
  // Loading, as the app's pages (openPage in app.js): the window and each of its tabs, for a moment. The header stays, with the
  // workout's name, the tabs, More and Close, and the large loader is in the middle of the space under it; then the content fades in
  var OPEN_MS = 600;
  function spot() { // in the middle of what you see of the content, in its own coordinates
    var body = $('.wo-body'), head = $('.wo-head').offsetHeight - clamp(d.scrollTop, 0, collapseBy);
    return { x: body.offsetWidth / 2, y: (head + d.clientHeight) / 2 - body.offsetTop + d.scrollTop };
  }
  function loaded() { clearTimeout(loadTimer); loadTimer = 0; window.cdBusy($('.wo-body'), false, { now: true }); } // at once: closed, or another tab before this one was ready
  function load(then) {
    window.cdBusy($('.wo-body'), true, { mode: 'page', delay: 0, keep: '[data-busy-keep]', at: spot() });
    var end = Date.now() + OPEN_MS, ready = function () { loadTimer = 0; window.cdBusy($('.wo-body'), false); };
    loadTimer = then ? setTimeout(function () { then(); loadTimer = setTimeout(ready, end - Date.now()); }, OPEN_MS * .75) : setTimeout(ready, OPEN_MS); // drawn a little before, so the fade is smooth
  }
  function render() {
    undo.forEach(function (f) { f(); }); undo = [];
    var panels = { summary: summary, data: data, zones: zones, similar: similar };
    d.classList.toggle('is-plan', !!R.state);
    d.innerHTML = actions(R) + header(R) + '<div class="wo-body">' + (R.state ? '<div class="wo-panel" id="wo-p-plan">' + toDo(R) + '</div>' : tabsOf(R).map(function (t, i) {
      return '<section class="wo-panel" role="tabpanel" id="wo-p-' + t[0] + '" aria-labelledby="wo-t-' + t[0] + '" tabindex="0"' + (i ? ' hidden' : '') + '>' + panels[t[0]](R) + '</section>'; }).join('')) + '</div>';
    wire();
  }
  function show(id, back) {
    R = RIDES[id] || done; from = back || null; range = 'd90'; perKg = byKm = false;
    loaded(); render();
    d.scrollTop = 0; measureHead(); requestAnimationFrame(function () { measureHead(); placeTips(); placeLoader(); });
    load(function () { measureHead(); drawVisible(); });
  }
  function open(id, opener) { next = id; window.cdOpenDialog(d, opener); next = null; }
  window.cdWorkout = { open: open };
  // A button that opens the window says which one it wants (data-workout: Admin tools). Seen before the page's own handler opens it
  document.addEventListener('click', function (e) { var b = e.target.closest('[data-workout]'); if (!b) return; next = b.dataset.workout; setTimeout(function () { next = null; }); }, true);
  d.cdOnOpen = function () { show(next || 'done'); };
  d.addEventListener('close', loaded);

  // ---------- Header ----------
  // It opens as a banner; scrolling folds it into a slim bar (title and tabs stay). Scroll-linked, transforms only
  function onHeadScroll() {
    var p = collapseBy ? clamp(d.scrollTop / collapseBy, 0, 1) : 0;
    d.style.setProperty('--wo-p', p.toFixed(3));
    d.classList.toggle('is-collapsed', p > 0.5);
    placeLoader();
  }
  function placeLoader() { var l = loadTimer && $('.busy-loader'), at; if (l) { at = spot(); l.style.left = at.x + 'px'; l.style.top = at.y + 'px'; } } // it stays there while the header folds
  function measureHead() {
    var hero = $('.wo-hero'), text = $('.wo-head-text'), title = $('#wo-title'), more = $('.wo-more'), H = hero ? hero.offsetHeight : 0, band = parseFloat(getComputedStyle(d).getPropertyValue('--wo-band')) || 64;
    if (!H) return;
    collapseBy = H - band;
    var dx = from ? 52 : R.route ? 0 : 44, fs = parseFloat(getComputedStyle(title).fontSize) || 28, acts = $('.wo-head-actions').lastElementChild;
    var avail = hero.offsetWidth - 2 * text.offsetLeft - dx - (acts.offsetLeft + acts.offsetWidth - more.offsetLeft) - 16;
    if (R.route) { // folded, the map fits the route in the bar, to the left of the buttons; the title ends before it
      var ends = function (i) { var v = R.route.map(function (p) { return p[i]; }); return [Math.min.apply(null, v), Math.max.apply(null, v)]; }, x = ends(0), y = ends(1), map = $('.wo-hero-map svg');
      var unit = Math.min(band * .72 / (y[1] - y[0]), 64 / (x[1] - x[0]), H / 440), k = unit * 440 / H; // px for one of the map's units, and the open banner's size times k
      var end = text.offsetLeft + text.offsetWidth - (acts.offsetLeft + acts.offsetWidth - more.offsetLeft) - 16, at = hero.offsetWidth - parseFloat(getComputedStyle(map).right) - ((mapOf(R).hero || -6000) + 6700 - x[1]) * unit;
      [['--wo-map-k', k.toFixed(4)], ['--wo-map-line', (.65 / k).toFixed(3)], ['--wo-map-x', Math.min(0, end - at).toFixed(1) + 'px'], ['--wo-map-y', ((450 - (y[0] + y[1]) / 2) * unit - band / 2).toFixed(1) + 'px']].forEach(function (v) { d.style.setProperty(v[0], v[1]); });
      avail = Math.min(end, at) - (x[1] - x[0]) * unit - 12 - text.offsetLeft - dx;
    }
    d.style.setProperty('--wo-tdx', dx + 'px');
    d.style.setProperty('--wo-tdy', ((H - band / 2) - (text.offsetTop + title.offsetTop + title.offsetHeight / 2)) + 'px');
    var size = Math.min(18 / fs, Math.max(14 / fs, avail / (Math.min(title.scrollWidth, text.offsetWidth) + 1))); // 18px, or smaller to fit, down to 14px; a longer name is cut
    d.style.setProperty('--wo-ts', size.toFixed(3)); d.style.setProperty('--wo-tw', (avail / size).toFixed(1) + 'px');
    onHeadScroll();
  }
  d.addEventListener('scroll', onHeadScroll, { passive: true });
  document.addEventListener('cd-apps', function () { var x = $('.wo-platforms'); if (d.open && x) x.outerHTML = platforms(); }); // connected in the Profile, over this window
  window.addEventListener('resize', function () { if (d.open) { measureHead(); drawVisible(); placeLoader(); } });
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)'), sheetMode = window.matchMedia('(max-width: 1023px)');
  function toMap() { d.scrollTo({ top: collapseBy, behavior: reduce.matches ? 'auto' : 'smooth' }); } // a stretch opened from its row: Ride data's map and charts, with the header folded
  function select(name, focus) {
    var was = $('[role="tabpanel"]:not([hidden])').id === 'wo-p-' + name;
    if (!was) loaded();
    $$('[role="tab"]').forEach(function (t) {
      var on = t.id === 'wo-t-' + name;
      t.setAttribute('aria-selected', String(on)); t.tabIndex = on ? 0 : -1;
      if (on) { if (focus) t.focus(); t.scrollIntoView({ block: 'nearest', inline: 'nearest' }); }
    });
    $$('[role="tabpanel"]').forEach(function (p) { p.hidden = p.id !== 'wo-p-' + name; });
    d.scrollTop = Math.min(d.scrollTop, collapseBy); // the tab from its top; an open header stays open, a folded one folded
    drawVisible();
    if (!was) load();
  }

  // ---------- What the buttons do ----------
  var moreBtn = function () { return $('[data-wo-more]'); }, menuTimer = 0;
  // More opens and closes like the app's other dropdowns (av-menu-in / av-menu-out, prototype.css)
  function setMenu(open) {
    var menu = $('#wo-more-menu'); if (!menu) return;
    moreBtn().setAttribute('aria-expanded', String(open));
    clearTimeout(menuTimer); menu.classList.remove('is-closing');
    if (open) { menu.hidden = false; menu.querySelector('[role="menuitem"]').focus(); return; }
    if (menu.hidden) return;
    if (reduce.matches) { menu.hidden = true; return; }
    menu.classList.add('is-closing');
    menuTimer = setTimeout(function () { menu.hidden = true; menu.classList.remove('is-closing'); }, 120);
  }
  var menuOpen = function () { var m = $('#wo-more-menu'); return m && !m.hidden && !m.classList.contains('is-closing'); };
  function act(a) { if (a === 'rename') rename(); else if (a === 'delete') askDelete(); }
  function askDelete() {
    var S = R.state;
    confirmD.innerHTML = '<div class="modal-header"><h2 class="heading-l" id="wo-del-title">' + (S ? 'Delete this planned workout?' : 'Delete workout?') + '</h2><button class="icon-btn modal-close ml-auto" type="button" data-close aria-label="Close">' + ICON('close', 'text-body-subtle') + '</button></div>' +
      '<div class="hdivider" role="presentation"></div><p class="font-text-default text-body-muted">' + (S ? 'This removes it from your calendar and any connected platforms.'
        : '“<span class="text-body" translate="no">' + R.name + '</span>” will be removed from your calendar and from what Coach knows about your training. It stays on ' + (R.link === STRAVA ? 'Strava' : 'Intervals.icu') + '. <span>This cannot be undone.</span>') + '</p>' +
      '<div class="wo-del-actions"><button class="btn btn-lg btn-ghost" type="button" data-close>Cancel</button>' + (S === 'planned' ? '<button class="btn btn-lg btn-secondary" type="button" data-wo-del-confirm>Delete and regenerate plan</button>' : '') + '<button class="btn btn-lg btn-delete" type="button" data-coach-del-confirm data-wo-del-confirm>Delete</button></div>';
    window.cdOpenDialog(confirmD, moreBtn());
  }
  confirmD.addEventListener('click', function (e) { if (e.target.closest('[data-wo-del-confirm]')) { window.cdCloseDialog(confirmD); window.cdCloseDialog(d); } });
  function rename() {
    var t = $('#wo-title'); t.contentEditable = 'true'; t.focus();
    var r = document.createRange(); r.selectNodeContents(t); var s = getSelection(); s.removeAllRanges(); s.addRange(r);
  }
  // A row of the sheet closes it; it acts once the sheet has gone (the window is inert while it is open)
  var sheetAction = null;
  moreSheet.addEventListener('click', function (e) { var row = e.target.closest('[data-wo-act]'); if (row) { sheetAction = row.dataset.woAct; window.cdCloseDialog(moreSheet); } });
  moreSheet.addEventListener('close', function () { var a = sheetAction; sheetAction = null; if (a) act(a); else if (d.open) moreBtn().focus({ preventScroll: true }); });
  // The window steps back (is-stacked) under the note and under More, and comes forward as soon as they start to close
  [moreSheet, chatD].forEach(function (x) { new MutationObserver(function () { if (!x.open || x.classList.contains('is-closing')) d.classList.remove('is-stacked'); }).observe(x, { attributes: true, attributeFilter: ['class', 'open'] }); });

  d.addEventListener('click', function (e) {
    var on = function (s) { return e.target.closest(s); }, b;
    if (menuOpen() && !on('.wo-more')) setMenu(false);
    if (b = on('.wo-tabs [role="tab"]')) select(b.id.slice(5));
    else if (on('[data-wo-more]')) {
      if (!sheetMode.matches) { setMenu(!menuOpen()); return; }
      sheetAction = null;
      moreSheet.innerHTML = '<h2 class="sheet-title" id="wo-more-sheet-title">' + named(R) + '</h2><div class="sheet-list">' + ACTS(R).map(function (a) { return '<button class="sheet-item' + (a[0] === 'delete' ? ' sheet-item-danger' : '') + '" type="button" data-wo-act="' + a[0] + '">' + a[1] + '</button>'; }).join('') + '</div>';
      window.cdOpenDialog(moreSheet, moreBtn()); d.classList.add('is-stacked');
    } else if (b = on('[data-wo-act]')) { setMenu(false); act(b.dataset.woAct); }
    else if (on('[data-wo-apps]')) { if (sheetMode.matches) window.cdCloseDialog(d); } // Profile > Apps: a window over this one on desktop, a page on phones and tablets
    else if (on('[data-wo-back]')) { show(from); d.focus({ preventScroll: true }); }
    else if (b = on('[data-wo-coach-open]')) openChat(b);
    else if (b = on('.line-tab')) {
      [].forEach.call(b.parentNode.querySelectorAll('.line-tab'), function (x) { x.setAttribute('aria-pressed', String(x === b)); });
      var what = b.parentNode.dataset.woTabs, v = b.dataset.value;
      if (what === 'view') $('.wo-ride-chart').dataset.woView = v; else if (what === 'axis') byKm = v === 'km'; else if (what === 'unit') perKg = v === 'kg'; else range = v;
      drawVisible();
    } else if (b = on('[data-wo-climb]')) { var c = R.climbs[+b.dataset.woClimb]; select('data', true); setView(c.a, c.b); toMap();
    } else if (b = on('[data-wo-effort]')) { showEffort(R.efforts[+b.dataset.woEffort]);
    } else if (b = on('[data-wo-efforts]')) {
      var open = b.getAttribute('aria-expanded') !== 'true', rows = $$('.wo-effort-row');
      rows.forEach(function (r, i) { r.hidden = !open && i >= FIRST; });
      b.setAttribute('aria-expanded', String(open)); b.firstChild.textContent = open ? 'Show less' : 'Show ' + (rows.length - FIRST) + ' more';
      if (open) rows[FIRST].focus({ preventScroll: true });
    } else if (b = on('[data-wo-zwo]')) {
      var a = document.createElement('a'), url = URL.createObjectURL(new Blob([zwo(R.name, R.plan)], { type: 'application/xml' }));
      a.href = url; a.download = R.name.replace(/×/g, 'x').replace(/[^\w]+/g, '-') + '.zwo'; a.click(); setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
    } else if (b = on('[data-wo-stream]')) {
      var yes = b.getAttribute('aria-pressed') !== 'true';
      b.setAttribute('aria-pressed', String(yes)); $('[data-wo-s="' + b.dataset.woStream + '"]').hidden = !yes;
    }
  });
  d.addEventListener('keydown', function (e) {
    var tab = e.target.closest('.wo-tabs [role="tab"]'), menu = e.target.closest('#wo-more-menu'), radio = e.target.closest('[data-wo-feel] [role="radio"]'), title = e.target.closest('#wo-title');
    if (tab) {
      var tabs = $$('.wo-tabs [role="tab"]'), i = tabs.indexOf(tab), j = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: tabs.length - 1 }[e.key];
      if (j !== undefined) { e.preventDefault(); select(tabs[(j + tabs.length) % tabs.length].id.slice(5), true); }
    } else if (menu) {
      var items = [].slice.call(menu.querySelectorAll('[role="menuitem"]')), at = items.indexOf(document.activeElement);
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); items[(at + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length].focus(); }
      else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); setMenu(false); moreBtn().focus(); }
      else if (e.key === 'Tab') setMenu(false);
    } else if (radio && /^Arrow(Right|Left|Up|Down)$/.test(e.key)) { // within the faces or the numbers, like radio buttons
      e.preventDefault(); var to = /Right|Down/.test(e.key) ? radio.nextElementSibling : radio.previousElementSibling; if (to) { to.focus(); to.click(); }
    } else if (title && title.isContentEditable && (e.key === 'Enter' || e.key === 'Escape')) { e.preventDefault(); e.stopPropagation(); title.blur(); }
  });
  d.addEventListener('focusout', function (e) {
    if (e.target.id !== 'wo-title' || !e.target.isContentEditable) return;
    e.target.contentEditable = 'false'; R.name = e.target.textContent.trim() || R.name; e.target.textContent = R.name; measureHead();
  });

  // How did it feel? Each tap saves at once; the status says what was kept
  function feelStatus() {
    var f = R.feel, out = $('.wo-feel-status'); if (!out) return;
    out.innerHTML = f.feel ? ICON('check') + '<span>Saved: ' + f.feel.toLowerCase() + (f.rpe ? ', effort ' + f.rpe + '/10' : '') + (f.note ? ', with a note' : '') + '</span>' : '';
  }
  function wireFeel() {
    var feel = $('[data-wo-feel]'); if (!feel) return;
    var form = feel.querySelector('[data-wo-note]'), add = feel.querySelector('[data-wo-comment]'), field = feel.querySelector('input');
    field.value = R.feel.note || ''; feelStatus();
    feel.addEventListener('click', function (e) {
      var b = e.target.closest('[role="radio"]');
      if (b) {
        [].forEach.call(b.parentNode.children, function (c) { c.setAttribute('aria-checked', String(c === b)); c.tabIndex = c === b ? 0 : -1; });
        if (b.dataset.woFeelOpt) R.feel.feel = b.dataset.woFeelOpt; else R.feel.rpe = +b.dataset.woRpeOpt;
        feel.querySelector('.wo-feel-extra').hidden = false; feelStatus();
      } else if (e.target.closest('[data-wo-comment]')) { add.hidden = true; form.hidden = false; field.focus(); }
    });
    form.addEventListener('submit', function (e) { e.preventDefault(); form.hidden = true; R.feel.note = field.value.trim(); add.hidden = false; add.textContent = R.feel.note ? 'Edit note' : 'Add a note'; add.focus(); feelStatus(); });
  }

  // ---------- The conversation ----------
  var $c = function (sel) { return chatD.querySelector(sel); };
  function openChat(opener) { window.cdOpenDialog(chatD, opener); d.classList.add('is-stacked'); }
  // Opening shows the whole conversation: the note from the top, or the latest messages once the rider has replied
  chatD.cdOnOpen = function () {
    var T = R.talk;
    $c('.wo-chat-head').innerHTML = COACH_MARK + '<div class="wo-chat-titles"><h2 class="wo-h4" id="wo-chat-title">' + (R.state === 'planned' ? 'Modify: ' + R.name : 'Coach’s note') + '</h2><p class="wo-sub">' + (R.state === 'planned' ? '' : named(R) + ' · ') + '<span>' + R.short + '</span></p></div>' + (T.score ? score(T.score) : '') +
      (T.href ? '<a class="btn btn-md btn-secondary wo-chat-open" href="' + T.href + '" data-wo-chat-open aria-label="Open in chat" title="Continue this conversation in Coach">' + ICON('expand') + '<span>Open in chat</span></a>' : '') +
      '<button class="icon-btn modal-close" type="button" data-close aria-label="Close">' + ICON('close', 'text-body-subtle') + '</button>';
    chatInput.placeholder = T.ask || 'Ask Coach about this ride';
    thread.innerHTML = T.msgs.map(function (m, i) { return m.role === 'user' ? userTurn(m.text, m.at) : coachTurn(m, !i); }).join('') + pills();
    thread.scrollTop = T.msgs.length > 1 ? thread.scrollHeight : 0;
  };
  // On the chat page itself, closing the note shows what was said in it
  var onChatPage = function () { var T = done.talk; return window.__cdRouter ? location.hash === T.href : /coach\.html$/.test(location.pathname) && location.hash === '#' + T.id; };
  chatD.addEventListener('close', function () {
    if (d.open && chatD.cdOpener) chatD.cdOpener.focus({ preventScroll: true });
    if (pending && typing) { typing.stop(); answered(); } // closed while Coach was writing: the answer is kept whole
    if (onChatPage() && window.__coachRender) window.__coachRender();
  });
  // The rider's bubble, Coach's dots, then the answer written out (cdPen, as in the chat).
  // typing: its timer, then its writer, while there is an answer on the way
  var typing = null, pending = null;
  var thread = $c('[data-wo-chat-scroll]'), chatInput = $c('#wo-msg'), chatSend = $c('.coach-send');
  var flow = cdPen.follow(thread, 80);
  thread.addEventListener('scroll', flow.scrolled, { passive: true });
  // The composer floats over the end of the conversation, as in the chat: the messages pass under its gradient, and the
  // thread keeps room for it (its height grows with the field)
  var dock = $c('[data-wo-composer]');
  if (window.ResizeObserver) new ResizeObserver(function () { chatD.style.setProperty('--wo-dock-h', dock.offsetHeight + 'px'); }).observe(dock);
  // An answer is in: it joins the conversation and, if it changed the workout, the window behind is drawn again with it
  function answered() {
    var p = pending, at = new Date(); typing = null; pending = null; thread.removeAttribute('aria-busy');
    R.talk.msgs.push({ role: 'coach', msg: p, at: at }); R.talk.save();
    if (p.plan && PLANS[p.plan]) {
      var x = PLANS[p.plan], top = d.scrollTop; R.name = x[0]; R.type = x[1]; R.plan = x[2]; R.instructions = x[3]; R.draw();
      render(); d.scrollTop = top; measureHead(); drawVisible(); chatD.cdOpener = $('[data-wo-coach-open]');
      $c('#wo-chat-title').textContent = 'Modify: ' + R.name;
    }
    return at;
  }
  var send = function (text) {
    if (typing) return;
    var old = thread.querySelector('.coach-suggest'); if (old) old.remove();
    var at = new Date();
    pending = R.talk.answer(text);
    R.talk.msgs.push({ role: 'user', text: text, at: at }); R.talk.save();
    thread.insertAdjacentHTML('beforeend', userTurn(text, at) + '<article class="coach-turn"><div class="coach-body"><div class="coach-msg"><span class="coach-thinking"><i></i><i></i><i></i><span>Looking at your ride</span></span></div></div></article>');
    var turn = thread.lastElementChild, body = turn.querySelector('.coach-msg');
    flow.start(); flow.go(); chatSend.disabled = true;
    var wait = function (ms, then) { var id = setTimeout(then, ms); typing = { stop: function () { clearTimeout(id); } }; };
    wait(750, function () { body.firstChild.classList.add('is-leaving'); wait(150, function () { // the dots fade out, then the words come
      body.innerHTML = pending.html;
      if (window.cdI18n) { cdI18n.translate(body); body.setAttribute('data-i18n-wait', ''); } // Portuguese before it is written out
      thread.setAttribute('aria-busy', 'true'); // a screen reader waits for the whole answer
      typing = cdPen.write(body, { moved: flow.go, done: function () {
        body.removeAttribute('data-i18n-wait');
        body.insertAdjacentHTML('afterend', tools(answered()));
        turn.insertAdjacentHTML('afterend', pills());
        cdPen.rise(body.nextElementSibling); if (turn.nextElementSibling) cdPen.rise(turn.nextElementSibling, 80);
        chatSend.disabled = !chatInput.value.trim();
        flow.go();
      } });
    }); });
  };
  var autosize = function () { chatInput.style.height = 'auto'; chatInput.style.height = Math.min(chatInput.scrollHeight, 168) + 'px'; chatSend.disabled = !!typing || !chatInput.value.trim(); };
  chatInput.addEventListener('input', autosize);
  chatInput.addEventListener('keydown', function (e) { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); dock.requestSubmit(); } });
  dock.addEventListener('submit', function (e) {
    e.preventDefault();
    var text = chatInput.value.trim(); if (!text || typing) return;
    chatInput.value = ''; autosize(); send(text);
  });
  chatD.addEventListener('click', function (e) {
    // Open in chat: the same conversation on the Coach page (an answer still being typed is kept whole), with the ride one
    // click away there. The note and the ride window close on the way
    if (e.target.closest('[data-wo-chat-open]')) {
      e.preventDefault();
      if (pending) { if (typing) typing.stop(); answered(); }
      var here = onChatPage(), href = R.talk.href;
      window.cdCloseDialog(chatD); window.cdCloseDialog(d);
      if (here) return; // closing the note renders the chat
      if (window.__cdRouter) location.hash = href; else location.href = href;
      return;
    }
    if (e.target.closest('.wo-chip')) { window.cdCloseDialog(chatD); show('planned', R.id); return; } // the workout the note talks about, with a way back
    var ask = e.target.closest('[data-wo-ask]');
    if (ask) { send(ask.dataset.woAsk); return; }
    var tool = e.target.closest('[data-wo-tool]'); if (!tool) return;
    var name = tool.dataset.woTool;
    if (name === 'copy') {
      try { navigator.clipboard.writeText(tool.closest('.coach-body').querySelector('.coach-msg').innerText); } catch (err) {}
      tool.innerHTML = ICON('check'); tool.setAttribute('aria-label', 'Copied');
      setTimeout(function () { tool.innerHTML = ICON('copy'); tool.setAttribute('aria-label', 'Copy'); }, 1500);
    } else {
      var on = tool.getAttribute('aria-pressed') !== 'true';
      tool.setAttribute('aria-pressed', String(on));
      if (on) tool.parentNode.querySelector('[data-wo-tool="' + (name === 'good' ? 'bad' : 'good') + '"]').setAttribute('aria-pressed', 'false');
    }
  });

  // ---------- Charts ----------
  // The axes they all share: the values on the right, the time under it. f: { min, max, every, unit, total, from }
  var NICE = [10, 30, 60, 120, 300, 600, 900, 1800, 3600];
  var tick = function (t) { return t ? dur(t) : '0'; };
  var KMS = [.1, .2, .5, 1, 2, 5, 10, 20, 50];
  var kmTicks = function (from, to, width) { // [km, its label] for an axis this wide
    var step = KMS.filter(function (n) { return (to - from) / n <= Math.max(3, width / 90); })[0] || 100, out = [];
    for (var k = Math.ceil(from / step - 1e-6); k * step <= to - step * .25; k++) out.push([k * step, k ? (k * step).toFixed(step < 1 ? 1 : 0) + ' km' : '0']);
    return out;
  };
  function frame(box, f) {
    var W = box.clientWidth, H = box.clientHeight, L = 1, right = f.unit === 'bpm' || f.unit === 'w/kg' ? 58 : 48, T = 10, B = 24, pw = W - L - right, ph = H - T - B, min = f.min || 0, grid = '', lab = '';
    var X = function (t) { return L + t / f.total * pw; }, Y = function (v) { return T + (1 - (clamp(v, min, f.max) - min) / (f.max - min)) * ph; };
    for (var v = min; v <= f.max; v += f.every) { grid += '<line class="pc-grid" x1="' + L + '" x2="' + (L + pw) + '" y1="' + Y(v) + '" y2="' + Y(v) + '"/>'; lab += '<span class="pc-ylabel" style="right:0;top:' + (Y(v) - 8) + 'px">' + v + ' ' + f.unit + '</span>'; }
    if (!f.X) { var step = NICE.filter(function (n) { return f.total / n <= Math.max(3, pw / 110); })[0] || 3600; for (var t = 0; t <= f.total - step * .25; t += step) lab += '<span class="pc-xlabel" style="left:' + X(t) + 'px;top:' + (H - 16) + 'px">' + tick(t) + '</span>'; }
    box.querySelector('svg').setAttribute('viewBox', '0 0 ' + W + ' ' + H);
    return { X: X, Y: Y, W: W, H: H, L: L, T: T, pw: pw, ph: ph, grid: grid, lab: lab };
  }
  var putTip = function (el, x, W, y) { el.hidden = false; el.style.left = clamp(x, 0, W - el.offsetWidth) + 'px'; el.style.top = y + 'px'; };

  // Zones over time (or the plan's steps): hover, or the arrow keys once focused, lights one bar and reads it.
  // The bars are glass, on a canvas: each zone has one light behind all of its bars (marble.js). Without WebGL, its plain colour
  var zCur = -1;
  // Where each bar goes, [from, to]: from its time in the workout to 1px before the next one. None is narrower than 2px, so short
  // ones in a row push each other aside, together and only as far as it takes. All on whole pixels of the screen
  function barsAt(s, ratio) {
    var px = function (v) { return Math.round(v * ratio) / ratio; }, n = R.bars.length, gap = Math.max(1, px(1)), end = s.L + s.pw;
    var step = gap + Math.max(1 / ratio, Math.min(px(2), Math.floor((s.pw / n - gap) * ratio) / ratio)), groups = [];
    R.bars.forEach(function (b, i) {
      var g = { at: s.X(b.t) - i * step, n: 1 }, last;
      while ((last = groups[groups.length - 1]) && last.at > g.at) { groups.pop(); g = { at: (last.at * last.n + g.at * g.n) / (last.n + g.n), n: last.n + g.n }; }
      groups.push(g);
    });
    var from = [];
    groups.forEach(function (g) { for (var k = 0; k < g.n; k++) from.push(px(clamp(g.at, s.L, end + gap - n * step) + from.length * step)); });
    return from.map(function (x, i) { return [x, i < n - 1 ? px(from[i + 1] - gap) : end]; });
  }
  function drawZChart() {
    var box = $('[data-wo-zchart]'); if (!box || !box.clientWidth) return;
    var hr = R.noPower, top = Math.max.apply(null, R.bars.map(function (b) { return Math.max(b.a, b.b); })), ratio = Math.min(3, window.devicePixelRatio || 1), cv = box.querySelector('canvas');
    var s = box.woScale = frame(box, hr ? { min: 80, max: 200, every: 40, unit: 'bpm', total: R.total } : { max: Math.max(300, Math.ceil(top / 50) * 50), every: 100, unit: 'w', total: R.total });
    s.bars = barsAt(s, ratio); s.ratio = ratio; s.mark = s.Y(hr ? LTHR : FTP);
    cv.width = Math.round(s.W * ratio); cv.height = Math.round(s.H * ratio);
    var css = getComputedStyle(box), w = cv.width, h = Math.round((s.T + s.ph) * ratio);
    s.ink = css.getPropertyValue('--color-body-subtle'); s.fills = {};
    R.bars.forEach(function (b) {
      if (s.fills[b.z]) return;
      var colour = css.getPropertyValue(COLORS[b.z].slice(4, -1)).trim(), light = window.cdMarble && window.cdMarble.zone(w, h, b.z, colour);
      s.fills[b.z] = light ? cv.getContext('2d').createPattern(light, 'no-repeat') : colour;
    });
    box.querySelector('svg').innerHTML = s.grid;
    box.querySelector('.wo-plan-labels').innerHTML = s.lab;
    zShow(zCur);
  }
  function zPaint(s, cv) {
    var c = cv.getContext('2d'), q = s.ratio, floor = Math.round((s.T + s.ph) * q);
    c.clearRect(0, 0, cv.width, cv.height);
    R.bars.forEach(function (b, i) { // in the screen's own pixels
      var x = s.bars[i][0] * q, w = s.bars[i][1] * q - x, y = Math.round(s.Y(b.a) * q), y1 = Math.round(s.Y(b.b) * q), flat = y === y1, r = Math.min(3 * q, w / 3, (floor - y) / 2);
      c.globalAlpha = zCur < 0 || zCur === i ? 1 : .35; c.fillStyle = s.fills[b.z]; c.beginPath();
      if (flat) { c.moveTo(x, floor); c.arcTo(x, y, x + w, y, r); c.arcTo(x + w, y, x + w, floor, r); c.lineTo(x + w, floor); } else { c.moveTo(x, floor); c.lineTo(x, y); c.lineTo(x + w, y1); c.lineTo(x + w, floor); }
      c.closePath(); c.fill();
      if (!flat || w < 4 * q || floor - y < 4 * q) return; // the glass's edge, on the ones wide enough to have one
      var g = c.createLinearGradient(0, y, 0, Math.min(floor, y + 70 * q)), e = q / 2; r = Math.max(0, r - e);
      g.addColorStop(0, 'rgb(255 255 255 / .42)'); g.addColorStop(1, 'rgb(255 255 255 / .06)'); c.strokeStyle = g; c.lineWidth = q;
      c.beginPath(); c.moveTo(x + e, floor - e); c.arcTo(x + e, y + e, x + w - e, y + e, r); c.arcTo(x + w - e, y + e, x + w - e, floor - e, r); c.lineTo(x + w - e, floor - e); c.closePath(); c.stroke();
    });
    c.globalAlpha = 1; c.strokeStyle = s.ink; c.lineWidth = q; c.setLineDash([4 * q, 4 * q]); c.beginPath(); // FTP, or LTHR
    var m = Math.round(s.mark * q - q / 2) + q / 2; c.moveTo(s.L * q, m); c.lineTo((s.L + s.pw) * q, m); c.stroke(); c.setLineDash([]);
  }
  function zShow(i) {
    var box = $('[data-wo-zchart]'), t = box && box.querySelector('.wo-ztip'), s = box && box.woScale; if (!s) return;
    zCur = i; zPaint(s, box.querySelector('canvas'));
    if (i < 0) { t.hidden = true; return; }
    var b = R.bars[i];
    t.innerHTML = b.tip + '<span class="text-body-subtle">' + dur(b.s) + '</span>'; t.hidden = false;
    putTip(t, (s.bars[i][0] + s.bars[i][1]) / 2 - t.offsetWidth / 2, s.W, -8);
  }
  // The light depends on the theme
  new MutationObserver(drawZChart).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', drawZChart);
  function wireZChart() {
    var box = $('[data-wo-zchart]'); if (!box) return; zCur = -1;
    box.addEventListener('pointermove', function (e) {
      var s = box.woScale; if (!s) return;
      var x = e.clientX - box.getBoundingClientRect().left;
      for (var i = 0; i < R.bars.length - 1; i++) if (x < s.bars[i + 1][0]) break;
      if (i !== zCur) zShow(i);
    });
    box.addEventListener('pointerleave', function () { zShow(-1); });
    box.addEventListener('blur', function () { zShow(-1); });
    box.addEventListener('keydown', function (e) {
      var k = { ArrowRight: 1, ArrowLeft: -1, Home: -1e3, End: 1e3 }[e.key]; if (!k) return;
      e.preventDefault(); zShow(clamp(zCur < 0 ? 0 : zCur + k, 0, R.bars.length - 1));
    });
  }
  // The ride's profile by distance, with its climbs in colour and numbered at the top
  function drawProfile() {
    var box = $('[data-wo-profile]'); if (!box || !box.clientWidth) return;
    var E = R.s.elevation, top = Math.max.apply(null, E), every = top > 700 ? 500 : top > 300 ? 200 : 100, total = R.dist[R.n], s = frame(box, { max: top * 1.3, every: every, unit: 'm', total: total, X: true }), floor = s.T + s.ph, k = Math.max(1, Math.round(R.n / 500));
    var area = function (a, b) { var p = 'M' + s.X(R.dist[a]).toFixed(1) + ' ' + floor; for (var i = a; i < b; i += k) p += 'L' + s.X(R.dist[i]).toFixed(1) + ' ' + s.Y(E[i]).toFixed(1); return p + 'L' + s.X(R.dist[b - 1]).toFixed(1) + ' ' + s.Y(E[b - 1]).toFixed(1) + 'V' + floor + 'Z'; };
    box.querySelector('svg').innerHTML = s.grid + '<path class="wo-profile-all" d="' + area(0, R.n) + '"/>' + R.climbs.map(function (c, i) { return '<path class="wo-profile-climb" data-wo-climb="' + i + '" d="' + area(c.a, c.b) + '"/>'; }).join('');
    box.querySelector('.wo-plan-labels').innerHTML = s.lab + kmTicks(0, total, s.pw).map(function (t) { return '<span class="pc-xlabel" style="left:' + s.X(t[0]) + 'px;top:' + (s.H - 16) + 'px">' + t[1] + '</span>'; }).join('') +
      R.climbs.map(function (c, i) { return '<span class="wo-climb-no" style="left:' + s.X(R.dist[c.b - 1]) + 'px;top:' + (s.Y(E[c.b - 1]) - 24) + 'px">' + (i + 1) + '</span>'; }).join('');
  }
  // Plan vs ride: 1 min power over the planned steps, amber above the plan's ceiling; hover (or the arrow keys) reads both
  var pCur = -1;
  function drawPlan() {
    var box = $('[data-wo-plan]'); if (!box || !box.clientWidth) return;
    var P = R.p60 = R.p60 || R.s.power.map(function (v, i) { var a = Math.max(0, i - 11); return Math.round(sum(R.s.power.slice(a, i + 1)) / (i - a + 1)); });
    var s = box.woScale = frame(box, { max: 350, every: 100, unit: 'w', total: R.total }), floor = s.T + s.ph, cy = s.Y(R.ceil), line = '';
    P.forEach(function (v, i) { line += (i ? 'L' : 'M') + s.X(Math.min(R.total, i * STEP)).toFixed(1) + ' ' + s.Y(v).toFixed(1); });
    box.querySelector('svg').innerHTML = '<defs><clipPath id="wo-clip-under"><rect x="0" y="' + cy + '" width="' + s.W + '" height="' + s.H + '"/></clipPath><clipPath id="wo-clip-over"><rect x="0" y="0" width="' + s.W + '" height="' + cy + '"/></clipPath></defs>' +
      s.grid + '<path class="wo-plan-steps" d="' + R.plan.flat.map(function (p) { return 'M' + s.X(p.from).toFixed(1) + ' ' + floor + 'V' + s.Y(p.a / 100 * FTP).toFixed(1) + 'L' + s.X(p.to).toFixed(1) + ' ' + s.Y(p.b / 100 * FTP).toFixed(1) + 'V' + floor + 'Z'; }).join('') + '"/>' +
      '<path class="wo-plan-line" d="' + line + '" clip-path="url(#wo-clip-under)"/><path class="wo-plan-line is-over" d="' + line + '" clip-path="url(#wo-clip-over)"/>' +
      '<line class="wo-ceil" x1="' + s.L + '" x2="' + (s.L + s.pw) + '" y1="' + cy + '" y2="' + cy + '"/>' +
      '<line class="pc-hover" y1="' + s.T + '" y2="' + floor + '" visibility="hidden"/>';
    box.querySelector('.wo-plan-labels').innerHTML = s.lab;
  }
  function pShow(i) {
    var box = $('[data-wo-plan]'), s = box.woScale, t = box.querySelector('.wo-plan-tip'), h = box.querySelector('.pc-hover'); pCur = i; if (!s) return;
    if (i < 0) { t.hidden = true; h.setAttribute('visibility', 'hidden'); return; }
    var x = s.X(Math.min(R.total, i * STEP)), p = R.plan.at(i * STEP); h.setAttribute('x1', x); h.setAttribute('x2', x); h.setAttribute('visibility', 'visible');
    t.innerHTML = '<b>' + clock(i * STEP) + '</b><span>' + R.p60[i] + ' w <small>1 min average</small></span>' + (p ? '<small>' + p.name + ': ' + p.w + ' w</small>' : '<small>After the plan</small>'); t.hidden = false;
    putTip(t, x + 12 + t.offsetWidth > s.W ? x - 12 - t.offsetWidth : x + 12, s.W, 8);
  }
  function wirePlan() {
    var box = $('[data-wo-plan]'); if (!box) return; pCur = -1;
    box.addEventListener('pointermove', function (e) { var s = box.woScale; if (s) pShow(Math.round(clamp((e.clientX - box.getBoundingClientRect().left - s.L) / s.pw, 0, 1) * (R.n - 1))); });
    box.addEventListener('pointerleave', function () { pShow(-1); }); box.addEventListener('blur', function () { pShow(-1); });
    box.addEventListener('keydown', function (e) { var k = { ArrowRight: 12, ArrowLeft: -12, Home: -1e5, End: 1e5 }[e.key]; if (!k) return; e.preventDefault(); pShow(clamp(pCur < 0 ? 0 : pCur + k, 0, R.n - 1)); }); // a minute at a time
  }
  // ---------- Ride data ----------
  // One stretch of the ride in view (V, in samples) for every chart, the numbers beside the map and the piece of the route that
  // stands out. Drag across the charts (pinch, on touch), the buttons or + and − change it; the cursor's moment is a dot on the route
  // lit: a hard effort opened from its row, [from, to]: it stays marked while that stretch is in view
  var V = { a: 0, b: 1 }, cur = -1, lit = null, LEAST = 12; // a minute, at the closest
  var whole = function () { return V.a === 0 && V.b === R.n; };
  function setView(a, b, effort) {
    if (lit && !effort) cur = -1; // its moment goes with it
    lit = effort || null;
    var w = clamp(Math.round(b - a), LEAST, R.n); a = clamp(Math.round(a), 0, R.n - w);
    V = { a: a, b: a + w }; drawData();
  }
  // Along the charts: a sample's place, in samples or in km (byKm), and the sample at a place. setSpan: the view, in those
  var pos = function (i) { return byKm ? R.dist[i] : i; };
  var sampleAt = function (p) { if (!byKm) return Math.round(p); var lo = 0, hi = R.n; while (lo < hi) { var m = lo + hi >> 1; if (R.dist[m] < p) lo = m + 1; else hi = m; } return lo; };
  // A hard effort, in the charts: with as much of the ride before and after as it lasted, half a minute at least
  function showEffort(r) {
    var a = Math.floor(r[9] / STEP), b = Math.min(R.n - 1, Math.ceil((r[9] + r[1]) / STEP)), room = Math.max(6, b - a);
    setView(a - room, b + room, [a, b]); moment(-1);
    $('[data-wo-plot]').focus({ preventScroll: true }); // the arrow keys go on from there
    toMap();
  }
  function setSpan(a, w) { var all = pos(R.n); if (w >= all) { setView(0, R.n); return; } a = clamp(a, 0, all - w); setView(sampleAt(a), sampleAt(a + w)); }
  var zoomBy = function (f) { var a = pos(V.a), w = pos(V.b) - a, c = cur >= V.a && cur < V.b ? pos(cur) : a + w / 2; setSpan(c - (c - a) * f, w * f); };
  function drawData() {
    var w = V.b - V.a, all = whole(), x = all ? R.whole : stretch(R, V.a, V.b), P = !R.noPower;
    var climb = R.climbs.filter(function (c) { return c.a === V.a && c.b === V.b; })[0], p0 = pos(V.a), p1 = pos(V.b - 1), span = (p1 - p0) || 1;
    $('[data-wo-what]').innerHTML = all ? 'Whole ride' : climb ? '<span>Climb ' + (R.climbs.indexOf(climb) + 1) + '</span>: ' + climbSize(climb) : byKm ? 'From ' + p0.toFixed(1) + ' km to ' + R.dist[V.b].toFixed(1) + ' km' : 'From ' + clock(V.a * STEP) + ' to ' + clock(Math.min(R.total, V.b * STEP));
    $('.wo-data-stats').innerHTML = [['Moving time', clock(all && R.total === 1704 ? 1704 : x.time)], ['Elapsed time', clock(all ? R.total : x.span)], ['Distance', x.km.toFixed(1) + ' km'], ['Elevation', thousands(x.up) + ' m'], ['Avg speed', x.speed.toFixed(1) + ' km/h'], ['Avg cadence', Math.round(x.cadence) + ' rpm'],
      P && ['Avg power', Math.round(x.power) + ' w'], P && ['Max power', (all ? Math.max.apply(null, R.iv.map(function (r) { return r[4]; })) : x.powerTop) + ' w'], ['Avg HR', Math.round(x.hr) + ' bpm'], ['Max HR', x.hrTop + ' bpm']].filter(Boolean).map(function (s) { return '<div><dt>' + s[0] + '</dt><dd><span>' + s[1] + '</span>' + (all && R.usual && R.usual[s[0]] || '') + '</dd></div>'; }).join('');
    streamsOf(R).forEach(function (st) {
      var el = $('[data-wo-s="' + st[0] + '"]'), arr = R.s[st[0]], r = R.axis[st[0]], path = '';
      for (var i = V.a; i < V.b; i++) path += (i > V.a ? 'L' : 'M') + ((pos(i) - p0) / span * 1000).toFixed(1) + ' ' + ((1 - (arr[i] - r[0]) / (r[1] - r[0])) * 100).toFixed(1);
      el.querySelector('svg').innerHTML = '<path class="wo-line" d="' + path + '" vector-effect="non-scaling-stroke"/>';
      el.querySelector('.wo-stream-max').textContent = r[1]; el.querySelector('.wo-stream-min').textContent = r[0];
      el.woSay = { power: [Math.round(x.power) + ' w', 'on average'], hr: [Math.round(x.hr) + ' bpm', 'on average'], cadence: [Math.round(x.cadence) + ' rpm', 'on average'], speed: [x.speed.toFixed(1) + ' km/h', 'on average'], elevation: [thousands(x.up) + ' m', 'of climbing'], wbal: [Math.min.apply(null, R.s.wbal.slice(V.a, V.b)) + '%', 'at its lowest'], temp: R.s.temp && [(sum(R.s.temp.slice(V.a, V.b)) / w).toFixed(1) + ' °C', 'on average'] }[st[0]];
    });
    var axis = $('.wo-time-axis'), pw = axis.clientWidth, secs = w * STEP, step = NICE.filter(function (n) { return secs / n <= Math.max(3, pw / 110); })[0] || 3600, lab = '';
    if (byKm) lab = kmTicks(p0, p1, pw).map(function (t) { return '<span style="left:' + ((t[0] - p0) / span * 100) + '%">' + t[1] + '</span>'; }).join('');
    else for (var t = Math.ceil(V.a * STEP / step) * step; t <= V.b * STEP - step * .25; t += step) lab += '<span style="left:' + ((t - V.a * STEP) / secs * 100) + '%">' + (step < 60 ? clock(t) : tick(t)) + '</span>';
    axis.innerHTML = lab;
    var mark = $('.wo-lit'); mark.hidden = !lit;
    if (lit) { mark.style.left = (pos(lit[0]) - p0) / span * pw + 'px'; mark.style.width = Math.max(3, (pos(lit[1]) - pos(lit[0])) / span * pw) + 'px'; }
    var bar = $('[data-wo-window]'); bar.hidden = all; bar.firstChild.style.left = p0 / pos(R.n) * 100 + '%'; bar.firstChild.style.width = (pos(V.b) - p0) / pos(R.n) * 100 + '%';
    $('[data-wo-zoom="out"]').disabled = all; $('[data-wo-zoom="all"]').disabled = all; $('[data-wo-zoom="in"]').disabled = w <= LEAST;
    $$('.wo-map-zones polyline').forEach(function (l) { l.classList.toggle('is-out', +l.dataset.b <= V.a || +l.dataset.a >= V.b); });
    moment(cur >= V.a && cur < V.b ? cur : -1);
  }
  function moment(i) {
    if (i < 0 && lit) i = Math.floor((lit[0] + lit[1]) / 2);
    var c = $('.wo-cursor'), dot = $('.wo-map-dot'), plot = $('[data-wo-plot]'), on = i >= 0; cur = i;
    c.hidden = !on; if (dot) dot.setAttribute('visibility', on ? 'visible' : 'hidden');
    plot.classList.toggle('is-reading', on);
    streamsOf(R).forEach(function (st) {
      var el = $('[data-wo-s="' + st[0] + '"]'), say = on ? [R.s[st[0]][i] + ' ' + st[2], ''] : el.woSay;
      if (on) say[0] = (st[0] === 'speed' || st[0] === 'temp' ? R.s[st[0]][i].toFixed(1) : Math.round(R.s[st[0]][i])) + (st[2] === '%' ? '%' : ' ' + st[2]);
      el.querySelector('b').textContent = say[0]; el.querySelector('small').textContent = say[1];
    });
    if (!on) return;
    var f = (pos(i) - pos(V.a)) / ((pos(V.b - 1) - pos(V.a)) || 1), left = f * $('.wo-time-axis').clientWidth; c.style.left = left + 'px'; c.firstChild.textContent = byKm ? R.dist[i].toFixed(1) + ' km' : clock(i * STEP);
    c.firstChild.style.transform = 'translateX(' + (-clamp(f, .04, .96) * 100) + '%)';
    if (dot) { var p = routeAt(R, R.dist[i] / R.dist[R.n]); dot.setAttribute('cx', p[0]); dot.setAttribute('cy', p[1]); }
  }
  function routeAt(R, f) { // the point of a ride's route at a share of its distance
    if (!R.legs) { R.legs = []; R.len = 0; for (var k = 1; k < R.route.length; k++) { var l = Math.hypot(R.route[k][0] - R.route[k - 1][0], R.route[k][1] - R.route[k - 1][1]); R.legs.push(l); R.len += l; } }
    var dist = f * R.len;
    for (var i = 0; i < R.legs.length; i++) { if (dist <= R.legs[i]) { var a = R.route[i], b = R.route[i + 1], u = R.legs[i] ? dist / R.legs[i] : 0; return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u]; } dist -= R.legs[i]; }
    return R.route[R.route.length - 1];
  }
  function wireData() {
    var plot = $('[data-wo-plot]'); if (!plot) return;
    V = { a: 0, b: R.n }; cur = -1; lit = null;
    R.axis = {}; streamsOf(R).forEach(function (st) {
      var arr = R.s[st[0]], top = Math.max.apply(null, arr), low = Math.min.apply(null, arr), to = { power: 50, hr: 10, cadence: 10, speed: 5, elevation: top > 300 ? 100 : 20, temp: 1 }[st[0]];
      R.axis[st[0]] = st[0] === 'wbal' ? [0, 100] : [st[0] === 'hr' ? Math.floor((low - 2) / 10) * 10 : st[0] === 'temp' ? Math.floor(low - .5) : 0, Math.ceil(top * 1.02 / to) * to];
    });
    var axis = $('.wo-time-axis'), at = function (x) { var r = axis.getBoundingClientRect(); return clamp((x - r.left) / r.width, 0, 1); }, sample = function (x) { var a = pos(V.a); return clamp(sampleAt(a + at(x) * (pos(V.b - 1) - a)), V.a, V.b - 1); };
    var picked = $('.wo-picked'), fingers = {}, drag = null, pinch = null;
    plot.addEventListener('pointerdown', function (e) {
      fingers[e.pointerId] = e.clientX; var ids = Object.keys(fingers);
      if (e.pointerType !== 'touch') { if (e.button === 0 && at(e.clientX) >= 0) { drag = { x: e.clientX, on: false }; } return; }
      if (ids.length === 2) { var xs = ids.map(function (k) { return at(fingers[k]); }); pinch = { gap: Math.max(.05, Math.abs(xs[0] - xs[1])), a: pos(V.a), w: pos(V.b) - pos(V.a), mid: (xs[0] + xs[1]) / 2 }; moment(-1); }
      else moment(sample(e.clientX));
    });
    plot.addEventListener('pointermove', function (e) {
      if (fingers[e.pointerId] !== undefined) fingers[e.pointerId] = e.clientX;
      var ids = Object.keys(fingers);
      if (pinch && ids.length === 2) { // the moment that was between the two fingers stays there
        var xs = ids.map(function (k) { return at(fingers[k]); }), w = pinch.w * pinch.gap / Math.max(.05, Math.abs(xs[0] - xs[1])), held = pinch.a + pinch.mid * pinch.w;
        setSpan(held - (xs[0] + xs[1]) / 2 * w, w); return;
      }
      if (pinch) return;
      if (drag && Math.abs(e.clientX - drag.x) > 6 && !drag.on) { drag.on = true; plot.setPointerCapture(e.pointerId); }
      if (drag && drag.on) { var l = at(Math.min(e.clientX, drag.x)), r = at(Math.max(e.clientX, drag.x)), aw = axis.clientWidth; picked.hidden = false; picked.style.left = l * aw + 'px'; picked.style.width = (r - l) * aw + 'px'; }
      moment(sample(e.clientX));
    });
    var up = function (e) {
      delete fingers[e.pointerId]; if (pinch) { if (!Object.keys(fingers).length) pinch = null; return; }
      if (drag && drag.on && e.type === 'pointerup') { var a = sample(Math.min(e.clientX, drag.x)), b = sample(Math.max(e.clientX, drag.x)) + 1; setView(a, b); moment(-1); }
      drag = null; picked.hidden = true;
    };
    plot.addEventListener('pointerup', up); plot.addEventListener('pointercancel', up);
    plot.addEventListener('pointerleave', function () { if (!drag) moment(-1); });
    plot.addEventListener('dblclick', function () { setView(0, R.n); });
    plot.addEventListener('blur', function () { moment(-1); });
    plot.addEventListener('keydown', function (e) {
      var w = V.b - V.a, step = Math.max(1, Math.round(w / 60)), k = e.key, mid = cur < 0 ? V.a + Math.round(w / 2) : cur;
      if (k === 'ArrowRight' || k === 'ArrowLeft') { var i = clamp(mid + (k === 'ArrowRight' ? step : -step), 0, R.n - 1); if (i < V.a || i >= V.b) setView(V.a + (i < V.a ? -step : step) * 5, V.b + (i < V.a ? -step : step) * 5); moment(clamp(i, V.a, V.b - 1)); }
      else if (k === '+' || k === '=') zoomBy(.5); else if (k === '-') zoomBy(2); else if (k === '0') setView(0, R.n); else return;
      e.preventDefault();
    });
    $('.wo-stream-tools').addEventListener('click', function (e) { var b = e.target.closest('[data-wo-zoom]'); if (!b) return; var z = b.dataset.woZoom; if (z === 'all') setView(0, R.n); else zoomBy(z === 'in' ? .5 : 2); if (b.disabled) plot.focus({ preventScroll: true }); });
    // Where the stretch is in the whole ride: a bar to move it along
    var bar = $('[data-wo-window]'), move = function (e) { var r = bar.getBoundingClientRect(), w = pos(V.b) - pos(V.a); setSpan((e.clientX - r.left) / r.width * pos(R.n) - w / 2, w); };
    bar.addEventListener('pointerdown', function (e) { bar.setPointerCapture(e.pointerId); bar.woOn = true; move(e); }); bar.addEventListener('pointermove', function (e) { if (bar.woOn) move(e); });
    ['pointerup', 'pointercancel'].forEach(function (n) { bar.addEventListener(n, function () { bar.woOn = false; }); });
    if (R.route) wireMap();
  }
  // The map: the route in the colour of each stretch's zone (half a minute's average), the buttons, drag and pinch to look closer
  function wireMap() {
    var box = $('[data-wo-map]'), svg = box.querySelector('svg'), B = { x: 286, y: 16, w: 368, h: 454 };
    // It opens on the route: a short ride doesn't get lost in the whole drawing
    var xs = R.route.map(function (p) { return p[0]; }), ys = R.route.map(function (p) { return p[1]; }), x0 = Math.min.apply(null, xs), y0 = Math.min.apply(null, ys), w0 = Math.min(B.w, Math.max(Math.max.apply(null, xs) - x0 + 90, (Math.max.apply(null, ys) - y0 + 90) * B.w / B.h)), h0 = w0 * B.h / B.w;
    var M = { x: (x0 + Math.max.apply(null, xs) - w0) / 2, y: (y0 + Math.max.apply(null, ys) - h0) / 2, w: w0, h: h0 };
    var arr = R.noPower ? R.s.hr : R.s.power, floors = R.noPower ? HZ : PZ, k = 6, runs = [];
    for (var i = 0; i < R.n; i += k) { var z = zoneOf(floors, sum(arr.slice(i, i + k)) / Math.min(k, R.n - i)), last = runs[runs.length - 1]; if (last && last.z === z) last.b = Math.min(R.n, i + k); else runs.push({ a: i, b: Math.min(R.n, i + k), z: z }); }
    svg.querySelector('.wo-map-zones').innerHTML = runs.map(function (r) { var pts = []; for (var j = r.a; j <= r.b; j += 3) { var p = routeAt(R, R.dist[j] / R.dist[R.n]); pts.push(p[0].toFixed(1) + ',' + p[1].toFixed(1)); } return '<polyline class="wo-map-route" data-a="' + r.a + '" data-b="' + r.b + '" style="stroke:' + COLORS[r.z] + '" points="' + pts.join(' ') + '"/>'; }).join('');
    var put = function () {
      M.w = clamp(M.w, B.w / 8, B.w); M.h = M.w * B.h / B.w; M.x = clamp(M.x, B.x, B.x + B.w - M.w); M.y = clamp(M.y, B.y, B.y + B.h - M.h);
      svg.setAttribute('viewBox', [M.x, M.y, M.w, M.h].map(function (v) { return v.toFixed(2); }).join(' '));
      var u = Math.max(M.w / (box.clientWidth || 1), M.h / (box.clientHeight || 1)); svg.style.setProperty('--u', u + 'px'); // a pixel, in the map's units
      svg.querySelector('.wo-map-start').setAttribute('r', 6 * u); svg.querySelector('.wo-map-dot').setAttribute('r', 7 * u);
      box.classList.toggle('is-near', M.w < B.w); box.querySelector('[data-wo-mapzoom="out"]').disabled = M.w >= B.w; box.querySelector('[data-wo-mapzoom="in"]').disabled = M.w <= B.w / 8 + .01; box.woUnit = u;
    };
    var zoom = function (f, px, py) { // around a point of the map, in its own units
      var cx = px === undefined ? M.x + M.w / 2 : px, cy = py === undefined ? M.y + M.h / 2 : py, w = clamp(M.w * f, B.w / 8, B.w), g = w / M.w; M.x = cx - (cx - M.x) * g; M.y = cy - (cy - M.y) * g; M.w = w; put();
    };
    var at = function (x, y) { var p = svg.createSVGPoint(); p.x = x; p.y = y; return p.matrixTransform(svg.getScreenCTM().inverse()); };
    box.addEventListener('click', function (e) {
      var b = e.target.closest('[data-wo-mapzoom]'); if (!b) return; var what = b.dataset.woMapzoom;
      if (what !== 'big') { zoom(what === 'in' ? .6 : 1 / .6); return; }
      var big = $('.wo-data-top').classList.toggle('is-big'), label = big ? 'Smaller map' : 'Larger map'; b.setAttribute('aria-pressed', String(big)); b.setAttribute('aria-label', label); b.title = label; put();
    });
    box.addEventListener('dblclick', function (e) { if (e.target.closest('button')) return; var p = at(e.clientX, e.clientY); zoom(.5, p.x, p.y); });
    box.addEventListener('wheel', function (e) { if (!e.ctrlKey && !e.metaKey) return; e.preventDefault(); var p = at(e.clientX, e.clientY); zoom(Math.exp(e.deltaY * .01), p.x, p.y); }, { passive: false });
    var f = {}, held = null;
    var ends = function () { var l = Object.keys(f).map(function (k) { return f[k]; }), a = l[0], b = l[1] || l[0]; return { x: (a[0] + b[0]) / 2, y: (a[1] + b[1]) / 2, gap: Math.hypot(a[0] - b[0], a[1] - b[1]) || 1, n: l.length }; };
    box.addEventListener('pointerdown', function (e) { if (e.target.closest('button')) return; f[e.pointerId] = [e.clientX, e.clientY]; held = ends(); if (e.pointerType !== 'touch') box.setPointerCapture(e.pointerId); });
    box.addEventListener('pointermove', function (e) {
      if (!f[e.pointerId] || !held) return; f[e.pointerId] = [e.clientX, e.clientY]; var now = ends();
      if (e.pointerType === 'touch' && now.n < 2) return; // one finger scrolls the window
      if (now.n === 2 && held.n === 2) { var p = at(now.x, now.y); zoom(held.gap / now.gap, p.x, p.y); }
      M.x -= (now.x - held.x) * box.woUnit; M.y -= (now.y - held.y) * box.woUnit; put(); held = now;
    });
    ['pointerup', 'pointercancel'].forEach(function (n) { box.addEventListener(n, function (e) { delete f[e.pointerId]; held = Object.keys(f).length ? ends() : null; }); });
    if (window.ResizeObserver) { var ro = new ResizeObserver(put); ro.observe(box); undo.push(function () { ro.disconnect(); }); }
    put();
  }

  // ---------- Curves ----------
  // One range for both curves and the best efforts; hover (or the arrow keys) reads the curve. This ride in the charts' colour, the best dashed
  var DOTS = [5, 15, 30, 60, 300, 1200, 3600];
  function drawCurve(sec) {
    var id = sec.dataset.woCurve, box = sec.querySelector('.wo-curve'), ride = R.curve[id], best = BEST[id][range]; if (!box.clientWidth) return;
    var f = id === 'power' ? { min: 0, max: 800, every: 200, unit: 'w', total: 1, X: true } : { min: 120, max: 200, every: 20, unit: 'bpm', total: 1, X: true }; if (id === 'power' && perKg) f = { min: 0, max: 15, every: 5, unit: 'w/kg', total: 1, X: true };
    var by = id === 'power' && perKg ? KG : 1, s = frame(box, f), Y = function (v) { return s.Y(v / by); }, X = function (t) { return s.L + 6 + Math.log(t) / Math.log(7200) * (s.pw - 12); };
    var path = function (arr) { var p = ''; arr.forEach(function (v, i) { if (v !== null) p += (p ? 'L' : 'M') + X(CD[i]).toFixed(1) + ' ' + Y(v).toFixed(1); }); return p; };
    box.querySelector('svg').innerHTML = s.grid + '<line class="pc-hover" y1="' + s.T + '" y2="' + (s.T + s.ph) + '" visibility="hidden"/><path class="pc-best" d="' + path(best) + '"/><path class="chart-line" d="' + path(ride) + '"/>' +
      DOTS.map(function (t) { var v = ride[CD.indexOf(t)]; return v ? '<circle class="wo-pt" r="3.5" cx="' + X(t).toFixed(1) + '" cy="' + Y(v).toFixed(1) + '"/>' : ''; }).join('') + '<circle class="wo-best-dot" r="3.5" visibility="hidden"/><circle class="wo-pt is-on" r="5" visibility="hidden"/>';
    box.querySelector('.wo-curve-labels').innerHTML = s.lab + DOTS.filter(function (t) { return t !== 30 || X(30) - X(15) > 28; }).map(function (t) { return '<span class="pc-xlabel" style="left:' + X(t) + 'px;top:' + (s.H - 16) + 'px">' + cdur(t) + '</span>'; }).join('');
    box.woScale = { X: X, Y: Y, W: s.W, id: id, last: ride.filter(function (v) { return v !== null; }).length - 1 };
  }
  function curveShow(box, i) {
    var s = box.woScale, t = box.querySelector('.wo-curve-tip'), set = function (sel, a) { var n = box.querySelector(sel); Object.keys(a).forEach(function (k) { n.setAttribute(k, a[k]); }); }; if (!s) return; box.woAt = i;
    if (i < 0) { t.hidden = true; ['.pc-hover', '.wo-best-dot', '.wo-pt.is-on'].forEach(function (q) { set(q, { visibility: 'hidden' }); }); return; }
    var v = R.curve[s.id][i], b = BEST[s.id][range][i], say = s.id === 'power' ? watts : function (n) { return n + ' bpm'; }, x = s.X(CD[i]), dates = BEST_DATES[range];
    set('.pc-hover', { x1: x, x2: x, visibility: 'visible' }); set('.wo-pt.is-on', { cx: x, cy: s.Y(v), visibility: 'visible' }); set('.wo-best-dot', { cx: x, cy: s.Y(b), visibility: 'visible' });
    t.innerHTML = '<small>' + cdur(CD[i]) + '</small><b><span>' + say(v) + '</span>' + (s.id === 'power' ? ' · <span>' + Math.round(v / FTP * 100) + '% FTP</span>' : '') + '</b><small>Best ' + say(b) + ' · ' + dates[i % dates.length] + '</small>'; t.hidden = false;
    putTip(t, x + 14 + t.offsetWidth > s.W ? x - 14 - t.offsetWidth : x + 14, s.W, Math.max(0, s.Y(v) - 72));
  }
  function wireCurves() {
    $$('[data-wo-curve] .wo-curve').forEach(function (box) {
      box.woAt = -1;
      box.addEventListener('pointermove', function (e) {
        var s = box.woScale; if (!s) return; var rx = e.clientX - box.getBoundingClientRect().left, best = 0, bd = 1e9;
        CD.forEach(function (c, i) { var dx = Math.abs(s.X(c) - rx); if (dx < bd && i <= s.last) { bd = dx; best = i; } }); curveShow(box, best);
      });
      box.addEventListener('pointerleave', function () { curveShow(box, -1); }); box.addEventListener('blur', function () { curveShow(box, -1); });
      box.addEventListener('keydown', function (e) { var k = { ArrowRight: 1, ArrowLeft: -1, Home: -99, End: 99 }[e.key]; if (!k) return; e.preventDefault(); curveShow(box, clamp(box.woAt < 0 ? 2 : box.woAt + k, 0, box.woScale.last)); });
    });
  }
  function drawZones() {
    $$('[data-wo-curve]').forEach(drawCurve);
    var t = $('[data-wo-best]'); if (t) t.innerHTML = bestTable();
    $$('[data-wo-range-name]').forEach(function (n) { n.textContent = RANGES.filter(function (r) { return r[0] === range; })[0][2]; });
  }

  // ---------- Drawing what is in view ----------
  // The piece of the line under the chosen tab, as app.js does for the tabs that are on the page from the start
  function markTabs() {
    $$('.line-tabs').forEach(function (set) {
      var on = set.querySelector('[aria-pressed="true"]'), i = set.querySelector('i'); if (!on || !on.offsetWidth) return;
      var pad = parseFloat(getComputedStyle(on).paddingLeft); i.style.left = on.offsetLeft + pad + 'px'; i.style.width = on.offsetWidth - 2 * pad + 'px';
      if (!i.className) requestAnimationFrame(function () { i.className = 'is-ready'; });
    });
  }
  // A tooltip that would go past the window's right edge opens to the left: placed up front too, a hidden one would widen the window
  function placeTip(e) { var t = e.target.closest && e.target.closest('.info-tip'); if (t) placeOne(t); }
  function placeOne(t) { var b = t.querySelector('.info-tip-bubble'); t.classList.remove('is-end'); if (b.offsetWidth && b.getBoundingClientRect().right > d.getBoundingClientRect().right - 16) t.classList.add('is-end'); }
  function placeTips() { $$('.info-tip').forEach(placeOne); if (d.scrollLeft) d.scrollLeft = 0; }
  d.addEventListener('pointerover', placeTip); d.addEventListener('focusin', placeTip);
  function wire() {
    wireFeel(); wireZChart(); wirePlan(); wireData(); wireCurves();
    if (window.ResizeObserver) { var ro = new ResizeObserver(markTabs); $$('.line-tab').forEach(function (b) { ro.observe(b); }); undo.push(function () { ro.disconnect(); }); } // the words change with the language
  }
  function drawVisible() {
    if (!d.open) return;
    placeTips(); markTabs();
    var in_ = function (n) { var p = $('#wo-p-' + n); return p && !p.hidden; };
    if (in_('summary')) { drawProfile(); drawZChart(); drawPlan(); }
    if (in_('plan')) drawZChart();
    if (in_('data')) drawData();
    if (in_('zones')) drawZones();
  }
})();
