// Racing (Passport): the rider's races, indoor (MyWhoosh, from MyWhooshInfo) and outdoor (granfondos, gravel). Three pages:
// - #racing, Results: the races of a season (a year, in a select), with its totals. All, Indoor or Outdoor is at the end of the tabs' row.
//   As cards, by month, or as a list: kept in localStorage "cd-racing-view". Indoor leads with the position; outdoor with the time
// - #racing/palmares, Palmarès: a medal for each outdoor race finished, over the whole career
// - #race/<day>: a race, with its result, the effort and, outdoor, its medal and the other editions
// (racing.html, racing.html#palmares and race.html?race=… in the multi-page prototype)
// The outdoor ones come from the race timing connected in Profile > Apps (profiles.js, cdApps): without it, Outdoor and Palmarès offer to connect it.
// The indoor events, routes, distances and climbing are MyWhoosh's; the outdoor ones are real editions (day, town, km, climbing; Tavira's
// climbing isn't published: an example). The rider's results and how many raced are examples, and so is the shape of the climbs
// on a medal: in the app it comes from the ride or, without one that day, from the race's official route. Demo data for Augusto; the other profiles have no races: an empty state
(function () {
  // ---------- A medal ----------
  // In 3D: assets/medal-3d.js, which build.py makes from medal-3d/. It is large (three.js), so it is only asked for when Racing opens (solid).
  // Here is the flat one, seen without WebGL, if that file doesn't arrive, or while it is slow to.
  // The same for every race: the name and the years along the rim, how far in the middle and the climbs under it. In the category's
  // colour; in gold, silver or bronze only when it was earned. Another edition finished: another year on the rim.
  // m: { name, km, climb, years, kind (road, gravel, mtb, ultra) or metal (gold, silver, bronze), climbs: [[how far 0-1, how high 0-1], …],
  //      times: [[year, time], …], the latest first, for the back }
  var made = 0;
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var num = function (v) { return v.toLocaleString('en-US'); };
  function ridge(P) { // the climbs as a line, 0-200 across and 0-1 high: eased between its points, with a little of the road's own
    var out = [], i = 0;
    for (var x = 0; x <= 1.0001; x += .01) {
      while (i < P.length - 2 && x > P[i + 1][0]) i++;
      var a = P[i], b = P[i + 1], t = Math.min(1, Math.max(0, (x - a[0]) / (b[0] - a[0]))), e = t * t * (3 - 2 * t);
      out.push([x * 200, a[1] + (b[1] - a[1]) * (e * .6 + t * .4) + (Math.sin(x * 61) + Math.sin(x * 97 + 2)) * .012]);
    }
    return out;
  }
  var asked = false;
  function solid() {
    if (asked) return; asked = true;
    var s = document.createElement('script'); s.src = 'assets/medal-3d.js'; s.onerror = function () { document.documentElement.dataset.medals = 'flat'; }; document.head.appendChild(s);
  }
  window.cdMedal = function (m) { solid(); return '<span class="medal-3d" data-medal="' + encodeURIComponent(JSON.stringify(m)) + '">' + flat(m) + '</span>'; }; // also Design System > Race
  function flat(m) {
    var id = 'medal' + (++made), line = ridge(m.climbs), at = function (dy) { return line.map(function (p) { return p[0].toFixed(1) + ' ' + (166 - p[1] * 58 + dy).toFixed(1); }).join('L'); };
    var disc = function (r, fill) { return '<circle cx="100" cy="100" r="' + r + '" ' + fill + '/>'; }, url = function (k) { return 'fill="url(#' + id + k + ')"'; };
    var fade = function (k, box, stops) { return '<linearGradient id="' + id + k + '" ' + box + '>' + stops + '</linearGradient>'; };
    var metal = '<stop class="medal-light"/><stop offset=".5" class="medal-base"/><stop offset="1" class="medal-shade"/>';
    return '<svg class="medal medal-' + (m.metal || m.kind) + '" viewBox="0 0 200 200" aria-hidden="true"><defs>' +
      fade('e', 'x1=".15" y1="0" x2=".85" y2="1"', metal) + fade('r', 'x1=".85" y1="1" x2=".15" y2="0"', metal) +
      fade('f', 'x1="0" y1="0" x2="0" y2="1"', '<stop class="medal-face"/><stop offset="1" class="medal-deep"/>') +
      fade('h', 'x1="0" y1="0" x2="0" y2="1"', '<stop stop-color="#fff" stop-opacity=".5"/><stop offset="1" stop-color="#fff" stop-opacity=".04"/>') +
      '<clipPath id="' + id + 'c"><circle cx="100" cy="100" r="70"/></clipPath><path id="' + id + 't" d="M20.5 100a79.5 79.5 0 0 1 159 0"/><path id="' + id + 'b" d="M13 100a87 87 0 0 0 174 0"/></defs>' +
      disc(99, url('e')) + disc(95, 'class="medal-rim"') + disc(73, url('r')) + disc(70, url('f')) +
      '<g clip-path="url(#' + id + 'c)"><path ' + url('h') + ' d="M' + at(0) + 'L200 200L0 200Z"/>' +
      [9, 18, 27, 36].map(function (d, i) { return '<path class="medal-cut" style="opacity:' + (.34 - i * .07).toFixed(2) + '" d="M' + at(d) + '"/>'; }).join('') + '<path class="medal-climbs" d="M' + at(0) + '"/></g>' +
      '<text class="medal-km" x="100" y="84"><tspan>' + num(Math.round(m.km)) + '</tspan><tspan class="medal-unit" dx="4">km</tspan></text><text class="medal-up" x="100" y="100">' + num(m.climb) + ' m</text>' +
      '<g translate="no"><text class="medal-word"><textPath href="#' + id + 't" startOffset="50%">' + esc(m.name.toUpperCase()) + '</textPath></text>' +
      '<text class="medal-word"><textPath href="#' + id + 'b" startOffset="50%">' + m.years.join(' · ') + '</textPath></text></g></svg>';
  }

  var view = document.querySelector('[data-view="racing"]'), page = document.querySelector('[data-view="race"]');
  var ROUTER = !!window.__cdRouter, WHO = window.CD_PROFILE || 'augusto', ICON = window.CD_ICON;
  var HOME = ROUTER ? '#racing' : 'racing.html', CASE = HOME + (ROUTER ? '/' : '#') + 'palmares';
  var LINK = function (r) { return (ROUTER ? '#race/' : 'race.html?race=') + r.id; };
  var has = function (v) { return v !== null && v !== undefined; };
  var MON = 'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ');
  var day = function (iso) { var d = iso.split('-'); return +d[2] + ' ' + MON[+d[1] - 1]; }, year = function (r) { return r.date.slice(0, 4); };
  var month = function (iso) { // without the year: the season says it
    var m = new Intl.DateTimeFormat(window.cdI18n && cdI18n.lang() === 'pt' ? 'pt-PT' : 'en-GB', { month: 'long' }).format(new Date(iso + 'T12:00'));
    return m.charAt(0).toUpperCase() + m.slice(1);
  };
  var clock = function (s) { var h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60, x = s % 60, p = function (n) { return (n < 10 ? '0' : '') + n; }; return h ? h + ':' + p(m) + ':' + p(x) : m + ':' + p(x); };

  // ---------- The races ----------
  var CRIT = 'Crit Racing', ROAD = 'Road Race', ITT = 'ITT League', HILL = 'Hill Climb League', SRC = 'Sunday Race Club';
  var ROUTES = { // MyWhoosh's: [name, world, km, metres of climbing]
    mompox: ['Mompox City', 'Colombia', 20.1, 33], thimphu: ['Thimphu City', 'Bhutan', 18.4, 76], la: ['Downtown LA', 'California', 18, 27],
    corse: ['Tour de Corse', 'France', 31.1, 280], bruges: ['Bruges', 'Belgium', 31.6, 3], area: ['Area 52', 'California', 21.8, 129], ascend: ['Hudayriyat Ascend', 'Hudayriyat', 5.6, 135],
    outer: ['Bhutan Outer Loop', 'Bhutan', 49.8, 553], cities: ['Four Cities', 'Arabia', 60.1, 423], paris: ['Paris Classic', 'France', 55.8, 504], aguila: ['Alto Del Aguila', 'Colombia', 50.3, 492]
  };
  // Indoor: day, race, route, position, of how many, time (s), behind the winner (s), w, bpm, best 20, 5 and 1 min (w), more
  // In the Sunday Race Club the position is in the rider's category, with the one among them all in more. q: the qualifier's number
  var RACES = WHO !== 'augusto' ? [] : [
    ['2026-11-19', CRIT, 'mompox', 14, 47, 1704, 9, 234, 170, 238, 281, 352],
    ['2026-11-17', ROAD, 'corse', 6, 38, 2788, 21, 237, 171, 246, 288, 341, { kom: [3, 38] }],
    ['2026-11-11', ITT, 'area', 5, 26, 2084, 74, 251, 175, 256, 271, 298],
    ['2026-11-01', SRC, 'cities', 9, 58, 5268, 48, 226, 169, 247, 292, 347, { q: 1, cat: 3, all: [131, 358], kom: [5, 58] }],
    ['2026-10-27', HILL, 'ascend', 2, 31, 689, 7, 276, 178, null, 291, 338],
    ['2026-10-22', CRIT, 'la', 18, 54, 1498, 12, 231, 169, 235, 279, 361],
    ['2026-10-18', SRC, 'outer', 11, 62, 4538, 66, 226, 168, 247, 286, 343, { q: 3, cat: 3, all: [142, 331] }],
    ['2026-10-08', ROAD, 'corse', 8, 41, 2811, 33, 234, 170, 243, 284, 339],
    ['2026-09-29', HILL, 'ascend', 3, 28, 698, 15, 272, 177, null, 288, 331],
    ['2026-09-24', CRIT, 'thimphu', 12, 43, 1612, 8, 232, 171, 236, 283, 349],
    ['2026-09-13', SRC, 'paris', null, 60, null, null, 219, 170, 241, 280, 336, { q: 2, cat: 3, status: 'dnf' }],
    ['2026-09-08', ITT, 'area', 7, 24, 2121, 96, 244, 173, 249, 264, 291],
    ['2026-08-27', ROAD, 'bruges', 21, 46, 2702, 54, 218, 169, 224, 268, 340],
    ['2026-07-21', HILL, 'ascend', 2, 34, 681, 4, 281, 179, null, 296, 342],
    ['2026-07-19', SRC, 'aguila', 7, 55, 4402, 31, 236, 171, 258, 299, 351, { q: 3, cat: 3, all: [98, 283], kom: [2, 55] }],
    ['2026-07-14', ITT, 'area', 3, 22, 2039, 41, 259, 176, 269, 281, 304],
    ['2026-07-02', CRIT, 'mompox', 11, 49, 1689, 6, 238, 170, 242, 286, 358],
    ['2026-06-18', ROAD, 'corse', 5, 36, 2764, 17, 241, 171, 252, 293, 346],
    ['2026-06-09', CRIT, 'la', 22, 58, 1509, 19, 229, 168, 233, 276, 355],
    ['2026-05-26', HILL, 'ascend', 4, 29, 704, 19, 270, 176, null, 285, 329],
    ['2026-05-12', ROAD, 'corse', null, 40, null, null, 233, 170, 240, 281, 337, { status: 'annulled' }],
    ['2026-04-23', CRIT, 'thimphu', 16, 45, 1633, 14, 226, 169, 231, 277, 344],
    ['2026-03-31', ITT, 'area', 8, 25, 2142, 108, 239, 172, 244, 259, 288],
    ['2026-02-17', CRIT, 'mompox', 19, 44, 1731, 22, 222, 168, 227, 271, 346],
    ['2025-11-06', ROAD, 'corse', 13, 39, 2893, 71, 224, 170, 233, 272, 333],
    ['2025-10-28', HILL, 'ascend', 6, 27, 731, 38, 259, 176, null, 274, 322],
    ['2025-10-14', CRIT, 'la', 27, 51, 1531, 38, 216, 169, 221, 266, 342],
    ['2025-09-25', ITT, 'area', 11, 23, 2198, 151, 229, 172, 235, 252, 284],
    ['2025-09-09', ROAD, 'corse', 15, 37, 2931, 92, 221, 169, 230, 269, 331],
    ['2025-07-08', HILL, 'ascend', 3, 25, 722, 21, 262, 177, null, 278, 325],
    ['2025-06-12', CRIT, 'thimphu', 21, 42, 1668, 27, 218, 168, 224, 267, 338],
    ['2025-05-20', ROAD, 'bruges', 24, 45, 2769, 83, 209, 167, 216, 261, 334],
    ['2025-04-15', HILL, 'ascend', 7, 30, 744, 46, 254, 175, null, 270, 318],
    ['2025-03-06', CRIT, 'mompox', null, 46, null, null, 211, 171, 219, 262, 335, { status: 'dnf' }],
    ['2025-02-11', ROAD, 'corse', 19, 40, 2987, 118, 215, 168, 223, 263, 327],
    ['2024-11-19', CRIT, 'mompox', 31, 48, 1802, 64, 203, 170, 210, 255, 329],
    ['2024-10-24', ROAD, 'corse', 26, 41, 3064, 171, 206, 169, 214, 256, 321],
    ['2024-10-08', HILL, 'ascend', 12, 28, 779, 71, 243, 176, null, 261, 309]
  ].map(function (a) {
    var x = a[12] || {}, o = ROUTES[a[2]];
    return { id: a[0], date: a[0], name: a[1], kind: 'indoor', route: o[0], world: o[1], km: o[2], climb: o[3], pos: a[3], of: a[4], time: a[5], gap: a[6], w: a[7], kg: a[7] / (a[0] > '2026-08' ? 60.4 : 61.2),
      hr: a[8], p20: a[9], p5: a[10], p1: a[11], q: x.q, cat: x.cat, all: x.all, kom: x.kom, status: x.status };
  });
  // Outdoor. A race: [name, category, its climbs along the way (how far 0-1, how high 0-1)]
  var EVENTS = {
    estrela: ['Granfondo Serra da Estrela', 'road', [[0, .2], [.09, .12], [.2, .34], [.3, .26], [.58, 1], [.64, .93], [.8, .4], [.88, .46], [1, .2]]],
    torres: ['Granfondo Torres Vedras', 'road', [[0, .1], [.1, .36], [.17, .12], [.27, .44], [.35, .2], [.52, 1], [.61, .24], [.72, .5], [.8, .18], [.9, .4], [1, .1]]],
    tavira: ['Tavira Granfondo', 'road', [[0, .08], [.16, .3], [.24, .2], [.4, .82], [.5, .56], [.62, 1], [.76, .36], [.86, .42], [1, .08]]],
    algarve: ['Algarve Granfondo', 'road', [[0, .06], [.14, .22], [.22, .12], [.46, .98], [.56, .42], [.66, .74], [.79, .2], [.88, .28], [1, .06]]],
    ossa: ['Granfondo Serra d’Ossa', 'road', [[0, .36], [.16, .24], [.3, .34], [.44, .28], [.6, .96], [.69, .4], [.79, .72], [.88, .32], [1, .36]]],
    g114: ['114 Gravel Race', 'gravel', [[0, .52], [.1, .34], [.2, .5], [.31, .22], [.44, .4], [.55, .18], [.66, .44], [.78, .26], [.89, .58], [1, .52]]],
    amarante: ['Amarante Granfondo', 'road', [[0, .08], [.24, .84], [.38, .3], [.48, .38], [.68, 1], [.85, .22], [.92, .3], [1, .08]]]
  };
  // day, race, town, route, km, metres of climbing, position, of how many, time (s), behind the winner (s), w, bpm, best 20, 5 and 1 min (w), [age group, position, of how many]
  // The last one has no ride in CD Coach: a result from before the rider was here, without the effort
  if (WHO === 'augusto') [
    ['2026-09-27', 'tavira', 'Tavira', 'Mediofondo', 80, 1140, 41, 263, 9574, 1188, 206, 158, 241, 274, 334, ['Masters B', 11, 77]],
    ['2026-06-28', 'estrela', 'Seia', 'Mediofondo', 97, 2700, 58, 246, 14798, 3127, 198, 156, 243, 271, 318, ['Masters B', 17, 71]],
    ['2026-04-19', 'torres', 'Torres Vedras', 'Granfondo', 155.2, 2320, 91, 232, 18134, 3197, 189, 152, 238, 276, 339, ['Masters B', 26, 68]],
    ['2026-02-21', 'algarve', 'Lagos', 'Granfondo', 130, 2000, 104, 387, 15442, 2514, 192, 154, 234, 268, 326, ['Masters B', 31, 112]],
    ['2025-10-05', 'ossa', 'Borba', 'Mediofondo', 114, 1530, 12, 198, 12086, 402, 211, 161, 249, 279, 341, ['Masters B', 3, 52]],
    ['2025-04-27', 'torres', 'Torres Vedras', 'Granfondo', 138, 2355, 117, 241, 17205, 3568, 181, 153, 229, 265, 322, ['Masters B', 38, 74]],
    ['2025-03-29', 'g114', 'Elvas', '113 km', 113, 917, 143, 312, 14371, 2873, 187, 157, 226, 262, 331, ['Masters B', 35, 80]],
    ['2025-02-22', 'algarve', 'Faro', 'Granfondo', 135, 2213, 148, 402, 16864, 3390, 180, 153, 224, 259, 317, ['Masters B', 44, 118]],
    ['2024-10-13', 'amarante', 'Amarante', 'Mediofondo', 110, 1938, 96, 274, 15127, 2746, null, null, null, null, null, ['Masters B', 29, 83]]
  ].forEach(function (a) {
    var e = EVENTS[a[1]];
    RACES.push({ id: a[0], date: a[0], ev: a[1], name: e[0], kind: e[1], out: true, town: a[2], route: a[3], km: a[4], climb: a[5], pos: a[6], of: a[7], time: a[8], gap: a[9], w: a[10], kg: a[10] && a[10] / 61.2, hr: a[11], p20: a[12], p5: a[13], p1: a[14], group: a[15] });
  });
  RACES.sort(function (a, b) { return a.date < b.date ? 1 : -1; });
  var EVERY = RACES, apps = '', T = window.CD_TIMING, linked = function (id) { return window.cdApps().indexOf(id) >= 0; };
  function load() { apps = window.cdApps().join(); RACES = EVERY.filter(function (r) { return !r.out || linked('timing'); }); }
  load();

  // ---------- What each says ----------
  // Gold, silver or bronze: only for the first three, of all or of the age group
  var METAL = ['Gold', 'Silver', 'Bronze'], KIND = { indoor: 'Indoor', road: 'Road', gravel: 'Gravel', mtb: 'MTB', ultra: 'Ultra distance' }; // the categories of Events: their names, colours and icons
  var metal = function (r) { return r.out && METAL[Math.min(r.pos, r.group[1]) - 1]; };
  var bestOf = function (list) { return list.filter(metal).sort(function (a, b) { return METAL.indexOf(metal(a)) - METAL.indexOf(metal(b)); })[0]; };
  var earned = function (r) { return '<span class="whitespace-nowrap">' + dots([metal(r), name(r.group[0])]) + '</span>'; };
  var editions = function (ev) { return RACES.filter(function (x) { return x.ev === ev; }); };
  var STATUS = { dnf: 'Did not finish', annulled: 'Annulled' }; // the app's own texts
  var podium = function (r) { return r.out ? !!metal(r) : has(r.pos) && r.pos <= 3; };
  var badge = function (r) { return '<i class="race-cat race-cat-' + r.kind + '" aria-hidden="true">' + ICON(r.kind) + '</i><span class="sr-only">' + KIND[r.kind] + '</span>'; };
  var name = function (s) { return '<span translate="no">' + esc(s) + '</span>'; };
  var km = function (r) { return r.km + ' km'; }, up = function (r) { return num(r.climb) + ' m'; };
  var dots = function (list) { return list.map(function (x) { return x.charAt(0) === '<' ? x : '<span>' + x + '</span>'; }).join(' · '); };
  var where = function (r) { return '<span translate="no">' + (r.out ? r.town : r.route + (r.route.indexOf(r.world) < 0 ? '<span class="racing-world">, ' + r.world + '</span>' : '')) + '</span>'; };
  var about = function (r) { return '<span class="racing-about">' + where(r) + '<span>\u00a0· ' + dots([km(r)].concat(r.out ? up(r) : [])) + '</span></span>'; }; // with no room, the place is cut, never the distance
  // The position: the number, and of how many. The first three have the trophy. Outdoor, it says what for under the position, which is of all: the first
  // three can be of the age group. On a card the time leads
  var place = function (p, n) { return '<span class="racing-of"><b>' + p + '</b> of ' + n + '</span>'; };
  var cup = function (r) { return podium(r) && !r.out ? ICON('trophy') : ''; };
  var won = function (r) { return metal(r) ? '<span class="racing-won">' + ICON('trophy') + earned(r) + '</span>' : ''; };
  function position(r) { return r.status ? '<span class="racing-none">' + STATUS[r.status] + '</span>' : '<span class="racing-pos">' + place(r.pos, r.of) + cup(r) + '</span>' + won(r); }
  function finish(r) { return '<span class="racing-pos"><span class="racing-of"><b>' + clock(r.time) + '</b></span><span>' + r.pos + ' of ' + r.of + '</span></span>' + won(r); }

  // ---------- The state ----------
  // The season (the first is the latest with races) and which races: kept for the browser tab. How they are shown is kept for good
  var SEASONS = RACES.map(year).filter(function (y, i, all) { return all.indexOf(y) === i; });
  var S = { season: SEASONS[0], what: 'all' }, how = 'cards', open = false, tabbed = false;
  try { Object.assign(S, JSON.parse(sessionStorage.getItem('cd-racing')) || {}); if (localStorage.getItem('cd-racing-view') === 'list') how = 'list'; } catch (e) {}
  if (SEASONS.indexOf(S.season) < 0) S.season = SEASONS[0];
  var keep = function () { try { sessionStorage.setItem('cd-racing', JSON.stringify(S)); } catch (e) {} };
  var sum = function (list, k) { return list.reduce(function (n, r) { return n + r[k]; }, 0); };

  // ---------- The totals ----------
  // [value, name]. All: how many of each, since a podium on MyWhoosh and one on the road don't add up. Outdoor: how far and how high.
  // Indoor: podiums, and wins once there is one; without any, the best position
  function totals(list) {
    var n = list.length, out = list.filter(function (r) { return r.out; });
    if (S.what === 'all') return [[n, n === 1 ? 'Race' : 'Races'], [n - out.length, 'Indoor'], [out.length, 'Outdoor']];
    if (S.what === 'outdoor') return [[n, n === 1 ? 'Race' : 'Races']].concat(ground(list));
    var wins = list.filter(function (r) { return r.pos === 1; }).length, pods = list.filter(podium).length;
    var best = list.filter(function (r) { return has(r.pos); }).sort(function (a, b) { return a.pos - b.pos || b.of - a.of; })[0];
    return [[n, n === 1 ? 'Race on MyWhoosh' : 'Races on MyWhoosh'], [pods, pods === 1 ? 'Podium' : 'Podiums'],
      wins ? [wins, wins === 1 ? 'Win' : 'Wins'] : best && [place(best.pos, best.of), 'Best position']].filter(Boolean);
  }
  function ground(list) { return [[num(Math.round(sum(list, 'km'))) + '<small> km</small>', 'Distance'], [num(sum(list, 'climb')) + '<small> m</small>', 'Climbing']]; }
  function band(label, list) {
    return '<section class="page-facts racing-facts" aria-label="' + label + '"><dl>' + list.map(function (t) {
      return '<div><dt class="font-caption-default text-body-muted">' + t[1] + '</dt><dd class="font-title-3-mobile">' + t[0] + '</dd></div>'; }).join('') + '</dl></section>';
  }

  // ---------- As a list ----------
  var SHOWN = 10;
  function rows(list) {
    var li = list.map(function (r) {
      return '<li><a class="racing-row' + (r.out ? ' is-out' : '') + '" href="' + LINK(r) + '"><span class="racing-kind">' + badge(r) + '</span><span class="racing-when">' + day(r.date) + '</span>' +
        '<span class="racing-what"><b translate="no">' + esc(r.name) + '</b><span>' + about(r) + '</span></span><span class="racing-place">' + position(r) + '</span><span class="racing-time">' + (has(r.time) ? clock(r.time) : '') + '</span>' +
        '<span class="racing-power">' + (r.w ? r.w + ' w · ' + r.kg.toFixed(1) + ' w/kg' : '') + '</span><span class="racing-go" aria-hidden="true">' + ICON('chevron-right') + '</span></a></li>';
    });
    var more = li.length - SHOWN; if (more < 3) more = 0;
    return '<div class="racing-row racing-head" aria-hidden="true"><span></span><span>Date</span><span>Race</span><span>Position</span><span>Time</span><span>Avg power</span><span></span></div>' +
      '<ul class="racing-list">' + li.slice(0, more && !open ? SHOWN : li.length).join('') + '</ul>' +
      (more ? '<button class="show-more" type="button" aria-expanded="' + open + '" data-racing-more><span>' + (open ? 'Show less' : 'Show ' + more + ' more') + '</span>' + ICON('chevron-down') + '</button>' : '');
  }

  // ---------- As cards ----------
  // By month. Outdoor races are few in a season, one or none a month: together, without the months (each card has its day)
  var CARD = 'card relative flex flex-col gap-3 p-4 text-inherit transition-transform duration-(--duration-base) ease-enter hover:scale-(--scale-hover) active:scale-(--scale-press) active:duration-(--duration-instant) focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus motion-reduce:transform-none motion-reduce:transition-none';
  function cards(list) {
    var by = [], months = S.what !== 'outdoor', h = months ? 'h3' : 'h2';
    list.forEach(function (r) { var m = months && r.date.slice(0, 7), g = by[by.length - 1]; if (!g || g.m !== m) by.push(g = { m: m, list: [] }); g.list.push(r); });
    var shown = open ? by : by.slice(0, 4), left = by.slice(4).reduce(function (n, g) { return n + g.list.length; }, 0);
    return shown.map(function (g) {
      return '<section class="flex flex-col gap-4"' + (months ? '>' : ' aria-label="Races">') + (!months ? '' : '<div class="section-head"><h2 class="font-title-4-mobile lg:font-title-4" translate="no">' + month(g.list[0].date) + '</h2><p class="font-text-small text-body-muted">' +
        (g.list.length === 1 ? '1 race' : g.list.length + ' races') + '</p></div>') + '<div class="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">' + g.list.map(function (r) {
          return '<a class="' + CARD + '" data-card href="' + LINK(r) + '"><div class="flex h-5 min-w-0 items-center gap-2 pr-5">' + badge(r) + '<' + h + ' class="min-w-0 truncate font-label text-body-muted" translate="no">' + esc(r.name) + '</' + h + '>' +
            '<span class="h-4 w-px flex-none bg-line-strong"></span><span class="flex-none whitespace-nowrap font-caption-default-semibold">' + day(r.date) + '</span></div>' +
            '<div class="flex min-w-0 flex-col gap-1">' + (r.out ? finish(r) : position(r)) + '<p class="font-caption-default text-body-muted">' + about(r) + '</p></div>' +
            '<span class="card-arrow" aria-hidden="true">' + ICON('chevron-right') + '</span></a>'; }).join('') + '</div></section>';
    }).join('') + (open || !left ? '' : '<button class="btn btn-lg btn-secondary racing-more" type="button" data-racing-more>Show ' + left + ' more</button>');
  }

  // ---------- Results ----------
  function empty(title, text, button) {
    return '<div class="empty-state-panel">' + ICON('trophy', 'text-body-subtle') + '<p class="font-title-4-mobile text-body lg:font-title-4">' + title + '</p>' + (text ? '<p class="max-w-[46ch] font-text-small text-body-muted">' + text + '</p>' : '') + (button || '') + '</div>';
  }
  // Without the race timing: what it brings, and the button that connects it here (profile.js; on the separate pages it goes to Profile > Apps)
  var APPS_AT = ROUTER ? '#profile/apps' : 'profile.html#apps';
  var plug = function (id, label) { return linked(id) ? '' : '<a class="btn btn-lg btn-secondary" href="' + APPS_AT + '"' + (id === 'timing' ? ' data-pf-connect="timing"' : '') + '>Connect ' + label + '</a>'; };
  var plugs = function (list) { return list.join('') && '<div class="mt-2 flex flex-wrap justify-center gap-2">' + list.join('') + '</div>'; };
  function results() {
    var list = RACES.filter(function (r) { return year(r) === S.season && (S.what === 'all' || (S.what === 'outdoor') === !!r.out); });
    view.querySelector('[data-racing-body]').innerHTML = !list.length ? (S.what === 'outdoor' && !linked('timing') ? empty('No outdoor races yet', 'Connect ' + T + ' and your results in granfondos and other races arrive here, the past ones too.', plugs([plug('timing', T)])) : empty('No ' + S.what + ' races in ' + S.season))
      : band('Season ' + S.season, totals(list)) + (how === 'list' ? '<section class="card relative flex flex-col gap-2 p-4" data-panel aria-label="Races"><div class="racing-table">' + rows(list) + '</div></section>' : cards(list));
  }

  // ---------- Palmarès ----------
  function medal(list) { // the editions of one race, the latest first
    var r = list[0], best = bestOf(list), e = EVENTS[r.ev];
    return window.cdMedal({ name: r.name, km: r.km, climb: r.climb, kind: r.kind, metal: best && metal(best).toLowerCase(), climbs: e[2], years: list.map(year).reverse(), times: list.map(function (x) { return [year(x), clock(x.time)]; }) });
  }
  function palmares() {
    var out = RACES.filter(function (r) { return r.out; }), sets = out.map(function (r) { return r.ev; }).filter(function (e, i, all) { return all.indexOf(e) === i; }).map(editions);
    if (!out.length) { view.querySelector('[data-racing-body]').innerHTML = linked('timing') ? empty('No medals yet', 'Finish an outdoor race and its medal arrives here.') : empty('No medals yet', 'Connect ' + T + ' and every outdoor race you finished gives you a medal, even from before CD Coach.', plugs([plug('timing', T)])); return; }
    view.querySelector('[data-racing-body]').innerHTML = band('Career', [[sets.length, sets.length === 1 ? 'Medal' : 'Medals'], [out.length, out.length === 1 ? 'Outdoor race finished' : 'Outdoor races finished']].concat(ground(out))) +
      '<ul class="medal-case">' + sets.map(function (list) {
        var r = list[0], best = bestOf(list);
        return '<li><a href="' + LINK(best || r) + '">' + medal(list) + '<h2 class="font-text-default-semibold" translate="no">' + esc(r.name) + '</h2><p class="font-text-small text-body-muted">' +
          dots([list.length > 1 ? list.length + ' editions' : name(r.town), list.map(year).reverse().join(', ')]) + '</p>' + (best ? '<span class="tag tag-outline">' + earned(best) + '</span>' : '') + '</a></li>'; }).join('') + '</ul>';
  }

  // ---------- The page: the tabs, the season and how to see it ----------
  var HOW = [['cards', 'overview', 'Cards'], ['list', 'list', 'List']], WHAT = [['all', 'All'], ['indoor', 'Indoor'], ['outdoor', 'Outdoor']];
  function draw(sub) {
    var medals = sub === 'palmares', tools = view.querySelector('[data-racing-tools]'), tabs = view.querySelector('[data-racing-tabs]');
    if (RACES.length) solid(); // ready before Palmarès opens
    tools.hidden = medals || !RACES.length; tabs.hidden = !RACES.length;
    if (!RACES.length) {
      view.querySelector('[data-racing-body]').innerHTML = empty('No race results yet', linked('mywhooshinfo') || linked('timing') ? 'Your results arrive here on their own, each matched to its ride.' : 'Connect MyWhooshInfo for your MyWhoosh races and ' + T + ' for the outdoor ones. Each result is matched to its ride.',
        plugs([plug('mywhooshinfo', 'MyWhooshInfo'), plug('timing', T)]));
      return;
    }
    tools.innerHTML = medals ? '' : (SEASONS.length > 1 ? '<button class="tab-outline races-pick racing-season" type="button" id="racing-season" aria-label="Season ' + S.season + '"><span><span class="max-sm:hidden"><span>Season</span> </span><span data-select-value>' + S.season + '</span></span>' + ICON('chevron-down', 'text-body-subtle') + '</button>' : '') +
      '<div class="races-views" role="group" aria-label="Cards or list">' + HOW.map(function (h) { return '<button type="button" data-racing-how="' + h[0] + '" aria-pressed="' + (h[0] === how) + '" aria-label="' + h[2] + '" title="' + h[2] + '">' + ICON(h[1]) + '</button>'; }).join('') + '</div>';
    // Results or Palmarès: which page. Indoor, Outdoor: what of the season, on the line at the end of the row (as in a section's head)
    tabs.innerHTML = '<nav class="races-tabs" aria-label="Racing">' + [[HOME, 'Results', !medals], [CASE, 'Palmarès', medals]].map(function (t) {
      return '<a class="tab" href="' + t[0] + '"' + (t[2] ? ' aria-current="page"' : '') + '>' + t[1] + '</a>'; }).join('') + '</nav>' +
      (medals ? '' : '<div class="line-tabs" role="group" aria-label="Which races">' + WHAT.map(function (w) { return '<button class="line-tab" type="button" data-racing-what="' + w[0] + '" aria-pressed="' + (w[0] === S.what) + '">' + w[1] + '</button>'; }).join('') + '<i aria-hidden="true"></i></div>');
    if (medals) palmares(); else { results(); season(); mark(); }
    if (tabbed) { view.querySelector('.racing-tabs [aria-current]').focus({ preventScroll: true }); tabbed = false; } // from the keyboard, the focus stays on the tabs
  }
  function season() { // the select's list: a popover on desktop, a sheet on phones and tablets (select.js)
    var btn = view.querySelector('#racing-season'); if (!btn) return;
    window.cdSelect(btn, { title: 'Season', options: SEASONS.map(function (y) { return { value: y, label: y }; }), value: S.season, onPick: function (y) {
      S.season = y; open = false; keep(); btn.setAttribute('aria-label', 'Season ' + y); results(); } });
  }
  function mark() { // the piece of the line under the chosen one, as app.js does for the tabs that are there from the start
    var on = view.querySelector('.line-tab[aria-pressed="true"]'), i = view.querySelector('.line-tabs > i'); if (!on || !on.offsetWidth) return;
    var pad = parseFloat(getComputedStyle(on).paddingLeft); i.style.left = on.offsetLeft + pad + 'px'; i.style.width = on.offsetWidth - 2 * pad + 'px';
    if (!i.className) requestAnimationFrame(function () { i.className = 'is-ready'; });
  }

  // ---------- A race ----------
  function fact(label, a, b) { return '<div><dt class="sr-only">' + label + '</dt><dd class="font-text-default-semibold">' + a + '</dd>' + (b ? '<dd class="font-caption-default">' + b + '</dd>' : '') + '</div>'; }
  function big(v, unit, tag) { return '<div class="flex items-center gap-2 whitespace-nowrap"><p class="font-title-3-mobile tabular-nums lg:font-title-3"><span>' + v + '</span>' + (unit ? '<span class="ml-1 font-text-default-semibold text-body-subtle">' + unit + '</span>' : '') + '</p>' + (tag ? '<span class="tag tag-outline">' + tag + '</span>' : '') + '</div>'; }
  function facts(list) { return '<dl class="racing-dl">' + list.filter(Boolean).map(function (f) { return '<div><dt>' + f[0] + '</dt><dd>' + f[1] + '</dd></div>'; }).join('') + '</dl>'; }
  function box(title, inner) { return '<section class="card relative flex flex-col gap-3 p-4" data-panel><h2 class="font-label text-body-muted">' + title + '</h2>' + inner + '</section>'; }
  var topOf = function (r) { return 'Top ' + Math.max(1, Math.round(r.pos / r.of * 100)) + '%'; }, of = function (p) { return p[0] + ' of ' + p[1]; };
  function result(r) {
    if (r.status) return '<p class="font-title-3-mobile lg:font-title-3">' + STATUS[r.status] + '</p>' + (r.status === 'annulled' ? '<p class="font-text-small text-body-muted">MyWhoosh took this result out of the classification, so no position is shown. Your ride and its data are unaffected.</p>' : '');
    var gap = ['Gap to winner', '+' + clock(r.gap)];
    if (r.out) return big(clock(r.time), '', topOf(r)) + facts([['Position', of([r.pos, r.of])], [name(r.group[0]), of(r.group.slice(1))], gap, ['Avg speed', (r.km / r.time * 3600).toFixed(1) + ' km/h']]);
    return '<div class="flex items-center gap-2 whitespace-nowrap"><p class="racing-rank tabular-nums"><b>' + r.pos + '</b> of ' + r.of + '</p><span class="tag tag-outline">' + topOf(r) + '</span></div>' + facts([['Official time', clock(r.time)], gap, r.all && ['Position in all categories', of(r.all)], r.kom && ['KOM classification', of(r.kom)]]);
  }
  function reward(r) { // its medal and, when there is more than one, every edition finished
    var all = editions(r.ev), best = bestOf(all);
    return '<section class="card relative p-4 medal-card" data-panel>' + medal(all) + '<div class="flex min-w-0 flex-1 flex-col gap-3"><h2 class="font-label text-body-muted">Your medal</h2><div class="flex flex-col gap-1"><p class="font-title-3-mobile lg:font-title-3">' + (best ? earned(best) : 'Finisher') + '</p>' +
      '<p class="font-text-small text-body-muted">' + (all.length > 1 ? 'Each edition you finish adds its year to the medal.' : 'Finish it again and another year joins the medal.') + '</p></div>' +
      (all.length > 1 ? '<ul class="medal-years">' + all.map(function (x) {
        var inner = '<b>' + year(x) + '</b><span>' + dots([km(x), up(x)]) + '</span><b>' + clock(x.time) + '</b>';
        return '<li>' + (x === r ? '<span aria-current="true">' + inner + '<i></i></span>' : '<a href="' + LINK(x) + '">' + inner + '<i>' + ICON('chevron-right') + '</i></a>') + '</li>'; }).join('') + '</ul>' : '') + '</div></section>';
  }
  function race(id) {
    var r = RACES.filter(function (x) { return x.id === id; })[0];
    if (!r) { location.replace(HOME); return; }
    page.querySelector('[data-race-title]').textContent = r.name;
    document.title = 'Passport · ' + r.name + ' - CD Coach';
    page.querySelector('[data-race-body]').innerHTML = '<section class="page-facts" aria-label="The race"><dl>' +
      (r.out ? fact('Route', name(r.route), KIND[r.kind]) : r.cat ? fact('Category', 'Category ' + r.cat, 'Qualifier race ' + r.q) : '') + fact('Distance', km(r), up(r) + ' of climbing') +
      (r.out ? fact('Place', name(r.town), 'Portugal') : fact('Route', name(r.route), name(r.world))) + fact('Date', day(r.date) + ' ' + year(r), window.cdLab.ago(r.date)) + '</dl></section>' +
      '<div class="grid grid-cols-1 gap-4 lg:grid-cols-2">' + box('Race result', result(r)) +
      box('Your effort', !r.w ? '<p class="font-text-small text-body-muted">CD Coach has no ride from this day, so there is no effort to show.</p>' : big(r.w, 'w', r.kg.toFixed(1) + ' w/kg') + facts([['Avg heart rate', r.hr + ' bpm'], has(r.p20) && ['Best 20 min', r.p20 + ' w'], ['Best 5 min', r.p5 + ' w'], ['Best 1 min', r.p1 + ' w']])) + '</div>' + (r.out ? reward(r) : '');
  }

  // ---------- What it does ----------
  window.cdOutdoor = function () { // for the connection (profile.js): how many the race timing has, from when to when, how many have a ride, and three medals, the best in the middle
    var out = EVERY.filter(function (r) { return r.out; }), sets = [];
    out.forEach(function (r) { var s = sets.filter(function (x) { return x[0].ev === r.ev; })[0]; if (s) s.push(r); else sets.push([r]); });
    var best = sets.filter(bestOf)[0] || sets[0], rest = sets.filter(function (s) { return s !== best; });
    return { count: out.length, rides: out.filter(function (r) { return r.w; }).length, from: out.length && year(out[out.length - 1]), to: out.length && year(out[0]), medals: [rest[0], best, rest[1]].filter(Boolean).map(medal) };
  };
  if (view) {
    view.addEventListener('click', function (e) {
      var w = e.target.closest('[data-racing-what]'), h = e.target.closest('[data-racing-how]'), m = e.target.closest('[data-racing-more]');
      var set = function (key, v) { view.querySelectorAll('[data-racing-' + key + ']').forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-racing-' + key) === v)); }); };
      if (!e.detail && e.target.closest('.racing-tabs .tab')) tabbed = true;
      if (w && w.dataset.racingWhat !== S.what) { S.what = w.dataset.racingWhat; open = false; keep(); set('what', S.what); results(); mark(); }
      if (h && h.dataset.racingHow !== how) { how = h.dataset.racingHow; open = false; set('how', how); results(); try { localStorage.setItem('cd-racing-view', how); } catch (x) {} }
      if (m) { // the focus goes to the first one that wasn't there
        var ALL = '.racing-list a, [data-card]', n = view.querySelectorAll(ALL).length; open = !open; results();
        var to = open ? view.querySelectorAll(ALL)[n] : view.querySelector('[data-racing-more]'); if (to) to.focus({ preventScroll: open });
      }
    });
    new ResizeObserver(mark).observe(view);
    window.__racingRender = draw;
    document.addEventListener('cd-apps', function () { if (window.cdApps().join() === apps) return; load(); if (!view.hidden) draw(here()); });
    var here = function () { return ROUTER ? location.hash.split('/')[1] : location.hash.slice(1); };
    new MutationObserver(function () { if (!view.hidden && RACES.length) draw(here()); }).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] }); // the months' names
    if (!ROUTER) { window.addEventListener('hashchange', function () { draw(here()); }); draw(here()); }
  }
  if (page) {
    window.__raceRender = race;
    document.addEventListener('cd-apps', function () { // disconnected in Profile, over this page: a race that left Racing goes back to it
      if (!ROUTER || page.hidden || RACES.some(function (r) { return r.id === location.hash.split('/')[1]; })) return;
      history.replaceState(history.state, '', HOME); window.dispatchEvent(new HashChangeEvent('hashchange'));
    });
    page.querySelector('[data-race-back]').addEventListener('click', function (e) { // to Results or Palmarès, wherever you came from
      var inApp = window.__cdPrev || (document.referrer && document.referrer.indexOf(location.origin) === 0);
      if (inApp && history.length > 1) { e.preventDefault(); history.back(); }
    });
    if (!ROUTER) race(new URLSearchParams(location.search).get('race'));
  }
})();
