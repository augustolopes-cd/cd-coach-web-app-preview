// Workout modal (web app, prototype only): the redesign of the window that opens for a ride. Opened from Admin tools >
// Workout example. Demo data: Augusto's "Volta de bicicleta vespertina" of 2 December 2026 (FTP 250 w, LTHR 174 bpm and max HR 195 bpm, as in the Passport),
// a recovery ride that came out surgier than planned. The streams and intervals come from a fixed seed, so every
// visit shows the same ride.
//
// What changed from the live app (cyclingdistrict.coach, December 2026):
//  - Four tabs instead of seven: Summary, Ride data (map and streams together), Zones & power, Similar.
//  - A compact header: title, type, date and duration; Strava and Delete move into a "more" menu, Delete confirms.
//  - "How did it feel?" comes first while it is unanswered, then shrinks to one line.
//  - The four numbers that matter, each against the plan or the rider's usual, with a colour that says good or not.
//  - Coach's note in one place: a two-line summary that opens to the full note and the conversation.
//  - The planned workout drawn over the ride, with the power above the plan's ceiling in amber.
//  - The other metrics in three groups (Effort, Body response, Ride), with arrows and plain-language tips.
//  - Only the hard efforts, linked to the chart; the 63 detected intervals stay one click away.
//  - Hovering the streams moves a dot along the route on the map. No debug line (model, cost, tokens).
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

  // ---------- Data ----------
  var FTP = 250, TOTAL = 7147, CEIL = 163; // 1:59:07; the plan's ceiling: 65% of FTP
  // Where each zone starts, by the Passport's rule (power-profile.js): the value after the previous zone's last
  var PZ = [0, 139, 189, 226, 264, 301, 376];
  var HZ = [0, 142, 156, 165, 175];
  var ZC = ['gray', 'blue', 'emerald', 'amber', 'orange', 'red', 'purple'];
  var zcol = function (i) { return ZC[i] === 'purple' ? 'var(--color-chart-primary)' : 'var(--color-zone-' + ZC[i] + ')'; };
  var pzone = function (w) { for (var i = PZ.length - 1; i > 0; i--) if (w >= PZ[i]) return i; return 0; };

  var seed = 20261202;
  var rnd = function () { seed |= 0; seed = seed + 0x6D2B79F5 | 0; var t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  var between = function (a, b) { return a + (b - a) * rnd(); };

  // Detected intervals: [type, seconds, avg W, NP, max W, avg HR, max HR, cadence, training load, start]
  var IV = [
    ['Recovery', 480, 52, 74, 331, 121, 151, 55, 1], ['Recovery', 6, 199, null, 205, 138, 142, 85, null],
    ['Recovery', 57, 103, 86, 266, 146, 159, 75, 0], ['Recovery', 6, 218, null, 248, 133, 134, 90, null],
    ['Recovery', 27, 162, null, 252, 152, 161, 87, null], ['Recovery', 4, 252, null, 274, 163, 164, 94, null],
    ['Recovery', 183, 77, 95, 302, 143, 170, 62, 1], ['Work', 26, 236, null, 281, 149, 167, 87, null]
  ];
  (function () {
    var used = IV.reduce(function (s, r) { return s + r[1]; }, 0), rows = [];
    for (var i = 0; i < 55; i++) {
      if (i % 2 === 0) { var w = Math.round(between(80, 172)); rows.push(['Recovery', between(60, 900), w, Math.round(w * between(1.02, 1.12)), Math.round(between(220, 500)), 0, 0, Math.round(between(62, 88)), 0]); }
      else { var b = Math.round(between(160, 335)); rows.push([b > 225 ? 'Work' : 'Recovery', Math.round(between(4, 31)), b, null, Math.round(b * between(1.05, 1.6)), 0, 0, Math.round(between(84, 97)), null]); }
    }
    var shortSum = rows.reduce(function (s, r) { return s + (r[3] === null ? r[1] : 0); }, 0);
    var longSum = rows.reduce(function (s, r) { return s + (r[3] !== null ? r[1] : 0); }, 0);
    var k = (TOTAL - used - shortSum) / longSum, acc = 0;
    rows.forEach(function (r, j) {
      if (r[3] !== null) { r[1] = Math.max(30, Math.round(r[1] * k)); r[8] = Math.max(0, Math.round(r[1] * Math.pow(r[2] / FTP, 2) / 36 * 0.9)); }
      r[5] = Math.round(112 + r[2] * 0.19 + (used + acc) / TOTAL * 6); r[6] = Math.min(190, Math.round(r[5] + between(3, 14)));
      acc += r[1];
      if (j === rows.length - 1) r[1] += TOTAL - used - acc;
    });
    IV = IV.concat(rows);
    var t = 0; IV.forEach(function (r) { r[9] = t; t += r[1]; });
  })();
  // Hard efforts: above 105% of FTP
  var EFFORTS = IV.filter(function (r) { return r[2] >= 263; });

  // Streams, one sample every 5 s
  var STEP = 5, N = Math.ceil(TOTAL / STEP);
  var S = { power: [], hr: [], cadence: [], speed: [], elevation: [], wbal: [] };
  (function () {
    var bi = 0, hr = 112, wbal = 20000, WP = 20000;
    for (var i = 0; i < N; i++) {
      var s = i * STEP;
      while (bi < IV.length - 1 && s >= IV[bi][9] + IV[bi][1]) bi++;
      var r = IV[bi], burst = r[3] === null;
      var p = Math.max(0, r[2] + (burst ? between(-15, 25) : between(-0.55, 0.55) * r[2]));
      if (!burst && rnd() < 0.05) p = 0;
      hr += (98 + p * 0.3 + s / TOTAL * 9 - hr) * (STEP / 32);
      wbal = p > FTP ? wbal - (p - FTP) * STEP : wbal + (FTP - p) * STEP * (WP - wbal) / WP * 0.35;
      wbal = Math.max(0, Math.min(WP, wbal));
      S.power.push(Math.round(p));
      S.hr.push(Math.min(190, Math.round(hr + between(-2, 2))));
      S.cadence.push(p === 0 ? 0 : Math.round((burst ? 93 : 82) + between(-8, 8)));
      S.speed.push(+(p === 0 ? between(14, 22) : 17 + p * 0.055 + between(-3, 3)).toFixed(1));
      S.elevation.push(Math.round(Math.max(4, 60 + 38 * Math.sin(s / 900) + 22 * Math.sin(s / 260 + 1) + 9 * Math.sin(s / 75))));
      S.wbal.push(Math.round(wbal / WP * 100));
    }
  })();
  // 60 s rolling power for the summary chart
  var P60 = S.power.map(function (v, i) { var a = Math.max(0, i - 11), s = 0; for (var j = a; j <= i; j++) s += S.power[j]; return Math.round(s / (i - a + 1)); });
  // The plan, as % of FTP over time: warm up ramp 45-60%, endurance 62%, cool down ramp 55-45%
  var PLAN = [[0, 600, 45, 60, 'Warm up'], [600, 6300, 62, 62, 'Endurance'], [6300, 6900, 55, 45, 'Cool down']];
  var planAt = function (s) { for (var i = 0; i < PLAN.length; i++) { var p = PLAN[i]; if (s < p[1]) return { w: Math.round((p[2] + (p[3] - p[2]) * (s - p[0]) / (p[1] - p[0])) / 100 * FTP), name: p[4] }; } return null; };

  // Curves: this ride and the best over 90 days / 1 year / all time (power: the Passport's power curve)
  var CD = [1, 2, 5, 10, 15, 20, 30, 45, 60, 90, 120, 180, 300, 480, 600, 720, 1200, 1800, 2700, 3600, 5400, 7200];
  var PC = {
    ride: [580, 566, 509, 432, 420, 405, 377, 360, 330, 300, 290, 262, 220, 195, 185, 171, 164, 158, 152, 148, 135, null],
    d90: [740, 725, 680, 622, 579, 532, 461, 410, 378, 357, 345, 327, 307, 291, 284, 278, 263, 256, 248, 242, 229, 219],
    y1: [758, 743, 697, 636, 591, 543, 470, 417, 384, 363, 350, 331, 310, 294, 287, 281, 266, 259, 251, 245, 232, 222],
    all: [778, 762, 715, 650, 603, 554, 479, 425, 390, 368, 355, 335, 313, 298, 291, 285, 269, 262, 253, 247, 235, 225]
  };
  var HC = {
    ride: [190, 190, 190, 189, 189, 188, 187, 186, 185, 183, 182, 179, 175, 172, 170, 168, 164, 162, 159, 157, 152, null],
    d90: [193, 193, 193, 192, 192, 192, 191, 191, 190, 189, 188, 187, 186, 184, 183, 182, 179, 177, 175, 174, 170, 164],
    y1: [194, 194, 194, 193, 193, 193, 192, 192, 191, 190, 189, 188, 187, 185, 184, 183, 180, 178, 176, 175, 171, 165],
    all: [195, 195, 195, 194, 194, 194, 193, 193, 192, 191, 190, 189, 188, 186, 185, 184, 181, 179, 177, 176, 172, 167]
  };
  var RANGES = [['d90', '90 days'], ['y1', '1 year'], ['all', 'All-time']];
  // Best power per range: the heading and the table's column (the app's wording for 90 days)
  var BEST_TITLE = { d90: 'Best power (last 90 days)', y1: 'Best power (last year)', all: 'Best power (all-time)' };
  var BEST_NAME = { d90: '90-day best', y1: '1-year best', all: 'All-time best' };
  var BEST_DATES = {
    d90: ['11 Oct 2026', '27 Sep 2026', '8 Nov 2026', '18 Sep 2026'],
    y1: ['18 Apr 2026', '14 Jun 2026', '5 Jul 2026', '19 Jul 2026'],
    all: ['18 Apr 2026', '14 Jun 2026', '5 Jul 2026', '19 Jul 2026']
  };
  var BEST_ROWS = [[5, '5s'], [10, '10s'], [30, '30s'], [60, '1m'], [300, '5m'], [1200, '20m'], [3600, '1h'], [7200, '2h']];

  // ---------- Helpers ----------
  var dur = function (s) {
    s = Math.round(s);
    var h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), x = s % 60;
    if (h) return h + 'h' + (m < 10 ? '0' : '') + m + 'm';
    if (m) return m + 'm' + (x ? (x < 10 ? '0' : '') + x + 's' : '');
    return x + 's';
  };
  var clock = function (s) { s = Math.round(s); var h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), x = s % 60; return h + ':' + (m < 10 ? '0' : '') + m + ':' + (x < 10 ? '0' : '') + x; };
  var cdur = function (s) { return s < 60 ? s + 's' : s < 3600 ? s / 60 + 'm' : s / 3600 + 'h'; };
  var uid = 0;
  var tip = function (label, text) {
    var id = 'wo-tip-' + (++uid);
    return '<span class="info-tip"><button class="info-tip-btn" type="button" aria-label="About ' + label + '" aria-describedby="' + id + '">' + ICON('info', 'text-body-subtle') + '</button>' +
      '<span class="info-tip-bubble tooltip-wide" role="tooltip" id="' + id + '">' + text + '</span></span>';
  };
  var TRASH = CD_ICON('trash');
  var EXTERNAL = CD_ICON('external');
  var EDIT = CD_ICON('edit');
  // A comparison: arrow + text, coloured by what it means for this ride (good / warn / neutral), not by direction
  var delta = function (dir, text, tone) {
    return '<span class="wo-delta is-' + (tone || 'neutral') + '">' + (dir ? ICON(dir === 'up' ? 'trend-up' : dir === 'down' ? 'trend-down' : 'trend-flat') : '') + text + '</span>';
  };

  // ---------- Header ----------
  var TABS = [['summary', 'Summary'], ['data', 'Ride data'], ['zones', 'Zones & power'], ['similar', 'Similar']];
  var header = function () {
    var pts = ROUTE.map(function (p) { return p[0] + ',' + p[1]; }).join(' ');
    return '<header class="wo-head">' +
      '<div class="wo-hero">' +
        // The route as a banner: sea on the left behind the title, the loop on the right. Fades out as the header collapses
        '<div class="wo-hero-map" aria-hidden="true"><svg viewBox="-6000 10 6700 440">' +
          '<path class="wo-map-sea" d="M-6100 -100H368L354 50L364 100L384 150L399 230L394 290L409 350L424 420L440 800H-6100Z"/>' +
          '<path class="wo-map-road" d="M434 600L470 380L520 300L560 200L600 120L680 -100M560 420L700 400L1000 380M520 300L700 260L1000 240M470 380L600 300L760 330L1000 300M440 150L620 170L1000 120"/>' +
          '<polyline class="wo-map-route-edge" points="' + pts + '"/><polyline class="wo-map-route" points="' + pts + '"/><circle class="wo-map-start" cx="559" cy="422" r="9"/></svg></div>' +
        // Collapsed: a small route icon takes the map's place next to the title
        '<svg class="wo-hero-icon" viewBox="330 20 270 430" aria-hidden="true"><path class="wo-map-route" d="M' + pts.replace(/ /g, 'L') + '"/></svg>' +
        '<div class="wo-head-text">' +
        '<h2 class="wo-title" id="wo-title">Volta de bicicleta vespertina</h2>' +
        '<p class="wo-meta-line"><span>Wed, 2 Dec 2026 · 2:35 PM</span><span class="wo-sep" aria-hidden="true">·</span><span>Outdoor ride</span></p>' +
      '</div></div>' +
      '<div class="wo-tabs" role="tablist" aria-label="Workout">' + TABS.map(function (t, i) {
        return '<button class="tab" type="button" role="tab" id="wo-t-' + t[0] + '" aria-controls="wo-p-' + t[0] + '" aria-selected="' + (i === 0) + '" tabindex="' + (i ? -1 : 0) + '">' + t[1] + '</button>';
      }).join('') + '</div>' +
    '</header>';
  };
  // More and Close: a sticky strip of no height at the top of the window, so they stay 24px from the top and the right
  // edge however far it scrolls (no scroll handler)
  var actions = function () {
    return '<div class="wo-head-actions">' +
        '<div class="wo-more"><button class="icon-btn" type="button" aria-label="More actions" aria-haspopup="menu" aria-expanded="false" aria-controls="wo-more-menu" data-wo-more>' + ICON('more', 'text-body-subtle') + '</button>' +
          '<div class="dropdown wo-more-menu" id="wo-more-menu" role="menu" hidden>' +
            '<a class="dropdown-item" role="menuitem" href="https://www.strava.com" target="_blank" rel="noopener">' + EXTERNAL + 'View on Strava</a>' +
            '<button class="dropdown-item" role="menuitem" type="button" data-wo-rename>' + EDIT + 'Rename</button>' +
            '<span class="dropdown-divider" role="separator"></span>' +
            '<button class="dropdown-item dropdown-item-danger" role="menuitem" type="button" data-wo-delete>' + TRASH + 'Delete workout</button>' +
          '</div></div>' +
        '<button class="icon-btn modal-close" type="button" data-close aria-label="Close">' + ICON('close', 'text-body-subtle') + '</button>' +
      '</div>';
  };

  // ---------- Summary ----------
  // How did it feel? A slim strip under Coach's note: one tap on a face saves it, then an optional effort (RPE) and note
  var FEELS = [['Great', 'feel-great'], ['Good', 'feel-good'], ['Okay', 'feel-okay'], ['Bad', 'feel-bad'], ['Very bad', 'feel-very-bad']];
  var RPE_WORDS = ['Very easy', 'Easy', 'Easy', 'Moderate', 'Moderate', 'Hard', 'Hard', 'Very hard', 'Very hard', 'Max effort'];
  var feelCard = function () {
    return '<section class="wo-feel" aria-labelledby="wo-feel-h" data-wo-feel>' +
      '<div class="wo-feel-row"><h3 class="wo-feel-q" id="wo-feel-h">How did it feel?</h3>' +
        '<div class="wo-faces" role="radiogroup" aria-labelledby="wo-feel-h">' + FEELS.map(function (f) {
          return '<button class="wo-face" type="button" role="radio" aria-checked="false" aria-label="' + f[0] + '" title="' + f[0] + '" data-wo-feel-opt="' + f[0] + '">' + ICON(f[1]) + '</button>';
        }).join('') + '</div>' +
        '<span class="wo-feel-status" aria-live="polite"></span></div>' +
      '<div class="wo-feel-row wo-feel-extra" hidden><span class="wo-feel-q" id="wo-rpe-l">Effort</span>' +
        '<div class="wo-rpe" role="radiogroup" aria-labelledby="wo-rpe-l">' + RPE_WORDS.map(function (w, i) {
          return '<button type="button" role="radio" aria-checked="false" aria-label="' + (i + 1) + ' of 10, ' + w.toLowerCase() + '" title="' + w + '" data-wo-rpe-opt="' + (i + 1) + '">' + (i + 1) + '</button>';
        }).join('') + '</div>' +
        '<button class="btn btn-sm btn-ghost wo-note-btn" type="button" data-wo-comment>Add a note</button></div>' +
      '<form class="wo-feel-note" data-wo-note hidden><label class="sr-only" for="wo-comment">Note</label><input class="input" id="wo-comment" type="text" placeholder="Nutrition, legs, sleep the night before…" autocomplete="off">' +
        '<button class="btn btn-sm btn-tertiary" type="submit">Save</button></form>' +
    '</section>';
  };
  var hero = function () {
    var stat = function (label, value, line, t) { return '<div class="wo-stat"><div class="wo-card-head"><h3 class="wo-card-label">' + label + '</h3>' + (t ? tip(label.toLowerCase(), t) : '') + '</div><span class="wo-stat-value">' + value + '</span>' + line + '</div>'; };
    return '<div class="wo-stats">' +
      stat('Duration', '1h57m', delta(null, ICON('check') + 'Plan 1h55m', 'good')) +
      stat('Training load', '71', delta(null, ICON('check') + 'Plan 70', 'good'), 'How much this ride adds to your fatigue: time × intensity².') +
      stat('Avg power', '127 w', delta(null, ICON('check') + 'Under 163 w', 'good'), 'The plan asked you to stay under 65% of FTP (163 w) on average.') +
      stat('Avg HR', '147 bpm', delta('up', '7 bpm above usual', 'warn'), 'Compared with your endurance rides of the last 3 months.') +
    '</div>';
  };
  var COACH_MARK = window.CD_COACH_MARK || ''; // icons.js
  var coachCard = function () {
    return '<section class="wo-coach" aria-labelledby="wo-coach-h" data-wo-coach>' +
      '<div class="wo-coach-head">' + COACH_MARK + '<h3 class="wo-card-label" id="wo-coach-h">Coach’s note</h3><span class="wo-score" aria-label="Coach rates this ride 6.5 out of 10"><b>6.5</b>/10</span></div>' +
      '<p class="wo-coach-lead">You nailed the volume, but it wasn’t the easy spin the day called for: sharp punches over 300 w pushed your heart rate to 190 bpm, one day before your VO2 max session.</p>' +
      '<div class="wo-coach-actions"><button class="btn btn-md btn-primary btn-icon-end" type="button" aria-haspopup="dialog" data-wo-coach-open><span>Read full note</span>' + ICON('chevron-right') + '</button></div>' +
    '</section>';
  };
  // The ride over time, two views (segmented control, Zones first): every detected interval as a bar (width its
  // length, height its average power, colour its zone, FTP dashed), or the power over the planned workout
  var ZNAMES = ['Active recovery', 'Endurance', 'Tempo', 'Threshold', 'VO2 max', 'Anaerobic', 'Neuromuscular'];
  var planChart = function () {
    return '<section class="wo-section wo-ride-chart" aria-labelledby="wo-plan-h" data-wo-view="zones">' +
      '<div class="wo-section-head"><div><h3 class="wo-h3" id="wo-plan-h"><span data-wo-for="zones">Zones over time</span><span data-wo-for="plan">Plan vs ride</span></h3>' +
        '<p class="wo-sub"><span data-wo-for="zones">' + IV.length + ' intervals · height is average power</span><span data-wo-for="plan">Recovery Z1–Z2 spin · 1h55m · TL 70</span></p></div>' +
        '<div class="wo-section-tools"><span class="tag tag-success" data-wo-for="plan">98% of plan</span>' +
        '<div class="wo-seg" role="group" aria-label="Chart"><button class="tab-outline" type="button" aria-pressed="true" data-wo-view-btn="zones">Zones</button><button class="tab-outline" type="button" aria-pressed="false" data-wo-view-btn="plan">Plan</button></div></div></div>' +
      '<div data-wo-for="zones" class="wo-view">' +
        '<div class="wo-zchart" data-wo-zchart tabindex="0" role="img" aria-label="The ride by zone: ' + IV.length + ' intervals, each as wide as it lasted and as tall as its average power. Use the arrow keys to read them.">' +
          '<svg class="wo-plan-svg" preserveAspectRatio="none" aria-hidden="true"></svg><div class="wo-plan-labels" aria-hidden="true"></div><div class="tooltip wo-ztip" role="status" hidden></div></div>' +
        '<ul class="wo-legend">' + ZNAMES.map(function (z, i) { return '<li><span class="wo-dot" style="background:' + zcol(i) + '"></span>Z' + (i + 1) + ' ' + (i === 4 ? z : z.toLowerCase()) + '</li>'; }).join('') +
          '<li><span class="wo-key wo-key-best"></span>FTP (' + FTP + ' w)</li></ul></div>' +
      '<div data-wo-for="plan" class="wo-view">' +
      '<div class="wo-plan-chart" data-wo-plan tabindex="0" role="img" aria-label="Your power, averaged over a minute, against the planned workout. ' + EFFORTS.length + ' hard efforts went above the plan’s 163 w ceiling.">' +
        '<svg class="wo-plan-svg" preserveAspectRatio="none" aria-hidden="true"></svg><div class="wo-plan-labels" aria-hidden="true"></div><div class="tooltip wo-plan-tip" hidden></div></div>' +
      '<ul class="wo-legend wo-legend-plan"><li><span class="wo-key wo-key-ride"></span>Your power (1 min average)</li><li><span class="wo-key wo-key-plan"></span>Planned</li><li><span class="wo-key wo-key-over"></span>Above the plan’s ceiling (163 w)</li></ul>' +
      '<details class="wo-plan-text"><summary>' + ICON('chevron-right', 'wo-acc-chev text-body-subtle') + 'Coach’s instructions</summary>' +
        '<p>This is a day after threshold, so keep it easy. Stay under 65% of FTP (about 163 w) and spin lightly at 90 rpm. The goal is to flush the legs for Thursday’s VO2 max.</p>' +
        '<ol><li><b>Warm up</b> 10m, ramp 45–60%</li><li><b>Endurance</b> 95m at 62%, 90 rpm</li><li><b>Cool down</b> 10m, ramp 55–45%</li></ol></details></div>' +
    '</section>';
  };
  var group = function (title, rows) {
    return '<section class="wo-group"><h3 class="wo-eyebrow">' + title + '</h3><dl>' + rows.map(function (r) {
      return '<div class="wo-row"><dt>' + r[0] + (r[3] ? ' ' + tip(r[0].toLowerCase(), r[3]) : '') + '</dt><dd><span class="wo-row-value' + (r[4] ? ' is-' + r[4] : '') + '">' + r[1] + '</span>' + (r[2] || '') + '</dd></div>';
    }).join('') + '</dl></section>';
  };
  var groups = function () {
    return '<div class="wo-groups">' +
      group('Effort', [
        ['Normalized power', '151 w', delta('down', '6 w'), 'The steady power that would have cost you the same effort.'],
        ['Intensity', '0.60', delta('down', '0.02'), 'Normalized power over FTP. A recovery ride sits under 0.65.'],
        ['Variability', '1.19', delta('up', 'Surgy', 'warn'), 'Normalized over average power. Under 1.05 is steady; this ride was full of surges.'],
        ['Work done', '896 kcal', delta('up', '54 kcal')],
        ['Work above FTP', '16 kcal', delta('up', '5 kcal', 'warn'), 'Work done above your threshold. On a recovery day it should be close to zero.'],
        ['W′bal low', '73%', delta('down', '9.5', 'warn'), 'The lowest your anaerobic reserve went. 100% means it was never touched.']
      ]) +
      group('Body response', [
        ['Decoupling', '+6.3%', delta('up', '6.2', 'warn'), 'How much your heart rate drifted against power from the first half to the second. Under 5% is good.', 'warn'],
        ['Efficiency', '1.03', delta('down', '0.08', 'warn'), 'Normalized power per heartbeat. Lower than usual: tired legs, heat or a surgy ride.', 'warn'],
        ['Efficiency (Z2)', '1.06', delta('down', '0.07', 'warn'), 'The same, in zone 2 only.', 'warn'],
        ['Polarization', '0.20', delta('up', '0.19'), 'How much of the ride was very easy or very hard rather than in between.'],
        ['Zone 2 time', '43m', delta('down', '11m'), 'Time in power zone 2.']
      ]) +
      group('Ride', [
        ['Distance', '51.3 km', delta('up', '6.8 km')],
        ['Elevation', '556 m'],
        ['Avg speed', '26.3 km/h'],
        ['Avg cadence', '81 rpm', delta(null, 'Plan 90 rpm', 'warn'), 'The plan asked for a light spin at 90 rpm.', 'warn'],
        ['Temperature', '16.0 °C'],
        ['FTP at time · LTHR at time', '250 w · 174 bpm']
      ]) +
    '</div>';
  };
  var efforts = function () {
    return '<section class="wo-section" aria-labelledby="wo-eff-h">' +
      '<div class="wo-section-head"><div><h3 class="wo-h3" id="wo-eff-h">Hard efforts <span class="wo-count">' + EFFORTS.length + '</span></h3><p class="wo-sub">Moments above 105% of FTP (263 w). A recovery ride would have none.</p></div></div>' +
      '<ul class="wo-efforts">' + EFFORTS.map(function (r) {
        var z = pzone(r[2]);
        return '<li class="wo-effort" tabindex="0" data-wo-effort="' + r[9] + ',' + r[1] + '"><span class="wo-effort-time">' + clock(r[9]) + '</span>' +
          '<span class="wo-zone-tag" style="--c:' + zcol(z) + '">Z' + (z + 1) + '</span>' +
          '<span class="wo-effort-main"><b>' + r[2] + ' w</b> for ' + dur(r[1]) + '</span>' +
          '<span class="wo-effort-sub">Max ' + r[4] + ' w · HR up to ' + r[6] + ' bpm</span></li>';
      }).join('') + '</ul>' +
      '<details class="wo-all"><summary>' + ICON('chevron-right', 'wo-acc-chev text-body-subtle') + 'Detected intervals</summary>' + intervals() + '</details>' +
    '</section>';
  };
  function intervals() {
    return '<div class="wo-table-wrap"><table class="wo-table"><thead><tr><th scope="col">Start</th><th scope="col">Interval</th><th scope="col">Time</th><th scope="col">Avg W</th><th scope="col">NP</th><th scope="col">Max W</th><th scope="col">Avg HR / Max HR</th><th scope="col">Cadence</th><th scope="col">TL</th></tr></thead><tbody>' +
      IV.map(function (r) {
        var d = function (v) { return v === null ? '—' : v; };
        return '<tr><td class="wo-td-start">' + clock(r[9]) + '</td><th scope="row"><span class="wo-dot" style="background:' + zcol(pzone(r[2])) + '"></span>' + r[0] + '</th><td>' + dur(r[1]) + '</td><td>' + r[2] + '</td><td>' + d(r[3]) + '</td><td>' + r[4] + '</td><td>' + r[5] + ' / ' + r[6] + '</td><td>' + r[7] + '</td><td>' + d(r[8]) + '</td></tr>';
      }).join('') + '</tbody></table></div>';
  }
  // Workout type: its own card at the top of the Summary. The type in its zone's colour, read from the time in zones
  // (the bar beside it, Endurance's zones Z1–Z2 stand out) and the plan's type. Detected, not chosen: no picker
  var POWER_TIME = [51, 36, 8, 3, 1, 1, 1], KIND_Z = [0, 1];
  var kindCard = function () {
    return '<section class="wo-kind" style="--wo-kind:' + zcol(1) + '" aria-labelledby="wo-kind-h">' +
      '<div class="wo-kind-main"><h3 class="wo-card-label" id="wo-kind-h">Workout type</h3><p class="wo-kind-type">Endurance</p></div>' +
      '<div class="wo-kind-zones"><div class="wo-kind-bar" role="img" aria-label="Time in power zones: ' + POWER_TIME.map(function (v, i) { return 'Z' + (i + 1) + ' ' + v + '%'; }).join(', ') + '">' +
        POWER_TIME.map(function (v, i) { return '<i' + (KIND_Z.indexOf(i) < 0 ? ' class="is-dim"' : '') + ' style="flex-grow:' + v + ';background:' + zcol(i) + '"></i>'; }).join('') + '</div>' +
        '<p class="wo-kind-note"><span><b>87%</b> in Z1–Z2</span><span class="wo-sep" aria-hidden="true">·</span><span>Planned as <b>Recovery</b></span></p></div>' +
    '</section>';
  };
  var summary = function () { return '<div class="wo-cards">' + kindCard() + hero() + coachCard() + feelCard() + '</div>' + planChart() + groups() + efforts(); };

  // ---------- Ride data: map and streams, linked ----------
  var STREAMS = [['power', 'Power', 'w', 'var(--color-chart-power)'], ['hr', 'Heart rate', 'bpm', 'var(--color-chart-heart-rate)'], ['cadence', 'Cadence', 'rpm', 'var(--color-chart-cadence)'],
    ['speed', 'Speed', 'km/h', 'var(--color-zone-blue)'], ['elevation', 'Elevation', 'm', 'var(--color-zone-emerald)'], ['wbal', 'W′bal', '%', 'var(--color-zone-amber)']];
  var ROUTE = [[559, 422], [549, 420], [532, 418], [524, 390], [516, 350], [514, 320], [509, 290], [502, 270], [494, 255], [492, 240], [482, 225], [464, 205], [449, 185], [439, 160], [429, 150], [414, 130], [399, 100], [379, 70], [369, 55], [376, 50], [424, 52], [439, 58], [444, 100], [442, 130], [439, 150], [446, 170], [464, 200], [484, 220], [494, 245], [504, 270], [522, 285], [539, 287], [546, 295], [544, 330], [549, 350], [544, 390], [549, 418], [559, 422]];
  var data = function () {
    var pts = ROUTE.map(function (p) { return p[0] + ',' + p[1]; }).join(' ');
    var place = function (x, y, t, big) { return '<text x="' + x + '" y="' + y + '" class="wo-map-place' + (big ? ' is-big' : '') + '" translate="no">' + t + '</text>'; };
    return '<div class="wo-data-top">' +
      '<div class="wo-map"><svg class="wo-map-svg" viewBox="300 26 340 420" preserveAspectRatio="xMidYMid meet" role="img" aria-label="Route: a loop from Porto north to Vila do Conde and back, 51 km">' +
        '<path class="wo-map-sea" d="M-300 -100H368L354 50L364 100L384 150L399 230L394 290L409 350L424 420L440 600H-300Z"/>' +
        '<path class="wo-map-road" d="M434 600L470 380L520 300L560 200L600 120L680 -100M560 420L700 400L1000 380M520 300L700 260L1000 240M470 380L600 300L760 330L1000 300M440 150L620 170L1000 120"/>' +
        place(300, 44, 'Vila do Conde') + place(556, 262, 'Maia', true) + place(572, 446, 'Porto', true) + place(404, 392, 'Matosinhos') + place(610, 75, 'Trofa') + place(620, 230, 'Alfena') +
        '<polyline class="wo-map-route-edge" points="' + pts + '"/><polyline class="wo-map-route" points="' + pts + '"/>' +
        '<circle class="wo-map-start" cx="559" cy="422" r="7"/><circle class="wo-map-dot" r="8" cx="559" cy="422" visibility="hidden"/></svg>' +
        '<p class="wo-map-note">Map drawing for the prototype</p></div>' +
      '<dl class="wo-data-stats">' + [['Moving time', '1:57:00'], ['Elapsed time', '1:59:07'], ['Distance', '51.3 km'], ['Elevation', '556 m'], ['Avg speed', '26.3 km/h'], ['Avg power', '127 w'], ['Avg HR', '148 bpm'], ['Avg cadence', '77 rpm']].map(function (s) {
        return '<div><dt>' + s[0] + '</dt><dd>' + s[1] + '</dd></div>';
      }).join('') + '</dl></div>' +
      '<div class="wo-stream-pick"><span class="wo-eyebrow" id="wo-pick-l">Streams</span><div class="wo-choices" role="group" aria-labelledby="wo-pick-l">' + STREAMS.map(function (s, i) {
        return '<button class="pill wo-stream-btn" type="button" aria-pressed="' + (i < 4) + '" data-wo-stream="' + s[0] + '" style="--c:' + s[3] + '"><i aria-hidden="true"></i>' + s[1] + '</button>';
      }).join('') + '</div><span class="wo-hint">Hover the charts to follow the ride on the map</span></div>' +
      '<div class="wo-streams" data-wo-plot>' + STREAMS.map(function (s, i) {
        return '<div class="wo-stream" data-wo-s="' + s[0] + '" style="--c:' + s[3] + '"' + (i < 4 ? '' : ' hidden') + '><span class="wo-stream-name">' + s[1] + '</span><span class="wo-stream-val" hidden></span>' +
          '<svg class="wo-stream-svg" viewBox="0 0 1000 100" preserveAspectRatio="none" aria-hidden="true"></svg><span class="wo-stream-max"></span><span class="wo-stream-min"></span></div>';
      }).join('') + '<div class="wo-time-axis" aria-hidden="true">' + [0, 1800, 3600, 5400].map(function (t) { return '<span style="left:' + (t / TOTAL * 100) + '%">' + (t ? dur(t) : '0') + '</span>'; }).join('') + '</div><span class="wo-cursor" hidden></span></div>';
  };
  function area(series, h, min, max) {
    var d = '', n = series.length;
    for (var i = 0; i < n; i++) {
      var x = i / (n - 1) * 1000, y = h - (Math.min(max, Math.max(min, series[i])) - min) / (max - min) * h;
      d += (i ? 'L' : 'M') + x.toFixed(1) + ' ' + y.toFixed(1);
    }
    return '<path class="wo-area" d="' + d + 'L1000 ' + h + 'L0 ' + h + 'Z"/><path class="wo-line" d="' + d + '" vector-effect="non-scaling-stroke"/>';
  }

  // ---------- Zones & power ----------
  var zoneBar = function (title, floors, unit, rows, tipText) {
    return '<section class="wo-zone"><div class="wo-zone-head"><h3 class="wo-h4">' + title + '</h3>' + tip(title.toLowerCase(), tipText) + '</div>' +
      '<ul class="wo-zone-rows">' + rows.map(function (z, i) {
        var range = i === floors.length - 1 ? floors[i] + '+' : floors[i] + '–' + (floors[i + 1] - 1);
        return '<li><span class="wo-zone-name"><b>Z' + (i + 1) + '</b> ' + range + ' ' + unit + '</span><span class="wo-zone-track"><i style="width:' + Math.max(1, z[1] / 51 * 100) + '%;background:' + zcol(i) + '"></i></span><span class="wo-zone-time">' + z[0] + '</span><span class="wo-zone-pct">' + z[1] + '%</span></li>';
      }).join('') + '</ul></section>';
  };
  var curve = function (id, title, unit, tipText) {
    return '<section class="wo-curve-card" data-wo-curve="' + id + '"><div class="wo-zone-head"><h3 class="wo-h4">' + title + '</h3>' + tip(title.toLowerCase(), tipText) + '</div>' +
      '<div class="wo-curve" tabindex="0" role="img" aria-label="' + title + ' of this ride against your best"><span class="wo-axis-unit">' + unit + '</span><svg class="wo-curve-svg" preserveAspectRatio="none" aria-hidden="true"></svg><div class="wo-curve-labels" aria-hidden="true"></div><div class="tooltip wo-curve-tip" hidden></div></div>' +
      '<ul class="wo-legend"><li><span class="wo-key" style="background:' + (id === 'power' ? 'var(--color-chart-power)' : 'var(--color-chart-heart-rate)') + '"></span>This ride</li><li><span class="wo-key wo-key-best"></span>Your best <span data-wo-range-name>(90 days)</span></li></ul></section>';
  };
  var zones = function () {
    return '<div class="wo-zones-head"><p class="wo-sub">Compare with your best over</p><div class="wo-range" role="group" aria-label="Compare with your best over">' + RANGES.map(function (r, i) {
        return '<button class="tab" type="button" data-wo-range="' + r[0] + '" aria-pressed="' + (i === 0) + '">' + r[1] + '</button>';
      }).join('') + '</div></div>' +
      '<div class="wo-zone-grid">' +
        zoneBar('Power zones', PZ, 'w', [['1h01m', 51], ['43m', 36], ['10m', 8], ['3m', 3], ['55s', 1], ['49s', 1], ['47s', 1]], 'Time in power zones') +
        zoneBar('Heart rate zones', HZ, 'bpm', [['39m', 33], ['43m', 36], ['22m', 19], ['11m', 9], ['3m', 3]], 'Time in heart rate zones') +
      '</div>' +
      curve('power', 'Power curve', 'w', 'Your best power for every duration in this ride (solid line) against your best in the period (dashed).') +
      '<section class="wo-best"><div class="wo-zone-head"><h3 class="wo-h4" data-wo-best-title>Best power (last 90 days)</h3>' + tip('best power', 'This ride against your best in the period, for the durations Coach tracks.') + '</div><div data-wo-best></div></section>' +
      curve('hr', 'Heart rate curve', 'bpm', 'Your highest heart rate held for every duration (solid) against your best in the period (dashed).');
  };
  var bestTable = function (range) {
    return '<table class="wo-table wo-table-best"><thead><tr><th scope="col">Duration</th><th scope="col">This ride</th><th scope="col">' + BEST_NAME[range] + '</th><th scope="col"><span class="sr-only">Share of your best</span></th></tr></thead><tbody>' +
      BEST_ROWS.map(function (b) {
        var i = CD.indexOf(b[0]), v = PC.ride[i], best = PC[range][i], pct = v ? Math.round(v / best * 100) : 0;
        return '<tr><th scope="row">' + b[1] + '</th><td>' + (v ? v + ' w' : '—') + '</td><td>' + best + ' w</td><td class="wo-td-bar"><span class="wo-bar"><i style="width:' + pct + '%"></i></span><span class="wo-bar-pct">' + (v ? pct + '%' : '') + '</span></td></tr>';
      }).join('') + '</tbody></table>';
  };

  // ---------- Similar ----------
  var similar = function () {
    var list = [['This ride', '2 Dec 2026', 7020, 71, 151, 147, '+6.3%', true], ['Volta de bicicleta vespertina', '18 Sep 2026', 8760, 92, 158, 141, '+3.1%'],
      ['Volta de bicicleta vespertina', '24 Jul 2026', 5400, 48, 139, 138, '+2.4%'], ['Volta de bicicleta vespertina', '17 Aug 2026', 4980, 69, 162, 144, '+4.0%'], ['Volta de bicicleta vespertina', '23 Sep 2026', 5400, 51, 142, 139, '+1.8%']];
    return '<div><h3 class="wo-h3">Similar rides</h3><p class="wo-sub">Endurance rides of a similar length and route in the last 6 months.</p></div>' +
      '<div class="wo-table-wrap"><table class="wo-table wo-table-similar"><thead><tr><th scope="col">Ride</th><th scope="col">Duration</th><th scope="col">TL</th><th scope="col">NP</th><th scope="col">Avg HR</th><th scope="col">Decoupling</th><th scope="col"><span class="sr-only">Shape</span></th></tr></thead><tbody>' +
      list.map(function (w, i) {
        seed = 900 + i * 77; var ivs = [];
        if (w[7]) ivs = IV; else for (var t = 0; t < w[2];) { var long = ivs.length % 2 === 0, d = long ? between(300, 1500) : between(5, 40), p = long ? between(70, 175) : between(170, 420); ivs.push([0, d, p]); t += d; }
        return '<tr' + (w[7] ? ' class="is-current"' : '') + '><th scope="row"><b>' + w[0] + '</b><span>' + w[1] + '</span></th><td>' + dur(w[2]) + '</td><td>' + w[3] + '</td><td>' + w[4] + ' w</td><td>' + w[5] + ' bpm</td><td' + (parseFloat(w[6]) >= 5 ? ' class="is-warn"' : '') + '>' + w[6] + '</td><td class="wo-td-shape">' + profile(ivs) + '</td></tr>';
      }).join('') + '</tbody></table></div>' +
      '<p class="wo-callout">' + ICON('coach', 'text-accent-ink') + '<span>Against these rides, today had the highest heart rate drift and the most time above FTP. Your recovery rides go better when you keep them under 160 w.</span></p>';
  };
  function profile(ivs) {
    var total = ivs.reduce(function (s, r) { return s + r[1]; }, 0), x = 0, h = 24;
    return '<svg class="wo-shape" viewBox="0 0 1000 ' + h + '" preserveAspectRatio="none" aria-hidden="true">' + ivs.map(function (r) {
      var w = r[1] / total * 1000, bh = Math.max(3, Math.min(1, r[2] / 420) * h);
      var out = '<rect x="' + x.toFixed(1) + '" y="' + (h - bh).toFixed(1) + '" width="' + Math.max(2, w - 1).toFixed(1) + '" height="' + bh.toFixed(1) + '" style="fill:' + zcol(pzone(r[2])) + '"/>';
      x += w; return out;
    }).join('') + '</svg>';
  }

  // ---------- Dialogs ----------
  var d = document.createElement('dialog');
  d.className = 'modal wo-modal';
  d.id = 'workout-modal';
  d.setAttribute('aria-labelledby', 'wo-title');
  var PANELS = { summary: summary, data: data, zones: zones, similar: similar };
  // Loading: the loader (Design System > Loading) in the middle of the window; then the ride fades in. Close stays usable meanwhile
  var LOADER = '<div class="wo-loading" role="status" aria-label="Loading your ride">' + window.CD_LOADER('loader') + '</div>';
  d.innerHTML = actions() + header() + '<div class="wo-body">' + TABS.map(function (t, i) {
    return '<section class="wo-panel wo-panel-' + t[0] + '" role="tabpanel" id="wo-p-' + t[0] + '" aria-labelledby="wo-t-' + t[0] + '" tabindex="0"' + (i ? ' hidden' : '') + '>' + PANELS[t[0]]() + '</section>';
  }).join('') + '</div>' + LOADER;
  document.body.appendChild(d);

  var confirmD = document.createElement('dialog');
  confirmD.className = 'modal coach-confirm wo-confirm';
  confirmD.id = 'workout-delete-modal';
  confirmD.setAttribute('aria-labelledby', 'wo-del-title');
  confirmD.innerHTML = '<div class="modal-header"><h2 class="heading-l" id="wo-del-title">Delete workout?</h2><button class="icon-btn modal-close ml-auto" type="button" data-close aria-label="Close">' + ICON('close', 'text-body-subtle') + '</button></div>' +
    '<div class="hdivider" role="presentation"></div><p class="font-text-default text-body-muted">“<span class="text-body">Volta de bicicleta vespertina</span>” will be removed from your calendar and from what Coach knows about your training. It stays on Strava. <span>This cannot be undone.</span></p>' +
    '<div class="flex justify-end gap-2"><button class="btn btn-lg btn-ghost" type="button" data-close>Cancel</button><button class="btn btn-lg btn-delete" type="button" data-coach-del-confirm data-wo-del-confirm>Delete</button></div>';
  document.body.appendChild(confirmD);

  // More, on phones and tablets: a bottom sheet over the ride window (the DS sheet: title, rows, Delete in red), rising
  // and stacking like the Coach's note
  var moreSheet = document.createElement('dialog');
  moreSheet.className = 'sheet wo-more-sheet';
  moreSheet.id = 'workout-more-sheet';
  moreSheet.setAttribute('aria-labelledby', 'wo-more-sheet-title');
  moreSheet.innerHTML = '<h2 class="sheet-title" id="wo-more-sheet-title">Volta de bicicleta vespertina</h2><div class="sheet-list">' +
    '<a class="sheet-item" href="https://www.strava.com" target="_blank" rel="noopener" data-wo-sheet="strava">View on Strava</a>' +
    '<button class="sheet-item" type="button" data-wo-sheet="rename">Rename</button>' +
    '<button class="sheet-item sheet-item-danger" type="button" data-wo-sheet="delete">Delete workout</button></div>';
  document.body.appendChild(moreSheet);

  // Coach's note, second level: the full note and the conversation about this ride, on top of the ride window
  // Built from the Coach chat's own pieces (coach.js / prototype.css "Coach (chat)"): Coach's answer as plain text in the
  // chat type with a stats card and a list, copy / good / bad under it, follow-up pills, the rider's bubble and the composer
  var SUGGEST = [
    ['The terrain forced it', '<p>That makes sense: most of the spikes line up with the <strong>short climbs around Maia</strong>.</p><ul><li>Shift down early and let the speed drop on the ramps.</li><li>On a recovery day it’s fine to crawl up them.</li></ul><p>For tomorrow’s VO2 max, have a light dinner and get to bed early.</p>'],
    ['My legs felt good', '<p>Good sign that the legs are coming round, but <strong>save it for tomorrow</strong>: the 5×4 is where that freshness pays off.</p><p>On easy days, if you feel great, the job is to stay bored.</p>'],
    ['Should I move tomorrow’s VO2 max?', '<p><strong>No need to move it.</strong> Heart rate was high, but the load was right on plan.</p><ul><li>Sleep well and keep breakfast light.</li><li>Warm up for 15 min before the first rep.</li><li>If your resting heart rate is 5 bpm above usual in the morning, tell me and I’ll swap it for threshold.</li></ul>']
  ];
  var CHAT_STATS = [['Duration', '1h57m', 'Plan 1h55m', 'good'], ['Load', '71', 'Plan 70', 'good'], ['Cadence', '81 rpm', 'Plan 90'], ['Max HR', '190 bpm', '+6 vs usual']];
  var NOTE_CHAT = '<p>You nailed the volume, but it wasn’t the <strong>easy spin</strong> the day called for.</p>' +
    '<div class="card coach-stats" data-cols="4" style="--cols:4">' + CHAT_STATS.map(function (x) {
      return '<div class="coach-stat"><span class="font-label text-body-muted">' + x[0] + '</span><span class="font-title-4-mobile lg:font-title-4">' + x[1] + '</span>' +
        '<span class="font-caption-default-semibold ' + (x[3] === 'good' ? 'text-good' : 'text-body-subtle') + '">' + x[2] + '</span></div>';
    }).join('') + '</div>' +
    '<ul><li>Cadence settled at 81 rpm instead of a smooth 90.</li>' +
      '<li>The effort was surgy: over an hour easy, but several punches over 300 w spiked your heart rate to 190 bpm.</li>' +
      '<li>With the weekend’s fatigue, heart rate crept up 6.3% across the second half.</li></ul>' +
    '<p>With <button class="wo-chip" type="button">VO2 max 5×4</button> on the calendar tomorrow, keeping today <strong>flat and disciplined</strong> would have left your legs fresher for the reps that count.</p>' +
    '<p>Were those spikes forced by the terrain, or were the legs just itching to push?</p>';
  // Send times as in the chat: under the rider's bubble, beside Copy / Good / Bad. The note came in after the upload
  var timeHTML = function (at) {
    var t = at.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
    return '<time class="coach-time" datetime="' + at.toISOString() + '" aria-label="Sent at ' + t + '">' + t + '</time>';
  };
  var NOTE_AT = new Date(2026, 11, 2, 16, 41);
  var tools = function (at) {
    return '<div class="coach-tools">' +
      '<button class="coach-tool" type="button" data-wo-tool="copy" aria-label="Copy">' + ICON('copy') + '</button>' +
      '<button class="coach-tool" type="button" data-wo-tool="good" aria-label="Good answer" aria-pressed="false">' + ICON('thumb-up') + '</button>' +
      '<button class="coach-tool" type="button" data-wo-tool="bad" aria-label="Bad answer" aria-pressed="false">' + ICON('thumb-down') + '</button>' + timeHTML(at) + '</div>';
  };
  // The conversation about this ride is also a chat in Coach (coach.js lists it first, "Coach’s note: …"): the modal and
  // the chat page share these messages, kept for the tab in sessionStorage so they follow the rider between pages
  var LABELS = SUGGEST.map(function (x) { return x[0]; }), KEY = 'cd-ride-chat-2-dec';
  var low = function (t) { return String(t).trim().toLowerCase(); };
  var RIDE = window.CD_RIDE_CHAT = {
    id: 'ride-2-dec', title: 'Coach’s note: Volta de bicicleta vespertina',
    name: 'Volta de bicicleta vespertina', meta: 'Wed, 2 Dec · 51.3 km · 1h57m · 127 w',
    msgs: [{ role: 'coach', msg: { html: NOTE_CHAT, suggest: LABELS.slice() }, at: NOTE_AT }],
    // Coach's answer to a question about this ride: a suggestion's own answer (the first one for anything typed), then
    // the suggestions not asked yet
    answer: function (q) {
      var i = LABELS.map(low).indexOf(low(q));
      var asked = RIDE.msgs.filter(function (m) { return m.role === 'user'; }).map(function (m) { return low(m.text); }).concat(low(q));
      return { html: SUGGEST[i >= 0 ? i : 0][1], suggest: LABELS.filter(function (l) { return asked.indexOf(low(l)) < 0; }) };
    },
    save: function () { try { sessionStorage.setItem(KEY, JSON.stringify(RIDE.msgs.slice(1))); } catch (e) {} },
    reset: function () { RIDE.msgs.length = 1; RIDE.save(); },
    open: function (opener) { window.cdOpenDialog(d, opener); } // the ride window, from the chat
  };
  try { (JSON.parse(sessionStorage.getItem(KEY)) || []).forEach(function (m) { m.at = new Date(m.at); RIDE.msgs.push(m); }); } catch (e) {}
  var CHAT_HREF = window.__cdRouter ? '#coach/' + RIDE.id : 'coach.html#' + RIDE.id;
  var pills = function () {
    var last = RIDE.msgs[RIDE.msgs.length - 1], list = last.role === 'coach' && last.msg.suggest || [];
    return list.length ? '<div class="coach-suggest">' + list.map(function (q) { return '<button class="pill coach-pill" type="button" data-wo-ask="' + q.replace(/"/g, '&quot;') + '">' + q + '</button>'; }).join('') + '</div>' : '';
  };
  var userTurn = function (text, at) {
    var p = document.createElement('p'); p.textContent = text;
    return '<div class="coach-user-turn"><div class="coach-user">' + p.outerHTML + '</div>' + timeHTML(at) + '</div>';
  };
  var coachTurn = function (m, note) {
    return '<article class="coach-turn' + (note ? ' wo-note-turn' : '') + '"><div class="coach-body"><div class="coach-msg">' + (m.msg.html || '') + '</div>' + tools(m.at) + '</div></article>';
  };
  var chatD = document.createElement('dialog');
  chatD.className = 'modal wo-chat-modal';
  chatD.id = 'workout-coach-modal';
  chatD.setAttribute('aria-labelledby', 'wo-chat-title');
  chatD.innerHTML = '<header class="wo-coach-head wo-chat-head">' + COACH_MARK +
      '<div class="wo-chat-titles"><h2 class="wo-h4" id="wo-chat-title">Coach’s note</h2><p class="wo-sub">Volta de bicicleta vespertina · Wed, 2 Dec</p></div>' +
      '<span class="wo-score" aria-label="Coach rates this ride 6.5 out of 10"><b>6.5</b>/10</span>' +
      '<a class="btn btn-md btn-secondary wo-chat-open" href="' + CHAT_HREF + '" data-wo-chat-open aria-label="Open in chat" title="Continue this conversation in Coach">' + ICON('expand') + '<span>Open in chat</span></a>' +
      '<button class="icon-btn modal-close" type="button" data-close aria-label="Close">' + ICON('close', 'text-body-subtle') + '</button></header>' +
    '<div class="wo-chat-body coach-thread" data-wo-chat-scroll aria-live="polite"></div>' +
    '<form class="coach-dock wo-chat-dock" data-wo-composer><div class="coach-dock-row"><div class="coach-box">' +
      '<textarea rows="1" placeholder="Ask Coach about this ride" aria-label="Message Coach" id="wo-msg"></textarea>' +
      '<button class="coach-send" type="submit" aria-label="Send" disabled>' + ICON('arrow-up') + '</button></div></div></form>';
  document.body.appendChild(chatD);

  // ---------- Behaviour ----------
  var $ = function (s) { return d.querySelector(s); }, $$ = function (s) { return [].slice.call(d.querySelectorAll(s)); };
  var tabs = $$('[role="tab"]');
  function select(name, focus) {
    tabs.forEach(function (t) {
      var on = t.id === 'wo-t-' + name;
      t.setAttribute('aria-selected', String(on)); t.tabIndex = on ? 0 : -1;
      if (on && focus) t.focus();
    });
    $$('[role="tabpanel"]').forEach(function (p) { p.hidden = p.id !== 'wo-p-' + name; });
    d.scrollTop = Math.min(d.scrollTop, collapseBy); // a collapsed header stays collapsed when switching tabs
    drawVisible();
  }
  $('.wo-tabs').addEventListener('click', function (e) { var t = e.target.closest('[role="tab"]'); if (t) select(t.id.slice(5)); });
  $('.wo-tabs').addEventListener('keydown', function (e) {
    var i = tabs.indexOf(document.activeElement); if (i < 0) return;
    var j = e.key === 'ArrowRight' ? i + 1 : e.key === 'ArrowLeft' ? i - 1 : e.key === 'Home' ? 0 : e.key === 'End' ? tabs.length - 1 : null;
    if (j === null) return;
    e.preventDefault(); select(tabs[(j + tabs.length) % tabs.length].id.slice(5), true);
  });
  // Header: opens as a map banner; scrolling folds it into a slim bar (title and tabs stay). Scroll-linked, transforms only
  var hero = $('.wo-hero'), heroText = $('.wo-head-text'), heroTitle = $('#wo-title'), heroActs = $('.wo-head-actions'), collapseBy = 0;
  function onHeadScroll() {
    var p = collapseBy ? Math.min(1, Math.max(0, d.scrollTop / collapseBy)) : 0;
    d.style.setProperty('--wo-p', p.toFixed(3));
    d.classList.toggle('is-collapsed', p > 0.5);
  }
  function measureHead() {
    var H = hero.offsetHeight, band = parseFloat(getComputedStyle(d).getPropertyValue('--wo-band')) || 64;
    if (!H) return;
    collapseBy = H - band;
    var tTop = heroText.offsetTop + heroTitle.offsetTop, tH = heroTitle.offsetHeight, tW = heroTitle.offsetWidth || 1;
    var dx = 44, fs = parseFloat(getComputedStyle(heroTitle).fontSize) || 28;
    var actsW = heroActs.lastElementChild.offsetLeft + heroActs.lastElementChild.offsetWidth - heroActs.firstElementChild.offsetLeft; // the two buttons
    var avail = hero.offsetWidth - 2 * heroText.offsetLeft - dx - actsW - 16;
    d.style.setProperty('--wo-tdx', dx + 'px');
    d.style.setProperty('--wo-tdy', ((H - band / 2) - (tTop + tH / 2)) + 'px');
    d.style.setProperty('--wo-ts', Math.min(18 / fs, avail / tW).toFixed(3));
    onHeadScroll();
  }
  d.addEventListener('scroll', onHeadScroll, { passive: true });
  window.addEventListener('resize', measureHead);
  var loadTimer = 0;
  d.cdOnOpen = function () {
    clearTimeout(loadTimer);
    d.classList.remove('is-revealed'); d.classList.add('is-loading');
    d.scrollTop = 0; select('summary'); measureHead(); requestAnimationFrame(function () { measureHead(); placeTips(); });
    // Prototype: the ride "arrives" after a moment, then fades in
    loadTimer = setTimeout(function () { d.classList.remove('is-loading'); d.classList.add('is-revealed'); measureHead(); drawVisible(); }, 1300);
  };
  d.addEventListener('close', function () { clearTimeout(loadTimer); d.classList.remove('is-loading', 'is-revealed'); });

  // More menu: Strava, Rename, Delete (asks first)
  var moreBtn = $('[data-wo-more]'), menu = $('#wo-more-menu');
  // It opens and closes like the app's other dropdowns (av-menu-in / av-menu-out, prototype.css)
  var menuTimer = 0, reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  var menuOpen = function () { return !menu.hidden && !menu.classList.contains('is-closing'); };
  var setMenu = function (open) {
    moreBtn.setAttribute('aria-expanded', String(open));
    clearTimeout(menuTimer); menu.classList.remove('is-closing');
    if (open) { menu.hidden = false; menu.querySelector('[role="menuitem"]').focus(); return; }
    if (menu.hidden) return;
    if (reduce.matches) { menu.hidden = true; return; }
    menu.classList.add('is-closing');
    menuTimer = setTimeout(function () { menu.hidden = true; menu.classList.remove('is-closing'); }, 120);
  };
  var sheetMode = window.matchMedia('(max-width: 1023px)'), sheetAction = null;
  moreBtn.addEventListener('click', function () {
    if (sheetMode.matches) { sheetAction = null; window.cdOpenDialog(moreSheet, moreBtn); d.classList.add('is-stacked'); return; }
    setMenu(!menuOpen());
  });
  // A row closes the sheet; Rename and Delete act once it has gone (the ride window is inert while it is open)
  moreSheet.addEventListener('click', function (e) {
    var row = e.target.closest('[data-wo-sheet]'); if (!row) return;
    sheetAction = row.dataset.woSheet;
    window.cdCloseDialog(moreSheet);
  });
  moreSheet.addEventListener('close', function () {
    var a = sheetAction; sheetAction = null;
    if (a === 'rename') rename();
    else if (a === 'delete') window.cdOpenDialog(confirmD, moreBtn);
    else if (d.open) moreBtn.focus({ preventScroll: true });
  });
  new MutationObserver(function () { if (!moreSheet.open || moreSheet.classList.contains('is-closing')) d.classList.remove('is-stacked'); })
    .observe(moreSheet, { attributes: true, attributeFilter: ['class', 'open'] });
  d.addEventListener('click', function (e) { if (menuOpen() && !e.target.closest('.wo-more')) setMenu(false); });
  menu.addEventListener('keydown', function (e) {
    var items = [].slice.call(menu.querySelectorAll('[role="menuitem"]')), i = items.indexOf(document.activeElement);
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); items[(i + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length].focus(); }
  });
  // Esc with the More menu open closes only the menu (keydown: Chrome may not let a script cancel the dialog's own close)
  d.addEventListener('keydown', function (e) { if (e.key === 'Escape' && menuOpen()) { e.preventDefault(); setMenu(false); moreBtn.focus(); } });
  d.addEventListener('cancel', function (e) { if (menuOpen()) { e.preventDefault(); setMenu(false); moreBtn.focus(); } });
  // Info tooltips open below their icon, from its left edge; near the window's right edge they open leftwards instead
  d.addEventListener('pointerover', placeTip); d.addEventListener('focusin', placeTip);
  function placeTip(e) { var t = e.target.closest && e.target.closest('.info-tip'); if (t) placeOne(t); }
  function placeOne(t) {
    var b = t.querySelector('.info-tip-bubble'); t.classList.remove('is-end');
    if (b.offsetWidth && b.getBoundingClientRect().right > d.getBoundingClientRect().right - 16) t.classList.add('is-end');
  }
  // Placed up front too (on open, tab change, resize): a hidden bubble past the edge would widen the window
  var placeTips = function () { $$('.info-tip').forEach(placeOne); if (d.scrollLeft) d.scrollLeft = 0; };
  menu.addEventListener('click', function (e) {
    var item = e.target.closest('[role="menuitem"]'); if (!item) return;
    setMenu(false);
    if (item.hasAttribute('data-wo-delete')) window.cdOpenDialog(confirmD, moreBtn);
    if (item.hasAttribute('data-wo-rename')) rename();
  });
  function rename() {
    var t = $('#wo-title'); t.contentEditable = 'true'; t.focus();
    var r = document.createRange(); r.selectNodeContents(t); var s = getSelection(); s.removeAllRanges(); s.addRange(r);
  }
  $('#wo-title').addEventListener('keydown', function (e) { if (this.isContentEditable && (e.key === 'Enter' || e.key === 'Escape')) { e.preventDefault(); e.stopPropagation(); this.blur(); } });
  $('#wo-title').addEventListener('blur', function () { this.contentEditable = 'false'; if (!this.textContent.trim()) this.textContent = 'Volta de bicicleta vespertina'; measureHead(); });
  confirmD.querySelector('[data-wo-del-confirm]').addEventListener('click', function () { window.cdCloseDialog(confirmD); window.cdCloseDialog(d); });

  // How did it feel? Each tap saves at once; the status says what was kept
  var feel = $('[data-wo-feel]'), status = feel.querySelector('.wo-feel-status');
  var showStatus = function () {
    var f = feel.querySelector('[data-wo-feel-opt][aria-checked="true"]'), r = feel.querySelector('[data-wo-rpe-opt][aria-checked="true"]'), c = $('#wo-comment').value.trim();
    status.innerHTML = f ? ICON('check') + '<span>Saved: ' + f.dataset.woFeelOpt.toLowerCase() + (r ? ', effort ' + r.dataset.woRpeOpt + '/10' : '') + (c ? ', with a note' : '') + '</span>' : '';
  };
  feel.addEventListener('click', function (e) {
    var b = e.target.closest('[role="radio"]');
    if (b) {
      [].forEach.call(b.parentNode.children, function (c) { c.setAttribute('aria-checked', String(c === b)); c.tabIndex = c === b ? 0 : -1; });
      feel.querySelector('.wo-feel-extra').hidden = false;
      showStatus();
      return;
    }
    var n = e.target.closest('[data-wo-comment]');
    if (n) { n.hidden = true; feel.querySelector('[data-wo-note]').hidden = false; $('#wo-comment').focus(); }
  });
  // Arrow keys move within a group of faces or numbers, like radio buttons
  feel.addEventListener('keydown', function (e) {
    var b = e.target.closest('[role="radio"]'); if (!b || (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft')) return;
    e.preventDefault();
    var next = e.key === 'ArrowRight' ? b.nextElementSibling : b.previousElementSibling;
    if (next) { next.focus(); next.click(); }
  });
  feel.querySelector('[data-wo-note]').addEventListener('submit', function (e) {
    e.preventDefault(); this.hidden = true;
    var n = feel.querySelector('[data-wo-comment]'); n.hidden = false; n.textContent = $('#wo-comment').value.trim() ? 'Edit note' : 'Add a note';
    showStatus();
  });

  // Coach's note opens a second modal on top: the ride window steps back (is-stacked) while the note rises over it
  var $c = function (sel) { return chatD.querySelector(sel); };
  var openChat = function (opener) {
    window.cdOpenDialog(chatD, opener);
    d.classList.add('is-stacked');
  };
  // Opening shows the whole conversation: the note from the top, or the latest messages once the rider has replied
  chatD.cdOnOpen = function () {
    thread.innerHTML = RIDE.msgs.map(function (m, i) { return m.role === 'user' ? userTurn(m.text, m.at) : coachTurn(m, !i); }).join('') + pills();
    thread.scrollTop = RIDE.msgs.length > 1 ? thread.scrollHeight : 0;
  };
  // The ride window comes forward as soon as the note starts to close, not after
  new MutationObserver(function () { if (!chatD.open || chatD.classList.contains('is-closing')) d.classList.remove('is-stacked'); })
    .observe(chatD, { attributes: true, attributeFilter: ['class', 'open'] });
  // On the chat page itself, closing the note shows what was said in it
  var onChatPage = function () { return window.__cdRouter ? location.hash === CHAT_HREF : /coach\.html$/.test(location.pathname) && location.hash === '#' + RIDE.id; };
  chatD.addEventListener('close', function () {
    if (d.open && chatD.cdOpener) chatD.cdOpener.focus({ preventScroll: true });
    if (onChatPage() && window.__coachRender) window.__coachRender();
  });
  $('[data-wo-coach-open]').addEventListener('click', function () { openChat(this); });
  // The conversation: the rider's bubble, Coach's dots, then the answer written out (cdPen, as in the chat).
  // typing: its timer, then its writer, while there is an answer on the way
  var typing = null, pending = null;
  var thread = $c('[data-wo-chat-scroll]'), chatInput = $c('#wo-msg'), chatSend = $c('.coach-send');
  var flow = cdPen.follow(thread, 80);
  thread.addEventListener('scroll', flow.scrolled, { passive: true });
  // The composer floats over the end of the conversation, as in the chat: the messages pass under its gradient, and the
  // thread keeps room for it (its height grows with the field)
  var dock = $c('[data-wo-composer]');
  if (window.ResizeObserver) new ResizeObserver(function () { chatD.style.setProperty('--wo-dock-h', dock.offsetHeight + 'px'); }).observe(dock);
  var send = function (text) {
    if (typing) return;
    var old = thread.querySelector('.coach-suggest'); if (old) old.remove();
    var at = new Date();
    pending = RIDE.answer(text);
    RIDE.msgs.push({ role: 'user', text: text, at: at }); RIDE.save();
    thread.insertAdjacentHTML('beforeend', userTurn(text, at));
    thread.insertAdjacentHTML('beforeend', '<article class="coach-turn"><div class="coach-body"><div class="coach-msg"><span class="coach-thinking"><i></i><i></i><i></i><span>Looking at your ride</span></span></div></div></article>');
    var turn = thread.lastElementChild, body = turn.querySelector('.coach-msg');
    flow.start(); flow.go(); chatSend.disabled = true;
    var wait = function (ms, then) { var id = setTimeout(then, ms); typing = { stop: function () { clearTimeout(id); } }; };
    wait(750, function () { body.firstChild.classList.add('is-leaving'); wait(150, function () { // the dots fade out, then the words come
      body.innerHTML = pending.html;
      if (window.cdI18n) { cdI18n.translate(body); body.setAttribute('data-i18n-wait', ''); } // Portuguese before it is written out
      thread.setAttribute('aria-busy', 'true'); // a screen reader waits for the whole answer
      typing = cdPen.write(body, { moved: flow.go, done: function () {
        typing = null;
        thread.removeAttribute('aria-busy');
        body.removeAttribute('data-i18n-wait');
        var at = new Date();
        RIDE.msgs.push({ role: 'coach', msg: pending, at: at }); pending = null; RIDE.save();
        body.insertAdjacentHTML('afterend', tools(at));
        turn.insertAdjacentHTML('afterend', pills());
        cdPen.rise(body.nextElementSibling); if (turn.nextElementSibling) cdPen.rise(turn.nextElementSibling, 80);
        chatSend.disabled = !chatInput.value.trim();
        flow.go();
      } });
    }); });
  };
  var autosize = function () { chatInput.style.height = 'auto'; chatInput.style.height = Math.min(chatInput.scrollHeight, 168) + 'px'; chatSend.disabled = !!typing || !chatInput.value.trim(); };
  chatInput.addEventListener('input', autosize);
  chatInput.addEventListener('keydown', function (e) { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); $c('[data-wo-composer]').requestSubmit(); } });
  $c('[data-wo-composer]').addEventListener('submit', function (e) {
    e.preventDefault();
    var text = chatInput.value.trim(); if (!text || typing) return;
    chatInput.value = ''; autosize(); send(text);
  });
  // Open in chat: the same conversation on the Coach page (an answer still being typed is kept whole), with the ride one
  // click away there. The note and the ride window close on the way
  $c('[data-wo-chat-open]').addEventListener('click', function (e) {
    e.preventDefault();
    if (pending) { if (typing) typing.stop(); typing = null; thread.removeAttribute('aria-busy'); RIDE.msgs.push({ role: 'coach', msg: pending, at: new Date() }); pending = null; RIDE.save(); }
    var here = onChatPage();
    window.cdCloseDialog(chatD); window.cdCloseDialog(d);
    if (here) return; // closing the note renders the chat
    if (window.__cdRouter) location.hash = CHAT_HREF; else location.href = CHAT_HREF;
  });
  chatD.addEventListener('click', function (e) {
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

  // Plan vs ride: 1 min power over the planned steps, amber above the plan's ceiling; hover reads both
  var planBox = $('[data-wo-plan]');
  function drawPlan() {
    var W = planBox.clientWidth, H = planBox.clientHeight; if (!W) return;
    var L = 36, R = 4, T = 8, B = 22, pw = W - L - R, ph = H - T - B, max = 350;
    var X = function (s) { return L + s / TOTAL * pw; }, Y = function (v) { return T + (1 - Math.min(max, v) / max) * ph; };
    var line = ''; P60.forEach(function (v, i) { line += (i ? 'L' : 'M') + X(i * STEP).toFixed(1) + ' ' + Y(v).toFixed(1); });
    var areaD = line + 'L' + X(TOTAL) + ' ' + (T + ph) + 'L' + L + ' ' + (T + ph) + 'Z';
    var plan = PLAN.map(function (p) { return 'M' + X(p[0]).toFixed(1) + ' ' + (T + ph) + 'L' + X(p[0]).toFixed(1) + ' ' + Y(p[2] / 100 * FTP).toFixed(1) + 'L' + X(p[1]).toFixed(1) + ' ' + Y(p[3] / 100 * FTP).toFixed(1) + 'L' + X(p[1]).toFixed(1) + ' ' + (T + ph) + 'Z'; }).join('');
    var cy = Y(CEIL), grid = '', lab = '';
    [0, 100, 200, 300].forEach(function (v) { grid += '<line class="pc-grid" x1="' + L + '" x2="' + (W - R) + '" y1="' + Y(v) + '" y2="' + Y(v) + '"/>'; lab += '<span class="pc-ylabel" style="left:0;top:' + (Y(v) - 8) + 'px">' + v + '</span>'; });
    [0, 1800, 3600, 5400].forEach(function (t) { lab += '<span class="pc-xlabel" style="left:' + X(t) + 'px;top:' + (H - 16) + 'px">' + (t ? dur(t) : '0') + '</span>'; });
    var svg = planBox.querySelector('svg');
    svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
    svg.innerHTML = '<defs><clipPath id="wo-clip-under"><rect x="0" y="' + cy + '" width="' + W + '" height="' + H + '"/></clipPath><clipPath id="wo-clip-over"><rect x="0" y="0" width="' + W + '" height="' + cy + '"/></clipPath></defs>' +
      grid + '<path class="wo-plan-steps" d="' + plan + '"/>' +
      '<path class="wo-plan-area" d="' + areaD + '" clip-path="url(#wo-clip-under)"/><path class="wo-plan-area is-over" d="' + areaD + '" clip-path="url(#wo-clip-over)"/>' +
      '<path class="wo-plan-line" d="' + line + '" clip-path="url(#wo-clip-under)"/><path class="wo-plan-line is-over" d="' + line + '" clip-path="url(#wo-clip-over)"/>' +
      '<line class="wo-ceil" x1="' + L + '" x2="' + (W - R) + '" y1="' + cy + '" y2="' + cy + '"/>' +
      '<rect class="wo-mark" y="' + T + '" height="' + ph + '" visibility="hidden"/><line class="pc-hover" y1="' + T + '" y2="' + (T + ph) + '" visibility="hidden"/>';
    planBox.querySelector('.wo-plan-labels').innerHTML = lab;
    planBox.woScale = { X: X, L: L, pw: pw, W: W };
  }
  planBox.addEventListener('pointermove', function (e) {
    var s = planBox.woScale; if (!s) return;
    var f = Math.min(1, Math.max(0, (e.clientX - planBox.getBoundingClientRect().left - s.L) / s.pw)), i = Math.round(f * (N - 1)), t = i * STEP, x = s.X(t);
    var h = planBox.querySelector('.pc-hover'); h.setAttribute('x1', x); h.setAttribute('x2', x); h.setAttribute('visibility', 'visible');
    var p = planAt(t), tipEl = planBox.querySelector('.wo-plan-tip');
    tipEl.innerHTML = '<b>' + clock(t) + '</b><span>' + P60[i] + ' w <small>1 min average</small></span>' + (p ? '<small>' + p.name + ': ' + p.w + ' w</small>' : '<small>After the plan</small>');
    tipEl.hidden = false; tipEl.style.left = (x + 12 + tipEl.offsetWidth > s.W ? x - 12 - tipEl.offsetWidth : x + 12) + 'px'; tipEl.style.top = '8px';
  });
  planBox.addEventListener('pointerleave', function () { planBox.querySelector('.wo-plan-tip').hidden = true; planBox.querySelector('.pc-hover').setAttribute('visibility', 'hidden'); });
  // Zones over time: the detected intervals as bars on the same axes as the plan chart. Hover (or the arrow keys once
  // focused) lights one and reads it: zone, average power, % of FTP, heart rate, length
  var zBox = $('[data-wo-zchart]'), zTip = zBox.querySelector('.wo-ztip'), zCur = -1;
  function drawZChart() {
    var W = zBox.clientWidth, H = zBox.clientHeight; if (!W) return;
    var L = 36, R = 4, T = 8, B = 22, pw = W - L - R, ph = H - T - B, max = 350;
    var X = function (t) { return L + t / TOTAL * pw; }, Y = function (v) { return T + (1 - Math.min(max, v) / max) * ph; };
    var grid = '', lab = '', bars = '';
    [0, 100, 200, 300].forEach(function (v) { grid += '<line class="pc-grid" x1="' + L + '" x2="' + (W - R) + '" y1="' + Y(v) + '" y2="' + Y(v) + '"/>'; lab += '<span class="pc-ylabel" style="left:0;top:' + (Y(v) - 8) + 'px">' + v + '</span>'; });
    [0, 1800, 3600, 5400].forEach(function (t) { lab += '<span class="pc-xlabel" style="left:' + X(t) + 'px;top:' + (H - 16) + 'px">' + (t ? dur(t) : '0') + '</span>'; });
    IV.forEach(function (r, i) {
      var x = X(r[9]), w = Math.max(1.5, X(r[9] + r[1]) - x - (r[1] > 60 ? 1.5 : 0.5)), y = Y(r[2]);
      bars += '<rect class="wo-zbar" data-i="' + i + '" x="' + x.toFixed(1) + '" y="' + y.toFixed(1) + '" width="' + w.toFixed(1) + '" height="' + (T + ph - y).toFixed(1) + '" rx="' + Math.min(3, w / 2).toFixed(1) + '" fill="' + zcol(pzone(r[2])) + '"/>';
    });
    var svg = zBox.querySelector('svg');
    svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
    svg.innerHTML = grid + bars + '<line class="wo-ftp" x1="' + L + '" x2="' + (W - R) + '" y1="' + Y(FTP) + '" y2="' + Y(FTP) + '"/>';
    zBox.querySelector('.wo-plan-labels').innerHTML = lab;
    zBox.woScale = { X: X, L: L, pw: pw, W: W };
    if (zCur >= 0) zShow(zCur);
  }
  function zShow(i) {
    zCur = i;
    zBox.querySelectorAll('.wo-zbar.is-on').forEach(function (b) { b.classList.remove('is-on'); });
    zBox.classList.toggle('is-reading', i >= 0);
    if (i < 0) { zTip.hidden = true; return; }
    var r = IV[i], z = pzone(r[2]), bar = zBox.querySelector('.wo-zbar[data-i="' + i + '"]'), s = zBox.woScale;
    if (bar) bar.classList.add('is-on');
    zTip.innerHTML = '<b>Z' + (z + 1) + '</b><span>' + r[2] + ' w</span><span class="text-body-subtle">' + Math.round(r[2] / FTP * 100) + '%</span><span class="wo-ztip-hr">' + r[5] + ' bpm</span><span class="text-body-subtle">' + dur(r[1]) + '</span>';
    zTip.hidden = false;
    var x = s.X(r[9] + r[1] / 2), tw = zTip.offsetWidth;
    zTip.style.left = Math.max(0, Math.min(s.W - tw, x - tw / 2)) + 'px'; zTip.style.top = '-8px';
  }
  zBox.addEventListener('pointermove', function (e) {
    var s = zBox.woScale; if (!s) return;
    var t = Math.min(1, Math.max(0, (e.clientX - zBox.getBoundingClientRect().left - s.L) / s.pw)) * TOTAL;
    for (var i = 0; i < IV.length; i++) if (t < IV[i][9] + IV[i][1]) break;
    if (i !== zCur) zShow(Math.min(i, IV.length - 1));
  });
  zBox.addEventListener('pointerleave', function () { zShow(-1); });
  zBox.addEventListener('blur', function () { zShow(-1); });
  zBox.addEventListener('keydown', function (e) {
    var k = { ArrowRight: 1, ArrowLeft: -1, Home: -1e3, End: 1e3 }[e.key]; if (!k) return;
    e.preventDefault(); zShow(Math.max(0, Math.min(IV.length - 1, zCur < 0 ? 0 : zCur + k)));
  });
  // Zones / Plan
  var rideChart = $('.wo-ride-chart');
  rideChart.querySelector('.wo-seg').addEventListener('click', function (e) {
    var b = e.target.closest('[data-wo-view-btn]'); if (!b) return;
    rideChart.querySelectorAll('[data-wo-view-btn]').forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); });
    rideChart.dataset.woView = b.dataset.woViewBtn;
    if (b.dataset.woViewBtn === 'plan') drawPlan(); else drawZChart();
  });

  // A hard effort under the pointer (or focused) lights its moment on the chart: its bar, or its stretch of the plan
  var mark = function (row) {
    if (rideChart.dataset.woView === 'zones') {
      if (!row) return zShow(-1);
      var st = +row.dataset.woEffort.split(',')[0];
      for (var k = 0; k < IV.length; k++) if (IV[k][9] === st) return zShow(k);
      return;
    }
    var s = planBox.woScale, m = planBox.querySelector('.wo-mark'); if (!s || !m) return;
    if (!row) { m.setAttribute('visibility', 'hidden'); return; }
    var v = row.dataset.woEffort.split(','), x = s.X(+v[0]), w = Math.max(4, s.X(+v[0] + +v[1]) - x);
    m.setAttribute('x', x - 2); m.setAttribute('width', w + 4); m.setAttribute('visibility', 'visible');
  };
  $$('[data-wo-effort]').forEach(function (row) {
    row.addEventListener('pointerenter', function () { mark(row); }); row.addEventListener('pointerleave', function () { mark(null); });
    row.addEventListener('focus', function () { mark(row); (rideChart.dataset.woView === 'zones' ? zBox : planBox).scrollIntoView({ block: 'nearest' }); }); row.addEventListener('blur', function () { mark(null); });
  });

  // Ride data: stream charts with a shared cursor; the cursor's moment is a dot on the route
  var drawnStreams = false;
  function drawStreams() {
    if (drawnStreams) return; drawnStreams = true;
    STREAMS.forEach(function (st) {
      var el = $('[data-wo-s="' + st[0] + '"]'), arr = S[st[0]];
      var min = st[0] === 'hr' ? Math.min.apply(null, arr) - 5 : 0, max = st[0] === 'wbal' ? 100 : Math.ceil(Math.max.apply(null, arr) * 1.05);
      el.querySelector('svg').innerHTML = area(arr, 100, min, max);
      el.querySelector('.wo-stream-max').textContent = max; el.querySelector('.wo-stream-min').textContent = min;
    });
  }
  var seg = [], routeLen = 0;
  for (var k = 1; k < ROUTE.length; k++) { var l = Math.hypot(ROUTE[k][0] - ROUTE[k - 1][0], ROUTE[k][1] - ROUTE[k - 1][1]); seg.push(l); routeLen += l; }
  var routeAt = function (f) {
    var dist = f * routeLen;
    for (var i = 0; i < seg.length; i++) { if (dist <= seg[i]) { var a = ROUTE[i], b = ROUTE[i + 1], u = seg[i] ? dist / seg[i] : 0; return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u]; } dist -= seg[i]; }
    return ROUTE[ROUTE.length - 1];
  };
  var plot = $('[data-wo-plot]'), cursor = $('.wo-cursor'), dot = $('.wo-map-dot');
  plot.addEventListener('pointermove', function (e) {
    var first = plot.querySelector('.wo-stream:not([hidden]) svg'); if (!first) return;
    var r = first.getBoundingClientRect(), f = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)), i = Math.round(f * (N - 1));
    cursor.hidden = false; cursor.style.left = (r.left - plot.getBoundingClientRect().left + f * r.width) + 'px';
    STREAMS.forEach(function (st) {
      var v = $('[data-wo-s="' + st[0] + '"] .wo-stream-val');
      v.hidden = false; v.innerHTML = S[st[0]][i] + ' ' + st[2] + (st[0] === 'power' ? ' <span>' + clock(i * STEP) + '</span>' : '');
      v.style.left = Math.min(r.width - 130, Math.max(0, f * r.width + 8)) + 'px';
    });
    var p = routeAt(f); dot.setAttribute('cx', p[0]); dot.setAttribute('cy', p[1]); dot.setAttribute('visibility', 'visible');
  });
  plot.addEventListener('pointerleave', function () { cursor.hidden = true; dot.setAttribute('visibility', 'hidden'); $$('.wo-stream-val').forEach(function (v) { v.hidden = true; }); });
  $('.wo-stream-pick').addEventListener('click', function (e) {
    var b = e.target.closest('[data-wo-stream]'); if (!b) return;
    var on = b.getAttribute('aria-pressed') !== 'true';
    b.setAttribute('aria-pressed', String(on)); $('[data-wo-s="' + b.dataset.woStream + '"]').hidden = !on;
  });

  // Zones & power: one range for both curves and the best efforts; hover reads the curve
  var range = 'd90';
  function drawCurve(sec) {
    var id = sec.dataset.woCurve, dat = id === 'power' ? PC : HC, unit = id === 'power' ? 'w' : 'bpm', col = id === 'power' ? 'var(--color-chart-power)' : 'var(--color-chart-heart-rate)';
    var box = sec.querySelector('.wo-curve'), svg = box.querySelector('svg');
    var W = box.clientWidth, H = box.clientHeight; if (!W) return;
    var L = 32, R = 8, T = 16, B = 26, pw = W - L - R, ph = H - T - B;
    var ymin = id === 'power' ? 0 : 130, ymax = id === 'power' ? Math.ceil(Math.max.apply(null, dat[range]) / 100) * 100 : 210; // 130–210 in four steps of 20
    var X = function (s) { return L + Math.log(s) / Math.log(7200) * pw; }, Y = function (v) { return T + (1 - (v - ymin) / (ymax - ymin)) * ph; };
    var path = function (arr) { var p = ''; arr.forEach(function (v, i) { if (v !== null) p += (p ? 'L' : 'M') + X(CD[i]).toFixed(1) + ' ' + Y(v).toFixed(1); }); return p; };
    var ride = path(dat.ride), last = dat.ride.filter(function (v) { return v !== null; }).length - 1, grid = '', lab = '';
    for (var k = 0; k <= 4; k++) { var v = Math.round(ymin + (ymax - ymin) * k / 4), y = Y(v); grid += '<line class="pc-grid" x1="' + L + '" x2="' + (W - R) + '" y1="' + y + '" y2="' + y + '"/>'; lab += '<span class="pc-ylabel" style="left:0;top:' + (y - 8) + 'px">' + v + '</span>'; }
    [5, 15, 30, 60, 300, 1200, 3600].forEach(function (s) { lab += '<span class="pc-xlabel" style="left:' + X(s) + 'px;top:' + (H - 18) + 'px">' + cdur(s) + '</span>'; });
    svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
    svg.innerHTML = grid + '<path class="wo-curve-area" style="fill:' + col + '" d="' + ride + 'L' + X(CD[last]).toFixed(1) + ' ' + (T + ph) + 'L' + X(1) + ' ' + (T + ph) + 'Z"/>' +
      '<path class="pc-best" d="' + path(dat[range]) + '"/><path class="pc-line" style="stroke:' + col + '" d="' + ride + '"/>' +
      '<line class="pc-hover" y1="' + T + '" y2="' + (T + ph) + '" visibility="hidden"/><circle class="pc-dot" r="5" visibility="hidden" style="fill:' + col + '"/><circle class="wo-best-dot" r="3.5" visibility="hidden"/>';
    box.querySelector('.wo-curve-labels').innerHTML = lab;
    box.woScale = { X: X, Y: Y, last: last, data: dat, unit: unit, id: id, W: W, col: col };
  }
  function curveHover(box, clientX) {
    var s = box.woScale; if (!s) return;
    var rx = clientX - box.getBoundingClientRect().left, best = 0, bd = 1e9;
    CD.forEach(function (c, i) { var dx = Math.abs(s.X(c) - rx); if (dx < bd && i <= s.last) { bd = dx; best = i; } });
    var x = s.X(CD[best]), v = s.data.ride[best], b = s.data[range][best], svg = box.querySelector('svg'), tipEl = box.querySelector('.wo-curve-tip');
    var h = svg.querySelector('.pc-hover'); h.setAttribute('x1', x); h.setAttribute('x2', x); h.setAttribute('visibility', 'visible');
    var dt = svg.querySelector('.pc-dot'); dt.setAttribute('cx', x); dt.setAttribute('cy', s.Y(v)); dt.setAttribute('visibility', 'visible');
    var bdt = svg.querySelector('.wo-best-dot'); bdt.setAttribute('cx', x); bdt.setAttribute('cy', s.Y(b)); bdt.setAttribute('visibility', 'visible');
    tipEl.innerHTML = '<b>' + cdur(CD[best]) + '</b><span><i style="background:' + s.col + '"></i>' + v + ' ' + s.unit + (s.id === 'power' ? ' · ' + Math.round(v / FTP * 100) + '% FTP' : '') + '</span><small>Best ' + b + ' ' + s.unit + ' · ' + BEST_DATES[range][best % BEST_DATES[range].length] + '</small>';
    tipEl.hidden = false; tipEl.style.left = (x + 14 + tipEl.offsetWidth > s.W ? x - 14 - tipEl.offsetWidth : x + 14) + 'px'; tipEl.style.top = Math.max(0, s.Y(v) - 40) + 'px';
  }
  $$('[data-wo-curve]').forEach(function (sec) {
    var box = sec.querySelector('.wo-curve');
    box.addEventListener('pointermove', function (e) { curveHover(box, e.clientX); });
    box.addEventListener('pointerleave', function () { box.querySelector('.wo-curve-tip').hidden = true; [].forEach.call(box.querySelectorAll('.pc-hover, .pc-dot, .wo-best-dot'), function (n) { n.setAttribute('visibility', 'hidden'); }); });
  });
  var drawZones = function () {
    $$('[data-wo-curve]').forEach(drawCurve);
    $('[data-wo-best]').innerHTML = bestTable(range);
    $('[data-wo-best-title]').textContent = BEST_TITLE[range];
    var name = '(' + RANGES.filter(function (r) { return r[0] === range; })[0][1].toLowerCase() + ')';
    $$('[data-wo-range-name]').forEach(function (n) { n.textContent = name; });
  };
  $('.wo-range').addEventListener('click', function (e) {
    var b = e.target.closest('[data-wo-range]'); if (!b) return;
    range = b.dataset.woRange;
    [].forEach.call(b.parentNode.children, function (c) { c.setAttribute('aria-pressed', String(c === b)); });
    drawZones();
  });

  function drawVisible() {
    if (!d.open) return;
    placeTips();
    if (!$('#wo-p-summary').hidden) { drawPlan(); drawZChart(); }
    if (!$('#wo-p-data').hidden) drawStreams();
    if (!$('#wo-p-zones').hidden) drawZones();
  }
  window.addEventListener('resize', drawVisible);
})();
