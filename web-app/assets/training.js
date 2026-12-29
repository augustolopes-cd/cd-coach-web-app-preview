// Training volume and Consistency (Passport > Fitness): how much the rider trains and how often, under the FTP and
// the VO2 max they lead to. Drawn as the app's other charts.
// - Training volume: time, distance, elevation or training load, by day, week or month. The four numbers are the average of the
//   columns that are over and how the second half of them compares with the first. They are also the
//   chart's tabs. The column still going isn't in the average; the light part over it is what its plan still has.
// - Consistency: a dot a day, as many weeks as fit (a year at most). The dot's area is the day's number, up to the rider's
//   95th percentile, so one long race doesn't make every other day small.
// A column or a day is read in a tooltip: mouse, tap or arrow keys, as in the metric pages (detail.js).
// Both are glass: one light runs through all the columns (marble.js), and each day is a bead (.tr-bead). They
// grow in the first time they are on screen, and again with other columns; from one metric to the next they change size.
// Demo data: made here from a usual week, lighter in the winter and in a break. Augusto's last two weeks are the ones Coach
// compares in the chat (coach.js), and yesterday's ride is the one in it. In the app they are the rider's own rides.
// Runs for each [data-training]: Fitness has both cards, and the Design System (Columns, Dots) one of them each, always with
// Augusto's rides (data-training="augusto").
document.querySelectorAll('[data-training]').forEach(function (root, nth) {
  var DEMO = { // week: [minutes, training load] from Monday; season: how full the weeks were; own: weeks as they were; plan: what today and this week still have
    augusto: { speed: 28, climb: 17, week: [null, [75, 78], [90, 62], [70, 80], [45, 25], [180, 150], [120, 112]],
      season: [['2025-11-01', .6], ['2025-12-01', .45], ['2026-01-20', .5], ['2026-03-20', .75], ['2026-05-15', .9], ['2026-07-25', 1], ['2026-07-31', 0], ['2026-08-16', 0], ['2026-08-20', .5], ['2026-09-20', .8], ['2026-10-15', 1]],
      own: { // [minutes, training load, km, metres up]
        '2026-11-09': [null, [80, 84, 36, 590], [90, 62, 42, 640], [75, 84, 33, 510], [45, 24, 20, 170], [165, 146, 92, 1900], [90, 88, 49, 820]],
        '2026-11-16': [null, [88, 88, 38.4, 640], [105, 72, 48.5, 780], [80, 90, 34.2, 520], [50, 28, 21.3, 180], [265, 242, 127, 2900], [92, 92, 48.6, 820]] },
      plan: { day: [75, 78, 34, 560], week: [600, 570, 280, 4800] } },
    lucia: { speed: 27, climb: 6, week: [null, [75, 82], [60, 42], [75, 80], null, [150, 125], [100, 82]],
      season: [['2025-11-01', .75], ['2026-03-25', .85], ['2026-04-25', .4], ['2026-06-03', .55], ['2026-07-15', .85], ['2026-09-15', .95], ['2026-10-15', 1]],
      own: { '2026-11-16': [null, [70, 80, 34, 150], [65, 45, 29.4, 130], [75, 82, 36, 170], null, [165, 134, 71, 480], [100, 84, 42, 250]] },
      plan: { day: [60, 45, 27, 120], week: [480, 420, 215, 1250] } }
  }[root.dataset.training || window.CD_PROFILE || 'augusto'];
  if (!DEMO) { // a new rider: no rides yet
    root.innerHTML = '<div class="empty-state-panel"><p class="font-title-4-mobile text-body lg:font-title-4">Your training will show up here</p>' +
      '<p class="max-w-[46ch] font-text-small text-body-muted">How much and how often you train, from your rides.</p>' +
      '<button class="btn btn-lg btn-secondary mt-2" type="button">Connect a device</button></div>';
    return;
  }

  // ---------- Dates and numbers (in English: i18n.js writes them in Portuguese) ----------
  var MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'], WD = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  function day(k) { var p = k.split('-'); return new Date(+p[0], +p[1] - 1, +p[2]); }
  function add(d, n) { return new Date(d.getFullYear(), d.getMonth(), d.getDate() + n); }
  function wd(d) { return (d.getDay() + 6) % 7; } // 0: Monday
  function monday(d) { return add(d, -wd(d)); }
  function key(d) { return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  function apart(a, b) { return Math.round((b - a) / 864e5); } // rounded: a day can have 23 or 25 hours
  function dm(d) { return d.getDate() + ' ' + MON[d.getMonth()]; }
  function span(a, b) { return a.getMonth() === b.getMonth() ? a.getDate() + '–' + dm(b) : dm(a) + ' – ' + dm(b); }
  function num(v) { return Math.round(v).toLocaleString('en-US'); }
  function dur(m) { m = Math.round(m); var h = Math.floor(m / 60), r = m % 60; return h ? h + 'h' + (r < 10 ? '0' : '') + r + 'm' : r + 'm'; }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  var TODAY = day('2026-11-23'); // the same "today" as the detail pages
  var KEYS = ['min', 'tl', 'km', 'up'];
  var METRICS = { // say: a value under its name; full: on its own, in a tooltip; axis; unit: the axis' unit in the value's own
    min: { say: dur, axis: function (v) { return Math.round(v / 6) / 10 + 'h'; }, unit: 60 },
    km: { say: function (v) { return num(v) + ' km'; }, unit: 1 },
    up: { say: function (v) { return num(v) + ' m'; }, unit: 1 },
    tl: { say: num, full: function (v) { return num(v) + ' TSS'; }, unit: 1 }
  };
  function full(k, v) { return (METRICS[k].full || METRICS[k].say)(v); }

  // ---------- The days: a year back, today the last ---------- { d, n (rides), min, tl, km, up }
  function rnd(s) { var h = 2166136261; for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } h ^= h >>> 13; h = Math.imul(h, 0x5bd1e995); h ^= h >>> 15; return (h >>> 0) / 4294967296; }
  function season(d) { // straight lines between the dates
    var s = DEMO.season;
    for (var i = 1; i < s.length; i++) {
      var a = +day(s[i - 1][0]), b = +day(s[i][0]);
      if (+d <= b) return +d <= a ? s[i - 1][1] : s[i - 1][1] + (s[i][1] - s[i - 1][1]) * (d - a) / (b - a);
    }
    return 1;
  }
  var DAYS = [];
  for (var i = -365; i <= 0; i++) DAYS.push(ride(add(TODAY, i)));
  function ride(d) {
    var k = key(d), own = DEMO.own[key(monday(d))], v = null, w = DEMO.week[wd(d)], f = season(d);
    if (own) v = own[wd(d)];
    else if (d < TODAY && w && f && rnd(k + 'skip') >= .05 + (1 - f) * .5) {
      var size = (.55 + .45 * f) * (.9 + .2 * rnd(k + 'size')), min = Math.round(w[0] * size), km = min / 60 * DEMO.speed * (.95 + .1 * rnd(k + 'km'));
      v = [min, Math.round(w[1] * size), km, km * DEMO.climb * (.8 + .4 * rnd(k + 'up'))];
    }
    var o = { d: d, n: v ? 1 : 0 };
    KEYS.forEach(function (m, j) { o[m] = v ? v[j] : 0; });
    return o;
  }

  // ---------- Reading a chart ----------
  // draw(width) writes the chart and returns { n, start (the first one the keys read), at(x, y), show(i) → { x, y, r (how far
  // the tooltip stays from it), html }, mark(i) (−1: none) }
  function reader(el, keys, draw) {
    var g = null, cur = -1, width = 0, tip = document.createElement('div');
    tip.className = 'tooltip pc-tooltip tr-tooltip'; tip.hidden = true; tip.setAttribute('role', 'status');
    function place() {
      if (cur < 0) return;
      var o = g.show(cur), w = tip.offsetWidth, h = tip.offsetHeight, W = el.clientWidth;
      tip.style.left = clamp(o.x + o.r + w > W ? o.x - o.r - w : o.x + o.r, 0, Math.max(0, W - w)) + 'px';
      tip.style.top = clamp(o.y - h / 2, 0, Math.max(0, el.clientHeight - h)) + 'px';
    }
    function read(i) {
      if (!g || i === cur) return;
      cur = i; tip.hidden = i < 0; g.mark(i);
      if (i < 0) return;
      tip.innerHTML = g.show(i).html; place();
      Promise.resolve().then(place); // again once i18n.js has translated it
    }
    function redraw() { if (!el.clientWidth) return; read(-1); el.style.minHeight = 0; g = draw(el.clientWidth); el.append(tip); }
    function pick(e) { if (!g) return; var r = el.getBoundingClientRect(); read(g.at(e.clientX - r.left, e.clientY - r.top)); }
    el.addEventListener('pointermove', pick);
    el.addEventListener('pointerdown', pick);
    el.addEventListener('pointerleave', function (e) { if (e.pointerType !== 'touch') read(-1); });
    el.addEventListener('blur', function () { read(-1); });
    document.addEventListener('pointerdown', function (e) { if (!el.contains(e.target)) read(-1); }); // a tap anywhere else closes it
    el.addEventListener('keydown', function (e) {
      if (!g) return;
      if (e.key === 'Escape') { read(-1); return; }
      var by = e.key === 'Home' ? -1e6 : e.key === 'End' ? 1e6 : keys[e.key];
      if (!by) return;
      e.preventDefault();
      read(cur < 0 && Math.abs(by) < 1e6 ? g.start : clamp((cur < 0 ? 0 : cur) + by, 0, g.n - 1));
    });
    new IntersectionObserver(function (l, io) { if (l[l.length - 1].isIntersecting) { io.disconnect(); el.classList.add('is-in'); } }, { threshold: .05 }).observe(el);
    // Also the first time the page is seen. It watches the card's head, as wide as the chart: the chart's own height changes as it draws
    new ResizeObserver(function () { if (el.clientWidth !== width) { width = el.clientWidth; redraw(); } }).observe(el.closest('.card').querySelector('.card-head'));
    return redraw;
  }
  function tipHtml(when, value, more) { return '<span class="t1">' + when + '</span><span class="t2">' + value + '</span>' + (more ? '<span class="t3">' + more + '</span>' : ''); }
  function px(v) { return v.toFixed(1) + 'px'; }
  function $(s) { return root.querySelector(s); }

  // ---------- Training volume ----------
  var BY = { // how many columns, how long half of the ones that are over is
    day: { n: 28, half: 'in 2 weeks' },
    week: { n: 26, half: 'in 3 months' },
    month: { n: 12, half: 'in 5 months' }
  };
  var by = 'week', metric = 'min', heat = 'tl', bars = [];
  function columns() { // oldest first; left: what the plan of the one still going has, or null
    var n = BY[by].n, out = [];
    for (var i = n - 1; i >= 0; i--) {
      var a = by === 'day' ? add(TODAY, -i) : by === 'week' ? add(monday(TODAY), -7 * i) : new Date(TODAY.getFullYear(), TODAY.getMonth() - i, 1);
      var z = by === 'day' ? a : by === 'week' ? add(a, 6) : new Date(a.getFullYear(), a.getMonth() + 1, 0);
      var o = { a: a, z: z, n: 0, min: 0, tl: 0, km: 0, up: 0, left: null };
      DAYS.forEach(function (r) { if (r.d >= a && r.d <= z) { o.n += r.n; KEYS.forEach(function (k) { o[k] += r[k]; }); } });
      if (!i) { o.left = {}; KEYS.forEach(function (k, j) { o.left[k] = DEMO.plan[by === 'day' ? 'day' : 'week'][j]; }); }
      out.push(o);
    }
    return out;
  }
  function average(k) {
    var over = bars.filter(function (o) { return !o.left; }), h = Math.floor(over.length / 2);
    var mean = function (l) { return l.reduce(function (s, o) { return s + o[k]; }, 0) / l.length; };
    return { avg: mean(over), diff: mean(over.slice(-h)) - mean(over.slice(-2 * h, -h)) };
  }
  // The axis: three or four lines, as close to the highest column as round numbers get (12h over 11h20m, not 15h)
  function scale(max) {
    var p = Math.pow(10, Math.floor(Math.log10(max / 3))), best = null;
    [1, 1.5, 2, 3, 4, 5, 10].forEach(function (k) {
      if (k === 1.5 && p < 10) return;
      var s = k * p, n = Math.ceil(max / s - 1e-9);
      if ((n === 3 || n === 4) && (!best || s * n < best.top || s * n === best.top && s > best.step)) best = { step: s, top: s * n };
    });
    return best || { step: max / 3, top: max };
  }
  function numbers() {
    root.querySelectorAll('[data-tr-metric] [data-value]').forEach(function (b) {
      var k = b.dataset.value, a = average(k);
      b.querySelector('b').textContent = METRICS[k].say(a.avg);
      b.querySelector('small').innerHTML = '<span><b>' + (a.diff < 0 ? '−' : '+') + METRICS[k].say(Math.abs(a.diff)) + '</b> ' + BY[by].half + '</span>'; // in one element: translated whole
    });
  }
  var volEl = $('[data-tr-volume]'), heatEl = $('[data-tr-heat]');
  // The light behind the columns: a picture of the whole chart, made once for each size and theme. Until a new one is ready
  // the last one stays, stretched
  var light = '', made = '';
  function shine(box, w, h) {
    var is = [w, h, getComputedStyle(document.documentElement).getPropertyValue('--color-chart-primary')].join();
    var wear = function () { if (light) box.style.cssText = '--light:url(' + light + ');--size:' + px(w) + ' ' + px(h); };
    box.redo = function () { shine(box, w, h); };
    wear();
    if (is !== made && window.cdMarble) window.cdMarble.light(Math.round(w), Math.round(h), function (file) {
      if (!file || !box.isConnected) return;
      var last = light;
      light = URL.createObjectURL(file); made = is; // its address, and not the picture itself, in the style: every column reads it
      wear();
      if (last) URL.revokeObjectURL(last);
    });
  }
  function themed() { var box = volEl && volEl.querySelector('.tr-bars'); if (box) box.redo(); }
  new MutationObserver(themed).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', themed);
  function drawVolume(W) {
    var m = METRICS[metric], phone = W < 560, right = W - (phone ? 52 : 64), top = 24, base = top + (phone ? 160 : 200), n = bars.length, slot = right / n, w = Math.min(slot * .62, 32);
    var whole = bars.map(function (o) { return o[metric] + (o.left ? o.left[metric] : 0); });
    var ax = scale(Math.max.apply(null, whole) / m.unit), y = function (v) { return base - v / (ax.top * m.unit) * (base - top); }, x = function (i) { return slot * (i + .5); };
    var best = 0; bars.forEach(function (o, i) { if (o[metric] > bars[best][metric]) best = i; });
    var grid = '', names = '', lastX = Infinity;
    for (var v = 0; v <= ax.top + 1e-9; v += ax.step) {
      var at = y(v * m.unit);
      grid += '<line class="pc-grid" x1="0" x2="' + right.toFixed(1) + '" y1="' + at.toFixed(1) + '" y2="' + at.toFixed(1) + '"/>';
      names += '<span class="pc-ylabel" style="right:0;top:' + px(at - 8) + '">' + (m.axis || m.say)(v * m.unit) + '</span>';
    }
    for (var i = n - 1; i >= 0; i--) { // dates that never touch, from the last one
      if (lastX - x(i) < (by === 'month' ? 34 : 64) || x(i) < 14) continue;
      lastX = x(i); names += '<span class="dt-xlabel" style="left:' + px(x(i)) + ';top:' + px(base + 10) + '">' + (by === 'month' ? MON[bars[i].a.getMonth()] : dm(bars[i].a)) + '</span>';
    }
    names += '<span class="tr-best" style="left:' + px(clamp(x(best), 24, right - 24)) + ';top:' + px(y(whole[best]) - 20) + '">' + m.say(bars[best][metric]) + '</span>'; // the highest says its number
    var old = volEl.querySelector('.tr-bars'), same = old && old.dataset.is === by + W;
    if (!same) {
      volEl.innerHTML = '<svg class="dt-svg" aria-hidden="true"></svg><div class="tr-bars" aria-hidden="true">' + bars.map(function () { return '<i class="tr-bar"></i>'; }).join('') + '<i class="tr-bar tr-left"></i></div><div data-tr-names aria-hidden="true"></div>';
      var again = old && old.dataset.is.indexOf(by) && volEl.classList.contains('is-in'); // other columns: they grow in too
      old = volEl.querySelector('.tr-bars'); old.dataset.is = by + W;
      shine(old, right, base - top);
      if (again) { volEl.classList.remove('is-in'); requestAnimationFrame(function () { void volEl.offsetWidth; volEl.classList.add('is-in'); }); }
    }
    var svg = volEl.querySelector('svg'), H = base + 28;
    volEl.style.height = H + 'px';
    svg.setAttribute('width', W); svg.setAttribute('height', H); svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H); svg.innerHTML = grid;
    volEl.querySelector('[data-tr-names]').innerHTML = names;
    // From the bottom up, so a column's window to the light stays where it is while it grows (--x: from where in the light; --i: its turn)
    var put = function (el, i, from, to) { var l = x(i) - w / 2, h = y(from) - y(to); el.style.cssText = 'left:' + px(l) + ';width:' + px(w) + ';bottom:' + px(H - y(from)) + ';height:' + px(h) + ';--x:' + px(-l) + ';--i:' + (i / n).toFixed(3); };
    bars.forEach(function (o, i) { var el = old.children[i]; el.classList.toggle('is-none', !o.n); put(el, i, 0, o[metric]); if (!o.n) el.style.height = o.left ? 0 : '2px'; });
    put(old.lastChild, n - 1, bars[n - 1][metric], whole[n - 1]);
    return {
      n: n, start: n - 1, at: function (px) { return px > right ? -1 : clamp(Math.floor(px / slot), 0, n - 1); },
      mark: function (i) {
        old.classList.toggle('is-reading', i >= 0);
        [].forEach.call(old.children, function (el, j) { el.classList.toggle('is-on', j === i || i === n - 1 && j === n); });
      },
      show: function (i) {
        var o = bars[i], when = by === 'day' ? WD[wd(o.a)] + ', ' + dm(o.a) : by === 'week' ? span(o.a, o.z) : MON[o.a.getMonth()] + ' ' + o.a.getFullYear();
        var rides = o.n + (o.n === 1 ? ' ride' : ' rides'), plan = o.left && full(metric, o.left[metric]) + ' planned';
        return { x: x(i), y: y(whole[i]) + 16, r: w / 2 + 10, html: o.n ? tipHtml(when, full(metric, o[metric]), plan || (by === 'day' ? '' : rides)) : tipHtml(when, o.left ? 'No rides yet' : 'No rides', plan) };
      }
    };
  }

  // ---------- Consistency ----------
  function often() { // days a week and weeks in a row, over the whole weeks of the last year
    var weeks = [], end = DAYS.length - 1 - wd(TODAY);
    for (var a = end - 7; a >= 0; a -= 7) weeks.push(DAYS.slice(a, a + 7).filter(function (r) { return r.n; }).length);
    var run = weeks.findIndex(function (n) { return n < 3; }), row = run < 0 ? weeks.length : run, big = 'font-title-3-mobile lg:font-title-3';
    var cell = function (cls, v, text) { return '<div' + cls + '><div class="dt-v"><p class="' + big + '">' + v + '</p></div><p class="dt-by">' + text + '</p></div>'; };
    $('[data-tr-year]').textContent = DAYS.slice(1).reduce(function (s, r) { return s + r.n; }, 0) + ' rides in the last year';
    $('[data-tr-often]').innerHTML = cell('', (weeks.reduce(function (s, n) { return s + n; }, 0) / weeks.length).toFixed(1), '<b>Days a week</b> on the bike') +
      (row > 1 ? cell(' class="dt-next"', row, '<b>Weeks in a row</b> with 3 rides or more') : '');
  }
  function drawHeat(W) {
    var L = 36, gap = 3, n = Math.min(52, Math.floor((W - L + gap) / ((W < 560 ? 13 : 12) + gap))), c = Math.min(18, (W - L - 2 + gap) / n - gap), T = 24; // 2px: today's ring
    var first = add(monday(TODAY), -7 * (n - 1)), rows = DAYS.slice(DAYS.length - 1 - apart(first, TODAY)), step = c + gap, H = T + 7 * step;
    var X = function (i) { return L + Math.floor(i / 7) * step + c / 2; }, Y = function (i) { return T + (i % 7) * step + c / 2; };
    var all = DAYS.map(function (r) { return r[heat]; }).filter(Boolean).sort(function (a, b) { return a - b; }), most = all[Math.floor((all.length - 1) * .95)] || 1;
    var R = c / 2 - .4; // the largest bead; the others are it, smaller (--k) and fainter
    var size = function (i) { var v = Math.sqrt(Math.min(1, rows[i][heat] / most)); return '--k:' + ((1.4 + (R - 1.4) * v) / R).toFixed(3) + ';--o:' + (.5 + .5 * v).toFixed(2) + ';--i:' + (Math.floor(i / 7) / n).toFixed(3); };
    var dot = function (i) {
      var at = '" cx="' + X(i).toFixed(1) + '" cy="' + Y(i).toFixed(1) + '" r="';
      return rows[i].n ? '<circle class="tr-dot' + at + R.toFixed(2) + '" style="' + size(i) + '"/>' : '<circle class="tr-dot is-none' + at + '1.2"/>';
    };
    var ring = function (i, cls) { return '<circle class="tr-ring' + cls + '" cx="' + X(i).toFixed(1) + '" cy="' + Y(i).toFixed(1) + '" r="' + (c / 2 + .5).toFixed(1) + '"/>'; };
    var names = '', mon = -1, lastX = -99;
    for (var w = 0; w < n; w++) {
      var d = add(first, 7 * w), at = L + w * step;
      if (d.getMonth() === mon) continue;
      mon = d.getMonth();
      if ((w || d.getDate() <= 7) && at - lastX > 34 && at < W - 24) { names += '<span class="pc-ylabel" style="top:0;left:' + px(at) + '">' + MON[mon] + '</span>'; lastX = at; }
    }
    [0, 2, 4].forEach(function (k) { names += '<span class="pc-ylabel" style="left:0;top:' + px(Y(k) - 8) + '">' + WD[k] + '</span>'; });
    heatEl.style.height = px(H);
    var was = heatEl.querySelector('svg');
    if (was && +was.getAttribute('width') === W) [].forEach.call(was.querySelectorAll('.tr-dots .tr-dot'), function (el, i) { if (rows[i].n) el.style.cssText = size(i); }); // another metric: the same beads, in other sizes
    else heatEl.innerHTML = '<svg class="dt-svg" width="' + W + '" height="' + H.toFixed(1) + '" viewBox="0 0 ' + W + ' ' + H.toFixed(1) + '" style="--bead:url(#tr-bead-' + nth + ')" aria-hidden="true"><defs><radialGradient id="tr-bead-' + nth + '" cx=".36" cy=".31" r=".72"><stop class="tr-s1" offset="0"/><stop class="tr-s2" offset=".38"/><stop class="tr-s3" offset=".82"/><stop class="tr-s4" offset="1"/></radialGradient></defs><g class="tr-dots">' + rows.map(function (r, i) { return dot(i); }).join('') + ring(rows.length - 1, '') + '</g><g data-tr-on></g></svg><div aria-hidden="true">' + names + '</div>';
    var dots = heatEl.querySelector('.tr-dots'), one = heatEl.querySelector('[data-tr-on]');
    return {
      n: rows.length, start: rows.length - 1,
      at: function (x, y) { var w = Math.floor((x - L + gap / 2) / step), d = Math.floor((y - T + gap / 2) / step), i = w * 7 + d; return w < 0 || d < 0 || d > 6 || i >= rows.length ? -1 : i; },
      mark: function (i) { dots.classList.toggle('is-reading', i >= 0); one.innerHTML = i < 0 ? '' : dot(i) + ring(i, ' is-on'); },
      show: function (i) {
        var r = rows[i], rest = ['tl', 'min', 'km'].filter(function (k) { return k !== heat; }).map(function (k) { return full(k, r[k]); }).join(' · ');
        return { x: X(i), y: Y(i), r: c / 2 + 10, html: tipHtml(WD[wd(r.d)] + ', ' + dm(r.d), r.n ? full(heat, r[heat]) : i === rows.length - 1 ? 'No rides yet' : 'No rides', r.n ? rest : '') };
      }
    };
  }

  // ---------- The page ----------
  var volume = volEl && reader(volEl, { ArrowLeft: -1, ArrowRight: 1 }, drawVolume), year = heatEl && reader(heatEl, { ArrowLeft: -7, ArrowRight: 7, ArrowUp: -1, ArrowDown: 1 }, drawHeat);
  function tabs(sel, set) {
    if ($(sel)) $(sel).addEventListener('click', function (e) {
      var b = e.target.closest('[data-value]');
      if (!b) return;
      $(sel).querySelectorAll('[data-value]').forEach(function (o) { o.setAttribute('aria-pressed', String(o === b)); });
      set(b.dataset.value);
    });
  }
  tabs('[data-tr-by]', function (v) { by = v; bars = columns(); numbers(); volume(); });
  tabs('[data-tr-metric]', function (v) { metric = v; volume(); });
  tabs('[data-tr-of]', function (v) { heat = v; year(); });
  if (volEl) { bars = columns(); numbers(); }
  if (heatEl) often();
});
