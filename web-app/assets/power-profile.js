// Power profile page: power curve, levels by duration, rider level ladder and zones.
// Simulated profile of a strong amateur climber (demo data): FTP 250 w at 60 kg.
(function () {
  var PP = window.CD_P ? window.CD_P.pp : null; // other demo profiles (profiles.js)
  var KG = window.CD_P ? window.CD_P.kg : 60;
  var FTP = window.CD_P ? window.CD_P.ftp : 250;
  var DUR = ['5s', '15s', '30s', '1 min', '5 min', '12 min', '20 min', '60 min'];
  var SEC = [5, 15, 30, 60, 300, 720, 1200, 3600];
  var DATA = PP ? PP.data : {
    l90: [680, 579, 461, 378, 307, 278, 263, 242],
    y1: [697, 591, 470, 384, 310, 281, 266, 245],
    best: [715, 603, 479, 390, 313, 285, 269, 247]
  };
  var BEST_DATE = PP ? PP.bestDate : ['Apr 2026', 'Apr 2026', 'Jun 2026', 'Jun 2026', 'Jul 2026', 'Jul 2026', 'Jul 2026', 'Jul 2026'];
  var LEVELS = ['Untrained', 'Fair', 'Moderate', 'Good', 'Very good', 'Excellent'];
  // Lower w/kg bound of Fair..Excellent, plus the top of the Excellent band, per duration
  var THRESH = [
    [10, 13, 16, 19, 21.5, 24],
    [9, 11.5, 14, 16.5, 18.5, 21],
    [7, 9, 11, 12.5, 14, 16],
    [5, 6.5, 8, 9.2, 10.3, 11.5],
    [3, 3.8, 4.6, 5.3, 6.0, 7.0],
    [2.7, 3.4, 4.1, 4.8, 5.5, 6.5],
    [2.6, 3.2, 3.9, 4.6, 5.3, 6.3],
    [2.4, 3.0, 3.6, 4.2, 5.0, 5.8]
  ];
  var SEG_OPACITY = [0.2, 0.4, 0.6, 0.8, 1, 1];

  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  var wkg = function (w) { return (w / KG).toFixed(1); };

  /* ---------- Power curve ---------- */
  var curveEl = document.getElementById('curve');
  var state = { range: 'l90', hover: 6 }; // 20 min highlighted by default, as in the design

  // Geometry from the Figma frames: desktop 1208 x 340, 32px less over the curve now that it has no legend (plot from x=8 to W-72), mobile 338 x 240 (plot to W-48)
  var W0 = PP ? PP.axis[0] : 100, W1 = PP ? PP.axis[1] : 900, Y0, Y1, BOTTOM; // the axis spans 800 w: 5 labels, 200 w apart
  var mqPhone = window.matchMedia('(max-width: 639px)');
  function geo() {
    return mqPhone.matches
      ? { compact: true, H: 240, y0: 205.2, y1: 54.6, bottom: 214.6, right: 48, ylab: 40, xlab: 224, top: 17, labels: [0, 3, 4, 7] }
      : { compact: false, H: 308, y0: 258.7, y1: 45.3, bottom: 272, right: 72, ylab: 52, xlab: 286, top: 8, labels: null };
  }
  function yOf(w) { return Y0 - (w - W0) * (Y0 - Y1) / (W1 - W0); }
  function xOf(i, plotW) { return 8 + plotW * Math.log(SEC[i] / 5) / Math.log(SEC[SEC.length - 1] / 5); }

  // Monotone cubic (Fritsch-Carlson) so the curve never overshoots between efforts
  function smoothPath(pts) {
    var n = pts.length, d = [], m = [];
    for (var i = 0; i < n - 1; i++) d.push((pts[i + 1][1] - pts[i][1]) / (pts[i + 1][0] - pts[i][0]));
    m[0] = d[0]; m[n - 1] = d[n - 2];
    for (i = 1; i < n - 1; i++) m[i] = d[i - 1] * d[i] <= 0 ? 0 : (d[i - 1] + d[i]) / 2;
    for (i = 0; i < n - 1; i++) {
      if (d[i] === 0) { m[i] = m[i + 1] = 0; continue; }
      var a = m[i] / d[i], b = m[i + 1] / d[i], s = a * a + b * b;
      if (s > 9) { var t = 3 / Math.sqrt(s); m[i] = t * a * d[i]; m[i + 1] = t * b * d[i]; }
    }
    var p = 'M' + pts[0][0].toFixed(1) + ' ' + pts[0][1].toFixed(1);
    for (i = 0; i < n - 1; i++) {
      var h = (pts[i + 1][0] - pts[i][0]) / 3;
      p += ' C' + (pts[i][0] + h).toFixed(1) + ' ' + (pts[i][1] + m[i] * h).toFixed(1) + ' ' +
        (pts[i + 1][0] - h).toFixed(1) + ' ' + (pts[i + 1][1] - m[i + 1] * h).toFixed(1) + ' ' +
        pts[i + 1][0].toFixed(1) + ' ' + pts[i + 1][1].toFixed(1);
    }
    return p;
  }

  function renderCurve() {
    var G = geo(); Y0 = G.y0; Y1 = G.y1; BOTTOM = G.bottom;
    var W = curveEl.clientWidth, H = G.H, plotW = W - G.right - 8;
    var main = DATA[state.range];
    var pts = main.map(function (w, i) { return [xOf(i, plotW), yOf(w)]; });
    var bestPts = DATA.best.map(function (w, i) { return [xOf(i, plotW), yOf(w)]; });
    var line = smoothPath(pts);
    var html = '<svg class="curve-svg" width="' + W + '" height="' + H + '" viewBox="0 0 ' + W + ' ' + H + '" aria-hidden="true">';
    for (var g = 0; g < 5; g++) {
      var gw = W0 + g * 200, gy = yOf(gw);
      html += '<line class="pc-grid" x1="8" x2="' + (8 + plotW) + '" y1="' + gy + '" y2="' + gy + '"/>';
    }
    if (state.range !== 'best') html += '<path class="pc-best" d="' + smoothPath(bestPts) + '"/>';
    html += '<path class="chart-line" d="' + line + '"/>';
    var hx = pts[state.hover][0];
    html += '<line class="pc-hover" x1="' + hx + '" x2="' + hx + '" y1="' + G.top + '" y2="' + BOTTOM + '"/>';
    pts.forEach(function (p) { html += '<circle class="pc-dot" cx="' + p[0] + '" cy="' + p[1] + '" r="4"/>'; });
    if (state.range !== 'best') html += '<circle class="pc-dot-best" cx="' + bestPts[state.hover][0] + '" cy="' + bestPts[state.hover][1] + '" r="2.5"/>';
    html += '<circle class="pc-dot pc-dot--active" cx="' + hx + '" cy="' + pts[state.hover][1] + '" r="5"/>';
    html += '</svg>';
    // Axis labels (HTML so text never stretches)
    for (g = 0; g < 5; g++) {
      html += '<span class="pc-ylabel" style="top:' + (yOf(W0 + g * 200) - 8) + 'px;left:' + (W - G.ylab) + 'px">' + (W0 + g * 200) + ' w</span>';
    }
    DUR.forEach(function (d, i) {
      if (G.labels && G.labels.indexOf(i) < 0) return; // phones: fewer duration labels so they never overlap
      var x = xOf(i, plotW);
      var cls = i === 0 ? ' pc-xlabel--start' : (i === DUR.length - 1 ? ' pc-xlabel--end' : '');
      html += '<span class="pc-xlabel' + cls + '" style="top:' + G.xlab + 'px;left:' + x + 'px">' + d + '</span>';
    });
    // Tooltip
    var w = main[state.hover], p = pts[state.hover];
    var tip = '<div class="tooltip pc-tooltip" role="status">' +
      '<p class="t1">' + DUR[state.hover] + '</p>' +
      '<p class="t2">' + w + ' w · ' + wkg(w) + ' w/kg</p>' +
      '<p class="t3">Best ' + DATA.best[state.hover] + ' w · ' + BEST_DATE[state.hover] + '</p></div>';
    curveEl.innerHTML = html + tip;
    var tEl = curveEl.querySelector('.pc-tooltip');
    var tw = tEl.offsetWidth, th = tEl.offsetHeight;
    var left, top;
    if (G.compact) {
      // Phones: centred over the effort, above it when there is room (as in the mobile design)
      left = Math.max(0, Math.min(p[0] - tw / 2, W - tw));
      top = p[1] - th - 40 >= 0 ? p[1] - th - 40 : p[1] + 24;
    } else {
      left = p[0] - tw - 26;
      if (left < 8) left = p[0] + 26;
      top = Math.max(0, Math.min(p[1] - th - 52, BOTTOM - th));
    }
    tEl.style.left = left + 'px';
    tEl.style.top = top + 'px';
  }

  if (curveEl) {
    // Mouse hover on desktop, tap/drag on phones
    function pick(e) {
      var r = curveEl.getBoundingClientRect(), plotW = curveEl.clientWidth - geo().right - 8, x = e.clientX - r.left, best = 0, dist = Infinity;
      for (var i = 0; i < SEC.length; i++) { var dx = Math.abs(xOf(i, plotW) - x); if (dx < dist) { dist = dx; best = i; } }
      if (best !== state.hover) { state.hover = best; renderCurve(); }
    }
    curveEl.addEventListener('pointermove', pick);
    curveEl.addEventListener('pointerdown', pick);
    // Keyboard: arrow keys move between efforts
    curveEl.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowLeft' && state.hover > 0) { state.hover--; renderCurve(); e.preventDefault(); }
      if (e.key === 'ArrowRight' && state.hover < SEC.length - 1) { state.hover++; renderCurve(); e.preventDefault(); }
    });
    //#pages
    window.addEventListener('resize', renderCurve);
    //#artifact
    //| window.addEventListener('resize', function () { if (curveEl.clientWidth) renderCurve(); });
    //#end
  }

  /* ---------- Segmented controls ---------- */
  function segmented(group, onChange) {
    var btns = document.querySelectorAll('[data-seg="' + group + '"] [data-value]');
    btns.forEach(function (b) {
      b.addEventListener('click', function () {
        btns.forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); });
        onChange(b.dataset.value);
      });
    });
  }
  // The tabs' values -> data series: 90 days, 1 year, all-time best
  function rangeKey(v) { return v === 'all' ? 'best' : v === '1y' ? 'y1' : 'l90'; }
  var keyEl = document.querySelector('[data-pc-key]'); // what the dashed line is; on All-time there is only one line
  segmented('curve-range', function (v) { state.range = rangeKey(v); if (keyEl) keyEl.classList.toggle('invisible', state.range === 'best'); renderCurve(); });

  /* ---------- Levels by duration ---------- */
  var levelsEl = document.getElementById('levels');
  function levelOf(i, w) {
    var t = THRESH[i], v = w / KG, lvl = 0;
    for (var k = 0; k < 5; k++) if (v >= t[k]) lvl = k + 1;
    var lo = lvl === 0 ? t[0] * 0.6 : t[lvl - 1], hi = t[lvl];
    var frac = Math.max(0.08, Math.min(1, (v - lo) / (hi - lo)));
    return { level: lvl, frac: frac };
  }
  function renderLevels(range) {
    // The scale's names: all six where they fit, only the first and the last in a narrow card
    var rows = '<div class="@container hidden items-center gap-4 pb-1 sm:flex" aria-hidden="true"><span class="flex w-[114px] flex-none gap-2 sm:w-[156px]"></span><div class="flex min-w-0 flex-1 gap-1">' +
      LEVELS.map(function (l, i) { return '<span class="flex min-w-0 flex-1 whitespace-nowrap font-caption-default-semibold text-body @2xl:justify-center' + (i === 0 ? '' : i === LEVELS.length - 1 ? ' justify-end' : ' invisible @2xl:visible') + '">' + l + '</span>'; }).join('') + '</div><span class="w-[70px] flex-none sm:w-[74px]"></span></div>';
    DATA[range].forEach(function (w, i) {
      var r = levelOf(i, w), segs = '';
      for (var s = 0; s < 6; s++) {
        if (s < r.level) segs += '<span class="relative h-1.5 min-w-0 flex-1 overflow-hidden rounded-full bg-chart-primary" style="opacity:' + SEG_OPACITY[s] + '"></span>';
        else if (s === r.level) segs += '<span class="relative h-1.5 min-w-0 flex-1 overflow-hidden rounded-full bg-surface-muted"><i class="absolute inset-y-0 left-0 rounded-full bg-chart-primary" style="width:' + (r.frac * 100).toFixed(0) + '%;opacity:' + SEG_OPACITY[s] + '"></i></span>';
        else segs += '<span class="relative h-1.5 min-w-0 flex-1 overflow-hidden rounded-full bg-surface-muted"></span>';
      }
      rows += '<div class="flex min-h-[36px] items-center gap-2 py-2 sm:min-h-[51px] sm:gap-4 sm:py-3"><span class="flex w-[114px] flex-none gap-2 sm:w-[156px]"><b class="w-[52px] font-text-default-semibold sm:w-[56px]">' + DUR[i] + '</b><b class="font-text-default-semibold">' + w + ' w</b></span>' +
        '<div class="flex min-w-0 flex-1 gap-1" role="img" aria-label="' + DUR[i] + ': ' + LEVELS[r.level] + '">' + segs + '</div>' +
        '<span class="w-[70px] flex-none text-right font-text-small-semibold sm:w-[74px]' + (r.level === 5 ? ' text-chart-primary' : '') + '">' + LEVELS[r.level] + '</span></div>';
    });
    levelsEl.innerHTML = rows;
  }
  if (levelsEl) { renderLevels('l90'); segmented('levels-range', function (v) { renderLevels(rangeKey(v)); }); }

  /* ---------- Rider level ladder (FTP w/kg) ---------- */
  // The levels of the live web app, by FTP in w/kg
  var LADDER = [['Elite', 5.5, Infinity, '5.5+ w/kg'], ['Pro', 4.5, 5.5, '4.5–5.5 w/kg'], ['Competitive', 3.8, 4.5, '3.8–4.5 w/kg'],
    ['Strong / Advanced', 3.1, 3.8, '3.1–3.8 w/kg'], ['Intermediate', 2.5, 3.1, '2.5–3.1 w/kg'], ['Active / Recreational', 1.9, 2.5, '1.9–2.5 w/kg'],
    ['Foundation', 1.2, 1.9, '1.2–1.9 w/kg'], ['Starter', 0, 1.2, '< 1.2 w/kg']];
  var ladderEl = document.getElementById('ladder');
  if (ladderEl) {
    var me = FTP / KG, mine = LADDER.findIndex(function (l) { return me >= l[1] && me < l[2]; });
    ladderEl.innerHTML = LADDER.map(function (l, i) {
      // Your row is raised and in the chart colour; levels above you read stronger than the ones below
      var you = i === mine, above = i < mine;
      return '<li class="flex items-center gap-3 rounded-12 px-3 py-2' + (you ? ' bg-surface-raised shadow-card' : '') + '"' + (you ? ' aria-current="true"' : '') + '>' +
        '<span class="size-2 flex-none rounded-full ' + (you ? 'bg-chart-primary' : 'bg-line-strong') + '"></span>' +
        '<span class="min-w-0 flex-1 font-text-default-semibold ' + (you ? 'text-chart-primary' : above ? 'text-body' : 'text-body-muted') + '">' + l[0] + (you ? ' (You)' : '') + '</span>' +
        '<span class="whitespace-nowrap text-right font-text-small-semibold ' + (you ? 'text-chart-primary' : above ? 'text-body' : 'text-body-subtle') + '">' + l[3] + '</span></li>';
    }).join('');
  }

  /* ---------- Zones ---------- */
  function zoneRows(el, rows) {
    if (!el) return;
    var hrList = el.id === 'hr-zones'; // heart rate values are longer, so its columns are set a little differently on phones
    el.innerHTML = rows.map(function (z) {
      return '<li class="flex items-center gap-3 border-b border-line py-3 last:border-b-0 max-xs:grid max-xs:grid-cols-[4px_24px_minmax(0,1fr)_auto]">' +
        '<span class="h-4 w-1 flex-none rounded-full max-xs:row-[1/3]" style="background:var(' + z[4] + ')"></span>' +
        '<span class="w-6 flex-none font-text-small-semibold text-body-muted max-xs:row-[1/3]">' + z[0] + '</span>' +
        '<span class="min-w-0 flex-1 font-text-default max-xs:col-start-3 max-xs:row-start-1">' + z[1] + '</span>' +
        '<span class="' + (hrList ? 'w-[58px]' : 'w-[62px]') + ' flex-none text-right font-caption-default-semibold sm:w-20 max-xs:col-start-3 max-xs:row-start-2 max-xs:w-auto max-xs:text-left">' + esc(z[2]) + '</span>' +
        '<span class="' + (hrList ? 'w-[100px]' : 'w-[86px]') + ' flex-none text-right font-text-default-semibold sm:w-24 max-xs:col-start-4 max-xs:row-[1/3] max-xs:w-auto">' + z[3] + '</span></li>';
    }).join('');
  }
  // The limits, and where they come from (the FTP, a lactate test or a VO2 max test), are in zones.js. With a test that gives zones, the
  // rider chooses here too: "Based on", beside the title
  var Z = window.cdZones, NAMES = ['Active recovery', 'Endurance', 'Tempo', 'Threshold', 'VO2 max', 'Anaerobic', 'Neuromuscular'];
  var COLORS = ['--color-zone-gray', '--color-zone-blue', '--color-zone-emerald', '--color-zone-amber', '--color-zone-orange', '--color-zone-red', '--color-chart-power'];
  function zoneList(id, zones, unit) {
    zoneRows(document.getElementById(id), zones.map(function (z, i) {
      return ['Z' + (i + 1), NAMES[i], z.share, z.from + (z.to === null ? '+' : '–' + z.to) + unit, COLORS[i]];
    }));
  }
  var fromEl = document.querySelector('[data-zones-from]'), lines = [];
  // Where the zones come from, under each title. The line about the test shares the place of the one about the FTP, so
  // choosing never moves the page
  function twoLines() {
    document.querySelectorAll('[data-zones-text]').forEach(function (el) {
      var box = document.createElement('div'), l = { key: el.dataset.zonesText, ftp: el, lactate: el.cloneNode(), vo2: el.cloneNode() };
      box.className = 'grid'; el.replaceWith(box); box.append(l.ftp, l.lactate, l.vo2);
      [l.ftp, l.lactate, l.vo2].forEach(function (p) { p.classList.add('col-start-1', 'row-start-1'); });
      lines.push(l);
    });
  }
  function renderZones() {
    zoneList('power-zones', Z.power(), ' w');
    zoneList('hr-zones', Z.heart(), ' bpm');
    if (!fromEl) return;
    var from = Z.source(), kinds = ['lactate', 'vo2'], any = Z.test('lactate') || Z.test('vo2');
    if (!lines.length && any) twoLines(); // the first test can come later (an upload)
    fromEl.hidden = !any;
    fromEl.querySelectorAll('[data-from]').forEach(function (b) {
      b.hidden = b.dataset.from !== 'ftp' && !Z.test(b.dataset.from);
      b.setAttribute('aria-pressed', String(b.dataset.from === from));
    });
    lines.forEach(function (l) {
      l.ftp.classList.toggle('invisible', Z.from(l.key) !== 'ftp');
      kinds.forEach(function (kind) {
        var t = Z.test(kind), has = t && window.cdLab.usable(t), el = l[kind];
        el.hidden = !has || !has[l.key]; // a test with heart rate alone leaves the power zones, and their line, as they are
        el.classList.toggle('invisible', Z.from(l.key) !== kind);
        if (el.hidden) return;
        var due = window.cdLab.due(t), newer = window.cdLab.offered(kind);
        el.innerHTML = '<span>' + (kind === 'vo2' ? 'Based on your VO2 max test of ' : 'Based on your lactate test of ') + window.cdLab.date(t.date) + '</span>' + (due && due.over ? '. <span>It is ' + due.months + ' months old: time to test again.</span>'
          : newer && newer !== t ? '. <span>You have a newer one, of ' + window.cdLab.date(newer.date) + '.</span>' : '');
      });
    });
  }
  renderZones();
  document.addEventListener('cd-zones', renderZones);
  document.addEventListener('cd-deleted', renderZones); // the test's report deleted: nothing left to choose
  document.addEventListener('cd-lab', renderZones); // a test saved: one more to choose
  if (fromEl) fromEl.addEventListener('click', function (e) { var b = e.target.closest('[data-from]'); if (b && b.dataset.from !== Z.source()) Z.use(b.dataset.from); });

  //#pages
  if (curveEl) renderCurve();
  //#artifact
  //| window.__ppRender = function () { if (curveEl && curveEl.clientWidth) renderCurve(); };
  //| window.__ppRender();
  //#end
})();
