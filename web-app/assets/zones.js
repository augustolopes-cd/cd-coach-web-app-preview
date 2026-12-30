// The rider's training zones, and where they come from (Augusto, 2026-12-27).
// - From the FTP and the threshold heart rate, as always; or from the latest lactate test or, since 2026-12-30, the latest VO2
//   max test, only when the rider says so: in Profile > Training settings, in Power > Your zones ("Based on") or, for a lactate
//   test, in its page ("Use these zones"). A test never changes the zones by itself.
// - A VO2 max test has VT1 and VT2 in place of LT1 and LT2. They are close, not the same: A COACH HAS TO CHECK that the zones
//   can follow the same rule.
// - The test the rider trains by stays, also when a newer one is saved: they choose that one in its page.
// - One set of limits for every page: Your zones (power-profile.js), the test's page (lab-tests.js) and Coach read them here.
// - A test changes only what it has (lab-data.js, usable()): with heart rate alone, the power zones stay the FTP's. For
//   power, Z1 to Z4 are the test's and Z5 to Z7 stay a share of the FTP.
// - Rides already done keep the zones of their day (workout.js), as the app does with the FTP and LTHR at the time.
// - Prototype: the choice lasts for the browser tab (sessionStorage "cd-zones", per profile: the test's id). Deleting that
//   test goes back to the FTP.
// window.cdZones: ftp, inUse() (the test they come from, or null), test('lactate' | 'vo2') (that one, or the one to choose),
// source() 'ftp' | 'lactate' | 'vo2', from('power' | 'heart'), use('ftp' | 'lactate' | 'vo2' | a test's id), power(ftp), heart(lthr)
// (with no number, the profile's); event "cd-zones" when they change, or when the VO2 max tests to choose from do.
(function () {
  var P = window.CD_P, L = window.cdLab, KEY = 'cd-zones', PROFILE = window.CD_PROFILE || 'augusto';
  var FTP = P ? P.ftp : 250, LTHR = P && P.pp ? P.pp.lthr : 174;
  // The last watt and the last beat of each zone; a zone starts one after the previous one's last
  var of = function (whole, parts) { return parts.map(function (p) { return Math.round(whole * p); }); };
  var FTP_PARTS = [0.55, 0.75, 0.90, 1.05, 1.20, 1.50], HR_PARTS = [0.81, 0.89, 0.94, 1];
  var FTP_SHARES = ['< 55%', '56–75%', '76–90%', '91–105%', '106–120%', '121–150%', '> 150%'];
  var HR_SHARES = ['< 81%', '81–89%', '90–94%', '95–100%', '> 100%'];

  var kept = {};
  try { kept = JSON.parse(sessionStorage.getItem(KEY) || '{}') || {}; } catch (e) {}
  function inUse() { return L && L.tests('lactate').concat(L.tests('vo2')).filter(function (t) { return t.id === kept[PROFILE] && L.limits(t); })[0] || null; }
  function test(kind) { var t = inUse(); return t && t.kind === kind ? t : L ? L.offered(kind) : null; }
  function source() { var t = inUse(); return t ? t.kind : 'ftp'; }
  function limits(key) { var t = inUse(); return t ? L.limits(t)[key] : null; } // the test's, when they are in use
  function use(from) {
    if (from === 'lactate' || from === 'vo2') { var t = test(from); from = t ? t.id : 'ftp'; }
    kept[PROFILE] = from;
    try { sessionStorage.setItem(KEY, JSON.stringify(kept)); } catch (e) {}
    document.dispatchEvent(new CustomEvent('cd-zones'));
    if (!window.cdDeleted) return;
    window.cdDeleted.announce(source() === 'ftp' ? 'Your zones now come from your FTP.' : source() === 'vo2'
      ? (!limits('power') ? 'Your heart rate zones now come from your VO2 max test.' : !limits('heart') ? 'Your power zones now come from your VO2 max test.' : 'Your zones now come from your VO2 max test.')
      : !limits('power') ? 'Your heart rate zones now come from your lactate test.' : !limits('heart') ? 'Your power zones now come from your lactate test.' : 'Your zones now come from your lactate test.');
  }
  document.addEventListener('cd-deleted', function (e) { if (e.detail.kind === 'lab' && e.detail.id === kept[PROFILE]) use('ftp'); });
  window.addEventListener('cd-vo2', function () { // a VO2 max test saved or deleted (vo2.js)
    if (kept[PROFILE] && kept[PROFILE] !== 'ftp' && !inUse()) use('ftp'); else document.dispatchEvent(new CustomEvent('cd-zones'));
  });

  // Each zone's share of the FTP (or of the threshold heart rate), from its limits
  function shares(ends, whole) {
    var to = ends.map(function (e) { return Math.round(e / whole * 100); });
    return to.map(function (t, i) { return i ? to[i - 1] + 1 + '–' + t + '%' : '< ' + t + '%'; }).concat('> ' + to[to.length - 1] + '%');
  }
  function rows(ends, share) { return share.map(function (s, i) { return { from: i ? ends[i - 1] + 1 : 0, to: i < ends.length ? ends[i] : null, share: s }; }); }
  function power(ftp) {
    var ends = limits('power'), whole = ftp || FTP, own = of(whole, FTP_PARTS);
    if (!ends) return rows(own, FTP_SHARES);
    if (own[4] <= ends[3]) own = of(ends[3], FTP_PARTS); // an FTP far under the test: Z5 can't end before Z4
    ends = ends.concat(own.slice(ends.length));
    return rows(ends, shares(ends, whole));
  }
  function heart(lthr) { // from a test, the threshold is the heart rate at LT2: the top of Z4
    var ends = limits('heart');
    return ends ? rows(ends, shares(ends, ends[3])) : rows(of(lthr || LTHR, HR_PARTS), HR_SHARES);
  }
  window.cdZones = { ftp: FTP, inUse: inUse, test: test, source: source, from: function (key) { return limits(key) ? source() : 'ftp'; }, use: use, power: power, heart: heart };
})();
