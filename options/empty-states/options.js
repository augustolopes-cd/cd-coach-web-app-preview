window.CD_OPTIONS = ['A', 'B', 'C'];
// The Passport of a new rider (Jason Duval), who only gave an FTP at sign-up, in three looks. "Atual" is the app as it is.
// A: every section keeps its place, with a drawing of what will be there, one line in the accent colour, and one button.
// B: places to fill. Each thing that is missing is a dashed card where its card will be, and the whole card is the button.
// C: Coach asks. An empty page is Coach's marble and its words; where there is some data, one message at the top, and what has none isn't shown.
// In all three the buttons work: Connect a device opens Profile > Apps, Add weight and Add threshold heart rate their forms, Upload the upload window.
(function () {
  // ---------- This page is always the new rider's, and the preview page keeps the profile it had ----------
  var WAS = 'cd-empty-was', ls = window.localStorage, ss = window.sessionStorage;
  try {
    if (window.CD_PROFILE !== 'new') {
      if (!ss.getItem(WAS)) { ss.setItem(WAS, ls.getItem('cd-profile') || 'augusto'); ls.setItem('cd-profile', 'new'); if (ls.getItem('cd-profile') === 'new') { location.reload(); return; } }
    } else if (ss.getItem(WAS)) { ls.setItem('cd-profile', ss.getItem(WAS)); ss.removeItem(WAS); }
  } catch (e) {}
  if (/^#?(overview)?$/.test(location.hash)) location.hash = '#you';

  var root = document.documentElement, P = window.CD_P || {}, FTP = P.ftp, T = window.CD_TIMING || 'OutRacing';
  var pt = function () { return window.cdI18n && cdI18n.lang() === 'pt'; }, L = function (en, p) { return pt() ? p : en; };
  var view = function (k) { return document.querySelector('main[data-view="' + k + '"]'); };
  var w = '<strong>' + FTP + ' w</strong>';

  // ---------- What a button does ----------
  var DO = {
    device: function () { return { t: L('Connect a device', 'Ligar um dispositivo'), a: 'href="#profile/apps"' }; },
    whoosh: function () { return { t: L('Connect MyWhooshInfo', 'Ligar MyWhooshInfo'), a: 'href="#profile/apps"' }; },
    timing: function () { return { t: L('Connect ', 'Ligar ') + T, a: 'href="#profile/apps" data-pf-connect="timing"' }; },
    scale: function () { return { t: L('Connect your scale', 'Ligar a balança'), a: 'href="#profile/apps"' }; },
    weight: function () { return { t: L('Add weight', 'Adicionar peso'), a: 'href="#profile/details" data-es-edit="details"' }; },
    hr: function () { return { t: L('Add threshold heart rate', 'Adicionar FC de limiar'), a: 'href="#profile/training" data-es-edit="training"' }; },
    scan: function () { return { t: L('Upload scan', 'Carregar exame'), up: 'inbody' }; },
    fit: function () { return { t: L('Upload bike fit', 'Carregar bike fit'), up: 'bikefit' }; },
    lab: function () { return { t: L('Upload test', 'Carregar teste'), up: 'lab' }; },
    doc: function () { return { t: L('Upload document', 'Carregar documento'), up: '' }; },
    vo2: function () { return { t: L('Add VO2 max', 'Adicionar VO2 máx'), a: 'data-es-vo2', button: true }; },
    vo2page: function () { return { t: '', a: 'href="#detail/vo2"' }; }
  };
  function el(key, cls, inner) { // a link that goes somewhere, or a button that opens a window
    var d = DO[key]();
    if (d.up !== undefined) return '<button type="button" class="' + cls + '" aria-haspopup="dialog" data-open="upload-modal"' + (d.up ? ' data-upload-type="' + d.up + '"' : '') + '>' + (inner || d.t) + '</button>';
    return d.button ? '<button type="button" class="' + cls + '" ' + d.a + '>' + (inner || d.t) + '</button>' : '<a class="' + cls + '" ' + d.a + '>' + (inner || d.t) + '</a>';
  }
  var btn = function (key, kind, size) { return el(key, 'btn btn-' + (size || 'lg') + ' btn-' + (kind || 'primary')); };
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('[data-es-edit], [data-es-vo2]'); if (!a) return;
    if (a.hasAttribute('data-es-vo2')) { var b = [].filter.call(view('detail').querySelectorAll('[data-dt-actions] button'), function (x) { return x.getClientRects().length; })[0]; if (b) setTimeout(function () { b.click(); }, 0); return; }
    var n = 0, t = setInterval(function () { // the form, once Profile is open
      var f = [].filter.call(document.querySelectorAll('[data-pf="' + a.dataset.esEdit + '"]'), function (x) { return x.getClientRects().length; })[0];
      if (f) { clearInterval(t); setTimeout(function () { f.click(); }, 250); } else if (++n > 40) clearInterval(t);
    }, 50);
  });

  // ---------- A: the drawings. Grey lines, and one in the accent colour ----------
  var svg = function (vb, inner, cls) { return '<svg class="es-draw' + (cls ? ' ' + cls : '') + '" viewBox="' + vb + '" aria-hidden="true">' + inner + '</svg>'; };
  var grid = function (ys) { return ys.map(function (y) { return '<path class="f" d="M0 ' + y + 'H480"/>'; }).join(''); };
  var dot = function (x, y, c) { return '<circle class="' + (c || 'd') + '" cx="' + x + '" cy="' + y + '" r="4"/>'; };
  var DRAW = {
    curve: function () {
      return svg('0 0 480 180', grid([20, 66, 112, 158]) + '<path d="M4 24C50 30 74 62 128 88S250 128 340 138S440 146 476 148"/>' + [[4, 24], [70, 56], [128, 88], [224, 121]].map(function (p) { return dot(p[0], p[1], 'n'); }).join('') +
        '<path class="a s" d="M340 20V158"/>' + dot(340, 138));
    },
    line: function () { return svg('0 0 480 180', grid([20, 66, 112, 158]) + '<path d="M4 142C70 138 96 112 160 112S250 118 310 84S410 52 460 40"/>' + dot(460, 40)); },
    columns: function () {
      var h = [46, 70, 92, 64, 104, 84, 30, 58, 96, 112, 80, 124, 108, 138], x = 0;
      return svg('0 0 480 180', grid([20, 66, 112]) + '<path class="f" d="M0 158H480"/>' + h.map(function (v, i) { x = 4 + i * 34.5; return '<rect class="' + (i === 13 ? 'b' : 'g') + '" x="' + x + '" y="' + (158 - v) + '" width="24" height="' + v + '" rx="4"/>'; }).join(''));
    },
    levels: function () {
      var n = [4, 3, 3, 5], r = '';
      for (var y = 0; y < 4; y++) { r += '<rect class="g" x="0" y="' + (y * 40 + 8) + '" width="34" height="8" rx="4"/>'; for (var c = 0; c < 6; c++) r += '<rect class="' + (c < n[y] ? 'h' : 'g') + '" x="' + (64 + c * 70) + '" y="' + (y * 40 + 8) + '" width="62" height="8" rx="4"/>'; }
      return svg('0 0 480 144', r);
    },
    heart: function () { return svg('0 0 480 144', grid([4, 38, 72, 106, 140]) + '<path class="a" d="M0 122C40 118 52 96 84 92S128 100 150 70S196 34 220 44S258 96 290 90S344 22 380 24S436 58 480 54"/>'); },
    body: function () {
      var row = function (y, end, on) { return '<rect class="g" x="0" y="' + (y - 4) + '" width="64" height="8" rx="4"/><path class="f" d="M96 ' + y + 'H480"/><path class="f" d="M210 ' + (y - 12) + 'V' + (y + 12) + 'M330 ' + (y - 12) + 'V' + (y + 12) + '"/><path class="t' + (on ? ' a' : '') + '" d="M96 ' + y + 'H' + end + '"/>' + dot(end, y, on ? 'd' : 'n'); };
      return svg('0 0 480 150', row(24, 268) + row(75, 176, true) + row(126, 372));
    },
    bike: function () {
      var l = function (a, b, c, d) { return 'M' + a + ' ' + b + 'L' + c + ' ' + d; };
      return svg('-760 -740 1700 1030', '<circle cx="-401.6" cy="-72" r="340"/><circle class="s f" cx="-401.6" cy="-72" r="300"/><circle cx="575" cy="-72" r="340"/><circle class="s f" cx="575" cy="-72" r="300"/>' +
        '<path d="' + l(-401.6, -72, 0, 0) + l(-401.6, -72, -126.5, -441.2) + l(0, 0, -133.7, -466.2) + l(-133.7, -466.2, 380.6, -494.9) + l(0, 0, 405.3, -418.8) + 'M412.1-397.9C461.5-245.7 545-142 575-72' + l(412.1, -397.9, 352.8, -580.5) + l(360.2, -557.7, 470.2, -559.6) +
        'C510.2-569.6 552.2-567.6 556.2-525.6C562.2-467.6 540.2-431.6 484.2-431.6' + l(-133.7, -466.2, -186.3, -649.8) + 'M-328.4-694.4L-60.5-689.7Q-128.9-666.9-228.9-668.6Q-328.9-668.4-328.4-694.4"/><circle r="100"/><path d="M0 0L-29.5 167.4M-75.5 167.4H16.5"/>' +
        '<path class="a" d="M36-8L-158-694M8 0H64M-186-694H-130"/><path class="s f" d="M-194-760V-700M470-610V-700H-194"/>', 'es-draw--bike');
    },
    lactate: function () {
      return svg('0 0 480 180', grid([20, 66, 112, 158]) + '<path d="M4 146C80 144 150 140 216 130S330 104 380 76S450 36 476 22"/>' + [[4, 146], [88, 143], [160, 139], [304, 110], [380, 76], [476, 22]].map(function (p) { return dot(p[0], p[1], 'n'); }).join('') +
        '<path class="a s" d="M216 20V158M340 20V158"/>' + dot(216, 130) + dot(340, 97));
    },
    docs: function () {
      var sheet = function (r, inner) { return '<g transform="rotate(' + r + ' 240 190)"><path class="k" d="M186 14H270L296 40V162A8 8 0 0 1 288 170H186A8 8 0 0 1 178 162V22A8 8 0 0 1 186 14Z"/><path d="M270 14V32A8 8 0 0 0 278 40H296"/>' + inner + '</g>'; };
      return svg('0 0 480 180', sheet(-15, '') + sheet(13, '') + sheet(-1, '<path class="f" d="M198 62H252M198 78H276M198 94H264"/><path class="a" d="M198 146C214 144 220 128 236 130S256 134 276 114"/>'));
    },
    race: function () {
      return svg('0 0 480 180', '<path class="f" d="M0 164H480"/><path d="M4 156C40 150 56 118 84 112S112 134 138 128S186 52 214 46S246 110 276 106S322 74 346 68S380 92 400 78S436 34 452 30"/><path class="a" d="M452 164V12H474L467 22L474 32H452"/>' + [[84, 112], [214, 46], [346, 68]].map(function (p) { return dot(p[0], p[1], 'n'); }).join(''));
    }
  };
  // o.label: the panel keeps its name; o.page: the whole page, so the drawing and the panel are larger
  function A(draw, title, text, buttons, o) {
    o = o || {};
    return '<div class="card es-a' + (o.page ? ' es-a--page' : '') + '">' + (o.label ? '<h2 class="font-label text-body-muted">' + o.label + '</h2>' : '') + '<div class="es-a-in">' + (draw ? DRAW[draw]() : '') +
      '<p class="font-title-4-mobile lg:font-title-4">' + title + '</p><p class="es-text font-text-small text-body-muted">' + text + '</p>' + (buttons ? '<div class="es-btns">' + buttons + '</div>' : '') + '</div></div>';
  }
  // ---------- B: a place to fill ----------
  var PLUS = '<span class="es-slot-i" aria-hidden="true">' + window.CD_ICON('plus') + '</span>', GO = '<span class="es-slot-i" aria-hidden="true">' + window.CD_ICON('chevron-right') + '</span>';
  function B(label, key, text, title) {
    return el(key, 'es-slot', '<span class="font-label text-body-muted">' + label + '</span><span class="es-slot-t font-title-4-mobile lg:font-title-4">' + (title || DO[key]().t) + '</span><span class="font-text-small text-body-muted">' + text + '</span>' + (key === 'vo2page' ? GO : PLUS));
  }
  var ghosts = function (n, cls) { var r = ''; for (var i = 0; i < n; i++) r += '<span class="es-slot es-slot--next' + (cls ? ' ' + cls : '') + '" style="--i:' + (i + 1) + '" aria-hidden="true"></span>'; return r; };
  var gridOf = function (inner, n, cls) { return '<div class="es-grid es-grid--' + n + (cls ? ' ' + cls : '') + '">' + inner + '</div>'; };
  // ---------- C: Coach ----------
  function hero(title, text, buttons) {
    return '<div class="es-hero"><coach-ball></coach-ball><div class="es-hero-t"><p class="font-title-3-mobile lg:font-title-3">' + title + '</p><p class="font-text-default text-body-muted">' + text + '</p></div><div class="es-btns">' + buttons + '</div></div>';
  }
  function note(text, buttons) {
    return '<div class="card es-note">' + window.CD_COACH_MARK + '<div class="es-note-in"><p class="font-text-default"><span class="sr-only">Coach: </span>' + text + '</p><div class="es-btns">' + buttons + '</div></div></div>';
  }

  // ---------- The app's own cards that have data ----------
  function own(sel) {
    var n = document.querySelector(sel); if (!n) return '';
    n = n.cloneNode(true); n.querySelectorAll('[id]').forEach(function (x) { x.removeAttribute('id'); }); n.removeAttribute('id');
    return n.outerHTML;
  }
  var ftpCard = function () { return own('main[data-view="ftp"] [data-metrics] > :not(.es *)'); };
  var zones = function () { var z = view('power-profile').querySelector('#power-zones').closest('[data-panel]').cloneNode(true); z.querySelectorAll('[id]').forEach(function (x) { x.removeAttribute('id'); }); return z.outerHTML; };
  var ZT = function () { return '<div class="section-head"><h2 class="font-title-4-mobile lg:font-title-4">' + L('Your zones', 'As tuas zonas') + '</h2></div>'; };

  var BODY = function () { return L('Body fat', 'Gordura corporal'); }, LEAN = function () { return L('Lean mass', 'Massa magra'); };
  var PAGES = {
    you: {
      A: function () {
        return gridOf(ftpCard() + vo2A(), 2) + A('body', L('No body data yet', 'Ainda sem dados do corpo'), L('Add your weight to see your FTP in w/kg. Body fat and lean mass come from an InBody scan.', 'Adiciona o teu peso para veres o FTP em w/kg. A gordura corporal e a massa magra vêm de um exame InBody.'), btn('scan') + btn('weight', 'secondary'));
      },
      B: function () {
        return gridOf(ftpCard() + vo2B() + B(L('Weight', 'Peso'), 'weight', L('To see your FTP in w/kg.', 'Para veres o teu FTP em w/kg.')) + B(BODY(), 'scan', L('Comes from an InBody scan.', 'Vem de um exame InBody.')) + B(LEAN(), 'scan', L('Comes from an InBody scan.', 'Vem de um exame InBody.')), 3);
      },
      C: function () {
        return note(L('So far I only know your starting FTP, ' + w + '. Connect a device and I’ll find out what kind of rider you are. With your weight and a scan, I’ll know your body too.', 'Por agora só sei o teu FTP inicial, ' + w + '. Liga um dispositivo e descubro que tipo de ciclista és. Com o teu peso e um exame, fico a conhecer também o teu corpo.'),
          btn('device', 'primary', 'md') + btn('weight', 'secondary', 'md') + btn('scan', 'secondary', 'md')) + gridOf(ftpCard(), 3);
      }
    },
    ftp: {
      A: function () { return gridOf(ftpCard() + vo2A(), 2) + A('columns', L('No rides yet', 'Ainda sem treinos'), L('Connect a device to see how much and how often you train.', 'Liga um dispositivo para veres quanto e com que frequência treinas.'), btn('device'), { label: L('Training volume', 'Volume de treino') }); },
      B: function () {
        return gridOf(ftpCard() + vo2B(), 2) + gridOf(B(L('Training volume', 'Volume de treino'), 'device', L('Your time, distance, elevation and training load, week by week.', 'O teu tempo, distância, desnível e carga de treino, semana a semana.')) +
          B(L('Consistency', 'Consistência'), 'device', L('Every ride of the last year, a dot per day.', 'Todos os treinos do último ano, um ponto por dia.')), 2);
      },
      C: function () { return note(L('I don’t have any rides from you yet. Connect a device and I’ll show you how much you train, how often, and how your fitness changes.', 'Ainda não tenho treinos teus. Liga um dispositivo e mostro-te quanto treinas, com que frequência e como a tua forma evolui.'), btn('device', 'primary', 'md')) + gridOf(ftpCard(), 2); }
    },
    'power-profile': {
      A: function () {
        return A('curve', L('No power data yet', 'Ainda sem dados de potência'), L('Your best power for every duration, from 5 seconds to an hour, shows here after your first rides with power.', 'A tua melhor potência para cada duração, de 5 segundos a uma hora, aparece aqui depois dos teus primeiros treinos com potência.'), btn('device'), { label: L('Power curve', 'Curva de potência') }) +
          gridOf(A('', L('No comparison yet', 'Ainda sem comparação'), L('Riders are compared by FTP per kilo, so this needs your weight.', 'Os ciclistas são comparados pelo FTP por quilo, por isso é preciso o teu peso.'), btn('weight', 'secondary'), { label: L('Your level', 'O teu nível') }) +
            A('levels', L('No efforts to compare yet', 'Ainda sem esforços para comparar'), L('Each effort is scored against all riders once you have rides with power.', 'Cada esforço é comparado com o de todos os ciclistas quando tiveres treinos com potência.'), '', { label: L('You vs users', 'Tu vs utilizadores') }), 'level') +
          ZT() + gridOf(zones() + A('heart', L('No heart rate zones yet', 'Ainda sem zonas de frequência cardíaca'), L('They are based on your threshold heart rate. Do a 20-minute test or connect a heart rate monitor.', 'Baseiam-se na tua frequência cardíaca de limiar. Faz um teste de 20 minutos ou liga um sensor de frequência cardíaca.'), btn('hr', 'secondary'), { label: L('Heart rate zones', 'Zonas de frequência cardíaca') }), 2);
      },
      B: function () {
        return gridOf(B(L('Power curve', 'Curva de potência'), 'device', L('Your best power for every duration, from 5 seconds to an hour.', 'A tua melhor potência para cada duração, de 5 segundos a uma hora.')) +
          B(L('You vs users', 'Tu vs utilizadores'), 'device', L('Each effort scored against all riders.', 'Cada esforço comparado com o de todos os ciclistas.')) + B(L('Your level', 'O teu nível'), 'weight', L('Riders are compared by FTP per kilo.', 'Os ciclistas são comparados pelo FTP por quilo.')), 3) +
          ZT() + gridOf(zones() + B(L('Heart rate zones', 'Zonas de frequência cardíaca'), 'hr', L('From a 20-minute test, or from a heart rate monitor.', 'De um teste de 20 minutos ou de um sensor de frequência cardíaca.')), 2, 'es-card-first');
      },
      C: function () {
        return note(L('These zones come from your starting FTP, ' + w + '. Connect a device and, after your first rides with power, I’ll draw your power curve and keep them up to date.', 'Estas zonas vêm do teu FTP inicial, ' + w + '. Liga um dispositivo e, depois dos primeiros treinos com potência, desenho a tua curva e mantenho-as atualizadas.'),
          btn('device', 'primary', 'md') + btn('hr', 'secondary', 'md') + btn('weight', 'secondary', 'md')) + gridOf(zones(), 2);
      }
    },
    'body-composition': {
      A: function () { return A('body', L('No body composition data yet', 'Ainda sem dados de composição corporal'), L('Upload an InBody scan to see your weight, body fat, lean mass and more, and how they change over time.', 'Carrega um exame InBody para veres o teu peso, gordura corporal, massa magra e mais, e como mudam ao longo do tempo.'), btn('scan'), { page: true }); },
      B: function () {
        return gridOf(B(L('InBody scan', 'Exame InBody'), 'scan', L('Weight, body fat, lean mass and seven more values.', 'Peso, gordura corporal, massa magra e mais sete valores.')) + B(L('Weight', 'Peso'), 'weight', L('To see your FTP in w/kg.', 'Para veres o teu FTP em w/kg.')) +
          B(L('Smart scale', 'Balança inteligente'), 'scale', L('Your weight arrives on its own, from a Withings scale.', 'O teu peso chega sozinho, de uma balança Withings.')) + ghosts(3), 3);
      },
      C: function () { return hero(L('Shall we start with a scan?', 'Começamos por um exame?'), L('Send me your InBody scan, a PDF or a photo. I’ll read your weight, body fat and lean mass, and tell you what changes from one scan to the next.', 'Envia-me o teu exame InBody, em PDF ou fotografia. Leio o teu peso, gordura corporal e massa magra, e digo-te o que muda de um exame para o outro.'), btn('scan')); }
    },
    racing: {
      A: function () { return A('race', L('No race results yet', 'Ainda não há resultados'), L('Connect MyWhooshInfo for your MyWhoosh races and ' + T + ' for the outdoor ones. Each result is matched to its ride.', 'Liga o MyWhooshInfo para as provas do MyWhoosh e o ' + T + ' para as outdoor. Cada resultado fica associado ao seu treino.'), btn('whoosh') + btn('timing', 'secondary'), { page: true }); },
      B: function () {
        return gridOf(B(L('Indoor races', 'Provas indoor'), 'whoosh', L('Your MyWhoosh results, each matched to its ride.', 'Os teus resultados no MyWhoosh, cada um associado ao seu treino.')) + B(L('Outdoor races', 'Provas outdoor'), 'timing', L('Granfondos and other races, the past ones too.', 'Granfondos e outras provas, incluindo as antigas.')) + ghosts(4), 3);
      },
      C: function () { return hero(L('Have you raced yet?', 'Já fizeste alguma prova?'), L('Connect MyWhooshInfo for your MyWhoosh races and ' + T + ' for the outdoor ones. I’ll match each result to its ride.', 'Liga o MyWhooshInfo para as provas do MyWhoosh e o ' + T + ' para as outdoor. Eu associo cada resultado ao seu treino.'), btn('whoosh') + btn('timing', 'secondary')); }
    },
    'bike-fit': {
      A: function () { return A('bike', L('No bike fits yet', 'Ainda sem bike fits'), L('Upload the PDF from your bike fit to see your position and every measurement drawn on your bike.', 'Carrega o PDF do teu bike fit para veres a tua posição e todas as medidas desenhadas na tua bicicleta.'), btn('fit'), { page: true }); },
      B: function () { return gridOf(B(L('Your first bike', 'A tua primeira bicicleta'), 'fit', L('The PDF from your fitting. We draw your position and every measurement.', 'O PDF do teu bike fit. Desenhamos a tua posição e todas as medidas.')) + ghosts(5), 3); },
      C: function () { return hero(L('Show me your bike fit', 'Mostra-me o teu bike fit'), L('Send me the PDF from your fitting and I’ll draw your position, with every measurement on your bike.', 'Envia-me o PDF do teu bike fit e desenho a tua posição, com todas as medidas na tua bicicleta.'), btn('fit')); }
    },
    'lab-tests': {
      A: function () { return A('lactate', L('No lab tests yet', 'Ainda não tens testes de laboratório'), L('Upload the report from a lactate, sweat or VO2 max test to see your thresholds, training zones and what to drink on the bike.', 'Carrega o relatório de um teste de lactato, de suor ou de VO2 máx para veres os teus limiares, as zonas de treino e o que beber na bicicleta.'), btn('lab'), { page: true }); },
      B: function () {
        return gridOf(B(L('VO2 max test', 'Teste de VO2 máx'), 'lab', L('Your VO2 max, measured and not estimated.', 'O teu VO2 máx, medido e não estimado.')) + B(L('Lactate test', 'Teste de lactato'), 'lab', L('Your two thresholds and your training zones.', 'Os teus dois limiares e as tuas zonas de treino.')) +
          B(L('Sweat test', 'Teste de suor'), 'lab', L('How much to drink on the bike.', 'Quanto beber na bicicleta.')) + ghosts(3), 3);
      },
      C: function () { return hero(L('Have you done a lab test?', 'Já fizeste um teste de laboratório?'), L('Send me the report from a lactate, sweat or VO2 max test. I’ll read your thresholds, your zones and what to drink on the bike.', 'Envia-me o relatório de um teste de lactato, de suor ou de VO2 máx. Leio os teus limiares, as tuas zonas e o que beber na bicicleta.'), btn('lab')); }
    },
    documents: {
      A: function () { return A('docs', L('No documents yet', 'Ainda sem documentos'), L('Your InBody scans, bike fits and lab tests are kept here after you upload them, so you can download them at any time.', 'Os teus exames InBody, bike fits e testes de laboratório ficam guardados aqui depois de os carregares, para os descarregares quando quiseres.'), btn('doc'), { page: true }); },
      B: function () { return '<div class="es-rows">' + B(L('Your first document', 'O teu primeiro documento'), 'doc', L('An InBody scan, a bike fit or a lab test. It is kept here, ready to download.', 'Um exame InBody, um bike fit ou um teste de laboratório. Fica aqui guardado, pronto a descarregar.')) + ghosts(5, 'es-slot--row') + '</div>'; },
      C: function () { return hero(L('I’ll keep your documents here', 'Guardo aqui os teus documentos'), L('Send me an InBody scan, a bike fit or a lab test. I’ll read it, and you can download it at any time.', 'Envia-me um exame InBody, um bike fit ou um teste de laboratório. Eu leio-o, e podes descarregá-lo quando quiseres.'), btn('doc')); }
    },
    detail: {
      A: function () { return A('line', L('No VO2 max yet', 'Ainda sem VO2 máx'), L('We estimate it from your best 5 min on a ride with power. A lab test measures it.', 'Calculamos uma estimativa com os teus melhores 5 min num treino com potência. Um teste de laboratório dá o valor real.'), btn('device'), { page: true }); },
      B: function () {
        return gridOf(B(L('Estimate', 'Estimativa'), 'device', L('From your best 5 min on a ride with power.', 'Com os teus melhores 5 min num treino com potência.')) + B(L('Lab test', 'Teste de laboratório'), 'vo2', L('Measured in a lab. You can also add the value from your watch.', 'Medido num laboratório. Também podes adicionar o valor do teu relógio.')), 2);
      },
      C: function () { return hero(L('I don’t know your VO2 max yet', 'Ainda não sei o teu VO2 máx'), L('Go all out for 5 min on a ride with power and I’ll work it out. If you had it measured in a lab, add it.', 'Dá tudo durante 5 min num treino com potência e eu faço as contas. Se já o mediste num laboratório, adiciona-o.'), btn('device')); }
    }
  };
  function vo2A() {
    return '<a class="card es-mini" href="#detail/vo2"><span class="font-label text-body-muted">' + L('VO2 max', 'VO2 máx') + '</span><span class="font-text-small text-body-muted">' + L('Estimated from your rides with power, or measured in a lab test.', 'Estimado com os teus treinos com potência, ou medido num teste de laboratório.') +
      '</span><svg class="es-draw" viewBox="0 0 480 40" preserveAspectRatio="none" aria-hidden="true"><path d="M2 34C80 33 110 22 180 22S290 25 350 14S440 6 478 4"/></svg><span class="card-arrow" aria-hidden="true">' + window.CD_ICON('chevron-right') + '</span></a>';
  }
  function vo2B() { return B(L('VO2 max', 'VO2 máx'), 'vo2page', L('Estimated from your rides with power, or measured in a lab test.', 'Estimado com os teus treinos com potência, ou medido num teste de laboratório.'), L('No value yet', 'Ainda sem valor')); }

  // ---------- Each page's box, in the place of what the app has today (options.css hides that) ----------
  Object.keys(PAGES).forEach(function (k) {
    var v = view(k); if (!v) return;
    v.dataset.es = ['you', 'ftp', 'power-profile'].indexOf(k) >= 0 ? 'some' : 'none';
    var box = document.createElement('div'); box.className = 'es'; box.setAttribute('translate', 'no'); v.appendChild(box);
  });
  function draw() {
    var o = root.dataset.option;
    view('detail').classList.toggle('es-on', location.hash === '#detail/vo2');
    Object.keys(PAGES).forEach(function (k) {
      var box = view(k).querySelector(':scope > .es'); box.innerHTML = '';
      if (PAGES[k][o]) box.innerHTML = PAGES[k][o]();
    });
  }
  var later; function soon() { clearTimeout(later); later = setTimeout(draw, 60); }
  window.addEventListener('cd-option', draw);
  window.addEventListener('hashchange', function () { view('detail').classList.toggle('es-on', location.hash === '#detail/vo2'); });
  new MutationObserver(soon).observe(root, { attributes: true, attributeFilter: ['lang'] });
  soon();
})();
