// Check the values (Augusto, 2026-12-27): between the PDF of a lab test and its page. The app reads the report, and the
// rider compares what it found with it, corrects it and saves. Nothing becomes a test before that.
// - Upload test shows the report being read (the PDF is already in Scans & documents), then this window opens
// - It shows only what was read. What is missing can be added ("Something else in the report?"), and is never asked for
// - The main results come first (LT1, LT2 and the zones; the VO2 max; the sweat rate and the sodium), then the stages, closed on phones
//   and tablets, or the rest of the sweat test
// - Values that look unusual (lab-data.js, check()) get a sentence under them and a button beside Save that goes to them.
//   They never stop the rider from saving
// - Closing without saving asks first and says what happens: the PDF stays, with a button there to come back; no test
// - Saving never changes the training zones: the rider chooses them in the test's page (zones.js)
// - Nothing read: the same window, empty, to fill in by hand
// Lab tests only: InBody scans and bike fits upload as before (documents.js). Upload lab test on the VO2 max page is this window too:
// saved there, a VO2 max test leaves the rider on that page, with the new number.
//
// PROTOTYPE: THE PDF ISN'T READ. The values are examples, whatever the file; its name only gives the type (sweat, suor: a
// sweat test; VO2: a VO2 max test; anything else: lactate). Which example: Admin tools > Example states > Upload a lab test.
// window.cdLabCheck: is(upload type, file name), open(report id, opener), example()
(function () {
  var L = window.cdLab, up = document.getElementById('upload-modal'), ROUTER = !!window.__cdRouter;
  if (!L || !up || !window.cdSelect) return;
  var has = function (v) { return v !== null && v !== undefined; };
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var copy = function (o) { return JSON.parse(JSON.stringify(o)); };
  var $ = function (sel) { return D.querySelector(sel); }, all = function (sel) { return [].slice.call(D.querySelectorAll(sel)); };

  // ---------- What is read: the examples ----------
  var stages = function (list) { return list.map(function (s) { return { at: s[0], hr: s[1], mmol: s[2], effort: s[3] }; }); };
  var READS = {
    lactate: {
      all: {
        date: '2026-11-21', place: 'Team lab', city: 'Porto, Portugal', test: 'Step test', unit: 'w', weight: 60.2, stageMin: 4, effortScale: [6, 20],
        lt1: { at: 210, hr: 142, mmol: 2 }, lt2: { at: 263, hr: 170, mmol: 4 },
        zones: [
          { name: 'Recovery', at: [null, 168], hr: [null, 125] }, { name: 'Endurance', at: [169, 210], hr: [126, 142] }, { name: 'Tempo', at: [211, 240], hr: [143, 158] },
          { name: 'Threshold', at: [241, 263], hr: [159, 170] }, { name: 'VO2 max', at: [264, null], hr: [171, null] }],
        stages: stages([[125, 111, 1, 8], [150, 119, 1.1, 9], [175, 128, 1.3, 11], [200, 137, 1.7, 12], [225, 150, 2.3, 14], [250, 164, 3.2, 16], [275, 176, 4.7, 18], [300, 185, 7.2, 20]])
      },
      some: { unit: 'w', lt2: { at: 255, hr: 168 } },
      empty: {}
    },
    sweat: {
      all: { date: '2026-11-20', place: 'Team lab', city: 'Porto, Portugal', test: 'Sweat test', rate: 1.1, sodium: 1380, sodiumUnit: 'mg/L', before: 60.4, after: 59.9, drunk: 0.6, minutes: 60, watts: 200, temp: 21, humidity: 45 },
      some: { sodium: 42, sodiumUnit: 'mmol/L' },
      empty: {}
    }
  };
  // VO2 max: the value is vo2.js's example, which goes with the rider's rides, and the report around it is lab-data.js's (Augusto's only)
  (function () {
    var x = window.cdVo2 ? window.cdVo2.read() : { date: '2026-11-22', value: 66 }, r = window.CD_P ? { vo2max: x.value } : L.vo2Example(x.value), odd = copy(r);
    delete r.kind; r.date = odd.date = x.date;
    // Read wrongly: a digit, and the heart rate of stage 7; with no stages, the VO2 max without its last digit
    if (odd.stages) { odd.vo2max = x.value - 10; odd.stages[6].hr = 116; } else odd.vo2max = Math.floor(x.value / 10);
    READS.vo2 = { all: r, some: { vo2max: x.value }, odd: odd, empty: {} };
  })();
  // Read wrongly: LT1 at 290 instead of 210, and the heart rate of stage 5; the sodium without its last digit, and the year
  READS.lactate.odd = copy(READS.lactate.all); READS.lactate.odd.lt1.at = 290; READS.lactate.odd.stages[4].hr = 130;
  READS.sweat.odd = copy(READS.sweat.all); READS.sweat.odd.sodium = 138; READS.sweat.odd.date = '2027-11-20';

  // ---------- The fields ----------
  var NUM = { // decimals, digits before them, unit
    w: [0, 4, 'w'], kmh: [1, 2, 'km/h'], hr: [0, 3, 'bpm'], mmol: [2, 2, 'mmol/L'], effort: [1, 2, ''], kg: [1, 3, 'kg'], l: [2, 2, 'L'], lh: [2, 2, 'L/h'],
    vo: [1, 2, 'ml/kg/min'], na: [1, 4, ''], min: [0, 3, 'min'], c: [1, 2, '°C'], pct: [0, 3, '%']
  };
  var FIELDS = { // on their own (the thresholds, zones and stages are grids)
    vo2max: ['VO2 max', 'vo'], maxWatts: ['Power at VO2 max', 'w'], maxHr: ['Highest heart rate', 'hr'], weight: ['Weight on the day', 'kg'], stageMin: ['Minutes a stage', 'min'], rate: ['Sweat rate', 'lh'], sodium: ['Sodium', 'na'], before: ['Weight before', 'kg'], after: ['Weight after', 'kg'],
    drunk: ['You drank', 'l'], minutes: ['Length', 'min'], watts: ['Power', 'w'], temp: ['Temperature', 'c'], humidity: ['Humidity', 'pct']
  };
  var DURING = ['before', 'after', 'drunk', 'minutes', 'watts', 'temp', 'humidity'];
  var TYPES = [{ value: 'lactate', label: 'Lactate test on the bike' }, { value: 'run', label: 'Lactate test, running' }, { value: 'vo2', label: 'VO2 max test' }, { value: 'sweat', label: 'Sweat test' }];
  var TH = [['at', 'Power'], ['hr', 'Heart rate'], ['mmol', 'Lactate'], ['effort', 'Effort'], ['vo2', 'VO2']]; // what a threshold and a stage can have
  var MAIN = ['vo2max', 'maxWatts', 'maxHr'], ths = function () { return TH.filter(function (t) { return s.type === 'vo2' ? !/mmol|effort/.test(t[0]) : t[0] !== 'vo2'; }); };

  // The window's state, kept as a draft when the rider leaves: s = { type, date, noDate, place, city, on, models: { type: m } }
  // and m = { v: the values, on: what is shown (what was read, and what the rider added), none: nothing was read }
  var D = null, s = null, m = null, rec = null, typeField = null, dateField = null, files = {}, wide = window.matchMedia('(min-width: 1024px)');

  function model(type) {
    if (s.models[type]) return s.models[type];
    if (type === 'run') { // the same report without its watts: a running test is in km/h
      var run = copy(model('lactate')), had = function (o) { if (!o || !has(o.at)) return false; delete o.at; return true; };
      var dropped = [run.v.lt1, run.v.lt2].concat(run.v.zones || [], run.v.stages || []).map(had).some(Boolean);
      if (dropped) run.on.at = run.on.zonesAt = run.on.stagesAt = false;
      run.v.unit = 'km/h';
      return s.models.run = run;
    }
    var v = copy(READS[type][rec.read || 'empty']), on = {}, any = function (list, k) { return (list || []).some(function (x) { return x && (Array.isArray(x[k]) ? has(x[k][0]) || has(x[k][1]) : has(x[k])); }); };
    Object.keys(FIELDS).forEach(function (k) { on[k] = has(v[k]); });
    on.lt1 = !!v.lt1; on.lt2 = !!v.lt2;
    TH.forEach(function (t) {
      var k = t[0], K = k.charAt(0).toUpperCase() + k.slice(1);
      on[k] = any([v.lt1, v.lt2], k); on['zones' + K] = any(v.zones, k); on['stages' + K] = any(v.stages, k);
    });
    on.zones = !!(v.zones && v.zones.length); on.stages = !!(v.stages && v.stages.length);
    var none = !Object.keys(v).length;
    if (none) (type === 'sweat' ? ['rate', 'sodium'] : type === 'vo2' ? MAIN : ['lt1', 'lt2', 'at', 'hr']).forEach(function (k) { on[k] = true; }); // the main ones, empty
    if (type === 'sweat') v.sodiumUnit = v.sodiumUnit || 'mg/L'; else v.unit = 'w';
    return s.models[type] = { v: v, on: on, none: none };
  }
  function start(report) {
    var guess = report.guess || 'lactate', r = READS[guess][report.read || 'empty'];
    var place = r.place && window.cdI18n && window.cdI18n.lang() === 'pt' ? window.cdI18n.match(r.place) || r.place : r.place; // the example's, in the page's language
    s = { type: guess, date: r.date || L.today, noDate: !r.date, place: place || '', city: r.city || '', on: { place: !!r.place, city: !!r.city }, models: {} };
  }

  // 'weight' · 'lt1.hr' · 'stages.4.mmol' · 'zones.2.at': where a zone ends, and so where the next one starts
  function at(path) { var p = path.split('.'), o = p.length > 1 ? (p.length > 2 ? m.v[p[0]][p[1]] : m.v[p[0]] || (m.v[p[0]] = {})) : m.v; return [o, p[p.length - 1], p]; }
  function read(path) { var a = at(path), v = a[0][a[1]]; return a[2][0] === 'zones' ? (v ? v[1] : null) : v; }
  function put(path, v) {
    var a = at(path), o = a[0], k = a[1], p = a[2];
    if (p[0] !== 'zones') { o[k] = v; return; }
    var next = m.v.zones[+p[1] + 1], step = k === 'at' && s.type === 'run' ? 0.1 : 1;
    if ((o[k] || [])[1] === v) return; // as it was printed
    o[k] = [o[k] ? o[k][0] : null, v];
    if (next) next[k] = [has(v) ? Math.round((v + step) * 10) / 10 : null, next[k] ? next[k][1] : null];
    over();
  }

  // ---------- The window ----------
  var id = function (path) { return 'lc-' + path.replace(/\./g, '-'); };
  function number(path, kind, names) { // names: the ids of what names it, when it has no label of its own
    var unit = NUM[kind][2], input = '<input class="input" id="' + id(path) + '" type="text" autocomplete="off" enterkeyhint="next" data-v="' + path + '" data-num="' + kind + '"' + (names ? ' aria-labelledby="' + names + '"' : '') + '>';
    return unit && names !== undefined && /stages/.test(path) ? input : unit ? '<span class="field-unit' + (unit.length > 3 ? ' field-unit-wide' : '') + '"' + '>' + input + '<span translate="no">' + unit + '</span></span>' : input;
  }
  function field(k, cls) {
    if (!m.on[k]) return '';
    return '<div class="field' + (cls || '') + '"><label class="field-label" for="' + id(k) + '">' + FIELDS[k][0] + '</label>' + number(k, FIELDS[k][1]) + '</div>';
  }
  var flags = function (key) { return '<div class="field-flags" role="status" data-flags="' + key + '"></div>'; };
  // Buttons that add what wasn't read: [what, its name]
  function adders(list) {
    list = list.filter(Boolean);
    return list.length ? '<div class="flex flex-wrap gap-2">' + list.map(function (a) {
      return '<button class="btn btn-md btn-secondary btn-icon-start" type="button" data-add="' + a[0] + '">' + CD_ICON('plus') + (a[2] ? '<span>' + a[1] + '</span>' : '<span><span class="sr-only">Add</span> <span' + (/^[LV]T\d$/.test(a[1]) ? ' translate="no"' : '') + '>' + a[1] + '</span></span>') + '</button>';
    }).join('') + '</div>' : '';
  }
  function section(key, title, html) { return html ? '<section class="flex flex-col gap-3" aria-labelledby="lc-t-' + key + '"><h3 class="font-text-default-semibold" id="lc-t-' + key + '">' + title + '</h3>' + html + '</section>' : ''; }
  // A small table of numbers. cols, rows: [[id, name (html)]]
  function grid(key, cols, rows, cell) {
    var h = function (kind, x) { return 'lc-' + key + '-' + kind + '-' + x[0]; };
    return '<div class="value-grid" data-grid="' + key + '" style="--cols: ' + cols.length + '"><span></span>' + cols.map(function (c) { return '<span class="value-grid-col" id="' + h('col', c) + '">' + c[1] + '</span>'; }).join('') +
      rows.map(function (r) { return '<span class="value-grid-row" id="' + h('row', r) + '">' + r[1] + '</span>' + cols.map(function (c) { return cell(r[0], c[0], h('row', r) + ' ' + h('col', c)); }).join(''); }).join('') + '</div>';
  }
  var load = function () { return s.type === 'run' ? 'kmh' : 'w'; }, kindOf = function (k) { return k === 'at' ? load() : k === 'vo2' ? 'vo' : k; };
  var nameOf = function (k) { return k === 'at' && s.type === 'run' ? 'Speed' : TH.filter(function (t) { return t[0] === k; })[0][1]; };
  var cap = function (k) { return k.charAt(0).toUpperCase() + k.slice(1); };

  function thresholds() { // VO2 max test: VT1 and VT2, with the oxygen in place of the lactate
    var on = m.on, T = s.type === 'vo2' ? 'VT' : 'LT', third = T === 'VT' ? 'vo2' : 'mmol'; if (!on.lt1 && !on.lt2) return '';
    var cols = [['lt1', '<b translate="no">' + T + '1</b> <span>aerobic</span>'], ['lt2', '<b translate="no">' + T + '2</b> <span>anaerobic</span>']].filter(function (c) { return on[c[0]]; });
    var rows = ['at', 'hr', third].filter(function (k) { return on[k]; }).map(function (k) { return [k, nameOf(k)]; });
    return section('lt', 'Thresholds', grid('lt', cols, rows, function (r, c, names) { return number(c + '.' + r, kindOf(r), names); }) + flags('lt') +
      adders([!on.lt1 && ['lt1', T + '1'], !on.lt2 && ['lt2', T + '2'], !on.at && ['at', nameOf('at')], !on.hr && ['hr', 'Heart rate'], !on[third] && [third, nameOf(third)]]));
  }
  function overText(k) { // the last zone has no end: it starts where the one before it ends
    var z = m.v.zones, last = z[z.length - 1][k], unit = NUM[kindOf(k)][2];
    return last && has(last[0]) ? 'Over ' + Math.round((last[0] - (k === 'at' && s.type === 'run' ? 0.1 : 1)) * 10) / 10 + ' ' + unit : '';
  }
  function over() { all('[data-over]').forEach(function (el) { el.textContent = overText(el.dataset.over); }); }
  function zones() {
    var on = m.on, z = m.v.zones || []; if (!on.zones) return '';
    var cols = ['at', 'hr'].filter(function (k) { return on['zones' + cap(k)]; }).map(function (k) { return [k, k === 'hr' ? 'Heart rate up to' : s.type === 'run' ? 'Speed up to' : 'Power up to']; });
    return section('zones', 'Training zones', grid('zones', cols, z.map(function (x, i) { return [i, '<b>Z' + (i + 1) + '</b>' + (x.name ? ' <span>' + esc(x.name) + '</span>' : '')]; }), function (i, k, names) {
      return i === z.length - 1 && !(z[i][k] && has(z[i][k][1])) ? '<span class="value-grid-over" data-over="' + k + '">' + overText(k) + '</span>' : number('zones.' + i + '.' + k, kindOf(k), names);
    }) + flags('zones') + adders([['+zones', 'Add zone', 1], !on.zonesAt && ['zonesAt', nameOf('at')], !on.zonesHr && ['zonesHr', 'Heart rate']]).replace('</div>', less('zones', 'Remove last zone') + '</div>') +
      '<p class="font-text-small text-body-muted">Saving doesn’t change your training zones. You can choose these later, in the test’s page.</p>');
  }
  function less(key, label) { return m.v[key].length > 1 ? '<button class="btn btn-md btn-ghost" type="button" data-less="' + key + '">' + label + '</button>' : ''; }
  function stagesPart() {
    var on = m.on, st = m.v.stages || []; if (!on.stages) return '';
    var cols = ths().filter(function (t) { return on['stages' + cap(t[0])]; }).map(function (t) {
      var k = t[0], unit = k === 'effort' ? (m.v.effortScale || []).join('–') : NUM[kindOf(k)][2];
      return [k, '<span>' + nameOf(k) + '</span>' + (unit ? ' <span translate="no">(' + unit + ')</span>' : '')];
    });
    return '<section class="flex flex-col gap-3"><h3><button class="value-toggle" type="button" aria-expanded="' + !!s.open + '" aria-controls="lc-stages" data-toggle><span class="font-text-default-semibold">Stages</span>' +
        '<span class="font-text-default text-body-muted">' + st.length + '</span>' + CD_ICON('chevron-down', 'text-body-subtle') + '</button></h3>' +
      '<div class="flex flex-col gap-3" id="lc-stages"' + (s.open ? '' : ' hidden') + '>' + (on.stageMin ? '<div class="grid grid-cols-2 gap-3">' + field('stageMin') + '</div>' : '') +
        grid('stages', cols, st.map(function (x, i) { return [i, '<span class="sr-only">Stage</span> ' + (i + 1)]; }), function (i, k, names) { return number('stages.' + i + '.' + k, kindOf(k), names); }) + flags('stages') +
        adders([['+stages', 'Add stage', 1]].concat(ths().map(function (t) { return !on['stages' + cap(t[0])] && ['stages' + cap(t[0]), nameOf(t[0])]; }), [!on.stageMin && ['stageMin', FIELDS.stageMin[0]]]))
          .replace('</div>', less('stages', 'Remove last stage') + '</div>') + '</div></section>';
  }
  function vo2() {
    var html = MAIN.map(function (k) { return field(k); }).join('');
    return html && section('main', 'Results', '<div class="grid grid-cols-2 gap-x-3 gap-y-4">' + html + '</div>' + flags('vo2max') + flags('maxHr'));
  }
  function sweat() {
    var on = m.on, unit = m.v.sodiumUnit;
    var main = field('rate', ' sm:max-w-1/2') + flags('rate') + (on.sodium ? '<div class="field"><label class="field-label" for="lc-sodium">Sodium</label><div class="flex items-center gap-3"><div class="min-w-0 flex-1">' + number('sodium', 'na') + '</div>' +
      '<div class="flex flex-1 gap-2" role="group" aria-label="Unit of the sodium">' + ['mg/L', 'mmol/L'].map(function (u) { return '<button class="tab-outline" type="button" translate="no" aria-pressed="' + (u === unit) + '" data-unit="' + u + '">' + u + '</button>'; }).join('') + '</div></div></div>' : '') + flags('sodium');
    var rest = DURING.map(function (k) { return field(k); }).join('');
    return section('main', 'Results', on.rate || on.sodium ? '<div class="flex flex-col gap-4">' + main + '</div>' : '') + section('during', 'During the test', rest && '<div class="grid grid-cols-2 gap-x-3 gap-y-4">' + rest + '</div>');
  }
  function more() { // whole parts that weren't read
    var on = m.on, list = [!s.on.place && ['place', 'Place'], s.on.place && !s.on.city && ['city', 'City']];
    if (s.type === 'sweat') list = ['rate', 'sodium'].concat(DURING).map(function (k) { return !on[k] && [k, FIELDS[k][0]]; }).concat(list);
    else list = (s.type === 'vo2' ? MAIN.map(function (k) { return !on[k] && [k, FIELDS[k][0]]; }) : []).concat([!on.lt1 && !on.lt2 && ['lt', 'Thresholds'], s.type !== 'vo2' && !on.zones && ['zones', 'Training zones'], !on.stages && ['stages', 'Stages'], !on.weight && ['weight', FIELDS.weight[0]]], list);
    var html = adders(list);
    return html && section('more', 'Something else in the report?', '<p class="font-text-default text-body-muted">Add what we didn’t read.</p>' + html);
  }

  function build() {
    D = document.createElement('dialog');
    D.className = 'modal modal-check';
    D.id = 'lab-check-modal';
    D.setAttribute('aria-labelledby', 'lab-check-title');
    D.innerHTML = '<div class="modal-header"><h2 class="heading-l" id="lab-check-title"></h2><button class="icon-btn modal-close ml-auto" type="button" data-close aria-label="Close">' + CD_ICON('close', 'text-body-subtle') + '</button></div>' +
      '<div class="hdivider" role="presentation"></div>' +
      '<form class="flex flex-col gap-6" novalidate>' +
        '<div class="flex flex-col gap-4"><p class="font-text-default text-body-muted" data-lead></p>' +
          '<div class="value-file">' + CD_ICON('document', 'text-body-subtle') + '<span class="min-w-0 flex-1 truncate font-text-default" translate="no" data-file></span><a class="btn btn-md btn-secondary" href="#" rel="noopener" data-pdf>Open PDF</a></div></div>' +
        '<section class="flex flex-col gap-3" aria-labelledby="lc-t-test"><h3 class="font-text-default-semibold" id="lc-t-test">Test</h3>' +
          '<div class="grid grid-cols-1 gap-x-3 gap-y-4 sm:grid-cols-2">' +
            '<div class="field sm:max-lg:col-span-2"><span class="field-label" id="lc-type-label">Type</span><button class="input field-date" id="lc-type" type="button" aria-labelledby="lc-type-label lc-type-value"><span id="lc-type-value" data-select-value></span>' + CD_ICON('chevron-down', 'text-body-subtle') + '</button></div>' +
            '<div class="field sm:max-lg:col-span-2"><span class="field-label" id="lc-date-label">Date</span><button class="input field-date" id="lc-date" type="button" data-v-date aria-labelledby="lc-date-label lc-date-value"><span id="lc-date-value" data-date-value></span>' + CD_ICON('calendar', 'text-body-subtle') + '</button>' +
              '<p class="font-text-small text-body-muted" id="lc-date-note" hidden>We didn’t find the date in the report, so this is today’s.</p>' + flags('date') + '</div>' +
            '<div class="field" data-about="place"><label class="field-label" for="lc-place">Place</label><input class="input" id="lc-place" type="text" autocomplete="off" enterkeyhint="next"></div>' +
            '<div class="field" data-about="city"><label class="field-label" for="lc-city">City</label><input class="input" id="lc-city" type="text" autocomplete="off" enterkeyhint="next"></div>' +
            '<div class="contents" data-weight></div></div></section>' +
        '<div class="flex flex-col gap-6" data-body></div>' +
        '<div class="modal-foot"><button class="btn btn-md btn-ghost" type="button" data-odd hidden></button><p class="font-text-small text-body" role="alert" data-need></p>' +
          '<div class="ml-auto flex gap-2"><button class="btn btn-lg btn-ghost" type="button" data-close>Cancel</button><button class="btn btn-lg btn-primary" type="submit">Save test</button></div></div>' +
      '</form>';
    document.body.appendChild(D);
    typeField = window.cdSelect($('#lc-type'), { title: 'Type', value: 'lactate', options: TYPES, onPick: function (v) { s.type = v; s.open = undefined; draw(); } });
    dateField = window.cdDatePicker($('#lc-date'), { title: 'Date', min: new Date(2000, 0, 1), onPick: function (d) { s.date = iso(d); s.noDate = false; paint(); } });
    ['place', 'city'].forEach(function (k) { $('#lc-' + k).addEventListener('input', function () { s[k] = this.value; }); });

    D.addEventListener('click', function (e) {
      var add = e.target.closest('[data-add]'), cut = e.target.closest('[data-less]'), unit = e.target.closest('[data-unit]'), toggle = e.target.closest('[data-toggle]');
      if (add) { addPart(add.dataset.add); return; }
      if (cut) { var k = cut.dataset.less, list = m.v[k]; list.pop(); if (k === 'zones') ['at', 'hr'].forEach(function (x) { var z = list[list.length - 1]; if (z[x]) z[x][1] = null; }); draw(); (all('[data-less="' + k + '"]')[0] || $('[data-add="+' + k + '"]')).focus(); return; }
      if (unit) { m.v.sodiumUnit = unit.dataset.unit; all('[data-unit]').forEach(function (b) { b.setAttribute('aria-pressed', String(b === unit)); }); paint(); return; }
      if (toggle) { s.open = !s.open; toggle.setAttribute('aria-expanded', String(s.open)); $('#lc-stages').hidden = !s.open; return; }
      if (e.target.closest('[data-odd]')) nextOdd();
    });
    // The sentences come when a field is left, not while typing in it. A press waits until it ends: what it is on mustn't move
    var down = false, late = false;
    D.addEventListener('pointerdown', function () { down = true; });
    ['pointerup', 'pointercancel'].forEach(function (t) { window.addEventListener(t, function () { down = false; if (late) { late = false; setTimeout(paint, 0); } }); });
    D.addEventListener('change', function () { if (down) late = true; else paint(); });
    D.addEventListener('input', function () { $('[data-need]').textContent = ''; });
    // Enter goes on to the next field: a report is long, and saving is a decision of its own
    D.addEventListener('keydown', function (e) {
      if (e.key !== 'Enter' || e.target.tagName !== 'INPUT') return;
      e.preventDefault();
      var list = all('input.input, [type="submit"]').filter(function (x) { return x.getClientRects().length; });
      list[list.indexOf(e.target) + 1].focus();
    });
    D.querySelector('form').addEventListener('submit', function (e) { e.preventDefault(); submit(); });
    D.cdAsk = function () { if (D.cdDone) return false; ask(); return true; };
    D.addEventListener('close', function () {
      if (D.cdDone !== 'saved') { L.keep(rec.id, s); return; }
      if (D.cdStay && s.type === 'vo2') { // from the VO2 max page: it already has the new number (cd-vo2), so the focus goes to its Add button
        var b = [].filter.call(document.querySelectorAll('[data-vo2-menu]'), function (x) { return x.getClientRects().length; })[0];
        if (b) b.focus();
        window.cdDeleted.announce('Test saved.');
        return;
      }
      if (!ROUTER) { window.cdDeleted.flash('Test saved.'); location.href = 'lab-test.html?test=' + rec.id; return; }
      location.hash = '#lab-test/' + rec.id;
      setTimeout(function () { var h = document.querySelector('[data-view="lab-test"] h1'); h.tabIndex = -1; h.focus({ preventScroll: true }); window.cdDeleted.announce('Test saved.'); }, 60);
    });
  }
  var iso = function (d) { return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); };

  // What depends on the type is drawn again when the type changes or a part is added. to: the field that takes the focus
  function draw(to) {
    m = model(s.type);
    if (s.open === undefined) s.open = wide.matches;
    $('#lab-check-title').textContent = m.none ? 'Fill in the values' : 'Check the values';
    $('[data-lead]').innerHTML = m.none ? '<span>We couldn’t find any results in this report.</span> <span>It is saved in Scans &amp; documents, and you can fill in the values by hand.</span> <span>Leave empty what it doesn’t have.</span>'
      : '<span>This is what we read in your report.</span> <span>Compare it with the PDF and correct what isn’t right.</span>';
    all('[data-about]').forEach(function (el) { el.hidden = !s.on[el.dataset.about]; });
    $('[data-weight]').innerHTML = s.type === 'sweat' ? '' : field('weight');
    $('[data-body]').innerHTML = (s.type === 'sweat' ? sweat() : s.type === 'vo2' ? vo2() + thresholds() + stagesPart() : thresholds() + zones() + stagesPart()) + more();
    all('[data-num]').forEach(function (input) {
      var n = NUM[input.dataset.num], path = input.dataset.v, ready = false;
      var nf = window.cdNumberField(input, { decimals: n[0], digits: n[1], onInput: function () { if (ready) put(path, nf.value()); } });
      var v = read(path);
      if (has(v)) { input.value = String(v); input.dispatchEvent(new Event('input')); } // the number field writes it in the page's language
      ready = true;
    });
    paint();
    var el = to && $('#' + id(to));
    if (el) { el.focus({ preventScroll: true }); el.scrollIntoView({ block: 'center' }); }
  }
  function addPart(k) {
    var v = m.v, on = m.on, blank = function (n) { return Array.apply(null, Array(n)).map(function () { return {}; }); }, to = k;
    if (k === 'place') { s.on.place = s.on.city = true; }
    else if (k === 'city') s.on.city = true;
    else if (k === '+zones') { v.zones.push({}); to = 'zones.' + (v.zones.length - 2) + '.' + (on.zonesAt ? 'at' : 'hr'); }
    else if (k === '+stages') { v.stages.push({}); to = 'stages.' + (v.stages.length - 1) + '.' + ths().map(function (t) { return t[0]; }).filter(function (x) { return on['stages' + cap(x)]; })[0]; }
    else if (k === 'lt') { on.lt1 = on.lt2 = on.at = on.hr = true; to = 'lt1.at'; }
    else if (k === 'zones') { v.zones = blank(5); on.zones = on.zonesAt = on.zonesHr = true; to = 'zones.0.at'; }
    else if (k === 'stages') { v.stages = blank(5); on.stages = on.stagesAt = on.stagesHr = on[s.type === 'vo2' ? 'stagesVo2' : 'stagesMmol'] = s.open = true; to = 'stages.0.at'; }
    else {
      on[k] = true;
      var part = k.match(/^(zones|stages)(At|Hr|Mmol|Effort|Vo2)$/);
      to = part ? part[1] + '.0.' + part[2].toLowerCase() : /^lt[12]$/.test(k) ? k + '.' + (on.at ? 'at' : 'hr') : /^(at|hr|mmol|vo2)$/.test(k) ? (on.lt1 ? 'lt1.' : 'lt2.') + k : k;
    }
    draw(to);
  }

  // ---------- Values that look unusual ----------
  var turn = 0;
  var kindIs = function () { return s.type === 'run' ? 'lactate' : s.type; };
  function whole() { return Object.assign({}, m.v, { kind: kindIs(), date: s.date }); }
  var fieldOf = function (path) { return path === 'date' ? $('#lc-date') : $('[data-v="' + path + '"]'); };
  function paint() {
    var found = L.check(whole()), by = {};
    typeField.set(s.type);
    $('#lc-date-note').hidden = !s.noDate;
    all('.is-odd').forEach(function (el) { el.classList.remove('is-odd'); el.removeAttribute('aria-describedby'); });
    if (s.noDate) $('#lc-date').setAttribute('aria-describedby', 'lc-date-note'); else $('#lc-date').removeAttribute('aria-describedby');
    found.forEach(function (f, i) {
      var key = f.at[0].replace(/^lt[12]\..*/, 'lt').split('.')[0];
      (by[key] = by[key] || []).push('<p class="field-flag" id="lc-flag-' + i + '">' + CD_ICON('info') + '<span><span>' + f.text + '</span> <span>Compare it with the report.</span></span></p>');
      f.at.forEach(function (path) { var el = fieldOf(path); if (el) { el.classList.add('is-odd'); el.setAttribute('aria-describedby', ((el.getAttribute('aria-describedby') || '') + ' lc-flag-' + i).trim()); } });
    });
    all('[data-flags]').forEach(function (el) { var html = (by[el.dataset.flags] || []).join(''); if (el.cdHtml !== html) { el.cdHtml = html; el.innerHTML = html; } });
    var b = $('[data-odd]');
    b.hidden = !found.length;
    if (found.length) b.textContent = found.length === 1 ? '1 value looks unusual' : found.length + ' values look unusual';
    b.cdFound = found;
  }
  function nextOdd() { // each press goes to the next one
    var found = $('[data-odd]').cdFound, f = found[turn++ % found.length], el = fieldOf(f.at[f.at.length > 1 && /^stages/.test(f.at[0]) ? 1 : 0]);
    if (/^stages/.test(f.at[0]) && !s.open) $('[data-toggle]').click();
    el.focus({ preventScroll: true });
    el.scrollIntoView({ block: 'center', behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  }

  // ---------- Saving ----------
  // The report, with only what has a value: no empty stage, zone or threshold goes to the test's page
  function report() {
    var v = m.v, out = { kind: kindIs(), date: s.date, stages: [] };
    var full = function (o) { var r = {}; Object.keys(o || {}).forEach(function (k) { if (has(o[k])) r[k] = o[k]; }); return Object.keys(r).length ? r : null; };
    var where = [s.place, s.city].map(function (x) { return x.trim(); }).filter(Boolean);
    if (where[0]) out.place = where[0];
    if (where[1]) out.city = where[1];
    if (v.test) out.test = v.test;
    if (out.kind === 'sweat') {
      ['rate', 'sodium'].concat(DURING).forEach(function (k) { if (has(v[k])) out[k] = v[k]; });
      if (has(v.sodium)) out.sodiumUnit = v.sodiumUnit;
      return out;
    }
    if (out.kind === 'vo2') MAIN.forEach(function (k) { if (has(v[k])) out[k] = v[k]; });
    ['lt1', 'lt2'].forEach(function (k) { var t = full(v[k]); if (t) out[k] = t; });
    out.stages = (v.stages || []).map(full).filter(Boolean);
    var zones = (v.zones || []).map(function (z) {
      var r = { name: z.name };
      ['at', 'hr'].forEach(function (k) { if (z[k] && (has(z[k][0]) || has(z[k][1]))) r[k] = z[k]; });
      return r;
    });
    if (zones.some(function (z) { return z.at || z.hr; })) out.zones = zones.filter(function (z) { return z.at || z.hr; });
    if (has(v.weight)) out.weight = v.weight;
    if (has(v.stageMin) && out.stages.length) out.stageMin = v.stageMin;
    if (v.effortScale && out.stages.some(function (x) { return has(x.effort); })) out.effortScale = v.effortScale;
    if (s.type === 'run' || has(out.maxWatts) || [out.lt1, out.lt2].concat(out.stages, out.zones || []).some(function (x) { return x && x.at !== undefined; })) out.unit = v.unit;
    return out;
  }
  function submit() {
    var r = report();
    if (!L.readable(r)) { // a test needs one result; the rest is up to the report
      $('[data-need]').textContent = s.type === 'sweat' ? 'To save the test, fill in the sweat rate or the sodium.' : s.type === 'vo2' ? 'To save the test, fill in the VO2 max.' : 'To save the test, fill in LT1, LT2 or the stages.';
      var first = all('[data-body] input.input')[0] || $('[data-body] [data-add]');
      first.focus();
      return;
    }
    L.save(rec.id, r);
    D.cdDone = 'saved';
    window.cdCloseDialog(D);
  }

  // ---------- Leaving without saving ----------
  var Q = null;
  function ask() {
    if (!Q) {
      Q = document.createElement('dialog');
      Q.className = 'modal coach-confirm wo-confirm';
      Q.id = 'lab-leave-modal';
      Q.setAttribute('aria-labelledby', 'lab-leave-title');
      Q.setAttribute('aria-describedby', 'lab-leave-text');
      Q.innerHTML = '<div class="modal-header"><h2 class="heading-l" id="lab-leave-title">Leave without saving?</h2><button class="icon-btn modal-close ml-auto" type="button" data-close aria-label="Close">' + CD_ICON('close', 'text-body-subtle') + '</button></div>' +
        '<div class="hdivider" role="presentation"></div><p class="font-text-default text-body-muted" id="lab-leave-text"><span>The test won’t appear in Lab tests.</span> <span>The PDF stays in Scans &amp; documents, and you can come back to its values from there.</span></p>' +
        '<div class="flex justify-end gap-2"><button class="btn btn-lg btn-ghost" type="button" data-leave>Leave</button><button class="btn btn-lg btn-primary" type="button" data-close>Keep checking</button></div>';
      document.body.appendChild(Q);
      Q.querySelector('[data-leave]').addEventListener('click', function () { D.cdDone = 'left'; window.cdCloseDialog(Q); window.cdCloseDialog(D); });
    }
    window.cdOpenDialog(Q);
  }

  function open(reportId, opener, stay) { // stay: opened from the VO2 max page
    rec = L.get(reportId);
    if (!rec) return;
    if (!D) build();
    D.cdDone = null; D.cdStay = !!stay; turn = 0;
    if (rec.draft) s = copy(rec.draft); else start(rec);
    var p = s.date.split('-');
    dateField.set(new Date(+p[0], p[1] - 1, +p[2]));
    $('#lc-place').value = s.place; $('#lc-city').value = s.city;
    $('[data-file]').textContent = rec.doc;
    var a = $('[data-pdf]'), url = files[rec.id]; // the file itself, while this page is open; after that, a placeholder as Download is
    a.href = url || '#';
    if (url) a.target = '_blank'; else a.removeAttribute('target');
    $('[data-need]').textContent = '';
    draw();
    if (!s.open && L.check(whole()).some(function (f) { return /^stages/.test(f.at[0]); })) { s.open = true; draw(); } // a stage to look at: not behind a closed door
    window.cdOpenDialog(D, opener);
    D.scrollTop = 0;
  }

  // ---------- Reading ----------
  var is = function (type, name) { return type === 'lab' || type === 'vo2' || (type !== 'inbody' && type !== 'bikefit' && /lactat|sweat|suor|vo2/i.test(name)); };
  var dz = up.querySelector('[data-dropzone]'), box = document.createElement('div'), timer = 0, next = null, vo2Page = false;
  box.className = 'contents';
  box.setAttribute('role', 'status');
  dz.prepend(box);
  function reading(on) {
    [].forEach.call(dz.children, function (el) { if (el !== box && el.tagName !== 'INPUT') el.hidden = on; });
    box.innerHTML = on ? window.CD_LOADER('loader') + '<div class="flex max-w-[44ch] flex-col gap-1"><p class="font-text-default-semibold">Reading your report</p><p class="font-caption-default text-body-muted"><span>The PDF is already in Scans &amp; documents.</span> <span>If you close this window, you can check its values from there.</span></p></div>' : '';
    if (on) up.focus({ preventScroll: true });
  }
  function take(f) {
    if (!f || timer || !(f.type === 'application/pdf' || /\.pdf$/i.test(f.name)) || !is(up.dataset.uploadType, f.name)) return;
    vo2Page = up.dataset.uploadType === 'vo2';
    var t = L.add(f.name, vo2Page || /vo2/i.test(f.name) ? 'vo2' : /sweat|suor/i.test(f.name) ? 'sweat' : 'lactate');
    if (f instanceof Blob) files[t.id] = URL.createObjectURL(f);
    reading(true);
    timer = setTimeout(function () { next = t.id; window.cdCloseDialog(up); }, 2200);
  }
  up.querySelector('input[type="file"]').addEventListener('change', function () { take(this.files[0]); });
  dz.addEventListener('drop', function (e) { take(e.dataTransfer && e.dataTransfer.files[0]); });
  up.addEventListener('close', function () {
    clearTimeout(timer); timer = 0;
    reading(false);
    var go = next; next = null;
    if (go) open(go, up.cdOpener, vo2Page);
  });
  // Admin tools > Example states > Upload a lab test: Upload test opens as if this file had just been chosen
  function example() {
    if (ROUTER) location.hash = '#lab-tests';
    setTimeout(function () {
      var b = [].filter.call(document.querySelectorAll('[data-open="upload-modal"][data-upload-type="lab"]'), function (x) { return x.getClientRects().length; })[0];
      if (!b) { location.href = 'lab-tests.html#example'; return; }
      b.click();
      take({ name: L.picked('all') || L.picked('odd') ? 'Lactate-Test-Augusto-21-11-2026.pdf' : 'Lactate-Report.pdf' });
    }, 150);
  }
  if (!ROUTER && location.hash === '#example') { history.replaceState(null, '', location.pathname + location.search); window.addEventListener('load', example); }

  window.cdLabCheck = { is: is, open: open, example: example };
})();
