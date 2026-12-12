import * as THREE from './vendor/three/three.module.js';

const INCLINACAO = THREE.MathUtils.degToRad(30);
const ALTURA_VISTA = 9;
const CORES = {
  grama: [0x87c867, 0x7bbe62],
  terra: [0xf7c578, 0xebaf68],
  pedra: [0xc39378, 0xd5a783],
  parede: [0x71698b, 0x817b9f],
  agua: [0x26bacc, 0x2bafc9],
};

// Só as faces externas ficam visíveis. Cada material de terreno usa uma chamada de desenho.
function montarTerreno(cena, grade) {
  const porTipo = {};
  const lados = [[0, 1], [1, 0], [0, -1], [-1, 0]];
  grade.blocos.forEach((linha, z) => linha.forEach(({ tipo, h }, x) => {
    const faces = porTipo[tipo] ??= [];
    const cor = (x + z) % 2;
    const topo = new THREE.Matrix4().makeRotationX(-Math.PI / 2);
    faces.push({ matriz: topo.setPosition(x + 0.5, h, z + 0.5), cor });
    lados.forEach(([dx, dz], lado) => {
      const base = grade.celula(x + dx, z + dz).h ?? -1.5;
      if (base >= h) return;
      const matriz = new THREE.Matrix4().makeRotationY(lado * Math.PI / 2);
      matriz.scale(new THREE.Vector3(1, h - base, 1));
      matriz.setPosition(x + (1 + dx) / 2, (h + base) / 2, z + (1 + dz) / 2);
      faces.push({ matriz, cor });
    });
  }));
  const plano = new THREE.PlaneGeometry();
  const material = new THREE.MeshLambertMaterial();
  for (const [tipo, faces] of Object.entries(porTipo)) {
    const malha = new THREE.InstancedMesh(plano, material, faces.length);
    const cores = CORES[tipo].map(c => new THREE.Color(c));
    faces.forEach(({ matriz, cor }, i) => {
      malha.setMatrixAt(i, matriz);
      malha.setColorAt(i, cores[cor]);
    });
    cena.add(malha);
  }
}

// Poses simétricas do Gotalume já publicadas na Lab. A folha fica só na memória.
// A arte de frente olha à esquerda e a de costas à direita.
async function carregarFolha() {
  const loader = new THREE.ImageLoader();
  const [frente, costas] = await Promise.all(['frente', 'costas'].map(lado => {
    const url = new URL(`../../../../assets/confusion/animacoes/gotalume-f1/idle-${lado}.webp`, import.meta.url);
    return loader.loadAsync(url.href);
  }));
  const { width, height } = frente;
  const atlas = document.createElement('canvas');
  atlas.width = width * 4;
  atlas.height = height;
  const ctx = atlas.getContext('2d');
  // A cauda deixa as patas fora do centro nos originais de 256 px.
  const ajuste = width * 45 / 256;
  ctx.drawImage(frente, ajuste, 0);
  ctx.drawImage(costas, width * 3 - ajuste, 0);
  ctx.translate(width * 2, 0);
  ctx.scale(-1, 1);
  ctx.drawImage(frente, ajuste, 0);
  ctx.drawImage(costas, -width - ajuste, 0);
  const folha = new THREE.CanvasTexture(atlas);
  folha.magFilter = folha.minFilter = THREE.NearestFilter;
  folha.generateMipmaps = false;
  folha.colorSpace = THREE.SRGBColorSpace;
  folha.repeat.x = 0.25;
  return folha;
}

export async function criarCena(canvas, grade) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false });
  const cena = new THREE.Scene();
  cena.background = new THREE.Color(0x20213c);
  const sol = new THREE.DirectionalLight(0xffefca, 1.45);
  sol.position.set(-3, 6, 2);
  cena.add(sol, new THREE.HemisphereLight(0xeff6ff, 0x49436a, 2.05));
  montarTerreno(cena, grade);

  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 100);
  const folha = await carregarFolha();
  const altura = 2.45;
  const largura = altura * folha.image.width / (4 * folha.image.height);
  const margemPes = altura * 15 / folha.image.height; // gotalume-f1/meta.json
  const sprite = new THREE.Mesh(
    new THREE.PlaneGeometry(largura, altura).translate(0, altura / 2 - margemPes, 0),
    new THREE.MeshBasicMaterial({ map: folha, alphaTest: 0.5, depthTest: false })
  );
  // Mantém o marcador jogável visível junto a paredes.
  sprite.renderOrder = 1;
  const sombra = new THREE.Mesh(
    new THREE.CircleGeometry(0.36, 24).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ color: 0x080b20, transparent: true, opacity: 0.3, depthWrite: false })
  );
  cena.add(sprite, sombra);

  function ajustar(w, h, economizar = false) {
    const pixelRatio = Math.min(devicePixelRatio, 2);
    // Limita o custo dos fragmentos em telas densas ou ultralargas.
    const limite = Math.min(ALTURA_VISTA * 32 / h, Math.sqrt(100000 / (w * h)));
    renderer.setPixelRatio(economizar ? Math.min(pixelRatio, limite) : pixelRatio);
    renderer.setSize(w, h, false);
    const metade = ALTURA_VISTA / 2;
    const lado = metade * w / h;
    Object.assign(camera, { left: -lado, right: lado, bottom: -metade, top: metade });
    camera.updateProjectionMatrix();
  }

  function desenhar({ angulo, jogador }) {
    const yaw = THREE.MathUtils.degToRad(angulo);
    const { x, y, z, quadro } = jogador;
    const d = 35 * Math.cos(INCLINACAO);
    camera.position.set(x + d * Math.sin(yaw), y + 0.5 + 35 * Math.sin(INCLINACAO), z + d * Math.cos(yaw));
    camera.lookAt(x, y + 0.5, z);
    sprite.position.set(x, y, z);
    sprite.quaternion.copy(camera.quaternion);
    folha.offset.x = quadro / 4;
    sombra.position.set(x, y + 0.01, z);
    renderer.render(cena, camera);
  }
  return { ajustar, desenhar };
}
