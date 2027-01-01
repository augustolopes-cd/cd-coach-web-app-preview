// Language (English / European Portuguese) from the app's own translation files, the same ones the web app uses:
// https://cyclingdistrict.coach/locales/en.json and pt.json (i18next format: {{value}} placeholders, _one / _other
// plurals, $t(key) references).
//
// How the copy changes: the prototype is written in English, so every piece of text on the page (text, aria-label,
// placeholder, title, alt) is looked up by its English wording in en.json, and the Portuguese of the same key from
// pt.json takes its place. Wording with values ("Done 3 days ago", "96% match") matches the {{…}} strings. A
// MutationObserver does the same for everything the page scripts draw later (cards, charts, menus, dialogs), so no
// page script needs to know about languages. Text with no match stays in English: cdI18n.missing() lists it.
// When the same English has several Portuguese versions, the key from the page's own area wins (PRIORITY, CONTEXT).
// Not translated: the Design System's documentation (a spec, in English).
//
// Two sets of files (see locales.py and locales/README.md):
//  - The app's, from cyclingdistrict.coach. Multi-page prototype: fetched on every load (kept in localStorage
//    "cd-locales", so the next load starts with them); until then, and if the site can't be reached, the copy in
//    assets/locales.js. Single-page artifact: claude.ai blocks requests to other sites, so only the copy. Either way with
//    the prototype's changes to them ("fixes").
//  - The prototype's own (locales/prototype, in assets/locales.js as "extra"): wording the app's files don't have.
//    Same format; the app's always wins when both have the same English or the same key. An English string with markup
//    ("Your FTP is <strong>{{ftp}}</strong>") matches a whole paragraph, so the words around the bold part can move.
// Language: the account menu's Language (localStorage "cd-lang"); ?lang=pt or ?lang=en wins, for testing.
(function () {
  var SRC = 'https://cyclingdistrict.coach/locales/';
  var root = document.documentElement;
  var data = window.CD_LOCALES || null, EXTRA = (data && data.extra) || { en: {}, pt: {} }, FIXES = (data && data.fixes) || {};
  // The prototype's changes to the app's texts (locales/wording.json, sentence-case.json), put into the files that come
  // from the site: the copy has them already (locales.py). Only while the app still has the text a change was written for.
  function withFixes(d) {
    ['en', 'pt'].forEach(function (l) {
      (FIXES[l] || []).forEach(function (f) { // [key, the app's text now, ours]
        var path = f[0].split('.'), last = path.pop(), node = d[l];
        path.forEach(function (k) { node = node && typeof node === 'object' ? node[k] : null; });
        if (node && typeof node === 'object' && node[last] === f[1]) node[last] = f[2];
      });
    });
    return d;
  }
  try {
    var cached = JSON.parse(localStorage.getItem('cd-locales') || 'null');
    if (cached && cached.en && cached.pt && (!data || cached.stamp > data.stamp)) data = withFixes(cached);
  } catch (e) {}

  function pickLang() {
    var q = new URLSearchParams(location.search).get('lang'), s = null;
    try { s = localStorage.getItem('cd-lang'); } catch (e) {}
    var l = q === 'pt' || q === 'en' ? q : s;
    return l === 'pt' ? 'pt' : 'en';
  }
  var lang = pickLang();

  // Areas of the app, most likely first, for English with more than one Portuguese version
  var PRIORITY = ['passport', 'nav', 'common', 'theme', 'footer', 'coach', 'memories', 'activityModal', 'metricTrend',
    'notifications', 'whatsNew', 'profile', 'settings', 'home', 'fitness', 'calendar', 'event', 'readiness', 'intervals'];
  // Parts of the page that belong to another area first
  var CONTEXT = [
    ['[data-view="profile"], .pf-modal, .pf-dialog', ['profilePage', 'profile', 'profileStep', 'notifications', 'baselineStep', 'ridingStyleStep', 'physicalStep', 'goalStep', 'billing', 'voucher', 'settings', 'theme']],
    ['.wo-modal, .wo-more-sheet, .wo-chat-modal, .wo-confirm, #wo-type-sheet', ['activityModal', 'event', 'racing', 'coach']],
    ['.coach-confirm', ['coach', 'activityModal']], // Delete chat? ("This cannot be undone." is the ride window's)
    ['.coach, .coach-side, #coach-drawer, .coach-menu, #coach-chat-sheet', ['coach', 'memories']],
    ['.onb, .cal-pop, .cal-sheet', ['goalStep', 'onboarding', 'connectStep', 'profileStep', 'baselineStep', 'ridingStyleStep', 'physicalStep', 'trainingWeekStep', 'planStep', 'days']],
    ['.notif-menu, .notif-sheet', ['notifications', 'wip']],
    ['[data-view="racing"], [data-view="race"]', ['racing', 'races']], // the rider's races
    ['.pf-link', ['profilePage', 'racing']], // connecting the race timing (Profile > Apps, Racing)
    ['.sidebar', ['sidebar', 'racing']], // Lab tests is shorter here ("Testes de lab"): its tag is on the same line
    ['.races [data-tabs]', ['events']], // All, the events ("Todos"); in Category, the categories ("Todas")
    ['.races, .race-modal', ['races', 'events']],
    ['.recap-modal', ['notifications', 'wip', 'activityModal', 'coach']] // the weekly recap is built from the ride window's parts
  ];
  // Areas whose wording only fits their own part of the page (the ride window's "Chat" is "Feedback Coach")
  var ONLY_IN_CONTEXT = ['activityModal', 'landing', 'routePlanner'];
  // Very short English ("3m", "IF") only from these areas: elsewhere it often means something else
  var SHORT_OK = ['passport', 'nav', 'common', 'theme', 'footer', 'whatsNew', 'wip', 'prototype'];
  var SKIP = 'script, style, noscript, code, pre, [contenteditable], [translate="no"], [data-no-i18n], ' +
    'body > title, .ds, .ds-only, [data-i18n-wait]'; // title: the artifact has it in the body, and doTitle translates it; data-i18n-wait: an answer being typed out (translated before)
  var ATTRS = ['aria-label', 'placeholder', 'title', 'alt'];

  // ---------- Index: English wording → keys ----------
  var EN = {}, PT = {}, exact = new Map(), lower = new Map(), tpls = [], rich = new Map(), richTpls = [], ptText = new Set(), built = false;
  function flat(o, p, out) {
    Object.keys(o || {}).forEach(function (k) {
      var v = o[k], key = p ? p + '.' + k : k;
      if (v && typeof v === 'object' && !Array.isArray(v)) flat(v, key, out); else out[key] = v;
    });
    return out;
  }
  function nest(s, dict) { return s.replace(/\$t\(([\w.]+)\)/g, function (m, k) { return typeof dict[k] === 'string' ? dict[k] : m; }); }
  function norm(s) { return s.replace(/\s+/g, ' ').trim(); }
  // For matching only: the prototype writes ’ “ ” ′ … where the files have ' " ...
  function kn(s) { return norm(s).replace(/[\u2018\u2019\u2032]/g, "'").replace(/[\u201c\u201d]/g, '"').replace(/\u2026/g, '...'); }
  function esc(s) { return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }
  // Markup for matching: tags without their attributes, entities as characters
  function canon(h) {
    return kn(h.replace(/<(\/?)([a-z0-9]+)[^>]*>/gi, function (m, sl, t) { return '<' + sl + t.toLowerCase() + '>'; })
      .replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'"));
  }
  function push(map, k, c) { var l = map.get(k); if (l) l.push(c); else map.set(k, [c]); }
  function build() {
    EN = flat(data && data.en, '', {}); PT = flat(data && data.pt, '', {});
    var xEN = flat(EXTRA.en, '', {}), xPT = flat(EXTRA.pt, '', {}), xKeys = [];
    // The prototype's own, behind the app's: never a key the app has; for the same English the app's comes first
    // (rank), unless it belongs to another area of the page (ONLY_IN_CONTEXT)
    Object.keys(xEN).forEach(function (k) {
      if (k in EN || typeof xEN[k] !== 'string') return;
      EN[k] = xEN[k]; if (k in xPT) PT[k] = xPT[k]; xKeys.push(k);
    });
    var isX = new Set(xKeys);
    exact = new Map(); lower = new Map(); tpls = []; rich = new Map(); richTpls = []; ptText = new Set();
    Object.keys(EN).forEach(function (k) {
      var en = EN[k], pt = PT[k];
      if (typeof en !== 'string' || typeof pt !== 'string' || !pt.trim()) return;
      en = kn(nest(en, EN)); pt = nest(pt, PT);
      if (!en) return;
      ptText.add(kn(pt)); // Portuguese a script copied back onto the page ("Seguir o sistema") is not missing
      if (/<\/?[a-z]/i.test(en)) { // markup: a whole paragraph (the app's own markup strings are for its components), also once the app has it too
        if (!(k in xEN)) return;
        en = canon(en);
        if (en.indexOf('{{') < 0) { rich.set(en, pt); return; }
        var rv = [], rre = '^' + en.split(/(\{\{[^}]+\}\})/).map(function (part) {
          var v = /^\{\{\s*(\w+)[^}]*\}\}$/.exec(part);
          if (v) { rv.push(v[1]); return '([^<]+?)'; }
          return esc(part);
        }).join('') + '$';
        richTpls.push({ re: new RegExp(rre), vars: rv, pt: pt });
        return;
      }
      var ns = k.split('.')[0], rank = PRIORITY.indexOf(ns);
      var c = { k: k, ns: ns, rank: (rank < 0 ? PRIORITY.length : rank) + (isX.has(k) ? 100 : 0), pt: pt, x: isX.has(k) };
      if (en.indexOf('{{') < 0) { push(exact, en, c); push(lower, en.toLowerCase(), c); return; }
      // {{…}} strings: a pattern with a group per value; skip the ones with too little wording to be safe
      var vars = [], lit = '', bits = en.split(/(\{\{[^}]+\}\})/).filter(Boolean), edge = [], re = '^' + bits.map(function (part, i) {
        var v = /^\{\{\s*([\w]+)[^}]*\}\}$/.exec(part);
        if (v) { vars.push(v[1]); edge.push(i === 0 || i === bits.length - 1); return '(.+?)'; }
        if (part.replace(/[^A-Za-z]/g, '').length > lit.replace(/[^A-Za-z]/g, '').length) lit = part;
        return esc(part);
      }).join('') + '$';
      if (lit.replace(/[^A-Za-z]/g, '').length < 3) return;
      var plural = /_(one|other)$/.test(k) ? k.replace(/_(one|other)$/, '') : null;
      tpls.push({ c: c, re: new RegExp(re), vars: vars, edge: edge, lit: lit.trim(), plural: plural });
    });
    var byRank = function (a, b) { return a.rank - b.rank; };
    exact.forEach(function (l) { l.sort(byRank); }); lower.forEach(function (l) { l.sort(byRank); });
    tpls.sort(function (a, b) { return b.lit.length - a.lit.length || a.c.rank - b.c.rank; });
    built = true;
  }

  function prefer(el) {
    for (var i = 0; el && i < CONTEXT.length; i++) if (el.closest(CONTEXT[i][0])) return CONTEXT[i][1];
    return null;
  }
  function allowed(c, pref, short) {
    var inPref = !!pref && pref.indexOf(c.ns) >= 0;
    if (ONLY_IN_CONTEXT.indexOf(c.ns) >= 0 && !inPref) return false;
    return !short || inPref || SHORT_OK.indexOf(c.ns) >= 0;
  }
  function pick(list, pref, short) {
    if (!list) return null;
    if (pref) for (var i = 0; i < list.length; i++) if (pref.indexOf(list[i].ns) >= 0) return list[i];
    for (var j = 0; j < list.length; j++) if (allowed(list[j], pref, short)) return list[j];
    return null;
  }
  var PLURAL = window.Intl && Intl.PluralRules ? new Intl.PluralRules('pt-PT') : null;
  // A metric's name inside a sentence is an ordinary word in Portuguese: "Tendência de peso", not "Tendência de Peso"
  // (names and acronyms keep their capitals: "VO2 máx", "FTP", "Pontuação InBody" only loses the first one).
  // The same for a bike type: "Bike fit em iBike Studio, bicicleta de estrada" (passport.bikeFit.cardAria); a bike's name
  // keeps its own ("Wahoo KICKR BIKE")
  var COMMON = { metric: 1, bike: 1 };
  function fill(s, vals) {
    return s.replace(/\{\{\s*(\w+)[^}]*\}\}/g, function (m, v, at) {
      if (!(v in vals)) return m;
      var x = vals[v], before = s.slice(0, at).replace(/<[^>]+>/g, '').trim();
      if (COMMON[v] && (v !== 'bike' || /^Bicicleta/.test(x)) && before && !/[.!?:]$/.test(before) && /^[A-ZÀ-Ý][a-zà-ÿ]+(\s|$)/.test(x)) x = x.charAt(0).toLowerCase() + x.slice(1);
      return x;
    });
  }

  // Values the app formats itself rather than translating (they are not in the files): relative times, dates, times
  // and numbers, written the Portuguese way ("há 3 semanas", "ter., 2 dez.", "14:35", "4,2 w/kg", "12 345 m")
  var RTF = window.Intl && Intl.RelativeTimeFormat ? new Intl.RelativeTimeFormat('pt-PT', { numeric: 'auto' }) : null;
  var RTF_ALWAYS = RTF && new Intl.RelativeTimeFormat('pt-PT', { numeric: 'always' });
  var MON = 'jan feb mar apr may jun jul aug sep oct nov dec'.split(' '), MON_PT = 'jan. fev. mar. abr. mai. jun. jul. ago. set. out. nov. dez.'.split(' ');
  var WD = 'mon tue wed thu fri sat sun'.split(' '), WD_PT = 'seg. ter. qua. qui. sex. sáb. dom.'.split(' ');
  var MON_RE = '(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\\.?', WD_RE = '(mon|tue|wed|thu|fri|sat|sun)[a-z]*\\.?';
  var DATE1 = new RegExp('^(?:' + WD_RE + ',?\\s+)?' + MON_RE + '\\s+(\\d{1,2})(?:,?\\s+(\\d{4}))?$', 'i'); // Wed, Dec 2, 2026
  var DATE2 = new RegExp('^(?:' + WD_RE + ',?\\s+)?(\\d{1,2})\\s+' + MON_RE + '(?:,?\\s+(\\d{4}))?$', 'i'); // 2 Nov 2026
  var MONYEAR = new RegExp('^' + MON_RE + '\\s+(\\d{4})$', 'i'); // Jul 2026
  var DAYS = new RegExp('^(\\d{1,2})[–-](\\d{1,2})\\s+' + MON_RE + '(?:\\s+(\\d{4}))?$', 'i'); // 2–4 May, 2–4 May 2027
  var SPAN = new RegExp('^(\\d{1,2} ' + MON_RE + '(?: \\d{4})?) – (\\d{1,2} ' + MON_RE + '(?: \\d{4})?)$', 'i'); // 28 Jun – 3 Jul 2027
  var DAYTIME = new RegExp('^(today|yesterday|' + WD_RE + '),\\s+(\\d{1,2}:\\d{2}(?:\\s?[ap]m)?)$', 'i'); // Today, 7:30
  var NUM = /^([<>≤≥~]\s?|[+−±-]?)(\d{1,3}(?:,\d{3})+|\d+)(?:\.(\d+))?(?:([-–])(\d+)(?:\.(\d+))?)?(\+?)(\s?)(%|°C?|′|″|w\/kg|ml\/kg\/min|km\/h|kg|km|kcal|kJ|bpm|rpm|TSS|min|mm|cm|ms|[wWmshL]|)$/; // a number (or range) and its unit
  function time(s) {
    var m = /^(\d{1,2}):(\d{2})\s?([ap]m)?$/i.exec(s);
    if (!m) return null;
    var h = +m[1];
    if (m[3]) h = h % 12 + (/p/i.test(m[3]) ? 12 : 0);
    return h + ':' + m[2];
  }
  function fmt(t) {
    var m, low = t.toLowerCase(), wd = function (x) { return x ? WD_PT[WD.indexOf(x.slice(0, 3).toLowerCase())] : ''; };
    if (low === 'just now') return 'agora mesmo';
    if (low === 'today') return 'hoje';
    if (low === 'yesterday') return 'ontem';
    // "há 2 dias", "há 1 ano" (not "anteontem" or "ano passado", which read oddly after "Feito" or "Carregado")
    if (RTF && (m = /^(\d+|an?|one) (second|minute|hour|day|week|month|year)s? ago$/i.exec(t))) return RTF_ALWAYS.format(-(isNaN(m[1]) ? 1 : +m[1]), m[2].toLowerCase());
    if (RTF && (m = /^in (\d+|an?|one) (second|minute|hour|day|week|month|year)s?$/i.exec(t))) return RTF_ALWAYS.format(isNaN(m[1]) ? 1 : +m[1], m[2].toLowerCase());
    if ((m = DATE1.exec(t))) return (m[1] ? wd(m[1]) + ', ' : '') + (+m[3]) + ' ' + MON_PT[MON.indexOf(m[2].toLowerCase())] + (m[4] ? ' ' + m[4] : '');
    if ((m = DATE2.exec(t))) return (m[1] ? wd(m[1]) + ', ' : '') + (+m[2]) + ' ' + MON_PT[MON.indexOf(m[3].toLowerCase())] + (m[4] ? ' ' + m[4] : '');
    if ((m = MONYEAR.exec(t))) return MON_PT[MON.indexOf(m[1].toLowerCase())] + ' ' + m[2];
    if ((m = DAYS.exec(t))) return m[1] + '–' + m[2] + ' ' + MON_PT[MON.indexOf(m[3].toLowerCase())] + (m[4] ? ' ' + m[4] : ''); // 2–4 May
    if ((m = SPAN.exec(t))) return fmt(m[1]) + ' – ' + fmt(m[3]);
    if ((m = DAYTIME.exec(t))) return (/^today$/i.test(m[1]) ? 'Hoje' : /^yesterday$/i.test(m[1]) ? 'Ontem' : wd(m[1])) + ', ' + time(m[3]);
    if (/[ap]m$/i.test(t) && (m = time(t))) return m;
    if (/^(?=\d)(\d+h)?\s?(\d+m)?\s?(\d+s)?$/.test(t)) return t; // a duration ("1h 40m", "31s") reads the same
    if ((m = /^(\d+) of (\d+)$/.exec(t))) return m[1] + ' de ' + m[2]; // "1 of 2" (the app's {{current}} of {{total}} has too few words to match)
    if ((m = NUM.exec(t)) && window.Intl) {
      var num = function (i, f) { var d = f ? f.length : 0; return new Intl.NumberFormat('pt-PT', { minimumFractionDigits: d, maximumFractionDigits: d }).format(parseFloat(i.replace(/,/g, '') + (f ? '.' + f : ''))); };
      return m[1] + num(m[2], m[3]) + (m[4] ? m[4] + num(m[5], m[6]) : '') + m[7] + m[8] + m[9]; // may be unchanged ("20 min"): still handled
    }
    return null;
  }
  // One value inside a {{…}} string, or one part of "a · b · c"
  function piece(s, pref) {
    var x = fmt(s); if (x != null) return x;
    var sh = s.length <= 3, c = pick(exact.get(s), pref, sh) || pick(lower.get(s.toLowerCase()), pref, sh);
    if (c) return c.pt;
    if (s.indexOf(', ') > 0) { // a list of values ("250 w, 4.2 w/kg"): each one, if every one is known
      var ps = s.split(', ').map(function (p) { return piece(p, pref); });
      if (ps.every(function (p) { return p != null; })) return ps.join(', ');
    }
    return null;
  }

  // A value caught by a {{…}} string must look like one: short, and at the start or end of the string (where nothing
  // stops it) a number, a known term or a single word. So "Download for Android" is not "Download {{name}}".
  function fits(tp, m, pref) {
    for (var i = 0; i < tp.vars.length; i++) {
      var v = norm(m[i + 1]);
      if (v.length > (/\d/.test(v) ? 64 : 40)) return false; // a file name with a date can be longer
      if (tp.c.x && /^(name|\w+Name)$/.test(tp.vars[i])) continue; // the prototype's {{name}}: any name ("Coach’s note: {{name}}")
      if (tp.edge[i] && !/\d/.test(v) && v.indexOf(' ') > 0 && piece(v, pref) == null) return false;
    }
    return true;
  }

  // The Portuguese for one piece of English, or null
  function tr(text, el, part) {
    var t = kn(text);
    if (!t || !/[A-Za-z]/.test(t)) return t && !part ? fmt(t) : null;
    if (t === 'today' || t === 'yesterday') return fmt(t); // in lowercase as it is written (the cards' dates); "Today" is a text of its own
    var pref = prefer(el), short = t.length <= 3, c = pick(exact.get(t), pref, short) || pick(lower.get(t.toLowerCase()), pref, short);
    if (c) return c.pt;
    var q = /^(["“])([\s\S]+)(["”])$/.exec(text.trim()); // a quote: “…” around a known text
    if (q && !part) { var inner = tr(q[2], el, true); if (inner != null) return q[1] + inner + q[3]; }
    var f = fmt(t);
    if (f != null) return f;
    var best = null;
    for (var i = 0; i < tpls.length; i++) {
      var tp = tpls[i];
      if (best && tp.lit.length < best.tp.lit.length) break; // only equally specific patterns compete
      if (t.indexOf(tp.lit) < 0 || !allowed(tp.c, pref)) continue;
      var m = tp.re.exec(t);
      if (!m || !fits(tp, m, pref)) continue;
      if (!best || (pref && pref.indexOf(tp.c.ns) >= 0 && pref.indexOf(best.tp.c.ns) < 0)) best = { tp: tp, m: m };
    }
    if (!best) {
      // "Wed, Dec 2, 2026 · 2:35 PM", "5s: Fair": each part on its own (a part with no match is still listed as missing)
      var sep = !part && (t.indexOf(' · ') > 0 ? ' · ' : t.indexOf(': ') > 0 ? ': ' : null);
      if (sep) {
        var parts = sep === ': ' ? [t.slice(0, t.indexOf(': ')), t.slice(t.indexOf(': ') + 2)] : t.split(sep), changed = false;
        parts = parts.map(function (p) {
          var x = tr(p, el, true);
          if (x != null) changed = true; else if (/[A-Za-z]{2}/.test(p)) misses.set(p, (misses.get(p) || 0) + 1);
          return x != null ? x : p;
        });
        if (changed) return parts.join(sep);
      }
      return null;
    }
    var vals = {}, tp2 = best.tp;
    tp2.vars.forEach(function (v, j) { var raw = best.m[j + 1], x = piece(norm(raw), pref); vals[v] = x != null ? x : raw; });
    var pt = tp2.c.pt;
    var count = tp2.vars.indexOf('count') >= 0 ? parseFloat(best.m[tp2.vars.indexOf('count') + 1].replace(/,/g, '')) : NaN;
    if (tp2.plural && PLURAL && !isNaN(count)) {
      var form = PLURAL.select(count);
      pt = PT[tp2.plural + '_' + form] || PT[tp2.plural + '_other'] || pt;
      pt = nest(pt, PT);
    }
    return fill(pt, vals);
  }

  // ---------- The page ----------
  var TEXT = new WeakMap(), ATTR = new WeakMap(), RICH = new WeakMap(), misses = new Map(), hits = new Map();
  function skipped(el) { return !el || !!el.closest(SKIP); }
  // A paragraph with bold (or other inline) parts: matched whole against the prototype's markup strings
  var INLINE = /^(STRONG|B|EM|I|A|SPAN|SMALL|BR|SUP|SUB|CODE|MARK|U|S|TIME|BUTTON)$/;
  function richCandidate(el) {
    var inl = false, txt = false, k = el.childNodes;
    for (var i = 0; i < k.length; i++) {
      var c = k[i];
      if (c.nodeType === 3) { if (/[A-Za-z]{2}/.test(c.data)) txt = true; }
      else if (c.nodeType === 1) { if (!INLINE.test(c.tagName) || c.children.length) return false; inl = true; }
    }
    return inl && txt;
  }
  function richMatch(key, el) {
    var pt = rich.get(key);
    if (pt != null) return pt;
    for (var i = 0; i < richTpls.length; i++) {
      var r = richTpls[i], m = r.re.exec(key);
      if (!m) continue;
      var vals = {};
      r.vars.forEach(function (v, j) { var x = piece(norm(m[j + 1]), prefer(el)); vals[v] = x != null ? x : m[j + 1]; });
      return fill(r.pt, vals);
    }
    return null;
  }
  function doRich(el) {
    var rec = RICH.get(el), cur = el.innerHTML;
    if (rec && cur === rec.t) return true;
    var out = (rich.size || richTpls.length) && richMatch(canon(cur), el);
    if (out == null || out === 0) { if (rec) RICH.delete(el); return false; }
    // The Portuguese markup gets the English elements' attributes back (class, aria-label…), by tag and order
    var tmp = document.createElement('div'), src = {};
    tmp.innerHTML = out;
    [].forEach.call(el.querySelectorAll('*'), function (e) { (src[e.tagName] = src[e.tagName] || []).push(e); });
    [].forEach.call(tmp.querySelectorAll('*'), function (e) {
      var o = src[e.tagName] && src[e.tagName].shift();
      if (o) [].forEach.call(o.attributes, function (a) { e.setAttribute(a.name, a.value); });
    });
    var m = /^(\s*)[\s\S]*?(\s*)$/.exec(cur);
    el.innerHTML = m[1] + tmp.innerHTML + m[2];
    RICH.set(el, { o: cur, t: el.innerHTML });
    hits.set(canon(cur), out);
    return true;
  }
  function doText(node) {
    var rec = TEXT.get(node), cur = node.data;
    if (rec && cur === rec.t) return; // already ours
    var out = tr(cur, node.parentElement);
    if (out != null && norm(out) !== norm(cur)) {
      var m = /^(\s*)[\s\S]*?(\s*)$/.exec(cur);
      out = m[1] + out + m[2];
      TEXT.set(node, { o: cur, t: out });
      hits.set(norm(cur), norm(out));
      node.data = out;
    } else {
      if (rec) TEXT.delete(node);
      var n = norm(cur);
      if (out == null && n && /[A-Za-z]{2}/.test(n) && n.length < 200 && !ptText.has(kn(n))) misses.set(n, (misses.get(n) || 0) + 1); // the same in both ("FTP") is not missing
    }
  }
  function doAttr(el, a) {
    var v = el.getAttribute(a);
    if (v == null) return;
    var recs = ATTR.get(el) || {}, rec = recs[a];
    if (rec && v === rec.t) return;
    var out = tr(v, el);
    if (out != null && out !== v) { recs[a] = { o: v, t: out }; ATTR.set(el, recs); el.setAttribute(a, out); }
    else if (rec) delete recs[a];
  }
  function walk(start) {
    var w = document.createTreeWalker(start, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT, {
      acceptNode: function (n) {
        if (n.nodeType === 3) return NodeFilter.FILTER_ACCEPT;
        if (n.matches(SKIP)) return NodeFilter.FILTER_REJECT;
        for (var i = 0; i < ATTRS.length; i++) if (n.hasAttribute(ATTRS[i])) doAttr(n, ATTRS[i]);
        if (richCandidate(n) && doRich(n)) return NodeFilter.FILTER_REJECT;
        return NodeFilter.FILTER_SKIP;
      }
    });
    if (start.nodeType === 1 && start.matches(SKIP)) return;
    if (start.nodeType === 1) {
      for (var i = 0; i < ATTRS.length; i++) if (start.hasAttribute(ATTRS[i])) doAttr(start, ATTRS[i]);
      if (richCandidate(start) && doRich(start)) return;
    }
    var n;
    while ((n = w.nextNode())) doText(n);
  }
  // Back to English: every text and attribute this script changed (and the page did not change since) gets its original
  function restore() {
    [].forEach.call(document.body.querySelectorAll('*'), function (el) {
      var r = RICH.get(el);
      if (r) { if (el.innerHTML === r.t) el.innerHTML = r.o; RICH.delete(el); }
    });
    if (TITLE) { if (document.title === TITLE.t) document.title = TITLE.o; TITLE = null; }
    var w = document.createTreeWalker(document.body, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT), n;
    while ((n = w.nextNode())) {
      if (n.nodeType === 3) { var r = TEXT.get(n); if (r) { if (n.data === r.t) n.data = r.o; TEXT.delete(n); } continue; }
      var recs = ATTR.get(n);
      if (recs) { Object.keys(recs).forEach(function (a) { if (n.getAttribute(a) === recs[a].t) n.setAttribute(a, recs[a].o); }); ATTR.delete(n); }
    }
  }
  var mo = new MutationObserver(function (list) {
    list.forEach(function (r) {
      if (r.type === 'childList') {
        r.addedNodes.forEach(function (n) {
          if (n.nodeType === 3) { if (!skipped(n.parentElement)) doText(n); }
          else if (n.nodeType === 1 && !skipped(n.parentElement)) walk(n);
        });
      } else if (r.type === 'characterData') { if (!skipped(r.target.parentElement)) doText(r.target); }
      else if (r.type === 'attributes' && !skipped(r.target)) doAttr(r.target, r.attributeName);
    });
    mo.takeRecords(); // the changes this callback just made: already translated
  });
  // The tab's title ("Passport · You - CD Coach"), piece by piece
  var TITLE = null;
  function doTitle() {
    var t = document.title;
    if (!t || (TITLE && t === TITLE.t)) return;
    var on = [].filter.call(document.querySelectorAll('main'), function (m) { return !m.hidden; })[0] || null; // its words are the page's
    var changed = false, out = t.split(/( · | - )/).map(function (p, i) {
      if (i % 2) return p;
      var x = tr(p, on, true); if (x != null && x !== p) changed = true; return x != null ? x : p;
    }).join('');
    TITLE = changed ? { o: t, t: out } : null;
    if (changed) document.title = out;
  }
  var titleEl = document.querySelector('title');
  var tmo = titleEl && new MutationObserver(function () { if (lang === 'pt' && built) doTitle(); });
  if (tmo) tmo.observe(titleEl, { childList: true, characterData: true, subtree: true });
  var OBS = { childList: true, characterData: true, attributes: true, attributeFilter: ATTRS, subtree: true };

  function apply() {
    if (!data) return;
    if (!built) build();
    mo.disconnect();
    walk(document.body);
    doTitle();
    mo.observe(document.body, OBS);
  }
  function set(l) {
    l = l === 'pt' ? 'pt' : 'en';
    if (l === lang && (l === 'en' || built)) return;
    lang = l;
    root.lang = l;
    if (l === 'pt') apply(); else { mo.disconnect(); restore(); }
  }

  // The latest files (multi-page prototype only: the artifact can't reach other sites)
  function refresh() {
    if (window.__cdRouter || !window.fetch) return;
    Promise.all(['en', 'pt'].map(function (l) {
      return fetch(SRC + l + '.json', { cache: 'no-cache' }).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); });
    })).then(function (r) {
      var fresh = withFixes({ stamp: Date.now(), source: 'live', en: r[0], pt: r[1] }); // the app's files only (EXTRA stays)
      var same = data && JSON.stringify(data.en) === JSON.stringify(fresh.en) && JSON.stringify(data.pt) === JSON.stringify(fresh.pt);
      try { localStorage.setItem('cd-locales', JSON.stringify(fresh)); } catch (e) {}
      if (same) { data.source = 'live'; return; }
      data = fresh; built = false;
      if (lang === 'pt') { mo.disconnect(); restore(); misses.clear(); apply(); }
    }).catch(function () {});
  }

  var select = document.getElementById('language-select');
  if (select) select.addEventListener('change', function () { set(select.value); });
  window.addEventListener('storage', function (e) { if (e.key === 'cd-lang') set(pickLang()); });

  window.cdI18n = {
    lang: function () { return lang; },
    set: set,
    // A key from the files, with values: cdI18n.t('passport.updated', { ago: '3 days ago' })
    t: function (key, vals) {
      if (!built && data) build();
      var d = lang === 'pt' ? PT : EN, s = d[key];
      if (vals && 'count' in vals && PLURAL) s = d[key + '_' + (lang === 'pt' ? PLURAL.select(+vals.count) : (+vals.count === 1 ? 'one' : 'other'))] || d[key + '_other'] || s;
      return typeof s === 'string' ? fill(nest(s, d), vals || {}) : key;
    },
    // English still on the page (and how often), for finding copy with no translation yet
    missing: function () { return Array.from(misses.entries()).sort(function (a, b) { return b[1] - a[1]; }); },
    translated: function () { return Array.from(hits.entries()); },
    // For checking: the Portuguese for a piece of English here (null: none), and whether an element is left alone
    match: function (s, el) { if (!built && data) build(); return tr(s, el); },
    // Markup (a paragraph's innerHTML) → its Portuguese, or null
    matchHTML: function (h, el) { if (!built && data) build(); return richMatch(canon(h), el || null); },
    // Translate an element right away (before a script types it out word by word; it then sets data-i18n-wait on it
    // while typing so the partial text is left alone)
    translate: function (el) { if (lang === 'pt' && data && el) { if (!built) build(); walk(el); } },
    skipped: skipped,
    source: function () { return data ? (data.source || 'copy') + ' · ' + new Date(data.stamp).toISOString().slice(0, 16) : 'none'; },
    refresh: refresh
  };

  root.lang = lang;
  if (lang === 'pt') apply();
  refresh();
})();
