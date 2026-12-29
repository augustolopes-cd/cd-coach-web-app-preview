// VO2 max: how it compares with people of the same sex and age, and the values the rider adds.
//
// Compared with reference values for healthy adults, by sex and decade of age (mean and SD of VO2 max in ml/kg/min,
// rounded from the HUNT fitness study, Norway). A normal curve gives the share of people above the rider: "Top 2%".
// Fitness age: the age at which the average person of the same sex has the rider's VO2 max (between the decades'
// middle ages, 25 to 75). Above the average 25-year-old it only says "fitter than the average 20-year-old".
// A lab test with its report (doc) is also a test in Lab tests, with everything else the report has (report): lab-data.js reads it
// from here, so the two pages always have the same one.
// Prototype only: the app will get the rider's date of birth and sex from their profile (onboarding).
//
// Three kinds of value (Augusto, 2026-12-28):
// - A lab test, uploaded or added manually: the real value. For 90 days from the test it is the rider's number, "VO2 max",
//   and no ride changes it.
// - The estimate from the rides (the best 5-min power), worked out again with each all-out 5 min and never edited. While a test
//   leads it is shown beside it, higher or lower. With no test in 90 days it is the number, "Estimated VO2 max". The two
//   are never mixed.
// - Any other value (Garmin, another watch or app): it never changes the number. The latest one is shown beside it for 90 days from
//   its date, to compare; after that it is only in the history and on the chart, off the line.
// With no ride and no test there is no number: a dash, with the value from elsewhere beside it, or the empty page when there is nothing.
// With no all-out 5 min in 90 days the estimate is old: it stays as it was, and Coach and the card say so.
// The 90 days of a test and of a value from elsewhere are Augusto's decision (2026-12-28). A COACH HAS TO CHECK: the 90 days of the estimate and what counts as all-out.
//
// What the rider added can be edited and deleted. Kept for the browser tab (sessionStorage "cd-vo2", per profile).
// What the rider says of an estimate ("Is 63 close to your real VO2 max?", detail.js), per profile: { date and value of the
// estimate, answer: close, far or unsure, way: high or low when it is far }. Prototype only: it is kept until the page is
// loaded again, so a refresh asks again. In the app it is kept for good.
// window.cdVo2: rank(value), state(), main(), added(), save(entry), remove(id), read(), answer(date),
//   setAnswer(answer or null), next(id) · event "cd-vo2" on window: a value was added, changed or deleted, or another scenario
//   chosen (detail.scenario) · for the scenarios (vo2-scenarios.js): has(), scenario(), pick(id), state(id)
(function () {
  var PROFILE = window.CD_PROFILE || 'augusto';
  // Demo riders: Augusto is 44, Lucia 31; Jason has no VO2 max yet
  var WHO = { augusto: { sex: 'male', age: 44 }, lucia: { sex: 'female', age: 31 } }[PROFILE] || null;
  var NORMS = {
    male: [[54.4, 8.4], [49.0, 7.6], [47.7, 7.4], [42.6, 7.0], [39.0, 6.4], [35.0, 6.0]],
    female: [[43.0, 7.7], [40.0, 6.8], [38.4, 6.9], [34.4, 5.7], [30.4, 5.0], [27.5, 4.6]]
  };

  // Share of a normal curve above z (Abramowitz and Stegun 26.2.17, good to 1e-7)
  function above(z) {
    var t = 1 / (1 + 0.2316419 * Math.abs(z)), d = 0.3989423 * Math.exp(-z * z / 2);
    var p = d * t * (0.3193815 + t * (-0.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274))));
    return z > 0 ? p : 1 - p;
  }

  function rank(v) {
    if (!WHO || v == null) return null;
    var n = NORMS[WHO.sex], band = Math.max(0, Math.min(n.length - 1, Math.floor(WHO.age / 10) - 2));
    var from = (band + 2) * 10, range = band === n.length - 1 ? from + '+' : from + '–' + (from + 9);
    var mean = n[band][0], sd = n[band][1], top = Math.max(1, Math.round(above((v - mean) / sd) * 100));
    // Fitness age: along the decades' averages
    var age = null, m = n.map(function (r) { return r[0]; });
    if (v >= m[0]) age = 25 - (v - m[0]) / ((m[0] - m[1]) / 10);
    else if (v <= m[m.length - 1]) age = 75;
    else for (var i = 0; i < m.length - 1; i++) if (v <= m[i] && v >= m[i + 1]) age = 25 + 10 * i + 10 * (m[i] - v) / (m[i] - m[i + 1]);
    var men = WHO.sex === 'male';
    return {
      top: top, range: range, men: men, mean: Math.round(mean), top10: Math.round(mean + 1.2816 * sd),
      short: top <= 50 ? 'Top ' + top + '% · ' + (men ? 'men' : 'women') + ' ' + range : 'Below average · ' + (men ? 'men' : 'women') + ' ' + range, // on its card
      line: top <= 50 ? 'Top ' + top + '% of ' + (men ? 'men' : 'women') + ' aged ' + range : 'Below average for ' + (men ? 'men' : 'women') + ' aged ' + range, // read out with its card
      // On its page: "Top 2%", or "Below average" under the middle, over "Men aged 40–49"
      value: top <= 50 ? 'Top ' + top + '%' : 'Below average', people: (men ? 'men' : 'women') + ' aged ' + range,
      ageLine: age < 20 ? 'Fitter than the average 20-year-old ' + (men ? 'man' : 'woman') + '.'
        : age >= 75 ? 'Like the average ' + (men ? 'man' : 'woman') + ' of 75 or over.'
        : 'Like the average ' + Math.round(age) + '-year-old ' + (men ? 'man' : 'woman') + '.'
    };
  }

  // ---------- Values the rider adds ----------
  var KEY = 'cd-vo2', NAME = PROFILE.charAt(0).toUpperCase() + PROFILE.slice(1);
  var kept = null; // also in memory: where the browser blocks storage they last until the page is loaded again
  function all() { if (!kept) try { kept = JSON.parse(sessionStorage.getItem(KEY) || '{}') || {}; } catch (e) { kept = {}; } return kept; }
  // The example's Garmin values, added manually through the year: [date, how much over the estimate from the rides then]
  var GARMIN = [['2025-12-20', 4], ['2026-01-31', 4], ['2026-03-14', 5], ['2026-04-25', 4], ['2026-06-13', 5], ['2026-08-01', 5], ['2026-09-19', 5], ['2026-10-17', 6], ['2026-11-20', 5]];
  function garmin(to) { return GARMIN.filter(function (g) { return !to || g[0] <= to; }).map(function (g) { return { id: 'vo2-garmin-' + g[0], date: g[0], value: then(g[0]) + g[1], source: 'Garmin' }; }); }
  function then(d) { return base().filter(function (e) { return e[0] <= d; }).pop()[1]; } // the estimate on a day
  // What the rider has added in each scenario, until they change something. The one it starts with ("all") has two lab tests,
  // one added manually and one from its PDF, and the Garmin values
  function example(k) {
    if (!has()) return [];
    var last = base().pop()[1], pdf = function (d, v) { return { id: 'vo2-pdf', date: d, value: v, source: LAB, doc: 'VO2-Test-' + NAME + '-' + d.split('-').reverse().join('-') + '.pdf' }; };
    if (k === 'all') return [{ id: 'vo2-lab', date: '2026-08-22', value: then('2026-08-22') + 2, source: LAB }, pdf('2026-11-14', then('2026-11-14') + 4)].concat(garmin());
    if (k === 'garmin') return garmin();
    if (k === 'garminOnly') return garmin().slice(-1);
    if (k === 'past') return [pdf('2026-08-22', last + 3)].concat(garmin('2026-08-22'));
    if (k === 'labOld') return [pdf('2026-11-10', last + 2)];
    var by = { lab: 5, ride: 5, labOnly: 5, lower: -3, same: 0 }[k];
    return by === undefined ? [] : [pdf('2026-11-22', last + by)];
  }
  function added() { return (all()[PROFILE] || example(scenario())).slice(); }
  function store(list) { var a = all(); a[PROFILE] = list; try { sessionStorage.setItem(KEY, JSON.stringify(a)); } catch (e) {} }
  function save(entry) { // { id?, date: 'YYYY-MM-DD', value, source, doc?, uploaded?, report? }
    var list = added(), i = -1;
    if (entry.id) list.forEach(function (x, k) { if (x.id === entry.id) i = k; });
    else entry.id = 'vo2-' + Date.now();
    if (i >= 0) list[i] = entry; else list.push(entry);
    store(list);
    tell();
    return entry;
  }
  function remove(id) { store(added().filter(function (x) { return x.id !== id; })); tell(); }
  function tell(scenario) { window.dispatchEvent(new CustomEvent('cd-vo2', { detail: { scenario: !!scenario } })); }
  // ---------- The three kinds together ----------
  var TODAY = '2026-11-23', FRESH = 90, LAB = 'Lab test'; // the example data's today; days an all-out 5 min, a test or a value from elsewhere counts for
  var gap = function (a, b) { return Math.round((Date.parse(b) - Date.parse(a)) / 864e5); };
  // The estimates from the rides: [date, value, where it comes from, the watts held for 5 min] (profiles.js)
  function base() { return ((window.CD_LOGS && window.CD_LOGS.vo2) || []).slice(); }
  function has() { return !!WHO && base().length > 0; } // Jason has no rides yet
  function estimates(k) { // k: a scenario, the one that is on if there is none
    var list = base(), last = list[list.length - 1];
    k = k || scenario();
    if (!last) return list;
    if (k === 'stale' || k === 'labOld') return list.filter(function (x) { return gap(x[0], TODAY) >= FRESH; });
    if (k === 'labOnly' || k === 'nothing' || k === 'garminOnly') return [];
    if (k === 'ride') list.push([TODAY, last[1] + 1, 'Best 5 min, ' + (last[3] + 6) + ' w', last[3] + 6]);
    if (k === 'below') { // 4 under the average for the rider's age, with the watts that go with it
      var by = last[1] - (rank(last[1]).mean - 4);
      return list.map(function (x) { var v = x[1] - by, w = Math.round(x[3] * v / x[1]); return [x[0], v, 'Best 5 min, ' + w + ' w', w]; });
    }
    return list;
  }
  // rows: every value by date, [date, value, label, id of an added one, kind: lab, other or null for the rides', watts]
  // main: the rides' only: the line of the chart and its change · ride: the latest of them, old after 90 days
  // lead: 'lab' while there is a test from the last 90 days (until: its last day), or 'ride' · now: the row that leads, null with no ride and no test
  // other: the latest value from elsewhere, to compare, while it is from the last 90 days
  function state(k) { // k: a scenario as it starts; with none, what the rider has now
    var est = estimates(k).map(function (e) { return [e[0], e[1], e[2], null, null, e[3]]; });
    var rows = est.concat((k ? example(k) : added()).map(function (x) { return [x.date, x.value, x.source + (x.doc ? ', PDF document' : ', added manually'), x.id, x.source === LAB ? 'lab' : 'other', null]; }))
      .sort(function (a, b) { return a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : (a[3] ? 1 : 0) - (b[3] ? 1 : 0); });
    var labs = rows.filter(function (r) { return r[4] === 'lab'; }), test = labs[labs.length - 1] || null, ride = est[est.length - 1] || null;
    var tests = labs.filter(function (r) { return gap(r[0], TODAY) < FRESH; }).length, lab = !!tests || (!ride && !!test), old = !ride || gap(ride[0], TODAY) >= FRESH;
    return {
      rows: rows, main: est.length ? est : labs, ride: ride, old: old, lead: lab ? 'lab' : 'ride', now: lab ? test : ride, tests: tests,
      other: rows.filter(function (r) { return r[4] === 'other' && gap(r[0], TODAY) < FRESH; }).pop() || null,
      until: lab ? new Date(Date.parse(test[0]) + (FRESH - 1) * 864e5).toISOString().slice(0, 10) : null,
      ask: !lab && !old, // is it close? Not while a test says it
      next: old ? null : ride[1], // where the rides are now, for what is expected
      stale: !lab && old && !!ride
    };
  }
  function main() { return state().main; }
  // With this lab test deleted, the estimate that takes its place as the number; null when nothing changes
  function next(id) { var s = state(); return s.lead === 'lab' && s.ride && s.now[3] === id && s.tests < 2 ? s.ride[1] : null; }
  // What is read in the next report (lab-check.js). Prototype: the PDF isn't read, the value is an example
  function read() { return { date: '2026-11-22', value: has() ? base().pop()[1] + 5 : 55 }; }

  // ---------- Scenarios (vo2-scenarios.js): the page in each state ----------
  // The one that is on is kept for the browser tab, and in memory where the browser blocks storage. A new one starts over:
  // what the rider added and answered in the one before is gone
  var on;
  function scenario() { if (on === undefined) { try { on = sessionStorage.getItem('cd-vo2-case'); } catch (e) {} on = on || null; } return on || 'all'; }
  function pick(k) { // null: none, as the prototype starts
    scenario();
    if (k === on) return false;
    on = k;
    delete all()[PROFILE];
    setAnswer(null);
    try { sessionStorage.setItem(KEY, JSON.stringify(all())); if (k) sessionStorage.setItem('cd-vo2-case', k); else sessionStorage.removeItem('cd-vo2-case'); } catch (e) {}
    tell(true);
    return true;
  }

  // ---------- Is the estimate close? ----------
  var said = {};
  function answer(date) { var a = said[PROFILE]; return a && a.date === date ? a : null; }
  function setAnswer(a) { if (a) said[PROFILE] = a; else delete said[PROFILE]; }
  window.cdVo2 = { rank: rank, state: state, main: main, added: added, save: save, remove: remove, read: read, next: next, answer: answer, setAnswer: setAnswer,
    has: has, scenario: function () { scenario(); return on; }, pick: pick };
})();
