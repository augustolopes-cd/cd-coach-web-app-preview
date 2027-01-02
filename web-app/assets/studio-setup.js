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
  // Each one drawn from its maker's side photo, not to scale with the values. k: a part with a light fill; f: a detail; data-k: the part a setting moves.
  // at: the arrow of each setting (x1, y1, x2, y2) and its number (x, y). The crank has no arrow: the crank itself lights up
  var BIKES = (function () {
    var p = function (d, c, k) { return '<path' + (c ? ' class="' + c + '"' : '') + (k ? ' data-k="' + k + '"' : '') + ' d="' + d + '"/>'; };
    var o = function (x, y, r, c, k) { return '<circle' + (c ? ' class="' + c + '"' : '') + (k ? ' data-k="' + k + '"' : '') + ' cx="' + x + '" cy="' + y + '" r="' + r + '"/>'; };
    var scale = function (x, y, dx, dy, n, w) { var d = ''; for (var i = 0; i < n; i++) d += 'M' + (x + dx * i).toFixed(1) + ' ' + (y + dy * i).toFixed(1) + 'h' + w; return p(d, 'f'); }; // the marks on a post
    return {
      kickr: { name: 'Wahoo KICKR BIKE', box: [-15, -170, 1520, 1400],
        draw: p('M235 1003L540 1010L545 1046L230 1056Z', 'k f') + o(192, 1043, 24, 'k f') + p('M530 885L558 892L535 992L500 986Z', 'k f') + p('M385 966L484 986L470 1040L362 1030Z', 'k f') +
          o(275, 730, 163, 'k') + o(275, 730, 144, 'f') +
          p('M682 925H785L788 1032H690Z', 'k') + p('M465 1096L690 1086L835 1099L830 1140H490Z', 'k') + o(730, 1115, 17, 'f') +
          p('M48 1136L104 1118L168 1168L62 1186Z', 'k') + o(55, 1160, 27, 'k') + p('M120 1207H175L165 1172H130Z', 'k') +
          p('M100 1118L515 1030L780 1026L1350 1070L1450 1078L1480 1160L1450 1168L1365 1144L830 1100L545 1083L165 1168Z', 'k') + p('M515 1030L545 1083M1350 1070C1355 1110 1400 1120 1450 1168', 'f') +
          p('M513 80H546L553 232H520Z', 'k', 'height') + scale(522, 104, .9, 18, 7, 12) +
          p('M565 268L630 264V320L565 324Z', 'k', 'setback') + p('M500 232L562 230L572 430L512 405Z', 'k', 'setback') +
          p('M497 56H552V82H497Z', 'k', 'setback') + p('M350 3C365 2 375 8 400 15C450 25 500 15 545 14C600 16 640 25 648 35C645 48 620 46 590 43C550 45 530 52 500 58C460 62 450 60 435 58C410 55 385 35 350 3Z', 'k', 'setback') +
          p('M1155 118H1188L1192 185H1160Z', 'k', 'barH') +
          p('M1082 230L1160 223L1166 283L1087 289Z', 'k', 'barX') + p('M1148 224L1162 180L1195 177L1236 357L1190 352L1165 284Z', 'k', 'barX') +
          p('M1075 313L1180 304L1196 356L1093 364Z', 'k f') +
          p('M1411 110C1420 150 1432 172 1455 198L1440 193C1412 176 1402 150 1406 126Z', 'k') +
          p('M1138 116L1245 103L1345 98C1365 98 1370 80 1380 65C1395 48 1405 41 1435 37C1464 37 1472 50 1463 70C1455 90 1430 98 1410 108C1394 120 1398 160 1394 180C1385 235 1320 275 1255 288L1232 282V258C1290 250 1345 215 1352 175C1358 150 1345 136 1325 136L1247 142L1165 152L1138 136Z', 'k', 'barX') + p('M1245 103L1247 142', 'f') +
          p('M625 252L1082 218L1087 299L772 324L783 660H655L643 330H628Z', 'k') + p('M640 257L772 324M652 460L779 528', 'f') +
          p('M783 600C795 625 825 630 855 610L965 557L835 695L783 660Z', 'k') +
          p('M185 670C260 665 350 665 450 660L700 652C800 655 863 720 863 795C863 880 800 937 715 937C690 937 660 925 600 905L450 855L340 812L265 795C230 770 200 730 185 685Z', 'k') + p('M200 702L305 696L290 772L235 757ZM415 690L335 810', 'f') +
          o(714, 797, 113, 'k') + o(714, 797, 80, 'f') +
          p('M722 774C770 792 810 834 850 842H900L906 868L882 932C872 944 852 940 850 922L846 884C800 870 750 838 706 820A25 25 0 0 1 722 774Z', 'k', 'crank') + o(714, 797, 9, 'f') + o(886, 862, 8, 'f') + o(877, 888, 7, 'f') + o(868, 913, 7, 'f'),
        at: { height: [468, 105, 476, 215, 398, 162], setback: [425, -48, 565, -48, 495, -112], barH: [1108, 70, 1114, 185, 1040, 130], barX: [1150, 42, 1290, 32, 1220, -32], crank: [0, 0, 0, 0, 985, 872] } },

      wattbike: { name: 'Wattbike Atom', box: [-127, -90, 1357, 1250],
        draw: o(885, 1026, 24, 'k f') + p('M240 950L490 945L620 978L200 990Z', 'k f') +
          p('M98 1040H138L134 1058H102ZM810 1060H852L846 1080H815Z', 'k') +
          p('M297 773L98 972L200 992L372 890C330 865 303 822 297 773Z', 'k') +
          p('M188 215H305L340 370H230Z', 'k', 'height') + scale(238, 234, 4.1, 17, 8, 16) +
          p('M216 366H353L365 410L428 628C380 630 335 655 305 708Z', 'k') + p('M199 418L229 414L232 490L220 488Z', 'k f') +
          p('M195 178H252V207H195Z', 'k', 'setback') + p('M175 205H310V216H180Z', 'k', 'setback') +
          p('M128 137C140 133 165 140 200 148C240 150 290 140 320 140C345 142 352 150 347 158C330 163 300 158 270 165C240 172 215 176 200 176C170 172 160 165 150 160Z', 'k', 'setback') +
          p('M430 628L700 670L760 730L820 800C845 830 842 900 838 960C835 990 815 1005 790 1003L690 998L500 935L400 905C340 880 297 830 297 765C297 690 350 630 430 628Z', 'k') +
          p('M560 672L640 708L735 738C790 770 805 830 800 890C795 945 770 972 720 962L560 928', 'f') +
          p('M762 236L864 230L880 300H775Z', 'k', 'barH') + scale(806, 250, 2, 14, 4, 16) +
          p('M285 395C290 385 300 382 340 378L712 303L882 294L878 345L822 630C820 650 825 665 840 690L905 790L928 850L925 880L905 1000C895 1030 870 1048 820 1050L780 1048L110 1030C85 1020 78 990 95 965C102 962 110 968 112 975L200 990L780 1005C815 1008 835 985 838 960L845 870C843 840 835 820 810 790L710 670C695 650 692 630 696 600L725 425C728 415 725 405 715 395L680 355C672 348 665 348 650 350L370 410L310 412C295 410 285 402 285 395Z', 'k') +
          p('M312 394L700 311C712 309 720 311 728 320L800 382L812 410M725 424L846 422M696 610L824 632M755 720L840 690M838 950L912 960', 'f') +
          p('M735 205L888 196L884 236L765 242Z', 'k', 'barX') +
          p('M806 208L850 206L895 205L955 197C965 197 970 208 975 205L990 198L1002 220L998 245L940 260C925 265 920 280 918 285C912 320 880 350 825 358L817 340C870 325 895 295 893 252C890 232 880 230 850 232L808 234Z', 'k', 'barX') +
          o(432, 770, 112, 'k') + o(432, 770, 72, 'f') +
          p('M412 777A21 21 0 0 1 452 764L492 914A14 14 0 0 1 465 923Z', 'k', 'crank') + p('M446 912H528V928H446Z', 'k', 'crank') + o(432, 770, 8, 'f'),
        at: { height: [150, 232, 180, 352, 98, 302], setback: [172, 98, 302, 98, 237, 42], barH: [704, 178, 708, 280, 648, 232], barX: [770, 158, 890, 151, 830, 95], crank: [0, 0, 0, 0, 590, 905] } },

      zwift: { name: 'Zwift Ride', box: [-245, -135, 1520, 1400],
        draw: p('M34 800H108L165 1120H-45Z', 'k f') + o(8, 985, 128, 'k f') + o(8, 985, 100, 'f') + p('M-150 1184C-150 1150 -120 1130 -80 1125H190C225 1130 245 1150 245 1184Z', 'k f') + // the trainer: it holds the back of the bike
          p('M357 617L47 797C20 815 22 858 52 869L408 976L440 900L366 648ZM107 797L366 648L412 808ZM90 808L420 820L402 884L100 852Z', 'k e') + o(70, 831, 12, 'f') +
          p('M217 120L303 118L383 392H298Z', 'k', 'height') + scale(250, 150, 5.2, 18, 12, 16) +
          p('M206 97C204 80 250 78 250 97L297 108L303 120H218Z', 'k', 'setback') + o(228, 100, 10, 'f') +
          p('M97 45C97 33 112 32 130 36C190 48 230 47 300 44C335 44 352 52 349 64C340 72 318 72 312 65H295C270 66 250 74 236 84C222 80 210 84 205 97H175C160 92 160 80 125 74C108 62 104 54 97 45Z', 'k', 'setback') +
          p('M400 402L866 364L878 405L413 444Z', 'k') + p('M563 432L700 420C700 436 696 442 686 443L580 451C570 451 566 444 563 432Z', 'k f') +
          p('M540 874L904 491L932 582L642 886L600 940Z', 'k') +
          p('M820 178L878 174L929 346L868 352Z', 'k', 'barH') + scale(852, 200, 5.2, 18, 8, 16) +
          p('M293 398L402 389L530 840L424 850Z', 'k') +
          p('M860 352L951 342L1195 1184H1111Z', 'k') + p('M1006 830L1088 823', 'f') +
          p('M797 105L840 98L872 88L1150 63L1120 150L1099 155L820 178ZM828 112L1062 93V131L832 152Z', 'k e', 'barX') +
          p('M1062 93L1150 64C1165 44 1186 32 1202 40L1215 72L1185 225C1172 238 1152 224 1144 213L1158 190L1170 136C1166 118 1134 116 1129 150C1129 215 1085 258 1002 273L995 245C1050 232 1096 205 1099 155L1090 131H1062Z', 'k', 'barX') + p('M1186 60L1197 84L1172 212', 'f') +
          p('M404 960L414 997C470 1026 535 1026 574 989L600 930Z', 'k') + o(496, 905, 96, 'k') +
          p('M496 880L673 887A18 18 0 0 1 673 923L496 930A25 25 0 0 1 496 880Z', 'k', 'crank') + p('M632 897H714V913H632Z', 'k', 'crank') + o(496, 905, 10, 'f'),
        at: { height: [172, 165, 232, 372, 138, 286], setback: [150, -8, 300, -8, 225, -72], barH: [770, 190, 812, 330, 722, 272], barX: [900, 48, 1050, 35, 975, -28], crank: [0, 0, 0, 0, 792, 905] } },

      other: { name: '', box: [-15, -170, 1520, 1400],
        draw: p('M150 1150H420V1180H150ZM1000 1150H1270V1180H1000Z', 'k') +
          p('M505 60H540L612 380H572Z', 'k', 'height') + scale(524, 110, 4, 18, 11, 14) + p('M455 46H590V68H455Z', 'k', 'setback') +
          p('M370 -8C385 -10 400 -4 425 4C470 14 520 4 565 3C620 5 660 14 668 24C665 37 640 35 610 32C570 34 550 41 520 47H470C430 44 405 24 370 -8Z', 'k', 'setback') +
          p('M1005 100H1040L990 420H952Z', 'k', 'barH') + scale(1008, 150, -2.9, 18, 10, 14) +
          p('M985 76H1160L1158 102H985Z', 'k', 'barX') + p('M1130 74H1215C1240 74 1250 50 1275 40C1300 36 1310 54 1300 72C1290 88 1270 92 1262 108C1262 170 1230 222 1130 236L1126 210C1190 200 1226 160 1224 116C1222 104 1215 102 1200 102H1130Z', 'k', 'barX') +
          p('M565 370H620L720 790L1150 1150H1060L700 850L330 1150H240L640 760Z', 'k') + p('M955 410H1000L870 860L690 820L640 760L800 770Z', 'k') + o(960, 870, 190, 'k') + o(960, 870, 158, 'f') +
          p('M700 715C760 715 950 760 980 850C990 890 960 910 930 905L690 905A95 95 0 0 1 700 715Z', 'k') + o(700, 810, 72, 'f') +
          p('M678 818A23 23 0 0 1 722 800L782 964A15 15 0 0 1 754 974Z', 'k', 'crank') + p('M732 960H814V976H732Z', 'k', 'crank') + o(700, 810, 9, 'f'),
        at: { height: [452, 105, 500, 320, 408, 232], setback: [445, -58, 585, -58, 515, -122], barH: [925, 135, 898, 315, 850, 210], barX: [1010, 30, 1150, 30, 1080, -34], crank: [0, 0, 0, 0, 890, 1000] } }
    };
  })();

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
    return '<div class="su-fig' + (o.cls ? ' ' + o.cls : '') + '" data-on="' + (o.on || '') + '" aria-hidden="true"><div class="su-fig-in" style="aspect-ratio:' + v[2] + '/' + v[3] + '"><svg viewBox="' + v.join(' ') + '">' + b.draw + (o.nums === false ? '' : arrows) + '</svg>' + marks + '</div></div>';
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
