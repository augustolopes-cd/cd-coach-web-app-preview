// Metric detail pages (Figma: Passport - FTP - Details / Passport - Weight - Details).
// Local page: detail.html?m=<key>. The artifact router calls window.__renderDetail(key).
// Demo data: one consistent history per metric. The last point of every series matches the card.
(function () {
  var TODAY = '2026-11-23';
  var PD = window.CD_P ? window.CD_P.detail : null; // other demo profiles (profiles.js)
  var SIGNUP = PD ? PD.signup : '2026-08-15';           // "CD Coach user since Aug 2026": the first entry after this is the "Original" one
  var HEIGHT = PD ? PD.height : 1.75;                   // m, for BMI
  var LINK = window.__cdLink || function (page) { return page + '.html'; };

  // ---------- Raw logs ----------
  var LOGS = window.CD_LOGS; // profiles.js: the metric cards read the same ones
  var WEIGHT = LOGS.weight, SCANS = LOGS.scans, FTP = LOGS.ftp, VO2 = LOGS.vo2;

  // Derived InBody values: scale the card value by fat-free mass, so the last scan equals the card exactly
  function scanWeight(d) { for (var i = 0; i < WEIGHT.length; i++) if (WEIGHT[i][0] === d) return WEIGHT[i][1]; return null; }
  var LAST = SCANS[SCANS.length - 1], FFM_NOW = LAST ? scanWeight(LAST[0]) * (1 - LAST[1] / 100) : 1;
  function scanSeries(fn) {
    var first = true;
    return SCANS.map(function (s) {
      var w = scanWeight(s[0]), ffm = w * (1 - s[1] / 100);
      var src = s[0] < SIGNUP ? 'Imported InBody scan' : (first ? (first = false, 'Original scan') : 'InBody scan');
      return [s[0], fn(s, w, ffm), src];
    });
  }
  var CARD = LOGS.cards;
  var r1 = function (v) { return Math.round(v * 10) / 10; };
  var byFfm = function (card) { return function (s, w, ffm) { return r1(card * ffm / FFM_NOW); }; };

  // ---------- Formatting ----------
  var MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  function pd(d) { var p = d.split('-'); return new Date(+p[0], +p[1] - 1, +p[2]); }
  function fDay(d) { var x = pd(d); return x.getDate() + ' ' + MON[x.getMonth()]; }
  function fFull(d) { var x = pd(d); return x.getDate() + ' ' + MON[x.getMonth()] + ' ' + x.getFullYear(); }
  function fMonth(d) { var x = pd(d); return MON[x.getMonth()] + ' ' + x.getFullYear(); }
  function days(a, b) { return Math.round((pd(b) - pd(a)) / 864e5); }
  function weightNear(d) {
    var best = WEIGHT[0];
    WEIGHT.forEach(function (w) { if (Math.abs(days(w[0], d)) < Math.abs(days(best[0], d))) best = w; });
    return best[1];
  }
  function num(v, dec) { return v.toFixed(dec); }
  function decs(m, a, b) { return m.d || (a % 1 || b % 1 ? 1 : 0); } // a change's decimals: a lab test's VO2 max can have one
  function signed(v, dec, unit) {
    var r = Math.round(v * Math.pow(10, dec)) / Math.pow(10, dec);
    if (r === 0) return '±0' + unit;
    return (r > 0 ? '+' : '−') + Math.abs(r).toFixed(dec) + unit;
  }

  // ---------- Metrics ----------
  // fmt: value as shown big; hist: value in a history row; d: decimals; u: unit for deltas
  // say: Coach's message at the top, one paragraph (its parts, when there are two). The values under More data have none, so
  // their page starts with the chart (Augusto, 2026-12-28); next: what is expected, from and to, in a
  // month or at the next scan; trend: which way it is going
  var M = {
    ftp: { title: 'FTP', parent: 'ftp', data: FTP, d: 0, u: ' w',
      fmt: function (v) { return v + ' w'; }, axis: function (v) { return Math.round(v) + ' w'; },
      hist: function (v, date) { return v + ' w' + (WEIGHT.length ? ' · ' + (v / weightNear(date)).toFixed(1) + ' w/kg' : ''); },
      current: function (v) { return WEIGHT.length ? [v + ' w', (v / WEIGHT[WEIGHT.length - 1][1]).toFixed(1) + ' w/kg'] : [v + ' w']; }, // no weight yet: no w/kg
      trend: 'up',
      say: 'You’re still climbing: you’re up <strong>12 w</strong> since August, and the threshold blocks are the reason. Keep them in your plan. With <strong>20 w</strong> more you reach Pro, and long climbs are where you’ll feel it.',
      next: [253, 253, 'month'] },
    vo2: { title: 'Estimated VO2 max', parent: 'ftp', data: VO2, d: 0, u: '',
      fmt: function (v) { return String(v); }, axis: function (v) { return String(Math.round(v)); },
      hist: function (v) { return v + ' ml/kg/min'; },
      trend: 'up',
      say: 'You’ve made up for September’s dip: the altitude block gave you back <strong>3 points</strong>, and <strong>63</strong> is excellent for an amateur. You’ll gain more slowly over the next few weeks, and that’s normal. What counts now is holding on to it.',
      next: [63, 64, 'month'] },
    weight: { title: 'Weight', parent: 'body-composition', data: WEIGHT, d: 1, u: ' kg',
      fmt: function (v) { return num(v, 1) + ' kg'; }, axis: function (v) { return num(v, 1) + ' kg'; },
      hist: function (v) { return num(v, 1) + ' kg'; },
      trend: 'flat',
      say: 'You’re at your race weight. You came down slowly and have held steady for two weeks, which is how it should be. Eat well on your long days, so that being lighter doesn’t cost you power.',
      next: [59.5, 60.5, 'month'] },
    bodyfat: { title: 'Body fat', parent: 'body-composition', d: 1, u: '%',
      data: scanSeries(function (s) { return s[1]; }),
      fmt: function (v) { return num(v, 1) + '%'; }, axis: function (v) { return num(v, 1) + '%'; },
      hist: function (v) { return num(v, 1) + '%'; },
      trend: 'down',
      say: 'You don’t need to go any lower. You’re down <strong>1.1%</strong> since the September scan, at the level of riders who fight for Grand Tours. Below this you start losing power, so now it’s about staying here.',
      next: [6.3, 6.3, 'scan'] },
    lean: { title: 'Lean mass', parent: 'body-composition', d: 1, u: ' kg',
      data: scanSeries(byFfm(CARD.lean)),
      fmt: function (v) { return num(v, 1) + ' kg'; }, axis: function (v) { return num(v, 1) + ' kg'; },
      hist: function (v) { return num(v, 1) + ' kg'; },
      trend: 'down',
      say: 'Look after your muscle: you’ve lost <strong>0.5 kg</strong> since mid-September. One strength session a week is enough to protect your top-end power.',
      next: [53, 53, 'scan'] },
    inbody: { title: 'InBody score', parent: 'body-composition', d: 0, u: '',
      data: scanSeries(function (s) { return s[3]; }),
      fmt: function (v) { return String(v); }, axis: function (v) { return String(Math.round(v)); },
      hist: function (v) { return v + ' points'; },
      trend: 'up',
      next: [88, 89, 'scan'] },
    bmi: { title: 'Body mass index', parent: 'body-composition', d: 1, u: '',
      data: scanSeries(function (s, w) { return r1(w / (HEIGHT * HEIGHT)); }),
      fmt: function (v) { return num(v, 1); }, axis: function (v) { return num(v, 1); },
      hist: function (v) { return num(v, 1); },
      trend: 'flat',
      next: [19.5, 19.7, 'scan'] },
    smm: { title: 'Skeletal muscle mass', parent: 'body-composition', d: 1, u: ' kg',
      data: scanSeries(byFfm(CARD.smm)),
      fmt: function (v) { return num(v, 1) + ' kg'; }, axis: function (v) { return num(v, 1) + ' kg'; },
      hist: function (v) { return num(v, 1) + ' kg'; },
      trend: 'flat',
      next: [30.4, 30.4, 'scan'] },
    ecw: { title: 'ECW ratio', parent: 'body-composition', d: 3, u: '',
      data: SCANS.map(function (s, i) { return [s[0], s[2], scanSeries(function () { return 0; })[i][2]]; }),
      fmt: function (v) { return num(v, 3); }, axis: function (v) { return num(v, 3); },
      hist: function (v) { return num(v, 3); },
      trend: 'flat',
      next: [0.37, 0.375, 'scan'] },
    tbw: { title: 'Total body water', parent: 'body-composition', d: 1, u: ' L',
      data: scanSeries(byFfm(CARD.tbw)),
      fmt: function (v) { return num(v, 1) + ' L'; }, axis: function (v) { return num(v, 1) + ' L'; },
      hist: function (v) { return num(v, 1) + ' L'; },
      trend: 'flat',
      next: [41, 41, 'scan'] },
    protein: { title: 'Protein', parent: 'body-composition', d: 1, u: ' kg',
      data: scanSeries(byFfm(CARD.protein)),
      fmt: function (v) { return num(v, 1) + ' kg'; }, axis: function (v) { return num(v, 1) + ' kg'; },
      hist: function (v) { return num(v, 1) + ' kg'; },
      trend: 'flat',
      next: [11.3, 11.3, 'scan'] },
    minerals: { title: 'Minerals', parent: 'body-composition', d: 1, u: ' kg',
      data: scanSeries(byFfm(CARD.minerals)),
      fmt: function (v) { return num(v, 1) + ' kg'; }, axis: function (v) { return num(v, 1) + ' kg'; },
      hist: function (v) { return num(v, 1) + ' kg'; },
      trend: 'flat',
      next: [3.6, 3.6, 'scan'] }
  };
  // ---------- Energy & sleep: a point a week for a year, then every day of the last week (the last one is today's card) ----------
  // [today, month's average, spread] per metric and demo profile; Jason has no data, so no detail pages
  var RECOVERY = {
    augusto: { energy: [81, 72, 14], sleep: [470, 455, 35], rhr: [42, 46, 3], hrv: [105, 107, 9], effort: [63, 47, 30] },
    lucia: { energy: [58, 66, 14], sleep: [380, 425, 35], rhr: [52, 48, 3], hrv: [58, 66, 8], effort: [72, 55, 25] }
  }[window.CD_PROFILE || 'augusto'] || null;
  function recoverySeries(c, seed, src) {
    var n = seed, rnd = function () { n = (n * 9301 + 49297) % 233280; return n / 233280; };
    var pad = function (v) { return (v < 10 ? '0' : '') + v; }, iso = function (x) { return x.getFullYear() + '-' + pad(x.getMonth() + 1) + '-' + pad(x.getDate()); };
    var days = [], d = new Date(2025, 11, 1);
    for (; d < new Date(2026, 10, 25); d.setDate(d.getDate() + 7)) days.push(iso(d));
    for (d = new Date(2026, 10, 25); d <= new Date(2026, 11, 1); d.setDate(d.getDate() + 1)) days.push(iso(d));
    // Weekly points vary around the month's level; the last 7 days (daily) move from that level to today's with a
    // little day-to-day change, so the end of the chart reads like the text under it
    var w = days.length - 7;
    return days.map(function (day, i) {
      if (i === days.length - 1) return [day, c[0], src];
      var noise = (rnd() * 2 - 1) * c[2];
      if (i < w) return [day, Math.round(c[1] + noise), src];
      return [day, Math.round(c[1] + (c[0] - c[1]) * (i - w) / 6 + noise * 0.25), src];
    });
  }
  var hm = function (v) { return Math.floor(v / 60) + 'h' + (v % 60 < 10 ? '0' : '') + (v % 60) + 'm'; };
  var RECOVERY_TEXT = {
    augusto: {
      energy: ['Your energy is 81 today: ready to train. Good sleep and a strong recovery signal overnight make up for a touch of fatigue from the weekend.',
        'It has stayed above 70 on most days of the last two weeks. With easy days on Tuesday and Thursday, expect it to stay there this week.'],
      sleep: ['You slept 7h50m last night, 15 minutes more than your month’s average of 7h35m.',
        'Your sleep has been steadier since your evening sessions moved earlier. Keep it above 7h30m before Saturday’s long sweet spot.'],
      rhr: ['Your resting heart rate is 42 bpm, 4 below your month’s average: a sign that you have recovered well.',
        'It drops after easy days and rises after hard blocks. Expect 42 to 45 bpm this week.'],
      hrv: ['Your HRV is 105 ms, close to your month’s average of 107: your body is handling the training load.',
        'Expect a dip after Saturday’s long sweet spot and a return to around 107 by Monday.'],
      effort: ['Today’s session, Threshold 3×12, has a training effort of 63, above your daily average of 47.',
        'This week adds up to about 570, with Saturday’s long sweet spot the biggest day.']
    },
    lucia: {
      energy: ['Your energy is 58 today: train with care. Tuesday’s league race is still in your legs.',
        'Keep tonight’s Zwift session easy: your energy should be back above 65 by Thursday.'],
      sleep: ['You slept 6h20m last night, 45 minutes less than your month’s average of 7h05m.',
        'Late races cut into your sleep. An earlier night tonight should bring you back to your average.'],
      rhr: ['Your resting heart rate is 52 bpm, 4 above your month’s average: your body is still recovering.',
        'Expect it back to 48 bpm after two easy days.'],
      hrv: ['Your HRV is 58 ms, below your month’s average of 66: a sign of fatigue.',
        'It usually recovers within two days of an easy session.'],
      effort: ['Tonight’s session has a training effort of 72, above your daily average of 55.',
        'Moving the intervals to Thursday would keep this week’s load where it is.']
    }
  }[window.CD_PROFILE || 'augusto'];
  function recoveryMetric(k, title, seed, src, fmt, axis, u, info, parent) {
    var t = RECOVERY_TEXT[k];
    return { title: title, parent: parent || 'energy', data: recoverySeries(RECOVERY[k], seed, src), d: 0, u: u, info: info,
      fmt: fmt, axis: axis, hist: fmt, say: t };
  }
  if (RECOVERY) {
    var plain = function (v) { return String(Math.round(v)); };
    M.energy = recoveryMetric('energy', 'Energy', 7, 'CD Coach', plain, plain, '', 'Worked out each morning from your sleep, resting heart rate, HRV and recent training. 70 and up: ready to train.');
    M.sleep = recoveryMetric('sleep', 'Sleep time', 11, 'From your watch', hm, function (v) { return hm(Math.round(v)); }, ' min');
    M.rhr = recoveryMetric('rhr', 'Resting HR', 13, 'From your watch', function (v) { return Math.round(v) + ' bpm'; }, function (v) { return Math.round(v) + ' bpm'; }, ' bpm');
    M.hrv = recoveryMetric('hrv', 'HRV', 17, 'From your watch', function (v) { return Math.round(v) + ' ms'; }, function (v) { return Math.round(v) + ' ms'; }, ' ms', 'Heart rate variability overnight. Higher than usual means you have recovered well.');
  }

  // Other profiles bring their own copy for each metric
  if (PD && PD.text) Object.keys(PD.text).forEach(function (k) { for (var f in PD.text[k]) M[k][f] = PD.text[k][f]; });
  window.__hasDetail = function (k) { return !!M[k] && (M[k].data.length > 0 || (k === 'vo2' && !!window.cdVo2)); }; // no data: no detail page, except VO2 max, where the rider can add a value

  // ---------- VO2 max: the rides, the lab tests and the values to compare (vo2.js) ----------
  // A lab test is the number for 90 days, with the estimate from the rides beside it; without one, the estimate is the number
  // and the page is called Estimated VO2 max. A value from elsewhere (Garmin) is beside it too, for 90 days. The line of the chart is always the rides' (m.main). V is all of it, as vo2.js
  // has it now
  var V = null, VO2_OWN = null, strong = function (x) { return '<strong>' + x + '</strong>'; };
  function vo2Data() {
    var m = M.vo2;
    if (!window.cdVo2) return;
    if (!VO2_OWN) VO2_OWN = m.say;
    V = window.cdVo2.state();
    m.data = V.rows; m.main = V.main.length ? V.main : V.rows; // no ride and no test: the chart has only the values to compare
    m.title = V.lead === 'ride' && V.now ? 'Estimated VO2 max' : 'VO2 max';
    m.next = V.next === null ? null : [V.next, V.next + 1, 'month'];
    // The message written for the example talks about its last value: with another one there is none
    m.say = !V.now ? (V.rows.length ? noneSay() : null) : V.lead === 'lab' ? labSay() : V.stale ? staleSay() : window.cdVo2.rank(V.now[1]).top > 50 ? belowSay(V.now[1] - inRange(m.main, '90d')[0][1]) : V.now[1] === VO2[VO2.length - 1][1] ? VO2_OWN : null;
  }
  // Nothing leads: only values from elsewhere, which never do
  function noneSay() { return ['We don’t have an estimate of our own yet.', 'Go all out for 5 min on a ride with power and we’ll work it out.']; }
  // Below average for their age: the page says so beside the number, so Coach says what is going well and what helps, all of it in
  // three lines on a phone.
  // A COACH HAS TO CHECK the sessions
  function belowSay(up) {
    return up <= 0 ? null : ['You’re up ' + strong(up === 1 ? '1 point' : up + ' points') + ' in 90 days.',
      'To go higher, do one or two hard sessions a week, like 4 × 4 min.'];
  }
  function staleSay() {
    return ['You haven’t gone all out for 5 min since ' + strong(fDay(V.now[0])) + ', so we’ve kept your last value instead of guessing a lower one.', 'One hard 5 min on fresh legs brings it up to date.'];
  }
  function labSay() {
    var v = V.now[1], by = V.old ? null : +(v - V.ride[1]).toFixed(1), said = 'Your lab test measured ' + strong(v);
    if (!V.ride) return [said + '.', 'Our own estimate shows beside it once you go all out for 5 min on a ride.'];
    return [by === null ? said + '.' : !by ? said + ', the same as your rides give.' : said + ', ' + strong(Math.abs(by)) + (by > 0 ? ' more' : ' less') + ' than your rides give.',
      'It measures what we can only estimate, so we go by it until ' + fDay(V.until) + '.'];
  }

  // ---------- Icons (from the Figma file, drawn with currentColor so they follow the theme) ----------
  var ICON = { up: CD_ICON('trend'), down: CD_ICON('trend-fall'), flat: CD_ICON('trend-level') };

  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  var smoothPath = window.cdSmoothPath; // profiles.js
  function niceStep(raw) {
    var p = Math.pow(10, Math.floor(Math.log(raw) / Math.LN10)), f = raw / p;
    return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 5 ? 5 : 10) * p;
  }
  function inRange(data, range) {
    if (range === 'all') return data.slice();
    var from = range === '1y' ? 365 : 90, out = [];
    data.forEach(function (p, i) { if (days(p[0], TODAY) <= from) out.push(p); });
    if (out.length < 2) out = data.slice(-2);
    return out;
  }
  var mainOf = function (m) { return m.main || m.data; }, beside = function (p) { return !!p[4]; }; // VO2 max: the lab tests and the values from elsewhere are off the line
  function points(m, range) { // the line's points in the range, and what is off the line from the same days
    var line = inRange(mainOf(m), range);
    return m.main ? m.data.filter(function (p) { return beside(p) ? p[0] >= line[0][0] || range === 'all' || days(p[0], TODAY) <= (range === '1y' ? 365 : 90) : line.indexOf(p) >= 0; }) : line;
  }

  // ---------- Chart ----------
  var state = { key: null, range: '90d', hover: -1 };
  var root, chartEl;

  // Over the chart: the value now with its change in the period and, beside it and drawn the same way, what is expected
  // next. The chart goes on to it with a dashed line and a ring, which is one more point to pick: AHEAD is its date, a
  // month from today; for a scan there is no date
  var AHEAD = '2026-12-23', WHEN = { month: '<b>Expected</b> in a month', scan: '<b>Expected</b> at your next scan' },
    BASED = { ftp: 'Prediction based on your rides', vo2: 'Prediction based on your rides', weight: 'Prediction based on your weight' }, SPAN = { '90d': 'in 90 days', '1y': 'in 1 year', all: 'in total' };
  // With a lab test added after today's date in the example data, the month counts from it
  function aheadOf(m) {
    var line = mainOf(m), last = line[line.length - 1][0];
    if (last <= TODAY) return AHEAD;
    var d = pd(last); d = new Date(d.getFullYear(), d.getMonth() + 1, d.getDate());
    return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2);
  }
  function renderNow(m) {
    var line = mainOf(m), vo2 = m === M.vo2 && V, none = vo2 && !V.now, old = vo2 && V.stale, lab = vo2 && V.lead === 'lab', cur = lab ? V.now[1] : line[line.length - 1][1], parts = m.current ? m.current(cur) : [m.fmt(cur)], n = m.next;
    // The change in each period, one over the other with only the chosen one showing: the widest gives the width, so what is
    // beside it stays in its place from one tab to the next
    var by = Object.keys(SPAN).map(function (k) {
      var p = inRange(line, k), dec = decs(m, cur, p[0][1]), diff = +(cur - p[0][1]).toFixed(dec);
      return '<p class="dt-by"' + (k === state.range ? '' : ' aria-hidden="true"') + '>' + (old && k === '90d' ? '<b>No change</b> since ' + fDay(line[line.length - 1][0]) : p.length < 2 ? 'Starting point' : '<b>' + (diff ? signed(diff, dec, m.u) : 'No change') + '</b> ' + SPAN[k]) + '</p>';
    }).join('');
    var r = vo2 && !none ? window.cdVo2.rank(cur) : null, big = 'font-title-3-mobile lg:font-title-3';
    // VO2 max: what is beside the number, to compare, each with its name and date: the estimate while a lab test leads, and the
    // latest value from elsewhere. Then what is expected is only on the chart. data-dt-at: its point there
    var other = vo2 && V.other, garmin = other && /^Garmin/.test(other[2]), compare = function (p, name, at, from) {
      return '<div class="dt-next" data-dt-at="' + at + '"><div class="dt-v"><p class="' + big + '">' + esc(m.fmt(p[1])) + '</p>' + from + '</div><p class="dt-by"><b>' + name + '</b> ' + fDay(p[0]) + '</p></div>';
    };
    // Where the estimate and the value from elsewhere come from, each in the tooltip beside it
    var estTip = vo2 && V.ride ? tip('dt-est-tip', 'Where the estimate comes from', '<span>Worked out from your best 5 min on ' + fDay(V.ride[0]) + ': ' + V.ride[5] + ' w.</span> <span>It’s updated each time you go all out for 5 min.</span>') : '';
    var otherTip = other ? tip('dt-other-tip', garmin ? 'Where the Garmin value comes from' : 'Where this value comes from', '<span>' +
      (garmin ? 'This is Garmin’s own estimate, which you added manually.' : 'This is another watch or app’s own estimate, which you added manually.') + '</span> <span>It’s only here to compare.</span>') : '';
    // No number yet: a dash in its place, never the value from elsewhere
    root.querySelector('[data-dt="now"]').innerHTML = none ? '<div><div class="dt-v"><p class="' + big + '" aria-hidden="true">—</p></div><p class="dt-by"><b>No estimate</b> yet</p></div>' +
      (other ? compare(other, garmin ? 'Garmin' : 'Other app', 'other', otherTip) : '') : '<div><div class="dt-v"><p class="' + big + '">' + esc(parts[0]) + '</p>' + (parts[1] ? '<p class="dt-v2">' + esc(parts[1]) + '</p>' : '') +
      (lab ? '' : estTip) + '</div>' +
      (lab ? '<p class="dt-by"><b>Lab test</b> ' + fDay(V.now[0]) + '</p></div>' : '<div class="dt-turns">' + by + '</div></div>') +
      (lab && V.ride ? compare(V.ride, 'Estimate', 'est', estTip) : '') + (other ? compare(other, garmin ? 'Garmin' : 'Other app', 'other', otherTip) : '') +
      (n && !lab && !other ? '<div class="dt-next"><div class="dt-v"><p class="' + big + '">' + esc(span(m, m.fmt)) + '</p>' + ICON[m.trend] + '</div>' +
        '<p class="dt-by">' + WHEN[n[2]] + '</p></div>' : '') +
      // VO2 max: how it compares with people of the rider's sex and age (vo2.js); the numbers behind it are in its tooltip
      (r ? '<div class="dt-rank' + (r.top > 50 ? ' is-long' : '') + '"><div class="dt-v"><p class="' + big + '">' + r.value + '</p>' + tip('dt-rank-tip', 'Who you are compared with', '<span>' + r.ageLine + '</span> <span>The average for ' +
        r.people + ' is ' + r.mean + ', and the top 10% start at ' + r.top10 + '.</span>') + '</div><p class="dt-by"><b>' + (r.men ? 'Men' : 'Women') + '</b> aged ' + r.range + '</p></div>' : '');
  }
  // An info icon with a tooltip on hover, keyboard focus or tap
  function tip(id, label, html) {
    return '<span class="info-tip"><button class="info-tip-btn" type="button" aria-label="' + esc(label) + '" aria-describedby="' + id + '">' + CD_ICON('info', 'text-body-subtle') +
      '</button><span class="info-tip-bubble tooltip-wide" role="tooltip" id="' + id + '">' + html + '</span></span>';
  }
  function span(m, fmt) { var n = m.next; return n[0] === n[1] ? '~' + fmt(n[0]) : num(n[0], m.d) + '–' + fmt(n[1]); } // "63–64", "~253 w"

  function renderChart(picked) { // picked: only another point, so what is over the chart stays as it is
    var m = M[state.key], pts = points(m, state.range), next = m.next, kept = m === M.vo2 && V && V.old, until = kept ? TODAY : aheadOf(m); // kept: an old value goes on, level, to today
    if (!picked) renderNow(m);
    var W = chartEl.clientWidth, mobile = W < 560;
    var H = mobile ? 228 : 260, top = mobile ? 40 : 45, bottom = mobile ? 192 : 228, labelY = mobile ? 212 : 244;
    var left = 16, right = W - (mobile ? 56 : 74);
    var vals = pts.map(function (p) { return p[1]; }).concat(next ? next.slice(0, 2) : []);
    var lo = Math.min.apply(null, vals), hi = Math.max.apply(null, vals);
    var pad = Math.max((hi - lo) * 0.15, Math.pow(10, -m.d) * 2, pts.length === 1 ? Math.abs(hi) * 0.1 : 0); // one entry: room around it
    lo -= pad; hi += pad;
    // 3-5 grid lines on round values
    var step = niceStep((hi - lo) / 4), ticks = [];
    var makeTicks = function () { ticks = []; for (var t = Math.ceil(lo / step - 1e-9) * step; t <= hi + 1e-9; t += step) ticks.push(t); };
    makeTicks();
    if (ticks.length < 3) { step = niceStep(step / 2.5); makeTicks(); }
    var t0 = days(pts[0][0], (next || kept) && until > pts[pts.length - 1][0] ? until : pts[pts.length - 1][0]) || 1; // a value to compare can be later than what is expected
    var X = function (d) { return pts.length === 1 ? (left + right) / 2 : left + (right - left) * days(pts[0][0], d) / t0; };
    var Y = function (v) { return bottom - (v - lo) * (bottom - top) / (hi - lo); };
    var xy = pts.map(function (p) { return [X(p[0]), Y(p[1])]; });
    // One point is always selected (like the Power profile curve): the latest until you pick another
    // What is expected is the one after the last
    var on = xy.filter(function (p, i) { return !beside(pts[i]); }), last = pts.map(beside).lastIndexOf(false); // on the line; the latest one
    var now = m === M.vo2 && V && V.lead === 'lab' ? pts.indexOf(V.now) : last < 0 ? pts.length - 1 : last; // the one that is the number, or the latest to compare when there is none
    if (state.hover < 0 || state.hover > (next ? xy.length : xy.length - 1)) state.hover = now;
    // A single entry has no line yet: a dashed level across the chart, through the one point
    var single = on.length < 2; // none: a lab test and no rides
    var line = single ? 'M' + left + ' ' + (on[0] || xy[now])[1].toFixed(1) + ' H' + right : smoothPath(on);

    // Date labels: first and last always, others only where there is room (no overlaps)
    var longSpan = days(pts[0][0], pts[pts.length - 1][0]) > 300;
    var gap = mobile ? (longSpan ? 76 : 64) : 84, idx = [0], lastX = xy[xy.length - 1][0];
    for (var k = 1; k < xy.length - 1; k++) {
      if (xy[k][0] - xy[idx[idx.length - 1]][0] >= gap && lastX - xy[k][0] >= gap) idx.push(k);
    }
    if (xy.length > 1) idx.push(xy.length - 1);

    var svg = '<svg class="dt-svg" width="' + W + '" height="' + H + '" viewBox="0 0 ' + W + ' ' + H + '" aria-hidden="true">';
    ticks.forEach(function (tv) { var y = Y(tv).toFixed(1); svg += '<line class="pc-grid" x1="' + left + '" x2="' + right + '" y1="' + y + '" y2="' + y + '"/>'; });
    idx.forEach(function (i) { var x = xy[i][0].toFixed(1); svg += '<line class="dt-guide" x1="' + x + '" x2="' + x + '" y1="4" y2="' + (bottom + 8) + '"/>'; });
    if (!(m === M.vo2 && V && !V.now)) svg += single ? '<path class="chart-ghost-line" d="' + line + '"/>' : '<path class="chart-line" d="' + line + '"/>';
    var ahead = next && [X(until), (Y(next[0]) + Y(next[1])) / 2], end = on[on.length - 1];
    if (kept && !single) svg += '<path class="chart-ghost-line" d="M' + end[0].toFixed(1) + ' ' + end[1].toFixed(1) + 'H' + X(until).toFixed(1) + '"/>';
    var far = !!ahead && state.hover === xy.length, at = far ? ahead : xy[state.hover];
    if (ahead) { // from the last value (or the last estimate) to the one expected; a range opens as it goes
      var from = end[0].toFixed(1) + ' ' + end[1].toFixed(1), ax = ahead[0].toFixed(1);
      if (next[0] !== next[1]) svg += '<path class="dt-ahead-range" d="M' + from + 'L' + ax + ' ' + Y(next[1]).toFixed(1) + 'V' + Y(next[0]).toFixed(1) + 'Z"/>';
      svg += '<path class="dt-ahead" d="M' + from + 'L' + ax + ' ' + ahead[1].toFixed(1) + '"/><circle class="dt-ahead-ring" cx="' + ax + '" cy="' + ahead[1].toFixed(1) + '" r="' + (far ? 6 : 5) + '"/>';
    }
    var hx = at[0].toFixed(1);
    var guide = '<line class="pc-hover" x1="' + hx + '" x2="' + hx + '" y1="4" y2="' + bottom + '"/>';
    svg = far ? svg.replace('<path class="dt-ahead"', guide + '<path class="dt-ahead"') : svg + guide; // under the ring
    var r = pts.length > 12 ? 4 : 5;
    // Off the line: a lab test is a diamond, a value from elsewhere an empty grey circle
    xy.forEach(function (p, i) {
      var x = p[0].toFixed(1), y = p[1].toFixed(1), k = pts[i][4], q = i === state.hover ? r + 1 : r;
      if (k === 'lab') { svg += '<rect class="pc-dot' + (i === state.hover ? ' is-active' : '') + '" x="' + -q + '" y="' + -q + '" width="' + 2 * q + '" height="' + 2 * q + '" rx="1.5" transform="translate(' + x + ' ' + y + ') rotate(45)"/>'; return; }
      svg += '<circle class="pc-dot' + (k === 'other' ? ' dt-beside' : '') + (i === state.hover ? ' is-active' : '') + '" cx="' + p[0].toFixed(1) + '" cy="' + p[1].toFixed(1) + '" r="' + (i === state.hover ? r + 1 : r) + '"/>';
    });
    svg += '</svg>';

    var html = svg;
    ticks.forEach(function (tv) { html += '<span class="pc-ylabel" style="left:' + (right + (mobile ? 12 : 25)) + 'px;top:' + (Y(tv) - 8).toFixed(1) + 'px">' + esc(m.axis(tv)) + '</span>'; });
    idx.forEach(function (i, n) {
      var cls = 'dt-xlabel' + (idx.length < 2 ? '' : n === 0 ? ' dt-xlabel--start' : n === idx.length - 1 ? ' dt-xlabel--end' : '');
      html += '<span class="' + cls + '" style="left:' + xy[i][0].toFixed(1) + 'px;top:' + labelY + 'px">' + (longSpan ? fMonth(pts[i][0]) : fDay(pts[i][0])) + '</span>';
    });
    if (ahead && ahead[0] - xy[xy.length - 1][0] > (mobile ? 64 : 84)) html += '<span class="dt-xlabel dt-xlabel--end" style="left:' + ahead[0].toFixed(1) + 'px;top:' + labelY + 'px">Prediction</span>'; // with room
    if (kept && X(until) - xy[xy.length - 1][0] > (mobile ? 64 : 84)) html += '<span class="dt-xlabel dt-xlabel--end" style="left:' + X(until).toFixed(1) + 'px;top:' + labelY + 'px">Today</span>';
    var hp = pts[state.hover], tip = far ? [next[2] === 'scan' ? 'At your next scan' : fFull(until), span(m, state.key === 'ftp' ? m.fmt : m.hist), BASED[state.key] || 'Prediction based on your scans'] : [fFull(hp[0]), m.hist(hp[1], hp[0]), hp[2]];
    html += '<div class="tooltip pc-tooltip dt-tooltip" role="status">' +
      '<span class="t1">' + tip[0] + '</span><span class="t2">' + esc(tip[1]) + '</span><span class="t3">' + esc(tip[2]) + '</span></div>';
    chartEl.innerHTML = html;
    // Tooltip next to the selected point, in whichever spot covers the least of the line and the other points
    var tEl = chartEl.querySelector('.dt-tooltip');
    function place() {
      var tw = tEl.offsetWidth, th = tEl.offsetHeight, sp = at;
      var samples = [];
      for (var s = 0; s < on.length - 1; s++) {
        var n = Math.max(1, Math.ceil(Math.abs(on[s + 1][0] - on[s][0]) / 4));
        for (var q = 0; q < n; q++) samples.push([on[s][0] + (on[s + 1][0] - on[s][0]) * q / n, on[s][1] + (on[s + 1][1] - on[s][1]) * q / n, 0]);
      }
      xy.forEach(function (p) { samples.push([p[0], p[1], 1]); });
      if (ahead) for (var z = 1; z <= 20; z++) samples.push([end[0] + (ahead[0] - end[0]) * z / 20, end[1] + (ahead[1] - end[1]) * z / 20, 1]); // nor on what is expected
      var maxL = Math.max(0, right + 8 - tw); // stay inside the plot, clear of the value labels
      var clampL = function (v) { return Math.max(0, Math.min(v, maxL)); };
      var clampT = function (v) { return Math.max(0, Math.min(v, bottom - th)); };
      var cands = [
        [sp[0] - tw - 16, sp[1] - th - 12], [sp[0] + 16, sp[1] - th - 12],
        [sp[0] - tw - 16, sp[1] + 12], [sp[0] + 16, sp[1] + 12],
        [sp[0] - tw / 2, sp[1] - th - 16], [sp[0] - tw / 2, sp[1] + 16]
      ];
      // Dense charts: also try a grid of spots, so the tooltip can move into the nearest empty space
      for (var gl = 0; gl <= maxL; gl += 12) for (var gt = 0; gt <= bottom - th; gt += 8) cands.push([gl, gt]);
      var bestPos = null, bestScore = Infinity;
      cands.forEach(function (c, ci) {
        var l = clampL(c[0]), t = clampT(c[1]), score = ci < 6 ? ci * 0.01 : 0.5;
        var dx = Math.max(l - sp[0], 0, sp[0] - (l + tw)), dy = Math.max(t - sp[1], 0, sp[1] - (t + th));
        score += Math.sqrt(dx * dx + dy * dy) / 40; // stay close to the selected point
        samples.forEach(function (p) {
          if (p[0] > l - 6 && p[0] < l + tw + 6 && p[1] > t - 6 && p[1] < t + th + 6) score += p[2] ? 25 : 1;
        });
        if (sp[0] > l - 14 && sp[0] < l + tw + 14 && sp[1] > t - 14 && sp[1] < t + th + 14) score += 1000; // never cover it
        if (score < bestScore) { bestScore = score; bestPos = [l, t]; }
      });
      tEl.style.left = bestPos[0].toFixed(1) + 'px';
      tEl.style.top = bestPos[1].toFixed(1) + 'px';
    }
    place();
    Promise.resolve().then(place); // again once i18n.js has translated it: in Portuguese it can be wider
    chartEl.style.height = H + 'px';
    chartEl._xy = ahead ? xy.concat([ahead]) : xy;
    chartEl._now = now; chartEl._at = { est: last, other: m === M.vo2 && V ? pts.indexOf(V.other) : -1 }; chartEl._both = on.length < xy.length;
    chartEl.setAttribute('aria-label', m.title + ' progression, ' + pts.length + ' measurements from ' + fFull(pts[0][0]) + ' to ' + fFull(pts[pts.length - 1][0]) + '. Use the arrow keys to move between them.');
  }

  // ---------- Page ----------
  var HIST_SHOWN = 10, HIST_FOLD = 3; // history rows shown before "Show N more", and the fewest it hides: one or two take the room of the button
  // A dashed line of what will be there, as in the other empty states (profiles.js)
  var GHOST = '<svg class="mb-2 block h-[88px] w-full max-w-[420px] fill-none stroke-line-strong stroke-2 [stroke-dasharray:4_6] [stroke-linecap:round]" viewBox="0 0 400 96" preserveAspectRatio="none" aria-hidden="true">' +
    '<path d="M4 80 C 50 80, 70 62, 120 62 S 190 68, 230 46 S 320 34, 396 14" vector-effect="non-scaling-stroke"/></svg>';
  function render(key, again) { // again: the same page, drawn after a change on it
    root = document.querySelector('[data-view="detail"]');
    if (!root || !M[key]) return null;
    if (key === 'vo2') vo2Data();
    var m = M[key], none = !m.data.length;
    if (none && !(key === 'vo2' && window.cdVo2)) { if (!window.__cdRouter) location.replace(LINK(m.parent)); return null; } // no data (e.g. Jason): no detail page
    chartEl = root.querySelector('[data-dt-chart]');
    state.key = key; state.hover = -1;
    state.range = '90d';
    root.querySelectorAll('[data-dt-range] .line-tab').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.value === state.range)); });

    root.querySelector('[data-dt="title"]').textContent = m.title;
    root.querySelector('[data-dt-actions]').innerHTML = key === 'vo2' && window.cdVo2 ? // a menu: Upload lab test or Add by hand
      '<span class="del-more relative max-lg:hidden"><button class="btn btn-lg btn-primary btn-icon-end" type="button" aria-haspopup="menu" aria-expanded="false" data-vo2-menu>Add VO2 max ' + CD_ICON('plus') + '</button></span>' +
      '<span class="del-more relative lg:hidden"><button class="btn btn-lg btn-primary btn-icon-only" type="button" aria-haspopup="menu" aria-expanded="false" aria-label="Add VO2 max" data-vo2-menu>' + CD_ICON('plus') + '</button></span>' : '';
    var back = root.querySelector('[data-dt="back"]');
    back.setAttribute('href', LINK(m.parent));

    var coach = root.querySelector('[data-dt="coach"]');
    coach.hidden = !m.say; // no message: no gap where it would be
    coach.innerHTML = m.say ? '<div class="card arch-why">' + CD_COACH_MARK + '<span class="sr-only">Coach</span><p><span>' + [].concat(m.say).join('</span> <span>') + '</span></p></div>' : '';
    if (window.cdCoachNote) window.cdCoachNote(coach);
    ask(key, again);
    // VO2 max with no value at all: the page says where it comes from. Add VO2 max stays in its place at the top
    var empty = root.querySelector('[data-dt="empty"]');
    empty.hidden = !none;
    empty.innerHTML = none ? '<div class="empty-state-panel">' + GHOST + '<p class="font-title-4-mobile text-body lg:font-title-4">No VO2 max yet</p>' +
      '<p class="max-w-[46ch] font-text-small text-body-muted"><span>We estimate it from your best 5 min on a ride with power.</span> <span>A lab test measures it.</span></p>' +
      '<button class="btn btn-lg btn-secondary mt-2" type="button">Connect a device</button></div>' : '';
    root.querySelectorAll('[data-dt-full]').forEach(function (el) { el.hidden = none; });
    // History: everything since joining CD Coach, newest first. Change is vs the previous entry.
    // A VO2 max the rider added (mine) is always here, with More (Edit, Delete), also from before they joined. It has no
    // change: that is from one estimate to the next.
    var rows = [], seen = false, prev = null;
    m.data.forEach(function (p, i) {
      var mine = !!p[3], old = p[0] < SIGNUP, side = beside(p), was = prev;
      if (!side) prev = p;
      if (old && !mine) return;
      var first = old || side || !was || (!mine && !seen), dec = m.d;
      if (!mine) seen = true;
      if (!first && key === 'vo2' && (p[1] % 1 || was[1] % 1)) dec = 1; // an added value can have a decimal
      rows.unshift('<li class="group flex items-center gap-4 border-b border-line py-4 last:border-b-0 max-sm:grid ' +
        (mine ? 'max-sm:grid-cols-[auto_minmax(0,1fr)_auto] max-sm:items-start' : // on a phone the date and the value stay on one line; where it came from can take two
         'max-sm:grid-cols-[minmax(0,1fr)_auto]') + ' max-sm:gap-x-3 max-sm:gap-y-0.5 max-sm:py-2">' +
        '<span class="w-[120px] flex-none text-body-muted max-sm:col-start-1 max-sm:row-start-2 max-sm:w-auto max-sm:font-text-small max-sm:whitespace-nowrap">' + fFull(p[0]) + '</span>' +
        '<span class="w-[170px] flex-none ' + (p[4] === 'other' ? 'font-text-default text-body-muted' : 'font-text-default-semibold') + ' max-sm:col-start-1 max-sm:row-start-1 max-sm:w-auto max-sm:whitespace-nowrap">' + esc(m.hist(p[1], p[0])) + '</span>' +
        '<span class="w-[80px] flex-none text-body-muted max-sm:col-start-2 max-sm:row-start-1 max-sm:w-auto max-sm:text-right">' + (first ? '—' : signed(p[1] - was[1], dec, m.u)) + '</span>' +
        '<span class="min-w-0 flex-1 truncate text-body-muted max-sm:col-start-2 max-sm:row-start-2 max-sm:text-right max-sm:font-text-small' + (mine ? ' max-sm:whitespace-normal' : '') + '">' + esc(p[2]) + '</span>' +
        // -my-2: 40px round without making the row taller
        (mine ? '<span class="del-more relative -my-2 flex-none max-sm:col-start-3 max-sm:row-span-2 max-sm:row-start-1 max-sm:my-0 max-sm:self-center"><button class="icon-btn" type="button" aria-haspopup="menu" aria-expanded="false" ' +
          'aria-label="More actions for the VO2 max of ' + esc(m.hist(p[1])) + ' on ' + fFull(p[0]) + '" data-vo2-more="' + esc(p[3]) + '">' + CD_ICON('more', 'text-body-subtle') + '</button></span>' : '') +
        '</li>');
    });
    root.querySelector('[data-dt="history"]').textContent = 'History (' + rows.length + ')'; // one text node, as History ({{count}}) in the app
    // In a card, newest first. Past 10 entries the rest fold away under "Show N more", the last row of the list, which opens them
    // with a slide
    var box = root.querySelector('[data-dt-rows]'), more = rows.length - HIST_SHOWN;
    if (more < HIST_FOLD) more = 0;
    box.innerHTML = '<ul>' + rows.slice(0, more ? HIST_SHOWN : rows.length).join('') + '</ul>' + (more ?
      '<div class="dt-more" id="dt-more" data-dt-more><div class="dt-more-inner" inert><ul class="border-t border-line">' + rows.slice(HIST_SHOWN).join('') + '</ul></div></div>' +
      '<button class="show-more" type="button" aria-expanded="false" aria-controls="dt-more" data-dt-more-btn data-more="' + more + '"><span>Show ' + more + ' more</span>' + CD_ICON('chevron-down') + '</button>' : '');

    // Sidebar: highlight the page this metric belongs to
    document.querySelectorAll('[data-sidebar] a').forEach(function (a) {
      var h = (a.getAttribute('href') || '').split('?')[0];
      if (h === LINK(m.parent)) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    });
    document.title = 'Passport · ' + m.title + ' - CD Coach';
    if (!none) renderChart();
    return m.parent;
  }
  window.__renderDetail = render;

  // ---------- Is the estimate close? ----------
  // Asks how close the estimate is to the rider's real VO2 max, so we learn where it is off. One press answers; "far" then
  // asks which way. Only while the estimate is the number (not in the 90 days after a lab test, nor when it is old), once for each one: the
  // answer is kept (vo2.js) and the question is gone the next time the page opens. All its steps are drawn one over the other, so it
  // has the size of the tallest and the page doesn't move from one to the next.
  var askBox = null;
  function askStep(name, title, buttons) {
    return '<div class="ask-step" data-step="' + name + '"><h2 class="font-text-large-semibold text-balance text-body" tabindex="-1" data-ask-title>' + title + '</h2>' +
      '<div class="ask-btns">' + buttons.map(function (b) { return '<button class="btn btn-lg ' + (b[2] || 'btn-secondary') + '" type="button" ' + b[1] + '>' + b[0] + '</button>'; }).join('') + '</div></div>';
  }
  function askShow(name, focus) {
    [].forEach.call(askBox.querySelectorAll('.ask-step'), function (s) { s.classList.toggle('is-on', s.dataset.step === name); s.inert = s.dataset.step !== name; });
    if (focus) askBox.querySelector('.is-on [data-ask-title]').focus({ preventScroll: true });
  }
  function ask(key, again) {
    askBox = root.querySelector('[data-dt-ask]');
    var est = V && V.ride, on = key === 'vo2' && est && V.ask && document.documentElement.dataset.vo2Ask !== 'off';
    if (on && again && !askBox.hidden && askBox.firstElementChild) return; // it stays on the step it is on
    askBox.hidden = !on || !!window.cdVo2.answer(est[0]);
    if (askBox.hidden) { askBox.innerHTML = ''; return; }
    var redo = ['Change answer', 'data-ask-to="start"'];
    askBox.innerHTML = '<div class="ask-steps">' +
      askStep('start', 'Is ' + V.now[1] + ' close to your real VO2 max?', [['It’s close', 'data-answer="close"'], ['It’s far off', 'data-answer="far"'], ['Not sure', 'data-answer="unsure"']]) +
      askStep('far', 'Is it too high or too low?', [['Too high', 'data-way="high"'], ['Too low', 'data-way="low"']]) +
      askStep('close', 'Thanks. This helps improve the estimate.', [redo]) +
      askStep('off', 'Thanks. Do you have a value to compare?', [['Add VO2 max', 'aria-haspopup="dialog" data-vo2-add', 'btn-tertiary'], redo]) +
      askStep('unsure', 'That’s fine. A lab test can tell you.', [redo]) + '</div>';
    askShow('start');
  }
  function answered(e) {
    var b = e.target.closest('button'), est = V && V.ride, d = b && b.dataset;
    if (!b || !est) return;
    if (d.answer) { window.cdVo2.setAnswer({ date: est[0], value: V.now[1], answer: d.answer, way: null }); askShow(d.answer, true); }
    else if (d.way) { window.cdVo2.setAnswer({ date: est[0], value: V.now[1], answer: 'far', way: d.way }); askShow('off', true); }
    else if (d.askTo) { window.cdVo2.setAnswer(null); askShow(d.askTo, true); }
  }

  // ---------- Add or edit a VO2 max ----------
  // Value (ml/kg/min, 20 to 95), date (today until the rider changes it, never later) and where it comes from; under it,
  // what that source does to the rider's number. Save draws the page and the cards again.
  var vo2D = null, vo2Num = null, vo2Date = null, vo2Source = null, vo2Edit = null;
  var realToday = function () { var n = new Date(); return new Date(n.getFullYear(), n.getMonth(), n.getDate()); }; // the real one, not the example data's
  var toDate = function (iso) { var p = iso.split('-'); return new Date(+p[0], p[1] - 1, +p[2]); };
  var toIso = function (d) { return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); };
  function vo2Refresh() {
    if (window.cdRenderCards) window.cdRenderCards();
    if (state.key === 'vo2') render('vo2', true);
    var b = [].filter.call(document.querySelectorAll('[data-vo2-menu]'), function (x) { return x.offsetParent !== null; })[0];
    if (b) b.focus();
  }
  function vo2Upload(opener) { // the values are checked in the same window as every lab test's (lab-check.js), and the test is in Lab tests too
    var up = document.getElementById('upload-modal'), b = document.createElement('button');
    if (!up) return;
    b.hidden = true; b.dataset.open = 'upload-modal'; b.dataset.uploadType = 'vo2'; // the window takes its words from the button that opens it
    document.body.appendChild(b); b.click(); b.remove();
    up.cdOpener = opener;
  }
  function vo2Form(entry, opener) {
    if (!vo2D) {
      vo2D = document.createElement('dialog');
      vo2D.className = 'modal modal-form';
      vo2D.id = 'vo2-modal';
      vo2D.setAttribute('aria-labelledby', 'vo2-modal-title');
      vo2D.innerHTML = '<div class="modal-header"><h2 class="heading-l" id="vo2-modal-title">Add VO2 max</h2>' +
        '<button class="icon-btn modal-close ml-auto" type="button" data-close aria-label="Close">' + CD_ICON('close', 'text-body-subtle') + '</button></div>' +
        '<div class="hdivider" role="presentation"></div>' +
        '<form class="flex flex-col gap-4" novalidate>' +
          '<div class="field"><label class="field-label" for="vo2-value">VO2 max</label>' +
            '<span class="field-unit field-unit-wide"><input class="input" id="vo2-value" type="text" autocomplete="off" required aria-describedby="vo2-value-unit"><span id="vo2-value-unit" translate="no">ml/kg/min</span></span>' +
            '<p class="field-error" id="vo2-value-error" hidden>Enter a VO2 max between 20 and 95</p></div>' +
          '<div class="field"><span class="field-label" id="vo2-date-label">Date</span>' +
            '<button class="input field-date" id="vo2-date" type="button" aria-labelledby="vo2-date-label vo2-date-value"><span id="vo2-date-value" data-date-value></span>' + CD_ICON('calendar', 'text-body-subtle') + '</button></div>' +
          '<div class="field"><span class="field-label" id="vo2-source-label">Source</span>' +
            '<button class="input field-date" id="vo2-source" type="button" aria-labelledby="vo2-source-label vo2-source-value" aria-describedby="vo2-effect"><span id="vo2-source-value" data-select-value></span>' + CD_ICON('chevron-down', 'text-body-subtle') + '</button></div>' +
          // Both are always there, one over the other, so the window keeps its size
          '<div class="dt-turns font-text-small text-body-muted" id="vo2-effect" role="status"><p data-effect="lab">A lab test measures it, so it is your number for 90 days from the test. We keep our estimate beside it.</p>' +
            '<p data-effect="other"></p></div>' +
          '<div class="flex justify-end gap-2"><button class="btn btn-lg btn-ghost" type="button" data-close>Cancel</button>' +
            '<button class="btn btn-lg btn-primary" type="submit" data-vo2-save>Add</button></div>' +
        '</form>';
      document.body.appendChild(vo2D);
      var val = vo2D.querySelector('#vo2-value');
      vo2Num = window.cdNumberField ? window.cdNumberField(val, { decimals: 1, digits: 2 }) : { value: function () { var n = parseFloat(val.value.replace(',', '.')); return isNaN(n) ? null : n; } };
      vo2Date = window.cdDatePicker(vo2D.querySelector('#vo2-date'), { title: 'Date', min: new Date(2000, 0, 1), max: realToday });
      vo2Source = window.cdSelect(vo2D.querySelector('#vo2-source'), { title: 'Source', value: 'Garmin', options: ['Garmin', 'Another watch or app', 'Lab test'].map(function (x) { return { value: x, label: x }; }), onPick: function () { vo2D.cdEffect(); } });
      vo2D.cdEffect = function () { [].forEach.call(vo2D.querySelectorAll('[data-effect]'), function (p) { if ((p.dataset.effect === 'lab') === (vo2Source.value() === 'Lab test')) p.removeAttribute('aria-hidden'); else p.setAttribute('aria-hidden', 'true'); }); };
      vo2D.cdErr = function (bad) {
        vo2D.querySelector('#vo2-value-error').hidden = !bad;
        val.classList.toggle('is-error', bad);
        val.setAttribute('aria-describedby', 'vo2-value-unit' + (bad ? ' vo2-value-error' : ''));
        val.setAttribute('aria-invalid', String(bad));
      };
      vo2D.querySelector('form').addEventListener('submit', function (e) {
        e.preventDefault();
        var v = vo2Num.value(), bad = v === null || v < 20 || v > 95;
        vo2D.cdErr(bad);
        if (bad) { val.focus(); return; }
        window.cdVo2.save({ id: vo2Edit ? vo2Edit.id : null, date: toIso(vo2Date.value()), value: v, source: vo2Source.value() });
        vo2D.cdSaved = true;
        window.cdCloseDialog(vo2D);
      });
      vo2D.addEventListener('close', function () { if (vo2D.cdSaved) { vo2D.cdSaved = false; vo2Refresh(); } });
    }
    vo2Edit = entry;
    var val2 = vo2D.querySelector('#vo2-value');
    vo2D.querySelector('#vo2-modal-title').textContent = entry ? 'Edit VO2 max' : 'Add VO2 max';
    vo2D.querySelector('[data-vo2-save]').textContent = entry ? 'Save' : 'Add';
    val2.value = entry ? String(entry.value) : '';
    val2.dispatchEvent(new Event('input', { bubbles: true })); // the number field reads it (and writes it in the page's language)
    vo2Date.set(entry ? toDate(entry.date) : realToday());
    vo2Source.set(entry ? entry.source : 'Garmin'); // not Lab test: that one changes the number
    vo2D.querySelector('[data-effect="other"]').textContent = window.cdVo2.state().now ? 'It shows beside your number for 90 days from its date. Your number doesn’t change.'
      : 'It’s only here to compare. Your number comes from a ride or a lab test.';
    vo2D.cdEffect();
    vo2D.cdErr(false);
    window.cdOpenDialog(vo2D, opener); // the focus stays on the window: on a phone the keyboard would cover half of it
  }

  // ---------- Events ----------
  var view = document.querySelector('[data-view="detail"]');
  if (view) {
    // Info tooltips: a tap opens or closes them (app.js, for every tooltip)
    view.querySelector('[data-dt-range]').addEventListener('click', function (e) {
      var b = e.target.closest('.line-tab');
      if (!b || !state.key) return;
      state.range = b.dataset.value; state.hover = -1;
      this.querySelectorAll('.line-tab').forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); });
      renderChart();
    });
    var ch = view.querySelector('[data-dt-chart]');
    var nearest = function (clientX, clientY) {
      var r = ch.getBoundingClientRect(), x = clientX - r.left, best = 0;
      // With values to compare off the line, how high the pointer is counts a little too: two can be a day apart
      var y = clientY - r.top, far = function (p) { return Math.abs(p[0] - x) + (ch._both ? Math.abs(p[1] - y) * 0.2 : 0); };
      (ch._xy || []).forEach(function (p, i) { if (far(p) < far(ch._xy[best])) best = i; });
      return best;
    };
    var pick = function (e) { var i = nearest(e.clientX, e.clientY); if (i !== state.hover) { state.hover = i; renderChart(true); } };
    ch.addEventListener('pointermove', pick);
    ch.addEventListener('pointerdown', pick);
    ch.addEventListener('keydown', function (e) {
      var n = (ch._xy || []).length;
      if (!n || (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight')) return;
      e.preventDefault();
      state.hover = Math.max(0, Math.min(n - 1, state.hover + (e.key === 'ArrowRight' ? 1 : -1)));
      renderChart(true);
    });
    // The two values over the chart pick their points in it: the latest and what is expected
    var over = function (e) {
      var part = e.target.closest('.dt-now > div'), i = (ch._xy || []).length - 1;
      if (!part || i < 1 || !root.querySelector('.dt-next')) return;
      if (part.dataset.dtAt) i = ch._at[part.dataset.dtAt]; else if (!part.matches('.dt-next')) i = ch._now;
      if (i !== state.hover) { state.hover = i; renderChart(true); }
    };
    view.querySelector('[data-dt="now"]').addEventListener('pointerover', over);
    view.querySelector('[data-dt="now"]').addEventListener('pointerdown', over);
    // History: Show N more / Show less
    view.addEventListener('click', function (e) {
      var b = e.target.closest('[data-dt-more-btn]');
      if (!b) return;
      var box = view.querySelector('[data-dt-more]'), open = b.getAttribute('aria-expanded') !== 'true';
      box.classList.toggle('is-open', open);
      box.firstElementChild.inert = !open;
      b.setAttribute('aria-expanded', String(open));
      b.firstElementChild.textContent = open ? 'Show less' : 'Show ' + b.dataset.more + ' more';
    });
    // VO2 max: the question about the estimate; Admin tools > VO2 max question shows or hides it
    view.querySelector('[data-dt-ask]').addEventListener('click', answered);
    window.addEventListener('cd-vo2-ask', function () { if (root && state.key === 'vo2') ask('vo2'); });
    // VO2 max: add, edit and delete the values the rider added. Another place can change them too: a report saved (lab-check.js) or
    // deleted (documents.js)
    window.addEventListener('cd-vo2', function (e) {
      if (e.detail.scenario) return; // vo2-scenarios.js draws the page itself
      if (window.cdRenderCards) window.cdRenderCards();
      if (root && !view.hidden && state.key === 'vo2') render('vo2', true);
    });
    view.addEventListener('click', function (e) {
      var add = e.target.closest('[data-vo2-add]');
      if (add) { vo2Form(null, add); return; }
      var menu = e.target.closest('[data-vo2-menu]');
      if (menu) {
        window.cdMore(menu, { title: menu.getAttribute('aria-label') || menu.textContent.trim(), items: [
          { label: 'Upload lab test', icon: 'document', act: function () { vo2Upload(menu); } },
          { label: 'Add manually', icon: 'edit', act: function () { vo2Form(null, menu); } }
        ] });
        return;
      }
      var more = e.target.closest('[data-vo2-more]');
      if (!more || !window.cdVo2) return;
      var x = window.cdVo2.added().filter(function (a) { return a.id === more.dataset.vo2More; })[0];
      if (!x) return;
      // A lab test read from its PDF can only be deleted: it is what the report says. It is also a test in Lab tests, with a page
      var next = window.cdVo2.next(x.id), isTest = x.doc && window.cdLab;
      window.cdMore(more, { title: 'VO2 max of ' + x.value, words: true, items: (isTest ? [{ label: 'See test', icon: 'flask', act: function () { location.href = window.__cdRouter ? '#lab-test/' + x.id : 'lab-test.html?test=' + x.id; } }] : x.doc ? [] : [{ label: 'Edit', icon: 'edit', act: function () { vo2Form(x, more); } }]).concat([
        { label: 'Delete', icon: 'trash', danger: true, act: function () {
          window.cdConfirmDelete({ title: 'Delete this VO2 max?', opener: more,
            html: '<span>The VO2 max of ' + esc(String(x.value)) + ' from ' + fFull(x.date) + (x.doc ? ' will be deleted, with its lab test and PDF.</span>' : ' will be deleted.</span>') + (next === null ? '' : ' <span>Your estimate, ' + next + ', takes its place.</span>'),
            onDelete: function () { window.cdVo2.remove(x.id); vo2Refresh(); } });
        } }
      ]) });
    });
    // Go back: return to where you came from inside the app, otherwise to the metric's page
    view.querySelector('[data-dt="back"]').addEventListener('click', function (e) {
      var inApp = window.__cdPrev || (document.referrer && document.referrer.indexOf(location.origin) === 0);
      if (inApp && history.length > 1) { e.preventDefault(); history.back(); }
    });
    if (window.ResizeObserver) {
      var lastW = 0;
      new ResizeObserver(function () { var w = ch.clientWidth; if (state.key && w && w !== lastW) { lastW = w; renderChart(); } }).observe(ch);
    }
    /*AUTO*/ if (!window.__cdRouter && !document.querySelector('[data-view="coach"]')) render(new URLSearchParams(location.search).get('m') || 'ftp');
  }
})();
