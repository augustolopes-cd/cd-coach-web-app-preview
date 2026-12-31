// Demo profiles. Augusto Lopes is the default and keeps the data written into each page script.
// Other profiles live here; every script reads window.CD_P (null for the default profile).
// The footer "Profile" select stores the choice per browser (localStorage "cd-profile") and reloads.
(function () {
  var id = 'augusto';
  try { id = localStorage.getItem('cd-profile') || 'augusto'; } catch (e) {}
  if (id === 'joao') id = 'lucia'; // renamed profile

  // The apps the profile has connected, until Profile > Apps changes them (profile.js, for the browser tab). Racing follows them too.
  // timing: who times the outdoor races and gives their results. The name is a stand-in
  var APPS = { augusto: ['intervals', 'strava', 'mywhooshinfo', 'timing'], lucia: ['strava', 'garmin'], new: [] };
  window.CD_TIMING = 'Race timing';
  window.cdApps = function () {
    try { var s = (JSON.parse(sessionStorage.getItem('cd-profile-state') || '{}') || {})[id]; if (s && s.apps) return s.apps; } catch (e) {}
    return (APPS[id] || APPS.augusto).slice();
  };

  // ---------- Lucia Caminos ----------
  // 1.85 m, 65.3 kg, FTP 352 w (5.4 w/kg). Trains almost only indoors (Zwift + structured sessions).
  // Everything below is consistent: FTP = 95% of the 20 min best, BMI from height and weight,
  // InBody values from fat-free mass, power zones from FTP, heart rate zones from threshold HR.
  var KG = 65.3, FTP = 352;
  var lucia = {
    name: 'Lucia Caminos', ftp: FTP, kg: KG, photo: null,
    border: 'zones', // avatar border by default (Augusto keeps the squircle)
    unlocked: ['podium'], // earned borders (has won a race)

    // ----- Power profile -----
    pp: {
      axis: [300, 1100],
      data: {
        l90: [1030, 870, 685, 540, 425, 382, 370, 348],
        y1: [1065, 890, 700, 552, 432, 388, 374, 352],
        best: [1095, 915, 720, 565, 440, 395, 379, 356]
      },
      bestDate: ['Feb 2026', 'Feb 2026', 'Mar 2026', 'Mar 2026', 'Oct 2026', 'Oct 2026', 'Oct 2026', 'Sep 2026'],
      lthr: 171, maxhr: 191
    },

    // ----- Cards (You, Fitness, Body composition) -----
    metrics: {
      ftp: { label: 'FTP', updated: '5 days ago', value: FTP + ' w', secondary: (FTP / KG).toFixed(1) + ' w/kg', chart: true,
        desc: 'Your FTP is 352 w (5.4 w/kg), built almost entirely on the trainer. Structured indoor blocks have added 18 w since June.' },
      vo2: { label: 'Estimated VO2 max', updated: '4 days ago', value: '71', chart: true,
        desc: 'A VO2 max of 71 is excellent for an amateur and fits your 5.4 w/kg threshold. Your indoor VO2 max sessions have nudged it up this autumn.' },
      weight: { label: 'Weight', updated: 'today', value: '65.3 kg', chart: true,
        desc: 'You are at 65.3 kg, light for 1.85 m. Your weight has been steady all autumn, which is ideal while you build power indoors.' },
      bodyfat: { label: 'Body fat', updated: '3 weeks ago', value: '9.8%', chart: true,
        desc: 'At 9.8%, your body fat is lean and healthy for a tall endurance rider. There is no need to chase a lower number.' },
      lean: { label: 'Lean mass', updated: '3 weeks ago', value: '55.0 kg', chart: true,
        desc: 'Lean muscle mass is 55.0 kg and has held steady since summer. One strength session a week keeps it there through the indoor season.' },
      inbody: { label: 'InBody score', updated: '3 weeks ago', value: '84' },
      bmi: { label: 'Body mass index', updated: '3 weeks ago', value: '19.1' },
      smm: { label: 'Skeletal muscle mass', updated: '3 weeks ago', value: '32.9 kg' },
      ecw: { label: 'ECW ratio', updated: '3 weeks ago', value: '0.376' },
      tbw: { label: 'Total body water', updated: '3 weeks ago', value: '43.2 L' },
      protein: { label: 'Protein', updated: '3 weeks ago', value: '11.7 kg' },
      minerals: { label: 'Minerals', updated: '3 weeks ago', value: '4.0 kg' }
    },

    // ----- Detail pages: raw logs (the last point of every series matches its card) -----
    detail: {
      signup: '2026-06-02', height: 1.85,
      cards: { lean: 55.0, smm: 32.9, tbw: 43.2, protein: 11.7, minerals: 4.0 },
      weight: [
        ['2025-03-01', 66.8, 'From your health data'], ['2025-06-14', 66.2, 'InBody scan'], ['2025-09-20', 65.9, 'InBody scan'],
        ['2025-12-13', 66.9, 'InBody scan'], ['2026-02-14', 66.5, 'From your health data'], ['2026-03-21', 66.1, 'InBody scan'],
        ['2026-05-23', 65.6, 'InBody scan'], ['2026-06-03', 65.7, 'Original weight'], ['2026-07-11', 65.4, 'InBody scan'],
        ['2026-08-22', 65.2, 'InBody scan'], ['2026-09-26', 65.5, 'InBody scan'], ['2026-11-01', 65.4, 'InBody scan'],
        ['2026-11-23', 65.3, 'From your health data']
      ],
      scans: [
        ['2025-06-14', 10.6, 0.378, 81], ['2025-09-20', 10.3, 0.377, 82], ['2025-12-13', 11.2, 0.379, 80], ['2026-03-21', 10.7, 0.378, 81],
        ['2026-05-23', 10.2, 0.377, 82], ['2026-07-11', 10.0, 0.376, 83], ['2026-08-22', 9.9, 0.376, 83], ['2026-09-26', 10.1, 0.377, 83],
        ['2026-11-01', 9.8, 0.376, 84]
      ],
      ftp: [
        ['2025-02-08', 318, 'Imported from Zwift'], ['2025-04-12', 326, 'Imported from Zwift'], ['2025-06-21', 331, 'Imported from Zwift'],
        ['2025-09-06', 329, 'Imported from Zwift'], ['2025-11-22', 334, 'Imported from Zwift'], ['2026-01-24', 338, 'Imported from Zwift'],
        ['2026-03-28', 341, 'Imported from Zwift'], ['2026-05-16', 336, 'Imported from Zwift'], ['2026-06-03', 334, 'Original FTP'],
        ['2026-07-04', 338, 'Ramp test'], ['2026-08-08', 342, 'From a ride'], ['2026-09-12', 345, 'Ramp test'],
        ['2026-10-10', 348, 'From a ride'], ['2026-11-18', 352, 'Ramp test']
      ],
      vo2: [
        ['2025-03-01', 66, 'Best 5 min, 402 w', 402], ['2025-06-07', 67, 'Best 5 min, 407 w', 407], ['2025-09-13', 67, 'Best 5 min, 406 w', 406],
        ['2025-12-06', 66, 'Best 5 min, 404 w', 404], ['2026-02-21', 68, 'Best 5 min, 412 w', 412], ['2026-05-02', 68, 'Best 5 min, 411 w', 411],
        ['2026-06-03', 68, 'Original VO2 max', 410], ['2026-07-18', 69, 'Best 5 min, 413 w', 413], ['2026-08-29', 69, 'Best 5 min, 414 w', 414],
        ['2026-10-03', 70, 'Best 5 min, 419 w', 419], ['2026-11-07', 70, 'Best 5 min, 420 w', 420], ['2026-11-19', 71, 'Best 5 min, 425 w', 425]
      ],
      text: {
        ftp: { trend: 'up', next: [356, 356, 'month'],
          say: 'You’re getting stronger: the indoor blocks have given you <strong>18 w</strong> since June. At <strong>5.4 w/kg</strong> every extra watt counts for a lot, so see this block through to the end.' },
        vo2: { trend: 'up', next: [71, 72, 'month'],
          say: 'Your VO2 max sessions are paying off: you’re up <strong>3 points</strong> since June, and <strong>71</strong> is excellent for an amateur. The gains get smaller from here, so keep these sessions in your plan.' },
        weight: { trend: 'flat', next: [65.2, 65.8, 'month'],
          say: 'Your weight has been steady all autumn, and that’s just what you want while you build power indoors. It’s normal to go up a little over the holidays, so don’t worry about it.' },
        bodyfat: { trend: 'down', next: [9.7, 9.7, 'scan'],
          say: 'You don’t need a lower number. <strong>9.8%</strong> is already close to the lowest it should go, and going under it would cost you power and recovery.' },
        lean: { trend: 'flat', next: [55, 55, 'scan'],
          say: 'You’ve held on to your muscle since the summer. One strength session a week is enough to keep it through the indoor season.' },
        inbody: { trend: 'up', next: [84, 85, 'scan'] },
        bmi: { trend: 'flat', next: [19, 19.2, 'scan'] },
        smm: { trend: 'flat', next: [32.9, 32.9, 'scan'] },
        ecw: { trend: 'flat', next: [0.375, 0.378, 'scan'] },
        tbw: { trend: 'flat', next: [43, 43, 'scan'] },
        protein: { trend: 'flat', next: [11.7, 11.7, 'scan'] },
        minerals: { trend: 'flat', next: [4, 4, 'scan'] }
      }
    },


    // ----- Archetype -----
    archetype: { name: 'Time trialist', match: 91,
      all: [['Time trialist', 91], ['All-rounder', 86], ['Climber', 80], ['Puncheur', 58], ['Sprinter', 31]],
      // Why it matches (You, beside the archetype; Coach writes it): from the power profile's bests and the weight
      why: 'You’re a time trialist because you hold <strong>5.5 w/kg</strong> for an hour, close to your 20-minute power. Time trials are where you’re strongest.' },
    level: '<b class="font-semibold text-body">8 w</b> to Elite',

    // ----- Bike fits: two Colnagos (newest first) -----
    body: { femur: 470, tibia: 465, torso: 578, upperArm: 320, forearm: 362, head: 102 },
    fits: {
      tt: {
        kind: 'TT bike', bike: 'Colnago TT1', size: 'Bike size L', location: 'Cyclos Bike Studio', city: 'Coimbra, Portugal',
        date: '2 Nov 2026', ago: '3 weeks ago', doc: 'Bike-Fit-Lucia-02-11-2026.pdf', uploaded: 'Uploaded 3 weeks ago',
        G: { cockpit: 'aero', stack: 540, reach: 445, hta: 73, sta: 78, ht: 135, st: 520, cs: 405, bbDrop: 70, forkOffset: 45, wheel: 340, rim: 262, disc: true,
          saddleH: 772, saddleFwd: 100, saddleBack: 140, tilt: -1.5, stem: 100, stemAngle: -17, spacers: 20, headset: 8, stemClamp: 40, crank: 170,
          padX: 475, padY: 642, extLen: 360, extAngle: 12 },
        hipOff: [8, 48], headOff: [138, 74]
      },
      road: {
        kind: 'Road bike', bike: 'Colnago V4Rs', size: 'Bike size 550', location: 'ProjectoPEDAL', city: 'Porto, Portugal',
        date: '20 Jul 2026', ago: '4 months ago', doc: 'Bike-Fit-Lucia-20-07-2026.pdf', uploaded: 'Uploaded 4 months ago',
        G: { cockpit: 'drop', stack: 575, reach: 393, hta: 73, sta: 73.5, ht: 160, st: 540, cs: 408, bbDrop: 70, forkOffset: 45, wheel: 340, rim: 300,
          saddleH: 776, saddleFwd: 138, saddleBack: 130, tilt: -1.0, stem: 120, stemAngle: -17, spacers: 10, headset: 8, stemClamp: 40, crank: 175 },
        hipOff: [-14, 48], headOff: [122, 116]
      }
    },
    fitCards: [
      ['tt', '3 weeks ago', 'Cyclos Bike Studio', 'TT bike', 'Colnago TT1'],
      ['road', '4 months ago', 'ProjectoPEDAL', 'Road bike', 'Colnago V4Rs']
    ]
  };


  // ---------- Jason Duval (new user) ----------
  // Signed up on 4 Nov 2026 and has not ridden with CD Coach yet. The only data is the FTP he gave when he created
  // his account, so every other part of the Passport shows its empty state.
  var jason = {
    name: 'Jason Duval', ftp: 230, kg: null, photo: null, empty: true,
    pp: { axis: [0, 1], data: { l90: [], y1: [], best: [] }, bestDate: [], lthr: null, maxhr: null },
    metrics: {
      ftp: { label: 'FTP', updated: 'From sign-up', value: '230 w', chart: true,
        desc: 'Your starting FTP, from when you created your CD Coach account. Do an FTP test or ride with a power meter to keep it up to date.' },
      vo2: { label: 'VO2 max' }, // no value yet, until a lab test is added: app.js, vo2Card
      weight: { label: 'Weight', empty: { text: 'Add your weight to see your FTP in w/kg.', cta: 'Add weight' } },
      bodyfat: { label: 'Body fat', empty: { text: 'Comes from an InBody scan.', cta: 'Upload scan', open: 'upload-modal', type: 'inbody' } },
      lean: { label: 'Lean mass', empty: { text: 'Comes from an InBody scan.', cta: 'Upload scan', open: 'upload-modal', type: 'inbody' } }
    },
    detail: {
      signup: '2026-11-04', height: null, cards: {}, weight: [], scans: [], vo2: [],
      ftp: [['2026-11-04', 230, 'Original FTP']],
      text: { ftp: { trend: 'flat', next: null,
        say: 'This is the FTP you gave when you signed up, so it’s only your starting point. Do an FTP test or ride with a power meter, and I’ll keep it up to date for you.' } }
    },
    archetype: null, level: null,
    fits: {}, fitCards: []
  };

  var PROFILES = { augusto: null, lucia: lucia, new: jason };
  if (!(id in PROFILES)) id = 'augusto';
  window.CD_PROFILE = id;
  // The chats Coach opened that the rider has not read yet: the count on Coach in the navigation (app.js) and the dots in
  // the chat list (coach.js). Prototype: every refresh shows them as new again (Augusto, 2026-12-12). The
  // artifact keeps what was read in memory; the separate pages in sessionStorage, to go from page to page, until a refresh.
  window.cdNewChats = (function () {
    var KEY = 'cd-chat-read:' + id, ids = { augusto: ['wellness-1-dec', 'missed-z2'] }[id] || [], read = {};
    var keep = !window.__cdRouter, nav = performance.getEntriesByType('navigation')[0];
    try {
      if (!keep || (nav && nav.type === 'reload')) sessionStorage.removeItem(KEY);
      else read = JSON.parse(sessionStorage.getItem(KEY)) || {};
    } catch (e) {}
    var has = function (c) { return ids.indexOf(c) >= 0 && !read[c]; };
    return {
      has: has,
      count: function () { return ids.filter(has).length; },
      read: function (c) {
        if (!has(c)) return;
        read[c] = 1;
        try { if (keep) sessionStorage.setItem(KEY, JSON.stringify(read)); } catch (e) {}
        document.dispatchEvent(new Event('cd-new-chats'));
      }
    };
  })();
  window.CD_P = PROFILES[id];

  // ---------- The logs behind the metrics: one source for the cards (app.js) and the detail pages (detail.js) ----------
  var AUGUSTO_LOGS = {
    cards: { lean: 53.2, smm: 30.4, tbw: 41.2, protein: 11.3, minerals: 3.6 }, // InBody values, worked out from fat-free mass: today's
    // Weight: Apple Health + InBody scans (scan days carry the scan weight)
    weight: [
      ['2025-03-08', 61.6, 'From your health data'], ['2025-06-14', 61.2, 'InBody scan'], ['2025-09-13', 62.0, 'InBody scan'],
      ['2025-11-15', 62.8, 'InBody scan'], ['2025-12-20', 62.9, 'From your health data'], ['2026-01-17', 63.1, 'InBody scan'],
      ['2026-02-21', 62.6, 'From your health data'], ['2026-03-14', 62.0, 'InBody scan'], ['2026-04-18', 61.3, 'From your health data'],
      ['2026-05-09', 60.9, 'InBody scan'], ['2026-06-27', 60.2, 'InBody scan'], ['2026-07-20', 59.6, 'From your health data'],
      ['2026-08-01', 59.8, 'InBody scan'], ['2026-08-16', 60.6, 'Original weight'], ['2026-08-29', 61.0, 'InBody scan'],
      ['2026-09-19', 61.4, 'InBody scan'], ['2026-10-10', 60.9, 'InBody scan'], ['2026-10-24', 60.4, 'InBody scan'],
      ['2026-11-09', 60.1, 'InBody scan'], ['2026-11-22', 60.0, 'From your health data']
    ],
    // InBody scans: date, body fat %, ECW ratio, InBody score (the rest is derived from weight + body fat)
    scans: [
      ['2025-06-14', 7.4, 0.378, 84], ['2025-09-13', 7.9, 0.379, 83], ['2025-11-15', 8.6, 0.381, 81], ['2026-01-17', 9.1, 0.380, 80],
      ['2026-03-14', 8.4, 0.377, 82], ['2026-05-09', 7.6, 0.375, 85], ['2026-06-27', 7.0, 0.374, 86], ['2026-08-01', 6.8, 0.373, 87],
      ['2026-08-29', 7.3, 0.376, 85], ['2026-09-19', 7.6, 0.377, 84], ['2026-10-10', 7.2, 0.375, 86], ['2026-10-24', 6.8, 0.373, 87],
      ['2026-11-09', 6.5, 0.372, 88]
    ],
    ftp: [
      ['2025-02-15', 233, 'Imported from Strava'], ['2025-05-10', 242, 'Imported from Strava'], ['2025-07-19', 246, 'Imported from Strava'],
      ['2025-10-25', 236, 'Imported from Strava'], ['2026-01-17', 234, 'Imported from Strava'], ['2026-03-21', 239, 'Imported from Strava'],
      ['2026-05-16', 244, 'Imported from Strava'], ['2026-06-27', 248, 'Imported from Strava'], ['2026-08-16', 238, 'Original FTP'],
      ['2026-09-13', 241, 'From a ride'], ['2026-09-30', 243, 'From a ride'], ['2026-10-15', 246, 'From another source'],
      ['2026-10-26', 248, 'From a ride'], ['2026-11-02', 250, 'From a ride']
    ],
    vo2: [
      ['2025-03-15', 60, 'Best 5 min, 296 w', 296], ['2025-06-21', 61, 'Best 5 min, 303 w', 303], ['2025-09-20', 60, 'Best 5 min, 298 w', 298],
      ['2025-12-13', 59, 'Best 5 min, 292 w', 292], ['2026-02-14', 60, 'Best 5 min, 297 w', 297], ['2026-04-11', 62, 'Best 5 min, 308 w', 308],
      ['2026-06-06', 62, 'Best 5 min, 309 w', 309], ['2026-07-25', 62, 'Best 5 min, 305 w', 305], ['2026-08-16', 62, 'Original VO2 max', 307],
      ['2026-08-30', 62, 'Best 5 min, 306 w', 306], ['2026-09-10', 60, 'Best 5 min, 294 w', 294], ['2026-09-24', 60, 'Best 5 min, 293 w', 293],
      ['2026-10-08', 60, 'Best 5 min, 292 w', 292], ['2026-10-22', 62, 'Best 5 min, 303 w', 303], ['2026-11-05', 62, 'Best 5 min, 304 w', 304],
      ['2026-11-21', 63, 'Best 5 min, 307 w', 307]
    ]
  };
  window.CD_LOGS = window.CD_P ? window.CD_P.detail : AUGUSTO_LOGS;
  window.CD_WEIGHT = window.CD_LOGS.weight; // lab-data.js: the weight closest to a test
  // A metric's entries of the last 90 days, [date, value], as the detail page's "90 days" (at least the last two)
  var TODAY = Date.parse('2026-11-23');
  window.cdMetricLog = function (key) {
    var L = window.CD_LOGS, rows = [];
    var kg = function (d) { for (var i = 0; i < L.weight.length; i++) if (L.weight[i][0] === d) return L.weight[i][1]; return 0; };
    var ffm = function (s) { return kg(s[0]) * (1 - s[1] / 100); };
    if (key === 'ftp' || key === 'weight') rows = L[key];
    else if (key === 'vo2') rows = window.cdVo2 ? window.cdVo2.main() : L.vo2; // with the rider's lab tests (vo2.js)
    else if (key === 'bodyfat') rows = L.scans;
    else if (key === 'lean') rows = L.scans.map(function (s) { return [s[0], Math.round(L.cards.lean * ffm(s) / ffm(L.scans[L.scans.length - 1]) * 10) / 10]; });
    var near = rows.filter(function (r) { return TODAY - Date.parse(r[0]) <= 90 * 864e5; });
    return near.length < 2 ? rows.slice(-2) : near;
  };
  // Monotone cubic (Fritsch-Carlson): smooth, never overshoots between measurements
  window.cdSmoothPath = function (pts) {
    var n = pts.length, d = [], m = [], i;
    if (n < 2) return '';
    for (i = 0; i < n - 1; i++) d.push((pts[i + 1][1] - pts[i][1]) / (pts[i + 1][0] - pts[i][0]));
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
  };

  var P = window.CD_P;
  if (!P) return;

  // ---------- Page text that lives in the markup ----------
  function all(sel, fn) { document.querySelectorAll(sel).forEach(fn); }
  all('.account-text .name', function (el) { el.textContent = P.name; });
  all('.account-text .ftp', function (el) { el.textContent = 'FTP: ' + P.ftp + ' w'; });
  if (P.photo) all('img[data-avatar]', function (el) {
    el.setAttribute('src', P.photo);
    if (el.dataset.avatar !== 'header') el.classList.add('is-cover');
    el.setAttribute('alt', el.dataset.avatar !== 'header' ? '' : el.getAttribute('alt') || '');
  });
  var A = P.archetype;
  if (A) {
  all('[data-arch="match"]', function (el) { el.textContent = A.match + '% match'; });
  all('[data-arch="name"]', function (el) { el.textContent = A.name; });
  all('[data-arch="info"]', function (el) { el.setAttribute('aria-label', 'What is the ' + A.name + ' archetype?'); });
  all('[data-pp="value"]', function (el) {
    el.innerHTML = '<p class="font-title-3-mobile tabular-nums"><span>' + P.ftp + '</span><span class="ml-1 font-text-default-semibold text-body-subtle" translate="no">w</span></p><span class="tag tag-outline">' + (P.ftp / P.kg).toFixed(1) + ' w/kg</span>';
  });
  all('[data-pp="level-text"]', function (el) { el.innerHTML = P.level; });
  all('[data-panel-text]', function (el) {
    if (/threshold HR/.test(el.textContent)) el.textContent = 'Based on threshold HR of ' + P.pp.lthr + ' bpm and max HR of ' + P.pp.maxhr + ' bpm';
    else if (/^Based on current FTP/.test(el.textContent)) el.textContent = 'Based on current FTP of ' + P.ftp + ' w';
  });
  all('[data-arch-why-text]', function (el) { el.innerHTML = A.why; });
  all('#archetype-modal .arch-list', function (el) {
    el.innerHTML = A.all.map(function (a, i) {
      return '<li class="arch-row' + (i === 0 ? ' is-top' : '') + '"><span class="arch-name">' + a[0] + '</span>' +
        '<span class="arch-bar" aria-hidden="true"><i style="width:' + a[1] + '%"></i></span><span class="arch-pct">' + a[1] + '%</span></li>';
    }).join('');
  });

  } else {
    // ---------- Empty states: a new rider with only the starting FTP ----------
    // One empty state per section: say what is missing, why it matters and the one action that fills it.
    var GHOST_CURVE = '<svg class="mb-2 block h-[88px] w-full max-w-[420px] fill-none stroke-line-strong stroke-2 [stroke-dasharray:4_6] [stroke-linecap:round]" viewBox="0 0 400 96" preserveAspectRatio="none" aria-hidden="true">' +
      '<path d="M4 12 C 40 16, 72 46, 132 62 S 292 84, 396 88" vector-effect="non-scaling-stroke"/></svg>';
    var GHOST_LEVELS = (function () {
      var r = '';
      for (var row = 0; row < 4; row++) for (var c = 0; c < 6; c++) r += '<rect x="' + (c * 68) + '" y="' + (row * 20) + '" width="60" height="6" rx="3"/>';
      return '<svg class="mb-2 block h-[66px] w-full max-w-[420px] fill-surface-muted" viewBox="0 0 400 66" aria-hidden="true">' + r + '</svg>';
    })();
    var ES = function (title, text, cta, o) {
      o = o || {};
      return '<div class="' + (o.panel ? 'empty-state-panel' : 'empty-state') + '">' + (o.ghost || '') +
        '<p class="font-title-4-mobile text-body lg:font-title-4">' + title + '</p><p class="max-w-[46ch] font-text-small text-body-muted">' + text + '</p>' +
        (cta ? '<button class="btn btn-lg btn-secondary mt-2" type="button"' + (o.open ? ' data-open="' + o.open + '"' : '') + (o.type ? ' data-upload-type="' + o.type + '"' : '') + '>' + cta + '</button>' : '') + '</div>';
    };
    // Archetype: unlocks after a few rides
    all('[data-arch="info"], [data-arch-why]', function (el) { el.remove(); });
    all('[data-arch="match"]', function (el) { el.textContent = 'No match yet'; el.classList.replace('tag-success', 'tag-neutral'); });
    all('[data-arch="name"]', function (el) { el.textContent = 'No archetype yet'; });
    // Power profile
    all('[data-pp="value"]', function (el) { el.innerHTML = '<p class="font-title-3-mobile tabular-nums"><span>' + P.ftp + '</span><span class="ml-1 font-text-default-semibold text-body-subtle" translate="no">w</span></p>'; });
    all('[data-pp="level-text"]', function (el) { el.textContent = 'Your starting FTP. Add your weight to see it in w/kg and how you compare with other riders.'; });
    all('#ladder', function (el) { el.outerHTML = ES('No comparison yet', 'Riders are compared by FTP per kilo, so this needs your weight.', 'Add weight'); });
    all('[data-pc-card]', function (el) {
      el.replaceChildren(el.querySelector('h2')); // its name; the tabs have nothing to change
      el.insertAdjacentHTML('beforeend', ES('No power data yet', 'Your best power for every duration, from 5 seconds to an hour, shows here after your first rides with power.', 'Connect a device', { ghost: GHOST_CURVE }));
    });
    all('[data-pp="levels"]', function (el) {
      el.replaceChildren(el.querySelector('h2')); // its name; the tabs have nothing to change
      el.insertAdjacentHTML('beforeend', ES('No efforts to compare yet', 'Each effort is scored against all riders once you have rides with power.', 'Connect a device', { ghost: GHOST_LEVELS }));
    });
    all('#power-zones', function (el) { var t = el.closest('[data-panel]').querySelector('[data-panel-text]'); if (t) t.textContent = 'Based on your starting FTP of ' + P.ftp + ' w'; });
    all('#hr-zones', function (el) {
      var panel = el.closest('[data-panel]'), t = panel.querySelector('[data-panel-text]'), box = el.parentNode;
      if (t) t.remove();
      box.outerHTML = ES('No heart rate zones yet', 'Heart rate zones are based on your threshold heart rate. Do a 20-minute test or connect a heart rate monitor.', 'Add threshold heart rate');
    });
    // Body composition: one empty state for the whole page (everything comes from the same scan)
    all('[data-metrics="weight,bodyfat,lean"]', function (el) {
      el.outerHTML = ES('No body composition data yet', 'Upload an InBody scan to see your weight, body fat, lean muscle mass and more, and how they change over time.', 'Upload scan', { panel: true, open: 'upload-modal', type: 'inbody' });
    });
    all('[data-metrics^="inbody"]', function (el) { var s = el.closest('section'); if (s) s.remove(); });
    // Bike fits
    all('.bf-list-cards', function (el) {
      el.outerHTML = ES('No bike fits yet', 'Upload the PDF from your bike fit to see your position and every measurement drawn on your bike.', 'Upload bike fit', { panel: true, open: 'upload-modal', type: 'bikefit' });
    });
  }

  // Bike fits list
  var base = window.__cdRouter ? '#bike-fit-detail/' : 'bike-fit-detail.html?fit=';
  all('.bf-list-cards', function (el) {
    el.innerHTML = P.fitCards.map(function (c) {
      return '<a class="card relative flex flex-col gap-3 p-4 text-inherit transition-transform duration-(--duration-base) ease-enter hover:scale-(--scale-hover) active:scale-(--scale-press) active:duration-(--duration-instant) focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus motion-reduce:transform-none motion-reduce:transition-none" data-card href="' + base + c[0] + '" aria-label="' + c[4] + ', bike fit at ' + c[2] + '. View details">' +
        '<div class="flex h-5 min-w-0 flex-wrap items-center gap-x-2 gap-y-5 overflow-hidden pr-5"><h2 class="max-w-full flex-none truncate font-label text-body-muted">' + c[3] + '</h2><span class="flex h-5 flex-none items-center gap-2"><span class="h-4 w-px flex-none bg-line-strong"></span><span class="whitespace-nowrap font-caption-default-semibold">' + c[1] + '</span></span></div>' +
        '<div class="flex min-w-0 flex-col gap-1"><p class="font-title-4-mobile lg:font-title-4">' + c[4] + '</p><p class="font-caption-default text-body-muted">' + c[2] + '</p></div>' +
        '<span class="card-arrow" aria-hidden="true">' + CD_ICON('chevron-right') + '</span></a>';
    }).join('');
  });
})();
