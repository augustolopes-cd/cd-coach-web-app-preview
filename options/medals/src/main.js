// The medals in 3D over the app: cdMedal gives a box for each, and here they are drawn, turned and flipped
import { ready, draw, model, pad } from './stage.js';
const flat = window.cdMedal, calm = matchMedia('(prefers-reduced-motion: reduce)'), touch = matchMedia('(hover: none)');
const TIMES = { 'Tavira Granfondo': ['2:39:34'], 'Granfondo Serra da Estrela': ['4:06:38'], 'Granfondo Torres Vedras': ['5:02:14', '4:46:45'], 'Algarve Granfondo': ['4:17:22', '4:41:04'], 'Granfondo Serra d’Ossa': ['3:21:26'], '114 Gravel Race': ['3:59:31'], 'Amarante Granfondo': ['4:12:07'] };
let opt = 'Atual', items = [], queue = [], running = false;
window.cdMedal = (m) => {
  if (opt === 'Atual' || !ready()) return flat(m);
  const years = m.years.slice(), t = TIMES[m.name] || [], times = years.slice().reverse().map((y, i) => [y, t[i] || '']).filter((r) => r[1]);
  return '<span class="m3" data-m3="' + encodeURIComponent(JSON.stringify(Object.assign({}, m, { times }))) + '">' + flat(m) + '</span>';
};
function mount(el) {
  const m = JSON.parse(decodeURIComponent(el.dataset.m3)), c = document.createElement('canvas'), own = !!el.closest('.medal-card'); el.dataset.on = '';
  const it = { el, c, m, style: opt, own, x: 0, y: 0, tx: 0, ty: 0, vy: 0, born: 0, seen: false, dirty: true, index: 0 };
  c.setAttribute('aria-hidden', 'true'); el.append(c); items.push(it); queue.push(it);
  if (own) hold(it); else {
    const a = el.closest('a') || el;
    a.addEventListener('pointermove', (e) => { if (e.pointerType === 'touch' || calm.matches) return; const r = el.getBoundingClientRect(); it.ty = Math.max(-1, Math.min(1, (e.clientX - r.left) / r.width * 2 - 1)) * .75 - it.rest[1] * .6; it.tx = Math.max(-1, Math.min(1, (e.clientY - r.top) / r.height * 2 - 1)) * .3; run(); });
    a.addEventListener('pointerleave', () => { it.tx = it.ty = 0; run(); });
  }
  run();
}
// On a race's page the medal is yours to turn: drag it, or tap it to see the other side
function hold(it) {
  let from = null, moved = 0; const c = it.c;
  c.addEventListener('pointerdown', (e) => { from = [e.clientX, e.clientY]; moved = 0; it.held = true; it.vy = 0; it.born = -1; c.setPointerCapture(e.pointerId); });
  c.addEventListener('pointermove', (e) => { if (!from) return; const dx = e.clientX - from[0], dy = e.clientY - from[1]; from = [e.clientX, e.clientY]; moved += Math.abs(dx) + Math.abs(dy); it.vy = dx * .011; it.y += it.vy; it.ty = it.y; it.x = it.tx = Math.max(-.6, Math.min(.6, it.x + dy * .006)); it.dirty = true; run(); });
  const end = () => { if (!from) return; from = null; it.held = false; it.tx = 0; const half = it.turns ? Math.PI * 2 : Math.PI; it.ty = moved < 5 ? Math.round(it.y / half) * half + half : it.turns ? it.y + it.vy * 14 : Math.round((it.y + it.vy * 12) / half) * half; run(); };
  c.addEventListener('pointerup', end); c.addEventListener('pointercancel', end);
}
const ease = (t) => 1 - Math.pow(1 - t, 3.2);
function frame(now) {
  running = false; items = items.filter((i) => i.el.isConnected); queue = queue.filter((i) => i.el.isConnected);
  const here = queue.filter((i) => i.el.offsetWidth), next = here.find(near) || here[0]; let more = here.length > 0; // a hidden page's medals wait until it opens
  if (next) { // one model a frame, so the page never stops for long
    queue.splice(queue.indexOf(next), 1); const u = model(next.style, next.m).userData; next.rest = u.rest; next.turns = u.turns; next.made = true; next.dirty = true;
  }
  items.forEach((it) => {
    if (!it.made || !it.el.offsetWidth) return;
    const s = Math.round((it.c.offsetWidth || it.el.offsetWidth * pad) * Math.min(2.5, devicePixelRatio || 1)); if (it.c.width !== s) { it.c.width = it.c.height = s; it.dirty = true; }
    if (!near(it)) return;
    const busy = it.el.closest('[aria-busy="true"]');
    if (!it.born) { if (busy) { it.dirty = true; more = true; } else { it.born = calm.matches ? -1 : now + Math.min(6, items.indexOf(it)) * 70; it.dirty = true; } }
    let extra = 0; if (it.born > 0) { const t = Math.min(1, Math.max(0, (now - it.born) / 1300)); extra = -(1 - ease(t)) * 3.4; it.dirty = true; if (t < 1) more = true; else it.born = -1; } else if (!it.born) extra = -3.4;
    if (!it.own && touch.matches && !calm.matches) { const r = it.el.getBoundingClientRect(); it.ty = Math.max(-.7, Math.min(.7, ((r.top + r.height / 2) / innerHeight - .5) * 1.5)); }
    const dx = it.tx - it.x, dy = it.ty - it.y, k = calm.matches ? 1 : it.own ? .1 : .14;
    if (!it.held && (Math.abs(dx) > .0008 || Math.abs(dy) > .0008)) { it.x += dx * k; it.y += dy * k; it.dirty = true; more = true; }
    if (!it.dirty) return; it.dirty = false;
    draw(it.style, it.m, it.c, it.rest[0] + it.x, it.rest[1] + it.y + extra); if (!it.el.classList.contains('is-on') && it.born) it.el.classList.add('is-on');
  });
  if (more) run();
}
const near = (it) => { const r = it.el.getBoundingClientRect(); return r.width && r.bottom > -80 && r.top < innerHeight + 80; };
function run() { if (!running) { running = true; requestAnimationFrame(frame); } }
addEventListener('scroll', run, { passive: true }); addEventListener('resize', () => { items.forEach((i) => { i.dirty = true; }); run(); });
new MutationObserver(() => { document.querySelectorAll('.m3:not([data-on])').forEach(mount); run(); }).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['hidden', 'aria-busy'] });
addEventListener('cd-option', (e) => {
  opt = e.detail; const h = location.hash.slice(1).split('/');
  if (h[0] === 'racing' && window.__racingRender) window.__racingRender(h[1]); if (h[0] === 'race' && window.__raceRender) window.__raceRender(h[1]);
  document.querySelectorAll('[data-ds-medal]').forEach((x) => { x.innerHTML = ''; }); if (h[0] === 'ds-race' && window.__dsRender) window.__dsRender();
});
