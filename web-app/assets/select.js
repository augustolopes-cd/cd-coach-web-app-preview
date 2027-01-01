// Select (Design System > Dropdown > As a field): a field that opens a list to choose one option from, with the look and
// the motion of the dropdowns. Used by Add VO2 max (its source).
// cdSelect(button, { title, options: [{ value, label }], value, onPick }): the button is input field-date, with the
//   option's name in [data-select-value]. The list is a popover as wide as the field on desktop, under it (or over it
//   when there is no room), and a bottom sheet on phones and tablets. It also opens from a field inside a modal.
//   .value() is the option chosen; .set(value) changes it without calling onPick.
(function () {
  var mobile = window.matchMedia('(max-width: 1023px)');
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };

  window.cdSelect = function (btn, o) {
    var out = btn.querySelector('[data-select-value]'), value = null, typed = '', timer = 0;
    var inside = btn.closest('dialog'); // a modal: what is outside it can't be used, so the list goes in it
    var rows = function (cls, role) {
      return o.options.map(function (x) {
        return '<button class="' + cls + '" type="button" role="' + role + '" data-value="' + esc(x.value) + '">' + CD_ICON('check', 'am-check dropdown-check') + '<span>' + esc(x.label) + '</span></button>';
      }).join('');
    };

    // A field drawn again (Profile): the lists of the one it replaces go, or the field would open those
    [btn.id + '-list', btn.id + '-sheet'].forEach(function (id) { var old = document.getElementById(id); if (old) old.remove(); });

    // Desktop: a popover
    var pop = document.createElement('div');
    pop.className = 'dropdown sel-pop';
    pop.id = btn.id + '-list';
    pop.setAttribute('popover', 'auto');
    pop.setAttribute('role', 'listbox');
    pop.setAttribute('aria-label', o.title);
    pop.innerHTML = rows('dropdown-item am-opt', 'option');
    (inside || document.body).appendChild(pop);
    btn.setAttribute('popovertarget', pop.id);
    btn.setAttribute('aria-haspopup', 'listbox');

    // Phones and tablets: the bottom sheet
    var sheet = document.createElement('dialog');
    sheet.className = 'sheet sel-sheet';
    sheet.id = btn.id + '-sheet';
    sheet.setAttribute('aria-labelledby', sheet.id + '-title');
    sheet.innerHTML = '<h2 class="sheet-title" id="' + sheet.id + '-title">' + esc(o.title) + '</h2>' +
      '<div class="sheet-list" role="radiogroup" aria-labelledby="' + sheet.id + '-title">' + rows('sheet-item sheet-opt', 'radio') + '</div>';
    document.body.appendChild(sheet);

    function set(v) {
      value = v;
      o.options.forEach(function (x) { if (x.value === v) out.textContent = x.label; });
      pop.querySelectorAll('[data-value]').forEach(function (b) { b.setAttribute('aria-selected', String(b.dataset.value === v)); });
      sheet.querySelectorAll('[data-value]').forEach(function (b) { b.setAttribute('aria-checked', String(b.dataset.value === v)); });
    }
    function pick(e) {
      var b = e.target.closest('[data-value]');
      if (!b) return;
      set(b.dataset.value);
      if (o.onPick) o.onPick(value);
      if (sheet.open) { window.cdCloseDialog(sheet); return; } // focus goes back to the field
      hide();
      btn.focus({ preventScroll: true });
    }
    pop.addEventListener('click', pick);
    sheet.addEventListener('click', pick);

    function place(e) {
      if (e && e.target === pop) return; // its own scroll
      var r = btn.getBoundingClientRect(), under = window.innerHeight - 16 - r.bottom - 8, at = pop.scrollTop;
      pop.style.minWidth = r.width + 'px'; pop.style.maxHeight = '';
      var h = pop.offsetHeight, over = h > under && r.top - 8 - h >= 16;
      if (h > under && !over) { pop.style.maxHeight = Math.max(under, 200) + 'px'; pop.scrollTop = at; } // a long list scrolls
      pop.style.left = Math.max(16, Math.min(r.left, document.documentElement.clientWidth - 16 - pop.offsetWidth)) + 'px';
      pop.style.top = (over ? r.top - 8 - h : r.bottom + 8) + 'px';
      pop.style.transformOrigin = over ? 'bottom' : 'top';
    }
    pop.addEventListener('toggle', function (e) {
      var open = e.newState === 'open';
      window[open ? 'addEventListener' : 'removeEventListener']('scroll', place, { passive: true, capture: true }); // the page's scroll or the modal's
      if (!open) return;
      place();
      (pop.querySelector('[aria-selected="true"]') || pop.firstChild).focus({ preventScroll: true });
    });
    pop.addEventListener('keydown', function (e) {
      var all = [].slice.call(pop.children), i = all.indexOf(document.activeElement), k = e.key;
      var to = k === 'ArrowDown' ? Math.min(all.length - 1, i + 1) : k === 'ArrowUp' ? Math.max(0, i - 1) : k === 'Home' ? 0 : k === 'End' ? all.length - 1 : -1;
      if (k === 'Tab') { pop.hidePopover(); btn.focus({ preventScroll: true }); return; } // and on to the next field
      if (to < 0 && k.length === 1 && k !== ' ' && !e.metaKey && !e.ctrlKey && !e.altKey) { // letters: the option that starts with them
        clearTimeout(timer); timer = setTimeout(function () { typed = ''; }, 600);
        typed += k.toLowerCase();
        all.some(function (b, n) { if (b.textContent.trim().toLowerCase().indexOf(typed) === 0) { to = n; return true; } });
      }
      if (to < 0) return;
      e.preventDefault();
      all[to].focus();
    });
    btn.addEventListener('keydown', function (e) {
      if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
      e.preventDefault();
      btn.click();
    });
    var hide = function () { if (pop.matches(':popover-open')) pop.hidePopover(); };
    window.addEventListener('resize', hide);
    window.addEventListener('hashchange', hide);
    btn.addEventListener('click', function (e) {
      if (!mobile.matches) return; // the popover opens by itself (popovertarget)
      e.preventDefault();
      window.cdOpenDialog(sheet, btn);
    });
    set(o.value);
    return { value: function () { return value; }, set: set };
  };
})();
