window.CD_OPTIONS = ['A', 'B'];
// The workout window with less in its Summary. Nothing is taken out: the same cards, in other tabs.
// A: four tabs, one question each. Summary: how it went. Details: the numbers of the whole ride, against the rider's usual.
//    Map & charts: where and when, with the climbs, the hard efforts and the intervals under the charts they belong to.
//    Compare: against similar rides and against the rider's best (Curves and Similar in one).
// B: the same tabs as today, and one more, Details, with everything that is now in the lower half of the Summary.
// The window opens by itself on this page, and the bar moves into it: a window covers what is under it.
(function () {
  var d = document.getElementById('workout-modal'), root = document.documentElement;
  var pt = function () { return window.cdI18n && cdI18n.lang() === 'pt'; }, L = function (en, p) { return pt() ? p : en; };
  var $ = function (s) { return d.querySelector(s); };
  var panel = function (n) { return $('#wo-p-' + n); }, tab = function (n) { return $('#wo-t-' + n); };
  var undo = [];
  function move(node, to, first) { // leaves a mark, to put it back
    if (!node) return;
    var mark = document.createComment('');
    node.parentNode.insertBefore(mark, node); to.insertBefore(node, first ? to.firstChild : null);
    undo.unshift(function () { mark.parentNode.insertBefore(node, mark); mark.remove(); });
  }
  function name(n, text) { // a tab's name on this page
    var t = tab(n), was = t.innerHTML;
    t.setAttribute('translate', 'no'); t.textContent = text;
    undo.unshift(function () { t.removeAttribute('translate'); t.innerHTML = was; });
  }
  function hide(el) { if (!el) return; el.style.display = 'none'; undo.unshift(function () { el.style.display = ''; }); }
  function group(to) { var g = document.createElement('div'); g.className = 'wo-cards'; to.appendChild(g); undo.unshift(function () { g.remove(); }); return g; }
  function details() { // the new tab, after Summary
    var t = tab('summary').cloneNode(false), p = panel('summary').cloneNode(false);
    t.id = 'wo-t-details'; t.setAttribute('aria-controls', 'wo-p-details'); t.setAttribute('aria-selected', 'false'); t.tabIndex = -1;
    t.setAttribute('translate', 'no'); t.textContent = L('Details', 'Detalhes');
    p.id = 'wo-p-details'; p.setAttribute('aria-labelledby', 'wo-t-details'); p.hidden = true; p.removeAttribute('data-busy'); p.inert = false;
    tab('summary').after(t); panel('summary').after(p);
    undo.unshift(function () { t.remove(); p.remove(); });
    return p;
  }
  function arrange(option) {
    undo.forEach(function (f) { f(); }); undo = [];
    if (option === 'Atual' || !panel('summary')) return; // a planned or a missed workout has no tabs: it stays
    var S = panel('summary'), lower = S.querySelectorAll(':scope > .wo-cards')[1], page = details();
    var climbs = S.querySelector('[data-wo-profile]'); climbs = climbs && climbs.closest('.wo-card');
    var efforts = S.querySelector('.wo-efforts'), all = S.querySelector('.wo-all'); efforts = efforts && efforts.closest('.wo-card');
    if (option === 'A') {
      if (climbs || efforts || all) { var g = group(panel('data')); [climbs, efforts, all].forEach(function (x) { move(x, g); }); }
      var map = panel('data').querySelector('.wo-map');
      name('data', map ? L('Map & charts', 'Mapa e gráficos') : L('Charts', 'Gráficos'));
      name('zones', L('Compare', 'Comparar'));
      if (panel('similar')) { move(panel('similar').firstElementChild, panel('zones'), true); hide(tab('similar')); }
    }
    move(lower, page);
  }
  // ---------- When the window draws itself, and when another option is picked ----------
  var bar, now = root.dataset.option, again = function () { seen.disconnect(); arrange(now); if (bar && d.open) d.appendChild(bar); seen.observe(d, { childList: true }); };
  var seen = new MutationObserver(function (list) { if (list.some(function (m) { return [].some.call(m.addedNodes, function (n) { return n.matches && n.matches('.wo-body'); }); })) { undo = []; again(); } });
  seen.observe(d, { childList: true });
  window.addEventListener('cd-option', function (e) {
    now = e.detail; bar = bar || document.querySelector('.op-bar');
    if (!d.open) return;
    var on = $('.wo-tabs [aria-selected="true"]'); again();
    if (on && on.id !== 'wo-t-summary' && tab('summary')) tab('summary').click(); // the same start for each option
    else window.dispatchEvent(new Event('resize'));
  });
  d.addEventListener('close', function () { if (bar) document.body.appendChild(bar); again2(); });
  // The climbs' profile is drawn with the Summary: for a moment it is there, before anything is seen
  d.addEventListener('click', function (e) {
    var t = e.target.closest('#wo-t-data'); if (!t || now !== 'A') return;
    var S = panel('summary'); S.hidden = false; window.dispatchEvent(new Event('resize')); S.hidden = true;
  });
  // ---------- To open it again ----------
  var opener = document.createElement('button'), again2 = function () { opener.hidden = d.open; };
  opener.type = 'button'; opener.className = 'op-open'; opener.setAttribute('translate', 'no'); opener.textContent = 'Abrir o treino';
  opener.addEventListener('click', function () { window.cdWorkout.open('done', opener); again2(); });
  document.body.appendChild(opener);
  new MutationObserver(again2).observe(d, { attributes: true, attributeFilter: ['open'] });
  setTimeout(function () { bar = document.querySelector('.op-bar'); if (!d.open) window.cdWorkout.open(/treino=(\w+)/.test(location.search) ? RegExp.$1 : 'done', opener); again2(); }, 900);
})();
