window.CD_OPTIONS = ['Sidebar'];
// The main navigation in a sidebar (options.css): the logo mark, the sections in the top menu's order, then Get started and the
// bell when they are on (Admin tools), and the avatar, which opens the account menu. Every icon has a tooltip. It is drawn on top of
// the app: the menus are the app's own, moved into the rail, and they go back to the top menu with "Atual" or below 1024px.
(function () {
  var root = document.documentElement, header = document.querySelector('.menu'), account = header.querySelector('.account'), menu = document.getElementById('account-menu');
  var SECTIONS = [['overview', 'Overview', '#overview'], ['calendar', 'Calendar', '#calendar'], ['passport', 'Passport', '#you'], ['events', 'Events', '#events'], ['coach', 'Coach', '#coach']];
  var esc = function (t) { return String(t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var tip = function (t, keep) { return '<span class="side-nav-tip tooltip" aria-hidden="true"' + (keep ? ' translate="no"' : '') + '>' + esc(t) + '</span>'; };
  var who = account.querySelector('.name').textContent, ftp = account.querySelector('.ftp');

  var rail = document.createElement('nav');
  rail.className = 'side-nav';
  rail.setAttribute('aria-label', 'Main');
  rail.innerHTML = '<a class="side-nav-logo" href="#overview" aria-label="CD Coach home"><img src="assets/logo-mark.svg" width="32" height="24" alt=""></a>' +
    '<div class="side-nav-list">' + SECTIONS.map(function (s) {
      return '<a class="side-nav-item" href="' + s[2] + '" aria-label="' + s[1] + '">' + (s[0] === 'coach' ? '<span class="nav-coach">' + CD_ICON(s[0]) + '</span>' : CD_ICON(s[0])) + tip(s[1]) + '</a>';
    }).join('') + '</div>' +
    '<div class="side-nav-end"><button class="side-nav-account" type="button" aria-label="Account" aria-haspopup="menu" aria-controls="account-menu" aria-expanded="false">' + tip(who, true) + '</button></div>';
  var end = rail.querySelector('.side-nav-end'), acc = rail.querySelector('.side-nav-account');
  acc.prepend(account.querySelector('.cd-avatar').cloneNode(true));
  document.body.insertBefore(rail, document.querySelector('.page')); // before the page, so the keyboard gets to it first
  ['page-panel', 'page-frame'].forEach(function (c) { var d = document.createElement('div'); d.className = c; d.setAttribute('aria-hidden', 'true'); document.body.appendChild(d); });

  // The section you are in: the top menu's
  var tabs = header.querySelector('.menu-tabs');
  function current() {
    var on = tabs.querySelector('[aria-current="page"]');
    rail.querySelectorAll('.side-nav-item').forEach(function (a) {
      if (on && a.getAttribute('href') === on.getAttribute('href')) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    });
  }
  new MutationObserver(current).observe(tabs, { attributes: true, attributeFilter: ['aria-current'], subtree: true });
  current();

  // How many chats Coach opened that the rider has not read
  function count() {
    var n = window.cdNewChats ? cdNewChats.count() : 0, el = rail.querySelector('.nav-coach'), c = el.querySelector('.nav-count');
    if (n && !c) { c = document.createElement('span'); c.className = 'nav-count'; c.setAttribute('aria-hidden', 'true'); el.appendChild(c); }
    if (c && !n) c.remove();
    if (c && n) c.textContent = n > 9 ? '9+' : n;
    el.closest('a').setAttribute('aria-label', 'Coach' + (n ? ', ' + n + ' new chat' + (n === 1 ? '' : 's') : ''));
  }
  document.addEventListener('cd-new-chats', count);
  count();

  // The avatar opens the app's account menu, with the name and FTP on top
  menu.insertAdjacentHTML('afterbegin', '<div class="side-account-head"><span class="side-account-name" translate="no">' + esc(who) + '</span>' +
    (ftp ? '<span class="side-account-ftp">' + esc(ftp.textContent) + '</span>' : '') + '</div><span class="dropdown-divider" role="separator"></span>');
  acc.addEventListener('click', function (e) {
    e.stopPropagation();
    account.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, detail: e.detail }));
  });
  new MutationObserver(function () { acc.setAttribute('aria-expanded', account.getAttribute('aria-expanded')); }).observe(account, { attributes: true, attributeFilter: ['aria-expanded'] });
  document.addEventListener('keydown', function (e) { // Escape goes back to the avatar: the top menu's button isn't there
    if (e.key === 'Escape' && acc.getAttribute('aria-expanded') === 'true') setTimeout(function () { if (menu.hidden && rail.contains(menu)) acc.focus(); });
  }, true);

  // Events: its name beside All and Favourites, since the top menu no longer says it
  var races = document.querySelector('[data-races]');
  function title() {
    var pane = races.querySelector('.races-pane');
    if (pane && !pane.querySelector('.races-side-title')) pane.insertAdjacentHTML('afterbegin', '<p class="sidebar-title races-side-title" aria-hidden="true">Events</p>');
  }
  new MutationObserver(title).observe(races, { childList: true });
  title();

  // Between the top menu and the rail
  var wide = window.matchMedia('(min-width: 1024px)');
  function place() {
    var side = root.dataset.option === 'Sidebar' && wide.matches;
    if (side === rail.contains(menu)) return;
    [['.gs-btn', 'Get started'], ['.notif-btn', 'Notifications']].forEach(function (x) {
      var el = document.querySelector(x[0]), slot;
      if (!el) return;
      if (side) {
        slot = document.createElement('span');
        slot.className = 'side-nav-slot';
        slot.innerHTML = tip(x[1]);
        el.removeAttribute('title'); // the tooltip says it
        slot.prepend(el);
        end.insertBefore(slot, acc);
      } else { slot = el.parentElement; header.appendChild(el); if (x[0] === '.gs-btn') el.title = x[1]; slot.remove(); }
    });
    var bell = document.getElementById('notif-menu');
    if (bell) (side ? end : header).appendChild(bell);
    if (side) acc.after(menu); else account.after(menu);
    window.dispatchEvent(new Event('resize')); // the charts, the map, the bell and Get started find their place again
  }
  window.addEventListener('cd-option', place);
  wide.addEventListener('change', place);
})();
