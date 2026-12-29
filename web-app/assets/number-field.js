// Number field (Design System > Text field): a number written by the copy rules while it is typed (locales/copy.json >
// numbers): English 18,000 and 145.5; Portuguese 18 000 and 145,5 (1000 stays together).
// cdNumberField(input, { decimals, digits, onInput }): decimals (0), digits (5) before them. .value() is the number, or null when empty. It follows the language.
// Both . and , are accepted: one that turns out to separate thousands (1,000 in English, 1.000 in Portuguese) is read
// as one, any other is the decimal.
(function () {
  var pt = function () { return !!window.cdI18n && window.cdI18n.lang() === 'pt'; };
  var sep = function () { return pt() ? { dec: ',', group: '.' } : { dec: '.', group: ',' }; };
  var whole = function (s) { return new Intl.NumberFormat(pt() ? 'pt-PT' : 'en-GB').format(+s); };

  window.cdNumberField = function (input, o) {
    var decimals = o.decimals || 0, digits = o.digits || 5, num = null, last = '', soft = false; // soft: the decimal may yet be a thousands separator
    input.setAttribute('inputmode', decimals ? 'decimal' : 'numeric');

    // "1234.5" (plain: digits and at most one point) to the field's text
    function text(plain) {
      var p = plain.split('.');
      return (p[0] ? whole(p[0]) : p.length > 1 ? '0' : '') + (p.length > 1 ? sep().dec + p[1] : '');
    }
    var clean = function (n) { var f = Math.pow(10, decimals); return Math.round(n * f) / f; };

    // Text that came all at once (pasted, filled in by the browser) to plain
    function read(s) {
      s = s.replace(/[^\d.,]/g, '');
      var c = sep(), dec = Math.max(s.lastIndexOf('.'), s.lastIndexOf(',')), both = s.indexOf('.') >= 0 && s.indexOf(',') >= 0;
      var thousands = !both && new RegExp('^\\d{1,3}(\\' + c.group + '\\d{3})+$').test(s);
      if (dec < 0 || thousands || (!both && s.indexOf(s[dec]) !== dec)) return s.replace(/\D/g, ''); // no decimals
      var whole = s.slice(0, dec).replace(/\D/g, '');
      return decimals ? whole + '.' + s.slice(dec + 1) : whole + (s.length - dec - 1 === 3 ? s.slice(dec + 1) : '');
    }
    function limit(plain, places) {
      var p = plain.split('.');
      p[0] = p[0].replace(/^0+(?=\d)/, '').slice(0, digits);
      return p[0] + (decimals && p.length > 1 ? '.' + p[1].slice(0, places) : '');
    }

    input.addEventListener('input', function (e) {
      var t = e.inputType || '', typing = /^(insertText|insertCompositionText|delete)/.test(t), c = sep(), v = input.value, caret = input.selectionStart, plain, left;
      if (!typing) {
        soft = false;
        plain = left = limit(read(v), decimals);
      } else {
        var toPlain = function (s) { return s.split('').map(function (x) { return /\d/.test(x) ? x : x === '\u0001' || x === c.dec ? '.' : ''; }).join(''); };
        var ch = /^insert/.test(t) ? v[caret - 1] : '';
        if (ch === '.' || ch === ',') {
          // A separator was typed: it is the decimal, if there is none yet
          var rest = v.slice(0, caret - 1) + v.slice(caret), ok = decimals && rest.indexOf(c.dec) < 0;
          v = v.slice(0, caret - 1) + (ok ? '\u0001' : '') + v.slice(caret);
          if (ok) soft = ch === c.group; else caret--;
        }
        plain = toPlain(v);
        left = toPlain(v.slice(0, caret));
        if (plain.indexOf('.') < 0) soft = false;
        else if (soft && /\.\d{3}$/.test(plain)) { plain = plain.replace('.', ''); left = left.replace('.', ''); soft = false; }
        if (plain.split('.')[0].length > digits && plain.length > last.length) { plain = last; left = left.slice(0, -1); } // full: one more digit is not taken
        plain = limit(plain, soft ? 2 : decimals);
      }
      last = plain;
      num = /\d/.test(plain) ? clean(parseFloat(plain)) : null;
      var now = text(plain);
      if (now !== input.value) input.value = now; else typing = false; // nothing to rewrite: the caret and undo are the browser's
      // The caret stays after the same digits
      var keep = Math.min(left.length, plain.length), at = 0;
      for (; at < input.value.length && keep > 0; at++) if (/\d/.test(input.value[at]) || input.value[at] === c.dec) keep--;
      if (typing) input.setSelectionRange(at, at);
      if (o.onInput) o.onInput();
    });
    // Leaving the field: without loose ends ("3." is 3), rounded to its decimals
    var tidy = function () { soft = false; last = num === null ? '' : String(num); input.value = text(last); };
    input.addEventListener('blur', tidy);
    new MutationObserver(tidy).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
    return { value: function () { return num; } };
  };
})();
