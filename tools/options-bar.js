// The bar that switches between the options, at the bottom left. options.js says which there are:
//   window.CD_OPTIONS = ['A', 'B', 'C'];
// The one chosen is on <html data-option="B"> for options.css, and window has the event "cd-option" for options.js. "Atual" is the app as it is.
(function () {
  var KEY = 'cd-options-' + window.CD_OPTIONS_NAME, all = ['Atual'].concat(window.CD_OPTIONS || []), now = all[1] || all[0];
  try { if (all.indexOf(localStorage.getItem(KEY)) > -1) now = localStorage.getItem(KEY); } catch (e) {}
  var style = document.createElement('style');
  style.textContent = '.op-bar{position:fixed;left:16px;bottom:16px;z-index:60;display:flex;gap:2px;padding:4px;border-radius:999px;background:var(--color-surface-raised);' +
    'box-shadow:0 0 0 1px var(--color-line-default),0 8px 24px #0000003d}.op-bar button{min-width:36px;height:32px;padding:0 12px;border-radius:999px;' +
    'font:600 13px/1 var(--font-sans);color:var(--color-body-muted);cursor:pointer}.op-bar button[aria-pressed="true"]{background:var(--color-accent);color:#fff}' +
    '@media (max-width:1023px){.op-bar{bottom:88px}}';
  document.head.appendChild(style);
  var bar = document.createElement('div');
  bar.className = 'op-bar'; bar.setAttribute('translate', 'no'); bar.setAttribute('role', 'group'); bar.setAttribute('aria-label', 'Opções');
  bar.innerHTML = all.map(function (x) { return '<button type="button" data-op="' + x + '">' + x + '</button>'; }).join('');
  function pick(x) {
    now = x; try { localStorage.setItem(KEY, x); } catch (e) {}
    document.documentElement.dataset.option = x;
    bar.querySelectorAll('button').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.op === x)); });
    window.dispatchEvent(new CustomEvent('cd-option', { detail: x }));
  }
  bar.addEventListener('click', function (e) { var b = e.target.closest('button'); if (b) pick(b.dataset.op); });
  document.body.appendChild(bar);
  pick(now);
})();
