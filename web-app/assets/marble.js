// What is drawn as glass, with the graphics card: Coach's marble and the light in Training volume's columns.
// Coach's marble: the glass ball of a new chat, with the logo's sign in it. Its element, coach-ball, is at the end.
// window.cdMarble(c, size, { level, t }) draws it in the canvas context c, size CSS px wide. level: 0 to 1, how much of its
// colour is in; t: seconds since it appeared. True once drawn, false where there is no WebGL (coach-ball shows the logo).
// window.cdMarble.light(w, h, done) makes the columns' light, w by h, and calls done with it as an image file. Without WebGL it
// doesn't: they keep their plain colour.
// window.cdMarble.zone(w, h, i, colour) gives the light of a workout's zone as a canvas, w by h. i: 0 to 6, Z1 to Z7; colour: the zone's own.
// Null without WebGL.
window.cdMarble = (() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)'), system = matchMedia('(prefers-color-scheme: dark)');
  const isDark = () => { const theme = document.documentElement.dataset.theme; return theme ? theme === 'dark' : system.matches; };
  function glass(SHADER, NAMES) { // (w, h, values) draws at that size in the canvas's lower left corner, and gives the canvas back; null where there is no WebGL
    let cv = null, gl = null, U = null, none = false;
    function start() {
      cv = document.createElement('canvas'); cv.width = cv.height = 8; gl = cv.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false }); if (!gl) { none = true; return; }
      cv.addEventListener('webglcontextlost', () => { gl = null; }); // the next frame starts again
      const P = gl.createProgram(), part = (t, s) => { const q = gl.createShader(t); gl.shaderSource(q, s); gl.compileShader(q); gl.attachShader(P, q); if (!gl.getShaderParameter(q, gl.COMPILE_STATUS) && !gl.isContextLost()) { console.warn(gl.getShaderInfoLog(q)); none = true; } };
      part(gl.VERTEX_SHADER, 'attribute vec2 a; void main() { gl_Position = vec4(a, 0., 1.); }'); part(gl.FRAGMENT_SHADER, SHADER); gl.linkProgram(P); if (none) return; gl.useProgram(P);
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); const l = gl.getAttribLocation(P, 'a'); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 2, gl.FLOAT, false, 0, 0);
      U = {}; NAMES.forEach(k => { U[k] = gl.getUniformLocation(P, k); });
    }
    return (w, h, v) => {
      if (!gl && !none) start(); if (none || !gl) return null; if (cv.width < w) cv.width = w; if (cv.height < h) cv.height = h; gl.viewport(0, 0, w, h); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
      NAMES.forEach(k => { const q = v[k]; if (Array.isArray(q)) gl['uniform' + q.length + 'fv'](U[k], q); else gl.uniform1f(U[k], q); }); gl.drawArrays(gl.TRIANGLES, 0, 3); return cv;
    };
  }

  const marble = glass(`precision highp float;
uniform float n, lv, was, roll, gone, tw, sway, dark, cap, wide; uniform vec2 tilt; uniform vec3 cA, cB, cC, cD, cE;
mat2 rot(float a) { float s = sin(a), c = cos(a); return mat2(c, -s, s, c); }
float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
void main() {
  vec2 p = (gl_FragCoord.xy / n * 2. - 1.) * 1.16; float r = length(p), px = 2.32 / n, edge = 1. - smoothstep(1. - px, 1. + px, r);
  if (edge <= 0.) { gl_FragColor = vec4(0.); return; }
  float z = sqrt(max(0., 1. - r * r)); vec3 N = vec3(p, z), rd = refract(vec3(0., 0., -1.), N, .88); float st = 2. * abs(dot(N, rd)) / 30., j = hash(gl_FragCoord.xy), open = smoothstep(0., .1, lv), size = mix(.7, 1., smoothstep(.05, .75, lv)); vec4 sum = vec4(0.);
  for (int i = 0; i < 30; i++) {
    vec3 q = N + rd * st * (float(i) + j); q.xz *= rot(tilt.x); q.yz *= rot(tilt.y);
    float w = tw * q.x + .2 * sin(q.x * 2.2 + sway), an = roll + w, s = sin(an), c = cos(an), v = q.y * c + q.z * s, h = q.z * c - q.y * s + .09 * sin(v * 2.4 + sway * .7), body = smoothstep(.985, .74, length(q) / size), face = c / sqrt(c * c + .05);
    float d = smoothstep(.27, .05, abs(h) / mix(.8, 1., size)) * body * open;
    vec3 k = mix(cA, cB, .85 * smoothstep(.05, -.8, v - .35 * q.x)); k = mix(k, cC, smoothstep(.12, .68, v + .12 * q.x)); k = mix(k, cD, smoothstep(.25, .95, v * .75 + q.x * .55)); k = mix(k, cE, .55 * smoothstep(.02, -.24, h * face));
    k *= .94 + .24 * dot(vec3(0., -s, c) * face, vec3(-.35, .62, .7));
    float a = 1. - exp(-d * st * 15.); sum.rgb += (1. - sum.a) * a * k; sum.a += (1. - sum.a) * a;
    if (was > lv + .004) { float g = gone + w, e = smoothstep(.2, .05, abs(q.z * cos(g) - q.y * sin(g))) * body * (1. - exp(-st * 1.6)); sum.rgb += (1. - sum.a) * e * cA; sum.a += (1. - sum.a) * e; }
  }
  float mid = 1. - smoothstep(.3, 3.4, (p.x * p.x / .15 + p.y * p.y / .085) / wide), lum = dot(pow(max(sum.rgb, vec3(0.)), vec3(2.2)), vec3(.2126, .7152, .0722)); sum.rgb = dark > .5 ? sum.rgb * mix(1., min(1., pow(cap / max(lum, .001), .4545)), mid) : mix(sum.rgb, vec3(sum.a), .2 * mid); // behind a white number, never too bright
  vec2 u = p / max(r, .001); float rim = pow(r, 8.), hi = max(0., dot(u, vec2(-.45, .89))), ri = max(0., dot(u, vec2(.93, -.36))), lo = max(0., dot(u, vec2(-.6, -.8)));
  vec3 tint = (vec3(.74, .78, .98) * (.35 + hi) + vec3(.76, .66, 1.) * ri + vec3(1., .88, .76) * lo) / (.35 + hi + ri + lo); tint = mix(tint, cB, .22 * sum.a);
  vec4 glass = dark > .5 ? vec4(vec3(.5, .56, .86), 1.) * (.07 + .1 * pow(r, 3.)) : vec4(mix(vec3(.985), vec3(.86, .87, .97), pow(r, 2.5)), 1.) * .9;
  vec4 o = sum + (1. - sum.a) * glass; float f = rim * (dark > .5 ? .62 : .8); o = vec4(mix(o.rgb, tint * max(o.a, f), f), max(o.a, f));
  float sp = pow(max(0., dot(N, normalize(vec3(-.42, .72, .55)))), 34.) * (dark > .5 ? .3 : .55); o = vec4(o.rgb + (1. - o.rgb) * sp, o.a + (1. - o.a) * sp);
  gl_FragColor = o * edge;
}`, ['n', 'lv', 'was', 'roll', 'gone', 'tw', 'sway', 'dark', 'cap', 'wide', 'tilt', 'cA', 'cB', 'cC', 'cD', 'cE']);
  // Its five colours, deep in both themes so the white sign reads
  const unit = h => (h.length < 7 ? h.replace(/\w/g, '$&$&') : h).match(/\w\w/g).map(v => parseInt(v, 16) / 255); // #rrggbb or #rgb
  const DARK = ['#6a4cff', '#4fa3ff', '#c58bff', '#ff9ad8', '#1a0f5c'].map(unit), LIGHT = ['#5b3df0', '#4f8dff', '#b77cff', '#ff8fd0', '#2a1690'].map(unit);
  const ball = (c, size, { level, t }) => {
    const still = reduce.matches, dark = isDark(), now = still ? 0 : performance.now() / 1000, px = Math.round(size * c.getTransform().a);
    // It sways, and every nine seconds turns over once; while its colours come in it only sways
    const n = t / 9, u = Math.max(0, Math.min(1, (n - Math.floor(n) - .64) / .36)), sway = .13 * Math.sin(now * .62);
    const turn = still || level < .45 ? 0 : (Math.floor(n) % 2 + u * u * u * (u * (u * 6 - 15) + 10)) * Math.PI;
    const [cA, cB, cC, cD, cE] = dark ? DARK : LIGHT;
    const out = marble(px, px, { n: px, lv: level, was: 0, roll: Math.acos(level) + sway + turn, gone: 0, tw: (.5 + 1.1 * level * (1 - level)) * (1 + .18 * Math.sin(now * .43)), sway: now * .8, dark: dark ? 1 : 0, cap: .27, wide: 1, tilt: [0, 0], cA, cB, cC, cD, cE });
    if (out) c.drawImage(out, 0, out.height - px, px, px, 0, 0, size, size);
    return !!out;
  };

  // The marble's ribbon laid along a drawing. Under its crest, which is sharp, the colour goes from its cool neighbour at the
  // bottom to its bright one; behind the crest it is deeper. x: along it; y: from the bottom, 0 to 1. It doesn't move
  const stream = glass(`precision highp float;
uniform float t, dark; uniform vec3 cA, cB, cC, cD, cE;
vec3 light(float y, float crest, float low, float lean, float soft) {
  float d = crest - y; soft = mix(.05, .2, .5 + .5 * soft);
  vec3 front = mix(cA, cC, .92 * smoothstep(.36, .05, d)); front = mix(front, cD, .85 * smoothstep(.2, .01, d) * smoothstep(-.15, .85, lean)); front = mix(front, cB, .66 * smoothstep(low + .3, low - .16, y)); front += .05 * exp(-d * d / .003);
  vec3 back = mix(mix(cA, cE, dark > .5 ? .5 : .34), cA, smoothstep(.0, .4, -d)); back = mix(back, cB, .3 * smoothstep(.22, .6, -d));
  return clamp(mix(back, front, 1. - smoothstep(-soft * .35, soft, -d)), 0., 1.);
}
uniform vec2 size;
void main() {
  float x = gl_FragCoord.x / size.y, y = gl_FragCoord.y / size.y, w = x * 1.5 + t * .36;
  gl_FragColor = vec4(light(y, .56 + .2 * sin(w) + .085 * sin(x * 3.3 - t * .27 + 1.3), .12 + .13 * sin(x * 1.15 - t * .23 + 2.1), cos(w), sin(x * .95 + t * .19 + .6)), 1.);
}`, ['size', 't', 'dark', 'cA', 'cB', 'cC', 'cD', 'cE']);
  // The charts' colour (the theme's) and its neighbours: the cool light, the bright crest, its tip and the deep tone
  const GREEN = ['#12cf9c', '#e3f54f', '#fff3a0', '#2f7a12'].map(unit), PURPLE = ['#4b93ff', '#d45cff', '#ff9ad8', '#2a1790'].map(unit);
  // The zones' neighbours, Z1 to Z7
  const ZONES = [['#979db3', '#a8aec3', '#b4b4ca', '#6c7288'], ['#2fdcff', '#7f86ff', '#dc8dff', '#1237a8'], ['#1fd2f7', '#b6f52c', '#ffe94d', '#06705f'], ['#ff9a2b', '#fff693', '#ffc09a', '#b86a00'], ['#ffc23d', '#ff5577', '#ff9ad2', '#962c05'], ['#ff8345', '#d455ff', '#ff9fdc', '#85083f'], ['#4b93ff', '#d45cff', '#ff9ad8', '#2a1790']].map(k => k.map(unit));
  const ZONES_LIGHT = { 2: ['#1fd2f7', '#8fdc1f', '#ffd43a', '#06705f'].map(unit), 3: ['#ff9a2b', '#ffd43a', '#ffb07a', '#b86a00'].map(unit) }; // pale yellow is lost on white
  const picture = (w, h, colour, [cB, cC, cD, cE]) => { // as a canvas of its own
    const out = stream(w, h, { size: [w, h], t: 6, dark: isDark() ? 1 : 0, cA: unit(colour), cB, cC, cD, cE });
    if (!out) return null;
    const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
    cv.getContext('2d').drawImage(out, 0, out.height - h, w, h, 0, 0, w, h);
    return cv;
  };
  ball.light = (w, h, done) => {
    const cv = picture(w, h, getComputedStyle(document.documentElement).getPropertyValue('--color-chart-primary').trim(), isDark() ? GREEN : PURPLE);
    if (cv) cv.toBlob(done);
  };
  ball.zone = (w, h, i, colour) => picture(w, h, colour, !isDark() && ZONES_LIGHT[i] || ZONES[i]);
  return ball;
})();

