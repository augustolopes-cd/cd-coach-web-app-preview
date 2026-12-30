// The rider's lab tests: what was read from each report, and what can be worked out from it (Augusto, 2026-12-27).
//
// Every lab writes its report its own way, so ALMOST EVERY FIELD CAN BE MISSING. The rule for every page:
// - what the report doesn't say isn't shown: no "–", no 0, nothing made up; the field, the column or the card goes, and the
//   rest closes the gap
// - only these are worked out here, and only from values that are there: w/kg, sodium lost an hour, sweat lost in the test,
//   the difference from the test before, and our zones from LT1 and LT2
// - under the minimum (readable()) there is no test: the PDF stays in Scans & documents, which says so
// - the rider checks what was read before it becomes a test (lab-check.js). check() points at the values that look unusual;
//   it never stops anything
//
// A report (all optional but id, kind, date and doc):
//   kind 'lactate' | 'sweat' | 'vo2' | null (not known) · date · doc (its file) · place, city · test (its name)
//   minutes, watts: how long and how hard (sweat) · temp (°C), humidity (%) · weight: kg on the day
//   Lactate  unit 'w' | 'km/h' (a running test): needed with any "at" · stageMin: minutes a stage
//            stages [{ at (in unit), hr, mmol, effort }] · effortScale [6, 20]
//            lt1, lt2 { at, hr, mmol } · zones [{ name, at: [from, to], hr: [from, to] }] as printed: 3, 5 or 6 of them,
//            null for an open end
//   VO2 max  vo2max (ml/kg/min) · maxWatts, maxHr: the power at VO2 max and the highest heart rate · weight, unit, stageMin as in lactate ·
//            stages [{ at, hr, vo2 }] · lt1, lt2 { at, hr, vo2 }: the ventilatory thresholds, VT1 and VT2 on the page
//            These tests are kept in vo2.js, not here: the same one is the rider's number on the VO2 max page. Uploaded, or
//            deleted, in one place, it is in both. Only those with a report: a value added manually is only in the VO2 max history
//   Sweat    rate (L/h) · sodium, sodiumUnit 'mg/L' | 'mmol/L' · before, after (kg) · drunk (L)
//
//   Uploaded here  uploaded (the day) · guess: the kind its file's name says · read: which example it gives (cases) ·
//            draft: what the rider had changed when they left without saving
//
// window.cdLab: get, docs, tests, readable, latest, series, previous, weight, perKg, due, limits, offered, usable, zoneRows, sodium,
// sodiumLost, sweatLost, liters, vo2Example, band, drink, change, check, date, month, ago, today · add, save, keep: what the rider uploads
// (event "cd-lab") · set, sets, cases, picked, show (Admin tools > Example states > Lab tests and Upload a lab test)
(function () {
  var P = window.CD_P, PROFILE = window.CD_PROFILE || 'augusto', TODAY = '2026-11-23'; // the same "today" as the detail pages

  // ---------- The reports ----------
  // Augusto's three, as a professional team does them (Augusto, 2026-12-28): in-house, and the lactate test always the same way,
  // with the same report, so one can be compared with the other. In April in the season, in October before the next one starts;
  // the sweat test in July, at a camp, before the hot races
  var REPORTS = {
    lactate: {
      kind: 'lactate', date: '2026-10-18', doc: 'Lactate-Test-Augusto-18-10-2026.pdf', place: 'Team lab', city: 'Porto, Portugal', test: 'Step test',
      unit: 'w', stageMin: 4, weight: 60.6, effortScale: [6, 20],
      stages: [[125, 113, 1.1, 8], [150, 121, 1.2, 9], [175, 130, 1.4, 11], [200, 139, 1.9, 12], [225, 153, 2.5, 14], [250, 167, 3.5, 16], [275, 178, 5.1, 18], [300, 187, 8.0, 20]],
      lt1: { at: 205, hr: 142, mmol: 2.0 }, lt2: { at: 258, hr: 171, mmol: 4.0 },
      zones: [
        { name: 'Recovery', at: [null, 164], hr: [null, 125] }, { name: 'Endurance', at: [165, 205], hr: [126, 142] }, { name: 'Tempo', at: [206, 235], hr: [143, 159] },
        { name: 'Threshold', at: [236, 260], hr: [160, 171] }, { name: 'VO2 max', at: [261, null], hr: [172, null] }]
    },
    sweat: {
      kind: 'sweat', date: '2026-07-04', doc: 'Sweat-Test-Augusto-04-07-2026.pdf', place: 'Altitude camp', city: 'Livigno, Italy', test: 'Sweat test',
      minutes: 60, watts: 200, temp: 24, humidity: 50, rate: 1.2, sodium: 1450, sodiumUnit: 'mg/L', before: 60.1, after: 59.5, drunk: 0.6
    },
    // The one before, with the same stages; it stopped one earlier
    'lactate-april': {
      kind: 'lactate', date: '2026-04-18', doc: 'Lactate-Test-Augusto-18-04-2026.pdf', place: 'Team lab', city: 'Porto, Portugal', test: 'Step test',
      unit: 'w', stageMin: 4, weight: 61.3, effortScale: [6, 20],
      stages: [[125, 117, 1.2, 9], [150, 126, 1.3, 10], [175, 135, 1.6, 12], [200, 144, 2.2, 13], [225, 158, 3.0, 15], [250, 172, 4.2, 17], [275, 182, 6.5, 19]],
      lt1: { at: 192, hr: 141, mmol: 2.0 }, lt2: { at: 246, hr: 170, mmol: 4.0 },
      zones: [
        { name: 'Recovery', at: [null, 154], hr: [null, 124] }, { name: 'Endurance', at: [155, 192], hr: [125, 141] }, { name: 'Tempo', at: [193, 224], hr: [142, 158] },
        { name: 'Threshold', at: [225, 246], hr: [159, 170] }, { name: 'VO2 max', at: [247, null], hr: [171, null] }]
    },
    // ---------- Examples of other reports (Admin tools > Example states > Lab tests) ----------
    // Heart rate only, six zones, no stages, no place
    'lactate-heart': {
      kind: 'lactate', date: '2026-10-18', doc: 'Lactate-Report-18-10-2026.pdf', test: 'Step test', lt1: { hr: 142 }, lt2: { hr: 171 },
      zones: [{ name: 'Recovery', hr: [null, 117] }, { name: 'Endurance', hr: [118, 142] }, { name: 'Tempo', hr: [143, 157] }, { name: 'Threshold', hr: [158, 170] },
        { name: 'VO2 max', hr: [171, 180] }, { name: 'Anaerobic', hr: [181, null] }]
    },
    // Done at rest: sodium and nothing else, in mmol/L
    'sweat-sodium': { kind: 'sweat', date: '2026-07-04', doc: 'Sweat-Sodium-04-07-2026.pdf', place: 'Team lab', city: 'Porto, Portugal', test: 'Sodium test at rest', sodium: 40, sodiumUnit: 'mmol/L' },
    // More than four months ago, and stages shorter than in the test before
    'lactate-june': {
      kind: 'lactate', date: '2026-06-20', doc: 'Lactate-Test-Augusto-20-06-2026.pdf', place: 'Team lab', city: 'Porto, Portugal', test: 'Step test',
      unit: 'w', stageMin: 3,
      stages: [[125, 115, 1.1], [150, 123, 1.2], [175, 132, 1.5], [200, 142, 2.1], [225, 155, 2.8], [250, 169, 3.9], [275, 180, 5.9]],
      lt1: { at: 196, hr: 140, mmol: 2.0 }, lt2: { at: 251, hr: 170, mmol: 4.0 },
      zones: [
        { name: 'Recovery', at: [null, 157], hr: [null, 123] }, { name: 'Endurance', at: [158, 196], hr: [124, 140] }, { name: 'Tempo', at: [197, 228], hr: [141, 158] },
        { name: 'Threshold', at: [229, 251], hr: [159, 170] }, { name: 'VO2 max', at: [252, null], hr: [171, null] }]
    },
    // No results found in it
    'no-results': { kind: null, date: '2026-11-21', doc: 'Lab-Report-21-11-2026.pdf' }
  };
  Object.keys(REPORTS).forEach(function (id) {
    var r = REPORTS[id]; r.id = id;
    r.stages = (r.stages || []).map(function (s) { return Array.isArray(s) ? { at: s[0], hr: s[1], mmol: s[2], effort: s[3] } : s; });
  });

  // Which reports the rider has. Prototype: the examples take the place of the usual ones, for the browser tab
  var SETS = {
    full: { ids: ['lactate', 'sweat', 'lactate-april'], label: 'Full reports', go: ['lab-tests'] },
    short: { ids: ['lactate-heart', 'sweat-sodium'], label: 'Short reports', go: ['lab-tests'] },
    old: { ids: ['lactate-june', 'sweat', 'lactate-april'], label: 'Time to test again', go: ['lab-test', 'lactate-june'] },
    none: { ids: ['no-results', 'lactate', 'sweat', 'lactate-april'], label: 'No results found', go: ['documents'] }
  }, set = 'full';
  // What the app finds in the next PDF (Admin tools > Example states > Upload a lab test; the examples are in lab-check.js)
  var CASES = { all: 'Everything read', some: 'Short report', odd: 'Unusual values', empty: 'Nothing read' }, read = 'all';
  try {
    var kept = sessionStorage.getItem('cd-lab-reports'), next = sessionStorage.getItem('cd-lab-read');
    if (SETS[kept]) set = kept;
    if (CASES[next]) read = next;
  } catch (e) {}
  function picked(name) { return name === set || name === read; }
  function show(name) {
    if (CASES[name]) {
      read = name;
      try { sessionStorage.setItem('cd-lab-read', name); } catch (e) {}
      if (window.cdLabCheck) window.cdLabCheck.example(); else location.href = 'lab-tests.html#example';
      return;
    }
    var go = SETS[name].go;
    if (window.cdVo2) window.cdVo2.added().forEach(function (x) { if (x.uploaded) window.cdVo2.remove(x.id); }); // and what was uploaded here goes
    try { sessionStorage.setItem('cd-lab-reports', name); sessionStorage.removeItem(KEY); } catch (e) {}
    if (window.__cdRouter) { location.hash = '#' + go.join('/'); location.reload(); } else location.href = go[0] + '.html' + (go[1] ? '?test=' + go[1] : '');
  }

  // ---------- What the rider uploads ----------
  // Every PDF is kept at once (docs()); it is a test once the rider has checked its values and saved them. Prototype: kept
  // for the browser tab (sessionStorage), for the profile in use
  var KEY = 'cd-lab-added', added = [];
  try { var was = JSON.parse(sessionStorage.getItem(KEY) || 'null'); if (was && was.profile === PROFILE) added = was.list; } catch (e) {}
  function store() { try { sessionStorage.setItem(KEY, JSON.stringify({ profile: PROFILE, list: added })); } catch (e) {} }
  function changed(id) { store(); document.dispatchEvent(new CustomEvent('cd-lab', { detail: { id: id } })); }
  function get(id) { return added.concat(vo2Tests()).filter(function (t) { return t.id === id; })[0] || REPORTS[id] || null; }
  function add(doc, guess) {
    var t = { id: 'upload-' + (added.length + 1) + '-' + Date.now(), kind: null, guess: guess, date: TODAY, uploaded: TODAY, doc: doc, stages: [], read: read };
    added.unshift(t);
    changed(t.id);
    return t;
  }
  function save(id, values) { // the values the rider confirmed: the report is a test from now on
    var t = get(id), i = added.indexOf(t), now = Object.assign({ id: id, doc: t.doc, uploaded: t.uploaded || t.date }, values);
    if (values.kind === 'vo2') { // vo2.js keeps it: it is the rider's VO2 max too
      if (i >= 0) added.splice(i, 1);
      var report = Object.assign({}, values);
      ['kind', 'date', 'vo2max'].forEach(function (k) { delete report[k]; });
      window.cdVo2.save({ id: id, date: values.date, value: values.vo2max, source: 'Lab test', doc: now.doc, uploaded: now.uploaded, report: report });
    } else if (i < 0) added.unshift(now); else added[i] = now;
    changed(id);
  }
  function keep(id, draft) { // left without saving: what was typed waits for them in Scans & documents
    var t = get(id);
    t.draft = draft;
    if (added.indexOf(t) < 0) added.unshift(t);
    store();
  }

  // ---------- Dates ----------
  var MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  var has = function (v) { return v !== null && v !== undefined; };
  function parts(iso) { return iso.split('-').map(Number); }
  function date(iso) { var p = parts(iso); return p[2] + ' ' + MON[p[1] - 1] + ' ' + p[0]; }
  function month(iso) { var p = parts(iso); return MON[p[1] - 1] + ' ' + p[0]; }
  function days(a, b) { return Math.round((Date.parse(b) - Date.parse(a)) / 864e5); }
  function addMonths(iso, n) {
    var p = parts(iso), m = p[1] - 1 + n, y = p[0] + Math.floor(m / 12); m = (m % 12 + 12) % 12;
    var d = Math.min(p[2], new Date(Date.UTC(y, m + 1, 0)).getUTCDate());
    return y + '-' + String(m + 1).padStart(2, '0') + '-' + String(d).padStart(2, '0');
  }
  function ago(iso) {
    var d = days(iso, TODAY), n = function (k, one, many) { return k <= 1 ? one + ' ago' : k + ' ' + many + ' ago'; };
    return d < 1 ? 'just now' : d < 2 ? 'yesterday' : d < 7 ? d + ' days ago' : d < 30 ? n(Math.floor(d / 7), 'a week', 'weeks') : d < 365 ? n(Math.floor(d / 30.4), 'a month', 'months') : n(Math.floor(d / 365), 'a year', 'years');
  }

  // ---------- VO2 max tests ----------
  // Made from vo2.js's (cdVo2.added()), and made again only when one changes, so a test is always the same object.
  // Prototype: the example has the value and this report around it; Augusto's, in November, when the two lactate tests were done.
  // The other riders' reports, and the short ones (Admin tools), say the VO2 max and nothing else
  var RAMP = {
    place: 'Team lab', city: 'Porto, Portugal', test: 'Ramp test', unit: 'w', stageMin: 1, weight: 60.1, maxWatts: 325, maxHr: 189,
    stages: [[100, 103, 25], [125, 110, 29], [150, 118, 34], [175, 127, 38], [200, 137, 43], [225, 148, 47], [250, 160, 52], [275, 171, 58], [300, 181, 63], [325, 188, 66]],
    lt1: { at: 208, hr: 140, vo2: 44 }, lt2: { at: 262, hr: 166, vo2: 55 }
  }, made = {};
  function vo2Example(v) { // the report for a VO2 max of v
    var k = v / 66, r = JSON.parse(JSON.stringify(RAMP));
    r.kind = 'vo2'; r.vo2max = v;
    r.stages = r.stages.map(function (s) { return { at: s[0], hr: s[1], vo2: Math.round(s[2] * k) }; });
    r.lt1.vo2 = Math.round(r.lt1.vo2 * k); r.lt2.vo2 = Math.round(r.lt2.vo2 * k);
    return r;
  }
  function vo2Tests() {
    return !window.cdVo2 ? [] : window.cdVo2.added().filter(function (x) { return x.doc; }).map(function (x) {
      var key = JSON.stringify(x) + set, was = made[x.id];
      if (!was || was.key !== key) made[x.id] = was = { key: key, test: Object.assign({ stages: [] }, x.report || (P || set === 'short' ? {} : vo2Example(x.value)), { id: x.id, kind: 'vo2', date: x.date, doc: x.doc, vo2max: x.value }, x.uploaded ? { uploaded: x.uploaded } : {}) };
      return was.test;
    });
  }

  // ---------- Which tests there are ----------
  function lt(t, k) { return t[k] && (has(t[k].at) || has(t[k].hr)) ? t[k] : null; } // a threshold with a power or a heart rate
  // The least a report needs to have a page: a threshold or the stages; the VO2 max; the sodium or the sweat rate
  function readable(t) { return t.kind === 'lactate' ? !!(lt(t, 'lt1') || lt(t, 'lt2') || t.stages.length) : t.kind === 'sweat' ? has(t.sodium) || has(t.rate) : t.kind === 'vo2' && has(t.vo2max); }
  function docs() { // the ones uploaded here first
    var here = added.concat(vo2Tests()), mine = here.map(function (t) { return t.id; });
    return here.concat(P ? [] : SETS[set].ids.filter(function (id) { return mine.indexOf(id) < 0; }).map(function (id) { return REPORTS[id]; }));
  }
  function tests(kind) { // newest first, without the ones the rider deleted
    return docs().filter(function (t) { return readable(t) && (!kind || t.kind === kind) && !(window.cdDeleted && window.cdDeleted.has('lab', t.id)); })
      .sort(function (a, b) { return a.date < b.date ? 1 : a.date > b.date ? -1 : 0; });
  }
  function latest(kind) { return tests(kind)[0] || null; }
  // The rider's tests of the same kind as this one, newest first (this one too): sweat, lactate on the bike, lactate running
  function series(t) { return tests(t.kind).filter(function (o) { return (o.unit === 'km/h') === (t.unit === 'km/h'); }); }
  // The test before this one, to compare: another VO2 max test, or a lactate test measured in the same unit
  function previous(t) { return t.kind === 'vo2' ? tests('vo2').filter(function (o) { return o.date < t.date; })[0] || null : t.kind === 'lactate' && t.unit ? tests('lactate').filter(function (o) { return o.date < t.date && o.unit === t.unit; })[0] || null : null; }
  function change(t, k) { // how much a threshold moved, in the test's unit, or the VO2 max (k: vo2max); null when one of the two doesn't have it
    var p = previous(t);
    if (k === 'vo2max') return p ? Math.round((t.vo2max - p.vo2max) * 10) / 10 : null;
    var a = lt(t, k), b = p && lt(p, k);
    return a && b && has(a.at) && has(b.at) ? Math.round((a.at - b.at) * 10) / 10 : null;
  }
  // Longer or shorter stages move the thresholds, so the comparison is only a rough one
  function rough(t) { var p = previous(t); return !!p && has(t.stageMin) && has(p.stageMin) && t.stageMin !== p.stageMin; }

  // ---------- What is worked out ----------
  // The weight for w/kg: the report's; if it has none, the closest one the rider logged up to two weeks from the test
  function weight(t) {
    if (has(t.weight)) return { kg: t.weight, from: 'report', date: t.date };
    var best = null;
    (window.CD_WEIGHT || []).forEach(function (w) { var d = Math.abs(days(w[0], t.date)); if (d <= 14 && (!best || d < best.d)) best = { kg: w[1], from: 'log', date: w[0], d: d }; });
    return best;
  }
  function perKg(t, watts) { var w = t.unit === 'w' && has(watts) && weight(t); return w ? watts / w.kg : null; }
  function liters(t) { var w = has(t.vo2max) && weight(t); return w ? t.vo2max * w.kg / 1000 : null; } // the VO2 max in litres a minute, for the whole body
  // Thresholds move with training: test again after 3 to 4 months. Only the latest lactate test asks for it
  function due(t) {
    if (t !== latest('lactate')) return null;
    return { from: month(addMonths(t.date, 3)), over: TODAY > addMonths(t.date, 4), months: Math.floor(days(t.date, TODAY) / 30.4) };
  }
  function sodium(t) { return has(t.sodium) ? (t.sodiumUnit === 'mmol/L' ? Math.round(t.sodium * 23 / 10) * 10 : t.sodium) : null; } // mg/L (1 mmol of sodium: 23 mg)
  function sodiumLost(t) { return has(t.rate) && has(t.sodium) ? Math.round(t.rate * sodium(t) / 10) * 10 : null; } // mg an hour
  function sweatLost(t) { return has(t.before) && has(t.after) && has(t.drunk) ? Math.round((t.before - t.after + t.drunk) * 10) / 10 : null; } // L: 1 kg is 1 L

  // ---------- Zones ----------
  // Ours: Z2 ends at LT1 and Z4 at LT2. The two cuts in between (Z1 up to 80% of LT1 for power and 88% for heart rate, Z3 up to
  // 91% and 93% of LT2) come from one example and A COACH HAS TO CHECK THEM before the app uses them
  function cuts(a, b, low, high) { return [Math.round(a * low), a, Math.round(Math.max(b * high, (a + b) / 2)), b]; }
  // A test gives zones when it has LT1 and LT2, and only for what both have: power, heart rate or the two. Never a running
  // test: it has no power, and the heart rate isn't the same on the bike
  function limits(t) {
    var a = lt(t, 'lt1'), b = lt(t, 'lt2');
    if (!a || !b || t.unit === 'km/h') return null;
    var watts = t.unit === 'w' && has(a.at) && has(b.at), beats = has(a.hr) && has(b.hr);
    if (!watts && !beats) return null;
    // The report's own five zones are used as printed, when they follow the same rule (within 3%); otherwise LT1 and LT2
    var printed = function (key, x, y) {
      var z = t.zones; if (!z || z.length !== 5) return null;
      var ends = z.slice(0, 4).map(function (r) { return r[key] ? r[key][1] : null; });
      return ends.every(has) && Math.abs(ends[1] / x - 1) <= 0.03 && Math.abs(ends[3] / y - 1) <= 0.03 ? ends : null;
    };
    var pw = watts && printed('at', a.at, b.at), pb = beats && printed('hr', a.hr, b.hr), same = (!watts || !!pw) && (!beats || !!pb);
    return { power: watts ? (same ? pw : cuts(a.at, b.at, 0.80, 0.91)) : null, heart: beats ? (same ? pb : cuts(a.hr, b.hr, 0.88, 0.93)) : null, printed: same };
  }
  // The rider can train by the latest one that gives zones, or stay with the one they already chose (zones.js)
  function offered(kind) { return tests(kind).filter(limits)[0] || null; } // kind: lactate or vo2 (VT1 and VT2, by the same rule)
  function usable(t) { return t === offered(t.kind) || (window.cdZones && window.cdZones.inUse() === t) ? limits(t) : null; }
  var NAMES = ['Recovery', 'Endurance', 'Tempo', 'Threshold', 'VO2 max'];
  // The rows of the test's table: the report's zones as they come; with none in it, ours, when they can be worked out
  function zoneRows(t) {
    if (t.zones && t.zones.length) return t.zones;
    var u = usable(t); if (!u) return [];
    var row = function (ends, i) { return ends ? [i ? ends[i - 1] + 1 : null, i < 4 ? ends[i] : null] : null; };
    return NAMES.map(function (n, i) { return { name: n, at: row(u.power, i), hr: row(u.heart, i) }; });
  }

  // ---------- Sweat: how it compares, and what to drink ----------
  // A SPORTS DIETITIAN HAS TO CHECK all of this: the bands, the amounts and the sentences
  var BANDS = { rate: [0.8, 1.5], sodium: [600, 1100], lost: [500, 1200] };
  function band(key, v) { return v < BANDS[key][0] ? 'Low' : v <= BANDS[key][1] ? 'Average' : 'High'; }
  // Without the sweat rate, no ml an hour; without the sodium, no mg. [when, [sentences]]
  function drink(t) {
    var r = has(t.rate) ? t.rate : null, na = sodium(t), out = [['Rides under an hour', ['Water is enough.']]];
    var ml = function (share, max) { return Math.min(max || 1e4, Math.round(r * share * 10) * 100); };
    var mg = has(na) ? (Math.round(na / 2 / 50) * 50).toLocaleString('en-US') : null; // in 500 ml, as salty as the sweat
    if (r !== null || mg) out.push(['Longer rides', [r === null ? 'Put about ' + mg + ' mg of sodium in each 500 ml bottle.'
      : ml(0.5) + '–' + ml(0.67) + ' ml an hour' + (mg ? ', with about ' + mg + ' mg of sodium in each 500 ml bottle.' : '.')]]);
    var hot = []; // up to 80% of what is lost, never more than a litre
    if (r !== null) hot.push(ml(0.8, 1000) === 1000 ? 'Up to 1 litre an hour.' : 'Up to ' + ml(0.8, 1000) + ' ml an hour.');
    if (mg) hot.push('About 90 minutes before you start, drink 500 ml with ' + mg + ' mg of sodium.');
    if (hot.length) out.push(['Hot days (over 25 °C)', hot]);
    var kg = has(t.before) ? t.before : (weight(t) || {}).kg;
    out.push(['After the ride', ['Weigh yourself before and after long rides, and drink 1.25–1.5 litres for every kg you lost.',
      kg ? 'Losing more than ' + (kg * 0.02).toFixed(1) + ' kg (2% of your weight) can cost power.' : 'Losing more than 2% of your weight can cost power.']]);
    out.push(['Don’t overdo it', ['Don’t drink more than you sweat.', 'If you weigh more after a ride than before, you drank too much.']]);
    return out;
  }

  // ---------- Values that look unusual ----------
  // A PDF can be read wrongly (a digit lost, two values swapped). Each finding: { at: the fields it is about, text }. The
  // rider is asked to compare them with the report and can save all the same. A COACH AND A SPORTS DIETITIAN HAVE TO CHECK the ends
  var USUAL = { vo2: [20, 95], hr: [40, 220], sodium: [200, 2300], rate: [0.2, 3.5] };
  function check(t) {
    var out = [], now = new Date(), real = now.getFullYear() + '-' + String(now.getMonth() + 1).padStart(2, '0') + '-' + String(now.getDate()).padStart(2, '0');
    var say = function (at, text) { out.push({ at: at, text: text }); }, off = function (v, ends) { return has(v) && (v < ends[0] || v > ends[1]); };
    if (t.date && t.date > (real > TODAY ? real : TODAY)) say(['date'], 'This date is in the future.');
    if (t.kind === 'sweat') {
      if (off(t.rate, USUAL.rate)) say(['rate'], 'Sweat rate is usually between 0.2 and 3.5 L an hour.');
      if (off(sodium(t), USUAL.sodium)) say(['sodium'], t.sodiumUnit === 'mmol/L' ? 'Sodium is usually between 9 and 100 mmol/L.' : 'Sodium is usually between 200 and 2,300 mg/L.');
      return out;
    }
    var a = t.lt1 || {}, b = t.lt2 || {}, st = t.stages || [], zones = t.zones || [], speed = t.unit === 'km/h', cross = [];
    ['at', 'hr'].forEach(function (k) { if (has(a[k]) && has(b[k]) && a[k] >= b[k]) cross.push('lt1.' + k, 'lt2.' + k); });
    var vo2 = t.kind === 'vo2', best = Math.max.apply(null, st.map(function (s) { return has(s.vo2) ? s.vo2 : -1; }));
    if (vo2 && off(t.vo2max, USUAL.vo2)) say(['vo2max'], 'VO2 max is usually between 20 and 95 ml/kg/min.');
    else if (vo2 && has(t.vo2max) && best > t.vo2max + 1) say(['vo2max'], 'A stage has a higher value than the VO2 max.');
    if (vo2 && off(t.maxHr, USUAL.hr)) say(['maxHr'], 'Heart rate is usually between 40 and 220 bpm.');
    if (cross.length) say(cross, vo2 ? 'VT1 is usually below VT2.' : 'LT1 is usually below LT2.');
    var top = Math.max.apply(null, st.map(function (s) { return has(s.at) ? s.at : -1; }));
    if (top > 0 && has(b.at) && b.at > top) say(['lt2.at'], vo2 ? 'VT2 is above the last stage.' : 'LT2 is above the last stage.');
    var beats = ['lt1', 'lt2'].filter(function (k) { return t[k] && off(t[k].hr, USUAL.hr); }).map(function (k) { return k + '.hr'; });
    if (beats.length) say(beats, 'Heart rate is usually between 40 and 220 bpm.');
    ['at', 'hr'].forEach(function (k) {
      for (var i = 1; i < zones.length; i++) {
        var x = zones[i - 1][k], y = zones[i][k];
        if (x && y && has(x[1]) && has(y[1]) && y[1] <= x[1]) { say(['zones.' + (i - 1) + '.' + k, 'zones.' + i + '.' + k], 'Zone ' + (i + 1) + ' usually ends above zone ' + i + '.'); return; }
      }
    });
    // From one stage to the next the power and the heart rate go up. Lactate can fall in the first ones, so it isn't looked at
    ['at', 'hr'].forEach(function (k) {
      for (var i = 1; i < st.length; i++) if (has(st[i - 1][k]) && has(st[i][k]) && st[i][k] < st[i - 1][k])
        say(['stages.' + (i - 1) + '.' + k, 'stages.' + i + '.' + k], 'The ' + (k === 'hr' ? 'heart rate' : speed ? 'speed' : 'power') + ' falls from stage ' + i + ' to stage ' + (i + 1) + '.');
    });
    return out;
  }

  window.cdLab = {
    get: get, add: add, save: save, keep: keep, docs: docs, tests: tests, readable: readable, latest: latest, series: series, previous: previous, threshold: lt, change: change, rough: rough,
    weight: weight, perKg: perKg, due: due, limits: limits, offered: offered, usable: usable, zoneRows: zoneRows, sodium: sodium, sodiumLost: sodiumLost, sweatLost: sweatLost, liters: liters, vo2Example: vo2Example, band: band, drink: drink,
    check: check, date: date, month: month, ago: ago, today: TODAY, sets: SETS, cases: CASES, picked: picked, show: show
  };
})();
