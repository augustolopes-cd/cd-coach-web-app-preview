// The rider's training zones, and where they come from (Augusto, 2026-12-27).
// - From the FTP and the threshold heart rate, as always; or from the latest lactate test, only when the rider says so: in
//   the test ("Use these zones") or in Power > Your zones ("Based on"). A test never changes the zones by itself.
// - The test the rider trains by stays, also when a newer one is saved: they choose that one in its page.
// - One set of limits for every page: Your zones (power-profile.js), the test's page (lab-tests.js) and Coach read them here.
// - A test changes only what it has (lab-data.js, usable()): with heart rate alone, the power zones stay the FTP's. For
//   power, Z1 to Z4 are the test's and Z5 to Z7 stay a share of the FTP.
// - Rides already done keep the zones of their day (workout.js), as the app does with the FTP and LTHR at the time.
// - Prototype: the choice lasts for the browser tab (sessionStorage "cd-zones", per profile: the test's id). Deleting that
//   test goes back to the FTP.
// window.cdZones: ftp, inUse() (the test they come from, or null), test() (that one, or the one to choose), source() 'ftp' |
// 'lactate', from('power' | 'heart'), use('ftp' | 'lactate' | a test's id), power(), heart(); event "cd-zones" when they change.
(function () {
  var P = window.CD_P, L = window.cdLab, KEY = 'cd-zones', PROFILE = window.CD_PROFILE || 'augusto';
  var FTP = P ? P.ftp : 250, LTHR = P && P.pp ? P.pp.lthr : 174;
  // The last watt and the last beat of each zone; a zone starts one after the previous one's last
  var FTP_ENDS = [0.55, 0.75, 0.90, 1.05, 1.20, 1.50].map(function (p) { return Math.round(FTP * p); });
  var HR_ENDS = [0.81, 0.89, 0.94, 1].map(function (p) { return Math.round(LTHR * p); });
  var FTP_SHARES = ['< 55%', '56–75%', '76–90%', '91–105%', '106–120%', '121–150%', '> 150%'];
  var HR_SHARES = ['< 81%', '81–89%', '90–94%', '95–100%', '> 100%'];

  var kept = {};
  try { kept = JSON.parse(sessionStorage.getItem(KEY) || '{}') || {}; } catch (e) {}
  function inUse() { return L && L.tests('lactate').filter(function (t) { return t.id === kept[PROFILE] && L.limits(t); })[0] || null; }
  function test() { return inUse() || (L ? L.offered() : null); }
  function source() { return inUse() ? 'lactate' : 'ftp'; }
  function limits(key) { var t = inUse(); return t ? L.limits(t)[key] : null; } // the test's, when they are in use
  function use(from) {
    var t = test();
    kept[PROFILE] = from === 'lactate' ? (t ? t.id : 'ftp') : from;
    try { sessionStorage.setItem(KEY, JSON.stringify(kept)); } catch (e) {}
    document.dispatchEvent(new CustomEvent('cd-zones'));
    if (!window.cdDeleted) return;
    window.cdDeleted.announce(source() === 'ftp' ? 'Your zones now come from your FTP.' : !limits('power') ? 'Your heart rate zones now come from your lactate test.'
      : !limits('heart') ? 'Your power zones now come from your lactate test.' : 'Your zones now come from your lactate test.');
  }
  document.addEventListener('cd-deleted', function (e) { if (e.detail.kind === 'lab' && e.detail.id === kept[PROFILE]) use('ftp'); });

  // Each zone's share of the FTP (or of the threshold heart rate), from its limits
  function shares(ends, whole) {
    var to = ends.map(function (e) { return Math.round(e / whole * 100); });
    return to.map(function (t, i) { return i ? to[i - 1] + 1 + '–' + t + '%' : '< ' + t + '%'; }).concat('> ' + to[to.length - 1] + '%');
  }
  function rows(ends, share) { return share.map(function (s, i) { return { from: i ? ends[i - 1] + 1 : 0, to: i < ends.length ? ends[i] : null, share: s }; }); }
  function power() {
    var ends = limits('power');
    if (!ends) return rows(FTP_ENDS, FTP_SHARES);
    ends = ends.concat(FTP_ENDS.slice(ends.length));
    return rows(ends, shares(ends, FTP));
  }
  function heart() { // from a test, the threshold is the heart rate at LT2: the top of Z4
    var ends = limits('heart');
    return ends ? rows(ends, shares(ends, ends[3])) : rows(HR_ENDS, HR_SHARES);
  }
  window.cdZones = { ftp: FTP, inUse: inUse, test: test, source: source, from: function (key) { return limits(key) ? 'lactate' : 'ftp'; }, use: use, power: power, heart: heart };
})();