(function () {
  // <coach-ball> (Augusto, 2026-12-15): a glass ball in Coach's purples with the logo's sign in it, white as on
  // the logo. When it shows, its colours grow in from nothing (1.4 s); then it turns over now and then. Still and whole with
  // reduced motion. While its page is hidden it draws nothing, and grows in again when it shows. Without WebGL, the logo
  var SIGN = '<svg class="coach-ball-sign" viewBox="6 6 30 20" aria-hidden="true"><path fill="currentColor" d="M26.0801 6.01855C31.6191 6.01855 36.0996 10.5955 35.999 16.1973C35.8983 21.6976 31.211 26 25.749 26H23.9854C22.885 25.9998 21.9915 25.1003 21.9912 23.9922V17.0967C21.9913 16.9657 22.1396 16.8827 22.252 16.9482L27.0332 19.7012C30.7199 21.8406 34.9805 17.6268 32.8027 13.8486C31.625 11.799 28.9623 11.1796 26.9268 12.3535V12.3594L22.2578 15.0527C22.1396 15.1182 21.9974 15.0351 21.9971 14.9043V8.02637C21.9973 6.91828 22.8908 6.01877 23.9912 6.01855H26.0801ZM18.0146 6C19.1152 6.00004 20.0085 6.89962 20.0088 8.00781V14.9326C20.0088 15.0517 19.8789 15.1296 19.7783 15.0703L14.9727 12.2988C11.286 10.1597 7.02545 14.3733 9.20312 18.1514C10.3808 20.2011 13.0435 20.8203 15.0791 19.6465L15.0732 19.6348L19.7725 16.9297C19.8731 16.8702 20.0029 16.9473 20.0029 17.0664V23.9736C20.0027 25.0818 19.1093 25.9814 18.0088 25.9814H15.9199C10.3809 25.9814 5.90135 21.4045 6.00195 15.8027C6.10272 10.3025 10.7891 6.00007 16.251 6H18.0146Z"/></svg>';
  var GL = null; // WebGL, asked once
  if (window.customElements && !customElements.get('coach-ball')) customElements.define('coach-ball', class extends HTMLElement {
    connectedCallback() {
      if (GL === null) try { var g = document.createElement('canvas').getContext('webgl'), x = g && g.getExtension('WEBGL_lose_context'); GL = !!g; if (x) x.loseContext(); } catch (e) { GL = false; }
      var self = this, ok = !!(window.cdMarble && GL), still = window.matchMedia('(prefers-reduced-motion: reduce)');
      this.innerHTML = '<canvas aria-hidden="true"></canvas>' + SIGN + '<img src="assets/logo-mark.svg" width="63" height="48" alt="">';
      this.classList.toggle('is-marble', ok);
      if (!ok) return;
      var cv = this.firstChild, c = cv.getContext('2d'), t0 = null;
      var frame = function (ms) {
        if (!self.isConnected) return;
        var S = self.clientWidth, d = Math.min(3, window.devicePixelRatio || 1), px = Math.round(S * d);
        if (!S) t0 = null; // hidden: nothing to draw, and it grows in again when it shows
        else {
          if (t0 === null) t0 = ms;
          var t = (ms - t0) / 1000, k = still.matches ? 1 : 1 - Math.pow(1 - Math.max(0, Math.min(1, t / 1.4)), 3);
          if (cv.width !== px) cv.width = cv.height = px;
          c.setTransform(d, 0, 0, d, 0, 0); c.clearRect(0, 0, S, S);
          if (!window.cdMarble(c, S, { level: .01 + .79 * k, t: t })) { GL = false; self.classList.remove('is-marble'); return; } // it can't be drawn here: the logo
        }
        self.raf = requestAnimationFrame(frame);
      };
      this.raf = requestAnimationFrame(frame);
    }
    disconnectedCallback() { cancelAnimationFrame(this.raf); }
  });
})();
