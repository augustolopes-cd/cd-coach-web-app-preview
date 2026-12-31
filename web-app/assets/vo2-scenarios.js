// VO2 max scenarios (prototype only): every state the VO2 max page can be in, for the team to see one by one.
//
// #vo2-scenarios (vo2-scenarios.html) has them all, numbered, in the groups of the rule that decides them. Each card has the
// numbers its page shows, from the same rules (vo2.js, state(id)), so they can't fall behind. A click opens the real page in
// that state, at its own address: #detail/vo2/<id> (detail.html?m=vo2&case=<id>). There a bar says which one it is, goes to
// the one before and the next, and back to them all. The state stays on in the other pages too (the card on Fitness) until the
// bar is closed. Admin tools > Example states > VO2 max scenarios.
// A new one: its values in vo2.js (estimates, example), its words here, and in locales/prototype.
// Loaded before app.js and detail.js, so the state is chosen before anything is drawn.
(function () {
  var V = window.cdVo2, ROUTER = !!window.__cdRouter;
  if (!V) return;
  // [title, the rule, [id, name, what happens]]. A new one goes last, so the numbers the team already uses stay the same
  var GROUPS = [
    ['No lab test', 'The number is our estimate, worked out from the best 5 min.', [
      ['rides', 'Only rides', 'The rider has added nothing. The page shows the estimate and what we expect in a month.'],
      ['garmin', 'With a Garmin value', 'Garmin’s number shows beside the estimate and never replaces it.'],
      ['stale', 'No recent all-out effort', 'No all-out 5 min in 90 days. We keep the last estimate, and Coach says how old it is.'],
      ['below', 'Below average', 'The comparison says Below average in place of Top %, and Coach says what helps.']]],
    ['With a lab test from the last 90 days', 'The test is the number, and the estimate stays beside it.', [
      ['lab', 'Test above the estimate', 'Coach says how far apart the two are.'],
      ['lower', 'Test below the estimate', 'The test still leads, even as the lower number.'],
      ['same', 'Test equal to the estimate', 'The two numbers agree, and Coach says so.'],
      ['ride', 'A new ride after the test', 'The estimate goes up. The test doesn’t change.'],
      ['all', 'Test, estimate and Garmin', 'The three numbers together. The prototype starts with this one.'],
      ['labOld', 'Test and an old estimate', 'No all-out 5 min in 90 days, so Coach doesn’t compare the two.'],
      ['labOnly', 'Test and no rides', 'There is no estimate to show beside it. The test stays the number after the 90 days too.']]],
    ['After the 90 days', 'The test and the Garmin value stay in the history and on the chart.', [
      ['past', 'Old test and old Garmin value', 'The number is the estimate again, so it can go down or up that day.']]],
    ['No rides and no lab test', 'There is no number yet. The page opens anyway, so the rider can add a test.', [
      ['nothing', 'Nothing yet', 'The page says where the number comes from. The card on Fitness opens it.'],
      ['garminOnly', 'Only a Garmin value', 'Garmin is never the number, so a dash takes its place, and Coach says how to get an estimate.']]]
  ];
  var LIST = [];
  GROUPS.forEach(function (g) { LIST = LIST.concat(g[2]); });
  var at = function (id) { for (var i = 0; i < LIST.length; i++) if (LIST[i][0] === id) return i; return -1; };
  var ALL = ROUTER ? '#vo2-scenarios' : 'vo2-scenarios.html', PAGE = ROUTER ? '#detail/vo2' : 'detail.html?m=vo2';
  var link = function (id) { return PAGE + (ROUTER ? '/' : '&case=') + id; };
  var MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  var day = function (iso) { return +iso.slice(8) + ' ' + MON[+iso.slice(5, 7) - 1]; };

  // ---------- All of them ----------
  function numbers(id) { // as over the chart on the page: the rider's number first, then the ones to compare
    var s = V.state(id), lab = s.lead === 'lab', out = s.now ? [[s.now, lab ? 'Lab test' : 'Estimate']] : [];
    if (!s.rows.length) return '';
    if (lab && s.ride) out.push([s.ride, 'Estimate']);
    if (s.other) out.push([s.other, 'Garmin']);
    return '<div class="vs-now">' + (s.now ? '' : '<div><p class="font-title-3-mobile" aria-hidden="true">—</p><p class="dt-by"><b>No estimate</b> yet</p></div>') + out.map(function (n) {
      return '<div><p class="font-title-3-mobile">' + n[0][1] + '</p><p class="dt-by"><b>' + n[1] + '</b> ' + day(n[0][0]) + '</p></div>';
    }).join('') + '</div>';
  }
  function card(s) {
    var i = at(s[0]), ready = V.has();
    var inner = '<div class="vs-head"><h3 class="font-text-default-semibold text-body">' + '<span class="vs-n">' + (i + 1) + '</span><span>' + s[1] + '</span></h3>' +
      '<p class="font-text-small text-body-muted">' + s[2] + '</p></div>' + (ready ? numbers(s[0]) : '');
    return '<li>' + (ready ? '<a class="card vs-card" href="' + link(s[0]) + '">' + inner + '<span class="card-arrow" aria-hidden="true">' + CD_ICON('chevron-right') + '</span></a>'
      : '<div class="card vs-card">' + inner + '</div>') + '</li>';
  }
  var box = document.querySelector('[data-vo2-scenarios]');
  if (box) {
    box.innerHTML = '<p class="vs-lead font-text-default text-body">' + (V.has() ? '<span>The number comes from a lab test, if there is one from the last 90 days.</span> <span>If not, it is our estimate from the rides.</span> <span>A Garmin value is only there to compare, for 90 days too.</span>'
        : 'This rider has no rides yet. Choose another profile in Admin tools to open each scenario.') + '</p>' +
      GROUPS.map(function (g, i) {
        return '<section class="flex flex-col gap-4 pt-4" aria-labelledby="vs-' + i + '"><div class="flex flex-col gap-2"><div class="section-head"><h2 class="font-title-4-mobile lg:font-title-4" id="vs-' + i + '">' + g[0] + '</h2></div>' +
          '<p class="font-text-default text-body-muted">' + g[1] + '</p></div><ul class="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">' + g[2].map(card).join('') + '</ul></section>';
      }).join('');
  }

  // From this page a scenario always starts over, also the one that is on and was changed
  if (box) box.addEventListener('click', function (e) { if (e.target.closest('a.vs-card')) V.pick(null); });

  // ---------- The bar on the page ----------
  var bar = null;
  function draw(i) {
    if (!bar) {
      bar = document.createElement('div');
      bar.className = 'vs-bar'; bar.setAttribute('role', 'region'); bar.setAttribute('aria-label', 'VO2 max scenarios');
      bar.innerHTML = '<a class="icon-btn" href="' + ALL + '" aria-label="All scenarios" title="All scenarios">' + CD_ICON('list') + '</a>' +
        '<a class="icon-btn" data-vs-prev aria-label="Previous scenario">' + CD_ICON('chevron-left') + '</a>' +
        '<div class="vs-bar-text" role="status"><p class="font-caption-default text-body-muted" data-vs-count></p><p class="font-text-small-semibold text-body" data-vs-name></p></div>' +
        '<a class="icon-btn" data-vs-next aria-label="Next scenario">' + CD_ICON('chevron-right') + '</a>' +
        '<button class="icon-btn" type="button" data-vs-close aria-label="Leave the scenarios">' + CD_ICON('close') + '</button>';
      bar.querySelector('[data-vs-close]').addEventListener('click', function () { V.pick(null); if (ROUTER) location.hash = PAGE; else location.href = PAGE; });
      document.body.appendChild(bar);
    }
    bar.hidden = i < 0;
    if (i < 0) return;
    var n = LIST.length;
    bar.querySelector('[data-vs-prev]').href = link(LIST[(i + n - 1) % n][0]);
    bar.querySelector('[data-vs-next]').href = link(LIST[(i + 1) % n][0]);
    bar.querySelector('[data-vs-count]').textContent = 'Scenario ' + (i + 1) + ' of ' + n;
    bar.querySelector('[data-vs-name]').textContent = LIST[i][1];
  }
  // The address says which one. Back on the page with one still on, the address says it again
  function route() {
    var q = new URLSearchParams(location.search), h = location.hash.slice(1).split('/');
    var here = ROUTER ? h[0] === 'detail' && h[1] === 'vo2' : /\bdetail\.html$/.test(location.pathname) && q.get('m') === 'vo2', id = here ? (ROUTER ? h[2] : q.get('case')) : null;
    if (id && !V.has()) { location.replace(ALL); return; } // the examples are made from the rider's rides
    if (id && at(id) >= 0) { if (V.pick(id) && window.cdRenderCards) window.cdRenderCards(); }
    else if (here && at(V.scenario()) >= 0) { id = V.scenario(); history.replaceState(history.state, '', link(id)); }
    if (bar || id) draw(here ? at(id) : -1);
  }
  window.addEventListener('hashchange', route);
  route();
})();
