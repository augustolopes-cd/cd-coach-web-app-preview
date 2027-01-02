// Studio setup (Bike fits, under the fits): the settings of an indoor bike, typed in by the rider. Not a bike fit: there is no report,
// and the values are the ones on the bike's own scales, a number or a letter, never millimetres worked out from them.
// - Bike fits page: a card for each setup, as the fits', and Add, with a menu of two: Upload bike fit, Add studio setup
// - #studio-setup/<id> (studio-setup.html?setup=…): the setup's page, with the bike drawn and each setting marked on it. Edit
//   changes the values (there is no history), and More has Delete
// - A bike fit of an indoor bike, with its PDF, is a bike fit like any other (bike-fit.js)
// - Kept for the browser tab (sessionStorage "cd-setups", per profile). Augusto's two setups are examples
(function () {
  var cards = document.querySelector('[data-su-cards]'), view = document.querySelector('[data-view="studio-setup"]');
  if (!cards && !view) return;
  var ROUTER = !!window.__cdRouter, PROFILE = window.CD_PROFILE || 'augusto', KEY = 'cd-setups', ICON = window.CD_ICON;
  var link = function (id) { return ROUTER ? '#studio-setup/' + id : 'studio-setup.html?setup=' + id; };
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };

  // ---------- What can be set ----------
  // The same four on every bike, and the crank, which is in mm. In this order on the drawing, the list and the form
  var SETTINGS = [
    { key: 'height', label: 'Saddle height', desc: 'The saddle post, up or down.' },
    { key: 'setback', label: 'Saddle setback', desc: 'The saddle, forwards or backwards.' },
    { key: 'barH', label: 'Handlebar height', desc: 'The handlebar post, up or down.' },
    { key: 'barX', label: 'Handlebar reach', desc: 'The handlebar, closer or further away.' },
    { key: 'crank', label: 'Crank length', desc: 'From the centre of the bottom bracket to the centre of the pedal axle.' }
  ];
  var KEYS = SETTINGS.map(function (s) { return s.key; });
  // Under the drawing in the form: where the values are on each bike. crank: the only length the bike has
  var HINT = {
    kickr: 'Copy the numbers from the rulers on the posts.',
    wattbike: 'Copy the numbers from the scales on the bike, in cm. Its cranks are 170 mm.',
    zwift: 'Copy the letters on the bike, and the number of the saddle setback if yours has one.',
    other: 'Copy the number or the letter on each scale of the bike.'
  };
  var CRANK = { wattbike: 170 };

  // ---------- The bikes ----------
  // Each one drawn from its maker's side photo (bike-drawings.js), not to scale with the values
  var BIKES = window.CD_BIKES.indoor;

  // A drawing with its numbers over it. on: the setting picked; nums: false leaves only the bike
  function fig(bike, o) {
    o = o || {};
    var b = BIKES[bike], v = b.box;
    var arrows = KEYS.map(function (k) {
      var a = b.at[k]; if (a[0] === a[2] && a[1] === a[3]) return '';
      var d = Math.atan2(a[3] - a[1], a[2] - a[0]), h = 15, p = function (x, y, t) { return 'M' + (x + h * Math.cos(t + .6)).toFixed(1) + ' ' + (y + h * Math.sin(t + .6)).toFixed(1) + 'L' + x + ' ' + y + 'L' + (x + h * Math.cos(t - .6)).toFixed(1) + ' ' + (y + h * Math.sin(t - .6)).toFixed(1); };
      return '<path class="su-arrow" data-k="' + k + '" d="M' + a[0] + ' ' + a[1] + 'L' + a[2] + ' ' + a[3] + p(a[0], a[1], d) + p(a[2], a[3], d + Math.PI) + '"/>';
    }).join('');
    var marks = o.nums === false ? '' : KEYS.map(function (k, i) {
      var a = b.at[k];
      return '<span class="su-mk" data-k="' + k + '" style="left:' + ((a[4] - v[0]) / v[2] * 100).toFixed(2) + '%;top:' + ((a[5] - v[1]) / v[3] * 100).toFixed(2) + '%">' + (i + 1) + '</span>';
    }).join('');
    return '<div class="su-fig' + (o.cls ? ' ' + o.cls : '') + '" data-on="' + (o.on || '') + '" aria-hidden="true"><div class="su-fig-in" style="aspect-ratio:' + v[2] + '/' + v[3] + '"><svg viewBox="' + v.join(' ') + '">' + b.draw + b.crank + (o.nums === false ? '' : arrows) + '</svg>' + marks + '</div></div>';
  }
  function light(el, k) { // the setting k in the accent colour, in the drawing inside el
    var f = el.querySelector('.su-fig'); if (!f) return;
    f.dataset.on = k || '';
    f.querySelectorAll('[data-k]').forEach(function (x) { x.classList.toggle('is-on', x.dataset.k.split(' ').indexOf(k) >= 0); });
  }

  // ---------- The rider's setups ----------
  var EXAMPLES = PROFILE !== 'augusto' ? [] : [
    { id: 'zwift-ride', bike: 'zwift', date: '2026-11-20', v: { height: 'K', setback: '20', barH: 'K', barX: 'K', crank: 170 } },
    { id: 'wattbike-atom', bike: 'wattbike', date: '2026-09-18', v: { height: '71', setback: '5', barH: '62', barX: '3', crank: 170 } }
  ];
  var kept = {};
  try { kept = JSON.parse(sessionStorage.getItem(KEY) || '{}') || {}; } catch (e) {}
  var all = kept[PROFILE] || EXAMPLES;
  function store(list) { all = kept[PROFILE] = list; try { sessionStorage.setItem(KEY, JSON.stringify(kept)); } catch (e) {} }
  var find = function (id) { return all.filter(function (s) { return s.id === id; })[0]; };
  var title = function (s) { return s.bike === 'other' ? s.name : BIKES[s.bike].name; };
  // As the rider wrote it: never translated. The crank is a length, so its number follows the page's language
  function show(s, k) {
    var v = s.v[k];
    return !v ? '<span class="text-body-subtle"><span aria-hidden="true">–</span><span class="sr-only">Not set</span></span>' : k === 'crank' ? v + ' mm' : '<span translate="no">' + esc(v) + '</span>';
  }

  // ---------- The cards ----------
  function list() {
    if (!cards) return;
    cards.closest('section').hidden = !all.length;
    cards.innerHTML = all.map(function (s) {
      return '<a class="card relative flex flex-col gap-3 p-4 text-inherit transition-transform duration-(--duration-base) ease-enter hover:scale-(--scale-hover) active:scale-(--scale-press) active:duration-(--duration-instant) focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus motion-reduce:transform-none motion-reduce:transition-none" data-card href="' + link(s.id) + '" aria-label="' + esc(title(s)) + ', studio setup. View details">' +
        '<div class="flex h-5 min-w-0 flex-wrap items-center gap-x-2 gap-y-5 overflow-hidden pr-5"><h3 class="max-w-full flex-none truncate font-label text-body-muted">Indoor bike</h3><span class="flex h-5 flex-none items-center gap-2"><span class="h-4 w-px flex-none bg-line-strong"></span><span class="whitespace-nowrap font-caption-default-semibold">' + window.cdLab.ago(s.date) + '</span></span></div>' +
        '<div class="flex min-w-0 flex-col gap-1"><p class="font-title-4-mobile [overflow-wrap:anywhere] lg:font-title-4" translate="no">' + esc(title(s)) + '</p><p class="font-caption-default text-body-muted">Added by you</p></div>' +
        '<span class="card-arrow" aria-hidden="true">' + ICON('chevron-right') + '</span></a>';
    }).join('');
  }

  // ---------- A setup's page ----------
  var now = null, sel = 'height';
  function render(id) {
    var s = find(id);
    if (!s) { if (!ROUTER) location.replace('bike-fit.html'); else if (location.hash.indexOf('#studio-setup') === 0) location.replace('#bike-fit'); return; }
    if (now !== id) sel = (KEYS.filter(function (k) { return s.v[k]; })[0]) || 'height'; // another bike starts on its first setting
    now = id;
    view.querySelector('[data-su-title]').textContent = title(s);
    view.querySelector('[data-su-date]').textContent = window.cdLab.date(s.date);
    view.querySelector('[data-su-ago]').textContent = 'Edited ' + window.cdLab.ago(s.date);
    view.querySelector('[data-su-fig]').innerHTML = fig(s.bike, { cls: 'su-fig-page' });
    view.querySelector('[data-su-list]').innerHTML = SETTINGS.map(function (x, i) {
      return '<button class="bf-li" type="button" data-su-pick="' + x.key + '"><span class="bf-num">' + (i + 1) + '</span><span class="bf-li-label">' + x.label + '</span><span class="bf-li-val">' + show(s, x.key) + '</span></button>';
    }).join('');
    pick(sel);
  }
  function pick(k) {
    var i = KEYS.indexOf(k), x = SETTINGS[i];
    sel = k; light(view, k);
    view.querySelectorAll('[data-su-pick]').forEach(function (b) { var on = b.dataset.suPick === k; b.classList.toggle('is-selected', on); b.setAttribute('aria-pressed', String(on)); });
    view.querySelector('[data-su-now]').innerHTML = '<div class="bf-card-head"><span class="bf-num">' + (i + 1) + '</span>' + x.label + '</div><p class="font-title-3-mobile tabular-nums">' + show(find(now), k) + '</p><p class="font-text-small text-body-muted">' + x.desc + '</p>';
  }

  // ---------- Add or edit ----------
  // The drawing and the fields: beside each other on desktop, one over the other in the sheet. The setting of the field in use is lit
  // in the drawing. One value is enough; the bike needs a name only when it isn't one of the three
  var D = null, editing = null, bike = 'kickr', pickBike = null, crank = null;
  var $ = function (q) { return D.querySelector(q); };
  function build() {
    D = document.createElement('dialog');
    D.className = 'modal modal-split'; D.id = 'setup-modal'; D.setAttribute('aria-labelledby', 'setup-modal-title');
    D.innerHTML = '<div class="modal-header"><h2 class="heading-l" id="setup-modal-title">Add studio setup</h2>' +
      '<button class="icon-btn modal-close ml-auto" type="button" data-close aria-label="Close">' + ICON('close', 'text-body-subtle') + '</button></div><div class="hdivider" role="presentation"></div>' +
      '<form class="split" novalidate><div class="split-side">' +
        '<div class="field"><span class="field-label" id="setup-bike-label">Bike</span><button class="input field-date" id="setup-bike" type="button" aria-labelledby="setup-bike-label setup-bike-value"><span id="setup-bike-value" data-select-value></span>' + ICON('chevron-down', 'text-body-subtle') + '</button></div>' +
        '<div class="field" data-su-name><label class="field-label" for="setup-name">Name</label><input class="input" id="setup-name" type="text" maxlength="40" autocomplete="off"><p class="field-error" id="setup-name-error" hidden>Enter the name of the bike</p></div>' +
        '<div class="su-fields">' + SETTINGS.map(function (x, i) {
          var id = 'setup-' + x.key;
          return '<div class="field" data-su-field="' + x.key + '"><label class="field-label" for="' + id + '"><span class="bf-num" aria-hidden="true">' + (i + 1) + '</span><span>' + x.label + '</span></label>' + (x.key === 'crank'
            ? '<span class="field-unit"><input class="input" id="' + id + '" type="text" autocomplete="off" aria-describedby="setup-crank-unit"><span id="setup-crank-unit">mm</span></span>'
            : '<input class="input" id="' + id + '" type="text" maxlength="6" autocomplete="off" autocapitalize="characters" spellcheck="false" aria-describedby="setup-hint">') + '</div>';
        }).join('') + '</div><p class="field-error" id="setup-error" role="alert" hidden>Add at least one setting</p></div>' +
      '<div class="split-art"><div data-su-fig></div><p class="font-text-small text-body-muted" id="setup-hint"></p></div>' +
      '<div class="split-foot flex justify-end gap-2"><button class="btn btn-lg btn-ghost" type="button" data-close>Cancel</button><button class="btn btn-lg btn-primary" type="submit" data-su-save>Add</button></div></form>';
    document.body.appendChild(D);
    crank = window.cdNumberField($('#setup-crank'), { decimals: 1, digits: 3 });
    pickBike = window.cdSelect($('#setup-bike'), { title: 'Bike', value: 'kickr', onPick: setBike, options: ['kickr', 'wattbike', 'zwift', 'other'].map(function (k) { return { value: k, label: BIKES[k].name || 'Another bike' }; }) });
    $('form').addEventListener('focusin', function (e) { var f = e.target.closest('[data-su-field]'); light(D, f ? f.dataset.suField : ''); });
    $('#setup-name').addEventListener('input', function () { wrong(false); });
    $('.su-fields').addEventListener('input', function () { none(false); });
    $('form').addEventListener('submit', save);
    D.addEventListener('close', function () { var f = D.cdDone; D.cdDone = null; if (f) f(); });
  }
  function setBike(k) {
    bike = k;
    $('[data-su-name]').hidden = k !== 'other';
    $('[data-su-field="crank"]').hidden = !!CRANK[k];
    $('#setup-hint').textContent = HINT[k];
    $('[data-su-fig]').innerHTML = fig(k);
    if (CRANK[k]) $('.su-mk[data-k="crank"]').remove(); // no field for it, so no number either
  }
  function wrong(bad) { // the name is missing
    var n = $('#setup-name');
    $('#setup-name-error').hidden = !bad; n.classList.toggle('is-error', bad); n.setAttribute('aria-invalid', String(bad));
    if (bad) n.setAttribute('aria-describedby', 'setup-name-error'); else n.removeAttribute('aria-describedby');
  }
  function none(bad) { $('#setup-error').hidden = !bad; }
  function form(s, opener) {
    if (!D) build();
    editing = s;
    $('#setup-modal-title').textContent = s ? 'Edit studio setup' : 'Add studio setup';
    $('[data-su-save]').textContent = s ? 'Save' : 'Add';
    KEYS.forEach(function (k) { var i = $('#setup-' + k); i.value = s && s.v[k] ? String(s.v[k]) : ''; i.dispatchEvent(new Event('input', { bubbles: true })); }); // the crank's number field reads it
    $('#setup-name').value = s && s.name || '';
    wrong(false); none(false);
    pickBike.set(s ? s.bike : 'kickr'); setBike(s ? s.bike : 'kickr');
    window.cdOpenDialog(D, opener);
  }
  function save(e) {
    e.preventDefault();
    var v = {}, name = $('#setup-name').value.trim(), noName = bike === 'other' && !name, was = editing;
    KEYS.forEach(function (k) { var x = k === 'crank' ? null : $('#setup-' + k).value.trim().toUpperCase(); if (x) v[k] = x; });
    var empty = !Object.keys(v).length;
    wrong(noName); none(empty);
    if (noName || empty) { $(noName ? '#setup-name' : '#setup-height').focus(); return; }
    var mm = CRANK[bike] || crank.value(); if (mm) v.crank = mm;
    var s = { id: was ? was.id : 'setup-' + Date.now(), bike: bike, date: window.cdLab.today, v: v };
    if (bike === 'other') s.name = name;
    D.cdDone = function () {
      store([s].concat(all.filter(function (x) { return x.id !== s.id; }))); // the newest first, as the fits
      list();
      if (was && view) render(s.id);
      window.cdDeleted.announce(was ? 'Studio setup saved.' : 'Studio setup added.');
    };
    window.cdCloseDialog(D);
  }

  // ---------- Buttons ----------
  function upload(opener) { // the window takes its words from the button that opens it
    var b = document.createElement('button');
    b.hidden = true; b.dataset.open = 'upload-modal'; b.dataset.uploadType = 'bikefit';
    document.body.appendChild(b); b.click(); b.remove();
    document.getElementById('upload-modal').cdOpener = opener;
  }
  function remove(opener) {
    var s = find(now);
    window.cdConfirmDelete({ title: 'Delete this studio setup?', opener: opener, html: '<span>The settings of ' + esc(title(s)) + ' will be deleted.</span>',
      onDelete: function () {
        store(all.filter(function (x) { return x.id !== s.id; }));
        window.cdDeleted.flash('Studio setup deleted.');
        if (!ROUTER) { location.href = 'bike-fit.html'; return; }
        list(); location.hash = '#bike-fit';
        setTimeout(function () { var h = document.querySelector('[data-view="bike-fit"] h1'); h.tabIndex = -1; h.focus({ preventScroll: true }); }, 60);
      } });
  }
  document.addEventListener('click', function (e) {
    var t = e.target.closest && e.target.closest('[data-su-menu], [data-su-edit], [data-su-more], [data-su-pick], .su-fig-page [data-k]');
    if (!t) return;
    if (t.hasAttribute('data-su-menu')) window.cdMore(t, { title: 'Add', words: true, items: [
      { label: 'Upload bike fit', icon: 'document', act: function () { upload(t); } },
      { label: 'Add studio setup', icon: 'edit', act: function () { form(null, t); } }
    ] });
    else if (t.hasAttribute('data-su-edit')) form(find(now), t);
    else if (t.hasAttribute('data-su-more')) window.cdMore(t, { title: title(find(now)), items: [{ label: 'Delete this studio setup', icon: 'trash', danger: true, act: function () { remove(t); } }] });
    else pick(t.dataset.suPick || t.dataset.k);
  });

  list();
  window.__suRender = render;
  if (view && !ROUTER) render(new URLSearchParams(location.search).get('setup'));
})();
