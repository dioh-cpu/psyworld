import { controles } from './controles.js';
// PSYWORLD — mapa 3D opcional
// Câmera ortográfica fixa (sem zoom) que gira em passos de 90°,
// mapa em grade com alturas, colisão por célula e sprite 2D de 4 diagonais.
import * as THREE from '../../vendor/three/three.module.js';
import { MAPA } from './mapa-teste.js';
const SPRITE_URL = new URL('./dragao-4dir.png', import.meta.url).href;
import { CFG, criarMundo, passo, atualizarQuadro, QUADROS } from './logica.js';

// ---------- constantes (ajuste aqui) ----------
const CAM_PITCH_DEG = 30;      // inclinação da câmera; casar com o ângulo dos sprites
const VIEW_TILES_H = 9;        // quantos tiles cabem na altura da tela (fixo = sem zoom)
const ROT_TIME = 0.28;         // segundos do giro de 90°
const SPRITE_TILES_H = 1.25;   // altura do sprite em tiles
const DT = 1 / 60;             // passo fixo da lógica
const YAW_BASE_DEG = CFG.YAW_BASE_DEG; // jogador, degrau e altura: ver CFG em logica.js

// ---------- mapa ----------
const mundo = criarMundo(MAPA);
const { cell } = mundo, MAP_W = mundo.W, MAP_H = mundo.H;

// ---------- render ----------
const app = document.getElementById('app');
const renderer = new THREE.WebGLRenderer({ antialias: false });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
app.appendChild(renderer.domElement);
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x1a1530);
scene.add(new THREE.HemisphereLight(0xdfe8ff, 0x403050, 1.6));
const sun = new THREE.DirectionalLight(0xfff0d0, 1.4); sun.position.set(-3, 6, 2); scene.add(sun);

// chão em blocos: um InstancedMesh por tipo (poucas chamadas de desenho, bom para celular)
const CORES = { grama: [0x5fae4e, 0x55a046], pedra: [0x9a8f86, 0x8c827a], parede: [0x6b5a7a, 0x62526f], agua: [0x3a7bd5, 0x3a7bd5] };
const box = new THREE.BoxGeometry(1, 1, 1); box.translate(0, -0.5, 0); // topo em y=0
const porTipo = {};
for (let z = 0; z < MAP_H; z++) for (let x = 0; x < MAP_W; x++) {
  const c = cell(x, z); (porTipo[c.tipo] ||= []).push({ x, z, h: c.h });
}
const m4 = new THREE.Matrix4(), col = new THREE.Color();
for (const [tipo, lista] of Object.entries(porTipo)) {
  const mat = new THREE.MeshLambertMaterial({ transparent: tipo === 'agua', opacity: tipo === 'agua' ? 0.85 : 1 });
  const inst = new THREE.InstancedMesh(box, mat, lista.length);
  lista.forEach((t, i) => {
    const alt = t.h + 1.5; // coluna até y=-1.5
    m4.makeScale(1, alt, 1).setPosition(t.x + 0.5, t.h, t.z + 0.5);
    inst.setMatrixAt(i, m4);
    inst.setColorAt(i, col.setHex(CORES[tipo][(t.x + t.z) & 1]));
  });
  scene.add(inst);
}

// ---------- câmera ortográfica fixa ----------
const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 200);
let yawStep = 0, yawFrom = 0, yawTo = 0, rotT = 1;
const yawDeg = () => YAW_BASE_DEG + 90 * (yawFrom + (yawTo - yawFrom) * easeInOut(Math.min(rotT, 1)));
function easeInOut(t) { return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; }
function resize() {
  const w = app.clientWidth, h = app.clientHeight;
  renderer.setSize(w, h, false);
  const halfH = VIEW_TILES_H / 2, halfW = halfH * (w / h);
  Object.assign(camera, { left: -halfW, right: halfW, top: halfH, bottom: -halfH });
  camera.updateProjectionMatrix();
}
window.addEventListener('resize', resize); resize();
function rotate(dir) { // dir = +1 ou -1; só aceita novo giro quando o anterior termina
  if (rotT < 1) return;
  yawFrom = yawStep; yawStep += dir; yawTo = yawStep; rotT = 0;
}

// ---------- jogador (sprite 2D de 4 diagonais) ----------
const tex = new THREE.TextureLoader().load(SPRITE_URL, (t) => {
  const img = t.image; const frameW = img.width / 4;
  const aspect = frameW / img.height;
  sprite.geometry.dispose();
  sprite.geometry = new THREE.PlaneGeometry(SPRITE_TILES_H * aspect, SPRITE_TILES_H).translate(0, SPRITE_TILES_H / 2, 0);
});
tex.magFilter = THREE.NearestFilter; tex.minFilter = THREE.NearestFilter; tex.generateMipmaps = false;
tex.colorSpace = THREE.SRGBColorSpace; tex.repeat.set(0.25, 1);
const sprite = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: tex, alphaTest: 0.5 }));
const sombra = new THREE.Mesh(new THREE.CircleGeometry(0.32, 20), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.3, depthWrite: false }));
sombra.rotation.x = -Math.PI / 2; scene.add(sprite, sombra);
const player = { x: MAPA.inicio[0] + 0.5, z: MAPA.inicio[1] + 0.5, y: 0, wx: 0, wz: 1, frente: true, esq: true };
player.y = cell(Math.floor(player.x), Math.floor(player.z)).h;

// ---------- entrada: teclado + joystick de toque ----------
const inputTela = controles(renderer.domElement, rotate);

// ---------- lógica em passo fixo ----------
function update(dt) {
  if (rotT < 1) rotT += dt / ROT_TIME;
  if (rotT >= 1 && yawFrom !== yawTo) yawFrom = yawTo;
  passo(mundo, player, inputTela(), yawDeg(), dt);
}

function render() {
  const yaw = THREE.MathUtils.degToRad(yawDeg()), pitch = THREE.MathUtils.degToRad(CAM_PITCH_DEG);
  const D = 30; // distância não muda o tamanho na ortográfica
  const fx = player.x, fy = player.y + 0.5, fz = player.z;
  camera.position.set(fx + D * Math.cos(pitch) * Math.sin(yaw), fy + D * Math.sin(pitch), fz + D * Math.cos(pitch) * Math.cos(yaw));
  camera.lookAt(fx, fy, fz);
  sprite.position.set(player.x, player.y, player.z);
  sprite.quaternion.copy(camera.quaternion); // billboard voltado para a câmera, preso pelos pés
  const q = atualizarQuadro(player, yawDeg());
  tex.offset.set(q * 0.25, 0);
  sombra.position.set(player.x, player.y + 0.01, player.z);
  renderer.render(scene, camera);
  const leitura = `Vista ${((yawStep % 4) + 4) % 4 + 1}/4  ·  ${QUADROS[q]}`;
  if (hud.textContent !== leitura) hud.textContent = leitura;
}
const hud = document.getElementById('hud');

let last = performance.now(), acc = 0;
function loop(now) {
  acc += Math.min(0.25, (now - last) / 1000); last = now;
  while (acc >= DT) { update(DT); acc -= DT; }
  render(); requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
