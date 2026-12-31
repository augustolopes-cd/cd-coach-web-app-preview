// Scans & documents (Figma: Passport - Documents): every PDF the rider has uploaded, newest first.
// InBody scan reports (one per scan) and bike fit reports, for the profile in use. Download is a placeholder in the prototype.
// A file attached in "Upload document" is added to the top of the list. A lab test's report also gets its values checked
// (lab-check.js): until the rider saves them there is no test, and its row here has the button to do it.
// A list, not cards: a document doesn't open. Each row has a More menu (delete.js): Delete asks first, then the row goes. Phones: Download moves into the menu too.
// Deleting a bike fit report deletes its fit (Bike fit), and deleting the fit deletes its report.
(function () {
  var list = document.querySelector('[data-docs]');
  if (!list) return;
  var TODAY = '2026-11-23'; // same "today" as the detail pages
  var P = window.CD_P;
  var FIRST = P ? P.name.split(' ')[0] : 'Augusto';
  // Augusto (default profile): the scan dates in detail.js (SCANS) and the bike fits in bike-fit.js
  var SCAN_DATES = P ? (P.detail.scans || []).map(function (s) { return s[0]; }) : [
    '2025-06-14', '2025-09-13', '2025-11-15', '2026-01-17', '2026-03-14', '2026-05-09', '2026-06-27',
    '2026-08-01', '2026-08-29', '2026-09-19', '2026-10-10', '2026-10-24', '2026-11-09'
  ];
  // [fit, its report]: the fit ids are bike-fit.js's (FITS) and profiles.js's. The gravel bike has three fits, one report each
  var FIT_DOCS = P ? Object.keys(P.fits || {}).map(function (k) { return [k, P.fits[k].doc]; }) : [
    ['kickr', 'Bike-Fit-Augusto-16-11-2026.pdf'], ['gravel', 'Bike-Fit-Augusto-30-10-2026.pdf'], ['gravel', 'Bike-Fit-Augusto-08-03-2026.pdf'],
    ['gravel', 'Bike-Fit-Augusto-22-11-2025.pdf'], ['tt', 'Bike-Fit-Augusto-18-09-2026.pdf'], ['wattbike', 'Bike-Fit-Augusto-22-08-2026.pdf'],
    ['mtb', 'Bike-Fit-Augusto-02-03-2026.pdf'], ['road', 'Bike-Fit-Augusto-14-06-2025.pdf']
  ];
  // Lab tests (lab-data.js): each test's report; deleting the report deletes the test. A report that isn't a test yet (its
  // values weren't saved, or none were found) is kept here, and says so. One uploaded here goes by its own id
  // vo2: a VO2 max test, kept in vo2.js with the rider's other values, so it is deleted there
  var LAB = window.cdLab, LAB_TYPES = { lactate: 'Lactate test', sweat: 'Sweat test', vo2: 'VO2 max test' };
  var labDoc = function (t) {
    return { vo2: t.kind === 'vo2', id: t.uploaded ? t.id : t.doc, type: LAB_TYPES[t.kind || t.guess] || 'Lab test', date: t.uploaded || t.date, name: t.doc, when: t.uploaded ? 'just now' : null,
      report: t.id, lab: LAB.readable(t) ? t.id : null, wait: LAB.readable(t) ? null : t.read && t.read !== 'empty' ? 'check' : 'fill' };
  };
  var dmy = function (iso) { var p = iso.split('-'); return p[2] + '-' + p[1] + '-' + p[0]; };
  // id: what a delete remembers (delete.js). The rider's own documents use their file name, as Bike fit does for its
  // report; one uploaded here gets an id of its own, so two files with the same name are two documents
  var newest = function (a, b) { return a.date < b.date ? 1 : a.date > b.date ? -1 : 0; };
  var docs = SCAN_DATES.map(function (d) { var n = 'InBody-CD-Relatório-' + FIRST + '-' + dmy(d) + '.pdf'; return { id: n, type: 'InBody', date: d, name: n }; })
    .concat(FIT_DOCS.map(function (f) { var m = f[1].match(/(\d\d)-(\d\d)-(\d{4})\.pdf$/); return { id: f[1], type: 'Bike fit', date: m[3] + '-' + m[2] + '-' + m[1], name: f[1], fit: f[0] }; }))
    .concat(LAB ? LAB.docs().map(labDoc) : [])
    .sort(newest);
  // A VO2 max test added or deleted on its page or here, or another VO2 max scenario (vo2.js)
  window.addEventListener('cd-vo2', function () {
    var now = LAB ? LAB.docs().filter(function (t) { return t.kind === 'vo2'; }).map(labDoc) : [];
    docs = now.concat(docs.filter(function (d) { return !d.vo2 && !now.some(function (n) { return n.report === d.report; }); })).sort(newest);
    render();
  });
  var uploads = 0;

  function ago(iso) {
    var d = Math.round((Date.parse(TODAY) - Date.parse(iso)) / 864e5);
    if (d < 1) return 'just now';
    if (d < 2) return 'yesterday';
    if (d < 7) return d + ' days ago';
    if (d < 30) { var w = Math.floor(d / 7); return w === 1 ? 'a week ago' : w + ' weeks ago'; }
    if (d < 365) { var mo = Math.floor(d / 30.4); return mo <= 1 ? 'a month ago' : mo + ' months ago'; }
    var y = Math.floor(d / 365); return y === 1 ? 'a year ago' : y + ' years ago';
  }
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var DL = CD_ICON('download');
  var gone = function (d) { return window.cdDeleted && (cdDeleted.has('doc', d.id) || (d.fit && cdDeleted.has('fit', d.fit)) || (d.lab && cdDeleted.has('lab', d.lab))); };
  // A row: the file's name, its kind, when it was uploaded, Download and More. Nothing opens, so it isn't a card. A lab test's
  // report that isn't a test yet says so under its name, with the button to fix it
  function row(doc) {
    return '<li class="doc-row" data-doc="' + esc(doc.id) + '"><p class="doc-row-name" translate="no">' + esc(doc.name) + '</p>' +
      '<div class="doc-row-info"><span>' + doc.type + '</span><span>Uploaded ' + (doc.when || ago(doc.date)) + '</span></div>' +
      '<div class="doc-row-act"><a class="btn btn-md btn-secondary btn-icon-end max-sm:hidden" href="#" aria-label="Download ' + esc(doc.name) + '">Download ' + DL + '</a>' +
        '<span class="del-more relative"><button class="icon-btn" type="button" aria-haspopup="menu" aria-expanded="false" aria-label="More actions for ' + esc(doc.name) + '" data-doc-more>' + CD_ICON('more', 'text-body-subtle') + '</button></span></div>' +
      (doc.wait ? '<div class="doc-row-note"><p>' + (doc.wait === 'fill' ? 'We couldn’t find any results in this report, so there is no test to show.' : 'You haven’t saved the values read from this report, so there is no test to show.') + '</p>' +
        (window.cdLabCheck ? '<button class="btn btn-md btn-secondary" type="button" aria-haspopup="dialog" data-doc-check>' + (doc.wait === 'fill' ? 'Fill in values' : 'Check values') + '</button>' : '') + '</div>' : '') + '</li>';
  }
  // How many, and of each kind, as Racing's totals. Only from FACTS documents: with fewer, the list already says it
  var FACTS = 5, SHOWN = 15, FOLD = 3; // SHOWN: the rows before "Show N more"; FOLD: the fewest it hides (one or two take the room of the button)
  var KINDS = [['InBody scan', 'InBody scans', function (d) { return d.type === 'InBody'; }], ['Bike fit', 'Bike fits', function (d) { return d.type === 'Bike fit'; }],
    ['Lab test', 'Lab tests', function (d) { return / test$/.test(d.type); }]];
  function facts() {
    if (docs.length < FACTS) return '';
    var all = [[docs.length, 'Documents']].concat(KINDS.map(function (k) { var n = docs.filter(k[2]).length; return [n, k[n === 1 ? 0 : 1]]; }).filter(function (k) { return k[0]; }));
    return '<section class="page-facts doc-facts" aria-label="Your documents by kind"><dl>' + all.map(function (t) {
      return '<div><dt class="font-caption-default text-body-muted">' + t[1] + '</dt><dd class="font-title-3-mobile">' + t[0] + '</dd></div>'; }).join('') + '</dl></section>';
  }
  var open = false;
  function rows() {
    var li = docs.map(row), more = li.length - SHOWN;
    if (more < FOLD) more = 0;
    return '<div class="card px-4 py-1"><ul class="doc-list">' + li.slice(0, more ? SHOWN : li.length).join('') + '</ul>' + (more ?
      '<div class="dt-more' + (open ? ' is-open is-still' : '') + '" id="docs-more" data-docs-rest><div class="dt-more-inner"' + (open ? '' : ' inert') + '><ul class="doc-list border-t border-line">' + li.slice(SHOWN).join('') + '</ul></div></div>' +
      '<button class="show-more" type="button" aria-expanded="' + open + '" aria-controls="docs-more" data-docs-more data-more="' + more + '"><span>' + (open ? 'Show less' : 'Show ' + more + ' more') + '</span>' + CD_ICON('chevron-down') + '</button>' : '') + '</div>';
  }
  function render() {
    docs = docs.filter(function (d) { return !gone(d); });
    list.innerHTML = docs.length ? facts() + rows() :
      '<div class="empty-state-panel"><p class="font-title-4-mobile text-body lg:font-title-4">No documents yet</p>' +
      '<p class="max-w-[46ch] font-text-small text-body-muted">Your InBody scans, bike fits and lab tests are kept here after you upload them, so you can download them at any time.</p>' +
      '<button class="btn btn-lg btn-secondary mt-2" type="button" data-open="upload-modal">Upload document</button></div>';
  }
  render();

  // More: Download (phones, where the row has no Download button) and Delete, which asks first
  var phone = window.matchMedia('(max-width: 639px)');
  list.addEventListener('click', function (e) {
    var fold = e.target.closest('[data-docs-more]');
    if (fold) {
      var rest = list.querySelector('[data-docs-rest]');
      open = !open;
      rest.classList.remove('is-still');
      void rest.offsetHeight;
      rest.classList.toggle('is-open', open);
      rest.firstElementChild.inert = !open;
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) settle();
      fold.setAttribute('aria-expanded', String(open));
      fold.firstElementChild.textContent = open ? 'Show less' : 'Show ' + fold.dataset.more + ' more';
      return;
    }
    var check = e.target.closest('[data-doc-check]');
    if (check) { window.cdLabCheck.open(docs.filter(function (d) { return d.id === check.closest('[data-doc]').dataset.doc; })[0].report, check); return; }
    var btn = e.target.closest('[data-doc-more]'); if (!btn) return;
    var id = btn.closest('[data-doc]').dataset.doc, doc = docs.filter(function (d) { return d.id === id; })[0], name = doc.name;
    var items = phone.matches ? [{ label: 'Download', icon: 'download', act: function () {} }] : [];
    window.cdMore(btn, { title: name, items: items.concat([{ label: 'Delete', icon: 'trash', danger: true, act: function () { ask(doc, btn); } }]) });
  });
  // Open and still, the rows no longer cut what goes over their edge: the menu of the last one
  var settle = function () { var rest = list.querySelector('[data-docs-rest].is-open'); if (rest) rest.classList.add('is-still'); };
  list.addEventListener('transitionend', function (e) { if (e.target.matches('[data-docs-rest]')) settle(); });
  function ask(doc, btn) {
    var fit = doc.type === 'Bike fit', lab = !!doc.lab, est = doc.vo2 ? window.cdVo2.next(doc.lab) : null, zones = lab && window.cdZones && window.cdZones.inUse() && window.cdZones.inUse().id === doc.lab;
    window.cdConfirmDelete({
      title: fit || lab || doc.wait ? 'Delete this report?' : 'Delete this scan?',
      html: '“<span class="text-body" translate="no">' + esc(doc.name) + '</span>' + (fit ? '” and the bike fit read from it will be deleted.' : lab ? '” and the test read from it will be deleted.' + (zones ? ' Your zones will come from your FTP again.' : '') : doc.wait ? '” will be deleted from Scans & documents.' : '” and the values read from it will be deleted.') + (est === null ? '' : ' <span>Your estimate, ' + est + ', takes its place.</span>'),
      opener: btn,
      onDelete: function () { remove(doc); }
    });
  }
  // The row shrinks away, then focus moves to the next card's More (or the previous one, or the page title)
  function remove(doc) {
    var el = list.querySelector('[data-doc="' + CSS.escape(doc.id) + '"]'), all = [].slice.call(list.querySelectorAll('[data-doc]')), at = all.indexOf(el), next = el && (all[at + 1] || all[at - 1]);
    var done = function () {
      if (doc.vo2) window.cdVo2.remove(doc.lab); else window.cdDeleted.add('doc', doc.id);
      // The bike's last report takes its fit; before that, the fit left takes its place (bike-fit.js)
      if (doc.fit && !docs.some(function (d) { return d !== doc && d.fit === doc.fit && !gone(d); })) window.cdDeleted.add('fit', doc.fit);
      if (doc.lab && !doc.vo2) window.cdDeleted.add('lab', doc.lab);
      var to = next && list.querySelector('[data-doc="' + CSS.escape(next.dataset.doc) + '"] [data-doc-more]');
      if (to) to.focus(); else { var h = document.querySelector('[data-view="documents"] h1'); h.tabIndex = -1; h.focus(); }
      window.cdDeleted.announce(doc.name + ' deleted.');
    };
    if (!el || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return done();
    el.style.height = el.offsetHeight + 'px';
    el.classList.add('is-deleting');
    el.addEventListener('animationend', function end(e) { if (e.target === el) { el.removeEventListener('animationend', end); done(); } });
  }
  // Deleted elsewhere (the fit, on its page; in the artifact every page is open at once)
  document.addEventListener('cd-deleted', function () { if (docs.some(gone)) render(); });
  // A lab test's report uploaded from any page, or its values saved
  document.addEventListener('cd-lab', function (e) {
    var now = labDoc(LAB.get(e.detail.id)), at = docs.findIndex(function (d) { return d.report === now.report; });
    if (at < 0) docs.unshift(now); else docs[at] = now;
    render();
  });

  // Upload document (the one upload modal; its copy follows its opener, app.js): an uploaded PDF joins this list, from any page
  var modal = document.getElementById('upload-modal');
  if (!modal) return;
  var input = modal.querySelector('input[type="file"]');
  // A body composition scan can also be an image (app.js says "attached. We are reading the values now." for it)
  var add = function (f) {
    var t = modal.dataset.uploadType, scan = t === 'inbody';
    if (!f || !(/\.pdf$/i.test(f.name) || (scan && /\.(png|jpe?g|heic|webp|gif|tiff?|bmp)$/i.test(f.name)))) return;
    if (window.cdLabCheck && window.cdLabCheck.is(t, f.name)) return; // a lab test: lab-check.js takes it from here
    var bike = t === 'bikefit' || (!scan && /fit/i.test(f.name));
    docs.unshift({ id: 'upload-' + (++uploads) + '-' + Date.now(), type: bike ? 'Bike fit' : 'InBody', date: TODAY, name: f.name, when: 'just now' });
    // A bike fit keeps app.js's line (it may update a fit on the same bike), a moment longer to read it
    var st = modal.querySelector('[data-dz-status]'); if (st && !scan && t !== 'bikefit') st.textContent = f.name + ' added to your documents.';
    render();
    list.querySelector('[data-doc]').classList.add('animate-[doc-in_var(--duration-slow)_var(--ease-enter)]');
    setTimeout(function () { window.cdCloseDialog(modal); }, t === 'bikefit' ? 2400 : scan ? 1400 : 700); // a moment longer to read the scan's or the fit's line
  };
  input.addEventListener('change', function () { add(input.files[0]); });
  modal.querySelector('[data-dropzone]').addEventListener('drop', function (e) { add(e.dataTransfer && e.dataTransfer.files[0]); });
})();
