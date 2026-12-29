// Onboarding, its eight steps (onboarding.html; #onboarding in the artifact).
// - One step at a time. The step is in the address (#onboarding/3, or onboarding.html#3), so the browser's Back works
//   and Admin tools > WIP features > Onboarding opens any of them.
// - Continue checks the step (CHECKS). What is missing is said under each field or question, and focus goes to the first
//   one; each message goes away once its field changes.
// Prototype: nothing is saved, connecting is instant, and Done leads to Overview.
(function () {
  var form = document.getElementById('onb-form');
  if (!form) return;
  var $ = function (id) { return document.getElementById(id); };
  var all = function (sel) { return [].slice.call(form.querySelectorAll(sel)); };
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  var router = !!window.__cdRouter, P = window.CD_P || null, TOTAL = 8;

  // ---------- Errors ----------
  // The message under a field or a question's title (#onb-<key>-error): shown or hidden, and linked to the field while it shows
  function error(key, field, on) {
    var msg = $('onb-' + key + '-error');
    msg.hidden = !on;
    if (!field) return;
    field.classList.toggle('is-error', on);
    if (field.tagName !== 'BUTTON') field.setAttribute('aria-invalid', String(on));
    var ids = (field.getAttribute('aria-describedby') || '').split(' ').filter(function (id) { return id && id !== msg.id; }); // a unit stays
    if (on) ids.push(msg.id);
    if (ids.length) field.setAttribute('aria-describedby', ids.join(' ')); else field.removeAttribute('aria-describedby');
  }
  // A question with one answer (radios named onb-<key>): its value, or null
  function answer(key) { var r = form.querySelector('input[name="onb-' + key + '"]:checked'); return r ? r.value : null; }
  function setNumber(input, v) { // a number field (number-field.js) filled in by the page
    if (v == null) return;
    var pt = window.cdI18n && window.cdI18n.lang() === 'pt';
    input.value = String(v).replace('.', pt ? ',' : '.');
    input.dispatchEvent(new Event('input'));
  }

  // ---------- 1. Connect ----------
  var linked = { strava: false, intervals: false }, assumed = false; // assumed: a later step was opened directly, so Strava is taken as connected
  var NAMES = { strava: 'Strava', intervals: 'Intervals.icu' };
  var isLinked = function () { return linked.strava || linked.intervals; };
  var first = ((P && P.name) || 'Augusto Lopes').split(' ');
  $('onb-title-1').textContent = 'Connect your rides, ' + first[0] + '.';
  function renderLinks() {
    all('[data-provider]').forEach(function (box) {
      var p = box.dataset.provider, on = linked[p], btn = box.querySelector('[data-connect]');
      box.querySelector('[data-connected]').hidden = !on;
      box.querySelector('[data-none]').hidden = on;
      btn.className = 'btn btn-md ' + (on ? 'btn-primary' : 'btn-' + p);
      btn.textContent = on ? 'Disconnect' : 'Connect ' + NAMES[p];
      if (on) btn.setAttribute('aria-describedby', 'onb-' + p + '-name'); else btn.removeAttribute('aria-describedby');
    });
    // Your profile: where its details came from
    var from = NAMES[linked.strava || !linked.intervals ? 'strava' : 'intervals'];
    form.querySelector('[data-from-title]').textContent = 'Details retrieved from ' + from;
    form.querySelector('[data-from-body]').textContent = 'We got these details from your ' + from + ' account, have a look and edit anything that might not be up to date.';
    renderBar();
  }
  form.addEventListener('click', function (e) {
    var btn = e.target.closest('[data-connect]');
    if (!btn) return;
    var p = btn.closest('[data-provider]').dataset.provider;
    linked[p] = !linked[p];
    assumed = false;
    if (isLinked()) error('connect', null, false);
    renderLinks();
    $('onb-connect-status').textContent = linked[p] ? 'Connected' : '';
  });

  // ---------- 2. Your profile ----------
  // Filled in from the demo profile in use, as if from the account connected in step 1
  var D = P && P.empty ? { ftp: P.ftp } : P ? { height: P.detail.height * 100, weight: P.kg, ftp: P.ftp, hr: P.pp.maxhr } : { height: 175, weight: 60, ftp: 250, hr: 195 };
  $('onb-first').value = first[0];
  $('onb-last').value = first.slice(1).join(' ');
  $('onb-dob').value = P && P.empty ? '' : '12/12/2000';
  var clear = function (key) { return function () { error(key, $('onb-' + key), false); }; };
  var num = {};
  [['height', 0, 3], ['weight', 1, 3], ['ftp', 0, 4, true], ['maxhr', 0, 3]].forEach(function (f) {
    num[f[0]] = window.cdNumberField($('onb-' + f[0]), { decimals: f[1], digits: f[2], onInput: f[3] ? clear(f[0]) : null });
  });
  setNumber($('onb-height'), D.height && Math.round(D.height));
  setNumber($('onb-weight'), D.weight);
  setNumber($('onb-ftp'), D.ftp);
  setNumber($('onb-maxhr'), D.hr);
  ['first', 'last'].forEach(function (k) { $('onb-' + k).addEventListener('input', clear(k)); });
  // Date of birth: DD/MM/YYYY, the slashes are put in while typing
  var dob = $('onb-dob');
  dob.addEventListener('input', function (e) {
    error('dob', dob, false);
    if (/^delete/.test(e.inputType || '') || dob.selectionStart < dob.value.length) return;
    var d = dob.value.replace(/\D/g, '').slice(0, 8);
    dob.value = d.slice(0, 2) + (d.length >= 2 ? '/' : '') + d.slice(2, 4) + (d.length >= 4 ? '/' : '') + d.slice(4);
  });
  function dobOk() {
    var m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(dob.value.trim());
    if (!m) return false;
    var d = new Date(+m[3], m[2] - 1, +m[1]);
    return d.getMonth() === m[2] - 1 && +m[3] > 1900 && d < new Date(); // a day that exists, in the past
  }
  // Country and city (a short list, for the prototype). The country names are the browser's, in the page's language
  var PLACES = {
    PT: ['Aveiro', 'Braga', 'Coimbra', 'Évora', 'Faro', 'Funchal', 'Leiria', 'Lisboa', 'Porto', 'Setúbal', 'Viseu'],
    ES: ['Barcelona', 'Bilbao', 'Girona', 'Madrid', 'Sevilla', 'Valencia'], FR: ['Annecy', 'Bordeaux', 'Lyon', 'Nice', 'Paris', 'Toulouse'],
    IT: ['Bergamo', 'Bologna', 'Firenze', 'Milano', 'Roma', 'Torino'], BE: ['Antwerpen', 'Brussels', 'Gent', 'Leuven', 'Liège'],
    NL: ['Amsterdam', 'Eindhoven', 'Maastricht', 'Rotterdam', 'Utrecht'], DE: ['Berlin', 'Freiburg', 'Hamburg', 'Köln', 'München'],
    GB: ['Bristol', 'Edinburgh', 'Leeds', 'London', 'Manchester'], US: ['Austin', 'Boulder', 'Los Angeles', 'New York', 'San Francisco'],
    BR: ['Belo Horizonte', 'Curitiba', 'Florianópolis', 'Rio de Janeiro', 'São Paulo']
  };
  var country = $('onb-country'), city = $('onb-city');
  var opts = function (list, v) { return list.map(function (o) { return '<option value="' + o[0] + '"' + (o[0] === v ? ' selected' : '') + '>' + o[1] + '</option>'; }).join(''); };
  function renderCountries(v) {
    var lang = window.cdI18n && window.cdI18n.lang() === 'pt' ? 'pt-PT' : 'en', names = window.Intl && Intl.DisplayNames ? new Intl.DisplayNames([lang], { type: 'region' }) : null;
    var list = Object.keys(PLACES).map(function (c) { return [c, names ? names.of(c) : c]; }).sort(function (a, b) { return a[1].localeCompare(b[1], lang); });
    country.innerHTML = opts(list, v);
  }
  function renderCities(v) { city.innerHTML = opts(PLACES[country.value].map(function (c) { return [c, c]; }), v); }
  renderCountries('PT');
  renderCities('Évora');
  country.addEventListener('change', function () { renderCities(); });
  new MutationObserver(function () { renderCountries(country.value); }).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });

  // ---------- 3 and 5. Questions ----------
  all('[data-question]').forEach(function (g) {
    g.addEventListener('change', function () { error(g.dataset.question, null, false); if (g.dataset.question === 'hours') renderWeek(); });
  });

  // ---------- 4. Your target ----------
  // Choosing a goal opens its details inside the option (CSS): the race, the text box of "Something else", or a box
  // for extra notes (the other three; always optional)
  all('input[name="onb-goal"]').forEach(function (r) {
    r.addEventListener('change', function () {
      error('goal', null, false);
      // The details have opened: keep the whole option clear of the bar at the bottom
      setTimeout(function () { reveal(r); }, reduce.matches ? 0 : 220);
    });
  });
  function reveal(el) { el.closest('.goal').scrollIntoView({ block: 'nearest', behavior: reduce.matches ? 'auto' : 'smooth' }); }
  var name = $('onb-name'), custom = $('onb-custom'), dateBtn = $('onb-date');
  name.addEventListener('input', function () { error('name', name, false); });
  custom.addEventListener('input', function () { error('custom', custom, false); });
  // How long is left until a date
  var between = function (a, b) { return Math.round((Date.UTC(b.getFullYear(), b.getMonth(), b.getDate()) - Date.UTC(a.getFullYear(), a.getMonth(), a.getDate())) / 864e5); };
  function toGo(d) {
    var left = between(new Date(), d);
    return left < 14 ? (left === 1 ? '1 day to go' : left + ' days to go') : Math.floor(left / 7) + ' weeks to go';
  }
  // Race date (calendar.js): one day, or a first and a last day with the calendar's Several days switch (off by
  // default). Once chosen, the field says how long there is to go
  var shown = '';
  function hint() {
    var d = date.value(), html = d ? toGo(d) : '';
    if (html !== shown) $('onb-date-hint').textContent = shown = html; // the same text isn't read out again
  }
  var date = window.cdDatePicker(dateBtn, { title: 'Race date', range: true, onPick: function (d, last) {
    // The field's label, its bottom sheet's title and the popover's name
    ['onb-date-label', 'onb-date-sheet-title'].forEach(function (id) { $(id).textContent = last ? 'Race dates' : 'Race date'; });
    $('onb-date-calendar').setAttribute('aria-label', last ? 'Race dates' : 'Race date');
    error('date', dateBtn, false);
    hint();
  } });


  // ---------- 6. Your physical needs ----------
  // "No physical issues" and the rest rule each other out
  var conditions = all('input[name="onb-condition"]'), other = $('onb-other');
  conditions.forEach(function (c) {
    c.addEventListener('change', function () {
      if (c.checked) conditions.forEach(function (x) { if (x !== c && (c.value === 'none' || x.value === 'none')) x.checked = false; });
      error('condition', null, false);
    });
  });
  other.addEventListener('input', function () { error('condition', null, false); });

  // ---------- 7. Your training week ----------
  // Minutes to 30m, 1h, 1h30m (locales/copy.json > numbers > durations)
  var dur = function (m) { var h = Math.floor(m / 60), r = m % 60; return (h ? h + 'h' : '') + (r ? (r < 10 ? '0' : '') + r + 'm' : h ? '' : '0m'); };
  var days = all('[data-day]').map(function (row) {
    var sw = row.querySelector('[role="switch"]'), out = row.querySelector('[data-value]'), min = +row.dataset.min, day = { on: min > 0, min: min || 60, sw: sw };
    day.render = function () {
      row.classList.toggle('is-off', !day.on);
      sw.setAttribute('aria-checked', String(day.on));
      row.querySelector('[data-rest]').hidden = day.on;
      row.querySelector('[data-time]').hidden = !day.on;
      out.textContent = dur(day.min);
      row.querySelectorAll('[data-minutes]').forEach(function (b) {
        var to = day.min + +b.dataset.minutes;
        if (to < 30 || to > 480) b.setAttribute('aria-disabled', 'true'); else b.removeAttribute('aria-disabled'); // it keeps the focus
      });
    };
    sw.addEventListener('click', function () { day.on = !day.on; day.render(); renderWeek(); });
    row.addEventListener('click', function (e) {
      var b = e.target.closest('[data-minutes]');
      if (!b || b.hasAttribute('aria-disabled')) return;
      day.min += +b.dataset.minutes;
      day.render();
      renderWeek();
    });
    day.render();
    return day;
  });
  // Hours a week that fit the rider's history: from the answer in step 3 (placeholder values; 6 to 8 is Figma's, shown with no answer)
  var SUGGEST = { lt_2: [2, 3], '2_5': [4, 6], '5_10': [8, 12], gt_10: [12, 16] };
  // The week is a range: at most, every day's maximum time; at least, 80% of it, to the half hour below (placeholder)
  var week = function () { return days.reduce(function (t, d) { return t + (d.on ? d.min : 0); }, 0); };
  function renderWeek() {
    var most = week(), least = Math.max(Math.min(30, most), Math.floor(most * .8 / 30) * 30), fit = SUGGEST[answer('hours')] || [6, 8];
    if (most) error('days', null, false);
    var text = least === most ? dur(most) : dur(least) + '–' + dur(most);
    if ($('onb-total-value').textContent !== text) $('onb-total-value').textContent = text; // the same text isn't read out again
    $('onb-over-body').textContent = 'We’d suggest adjusting your daily hours to land around ' + fit[0] + 'h to ' + fit[1] + 'h a week. But if you want to increase them, let’s go for it!';
    $('onb-over').hidden = (least + most) / 2 <= fit[1] * 60; // the middle of the range
  }
  renderWeek();

  // ---------- Continue ----------
  // Each returns the fields to fix, in order: none to go on
  function ask(keys) {
    return keys.filter(function (k) { var missing = !answer(k); error(k, null, missing); return missing; })
      .map(function (k) { return form.querySelector('input[name="onb-' + k + '"]'); });
  }
  function fields(list) { // [key, field, missing]
    return list.filter(function (f) { error(f[0], f[1], f[2]); return f[2]; }).map(function (f) { return f[1]; });
  }
  var CHECKS = {
    1: function () { var none = !isLinked(); error('connect', null, none); return none ? all('[data-connect]').slice(0, 1) : []; },
    2: function () {
      return fields([['first', $('onb-first'), !$('onb-first').value.trim()], ['last', $('onb-last'), !$('onb-last').value.trim()],
        ['dob', dob, !dobOk()], ['ftp', $('onb-ftp'), !(num.ftp.value() > 0)]]);
    },
    3: function () { return ask(['tenure', 'level', 'hours']); },
    4: function () {
      var goal = answer('goal'), bad = ask(['goal']);
      if (goal === 'race') bad = fields([['name', name, !name.value.trim()], ['date', dateBtn, !date.value()]]);
      if (goal === 'custom') bad = fields([['custom', custom, !custom.value.trim()]]);
      return bad;
    },
    5: function () { return ask(['motivation', 'environment']); },
    6: function () {
      var none = !conditions.some(function (c) { return c.checked; }) && !other.value.trim();
      error('condition', null, none);
      return none ? [conditions[0]] : [];
    },
    7: function () { var none = !week(); error('days', null, none); return none ? [days[0].sw] : []; }
  };
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var bad = CHECKS[now] ? CHECKS[now]() : [];
    if (bad.length) { bad[0].focus(); return; }
    if (now < TOTAL) location.hash = href(now + 1);
    else if (router) location.hash = '#overview'; else location.href = 'index.html';
  });

  // ---------- Steps ----------
  var now = 0, main = form.closest('main'), next = form.querySelector('[type="submit"]'), back = form.querySelector('[data-onb-back]'), dots = all('.onb-steps li');
  function href(n) { return router ? '#onboarding/' + n : '#' + n; }
  function renderBar() {
    if (!now) return;
    dots.forEach(function (li, i) { li.className = i + 1 < now ? 'is-done' : i + 1 === now ? 'is-now' : ''; });
    form.querySelector('[data-onb-count]').textContent = 'Step ' + now + ' of ' + TOTAL;
    form.querySelector('.onb-progress').style.width = now / TOTAL * 100 + '%';
    back.hidden = now === 1;
    back.href = href(now - 1);
    form.querySelector('[data-onb-next]').textContent = now === TOTAL ? 'Done' : 'Continue';
    // Nothing connected yet: Continue looks disabled, and says why when it is used
    if (now === 1 && !isLinked()) next.setAttribute('aria-disabled', 'true'); else next.removeAttribute('aria-disabled');
  }
  // The step in the address, or 0 when this is not the onboarding
  function fromHash() {
    var h = location.hash.slice(1).split('/');
    if (router && h[0] !== 'onboarding') return 0;
    return Math.min(TOTAL, Math.max(1, parseInt(router ? h[1] : h[0], 10) || 1));
  }
  function show() {
    var n = fromHash(), was = now;
    if (!n) { now = 0; return; }
    if (n === was) return;
    if (n > 1 && !isLinked()) linked.strava = assumed = true;
    else if (n === 1 && assumed) linked.strava = assumed = false; // step 1 starts with nothing connected
    now = n;
    all('[data-step]').forEach(function (s) { s.hidden = +s.dataset.step !== n; });
    renderLinks();
    window.scrollTo(0, 0);
    if (was && !main.hidden) $('onb-title-' + n).focus({ preventScroll: true }); // the new step's title is read out
  }
  window.addEventListener('hashchange', show);
  show();
})();
