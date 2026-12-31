// One drawing board for every medal: each is drawn there and copied to its own canvas, so a page can have many
import { THREE, studio, lights } from './kit.js';
import coin from './coin.js';
import peak from './peak.js';
import ring from './ring.js';
const MAKE = { A: coin, B: peak, C: ring }, PAD = 1.26; // the canvas is larger than the medal's box, so it can turn
let gl, scene, camera, key;
export function ready() {
  if (gl !== undefined) return !!gl;
  try { gl = new THREE.WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'low-power' }); } catch (e) { gl = null; return false; }
  gl.setPixelRatio(1); gl.toneMapping = THREE.NeutralToneMapping; gl.toneMappingExposure = 1.05; gl.shadowMap.enabled = true; gl.shadowMap.type = THREE.PCFShadowMap;
  scene = new THREE.Scene(); scene.environment = studio(gl, true); lights.soft = studio(gl, false);
  camera = new THREE.PerspectiveCamera(22, 1, .1, 30); camera.position.z = 6.55;
  key = new THREE.DirectionalLight('#fff6ea', 1.9); key.position.set(-2.4, 3.4, 4); key.castShadow = true; key.shadow.mapSize.set(1024, 1024); Object.assign(key.shadow.camera, { left: -1.4, right: 1.4, top: 1.4, bottom: -1.4, near: .5, far: 10 }); key.shadow.bias = -.0006; key.shadow.normalBias = .012; key.shadow.radius = 3; scene.add(key);
  return true;
}
const cache = {};
export function model(style, m) { const k = style + JSON.stringify(m); return cache[k] || (cache[k] = MAKE[style](m)); }
export function draw(style, m, canvas, rx, ry) {
  const o = model(style, m), px = canvas.width; if (gl.domElement.width !== px) gl.setSize(px, px, false);
  o.rotation.set(rx, ry, 0, 'XYZ'); scene.add(o); gl.render(scene, camera); scene.remove(o);
  const c = canvas.getContext('2d'); c.clearRect(0, 0, px, px); c.drawImage(gl.domElement, 0, 0);
}
export const pad = PAD;
