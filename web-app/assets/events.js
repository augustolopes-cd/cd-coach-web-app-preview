// Events: the races of the season in Portugal, from Camisola (our free race calendar), on a map and in a list.
// From 1024px the list is beside a map as tall as the window, every race named down the country's sides; a race opens under the
// map, folded up to a band. Below 1024px: the map or the list on the whole screen, one circle for several pins, a card for the
// pin tapped, and the race in a bottom sheet with a map of its own. The map: drag, scroll or pinch to zoom; names come and go.
// The page is called Events; each thing in it is a race, so the classes and the names here are races-, race-.
// A race's link is the address: #events/<race> (events.html: #<race>), so Back closes it.
// The data is events-data.js, written by build.py from Camisola's folder. Saved races: localStorage "cd-races-saved".
// Words are written in English and translated by i18n.js; names, places, dates and numbers are data, in the page's language, translate="no".
(function () {
  const view = document.querySelector('[data-races]');
  if (!view) return;
  const DATA = window.CAMISOLA_EVENTS, MAP = window.CAMISOLA_MAP, ICON = window.CD_ICON || (() => '');
  if (!DATA || !MAP) {
    view.innerHTML = '<div class="empty-state"><p class="font-title-4-mobile text-body lg:font-title-4">Events couldn’t load</p><p class="font-text-small text-body-muted">Camisola’s calendar isn’t here. Try again later.</p></div>';
    return;
  }
  const { GEO, LAND, RIVERS, FR, ORG } = MAP, BOX = FR.pt, router = !!window.__cdRouter;
  const CITIES = MAP.CITIES.slice(0, MAP.CITIES.findIndex(c => c[0] === 'Madrid') >>> 0); // Portugal's towns only (Spain's start at Madrid)
  const $ = (q, r = view) => r.querySelector(q), $$ = (q, r = view) => Array.from(r.querySelectorAll(q));
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
  const no = s => '<span translate="no">' + s + '</span>'; // data, already escaped: not translated
  const day = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
  const fold = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[’']/g, '');
  const host = u => { try { return new URL(u).hostname.replace('www.', ''); } catch (x) { return ''; } };
  // A race with no page of its own opens its organiser's Instagram; once Camisola has its page, that one
  const SOCIAL = { 'Cycling District': 'https://www.instagram.com/cycling.district/' };
  const now = new Date(), today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const EV = DATA.filter(e => (e.country || 'pt') === 'pt' && GEO[e.place]).map(e => ({
    ...e, url: e.url || SOCIAL[e.org], org: e.org || ORG[host(e.url)] || '', id: fold(e.name).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''), d: day(e.start),
    max: e.routes.length ? Math.max(...e.routes.map(r => r[1])) : null, left: Math.round((day(e.start) - today) / 864e5),
    ends: Math.round((day(e.end || e.start) - today) / 864e5) // days until the last day: a race of several days isn't over after the first
  })).sort((a, b) => a.start.localeCompare(b.start));
  // Half the races are named down the left of the country, half down the right: the western half on the left
  const west = EV.slice().sort((a, b) => GEO[a.place][1] - GEO[b.place][1]).slice(0, Math.floor(EV.length / 2));

  // ---------- Words, dates and numbers ----------
  const lang = () => window.cdI18n && cdI18n.lang() === 'pt' ? 'pt' : 'en';
  const loc = () => lang() === 'pt' ? 'pt-PT' : 'en-GB', cap = s => s.charAt(0).toUpperCase() + s.slice(1);
  const num = (n, d = 1) => new Intl.NumberFormat(loc(), { maximumFractionDigits: d }).format(n), km = n => num(n) + ' km', mt = n => num(n, 0) + ' m';
  const dt = (d, o) => new Intl.DateTimeFormat(loc(), o).format(d).replace('Sept ', 'Sep ').replace(/Sept$/, 'Sep'); // three letters, as every other date
  const span = (a, b, o) => b && b !== a ? new Intl.DateTimeFormat(loc(), o).formatRange(day(a), day(b)).replace(/\s*[–-]\s*/g, '–') : dt(day(a), o);
  const when = e => span(e.start, e.end, { day: 'numeric', month: 'long' }), full = e => span(e.start, e.end, { day: 'numeric', month: 'long', year: 'numeric' });
  const short = e => { // 16 Jan, 28–31 Jan, 30 Jan–2 Feb: beside a pin
    const m = dt(e.d, { month: 'short' }), f = e.end && day(e.end);
    if (f && f.getMonth() !== e.d.getMonth()) return e.d.getDate() + ' ' + m + '–' + f.getDate() + ' ' + dt(f, { month: 'short' });
    return e.d.getDate() + (f ? '–' + f.getDate() : '') + ' ' + m;
  };
  const monthName = m => cap(dt(new Date(2027, m, 1), { month: 'long' }));
  const TERRAIN = ['Flat', 'Rolling', 'Hilly', 'Mountainous'], terrain = r => r[2] == null ? null : TERRAIN[[7, 13, 22].filter(x => r[2] / r[1] >= x).length];
  const note = r => r[5] && (r[5][lang()] || r[5].en);
  const toGo = e => e.left > 1 ? e.left + ' days to go' : e.left === 1 ? '1 day to go' : e.left === 0 ? 'Today' : e.ends >= 0 ? 'On now' : 'Finished';
  const gap = n => { const w = Math.floor(n / 7); return n === 1 ? '1 day' : w > 1 ? n + ' days (' + w + ' weeks)' : w === 1 ? n + ' days (1 week)' : n + ' days'; };
  const dists = e => { if (!e.routes.length) return null; const K = e.routes.map(r => r[1]), M = Math.max(...K), m = Math.min(...K); return m === M ? km(M) : num(m) + '–' + km(M); };

  // What a race is: road, mountain bike or just gravel; it may also be ultra distance, have gravel or a time trial, or be indoor.
  // Each has its colour and its icon (icons.js, 16px, named as here), on its pin and beside its name. A time trial is never a pin's own
  const TYPES = ['road', 'mtb', 'gravel', 'ultra', 'tt', 'indoor'];
  const KIND = { road: 'Road', mtb: 'MTB', gravel: 'Gravel', ultra: 'Ultra distance', tt: 'Time trial', indoor: 'Indoor' };
  const LOW = { en: { road: 'road', mtb: 'MTB', gravel: 'gravel', ultra: 'ultra distance', tt: 'time trial', indoor: 'indoor' },
    pt: { road: 'estrada', mtb: 'BTT', gravel: 'gravel', ultra: 'ultra distância', tt: 'contrarrelógio', indoor: 'indoor' } };
  const kinds = e => e.indoor ? ['indoor'] : [e.ultra && 'ultra', e.mtb && 'mtb', (e.road === true || !e.mtb && e.road !== false) && 'road', e.gravel && 'gravel',
    (e.tt || e.routes.some(r => r[0] === 'Time trial')) && 'tt'].filter(Boolean);
  const kindText = e => new Intl.ListFormat(loc(), { type: 'conjunction' }).format(kinds(e).map((k, i) => i ? LOW[lang()][k] : cap(LOW[lang()][k])));
  const where = e => e.indoor ? e.place + (e.online ? ' · Online' : '') + ' · ' + e.app : e.to ? e.place + '–' + e.to : e.place;
  const badge = k => '<i class="race-cat race-cat-' + k + '" aria-hidden="true">' + ICON(k) + '</i>';
  const named = e => '<span class="race-cats race-cats-named">' + kinds(e).map(k => '<span>' + badge(k) + '<span>' + KIND[k] + '</span></span>').join('') + '</span>';
  const UCI = 'UCI Gran Fondo World Series', uci = e => e.uci ? ' <abbr class="race-uci" title="' + UCI + '" translate="no">UCI</abbr>' : '';

  // ---------- What's shown ----------
  let saved = new Set();
  try { saved = new Set((localStorage.getItem('cd-races-saved') || '').split(',').filter(Boolean)); } catch (x) {}
  const keep = () => { try { localStorage.setItem('cd-races-saved', Array.from(saved).join(',')); } catch (x) {} };
  const desk = matchMedia('(min-width: 1024px)'); // at least this wide: the list and the map side by side. Narrower: one at a time
  const F = { q: '', type: 'all', tab: 'events', view: 'map' }; // tab: events (all) or saved. view, narrow only: map or list
  let picked = null, drawers = [], fonts = 0, redraw = null, cover = null, built = false, was = '', edges = () => {}; // picked: narrow, the race whose card is open over the map
  const match = e => (F.type === 'all' || kinds(e).includes(F.type)) && (F.tab !== 'saved' || saved.has(e.id)) &&
    F.q.split(/\s+/).every(w => fold(where(e) + ' ' + e.name + ' ' + e.org + (e.uci ? ' ' + UCI : '') + ' ' + kinds(e).map(k => KIND[k] + ' ' + LOW.pt[k]).join(' ')).includes(fold(w)));
  const filtered = () => !!F.q || F.type !== 'all';
  const href = id => (router ? '#events/' : '#') + id;
  const hashEvent = () => { const h = location.hash.slice(1).split('/'), id = router ? h[0] === 'events' && h[1] : h[0]; return id ? EV.find(x => x.id === id) || null : null; };
  const shut = () => { if (dlg.open) dlg.close(); if (hashEvent()) location.hash = '#events'; };
  function watch(el, draw, mine) { const ro = new ResizeObserver(() => draw()); ro.observe(el); if (!mine) drawers.push(ro); draw(); } // mine: kept across rebuilds

  // ---------- The map ----------
  function smooth(P, closed) {
    const n = P.length, at = i => closed ? P[(i + n) % n] : P[Math.max(0, Math.min(n - 1, i))], c = .13; let d = 'M' + P[0];
    for (let i = 0; i < (closed ? n : n - 1); i++) { const [a, b, e, f] = [at(i - 1), at(i), at(i + 1), at(i + 2)]; d += 'C' + [b[0] + (e[0] - a[0]) * c, b[1] + (e[1] - a[1]) * c, e[0] - (f[0] - b[0]) * c, e[1] - (f[1] - b[1]) * c, e[0], e[1]].map(v => v.toFixed(1)); }
    return d + (closed ? 'Z' : '');
  }
  const ink = document.createElement('canvas').getContext('2d'), wide = (txt, font) => { ink.font = font + ' ' + getComputedStyle(view).fontFamily; return ink.measureText(txt).width; };
  const BIG = { k: 1, x: 0, y: 0 }, SMALL = { k: 1, x: 0, y: 0 }; // each map's view: how far in, and how far moved (px)
  // The whole country fits at k 1: with room down its sides for the names from 600px wide (a little to the left up to 880px, so
  // the names on the right clear the buttons), and room over and under it for what lies on the map below 1024px (app)
  const fit = (W, H, app) => { const b = BOX, kx = Math.cos(39.6 * Math.PI / 180), side = W >= 600 ? 400 : 48, s = Math.min((H - (app ? Math.min(168, H * .3) : 88)) / b.h, (W - side) / (b.w * kx)); return { kx, s, ox: (W - b.w * kx * s) / 2 - (W >= 600 && W < 880 ? 40 : 0), oy: (H - b.h * s) / 2 - 8, lo0: b.lo0, la0: b.la0 }; };
  const BAND = 320; // the map over an open race, on desktop (prototype.css: .races.is-open .races-map)
  // small: the one at the top of a race's sheet, around its town; only a pinch or the buttons zoom it, so that scrolling scrolls the sheet
  function bigMap(el, small) {
    const V = small ? SMALL : BIG, ZMAX = small ? 24 : 20, STEPS = 60, ks = Array.from({ length: STEPS + 1 }, (_, i) => ZMAX ** (i / STEPS));
    // 1024px and wider, with a race open: the same map, folded up to a band at its top. It keeps its size and is only seen through the band
    const opened = () => !small && desk.matches && view.classList.contains('is-open'), kmin = () => opened() ? .3 : 1;
    const fence = (g, W, H) => { const c = (n, v, whole) => { const r = v - whole * g.k; return Math.max(Math.min(r, 0) - .35 * v, Math.min(Math.max(r, 0) + .35 * v, n)); }; g.x = c(g.x, W, W); g.y = c(g.y, opened() ? BAND : H, H); return g; }; // never further off than a third of what's seen
    // What's drawn stays in the page and is only moved, so names can fade in and out, and a finger never loses what it's on
    el.innerHTML = '<svg role="group" aria-label="Map of Portugal with the races"><g translate="no"></g><g translate="no"></g><g translate="no"></g><g></g></svg>';
    const [ground, towns, ways, pins] = el.firstChild.children, nodes = new Map();
    const node = (id, g, make) => { if (!nodes.has(id)) { g.insertAdjacentHTML('beforeend', make()); nodes.set(id, g.lastElementChild); } return nodes.get(id); };
    const fill = (n, h) => { if (n.h !== h) n.innerHTML = n.h = h; }, put = (n, x, y) => n.setAttribute('transform', 'translate(' + x.toFixed(1) + ' ' + y.toFixed(1) + ')');
    // Where the pins are, zoomed in k times (not moved): neighbouring towns side by side; on a small screen, one circle for several until they're apart
    const spread = (M, k) => {
      const at = {}, groups = [], lone = new Set(EV), near = (a, b) => Math.hypot(at[a.id][0] - at[b.id][0], at[a.id][1] - at[b.id][1]);
      for (const e of EV) at[e.id] = M.xy(GEO[e.place]).map(v => v * k);
      if (M.tight && k < 2.6) for (const e of M.shown) if (lone.has(e)) {
        const G = [e]; for (const a of G) for (const b of M.shown) if (!G.includes(b) && near(a, b) < 28) G.push(b);
        if (G.length > 1) { G.forEach(x => lone.delete(x)); groups.push([G, G.reduce((n, x) => n + at[x.id][0], 0) / G.length, G.reduce((n, x) => n + at[x.id][1], 0) / G.length]); }
      }
      const L = EV.filter(e => lone.has(e)).map(e => at[e.id]), apart = M.tight && k >= 2.6 ? 34 : 26;
      for (let n = 0, moved = true; n < 20 && moved; n++) {
        moved = false;
        for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) {
          const p = L[i], q = L[j], dy = q[1] - p[1], dx = q[0] - p[0] || (dy ? 0 : .01), d = Math.hypot(dx, dy), m = (apart - d) / 2 / d;
          if (d < apart) { moved = true; p[0] -= dx * m; p[1] -= dy * m; q[0] += dx * m; q[1] += dy * m; }
        }
      }
      return { at, lone, groups };
    };
    // Names: each has one side of its pin, at any zoom, and the zoom from which it fits there all the way in. Zooming in only adds
    // names, zooming out only takes them away, and moving the map changes nothing
    const SIDE = (s, w, g) => [['start', g, 6, g - 2, -11], ['end', -g, 6, -g - w - 2, -11], ['middle', 0, g + 14, -w / 2 - 2, g - 2], ['middle', 0, -g - 4, -w / 2 - 2, -g - 20]][s]; // right, left, under, over: its anchor, where it's written, its corner
    const names = (M, events, sel, sides) => {
      const S = ks.map(k => spread(M, k)), show = {}, hit = (b, q) => b[0] < q[0] + q[2] && q[0] < b[0] + b[2] && b[1] < q[1] + q[3] && q[1] < b[1] + b[3];
      const busy = S.map((z, i) => [...events.filter(e => z.lone.has(e)).map(e => [z.at[e.id][0] - 13, z.at[e.id][1] - (e.uci ? 24 : 13), 26, e.uci ? 37 : 26]), ...z.groups.map(g => [g[1] - 18, g[2] - 18, 36, 36]), ...(i ? [] : M.ui)]);
      const free = (i, p, b) => { if (!p) return false; b = [p[0] + b[0], p[1] + b[1], b[2], b[3]]; return (i || b[0] > 4 && b[1] > 4 && b[0] + b[2] < M.W - 4 && b[1] + b[3] < M.H - 4) && !busy[i].some(q => hit(b, q)); };
      const from = (at, b, min) => { let i = STEPS; while (i >= 0 && ks[i] >= min && free(i, at(i), b)) i--; return i + 1; };
      const take = (at, b, i) => { for (; i <= STEPS; i++) { const p = at(i); if (p) busy[i].push([p[0] + b[0], p[1] + b[1], b[2], b[3]]); } };
      const kAt = i => ks[i] == null ? Infinity : ks[i];
      const add = (id, at, w, h, g, order, must, min = 1) => {
        let best; for (const s of sides && sides[id] ? [sides[id].side] : order) { const q = SIDE(s, w, g), b = [q[3], q[4], w + 4, h], i = from(at, b, min); if (!best || i < best.i) best = { s, b, i }; }
        if (must) best.i = 0; take(at, best.b, best.i); show[id] = { side: best.s, w, g, one: kAt(best.i), two: Infinity };
      };
      const A = e => i => S[i].lone.has(e) ? S[i].at[e.id] : null, P = p => i => M.xy(p).map(v => v * ks[i]), order = sel ? [sel, ...events.filter(e => e !== sel)] : events;
      if (sel) add(sel.id, A(sel), wide(sel.place, '600 16px'), 22, 24, [0, 1, 2, 3], true);
      for (const e of order) if (e.to && (e === sel || F.type === 'ultra')) { take(P(GEO[e.to]), [-8, -8, 16, 16], 0); add('to ' + e.id, P(GEO[e.to]), wide(e.to, '500 14px'), 20, 14, GEO[e.to][1] < -8 ? [1, 2, 3, 0] : [0, 2, 3, 1], true); }
      for (const e of order) if (e !== sel) add(e.id, A(e), wide(e.place, '600 16px'), 22, 18, [0, 1, 2, 3]);
      for (const e of order) {
        const q = show[e.id]; if (q.side === 3) continue;
        const w = Math.max(q.w, wide(sub(e), '500 14px')), c = SIDE(q.side, w, q.g), b = [c[3], c[4] + 22, w + 4, 19], i = Math.max(e === sel ? 0 : from(A(e), b, M.roomy ? 1 : 2), ks.findIndex(k => k >= q.one));
        if (q.one < Infinity && i <= STEPS) { take(A(e), b, i); q.two = ks[i]; }
      }
      if (!M.far) CITIES.forEach(([n, la, lo, m], i) => {
        if (GEO[n]) return;
        const p = P([la, lo]), dot = [-5, -5, 10, 10], min = m || (i < 9 ? 1.3 : 2.2);
        add(n, p, wide(n, '500 13px'), 20, 11, [0, 1, 2, 3], false, Math.max(min, kAt(from(p, dot, min))));
        if (show[n].one < Infinity) take(p, dot, ks.indexOf(show[n].one));
      });
      return show;
    };
    const sub = e => e.max ? short(e) + ', ' + km(e.max) : short(e); let sidesKey, sides, namesKey, show, notes;
    const draw = () => {
      const W = el.clientWidth, H = el.clientHeight; if (!W) return;
      fence(V, W, H);
      const app = !small && !desk.matches, { kx, s, ox, oy, lo0, la0 } = fit(W, H, app), sel = app ? picked : hashEvent(), far = (small || opened()) && sel && sel.to, seen = e => e === sel || match(e), roomy = W >= 600, k = V.k;
      const xy = ([la, lo]) => [ox + (lo - lo0) * kx * s, oy + (la0 - la) * s], on = p => { const q = xy(p); return [q[0] * k + V.x, q[1] * k + V.y]; }, flip = q => on([q[1], q[0]]), X = lo => on([0, lo])[0], Y = la => on([la, 0])[1];
      const M = { W, H, xy, far, roomy, tight: app && (!roomy || H < 480), shown: EV.filter(seen), ui: app ? [[0, 0, W, 68], [0, H - 80, W, 80], [W - 68, H - 244, 68, 160]] : small ? [] : [[W - 84, 0, 84, 184], [0, H - 64, 400, 64]] };
      // the names' sides change with the map's size; the zoom each one shows at, with the filters and the race that's open too
      const size = [W, H, app, far && sel.id, lang(), fonts].join(), state = [size, sel && sel.id, F.type, ...M.shown.map(e => e.id)].join();
      if (sidesKey !== size) {
        sidesKey = size; sides = names({ ...M, shown: EV }, far ? [sel] : EV, far ? sel : null); notes = null;
        if (!small && roomy && H > 480) { // the whole country: names down each side, as close to their own pin's height as they can be without touching
          notes = {}; const at = spread({ ...M, shown: EV }, 1).at;
          for (const side of [0, 1]) {
            const L = EV.filter(e => west.includes(e) === !side).map(e => ({ e, y: at[e.id][1], k: at[e.id][1] + (side ? 0 : at[e.id][0] * .35) })).sort((a, b) => a.k - b.k);
            const top = app ? 96 : H > 640 ? 40 : 24, end = H - (app ? 104 : top), gp = Math.min(H > 760 ? 56 : 48, (end - top) / (L.length - 1));
            L.forEach((l, i) => { l.y = Math.max(l.y, i ? L[i - 1].y + gp : top); }); for (let i = L.length - 1; i >= 0; i--) L[i].y = Math.min(L[i].y, i < L.length - 1 ? L[i + 1].y - gp : end);
            for (const l of L) {
              const [x, y] = at[l.e.id], lx = (side ? xy([0, -6.19])[0] + 20 : xy([0, -9.5])[0] - 20) - x, ly = l.y - y, a = side ? 'start' : 'end', d = side ? 1 : -1;
              notes[l.e.id] = '<g class="rm-note"><path class="rm-lead" d="M0 0L' + (lx - d * 12) + ' ' + ly + 'H' + (lx - d * 4) + '"/><rect x="' + (side ? lx - 4 : lx - 176) + '" y="' + (ly - 22) + '" width="180" height="46" fill="transparent"/><text class="rm-nm" x="' + lx + '" y="' + (ly - 2) + '" text-anchor="' + a + '">' + esc(l.e.place) + '</text><text class="rm-sub" x="' + lx + '" y="' + (ly + 17) + '" text-anchor="' + a + '">' + sub(l.e) + '</text></g>';
            }
          }
        }
      }
      if (namesKey !== state) { namesKey = state; show = names(M, far ? [sel] : M.shown, sel, sides); }
      el.firstChild.classList.toggle('rm-whole', !!notes && k < 1.05 && !opened());
      // the ground
      let o = ''; const st = k * s > 620 ? .25 : k * s > 300 ? .5 : 1;
      for (let i = -20; i < 8; i += st) { const x = X(i); if (x > 0 && x < W) o += '<path class="rm-grid" d="M' + x + ' 0V' + H + '"/>'; }
      for (let i = 32; i < 48; i += st) { const y = Y(i); if (y > 0 && y < H) o += '<path class="rm-grid" d="M0 ' + y + 'H' + W + '"/>'; }
      ground.innerHTML = o + '<path class="rm-land" d="' + smooth(LAND.map(flip), true) + '"/>' + RIVERS.map(q => '<path class="rm-river" style="stroke-width:' + 2.5 * Math.sqrt(k) + '" d="' + smooth(q.map(flip)) + '"/>').join('');
      const { at, lone, groups } = spread(M, k); draw.alone = e => lone.has(e); for (const id in at) { at[id][0] += V.x; at[id][1] += V.y; }
      const lit = (n, c, min) => { const was = n.classList.contains(c), is = k >= min * (was ? .97 : 1); n.classList.toggle(c, is); return is; }; // a little slower to go than to come, so it doesn't flicker
      for (const [n, la, lo] of CITIES) if (!GEO[n]) {
        const q = show[n], g = node(n, towns, () => '<g class="rm-town"></g>'), [x, y] = on([la, lo]); if (!q) { g.classList.remove('l1'); continue; } const c = SIDE(q.side, q.w, 11);
        fill(g, '<circle class="rm-town" r="3"/><text class="rm-town" x="' + c[1] + '" y="' + (c[2] - 1) + '" text-anchor="' + c[0] + '">' + (lang() === 'en' && n === 'Lisboa' ? 'Lisbon' : esc(n)) + '</text>'); put(g, x, y); lit(g, 'l1', q.one);
      }
      for (const e of EV) if (e.to) { // ultra distance: as the crow flies, to its finish. On show when it's open or its category is; otherwise when it's pointed at
        const g = node('to ' + e.id, ways, () => '<g class="rm-way" data-id="' + e.id + '"></g>'), [x1, y1] = at[e.id], [x2, y2] = on(GEO[e.to]), q = show['to ' + e.id], c = SIDE(q ? q.side : GEO[e.to][1] < -8 ? 1 : 0, 0, 14);
        g.style.display = seen(e) && (!far || e === sel) ? '' : 'none'; g.classList.toggle('show', e === sel || F.type === 'ultra');
        g.innerHTML = '<path d="M' + x1 + ' ' + y1 + 'L' + x2 + ' ' + y2 + '"/><rect x="' + (x2 - 5) + '" y="' + (y2 - 5) + '" width="10" height="10" rx="2"/><text class="rm-lbl" x="' + (x2 + c[1]) + '" y="' + (y2 + c[2] - 1) + '" text-anchor="' + c[0] + '">' + esc(e.to) + '</text>';
      }
      for (const e of EV) {
        const a = node(e.id, pins, () => '<a class="rm-pt" href="' + href(e.id) + '" data-id="' + e.id + '" translate="no" aria-label="' + esc(e.name + ', ' + e.place + ', ' + full(e) + (e.uci ? ', ' + UCI : '')) + '"></a>');
        const [x, y] = a.at = at[e.id], yes = seen(e), q = show[e.id] || { ...sides[e.id], one: Infinity, two: Infinity }, kind = !small && F.type !== 'tt' && kinds(e).includes(F.type) ? F.type : kinds(e)[0];
        a.style.display = lone.has(e) && (!far || e === sel) ? '' : 'none'; if (a.style.display) continue;
        // over a race's own map, no names cut off by the edge or under the buttons; over the band, none under its Back button
        const c = SIDE(q.side, q.w, q.g), in2 = e === sel || small && x + c[3] > 4 && y + c[4] > 4 && x + c[3] + q.w < W - (y < 84 || y > H - 124 ? 88 : 4) && y + c[4] + 41 < H - 4 || !small && !(opened() && x + c[3] < 200 && y + c[4] < 68);
        fill(a, '<circle class="rm-halo" r="' + (app ? 20 : 17) + '"/><circle class="rm-pin rm-' + kind + '" r="11"/><g class="rm-cat-in rm-' + kind + '" transform="translate(-8 -8)">' + ICON(kind) + '</g>' +
          (e.gravel && kind !== 'gravel' ? '<circle class="rm-pin rm-gravel" cx="9" cy="-8" r="4.5"/>' : '') +
          (e.uci ? '<g class="rm-uci"><rect x="-14" y="-23" width="28" height="15" rx="3"/><text y="-12" text-anchor="middle">UCI</text></g>' : '') + (notes && notes[e.id] || '') +
          '<g class="rm-near"><text class="rm-nm rm-lbl" x="' + c[1] + '" y="' + c[2] + '" text-anchor="' + c[0] + '">' + esc(e.place) + '</text><text class="rm-sub rm-lbl" x="' + c[1] + '" y="' + (c[2] + 19) + '" text-anchor="' + c[0] + '">' + sub(e) + '</text></g>');
        put(a, x, y); a.classList.toggle('out', !yes); a.classList.toggle('sel', e === sel); if (yes) a.removeAttribute('tabindex'); else a.setAttribute('tabindex', -1);
        lit(a, 'l1', in2 ? q.one : Infinity); lit(a, 'l2', in2 ? q.two : Infinity);
      }
      const open = new Set();
      for (const [G, x, y] of groups) {
        const id = 'group ' + G.map(e => e.id).sort().join(), a = node(id, pins, () => '<a class="rm-pt rm-cl" href="#" role="button" data-ids="' + G.map(e => e.id).join() + '" aria-label="' + G.length + ' races in this area"><circle class="rm-halo" r="24"/><circle class="rm-pin" r="16"/><text y="5.5" text-anchor="middle">' + G.length + '</text></a>');
        open.add(a); a.dataset.group = [x / k, y / k]; a.style.display = ''; put(a, x + V.x, y + V.y);
      }
      for (const a of $$('.rm-cl', pins)) if (!open.has(a)) a.style.display = 'none';
      const btn = z => $('[data-zoom="' + z + '"]', el.parentElement) || {};
      btn('in').disabled = k >= ZMAX; btn('out').disabled = k <= kmin() + .001; btn('all').disabled = k <= 1 && !V.x && !V.y;
      if (!small) placeCard(at, W, H); draw.at = at;
    };
    const glide = handle(el, draw, V, ZMAX, small, { fence, kmin, opened }); let was = '';
    draw.near = (x, y, done) => { const k = 3.6; glide({ k, x: el.clientWidth / 2 - x * k, y: el.clientHeight / 2 - y * k }, 250, done); };
    // the map slides just enough for the tapped pin's card to show whole
    draw.room = e => { const p = draw.at && draw.at[e.id], H = el.clientHeight; if (!p || desk.matches) return; const y = roomFor(p[1], H); if (y !== p[1]) glide({ k: V.k, x: V.x, y: V.y + y - p[1] }); };
    // to a race's pin, as far in as the map is already; further if the pin is one of several in a circle
    draw.reach = e => { const W = el.clientWidth, H = el.clientHeight; if (!W) return; const { kx, s, ox, oy, lo0, la0 } = fit(W, H, !small && !desk.matches), k = draw.alone(e) ? V.k : Math.max(V.k, 2.7), [la, lo] = GEO[e.place]; if (k > 1) glide({ k, x: W / 2 - (ox + (lo - lo0) * kx * s) * k, y: roomFor(H / 2, H) - (oy + (la0 - la) * s) * k }, 400); };
    // into the band, around a race's town or from its start to its finish, as the band folds up (.45s, as in prototype.css); and back out to the view it was in
    draw.frame = (e, now, keepView) => {
      if (keepView) V.back = { k: V.k, x: V.x, y: V.y, id: e.id };
      V.at = e;
      const W = el.clientWidth; if (!W) return; const { kx, s, ox, oy, lo0, la0 } = fit(W, el.clientHeight, false), a = GEO[e.place], b = GEO[e.to || e.place], la = (a[0] + b[0]) / 2, lo = (a[1] + b[1]) / 2;
      const k = e.to ? Math.max(.3, Math.min(ZMAX, (BAND - 96) / s / Math.abs(a[0] - b[0]), (W - 200) / s / kx / Math.abs(a[1] - b[1]))) : Math.min(ZMAX, 270 / s), goal = { k, x: W / 2 - (ox + (lo - lo0) * kx * s) * k, y: BAND / 2 - (oy + (la0 - la) * s) * k };
      if (now) { Object.assign(V, goal); draw(); } else glide(goal, 450);
    };
    // back around the last race opened, as far in as the map was before (from the whole country: 2 times in). One race from the whole country: the whole country again
    draw.unfold = () => {
      const b = V.back, e = V.at, W = el.clientWidth, H = el.clientHeight; V.back = V.at = null; if (!W) return;
      if (!b || !e || e.id === b.id && b.k < 1.05) return glide(b ? { k: b.k, x: b.x, y: b.y } : { k: 1, x: 0, y: 0 }, 450);
      const { kx, s, ox, oy, lo0, la0 } = fit(W, H, false), [la, lo] = GEO[e.place], k = Math.max(2, b.k); glide(fence({ k, x: W / 2 - (ox + (lo - lo0) * kx * s) * k, y: H / 2 - (oy + (la0 - la) * s) * k }, W, H), 450);
    };
    draw.focus = (e, glideTo) => { // around a race's town, or from its start to its finish
      const W = el.clientWidth, H = el.clientHeight; if (!W) return; const { kx, s, ox, oy, lo0, la0 } = fit(W, H, !small && !desk.matches), a = GEO[e.place], b = GEO[e.to || e.place], la = (a[0] + b[0]) / 2, lo = (a[1] + b[1]) / 2;
      const k = e.to ? Math.max(1, Math.min((H - (small ? 96 : 240)) / s / Math.abs(a[0] - b[0]), (W - 200) / s / kx / Math.abs(a[1] - b[1]))) : Math.max(1, Math.min(ZMAX, 270 / s)), goal = { k, x: W / 2 - (ox + (lo - lo0) * kx * s) * k, y: H / 2 - (oy + (la0 - la) * s) * k };
      was = W + 'x' + H; if (glideTo) glide(goal); else { Object.assign(V, goal); draw(); }
    };
    watch(el, small ? () => { const e = hashEvent(), size = el.clientWidth + 'x' + el.clientHeight; if (e && size !== was) draw.focus(e); else draw(); } : draw, small);
    return draw;
  }
  // Moving the map: drag, scroll with Ctrl or pinch, double click, the buttons (data-zoom)
  function handle(el, draw, V, ZMAX, small, { fence, kmin, opened }) {
    let frame = 0, anim = 0, aim = null, onMap = false, dragged = false, pinched = false, A = null, trail = [], last = 0; const P = new Map(), S = el.parentElement, calm = matchMedia('(prefers-reduced-motion: reduce)');
    const paint = () => { frame = frame || requestAnimationFrame(() => { frame = 0; draw(); }); }, stop = () => { cancelAnimationFrame(anim); aim = null; };
    const spotOf = ev => { const b = el.getBoundingClientRect(); return [ev.clientX - b.left, ev.clientY - b.top]; };
    const to = (px, py, k) => { const m = kmin(); k = Math.max(m, Math.min(ZMAX, k)); V.x = px - (px - V.x) * k / V.k; V.y = py - (py - V.y) * k / V.k; if (k === 1 && m === 1 && V.k > 1) V.x = V.y = 0; V.k = k; };
    const glide = (goal, time = 250, done) => { // to a view
      stop(); aim = goal; const a = { ...V }, t0 = performance.now(), ms = calm.matches ? 0 : time;
      const step = t => { const p = ms ? Math.min(1, (t - t0) / ms) : 1, q = 1 - (1 - p) ** 3; for (const n of ['k', 'x', 'y']) V[n] = a[n] + (goal[n] - a[n]) * q; draw(); if (p < 1) anim = requestAnimationFrame(step); else { aim = null; if (done) done(); } };
      anim = requestAnimationFrame(step);
    };
    const zoom = (f, px = el.clientWidth / 2, py = el.clientHeight / 2) => { const a = { ...V }; if (aim) Object.assign(V, aim); to(px, py, V.k * f); const goal = { ...V }; Object.assign(V, a); glide(goal); };
    el.zoom = { in: () => zoom(1.8), out: () => zoom(1 / 1.8), all: () => glide({ k: 1, x: 0, y: 0 }) };
    el.addEventListener('wheel', ev => {
      if ((small || opened()) && !ev.ctrlKey) return; // over a race: the page scrolls
      const f = Math.exp(-Math.max(-60, Math.min(60, ev.deltaY * (ev.deltaMode ? 16 : 1))) * (ev.ctrlKey ? .012 : .004)), t = performance.now();
      if (V.k <= kmin() && f <= 1 && !ev.ctrlKey && t - last > 300) return; // all the way out already: the page scrolls
      ev.preventDefault(); if (V.k > 1 || f > 1) last = t; stop(); to(...spotOf(ev), V.k * f); paint();
    }, { passive: false });
    // One finger (or the mouse) moves the map, two zoom it: the view follows from where the fingers were when the last one joined or left
    const bound = g => fence(g, el.clientWidth, el.clientHeight);
    const grip = () => { const [a, b = a] = [...P.values()]; return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, Math.hypot(a[0] - b[0], a[1] - b[1])]; };
    const hold = () => { A = P.size ? { ...V, g: grip() } : null; };
    const grab = () => { dragged = true; el.classList.add('dragging'); for (const id of P.keys()) try { el.setPointerCapture(id); } catch (x) {} };
    // All of it listens on S, with what lies over the map (the card, the buttons): a pinch may have a finger there, while a single one doesn't move the map
    S.addEventListener('pointerdown', ev => {
      if (ev.button) return; if (ev.isPrimary) { P.clear(); dragged = pinched = false; onMap = el.contains(ev.target); } // a first finger: no other is down
      if (P.size > 1) return; if (onMap || P.size) stop(); P.set(ev.pointerId, spotOf(ev)); trail = []; hold(); if (P.size > 1) { pinched = true; grab(); }
    });
    S.addEventListener('pointermove', ev => {
      if (!P.has(ev.pointerId)) return; P.set(ev.pointerId, spotOf(ev)); const g = grip(), two = P.size > 1;
      if (!two) {
        if (!dragged && !onMap || (small || opened()) && ev.pointerType !== 'mouse') return; // one finger on a race's map scrolls the page
        if (!dragged && Math.hypot(g[0] - A.g[0], g[1] - A.g[1]) < 6) return; if (!dragged) grab();
        trail.push([ev.timeStamp, g[0], g[1]]); trail = trail.filter(q => ev.timeStamp - q[0] < 100);
      }
      const k = two ? Math.max(kmin(), Math.min(ZMAX, A.k * g[2] / Math.max(A.g[2], 24))) : A.k, f = k / A.k;
      Object.assign(V, bound({ k, x: g[0] - (A.g[0] - A.x) * f, y: g[1] - (A.g[1] - A.y) * f })); paint();
    });
    const up = ev => {
      if (!P.delete(ev.pointerId)) return; const T = trail, a = T[0], b = T[T.length - 1], ms = T.length > 1 && ev.timeStamp - b[0] < 60 ? b[0] - a[0] : 0; trail = []; hold(); if (P.size) return;
      el.classList.remove('dragging');
      if (pinched && kmin() === 1 && V.k < 1.05) glide({ k: 1, x: 0, y: 0 }); // pinched all the way out
      else if (dragged && ms > 0 && ev.pointerType === 'touch' && ev.type === 'pointerup' && !calm.matches) { const x = (b[1] - a[1]) / ms, y = (b[2] - a[2]) / ms; if (Math.hypot(x, y) > .2) glide(bound({ k: V.k, x: V.x + x * 150, y: V.y + y * 150 }), 450); } // a flick carries on a little
    };
    for (const n of ['pointerup', 'pointercancel']) S.addEventListener(n, up);
    el.addEventListener('lostpointercapture', ev => { if (ev.target === el) up(ev); });
    S.addEventListener('pointerleave', ev => { if (!dragged) up(ev); });
    S.addEventListener('touchstart', ev => { if (ev.touches.length > 1) ev.preventDefault(); }, { passive: false }); S.addEventListener('gesturestart', ev => ev.preventDefault()); // two fingers zoom the map, not the page
    S.addEventListener('click', ev => { if (dragged && ev.detail) { ev.preventDefault(); ev.stopPropagation(); dragged = false; } }, true); // the end of a drag isn't a click
    el.addEventListener('dragstart', ev => ev.preventDefault());
    el.addEventListener('dblclick', ev => { if (!ev.target.closest('.rm-pt')) zoom(ev.shiftKey ? .5 : 2, ...spotOf(ev)); });
    el.addEventListener('focusin', ev => { // Tab to a pin that's out of sight: bring it in
      const a = ev.target.closest('.rm-pt'); if (!a || !a.at || !a.matches(':focus-visible')) return; const [x, y] = a.at, W = el.clientWidth, H = el.clientHeight;
      if (x < 0 || y < 0 || x > W || y > H) { V.x += W / 2 - x; V.y += H / 2 - y; draw(); }
    });
    return glide;
  }

  // ---------- The list, the filters and what lies on the map ----------
  const heart = e => '<button class="icon-btn race-save" type="button" data-save="' + e.id + '" aria-pressed="' + saved.has(e.id) + '" aria-label="Save race">' + ICON(saved.has(e.id) ? 'heart-solid' : 'heart') + '</button>';
  const zoomBtns = () => '<div class="races-zoom" role="group" aria-label="Map">' + [['in', 'plus', 'Zoom in'], ['out', 'minus', 'Zoom out'], ['all', 'fit', 'Show all of Portugal']].map(z =>
    '<button class="icon-btn" type="button" data-zoom="' + z[0] + '" aria-label="' + z[2] + '" title="' + z[2] + '">' + ICON(z[1]) + '</button>').join('') + '</div>';
  // It is the Category filter too: a tap leaves that category's races only, a second one brings all back. Always the same as the menu
  const key = () => '<div class="races-key" role="group" aria-label="Category">' + TYPES.filter(k => k !== 'tt' && EV.some(e => kinds(e).includes(k))).map(k => '<button type="button" data-key="' + k + '" aria-pressed="false">' + badge(k) + '<span>' + KIND[k] + '</span></button>').join('') + '</div>';
  // A row: the category's badge first (two categories: two badges of the same size, corner to corner), the name, then the
  // day and the place on one line. No date tile (the month is the section's), no badges at the end. A saved race has a
  // small filled heart after its name; no heart button (save from the race or its pin's card)
  const lead = e => { const k = kinds(e); return '<span class="race-lead' + (k[1] ? ' two' : '') + '" aria-hidden="true">' + badge(k[0]) + (k[1] ? badge(k[1]) : '') + '</span>'; };
  const rowDay = e => (e.end ? '' : cap(dt(e.d, { weekday: 'short' }).slice(0, 3)) + (lang() === 'pt' ? '., ' : ', ')) + short(e); // Sat, 16 Jan (Sáb., 16 jan.), 28–31 Jan
  function row(e) {
    return '<article class="race-row" data-id="' + e.id + '">' + lead(e) + '<div class="min-w-0"><h3><a href="' + href(e.id) + '" translate="no">' + esc(e.name) + '</a>' + uci(e) +
      (saved.has(e.id) ? '<span class="race-saved">' + ICON('heart-solid') + '<span class="sr-only">Saved</span></span>' : '') + '</h3>' +
      '<p class="race-meta font-text-small text-body-muted" translate="no"><span class="sr-only">' + kindText(e) + ', </span><span class="race-when">' + rowDay(e) + '</span>' + where(e).split(' · ').map(x => '<span>' + esc(x) + '</span>').join('') + '</p></div></article>';
  }
  // All and Favourites: over the list, or under the header on phones and tablets, with map or list at the end of the row. The Design System's
  // tabs, as toggles (aria-pressed), since they change what the page shows and not the page. After a list's name, how many races it
  // has in all, whatever the search and the category leave; none, no number
  const mine = () => EV.filter(e => saved.has(e.id)).length; // a saved race may have left the calendar
  function tabs() {
    for (const box of $$('[data-tabs]')) {
      if (!box.firstChild) box.innerHTML = [['events', 'All'], ['saved', 'Favourites']].map(([tab, label]) => '<button class="tab" type="button" data-tab="' + tab + '"><span>' + label + '</span></button>').join('');
      for (const b of box.children) {
        const n = b.dataset.tab === 'events' ? EV.length : mine(), c = b.querySelector('.count-chip');
        b.setAttribute('aria-pressed', b.dataset.tab === F.tab);
        if (!n) { if (c) c.remove(); } else if (c) c.textContent = n; else b.insertAdjacentHTML('beforeend', ' <span class="count-chip" translate="no">' + n + '</span>');
      }
    }
    $$('[data-by]').forEach(b => b.setAttribute('aria-pressed', b.dataset.by === F.view));
  }
  // The filter: the categories, which also say what each pin is. Beside the search; below 1024px over the map too.
  // The Design System's dropdown: its panel, its pop in and out from the corner it opens from, the check on
  // the right of the chosen option only; how many races, in a round chip, right after the name. It opens from the
  // button's left edge, or its right one when the window has no room
  function menu(box) {
    const n = v => EV.filter(e => (F.tab !== 'saved' || saved.has(e.id)) && (v === 'all' || kinds(e).includes(v))).length, cur = F.type, opts = ['all', ...TYPES.filter(v => n(v) || cur === v)];
    const was = $('[role="menu"]', box), open = !!was && !was.hidden; // open (an option chosen): the new one closes as the old would
    box.innerHTML = '<button class="tab-outline races-pick' + (cur !== 'all' ? ' is-set' : '') + '" type="button" aria-haspopup="menu" aria-expanded="false">' + (cur === 'all' ? '<span>Category</span>' : '<span class="sr-only">Category</span> ' + badge(cur) + '<span>' + KIND[cur] + '</span>') + ICON('chevron-down', 'text-body-subtle') + '</button>' +
      '<div class="dropdown races-dropdown" role="menu" aria-label="Category" hidden>' + opts.map(v => '<button class="dropdown-item am-opt" type="button" role="menuitemradio" tabindex="-1" data-type="' + v + '" aria-checked="' + (cur === v) + '">' +
        (v === 'all' ? '<span>All</span>' : badge(v) + '<span>' + KIND[v] + '</span>') + '<span class="count-chip" translate="no">' + n(v) + '</span>' + ICON('check', 'am-check dropdown-check') + '</button>' +
        (v === 'all' ? '<span class="dropdown-divider" role="separator"></span>' : '')).join('') + '</div>'; // All on its own, over a divider
    if (open) { $('[role="menu"]', box).hidden = false; unfold(box, false); }
  }
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  function unfold(box, on, keys) { // keys: opened from the keyboard, so the focus goes to the chosen option (as the DS's menus)
    const b = $('[aria-haspopup]', box), m = $('[role="menu"]', box); if (!b) return;
    b.setAttribute('aria-expanded', on); clearTimeout(box.shut); m.classList.remove('is-closing');
    if (on) { m.classList.remove('to-end'); m.hidden = false; if (box.getBoundingClientRect().left + m.offsetWidth > innerWidth - 8) m.classList.add('to-end'); if (keys) $('[aria-checked="true"]', m).focus({ preventScroll: true }); return; }
    if (m.hidden) return;
    if (calm.matches) { m.hidden = true; return; }
    m.classList.add('is-closing'); box.shut = setTimeout(() => { m.hidden = true; m.classList.remove('is-closing'); }, 120); // the avatar menu's 120ms
  }
  // Narrow: what lies on the map. The categories, the search in use (a tap clears it), and the next race, or why there is none
  const none = () => F.tab === 'saved' && !mine() ? ['You haven’t saved any races yet', 'Open a race and press the heart to keep it here.'] : ['No races match your filters'];
  function over() {
    const chip = (k, l) => '<button class="races-chip" type="button" data-unset="' + k + '"><span class="sr-only">Clear filter: </span>' + l + ICON('close') + '</button>';
    $('.races-over').innerHTML = '<div class="races-menu" data-menu="type"></div>' + (F.q ? chip('q', no('“' + esc(F.q) + '”')) : '');
    $$('.races-menu').forEach(menu);
    const e = EV.find(x => x.left >= 0 && match(x)), b = $('.races-next'); b.hidden = !e || !!picked;
    if (e) { b.dataset.pick = e.id; b.innerHTML = lead(e) + '<span class="races-next-name"><span class="font-label text-body-subtle">Next race</span><b class="font-text-default-semibold" translate="no">' + esc(e.name) + '</b></span><span class="sr-only" translate="no">, ' + kindText(e) + ', </span><span class="races-next-days font-caption-default text-body-subtle">' + toGo(e) + '</span>'; }
    const [title, text] = none(), why = $('.races-none'), said = EV.some(match) ? '' : '<b class="font-text-default-semibold">' + title + '</b>' +
      (text ? '<span class="font-text-small text-body-muted">' + text + '</span>' : '<button class="races-reset font-text-small" type="button" data-clear>Clear filters</button>');
    if (why.said !== said) why.innerHTML = why.said = said; // only when it changes: screen readers say it each time it is written
  }
  // Narrow: the card of the pin that was tapped, and from there the race itself
  function pick(e, focus) {
    picked = e || null; const c = $('.races-card'); c.hidden = !e; over();
    if (e) c.innerHTML = '<div class="races-card-top"><div class="min-w-0"><span class="font-caption-default text-body-subtle" translate="no">' + when(e) + '</span><h3 class="font-text-large-semibold"><span translate="no">' + esc(e.name) + '</span>' + uci(e) + '</h3></div>' + heart(e) + '</div>' +
      '<p class="font-caption-default text-body-muted" translate="no">' + esc(where(e)) + (dists(e) ? ', ' + dists(e) : '') + '</p>' + named(e) +
      '<div class="races-card-foot"><span class="font-caption-default-semibold">' + toGo(e) + '</span><a class="btn btn-md btn-primary" href="' + href(e.id) + '">See details</a></div><i class="races-tick"></i>';
    if (redraw) { redraw(); if (e) redraw.room(e); } if (e && focus) $('a', c).focus({ preventScroll: true });
  }
  // The card shows whole, between the filter and the map's foot: over its pin from up down, under it as far as down. A pin in between: the map
  // slides, just enough (roomFor). On a phone on its side there is no height for either: a wide card, beside the pin
  const cardRoom = H => { const o = $('.races-over'), top = o.offsetHeight ? o.offsetTop + o.offsetHeight + 8 : 16, need = $('.races-card').offsetHeight + 24; return { top, up: top + need, down: H - 16 - need }; };
  const roomFor = (y, H) => { const c = $('.races-card'); if (!c || c.hidden || c.matches('.beside')) return y; const { top, up, down } = cardRoom(H); return up > H - 24 || y >= up ? y : y <= down ? Math.max(y, top - 24) : up; };
  function placeCard(at, W, H) {
    const c = $('.races-card'); if (!c || c.hidden || !picked) return; const [x, y] = at[picked.id], side = H < 340 && W > 560; c.classList.toggle('beside', side);
    const w = c.offsetWidth, h = c.offsetHeight, { up, down } = cardRoom(H), under = !side && y <= down && (y < up || y < H * .46), into = (v, size, all, edge) => Math.max(edge, Math.min(all - size - edge, v));
    const left = into(side ? x + 24 + w > W - 16 && x > W / 2 ? x - 24 - w : x + 24 : x - w / 2, w, W, 16), top = into(side ? y - h / 2 : under ? y + 24 : y - 24 - h, h, H, 8);
    c.classList.toggle('under', under); c.style.left = left + 'px'; c.style.top = top + 'px'; c.style.setProperty('--tick', Math.max(20, Math.min(w - 20, x - left)) + 'px'); c.style.visibility = x < 0 || x > W || y < 0 || y > H ? 'hidden' : '';
  }

  // ---------- A race: beside the list, under the map folded up around it; below 1024px, in a bottom sheet with a map of its own ----------
  const dlg = document.createElement('dialog'); dlg.cdByAddress = true; // it is open while the address is a race's
  dlg.className = 'modal race-modal'; dlg.setAttribute('aria-labelledby', 'race-title');
  document.body.appendChild(dlg);
  const detail = document.createElement('article'); detail.className = 'race-detail';
  detail.innerHTML = '<div class="race-cover"><div class="races-mapbox"></div><button class="btn btn-md btn-secondary absolute race-see" type="button" data-see>' + ICON('map') + 'See on map</button></div>' +
    '<button class="icon-btn modal-close race-x" type="button" data-close aria-label="Close">' + ICON('close') + '</button><div class="race-body"></div><div class="race-foot"></div>';
  const coachHref = router ? '#coach' : 'coach.html';
  function details(e) {
    const o = { day: 'numeric', month: 'long', weekday: 'long' }, M = e.max || 1, yr = e.d.getFullYear();
    const route = r => {
      const ds = Array.isArray(r[3]) ? r[3] : r[3] ? [r[3], null] : null, ages = e.uci && e.uci[r[0]];
      const subs = [ds && no(ds[1] ? span(ds[0], ds[1], { day: 'numeric', month: 'long' }) : cap(dt(day(ds[0]), o))), r[4] && r[4] + ' stages', note(r) && no(esc(note(r))),
        ages && (ages[0] === ages[1] ? 'Qualifies ages ' + ages[0] : 'Qualifies men ' + ages[0] + ' and women ' + ages[1])].filter(Boolean);
      return '<div class="race-route"><h4 class="font-text-default-semibold">' + (r[0] === 'Time trial' ? 'Time trial' : no(esc(r[0]))) + subs.map(x => '<small class="font-caption-default text-body-subtle">' + x + '</small>').join('') + '</h4>' +
        '<div class="race-bar"><div><i style="width:' + Math.max(2, r[1] / M * 100) + '%"></i></div><b class="font-text-large-semibold" translate="no">' + km(r[1]) + '</b></div>' +
        '<dl class="race-route-facts"><div><dt class="font-label text-body-subtle">Elevation</dt><dd class="font-text-default">' + (r[2] == null ? 'Not announced yet' : no(mt(r[2]))) + '</dd></div>' +
        (r[2] == null ? '' : '<div><dt class="font-label text-body-subtle">Climbing a km</dt><dd class="font-text-default">' + no(mt(r[2] / r[1])) + '</dd></div><div><dt class="font-label text-body-subtle">Terrain</dt><dd class="font-text-default">' + terrain(r) + '</dd></div>') + '</dl>' +
        '</div>';
    };
    const info = t => '<p class="race-note font-text-small">' + ICON('info') + '<span>' + t + '</span></p>';
    const place = e.indoor ? no(e.online ? esc(e.place) + ' (online)' : (e.venue ? esc(e.venue[lang()] || e.venue.pt) + ', ' : '') + esc(e.place)) : null;
    const unknown = 'Not announced yet';
    const facts = e.indoor ? [['Date', no(cap(dt(e.d, o)))], ['Place', place], ['Type', named(e)], ['Platform', no(esc(e.app))]]
      : [['Date', no(e.end ? when(e) : cap(dt(e.d, o)))], ...(e.to ? [['Start', no(esc(e.place))], ['Finish', no(esc(e.to))]] : [['Place', no(esc(e.place))]]),
        ...(e.ultra ? [['Distance', dists(e) ? no(dists(e)) : unknown], ['Type', named(e), 'wide']] : [['Type', named(e)], ['Distance', dists(e) ? no(dists(e)) : unknown]]), ...(e.uci ? [['Counts towards', no(UCI), 'wide']] : [])];
    // the race's actions: the event page first, 40px, and Save as a heart beside it, red once saved
    const acts = '<div class="race-acts">' + (e.url ? '<a class="btn btn-lg btn-primary btn-icon-end" href="' + esc(e.url) + '" target="_blank" rel="noopener">' + (host(e.url) === 'instagram.com' ? 'See on Instagram' : 'See the event page') + ICON('external') + '</a>' : '') +
      '<button class="icon-btn race-heart" type="button" data-save="' + e.id + '" aria-pressed="' + saved.has(e.id) + '" aria-label="Save race" title="Save race">' + ICON(saved.has(e.id) ? 'heart-solid' : 'heart') + '</button></div>';
    const end = e.end && day(e.end), mon = dt(e.d, { month: 'short' }).replace('.', '') + (end && end.getMonth() !== e.d.getMonth() ? '–' + dt(end, { month: 'short' }).replace('.', '') : '');
    const notes = e.indoor ? '' : (e.limit ? info('You ride self-supported, with no help along the way, and have until ' + dt(new Date(e.limit), { day: 'numeric', month: 'long', hour: 'numeric', minute: '2-digit' }) + ' to reach the finish.') : '') +
      (e.edition < yr ? info(e.routes.length > 1 ? 'The ' + yr + ' routes haven’t been announced yet, so these are the ' + e.edition + ' ones.' : 'The ' + yr + ' route hasn’t been announced yet, so this is the ' + e.edition + ' one.') : '') +
      (e.uci ? info('The fastest 25% in each age group, and always the top three, qualify for the ' + yr + ' UCI Gran Fondo World Championships. Only your age group’s route counts.') : '') +
      (e.draft ? info('The organiser says the routes may still change.') : '');
    $('.race-body', detail).innerHTML = '<h2 class="race-title" id="race-title" tabindex="-1" translate="no">' + esc(e.name) + '</h2>' +
      '<div class="race-by"><div>' + (e.org ? '<span class="font-label text-body-subtle">Organised by</span><p class="race-org font-text-default-semibold"><i aria-hidden="true" translate="no">' + esc(e.org[0]) + '</i><span translate="no">' + esc(e.org) + '</span></p>' : '') + '</div>' + acts + '</div>' +
      '<div class="race-facts"><div class="race-cal' + (e.end ? ' two' : '') + '" aria-hidden="true" translate="no"><span>' + mon + '</span><b>' + e.d.getDate() + (end ? '–' + end.getDate() : '') + '</b></div><dl>' +
        facts.map(f => '<div' + (f[2] ? ' class="' + f[2] + '"' : '') + '><dt class="font-label text-body-subtle">' + f[0] + '</dt><dd class="font-text-default">' + f[1] + '</dd></div>').join('') + '</dl></div>' +
      '<div class="race-until"><div><span class="font-label text-body-subtle">Until the race</span><p class="font-text-default">' + (e.left > 0 ? gap(e.left) : toGo(e)) + '</p></div>' + (e.left > 0 ? '<a class="btn btn-md btn-secondary" href="' + coachHref + '">Train with Coach</a>' : '') + '</div>' +
      (e.indoor ? '<section><h3 class="font-title-4-mobile lg:font-title-4">Format</h3>' + info('The format, categories and entries haven’t been announced yet.') + '</section>'
        : '<section><h3 class="font-title-4-mobile lg:font-title-4">' + (e.routes.length !== 1 ? 'Routes' : 'Route') + '</h3>' + notes + (e.routes.length ? '<div class="card race-routes">' + e.routes.map(route).join('') + '</div>' : info('The routes haven’t been announced yet.')) + '</section>') +
      '<p class="font-caption-default text-body-subtle">From Camisola, our free race calendar, read on each organiser’s website. Check the event page before you sign up.</p>';
    $('.race-foot', detail).innerHTML = acts;
  }

  // ---------- Building it ----------
  function home() {
    drawers.forEach(r => r.disconnect()); drawers = [];
    const by = (v, l) => '<button type="button" data-by="' + v + '" aria-label="' + l + '" title="' + l + '">' + ICON(v) + '</button>';
    view.innerHTML = '<h1 class="sr-only">Events</h1><div class="races-bar" data-busy-keep><div class="races-tabs" role="group" aria-label="Events" data-tabs="app"></div><div class="races-views" role="group" aria-label="Map or list">' + by('map', 'Map') + by('list', 'List') + '</div></div><div class="races-board">' +
      '<div class="races-pane"><p class="sidebar-title races-side-title" aria-hidden="true">Events</p><div class="races-tabs" role="group" aria-label="Events" data-tabs="pane"></div>' +
        '<div class="races-tools"><div class="races-search">' + ICON('search', 'text-body-subtle') + '<input class="races-q" type="search" autocomplete="off" placeholder="Name or place" aria-label="Search by name or place" data-q>' +
          '<button class="icon-btn races-q-x" type="button" data-unset="q" aria-label="Clear search" title="Clear search" hidden>' + ICON('close') + '</button></div><div class="races-menu" data-menu="type"></div></div>' +
        '<div class="races-found font-text-small"><span role="status" data-count></span><span data-reset></span></div>' + // under them, only with a search or a category: how many races are left, and a way out
        '<div class="scroll-edge races-scroll"><div class="scroll-edge-area"><div class="races-list" data-rows></div><p class="races-src font-caption-default text-body-subtle">From Camisola, our free race calendar, read on each organiser’s website. Check the event page before you sign up.</p></div></div></div>' +
      // Back to map: stuck to the top of the column, over the race as it scrolls
      '<div class="races-mapcol"><div class="races-stick"><button class="icon-btn races-back" type="button" data-close aria-label="Back to map" title="Back to map">' + ICON('close') + '</button></div>' +
        '<div class="races-map"><div class="races-mapbox" data-map></div>' + key() + zoomBtns() + '<div class="races-over"></div><button class="races-next" type="button" hidden></button><div class="races-none" role="status"></div><div class="races-card" hidden></div></div></div></div>';
    $('.races-mapcol').append(detail);
    $('[data-q]').value = F.q;
    redraw = bigMap($('[data-map]'));
    // the list scrolls under soft edges, as the chats' (.scroll-edge): each shows while there is more on its side
    const edge = $('.races-scroll'), area = edge.firstChild;
    edges = () => { edge.classList.toggle('has-above', area.scrollTop > 12); edge.classList.toggle('has-below', area.scrollHeight - area.clientHeight - area.scrollTop > 12); };
    area.addEventListener('scroll', edges, { passive: true }); watch(area, edges);
    if (!cover) cover = bigMap($('.race-cover .races-mapbox', detail), true);
    list();
  }
  function list() {
    const L = EV.filter(match), G = [];
    L.forEach(e => { const m = monthName(e.d.getMonth()), g = G[G.length - 1]; if (g && g[0] === m) g[1].push(e); else G.push([m, [e]]); });
    // under the search and the filter: how many races they leave, and Clear filters. With none the list says it, and this only to screen readers
    const [title, text] = none(), some = filtered() && L.length, n = $('[data-count]'), said = some ? (L.length === 1 ? '1 race' : L.length + ' races') : filtered() ? title : '';
    n.classList.toggle('sr-only', !L.length); if ((n.dataset.is || '') !== said) n.textContent = n.dataset.is = said;
    $('[data-reset]').innerHTML = some ? '<button class="races-reset" type="button" data-clear>Clear filters</button>' : '';
    view.dataset.show = F.view; tabs(); over(); $$('[data-key]').forEach(b => b.setAttribute('aria-pressed', F.type === b.dataset.key));
    $('[data-rows]').innerHTML = G.map(([m, es]) => '<section class="race-month"><h2><span translate="no">' + m + '</span> <span class="count-chip" translate="no">' + es.length + '</span></h2><div class="race-rows">' + es.map(row).join('') + '</div></section>').join('') ||
      '<div class="empty-state"><p class="font-text-default-semibold">' + title + '</p>' + (text ? '<p class="font-text-small text-body-muted">' + text + '</p><button class="btn btn-md btn-secondary" type="button" data-tab="events">See all events</button>'
        : '<button class="btn btn-md btn-secondary" type="button" data-clear>Clear filters</button>') + '</div>';
    $$('.race-row a').forEach(a => { if (a.scrollWidth > a.clientWidth) a.title = a.textContent; }); // a name too long for its line: whole, under the pointer
    const st = [F.q, F.type, F.tab].join('|'); if (st !== was) { was = st; $('.races-scroll > .scroll-edge-area').scrollTop = 0; } // another list: from its start
    if (picked && !match(picked)) pick(null);
    $('.races-q-x').hidden = !F.q; mark(); redraw(); cover(); edges();
  }
  function mark() { const e = hashEvent(); $$('.race-row').forEach(r => { const on = !!e && e.id === r.dataset.id, a = $('a', r); r.classList.toggle('sel', on); if (on) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); }); }
  function go(to) { Object.assign(F, to); if (picked) pick(null); list(); } // another tab, or the map or the list
  function seeOnMap(e) { shut(); if (!match(e)) Object.assign(F, { q: '', type: 'all', tab: 'events' }); $('[data-q]').value = F.q; F.view = 'map'; list(); redraw.focus(e); pick(e); }
  // A race that opens: its panel's loader, under the title, in the middle of what is left of the panel once the map has folded (of the sheet, on phones)
  function load(side) {
    if (!window.cdPartLoad) return;
    const r = detail.getBoundingClientRect(), top = $('#race-title', detail).getBoundingClientRect().bottom - r.top, end = side ? $('.races-mapcol').clientHeight - BAND - (r.top - $('.races-map').getBoundingClientRect().bottom) : detail.clientHeight;
    cdPartLoad(detail, { mode: 'page', keep: '.race-cover, .race-x, .race-title', at: { x: r.width / 2, y: (top + Math.max(end, top + 96)) / 2 } });
  }
  let typed = false; // a race opened from the list with the keyboard: the focus goes to it, past the other rows and the pins
  function sync(fresh) {
    if (!built || view.hidden) return;
    const e = hashEvent(), wasOpen = view.classList.contains('is-open'), side = !!e && desk.matches, ready = sync.ready, onMap = document.activeElement && document.activeElement.closest('.races-map, .race-detail');
    sync.ready = true;
    if (dlg.open && (!e || side)) dlg.close();
    view.classList.toggle('is-open', side); detail.inert = desk.matches && !side; mark();
    const box = desk.matches ? $('.races-mapcol') : dlg, moved = detail.parentElement !== box; if (moved) box.append(detail);
    if (!e) { sync.race = null; if (wasOpen) { $('.races-mapcol').scrollTop = 0; redraw.unfold(); } return redraw(); } // the map unfolds
    details(e);
    if (!side && !dlg.open) window.cdOpenDialog(dlg);
    if (side) redraw.frame(e, fresh || !ready, !wasOpen && !fresh); else cover.focus(e, !(moved || !dlg.open));
    (side ? $('.races-mapcol') : detail).scrollTop = 0; const r = $('.race-row.sel'); if (r) r.scrollIntoView({ block: 'nearest' });
    if (sync.race !== e.id) { sync.race = e.id; load(side); }
    if (!side || onMap || typed) $('#race-title', detail).focus({ preventScroll: true }); typed = false;
  }
  dlg.addEventListener('close', () => { if (hashEvent() && !desk.matches) shut(); }); // Escape or the X: the race's address goes too
  desk.addEventListener('change', () => { picked = null; if (built) { home(); sync(true); } });

  // ---------- Clicks, typing, keys, hover ----------
  const back = () => { const q = $('[data-q]'); (q.getClientRects().length ? q : $('.races-over .races-pick')).focus({ preventScroll: true }); }; // to the search, or on the phones' map to Category
  const leave = () => { const e = hashEvent(), inside = desk.matches && document.activeElement.closest('.races-mapcol'); shut(); const a = e && inside && $('.race-row[data-id="' + e.id + '"] a'); if (a) a.focus(); }; // back to the map: the keyboard carries on from that race in the list
  const clear = () => { F.q = ''; F.type = 'all'; $('[data-q]').value = ''; list(); back(); };
  function toggle(id) {
    if (saved.has(id)) saved.delete(id); else saved.add(id);
    keep(); const on = saved.has(id);
    $$('[data-save="' + id + '"]', document).forEach(x => {
      x.setAttribute('aria-pressed', on); const svg = x.querySelector('svg'); if (svg) svg.outerHTML = ICON(on ? 'heart-solid' : 'heart');
    });
    list(); // the rows too: a saved race has a heart after its name
  }
  function onClick(ev) {
    $$('.races-menu').forEach(m => { if (!m.contains(ev.target)) unfold(m, false); });
    if (picked && !ev.target.closest('.rm-pt, .races-card, button')) pick(null);
    const b = ev.target.closest('button, a'); if (!b) return; const D = b.dataset;
    if (b.getAttribute('aria-haspopup') === 'menu') unfold(b.parentElement, b.getAttribute('aria-expanded') !== 'true', !ev.detail);
    else if (D.type) { const inOver = !!b.closest('.races-over'); F.type = D.type; if (picked) pick(null); list(); const t = $((inOver ? '.races-over ' : '.races-tools ') + '[data-menu] button'); if (t) t.focus({ preventScroll: true }); }
    else if (D.key) { F.type = F.type === D.key ? 'all' : D.key; list(); }
    else if (D.by) go({ view: D.by });
    else if (D.tab) { const other = D.tab !== F.tab; go({ tab: D.tab }); if (other && window.cdRacesLoad) cdRacesLoad(); /* only the list: the map is already there */ if (!b.isConnected) { const t = [...$$('[data-tabs] [data-tab="' + D.tab + '"]')].find(x => x.getClientRects().length); if (t) t.focus({ preventScroll: true }); } } // from the empty list: to its tab
    else if (D.unset) { F.q = $('[data-q]').value = ''; list(); back(); } // the search's X: back to it
    else if (D.group) { // from the keyboard, on to the first pin that was in it
      const ids = D.ids.split(','), next = () => { const p = $$('.races-map .rm-pt').find(p => p.style.display !== 'none' && (p.dataset.ids || p.dataset.id).split(',').some(i => ids.includes(i))); if (p) p.focus({ preventScroll: true }); };
      ev.preventDefault(); pick(null); redraw.near(...D.group.split(',').map(Number), ev.detail ? null : next);
    }
    else if (D.pick) { const e = EV.find(x => x.id === D.pick); pick(e, !ev.detail); redraw.reach(e); }
    else if ('see' in D) seeOnMap(hashEvent());
    else if ('clear' in D) clear();
    else if (D.save) toggle(D.save);
    else if (D.zoom) $('.races-mapbox', b.closest('.races-map, .race-cover')).zoom[D.zoom]();
    else if ('close' in D) leave();
    else if (b.closest('.race-row')) { typed = !ev.detail; if (typed && b.hasAttribute('aria-current')) $('#race-title', detail).focus({ preventScroll: true }); }
    else if (b.matches('.races-map .rm-pt') && !desk.matches) { ev.preventDefault(); pick(EV.find(e => e.id === D.id), !ev.detail); } // narrow: a pin's card first
  }
  view.addEventListener('click', onClick);
  dlg.addEventListener('click', onClick);
  view.addEventListener('input', ev => { if (ev.target.matches('[data-q]')) { F.q = ev.target.value.trim(); list(); } });
  document.addEventListener('keydown', ev => { // in a menu
    const m = ev.target.closest && ev.target.closest('.races-menu'); if (!m) return; const b = $('[aria-haspopup]', m), open = b.getAttribute('aria-expanded') === 'true', L = $$('[role="menuitemradio"]', m), i = L.indexOf(ev.target), n = { ArrowDown: i + 1, ArrowUp: i - 1, Home: 0, End: L.length - 1 }[ev.key];
    if (ev.key === 'Escape' && open) { unfold(m, false); b.focus(); ev.stopImmediatePropagation(); ev.preventDefault(); }
    else if (ev.key === 'Tab' && open) unfold(m, false);
    else if (n != null) { ev.preventDefault(); if (open) L[(n + L.length) % L.length].focus(); else unfold(m, true, true); }
  });
  document.addEventListener('keydown', ev => { if (ev.key === 'Escape' && built && !view.hidden && !document.querySelector('dialog[open]') && !ev.target.matches('input, select')) { if (picked) pick(null); else if (hashEvent()) leave(); } });
  view.addEventListener('keydown', ev => { if (ev.key === ' ' && ev.target.matches('.rm-cl')) { ev.preventDefault(); ev.target.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true })); } }); // a link that is a button: Space too
  view.addEventListener('focusout', ev => { const m = ev.target.closest && ev.target.closest('.races-menu'); if (m && ev.relatedTarget && !m.contains(ev.relatedTarget)) unfold(m, false); });
  // A row under the pointer lights its pin and its name, and the other way round
  const hover = on => ev => { const r = ev.target.closest && ev.target.closest('.race-row, .races-map .rm-pt'); if (!r || !desk.matches || !r.dataset.id) return; $$('.race-row[data-id="' + r.dataset.id + '"], .rm-pt[data-id="' + r.dataset.id + '"], .rm-way[data-id="' + r.dataset.id + '"]').forEach(n => n.classList.toggle('on', on)); };
  for (const n of ['mouseover', 'focusin']) view.addEventListener(n, hover(true));
  for (const n of ['mouseout', 'focusout']) view.addEventListener(n, hover(false));
  // The address: routed (artifact.html), the router calls __eventsRender for #events and #events/<race>; leaving Events closes the sheet
  addEventListener('hashchange', () => { if (!router) return sync(); if (location.hash.indexOf('#events') !== 0 && dlg.open) dlg.close(); });
  // The page's language changed (account menu): dates and numbers again
  new MutationObserver(() => { if (built) { home(); sync(true); } }).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
  if (document.fonts) document.fonts.ready.then(() => { fonts++; if (redraw) redraw(); if (cover) cover(); });
  window.__eventsRender = () => { if (!built) { built = true; home(); sync(true); } else sync(); };
  if (!view.hidden) window.__eventsRender();
})();
