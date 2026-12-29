// Delete (Bike fit, Scans & documents): the app's way of deleting something the rider uploaded.
// - A "more" button (⋯) opens a menu: a dropdown under the button on desktop, a bottom sheet on phones and tablets
//   (as the workout window's More menu). Delete is the last row, in red.
// - Delete asks first, in the confirm modal the workout and the Coach chat use (a sheet on phones and tablets).
// - Prototype: what is deleted stays deleted in this tab (sessionStorage "cd-deleted", for the profile in use) until the
//   tab is closed or the profile changes. Deleting a bike fit deletes its report too, and the other way round.
// Used by documents.js and bike-fit.js. window.cdDeleted: has / add; window.cdMore(button, { title, items, words }); words: the title is a sentence, not a name, so it is translated;
// window.cdConfirmDelete({ title, html, opener, onDelete }).
(function () {
  // ---------- What was deleted ----------
  var KEY = 'cd-deleted', prof = window.CD_PROFILE || 'augusto', store = {};
  try { store = JSON.parse(sessionStorage.getItem(KEY) || '{}') || {}; } catch (e) {}
  if (store.profile !== prof) store = { profile: prof }; // another profile: everything comes back
  var save = function () { try { sessionStorage.setItem(KEY, JSON.stringify(store)); } catch (e) {} };
  var list = function (kind) { return store[kind] || (store[kind] = []); };
  window.cdDeleted = {
    has: function (kind, id) { return list(kind).indexOf(id) >= 0; },
    add: function (kind, id) {
      if (list(kind).indexOf(id) < 0) list(kind).push(id);
      save();
      applyFits();
      document.dispatchEvent(new CustomEvent('cd-deleted', { detail: { kind: kind, id: id } }));
    },
    // Screen readers hear what was deleted; flash() keeps it for the next page when deleting takes the rider elsewhere
    announce: function (text) {
      var st = document.getElementById('del-status');
      if (!st) { st = document.createElement('p'); st.id = 'del-status'; st.className = 'sr-only'; st.setAttribute('role', 'status'); document.body.appendChild(st); }
      st.textContent = '';
      setTimeout(function () { st.textContent = text; }, 100);
    },
    flash: function (text) {
      if (window.__cdRouter) return this.announce(text);
      store.flash = text; save();
    }
  };
  if (store.flash) { var flashed = store.flash; delete store.flash; save(); setTimeout(function () { window.cdDeleted.announce(flashed); }, 400); }

  // Bike fits list: the cards of deleted fits go; with none left, the empty state (as for a rider with no fits)
  function fitId(a) { var m = (a.getAttribute('href') || '').match(/(?:fit=|#bike-fit-detail\/)([\w-]+)/); return m ? m[1] : null; }
  // A bike with earlier fits (data-fits: the report, where and when of each, newest first): with one deleted, its card
  // shows the newest one left, and how many there are
  function newest(c) {
    var all = JSON.parse(c.dataset.fits), left = all.filter(function (f) { return !window.cdDeleted.has('doc', f[0]); }), n = c.querySelector('[data-fit-n]');
    if (!left.length || left.length === all.length) return;
    c.querySelector('[data-fit-where]').textContent = left[0][1];
    c.querySelector('[data-fit-when]').textContent = left[0][2];
    c.setAttribute('aria-label', c.dataset.bike + ', bike fit at ' + left[0][1] + '. View details');
    if (left.length > 1) n.lastElementChild.textContent = left.length + ' fits'; else if (n) n.remove();
  }
  function applyFits() {
    [].forEach.call(document.querySelectorAll('.bf-list-cards'), function (el) {
      [].forEach.call(el.querySelectorAll('[data-card]'), function (c) { if (window.cdDeleted.has('fit', fitId(c))) c.remove(); else if (c.dataset.fits) newest(c); });
      if (el.querySelector('[data-card]')) return;
      el.outerHTML = '<div class="empty-state-panel"><p class="font-title-4-mobile text-body lg:font-title-4">No bike fits yet</p>' +
        '<p class="max-w-[46ch] font-text-small text-body-muted">Upload the PDF from your bike fit to see your position and every measurement drawn on your bike.</p>' +
        '<button class="btn btn-lg btn-secondary mt-2" type="button" data-open="upload-modal" data-upload-type="bikefit">Upload bike fit</button></div>';
    });
  }
  applyFits();

  // ---------- More menu ----------
  var desktop = window.matchMedia('(min-width: 1024px)'), reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var menu = null, owner = null, timer = 0, sheet = null, pending = null;

  function closeMenu(focus) {
    if (!menu || menu.hidden) return;
    var m = menu, b = owner;
    b.setAttribute('aria-expanded', 'false');
    if (focus) b.focus();
    if (reduce.matches) { m.hidden = true; return; }
    m.classList.add('is-closing');
    clearTimeout(timer);
    timer = setTimeout(function () { m.hidden = true; m.classList.remove('is-closing'); }, 120);
  }
  // items: [{ label, icon, danger, act }]; title: the sheet's title (the item's name)
  window.cdMore = function (btn, o) {
    if (!desktop.matches) return openSheet(btn, o);
    if (menu && !menu.hidden && owner === btn && !menu.classList.contains('is-closing')) { closeMenu(true); return; }
    if (!menu) {
      menu = document.createElement('div');
      menu.className = 'dropdown del-menu';
      menu.id = 'del-menu';
      menu.setAttribute('role', 'menu');
      menu.addEventListener('keydown', function (e) {
        var items = [].slice.call(menu.querySelectorAll('[role="menuitem"]')), i = items.indexOf(document.activeElement);
        if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); items[(i + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length].focus(); }
        else if (e.key === 'Escape') { e.preventDefault(); closeMenu(true); }
        else if (e.key === 'Tab') closeMenu(false);
      });
      document.addEventListener('click', function (e) { if (menu && !menu.hidden && !menu.contains(e.target) && !owner.contains(e.target)) closeMenu(false); });
      window.addEventListener('resize', function () { closeMenu(false); });
    }
    if (owner && owner !== btn) owner.setAttribute('aria-expanded', 'false');
    clearTimeout(timer); menu.classList.remove('is-closing');
    owner = btn;
    btn.setAttribute('aria-controls', 'del-menu');
    menu.innerHTML = o.items.map(function (it, i) {
      return (it.danger && i ? '<span class="dropdown-divider" role="separator"></span>' : '') +
        '<button class="dropdown-item' + (it.danger ? ' dropdown-item-danger' : '') + '" role="menuitem" type="button" data-i="' + i + '">' + (it.icon ? CD_ICON(it.icon) : '') + it.label + '</button>';
    }).join('');
    menu.onclick = function (e) {
      var row = e.target.closest('[data-i]'); if (!row) return;
      closeMenu(false);
      o.items[+row.dataset.i].act(btn);
    };
    btn.parentNode.appendChild(menu); // the button sits in a .del-more wrapper: the menu opens under it, from its right edge
    menu.hidden = false;
    btn.setAttribute('aria-expanded', 'true');
    menu.querySelector('[role="menuitem"]').focus();
  };
  // Phones and tablets: the DS bottom sheet, titled with the item's name; a row acts once the sheet has gone
  function openSheet(btn, o) {
    if (!sheet) {
      sheet = document.createElement('dialog');
      sheet.className = 'sheet del-sheet';
      sheet.id = 'del-sheet';
      sheet.setAttribute('aria-labelledby', 'del-sheet-title');
      document.body.appendChild(sheet);
      sheet.addEventListener('click', function (e) {
        var row = e.target.closest('[data-i]'); if (!row) return;
        pending = sheet.cdItems[+row.dataset.i];
        window.cdCloseDialog(sheet);
      });
      sheet.addEventListener('close', function () {
        var it = pending; pending = null;
        if (it) it.act(sheet.cdBtn);
      });
    }
    sheet.cdItems = o.items; sheet.cdBtn = btn;
    sheet.innerHTML = '<h2 class="sheet-title" id="del-sheet-title"' + (o.words ? '' : ' translate="no"') + '>' + esc(o.title) + '</h2><div class="sheet-list">' + o.items.map(function (it, i) {
      return '<button class="sheet-item' + (it.danger ? ' sheet-item-danger' : '') + '" type="button" data-i="' + i + '">' + it.label + '</button>';
    }).join('') + '</div>';
    window.cdOpenDialog(sheet, btn);
  }

  // ---------- Confirm ----------
  var confirmD = null, onDelete = null;
  window.cdConfirmDelete = function (o) {
    if (!confirmD) {
      confirmD = document.createElement('dialog');
      confirmD.className = 'modal coach-confirm wo-confirm';
      confirmD.id = 'delete-confirm-modal';
      confirmD.setAttribute('aria-labelledby', 'del-confirm-title');
      document.body.appendChild(confirmD);
      confirmD.addEventListener('click', function (e) {
        if (!e.target.closest('[data-del-confirm]')) return;
        confirmD.cdDelete = onDelete;
        window.cdCloseDialog(confirmD);
      });
      // Deletes once the modal has gone, so focus has somewhere to go (onDelete moves it)
      confirmD.addEventListener('close', function () { var f = confirmD.cdDelete; confirmD.cdDelete = null; if (f) f(); });
    }
    onDelete = o.onDelete;
    confirmD.innerHTML = '<div class="modal-header"><h2 class="heading-l" id="del-confirm-title">' + o.title + '</h2>' +
      '<button class="icon-btn modal-close ml-auto" type="button" data-close aria-label="Close">' + CD_ICON('close', 'text-body-subtle') + '</button></div>' +
      '<div class="hdivider" role="presentation"></div><p class="font-text-default text-body-muted">' + o.html + ' <span>This cannot be undone.</span></p>' +
      '<div class="flex justify-end gap-2"><button class="btn btn-lg btn-ghost" type="button" data-close>Cancel</button>' +
      '<button class="btn btn-lg btn-delete" type="button" data-coach-del-confirm data-del-confirm>Delete</button></div>';
    window.cdOpenDialog(confirmD, o.opener);
  };
  window.cdDeleteEsc = esc;
})();
