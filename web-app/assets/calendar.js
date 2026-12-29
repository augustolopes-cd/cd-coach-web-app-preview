// Calendar (Design System > Calendar): picks one day, or several in a row. Used by the onboarding's race date and the
// Design System.
// - cdCalendar({ onPick, value, min, max, range }): one month, as an element (.el); .show(date, focus, end) goes to a date.
//   By default from tomorrow, up to three years ahead. Its dates follow the language by themselves.
//   range: adds a Several days switch over the month (off by default). On, it takes two taps, the first day and the
//   last: onPick(first, last). Turning it on or off keeps the day chosen as the first day (or the one day).
//   max can be a function, for one that moves (today): it is read each time the calendar is shown.
// - cdDatePicker(button, { title, onPick, range, min, max }): a field (button.input.field-date, with the date in
//   [data-date-value]) that opens it: in a popover on desktop, in a bottom sheet on phones and tablets, also from a field
//   inside a modal. .value() is the date (the first day), or null; .end() the last day, or null when it is one day;
//   .set(date) writes one without calling onPick.
(function () {
  var mobile = window.matchMedia('(max-width: 1023px)'), reduce = window.matchMedia('(prefers-reduced-motion: reduce)'), count = 0;
  var WD = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'], MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  var today; // read again each time a calendar is shown: the page can stay open past midnight
  var readToday = function () { var now = new Date(); today = new Date(now.getFullYear(), now.getMonth(), now.getDate()); };
  readToday();
  var add = function (d, n) { return new Date(d.getFullYear(), d.getMonth(), d.getDate() + n); };
  var addMonths = function (d, n) { var last = new Date(d.getFullYear(), d.getMonth() + n + 1, 0).getDate(); return new Date(d.getFullYear(), d.getMonth() + n, Math.min(d.getDate(), last)); };
  var same = function (a, b) { return !!a && !!b && a.getTime() === b.getTime(); };
  var key = function (d) { return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); };
  var locale = function () { return window.cdI18n && window.cdI18n.lang() === 'pt' ? 'pt-PT' : 'en-GB'; };
  var fmt = function (d, o) { return new Intl.DateTimeFormat(locale(), o).format(d); };

  window.cdCalendar = function (o) {
    var min = o.min || add(today, 1), maxOf = function () { return typeof o.max === 'function' ? o.max() : o.max || addMonths(today, 36); }, max = maxOf(), value = o.value || null, end = null, many = false; // many: Several days
    var clamp = function (d) { return d < min ? min : d > max ? max : d; };
    var cursor = clamp(value || min), id = 'cal-title-' + (++count); // cursor: the day the keyboard is on; its month is the one shown
    var cal = document.createElement('div');
    cal.className = 'cal';
    cal.innerHTML = (o.range ? '<div class="cal-mode"><button class="switch-sm" id="' + id + '-many" type="button" role="switch" aria-checked="false" aria-labelledby="' + id + '-many-label" data-cal-many><span></span></button>' +
      '<label class="cursor-pointer py-1 font-text-default" for="' + id + '-many" id="' + id + '-many-label">Several days</label></div><div class="hdivider" role="presentation"></div><p class="cal-hint" role="status"></p>' : '') +
      '<div class="cal-head"><button class="icon-btn" type="button" data-cal-go="-1" aria-label="Previous month">' + CD_ICON('chevron-left', 'text-body-subtle') + '</button>' +
      '<p class="font-text-default-semibold" id="' + id + '" aria-live="polite" translate="no"></p>' +
      '<button class="icon-btn" type="button" data-cal-go="1" aria-label="Next month">' + CD_ICON('chevron-right', 'text-body-subtle') + '</button></div>' +
      '<table class="cal-grid" role="grid"' + (o.range ? ' aria-multiselectable="true"' : '') + ' aria-labelledby="' + id + '" translate="no"><thead></thead><tbody></tbody></table>';
    var hint = cal.querySelector('.cal-hint'), title = cal.querySelector('.cal-head p'), head = cal.querySelector('thead'), body = cal.querySelector('tbody');

    function render(focus) {
      var y = cursor.getFullYear(), m = cursor.getMonth(), first = new Date(y, m, 1), start = add(first, -((first.getDay() + 6) % 7)), rows = '';
      var month = fmt(first, { month: 'long' });
      title.textContent = month.charAt(0).toUpperCase() + month.slice(1) + ' ' + y;
      head.innerHTML = '<tr>' + [0, 1, 2, 3, 4, 5, 6].map(function (i) { var d = add(start, i); return '<th scope="col"><abbr title="' + fmt(d, { weekday: 'long' }) + '">' + fmt(d, { weekday: 'narrow' }) + '</abbr></th>'; }).join('') + '</tr>';
      // Always six weeks, filled with the days of the months before and after (muted; a tap on one goes to its month), so
      // the arrows stay under the finger from month to month and there is no empty row
      for (var w = 0, d = start; w < 6; w++) {
        rows += '<tr>';
        for (var i = 0; i < 7; i++, d = add(d, 1)) {
          rows += '<td role="gridcell" aria-selected="' + (same(d, value) || !!end && d >= value && d <= end) + '"><button class="cal-day' + (d.getMonth() !== m ? ' is-outside' : '') + '" type="button" data-day="' + key(d) + '" tabindex="' + (same(d, cursor) ? 0 : -1) + '"' +
            (same(d, today) ? ' aria-current="date"' : '') + (d < min || d > max ? ' disabled' : '') + ' aria-label="' + fmt(d, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }) + '">' + d.getDate() + '</button></td>';
        }
        rows += '</tr>';
      }
      body.innerHTML = rows;
      cal.querySelector('[data-cal-go="-1"]').disabled = first <= min;
      cal.querySelector('[data-cal-go="1"]').disabled = new Date(y, m + 1, 1) > max;
      if (o.range) {
        cal.querySelector('[data-cal-many]').setAttribute('aria-checked', String(many));
        var say = !many ? 'Choose the day' : value && !end ? 'Choose the last day' : 'Choose the first day';
        if (hint.dataset.say !== say) hint.textContent = hint.dataset.say = say;
        paint(end || (focus && picking() && cursor > value ? cursor : null));
      }
      if (focus) body.querySelector('[data-day="' + key(cursor) + '"]').focus({ preventScroll: true });
    }
    var picking = function () { return many && !!value && !end; }; // the first day is chosen, the last one isn't yet
    var dayOf = function (b) { var p = b.dataset.day.split('-'); return new Date(+p[0], p[1] - 1, +p[2]); };
    // The band from the first day to the last (or to the day under the pointer or the keyboard, while choosing it)
    function paint(to) {
      body.querySelectorAll('[data-day]').forEach(function (b) {
        var d = dayOf(b), on = !!to && to > value;
        b.parentNode.className = !on ? '' : same(d, value) ? 'is-first' : same(d, to) ? 'is-last' : d > value && d < to ? 'is-between' : '';
      });
    }
    cal.addEventListener('pointerover', function (e) {
      var b = picking() && e.pointerType !== 'touch' && e.target.closest('[data-day]');
      if (b && !b.disabled) paint(dayOf(b));
    });
    cal.addEventListener('pointerleave', function () { if (picking()) paint(null); });
    cal.addEventListener('click', function (e) {
      if (e.target.closest('[data-cal-many]')) { many = !many; end = null; render(); return; }
      var go = e.target.closest('[data-cal-go]'), day = e.target.closest('[data-day]');
      if (go) { cursor = clamp(addMonths(new Date(cursor.getFullYear(), cursor.getMonth(), 1), +go.dataset.calGo)); render(); if (go.disabled) cal.querySelector('[data-cal-go="' + -go.dataset.calGo + '"]').focus(); return; }
      if (!day) return;
      var d = dayOf(day), last = picking() && d > value;
      cursor = d;
      if (last) end = d; else { value = d; end = null; } // Several days: a day before the first one is the new first
      render(true);
      if (o.onPick && (last || !many)) o.onPick(value, end);
    });
    cal.addEventListener('keydown', function (e) {
      if (!e.target.closest('[data-day]')) return;
      var wd = (cursor.getDay() + 6) % 7, k = e.key;
      var to = k === 'ArrowLeft' ? add(cursor, -1) : k === 'ArrowRight' ? add(cursor, 1) : k === 'ArrowUp' ? add(cursor, -7) : k === 'ArrowDown' ? add(cursor, 7) :
        k === 'Home' ? add(cursor, -wd) : k === 'End' ? add(cursor, 6 - wd) : k === 'PageUp' ? addMonths(cursor, e.shiftKey ? -12 : -1) : k === 'PageDown' ? addMonths(cursor, e.shiftKey ? 12 : 1) : null;
      if (!to) return;
      e.preventDefault();
      cursor = clamp(to);
      render(true);
    });
    render();
    return { el: cal, show: function (d, focus, last) { readToday(); max = maxOf(); value = d || null; end = last || null; many = !!end; cursor = clamp(value || min); render(focus); } };
  };

  window.cdDatePicker = function (btn, o) {
    var out = btn.querySelector('[data-date-value]'), value = null, end = null;
    var dm = function (d, y) { return d.getDate() + ' ' + MON[d.getMonth()] + (y ? ' ' + d.getFullYear() : ''); };
    function write() { // i18n.js writes it in Portuguese
      var d = value, last = end;
      out.removeAttribute('data-empty');
      out.textContent = !last ? WD[d.getDay()] + ', ' + dm(d, true) : d.getMonth() !== last.getMonth() || d.getFullYear() !== last.getFullYear() ? dm(d) + ' – ' + dm(last, true) : d.getDate() + '–' + dm(last, true);
    }
    var cal = window.cdCalendar({ range: o.range, min: o.min, max: o.max, onPick: function (d, last) {
      value = d;
      end = last;
      write();
      if (o.onPick) o.onPick(d, last);
      if (sheet.open) { window.cdCloseDialog(sheet); return; } // focus goes back to the field
      pop.hidePopover();
      btn.focus({ preventScroll: true });
    } });

    // Desktop: a popover (the dropdown's look) under the field, or over it when there is no room. From a field in a modal
    // it goes in the modal: what is outside it can't be used
    var inside = btn.closest('dialog');
    var pop = document.createElement('div');
    pop.className = 'dropdown cal-pop';
    pop.id = btn.id + '-calendar';
    pop.setAttribute('popover', 'auto');
    pop.setAttribute('role', 'dialog');
    pop.setAttribute('aria-label', o.title);
    (inside || document.body).appendChild(pop);
    btn.setAttribute('popovertarget', pop.id);
    btn.setAttribute('aria-haspopup', 'dialog');
    // Desktop: under the field, or over it when there is room there and not under. With room on neither side, the page
    // moves up to make it under (the field stays in view; the page's scroll-padding keeps clear of a fixed bar). Never
    // on the field. The side is chosen on opening and kept while the page scrolls. The page moves smoothly, and the
    // calendar with it (each scroll places it again), unless the rider asks for less motion. In a modal the page doesn't
    // move: with room on neither side it opens beside the field
    var inset = function (side) { if (inside) return 16; var v = parseFloat(getComputedStyle(document.documentElement)['scrollPadding' + side]); return isNaN(v) ? 16 : Math.max(16, v); };
    var over = false, beside = false;
    // The page's own scroll: 300ms, easing out. The browser's smooth scroll stops when the calendar takes the focus
    function glide(by) {
      var from = window.scrollY, t0 = null;
      if (reduce.matches) { window.scrollTo({ top: from + by, behavior: 'instant' }); return; }
      requestAnimationFrame(function step(t) {
        if (t0 === null) t0 = t;
        var k = Math.min(1, (t - t0) / 300);
        window.scrollTo({ top: from + by * (1 - Math.pow(1 - k, 3)), behavior: 'instant' });
        if (k < 1) requestAnimationFrame(step);
      });
    }
    function place(open) {
      var r = btn.getBoundingClientRect(), w = pop.offsetWidth, h = pop.offsetHeight;
      var under = function () { return h <= window.innerHeight - inset('Bottom') - r.bottom - 8; }, above = function () { return r.top - 8 - h >= inset('Top'); };
      if (open === true) {
        over = !under() && above();
        beside = !!inside && !under() && !over;
        if (!inside && !under() && !over) {
          var by = Math.min(h - (window.innerHeight - inset('Bottom') - r.bottom - 8), r.top - inset('Top'));
          if (by > 0) glide(by);
        }
      }
      var y = beside ? Math.max(16, Math.min(r.top, window.innerHeight - 16 - h)) : over ? r.top - 8 - h : r.bottom + 8;
      pop.style.left = Math.max(16, Math.min(beside ? r.right + 8 : r.right - w, document.documentElement.clientWidth - 16 - w)) + 'px';
      pop.style.top = y + 'px';
    }
    pop.addEventListener('beforetoggle', function (e) { if (e.newState === 'open') { pop.appendChild(cal.el); cal.show(value, false, end); } });
    pop.addEventListener('toggle', function (e) {
      var open = e.newState === 'open';
      window[open ? 'addEventListener' : 'removeEventListener']('scroll', place, { passive: true, capture: !!inside }); // the page's, or the modal's
      if (open) { place(true); cal.show(value, true, end); }
    });
    var hide = function () { if (pop.matches(':popover-open')) pop.hidePopover(); };
    window.addEventListener('resize', hide);
    window.addEventListener('hashchange', hide);

    // Phones and tablets: the bottom sheet
    var sheet = document.createElement('dialog');
    sheet.className = 'sheet cal-sheet';
    sheet.id = btn.id + '-sheet';
    sheet.setAttribute('aria-labelledby', sheet.id + '-title');
    sheet.innerHTML = '<h2 class="sheet-title" id="' + sheet.id + '-title"></h2>';
    sheet.firstChild.textContent = o.title;
    document.body.appendChild(sheet);
    btn.addEventListener('click', function (e) {
      if (!mobile.matches) return; // the popover opens by itself (popovertarget)
      e.preventDefault();
      sheet.appendChild(cal.el);
      cal.show(value, false, end);
      window.cdOpenDialog(sheet, btn);
    });
    return { value: function () { return value; }, end: function () { return end; }, set: function (d) { value = d; end = null; write(); } };
  };
})();
