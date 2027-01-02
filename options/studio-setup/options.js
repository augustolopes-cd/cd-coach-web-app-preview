window.CD_OPTIONS = ['A', 'B', 'C'];
// Studio setup: the settings of an indoor bike, typed in by the rider, in the Bike fits page, under the fits. "Atual" is the app as it is.
// A: cards like the fits', with the values in them. B: each bike drawn, with the values by their number. C: all of them in one table.
// The same in all three: one Add button at the top (Upload bike fit, Add studio setup), the form, and a setup's own page, with Edit and Delete.
// What is added, edited or deleted is kept for this visit only.
(function () {
  if (/^#?(overview)?$/.test(location.hash)) location.hash = '#bike-fit';
  var root = document.documentElement;
  var pt = function () { return !!window.cdI18n && cdI18n.lang() === 'pt'; }, L = function (en, p) { return pt() ? p : en; };
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var list = document.querySelector('main[data-view="bike-fit"]'), page = document.querySelector('main[data-view="bike-fit-detail"]');

  // ---------- What can be set ----------
  var KEYS = ['height', 'setback', 'barH', 'barX', 'crank'];
  var NAME = {
    height: function () { return L('Saddle height', 'Altura do selim'); }, setback: function () { return L('Saddle setback', 'Recuo do selim'); },
    barH: function () { return L('Handlebar height', 'Altura do guiador'); }, barX: function () { return L('Handlebar reach', 'Reach do guiador'); },
    crank: function () { return L('Crank length', 'Comprimento da biela'); }
  };
  var ABOUT = {
    height: function () { return L('The saddle post, up or down.', 'O espigão do selim, para cima ou para baixo.'); },
    setback: function () { return L('The saddle, forwards or backwards.', 'O selim, para a frente ou para trás.'); },
    barH: function () { return L('The handlebar post, up or down.', 'A coluna do guiador, para cima ou para baixo.'); },
    barX: function () { return L('The handlebar, closer or further away.', 'O guiador, mais perto ou mais longe.'); },
    crank: function () { return L('From the centre of the crank to the centre of the pedal.', 'Do centro do eixo pedaleiro ao centro do pedal.'); }
  };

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
    var b = BIKES[bike] || BIKES.other, v = b.box;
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

  // ---------- The rider's setups (the values are examples) ----------
  var KEY = 'cd-studio-setups', SEED = [
    { id: 'setup-1', bike: 'zwift', v: { height: 'K', setback: '20', barH: 'K', barX: 'K', crank: 170 }, when: ['3 days ago', 'há 3 dias'], date: ['21 Nov 2026', '21 nov 2026'] },
    { id: 'setup-2', bike: 'wattbike', v: { height: '71', setback: '5', barH: '62', barX: '3', crank: 170 }, when: ['2 months ago', 'há 2 meses'], date: ['18 Sep 2026', '18 set 2026'] }
  ], all;
  if (window.CD_PROFILE && window.CD_PROFILE !== 'augusto') SEED = []; // the other example riders have none
  try { all = JSON.parse(sessionStorage.getItem(KEY)); } catch (e) {}
  all = all || SEED;
  function save() { try { sessionStorage.setItem(KEY, JSON.stringify(all)); } catch (e) {} draw(); }
  var find = function (id) { return all.filter(function (s) { return s.id === id; })[0]; };
  var title = function (s) { return s.bike === 'other' ? s.name : BIKES[s.bike].name; };
  var i18 = function (x) { return x ? x[pt() ? 1 : 0] : L('today', 'hoje'); };
  var today = function () { var d = new Date(); return d.getDate() + ' ' + L('Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec', 'jan fev mar abr mai jun jul ago set out nov dez').split(' ')[d.getMonth()] + ' ' + d.getFullYear(); };
  var edited = function (s) { return L('Edited ', 'Editado ') + i18(s.when); };
  function val(s, k) {
    var v = s.v[k];
    if (v === undefined || v === null || v === '') return '';
    return k === 'crank' ? String(v).replace('.', pt() ? ',' : '.') + ' mm' : esc(v);
  }
  var show = function (s, k) { return val(s, k) || '<span class="su-none"><span aria-hidden="true">–</span><span class="sr-only">' + L('Not set', 'Por definir') + '</span></span>'; };

  // ---------- The section, in three looks ----------
  var LOOK = {
    A: function () {
      return '<div class="su-grid su-grid--3">' + all.map(function (s) {
        return '<a class="card su-card" data-card href="#bike-fit-detail/' + s.id + '"><div class="su-head"><h3 class="font-label text-body-muted">' + L('Indoor bike', 'Bicicleta indoor') + '</h3><i></i><span class="font-caption-default-semibold">' + edited(s) + '</span></div>' +
          '<p class="font-title-4-mobile lg:font-title-4">' + esc(title(s)) + '</p><dl class="su-vals">' + KEYS.slice(0, 4).map(function (k) { return '<div><dt>' + NAME[k]() + '</dt><dd>' + show(s, k) + '</dd></div>'; }).join('') + '</dl>' + ARROW + '</a>';
      }).join('') + '</div>';
    },
    B: function () {
      return '<div class="su-grid su-grid--2">' + all.map(function (s) {
        return '<a class="card su-card su-card--draw" data-card href="#bike-fit-detail/' + s.id + '">' + fig(s.bike) + '<div class="su-side"><div><h3 class="font-title-4-mobile lg:font-title-4">' + esc(title(s)) + '</h3><p class="font-caption-default">' + edited(s) + '</p></div>' +
          '<dl class="su-rows">' + KEYS.map(function (k, i) { return '<div><dt><span class="bf-num" aria-hidden="true">' + (i + 1) + '</span>' + NAME[k]() + '</dt><dd>' + show(s, k) + '</dd></div>'; }).join('') + '</dl></div>' + ARROW + '</a>';
      }).join('') + '</div>';
    },
    C: function () {
      return '<div class="card su-table"><div class="su-tr su-th" aria-hidden="true"><span>' + L('Bike', 'Bicicleta') + '</span>' + KEYS.map(function (k) { return '<span>' + NAME[k]() + '</span>'; }).join('') + '</div><ul>' + all.map(function (s) {
        return '<li><a class="su-tr" href="#bike-fit-detail/' + s.id + '"><span class="su-who"><b>' + esc(title(s)) + '</b><small>' + edited(s) + '</small></span>' +
          KEYS.map(function (k) { return '<span class="su-td"><small>' + NAME[k]() + '</small><b>' + show(s, k) + '</b></span>'; }).join('') + ARROW + '</a></li>';
      }).join('') + '</ul></div>';
    }
  };
  var ARROW = '<span class="card-arrow" aria-hidden="true">' + window.CD_ICON('chevron-right') + '</span>';

  var box = document.createElement('section');
  box.className = 'su'; box.setAttribute('translate', 'no'); box.setAttribute('aria-labelledby', 'su-title');
  list.appendChild(box);
  // One button for both, as Add VO2 max
  var add = document.createElement('span');
  add.className = 'su-add'; add.setAttribute('translate', 'no');
  list.querySelector('.page-top').appendChild(add);
  // The Wattbike of the example is a setup here, and the KICKR BIKE stays a bike fit with its PDF
  var atom = list.querySelector('[href="#bike-fit-detail/wattbike"]'); if (atom) atom.classList.add('su-moved');

  function draw() {
    var o = root.dataset.option;
    add.innerHTML = LOOK[o] ? '<span class="del-more relative max-lg:hidden"><button class="btn btn-lg btn-primary btn-icon-end" type="button" aria-haspopup="menu" aria-expanded="false" data-su-menu>' + L('Add', 'Adicionar') + ' ' + window.CD_ICON('plus') + '</button></span>' +
      '<span class="del-more relative lg:hidden"><button class="btn btn-lg btn-primary btn-icon-only" type="button" aria-haspopup="menu" aria-expanded="false" aria-label="' + L('Add', 'Adicionar') + '" data-su-menu>' + window.CD_ICON('plus') + '</button></span>' : '';
    box.hidden = !LOOK[o] || !all.length;
    box.innerHTML = box.hidden ? '' : '<div class="su-title"><h2 class="font-title-4-mobile lg:font-title-4" id="su-title">' + L('Studio setup', 'Setup estúdio') + '</h2><p class="font-text-small text-body-muted">' +
      L('Your settings on indoor bikes, added by you.', 'As tuas regulações em bicicletas indoor, adicionadas por ti.') + '</p></div>' + LOOK[o]();
    if (!LOOK[o] && /^#bike-fit-detail\/setup-/.test(location.hash)) location.hash = '#bike-fit'; else one();
  }

  // ---------- A setup's page ----------
  var own = document.createElement('div');
  own.className = 'su-page'; own.setAttribute('translate', 'no'); page.appendChild(own);
  var sel = 'height';
  function one() {
    var s = find((location.hash.split('/')[1] || ''));
    page.classList.toggle('su-on', !!s);
    own.innerHTML = '';
    if (!s) return;
    if (!val(s, sel)) sel = KEYS.filter(function (k) { return val(s, k); })[0] || 'height';
    var edit = L('Edit', 'Editar');
    own.innerHTML = '<div class="page-top"><a class="icon-btn icon-btn-accent" href="#bike-fit" aria-label="' + L('Go back', 'Voltar') + '">' + window.CD_ICON('chevron-left') + '</a><h1>' + esc(title(s)) + '</h1>' +
        '<button class="btn btn-lg btn-secondary max-sm:hidden" type="button" data-su-edit>' + edit + '</button><button class="icon-btn sm:hidden" type="button" aria-label="' + edit + '" data-su-edit>' + window.CD_ICON('edit', 'text-body-subtle') + '</button>' +
        '<span class="del-more relative flex-none"><button class="icon-btn" type="button" aria-haspopup="menu" aria-expanded="false" aria-label="' + L('More actions', 'Mais ações') + '" data-su-more>' + window.CD_ICON('more', 'text-body-subtle') + '</button></span></div>' +
      '<section class="page-facts" aria-label="' + L('Studio setup summary', 'Resumo do setup estúdio') + '"><dl><div><dt class="sr-only">' + L('Kind', 'Tipo') + '</dt><dd class="font-text-default-semibold">' + L('Studio setup', 'Setup estúdio') + '</dd><dd class="font-caption-default">' + L('Added by you', 'Adicionado por ti') + '</dd></div>' +
        '<div><dt class="sr-only">' + L('Last change', 'Última alteração') + '</dt><dd class="font-text-default-semibold">' + edited(s) + '</dd><dd class="font-caption-default">' + (s.date ? i18(s.date) : today()) + '</dd></div></dl></section>' +
      '<section class="su-body" aria-labelledby="su-set-title"><div class="su-stage"><h2 class="font-label text-body-muted" id="su-set-title">' + L('Settings', 'Regulações') + '</h2>' + fig(s.bike, { on: sel, cls: 'su-fig--page' }) + '</div>' +
        '<div class="su-side"><div class="card su-now" aria-live="polite"></div><div class="bf-list">' + KEYS.map(function (k, i) {
          return '<button class="bf-li" type="button" data-su-pick="' + k + '"><span class="bf-num">' + (i + 1) + '</span><span class="bf-li-label">' + NAME[k]() + '</span><span class="bf-li-val">' + show(s, k) + '</span></button>';
        }).join('') + '</div></div></section>';
    pick(sel);
  }
  function pick(k) {
    var s = find(location.hash.split('/')[1]); if (!s) return;
    sel = k; light(own, k);
    own.querySelectorAll('[data-su-pick]').forEach(function (b) { var on = b.dataset.suPick === k; b.classList.toggle('is-selected', on); b.setAttribute('aria-pressed', String(on)); });
    own.querySelector('.su-now').innerHTML = '<div class="bf-card-head"><span class="bf-num">' + (KEYS.indexOf(k) + 1) + '</span>' + NAME[k]() + '</div><p class="su-big">' + show(s, k) + '</p><p class="font-text-small text-body-muted">' + ABOUT[k]() + '</p>';
  }

  // ---------- The form ----------
  var dlg = document.createElement('dialog');
  dlg.className = 'modal modal-form su-form'; dlg.id = 'su-modal'; dlg.setAttribute('translate', 'no'); dlg.setAttribute('aria-labelledby', 'su-modal-title');
  document.body.appendChild(dlg);
  var HINT = {
    kickr: function () { return L('Copy the numbers from the rulers on the posts.', 'Copia os números das réguas que estão nas colunas.'); },
    wattbike: function () { return L('Copy the numbers from the scales on the bike, in cm. Its cranks are 170 mm.', 'Copia os números das escalas da bicicleta, em cm. As bielas têm 170 mm.'); },
    zwift: function () { return L('Copy the letters on the bike, and the number of the saddle setback if yours has one.', 'Copia as letras que estão na bicicleta, e o número do recuo do selim se a tua tiver.'); },
    other: function () { return L('Copy the number or the letter on each scale of the bike.', 'Copia o número ou a letra de cada escala da bicicleta.'); }
  };
  function form(s, opener) {
    var bike = s ? s.bike : 'kickr', crank;
    var inp = function (k, i) {
      return '<div class="field" data-su-f="' + k + '"><label class="field-label" for="su-' + k + '"><span class="bf-num" aria-hidden="true">' + (i + 1) + '</span>' + NAME[k]() + '</label>' + (k === 'crank'
        ? '<span class="field-unit"><input class="input" id="su-crank" type="text" autocomplete="off" aria-describedby="su-crank-unit"><span id="su-crank-unit">mm</span></span>'
        : '<input class="input" id="su-' + k + '" type="text" maxlength="6" autocomplete="off" autocapitalize="characters" spellcheck="false" aria-describedby="su-hint" value="' + (s && s.v[k] ? esc(s.v[k]) : '') + '">') + '</div>';
    };
    dlg.innerHTML = '<div class="modal-header"><h2 class="heading-l" id="su-modal-title">' + (s ? L('Edit studio setup', 'Editar setup estúdio') : L('Add studio setup', 'Adicionar setup estúdio')) + '</h2>' +
      '<button class="icon-btn modal-close ml-auto" type="button" data-close aria-label="' + L('Close', 'Fechar') + '">' + window.CD_ICON('close', 'text-body-subtle') + '</button></div><div class="hdivider" role="presentation"></div>' +
      '<form class="flex flex-col gap-4" novalidate><div class="field"><span class="field-label" id="su-bike-label">' + L('Bike', 'Bicicleta') + '</span><button class="input field-date" id="su-bike" type="button" aria-labelledby="su-bike-label su-bike-value"><span id="su-bike-value" data-select-value></span>' + window.CD_ICON('chevron-down', 'text-body-subtle') + '</button></div>' +
      '<div class="field" data-su-name><label class="field-label" for="su-name">' + L('Name', 'Nome') + '</label><input class="input" id="su-name" type="text" maxlength="40" autocomplete="off" value="' + (s && s.name ? esc(s.name) : '') + '"><p class="field-error" id="su-name-error" hidden>' + L('Enter the name of the bike', 'Escreve o nome da bicicleta') + '</p></div>' +
      '<div data-su-fig></div><p class="font-text-small text-body-muted" id="su-hint"></p><div class="su-fields">' + KEYS.map(inp).join('') + '</div><p class="field-error" id="su-error" role="alert" hidden>' + L('Add at least one setting', 'Adiciona pelo menos uma regulação') + '</p>' +
      '<div class="flex justify-end gap-2"><button class="btn btn-lg btn-ghost" type="button" data-close>' + L('Cancel', 'Cancelar') + '</button><button class="btn btn-lg btn-primary" type="submit">' + (s ? L('Save', 'Guardar') : L('Add', 'Adicionar')) + '</button></div></form>';
    var $ = function (q) { return dlg.querySelector(q); };
    function set() {
      $('[data-su-name]').hidden = bike !== 'other';
      $('[data-su-f="crank"]').hidden = bike === 'wattbike';
      $('#su-hint').textContent = HINT[bike]();
      $('[data-su-fig]').innerHTML = fig(bike, { cls: 'su-fig--form' });
      var f = document.activeElement && document.activeElement.closest && document.activeElement.closest('[data-su-f]'); if (f) light(dlg, f.dataset.suF);
    }
    crank = window.cdNumberField($('#su-crank'), { decimals: 1, digits: 3 });
    if (s && s.v.crank) { $('#su-crank').value = val(s, 'crank').replace(' mm', ''); $('#su-crank').dispatchEvent(new Event('input', { bubbles: true })); }
    window.cdSelect($('#su-bike'), { title: L('Bike', 'Bicicleta'), value: bike, onPick: function (v) { bike = v; set(); },
      options: ['kickr', 'wattbike', 'zwift', 'other'].map(function (k) { return { value: k, label: k === 'other' ? L('Another bike', 'Outra bicicleta') : BIKES[k].name }; }) }).set(bike);
    set();
    $('form').addEventListener('focusin', function (e) { var f = e.target.closest('[data-su-f]'); light(dlg, f ? f.dataset.suF : ''); });
    $('#su-name').addEventListener('input', function () { $('#su-name-error').hidden = true; this.classList.remove('is-error'); this.removeAttribute('aria-invalid'); });
    $('.su-fields').addEventListener('input', function () { $('#su-error').hidden = true; });
    $('form').addEventListener('submit', function (e) {
      e.preventDefault();
      var v = {}, name = $('#su-name').value.trim(), noName = bike === 'other' && !name;
      KEYS.slice(0, 4).forEach(function (k) { var x = $('#su-' + k).value.trim().toUpperCase(); if (x) v[k] = x; });
      var none = !Object.keys(v).length;
      if (bike === 'wattbike') v.crank = 170; else if (crank.value()) v.crank = crank.value();
      $('#su-name-error').hidden = !noName; $('#su-name').classList.toggle('is-error', noName); $('#su-name').setAttribute('aria-invalid', String(noName));
      $('#su-error').hidden = !none;
      if (noName || none) { $(noName ? '#su-name' : '#su-height').focus(); return; }
      var n = { id: s ? s.id : 'setup-' + Date.now(), bike: bike, name: bike === 'other' ? name : '', v: v };
      dlg.cdDone = function () { all = [n].concat(all.filter(function (x) { return x.id !== n.id; })); save(); if (window.cdDeleted) cdDeleted.announce(s ? L('Studio setup saved.', 'Setup estúdio guardado.') : L('Studio setup added.', 'Setup estúdio adicionado.')); };
      window.cdCloseDialog(dlg);
    });
    window.cdOpenDialog(dlg, opener);
  }
  dlg.addEventListener('close', function () { var f = dlg.cdDone; dlg.cdDone = null; if (f) f(); });

  // ---------- Buttons ----------
  function upload(opener) { // the app's own window for a bike fit, which takes its words from the button that opens it
    var b = document.createElement('button'); b.hidden = true; b.dataset.open = 'upload-modal'; b.dataset.uploadType = 'bikefit';
    document.body.appendChild(b); b.click(); b.remove(); document.getElementById('upload-modal').cdOpener = opener;
  }
  document.addEventListener('click', function (e) {
    var t = e.target.closest && e.target.closest('[data-su-menu], [data-su-edit], [data-su-more], [data-su-pick]'), mk = !t && e.target.closest && e.target.closest('.su-page .su-mk, .su-page .su-arrow');
    if (mk) { pick(mk.dataset.k); return; }
    if (!t) return;
    var s = find(location.hash.split('/')[1]);
    if (t.hasAttribute('data-su-pick')) pick(t.dataset.suPick);
    else if (t.hasAttribute('data-su-edit')) form(s, t);
    else if (t.hasAttribute('data-su-menu')) window.cdMore(t, { title: L('Add', 'Adicionar'), words: true, items: [
      { label: L('Upload bike fit', 'Carregar bike fit'), icon: 'document', act: function () { upload(t); } },
      { label: L('Add studio setup', 'Adicionar setup estúdio'), icon: 'edit', act: function () { form(null, t); } }] });
    else window.cdMore(t, { title: title(s), items: [{ label: L('Delete this setup', 'Eliminar este setup'), icon: 'trash', danger: true, act: function () {
      window.cdConfirmDelete({ title: L('Delete this studio setup?', 'Eliminar este setup estúdio?'), opener: t, html: L('The settings of your <span class="text-body">' + esc(title(s)) + '</span> will be deleted.', 'As regulações da tua <span class="text-body">' + esc(title(s)) + '</span> vão ser eliminadas.'),
        onDelete: function () { all = all.filter(function (x) { return x !== s; }); save(); location.hash = '#bike-fit'; } });
    } }] });
  });

  var render = window.__bfRender;
  window.__bfRender = function (id) { one(); if (!page.classList.contains('su-on')) render(id); };
  window.addEventListener('cd-option', draw);
  var later; new MutationObserver(function () { clearTimeout(later); later = setTimeout(draw, 60); }).observe(root, { attributes: true, attributeFilter: ['lang'] });
  window.CD_SU = { fig: fig, BIKES: BIKES };
})();
