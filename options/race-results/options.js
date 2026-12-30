window.CD_OPTIONS = ['B'];
// Racing in the Passport: the history of the rider's races, for now only from MyWhoosh. Body composition is Body here.
// B, chosen from three (A, a list in one card, and C, a chart with the list, are in the history): the races of one season, with
// its totals. As cards, one a race, by month; or as a list, all in one card. The season is the year, in a select.
// A race opens its page (#race/<id>). "Atual" is the app as it is, without the page.
// The events, routes, distances and climbing are MyWhoosh's. The rider's results and how many raced are examples.
(function () {
  var root = document.documentElement, WHO = window.CD_PROFILE || 'augusto';
  var pt = function () { return window.cdI18n && cdI18n.lang() === 'pt'; };
  var L = function (en, p) { return pt() ? p : en; };
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var has = function (v) { return v !== null && v !== undefined; };
  var app = function (s) { return pt() ? cdI18n.match(s) || s : s; }; // what the app already says and formats (dates, "3 days ago", numbers)
  var MON = 'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ');
  var MONTHS = ['January February March April May June July August September October November December'.split(' '), 'Janeiro Fevereiro Março Abril Maio Junho Julho Agosto Setembro Outubro Novembro Dezembro'.split(' ')];
  var date = function (iso) { var d = iso.split('-'); return app(+d[2] + ' ' + MON[+d[1] - 1] + ' ' + d[0]); };
  var day = function (iso) { var d = iso.split('-'); return app(+d[2] + ' ' + MON[+d[1] - 1]); };
  var month = function (iso) { var d = iso.split('-'); return MONTHS[pt() ? 1 : 0][+d[1] - 1]; }; // without the year: the season says it
  var ago = function (iso) { return app(window.cdLab.ago(iso)); };
  var dec = function (v, n) { var s = v.toFixed(n); return pt() ? s.replace('.', ',') : s; };
  var clock = function (s) { var h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60, x = s % 60, p = function (n) { return (n < 10 ? '0' : '') + n; }; return h ? h + ':' + p(m) + ':' + p(x) : m + ':' + p(x); };

  // ---------- The races ----------
  var CRIT = 'Crit Racing', ROAD = 'Road Race', ITT = 'ITT League', HILL = 'Hill Climb League', SRC = 'Sunday Race Club';
  var R = { // route: [name, world, km, metres of climbing]
    mompox: ['Mompox City', 'Colombia', 20.1, 33], thimphu: ['Thimphu City', 'Bhutan', 18.4, 76], la: ['Downtown LA', 'California', 18, 27],
    corse: ['Tour de Corse', 'France', 31.1, 280], bruges: ['Bruges', 'Belgium', 31.6, 3], area: ['Area 52', 'California', 21.8, 129], ascend: ['Hudayriyat Ascend', 'Hudayriyat', 5.6, 135],
    outer: ['Bhutan Outer Loop', 'Bhutan', 49.8, 553], cities: ['Four Cities', 'Arabia', 60.1, 423], paris: ['Paris Classic', 'France', 55.8, 504], aguila: ['Alto Del Aguila', 'Colombia', 50.3, 492]
  };
  // day, race, route, position, of how many, time (s), behind the winner (s), w, bpm, best 20, 5 and 1 min (w), more
  // In the Sunday Race Club the position is in the rider's category, with the one among them all in more
  var RACES = WHO !== 'augusto' ? [] : [
    ['2026-11-19', CRIT, 'mompox', 14, 47, 1704, 9, 234, 170, 238, 281, 352],
    ['2026-11-17', ROAD, 'corse', 6, 38, 2788, 21, 237, 171, 246, 288, 341, { kom: [3, 38] }],
    ['2026-11-11', ITT, 'area', 5, 26, 2084, 74, 251, 175, 256, 271, 298],
    ['2026-11-01', SRC, 'cities', 9, 58, 5268, 48, 226, 169, 247, 292, 347, { stage: ['Qualifier race 1', 'Corrida de qualificação 1'], cat: 3, all: [131, 358], kom: [5, 58] }],
    ['2026-10-27', HILL, 'ascend', 2, 31, 689, 7, 276, 178, null, 291, 338],
    ['2026-10-22', CRIT, 'la', 18, 54, 1498, 12, 231, 169, 235, 279, 361],
    ['2026-10-18', SRC, 'outer', 11, 62, 4538, 66, 226, 168, 247, 286, 343, { stage: ['Qualifier race 3', 'Corrida de qualificação 3'], cat: 3, all: [142, 331] }],
    ['2026-10-08', ROAD, 'corse', 8, 41, 2811, 33, 234, 170, 243, 284, 339],
    ['2026-09-29', HILL, 'ascend', 3, 28, 698, 15, 272, 177, null, 288, 331],
    ['2026-09-24', CRIT, 'thimphu', 12, 43, 1612, 8, 232, 171, 236, 283, 349],
    ['2026-09-13', SRC, 'paris', null, 60, null, null, 219, 170, 241, 280, 336, { stage: ['Qualifier race 2', 'Corrida de qualificação 2'], cat: 3, status: 'dnf' }],
    ['2026-09-08', ITT, 'area', 7, 24, 2121, 96, 244, 173, 249, 264, 291],
    ['2026-08-27', ROAD, 'bruges', 21, 46, 2702, 54, 218, 169, 224, 268, 340],
    ['2026-07-21', HILL, 'ascend', 2, 34, 681, 4, 281, 179, null, 296, 342],
    ['2026-07-19', SRC, 'aguila', 7, 55, 4402, 31, 236, 171, 258, 299, 351, { stage: ['Qualifier race 3', 'Corrida de qualificação 3'], cat: 3, all: [98, 283], kom: [2, 55] }],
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
    var x = a[12] || {}, kg = a[0] > '2026-08' ? 60.4 : 61.2;
    return { id: a[0], date: a[0], name: a[1], route: R[a[2]], pos: a[3], of: a[4], time: a[5], gap: a[6], w: a[7], kg: a[7] / kg, hr: a[8], p20: a[9], p5: a[10], p1: a[11],
      stage: x.stage, cat: x.cat, all: x.all, kom: x.kom, status: x.status };
  });
  var STATUS = { dnf: ['Did not finish', 'Não terminou'], annulled: ['Annulled', 'Anulado'] }; // the app's own texts
  var status = function (r) { return r.status ? L.apply(null, STATUS[r.status]) : ''; };
  var ofField = function (p, n) { return L(p + ' of ' + n, p + ' de ' + n); };
  var where = function (r) { return r.route[0].indexOf(r.route[1]) < 0 ? r.route[0] + ', ' + r.route[1] : r.route[0]; };
  var km = function (r) { return dec(r.route[2], r.route[2] % 1 ? 1 : 0) + ' km'; };
  var top = function (r) { return Math.max(1, Math.round(r.pos / r.of * 100)); };
  var podium = function (r) { return has(r.pos) && r.pos <= 3; };
  var LINK = function (r) { return '#race/' + r.id; };
  var said = function (r) { return r.name + ', ' + date(r.date) + ': ' + (status(r) || ofField(r.pos, r.of)); };

  // The position: the number, and of how many. The first three have the trophy
  function position(r) {
    if (r.status) return '<span class="rr-none">' + status(r) + '</span>';
    return '<span class="rr-pos' + (podium(r) ? ' is-podium' : '') + '"><b>' + r.pos + '</b> <span>' + L('of', 'de') + ' ' + r.of + '</span>' + (podium(r) ? CD_ICON('trophy') : '') + '</span>';
  }

  // ---------- The totals ----------
  // Wins are there once there is one; without any, the best position
  function totals(list) {
    var wins = list.filter(function (r) { return r.pos === 1; }).length, pods = list.filter(podium).length;
    var best = list.filter(function (r) { return has(r.pos); }).sort(function (a, b) { return a.pos - b.pos || b.of - a.of; })[0];
    return [[list.length, list.length === 1 ? L('Race', 'Corrida') : L('Races', 'Corridas')], [pods, pods === 1 ? L('Podium', 'Pódio') : L('Podiums', 'Pódios')],
      wins ? [wins, wins === 1 ? L('Win', 'Vitória') : L('Wins', 'Vitórias')] : best && [best.pos + '<small>' + L(' of ', ' de ') + best.of + '</small>', L('Best position', 'Melhor posição'), best]].filter(Boolean);
  }

  // ---------- The season and the view ----------
  // The season is the year; the first is the latest with races. The select is there when there is more than one
  var SEASONS = RACES.map(function (r) { return r.date.slice(0, 4); }).filter(function (y, i, all) { return all.indexOf(y) === i; }), season = SEASONS[0];
  var inSeason = function () { return RACES.filter(function (r) { return r.date.slice(0, 4) === season; }); };
  var how = 'cards', HOW = [['cards', 'overview', 'Cards', 'Cartões'], ['list', 'list', 'List', 'Lista']];
  try { if (localStorage.getItem('cd-racing-view') === 'list') how = 'list'; } catch (e) {}
  function tools() {
    return (SEASONS.length > 1 ? '<button class="tab-outline races-pick rr-season" type="button" id="rr-season" aria-label="' + L('Season', 'Época') + ' ' + season + '"><span><span class="rr-word">' + L('Season', 'Época') + ' </span><span data-select-value>' + season + '</span></span>' + CD_ICON('chevron-down', 'text-body-subtle') + '</button>' : '') +
      '<div class="races-views" role="group" aria-label="' + L('Cards or list', 'Cartões ou lista') + '">' + HOW.map(function (h) {
        return '<button type="button" data-rr-how="' + h[0] + '" aria-pressed="' + (h[0] === how) + '" aria-label="' + L(h[2], h[3]) + '" title="' + L(h[2], h[3]) + '">' + CD_ICON(h[1]) + '</button>'; }).join('') + '</div>';
  }
  function ready() { // the select's list: a popover on desktop, a sheet on phones and tablets (select.js)
    var btn = view.querySelector('#rr-season'); if (!btn) return;
    cdSelect(btn, { title: L('Season', 'Época'), options: SEASONS.map(function (y) { return { value: y, label: y }; }), value: season, onPick: function (y) {
      season = y; open = false; btn.setAttribute('aria-label', L('Season', 'Época') + ' ' + y); body(); } });
  }

  // ---------- As a list ----------
  var SHOWN = 10, open = false;
  function rows(list) {
    var li = list.map(function (r) {
      return '<li><a class="rr-row" href="' + LINK(r) + '" aria-label="' + esc(said(r)) + '"><span class="rr-when">' + day(r.date) + '</span>' +
        '<span class="rr-what"><b>' + r.name + '</b><span>' + where(r).replace(/, .*/, '<i>$&</i>') + ' · ' + km(r) + '</span></span>' +
        '<span class="rr-place">' + position(r) + '</span><span class="rr-time">' + (has(r.time) ? clock(r.time) : '') + '</span>' +
        '<span class="rr-power">' + r.w + ' w · ' + dec(r.kg, 1) + ' w/kg</span><span class="rr-go" aria-hidden="true">' + CD_ICON('chevron-right') + '</span></a></li>';
    });
    var more = li.length - SHOWN; if (more < 3) more = 0;
    return '<div class="rr-row rr-th" aria-hidden="true"><span>' + L('Date', 'Data') + '</span><span>' + L('Race', 'Corrida') + '</span><span>' + L('Position', 'Posição') + '</span><span>' + L('Time', 'Tempo') + '</span><span>' + L('Avg power', 'Potência média') + '</span><span></span></div>' +
      '<ul class="rr-list">' + li.slice(0, more && !open ? SHOWN : li.length).join('') + '</ul>' +
      (more ? '<button class="show-more" type="button" aria-expanded="' + open + '" data-rr-more><span>' + (open ? L('Show less', 'Mostrar menos') : L('Show ' + more + ' more', 'Mostrar mais ' + more)) + '</span>' + CD_ICON('chevron-down') + '</button>' : '');
  }

  // ---------- As cards, by month ----------
  var CARD = 'card relative flex flex-col gap-3 p-4 text-inherit transition-transform duration-(--duration-base) ease-enter hover:scale-(--scale-hover) active:scale-(--scale-press) active:duration-(--duration-instant) focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus motion-reduce:transform-none motion-reduce:transition-none';
  function cards(list) {
    var by = [];
    list.forEach(function (r) { var m = r.date.slice(0, 7), g = by[by.length - 1]; if (!g || g.m !== m) by.push(g = { m: m, list: [] }); g.list.push(r); });
    var shown = open ? by : by.slice(0, 4), left = by.slice(4).reduce(function (n, g) { return n + g.list.length; }, 0);
    return shown.map(function (g) {
        return '<section class="flex flex-col gap-4"><div class="section-head"><h2 class="font-title-4-mobile lg:font-title-4">' + month(g.list[0].date) + '</h2><p class="font-text-small text-body-muted">' +
          (g.list.length === 1 ? L('1 race', '1 corrida') : g.list.length + L(' races', ' corridas')) + '</p></div><div class="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">' + g.list.map(function (r) {
            return '<a class="' + CARD + '" data-card href="' + LINK(r) + '" aria-label="' + esc(said(r)) + '"><div class="flex h-5 min-w-0 items-center gap-2 pr-5"><h3 class="min-w-0 truncate font-label text-body-muted">' + r.name + '</h3>' +
              '<span class="h-4 w-px flex-none bg-line-strong"></span><span class="flex-none whitespace-nowrap font-caption-default-semibold">' + day(r.date) + '</span></div>' +
              '<div class="flex min-w-0 flex-col gap-1">' + position(r) + '<p class="truncate font-caption-default text-body-muted">' + where(r) + ' · ' + km(r) + '</p></div>' +
              '<span class="card-arrow" aria-hidden="true">' + CD_ICON('chevron-right') + '</span></a>'; }).join('') + '</div></section>';
      }).join('') + (open || !left ? '' : '<button class="btn btn-lg btn-secondary rr-more" type="button" data-rr-more>' + L('Show ' + left + ' more', 'Mostrar mais ' + left) + '</button>');
  }

  // ---------- The page ----------
  function facts3(list) {
    return '<section class="page-facts rr-facts" aria-label="' + L('Season ', 'Época ') + season + '"><dl>' + totals(list).map(function (t, i) {
      return '<div><dt class="font-caption-default text-body-muted">' + t[1] + (i ? '' : L(' on MyWhoosh', ' no MyWhoosh')) + '</dt><dd class="font-title-3-mobile">' + t[0] + '</dd></div>'; }).join('') + '</dl></section>';
  }
  function body() {
    var list = inSeason();
    view.querySelector('.rr-body').innerHTML = facts3(list) + (how === 'list' ? '<section class="card relative flex flex-col gap-2 p-4" data-panel aria-label="' + L('Races', 'Corridas') + '"><div class="rr-table">' + rows(list) + '</div></section>' : cards(list));
  }

  // ---------- A race ----------
  function fact(label, a, b) { return '<div><dt class="sr-only">' + label + '</dt><dd class="font-text-default-semibold">' + a + '</dd>' + (b ? '<dd class="font-caption-default">' + b + '</dd>' : '') + '</div>'; }
  function big(v, unit, tag) { return '<div class="flex items-center gap-2 whitespace-nowrap"><p class="font-title-3-mobile tabular-nums lg:font-title-3">' + v + '<span class="ml-1 font-text-default-semibold text-body-subtle">' + unit + '</span></p>' + (tag ? '<span class="tag tag-outline">' + tag + '</span>' : '') + '</div>'; }
  function facts(list) { return '<dl class="rr-dl">' + list.filter(Boolean).map(function (f) { return '<div><dt>' + f[0] + '</dt><dd>' + f[1] + '</dd></div>'; }).join('') + '</dl>'; }
  function race(r) {
    var box = function (title, inner) { return '<section class="card relative flex flex-col gap-3 p-4" data-panel><h2 class="font-label text-body-muted">' + title + '</h2>' + inner + '</section>'; };
    var stat = function (p) { return ofField(p[0], p[1]); };
    return '<section class="page-facts" aria-label="' + L('The race', 'A corrida') + '"><dl>' + (r.cat ? fact(L('Category', 'Categoria'), L('Category ', 'Categoria ') + r.cat, L.apply(null, r.stage)) : '') +
      fact(L('Distance', 'Distância'), km(r), r.route[3] + L(' m of climbing', ' m de subida')) + fact(L('Route', 'Percurso'), r.route[0], r.route[1]) + fact(L('Date', 'Data'), date(r.date), ago(r.date)) + '</dl></section>' +
      '<div class="grid grid-cols-1 gap-4 lg:grid-cols-2">' +
      box(L('Race result', 'Resultado da corrida'), (r.status ? '<p class="font-title-3-mobile lg:font-title-3">' + status(r) + '</p>' + (r.status === 'annulled' ? '<p class="font-text-small text-body-muted">' + L('MyWhoosh took this result out of the classification, so no position is shown. Your ride and its data are unaffected.', 'A MyWhoosh retirou este resultado da classificação, por isso não é mostrada nenhuma posição. O teu treino e os seus dados não são afetados.') + '</p>' : '')
        : big(r.pos, L('of ', 'de ') + r.of, 'Top ' + top(r) + '%') + facts([[L('Official time', 'Tempo oficial'), clock(r.time)], [L('Gap to winner', 'Diferença para o vencedor'), '+' + clock(r.gap)],
          r.all && [L('Position in all categories', 'Posição em todas as categorias'), stat(r.all)], r.kom && [L('KOM classification', 'Classificação de montanha'), stat(r.kom)]]))) +
      box(L('Your effort', 'O teu esforço'), big(r.w, 'w', dec(r.kg, 1) + ' w/kg') + facts([[L('Avg heart rate', 'Frequência cardíaca média'), r.hr + ' bpm'], has(r.p20) && [L('Best 20 min', 'Melhores 20 min'), r.p20 + ' w'], [L('Best 5 min', 'Melhores 5 min'), r.p5 + ' w'], [L('Best 1 min', 'Melhor 1 min'), r.p1 + ' w']])) + '</div>';
  }

  // ---------- No races ----------
  function none() {
    return '<div class="empty-state-panel">' + CD_ICON('trophy', 'text-body-subtle') + '<p class="font-title-4-mobile text-body lg:font-title-4">' + L('No race results yet', 'Ainda não há resultados') + '</p><p class="max-w-[46ch] font-text-small text-body-muted">' +
      L('Connect MyWhooshInfo and your MyWhoosh races arrive here, each matched to its ride.', 'Liga o MyWhooshInfo e as tuas corridas do MyWhoosh chegam aqui, cada uma associada ao seu treino.') + '</p><a class="btn btn-lg btn-secondary mt-2" href="#profile/apps">' + L('Connect MyWhooshInfo', 'Ligar MyWhooshInfo') + '</a></div>';
  }

  // ---------- The page, its place in the sidebar and its address ----------
  var view = document.createElement('main');
  view.className = 'flex min-w-0 flex-1 flex-col gap-6 px-4 pt-4 lg:px-0 lg:py-6';
  view.dataset.view = 'races'; view.dataset.noI18n = ''; view.hidden = true; // it writes both languages itself
  document.querySelector('[data-view="lab-tests"]').after(view);
  var nav = document.createElement('li'); nav.className = 'rr-nav'; nav.dataset.noI18n = '';
  document.querySelector('.sidebar.app-only .sidebar-sep').before(nav); // the last of its group, after Body
  function side() { nav.innerHTML = '<a class="tab" href="#races">' + CD_ICON('trophy', 'side-tab-icon') + L('Racing', 'Corridas') + ' <span class="tag tag-accent-soft whitespace-nowrap">Beta</span></a>'; document.querySelectorAll('.rr-new').forEach(function (x) { x.textContent = L('Body', 'Corpo'); }); }
  // Body, in the sidebar and as the page's title. "Atual" keeps the app's name
  document.querySelectorAll('[data-sidebar] a[href="#body-composition"], [data-title-icon="body-composition"]').forEach(function (el) {
    var was = document.createElement('span'), is = document.createElement('span');
    was.className = 'rr-old'; is.className = 'rr-new'; is.dataset.noI18n = '';
    was.append(el.lastChild); el.append(was, is);
  });
  var key = function () { return location.hash.slice(1).split('/')[0]; }, mine = function () { return /^races?$/.test(key()); }, opt = 'Atual';
  function draw() {
    if (!mine() || opt === 'Atual') return;
    var id = location.hash.split('/')[1], r = key() === 'race' && RACES.filter(function (x) { return x.id === id; })[0];
    if (r) season = r.date.slice(0, 4); // Go back goes to its season
    view.classList.toggle('dt', !!r);
    view.innerHTML = '<div class="page-top">' + (r ? '<a class="icon-btn icon-btn-accent" href="#races" aria-label="' + L('Go back', 'Voltar') + '">' + CD_ICON('chevron-left') + '</a><h1>' + r.name + '</h1>'
      : '<h1 data-title-icon="races">' + CD_ICON('trophy', 'title-icon') + L('Racing', 'Corridas') + '</h1>' + (RACES.length ? tools() : '')) + '</div>' + (r ? race(r) : !RACES.length ? none() : '<div class="rr-body flex flex-col gap-4"></div>');
    if (!r && RACES.length) { body(); ready(); }
  }
  function show() { // after the app's own router, which doesn't know this page
    if (key() === 'body-composition' && opt !== 'Atual') document.title = 'Passport · ' + L('Body', 'Corpo') + ' - CD Coach';
    if (!mine() || opt === 'Atual') { view.hidden = true; return; }
    root.dataset.app = 'app'; delete root.dataset.area;
    document.querySelectorAll('[data-view]').forEach(function (m) { m.hidden = m !== view; });
    document.querySelectorAll('.menu-tabs .tab, body > .tab-bar .tab-bar-item, .side-nav-item, [data-sidebar] a').forEach(function (a) {
      if (a.getAttribute('href') === '#you' ? !a.closest('[data-sidebar]') : a.getAttribute('href') === '#races') a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    });
    draw();
    document.title = 'Passport · ' + L('Racing', 'Corridas') + ' - CD Coach';
    var bar = document.querySelector('[data-sidebar]'), cur = nav.firstElementChild;
    if (bar.scrollWidth > bar.clientWidth) bar.scrollLeft = Math.max(0, cur.offsetLeft - bar.offsetLeft - (bar.clientWidth - cur.offsetWidth) / 2);
  }
  window.addEventListener('hashchange', show);
  var back = false; // "Atual" was chosen here: the next option comes back here
  window.addEventListener('cd-option', function (e) {
    opt = e.detail;
    if (opt === 'Atual') { if (mine()) { back = true; location.hash = '#you'; } return; }
    if (back) { back = false; if (key() === 'you') { location.hash = '#races'; return; } }
    show();
  });
  view.addEventListener('click', function (e) {
    var h = e.target.closest('[data-rr-how]'), m = e.target.closest('[data-rr-more]');
    if (h && h.dataset.rrHow !== how) {
      how = h.dataset.rrHow; open = false; body();
      try { localStorage.setItem('cd-racing-view', how); } catch (x) {}
      view.querySelectorAll('[data-rr-how]').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.rrHow === how)); });
    }
    if (m) {
      var n = view.querySelectorAll('.rr-row[href], [data-card]').length; open = !open; body();
      var to = open ? view.querySelectorAll('.rr-row[href], [data-card]')[n] : view.querySelector('[data-rr-more]'); if (to) to.focus({ preventScroll: open });
    }
  });
  new MutationObserver(function () { side(); show(); }).observe(root, { attributes: true, attributeFilter: ['lang'] });
  side();
  if (!location.hash) location.replace('#races'); // the options open where they are
})();
