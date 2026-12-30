// Design System pages (#ds-introduction, #ds-colors, #ds-typography, #ds-spacing and one page per component).
// They read the app's Tailwind theme (assets/cd-theme.css, compiled into tw.css) live, so they always match the code:
// colours are the --color-* variables (Light from the theme, Dark from :root[data-theme="dark"]), text styles are the
// font-* classes, spacing is Tailwind's 4px scale on the DS steps, radius is --radius-* and elevation is shadow-card.
// Figma names and usage come from DOC below; a theme colour that is not in DOC is listed under "Other theme colours".
(function () {
  // ---------- Colours: theme name -> [Figma variable, usage] ----------
  var DOC = {
    'surface': ['Background/Canvas', 'Page background behind everything.'],
    'surface-elevated': ['Background/Surface', 'Cards, panels, menus and modals.'],
    'surface-raised': ['Background/Raised', 'Active tab, selected outline tab, selected row, tooltip.'],
    'surface-muted': ['Background/Muted', 'Tags, bar tracks and hover washes.'],
    'body': ['Text/Black', 'Primary text and headings.'],
    'body-muted': ['Text/Secondary', 'Supporting text and labels.'],
    'body-subtle': ['Text/Muted', 'Captions, units and quiet details.'],
    'body-disabled': ['Text/Disabled', 'Disabled text.'],
    'accent-ink': ['Text/Purple', 'Links, text buttons, selected tabs and their icons: purple in Light, white in Dark. Never a fill.'],
    'selected': ['Background/Selected', 'The current page or chat in a sidebar. In Light a grey darker than the page; in Dark the same as Background/Raised. Pending in the app theme and in Figma.'],
    'accent-mark': ['Border/Brand', 'Purple that isn\u2019t text: dots, rings, progress, dashed lines, the chosen card and icons on a purple wash.'],
    'line': ['Border/Subtle', 'Dividers, quiet outlines and the switch track when off.'],
    'line-default': ['Border/Default', 'Default outlines: inputs.'],
    'line-strong': ['Border/Strong', 'Emphasised outlines, value dividers, dashed placeholders.'],
    'focus': ['Border/Focus', 'Keyboard focus outline.'],
    'accent': ['Action/Primary/Default', 'Primary button fill (white text on it) and the switch when on.'],
    'accent-hover': ['Action/Primary/Hover', 'Primary button on hover.'],
    'accent-pressed': ['Action/Primary/Pressed', 'Primary button while pressed.'],
    'accent-soft': ['Background/Brand Subtle', 'Purple wash: the Tertiary button and the dropzone while a file is dragged over it.'],
    'disabled': ['Action/Disabled/Background', 'Disabled button fill.'],
    'disabled-ink': ['Action/Disabled/Label', 'Disabled button label.'],
    'good': ['Status/Success/Text', 'Positive values and labels.'],
    'good-soft': ['Status/Success/Background Subtle', 'Success wash: the green tag (96% match).'],
    'warn': ['Status/Warning/Text', 'Warnings and values that need attention.'],
    'warn-soft': ['Status/Warning/Background Subtle', 'Warning wash.'],
    'bad': ['Status/Danger/Text', 'Destructive actions and errors (Delete, Log out).'],
    'bad-soft': ['Status/Danger/Background Subtle', 'Danger wash.'],
    'info': ['Status/Info/Text', 'Informational text.'],
    'info-soft': ['Status/Info/Background Subtle', 'Info wash.'],
    'brand-purple': ['Brand/Purple', 'Logo mark and avatar background. Same in Light and Dark.'],
    'cd-lime': ['Brand/Lime', 'Brand lime, for brand identity only. Same in Light and Dark.'],
    'chart-primary': ['Chart/Graphics/Primary', 'Main graph colour: lines, areas, level bars, bike fit highlights. Lime in Dark, purple in Light.'],
    'chart-power': ['Chart/Metrics/Power', 'Power metric; also Zone 7 (Neuromuscular).'],
    'chart-energy': ['Chart/Metrics/Energy', 'Energy metric.'],
    'chart-heart-rate': ['Chart/Metrics/Heart Rate', 'Heart rate metric.'],
    'chart-cadence': ['Chart/Metrics/Cadence', 'Cadence metric.'],
    'chart-sleep': ['Chart/Metrics/Sleep', 'Sleep metric.'],
    'chart-record': ['Chart/Metrics/Record', 'Personal records.'],
    'zone-gray': ['Chart/Intervals/Gray', 'Zone 1 · Recovery.'],
    'zone-blue': ['Chart/Intervals/Blue', 'Zone 2 · Endurance.'],
    'zone-emerald': ['Chart/Intervals/Emerald', 'Zone 3 · Tempo.'],
    'zone-amber': ['Chart/Intervals/Amber', 'Zone 4 · Threshold.'],
    'zone-orange': ['Chart/Intervals/Orange', 'Zone 5 · VO2 max.'],
    'zone-red': ['Chart/Intervals/Red', 'Zone 6 · Anaerobic.'],
    'card-inner': ['Effect/Card Inner', 'Inner highlight of the Card Style shadow (shadow-card).'],
    'avatar-ring-from': ['Avatar/Ring/Start', 'Squircle avatar border: gradient start.'],
    'avatar-ring-to': ['Avatar/Ring/End', 'Squircle avatar border: gradient end.'],
    'medal-gold': ['Medal/Gold', 'The first, of all or of the age group.'], 'medal-silver': ['Medal/Silver', 'The second.'], 'medal-bronze': ['Medal/Bronze', 'The third.'],
    'medal-mtb': ['Medal/MTB', 'A mountain bike race: its pin changes with the theme, a medal doesn\u2019t.'],
    'medal-ultra': ['Medal/Ultra Distance', 'An ultra distance race: the same red in both themes.'],
    'podium-gold': ['Prototype/Avatar Podium/Star', 'Podium border star.'],
    'podium-gold-from': ['Prototype/Avatar Podium/Laurel Start', 'Podium border laurel gradient.'],
    'podium-gold-to': ['Prototype/Avatar Podium/Laurel End', 'Podium border laurel gradient.'],
    'podium-shadow': ['Prototype/Avatar Podium/Shadow', 'Shadow under the podium laurel.'],
    'ring-zone-1': ['Prototype/Avatar Zones/1', 'Zones border arc 1.'], 'ring-zone-2': ['Prototype/Avatar Zones/2', 'Zones border arc 2.'],
    'ring-zone-3': ['Prototype/Avatar Zones/3', 'Zones border arc 3.'], 'ring-zone-4': ['Prototype/Avatar Zones/4', 'Zones border arc 4.'],
    'ring-zone-5': ['Prototype/Avatar Zones/5', 'Zones border arc 5.'], 'ring-zone-6': ['Prototype/Avatar Zones/6', 'Zones border arc 6.'],
    'ring-zone-7': ['Prototype/Avatar Zones/7', 'Zones border arc 7.']
  };
  var GROUPS = ['Background', 'Text', 'Border', 'Action', 'Status', 'Brand', 'Chart', 'Avatar', 'Medal', 'Effect'];
  var GROUP_NOTE = { // Prototype/* tokens are not in Colors: they show on the Prototype only page

    Brand: 'Constant in Light and Dark. Brand identity only, not for interface states.',
    Chart: 'Graph colours. Zones always pair the colour with a label.',
    Avatar: 'The Squircle avatar border. Same in Light and Dark.',
    Medal: 'A medal\u2019s base colour in Racing: its lights and shades are mixed from it. Same in Light and Dark. Not in the app\u2019s theme yet.'
  };
  var PREFIX = { Background: 'bg-', Text: 'text-', Border: 'border-', Action: 'bg-', Status: 'text-', Brand: 'bg-', Chart: 'bg-', Avatar: 'stroke-', Medal: 'bg-', Effect: 'bg-' };

  // Light values come from the theme layer (:root), Dark values from :root[data-theme="dark"]
  function themeColors() {
    var light = {}, dark = {};
    [].forEach.call(document.styleSheets, function (sheet) {
      var rules; try { rules = sheet.cssRules; } catch (e) { return; }
      (function walk(list, inTheme) {
        [].forEach.call(list || [], function (r) {
          if (r.cssRules && !r.style) return walk(r.cssRules, inTheme || r.name === 'theme');
          if (!r.style) return;
          var sel = r.selectorText || '', target = sel === ':root[data-theme="dark"]' ? dark : (inTheme && /:root/.test(sel) ? light : null);
          if (!target) return;
          for (var i = 0; i < r.style.length; i++) {
            var p = r.style[i];
            if (p.indexOf('--color-') === 0) target[p.slice(8)] = r.style.getPropertyValue(p).trim();
          }
        });
      })(rules, false);
    });
    return { light: light, dark: dark };
  }
  // Any CSS colour (hex, rgb, color-mix in oklch...) -> sRGB hex and alpha, through a 1px canvas
  var ctx = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
  function swatch(value) {
    ctx.clearRect(0, 0, 1, 1); ctx.fillStyle = '#000'; ctx.fillStyle = value; ctx.fillRect(0, 0, 1, 1);
    var d = ctx.getImageData(0, 0, 1, 1).data, a = Math.round(d[3] / 2.55);
    var hex = '#' + [d[0], d[1], d[2]].map(function (x) { return x.toString(16).padStart(2, '0'); }).join('').toUpperCase();
    return { css: value, label: hex + (a < 100 ? ' · ' + a + '%' : '') };
  }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function copy(text) { return '<button class="ds-copy" type="button" data-copy="' + esc(text) + '" aria-label="Copy ' + esc(text) + '">' + esc(text) + '</button>'; }
  function group(title, head, rows, note, cls) {
    var id = 'ds-g-' + title.replace(/\W/g, '');
    return '<section class="ds-group" aria-labelledby="' + id + '"><div class="ds-group-head"><h2 class="font-title-4-mobile lg:font-title-4" id="' + id + '">' + esc(title) + '</h2>' +
      (note ? '<p class="ds-note">' + esc(note) + '</p>' : '') + '</div>' +
      '<div class="ds-table' + (cls ? ' ' + cls : '') + '" role="table" aria-label="' + esc(title) + '">' +
      '<div class="ds-tr ds-th" role="row">' + head.map(function (h) { return '<span role="columnheader">' + h + '</span>'; }).join('') + '</div>' + rows + '</div></section>';
  }

  var built = false;
  function render() {
    var host = document.querySelector('[data-ds-colors]');
    if (!host || built) return;
    built = true;
    var t = themeColors(), names = Object.keys(t.light);
    var surfL = swatch(t.light['surface-elevated']).css, surfD = swatch(t.dark['surface-elevated'] || t.light['surface-elevated']).css;
    var byGroup = {}, other = [];
    names.forEach(function (k) {
      var doc = DOC[k], row = { key: k, figma: doc ? doc[0] : null, usage: doc ? doc[1] : '', light: swatch(t.light[k]), dark: swatch(t.dark[k] || t.light[k]), fixed: !t.dark[k] };
      if (!doc) { other.push(row); return; }
      var g = doc[0].split('/')[0];
      (byGroup[g] = byGroup[g] || []).push(row);
    });
    function rows(list, g) {
      return list.map(function (r) {
        var cls = (PREFIX[g] || 'bg-') + r.key;
        return '<div class="ds-tr" role="row" data-ds-search="' + esc(((r.figma || '') + ' ' + r.key + ' ' + r.usage).toLowerCase()) + '">' +
          '<span class="ds-token" role="cell"><b>' + esc(r.figma || r.key) + '</b>' + copy(cls) + copy('var(--color-' + r.key + ')') + '</span>' +
          '<span class="ds-val" role="cell"><span class="ds-chip-bg" style="background:' + surfL + '"><i class="ds-chip" style="background:' + r.light.css + '"></i></span><span><em class="ds-mode">Light</em>' + r.light.label + '</span></span>' +
          '<span class="ds-val" role="cell"><span class="ds-chip-bg" style="background:' + surfD + '"><i class="ds-chip" style="background:' + r.dark.css + '"></i></span><span><em class="ds-mode">Dark</em>' + r.dark.label + '</span></span>' +
          '<span class="ds-usage" role="cell">' + esc(r.usage || (r.fixed ? 'Same in Light and Dark.' : '')) + '</span></div>';
      }).join('');
    }
    var head = ['Token', 'Light', 'Dark', 'Usage'], html = '';
    GROUPS.forEach(function (g) { if (byGroup[g]) html += group(g, head, rows(byGroup[g], g), GROUP_NOTE[g]); });
    if (other.length) html += group('Other theme colours', head, rows(other, 'Other'), 'In the app’s theme but not used in the Passport (route planner, sharing, partners, workout priorities). Listed so nothing is missed.');
    host.innerHTML = html;
    var proto = document.querySelector('[data-ds-proto-colors]');
    if (proto && byGroup.Prototype) proto.innerHTML = group('Avatar border colours', head, rows(byGroup.Prototype, 'Avatar'), 'Zones and Podium borders. Same in Light and Dark. In the prototype\u2019s own block of tailwind.css, not in the app theme.');
    var count = document.querySelector('[data-ds-count]');
    if (count) count.textContent = (names.length - (byGroup.Prototype || []).length) + ' theme colours';
  }

  // ---------- Typography: DS text style -> theme classes (Desktop, and Mobile below 1024px) ----------
  // Class names are written out in full so Tailwind compiles them.
  var TYPE = [
    ['Display/L', 'font-title-1', 'font-title-1-mobile', 'Your Week', 'Page titles.'],
    ['Display/M', 'font-display-m', 'font-display-m-mobile', '720 mm', 'Smaller display titles and big numbers: bike fit values.'],
    ['Display/S', 'font-display-s', 'font-display-s-mobile', 'Coach', 'Compact display text.'],
    ['Heading/L', 'font-title-3', 'font-title-3-mobile', 'Climber', 'Card headings and key metric values.'],
    ['Heading/S', 'font-title-4', 'font-title-4-mobile', 'More data', 'Section titles and emphasised short text.'],
    ['Body/M/Medium', 'font-text-default', 'font-text-default', 'Your FTP is 250 w and still climbing.', 'Default body copy.'],
    ['Body/M/Semi Bold', 'font-text-default-semibold', 'font-text-default-semibold', 'Saddle height', 'Emphasised body text, buttons, nav items.'],
    ['Body/S/Medium', 'font-text-small', 'font-text-small', 'Estimated from rides with heart rate.', 'Dense text: empty state text, Small buttons.'],
    ['Body/S/Semi Bold', 'font-text-small-semibold', 'font-text-small-semibold', '5.8+ w/kg', 'Emphasised dense text.'],
    ['Label/M/Medium', 'font-label', 'font-label', 'Cyclist archetype', 'Titles of cards and panels, and the names of fields and numbers, with no capitals. New, asked of the developers.'],
    ['Caption/M/Medium', 'font-caption-default', 'font-caption-default', 'Bike size 49', 'Secondary meta text. Comes in Text/Secondary.'],
    ['Caption/M/Semi Bold', 'font-caption-default-semibold', 'font-caption-default-semibold', '3 weeks ago', 'Card captions and tags. Comes in Text/Secondary.'],
    ['Caption/S/Medium', 'font-caption-small', 'font-caption-small', '(month avg)', 'Smallest annotations. Comes in Text/Secondary.'],
    ['Caption/S/Semi Bold', 'font-caption-small-semibold', 'font-caption-small-semibold', 'Values from Sep 2026', 'Small emphasised annotations.'],
    ['Chat/Body', 'font-chat-body', 'font-chat-body', 'Your FTP went from 238 w to 250 w.', 'Coach messages and the rider’s; bold words in Semi Bold (600). New, asked of the developers.'],
    ['Chat/Heading', 'font-chat-heading', 'font-chat-heading', 'This week', 'Headings inside a Coach answer. New.'],
    ['Chat/Body Serif', 'font-chat-body-serif', 'font-chat-body-serif', 'Your FTP went from 238 w to 250 w.', 'Chat/Body with Serif text on (Coach setting). New.'],
    ['Chat/Heading Serif', 'font-chat-heading-serif', 'font-chat-heading-serif', 'This week', 'Chat/Heading with Serif text on. New.']
  ];
  var typeBuilt = false;
  function renderType() {
    var host = document.querySelector('[data-ds-type]');
    if (!host || typeBuilt) return;
    typeBuilt = true;
    var probe = document.createElement('span'); probe.className = 'ds-probe'; document.body.appendChild(probe);
    var spec = function (cls) {
      probe.className = 'ds-probe ' + cls;
      var cs = getComputedStyle(probe), w = { 400: 'Regular', 500: 'Medium', 600: 'Semi Bold', 700: 'Bold' }[cs.fontWeight] || cs.fontWeight;
      return { size: parseFloat(cs.fontSize) + '/' + Math.round(parseFloat(cs.lineHeight)), family: /Barlow/.test(cs.fontFamily) ? 'Barlow' : /Serif/.test(cs.fontFamily) ? 'Source Serif 4' : 'Inter', weight: w, upper: cs.textTransform === 'uppercase', ls: cs.letterSpacing };
    };
    var groups = {};
    TYPE.forEach(function (t) { var g = t[0].split('/')[0]; (groups[g] = groups[g] || []).push(t); });
    var html = '';
    Object.keys(groups).forEach(function (g) {
      var rows = groups[g].map(function (t) {
        var d = spec(t[1]), m = spec(t[2]);
        var cell = function (cls, s, mode) {
          return '<span class="ds-type-cell" role="cell"><span class="ds-type-sample ' + cls + ' text-body">' + esc(t[3]) + '</span>' +
            '<span class="ds-val"><em class="ds-mode">' + mode + '</em>' + s.size + '</span>' + copy(cls) + '</span>';
        };
        return '<div class="ds-tr" role="row" data-ds-search="' + esc((t[0] + ' ' + t[1] + ' ' + t[2] + ' ' + t[4]).toLowerCase()) + '">' +
          '<span class="ds-token" role="cell"><b>' + esc(t[0]) + '</b>' + (t[1] !== t[2] ? copy(t[2] + ' lg:' + t[1]) : '') + '</span>' +
          cell(t[1], d, 'Desktop') + cell(t[2], m, 'Mobile') +
          '<span class="ds-usage" role="cell">' + esc(t[4]) + '<span class="ds-type-spec">' + d.family + ' ' + d.weight + (d.upper ? ' · uppercase' : '') + '</span></span></div>';
      }).join('');
      html += group(g, ['Style', 'Desktop', 'Mobile', 'Usage'], rows, '', 'ds-table--type');
    });
    probe.remove();
    host.innerHTML = html;
  }

  // ---------- Spacing, radius, layout and elevation ----------
  var SPACE = [['0', 0], ['px', 1], ['0.5', 2], ['1', 4], ['2', 8], ['3', 12], ['4', 16], ['5', 20], ['6', 24], ['8', 32], ['10', 40], ['12', 48], ['16', 64], ['20', 80]];
  var RADIUS_USE = {
    '4': 'Small inline elements.', '8': 'Menu items, small buttons, focus rings.', '12': 'List rows, ladder rows, tooltips.',
    '16': 'Cards, panels and menus.', '24': 'Modals on desktop, tags.', '32': 'The top of bottom sheets and of modals shown as sheets, the Coach drawer’s corners, the composer. New: asked of the developers.', 'full': 'Pills, tabs, buttons, avatars and bar ends.'
  };
  var LAYOUT = [  // [theme spacing name, Figma Layout name, usage]
    ['gutter-footer', 'Layout/Footer Inset', 'Side padding of the full-width footer from xl up.'],
    ['download-reserve', 'Layout/Action Clearance', 'Room a card keeps free for the Download button in its corner (sm:pr-download-reserve).'],
    ['app-header', 'Layout/Header Height', 'Height of the desktop top bar; content starts below it.'],
    ['header', '(app landing header)', 'The app’s landing header height (72px). Not used in the Passport.']
  ];
  var layoutBuilt = false;
  function renderLayout() {
    var host = document.querySelector('[data-ds-layout]');
    if (!host || layoutBuilt) return;
    layoutBuilt = true;
    var root = getComputedStyle(document.documentElement);
    var px = function (expr) { var p = document.createElement('i'); p.style.cssText = 'position:absolute;visibility:hidden;width:' + expr; document.body.appendChild(p); var w = p.getBoundingClientRect().width; p.remove(); return Math.round(w) + 'px'; };
    var row = function (search, name, copies, val, preview, usage) {
      return '<div class="ds-tr" role="row" data-ds-search="' + esc(search.toLowerCase()) + '"><span class="ds-token" role="cell"><b>' + esc(name) + '</b>' + copies + '</span>' +
        '<span class="ds-val" role="cell">' + esc(val) + '</span><span class="ds-preview" role="cell">' + preview + '</span><span class="ds-usage" role="cell">' + esc(usage) + '</span></div>';
    };
    var head = ['Token', 'Value', 'Preview', 'Usage'];
    var spacing = SPACE.map(function (s) {
      var v = s[1] + 'px';
      var use = s[1] >= 48 ? 'Large gaps between page sections.' : s[1] >= 24 ? 'Padding of panels, gaps between sections.' : s[1] >= 12 ? 'Gaps inside cards and between list rows.' : s[1] > 0 ? 'Tight gaps: icons and labels.' : 'No space.';
      return row('spacing ' + s[1] + ' ' + s[0], 'Spacing/' + s[1], copy('p-' + s[0]) + copy('gap-' + s[0]), v, '<i class="ds-space" style="width:' + v + '"></i>', use);
    }).join('');
    var radius = ['4', '8', '12', '16', '24', '32', 'full'].map(function (k) {
      return row('radius ' + k, 'Radius/' + (k === 'full' ? 'Full' : k), copy('rounded-' + k) + copy('var(--radius-' + k + ')'), root.getPropertyValue('--radius-' + k).trim(), '<i class="ds-radius" style="border-radius:var(--radius-' + k + ')"></i>', RADIUS_USE[k]);
    }).join('');
    var layout = LAYOUT.map(function (l) {
      var v = px('var(--spacing-' + l[0] + ')');
      return row(l[0] + ' ' + l[1], l[1], copy('--spacing-' + l[0]), v, '<i class="ds-space" style="width:min(100%,' + v + ')"></i>', l[2]);
    }).join('') +
      row('chart bar gap', 'Layout/Chart Bar Gap', copy('gap-px'), '1px', '<i class="ds-space" style="width:1px"></i>', 'Gap between thin bars in compact charts. In the theme this is gap-px.');
    var elevation = row('shadow card style', 'Card Style', copy('shadow-card') + copy('var(--shadow-card)'), 'inner edge + 2 drops', '<i class="ds-radius shadow-card bg-surface-elevated"></i>', 'The only shadow: cards, panels, raised tabs and pills, buttons.');
    host.innerHTML =
      group('Spacing', head, spacing, 'Tailwind’s 4px scale, limited to the DS steps. Use it for padding, margin and gap (p-4, gap-2...). Never arbitrary values like p-[10px].', 'ds-table--layout') +
      group('Radius', head, radius, 'Only these steps: rounded-4 to rounded-full (rounded-32 is new).', 'ds-table--layout') +
      group('Layout', head, layout, 'Named measurements off the 4px scale. Widths, heights and positions may be arbitrary (w-[224px]).', 'ds-table--layout') +
      group('Elevation', head, elevation, '', 'ds-table--layout');
  }


  // ---------- Dropdown: live examples, built with the same classes and placement as the real menus ----------
  var DD_CHEV = CD_ICON('chevron-right', 'am-chev text-body-subtle');
  var DD_CHECK = CD_ICON('check', 'am-check dropdown-check');
  var DEMOS = [
    { title: 'Opens to the left', note: 'The account menu: the second level prefers the left.', align: 'right', prefer: 'left', label: 'Account',
      plain: ['Profile'], items: [['Theme', ['System', 'Light', 'Dark'], 2], ['Language', ['English', 'Portuguese'], 0]], after: ['Help'], danger: 'Log out' },
    { title: 'Opens to the right', note: 'Like the avatar menu: the second level prefers the right. Podium is locked.', align: 'left', prefer: 'right', label: 'Avatar',
      plain: ['Change photo'], items: [['Change border', ['Squircle', 'Zones', 'Podium'], 1, 'Podium']], danger: 'Delete' },
    { title: 'No room: flips', note: 'Prefers the right, but the window edge is too close, so it opens to the left.', align: 'right', prefer: 'right', label: 'Near the edge',
      plain: ['Change photo'], items: [['Change border', ['Squircle', 'Zones', 'Podium'], 0]], danger: 'Delete' }
  ];
  var ddBuilt = false;
  function renderDropdown() {
    var host = document.querySelector('[data-dd-demos]');
    if (!host || ddBuilt) return;
    ddBuilt = true;
    host.innerHTML = DEMOS.map(function (d, n) {
      var plain = function (list) { return (list || []).map(function (p) { return '<button class="dropdown-item am-item" type="button" role="menuitem"><span>' + esc(p) + '</span></button>'; }).join(''); };
      var items = plain(d.plain) +
        d.items.map(function (it, i) { return '<button class="dropdown-item am-item" type="button" role="menuitem" aria-haspopup="menu" aria-expanded="false" data-dd-sub="' + i + '"><span>' + esc(it[0]) + '</span>' + DD_CHEV + '</button>'; }).join('') + plain(d.after);
      var subs = d.items.map(function (it, i) {
        return '<div class="am-sub dropdown" role="menu" hidden data-dd-for="' + i + '">' + it[1].map(function (o, k) {
          var locked = it[3] === o;
          return '<button class="dropdown-item am-opt" type="button" role="menuitemradio" aria-checked="' + (k === it[2]) + '"' + (locked ? ' aria-disabled="true" data-tip="Win a race to unlock this border"' : '') + '>' + DD_CHECK + '<span>' + esc(o) + '</span></button>';
        }).join('') + '</div>';
      }).join('');
      return '<figure class="ds-dd" data-align="' + d.align + '" data-prefer="' + d.prefer + '"><div class="ds-dd-stage">' +
        '<button class="btn btn-md btn-tertiary btn-icon-end" type="button" aria-haspopup="menu" aria-expanded="false" data-dd-open>' + esc(d.label) + CD_ICON('chevron-right', 'rotate-90') + '</button>' +
        '<div class="dropdown" role="menu" hidden>' + items + '<span class="dropdown-divider" role="separator"></span><button class="dropdown-item am-item dropdown-item-danger" type="button" role="menuitem"><span>' + esc(d.danger) + '</span></button>' + subs + '</div></div>' +
        '<figcaption><b>' + esc(d.title) + '</b><span>' + esc(d.note) + '</span></figcaption></figure>';
    }).join('');
    host.querySelectorAll('.ds-dd').forEach(function (fig) {
      var btn = fig.querySelector('[data-dd-open]'), menu = fig.querySelector('.dropdown'), prefer = fig.dataset.prefer;
      var closeSubs = function () { menu.querySelectorAll('.am-sub').forEach(function (s) { s.hidden = true; }); menu.querySelectorAll('[data-dd-sub]').forEach(function (b) { b.setAttribute('aria-expanded', 'false'); }); };
      var openSub = function (b) {
        closeSubs();
        var sub = menu.querySelector('[data-dd-for="' + b.dataset.ddSub + '"]');
        b.setAttribute('aria-expanded', 'true'); sub.hidden = false;
        if (window.cdPlaceSub) window.cdPlaceSub(sub, b, prefer);
      };
      btn.addEventListener('click', function (e) {
        e.stopPropagation();
        var open = menu.hidden;
        document.querySelectorAll('.ds-dd .dropdown:not(.am-sub)').forEach(function (m) { m.hidden = true; });
        closeSubs(); menu.hidden = !open; btn.setAttribute('aria-expanded', String(open));
      });
      // Same hover rule as the real menus: switch right away unless the pointer is heading into the open second level
      var lastX = 0, t = 0;
      menu.addEventListener('mousemove', function (e) { lastX = e.clientX; });
      menu.addEventListener('mouseover', function (e) {
        if (e.target.closest('.am-sub')) { clearTimeout(t); return; }
        var b = e.target.closest('[data-dd-sub]'), item = e.target.closest('.am-item');
        if (!item || (b && b.getAttribute('aria-expanded') === 'true')) return;
        clearTimeout(t);
        var go = function () { if (b) openSub(b); else closeSubs(); };
        var open = menu.querySelector('.am-sub:not([hidden])');
        if (window.cdHeadingInto && window.cdHeadingInto(open, e, lastX)) t = setTimeout(go, 160); else go();
      });
      menu.addEventListener('click', function (e) {
        e.stopPropagation();
        var b = e.target.closest('[data-dd-sub]');
        if (b) { openSub(b); return; }
        var o = e.target.closest('.am-opt');
        if (o && o.getAttribute('aria-disabled') !== 'true') o.parentElement.querySelectorAll('.am-opt').forEach(function (x) { x.setAttribute('aria-checked', String(x === o)); });
      });
    });
    document.addEventListener('click', function () { host.querySelectorAll('.ds-dd .dropdown').forEach(function (m) { m.hidden = true; }); host.querySelectorAll('[data-dd-open]').forEach(function (b) { b.setAttribute('aria-expanded', 'false'); }); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') host.querySelectorAll('.ds-dd .dropdown').forEach(function (m) { m.hidden = true; }); });
  }

  // Filter and copy
  document.addEventListener('input', function (e) {
    if (!e.target.matches('[data-ds-filter]')) return;
    var q = e.target.value.trim().toLowerCase();
    document.querySelectorAll('.ds-group').forEach(function (g) {
      var any = false;
      g.querySelectorAll('[data-ds-search]').forEach(function (r) { var on = !q || r.dataset.dsSearch.indexOf(q) >= 0; r.hidden = !on; any = any || on; });
      g.hidden = !any;
    });
  });
  document.addEventListener('click', function (e) {
    var b = e.target.closest('.ds-copy');
    if (!b) return;
    var done = function () { b.classList.add('is-copied'); setTimeout(function () { b.classList.remove('is-copied'); }, 1200); };
    try { navigator.clipboard.writeText(b.dataset.copy).then(done, function () {}); } catch (err) {}
  });

  // ---------- Component pages: live switches and tabs ----------
  document.addEventListener('click', function (e) {
    var sw = e.target.closest('[data-ds-switch]');
    if (sw) { sw.setAttribute('aria-checked', String(sw.getAttribute('aria-checked') !== 'true')); return; }
    var tog = e.target.closest('[data-ds-toggle] button');
    if (tog) { tog.parentElement.querySelectorAll('button').forEach(function (b) { b.setAttribute('aria-pressed', String(b === tog)); }); return; }
    var tab = e.target.closest('[data-ds-tabs] a');
    if (tab) {
      e.preventDefault();
      tab.closest('[data-ds-tabs]').querySelectorAll('a').forEach(function (a) { if (a === tab) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
    }
  });

  // ---------- Text field: the number (number-field.js) ----------
  var dsNumber = document.getElementById('ds-tf-2');
  if (dsNumber) window.cdNumberField(dsNumber, { decimals: 1 });

  // ---------- Dropdown > As a field (select.js) ----------
  var dsSel = document.getElementById('ds-sel');
  if (dsSel) window.cdSelect(dsSel, { title: 'Source', value: 'garmin', options: [{ value: 'garmin', label: 'Garmin' }, { value: 'other', label: 'Another watch or app' }, { value: 'lab', label: 'Lab test' }] });

  // ---------- Calendar (calendar.js): the field, and one always open ----------
  var dsDate = document.getElementById('ds-date'), dsCal = document.querySelector('[data-ds-calendar=""]'), dsRange = document.querySelector('[data-ds-calendar="range"]');
  if (dsDate) window.cdDatePicker(dsDate, { title: 'Race date', range: true });
  if (dsCal) dsCal.appendChild(window.cdCalendar({}).el);
  if (dsRange) { // seven days of next month
    var dsNow = new Date(), dsDays = window.cdCalendar({ range: true });
    dsDays.show(new Date(dsNow.getFullYear(), dsNow.getMonth() + 1, 12), false, new Date(dsNow.getFullYear(), dsNow.getMonth() + 1, 18));
    dsRange.appendChild(dsDays.el);
  }

  // ---------- Sidebar and Scrolling list: the icons before the names ----------
  document.querySelectorAll('[data-ds-icon]').forEach(function (el) { el.insertAdjacentHTML('afterbegin', CD_ICON(el.dataset.dsIcon, 'side-tab-icon')); });

  // ---------- Icons and Coach’s mark: the pages show the drawings of icons.js, not copies ----------
  document.querySelectorAll('[data-ds-draw]').forEach(function (el) { // one icon, or several with spaces between the names
    el.innerHTML = el.dataset.dsDraw.split(' ').map(function (n) { return CD_ICON(n, el.dataset.dsClass); }).join('');
  });
  document.querySelectorAll('[data-ds-mark]').forEach(function (el) { el.outerHTML = { chat: CD_COACH_MARK, typing: CD_COACH_TYPING }[el.dataset.dsMark]; });

  // ---------- Coach’s marble (marble.js): made when its page shows; Play again makes a new one ----------
  var dsBall = document.querySelector('[data-ds-ball]');
  function renderBall() { if (dsBall) dsBall.innerHTML = dsBall.clientWidth ? '<coach-ball></coach-ball>' : ''; }
  document.addEventListener('click', function (e) { if (e.target.closest('[data-ds-ball-again]')) renderBall(); });

  // ---------- Lactate curve (lab-tests.js): at its card's width, or at the width in data-ds-curve ----------
  function renderCurve() {
    document.querySelectorAll('[data-ds-curve]').forEach(function (el) {
      var w = el.clientWidth;
      if (w && window.cdLabCurve) el.innerHTML = window.cdLabCurve(Math.min(w, +el.dataset.dsCurve || w), 'dsBoth' in el.dataset, 'dsVo2' in el.dataset);
    });
  }
  window.addEventListener('resize', renderCurve);

  // ---------- Medals (racing.js): data-ds-medal is the category or the metal, data-years its editions ----------
  function renderMedals() {
    document.querySelectorAll('[data-ds-medal]:empty').forEach(function (el) {
      if (window.cdMedal) el.innerHTML = window.cdMedal({ name: 'Algarve Granfondo', km: 130, climb: 2000, metal: el.dataset.dsMedal, years: el.dataset.years.split(' '), climbs: [[0, .06], [.14, .22], [.22, .12], [.46, .98], [.56, .42], [.66, .74], [.79, .2], [.88, .28], [1, .06]] });
    });
  }

  window.__dsRender = function () { render(); renderType(); renderLayout(); renderDropdown(); renderBall(); renderCurve(); renderMedals(); };

  // Static site: design-system.html switches its views on the hash (the artifact's router does this itself)
  if (!window.__cdRouter && document.querySelector('[data-view^="ds-"]')) {
    var show = function () {
      var key = location.hash.slice(1);
      var page = [].filter.call(document.querySelectorAll('[data-view]'), function (m) { return m.dataset.view === key; })[0];
      if (!page) { key = 'ds-introduction'; page = document.querySelector('[data-view="ds-introduction"]'); }
      document.querySelectorAll('[data-view]').forEach(function (m) { m.hidden = m.dataset.view !== key; });
      document.querySelectorAll('[data-sidebar] a').forEach(function (a) {
        if (a.getAttribute('href') === '#' + key) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
      });
      document.title = page.querySelector('h1').textContent + ' · Design System - CD Coach';
      if (key !== 'ds-introduction') window.__dsRender();
    };
    window.addEventListener('hashchange', function () { show(); window.scrollTo(0, 0); });
    show();
  }
})();
