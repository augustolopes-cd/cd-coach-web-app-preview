// Shared behaviour for the Passport pages.
// Cards render from <div class="cards" data-metrics="key,key"></div>.
(function () {
  // Chart metrics: their charts and changes come from the rider's logs (cdMetricLog in profiles.js)
  var METRICS = (window.CD_P && window.CD_P.metrics) || {
    ftp: { label: 'FTP', updated: '3 weeks ago', value: '250 w', secondary: '4.2 w/kg', chart: true },
    vo2: { label: 'Estimated VO2 max', updated: '2 days ago', value: '63', chart: true },
    weight: { label: 'Weight', updated: 'yesterday', value: '60.0 kg', chart: true },
    bodyfat: { label: 'Body fat', updated: '2 weeks ago', value: '6.5%', chart: true },
    lean: { label: 'Lean mass', updated: '2 weeks ago', value: '53.2 kg', chart: true },

    // InBody scan values (stat cards, no chart)
  // Simulated profile of a strong amateur climber, FTP 250 w at 60 kg (demo data)
    inbody: { label: 'InBody score', updated: '2 weeks ago', value: '88' },
    bmi: { label: 'Body mass index', updated: '2 weeks ago', value: '19.6' },
    smm: { label: 'Skeletal muscle mass', updated: '2 weeks ago', value: '30.4 kg' },
    ecw: { label: 'ECW ratio', updated: '2 weeks ago', value: '0.372' },
    tbw: { label: 'Total body water', updated: '2 weeks ago', value: '41.2 L' },
    protein: { label: 'Protein', updated: '2 weeks ago', value: '11.3 kg' },
    minerals: { label: 'Minerals', updated: '2 weeks ago', value: '3.6 kg' }
  };

  function esc(s) {
    return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; });
  }

  // Energy & sleep cards (their detail pages are in detail.js), per demo profile; Jason has no data yet.
  // trend = the points of the card chart: [position 0-1 along the card, value]; they have no log here, so no change
  var RECOVERY_CARDS = {
    augusto: {
      energy: { label: 'Energy', updated: 'today', value: '81', chart: true, trend: [[0, 20], [0.2, 30], [0.4, 18], [0.6, 34], [0.8, 26], [1, 40]] },
      sleep: { label: 'Sleep time', updated: 'today', value: '7h50m', chart: true, trend: [[0, 24], [0.2, 18], [0.4, 30], [0.6, 22], [0.8, 28], [1, 34]] },
      rhr: { label: 'Resting HR', updated: 'today', value: '42 bpm', chart: true, trend: [[0, 36], [0.2, 40], [0.4, 30], [0.6, 34], [0.8, 26], [1, 18]] },
      hrv: { label: 'HRV', updated: 'today', value: '105 ms', chart: true, trend: [[0, 28], [0.2, 34], [0.4, 24], [0.6, 36], [0.8, 32], [1, 30]] }
    },
    lucia: {
      energy: { label: 'Energy', updated: 'today', value: '58', chart: true, trend: [[0, 34], [0.2, 26], [0.4, 32], [0.6, 22], [0.8, 28], [1, 16]] },
      sleep: { label: 'Sleep time', updated: 'today', value: '6h20m', chart: true, trend: [[0, 30], [0.2, 34], [0.4, 26], [0.6, 30], [0.8, 22], [1, 12]] },
      rhr: { label: 'Resting HR', updated: 'today', value: '52 bpm', chart: true, trend: [[0, 18], [0.2, 22], [0.4, 16], [0.6, 24], [0.8, 28], [1, 38]] },
      hrv: { label: 'HRV', updated: 'today', value: '58 ms', chart: true, trend: [[0, 34], [0.2, 30], [0.4, 36], [0.6, 28], [0.8, 24], [1, 16]] }
    },
    'new': {
      energy: { label: 'Energy', empty: { text: 'Worked out from your sleep, resting heart rate and HRV.', cta: 'Connect a device' } },
      sleep: { label: 'Sleep time', empty: { text: 'From a watch or ring that tracks your sleep.', cta: 'Connect a device' } },
      rhr: { label: 'Resting HR', empty: { text: 'From a watch or ring that tracks your heart rate.', cta: 'Connect a device' } },
      hrv: { label: 'HRV', empty: { text: 'From a watch or ring that tracks your heart rate overnight.', cta: 'Connect a device' } }
    }
  }[window.CD_PROFILE || 'augusto'];
  if (RECOVERY_CARDS) Object.keys(RECOVERY_CARDS).forEach(function (k) { METRICS[k] = RECOVERY_CARDS[k]; });


  // Card chart: a 1px line and the last value's dot.
  // <cd-spark data-v="[[t, value, text, date], …]">: t is the position from 0 to 1 along the card; text and date are what
  // the card reads on that entry ("246 w", "15 Oct"). It draws to its real size
  if (!customElements.get('cd-spark')) customElements.define('cd-spark', class extends HTMLElement {
    connectedCallback() {
      var el = this, card = el.closest('[data-card]');
      el.v = JSON.parse(el.dataset.v);
      el.ro = new ResizeObserver(function () { el.draw(); });
      el.ro.observe(el);
      if (!card || !el.v[0][3] || el.v.length < 2 || card.cdSpark) return;
      // With a mouse over the chart, the card reads the nearest entry: its value and its date
      card.cdSpark = true;
      card.addEventListener('pointermove', function (e) {
        var b = el.getBoundingClientRect(), x = (e.clientX - b.left) / b.width;
        if (e.pointerType === 'touch' || e.clientY < b.top - 8 || x < -0.1 || x > 1.1) return el.read(card, -1);
        var near = 0;
        el.v.forEach(function (p, i) { if (Math.abs(p[0] - x) < Math.abs(el.v[near][0] - x)) near = i; });
        el.read(card, near);
      });
      card.addEventListener('pointerleave', function () { el.read(card, -1); });
    }
    disconnectedCallback() { this.ro.disconnect(); }
    draw() {
      var W = this.clientWidth, H = this.clientHeight, v = this.v, svg = '<svg class="spark-draw" viewBox="0 0 ' + W + ' ' + H + '" aria-hidden="true">';
      if (!W) return;
      var vals = v.map(function (p) { return p[1]; }), lo = Math.min.apply(null, vals), span = Math.max.apply(null, vals) - lo || 1, bot = H - 10, top = 6;
      // A single entry (e.g. the FTP from sign-up): a dashed line with the one point at the end
      if (v.length === 1) { this.pts = [[W - 1, H / 2]]; svg += '<path class="spark-none" d="M1 ' + H / 2 + 'H' + (W - 1) + '"/>'; }
      else {
        this.pts = v.map(function (p) { return [1 + p[0] * (W - 2), bot - (p[1] - lo) / span * (bot - top)]; });
        svg += '<path class="chart-line" d="' + window.cdSmoothPath(this.pts) + '"/>'; // the detail page's line too (profiles.js)
      }
      var end = this.pts[this.pts.length - 1];
      this.innerHTML = svg + '</svg><i class="spark-end" style="left:' + end[0] + 'px;top:' + end[1] + 'px"></i>';
    }
    read(card, i) {
      if (i === this.at || (i < 0 && this.at == null)) return;
      var width = card.querySelectorAll('[data-now]')[1].parentNode.offsetWidth + 'px';
      this.at = i < 0 ? null : i;
      [].forEach.call(card.querySelectorAll('[data-read]'), function (n) { n.remove(); });
      card.classList.toggle('is-reading', i >= 0);
      if (i < 0) return;
      var now = card.querySelectorAll('[data-now]'), v = this.v[i], p = this.pts[i];
      now[1].parentNode.style.minWidth = width; // beside the chart (below 1024px) the chart keeps its width
      now[0].insertAdjacentHTML('afterend', figure(v[2], 'data-read'));
      now[1].insertAdjacentHTML('afterend', '<p class="font-caption-default-semibold" data-read>' + v[3] + '</p>');
      this.insertAdjacentHTML('beforeend', '<i class="spark-at" data-read style="left:' + p[0] + 'px"></i><i class="spark-point" data-read style="left:' + p[0] + 'px;top:' + p[1] + 'px"></i>');
    }
  });

  // Phones: a shorter, narrower chart (40px tall, 140px wide at most) beside the value, so the card is shorter too
  var CHART_BOX = 'h-16 w-full max-lg:ml-auto max-lg:h-10 max-lg:min-w-0 max-lg:max-w-[140px] max-lg:flex-1';
  var MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  function chart(m, log) {
    var v = log.length ? log : m.trend;
    if (!v) return '';
    if (log.length) {
      var t = log.map(function (r) { return Date.parse(r[0]); }), a = t[0], b = t[t.length - 1], dec = (/^\d+\.(\d+)/.exec(m.beside || m.value) || ['', ''])[1].length;
      v = log.map(function (r, i) { return [b > a ? (t[i] - a) / (b - a) : 1, r[1], m.value.replace(/^[\d.]+/, r[1].toFixed(dec || (r[1] % 1 ? 1 : 0))), +r[0].slice(8) + ' ' + MON[+r[0].slice(5, 7) - 1]]; });
    }
    return '<cd-spark class="' + CHART_BOX + '" role="img" aria-label="' + esc(m.label) + (v.length === 1 ? ': one entry so far' : ' trend') + '" data-v="' + esc(JSON.stringify(v)).replace(/"/g, '&quot;') + '"></cd-spark>';
  }
  // What the chart shows, in words: the latest value against the first one in it ("+9 w in 90 days"). No green or red:
  // whether less weight is good depends on the rider
  function change(m, log) {
    var p = /^[\d]+\.?(\d*)(.*)$/.exec(m.value);
    if (!p || log.length < 2) return '';
    var a = log[0][1], b = log[log.length - 1][1], v = (b - a).toFixed(Math.max(p[1].length, a % 1 || b % 1 ? 1 : 0));
    return +v === 0 ? 'No change' : (v > 0 ? '+' : '−') + v.replace('-', '') + p[2];
  }
  // The number, with its unit smaller and lighter ("60.0 kg"); "6.5%" and "7h50m" stay whole
  function figure(v, attr) {
    var p = /^([\d.]+) (\S+)$/.exec(v);
    return '<p class="font-title-3-mobile tabular-nums" ' + (attr || 'data-now') + '>' + (p ? '<span>' + p[1] + '</span><span class="ml-1 font-text-default-semibold text-body-subtle" translate="no">' + esc(p[2]) + '</span>' : esc(v)) + '</p>';
  }

  // Each card opens its metric's detail page
  var detailHref = window.__cdDetailHref || function (k) { return 'detail.html?m=' + k; };

  // Metric card, in the app's theme classes (cd-theme.css). Class names stay complete strings so Tailwind finds them.
  var CARD = 'card relative flex flex-col gap-3 p-4 text-inherit transition-transform duration-(--duration-base) ease-enter ' +
    'hover:scale-(--scale-hover) active:scale-(--scale-press) active:duration-(--duration-instant) focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus ' +
    'motion-reduce:transform-none motion-reduce:transition-none';
  var CARD_LABEL = 'max-w-full flex-none truncate font-label text-body-muted';
  var VDIVIDER = 'h-4 w-px flex-none bg-line-strong';
  // VO2 max card (vo2.js): the lab test for 90 days, with the estimate from the rides under it, or else the estimate. The tag
  // says how it compares with people of the same sex and age ("Top 2% · men 40–49"), or that the estimate is old
  function vo2Card(m) {
    if (!window.cdVo2) return m;
    var v = window.cdVo2.state(), last = v.now, c = {};
    if (!last) return { label: 'VO2 max', empty: { text: 'Estimated from your rides with power, or measured in a lab test.', page: true } }; // a value to compare is on its page
    for (var f in m) c[f] = m[f];
    c.chart = true;
    // Counted from the example data's today (23 Nov 2026), or from the real one for a later date: the calendar in Add VO2 max allows it
    var now = new Date(), today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()), day = Date.parse(last[0]), demo = Date.parse('2026-11-23');
    var n = Math.round(((day > demo ? Math.max(today, day) : demo) - day) / 864e5), w = Math.floor(n / 7), mo = Math.floor(n / 30.4);
    c.value = String(last[1]);
    c.updated = n < 1 ? 'today' : n < 2 ? 'yesterday' : n < 7 ? n + ' days ago' : n < 14 ? 'a week ago' : n < 30 ? w + ' weeks ago' : mo < 2 ? 'a month ago' : mo + ' months ago';
    c.rank = window.cdVo2.rank(parseFloat(c.value));
    c.label = v.lead === 'lab' ? 'VO2 max' : 'Estimated VO2 max';
    if (v.lead === 'lab' && v.ride) { c.beside = v.ride[1]; c.note = [v.ride[1], ' estimated']; }
    if (v.stale) { c.secondary = 'No recent all-out effort'; c.rank = null; c.note = ['No change', ' since ' + +last[0].slice(8) + ' ' + MON[+last[0].slice(5, 7) - 1]]; }
    c.old = v.stale || v.lead === 'lab'; // no change in 90 days to show
    return c;
  }
  function card(key, level) { // level: the title's heading level on its page
    var m = METRICS[key];
    if (key === 'vo2' && m) m = vo2Card(m);
    if (!m) return '';
    // Empty card with a page (VO2 max): the card is the link, and the page has the actions
    if (m.empty && m.empty.page) return '<a class="' + CARD + '" data-card href="' + detailHref(key) + '" aria-label="' + esc(m.label) + ': no value yet. View details">' +
      '<div class="flex min-w-0 items-center gap-2 pr-5"><h' + level + ' class="' + CARD_LABEL + '">' + esc(m.label) + '</h' + level + '></div>' +
      '<p class="font-text-small text-body-muted">' + esc(m.empty.text) + '</p><span class="card-arrow" aria-hidden="true">' + CD_ICON('chevron-right') + '</span></a>';
    // Empty card: what is missing and the one action that adds it (no link: there is no detail to open)
    if (m.empty) return '<div class="card relative flex flex-col gap-3 p-4" data-card>' +
      '<div class="flex min-w-0 items-center gap-2 pr-12"><h' + level + ' class="' + CARD_LABEL + '">' + esc(m.label) + '</h' + level + '></div>' +
      '<p class="font-text-small text-body-muted">' + esc(m.empty.text) + '</p>' +
      '<button class="btn btn-lg btn-secondary self-start" type="button"' + (m.empty.open ? ' data-open="' + m.empty.open + '"' : '') + (m.empty.type ? ' data-upload-type="' + m.empty.type + '"' : '') + '>' + esc(m.empty.cta) + '</button></div>';
    var log = m.chart ? window.cdMetricLog(key) : [], diff = m.old ? '' : change(m, log), tag = m.secondary || (m.rank ? m.rank.short : ''), note = m.note || (diff && [diff, ' in 90 days']);
    var value = figure(m.value) + (tag ? '<span class="tag tag-outline min-w-0"><span class="truncate">' + esc(tag) + '</span></span>' : '');
    return '' +
      '<a class="' + CARD + '" data-card href="' + detailHref(key) + '" aria-label="' + esc(m.label) + ': ' + esc(m.value) + (m.secondary ? ', ' + esc(m.secondary) : '') + (m.rank ? ', ' + esc(m.rank.line) : '') + (m.beside ? '. Estimated from your rides: ' + m.beside : diff ? '. ' + diff + ' in 90 days' : '') + '. View details">' +
        // One line: a date that doesn't fit whole wraps to a second line, which isn't shown. It is never cut
        '<div class="flex h-5 min-w-0 flex-wrap items-center gap-x-2 gap-y-5 overflow-hidden pr-5">' +
          '<h' + level + ' class="' + CARD_LABEL + '">' + esc(m.label) + '</h' + level + '>' +
          '<span class="flex h-5 flex-none items-center gap-2"><span class="' + VDIVIDER + '"></span>' +
          '<span class="font-caption-default-semibold whitespace-nowrap">' + esc(m.updated) + '</span></span>' +
        '</div>' +
        '<div class="flex flex-row items-start gap-2 lg:flex-col lg:items-stretch lg:gap-4">' +
          '<div class="flex flex-none flex-col gap-1"><div class="flex items-center gap-2 whitespace-nowrap">' + value + '</div>' +
            (note ? '<p class="font-caption-default text-body-muted" data-now><b class="font-semibold text-body">' + note[0] + '</b>' + note[1] + '</p>' : '') + '</div>' +
          (m.chart ? chart(m, log) : '') +
        '</div>' +
        '<span class="card-arrow" aria-hidden="true">' + CD_ICON('chevron-right') + '</span>' +
      '</a>';
  }

  function renderCards() {
    document.querySelectorAll('[data-metrics]').forEach(function (el) {
      el.innerHTML = el.dataset.metrics.split(',').map(function (k) { return card(k.trim(), el.dataset.level || 2); }).join('');
    });
  }
  renderCards();
  window.cdRenderCards = renderCards; // a VO2 max added on its page (detail.js) changes the card
  window.cdMetricCard = function (key) { return card(key, 3); }; // Coach answers embed the same metric cards

  // Tabs over a line (.line-tabs in a .card-head or a .section-head): the piece of the line under the chosen one runs to the next
  document.querySelectorAll('.line-tabs').forEach(function (set) {
    var mark = document.createElement('i'), put = function () {
      var on = set.querySelector('[aria-pressed="true"]'), pad = on ? parseFloat(getComputedStyle(on).paddingLeft) : 0;
      if (!on || !on.offsetWidth) return;
      mark.style.left = on.offsetLeft + pad + 'px'; mark.style.width = on.offsetWidth - 2 * pad + 'px';
      if (!mark.className) requestAnimationFrame(function () { mark.className = 'is-ready'; }); // the first time it is just there
    };
    mark.setAttribute('aria-hidden', 'true'); set.append(mark);
    var ro = new ResizeObserver(put); ro.observe(set); ro.observe(set.closest('.card-head, .section-head') || set); // the tabs move with the card's width, and
    set.querySelectorAll('.line-tab').forEach(function (b) { ro.observe(b); }); // the words change with the language
    new MutationObserver(put).observe(set, { subtree: true, attributes: true, attributeFilter: ['aria-pressed'] });
  });

  // Passport sidebar (desktop): an icon before each name, so a section is found by its shape. Phones keep the names alone.
  var SIDE_ICONS = { you: 'person', 'power-profile': 'bolt', ftp: 'trend', 'body-composition': 'scale', racing: 'trophy', energy: 'sleep', 'bike-fit': 'bike', 'lab-tests': 'flask', documents: 'document' };
  document.querySelectorAll('[data-sidebar] li > .tab').forEach(function (a) {
    var icon = SIDE_ICONS[(a.getAttribute('href') || '').replace(/^#|\.html.*$/g, '')];
    if (icon) a.insertAdjacentHTML('afterbegin', CD_ICON(icon, 'side-tab-icon'));
  });
  // …and the same one before the page's title, where the sidebar shows them too (from 1100px, prototype.css)
  document.querySelectorAll('h1[data-title-icon]').forEach(function (h) {
    h.insertAdjacentHTML('afterbegin', CD_ICON(SIDE_ICONS[h.dataset.titleIcon], 'title-icon'));
  });

  // "Bike fit" becomes "Bike fits" once there is more than one fit.
  // The Bike fit page counts its own cards; other pages use BIKE_FITS.
  var BIKE_FITS = window.CD_P && window.CD_P.fitCards ? window.CD_P.fitCards.length : 6;
  var fitCount = document.querySelectorAll('.bf-list-cards [data-card]').length || BIKE_FITS;
  if (fitCount > 1) {
    document.querySelectorAll('[data-sidebar] a[href="bike-fit.html"], [data-sidebar] a[href="#bike-fit"], [data-bf-title]').forEach(function (el) {
      el.childNodes.forEach(function (n) { if (n.nodeType === 3) n.nodeValue = n.nodeValue.replace(/Bike fit\b(?!s)/, 'Bike fits'); });
    });
    document.title = document.title.replace(/Bike fit -/, 'Bike fits -');
  }

  // A sidebar's list (and the chats' drawer) scrolls under soft edges (.scroll-edge): each one shows only while there is
  // more on its side
  document.querySelectorAll('.scroll-edge').forEach(function (box) {
    var area = box.querySelector('.scroll-edge-area');
    var sync = function () {
      box.classList.toggle('has-above', area.scrollTop > 12); // there is room at each end (16px, 24px): up to here nothing is hidden
      box.classList.toggle('has-below', area.scrollHeight - area.clientHeight - area.scrollTop > 12);
    };
    area.addEventListener('scroll', sync, { passive: true });
    if (window.ResizeObserver) { var ro = new ResizeObserver(sync); ro.observe(area); [].forEach.call(area.children, function (c) { ro.observe(c); }); }
    sync();
  });
  // Coach's message (.arch-why in its box, [data-coach-note]): three lines at most, as in the Concept. A longer one gets an
  // arrow, and a click on the card opens it: it grows over what is under it and nothing on the page moves. Another click,
  // a click outside it or Esc closes it. detail.js calls it for the message of each metric
  window.cdCoachNote = function (box) {
    box.style.height = '';
    var card = box.querySelector('.arch-why'), words = card && card.querySelector('p'), btn = null, width = 0, three = 0;
    if (!words) return;
    var isOpen = function () { return card.classList.contains('is-open'); };
    var fit = function () { // is it longer than three lines? Not while it is open, nor on a page that is hidden
      if (card.classList.contains('is-full') || !words.offsetWidth) return;
      width = card.offsetWidth;
      card.classList.remove('is-cut');
      var cut = words.scrollHeight > words.clientHeight + 2;
      card.classList.toggle('is-cut', cut);
      if (cut && !btn) {
        btn = document.createElement('button');
        btn.type = 'button'; btn.className = 'card-arrow arch-more';
        btn.setAttribute('aria-expanded', 'false'); btn.setAttribute('aria-label', 'Read Coach’s whole message');
        btn.innerHTML = CD_ICON('chevron-down');
        card.appendChild(btn);
      } else if (!cut && btn) { btn.remove(); btn = null; }
    };
    var rest = function () { card.classList.remove('is-open', 'is-full'); words.style.height = box.style.height = ''; };
    var open = function () {
      three = words.offsetHeight;
      box.style.height = box.offsetHeight + 'px';
      words.style.height = three + 'px';
      card.classList.add('is-full');
      var whole = words.scrollHeight; // measured without the "…", and it makes the height start from three lines
      card.classList.add('is-open'); words.style.height = whole + 'px';
      btn.setAttribute('aria-expanded', 'true');
      document.addEventListener('pointerdown', away); document.addEventListener('keydown', esc);
    };
    var close = function (now) {
      document.removeEventListener('pointerdown', away); document.removeEventListener('keydown', esc);
      if (btn) btn.setAttribute('aria-expanded', 'false');
      if (now) { rest(); fit(); return; }
      card.classList.remove('is-open'); words.style.height = three + 'px';
      Promise.all(words.getAnimations().map(function (a) { return a.finished; })).then(function () { if (!isOpen()) { rest(); fit(); } }, function () {}); // the "…" comes back once it is closed
    };
    var away = function (e) { if (!card.contains(e.target)) close(!card.isConnected); };
    var esc = function (e) { if (e.key === 'Escape') close(); };
    card.addEventListener('click', function () {
      var s = window.getSelection();
      if (!btn || (!s.isCollapsed && card.contains(s.anchorNode))) return; // words being selected are not a click
      if (isOpen()) close(); else open();
    });
    var changed = function () { if (card.classList.contains('is-full')) close(true); else fit(); }; // another language, another width
    if (window.ResizeObserver) new ResizeObserver(function () { if (card.offsetWidth !== width) changed(); }).observe(card);
    new MutationObserver(changed).observe(words, { childList: true, characterData: true, subtree: true });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(fit);
    fit();
  };
  document.querySelectorAll('[data-coach-note]').forEach(window.cdCoachNote);

  // Mobile: bring the current Passport tab into view in the scrolling tab bar
  var bar = document.querySelector('[data-sidebar]');
  var current = bar && bar.querySelector('[aria-current="page"]');
  if (bar && current && bar.scrollWidth > bar.clientWidth) {
  //#pages
    var target = Math.max(0, current.offsetLeft - bar.offsetLeft - (bar.clientWidth - current.offsetWidth) / 2), from = null;
    try { from = sessionStorage.getItem('cd-tabs-x'); sessionStorage.removeItem('cd-tabs-x'); } catch (e) {}
    var still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (from !== null && !still) {
      // Coming from another tab: start where the bar was and glide to the new tab
      bar.scrollLeft = +from;
      requestAnimationFrame(function () { bar.scrollTo({ left: target, behavior: 'smooth' }); });
    } else bar.scrollLeft = target;
  }
  // Remember the bar position when a tab is tapped, so the next page can animate from it
  if (bar) bar.addEventListener('click', function (e) {
    if (e.target.closest('a[href$=".html"], a[href*=".html?"]')) { try { sessionStorage.setItem('cd-tabs-x', String(bar.scrollLeft)); } catch (err) {} }
  });
  //#artifact
  //|   bar.scrollLeft = Math.max(0, current.offsetLeft - bar.offsetLeft - (bar.clientWidth - current.offsetWidth) / 2);
  //| }
  //#end

  // Footer on phones (hidden for now: prototype.css > No footer): Quick links accordion
  var ql = document.querySelector('.quick-links');
  if (ql) {
    ql.addEventListener('click', function () {
      var open = ql.getAttribute('aria-expanded') !== 'true';
      ql.setAttribute('aria-expanded', String(open));
      document.getElementById('footer-cols').classList.toggle('open', open);
    });
  }

  // Inside the Device preview frame (Admin tools) the page has no Admin tools of its own: the preview's controls it from outside
  if (window.name === 'cd-device') {
    document.documentElement.dataset.framed = '';
    // Device preview: the mouse pointer becomes a touch circle, as in the iOS Simulator (it follows into open sheets)
    var touchDot = document.createElement('div');
    touchDot.className = 'touch-dot';
    touchDot.hidden = true;
    document.addEventListener('pointermove', function (e) {
      var dialogs = document.querySelectorAll('dialog[open]'), host = dialogs.length ? dialogs[dialogs.length - 1] : document.body;
      if (touchDot.parentNode !== host) host.appendChild(touchDot);
      touchDot.style.translate = (e.clientX - 20) + 'px ' + (e.clientY - 20) + 'px';
      touchDot.hidden = false;
    });
    document.addEventListener('pointerdown', function () { touchDot.classList.add('is-down'); });
    document.addEventListener('pointerup', function () { touchDot.classList.remove('is-down'); });
    document.documentElement.addEventListener('mouseleave', function () { touchDot.hidden = true; });
    // Touch scrolling with the mouse: press and drag to scroll (the page, a sheet, or a sideways row such as the tabs),
    // with momentum on release; a drag never ends in a click. Charts and other gestures keep their own sideways drags.
    var drag = null, flingId = 0;
    var scrollerFor = function (el, axis) {
      for (; el && el !== document.body && el !== document.documentElement; el = el.parentElement) {
        var cs = getComputedStyle(el), o = axis === 'y' ? cs.overflowY : cs.overflowX;
        if ((o === 'auto' || o === 'scroll') && (axis === 'y' ? el.scrollHeight > el.clientHeight : el.scrollWidth > el.clientWidth)) return el;
      }
      return axis === 'y' ? document.scrollingElement : null;
    };
    document.addEventListener('pointerdown', function (e) {
      if (e.pointerType !== 'mouse' || e.button > 0) return;
      cancelAnimationFrame(flingId);
      drag = { x: e.clientX, y: e.clientY, lx: e.clientX, ly: e.clientY, t: performance.now(), v: 0, axis: '', el: null, target: e.target, moved: false };
    });
    document.addEventListener('pointermove', function (e) {
      if (!drag) return;
      var dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      if (!drag.axis && (Math.abs(dx) > 6 || Math.abs(dy) > 6)) {
        drag.axis = Math.abs(dy) >= Math.abs(dx) ? 'y' : 'x';
        drag.el = scrollerFor(drag.target, drag.axis);
        drag.moved = true;
      }
      if (!drag.el) return;
      var now = performance.now(), d = drag.axis === 'y' ? e.clientY - drag.ly : e.clientX - drag.lx;
      if (drag.axis === 'y') drag.el.scrollTop -= d; else drag.el.scrollLeft -= d;
      drag.v = d / Math.max(1, now - drag.t);
      drag.lx = e.clientX; drag.ly = e.clientY; drag.t = now;
    });
    document.addEventListener('pointerup', function () {
      if (!drag) return;
      var s = drag; drag = null;
      if (s.moved) { // the click that follows a drag is swallowed, as a scroll on a phone never taps
        var swallow = function (ev) { ev.stopPropagation(); ev.preventDefault(); document.removeEventListener('click', swallow, true); };
        document.addEventListener('click', swallow, true);
        setTimeout(function () { document.removeEventListener('click', swallow, true); }, 300); // no click came: forget it
      }
      if (!s.el || performance.now() - s.t > 80) return;
      var v = s.v * 16; // px per frame
      (function fling() {
        if (Math.abs(v) < 0.5) return;
        if (s.axis === 'y') s.el.scrollTop -= v; else s.el.scrollLeft -= v;
        v *= 0.95;
        flingId = requestAnimationFrame(fling);
      })();
    });
    document.addEventListener('dragstart', function (e) { e.preventDefault(); }); // no native image drag: the drag scrolls
    // The frame's copy has a <base> pointing at the real page (for images); keep #route links on this copy
    document.addEventListener('click', function (e) {
      var a = e.target.closest && e.target.closest('a[href^="#"]'), h = a && a.getAttribute('href');
      if (!h || h === '#' || e.defaultPrevented) return;
      e.preventDefault();
      location.hash = h;
    });
  }
  // Sections of the app: Overview, Calendar, Passport, Events, Coach. Calendar is an empty page
  // for now. Desktop: the tabs in the top menu. Phones and tablets: a tab bar at the bottom (Design System > Tab bar), with
  // the account in the header avatar. The single-page artifact moves aria-current itself (router).
  var SECTIONS = [
    //#pages
    { key: 'overview', label: 'Overview', href: 'index.html' }, { key: 'calendar', label: 'Calendar', href: 'calendar.html' },
    //#artifact
    //| { key: 'overview', label: 'Overview', href: window.__cdRouter ? '#overview' : 'index.html' }, { key: 'calendar', label: 'Calendar', href: window.__cdRouter ? '#calendar' : '' },
    //#end
    { key: 'passport', label: 'Passport', href: window.__cdRouter ? '#you' : 'you.html' },
    { key: 'events', label: 'Events', href: window.__cdRouter ? '#events' : 'events.html' },
    { key: 'coach', label: 'Coach', href: window.__cdRouter ? '#coach' : 'coach.html' }
  ];
  var SECTION = document.documentElement.dataset.area === 'profile' ? '' : document.documentElement.dataset.app === 'coach' || (window.__cdRouter && location.hash.indexOf('#coach') === 0) ? 'coach'
    : document.documentElement.dataset.app === 'overview' || (window.__cdRouter && (!location.hash || location.hash.indexOf('#overview') === 0)) ? 'overview'
    : document.documentElement.dataset.app === 'events' || (window.__cdRouter && location.hash.indexOf('#events') === 0) ? 'events'
    //#pages
    : document.documentElement.dataset.app === 'calendar' ? 'calendar' : 'passport';
    //#artifact
    //| : window.__cdRouter && location.hash.indexOf('#calendar') === 0 ? 'calendar' : 'passport';
    //#end
  var tabBar = document.createElement('nav');
  tabBar.className = 'tab-bar';
  tabBar.setAttribute('aria-label', 'Sections');
  tabBar.innerHTML = SECTIONS.map(function (s) {
    return '<a class="tab-bar-item" href="' + (s.href || '#') + '"' + (s.key === SECTION ? ' aria-current="page"' : '') + '>' + (s.key === 'coach' ? '<span class="nav-coach">' + CD_ICON(s.key) + '</span>' : CD_ICON(s.key)) + '<span>' + s.label + '</span></a>';
  }).join('');
  document.body.appendChild(tabBar);
  // How many chats Coach opened that the rider has not read (profiles.js, cdNewChats), on Coach in the top menu, in the
  // tab bar and in the side navigation
  function showNewChats() {
    var n = window.cdNewChats ? cdNewChats.count() : 0;
    //#pages
    document.querySelectorAll('body > .tab-bar .nav-coach, .side-nav .nav-coach, .menu-tabs a[href="coach.html"]').forEach(function (el) {
    //#artifact
    //| document.querySelectorAll('body > .tab-bar .nav-coach, .side-nav .nav-coach, .menu-tabs a[href="#coach"]').forEach(function (el) {
    //#end
      var a = el.closest('a'), c = el.querySelector('.nav-count');
      if (n && !c) { c = document.createElement('span'); c.className = 'nav-count'; c.setAttribute('aria-hidden', 'true'); el.appendChild(c); }
      if (c && !n) c.remove();
      if (c && n) c.textContent = n > 9 ? '9+' : n;
      a.setAttribute('aria-label', 'Coach' + (n ? ', ' + n + ' new chat' + (n === 1 ? '' : 's') : ''));
    });
  }
  document.addEventListener('cd-new-chats', showNewChats);
  showNewChats();
  // Sections without pages: the tab does nothing (top menu and tab bar)
  document.querySelectorAll('.menu-tabs a[href="#"], .tab-bar a[href="#"]').forEach(function (a) {
    a.addEventListener('click', function (e) { e.preventDefault(); });
  });
  // Phones and tablets: the header shows the avatar, which opens the account sheet (menus below)
  var headerAccount = document.querySelector('.menu .account');
  if (headerAccount) {
    var accountMobile = document.createElement('button');
    accountMobile.type = 'button';
    accountMobile.className = 'account-mobile';
    accountMobile.setAttribute('aria-label', 'Account');
    accountMobile.setAttribute('aria-haspopup', 'dialog');
    accountMobile.appendChild(headerAccount.querySelector('.cd-avatar').cloneNode(true));
    headerAccount.after(accountMobile);
  }

  // Profile: a select in the hidden footer, that Admin tools changes (demo profiles from profiles.js), remembered per browser; the page reloads with the new data
  var pSelect = document.getElementById('profile-select');
  if (pSelect) {
    pSelect.value = window.CD_PROFILE || 'augusto';
    pSelect.addEventListener('change', function () {
      try { localStorage.setItem('cd-profile', pSelect.value); } catch (e) {}
      location.reload();
    });
  }

  // Profile photo: menu on the editable avatar. Saved per browser and mirrored in the header.
  var AV_KEY = 'cd-avatar' + (window.CD_PROFILE && window.CD_PROFILE !== 'augusto' ? '-' + window.CD_PROFILE : '');
  function applyAvatar(v) {
    var none = v === 'none', custom = !!v && v.indexOf('data:image/') === 0;
    document.querySelectorAll('img[data-avatar]').forEach(function (img) {
      if (!img.dataset.src0) img.dataset.src0 = img.getAttribute('src');
      var ini = img.parentNode.querySelector('.js-initials');
      if (!ini) {
        ini = document.createElement('span');
        // Header and Profile: the wrapper is the avatar, so the initial is just the letter. Avatar frames: a 64px avatar fills the photo.
        ini.className = img.dataset.avatar === 'photo' ? 'js-initials cd-avatar cd-avatar--64' : 'js-initials';
        ini.textContent = ((window.CD_P && window.CD_P.name) || 'Augusto').charAt(0);
        ini.setAttribute('aria-hidden', 'true');
        img.insertAdjacentElement('afterend', ini);
      }
      img.hidden = none;
      ini.hidden = !none;
      img.src = custom ? v : img.dataset.src0;
      img.classList.toggle('is-custom', custom);
    });
    document.querySelectorAll('[data-avatar-action="delete"]').forEach(function (del) { del.hidden = none; });
  }
  function setAvatar(v) {
    try { localStorage.setItem(AV_KEY, v); } catch (e) {}
    applyAvatar(v);
  }
  var savedAvatar = null;
  try { savedAvatar = localStorage.getItem(AV_KEY); } catch (e) {}
  if (savedAvatar) applyAvatar(savedAvatar);
  else if (window.CD_P && !window.CD_P.photo) applyAvatar('none'); // no photo yet: the initial

  // Avatar border (Figma: Avatar Frame · Simple, Style = Squircle | Zones | Podium). Saved per profile; each profile has its own default.
  // Podium is earned: locked until the rider wins a race (profiles list what they have unlocked in CD_P.unlocked).
  var BORDERS = [['squircle', 'Squircle'], ['zones', 'Zones'], ['podium', 'Podium']];
  var LOCKS = { podium: 'Win a race to unlock this border' }, LOCKS_SHORT = { podium: 'Win a race to unlock' };
  var UNLOCKED = (window.CD_P && window.CD_P.unlocked) || [];
  var isLocked = function (b) { return !!LOCKS[b] && UNLOCKED.indexOf(b) < 0; };
  var BD_KEY = AV_KEY.replace('cd-avatar', 'cd-border');

  // ---------- Dropdown second level (Design System > Dropdown) ----------
  // Lines the submenu's first option up with the item that opened it (the panel has 8px padding), opens it on the
  // preferred side when there is room, otherwise on the other side, and keeps it inside the window vertically.
  window.cdPlaceSub = function (sub, item, prefer) {
    var GAP = 8, panel = sub.parentElement.getBoundingClientRect(), vw = document.documentElement.clientWidth;
    sub.style.top = (item.offsetTop - 8) + 'px';
    var w = sub.offsetWidth || 172;
    var roomRight = vw - (panel.right - 8) - GAP, roomLeft = panel.left + 8 - GAP;
    var right = prefer === 'right' ? (roomRight >= w || roomRight >= roomLeft) : !(roomLeft >= w || roomLeft >= roomRight);
    sub.classList.toggle('am-sub--right', right);
    sub.style.left = sub.style.right = '';
    // Neither side has room (narrow phones): keep it inside the window, over more of the first level
    // (the first level may still be scaling in, so take its unscaled left edge)
    var pe = sub.parentElement, ox = parseFloat(getComputedStyle(pe).transformOrigin) || 0;
    var pLeft = panel.left - ox * (1 - panel.width / (pe.offsetWidth || panel.width));
    var subLeft = right ? pLeft + pe.offsetWidth - GAP : pLeft + GAP - w;
    if (subLeft < GAP) { sub.style.right = 'auto'; sub.style.left = (GAP - pLeft) + 'px'; }
    else if (subLeft + w > vw - GAP) { sub.style.right = 'auto'; sub.style.left = (vw - GAP - w - pLeft) + 'px'; }
    var r = sub.getBoundingClientRect(), over = r.bottom - (window.innerHeight - GAP);
    if (over > 0) sub.style.top = Math.max(GAP - panel.top, item.offsetTop - 8 - over) + 'px';
    // Play the opening animation every time, also when it switches from one item to another while already open
    sub.style.animation = 'none'; void sub.offsetWidth; sub.style.animation = '';
    return right ? 'right' : 'left';
  };
  // Hover between items switches right away, unless the pointer is heading into the open second level: then it waits
  // a moment, so a diagonal move across another item on the way does not close it
  window.cdHeadingInto = function (sub, e, lastX) {
    if (!sub || sub.hidden) return false;
    return sub.classList.contains('am-sub--right') ? e.clientX > lastX : e.clientX < lastX;
  };
  var BD_CHEV = CD_ICON('chevron-right', 'am-chev text-body-subtle');
  var BD_CHECK = CD_ICON('check', 'am-check dropdown-check');
  // Zones ring: seven arcs in the zone colours (Z1 gray at 12 o'clock, clockwise), r 66.5 and 7 wide in a 140 box, 4° apart
  var ZONES = [1, 2, 3, 4, 5, 6, 7].map(function (n) { return 'var(--color-ring-zone-' + n + ')'; });
  var ZONES_RING = '<svg class="ring-zones" viewBox="0 0 140 140" aria-hidden="true">' + ZONES.map(function (c, i) {
    var r = 66.5, a0 = (i * 360 / 7 + 2) * Math.PI / 180, a1 = ((i + 1) * 360 / 7 - 2) * Math.PI / 180;
    var p = function (a) { return (70 + r * Math.sin(a)).toFixed(2) + ' ' + (70 - r * Math.cos(a)).toFixed(2); };
    return '<path d="M' + p(a0) + 'A' + r + ' ' + r + ' 0 0 1 ' + p(a1) + '" stroke="' + c + '"/>';
  }).join('') + '</svg>';
  // Podium wreath, in the Figma frame's units (110.345 box, photo 64 at 23.17): 9 gold leaves a side on r 39.17,
  // 15° apart from 48° to 168° off 12 o'clock, each tilted 118° past its angle; a star at 6 o'clock cut out of the background
  var podiumN = 0;
  var podiumRing = function () {
    var id = 'pdm' + (++podiumN), c = 55.17, r = 39.17, leaves = '';
    for (var i = 0; i < 9; i++) {
      [-1, 1].forEach(function (side) {
        var t = (48 + i * 15) * side, a = t * Math.PI / 180;
        var x = (c + r * Math.sin(a)).toFixed(2), y = (c - r * Math.cos(a)).toFixed(2);
        leaves += '<ellipse cx="' + x + '" cy="' + y + '" rx="2.483" ry="5.517" transform="rotate(' + (side < 0 ? 118 - (48 + i * 15) : (48 + i * 15) - 118) + ' ' + x + ' ' + y + ')" fill="url(#' + id + 'g)"/>';
      });
    }
    return '<svg class="ring-podium" viewBox="0 0 110.345 110.345" aria-hidden="true"><defs>' +
      '<linearGradient id="' + id + 'g" x1="0" y1="0" x2="0" y2="1"><stop style="stop-color: var(--color-podium-gold-from)"/><stop offset="1" style="stop-color: var(--color-podium-gold-to)"/></linearGradient>' +
      '<filter id="' + id + 's" x="-50%" y="-50%" width="200%" height="200%"><feDropShadow dx="0" dy="1.1" stdDeviation="1.1" style="flood-color: var(--color-podium-shadow)" flood-opacity=".28"/></filter></defs>' +
      leaves + '<path class="podium-star" filter="url(#' + id + 's)" transform="translate(48.086 89.875)" d="M6.32575 2.99253C6.60845 2.31284 7.5713 2.31284 7.854 2.99253L8.20915 3.8464C8.32833 4.13294 8.5978 4.32872 8.90714 4.35352L9.82897 4.42742C10.5628 4.48625 10.8603 5.40198 10.3012 5.88088L9.59889 6.48251C9.3632 6.6844 9.26028 7.00118 9.33228 7.30305L9.54686 8.20259C9.71766 8.91864 8.93869 9.48459 8.31047 9.10088L7.52126 8.61883C7.25642 8.45707 6.92333 8.45707 6.65849 8.61883L5.86928 9.10088C5.24106 9.48459 4.46209 8.91864 4.6329 8.20259L4.84747 7.30305C4.91948 7.00118 4.81655 6.6844 4.58086 6.48251L3.87853 5.88088C3.31946 5.40198 3.617 4.48625 4.35078 4.42742L5.27261 4.35352C5.58195 4.32872 5.85142 4.13294 5.9706 3.8464L6.32575 2.99253Z"/></svg>';
  };
  var border = (window.CD_P && window.CD_P.border) || 'squircle';
  try { border = localStorage.getItem(BD_KEY) || border; } catch (e) {}
  if (isLocked(border)) border = 'squircle';
  // Avatar borders are a feature switch in Admin tools, off by default. While off, every avatar shows the Squircle
  // and the avatar menu and sheet have no "Change border" (CSS on data-avatar-borders); the saved choice is kept.
  try { document.documentElement.dataset.avatarBorders = localStorage.getItem('cd-avatar-borders') === 'on' ? 'on' : 'off'; } catch (e) { document.documentElement.dataset.avatarBorders = 'off'; }
  // Notifications (Admin tools, off by default): the bell in the header and its list
  try { document.documentElement.dataset.notifications = localStorage.getItem('cd-notifications') === 'on' ? 'on' : 'off'; } catch (e) { document.documentElement.dataset.notifications = 'off'; }
  try { document.documentElement.dataset.chatGroups = localStorage.getItem('cd-chat-groups-on') === 'on' ? 'on' : 'off'; } catch (e) { document.documentElement.dataset.chatGroups = 'off'; } // Admin tools > Chat groups
  try { if (localStorage.getItem('cd-chat-font') === 'serif') document.documentElement.dataset.chatFont = 'serif'; } catch (e) {} // Admin tools > Serif chat text
  function applyBorder() {
    var shown = document.documentElement.dataset.avatarBorders === 'on' ? border : 'squircle';
    document.querySelectorAll('.avatar').forEach(function (av) {
      var ring = av.querySelector('.avatar-ring');
      if (ring && !ring.firstChild) ring.innerHTML = ZONES_RING + podiumRing();
      if (!av.classList.contains('avatar--preview')) av.dataset.border = shown;
    });
    document.querySelectorAll('[data-border-opt]').forEach(function (o) { o.setAttribute('aria-checked', String(o.dataset.borderOpt === border)); });
  }
  window.cdApplyBorder = applyBorder;
  function setBorder(b) {
    if (isLocked(b)) return;
    border = b;
    try { localStorage.setItem(BD_KEY, b); } catch (e) {}
    applyBorder();
  }
  var lockAttrs = function (b) {
    return isLocked(b) ? ' aria-disabled="true" data-tip="' + LOCKS[b] + '"' : '';
  };
  var borderOpt = function (b) {
    return '<button class="dropdown-item am-opt" type="button" role="menuitemradio" data-border-opt="' + b[0] + '" aria-checked="false"' + lockAttrs(b[0]) + '>' + BD_CHECK + '<span>' + b[1] + '</span></button>';
  };
  var borderTile = function (b) {
    return '<button class="border-tile" type="button" role="radio" data-border-opt="' + b[0] + '" aria-checked="false"' + lockAttrs(b[0]) + '>' +
      '<span class="avatar avatar--preview" data-border="' + b[0] + '"><span class="avatar-photo"></span><span class="avatar-ring"></span></span>' +
      '<span>' + b[1] + '</span>' + (isLocked(b[0]) ? '<span class="border-tile-lock">' + LOCKS_SHORT[b[0]] + '</span>' : '') + '</button>';
  };

  // Every editable avatar gets the same menu (desktop) or the shared bottom sheet (phones and tablets)
  var avReduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  var avSheet = document.getElementById('avatar-sheet'), avMobile = window.matchMedia('(max-width: 1023px)');
  var avSheetFor = null; // the avatar whose button opened the sheet
  var pickPhoto = function (av) {
    var f = av && av.querySelector('.avatar-file');
    if (f) { f.value = ''; f.click(); }
  };
  var readPhoto = function (avFile) {
    var f = avFile.files && avFile.files[0];
    if (!f || !/^image\//.test(f.type)) return;
    // Crop to a 256px square so it fits in browser storage
    var url = URL.createObjectURL(f), im = new Image();
    im.onload = function () {
      var s = 256, c = document.createElement('canvas');
      c.width = c.height = s;
      var k = Math.max(s / im.width, s / im.height), w = im.width * k, h = im.height * k;
      c.getContext('2d').drawImage(im, (s - w) / 2, (s - h) / 2, w, h);
      URL.revokeObjectURL(url);
      setAvatar(c.toDataURL('image/jpeg', 0.85));
    };
    im.onerror = function () { URL.revokeObjectURL(url); };
    im.src = url;
  };
  // In Profile the photo's actions are buttons beside it, with no menu
  document.querySelectorAll('[data-avatar-buttons]').forEach(function (box) {
    var file = box.querySelector('.avatar-file');
    box.addEventListener('click', function (e) {
      var b = e.target.closest('[data-avatar-action]');
      if (!b) return;
      if (b.dataset.avatarAction === 'change') { pickPhoto(box); return; }
      setAvatar('none');
      box.querySelector('[data-avatar-action="change"]').focus(); // Delete is gone with the photo
    });
    file.addEventListener('change', function () { readPhoto(file); });
  });
  document.querySelectorAll('.avatar--edit').forEach(function (av) {
    var avBtn = av.querySelector('.avatar-btn'), avMenu = av.querySelector('.avatar-menu');
    var avFile = av.querySelector('.avatar-file');
    if (!avBtn || !avMenu) return;
    avMenu.querySelector('[data-avatar-action="delete"]').insertAdjacentHTML('beforebegin',
      '<button class="dropdown-item am-item" type="button" role="menuitem" aria-haspopup="menu" aria-expanded="false" data-avatar-action="border"><span>Change border</span>' + BD_CHEV + '</button>' +
      '<span class="dropdown-divider" role="separator"></span>');
    avMenu.insertAdjacentHTML('beforeend', '<div class="am-sub dropdown" role="menu" aria-label="Avatar border" hidden>' + BORDERS.map(borderOpt).join('') + '</div>');
    var bdBtn = avMenu.querySelector('[data-avatar-action="border"]'), bdSub = avMenu.querySelector('.am-sub'), bdTimer = 0;
    var setSub = function (open, focus) {
      clearTimeout(bdTimer);
      if (open && !bdSub.hidden) { if (focus) bdSub.querySelector('[aria-checked="true"]').focus(); return; } // already open: no replay
      bdSub.hidden = !open;
      bdBtn.setAttribute('aria-expanded', String(open));
      if (!open) return;
      window.cdPlaceSub(bdSub, bdBtn, 'right'); // first option on the item's line; to the right unless there is no room
      if (focus) bdSub.querySelector('[aria-checked="true"]').focus();
    };
    // Hover opens the submenu; another item closes it right away, unless the pointer is on its way into the submenu
    var avLastX = 0;
    avMenu.addEventListener('mousemove', function (e) { avLastX = e.clientX; });
    avMenu.addEventListener('mouseover', function (e) {
      if (!window.matchMedia('(hover: hover)').matches) return;
      if (bdSub.contains(e.target)) { clearTimeout(bdTimer); return; }
      var it = e.target.closest('[role="menuitem"]');
      if (!it) return;
      clearTimeout(bdTimer);
      if (it === bdBtn) setSub(true);
      else if (window.cdHeadingInto(bdSub, e, avLastX)) bdTimer = setTimeout(function () { setSub(false); }, 160);
      else if (!bdSub.hidden) setSub(false);
    });
    var avItems = function () {
      return [].filter.call(avMenu.querySelectorAll('[role="menuitem"]'), function (b) { return !b.hidden; });
    };
    var avTimer = 0;
    var avOpen = function () { return !avMenu.hidden && !avMenu.classList.contains('is-closing'); };
    var setAvMenu = function (open, focusFirst) {
      if (!open) setSub(false);
      avBtn.setAttribute('aria-expanded', String(open));
      clearTimeout(avTimer);
      avMenu.classList.remove('is-closing');
      if (open) { avMenu.hidden = false; if (focusFirst) avItems()[0].focus(); return; }
      if (avMenu.hidden) return;
      if (avReduce.matches) { avMenu.hidden = true; return; }
      // Play the closing animation, then hide
      avMenu.classList.add('is-closing');
      avTimer = setTimeout(function () { avMenu.hidden = true; avMenu.classList.remove('is-closing'); }, 120);
    };
    // e.detail === 0 means keyboard activation: move focus into the menu
    avBtn.addEventListener('click', function (e) {
      e.stopPropagation();
      if (avSheet && avSheet.showModal && avMobile.matches) {
        setAvMenu(false);
        avSheetFor = av;
        cdOpenDialog(avSheet);
        avBtn.setAttribute('aria-expanded', 'true');
        return;
      }
      setAvMenu(!avOpen(), e.detail === 0);
    });
    document.addEventListener('click', function (e) { if (avOpen() && !avMenu.contains(e.target)) setAvMenu(false); });
    // Phones and tablets: the "more" button beside the archetype (You page) opens the same photo options as the avatar
    var more = av.closest('section') && av.closest('section').querySelector('[data-avatar-more]');
    if (more) more.addEventListener('click', function (e) { e.stopPropagation(); avBtn.click(); });
    document.addEventListener('keydown', function (e) {
      if (!avOpen()) return;
      var inSub = bdSub.contains(document.activeElement);
      if (inSub && (e.key === 'Escape' || e.key === 'ArrowLeft')) { e.preventDefault(); setSub(false); bdBtn.focus(); }
      else if (inSub && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) {
        e.preventDefault();
        var opts = [].slice.call(bdSub.querySelectorAll('.am-opt')), k = opts.indexOf(document.activeElement);
        opts[(k + (e.key === 'ArrowDown' ? 1 : opts.length - 1)) % opts.length].focus();
      }
      else if (document.activeElement === bdBtn && e.key === 'ArrowRight') { e.preventDefault(); setSub(true, true); }
      else if (e.key === 'Escape') { setAvMenu(false); avBtn.focus(); }
      else if (e.key === 'Tab') setAvMenu(false);
      else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        var list = avItems(), i = list.indexOf(document.activeElement);
        list[(i + (e.key === 'ArrowDown' ? 1 : list.length - 1)) % list.length].focus();
      }
    });
    avMenu.addEventListener('click', function (e) {
      var o = e.target.closest('[data-border-opt]');
      if (o && o.hasAttribute('aria-disabled')) return; // locked: the tooltip explains how to earn it
      if (o) { setBorder(o.dataset.borderOpt); setAvMenu(false); avBtn.focus(); return; }
      var b = e.target.closest('[data-avatar-action]');
      if (!b) return;
      if (b.dataset.avatarAction === 'border') { setSub(true, e.detail === 0); return; }
      setAvMenu(false);
      if (b.dataset.avatarAction === 'delete') { setAvatar('none'); avBtn.focus(); }
      else pickPhoto(av);
    });
    if (avFile) avFile.addEventListener('change', function () { readPhoto(avFile); });
  });
  applyBorder();
  if (avSheet) {
    var avList = avSheet.querySelector('.sheet-list'), avTitle = avSheet.querySelector('.sheet-title'), avTitle0 = avTitle.textContent;
    avList.querySelector('[data-avatar-action="delete"]').insertAdjacentHTML('beforebegin',
      '<button class="sheet-item" type="button" data-avatar-action="border">Change border ' + CD_ICON('chevron-right', 'text-body-subtle') + '</button>' +
      '<span class="dropdown-divider" role="separator"></span>');
    avList.insertAdjacentHTML('afterend', '<div class="sheet-borders" role="radiogroup" aria-label="Avatar border" hidden>' + BORDERS.map(borderTile).join('') + '</div>');
    var avBorders = avSheet.querySelector('.sheet-borders');
    // The border choice is a second level, like Theme in the account sheet: Back on the left of the top row
    avSheet.insertAdjacentHTML('afterbegin', '<button class="icon-btn sheet-back sheet-back-corner" type="button" aria-label="Back" hidden>' + CD_ICON('chevron-left', 'text-body-subtle') + '</button>');
    var avBack = avSheet.querySelector('.sheet-back-corner');
    var showBorders = function (on, animate) {
      avList.hidden = on;
      avBorders.hidden = !on;
      avBack.hidden = !on;
      avTitle.textContent = on ? 'Avatar border' : avTitle0;
      if (animate) {
        var lvl = on ? avBorders : avList;
        lvl.classList.remove('is-in', 'is-back'); void lvl.offsetWidth; lvl.classList.add(on ? 'is-in' : 'is-back');
      }
      if (!on) return;
      // Previews use the rider's current photo (or initials)
      var src = avSheetFor && avSheetFor.querySelector('.avatar-photo');
      avBorders.querySelectorAll('.avatar-photo').forEach(function (ph) { ph.innerHTML = src ? src.innerHTML : ''; });
      applyBorder();
      avBorders.querySelector('[aria-checked="true"]').focus();
    };
    // Reset the button state whenever the sheet closes (Close, backdrop, Esc or an action)
    new MutationObserver(function () {
      if (!avSheet.open) showBorders(false);
      if (avSheet.open || !avSheetFor) return;
      var b = avSheetFor.querySelector('.avatar-btn');
      if (b) b.setAttribute('aria-expanded', 'false');
    }).observe(avSheet, { attributes: true, attributeFilter: ['open'] });
    avSheet.addEventListener('click', function (e) {
      if (e.target.closest('.sheet-back-corner')) { showBorders(false, true); return; }
      var o = e.target.closest('[data-border-opt]');
      if (o && o.hasAttribute('aria-disabled')) return; // locked: the tile says how to earn it
      if (o) { setBorder(o.dataset.borderOpt); avSheet.querySelector('[data-close]').click(); return; }
      var b = e.target.closest('[data-avatar-action]');
      if (!b) return;
      if (b.dataset.avatarAction === 'border') { showBorders(true, true); return; }
      avSheet.querySelector('[data-close]').click(); // animated close
      if (b.dataset.avatarAction === 'delete') setAvatar('none');
      else pickPhoto(avSheetFor);
    });
  }

  // Modals: [data-open="id"] opens that <dialog>; close button, backdrop click and Esc close it
  document.addEventListener('click', function (e) {
    var opener = e.target.closest('[data-open]');
    if (opener) {
      var d = document.getElementById(opener.dataset.open);
      if (d && d.showModal) { e.preventDefault(); cdOpenDialog(d, opener); }
      return;
    }
    var closer = e.target.closest('[data-close]');
    if (closer && closer.closest('dialog')) closeModal(closer.closest('dialog'));
  });
  // Play the closing animation, then close (instantly when reduced motion is on)
  // Open a modal, a sheet or a tooltip with focus on the dialog itself, not its first button: on phones Safari would
  // otherwise draw the focus ring on the close button after a tap. Keyboard users Tab to the button as usual.
  function cdOpenDialog(d, returnTo) {
    // Where focus goes back when it closes: who opened it (returnTo when the opener is a menu row about to be hidden)
    var a = document.activeElement;
    d.cdOpener = returnTo || (a && a !== document.body && !d.contains(a) ? a : null);
    if (!d.cdBack) {
      d.cdBack = true;
      d.addEventListener('close', function () {
        var o = cdReturnTarget(d.cdOpener);
        // Another dialog took over (a sheet row opened a modal), unless it is the one this was opened from (a field's calendar)
        if (document.querySelector('dialog[open]') && !(o && o.closest('dialog[open]'))) return;
        if (o) o.focus({ preventScroll: true });
      });
    }
    d.tabIndex = -1;
    cdWireDialog(d);
    window.cdOnTop(d);
    // Every bottom sheet closes with the X in its top right corner, like the modals (its Close button is hidden)
    if (d.classList.contains('sheet') && !d.querySelector('.sheet-x'))
      d.insertAdjacentHTML('afterbegin', '<button class="icon-btn modal-close sheet-x" type="button" data-close aria-label="Close">' + CD_ICON('close', 'text-body-subtle') + '</button>');
    d.showModal();
    d.focus({ preventScroll: true });
    if (d.cdOnOpen) d.cdOnOpen();
  }
  window.cdOpenDialog = cdOpenDialog;
  // The opener if it is still on screen; else the button of the menu it was in, or whoever opened the sheet it was in
  function cdReturnTarget(o) {
    for (var i = 0; o && i < 4; i++) {
      if (o.isConnected && o.getClientRects().length) return o;
      var m = o.closest('[role="menu"][id]'), dl = o.closest('dialog');
      o = m ? document.querySelector('[aria-controls="' + m.id + '"]') : dl ? dl.cdOpener : null;
    }
    return null;
  }
  window.cdCloseDialog = function (d) { closeModal(d); };
  function closeModal(d) {
    if (!d.open || d.classList.contains('is-closing')) return;
    if (d.cdAsk && d.cdAsk()) return; // it asks first, and closes if the answer is yes (Check the values)
    if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) { d.close(); return; }
    var done = function () {
      if (!d.classList.contains('is-closing')) return;
      d.classList.remove('is-closing');
      d.close();
    };
    d.classList.add('is-closing');
    d.addEventListener('animationend', function end(e) {
      if (e.target !== d) return;
      d.removeEventListener('animationend', end);
      done();
    });
    setTimeout(done, 300); // fallback if animationend never fires
  }
  // Back (or Forward) with a window open closes the window, and the page stays. The browser has already changed the address by then, so it is
  // put back, and the pages don't hear of either change. Each address has its number in history.state (cdAt): that tells a step in
  // the history from a link, which has none yet, and how far to go back. A race's sheet in Events is part of the address (cdByAddress): there, Back is a page's
  (function () {
    var at = (history.state && history.state.cdAt) || 0, undoing = 0, order = 0; // undoing: 1 on the way back to the window's address, 2 there
    var mark = function () { try { history.replaceState(Object.assign({}, history.state, { cdAt: at }), ''); } catch (e) {} };
    var top = function () { return [].filter.call(document.querySelectorAll('dialog[open]:not(.is-closing)'), function (d) { return d.cdOrder; }).sort(function (a, b) { return b.cdOrder - a.cdOrder; })[0]; };
    window.cdOnTop = function (d) { d.cdOrder = ++order; };
    mark();
    window.addEventListener('popstate', function () {
      var n = history.state && history.state.cdAt, d;
      if (typeof n !== 'number') return; // a link
      if (undoing === 1) { if (n === at) { undoing = 2; setTimeout(function () { if (undoing === 2) undoing = 0; }, 100); } return; } // 100ms: when both addresses are the same, no hashchange ends it
      undoing = 0; // Back again, quickly
      d = n !== at && top();
      if (d && !d.cdByAddress) { undoing = 1; closeModal(d); history.go(at - n); } else at = n;
    });
    window.addEventListener('hashchange', function (e) {
      if (undoing) { e.stopImmediatePropagation(); if (undoing === 2) undoing = 0; return; }
      if (e.isTrusted && !(history.state && typeof history.state.cdAt === 'number')) { at++; mark(); }
    }, true);
  })();
  // Tooltips (an info icon linked to its role="tooltip"): hover or keyboard focus shows them (desktop); a tap opens or
  // closes the same bubble in the same place, on every screen. A tap anywhere else, or Esc, closes it. Chart tooltips
  // are their own thing and follow the pointer.
  var TIP_WRAP = '.info-tip, .bf-tip-wrap';
  var closeTips = function (keep) {
    document.querySelectorAll('.info-tip.is-open, .bf-tip-wrap.is-open').forEach(function (w) { if (w !== keep) w.classList.remove('is-open'); });
  };
  document.addEventListener('click', function (e) {
    var btn = e.target.closest && e.target.closest('button[aria-describedby]');
    var w = btn && btn.parentNode.matches(TIP_WRAP) ? btn.parentNode : null;
    closeTips(w);
    if (!w || !w.classList.toggle('is-open')) return;
    // Keep the bubble on the screen, 16px from its edges (a phone is narrower than the room it has on desktop)
    var tip = document.getElementById(btn.getAttribute('aria-describedby'));
    tip.style.marginLeft = '';
    var r = tip.getBoundingClientRect(), vw = document.documentElement.clientWidth;
    var dx = r.right > vw - 16 ? vw - 16 - r.right : (r.left < 16 ? 16 - r.left : 0);
    if (dx) tip.style.marginLeft = dx + 'px'; // a margin, not a transform: the page must not get wider
  });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeTips(null); });
  // Loading (Design System > Loading). cdBusy(el, on, { mode, delay }): while a page, a section or a card loads, what
  // loads waits hidden in its place (so nothing moves when it arrives) and the loader sits in the middle of that space,
  // or of the part of it you can see on a long page. It shows 300ms after the start (a quicker load shows nothing,
  // delay: 0 shows it at once) and then stays at least 500ms; then the content fades in. mode: 'page' keeps
  // the page's title row and Back, uses the large loader and announces "Loading" once (in a <main> the loader is in the
  // middle of the content area, pageSpot, whatever the page has in it); 'section' keeps its titles and
  // controls (range tabs); 'card' keeps only the card. Sections and cards use the small loader. data-busy-keep keeps
  // anything else. keep: a selector for what stays in place of the mode's; room: the element whose space the loader is in the middle of,
  // for a list that can be short; at: { x, y } in the element, for another place.
  var BUSY_KEEP = { page: 'h1, :has(> h1), .btn-icon-start, [data-busy-keep]', section: 'h1, h2, h3, .card-name, .ask, [role="group"]:has(button), .tab-outline, [data-busy-keep]', card: '[data-busy-keep]' };
  function busyHide(root, keep) {
    var hidden = [];
    (function walk(el) {
      [].slice.call(el.children).forEach(function (c) {
        if (c.hidden || c.matches(keep) || c.matches('script, template, dialog, .busy-loader')) return;
        var cs = getComputedStyle(c);
        if (cs.display === 'none' || cs.position === 'fixed') return;
        if (c.querySelector(keep)) { walk(c); return; } // a row with a title in it: keep the title, hide the rest
        c.dataset.busy = 'hide'; c.inert = true; hidden.push(c); // what stays (title, range tabs, Back) can still be used
      });
    })(root);
    return hidden;
  }
  // The middle of the space the hidden parts take, in the element's own coordinates (only the part on screen)
  function busySpot(el, hidden, room) {
    var r = el.getBoundingClientRect(), all = room && room.getBoundingClientRect();
    if (all) return { x: r.width / 2, y: (Math.max(r.top, 0) + Math.min(all.bottom, innerHeight)) / 2 - r.top }; // room: the space it has, however little is in it
    var top = Infinity, bottom = -Infinity, left = Infinity, right = -Infinity;
    hidden.forEach(function (h) {
      var b = h.getBoundingClientRect(); if (!b.width && !b.height) return;
      top = Math.min(top, b.top); bottom = Math.max(bottom, b.bottom); left = Math.min(left, b.left); right = Math.max(right, b.right);
    });
    if (top === Infinity) { top = r.top; bottom = r.bottom; left = r.left; right = r.right; }
    var bar = !el.closest('dialog') && document.querySelector('body > .tab-bar'), vb = bar && bar.offsetParent !== null ? bar.getBoundingClientRect().top : innerHeight; // a window covers the tab bar
    var y0 = Math.max(top, 0), y1 = Math.min(bottom, vb);
    if (y1 - y0 < 80) { y0 = top; y1 = bottom; } // mostly off screen: its own middle
    return { x: (left + right) / 2 - r.left, y: (y0 + y1) / 2 - r.top };
  }
  // The middle of a page's content area, in the window: under what stays above it (the header, the Passport's tabs on
  // phones, the title), over what stays below it (the tab bar, Coach's composer) and beside the sidebar. An empty page
  // and a long one have the loader in the same place, and it stays there if the page scrolls.
  function pageSpot(main, keep) {
    var rects = function (root, sel) {
      return [].map.call(root.querySelectorAll(sel), function (e) { var r = e.getBoundingClientRect(); r.side = e.matches('.races-pane'); return r; }).filter(function (r) { return r.width && r.height; });
    };
    var panel = rects(document, '.page-panel')[0]; // Side navigation: the page is in a panel
    var a = panel ? { left: panel.left, top: panel.top, right: panel.right, bottom: panel.bottom } : { left: 0, top: 0, right: document.documentElement.clientWidth, bottom: innerHeight };
    var middle = (a.top + a.bottom) / 2;
    rects(document, '.menu, body > .tab-bar, [data-sidebar]').concat(rects(main, '.page-top, ' + (keep || '[data-busy-keep]'))).forEach(function (r) {
      if (r.right <= a.left || r.left >= a.right) return; // outside the panel
      if (r.side || r.height > r.width) a.left = Math.max(a.left, r.right); // a sidebar (Events' is wider than tall in a low window)
      else if ((r.top + r.bottom) / 2 < middle) a.top = Math.max(a.top, r.bottom);
      else a.bottom = Math.min(a.bottom, r.top);
    });
    return { x: (a.left + a.right) / 2, y: (a.top + a.bottom) / 2 };
  }
  var busyLive = null;
  function busyAnnounce(text) {
    if (!busyLive) { busyLive = document.createElement('div'); busyLive.className = 'sr-only'; busyLive.setAttribute('aria-live', 'polite'); document.body.appendChild(busyLive); }
    busyLive.textContent = text;
  }
  window.cdBusy = function (el, on, opts) {
    if (!el) return;
    opts = opts || {};
    var st = el.__busy || (el.__busy = {});
    clearTimeout(st.t);
    if (on) {
      st.mode = opts.mode || 'card';
      el.setAttribute('aria-busy', 'true');
      if (st.mode === 'page') busyAnnounce('Loading…'); // the app's own text, so it is translated
      var show = function () {
        if (st.shown) return;
        st.shown = Date.now();
        el.querySelectorAll('[data-busy="in"]').forEach(function (k) { k.removeAttribute('data-busy'); });
        var page = st.mode === 'page' && el.matches('main');
        if (!page && getComputedStyle(el).position === 'static') { el.style.position = 'relative'; st.pos = true; }
        st.hidden = busyHide(el, opts.keep || BUSY_KEEP[st.mode] || BUSY_KEEP.card);
        var spot = opts.at || (page ? pageSpot(el, opts.keep) : busySpot(el, st.hidden, opts.room));
        el.insertAdjacentHTML('beforeend', '<div class="busy-loader' + (page ? ' busy-loader-page' : '') + '" aria-hidden="true">' + window.CD_LOADER(st.mode === 'page' ? 'loader' : 'loader loader-sm') + '</div>');
        st.loader = el.lastElementChild;
        st.loader.style.left = spot.x + 'px'; st.loader.style.top = spot.y + 'px';
        if (!page) return;
        st.place = function () { var s = pageSpot(el, opts.keep); st.loader.style.left = s.x + 'px'; st.loader.style.top = s.y + 'px'; };
        window.addEventListener('resize', st.place); window.addEventListener('scroll', st.place, { passive: true });
      };
      if (opts.delay === 0) show(); else st.t = setTimeout(show, opts.delay || 300);
      return;
    }
    var end = function () {
      el.removeAttribute('aria-busy');
      if (st.mode === 'page') busyAnnounce('');
      if (!st.shown) return;
      st.shown = 0;
      if (st.loader) st.loader.remove();
      if (st.place) { window.removeEventListener('resize', st.place); window.removeEventListener('scroll', st.place); st.place = null; }
      if (st.pos) { el.style.position = ''; st.pos = false; }
      (st.hidden || []).forEach(function (h, i) {
        h.inert = false;
        if (opts.now) { h.removeAttribute('data-busy'); return; } // its page was left: nothing to show
        h.dataset.busy = 'in';
        h.style.animationDelay = Math.min(i, 4) * 40 + 'ms'; // the parts follow each other a little
        h.addEventListener('animationend', function done(e) { if (e.target === h) { h.removeAttribute('data-busy'); h.style.animationDelay = ''; h.removeEventListener('animationend', done); } });
      });
      st.hidden = null;
    };
    var left = st.shown && !opts.now ? 500 - (Date.now() - st.shown) : 0;
    if (left > 0) st.t = setTimeout(end, left); else end();
  };
  // Opening a page shows its loader for a moment, always: a main tab (Overview, Calendar, Passport, Events, Coach), the
  // pages inside it (the Passport's and their details, Coach's chats), the Profile's sections, and going back to any of them.
  // Lists in a sidebar have their own: Coach's chats and Events' races. A race loads in its panel (events.js).
  var OPEN_MS = 600;
  var partNow = '', busyMain = null, busyT = 0;
  var pageHere = function () { return location.pathname + location.search; };
  function appPart() {
    var app = document.documentElement.dataset.app || 'app'; // app: the Passport's pages, and the Profile's
    if (document.documentElement.dataset.area === 'profile') return 'profile';
    return /^(app|overview|calendar|events|coach)$/.test(app) ? app : ''; // the Design System and Onboarding open at once
  }
  function shownMain() { return [].filter.call(document.querySelectorAll('main'), function (m) { return m.getClientRects().length; })[0]; }
  function loadPage(main, keep) {
    clearTimeout(busyT);
    busyMain = main;
    window.cdBusy(main, true, { mode: 'page', delay: 0, keep: keep });
    busyT = setTimeout(function () { busyMain = null; window.cdBusy(main, false); }, OPEN_MS);
  }
  // A part that opens in a page that is already there (Coach's chat list, Events' list, a race in Events) has a loader of its own. opts: cdBusy's
  window.cdPartLoad = function (el, opts) {
    clearTimeout(el.__load);
    if (el.__busy && el.__busy.shown) window.cdBusy(el, false, { now: true }); // another race before the last one had loaded
    window.cdBusy(el, true, Object.assign({ delay: 0 }, opts));
    el.__load = setTimeout(function () { window.cdBusy(el, false); }, OPEN_MS);
  };
  function loadChats() {
    var list = document.querySelector('[data-coach-list]');
    if (!list || !list.getClientRects().length) return; // phones: it is in the drawer, ready when that opens
    window.cdPartLoad(list, { mode: 'card', room: list.closest('.scroll-edge') });
  }
  // Events' list of races, when Events opens on desktop and when All or Favourites changes: the tabs, the search and Category stay.
  // Small beside the map; on phones the list is the whole page, so large. In the middle of the list's space, under the search
  var beside = window.matchMedia('(min-width: 1024px)');
  window.cdRacesLoad = function () {
    var pane = document.querySelector('.races-pane'), list = pane && pane.querySelector('.races-scroll');
    if (!list || !list.getClientRects().length) return; // phones, on the map: its pins change at once
    var p = pane.getBoundingClientRect(), r = list.getBoundingClientRect();
    window.cdPartLoad(pane, { mode: beside.matches ? 'card' : 'page', keep: '.races-side-title, .races-tabs, .races-tools', at: { x: p.width / 2, y: (r.top + r.bottom) / 2 - p.top } });
  };
  function openPage(e) {
    var part = appPart(), main = shownMain(), was = partNow;
    partNow = part;
    if (busyMain && busyMain !== main) { clearTimeout(busyT); window.cdBusy(busyMain, false, { now: true }); busyMain = null; }
    // the first page, another part of the app, or another address in the same one (in Events, that is a race: only its panel loads)
    var again = !e && !window.__cdRouter && !lastPage(); // separate pages: the same one, reloaded
    if (!main || !part || again || (part === was && part === 'events')) return;
    if (part === 'coach' && was !== 'coach') loadChats();
    var split = part === 'events' && beside.matches; // the list and the map side by side: a loader each
    if (split) window.cdRacesLoad();
    loadPage(main, part === 'coach' ? '[data-busy-keep]' : split ? 'h1, .races-pane' : ''); // Coach's greeting is a title too, but it is what loads
  }
  function lastPage() { // true if the page before was another one
    try { var other = sessionStorage.getItem('cd-page') !== pageHere(); sessionStorage.setItem('cd-page', pageHere()); return other; } catch (e) { return true; }
  }
  // After the page is drawn (the router, or the page's own scripts) and before it is seen. The first page waits hidden
  // while it is drawn (data-opening, set in the page's head)
  document.addEventListener('DOMContentLoaded', function () { openPage(null); delete document.documentElement.dataset.opening; });
  window.addEventListener('hashchange', function (e) { requestAnimationFrame(function () { openPage(e); }); });
  window.addEventListener('pageshow', function (e) { if (e.persisted) { partNow = ''; openPage(null); } }); // separate pages: Back in the browser
  // Design System > Loading: the two loaders, and Replay shows an example's loading for a moment
  document.querySelectorAll('[data-ds-loader]').forEach(function (el) { el.innerHTML = window.CD_LOADER(el.dataset.dsLoader); });
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-busy-demo]'), el = b && document.getElementById(b.dataset.busyDemo);
    if (!el) return;
    window.cdBusy(el, true, { mode: b.dataset.busyMode, delay: 0 });
    setTimeout(function () { window.cdBusy(el, false); }, 1600);
  });
  // Notifications (Design System > Notifications): a bell in the header with the unread count. Desktop: a dropdown under
  // it; phones and tablets: a bottom sheet. Newest first; unread ones have a dot. A notification with a place opens it
  // (a Coach chat, the weekly recap); the ride ready has no page yet. Prototype: nothing is saved, so every load shows
  // them unread again (to review the unread design).
  var NOTIFS = {
    augusto: [
      { id: 'wellness-1-dec', icon: 'heart', title: 'Wellness report 1 Dec', text: 'Train as planned today: your body is ready for Threshold 3×12.', time: 'Today, 7:30', chat: 'wellness-1-dec' },
      { id: 'missed-z2', icon: 'calendar', title: 'Yesterday’s session wasn’t done', text: 'Z2 endurance. Coach can readjust the plan to keep the week balanced.', time: 'Today, 7:00', chat: 'missed-z2' },
      { id: 'recap-30-nov', icon: 'trend', title: 'Your weekly recap', text: '2 rides · 8h47m · 233.9 km · 3,252 m', time: 'Yesterday', open: 'recap' },
      { id: 'ride-28-nov', icon: 'bike', title: 'Morning Ride is ready', text: 'Coach’s note: I’d rate this morning’s ride a 6.5 out of 10.', time: 'Sat, 9:09', read: true },
      { id: 'ftp-2-nov', icon: 'bolt', title: 'New FTP: 250 w', text: 'Up 2 w, auto-detected from your last ride. Coach explains what changes.', time: '2 Nov', chat: 'ftp-up', read: true }
    ],
    lucia: [
      { id: 'recap-30-nov', icon: 'trend', title: 'Your weekly recap', text: '5 rides · 7h55m · 212.4 km · 1,180 m', time: 'Yesterday' },
      { id: 'ride-25-nov', icon: 'bike', title: 'Zwift race is ready', text: 'Coach’s note: a strong finish in Tuesday’s league race.', time: 'Wed, 21:10', read: true }
    ],
    'new': []
  };
  (function () {
    var header = document.querySelector('.menu'), account = header && header.querySelector('.account');
    if (!header || !account) return;
    var profile = 'augusto';
    try { profile = localStorage.getItem('cd-profile') || 'augusto'; } catch (e) {}
    if (profile === 'joao') profile = 'lucia';
    var list = NOTIFS[profile] || NOTIFS.augusto, read = {};
    list.forEach(function (n) { if (n.read) read[n.id] = true; }); // already read in the demo data
    var save = function () {}; // prototype: the read state lasts until the page reloads
    var unread = function () { return list.filter(function (n) { return !read[n.id]; }).length; };
    var chatHref = function (id) { return window.__cdRouter ? '#coach/' + id : 'coach.html#' + id; };
    var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };

    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'icon-btn notif-btn';
    btn.innerHTML = CD_ICON('bell') + '<span class="notif-badge" aria-hidden="true"></span>';
    header.appendChild(btn);
    var sep = document.createElement('span'); // the line between the bell and the account
    sep.className = 'notif-sep';
    sep.setAttribute('aria-hidden', 'true');
    header.appendChild(sep);
    var menu = document.createElement('div');
    menu.className = 'notif-menu dropdown';
    menu.id = 'notif-menu';
    menu.hidden = true;
    menu.setAttribute('role', 'dialog');
    menu.setAttribute('aria-label', 'Notifications');
    header.appendChild(menu);
    var sheet = document.createElement('dialog');
    sheet.className = 'sheet notif-sheet';
    sheet.id = 'notif-sheet';
    sheet.setAttribute('aria-labelledby', 'notif-sheet-title');
    document.body.appendChild(sheet);

    function itemHTML(n) {
      var tag = n.chat ? 'a' : n.open ? 'button' : 'div', unreadNow = !read[n.id];
      return '<' + tag + (n.open ? ' type="button" aria-haspopup="dialog" data-notif-open="' + n.open + '"' : '') + ' class="notif' + (n.chat || n.open ? ' is-link' : '') + (unreadNow ? ' is-unread' : '') + '"' + (n.chat ? ' href="' + chatHref(n.chat) + '"' : '') + ' data-notif="' + n.id + '">' +
        '<span class="notif-icon">' + CD_ICON(n.icon, 'text-accent-ink') + '</span>' +
        '<span class="notif-body"><span class="notif-title">' + esc(n.title) + '</span><span class="notif-text">' + esc(n.text) + '</span>' +
        '<span class="notif-time">' + esc(n.time) + (unreadNow ? '<span class="sr-only"> · Unread</span>' : '') + '</span></span>' +
        (unreadNow ? '<span class="notif-dot" aria-hidden="true"></span>' : '') + '</' + tag + '>';
    }
    function bodyHTML() {
      if (!list.length) return '<div class="notif-empty">' + CD_ICON('bell', 'text-body-subtle') + '<p class="font-text-default-semibold">You’re all caught up</p>' +
        '<p class="font-text-small text-body-muted">Coach will let you know when there’s something new.</p></div>';
      return '<div class="notif-list">' + list.map(itemHTML).join('') + '</div>';
    }
    // Weekly recap (the Sunday email, in the app): a modal built from Design System parts. Last 7 days in number tiles,
    // the week's highlights by day, Coach's note and next week's plan, then a way into Coach. Made on first open.
    var RECAP = {
      intro: 'Hey Augusto, here’s your week: 23 to 29 November.',
      stats: [['Rides', '2', 'Across 2 days'], ['Moving time', '8h47m', ''], ['Calories', '4,383 kcal', ''], ['Distance', '233.9 km', ''], ['Elevation', '3,252 m', ''], ['Training effort', '355', '']],
      days: [['Wed, 25 Nov', ['Power dropped 14% across 4 reps (256 → 219 w).', 'Rep 2 fell to 76% of FTP; the set averaged 87%.']],
        ['Sat, 28 Nov', ['Hardest ride: <b>Morning Ride</b>, Training effort 185.', 'Decoupling −1.5% over 264 min: strong aerobic durability.', '185 TSS against your 86 TSS daily average: 2.2× your 28-day baseline.']]],
      note: 'Your fatigue is high (fitness 54.8 against fatigue 73.4, form −18.6) after two heavy weeks, with 157 TSS in a single day and decoupling of only 1.0% over 181 min: your aerobic base holds, but your body is carrying load. This week is about consolidation: two quality sessions (threshold on Monday, a long sweet spot on Saturday) on a Z2 base, with Tuesday and Thursday kept easy so fatigue can come down before you load again. The week after, if fatigue gets close to fitness, we add one more threshold rep.',
      plan: [['Mon', '1', 'Threshold 3×12 min', '1h40m · Training effort 98', true], ['Tue', '2', 'Z1–Z2 recovery ride', '1h30m · Training effort 54'], ['Wed', '3', 'Continuous Z2 with cadence work', '1h50m · Training effort 77'],
        ['Thu', '4', 'Easy Z2 recovery', '2h · Training effort 75'], ['Fri', '5', 'Z2 with short activations', '1h27m · Training effort 59'], ['Sat', '6', 'Long sweet spot 2×20 min', '3h05m · Training effort 159'], ['Sun', '7', 'Long steady Z2', '3h35m · Training effort 152']]
    };
    var recapEl = null;
    function recapModal() {
      if (recapEl) return recapEl;
      var label = function (t) { return '<h3 class="font-label text-body-muted">' + t + '</h3>'; };
      var coachHref = window.__cdRouter ? '#coach' : 'coach.html';
      recapEl = document.createElement('dialog');
      recapEl.className = 'modal recap-modal';
      recapEl.id = 'recap-modal';
      recapEl.setAttribute('aria-labelledby', 'recap-title');
      recapEl.innerHTML =
        '<div class="modal-header"><h2 class="heading-l" id="recap-title">Your weekly recap</h2><button class="icon-btn modal-close ml-auto" type="button" data-close aria-label="Close">' + CD_ICON('close', 'text-body-subtle') + '</button></div>' +
        '<div class="hdivider" role="presentation"></div>' +
        '<p class="font-text-default text-body-muted">' + RECAP.intro + '</p>' +
        '<section class="recap-section">' + label('Last 7 days') + '<div class="card coach-stats" data-cols="6">' + RECAP.stats.map(function (s) {
          return '<div class="coach-stat"><span class="font-label text-body-muted">' + s[0] + '</span><span class="font-title-4-mobile lg:font-title-4">' + s[1] + '</span>' +
            (s[2] ? '<span class="font-caption-default-semibold text-body-subtle">' + s[2] + '</span>' : '') + '</div>';
        }).join('') + '</div></section>' +
        '<section class="recap-section">' + label('Week highlights') + RECAP.days.map(function (d) {
          return '<div class="card flex flex-col gap-2 p-4"><p class="font-text-default-semibold">' + d[0] + '</p><ul class="recap-list">' + d[1].map(function (l) { return '<li>' + l + '</li>'; }).join('') + '</ul></div>';
        }).join('') + '</section>' +
        '<section class="recap-section">' + label('Next week') +
          '<div class="card flex items-start gap-3 p-4"><span class="coach-starter-icon">' + CD_ICON('chats', 'text-accent-ink') + '</span><div class="flex min-w-0 flex-col gap-1">' +
          '<p class="font-text-default-semibold">Coach’s note</p><p class="font-text-default text-body-muted">' + RECAP.note + '</p></div></div>' +
          '<div class="card coach-acts">' + RECAP.plan.map(function (p) {
            return '<div class="coach-act"><span class="coach-act-icon recap-day"><span class="font-caption-small-semibold text-accent-ink">' + p[0].toUpperCase() + '</span><span class="font-text-default-semibold">' + p[1] + '</span></span>' +
              '<span class="min-w-0 flex-1"><span class="block font-text-default-semibold">' + p[2] + '</span><span class="block font-caption-default text-body-subtle">' + (p[4] ? 'Today · ' : '') + p[3] + '</span></span></div>';
          }).join('') + '</div>' +
          '<div class="flex flex-wrap gap-2"><button class="btn btn-md btn-secondary btn-icon-end" type="button">See next week’s plan ' + CD_ICON('chevron-right') + '</button>' +
          '<a class="btn btn-md btn-secondary btn-icon-end" href="' + coachHref + '" data-close>Ask Coach about your week ' + CD_ICON('chevron-right') + '</a></div>' +
        '</section>';
      document.body.appendChild(recapEl);
      return recapEl;
    }
    function render() {
      var n = unread(), badge = btn.querySelector('.notif-badge');
      badge.textContent = n > 9 ? '9+' : n;
      badge.hidden = !n;
      btn.setAttribute('aria-label', 'Notifications' + (n ? ', ' + n + ' unread' : ''));
      var markAll = n ? '<button class="btn btn-sm btn-ghost" type="button" data-notif-all>Mark all as read</button>' : '';
      menu.innerHTML = '<div class="notif-head"><h2 class="font-text-default-semibold">Notifications</h2>' + markAll + '</div>' + bodyHTML();
      sheet.innerHTML = '<h2 class="sheet-title" id="notif-sheet-title">Notifications</h2>' + (markAll ? '<div class="notif-sheet-actions">' + markAll + '</div>' : '') + bodyHTML();
    }
    // The bell sits left of the account (beside the name on desktop, the avatar on phones and tablets), with a 24px line
    // between them, 16px from each
    function place() {
      var acc = [header.querySelector('.account'), header.querySelector('.account-mobile')].filter(function (a) { return a && a.offsetParent; })[0];
      if (!acc) return;
      var r = acc.getBoundingClientRect(), h = header.getBoundingClientRect(), gap = Math.round(h.right - r.left);
      var mid = r.top - h.top + r.height / 2;
      sep.style.right = (gap + 16) + 'px';
      sep.style.top = Math.round(mid - 12) + 'px';
      btn.style.right = (gap + 33) + 'px';
      btn.style.top = Math.round(mid - 20) + 'px';
    }
    var mobile = window.matchMedia('(max-width: 1023px)');
    function openMenu(open) {
      menu.hidden = !open;
      btn.setAttribute('aria-expanded', String(open));
      if (open) { menu.style.right = btn.style.right; menu.focus && menu.setAttribute('tabindex', '-1'); menu.focus({ preventScroll: true }); }
    }
    btn.setAttribute('aria-haspopup', 'dialog');
    btn.setAttribute('aria-expanded', 'false');
    btn.addEventListener('click', function (e) {
      e.stopPropagation();
      if (mobile.matches) { render(); cdOpenDialog(sheet); return; }
      openMenu(menu.hidden);
    });
    document.addEventListener('click', function (e) { if (!menu.hidden && !menu.contains(e.target) && e.target !== btn) openMenu(false); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !menu.hidden) { openMenu(false); btn.focus(); } });
    function onPick(e, box) {
      if (e.target.closest('[data-notif-all]')) { list.forEach(function (n) { read[n.id] = true; }); save(); render(); return; }
      var it = e.target.closest('[data-notif]');
      if (!it) return;
      read[it.dataset.notif] = true;
      save();
      render();
      if (it.tagName === 'A' || it.dataset.notifOpen) { if (box === sheet) closeModal(sheet); else openMenu(false); }
      if (it.dataset.notifOpen === 'recap') setTimeout(function () { cdOpenDialog(recapModal(), btn); }, box === sheet ? 260 : 0);
    }
    menu.addEventListener('click', function (e) { onPick(e, menu); });
    sheet.addEventListener('click', function (e) { onPick(e, sheet); });
    render();
    place();
    window.addEventListener('resize', place);
    if (window.ResizeObserver) new ResizeObserver(place).observe(account);
    mobile.addEventListener && mobile.addEventListener('change', function () { openMenu(false); place(); });
  })();

  // What's new (Figma: What's new): the window that announces a release when the rider opens the app. Three kinds, opened
  // from Admin tools: one feature (two versions to compare), several features (a short tour with dots), and a status
  // update (an outage notice, text only). Get started: the same tour for a new rider, and a list of first steps.
  // Desktop: a modal. Phones and tablets: the same dialog as a bottom sheet (like every modal).
  (function () {
    var R = !!window.__cdRouter;
    // A picture with words in it has one file per language: prototype.css shows the one of the page's language
    var shot = function (name) {
      return ['en', 'pt'].map(function (l) { return '<img class="wn-shot" data-lang="' + l + '" src="assets/img/' + name + '-' + l + '.webp" width="1200" height="704" alt="" loading="lazy">'; }).join('');
    };
    var tile = function (inner) { return '<span class="wn-tile">' + inner + '</span>'; };
    var F = {
      passport: { art: shot('passport'), title: 'Rider Passport',
        text: 'Rider Passport brings together your key performance, body, and setup data in one place so both you and your Coach can see the full picture over time.',
        cta: 'Open your Passport', href: R ? '#you' : 'you.html' },
      calendar: { art: tile('<img class="block size-20" src="assets/img/calendar-icon.png" width="80" height="80" alt="">'), title: 'Calendar integration',
        text: 'See your workouts and races, alongside the rest of your day, in your Google, Apple or Outlook calendar, without switching between apps.',
        cta: 'Ask Coach how to connect', href: R ? '#coach' : 'coach.html' },
      memories: { art: tile(CD_ICON('memory', 'size-16')), title: 'Coach memories',
        text: 'See what Coach remembers about you. Confirm what is right, reject what is not, and delete anything you no longer want it to know.',
        cta: 'Review your memories', href: R ? '#coach/memories' : 'coach.html#memories' },
      coach: { art: tile('<img class="block w-20" src="assets/logo-mark.svg" width="80" height="61" alt="">'), title: 'Meet your Coach',
        text: 'Ask about your rides, your plan or your recovery. Coach knows your data and answers for you, not for the average cyclist.',
        cta: 'Ask your first question', href: R ? '#coach' : 'coach.html' }
    };
    var esc = function (s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;'); };
    var CLOSE = '<button class="icon-btn modal-close" type="button" data-close aria-label="Close">' + CD_ICON('close', 'text-body-subtle') + '</button>';
    // Where the feature is: a link under its text, or (link: false) the window's own button
    var action = function (f, cls) { return '<a class="btn ' + cls + ' btn-icon-end" href="' + f.href + '" data-close>' + esc(f.cta) + ' ' + CD_ICON('chevron-right') + '</a>'; };
    var feature = function (f, o) {
      return '<div class="wn-art">' + f.art + '</div>' +
        '<div class="wn-feature">' + (o.tag === false ? '' : '<span class="tag tag-accent-soft">NEW</span>') +
        '<h3 class="font-title-3-mobile lg:font-title-3">' + esc(f.title) + '</h3>' +
        '<p class="font-text-default">' + esc(f.text) + '</p>' + (o.link === false ? '' : action(f, 'btn-md btn-ghost')) + '</div>';
    };
    var make = function (id, title, body, foot) {
      var d = document.createElement('dialog');
      d.className = 'modal wn-modal';
      d.id = id;
      d.setAttribute('aria-labelledby', id + '-title');
      d.innerHTML = '<div class="modal-header"><h2 class="heading-l" id="' + id + '-title">' + title + '</h2>' + CLOSE + '</div>' +
        '<div class="wn-body">' + body + '</div><div class="wn-foot">' + foot + '</div>';
      document.body.appendChild(d);
      return d;
    };
    var CLOSE_FOOT = '<button class="btn btn-lg btn-primary w-full" type="button" data-close>Close</button>';

    // One feature. Version 1: a link to the feature, and Close. Version 2: one button, which goes to the feature
    make('whats-new-modal', 'What’s new', feature(F.passport, {}), CLOSE_FOOT);
    make('whats-new-modal-2', 'What’s new', feature(F.passport, { link: false }), action(F.passport, 'btn-lg btn-primary w-full'));

    // Several features: one at a time, Previous / dots / Next; the last one's button closes.
    // o: tag (the NEW label), next and last (the button's text)
    var reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
    function makeTour(id, title, list, o) {
      var tour = make(id, title,
        // Every feature's text, unseen, behind the one on screen: the window is as tall as the longest and stays so
        '<div class="wn-stage">' + list.map(function (f) { return '<div class="wn-slide wn-sizer" aria-hidden="true" inert>' + feature({ art: '', title: f.title, text: f.text, cta: f.cta, href: f.href }, o) + '</div>'; }).join('') +
        '<div class="wn-slide" role="group" aria-roledescription="feature" aria-live="polite"></div></div>',
        '<button class="btn btn-lg btn-ghost" type="button" data-wn-prev>Previous</button>' +
        '<span class="wn-dots" aria-hidden="true">' + list.map(function () { return '<span></span>'; }).join('') + '</span>' +
        '<button class="btn btn-lg btn-primary" type="button" data-wn-next></button>');
      var slide = tour.querySelector('.wn-slide[role]'), prev = tour.querySelector('[data-wn-prev]'), next = tour.querySelector('[data-wn-next]');
      var dots = tour.querySelectorAll('.wn-dots > span'), at = 0, turn = 0;
      // Moving between features: the current one slides out towards the way you go and fades (--duration-fast), the next
      // one slides in from the other side (--duration-base). Each step waits for the CSS animation to end, so the timing
      // lives only in the tokens. Reduced motion: it simply changes.
      var onEnd = function (fn) { // when the slide's own animation ends (or soon after, if it never fires)
        var done = false, t, f = function (e) {
          if (done || (e && e.target !== slide)) return;
          done = true; slide.removeEventListener('animationend', f); clearTimeout(t); fn();
        };
        slide.addEventListener('animationend', f);
        t = setTimeout(f, 1000);
      };
      var render = function (i) {
        slide.innerHTML = feature(list[i], o);
        slide.setAttribute('aria-label', (i + 1) + ' of ' + list.length);
      };
      var go = function (i, dir) {
        at = i;
        prev.style.visibility = i ? '' : 'hidden';
        if (!i && document.activeElement === prev) next.focus(); // Previous hides on the first feature: keep focus in the footer
        next.textContent = i === list.length - 1 ? o.last : o.next;
        dots.forEach(function (s, k) { s.classList.toggle('is-on', k === i); });
        var my = ++turn; // a quick second click wins over the first
        if (!dir || reduce.matches || !tour.open) { slide.className = 'wn-slide'; render(i); return; }
        slide.className = 'wn-slide is-out-' + dir;
        onEnd(function () {
          if (my !== turn) return;
          render(i);
          slide.className = 'wn-slide is-in-' + dir;
          onEnd(function () { if (my === turn) slide.className = 'wn-slide'; });
        });
      };
      prev.addEventListener('click', function () { if (at) go(at - 1, 'prev'); });
      // The last one's button closes. Not with data-close: set during this click, the page's close handler would see it
      // as the same click bubbles up and close the tour as soon as the last feature appears.
      next.addEventListener('click', function () { if (at < list.length - 1) go(at + 1, 'next'); else window.cdCloseDialog(tour); });
      tour.cdOnOpen = function () { go(0); };
      go(0);
    }
    makeTour('whats-new-tour', 'What’s new', [F.passport, F.calendar, F.memories], { next: 'Next feature', last: 'Close' });
    // Get started: the tour for a new rider. Nothing is new to them, so no NEW label
    makeTour('get-started-tour', 'Get started', [F.coach, F.passport, F.calendar, F.memories], { tag: false, next: 'Next', last: 'Let’s go' });

    // Get started, as a list: the first steps, some already done in the onboarding. The button is the next one to do
    (function () {
      var STEPS = [
        { id: 'connect', title: 'Connect your data', text: 'Your rides come in on their own.', href: R ? '#onboarding/1' : 'onboarding.html#1' },
        { id: 'goal', title: 'Set your goal and your week', text: 'Coach builds your plan around them.', href: R ? '#onboarding/4' : 'onboarding.html#4' },
        { id: 'passport', title: 'Open your Passport', text: 'Your performance, body and setup in one place.', href: R ? '#you' : 'you.html' },
        { id: 'coach', title: 'Ask Coach a question', text: 'About your rides, your plan or your recovery.', href: R ? '#coach' : 'coach.html' },
        { id: 'scan', title: 'Add a body composition scan', text: 'A PDF, a screenshot or a photo.', href: R ? '#body-composition' : 'body-composition.html' }
      ];
      // Where the rider finds it: a card on Overview (until it is done or hidden), a progress button in the header of every
      // page (until it is done) and an entry in the account menu (always). What is done lasts for the browser session.
      var KEY = 'cd-get-started-state', START = ['connect', 'goal'], root = document.documentElement, st = null;
      var fresh = function () { return { done: START.slice(), card: true, over: false }; }; // over: all done, and seen
      try { st = JSON.parse(sessionStorage.getItem(KEY)); } catch (e) {}
      st = st || fresh();
      var d = make('get-started-list', 'Get started', '<div class="gs"></div>', '');
      var body = d.querySelector('.gs'), foot = d.querySelector('.wn-foot');
      var card = document.querySelector('[data-gs-card]'), header = document.querySelector('.menu'), btn = null;
      if (header && header.querySelector('.account')) {
        btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'icon-btn gs-btn';
        btn.title = 'Get started';
        btn.setAttribute('aria-haspopup', 'dialog');
        btn.dataset.open = 'get-started-list';
        header.appendChild(btn);
      }
      var HEAD = function (all) { return all ? ['You’re all set', 'Coach has what it needs to guide your training.'] : ['Get the most out of Coach', 'A few steps, so your plan fits you from day one.']; };
      var ring = function (n, t) {
        return '<span class="gs-ring" aria-hidden="true"><svg viewBox="0 0 40 40" fill="none"><circle cx="20" cy="20" r="18.5"/>' +
          '<circle class="gs-ring-on" cx="20" cy="20" r="18.5" pathLength="100" stroke-dasharray="' + (n / t * 100) + ' 100"/></svg>' +
          (n === t ? CD_ICON('check') : '<span translate="no">' + n + '/' + t + '</span>') + '</span>';
      };
      var next = function (s, cls) { return '<a class="btn btn-lg btn-primary btn-icon-end ' + cls + '" href="' + s.href + '" data-gs="' + s.id + '" data-close>' + s.title + ' ' + CD_ICON('chevron-right') + '</a>'; };
      var render = function () {
        var left = STEPS.filter(function (s) { return st.done.indexOf(s.id) < 0; }), t = STEPS.length, n = t - left.length, h = HEAD(!left.length);
        body.innerHTML = '<div class="flex flex-col gap-2"><h3 class="font-title-3-mobile lg:font-title-3">' + h[0] + '</h3><p class="font-text-default text-body-muted">' + h[1] + '</p></div>' +
          '<div class="flex flex-col gap-2"><p class="font-text-small-semibold" id="gs-count">' + n + ' of ' + t + ' done</p>' +
          '<div class="gs-bar" role="progressbar" aria-labelledby="gs-count" aria-valuemin="0" aria-valuemax="' + t + '" aria-valuenow="' + n + '"><span style="width:' + (n / t * 100) + '%"></span></div></div>' +
          '<ul class="gs-list">' + STEPS.map(function (s) {
            var ok = left.indexOf(s) < 0;
            return '<li><a class="gs-step' + (ok ? ' is-done' : '') + '" href="' + s.href + '" data-gs="' + s.id + '" data-close>' +
              '<span class="gs-check">' + (ok ? CD_ICON('check') + '<span class="sr-only">Done</span>' : '') + '</span>' +
              '<span class="min-w-0 flex-1"><span class="block font-text-default-semibold">' + s.title + '</span>' + (ok ? '' : '<span class="block font-text-small text-body-muted">' + s.text + '</span>') + '</span>' +
              CD_ICON('chevron-right', 'text-body-subtle') + '</a></li>';
          }).join('') + '</ul>';
        foot.innerHTML = left.length ? next(left[0], 'w-full') : CLOSE_FOOT;
        root.dataset.getStarted = root.dataset.getStarted === 'off' ? 'off' : st.over ? 'done' : 'on';
        if (btn) { btn.innerHTML = ring(n, t); btn.setAttribute('aria-label', 'Get started, ' + n + ' of ' + t + ' done'); }
        if (card) {
          card.hidden = !st.card;
          card.innerHTML = ring(n, t) +
            '<div class="gs-card-text"><h2 class="font-text-large-semibold">' + h[0] + '</h2><p class="font-text-default text-body-muted"><span class="sr-only">' + n + ' of ' + t + ' done</span> ' + h[1] + '</p></div>' +
            (left.length ? '<div class="gs-card-go"><button class="btn btn-lg btn-ghost" type="button" aria-haspopup="dialog" data-open="get-started-list">See all steps</button>' + next(left[0], '') + '</div>' : '') +
            '<button class="icon-btn gs-card-x" type="button" data-gs-hide aria-label="Hide this card">' + CD_ICON('close', 'text-body-subtle') + '</button>';
        }
        place();
      };
      // The button sits left of the account, where the bell goes; with the bell on (Notifications), left of the bell
      function place() {
        if (!btn) return;
        var acc = [header.querySelector('.account'), header.querySelector('.account-mobile')].filter(function (a) { return a && a.offsetParent; })[0];
        if (!acc) return;
        var r = acc.getBoundingClientRect(), hd = header.getBoundingClientRect();
        btn.style.right = (Math.round(hd.right - r.left) + 33 + (root.dataset.notifications === 'on' ? 52 : 0)) + 'px';
        btn.style.top = Math.round(r.top - hd.top + r.height / 2 - 20) + 'px';
      }
      var save = function () { try { sessionStorage.setItem(KEY, JSON.stringify(st)); } catch (e) {} render(); };
      document.addEventListener('click', function (e) {
        var a = e.target.closest('[data-gs]');
        if (a && st.done.indexOf(a.dataset.gs) < 0) { // prototype: opening a step counts as doing it
          st.done.push(a.dataset.gs);
          setTimeout(save); // after the link has been followed: the list is drawn again
          if (!R) try { sessionStorage.setItem(KEY, JSON.stringify(st)); } catch (err) {}
        }
        if (e.target.closest('[data-gs-hide]')) {
          if (st.done.length === STEPS.length) st.over = true; else st.card = false;
          save();
          if (btn && btn.offsetParent) btn.focus();
        }
      });
      var seen = false; // opened with everything done ("You’re all set"): closing it ends it
      d.cdOnOpen = function () { seen = st.done.length === STEPS.length; };
      d.addEventListener('close', function () { if (seen && !st.over) { st.over = true; save(); var acc = header && header.querySelector('.account'); if (acc) acc.focus({ preventScroll: true }); } }); // the button that opened it is gone
      // Admin tools > WIP features > Get started > Show in the web app. Turning it on starts it over
      window.cdGetStarted = { show: function (on) {
        root.dataset.getStarted = on ? 'on' : 'off';
        try { localStorage.setItem('cd-get-started', on ? 'on' : 'off'); } catch (e) {}
        if (on) { st = fresh(); save(); }
      } };
      // This copy: off until it is turned on in Admin tools
      var shown = null;
      try { shown = localStorage.getItem('cd-get-started'); } catch (e) {}
      if (shown !== 'on') root.dataset.getStarted = 'off';
      render();
      window.addEventListener('resize', place);
      if (btn && window.ResizeObserver) new ResizeObserver(place).observe(header.querySelector('.account'));
    })();

    // Status update: a heading and plain text, what works and what does not, and Close
    make('status-modal', 'Status update',
      '<div class="wn-status"><h3 class="font-title-3-mobile lg:font-title-3">Temporary delay with plan regeneration and Intervals.icu sync</h3>' +
      '<p>We are currently experiencing a temporary outage with plan regeneration and Intervals.icu sync because we have reached our daily API rate limits.</p>' +
      '<p><b>What’s working:</b> CD Coach is fully operational and available to guide your training.</p>' +
      '<p><b>What’s affected:</b> Generating or updating training plans, as well as syncing data to/from Intervals.icu.</p>' +
      '<p>These services will automatically recover once our daily limit resets. We apologize for the inconvenience and appreciate your patience.</p></div>',
      '<button class="btn btn-lg btn-primary w-full" type="button" data-close>Close</button>');
  })();
  // Hidden for now (Augusto, 2026-12-21): no row opens it. To bring it back, put { open: 'device-preview', label: 'Device preview' }
  // first in the two Admin tools lists (the dropdown and the sheet), and show its line in Design System > Prototype only.
  // Device preview (Admin tools): the prototype inside a phone or tablet frame at real CSS sizes, so the mobile and tablet
  // layouts can be tried from any screen (desktop only). The frame loads a copy of this page; Admin tools stays outside it.
  var DEVICES = [
    { id: 'iphone-18-pro', label: 'iPhone 18 Pro', w: 402, h: 874, kind: 'phone' },
    { id: 'ipad-11', label: 'iPad 11\u2033', w: 820, h: 1180, kind: 'tablet' }
  ];
  var dp = document.createElement('dialog');
  dp.className = 'device-preview';
  dp.id = 'device-preview';
  dp.setAttribute('aria-label', 'Device preview');
  dp.innerHTML = '<div class="dp-bar"><h2 class="dp-title">Device preview</h2>' +
    '<div class="flex flex-wrap items-center gap-2" role="group" aria-label="Device">' + DEVICES.map(function (d) {
      return '<button class="tab-outline" type="button" aria-pressed="false" data-device="' + d.id + '">' + d.label + '</button>';
    }).join('') + '</div>' +
    '<button class="btn btn-md btn-secondary btn-icon-start" type="button" data-rotate>' + CD_ICON('rotate') + 'Rotate</button>' +
    '<span class="dp-size" aria-live="polite"></span>' +
    '<button class="icon-btn ml-auto" type="button" data-close aria-label="Close device preview">' + CD_ICON('close', 'text-body-subtle') + '</button></div>' +
    '<div class="dp-stage"><div class="dp-fit"><div class="dp-device"><div class="dp-screen"><div class="dp-top"></div>' +
    '<iframe class="dp-view" name="cd-device" title="Prototype on the selected device"></iframe><div class="dp-bottom"></div></div></div></div></div>';
  document.body.appendChild(dp);
  var dpState = { id: DEVICES[0].id, landscape: false };
  try { var savedDp = JSON.parse(localStorage.getItem('cd-device') || 'null'); if (savedDp && DEVICES.some(function (d) { return d.id === savedDp.id; })) dpState = savedDp; } catch (e) {}
  var dpFrame = dp.querySelector('iframe'), dpFit = dp.querySelector('.dp-fit'), dpDevice = dp.querySelector('.dp-device');
  var dpScreen = dp.querySelector('.dp-screen'), dpTop = dp.querySelector('.dp-top'), dpBottom = dp.querySelector('.dp-bottom');
  // Browser chrome of the latest iOS / iPadOS Safari (26, compact tabs), drawn with theme colours. Heights are close to
  // the real ones (status bar about 62pt with the Dynamic Island, a floating bar at the bottom, home indicator 34pt).
  var SB_ICONS = '<span class="dp-sb-icons" aria-hidden="true">' +
    '<svg width="18" height="12" viewBox="0 0 18 12"><path d="M1 8h1a1 1 0 0 1 1 1v2a1 1 0 0 1-1 1H1a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1ZM6 5.5h1a1 1 0 0 1 1 1V11a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V6.5a1 1 0 0 1 1-1ZM11 3h1a1 1 0 0 1 1 1v7a1 1 0 0 1-1 1h-1a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1ZM16 0h1a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1h-1a1 1 0 0 1-1-1V1a1 1 0 0 1 1-1Z" fill="currentColor"/></svg>' +
    '<svg width="17" height="12" viewBox="0 0 17 12"><path d="M8.5 2.2c2.4 0 4.6.9 6.3 2.4l1.2-1.3A10.9 10.9 0 0 0 8.5.4 10.9 10.9 0 0 0 1 3.3l1.2 1.3c1.7-1.5 3.9-2.4 6.3-2.4Zm0 3.6c1.4 0 2.7.5 3.7 1.4l1.2-1.3a7.2 7.2 0 0 0-9.8 0l1.2 1.3c1-.9 2.3-1.4 3.7-1.4Zm0 3.6c.5 0 .9.2 1.2.5L8.5 11.3 7.3 9.9c.3-.3.7-.5 1.2-.5Z" fill="currentColor"/></svg>' +
    '<svg width="27" height="13" viewBox="0 0 27 13"><path d="M4 0h16a4 4 0 0 1 4 4v5a4 4 0 0 1-4 4H4a4 4 0 0 1-4-4V4a4 4 0 0 1 4-4ZM4 1a3 3 0 0 0-3 3v5a3 3 0 0 0 3 3h16a3 3 0 0 0 3-3V4a3 3 0 0 0-3-3H4ZM25 4.5v4a2 2 0 0 0 0-4Z" fill="currentColor" fill-rule="evenodd" opacity=".4"/><path d="M4 2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2Z" fill="currentColor"/></svg></span>';
  var URL_PILL = '<span class="dp-url"><span class="dp-url-aa" aria-hidden="true">aA</span><span class="dp-url-host">coach.cyclingdistrict.com</span>' +
    CD_ICON('rotate', 'size-4') + '</span>';
  var glassBtn = function (icon) { return '<span class="dp-glass-btn" aria-hidden="true">' + CD_ICON(icon) + '</span>'; };
  var BACK = glassBtn('chevron-left'), MORE = glassBtn('more');
  function dpChrome(kind, landscape) {
    var phone = kind === 'phone';
    var status = (phone && landscape) ? '' : '<div class="dp-status dp-status--' + kind + '"><span class="dp-time">9:41</span>' + (phone ? '<span class="dp-island" aria-hidden="true"></span>' : '<span class="dp-date">Thu 26 Nov</span>') + SB_ICONS + '</div>';
    dpTop.innerHTML = status + (phone ? '' : '<div class="dp-safari-top">' + BACK + URL_PILL + MORE + '</div>');
    dpBottom.innerHTML = (phone ? '<div class="dp-safari-bottom">' + BACK + URL_PILL + MORE + '</div>' : '') + '<span class="dp-home" aria-hidden="true"></span>';
    dpScreen.dataset.kind = kind;
    dpScreen.dataset.landscape = String(!!landscape);
  }
  function dpLayout() {
    var d = DEVICES.filter(function (x) { return x.id === dpState.id; })[0];
    var w = dpState.landscape ? d.h : d.w, h = dpState.landscape ? d.w : d.h;
    dpDevice.dataset.kind = d.kind;
    dpChrome(d.kind, dpState.landscape);
    dpScreen.style.width = w + 'px'; dpScreen.style.height = h + 'px';
    dp.querySelectorAll('[data-device]').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.device === d.id)); });
    var pad = parseFloat(getComputedStyle(dpDevice).paddingLeft) || 0, fw = w + pad * 2, fh = h + pad * 2;
    var stage = dp.querySelector('.dp-stage'), cs = getComputedStyle(stage);
    var aw = stage.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight), ah = stage.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom);
    var k = Math.min(1, aw / fw, ah / fh);
    dpDevice.style.transform = 'scale(' + k + ')';
    dpFit.style.width = fw * k + 'px'; dpFit.style.height = fh * k + 'px';
    var vh = h - dpTop.offsetHeight - dpBottom.offsetHeight;
    dp.querySelector('.dp-size').textContent = 'Screen ' + w + ' \u00d7 ' + h + ' \u00b7 page ' + w + ' \u00d7 ' + vh + (k < 1 ? ' \u00b7 shown at ' + Math.round(k * 100) + '%' : '');
    try { localStorage.setItem('cd-device', JSON.stringify(dpState)); } catch (e) {}
  }
  // The frame gets a copy of this page (with a <base> so images and links resolve); the static site loads its own URL
  function dpLoad() {
    if (dpFrame.dataset.loaded) return;
    dpFrame.dataset.loaded = '1';
    var url = location.href.split('#')[0];
    if (!window.__cdRouter) { dpFrame.src = location.href; return; }
    fetch(url).then(function (r) { return r.text(); }).then(function (html) {
      html = html.replace(/<head([^>]*)>/i, '<head$1><base href="' + url.replace(/"/g, '&quot;') + '">');
      if (!/<head/i.test(html)) html = '<base href="' + url + '">' + html;
      dpFrame.src = URL.createObjectURL(new Blob([html], { type: 'text/html' })) + location.hash;
    }).catch(function () { dpFrame.src = location.href; });
  }
  // The browser chrome follows the page inside the frame: its theme tokens, and at the bottom the colour of what sits
  // there (the tab bar when it shows, as the page runs on under Safari's floating bar in iOS 26)
  var DP_TOKENS = ['--color-surface', '--color-surface-elevated', '--color-surface-raised', '--color-body', '--color-line', '--shadow-card'];
  function dpSyncTheme() {
    try {
      var doc = dpFrame.contentDocument, cs = dpFrame.contentWindow.getComputedStyle(doc.documentElement);
      DP_TOKENS.forEach(function (p) { var v = cs.getPropertyValue(p); if (v) dpScreen.style.setProperty(p, v.trim()); });
      var bar = doc.querySelector('body > .tab-bar');
      dpBottom.style.background = bar && dpFrame.contentWindow.getComputedStyle(bar).display !== 'none' ? 'var(--color-surface-elevated)' : 'var(--color-surface)';
      if (!dpFrame.cdWatched) {
        dpFrame.cdWatched = true;
        new MutationObserver(dpSyncTheme).observe(doc.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
      }
    } catch (e) {} // a frame from another origin keeps the outer colours
  }
  dpFrame.addEventListener('load', function () { dpFrame.cdWatched = false; dpSyncTheme(); });
  dp.cdOnOpen = function () {
    dpLoad();
    // Admin tools stays in the bottom right corner, over the preview (dialogs sit above the page, so it moves in)
    var ab = document.querySelector('body > .admin-btn'), am = document.getElementById('admin-menu');
    if (ab) { dp.appendChild(ab); if (am) dp.appendChild(am); }
    requestAnimationFrame(function () { dpLayout(); dpSyncTheme(); });
  };
  dp.addEventListener('close', function () {
    var ab = dp.querySelector('.admin-btn'), am = dp.querySelector('#admin-menu');
    if (ab) { document.body.appendChild(ab); if (am) document.body.appendChild(am); }
    // A demo profile picked during the preview: the page itself follows now
    var ps = document.getElementById('profile-select');
    if (ps && window.CD_PROFILE && ps.value !== window.CD_PROFILE) ps.dispatchEvent(new Event('change'));
  });
  dp.addEventListener('click', function (e) {
    var b = e.target.closest('[data-device]');
    if (b) { dpState.id = b.dataset.device; dpLayout(); return; }
    if (e.target.closest('[data-rotate]')) { dpState.landscape = !dpState.landscape; dpLayout(); }
    setTimeout(dpSyncTheme, 50); // the tab bar shows or hides with the width
  });
  window.addEventListener('resize', function () { if (dp.open) dpLayout(); });
  // Every modal, sheet and drawer closes the same way: a click on the backdrop (outside its box) or Esc, with the closing
  // animation. Wired the first time it opens (cdOpenDialog), so dialogs that scripts make later (the delete confirm,
  // the workout window, sheets) behave like the ones in the page.
  function cdWireDialog(d) {
    if (d.cdWired || !d.matches('.modal, .sheet, .drawer')) return;
    d.cdWired = true;
    d.addEventListener('click', function (e) {
      if (e.target !== d) return;
      var r = d.getBoundingClientRect();
      if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) closeModal(d);
    });
    // Esc: animate instead of the browser's instant close (keydown first; cancel as a fallback). A menu open inside it
    // (the workout's More) closes first: its own cancel handler takes that Esc. So does a popover (a field's calendar or
    // list), which the browser closes.
    d.addEventListener('keydown', function (e) {
      if (e.key !== 'Escape' || e.defaultPrevented || d.querySelector('[role="menu"]:not([hidden]):not(.is-closing)') || (d.querySelector('[popover]') && d.querySelector(':popover-open'))) return;
      e.preventDefault(); closeModal(d);
    });
    d.addEventListener('cancel', function (e) { if (e.target !== d || e.defaultPrevented) return; e.preventDefault(); closeModal(d); }); // its own: choosing no file, in a file field inside it, is a cancel too
  }

  // Upload document: one modal for every upload. Its title and text follow the button that opens it
  // (data-upload-type="inbody" | "bikefit"); without one (Scans & documents) the copy is generic. Captured before the
  // modal opens. [modal title, dropzone title, line under it]. A body composition scan can be a PDF or an image (a
  // screenshot, a photo of the printout), as in the app (passport.bodyScan); a bike fit report and the rest, a PDF.
  var PDF_ONLY = 'PDF only. It is also saved to Scans & documents.';
  var UPLOAD_COPY = {
    inbody: ['Upload scan', 'Attach your body composition scan', 'A PDF, screenshot or photo from InBody, Tanita, DEXA or your scale\u2019s app. We read the values for you and keep the file in Scans & documents.'],
    bikefit: ['Upload bike fit', 'Attach the report from your bike fit', PDF_ONLY],
    lab: ['Upload test', 'Attach the report from your lactate, sweat or VO2 max test', PDF_ONLY],
    vo2: ['Upload lab test', 'Attach the report from your VO2 max test', PDF_ONLY],
    any: ['Upload document', 'Attach your InBody scan or bike fit report', PDF_ONLY]
  };
  document.addEventListener('click', function (e) {
    var o = e.target.closest && e.target.closest('[data-open]'), d = o && document.getElementById(o.dataset.open);
    var title = d && d.querySelector('[data-doc-title]');
    if (!title) return;
    var t = UPLOAD_COPY[o.dataset.uploadType] ? o.dataset.uploadType : 'any';
    d.dataset.uploadType = t;
    d.querySelector('.modal-header h2').textContent = UPLOAD_COPY[t][0];
    title.textContent = UPLOAD_COPY[t][1];
    var st = d.querySelector('[data-dz-status]'), inp = d.querySelector('[data-dropzone] input[type="file"]');
    if (st) { st.dataset.dzDefault = UPLOAD_COPY[t][2]; st.textContent = UPLOAD_COPY[t][2]; }
    if (inp) inp.accept = t === 'inbody' ? 'application/pdf,.pdf,image/*,.heic' : 'application/pdf,.pdf';
  }, true);

  // Upload modal: browse or drop a PDF
  document.querySelectorAll('[data-dropzone]').forEach(function (dz) {
    var dzInput = dz.querySelector('input[type="file"]'), dzStatus = dz.querySelector('[data-dz-status]');
    var dzDefault = dzStatus.textContent;
    var dzReset = function () { dz.classList.remove('is-done', 'is-error'); delete dz.dataset.dragging; dzStatus.textContent = dzStatus.dataset.dzDefault || dzDefault; };
    var dzTake = function (f) {
      if (!f) return;
      var pdf = f.type === 'application/pdf' || /\.pdf$/i.test(f.name);
      var scan = (dz.closest('dialog') || dz).dataset.uploadType === 'inbody'; // a body composition scan: a PDF or an image
      var ok = pdf || (scan && (/^image\//.test(f.type) || /\.(png|jpe?g|heic|webp|gif|tiff?|bmp)$/i.test(f.name)));
      dz.classList.toggle('is-done', ok);
      dz.classList.toggle('is-error', !ok);
      dzStatus.textContent = scan
        ? (ok ? f.name + ' attached. We are reading the values now.' : 'Only a PDF or an image (PNG, JPEG, HEIC, WebP, GIF, TIFF or BMP) can be uploaded.')
        : !ok ? 'That file is not a PDF. Choose a PDF file.'
        // A fit on a bike that already has one (the report names the bike) takes its place; the earlier one is kept to compare
        : f.name + ((dz.closest('dialog') || dz).dataset.uploadType === 'bikefit'
          ? ' attached. If you already have a fit on this bike, it is updated and the earlier one is kept to compare.'
          : ' attached. It is also saved to Scans & documents.');
    };
    dz.querySelector('.dz-browse').addEventListener('click', function () { dzInput.value = ''; dzInput.click(); });
    dzInput.addEventListener('change', function () { dzTake(dzInput.files && dzInput.files[0]); });
    ['dragenter', 'dragover'].forEach(function (t) {
      dz.addEventListener(t, function (e) { e.preventDefault(); dz.dataset.dragging = 'true'; });
    });
    dz.addEventListener('dragleave', function (e) { if (!dz.contains(e.relatedTarget)) delete dz.dataset.dragging; });
    dz.addEventListener('drop', function (e) {
      e.preventDefault();
      delete dz.dataset.dragging;
      dzTake(e.dataTransfer && e.dataTransfer.files[0]);
    });
    var up = dz.closest('dialog');
    if (up) up.addEventListener('close', dzReset);
  });

  // Placeholder links (href="#") have no destination yet: clicking does nothing
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href="#"]');
    if (a) e.preventDefault();
  });

  //#pages
  // Theme: a select in the hidden footer (System / Light / Dark), that the account menu and Admin tools change. Remembered per browser.
  // ?theme= in the URL wins on load; choosing in the select replaces it.
  var root = document.documentElement, KEY = 'cd-theme';
  var params = new URLSearchParams(location.search), forced = params.get('theme');
  var saved = null;
  try { saved = localStorage.getItem(KEY); } catch (e) {}
  var choice = forced === 'light' || forced === 'dark' ? forced : (saved === 'light' || saved === 'dark' ? saved : 'system');
  var osLight = window.matchMedia ? matchMedia('(prefers-color-scheme: light)') : null;

  function applyTheme() {
    var t = choice === 'system' ? (osLight && osLight.matches ? 'light' : 'dark') : choice;
    root.dataset.theme = t;
    // The browser bar takes the page colour straight from the theme (the CSS is loaded by now)
    var meta = document.getElementById('theme-color');
    if (meta) meta.setAttribute('content', getComputedStyle(root).getPropertyValue('--color-surface').trim());
  }
  applyTheme();
  if (osLight) osLight.addEventListener('change', function () { if (choice === 'system') applyTheme(); });

  var select = document.getElementById('theme-select');
  if (select) {
    select.value = choice;
    select.addEventListener('change', function () {
      choice = select.value;
      try { localStorage.setItem(KEY, choice); } catch (e) {}
      applyTheme();
      if (forced) { // drop ?theme= so the saved choice applies from now on
        forced = null;
        params.delete('theme');
        history.replaceState(history.state, '', location.pathname + (params.toString() ? '?' + params : '') + location.hash);
        document.querySelectorAll('a[href*="theme="]').forEach(function (a) {
          a.setAttribute('href', a.getAttribute('href').replace(/[?&]theme=(light|dark)/, ''));
        });
      }
    });
  }

  // Keep ?theme= when moving between Passport pages
  if (forced) {
    document.querySelectorAll('a[href*=".html"]').forEach(function (a) {
      var h = a.getAttribute('href');
      if (h.indexOf('theme=') < 0) a.setAttribute('href', h + (h.indexOf('?') < 0 ? '?' : '&') + 'theme=' + forced);
    });
  }
  //#artifact
  //| // Theme: a select in the hidden footer. Dark unless chosen otherwise; System = no data-theme (CSS follows the OS).
  //| var select = document.getElementById('theme-select');
  //| if (select) {
  //|   var saved = null;
  //|   try { saved = localStorage.getItem('cd-theme'); } catch (e) {}
  //|   select.value = saved === 'light' || saved === 'system' ? saved : 'dark';
  //|   select.addEventListener('change', function () {
  //|     var v = select.value;
  //|     if (v === 'system') document.documentElement.removeAttribute('data-theme');
  //|     else document.documentElement.setAttribute('data-theme', v);
  //|     try { localStorage.setItem('cd-theme', v); } catch (e) {}
  //|   });
  //| }
  //#end


  // Menus (Figma: Interactions / Account menu, Admin tools). The hidden selects in .prefs hold the values: choosing sets
  // the select and fires its change event, so the handlers above do the work.
  //  - Account menu (top right, desktop): Profile, Get started, Theme, Language, Log out.
  //  - Admin tools (floating button, bottom right, every size): Theme, Profile (demo profiles), Language, the Avatar
  //    borders feature switch, and the way to the Design System (or back to the web app).
  //  - Mobile: the account rows at the bottom of the menu panel; each choice opens the preference sheet.
  (function () {
    var selects = {};
    [].forEach.call(document.querySelectorAll('.prefs select'), function (s) { selects[s.id.replace('-select', '')] = s; });
    if (!selects.theme) return;
    var account = document.querySelector('.menu .account');
    var root = document.documentElement;
    var CHEV = CD_ICON('chevron-right', 'am-chev text-body-subtle');
    var CHECK = CD_ICON('check', 'am-check dropdown-check');
    var DS_HREF = window.__cdRouter ? '#ds-introduction' : 'design-system.html', APP_HREF = window.__cdRouter ? '#overview' : 'index.html', PROFILE_HREF = window.__cdRouter ? '#profile' : 'profile.html', HELP_HREF = window.__cdRouter ? '#profile/help' : 'profile.html#help';

    // Language: English or Portuguese, remembered. The copy follows it through i18n.js (the app's translation files)
    if (selects.language) {
      try { selects.language.value = localStorage.getItem('cd-lang') || 'en'; } catch (e) {}
      root.lang = selects.language.value;
      selects.language.addEventListener('change', function () {
        try { localStorage.setItem('cd-lang', selects.language.value); } catch (e) {}
        root.lang = selects.language.value;
      });
    }

    function label(s) { var o = s.options[s.selectedIndex]; return o ? o.text : ''; }
    // A second level that is a list of its own instead of a choice of values: the three lists of Admin tools
    var GROUPS = {}, DEEP = {}; // DEEP: a third level, inside a list (WIP features > What's new, Get started: their windows; Onboarding: its steps)
    // What is in the prototype only, in three lists, each for one question. Something new goes in one of them, and leaves it once decided:
    // it becomes part of the app, or is deleted.
    // Experiments: does it stay or not? Only switches, off by default
    var EXPERIMENTS = { group: 'experiments', label: 'Experiments', items: [
      { feature: 'side-nav', label: 'Side navigation', wide: true }, { feature: 'avatar-borders', label: 'Avatar borders' },
      { feature: 'chat-groups', label: 'Chat groups' }, { feature: 'chat-serif', label: 'Serif chat text' }
    ] };
    // WIP features: what is still being designed. The Workout example is in the web app only: listed where its dialog exists (workout.js)
    var WIP = { group: 'wip', label: 'WIP features', items: [
      { deep: 'whats-new', label: 'What\u2019s new', items: [{ open: 'whats-new-modal', label: 'One feature (version 1)' }, { open: 'whats-new-modal-2', label: 'One feature (version 2)' },
        { open: 'whats-new-tour', label: 'Several features' }, { open: 'status-modal', label: 'Status update' }] },
      { deep: 'get-started', label: 'Get started', items: [{ open: 'get-started-tour', label: 'Tour' }, { open: 'get-started-list', label: 'Checklist' },
        { divider: true }, { feature: 'get-started', label: 'Show in the web app' }] },
      { deep: 'onboarding', label: 'Onboarding', items: ['Connect', 'Your profile', 'Your baseline', 'Your target', 'Your riding style', 'Your physical needs', 'Your training week', 'Your training plan'].map(function (l, i) {
        return { href: (window.__cdRouter ? '#onboarding/' : 'onboarding.html#') + (i + 1), n: i + 1, label: l };
      }) }
    ].concat(document.getElementById('workout-modal') ? [{ deep: 'workout', label: 'Workout example', items: [['done', 'Done'], ['mountain', 'Mountain ride'], ['planned', 'Planned'], ['missed', 'Missed'], ['indoor', 'Indoor race'], ['nopower', 'Without power']].map(function (w) { return { open: 'workout-modal', workout: w[0], label: w[1] }; }) }] : [], [
      { feature: 'notifications', label: 'Notifications' }
    ]) };
    // Example states: how does it look when…? Pages that are done, with other data
    var STATES = { group: 'states', label: 'Example states', items: (window.cdLab && !window.CD_P ? [
      { deep: 'lab', label: 'Lab tests', items: Object.keys(window.cdLab.sets).map(function (k) { return { pick: k, label: window.cdLab.sets[k].label }; }) }, // which reports the rider has (lab-data.js)
      { deep: 'lab-read', label: 'Upload a lab test', items: Object.keys(window.cdLab.cases).map(function (k) { return { pick: k, label: window.cdLab.cases[k] }; }) } // what is read in the next one: opens Upload test with an example file
    ] : []).concat(window.cdVo2 && window.cdVo2.has() ? [
      { href: window.__cdRouter ? '#vo2-scenarios' : 'vo2-scenarios.html', label: 'VO2 max scenarios' } // its page in each state (vo2-scenarios.js)
    ] : [], [
      { feature: 'vo2-ask', label: 'VO2 max question' }
    ]) };
    // A group's entries: a divider, a third level, a link, a dialog to open or a feature switch (the menu stays open when it is used)
    function groupItems(key, cls, role, sheet, list) {
      return (list || GROUPS[key].items).map(function (g) {
        if (g.wide && sheet) return ''; // it changes nothing on phones and tablets
        if (g.divider) return '<span class="dropdown-divider" role="separator"></span>';
        if (g.deep) {
          DEEP[g.deep] = g;
          return '<button class="' + (sheet ? 'sheet-row' : cls) + '" type="button"' + (role ? ' role="' + role + '" aria-haspopup="menu" aria-expanded="false"' : '') + ' data-deep="' + g.deep + '"><span>' + g.label + '</span>' + CHEV + '</button>';
        }
        if (g.pick) return '<button class="' + cls + '" type="button" role="' + (role ? 'menuitemradio' : 'radio') + '" aria-checked="' + window.cdLab.picked(g.pick) + '" data-pick="' + g.pick + '">' + CHECK + '<span>' + g.label + '</span></button>';
        if (g.href) return '<a class="' + cls + '"' + (role ? ' role="' + role + '"' : '') + ' href="' + g.href + '"><span>' + (g.n ? '<span class="text-body-subtle">' + g.n + '.</span> ' : '') + g.label + '</span></a>';
        if (g.feature) return sheet
          ? '<button class="sheet-row" type="button" role="switch" aria-checked="false" data-feature="' + g.feature + '"><span>' + g.label + '</span><span class="switch" aria-hidden="true"><span></span></span></button>'
          : '<button class="' + cls + '" type="button" role="menuitemcheckbox" aria-checked="false" data-feature="' + g.feature + '"><span>' + g.label + '</span><span class="switch-sm" aria-hidden="true"><span></span></span></button>';
        return '<button class="' + cls + '" type="button"' + (role ? ' role="' + role + '"' : '') + ' aria-haspopup="dialog" data-open-dialog="' + g.open + '"' + (g.workout ? ' data-workout="' + g.workout + '"' : '') + '><span>' + g.label + '</span></button>';
      }).join('');
    }
    function options(s, cls, role) {
      return [].map.call(s.options, function (o) {
        return '<button class="' + cls + '" type="button" role="' + role + '" data-value="' + o.value + '" aria-checked="' + (o.value === s.value) + '">' + CHECK + '<span>' + o.text + '</span></button>';
      }).join('');
    }
    function sync() {
      document.querySelectorAll('.sheet-row[data-sel]').forEach(function (r) { r.querySelector('.sheet-val').textContent = label(selects[r.dataset.sel]); });
      document.querySelectorAll('[data-feature]').forEach(function (b) {
        var on = featureOn(b.dataset.feature);
        b.setAttribute('aria-checked', String(on));
        b.querySelector('.switch, .switch-sm').setAttribute('aria-checked', String(on));
      });
    }
    // While the Device preview is open, Admin tools sits outside the frame and its choices also apply to the page in it
    var previewWin = function () {
      var p = document.getElementById('device-preview');
      try { return p && p.open ? p.querySelector('iframe').contentWindow : null; } catch (e) { return null; }
    };
    function choose(s, v) {
      if (s.value === v) return;
      var w = previewWin();
      if (w) {
        try { var fs = w.document.getElementById(s.id); if (fs) { fs.value = v; fs.dispatchEvent(new Event('change')); } } catch (e) {}
        if (s.id === 'profile-select') { s.value = v; sync(); return; } // the outer page follows when the preview closes
      }
      s.value = v;
      s.dispatchEvent(new Event('change'));
      sync();
    }
    // The switches of Admin tools' three lists
    function featureOn(f) {
      if (f === 'chat-groups') return root.dataset.chatGroups === 'on';
      if (f === 'chat-serif') return root.dataset.chatFont === 'serif';
      if (f === 'notifications') return root.dataset.notifications === 'on';
      if (f === 'get-started') return root.dataset.getStarted !== 'off';
      if (f === 'vo2-ask') return root.dataset.vo2Ask !== 'off';
      if (f === 'side-nav') return root.dataset.nav === 'side';
      return root.dataset.avatarBorders === 'on';
    }
    function toggleFeature(f) {
      if (f === 'side-nav') { // the page in the Device preview follows
        var nav = !featureOn(f), vw = previewWin();
        try { localStorage.setItem('cd-nav', nav ? 'side' : 'top'); } catch (e) {}
        window.cdSideNav(nav);
        try { if (vw) vw.cdSideNav(nav); } catch (e) {}
        sync();
        return;
      }
      if (f === 'chat-groups') { // Coach's list is drawn again (coach.js), in the Device preview too
        var con = !featureOn(f);
        try { localStorage.setItem('cd-chat-groups-on', con ? 'on' : 'off'); } catch (e) {}
        [window, previewWin()].forEach(function (w) {
          try { if (w) { w.document.documentElement.dataset.chatGroups = con ? 'on' : 'off'; w.dispatchEvent(new Event('cd-chat-groups')); } } catch (e) {}
        });
        sync();
        return;
      }
      if (f === 'chat-serif') { // the page in the Device preview follows
        var son = !featureOn('chat-serif'), sw = previewWin();
        [root, sw && sw.document.documentElement].forEach(function (r) { if (r) { if (son) r.dataset.chatFont = 'serif'; else delete r.dataset.chatFont; } });
        try { localStorage.setItem('cd-chat-font', son ? 'serif' : 'sans'); } catch (e) {}
        sync();
        return;
      }
      if (f === 'vo2-ask') { // the question about the estimate, on the VO2 max page (detail.js). Turning it on asks again
        var von = !featureOn(f);
        [window, previewWin()].forEach(function (w) {
          try { if (w) { w.document.documentElement.dataset.vo2Ask = von ? 'on' : 'off'; if (von) w.cdVo2.setAnswer(null); w.dispatchEvent(new Event('cd-vo2-ask')); } } catch (e) {}
        });
        sync();
        return;
      }
      if (f === 'get-started') {
        var gs = !featureOn(f), gw = previewWin();
        window.cdGetStarted.show(gs);
        try { if (gw) gw.cdGetStarted.show(gs); } catch (e) {}
        sync();
        return;
      }
      if (f === 'notifications') {
        var non = !featureOn('notifications');
        root.dataset.notifications = non ? 'on' : 'off';
        try { localStorage.setItem('cd-notifications', non ? 'on' : 'off'); } catch (e) {}
        var nw = previewWin();
        try { if (nw) nw.document.documentElement.dataset.notifications = non ? 'on' : 'off'; } catch (e) {}
        var nm = document.getElementById('notif-menu'); if (nm) nm.hidden = true;
        window.dispatchEvent(new Event('resize')); // the bell finds its place once it shows
        sync();
        return;
      }
      setFeature(!featureOn(f));
    }
    function setFeature(on) {
      root.dataset.avatarBorders = on ? 'on' : 'off';
      try { localStorage.setItem('cd-avatar-borders', on ? 'on' : 'off'); } catch (e) {}
      if (window.cdApplyBorder) window.cdApplyBorder();
      var w = previewWin();
      try { if (w) { w.document.documentElement.dataset.avatarBorders = on ? 'on' : 'off'; if (w.cdApplyBorder) w.cdApplyBorder(); } } catch (e) {}
      sync();
    }

    // One dropdown with a second level for each select. entries: { select }, { href, label, cls }, { feature, label },
    // { logout }, { divider }. Second levels open on the side with room (preferring the left), hover switches right away.
    function dropdown(trigger, id, cls, entries) {
      var menu = document.createElement('div');
      menu.className = cls + ' dropdown';
      menu.id = id;
      menu.setAttribute('role', 'menu');
      menu.hidden = true;
      menu.innerHTML = entries.map(function (e) {
        if (e.divider) return '<span class="dropdown-divider" role="separator"></span>';
        if (e.select) return '<button class="dropdown-item am-item" type="button" role="menuitem" aria-haspopup="menu" aria-expanded="false" data-sel="' + e.select + '"><span>' + selects[e.select].dataset.label + '</span>' + CHEV + '</button>';
        if (e.group) { GROUPS[e.group] = e; return '<button class="dropdown-item am-item" type="button" role="menuitem" aria-haspopup="menu" aria-expanded="false" data-sel="' + e.group + '"><span>' + e.label + '</span>' + CHEV + '</button>'; }
        if (e.href) return '<a class="dropdown-item am-item' + (e.cls ? ' ' + e.cls : '') + '" role="menuitem" href="' + e.href + '"><span>' + e.label + '</span></a>';
        if (e.feature) return '<button class="dropdown-item am-item" type="button" role="menuitemcheckbox" aria-checked="false" data-feature="' + e.feature + '"><span>' + e.label + '</span><span class="switch-sm" aria-hidden="true"><span></span></span></button>';
        if (e.open) return '<button class="dropdown-item am-item' + (e.cls ? ' ' + e.cls : '') + '" type="button" role="menuitem" aria-haspopup="dialog" data-open-dialog="' + e.open + '"><span>' + e.label + '</span></button>';
        if (e.logout) return '<button class="dropdown-item am-item dropdown-item-danger" type="button" role="menuitem" data-logout><span>Log out</span></button>';
        return '';
      }).join('') + '<div class="am-sub dropdown" role="menu" hidden></div>';
      trigger.after(menu);
      trigger.setAttribute('aria-haspopup', 'menu');
      trigger.setAttribute('aria-controls', id);
      trigger.setAttribute('aria-expanded', 'false');
      var sub = menu.querySelector('.am-sub'), subFor = null, hoverT;
      var items = function () { return [].slice.call(menu.querySelectorAll('.am-item[data-sel]')); };

      // Third level: inside the second, next to the item that opened it
      var deep = null, deepT;
      function openDeep(item, focus) {
        clearTimeout(deepT);
        if (!deep || deep.cdItem !== item) {
          closeDeep();
          deep = document.createElement('div');
          deep.className = 'am-sub am-deep dropdown';
          deep.setAttribute('role', 'menu');
          deep.setAttribute('aria-label', DEEP[item.dataset.deep].label);
          deep.innerHTML = groupItems(null, 'dropdown-item am-opt', 'menuitem', false, DEEP[item.dataset.deep].items);
          deep.cdItem = item;
          sub.appendChild(deep);
          sync(); // its switches
          item.setAttribute('aria-expanded', 'true');
          window.cdPlaceSub(deep, item, 'left');
        }
        if (focus) deep.querySelector('.am-opt').focus();
      }
      function closeDeep() {
        clearTimeout(deepT);
        if (!deep) return;
        deep.cdItem.setAttribute('aria-expanded', 'false');
        deep.remove();
        deep = null;
      }
      function openSub(key, focus) {
        clearTimeout(hoverT);
        if (key === subFor && !sub.hidden) { if (focus) firstOpt().focus(); return; } // already open: no replay
        var item = menu.querySelector('.am-item[data-sel="' + key + '"]');
        items().forEach(function (b) { b.setAttribute('aria-expanded', String(b === item)); });
        closeDeep();
        sub.innerHTML = GROUPS[key] ? groupItems(key, 'dropdown-item am-opt', 'menuitem') : options(selects[key], 'dropdown-item am-opt', 'menuitemradio');
        sub.hidden = false;
        sync(); // the switches of a group
        window.cdPlaceSub(sub, item, 'left'); // first option on the item's line; to the left unless there is no room
        subFor = key;
        if (focus) firstOpt().focus();
      }
      function firstOpt() { return sub.querySelector('[aria-checked="true"]') || sub.querySelector('.am-opt'); } // the chosen value, or the first entry of a group
      function closeSub() {
        clearTimeout(hoverT);
        closeDeep();
        sub.hidden = true;
        subFor = null;
        items().forEach(function (b) { b.setAttribute('aria-expanded', 'false'); });
      }
      function setOpen(open, focus) {
        if (open === !menu.hidden) return;
        closeSub();
        menu.hidden = !open;
        trigger.setAttribute('aria-expanded', String(open));
        if (open) sync();
        if (open && focus) menu.querySelector('.am-item').focus();
      }

      trigger.addEventListener('click', function (e) {
        e.stopPropagation();
        document.querySelectorAll('.account-menu, .admin-menu').forEach(function (m) { if (m !== menu && !m.hidden) m.dispatchEvent(new Event('cd-close')); });
        setOpen(menu.hidden, e.detail === 0);
      });
      menu.addEventListener('cd-close', function () { setOpen(false); });
      menu.addEventListener('click', function (e) {
        e.stopPropagation();
        var opt = e.target.closest('.am-opt');
        if (opt && opt.tagName === 'A') { setOpen(false); return; } // a link in a group navigates on its own
        if (opt && opt.dataset.deep) { openDeep(opt, e.detail === 0); return; }
        if (opt && opt.dataset.pick) { setOpen(false); window.cdLab.show(opt.dataset.pick); return; } // the page loads again
        if (opt && opt.dataset.openDialog) { setOpen(false); cdOpenDialog(document.getElementById(opt.dataset.openDialog), trigger); return; }
        if (opt && opt.dataset.feature) { toggleFeature(opt.dataset.feature); return; } // the menu stays open
        if (opt) { var s = selects[subFor]; setOpen(false); trigger.focus(); choose(s, opt.dataset.value); return; }
        var item = e.target.closest('.am-item');
        if (!item) return;
        if (item.tagName === 'A') { setOpen(false); return; } // links navigate on their own
        if (item.hasAttribute('data-logout')) { setOpen(false); return; } // prototype: nothing to log out of
        if (item.dataset.feature) { toggleFeature(item.dataset.feature); return; } // the menu stays open
        if (item.dataset.openDialog) { setOpen(false); cdOpenDialog(document.getElementById(item.dataset.openDialog), trigger); return; }
        openSub(item.dataset.sel, e.detail === 0);
      });
      var canHover = window.matchMedia ? matchMedia('(hover: hover)') : { matches: false }, lastX = 0;
      menu.addEventListener('mousemove', function (e) { lastX = e.clientX; });
      menu.addEventListener('mouseover', function (e) {
        if (!canHover.matches) return;
        if (sub.contains(e.target)) {
          clearTimeout(hoverT);
          clearTimeout(deepT);
          var o = e.target.closest('.am-opt'), at = deep ? deep.cdItem : null;
          if (!o || (deep && deep.contains(o)) || o === at) return;
          var goDeep = function () { if (o.dataset.deep) openDeep(o); else closeDeep(); };
          if (deep && window.cdHeadingInto(deep, e, lastX)) deepT = setTimeout(goDeep, 160); else goDeep();
          return;
        }
        var item = e.target.closest('.am-item');
        if (!item) return;
        var key = item.dataset.sel || null;
        clearTimeout(hoverT);
        if (key === subFor) return;
        var go = function () { if (!key) closeSub(); else openSub(key); };
        if (window.cdHeadingInto(sub, e, lastX)) hoverT = setTimeout(go, 160); else go();
      });
      menu.addEventListener('keydown', function (e) {
        var inDeep = !!deep && deep.contains(e.target), inSub = sub.contains(e.target);
        var list = [].slice.call(inDeep ? deep.querySelectorAll('.am-opt') : inSub ? sub.querySelectorAll('.am-opt') : menu.querySelectorAll('.am-item'))
          .filter(function (el) { return el.offsetParent !== null && (inDeep || !deep || !deep.contains(el)); }); // skip the link hidden in this context
        var k = list.indexOf(e.target);
        if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
          e.preventDefault();
          list[(k + (e.key === 'ArrowDown' ? 1 : list.length - 1) + list.length) % list.length].focus();
        } else if (!inSub && e.key === 'ArrowLeft' && e.target.dataset.sel) {
          e.preventDefault();
          openSub(e.target.dataset.sel, true);
        } else if (inSub && !inDeep && e.key === 'ArrowLeft' && e.target.dataset.deep) {
          e.preventDefault();
          openDeep(e.target, true);
        } else if (inDeep && (e.key === 'ArrowRight' || e.key === 'Escape')) {
          e.preventDefault();
          e.stopPropagation();
          var from = deep.cdItem;
          closeDeep();
          from.focus();
        } else if (inSub && (e.key === 'ArrowRight' || e.key === 'Escape')) {
          e.preventDefault();
          e.stopPropagation();
          var back = menu.querySelector('.am-item[data-sel="' + subFor + '"]');
          closeSub();
          back.focus();
        }
      });
      document.addEventListener('click', function () { setOpen(false); });
      document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !menu.hidden) { setOpen(false); trigger.focus(); } });
      return menu;
    }

    // Account menu (desktop)
    var ACCOUNT = [
      { href: PROFILE_HREF, label: 'Profile' }, { open: 'get-started-list', label: 'Get started', cls: 'gs-only' }, { select: 'theme' }, { select: 'language' }, { href: HELP_HREF, label: 'Help' }, { divider: true }, { logout: true }
    ];
    if (account) dropdown(account, 'account-menu', 'account-menu', ACCOUNT);

    // Side navigation (Admin tools > Experiments, off by default): from 1024px, a narrow rail on the left in place of the top
    // menu, and the page in a panel with a frame around it (prototype.css). The logo mark, the sections, then Get started and the
    // bell when they are on, and the avatar, which opens the account menu (the name and FTP on top, since the rail has no room for
    // them). Every icon has a tooltip. Not in the Design System pages or the onboarding; phones and tablets keep the header and
    // the tab bar.
    var sideNav = null, sideEnd = null, sideSlots = [], sideOn = false;
    if (account) {
      var esc0 = function (t) { return String(t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
      var tip = function (t, hide, keep) { return '<span class="side-nav-tip tooltip"' + (hide ? ' aria-hidden="true"' : '') + (keep ? ' translate="no"' : '') + '>' + esc0(t) + '</span>'; };
      sideNav = document.createElement('nav');
      sideNav.className = 'side-nav';
      sideNav.setAttribute('aria-label', 'Main');
      sideNav.innerHTML = '<a class="side-nav-logo" href="' + APP_HREF + '" aria-label="CD Coach home"><img src="assets/logo-mark.svg" width="32" height="24" alt=""></a>' +
        '<div class="side-nav-list">' + SECTIONS.map(function (s) {
          var icon = s.key === 'coach' ? '<span class="nav-coach">' + CD_ICON(s.key) + '</span>' : CD_ICON(s.key);
          return '<a class="side-nav-item" href="' + s.href + '"' + (s.key === SECTION ? ' aria-current="page"' : '') + ' aria-label="' + s.label + '">' + icon + tip(s.label, true) + '</a>';
        }).join('') + '</div><div class="side-nav-end"></div>';
      sideEnd = sideNav.querySelector('.side-nav-end');
      var who = account.querySelector('.name'), ftp = account.querySelector('.ftp');
      var acc = document.createElement('button');
      acc.type = 'button';
      acc.className = 'side-nav-account';
      acc.setAttribute('aria-label', 'Account');
      acc.appendChild(account.querySelector('.cd-avatar').cloneNode(true));
      acc.insertAdjacentHTML('beforeend', tip(who ? who.textContent : 'Account', true, true));
      sideEnd.appendChild(acc);
      document.body.insertBefore(sideNav, document.querySelector('.page')); // before the page, so the keyboard gets to it first
      showNewChats();
      var sideMenu = dropdown(acc, 'side-account-menu', 'account-menu side-account-menu', ACCOUNT);
      sideMenu.insertAdjacentHTML('afterbegin', '<div class="side-account-head"><span class="side-account-name" translate="no">' + esc0(who ? who.textContent : '') + '</span>' +
        (ftp ? '<span class="side-account-ftp">' + esc0(ftp.textContent) + '</span>' : '') + '</div><span class="dropdown-divider" role="separator"></span>');
      // The panel's fill (under the page), its edge with the frame around it (over it), and the frame's top for the status bar
      ['page-panel', 'page-frame', 'page-edge'].forEach(function (c) { var d = document.createElement('div'); d.className = c; d.setAttribute('aria-hidden', 'true'); document.body.appendChild(d); });
    }
    // Get started and the bell live in the top menu; with the rail on they move into it, above the avatar, each with its
    // tooltip, and go back when the rail is off or the window narrows.
    var navWide = window.matchMedia('(min-width: 1024px)');
    function applyNav() {
      var side = !!sideNav && root.dataset.nav === 'side' && navWide.matches, header = document.querySelector('.menu');
      if (side === sideOn) return;
      sideOn = side;
      [['.gs-btn', 'Get started'], ['.notif-btn', 'Notifications']].forEach(function (x) {
        var el = document.querySelector(x[0]);
        if (!el) return;
        if (!side) { header.appendChild(el); return; }
        var slot = document.createElement('span');
        slot.className = 'side-nav-slot';
        slot.innerHTML = tip(x[1], true);
        slot.prepend(el);
        sideEnd.insertBefore(slot, sideEnd.querySelector('.side-nav-account'));
        sideSlots.push(slot);
      });
      var bell = document.getElementById('notif-menu'), gs = document.querySelector('.gs-btn');
      if (bell) (side ? sideEnd : header).appendChild(bell);
      if (gs) gs.title = side ? '' : 'Get started'; // the tooltip says it
      if (!side) { sideSlots.forEach(function (s) { s.remove(); }); sideSlots = []; }
      window.dispatchEvent(new Event('resize')); // the charts, the map, the bell and Get started find their place again
    }
    applyNav();
    navWide.addEventListener('change', applyNav);
    window.cdSideNav = function (on) {
      if (on) root.dataset.nav = 'side'; else delete root.dataset.nav;
      applyNav();
    };

    // Admin tools: a floating button in the bottom right corner, on every page and size
    var admin = document.createElement('button');
    admin.type = 'button';
    admin.className = 'admin-btn btn btn-lg btn-secondary btn-icon-end';
    admin.innerHTML = 'Admin tools ' + CD_ICON('settings');
    document.body.appendChild(admin);
    dropdown(admin, 'admin-menu', 'admin-menu', [
      EXPERIMENTS, WIP, STATES, { divider: true },
      { select: 'theme' }, { select: 'profile' }, { select: 'language' }, { divider: true },
      { href: DS_HREF, label: 'Go to Coach DS', cls: 'app-only' }, { href: APP_HREF, label: 'Go to web app', cls: 'ds-only' }
    ]);
    sync();

    // Phones and tablets: the account (header avatar) and Admin tools open as bottom sheets with two levels. The first
    // level lists the rows; a row with choices slides in its options, with a back button (Design System > Bottom sheet).
    var CHEV_R = CD_ICON('chevron-right', 'text-body-subtle');
    function sheetMenu(id, label, entries, head) {
      var d = document.createElement('dialog');
      d.className = 'sheet sheet-menu';
      d.id = id;
      d.setAttribute('aria-label', label);
      d.innerHTML = '<div class="sheet-level" data-level="root">' + (head || '') + entries.map(function (e) {
          if (e.divider) return '<span class="dropdown-divider my-2" role="separator"></span>';
          if (e.select) return '<button class="sheet-row" type="button" data-sel="' + e.select + '"><span>' + selects[e.select].dataset.label + '</span><span class="sheet-val"></span>' + CHEV_R + '</button>';
          if (e.group) { GROUPS[e.group] = e; return '<button class="sheet-row" type="button" data-group="' + e.group + '"><span>' + e.label + '</span>' + CHEV_R + '</button>'; }
          if (e.href) return '<a class="sheet-row' + (e.cls ? ' ' + e.cls : '') + '" href="' + e.href + '"><span>' + e.label + '</span></a>'; // a link: no chevron (Figma)
          if (e.feature) return '<button class="sheet-row" type="button" role="switch" aria-checked="false" data-feature="' + e.feature + '"><span>' + e.label + '</span><span class="switch" aria-hidden="true"><span></span></span></button>';
          if (e.open) return '<button class="sheet-row' + (e.cls ? ' ' + e.cls : '') + '" type="button" aria-haspopup="dialog" data-open-dialog="' + e.open + '"><span>' + e.label + '</span></button>'; // opens a modal: no chevron
          if (e.logout) return '<button class="sheet-row sheet-item-danger" type="button" data-logout><span>Log out</span></button>';
          return '';
        }).join('') + '</div>' +
        '<div class="sheet-level" data-level="sub" hidden><div class="sheet-sub-head"><button class="icon-btn sheet-back" type="button" aria-label="Back">' + CD_ICON('chevron-left', 'text-body-subtle') + '</button>' +
        '<h2 class="sheet-title"></h2><span aria-hidden="true"></span></div><div class="sheet-list" role="radiogroup"></div></div>';
      document.body.appendChild(d);
      var root = d.querySelector('[data-level="root"]'), subLevel = d.querySelector('[data-level="sub"]'), list = subLevel.querySelector('.sheet-list'), subFor = null;
      var showLevel = function (lvl, back) {
        root.hidden = lvl !== root; subLevel.hidden = lvl !== subLevel;
        lvl.classList.remove('is-in', 'is-back'); void lvl.offsetWidth; lvl.classList.add(back ? 'is-back' : 'is-in');
      };
      var groupIn = null, deepIn = null;
      function group(key, back) {
        groupIn = key;
        deepIn = null;
        subLevel.querySelector('.sheet-title').textContent = GROUPS[key].label;
        list.setAttribute('role', 'group');
        list.innerHTML = groupItems(key, 'sheet-item sheet-opt', null, true);
        sync();
        showLevel(subLevel, back);
      }
      d.addEventListener('click', function (e) {
        if (e.target === d) { closeModal(d); return; } // backdrop
        var row = e.target.closest('.sheet-row'), opt = e.target.closest('.sheet-opt');
        if (e.target.closest('.sheet-back')) { if (deepIn) group(deepIn, true); else showLevel(root, true); return; }
        if (opt && opt.tagName === 'A') { closeModal(d); return; } // a link in a group navigates on its own
        if (opt && opt.dataset.openDialog) { closeModal(d); cdOpenDialog(document.getElementById(opt.dataset.openDialog), d.cdOpener); return; }
        if (opt && opt.dataset.pick) { closeModal(d); window.cdLab.show(opt.dataset.pick); return; }
        if (opt) { closeModal(d); choose(selects[subFor], opt.dataset.value); return; }
        if (!row) return;
        if (row.tagName === 'A' || row.hasAttribute('data-logout')) { closeModal(d); return; }
        if (row.dataset.feature) { toggleFeature(row.dataset.feature); return; }
        if (row.dataset.openDialog) { closeModal(d); cdOpenDialog(document.getElementById(row.dataset.openDialog), d.cdOpener); return; }
        if (row.dataset.group) { group(row.dataset.group); return; } // a list of its own (Experiments, WIP features, Example states), not a choice
        if (row.dataset.deep) { // a third level (WIP features > What's new, Onboarding): Back goes to the second
          deepIn = groupIn;
          subLevel.querySelector('.sheet-title').textContent = DEEP[row.dataset.deep].label;
          list.innerHTML = groupItems(null, 'sheet-item sheet-opt', null, true, DEEP[row.dataset.deep].items);
          sync();
          showLevel(subLevel);
          return;
        }
        var s = selects[subFor = row.dataset.sel];
        subLevel.querySelector('.sheet-title').textContent = s.dataset.label;
        list.setAttribute('role', 'radiogroup');
        list.innerHTML = options(s, 'sheet-item sheet-opt', 'radio');
        showLevel(subLevel);
      });
      d.addEventListener('cancel', function (e) { e.preventDefault(); closeModal(d); });
      d.addEventListener('close', function () { root.hidden = false; subLevel.hidden = true; deepIn = null; });
      return d;
    }
    var mobile = window.matchMedia('(max-width: 1023px)');
    var openSheet = function (d) { sync(); cdOpenDialog(d); };
    var accountSheet = sheetMenu('account-sheet', 'Account', [
      { href: PROFILE_HREF, label: 'Profile' }, { open: 'get-started-list', label: 'Get started', cls: 'gs-only' }, { select: 'theme' }, { select: 'language' }, { href: HELP_HREF, label: 'Help' }, { divider: true }, { logout: true }
    ], '<h2 class="sheet-title">Account</h2>' + (account ? '<div class="sheet-who">' + account.querySelector('.account-name').innerHTML + '</div>' : ''));
    var adminSheet = sheetMenu('admin-sheet', 'Admin tools', [
      EXPERIMENTS, WIP, STATES, { divider: true },
      { select: 'theme' }, { select: 'profile' }, { select: 'language' }, { divider: true },
      { href: DS_HREF, label: 'Go to Coach DS', cls: 'app-only' }, { href: APP_HREF, label: 'Go to web app', cls: 'ds-only' }
    ], '<h2 class="sheet-title">Admin tools</h2>');
    // Design System > Bottom sheet: buttons that open these sheets as a demo
    document.addEventListener('click', function (e) {
      var b = e.target.closest('[data-open-sheet]'), d = b && document.getElementById(b.dataset.openSheet);
      if (d) openSheet(d);
    });
    var accountMobile = document.querySelector('.account-mobile');
    if (accountMobile) accountMobile.addEventListener('click', function () { openSheet(accountSheet); });
    // Admin tools: on phones and tablets the same button opens the sheet instead of the dropdown
    admin.addEventListener('click', function (e) {
      if (!mobile.matches) return;
      e.stopImmediatePropagation();
      openSheet(adminSheet);
    }, true);
    sync();
  })();
})();
