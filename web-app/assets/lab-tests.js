// Lab tests (Augusto, 2026-12-11): lactate and sweat tests, uploaded as a report, as a bike fit is.
// - #lab-tests: one card per kind of test, with its latest; #lab-test/<id>: the test's page (lab-tests.html and
//   lab-test.html?test=… in the multi-page prototype)
// - The reports and everything worked out from them are in lab-data.js. Any field can be missing: here a missing value
//   leaves nothing behind (no "–", no empty card), and the cards that stay take the room
// - Lactate: the curve (lactate against power, every stage), with the test before it behind; the two thresholds (LT1 and
//   LT2) with their power, heart rate, w/kg and how much they moved; the training zones, with a button to train by them
//   (zones.js) on the latest test; and the stages as measured
// - Sweat: sweat rate, sodium in the sweat and sodium lost an hour, each against the usual range; the weights and what was
//   drunk; and what to drink
// - VO2 max (Augusto, 2026-12-28): the same curve, with oxygen in place of lactate; the VO2 max, the power at it and the highest heart
//   rate; the two thresholds from the breathing (VT1 and VT2); and the stages. It is the same test as on the VO2 max page (vo2.js)
// - Demo data for Augusto, and a VO2 max test for Lucia; Jason has no tests yet: an empty state
(function () {
  var listEl = document.querySelector('[data-lab-list]'), view = document.querySelector('[data-view="lab-test"]');
  var L = window.cdLab, ROUTER = !!window.__cdRouter;
  var link = function (id) { return ROUTER ? '#lab-test/' + id : 'lab-test.html?test=' + id; };
  var TYPES = { lactate: 'Lactate test', sweat: 'Sweat test', vo2: 'VO2 max test' }, SERIES = { lactate: 'Your lactate tests', sweat: 'Your sweat tests', vo2: 'Your VO2 max tests' };
  var LT = { lt1: 'Aerobic threshold (LT1)', lt2: 'Anaerobic threshold (LT2)' }, VT = { lt1: 'Aerobic threshold (VT1)', lt2: 'Anaerobic threshold (VT2)' };
  var VO2PAGE = ROUTER ? '#detail/vo2' : 'detail.html?m=vo2';
  var has = function (v) { return v !== null && v !== undefined; };
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  // Sentences each in its own element: any of them can be missing, and each is translated on its own
  var say = function (list, sep) { return list.filter(Boolean).map(function (s) { return '<span>' + keep(esc(s)) + '</span>'; }).join(sep || ' '); };
  var keep = function (s) { return s.replace(/(\d) (?=(?:mmol\/L|mg|ml|kg|w|litres?|months?)\b)/g, '$1\u00a0'); }; // a number stays with its unit
  var num = function (v) { return v.toLocaleString('en-US'); };
  var load = function (v, unit) { return (unit === 'w' ? v : v.toFixed(1)) + ' ' + unit; }; // 205 w, 12.5 km/h

  window.cdLabCurve = function (W, both, vo2) { return vo2 ? curve(L.vo2Example(66), W, null) : curve(L.get('lactate'), W, both ? L.get('lactate-april') : null); }; // Design System > Lactate curve
  if (!listEl && !view) return;

  var CARD = 'card relative flex flex-col gap-3 p-4 text-inherit transition-transform duration-(--duration-base) ease-enter hover:scale-(--scale-hover) active:scale-(--scale-press) active:duration-(--duration-instant) focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus motion-reduce:transform-none motion-reduce:transition-none';
  var CAPS = 'font-label text-body-muted';
  var PANEL = 'card relative flex flex-col gap-4 p-4';

  // A value as in the metric cards: its unit smaller and, in a tag, what puts it in context (w/kg, High)
  function outline(text, high) { return text ? '<span class="tag tag-outline' + (high ? ' tag-accent' : '') + '">' + text + '</span>' : ''; }
  function figure(v, unit, tag) {
    return '<div class="flex items-center gap-2 whitespace-nowrap"><p class="font-title-3-mobile tabular-nums"><span>' + v + '</span><span class="ml-1 font-text-default-semibold text-body-subtle" translate="no">' + unit + '</span></p>' + (tag || '') + '</div>';
  }

  function value(t, lt) { return has(lt.at) ? load(lt.at, t.unit) : lt.hr + ' bpm'; } // a threshold's power, or its heart rate when that is all there is
  function since(t, k) { // how much it moved since the test before
    var moved = L.change(t, k), before = L.previous(t);
    return !has(moved) ? '' : '<p>' + (moved ? '<b class="font-caption-default-semibold text-body">' + (moved > 0 ? '+' : '−') + load(Math.abs(moved), t.unit) + '</b> since ' + L.date(before.date) : 'The same as on ' + L.date(before.date)) + '</p>';
  }

  // ---------- The list ----------
  // A card shows the test's main result, as a metric card does, and not where it was done (Augusto, 2026-12-28): a team does its
  // tests in the same place or two, so the place says little from one card to the next. It is on the test's page
  // Under it one line, the result's name: how much it moved and the sodium are on the test's page too
  // Lactate: LT2 (LT1 without it) and its w/kg. Sweat: the sweat rate (or the sodium, without it)
  // VO2 max: its place among people of the same age, as over the chart of its page ("Top 1%", "Men aged 40–49")
  function rank(t) { return window.cdVo2 ? window.cdVo2.rank(t.vo2max) : null; }
  function main(t) { // null: only the stages
    if (t.kind === 'vo2') {
      var p = rank(t);
      return { name: p ? (p.men ? 'Men' : 'Women') + ' aged ' + p.range : 'VO2 max', value: t.vo2max + ' ml/kg/min', tag: p ? p.value : '', said: 'VO2 max' };
    }
    if (t.kind === 'sweat') {
      var rate = has(t.rate), b = rate ? L.band('rate', t.rate) : L.band('sodium', L.sodium(t));
      return { name: rate ? 'Sweat rate' : 'Sodium in your sweat', value: rate ? t.rate.toFixed(1) + ' L/h' : num(L.sodium(t)) + ' mg/L', tag: b, high: b === 'High' };
    }
    var k = L.threshold(t, 'lt2') ? 'lt2' : 'lt1', lt = L.threshold(t, k), kg = lt && has(lt.at) ? L.perKg(t, lt.at) : null;
    return lt && { name: LT[k], value: value(t, lt), tag: kg ? kg.toFixed(1) + ' w/kg' : '' };
  }
  function list() {
    if (!listEl) return;
    var all = L.tests();
    // A test is repeated every few months, so each kind has one card: its latest test and how many there are. The others are in a card
    // on its page (seriesCard), as the fits of a bike are
    all = all.filter(function (t) { return L.series(t)[0] === t; });
    listEl.innerHTML = all.length ? '<div class="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">' + all.map(function (t) {
      var type = TYPES[t.kind], r = main(t), n = L.series(t).length, many = n > 1 ? ' · <span>' + n + ' tests</span>' : ''; // each part translated on its own
      return '<a class="' + CARD + '" data-card href="' + link(t.id) + '" aria-label="' + type + ', ' + L.date(t.date) + (r ? ': ' + (r.said || r.name) + ', ' + r.value + (r.tag ? ', ' + r.tag : '') : '') + (n > 1 ? '. ' + n + ' tests' : '') + '. View test details">' +
        '<div class="flex h-5 min-w-0 flex-wrap items-center gap-x-2 gap-y-5 overflow-hidden pr-5"><h2 class="max-w-full flex-none truncate ' + CAPS + '">' + type + '</h2>' +
          '<span class="flex h-5 flex-none items-center gap-2"><span class="h-4 w-px flex-none bg-line-strong"></span><span class="whitespace-nowrap font-caption-default-semibold">' + L.ago(t.date) + '</span></span></div>' +
        '<div class="flex min-w-0 flex-col gap-1">' + (r ? figure.apply(null, r.value.split(' ').concat(outline(r.tag, r.high))) + '<p class="font-caption-default text-body-muted"><span>' + r.name + '</span>' + many + '</p>'
          : '<p class="font-title-4-mobile lg:font-title-4">' + '<span>' + t.stages.length + ' stages</span>' + many + '</p>') + '</div>' +
        '<span class="card-arrow" aria-hidden="true">' + CD_ICON('chevron-right') + '</span></a>';
    }).join('') + '</div>'
      : '<div class="empty-state-panel"><p class="font-title-4-mobile text-body lg:font-title-4">No lab tests yet</p>' +
        '<p class="max-w-[46ch] font-text-small text-body-muted">Upload the report from a lactate, sweat or VO2 max test to see your thresholds, training zones and what to drink on the bike.</p>' +
        '<button class="btn btn-lg btn-secondary mt-2" type="button" data-open="upload-modal" data-upload-type="lab">Upload test</button></div>';
  }

  // ---------- A test's page ----------
  function info(label, a, b) { // no small title on screen, as in a bike fit: the value says what it is
    return '<div><dt class="sr-only">' + label + '</dt><dd class="font-text-default-semibold">' + a + '</dd>' + (b ? '<dd class="font-caption-default">' + b + '</dd>' : '') + '</div>';
  }
  // How it was done, the weight of the day, where and when: one to four facts under the title, the place and the date always the last
  function head(t) {
    var w = t.kind === 'vo2' || (t.kind === 'lactate' && t.unit === 'w') ? L.weight(t) : null, due = L.due(t), n = t.stages.length;
    var how = t.kind !== 'sweat' ? [n > 0 && (has(t.stageMin) ? n + ' stages of ' + (t.stageMin === 1 ? '1 minute' : t.stageMin + ' minutes') : n + ' stages')]
      : [has(t.minutes) && (has(t.watts) ? t.minutes + ' minutes at ' + t.watts + ' w' : t.minutes + ' minutes')];
    // The page's title already says the type: with no name of its own ("Step test"), how it was done takes the name's place, or there is no fact
    var facts = how.concat(has(t.temp) && t.temp + ' °C', has(t.humidity) && t.humidity + '% humidity').filter(Boolean), name = t.test && t.test !== TYPES[t.kind] ? esc(t.test) : facts.shift();
    return '<section class="page-facts" aria-label="Test summary"><dl>' + [name && info('Test', name, say(facts, ', ')),
      w && info('Weight', w.kg.toFixed(1) + ' kg', w.from === 'report' ? 'On the day of the test' : say(['From your weight history', w.date !== t.date && L.date(w.date)], ', ')),
      t.place && info('Location', t.uploaded ? '<span translate="no">' + esc(t.place) + '</span>' : esc(t.place), t.city && esc(t.city)),
      info('Date', L.date(t.date), due && !due.over ? 'Test again from ' + due.from : L.ago(t.date))].filter(Boolean).join('') + '</dl></section>';
  }
  // The rider's tests of this kind, as a bike's fits: when, the result, how much it moved since the one before it (sweat: the
  // sodium) and a button to its page. Each has a report, zones and stages of its own, so it opens; the curve already compares them
  function seriesCard(t) {
    var all = L.series(t); if (all.length < 2) return '';
    return '<section class="card relative flex flex-col gap-2 p-4" data-panel aria-labelledby="lab-series-title" data-lab-series><h2 class="' + CAPS + '" id="lab-series-title">' + SERIES[t.kind] + ' (' + all.length + ')</h2><ul>' +
      all.map(function (o, i) {
        var sweat = o.kind === 'sweat', vo2 = o.kind === 'vo2', k = vo2 ? 'vo2max' : L.threshold(o, 'lt2') ? 'lt2' : 'lt1', lt = L.threshold(o, k), moved = L.change(o, k);
        var got = sweat || vo2 ? main(o).value.replace(/^(\S+) (.+)$/, '<span>$1</span> <span translate="no">$2</span>') : lt ? k.toUpperCase() + ' at ' + value(o, lt) : o.stages.length + ' stages';
        var more = sweat ? (has(o.rate) && has(o.sodium) ? num(L.sodium(o)) + ' mg/L' : '') : i === all.length - 1 ? 'First test' : !has(moved) ? '' : moved ? (moved > 0 ? '+' : '−') + (vo2 ? Math.abs(moved) : load(Math.abs(moved), o.unit)) : 'No change';
        return '<li class="series-row"><span class="series-row-date">' + L.date(o.date) + '</span><span class="series-row-what">' + got + '</span><span class="series-row-more">' + more + '</span><span class="series-row-act">' +
          (o === t ? '<span class="tag tag-outline whitespace-nowrap">This test</span>' : '<a class="btn btn-md btn-secondary" href="' + link(o.id) + '" data-lab-see>See test<span class="sr-only"> ' + L.date(o.date) + '</span></a>') + '</span></li>';
      }).join('') + '</ul></section>';
  }
  function docCard(t) {
    return '<div class="hdivider my-2" role="presentation"></div><div class="flex flex-col gap-4">' + seriesCard(t) + '<section aria-labelledby="lab-doc-title">' +
      '<div class="card relative flex flex-col gap-4 p-4 pr-16 sm:pr-download-reserve" data-panel><div class="flex items-center gap-2 max-sm:flex-col max-sm:items-start max-sm:gap-1"><h2 class="' + CAPS + '" id="lab-doc-title">Original document</h2>' +
        '<span class="h-4 w-px flex-none bg-line-strong max-sm:hidden"></span><span class="font-caption-default-semibold">Uploaded ' + L.ago(t.uploaded || t.date) + '</span></div>' +
        '<p class="font-title-4-mobile [overflow-wrap:anywhere] lg:font-title-4" translate="no">' + esc(t.doc) + '</p>' +
        '<a class="btn btn-md btn-primary btn-icon-end absolute right-4 bottom-4 max-sm:hidden" href="#">Download ' + CD_ICON('download') + '</a><a class="icon-btn icon-btn-accent absolute top-4 right-4 sm:hidden" href="#" aria-label="Download">' + CD_ICON('download') + '</a></div></section></div>';
  }
  // cols: [title, function (row, i) that gives the cell, or null]. A column with no value in any row isn't there
  function table(label, cols, rows) {
    cols = cols.filter(function (c) { return rows.some(function (r, i) { return has(c[1](r, i)); }); });
    var size = cols.length > 4 ? ' data-table-5' : cols.length === 4 && cols[0][0] === 'Stage' ? ' data-table-4' : ''; // on phones both leave the stage's number out
    return '<div class="data-table' + size + '" role="table" aria-label="' + label + '"><div class="data-tr data-th" role="row">' + cols.map(function (c) { return '<span role="columnheader">' + c[0] + '</span>'; }).join('') + '</div>' +
      rows.map(function (r, i) { return '<div class="data-tr" role="row">' + cols.map(function (c) { var v = c[1](r, i); return '<span role="cell">' + (has(v) ? v : '') + '</span>'; }).join('') + '</div>'; }).join('') + '</div>';
  }
  // A row of cards: side by side when there are two, the whole width when there is one, nothing when there is none
  function pair(cards, at, label) {
    cards = cards.filter(Boolean);
    return cards.length ? '<section class="grid grid-cols-1 gap-4' + (cards.length > 1 ? ' ' + at : '') + '"' + (label ? ' aria-label="' + label + '"' : '') + '>' + cards.join('') + '</section>' : '';
  }

  // Lactate, or oxygen (VO2), against power: the stages as dots on a smooth line, LT1 and LT2 as vertical lines with their power. The test
  // before it is a thin dashed line behind, without dots or thresholds. It needs three stages with a power and a lactate
  // Drawn at the card's own width (W, in px), so the labels keep their size; drawn again when the window resizes
  // What goes up in the curve of each kind of test: lactate from 0, oxygen from the ten under the lowest stage, with the VO2 max as a level
  var UP = { lactate: { key: 'mmol', unit: 'mmol/L', title: 'Lactate curve', names: ['LT1', 'LT2'], room: 72 }, vo2: { key: 'vo2', unit: 'ml/kg/min', title: 'Oxygen uptake', names: ['VT1', 'VT2'], room: 96 } };
  function points(t) { return t ? t.stages.filter(function (s) { return has(s.at) && has(s[UP[t.kind].key]); }) : []; }
  function drawable(t) { return !!t && !!t.unit && points(t).length >= 3; }
  function curve(t, W, before) {
    var now = points(t), old = drawable(before) ? points(before) : [], all = now.concat(old), unit = t.unit, up = UP[t.kind], vo2 = t.kind === 'vo2', small = W < 480;
    var high = all.map(function (s) { return s[up.key]; }).concat(vo2 && has(t.vo2max) ? t.vo2max : []), top = Math.max.apply(null, high), every = vo2 ? 10 : top > 11 ? 4 : 2;
    var H = 260, L0 = 8, R = vo2 && small ? 36 : up.room, top0 = 16, T = top0, B = 32, y1 = Math.ceil((top + 1) / every) * every, y0 = vo2 ? Math.floor((Math.min.apply(null, high) - 1) / 10) * 10 : 0;
    // A threshold's name goes to the left of its line; to the right when the axis or the other line is too close, and then the
    // chart starts lower, so the name never sits on the curve
    var room = (small ? 44 : 64) + (unit === 'w' ? 0 : 16), ends = { lt1: L.threshold(t, 'lt1'), lt2: L.threshold(t, 'lt2') };
    // From edge to edge, as the other charts. A threshold can be outside the stages, when it was worked out from them
    var loads = all.concat([ends.lt1, ends.lt2].filter(function (lt) { return lt && has(lt.at); })).map(function (s) { return s.at; });
    var x0 = Math.min.apply(null, loads), x1 = Math.max.apply(null, loads), X = function (w) { return L0 + (w - x0) / (x1 - x0) * (W - L0 - R); };
    var turned = function (k) {
      var lt = ends[k]; if (!lt || !has(lt.at)) return false;
      return X(lt.at) - (k === 'lt2' && ends.lt1 && has(ends.lt1.at) ? X(ends.lt1.at) : L0) < room + 8;
    };
    if (!vo2 && (turned('lt1') || turned('lt2'))) T += small ? 32 : 16;
    var Y = function (v) { return T + (1 - (v - y0) / (y1 - y0)) * (H - T - B); };
    var line = function (stages) { // a gentle curve through the dots (Catmull-Rom as cubic Béziers)
      var pts = stages.map(function (s) { return [X(s.at), Y(s[up.key])]; }), d = 'M' + pts[0][0].toFixed(1) + ' ' + pts[0][1].toFixed(1);
      for (var i = 1; i < pts.length; i++) {
        var a = pts[i - 2] || pts[i - 1], b = pts[i - 1], c = pts[i], e = pts[i + 1] || c;
        d += ' C' + (b[0] + (c[0] - a[0]) / 6).toFixed(1) + ' ' + (b[1] + (c[1] - a[1]) / 6).toFixed(1) + ' ' + (c[0] - (e[0] - b[0]) / 6).toFixed(1) + ' ' + (c[1] - (e[1] - b[1]) / 6).toFixed(1) + ' ' + c[0].toFixed(1) + ' ' + c[1].toFixed(1);
      }
      return { pts: pts, d: d };
    };
    var main = line(now), pts = main.pts, d = main.d, g = '';
    for (var v = y0; v <= y1; v += every) g += '<line class="lab-grid" x1="' + L0 + '" x2="' + (W - R) + '" y1="' + Y(v) + '" y2="' + Y(v) + '"/><text class="lab-axis" x="' + (W - R + 12) + '" y="' + Y(v) + '" dy="0.35em">' + v + (vo2 && small ? '' : ' ' + up.unit) + '</text>';
    // Under the chart, the power of the stages: every one, or as many as fit, always with the last
    var skip = Math.ceil((unit === 'w' ? 62 : 92) * (now.length - 1) / (X(now[now.length - 1].at) - X(now[0].at)));
    now.forEach(function (s, i) {
      var x = X(s.at), end = x < 24 ? 'start' : x > W - R - 24 ? 'end' : 'middle'; // the first and the last stay over the line's ends
      if ((now.length - 1 - i) % skip === 0) g += '<text class="lab-axis" x="' + (end === 'start' ? 0 : x) + '" y="' + (H - 8) + '" text-anchor="' + end + '">' + load(s.at, unit) + '</text>';
    });
    var th = function (k, name) {
      var lt = ends[k]; if (!lt || !has(lt.at)) return '';
      var x = X(lt.at), right = turned(k), tx = x + (right ? 6 : -6), ty = vo2 ? H - B - (small ? 24 : 8) : top0 + 12; // oxygen: at the bottom, away from the level of the VO2 max
      return '<line class="lab-th-line" x1="' + x + '" x2="' + x + '" y1="' + top0 + '" y2="' + (H - B) + '"/>' +
        '<text class="lab-th-label" x="' + tx + '" y="' + ty + '" text-anchor="' + (right ? 'start' : 'end') + '"><tspan translate="no">' + name + ' </tspan><tspan' + (small ? ' x="' + tx + '" dy="16"' : '') + '>' + load(lt.at, unit) + '</tspan></text>';
    };
    var said = ['lt1', 'lt2'].filter(function (k) { return ends[k] && has(ends[k].at); }).map(function (k) { return up.names[+k.slice(2) - 1] + ' at ' + load(ends[k].at, unit); });
    return '<svg class="lab-chart" width="' + W + '" height="' + H + '" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + up.title + (said.length ? ', with ' + said.join(' and ') : '') + '">' +
      g + (old.length ? '<path class="lab-line-before" d="' + line(old).d + '"/>' : '') +
      (vo2 && has(t.vo2max) ? '<line class="lab-th-line" x1="' + L0 + '" x2="' + (W - R) + '" y1="' + Y(t.vo2max) + '" y2="' + Y(t.vo2max) + '"/><text class="lab-th-label" x="' + L0 + '" y="' + (Y(t.vo2max) + 18) + '">VO2 max ' + t.vo2max + '</text>' : '') +
      th('lt1', up.names[0]) + th('lt2', up.names[1]) + '<path class="chart-line" d="' + d + '"/>' +
      pts.map(function (q) { return '<circle class="lab-dot" cx="' + q[0].toFixed(1) + '" cy="' + q[1].toFixed(1) + '" r="4"/>'; }).join('') + '</svg>';
  }
  function curveCard(t) {
    if (!drawable(t)) return '';
    var before = L.previous(t), old = drawable(before);
    return '<section class="' + PANEL + '" data-panel aria-labelledby="lab-curve-title"><div class="card-name"><h2 class="' + CAPS + '" id="lab-curve-title">' + UP[t.kind].title + '</h2>' + (old ? '<p class="is-avg">' + L.date(before.date) + '</p>' : '') + '</div>' +
      '<div data-lab-curve>' + curve(t, chartW(), before) + '</div>' + (old ? roughly(t) : '') + '</section>';
  }
  function roughly(t) { return L.rough(t) ? '<p class="font-caption-default text-body-muted">The stages didn’t last the same in the two tests, so this is only a rough comparison.</p>' : ''; }

  // A threshold: its power, or its heart rate when that is all the report has
  // VO2 max test: the heart rate and the share of the VO2 max, in place of the lactate
  function threshold(t, k, name, meaning, more) {
    var lt = L.threshold(t, k); if (!lt) return '';
    var kg = has(lt.at) ? L.perKg(t, lt.at) : null, moved = since(t, k);
    var also = [has(lt.mmol) && lt.mmol.toFixed(1) + ' mmol/L', has(lt.at) && has(lt.hr) && lt.hr + ' bpm', has(lt.vo2) && has(t.vo2max) && Math.round(lt.vo2 / t.vo2max * 100) + '% of VO2 max'].filter(Boolean).join(' · ');
    return '<div class="' + PANEL + '" data-panel><h2 class="' + CAPS + '">' + name + '</h2>' +
      '<div class="flex flex-col gap-1">' + figure.apply(null, value(t, lt).split(' ').concat(outline(kg && kg.toFixed(1) + ' w/kg'))) +
      (also || moved ? '<div class="flex flex-col gap-1 font-caption-default text-body-muted">' + moved + (also ? '<p>' + also + '</p>' : '') + '</div>' : '') + '</div>' +
      '<p class="font-text-default text-body">' + say([has(lt.mmol) ? meaning + ': ' + (+lt.mmol.toFixed(1)) + ' mmol/L in this test.' : meaning + '.'].concat(more)) + '</p></div>';
  }

  // The zones of the test, as the report has them, and the choice to train by them or by the FTP (zones.js). The sentences
  // share one place, so choosing never moves the page: from the FTP, from this test, or from another test (a newer one was
  // saved and the rider hasn't chosen it)
  function zonesCard(t) {
    var rows = L.zoneRows(t); if (!rows.length) return '';
    var Z = window.cdZones, u = Z && L.usable(t), own = !!(t.zones && t.zones.length);
    var limit = function (r, unit) {
      if (!r) return null;
      var d = unit === 'km/h' ? 1 : 0, s = d ? 0.1 : 1, f = function (v) { return v.toFixed(d); };
      return (!has(r[0]) ? 'Under ' + f(r[1] + s) : !has(r[1]) ? 'Over ' + f(r[0] - s) : f(r[0]) + '–' + f(r[1])) + ' ' + unit;
    };
    var foot = '';
    if (u) {
      var fits = u.printed || !own, both = u.power && u.heart; // fits: the table has the very zones the rider would train by
      foot = '<div class="mt-auto flex flex-wrap items-center justify-between gap-4 border-t border-line pt-4"><div class="grid min-w-0 flex-1 basis-60 font-text-default text-body">' +
        '<p class="col-start-1 row-start-1" data-if="ftp">' + say(['Your zones come from your FTP and threshold heart rate.', !fits && (both ? 'You can set them from this test: Z2 ends at LT1 and Z4 at LT2.'
          : u.heart ? 'You can set your heart rate zones from this test: Z2 ends at LT1 and Z4 at LT2.' : 'You can set your power zones from this test: Z2 ends at LT1 and Z4 at LT2.')]) + '</p>' +
        '<p class="col-start-1 row-start-1" data-if="lactate">' + say([both ? 'Your zones come from this test.' : u.heart ? 'Your heart rate zones come from this test.' : 'Your power zones come from this test, up to Z4.',
          !fits && 'Z2 ends at LT1 and Z4 at LT2.', both ? 'For power, Z5 and up still come from your FTP.' : u.heart ? 'Your power zones still come from your FTP.' : 'Your heart rate zones still come from your threshold heart rate.']) + '</p>' +
        '<p class="col-start-1 row-start-1" data-if="other">' + (Z.inUse() && Z.inUse() !== t ? (Z.inUse().kind === 'vo2' ? '<span>Your zones come from your VO2 max test of ' : '<span>Your zones come from your lactate test of ') + L.date(Z.inUse().date) + '.</span>' : '') + '</p></div>' +
        '<button class="btn btn-md btn-secondary" type="button" data-zones-use="' + (fits ? 'Use these zones' : 'Use LT1 and LT2') + '"></button></div>';
    }
    return '<div class="' + PANEL + '" data-panel data-lab-zones><div class="flex items-center justify-between gap-2"><h2 class="' + CAPS + '">Training zones from this test</h2>' +
        (u ? '<span class="tag tag-success whitespace-nowrap" data-if="lactate">In use</span>' : '') + '</div>' +
      table('Training zones from this test', [['Zone', function (z, i) { return '<b>Z' + (i + 1) + '</b>' + (z.name ? ' ' + esc(z.name) : ''); }],
        [t.unit === 'km/h' ? 'Speed' : 'Power', function (z) { return t.unit ? limit(z.at, t.unit) : null; }], ['Heart rate', function (z) { return limit(z.hr, 'bpm'); }]], rows) +
      (own ? '' : '<p class="font-caption-default text-body-muted">The report has no zones of its own: these come from LT1 and LT2.</p>') + foot + '</div>';
  }
  function zonesState() {
    var box = view && view.querySelector('[data-lab-zones]'), btn = box && box.querySelector('[data-zones-use]'); if (!btn) return;
    var used = window.cdZones.inUse(), from = !used ? 'ftp' : used === shown ? 'lactate' : 'other';
    box.querySelectorAll('[data-if]').forEach(function (el) { el.classList.toggle('invisible', el.dataset.if !== from); });
    btn.textContent = from === 'lactate' ? 'Go back to FTP zones' : btn.dataset.zonesUse;
  }
  document.addEventListener('cd-zones', zonesState);
  if (view) view.addEventListener('click', function (e) { if (e.target.closest('[data-zones-use]')) window.cdZones.use(window.cdZones.inUse() === shown ? 'ftp' : shown.id); });

  // From one test to another the page stays open and is drawn again: the focus goes to its title, not nowhere
  if (view && ROUTER) view.addEventListener('click', function (e) {
    if (e.target.closest('[data-lab-see]')) setTimeout(function () { var h = view.querySelector('h1'); h.tabIndex = -1; h.focus({ preventScroll: true }); }, 60);
  });

  function stagesCard(t) {
    if (!t.stages.length) return '';
    var of = function (key, f) { return function (s) { return has(s[key]) ? f(s[key]) : null; }; };
    return '<div class="' + PANEL + ' @container" data-panel><h2 class="' + CAPS + '">Stages</h2>' +
      table('Stages', [['Stage', function (s, i) { return String(i + 1); }], [t.unit === 'km/h' ? 'Speed' : 'Power', of('at', function (v) { return load(v, t.unit); })], ['Heart rate', of('hr', function (v) { return v + ' bpm'; })],
        ['Lactate', of('mmol', function (v) { return v.toFixed(1) + ' mmol/L'; })], ['VO2', of('vo2', function (v) { return v + ' ml/kg/min'; })], [t.effortScale ? 'Effort (' + t.effortScale.join('–') + ')' : 'Effort', of('effort', String)]], t.stages) + '</div>'; // how hard it felt, on the report's own scale
  }
  function lactate(t) {
    var due = L.due(t), lt2 = L.threshold(t, 'lt2'), ftp = window.cdZones && window.cdZones.ftp, bike = t.unit !== 'km/h';
    var near = due && !due.over && lt2 && t.unit === 'w' && has(lt2.at) && ftp && Math.abs(ftp / lt2.at - 1) <= 0.05; // today's FTP, so only against a test that still counts
    var chart = curveCard(t), moved = has(L.change(t, 'lt1')) || has(L.change(t, 'lt2'));
    return head(t) +
      (due && due.over ? '<section class="' + PANEL + '" data-panel aria-labelledby="lab-due-title"><h2 class="' + CAPS + '" id="lab-due-title">Time to test again</h2><p class="font-text-default text-body">' +
        say(['This test is ' + due.months + ' months old.', 'Your thresholds and zones may have changed since then.']) + '</p></section>' : '') +
      chart +
      pair([threshold(t, 'lt1', LT.lt1, 'Where lactate starts to build up', [bike && 'You can ride below it for hours, so keep your endurance rides there.']),
        threshold(t, 'lt2', LT.lt2, 'About the most you can hold for an hour', [near && 'Your FTP of ' + ftp + ' w is close to it.'])], 'sm:grid-cols-2', 'Thresholds') +
      (moved && !drawable(L.previous(t)) ? roughly(t) : '') +
      pair([zonesCard(t), stagesCard(t)], 'lg:grid-cols-2') + docCard(t);
  }

  // ---------- VO2 max ----------
  // A COACH HAS TO CHECK the sentences. The rider can train by VT1 and VT2 (zones.js), chosen in Profile or Power, not here
  function vo2(t) {
    var p = rank(t), l = L.liters(t), moved = L.change(t, 'vo2max'), kg = has(t.maxWatts) ? L.perKg(t, t.maxWatts) : null, bike = L.latest('lactate');
    var line = [has(moved) ? (moved ? '<p><b class="font-caption-default-semibold text-body">' + (moved > 0 ? '+' : '−') + Math.abs(moved) + '</b> since ' : '<p>The same as on ') + L.date(L.previous(t).date) + '</p>' : '', l ? '<p>' + l.toFixed(1) + ' L/min</p>' : ''].join('');
    // On the VO2 max page a test is the number for 90 days (vo2.js), or for longer with no estimate to take its place; that page needs rides
    var s = window.cdVo2 && window.cdVo2.has() ? window.cdVo2.state() : null, leads = s && s.lead === 'lab' && s.now[3] === t.id;
    var box = function (name, value, unit, tag, under, text, foot) {
      return '<div class="' + PANEL + '" data-panel><h2 class="' + CAPS + '">' + name + '</h2><div class="flex flex-col gap-1">' + figure(value, unit, outline(tag)) + (under ? '<div class="flex flex-col gap-1 font-caption-default text-body-muted">' + under + '</div>' : '') + '</div>' +
        '<p class="font-text-default text-body">' + say(text) + '</p>' + (foot || '') + '</div>';
    };
    var results = [
      box('VO2 max', t.vo2max, 'ml/kg/min', p && p.value, line, ['The most oxygen your body can use in a minute, for each kilo you weigh.', leads && s.ride && 'It’s your number until ' + L.date(s.until) + '.'],
        s && '<a class="btn btn-md btn-secondary mt-auto self-start" href="' + VO2PAGE + '">See VO2 max</a>'),
      has(t.maxWatts) && box('Power at VO2 max', t.maxWatts, 'w', kg && kg.toFixed(1) + ' w/kg', '', ['Where your oxygen stopped rising.', 'To raise your VO2 max, ride near it for 3 to 5 minutes at a time.']),
      has(t.maxHr) && box('Highest heart rate', t.maxHr, 'bpm', '', '', ['The highest your heart rate went in the test.', 'Training doesn’t raise it, so it isn’t a sign of fitness.'])
    ];
    var near = function (k) { // the lactate test's threshold, when it is within 5% of this one: the two are the same idea, measured in two ways
      var a = L.threshold(t, k), b = bike && bike.unit === 'w' && L.threshold(bike, k);
      return a && b && has(a.at) && has(b.at) && Math.abs(b.at / a.at - 1) <= 0.05 && 'The ' + k.toUpperCase() + ' of your lactate test, ' + b.at + ' w, is close to it.';
    };
    return head(t) + curveCard(t) + pair(results, results.filter(Boolean).length > 2 ? 'lg:grid-cols-3' : 'sm:grid-cols-2', 'Results') +
      pair([threshold(t, 'lt1', VT.lt1, 'Where you start to breathe harder', [near('lt1')]), threshold(t, 'lt2', VT.lt2, 'Where you can no longer hold a conversation', [near('lt2')])], 'sm:grid-cols-2', 'Thresholds') +
      pair([stagesCard(t)]) + docCard(t);
  }

  // ---------- Sweat ----------
  // Where a value sits on its range bar, in %: from the lowest (0) to the highest (100) that are usual
  function place(v, ends) { return Math.round(Math.max(0, Math.min(1, (v - ends[0]) / (ends[1] - ends[0]))) * 100); }
  function result(key, name, v, unit, ends, dec, text) {
    if (!has(v)) return '';
    var f = function (x) { return dec ? x.toFixed(dec) : num(x); }, b = L.band(key, v);
    return '<div class="' + PANEL + '" data-panel><h2 class="' + CAPS + '">' + name + '</h2>' + figure(f(v), unit, outline(b, b === 'High')) +
      '<div class="range-bar" aria-hidden="true"><span class="range-bar-track"><i style="left:' + place(v, ends) + '%"></i></span><span class="range-bar-ends"><span>' + f(ends[0]) + '</span><span><span>' + f(ends[1]) + '</span> <span translate="no">' + unit + '</span></span></span></div>' +
      '<p class="font-text-default text-body">' + say(text) + '</p></div>';
  }
  function sweat(t) {
    var results = [
      result('rate', 'Sweat rate', t.rate, 'L/h', [0.5, 2], 1, ['How much you sweat in an hour of steady riding.', has(t.rate) && 'Without drinking, you would lose about ' + t.rate.toFixed(1) + ' kg an hour, and more on hot days.']),
      result('sodium', 'Sodium in your sweat', L.sodium(t), 'mg/L', [200, 2000], 0, ['How salty your sweat is.', 'It is mostly down to your genes, but it drops as you get used to the heat.', 'Test again if your training or climate changes a lot.']),
      result('lost', 'Sodium lost', L.sodiumLost(t), 'mg/h', [200, 2500], 0, ['Sweat rate times sodium: what a long ride takes out of you each hour, and what to put back.'])
    ].filter(Boolean);
    var liters = function (v) { return function () { return has(v) ? v.toFixed(1) + ' L' : null; }; }, kilos = function (v) { return function () { return has(v) ? v.toFixed(1) + ' kg' : null; }; };
    var measured = has(t.before) || has(t.after) || has(t.drunk) ? '<section class="' + PANEL + '" data-panel><h2 class="' + CAPS + '">During the test</h2>' +
      table('During the test', [['Weight before', kilos(t.before)], ['Weight after', kilos(t.after)], ['You drank', liters(t.drunk)], ['Sweat lost', liters(L.sweatLost(t))]], [t]) + '</section>' : '';
    var drink = '<section class="' + PANEL + '" data-panel aria-labelledby="lab-drink-title"><h2 class="' + CAPS + '" id="lab-drink-title">What to drink</h2>' +
      '<ul class="text-list">' + L.drink(t).map(function (d) { return '<li><b>' + d[0] + '</b><span>' + say(d[1]) + '</span></li>'; }).join('') + '</ul></section>';
    return head(t) + pair(results, 'lg:grid-cols-3', 'Results') + measured + drink + docCard(t);
  }

  var shown = null;
  function chartW() { var b = view.querySelector('[data-lab-body]'); return Math.max(256, (b && b.clientWidth || 672) - 32); }
  window.addEventListener('resize', function () {
    var c = view && !view.hidden && view.querySelector('[data-lab-curve]');
    if (c && shown) c.innerHTML = curve(shown, chartW(), L.previous(shown));
  });
  function draw(t) {
    shown = t;
    view.querySelector('[data-lab-title]').textContent = TYPES[t.kind];
    view.querySelector('[data-lab-body]').innerHTML = t.kind === 'lactate' ? lactate(t) : t.kind === 'vo2' ? vo2(t) : sweat(t);
    zonesState();
  }
  function render(id) {
    if (!view) return;
    var all = L.tests(), t = all.filter(function (x) { return x.id === id; })[0] || all[0];
    if (!t) { location.replace(ROUTER ? '#lab-tests' : 'lab-tests.html'); return; }
    draw(t);
    if (!ROUTER) document.title = 'Passport · ' + TYPES[t.kind] + ' - CD Coach';
  }
  window.__labRender = render;
  window.__labDraw = draw; // any report, for tests
  list();
  // A report deleted in Scans & documents deletes its test (in the artifact every page is open at once)
  document.addEventListener('cd-deleted', list);
  document.addEventListener('cd-lab', list); // a report uploaded and saved (lab-check.js)
  window.addEventListener('cd-vo2', list); // a VO2 max test deleted on its page, or another scenario (vo2.js)
  if (!ROUTER) render(new URLSearchParams(location.search).get('test'));
})();
