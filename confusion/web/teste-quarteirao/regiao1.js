import { renderRecursosHud, sincronizarSaldosENiveisHud } from './regiao1-recursos-hud.js';
import { CAMPANHA_PRINCIPAL_ATIVA, modalCampanhaAtivo } from './regiao1-acesso-campanha.js';
// Confusion Waves — Explorador da Região 1
import * as THREE from 'three';
import { adicionarIdleNpc } from './npc-idle-video.js';
import { vetorJoystick } from '../explorar3d/controles.js';
import { construirSDF, resolverMovimentoSDF } from '../explorar3d/colisao.js';
import { criarAzazel } from './azazel.js';
import { IMG_W, IMG_H, MAPA_INICIAL, ORDEM_MAPAS, MAPAS } from './regiao1-mapas.js';
import { R2_PASTA_ARTES } from './regiao2-altos-ambar.js';
import { NPCS_REGIAO1, PISTAS_MUNDO, MONSTROS_SELVAGENS, MONSTROS_SELVAGENS_R2, MONSTROS_SELVAGENS_R3_R12, BOSSES_REGIAO2, BOSSES_REGIOES_3_12, ENTIDADES_BOSS } from './regiao1-entidades.js';
import { resolverEncontroCatalogo, reforcosDoChefe } from './regiao1-encontros-regras.js';
import { CHEFE_POR_NOME } from './regiao1-kits-reinos.js';
import { aplicarDropsBatalhaManual } from './regiao1-regras-sonho.js';
import {
  criarEstadoPasseio,
  atualizarPasseioSelvagem,
  obterFolhaSelvagem,
  quadroFolha4Dir,
  registrarFolhaSelvagem,
} from './regiao1-movimento-selvagens.js';
import {
  garantirEstadoRegioes,
  regiaoDoMapa,
  regiaoDesbloqueada,
  registrarVitoriaChefeRegiao,
  chefeDosAltosDerrotado,
  registrarVitoriaChefeDosAltos,
  concluirMissaoRegiao2,
  registrarAbateRegiao2,
} from './regiao1-regioes-regras.js';
import {
  SAVE_KEY_REGIAO1,
  MARCOS_TELEPORTE,
  BOSSES_REGIAO1,
  QUESTS_DEFINICOES,
  QUESTS_POR_ID,
  criarEstadoInicial,
  aceitarQuest,
  registrarPista,
  descobrirMarco,
  destinosTeleporteDisponiveis,
  registrarVitoriaBoss,
  embarcarNoTrem,
  progressoQuest,
  serializarEstado,
  desserializarEstado,
} from './regiao1-estado.js';

import {
  garantirEstadoIdle,
  registrarCodexArea,
  calcularStatusDetalhado,
  escolherHabilidadeAuto,
  resolverAbateAuto,
  avancarDiaria,
  registrarLogIdle,
  ganharXpPasse,
} from './regiao1-idle.js';
import { criarControladorIdleUI } from './regiao1-ui-idle.js?v=auditoria-20261206';
import { iniciarLayout } from './regiao1-layout.js';
import { iniciarEstrategia } from './regiao1-estrategia.js';
import { golpeCampanha } from './regiao1-batalha-fx.js';
import { criarTelaBatalha, resolverEncontrosMapa } from './regiao1-batalha-tela.js';
import { indicesEquipeCombate, membrosFormacao, autoFormarParaFase } from './regiao1-exp-regras.js';
import { aplicarXp } from './regiao1-progressao.js';
import { arteDoIndividuo } from './regiao1-halloween-dados.js';
const telaBatalha = criarTelaBatalha({
  getSaveAtivo: () => save,
  // A Hunt já exibe esse XP na tela de resultado; aqui só persistimos.
  aoReceberXpFuga: () => { salvarEstado(); atualizarHudEstado(); },
});
import { iniciarExpansao } from './regiao1-expansao.js';
import { iniciarCampanhaMini } from './regiao1-campanha-mini.js';
import { iniciarIdleHunts } from './regiao1-idle-hunts-ui.js';
import { mostrarResultadoBatalha } from './regiao1-resultado-ui.js';
import { iniciarHalloween } from './regiao1-halloween.js';
import { CHAVE_SAVE_TESTE_LOCAL, consumirReinicioTesteLocal, iniciarConta, migrarSaveTesteLocal, modoTesteLocalRegiao1 } from './regiao1-conta.js?v=teste-reset-20261203';
import { migrarHW } from './regiao1-halloween-regras.js';
import { darPocao, bonusDoMembro } from './regiao1-halloween-regras.js';
import { ESTRATEGIA_C1 } from './regiao1-estrategia-c1.js';
import { ESTRATEGIA_R2 } from './regiao1-estrategia-r2.js';
import { ESTRATEGIA_R3_R12 } from './regiao1-estrategia-r3-r12.js';
import { multVelocidade, montariaEquipada, montadoVisivel, apresentacaoMontaria, criarCarregadorMontaria } from './regiao1-montaria.js?v=auditoria-20261206';
import { agendarOcioso, mapaCobertoNaAbertura, iniciarPerfMobile, aplicarFundoTelaSobDemanda } from './regiao1-perf-mobile.js?v=auditoria-20261206';
import { criarDomadorMontado } from './domador-montado.js?v=auditoria-20261206';
import { garantirTelaComSaida } from './regiao1-saida-garantida.js';

// ---- Constantes de mundo, escala (+30% aplicado uma vez) e câmera calibrada ----
const LARG = 106;
const ALT = LARG * IMG_H / IMG_W;
const params = new URLSearchParams(location.search);

const ALTURA_BASE_PERSONAGEM = 5.54;
const FATOR_ESCALA_PERSONAGEM = Number(params.get('escala')) || 1.30; // +30% sobre a base -> 7.20 unidades
const ALTURA_PERSONAGEM = ALTURA_BASE_PERSONAGEM * FATOR_ESCALA_PERSONAGEM;
const RAIO = 0.35; // colisão preservada conforme especificação
const VELOCIDADE_BASE = 8.7; // +50% sobre a velocidade base anterior (5.8 -> 8.7 u/s)
const VERSAO_ASSETS = 'r1_48_v4';

const P = (px, py) => ({ x: (px / IMG_W - 0.5) * LARG, z: (py / IMG_H - 0.5) * ALT });
const W2P = (x, z) => [
  Math.round((x / LARG + 0.5) * IMG_W),
  Math.round((z / ALT + 0.5) * IMG_H),
];

const VISAO = CAMPANHA_PRINCIPAL_ATIVA ? (params.get('visao') || 'jogo') : 'refugio';
document.body.classList.toggle('cw-campanha-legada-desativada', !CAMPANHA_PRINCIPAL_ATIVA);
const INCLINACAO = THREE.MathUtils.clamp(Number(params.get('inclinacao')) || 50, 30, 80);
const SEN = Math.sin(THREE.MathUtils.degToRad(INCLINACAO));
const COS = Math.cos(THREE.MathUtils.degToRad(INCLINACAO));
const ALTURA_MAX = ALT * SEN; // ~45.3 (100% do mapa)
const ALTURA_MIN = 16;
const ZOOM_PADRAO = 1.97;          // 197%: zoom aprovado em teste, padrão em paisagem
const ALTURA_PAISAGEM_PADRAO = ALTURA_MAX / ZOOM_PADRAO;
const ALTURA_RETRATO_PADRAO = 32;  // retrato equilibrado com espaço à frente
const OFFSET_RETRATO_Z = -4.2;     // desloca enquadramento ao norte em retrato para ver o que vem pela frente
const DISTANCIA_CAMERA = 60;

let alturaPaisagem = THREE.MathUtils.clamp(Number(params.get('altura')) || ALTURA_PAISAGEM_PADRAO, ALTURA_MIN, ALTURA_MAX);
let alturaRetrato = THREE.MathUtils.clamp(Number(params.get('alturape')) || ALTURA_RETRATO_PADRAO, ALTURA_MIN, ALTURA_MAX);

// ---- Renderizador e câmera ortográfica 3/4 ----
const canvas = document.getElementById('cena');
let renderer = null;
try {
  const webgl = new THREE.WebGLRenderer({ canvas, antialias: true });
  webgl.setPixelRatio(Math.min(window.devicePixelRatio || 1, 3));
  webgl.setSize(window.innerWidth, window.innerHeight, false);
  renderer = webgl;
} catch (erro) {
  if (CAMPANHA_PRINCIPAL_ATIVA || !modoTesteLocalRegiao1(location.href).lab) throw erro;
  // A Lab não abre o mapa legado. O Refúgio e a Campanha Mini têm interface própria,
  // e podem inicializar sem GPU (ex.: WebView/desktop remoto sem WebGL).
  document.body.classList.add('cw-lab-sem-webgl');
}
const maxAniso = renderer?.capabilities?.getMaxAnisotropy?.() || 16;

const cena = new THREE.Scene();
cena.background = new THREE.Color('#0b1322');

const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 300);
camera.up.set(0, 1, 0);
const alvoCamera = { x: 0, z: 0 };

const zoomValEl = document.getElementById('zoom-val');
const ehRetrato = () => window.innerWidth < window.innerHeight;

function atualizarLabelZoom() {
  if (!zoomValEl) return;
  const h = ehRetrato() ? alturaRetrato : alturaPaisagem;
  zoomValEl.textContent = `${Math.round((ALTURA_MAX / h) * 100)}%`;
}

function posicionarCamera() {
  camera.position.set(alvoCamera.x, DISTANCIA_CAMERA * SEN, alvoCamera.z + DISTANCIA_CAMERA * COS);
  camera.lookAt(alvoCamera.x, 0, alvoCamera.z);
}

function enquadrar() {
  const aspecto = window.innerWidth / window.innerHeight;
  const tela = VISAO === 'geral'
    ? Math.max(ALTURA_MAX, LARG / aspecto)
    : aspecto < 1
      ? Math.min(alturaRetrato, ALTURA_MAX)
      : Math.min(alturaPaisagem, ALTURA_MAX, LARG / aspecto);
  camera.top = tela / 2;
  camera.bottom = -camera.top;
  camera.right = camera.top * aspecto;
  camera.left = -camera.right;
  camera.updateProjectionMatrix();
  atualizarLabelZoom();
}
enquadrar();

function ajustarZoom(delta) {
  if (ehRetrato()) {
    alturaRetrato = THREE.MathUtils.clamp(alturaRetrato + delta, ALTURA_MIN, ALTURA_MAX);
  } else {
    alturaPaisagem = THREE.MathUtils.clamp(alturaPaisagem + delta, ALTURA_MIN, ALTURA_MAX);
  }
  enquadrar();
}

document.getElementById('btn-zoom-menos')?.addEventListener('click', () => ajustarZoom(3.5));
document.getElementById('btn-zoom-mais')?.addEventListener('click', () => ajustarZoom(-3.5));
zoomValEl?.addEventListener('click', () => {
  alturaPaisagem = ALTURA_PAISAGEM_PADRAO;
  alturaRetrato = ALTURA_RETRATO_PADRAO;
  enquadrar();
});
canvas.addEventListener('wheel', (e) => {
  e.preventDefault();
  ajustarZoom(Math.sign(e.deltaY) * 2.5);
}, { passive: false });

// ---- Persistência (save compartilhado entre Modo Idle e Modo Campanha) ----
const partidaDeTeste = modoTesteLocalRegiao1(location.href).ativo;
const chaveDeSave = partidaDeTeste ? CHAVE_SAVE_TESTE_LOCAL : SAVE_KEY_REGIAO1;
// O save da conta em uso é sempre persistente (localStorage), inclusive o da
// partida de teste/descartável: fechar a aba ou o navegador não pode apagar
// o progresso nem fazer o jogo pedir para criar de novo. A chave separada do
// teste continua isolando ele da conta principal.
const guardarSave = () => localStorage;
let save = criarEstadoInicial();
{ const pushOrig = MONSTROS_SELVAGENS.push.bind(MONSTROS_SELVAGENS); MONSTROS_SELVAGENS.push = (...xs) => { resolverEncontrosMapa(xs, 1); return pushOrig(...xs); }; } // encontros adicionados depois (Caçadas) também
resolverEncontrosMapa(MONSTROS_SELVAGENS, 1); // encontro resolvido uma vez: mapa, idle e arena mostram a mesma entidade (sem iniciais inimigos na Região 1)
const CHAVE_BACKUP = `${chaveDeSave}.backup`;
const CHAVE_CORROMPIDO = `${chaveDeSave}.corrompido`;
let avisoSave = null; // mostrado como toast assim que a interface existir
const saveLegivel = (txt) => { try { const o = JSON.parse(txt); return Boolean(o && typeof o === 'object' && o.mapaAtual); } catch { return false; } };
try {
  if (partidaDeTeste) {
    // Resgata o save do teste do formato antigo (sessionStorage) antes de
    // qualquer limpeza, e só limpa no recomeço explícito pedido na sessão.
    migrarSaveTesteLocal(sessionStorage, localStorage);
    consumirReinicioTesteLocal(sessionStorage, localStorage);
  }
  const raw = guardarSave().getItem(chaveDeSave);
  if (!params.get('novosave')) {
    if (raw && saveLegivel(raw)) save = desserializarEstado(raw);
    else {
      // save principal ilegível: guarda a cópia estragada e tenta o backup, em vez de recomeçar do zero em silêncio
      if (raw) guardarSave().setItem(CHAVE_CORROMPIDO, raw);
      const bk = guardarSave().getItem(CHAVE_BACKUP);
      if (bk && saveLegivel(bk)) { save = desserializarEstado(bk); avisoSave = '⚠️ Seu save estava corrompido. Restauramos o backup mais recente.'; }
      else if (raw) avisoSave = '⚠️ Seu save estava corrompido e não há backup. Começando do zero (a cópia estragada foi guardada).';
    }
  }
} catch (_) {}
garantirEstadoIdle(save);
migrarHW(save); // nomes definitivos dos exclusivos e ids estáveis para Equipes

let ultimoBackupMs = 0;
let avisouFalhaSave = false;
let afkInicialVerificado = false;
function salvarEstado() {
  try {
    const idle = garantirEstadoIdle(save);
    // Em segundo plano o relógio do AFK só anda pela liquidação (liquidarSegundoPlano); salvar não pode zerá-lo
    if (afkInicialVerificado && !document.hidden && !idleUI?.temGanhoOfflinePendente?.()) idle.ultimoTickMs = Date.now();
    save.mapaAtual = mapaAtual ? mapaAtual.id : save.mapaAtual;
    save.posicaoPx = W2P(estado.x, estado.z);
    const novo = serializarEstado(save);
    // backup rotativo: a cada 60 s guarda o save anterior (que estava bom) antes de sobrescrever
    const agora = Date.now();
    if (agora - ultimoBackupMs > 60000) {
      const atual = guardarSave().getItem(chaveDeSave);
      if (atual && saveLegivel(atual)) guardarSave().setItem(CHAVE_BACKUP, atual);
      ultimoBackupMs = agora;
    }
    guardarSave().setItem(chaveDeSave, novo);
    return true;
  } catch (e) {
    if (!avisouFalhaSave) { avisouFalhaSave = true; setTimeout(() => mostrarToast?.('⚠️ Não foi possível salvar (armazenamento cheio ou bloqueado). Exporte seu save em Configurações.', 6000), 0); }
    return false;
  }
}

// ---- Piso + Caches ----
const carregador = new THREE.TextureLoader();
const cacheTexturas = new Map();
const cacheSdfs = new Map();
const cacheGrids = new Map();
const GRID_W = 128;
const GRID_H = 71;

function carregarTextura(url) {
  if (!cacheTexturas.has(url)) {
    const t = carregador.load(`${url}?v=${VERSAO_ASSETS}`);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = maxAniso;
    t.minFilter = THREE.LinearFilter;
    t.magFilter = THREE.LinearFilter;
    t.generateMipmaps = false;
    cacheTexturas.set(url, t);
  }
  return cacheTexturas.get(url);
}

function texturaAtualDoMapa(mapa) {
  const ativo = Boolean(mapa.marco && save.teleportes[mapa.marco.id]?.ativo);
  const url = (ativo && mapa.arteAtivo) ? mapa.arteAtivo : mapa.arte;
  return carregarTextura(url);
}

const monstrosDoMapa = (mapaId) => {
  const reg = regiaoDoMapa(mapaId);
  if (reg === 'r2') return MONSTROS_SELVAGENS_R2.filter((m) => m.mapa === mapaId);
  if (reg !== 'r1') return MONSTROS_SELVAGENS_R3_R12.filter((m) => m.mapa === mapaId);
  return MONSTROS_SELVAGENS.filter((m) => m.mapa === mapaId);
};
const definicaoBoss = (id) => BOSSES_REGIAO1[id] || BOSSES_REGIAO2[id] || BOSSES_REGIOES_3_12[id] || null;
const bossJaDerrotado = (id) => {
  const def = definicaoBoss(id);
  if (def?.regiaoId === 'r2') return chefeDosAltosDerrotado(save, id);
  if (def?.regiaoId && def.regiaoId !== 'r1') return Boolean(garantirEstadoRegioes(save).chefesDerrotados?.[def.regiaoId]);
  return Boolean(save?.bossesDerrotados?.[id]);
};

function construirSdfPisoLivre(mapaId) {
  const sw = 128, sh = 71;
  const walk = new Uint8Array(sw * sh);
  const yMin = Math.floor(sh * 0.42);
  const yMax = Math.floor(sh * 0.96);
  const xMin = Math.floor(sw * 0.03);
  const xMax = Math.floor(sw * 0.97);
  for (let y = yMin; y <= yMax; y++) {
    for (let x = xMin; x <= xMax; x++) walk[y * sw + x] = 1;
  }
  const sdf = construirSDF(walk, sw, sh, LARG, ALT);
  cacheSdfs.set(mapaId, sdf);
  cacheGrids.set(mapaId, walk);
  return sdf;
}

function carregarSdfMapa(mapa) {
  if (cacheSdfs.has(mapa.id)) return Promise.resolve(cacheSdfs.get(mapa.id));
  if (mapa.pisoLivre || !mapa.mascara) {
    return Promise.resolve(construirSdfPisoLivre(mapa.id));
  }
  return new Promise((resolve) => {
    const im = new Image();
    im.onload = () => {
      const sw = Math.min(im.width, 512);
      const sh = Math.max(1, Math.round(im.height * sw / im.width));
      const c = document.createElement('canvas');
      c.width = sw;
      c.height = sh;
      const cx = c.getContext('2d');
      cx.drawImage(im, 0, 0, sw, sh);
      const d = cx.getImageData(0, 0, sw, sh).data;
      const walk = new Uint8Array(sw * sh);
      for (let i = 0; i < walk.length; i++) walk[i] = d[i * 4] >= 128 ? 1 : 0;
      const sdf = construirSDF(walk, sw, sh, LARG, ALT);
      cacheSdfs.set(mapa.id, sdf);

      // Grade leve 128x71 para pathfinding (clique no mapa e Auto-Rota)
      const g = new Uint8Array(GRID_W * GRID_H);
      for (let gy = 0; gy < GRID_H; gy++) {
        const sy = Math.min(sh - 1, Math.floor((gy + 0.5) * sh / GRID_H));
        for (let gx = 0; gx < GRID_W; gx++) {
          const sx = Math.min(sw - 1, Math.floor((gx + 0.5) * sw / GRID_W));
          g[gy * GRID_W + gx] = walk[sy * sw + sx];
        }
      }
      cacheGrids.set(mapa.id, g);
      resolve(sdf);
    };
    im.onerror = () => resolve(construirSdfPisoLivre(mapa.id));
    im.src = `${mapa.mascara}?v=${VERSAO_ASSETS}`;
  });
}

const matPiso = new THREE.MeshBasicMaterial({ color: 0xffffff, depthTest: false, depthWrite: false });
const piso = new THREE.Mesh(new THREE.PlaneGeometry(LARG, ALT).rotateX(-Math.PI / 2), matPiso);
piso.renderOrder = 0;
cena.add(piso);

const camada = (z) => 0.04 + (z + ALT / 2) * 0.01;

// Marcador visual no chão para clique do mouse / destino da Auto-Rota
const marcadorDestino = (() => {
  const c = document.createElement('canvas');
  c.width = c.height = 96;
  const g = c.getContext('2d');
  g.strokeStyle = '#38bdf8';
  g.lineWidth = 6;
  g.beginPath();
  g.arc(48, 48, 34, 0, Math.PI * 2);
  g.stroke();
  g.fillStyle = 'rgba(56, 189, 248, 0.25)';
  g.beginPath();
  g.arc(48, 48, 16, 0, Math.PI * 2);
  g.fill();
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(3.2, 3.2).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, depthTest: false })
  );
  m.renderOrder = 1;
  m.visible = false;
  cena.add(m);
  return m;
})();

// ---- Domador (Azazel). A antiga transformação em Onírico foi removida: o domador anda a pé ou montado (regiao1-montaria.js) ----
const azazel = criarAzazel('assets/characters/', ALTURA_PERSONAGEM, true); // adiado: os vídeos baixam depois do início

const jogador = new THREE.Group();
jogador.add(azazel.malha);
// Domador montado: carrega a apresentação da montaria equipada (folhas recortadas) e troca no mesmo ponto dos pés, direção e escala
let montado = null, montadoId = null;
const carregarMontado = criarCarregadorMontaria(async (ap) => {
  const base = `../../../${ap.base}`;
  const resposta = await fetch(`${base}${ap.clipes.meta}`);
  if (!resposta.ok) return null;
  return criarDomadorMontado(base, ALTURA_PERSONAGEM * ap.alturaRelativa, await resposta.json());
});
async function prepararMontado() {
  const id = montariaEquipada(save);
  const tentativa = carregarMontado(id, apresentacaoMontaria(save));
  if (!tentativa) return;
  const pronto = await tentativa;
  if (!pronto) return;
  if (montado) jogador.remove(montado.malha);
  montado = pronto;
  montadoId = id;
  montado.malha.visible = false;
  montado.malha.traverse((o) => { if (o.material) { o.material.depthTest = false; o.renderOrder = 4; } });
  jogador.add(montado.malha);
}
if (!mapaCobertoNaAbertura()) agendarOcioso(() => { if (!mapaCobertoNaAbertura()) prepararMontado(); }, 600);
jogador.traverse((o) => {
  if (o.material) {
    o.material.depthTest = false;
    o.material.transparent = true;
    o.renderOrder = 4;
  }
});
cena.add(jogador);



// Sombra de contato sob os pés (proporcional a +30%)
const sombra = (() => {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d');
  const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  grad.addColorStop(0, 'rgba(0,0,0,0.8)');
  grad.addColorStop(0.6, 'rgba(0,0,0,0.38)');
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 64, 64);
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(3.2, 1.55).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, depthTest: false })
  );
  m.renderOrder = 2;
  cena.add(m);
  return m;
})();

// ---- Texturas dinâmicas de identificação ----
function criarTexturaNomeNpc(npc, temQuest) {
  const c = document.createElement('canvas');
  c.width = 192;
  c.height = 48;
  const g = c.getContext('2d');
  g.beginPath();
  g.roundRect(4, 3, 184, 42, 7);
  g.fillStyle = '#11191ef0';
  g.fill();
  g.strokeStyle = temQuest ? '#dab77b' : '#80674c';
  g.lineWidth = 2;
  g.stroke();

  g.fillStyle = '#f3e7db';
  g.font = '700 20px system-ui';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  const nome = npc.nome.split(',')[0];
  g.fillText(nome, temQuest ? 84 : 96, 24, temQuest ? 140 : 170);
  if (temQuest) {
    g.fillStyle = '#f1c784';
    g.fillText('!', 166, 24);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function criarTexturaPista(rotulo, feita) {
  const c = document.createElement('canvas');
  c.width = 220;
  c.height = 110;
  const g = c.getContext('2d');

  // Anel luminoso no piso
  const cor = feita ? '#4ade80' : '#facc15';
  g.fillStyle = feita ? 'rgba(74,222,128,0.22)' : 'rgba(250,204,21,0.3)';
  g.beginPath();
  g.arc(110, 82, 22, 0, Math.PI * 2);
  g.fill();
  g.strokeStyle = cor;
  g.lineWidth = 4;
  g.stroke();

  g.fillStyle = 'rgba(8, 16, 32, 0.88)';
  g.beginPath();
  g.roundRect(8, 12, 204, 34, 8);
  g.fill();
  g.strokeStyle = cor;
  g.lineWidth = 2;
  g.stroke();

  g.fillStyle = feita ? '#86efac' : '#fef08a';
  g.font = 'bold 12px system-ui';
  g.textAlign = 'center';
  g.fillText((feita ? '✓ ' : '✦ ') + rotulo.slice(0, 26), 110, 33);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function criarTexturaCristal(ativo) {
  const c = document.createElement('canvas');
  c.width = 160;
  c.height = 200;
  const g = c.getContext('2d');
  // Base pedestal
  g.fillStyle = '#475569';
  g.beginPath();
  g.ellipse(80, 172, 46, 18, 0, 0, Math.PI * 2);
  g.fill();
  g.strokeStyle = ativo ? '#38bdf8' : '#94a3b8';
  g.lineWidth = 4;
  g.stroke();

  if (ativo) {
    const gr = g.createRadialGradient(80, 96, 8, 80, 96, 68);
    gr.addColorStop(0, 'rgba(56,189,248,0.85)');
    gr.addColorStop(1, 'rgba(56,189,248,0)');
    g.fillStyle = gr;
    g.fillRect(0, 0, 160, 200);
  }
  g.fillStyle = ativo ? '#38bdf8' : '#94a3b8';
  g.beginPath();
  g.moveTo(80, 22);
  g.lineTo(112, 108);
  g.lineTo(80, 162);
  g.lineTo(48, 108);
  g.closePath();
  g.fill();
  g.strokeStyle = ativo ? '#e0f2fe' : '#334155';
  g.lineWidth = 3;
  g.stroke();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// Grupo dinâmico de entidades do mapa atual
const grupoEntidades = new THREE.Group();
cena.add(grupoEntidades);
let entidadesMapa = []; // { tipo, dados, mesh, x, z, baseY, raio }
let monstrosDerrotadosSessao = new Set();

function limparEntidades() {
  while (grupoEntidades.children.length) {
    const ch = grupoEntidades.children[0];
    grupoEntidades.remove(ch);
    ch.userData.limparIdle?.();
    ch.traverse((obj) => {
      obj.geometry?.dispose();
      if (obj.material?.map?.isCanvasTexture) obj.material.map.dispose();
      obj.material?.dispose();
    });
  }
  entidadesMapa = [];
}

function adicionarBillboard(tex, x, z, largura, altura, renderOrder = 3) {
  const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthTest: false, depthWrite: false });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(largura, altura), mat);
  m.position.set(x, camada(z) + altura * 0.45, z);
  m.renderOrder = renderOrder;
  grupoEntidades.add(m);
  return m;
}

// NPCs têm o tamanho do Azazel (ALTURA_PERSONAGEM) +7%; raças pequenas usam `proporcao` (ex.: goblins 0.9)
const FATOR_NPC = 1.07;
const alturaDoNpc = (npc) => ALTURA_PERSONAGEM * FATOR_NPC * (npc.proporcao ?? 1);

function criarMonstroSelvagem(m) {
  if (regiaoDoMapa(m.mapa) !== 'r2') resolverEncontrosMapa([m], 1); // entidades criadas depois (Caçadas) também passam pela resolução
  const w = P(m.pos[0], m.pos[1]);
  const tex = carregarTextura(m.sprite);
  const prop = m.proporcaoSprite || (/\/oniricos\//.test(m.sprite || '') ? 16 / 9 : 0); // artes do catálogo vêm em quadro 16:9
  const alt = prop ? 7.6 : 6.4, larg = prop ? alt * prop : 6.4;
  const mesh = adicionarBillboard(tex, w.x, w.z, larg, alt, 3);
  const ent = {
    tipo: 'wild',
    dados: m,
    mesh,
    x: w.x,
    z: w.z,
    altura: alt,
    baseY: mesh.position.y,
    raio: 3.1,
    raioInteracao: 5.8,
    passeio: criarEstadoPasseio(w.x, w.z),
    folha4Dir: null,
    folhaTex: null,
  };
  const cfgFolha = obterFolhaSelvagem(m.especie);
  if (cfgFolha) {
    texLoader.load(cfgFolha.url, (tFolha) => {
      if (!entidadesMapa.includes(ent)) { tFolha.dispose(); return; }
      tFolha.colorSpace = THREE.SRGBColorSpace;
      tFolha.wrapS = THREE.RepeatWrapping;
      tFolha.wrapT = THREE.RepeatWrapping;
      tFolha.repeat.set(1 / cfgFolha.cols, 1 / cfgFolha.rows);
      ent.folha4Dir = cfgFolha;
      ent.folhaTex = tFolha;
      mesh.material.map = tFolha;
      mesh.material.needsUpdate = true;
    }, undefined, () => {
      // Fallback silencioso para o sprite atual se a folha ainda não estiver disponível
    });
  }
  entidadesMapa.push(ent);
  return ent;
}

// Remove só uma entidade (o monstro abatido), sem recriar NPCs e vídeos, que piscavam a cada abate do auto-caça
function removerEntidade(ent) {
  const i = entidadesMapa.indexOf(ent);
  if (i >= 0) entidadesMapa.splice(i, 1);
  if (!ent.mesh) return;
  grupoEntidades.remove(ent.mesh);
  ent.mesh.userData.limparIdle?.();
  ent.mesh.traverse((obj) => {
    obj.geometry?.dispose();
    if (obj.material?.map?.isCanvasTexture) obj.material.map.dispose();
    obj.material?.dispose();
  });
}

function construirEntidadesDoMapa(mapa) {
  limparEntidades();

  // 1. Cristal visual de C1 (enquanto não tem C1-ativo.webp)
  if (mapa.marco?.usarOverlayCristal) {
    const ativo = Boolean(save.teleportes[mapa.marco.id]?.ativo);
    const w = P(mapa.marco.pos[0], mapa.marco.pos[1]);
    const mesh = adicionarBillboard(criarTexturaCristal(ativo), w.x, w.z, 3.6, 4.5, 3);
    entidadesMapa.push({ tipo: 'cristal_visual', dados: mapa.marco, mesh, x: w.x, z: w.z, baseY: mesh.position.y, raio: 0 });
  }

  // 2. NPCs
  for (const npc of NPCS_REGIAO1) {
    if (npc.mapa !== mapa.id) continue;
    const w = P(npc.pos[0], npc.pos[1]);
    const temQuest = Boolean(npc.quest && save.quests[npc.quest] !== 'concluida');
    const altNpc = alturaDoNpc(npc);
    const mesh = adicionarBillboard(carregarTextura(npc.sprite), w.x, w.z, altNpc * 0.8, altNpc);
    if (npc.flutua) mesh.position.y += 0.5;
    if (npc.idle) adicionarIdleNpc(mesh, npc.idle);
    const placa = new THREE.Mesh(
      new THREE.PlaneGeometry(5.4, 1.35),
      new THREE.MeshBasicMaterial({
        map: criarTexturaNomeNpc(npc, temQuest), transparent: true, depthTest: false, depthWrite: false,
      }),
    );
    placa.position.y = altNpc / 2 + 0.5;
    placa.renderOrder = 4;
    mesh.add(placa);
    entidadesMapa.push({ tipo: 'npc', dados: npc, mesh, x: w.x, z: w.z, baseY: mesh.position.y, raio: 6.2 });
  }

  // 3. Pistas / Objetos de Quest (sem círculos nem plaquinhas flutuantes no chão: a missão guia pela seta da borda e pelo painel)
  for (const p of PISTAS_MUNDO) {
    if (p.mapa !== mapa.id) continue;
    const w = P(p.pos[0], p.pos[1]);
    entidadesMapa.push({ tipo: 'pista', dados: p, mesh: null, x: w.x, z: w.z, baseY: 0, raio: 4.5 });
  }

  // 4. Monstros selvagens visíveis nas áreas abertas (Região 1 e Região 2)
  for (const m of monstrosDoMapa(mapa.id)) {
    if (monstrosDerrotadosSessao.has(m.id)) continue;
    criarMonstroSelvagem(m);
  }

  // 5. Boss da arena (se ainda não derrotado)
  for (const b of ENTIDADES_BOSS) {
    if (b.mapa !== mapa.id || bossJaDerrotado(b.id)) continue;
    const w = P(b.pos[0], b.pos[1]);
    const tex = carregarTextura(b.sprite);
    const mesh = adicionarBillboard(tex, w.x, w.z, 9.8, 9.8, 3);
    entidadesMapa.push({ tipo: 'boss', dados: b, mesh, x: w.x, z: w.z, baseY: mesh.position.y, raio: 4.6, raioInteracao: 7.5 });
  }
}

// ---- UI & HUD ----
const hudTitulo = document.getElementById('mapa-titulo');
const hudRecursos = document.getElementById('hud-recursos');
const seletorMapa = document.getElementById('seletor-mapa');
const cortina = document.getElementById('cortina-transicao');
const aviso = document.getElementById('aviso-saida');
const containerSetas = document.getElementById('setas-saidas');
const btnInteragir = document.getElementById('btn-interagir');
const btnFazenda = document.getElementById('btn-fazenda');

for (const id of ORDEM_MAPAS) {
  const m = MAPAS[id];
  const opt = document.createElement('option');
  opt.value = id;
  opt.textContent = `${m.id} · ${m.nome}`;
  seletorMapa.appendChild(opt);
}

let timerAviso = null;
function mostrarToast(msg, ms = 3600) {
  aviso.textContent = msg;
  aviso.style.display = 'block';
  clearTimeout(timerAviso);
  if (ms > 0) timerAviso = setTimeout(() => { aviso.style.display = 'none'; }, ms);
}

let idleUI = null;

function atualizarHudEstado() {
  if (hudRecursos) { const vip = save.conta?.vipAte > Date.now() ? Math.ceil((save.conta.vipAte - Date.now()) / 86400000) : 0; hudRecursos.textContent = `${save.recompensas.gold}g · ${save.recompensas.diamantes.toLocaleString('pt-BR')}💎${vip ? ` · 👑 VIP ${vip}d` : ''}`; }
  if (btnFazenda) btnFazenda.style.display = save.desbloqueios.fazenda ? 'inline-flex' : 'none';
  window.regiaoReinos?.botao && (window.regiaoReinos.botao.style.display = save.desbloqueios.fazenda ? 'inline-flex' : 'none');

  idleUI?.atualizarHudIdle();
  // Hunts, Endless e eventos pagam e chamam este HUD; o Refúgio mostrava o ouro antigo até renderizar de novo.
  sincronizarSaldosENiveisHud(save);
}



// Pilha unificada de modais: cada menu abre sobre a tela de onde foi chamado e volta para ela ao fechar
const pilhaModais = [];
let retornoFocoConfiguracoes = null;
let retornoFocoOffline = null;
let retornoFocoHunts = null;
const MODAIS_SEM_REFUGIO = new Set(['modal-dialogo', 'modal-batalha', 'modal-teleporte', 'modal-tutorial', 'modal-offline']);

function voltarAoRefugioDeQualquerMenu() {
  salvarEstado();
  window.regiaoCampanhaMini?.descartarRetornoOrigem?.();
  for (const id of [...pilhaModais]) {
    if (id !== 'modal-exp' && id !== 'modal-batalha') fecharModal(id);
  }
  window.regiaoExp?.abrir?.('descanso');
  garantirRefugioSemCampanha();
}

const TELA_POR_MODAL = {
  'modal-mochila': 'mochila',
  'modal-codex': 'colecao',
  'modal-atlas': 'batalhas',
  'modal-temporada': 'passe',
  'modal-diario': 'missoes',
  'modal-config': 'mochila',
  'modal-mapa': 'campanha-mini',
  'modal-menu': 'mochila',
  'modal-autocaca': 'idle',
  'modal-voto': 'eventos',
  'modal-mundo': 'campanha-mini',
  'modal-regioes': 'campanha-mini',
  'modal-reinos': 'campanha-mini',
  'modal-hw': 'eventos',
};

function garantirBotaoRefugioNoModal(el) {
  if (!el || MODAIS_SEM_REFUGIO.has(el.id)) return;
  const slugTela = TELA_POR_MODAL[el.id];
  if (slugTela) {
    el.dataset.tela = slugTela;
    const card = el.querySelector(':scope > .modal-card');
    if (card) aplicarFundoTelaSobDemanda(card, slugTela);
  }
  const head = el.querySelector('.modal-head');
  if (!head) return;
  let btn = head.querySelector('.btn-voltar-refugio');
  if (!btn) {
    btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'btn-voltar-refugio';
    btn.textContent = '← Refúgio';
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      voltarAoRefugioDeQualquerMenu();
    });
    const fecharBtn = head.querySelector('.btn-fechar');
    if (fecharBtn && fecharBtn.parentElement) fecharBtn.parentElement.insertBefore(btn, fecharBtn);
    else head.appendChild(btn);
  }
  if (el.id === 'modal-exp') {
    btn.hidden = Boolean(el.querySelector('[data-refugio="1"]'));
    return;
  }
  btn.hidden = false;
  if (typeof save !== 'undefined' && save && !head.classList.contains('interface-capa')) {
    let rec = head.querySelector('.modal-recursos');
    if (!rec) {
      rec = document.createElement('div');
      rec.className = 'modal-recursos';
      const ancoraAcoes = btn.parentElement !== head && btn.parentElement?.parentElement === head ? btn.parentElement : btn;
      head.insertBefore(rec, ancoraAcoes);
    }
    rec.innerHTML = renderRecursosHud(save);
  }
}

function abrirModal(id) {
  if (!modalCampanhaAtivo(id)) return;
  const el = document.getElementById(id);
  if (!el) return;
  if ((id === 'modal-config' || id === 'modal-offline' || id === 'modal-idle-hunts') && !el.classList.contains('aberto')) {
    const ativo = document.activeElement;
    const origem = ativo instanceof HTMLElement && ativo !== document.body ? ativo : null;
    if (id === 'modal-config') retornoFocoConfiguracoes = origem;
    else if (id === 'modal-offline') retornoFocoOffline = origem;
    else retornoFocoHunts = origem;
  }
  const idx = pilhaModais.indexOf(id);
  if (idx >= 0) pilhaModais.splice(idx, 1);
  pilhaModais.push(id);
  el.style.zIndex = String(40 + pilhaModais.length * 2);
  garantirBotaoRefugioNoModal(el);
  el.classList.add('aberto');
  const tutorialAberto = pilhaModais.indexOf('modal-tutorial');
  if (id !== 'modal-tutorial' && tutorialAberto >= 0) {
    pilhaModais.splice(tutorialAberto, 1);
    pilhaModais.push('modal-tutorial');
    const tutorial = document.getElementById('modal-tutorial');
    if (tutorial) tutorial.style.zIndex = String(40 + pilhaModais.length * 2);
  }
  if ((id === 'modal-config' || id === 'modal-idle-hunts') && pilhaModais.at(-1) === id) {
    el.querySelector('.btn-fechar')?.focus({ preventScroll: true });
  }
  // O aviso pode abrir ainda no portão. Entrar no Refúgio não pode empurrá-lo para trás.
  const offline = document.getElementById('modal-offline');
  if (id === 'modal-exp' && !pilhaModais.includes('modal-tutorial') && offline.classList.contains('aberto') &&
      !document.querySelector('#conta-gate.vis')) {
    const pos = pilhaModais.indexOf('modal-offline');
    if (pos >= 0) pilhaModais.splice(pos, 1);
    pilhaModais.push('modal-offline');
    el.style.zIndex = String(42 + pilhaModais.indexOf(id) * 2);
    offline.style.zIndex = String(40 + pilhaModais.length * 2);
  }
  if ((id === 'modal-exp' || id === 'modal-offline') && pilhaModais.at(-1) === 'modal-offline' &&
      !document.querySelector('#conta-gate.vis')) {
    offline.querySelector('#btn-coletar-afk')?.focus({ preventScroll: true });
  }
}

function fecharModal(id) {
  // N47: dispensar o modal de ganho offline (✕/Escape) coleta o ganho — nunca o perde.
  if (id === 'modal-offline') idleUI?.coletarGanhoOfflinePendente?.();
  // Invocação e demais painéis: o save fica gravado antes de qualquer troca de tela.
  if (id === 'modal-exp') salvarEstado();
  if (!CAMPANHA_PRINCIPAL_ATIVA && id === 'modal-exp' && document.querySelector('#modal-exp.aberto [data-refugio="1"]')) return;
  const el = document.getElementById(id);
  const idx = pilhaModais.indexOf(id);
  const voltarFoco = idx >= 0 && idx === pilhaModais.length - 1;
  if (idx >= 0) pilhaModais.splice(idx, 1);
  if (el) {
    el.classList.remove('aberto');
    el.style.zIndex = '';
  }
  if (id === 'modal-exp' || id === 'modal-campanha-mini') window.regiaoCampanhaMini?.suspenderParaEquipe(false);
  if (id === 'modal-temporada' || id === 'modal-hw') window.regiaoExp?.atualizarAvisosAcoes?.();
  garantirRefugioSemCampanha();
  if (id === 'modal-config') {
    const origem = retornoFocoConfiguracoes;
    retornoFocoConfiguracoes = null;
    if (voltarFoco) {
      const retorno = origem?.isConnected && origem.getClientRects().length
        ? origem : document.querySelector('#modal-exp.aberto .ref-config');
      retorno?.focus({ preventScroll: true });
    }
  }
  if (id === 'modal-offline') {
    const origem = retornoFocoOffline;
    retornoFocoOffline = null;
    if (voltarFoco) {
      const retorno = origem?.isConnected && origem.getClientRects().length
        ? origem : document.querySelector('#modal-exp.aberto [data-ref-menu-idle]');
      retorno?.focus({ preventScroll: true });
    }
  }
  if (id === 'modal-idle-hunts') {
    const origem = retornoFocoHunts;
    retornoFocoHunts = null;
    if (voltarFoco && !telaBatalha.aberta()) {
      const retorno = [origem, ...document.querySelectorAll('#modal-exp.aberto [data-desc-ir="idle"], #modal-exp.aberto [data-ref-menu-idle]')]
        .find(botao => botao?.isConnected && botao.getClientRects().length);
      retorno?.focus({ preventScroll: true });
    }
  }
  if (id === 'modal-dialogo') clearInterval(timerDigitacao);
  if (id === 'modal-dialogo' && autoRotaQuestId) {
    setTimeout(() => { if (!batalhaBloqueando() && !dialogoAberto() && autoRotaQuestId) planejarPassoAutoRota(); }, 80);
  }
}
function garantirRefugioSemCampanha() {
  if (CAMPANHA_PRINCIPAL_ATIVA) return;
  requestAnimationFrame(() => {
    if (!(algumModalAberto() || telaBatalha.aberta() || document.querySelector('#conta-gate.vis'))) {
      window.regiaoExp?.abrir?.('descanso');
    }
    // Nunca deixar só o fundo escuro: sem tela com botão, recupera mapa/Refúgio.
    garantirTelaComSaida({
      sincronizarArena: () => window.regiaoCampanhaMini?.sincronizarCamadaArena?.(),
      abrirRefugio: () => window.regiaoExp?.abrir?.('descanso'),
    });
  });
}
function algumModalAberto() { return Boolean(document.querySelector('.modal-bg.aberto')); }
function batalhaBloqueando() { return Boolean(batalhaAtiva || window.regiaoIdleHunts?.emAndamento?.() || document.getElementById('modal-batalha')?.classList.contains('aberto')); }
function dialogoAberto() { return Boolean(document.getElementById('modal-dialogo')?.classList.contains('aberto')); }

document.querySelectorAll('[data-fechar]').forEach((btn) => {
  btn.addEventListener('click', () => fecharModal(btn.getAttribute('data-fechar')));
});

btnFazenda?.addEventListener('click', () => {
  // N160 — o botão abre o painel da Fazenda (Mochila › Ovos › Fazenda), o
  // mesmo caminho vivo do atalho da Guilda (abrirMiniFazenda).
  idleUI?.abrirMiniFazenda?.();
});

// ---- Diário de Quests ----
function renderizarDiario() {
  const resumo = document.getElementById('diario-resumo');
  const lista = document.getElementById('diario-lista');
  document.getElementById('diario-energia')?.remove();
  const concluidas = QUESTS_DEFINICOES.filter((q) => save.quests[q.id] === 'concluida').length;
  const bosses = Object.values(save.bossesDerrotados).filter(Boolean).length;
  const marcosAtivos = Object.values(save.teleportes).filter((t) => t.ativo).length;
  resumo.textContent = `Missões concluídas: ${concluidas}/${QUESTS_DEFINICOES.length} · Chefes: ${bosses}/4 · Teleportes ativos: ${marcosAtivos}/6 · Trem: ${save.tremLiberado ? 'Liberado' : 'Bloqueado'}`;
  const podeNavegar = CAMPANHA_PRINCIPAL_ATIVA && Boolean(mapaAtual);
  if (!podeNavegar) {
    const aviso = document.createElement('p');
    aviso.textContent = 'A navegação da campanha antiga não está disponível nesta versão.';
    resumo.appendChild(aviso);
  }

  const porCat = new Map();
  for (const q of QUESTS_DEFINICOES) {
    if (!porCat.has(q.categoria)) porCat.set(q.categoria, []);
    porCat.get(q.categoria).push(q);
  }
  lista.innerHTML = '';
  for (const [cat, qs] of porCat.entries()) {
    const h = document.createElement('div');
    h.className = 'q-cat';
    h.textContent = cat;
    lista.appendChild(h);
    for (const q of qs) {
      const st = save.quests[q.id];
      const el = document.createElement('div');
      el.className = `q-item ${st}`;
      const passosHtml = q.pistas.map((p) => {
        const ok = Boolean(save.pistas[p]);
        return `<li class="${ok ? 'ok' : ''}">${q.rotulosPistas?.[p] || p}</li>`;
      }).join('');
      const podeSeguir = podeNavegar && (st === 'ativa' || st === 'disponivel');
      el.innerHTML = `
        <div class="q-top">
          <b>${q.titulo} <span style="color:#94b3d4;font-weight:500">(${q.mapas.join(' → ')})</span></b>
          <div style="display:flex;gap:5px;align-items:center">
            ${podeSeguir ? `<button class="btn-hud" data-autorota="${q.id}" style="padding:2px 7px;font-size:10.5px;border-color:#38bdf8">🧭 Seguir</button>` : ''}
            <span class="q-badge ${st}">${st}</span>
          </div>
        </div>
        <div style="margin-top:3px;color:#cbd5e1">${q.resumo}</div>
        <ul class="q-passos">${passosHtml}</ul>
      `;
      lista.appendChild(el);
    }
  }
  lista.querySelectorAll('[data-autorota]').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (!CAMPANHA_PRINCIPAL_ATIVA || !mapaAtual) return;
      const qid = btn.getAttribute('data-autorota');
      fecharModal('modal-diario');
      iniciarAutoRota(qid);
    });
  });
}

document.getElementById('btn-diario')?.addEventListener('click', () => {
  renderizarDiario();
  abrirModal('modal-diario');
});

document.getElementById('btn-reset-save')?.addEventListener('click', () => {
  guardarSave().removeItem(chaveDeSave);
  save = criarEstadoInicial();
  monstrosDerrotadosSessao.clear();
  fecharModal('modal-diario');
  entrarNoMapa('C0', null, true);
  mostrarToast('Save da Região 1 reiniciado.');
});

// ---- Mapa Regional ----
function abrirMapaRegional() {
  const ehR2 = mapaAtual?.regiao === 'r2';
  const stEl = document.getElementById('mapa-status');
  const titulo = ehR2 ? 'Mapa de Altos do Âmbar' : 'Mapa da Região 1';
  document.getElementById('mapa-titulo').textContent = titulo;
  const imagem = document.getElementById('mapa-ilustracao');
  imagem.src = ehR2 ? `../../../${R2_PASTA_ARTES}mapa-altos-do-ambar.webp` : '../../../assets/confusion/regiao-1/MAPA-REGIAO-1.png';
  imagem.alt = titulo;

  const tps = Object.keys(MARCOS_TELEPORTE).map((id) => {
    const t = save.teleportes[id];
    return `${t.ativo ? '🔷' : t.descoberto ? '⬜' : '🔒'} ${id}`;
  }).join(' · ');
  const chefes = ehR2 ? BOSSES_REGIAO2 : BOSSES_REGIAO1;
  const bs = Object.values(chefes).map((b) => `${bossJaDerrotado(b.id) ? '✅' : '⚔️'} ${b.nome}`).join(' · ');
  const areaAtual = mapaAtual ? `${mapaAtual.id} · ${mapaAtual.nome}`
    : CAMPANHA_PRINCIPAL_ATIVA ? 'Sem área ativa' : 'Refúgio do Farol';
  stEl.innerHTML = `<b>Área atual:</b> ${areaAtual}${ehR2 ? '' : `<br><b>Marcos:</b> ${tps}`}<br><b>Chefes:</b> ${bs}`;
  abrirModal('modal-mapa');
}
document.getElementById('btn-mapa')?.addEventListener('click', abrirMapaRegional);

// ---- Diálogo genérico ----
let timerDigitacao;
function retratoNpc(npc, pagina) {
  return npc.sprite.replace('/npcs/', '/retratos/').replace('.webp', `-${npc.expressoes[pagina]}.webp`);
}

function abrirDialogo(titulo, sub, texto, botoes, retrato = null) {
  clearInterval(timerDigitacao);
  document.getElementById('modal-dialogo').classList.toggle('conversa-npc', Array.isArray(texto));
  const imagem = document.getElementById('dlg-retrato');
  imagem.hidden = !retrato;
  if (typeof retrato === 'string') imagem.src = retrato;
  else imagem.removeAttribute('src');
  document.getElementById('dlg-titulo').textContent = titulo;
  document.getElementById('dlg-sub').textContent = sub || '';
  const fala = document.getElementById('dlg-texto');
  const anuncio = document.getElementById('dlg-anuncio');
  const progresso = document.getElementById('dlg-progresso');
  const falas = Array.isArray(texto) ? texto : [texto];
  progresso.hidden = falas.length < 2;
  if (progresso.hidden) progresso.textContent = '';
  const ac = document.getElementById('dlg-acoes');
  ac.replaceChildren();
  const acoesFinais = botoes.map((b) => {
    const btn = document.createElement('button');
    btn.className = b.prim ? 'btn-pri' : 'btn-sec';
    btn.textContent = b.rotulo;
    if (b.desativado) btn.disabled = true;
    btn.onclick = b.aoClicar;
    return btn;
  });
  if (falas.length > 1) {
    let pagina = 0;
    const anterior = document.createElement('button');
    anterior.className = 'btn-sec';
    anterior.textContent = 'Anterior';
    const proxima = document.createElement('button');
    proxima.className = 'btn-pri';
    proxima.textContent = 'Próxima fala';
    const revelar = document.createElement('button');
    revelar.className = 'btn-sec';
    revelar.textContent = 'Mostrar fala';
    const mostrarTudo = () => {
      clearInterval(timerDigitacao);
      fala.textContent = falas[pagina];
      revelar.hidden = true;
      if (document.activeElement === revelar) {
        (proxima.hidden ? acoesFinais[0] : proxima)?.focus();
      }
    };
    revelar.onclick = mostrarTudo;
    const mostrarFala = () => {
      clearInterval(timerDigitacao);
      if (typeof retrato === 'function') imagem.src = retrato(pagina);
      anuncio.textContent = falas[pagina];
      progresso.textContent = `${pagina + 1} de ${falas.length}`;
      anterior.hidden = pagina === 0;
      proxima.hidden = pagina === falas.length - 1;
      for (const btn of acoesFinais) btn.hidden = !proxima.hidden;
      if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
        mostrarTudo();
        return;
      }
      const caracteres = Array.from(falas[pagina]);
      const inicio = performance.now();
      fala.textContent = '';
      revelar.hidden = false;
      timerDigitacao = setInterval(() => {
        const limite = Math.floor((performance.now() - inicio) / 19);
        if (limite >= caracteres.length) mostrarTudo();
        else fala.textContent = caracteres.slice(0, limite).join('');
      }, 32);
    };
    anterior.onclick = () => {
      pagina--;
      mostrarFala();
      if (anterior.hidden) proxima.focus();
    };
    proxima.onclick = () => {
      if (!revelar.hidden) { mostrarTudo(); return; }
      pagina++;
      mostrarFala();
      if (proxima.hidden) acoesFinais[0]?.focus();
    };
    ac.append(anterior, revelar, proxima, ...acoesFinais);
    mostrarFala();
    abrirModal('modal-dialogo');
    proxima.focus();
    return;
  }
  fala.textContent = falas[0];
  anuncio.textContent = falas[0];
  ac.append(...acoesFinais);
  abrirModal('modal-dialogo');
}

function notificarQuestsConcluidas(concluidas) {
  if (!concluidas || !concluidas.length) return;
  const idle = garantirEstadoIdle(save);
  const nvAntes = calcularStatusDetalhado(save).nivel;
  const xpQuest = concluidas.reduce((acc, q) => acc + (q.recompensa?.xp || 0), 0);
  if (xpQuest > 0) {
    idle.jogador.xp = Math.max(idle.jogador.xp + xpQuest, save.recompensas.xp || 0);
    save.recompensas.xp = idle.jogador.xp;
  }
  const stDepois = calcularStatusDetalhado(save);
  const nomes = concluidas.map((q) => `🏆 ${q.titulo}`).join(' · ');
  if (stDepois.nivel > nvAntes) {
    const ganhoPts = (stDepois.nivel - nvAntes) * 3;
    idle.jogador.hp = stDepois.hpMax;
    registrarLogIdle(idle, `🌟 Domador Nv.${stDepois.nivel}! (+${ganhoPts} pts de atributo)`, 'farm');
    mostrarToast(`🌟 Missão concluída! Domador subiu para o Nv.${stDepois.nivel} (+${ganhoPts} pts)!`, 5000);
  } else {
    mostrarToast(`Missão concluída: ${nomes}`, 4500);
  }
  // Atualiza textura do mapa imediatamente caso o marco deste mapa tenha sido ativado
  if (mapaAtual?.marco && save.teleportes[mapaAtual.marco.id]?.ativo) {
    matPiso.map = texturaAtualDoMapa(mapaAtual);
    matPiso.needsUpdate = true;
    construirEntidadesDoMapa(mapaAtual);
  }
  atualizarHudEstado();
  salvarEstado();
}

// ---- Interação com Marco de Teleporte ----
function interagirComMarco(marco) {
  const id = marco.id;
  const tp = save.teleportes[id];
  const def = MARCOS_TELEPORTE[id];

  // Se já ativo: abre menu de viagem listando SOMENTE outros marcos descobertos e ativos
  if (tp?.ativo) {
    const res = destinosTeleporteDisponiveis(save, id);
    document.getElementById('tp-titulo').textContent = `🔷 Teleporte · ${def.nome}`;
    const msgEl = document.getElementById('tp-msg');
    const grid = document.getElementById('tp-destinos');
    grid.innerHTML = '';
    if (res.destinos.length === 0) {
      msgEl.textContent = res.mensagem;
    } else {
      msgEl.textContent = 'Escolha um marco ativo da rede regional para viajar:';
      for (const dest of res.destinos) {
        const btn = document.createElement('button');
        btn.className = 'tp-card';
        btn.innerHTML = `🔷 ${dest.nome}`;
        btn.onclick = () => {
          fecharModal('modal-teleporte');
          const mDest = MAPAS[dest.id];
          entrarNoMapa(dest.id, mDest.marco?.interacao || mDest.spawnPadrao, true);
        };
        grid.appendChild(btn);
      }
    }
    abrirModal('modal-teleporte');
    return;
  }

  // Marco inativo (cristal cinza)
  if (id === 'C1' && save.quests.q_tp_c1 === 'bloqueada') {
    abrirDialogo('⬜ Cristal da Praça (Inativo)', 'C1 · Marco Regional',
      'O cristal cinza permanece silencioso. Descubra primeiro o marco de E8 (Floresta Sombria) ou D9 (Floresta de Cogumelos) para despertar sua missão com a zeladora.',
      [{ rotulo: 'Entendi', prim: true, aoClicar: () => fecharModal('modal-dialogo') }]
    );
    return;
  }

  // Missões de ativação direta no pedestal (E8, D9, PC7) vs multi-etapa (C1, CC7)
  const acaoDireta = {
    E8: { pista: 'tp_e8_raizes_limpas', btn: 'Limpar raízes e ativar cristal', qId: 'q_tp_e8' },
    D9: { pista: 'tp_d9_sequencia_ok', btn: 'Reproduzir sequência de luz', qId: 'q_tp_d9' },
    PC7: { pista: 'tp_pc7_marcas_alinhadas', btn: 'Alinhar marcas da maré', qId: 'q_tp_pc7' },
  }[id];

  if (acaoDireta) {
    const q = QUESTS_POR_ID[acaoDireta.qId];
    abrirDialogo(`⬜ ${def.nome} (Inativo)`, `Missão de Teleporte · ${q.titulo}`, q.resumo, [
      { rotulo: 'Depois', aoClicar: () => fecharModal('modal-dialogo') },
      {
        rotulo: acaoDireta.btn,
        prim: true,
        aoClicar: () => {
          const r1 = aceitarQuest(save, acaoDireta.qId);
          const r2 = registrarPista(save, acaoDireta.pista);
          fecharModal('modal-dialogo');
          notificarQuestsConcluidas([...r1.concluidas, ...r2.concluidas]);
          mostrarToast(`🔷 Marco ${id} ativado! O cristal agora brilha em azul.`, 4200);
        },
      },
    ]);
    return;
  }

  // C1 ou CC7: aceita missão e mostra progresso dos pontos da área
  const q = QUESTS_POR_ID[def.questId];
  const r = aceitarQuest(save, def.questId);
  notificarQuestsConcluidas(r.concluidas);
  const prog = progressoQuest(save, def.questId);
  abrirDialogo(`⬜ ${def.nome} (Inativo)`, `Missão · ${q.titulo} (${prog.feitos}/${prog.total})`,
    q.resumo,
    [{ rotulo: 'OK', prim: true, aoClicar: () => fecharModal('modal-dialogo') }]
  );
}

// ---- Sistema de Encontro / Batalha (Selvagens e 4 Bosses) ----
let batalhaAtiva = null;

function iniciarBatalha(tipo, entidade, { autoFormar = false } = {}) {
  if (batalhaAtiva) return;
  const ehBoss = tipo === 'boss';
  const defBoss = ehBoss ? definicaoBoss(entidade.id) : null;
  if (ehBoss && !defBoss) return;
  const regAtualId = defBoss?.regiaoId || regiaoDoMapa(entidade.mapa || mapaAtual?.id);
  const regAtualNum = Math.max(1, Number(String(regAtualId || 'r1').replace(/^r/, '')) || 1);
  const ehR2 = regAtualId === 'r2';
  const ehR3Mais = regAtualNum >= 3;
  const idle = garantirEstadoIdle(save);
  const st = calcularStatusDetalhado(save);
  const maxJog = st.hpMax;
  const hpJog = st.hpAtual;
  const nomeIni = ehBoss ? defBoss.nome : `${entidade.especie} (Nv. ${entidade.nivel})`;
  batalhaAtiva = { tipo, entidade, hpJog, maxJog, atkJog: st.atk, defJog: st.def, nivelJog: st.nivel, hpIni: 1, maxIni: 1, nomeIni, regiao: regAtualNum };
  // Equipe (até 4) contra o inimigo e até 2 reforços na fila; a arena ocupa a tela inteira
  const raizDe = (p) => String(p || '').replace(/^(\.\.\/)+/, '');
  const artes = {}; let inimigos; let inimigosDrop;
  if (ehBoss) {
    const nv = (ehR2 || ehR3Mais) ? (defBoss.nivel || 45) : Math.max(6, Math.round((defBoss.hp - 58) / 13));
    const kitChefe = CHEFE_POR_NOME[defBoss.nome] || null;
    const optsChefe = {
      chefe: true,
      nome: defBoss.nome,
      ...(kitChefe?.bonus ? { bonus: { ...kitChefe.bonus } } : (defBoss.bonus ? { bonus: { ...defBoss.bonus } } : {})),
    };
    const elemChefe = kitChefe?.elemento || defBoss.elemento;
    artes[defBoss.nome] = raizDe(entidade.sprite);
    if (ehR3Mais) {
      inimigos = [
        [defBoss.nome, nv, elemChefe, optsChefe],
        ...(Array.isArray(defBoss.reforcos) ? defBoss.reforcos : []),
      ];
    } else if (ehR2) {
      const reforcos = defBoss.reforcos.map((especie, indice) => resolverEncontroCatalogo(
        { especie, nivel: nv - 5 + indice * 2, formaCadastrada: 2 },
        { regiao: 2 },
      ));
      inimigos = [
        [defBoss.nome, nv, elemChefe, optsChefe],
        ...reforcos.map(({ especie, nivel, elemento, forma, arteForma }) => [especie, nivel, elemento, { forma, arte: arteForma }]),
      ];
    } else {
      inimigos = [[defBoss.nome, nv, elemChefe, optsChefe], ...reforcosDoChefe(defBoss.id, nv).map((r) => [r.especie, r.nivel, r.elemento, { forma: r.forma, arte: r.arteForma }])];
    }
    inimigosDrop = inimigos;
  } else {
    artes[entidade.especie] = raizDe(entidade.sprite);
    const listaArea = monstrosDoMapa(entidade.mapa);
    if (!ehR2 && !ehR3Mais) resolverEncontrosMapa(listaArea, 1);
    const outros = listaArea.filter((m) => m.id !== entidade.id && !monstrosDerrotadosSessao.has(m.id)).slice(0, 2);
    outros.forEach((m) => { artes[m.especie] = raizDe(m.sprite); });
    inimigos = [entidade, ...outros].map((m) => [m.especie, m.nivel, m.elemento, { forma: m.forma, arte: m.arteForma }]);
    inimigosDrop = [entidade, ...outros].map((m) => ({ especie: m.especie, elemento: m.elementoDrop || m.elemento }));
  }
  // Ligação da formação automática (regra #208) à Campanha principal: só altera quando o jogador acionar ou ativar a opção
  if (autoFormar || idle.autoFormarCampanha) {
    autoFormarParaFase(save, inimigos, { aplicar: true });
  }
  // formação da aba Equipes: cada Onírico na sua vaga, com o próprio nível e a arte do seu tier
  const aliados = membrosFormacao(idle).map(({ m, vaga }) => ({ uid: m.uid, especie: m.especie, nivel: m.nivel || 1, bonus: bonusDoMembro(m), vaga, arte: arteDoIndividuo(m) }));
  const arenaUrl = (ehR2 || ehR3Mais)
    ? (MAPAS[entidade.mapa || mapaAtual.id]?.arenaBatalha || defBoss?.arena || `assets/confusion/interface/estrategia/reinos/${String(regAtualNum).padStart(2, '0')}/arena-chefe.webp`)
    : `assets/confusion/interface/estrategia/${ehBoss ? 'reinos/01/arena-chefe' : 'madeira-02'}.webp`;
  batalhaAtiva.batalhaId = `man_${tipo}_${entidade.id}_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
  batalhaAtiva.inimigosDrop = inimigosDrop;
  telaBatalha.abrir({
    titulo: ehBoss ? `Chefe · ${defBoss.nome}` : 'Encontro selvagem',
    sub: ehBoss ? (ehR3Mais ? `Região ${regAtualNum}` : ehR2 ? 'Região 2 · Altos do Âmbar' : 'Campanha') : entidade.especie,
    arena: arenaUrl,
    aliados, inimigos, artes, ritmo: 420, regiao: regAtualNum, save,
    fracaoHpInicial: hpJog / maxJog,
    onFim: (venceu, frac, _mini, resumo) => {
      if (batalhaAtiva) batalhaAtiva.hpJog = Math.round(batalhaAtiva.maxJog * frac);
      encerrarBatalha(venceu, resumo?.motivoFim === 'fuga', resumo);
    },
  });
}
if (typeof window !== 'undefined') {
  window.autoFormarCampanhaPrincipal = (inimigosOuFase) => autoFormarParaFase(save, inimigosOuFase, { aplicar: true });
}

function renderizarBatalha() {
  if (!batalhaAtiva) return;
  const b = batalhaAtiva;
  document.getElementById('bat-hp-jog').style.width = `${Math.max(0, (b.hpJog / b.maxJog) * 100)}%`;
  document.getElementById('bat-hp-jog-txt').textContent = `${b.hpJog} / ${b.maxJog}`;
  document.getElementById('bat-hp-ini').style.width = `${Math.max(0, (b.hpIni / b.maxIni) * 100)}%`;
  document.getElementById('bat-hp-ini-txt').textContent = `${b.hpIni} / ${b.maxIni}`;

  const acoes = document.getElementById('bat-acoes');
  acoes.innerHTML = '';
  const atk = b.atkJog || 22;
  const golpes = [
    { nome: 'Mordida Umbral', dano: [Math.round(atk * 1.15), Math.round(atk * 1.45)] },
    { nome: 'Chama Violeta', dano: [Math.round(atk * 1.4), Math.round(atk * 1.85)] },
    { nome: 'Véu Noturno (Cura)', cura: Math.round(b.maxJog * 0.3) },
  ];
  for (const g of golpes) {
    const btn = document.createElement('button');
    btn.className = 'btn-pri';
    btn.textContent = g.nome;
    btn.onclick = () => executarTurno(g);
    acoes.appendChild(btn);
  }
  if (b.tipo === 'wild' && false) { // captura retirada: novos Oníricos vêm do Banner
    const cap = document.createElement('button');
    cap.className = 'btn-sec';
    cap.textContent = 'Capturar';
    cap.onclick = () => {
      document.getElementById('bat-log').textContent = `${b.entidade.especie} capturado com sucesso! (+35g)`;
      save.recompensas.gold += 35;
      encerrarBatalha(true);
    };
    acoes.appendChild(cap);
  } else {
    const fugir = document.createElement('button');
    fugir.className = 'btn-sec';
    fugir.textContent = 'Recuar';
    fugir.onclick = () => encerrarBatalha(false, true);
    acoes.appendChild(fugir);
  }
}

function executarTurno(golpe) {
  if (!batalhaAtiva) return;
  const b = batalhaAtiva;
  const log = []; const hpIniAntes = b.hpIni, hpJogAntes = b.hpJog;
  if (golpe.cura) {
    b.hpJog = Math.min(b.maxJog, b.hpJog + golpe.cura);
    log.push(`Noctarn usou ${golpe.nome} e recuperou ${golpe.cura} de HP.`);
  } else {
    const dano = golpe.dano[0] + Math.floor(Math.random() * (golpe.dano[1] - golpe.dano[0] + 1));
    b.hpIni = Math.max(0, b.hpIni - dano);
    log.push(`Noctarn usou ${golpe.nome} e causou ${dano} de dano!`);
  }

  if (b.hpIni <= 0) {
    golpeCampanha({ jog: document.getElementById('bat-img-jog'), ini: document.getElementById('bat-img-ini'), danoIni: hpIniAntes - b.hpIni });
    setTimeout(() => encerrarBatalha(true), 700);
    return;
  }

  const baseContra = b.tipo === 'boss' ? 24 : 14;
  const reducao = Math.floor((b.defJog || 10) * 0.35);
  const contra = Math.max(4, baseContra - reducao);
  b.hpJog = Math.max(1, b.hpJog - contra);
  log.push(`${b.nomeIni} contra-atacou (${contra} de dano).`);
  document.getElementById('bat-log').textContent = log.join(' ');
  golpeCampanha({ jog: document.getElementById('bat-img-jog'), ini: document.getElementById('bat-img-ini'), danoIni: hpIniAntes - b.hpIni, danoJog: Math.max(0, hpJogAntes + (golpe.cura || 0) - b.hpJog), cura: golpe.cura ? b.hpJog - hpJogAntes + contra : 0, habilidade: golpe.nome.includes('Chama') });
  renderizarBatalha();
}

function encerrarBatalha(vitoria, fugiu = false, resumo = null) {
  if (!batalhaAtiva) return;
  const b = batalhaAtiva;
  const idle = garantirEstadoIdle(save);
  idle.jogador.hp = Math.max(1, Math.min(b.maxJog, b.hpJog));
  batalhaAtiva = null;
  fecharModal('modal-batalha');
  if (telaBatalha.aberta()) telaBatalha.encerrarSilencioso();

  if (fugiu) {
    bloqueioEncontroAte = performance.now() + 2500;
    atualizarHudEstado(); salvarEstado();
    return;
  }
  const ehBoss = b.tipo === 'boss';
  const defBoss = ehBoss ? definicaoBoss(b.entidade.id) : null;
  const nvIni = (ehBoss ? defBoss?.nivel : b.entidade?.nivel) || 1;
  const xpForm = Math.round((40 + 12 * nvIni) * (ehBoss ? 2 : 1) * (vitoria ? 1 : 0.3));
  for (const { m } of membrosFormacao(idle)) aplicarXp(m, xpForm);
  const xpPasse = ganharXpPasse(idle, vitoria ? (ehBoss ? 'batalhaChefe' : 'batalha') : 'derrota').ganho;

  if (vitoria) {
    avancarDiaria(idle, 'batalhas', 1);
    for (let k = 0; k < 3; k++) window.regiaoHW?.aoAbater?.(); // doces durante o evento (abates de PvE)
    if (Math.random() < 0.03) { darPocao(save, b.tipo === 'boss' ? 'pocao_xp_m' : 'pocao_xp_p'); mostrarToast('🧪 Poção de XP encontrada!', 2200); }
    if (b.tipo === 'boss') {
      if (defBoss?.regiaoId && defBoss.regiaoId !== 'r1' && defBoss.regiaoId !== 'r2') {
        const regRes = registrarVitoriaChefeRegiao(save, defBoss.regiaoId);
        idle.codex.bosses[b.entidade.id] = true;
        avancarDiaria(idle, 'bosses', 1);
        registrarLogIdle(idle, `🏆 Chefe derrotado: ${b.nomeIni}!`, 'farm');
        construirEntidadesDoMapa(mapaAtual);
        const bonusTxt = regRes.primeiraVez && regRes.recompensaPaga
          ? ` (+${regRes.recompensaPaga.gold}g, +${regRes.recompensaPaga.diamantes}💎, +${regRes.recompensaPaga.xp} XP · 1ª vitória)`
          : '';
        const proxTxt = regRes.proximaDesbloqueada ? ` Região ${regRes.proximaDesbloqueada.slice(1)} desbloqueada no Seletor!` : '';
        mostrarToast(`👑 Vitória contra ${b.nomeIni}!${bonusTxt}${proxTxt}`, 5500);
      } else if (defBoss?.regiaoId === 'r2') {
        const regRes = registrarVitoriaChefeDosAltos(save, b.entidade.id);
        idle.codex.bosses[b.entidade.id] = true;
        avancarDiaria(idle, 'bosses', 1);
        registrarLogIdle(idle, `🏆 Chefe derrotado: ${b.nomeIni}!`, 'farm');
        construirEntidadesDoMapa(mapaAtual);
        const bonusTxt = regRes.primeiraVez && regRes.recompensaPaga
          ? ` (+${regRes.recompensaPaga.gold}g, +${regRes.recompensaPaga.diamantes}💎, +${regRes.recompensaPaga.xp} XP · 1ª vitória)`
          : '';
        const proxTxt = regRes.proximaDesbloqueada ? ` Região ${regRes.proximaDesbloqueada.slice(1)} desbloqueada no Seletor!` : '';
        mostrarToast(`👑 Vitória contra ${b.nomeIni}!${bonusTxt}${proxTxt}`, 5500);
      } else {
        const res = registrarVitoriaBoss(save, b.entidade.id);
        idle.codex.bosses[b.entidade.id] = true;
        avancarDiaria(idle, 'bosses', 1);
        registrarLogIdle(idle, `🏆 Chefe derrotado: ${b.nomeIni}!`, 'farm');
        construirEntidadesDoMapa(mapaAtual);
        notificarQuestsConcluidas(res.concluidas);
        if (res.tremLiberadoAgora) {
          registrarVitoriaChefeRegiao(save, 'r1');
          mostrarToast('🚂 Espírito da Floresta e Rei Fungo derrotados! Trem em C3 e Portal da Região 2 liberados!', 5500);
        } else {
          const ret = BOSSES_REGIAO1[b.entidade.id].mapaRetorno;
          mostrarToast(`Vitória contra ${b.nomeIni}! Retorne a pé para ${ret}.`, 4500);
        }
      }
    } else {
      const nvAntes = calcularStatusDetalhado(save).nivel;
      monstrosDerrotadosSessao.add(b.entidade.id);
      const ehR2 = regiaoDoMapa(b.entidade.mapa || mapaAtual?.id) === 'r2';
      const ouroGanho = ehR2 ? 60 : 25;
      const xpGanho = ehR2 ? 55 : 20;
      save.recompensas.gold += ouroGanho;
      idle.jogador.xp += xpGanho;
      save.recompensas.xp = idle.jogador.xp;
      const stDepois = calcularStatusDetalhado(save);
      construirEntidadesDoMapa(mapaAtual);
      if (ehR2) {
        const ab = registrarAbateRegiao2(save);
        if (ab.concluidaAgora) {
          mostrarToast(`🐝 Missão da Região 2 concluída: ${ab.missao.titulo}! (+${ab.recompensa.gold}g, +${ab.recompensa.diamantes}💎)`, 4600);
        }
      }
      if (stDepois.nivel > nvAntes) {
        mostrarToast(`🌟 Vitória sobre ${b.entidade.especie}! Domador Nv.${stDepois.nivel} (+3 pts)!`, 3600);
      } else {
        mostrarToast(`Vitória sobre ${b.entidade.especie}! (+${ouroGanho}g, +${xpGanho} XP)`, 3000);
      }
    }
    const dropFrag = aplicarDropsBatalhaManual(save, { batalhaId: b.batalhaId, inimigos: b.inimigosDrop || [], vitoria: true });
    const extrasRes = [];
    if (dropFrag.totalDropado > 0) {
      const detalhe = Object.entries(dropFrag.porElemento).map(([el, q]) => `+${q} ${el}`).join(', ');
      registrarLogIdle(idle, `🔮 Fragmento de Sonho (${detalhe})`, 'farm');
      mostrarToast(`🔮 Fragmento de Sonho: ${detalhe}!`, 2600);
      extrasRes.push(`🔮 Fragmento de Sonho (${detalhe})`);
    }
    atualizarHudEstado();
    salvarEstado();
    if (!autoRotaQuestId) {
      mostrarResultadoBatalha({
        titulo: ehBoss ? `🏆 Chefe derrotado: ${b.nomeIni}` : `🏆 Vitória sobre ${b.entidade.especie}`,
        subtitulo: mapaAtual ? `${mapaAtual.id} · ${mapaAtual.nome}` : 'Campanha',
        venceu: true,
        save,
        estatisticas: resumo?.estatisticas, estatisticasInimigos: resumo?.estatisticasInimigos,
        xpPorOnirico: xpForm,
        premios: { ouro: ehBoss ? 0 : (regiaoDoMapa(b.entidade.mapa || mapaAtual?.id) === 'r2' ? 60 : 25), extras: extrasRes, xpPasse },
        podeRepetir: false,
        rotuloVoltar: 'Continuar',
      });
    } else {
      setTimeout(() => { if (autoRotaQuestId && !batalhaBloqueando() && !dialogoAberto()) planejarPassoAutoRota(); }, 450);
    }
  } else {
    // Afasta levemente da entidade ao recuar para não disparar encontro imediato
    bloqueioEncontroAte = performance.now() + 2500;
    atualizarHudEstado();
    salvarEstado();
    mostrarResultadoBatalha({
      titulo: `💀 Derrota contra ${b.nomeIni}`,
      subtitulo: mapaAtual ? `${mapaAtual.id} · ${mapaAtual.nome}` : 'Campanha',
      venceu: false,
      save,
      estatisticas: resumo?.estatisticas, estatisticasInimigos: resumo?.estatisticasInimigos,
      xpPorOnirico: xpForm,
      premios: { xpPasse },
      podeRepetir: true,
      onRepetir: () => iniciarBatalha(b.tipo, b.entidade),
      rotuloVoltar: 'Recuar',
    });
  }
}

document.getElementById('btn-fugir-x')?.addEventListener('click', () => encerrarBatalha(false, true));

// ---- Navegação entre as 48 áreas ----
let mapaAtual = null;
let sdfAtivo = null;
let saidasAtuais = [];
let elementosSetas = [];
let emTransicao = false;
let bloqueioSaidaAte = 0;
let bloqueioEncontroAte = 0;
let saidaAvisoAtual = null;
let primeiroQuadro = true;
let alvoInteracao = null;

const estado = { x: 0, z: 0 };

function prepararSaidas(mapa) {
  containerSetas.innerHTML = '';
  elementosSetas = [];
  saidasAtuais = mapa.saidas.map((sa) => {
    const [x0p, y0p, x1p, y1p] = sa.rect;
    const a = P(x0p, y0p);
    const b = P(x1p, y1p);
    const centro = P((x0p + x1p) / 2, (y0p + y1p) / 2);
    const item = {
      ...sa,
      centro,
      x0: Math.min(a.x, b.x),
      x1: Math.max(a.x, b.x),
      z0: Math.min(a.z, b.z),
      z1: Math.max(a.z, b.z),
    };
    const el = document.createElement('div');
    const cor = sa.tipo === 'trem' || sa.tipo === 'trem_volta' ? '#fb923c' : sa.tipo === 'portal_r2' ? '#f59e0b' : sa.tipo === 'arco' ? '#4ade80' : '#facc15';
    el.className = 'seta-ind';
    el.innerHTML = `<div class="tri" style="color:${cor}">&#9650;</div><div class="lbl">${sa.rotulo}</div>`;
    containerSetas.appendChild(el);
    elementosSetas.push(el);
    return item;
  });
}

async function entrarNoMapa(id, chegadaPx = null, comFade = true) {
  if (!CAMPANHA_PRINCIPAL_ATIVA) return;
  const destino = MAPAS[id] || MAPAS[MAPA_INICIAL];
  if (!destino || emTransicao) return;
  if (destino.regiao === 'r2' && !regiaoDesbloqueada(save, 'r2')) {
    seletorMapa.value = mapaAtual?.id || MAPA_INICIAL;
    mostrarToast('🔒 Derrote Espírito da Floresta e Rei Fungo para viajar para Altos do Âmbar.', 4200);
    return;
  }
  emTransicao = true;
  saidaAvisoAtual = null;

  if (comFade) {
    cortina.classList.add('ativo');
    await new Promise((r) => setTimeout(r, 150));
  }

  mapaAtual = destino;
  garantirEstadoRegioes(save).atual = regiaoDoMapa(destino.id);
  registrarCodexArea(garantirEstadoIdle(save), destino.id);

  // Descoberta automática de marco regional (C1, E8, D9, PC7, CC7)
  if (destino.marco && destino.marco.id !== 'REINO') {
    const desc = descobrirMarco(save, destino.marco.id);
    if (desc.descobertoAgora) {
      const extraC1 = desc.questsLiberadas.includes('q_tp_c1') ? ' Missão do marco de C1 liberada!' : '';
      mostrarToast(`📍 Marco descoberto em ${destino.id}! Conclua a missão local para ativá-lo.${extraC1}`, 4600);
    }
  }

  matPiso.map = texturaAtualDoMapa(destino);
  matPiso.needsUpdate = true;

  const sdfPromise = carregarSdfMapa(destino);
  const saidasViz = [...destino.saidas];
  const destinoIdPref = destino.id;
  agendarOcioso(() => {
    if (mapaAtual?.id !== destinoIdPref || mapaCobertoNaAbertura()) return;
    for (const sa of saidasViz) {
      if (sa.destino && MAPAS[sa.destino]) {
        carregarTextura(MAPAS[sa.destino].arte);
        carregarSdfMapa(MAPAS[sa.destino]);
      }
    }
  }, 1500);
  sdfAtivo = await sdfPromise;

  const ponto = chegadaPx || destino.spawnPadrao;
  const w = P(ponto[0], ponto[1]);
  estado.x = w.x;
  estado.z = w.z;
  primeiroQuadro = true;

  prepararSaidas(destino);
  construirEntidadesDoMapa(destino);
  hudTitulo.textContent = `${destino.id} · ${destino.nome}`;
  seletorMapa.value = destino.id;
  atualizarHudEstado();
  salvarEstado();

  // no endereço público (/jogar) a barra fica limpa; no caminho antigo continua registrando ?mapa=
  if (!location.pathname.startsWith('/jogar')) { const url = new URL(location.href); url.searchParams.set('mapa', destino.id); history.replaceState(null, '', url.toString()); }

  bloqueioSaidaAte = performance.now() + 500;
  bloqueioEncontroAte = performance.now() + 900;

  if (comFade) {
    await new Promise((r) => requestAnimationFrame(r));
    cortina.classList.remove('ativo');
  }
  emTransicao = false;
  if (autoRotaQuestId) {
    planejarPassoAutoRota();
  }
}

seletorMapa.addEventListener('change', () => {
  pararNavegacao(true);
  entrarNoMapa(seletorMapa.value, null, true);
  seletorMapa.blur();
});

// ---- Navegação por Clique no Mapa + Auto-Rota Automática de Missões (48 áreas) ----
let waypointsAtuais = []; // [{ x, z }]
let autoInteragirAoChegar = false;
let autoRotaQuestId = null;
let objetivoAutoRotaAtual = null;
let timerAutoDialogo = null;

function pararNavegacao(cancelarAutoRota = true) {
  waypointsAtuais = [];
  autoInteragirAoChegar = false;
  objetivoAutoRotaAtual = null;
  marcadorDestino.visible = false;
  clearTimeout(timerAutoDialogo);
  timerAutoDialogo = null;
  if (cancelarAutoRota && autoRotaQuestId) {
    autoRotaQuestId = null;
    atualizarHudEstado();
  }
}

function agendarFecharDialogoAuto(ms = 1350) {
  clearTimeout(timerAutoDialogo);
  timerAutoDialogo = setTimeout(() => {
    if (!autoRotaQuestId) return;
    if (document.getElementById('modal-dialogo')?.classList.contains('aberto')) {
      fecharModal('modal-dialogo');
    } else if (!batalhaBloqueando()) {
      planejarPassoAutoRota();
    }
  }, ms);
}

function resolverAlvoDaPista(pistaId) {
  const p = PISTAS_MUNDO.find((x) => x.id === pistaId);
  if (p) return { tipo: 'pista', id: p.id, dados: p, mapa: p.mapa, pos: p.pos, rotulo: p.rotulo, interagir: true };

  const npc = NPCS_REGIAO1.find((n) => n.pistaAoFalar === pistaId);
  if (npc) return { tipo: 'npc', id: npc.id, dados: npc, mapa: npc.mapa, pos: npc.pos, rotulo: npc.nome, interagir: true };

  if (pistaId.startsWith('boss_') && pistaId.endsWith('_derrotado')) {
    const bossId = pistaId.slice(5, -10);
    const b = ENTIDADES_BOSS.find((x) => x.id === bossId);
    if (b) return { tipo: 'boss', id: b.id, dados: b, mapa: b.mapa, pos: b.pos, rotulo: b.nome, interagir: true };
  }

  const marcoPorPista = {
    tp_e8_raizes_limpas: 'E8',
    tp_d9_sequencia_ok: 'D9',
    tp_pc7_marcas_alinhadas: 'PC7',
  };
  if (marcoPorPista[pistaId]) {
    const mid = marcoPorPista[pistaId];
    const m = MAPAS[mid];
    return { tipo: 'marco', id: mid, pistaMarco: pistaId, dados: m.marco, mapa: mid, pos: m.marco.interacao, rotulo: `Marco ${mid}`, interagir: true };
  }

  if (pistaId === 'trem_desembarque_reino') {
    const sa = MAPAS.C3.saidas.find((s) => s.tipo === 'trem');
    const cx = Math.round((sa.rect[0] + sa.rect[2]) / 2);
    const cy = Math.round((sa.rect[1] + sa.rect[3]) / 2);
    return { tipo: 'trem', id: 'TREM', mapa: 'C3', pos: [cx, cy], rotulo: 'Trem para o Reino (C3)', interagir: false };
  }
  return null;
}

function proximoObjetivoQuest(questId) {
  const q = QUESTS_POR_ID[questId];
  if (!q) return null;
  for (const p of q.pistas) {
    if (!save.pistas[p]) {
      const alvo = resolverAlvoDaPista(p);
      if (alvo) return alvo;
    }
  }
  return null;
}

function escolherProximaQuestAutoRota() {
  // Prioriza missões ativas; depois disponíveis (aceitando automaticamente para continuar a jornada)
  const prox = QUESTS_DEFINICOES.find((q) => save.quests[q.id] === 'ativa' && proximoObjetivoQuest(q.id))
    || QUESTS_DEFINICOES.find((q) => save.quests[q.id] === 'disponivel' && proximoObjetivoQuest(q.id));
  if (!prox) return null;
  if (save.quests[prox.id] === 'disponivel') {
    const r = aceitarQuest(save, prox.id);
    if (r.concluidas.length) notificarQuestsConcluidas(r.concluidas);
    if (save.quests[prox.id] === 'concluida') return escolherProximaQuestAutoRota();
  }
  return prox.id;
}

function executarObjetivoAutoRota(obj) {
  if (!obj || emTransicao) return;
  const menuAberto = algumModalAberto();
  const idle = garantirEstadoIdle(save);

  if (obj.tipo === 'pista') {
    const p = obj.dados;
    const res = registrarPista(save, p.id);
    notificarQuestsConcluidas(res.concluidas);
    construirEntidadesDoMapa(mapaAtual);
    registrarLogIdle(idle, `✦ Pista coletada: ${p.rotulo} (${mapaAtual.id})`, 'farm');
    atualizarHudEstado();
    salvarEstado();
    if (menuAberto) {
      mostrarToast(`✦ Auto-Rota coletou: ${p.rotulo}`, 2200);
      setTimeout(() => { if (autoRotaQuestId && !batalhaBloqueando()) planejarPassoAutoRota(); }, 350);
    } else {
      abrirDialogo(`✦ ${p.rotulo}`, `Coletado automaticamente (${mapaAtual.id})`, p.texto, [
        { rotulo: 'Continuar', prim: true, aoClicar: () => fecharModal('modal-dialogo') },
      ]);
      agendarFecharDialogoAuto(1250);
    }
    return;
  }
  if (obj.tipo === 'npc') {
    const npc = obj.dados;
    const concluidas = [];
    if (npc.quest && save.quests[npc.quest] !== 'concluida') {
      concluidas.push(...aceitarQuest(save, npc.quest).concluidas);
    }
    if (npc.pistaAoFalar) {
      concluidas.push(...registrarPista(save, npc.pistaAoFalar).concluidas);
    }
    notificarQuestsConcluidas(concluidas);
    construirEntidadesDoMapa(mapaAtual);
    registrarLogIdle(idle, `💬 Auto-Rota falou com ${npc.nome}`, 'farm');
    atualizarHudEstado();
    salvarEstado();
    if (menuAberto) {
      mostrarToast(`💬 Auto-Rota falou com ${npc.nome}`, 2200);
      setTimeout(() => { if (autoRotaQuestId && !batalhaBloqueando()) planejarPassoAutoRota(); }, 350);
    } else {
      abrirDialogo(npc.nome, 'Conversa automática', npc.dialogo.at(-1), [
        { rotulo: 'Continuar', prim: true, aoClicar: () => fecharModal('modal-dialogo') },
      ], retratoNpc(npc, npc.dialogo.length - 1));
      agendarFecharDialogoAuto(1450);
    }
    return;
  }
  if (obj.tipo === 'marco') {
    const qId = MARCOS_TELEPORTE[obj.id]?.questId;
    const r1 = qId ? aceitarQuest(save, qId) : { concluidas: [] };
    const r2 = registrarPista(save, obj.pistaMarco);
    notificarQuestsConcluidas([...r1.concluidas, ...r2.concluidas]);
    mostrarToast(`🔷 Marco ${obj.id} ativado automaticamente! Cristal agora brilha em azul.`, 3000);
    setTimeout(() => { if (autoRotaQuestId && !batalhaBloqueando()) planejarPassoAutoRota(); }, 450);
    return;
  }
  if (obj.tipo === 'boss') {
    if (!save.bossesDerrotados[obj.id]) {
      iniciarBatalha('boss', obj.dados);
    } else {
      planejarPassoAutoRota();
    }
  }
}

// BFS no grafo das 48 áreas: devolve a próxima saída do mapaAtual rumo a destinoId
function proximaSaidaParaMapa(origemId, destinoId) {
  if (origemId === destinoId) return null;
  const fila = [origemId];
  const veioDe = new Map([[origemId, null]]);
  while (fila.length) {
    const atual = fila.shift();
    const m = MAPAS[atual];
    if (!m) continue;
    for (const sa of m.saidas) {
      if (!sa.destino || !MAPAS[sa.destino]) continue;
      if (sa.tipo === 'trem' && !save.tremLiberado) continue;
      if (!veioDe.has(sa.destino)) {
        veioDe.set(sa.destino, { de: atual, saida: sa });
        if (sa.destino === destinoId) {
          let cur = destinoId;
          while (veioDe.get(cur) && veioDe.get(cur).de !== origemId) {
            cur = veioDe.get(cur).de;
          }
          return veioDe.get(cur)?.saida || null;
        }
        fila.push(sa.destino);
      }
    }
  }
  return null;
}

function celulaCaminhavelMaisProxima(grid, gx0, gy0) {
  const clampX = (v) => Math.max(0, Math.min(GRID_W - 1, v));
  const clampY = (v) => Math.max(0, Math.min(GRID_H - 1, v));
  const sx = clampX(gx0), sy = clampY(gy0);
  if (grid[sy * GRID_W + sx]) return [sx, sy];
  for (let r = 1; r <= 24; r++) {
    for (let dy = -r; dy <= r; dy++) {
      for (let dx = -r; dx <= r; dx++) {
        if (Math.abs(dx) !== r && Math.abs(dy) !== r) continue;
        const nx = sx + dx, ny = sy + dy;
        if (nx >= 0 && nx < GRID_W && ny >= 0 && ny < GRID_H && grid[ny * GRID_W + nx]) {
          return [nx, ny];
        }
      }
    }
  }
  return [sx, sy];
}

// Pathfinding BFS leve na grade 128x71 para contornar pedras, lagoas e pedestais
// Zera na grade as células cobertas por objetos sólidos do mundo, para o caminho contorná-los
function comObstaculosDoMundo(grid) {
  const cs = window.regiaoMundo?.noMapa?.circulosPx?.();
  if (!grid || !cs?.length) return grid;
  const g = grid.slice();
  for (const c of cs) {
    for (let gy = 0; gy < GRID_H; gy++) for (let gx = 0; gx < GRID_W; gx++) {
      if (Math.hypot((gx + 0.5) / GRID_W * IMG_W - c.px, (gy + 0.5) / GRID_H * IMG_H - c.py) < c.r + 6) g[gy * GRID_W + gx] = 0;
    }
  }
  return g;
}

function calcularCaminhoMundo(destX, destZ, opcoes = {}) {
  const grid = comObstaculosDoMundo(opcoes.grid || (mapaAtual ? cacheGrids.get(mapaAtual.id) : null));
  const semCaminho = () => (opcoes.estrito ? null : [{ x: destX, z: destZ }]);
  if (!grid) return semCaminho();

  const w2g = (x, z) => [
    Math.floor((x / LARG + 0.5) * GRID_W),
    Math.floor((z / ALT + 0.5) * GRID_H),
  ];
  const g2w = (gx, gy) => ({
    x: ((gx + 0.5) / GRID_W - 0.5) * LARG,
    z: ((gy + 0.5) / GRID_H - 0.5) * ALT,
  });

  const [sx0, sy0] = w2g(estado.x, estado.z);
  const [tx0, ty0] = w2g(destX, destZ);
  const [sx, sy] = celulaCaminhavelMaisProxima(grid, sx0, sy0);
  const [tx, ty] = celulaCaminhavelMaisProxima(grid, tx0, ty0);

  if (sx === tx && sy === ty) return [{ x: destX, z: destZ }];

  const total = GRID_W * GRID_H;
  const pai = new Int32Array(total).fill(-1);
  const startIdx = sy * GRID_W + sx;
  const goalIdx = ty * GRID_W + tx;
  pai[startIdx] = startIdx;

  const fila = new Int32Array(total);
  let ini = 0, fim = 0;
  fila[fim++] = startIdx;

  const dirs = [
    [1, 0], [-1, 0], [0, 1], [0, -1],
    [1, 1], [1, -1], [-1, 1], [-1, -1],
  ];

  let achou = false;
  while (ini < fim) {
    const cur = fila[ini++];
    if (cur === goalIdx) { achou = true; break; }
    const cx = cur % GRID_W;
    const cy = (cur / GRID_W) | 0;
    for (const [dx, dy] of dirs) {
      const nx = cx + dx, ny = cy + dy;
      if (nx < 0 || nx >= GRID_W || ny < 0 || ny >= GRID_H) continue;
      const nIdx = ny * GRID_W + nx;
      if (pai[nIdx] !== -1 || !grid[nIdx]) continue;
      // Evita cortar quinas na diagonal
      if (dx !== 0 && dy !== 0 && (!grid[cy * GRID_W + nx] || !grid[ny * GRID_W + cx])) continue;
      pai[nIdx] = cur;
      fila[fim++] = nIdx;
    }
  }

  if (!achou) return semCaminho();

  const pts = [];
  let cur = goalIdx;
  while (cur !== startIdx) {
    pts.push(g2w(cur % GRID_W, (cur / GRID_W) | 0));
    cur = pai[cur];
  }
  pts.reverse();
  // Simplifica mantendo 1 ponto a cada 3 células + destino final exato
  const simpl = [];
  for (let i = 0; i < pts.length; i += 3) simpl.push(pts[i]);
  simpl.push(g2w(tx, ty));
  return simpl;
}

function definirDestinoMundo(destX, destZ, interagir = false) {
  waypointsAtuais = calcularCaminhoMundo(destX, destZ);
  autoInteragirAoChegar = interagir;
  const ultimoPt = waypointsAtuais[waypointsAtuais.length - 1] || { x: destX, z: destZ };
  if (autoRotaQuestId) {
    marcadorDestino.visible = false;
  } else {
    marcadorDestino.position.set(ultimoPt.x, camada(ultimoPt.z) - 0.008, ultimoPt.z);
    marcadorDestino.visible = true;
  }
}

function planejarPassoAutoRota() {
  if (!autoRotaQuestId || !mapaAtual) return;
  let obj = proximoObjetivoQuest(autoRotaQuestId);

  // Se a missão atual terminou, avança automaticamente para a próxima missão ativa/disponível!
  if (!obj || save.quests[autoRotaQuestId] === 'concluida') {
    const proxId = escolherProximaQuestAutoRota();
    if (!proxId) {
      pararNavegacao(true);
      mostrarToast('🏆 Todas as missões disponíveis da Região 1 foram concluídas!', 4000);
      return;
    }
    autoRotaQuestId = proxId;
    atualizarHudEstado();
    obj = proximoObjetivoQuest(autoRotaQuestId);
    if (!obj) {
      pararNavegacao(true);
      return;
    }
  }

  objetivoAutoRotaAtual = obj;
  if (obj.mapa === mapaAtual.id) {
    const w = P(obj.pos[0], obj.pos[1]);
    definirDestinoMundo(w.x, w.z, obj.interagir);
    return;
  }
  const saida = proximaSaidaParaMapa(mapaAtual.id, obj.mapa);
  if (!saida) {
    pararNavegacao(true);
    mostrarToast(`🧭 Rota bloqueada até ${obj.mapa}.`, 2800);
    return;
  }
  const cx = (saida.rect[0] + saida.rect[2]) / 2;
  const cy = (saida.rect[1] + saida.rect[3]) / 2;
  const w = P(cx, cy);
  definirDestinoMundo(w.x, w.z, false);
}

function iniciarAutoRota(questId) {
  let id = questId;
  if (!id || !QUESTS_POR_ID[id] || save.quests[id] === 'concluida') {
    id = escolherProximaQuestAutoRota();
  }
  if (!id) {
    mostrarToast('Nenhuma missão pendente para Auto-Rota.', 2400);
    return false;
  }
  if (save.quests[id] === 'disponivel') {
    const r = aceitarQuest(save, id);
    if (r.concluidas.length) notificarQuestsConcluidas(r.concluidas);
  }
  if (garantirEstadoIdle(save).autoCaca.ativo) {
    garantirEstadoIdle(save).autoCaca.ativo = false;
  }
  autoRotaQuestId = id;
  atualizarHudEstado();
  planejarPassoAutoRota();
  return true;
}

// ---- Interação contextual ([E] ou botão flutuante) ----
function encontrarAlvoInteracao() {
  if (!mapaAtual) return null;
  let melhor = null;
  let melhorDist = Infinity;

  // Marco de teleporte do mapa
  if (mapaAtual.marco) {
    const w = P(mapaAtual.marco.interacao[0], mapaAtual.marco.interacao[1]);
    const dist = Math.hypot(estado.x - w.x, estado.z - w.z);
    if (dist < 6.5 && dist < melhorDist) {
      melhorDist = dist;
      const ativo = Boolean(save.teleportes[mapaAtual.marco.id]?.ativo);
      melhor = { tipo: 'marco', dados: mapaAtual.marco, rotulo: ativo ? `🔷 Teleporte (${mapaAtual.marco.id})` : `⬜ Examinar Marco (${mapaAtual.marco.id})` };
    }
  }

  for (const ent of entidadesMapa) {
    if (ent.tipo === 'cristal_visual') continue;
    const dist = Math.hypot(estado.x - ent.x, estado.z - ent.z);
    const lim = ent.raioInteracao || ent.raio;
    if (dist < lim && dist < melhorDist) {
      melhorDist = dist;
      const rotulo = ent.tipo === 'npc' ? `💬 Falar com ${ent.dados.nome.split(',')[0]}`
        : ent.tipo === 'pista' ? `🔍 ${ent.dados.rotulo}`
        : ent.tipo === 'boss' ? `⚔️ Enfrentar ${ent.dados.nome}`
        : `⚡ Enfrentar ${ent.dados.especie}`;
      melhor = { tipo: ent.tipo, dados: ent.dados, rotulo };
    }
  }
  const ciclo = window.regiaoC1?.alvo(estado.x, estado.z); // coleta, canteiro e pista do ciclo de C1
  if (ciclo && ciclo.dist < melhorDist) melhor = ciclo;
  return melhor;
}

function executarInteracao() {
  if (algumModalAberto() || emTransicao) return;
  const alvo = encontrarAlvoInteracao();
  if (!alvo) return;

  if (alvo.tipo === 'marco') {
    interagirComMarco(alvo.dados);
    return;
  }
  if (alvo.tipo === 'ciclo') { alvo.executar(); return; }
  if (alvo.tipo === 'npc') {
    const npc = alvo.dados;
    const concluidas = [];
    if (npc.quest && save.quests[npc.quest] !== 'concluida') {
      concluidas.push(...aceitarQuest(save, npc.quest).concluidas);
    }
    if (npc.pistaAoFalar) {
      concluidas.push(...registrarPista(save, npc.pistaAoFalar).concluidas);
    }
    if (npc.missaoR2) {
      const mRes = concluirMissaoRegiao2(save, npc.missaoR2);
      if (mRes.concluidaAgora) {
        mostrarToast(`🐝 Missão concluída: ${mRes.missao.titulo}! (+${mRes.recompensa.gold}g, +${mRes.recompensa.diamantes}💎)`, 4200);
        atualizarHudEstado();
        salvarEstado();
      }
    }
    notificarQuestsConcluidas(concluidas);
    construirEntidadesDoMapa(mapaAtual);
    const ciclo = window.regiaoC1?.dialogo(npc); // fala que muda conforme a obra e a investigação
    const btnInv09 = window.regiaoMundo?.botaoInvestigacaoNpc?.(npc);
    const botoesNpc = ciclo ? [...ciclo.botoes] : [
      ...(npc.missaoR2 ? [{ rotulo: '🗺️ Seletor de Regiões', aoClicar: () => { fecharModal('modal-dialogo'); window.regiaoRegioes?.abrir?.(); } }] : []),
      { rotulo: 'Fechar', prim: true, aoClicar: () => fecharModal('modal-dialogo') },
    ];
    if (btnInv09) botoesNpc.unshift(btnInv09);
    abrirDialogo(npc.nome, mapaAtual.nome, ciclo ? ciclo.falas : npc.dialogo, botoesNpc, (pagina) => retratoNpc(npc, Math.min(pagina, npc.expressoes.length - 1)));
    return;
  }
  if (alvo.tipo === 'pista') {
    const p = alvo.dados;
    const res = registrarPista(save, p.id);
    notificarQuestsConcluidas(res.concluidas);
    construirEntidadesDoMapa(mapaAtual);
    atualizarHudEstado();
    salvarEstado();
    abrirDialogo(`✦ ${p.rotulo}`, `Pista registrada (${mapaAtual.id})`, p.texto, [
      { rotulo: 'Continuar', prim: true, aoClicar: () => fecharModal('modal-dialogo') },
    ]);
    return;
  }
  if (alvo.tipo === 'wild' || alvo.tipo === 'boss') {
    iniciarBatalha(alvo.tipo, alvo.dados);
  }
}

btnInteragir?.addEventListener('click', executarInteracao);

// ---- Controles: clique no mapa, teclado e joystick ----
const _raycaster = new THREE.Raycaster();
const _planoChao = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
const _pontoClique = new THREE.Vector3();
const _ndc = new THREE.Vector2();

function processarCliqueMapa(clientX, clientY) {
  if (VISAO !== 'jogo' || emTransicao || algumModalAberto() || !sdfAtivo) return;
  const rect = canvas.getBoundingClientRect();
  _ndc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
  _ndc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
  _raycaster.setFromCamera(_ndc, camera);
  if (!_raycaster.ray.intersectPlane(_planoChao, _pontoClique)) return;

  const wx = THREE.MathUtils.clamp(_pontoClique.x, -LARG / 2 + RAIO, LARG / 2 - RAIO);
  const wz = THREE.MathUtils.clamp(_pontoClique.z, -ALT / 2 + RAIO, ALT / 2 - RAIO);

  // Cancelar Auto-Rota anterior ao clicar manualmente no chão
  pararNavegacao(true);

  // Se clicou perto de um NPC, pista, marco, monstro ou boss, vai até ele e interage ao chegar
  let clicouEntidade = false;
  if (mapaAtual?.marco) {
    const mp = P(mapaAtual.marco.pos[0], mapaAtual.marco.pos[1]);
    if (Math.hypot(wx - mp.x, wz - mp.z) < 6.5) {
      const inter = P(mapaAtual.marco.interacao[0], mapaAtual.marco.interacao[1]);
      definirDestinoMundo(inter.x, inter.z, true);
      return;
    }
  }
  for (const ent of entidadesMapa) {
    if (ent.tipo === 'cristal_visual') continue;
    if (Math.hypot(wx - ent.x, wz - ent.z) < 5.0) {
      definirDestinoMundo(ent.x, ent.z, true);
      clicouEntidade = true;
      break;
    }
  }
  if (!clicouEntidade) {
    definirDestinoMundo(wx, wz, false);
  }
}

let arrastandoClique = false;
// Toque no celular: ao soltar decide se foi toque curto (andar/interagir) ou arraste. O arraste usa o ponto inicial como centro de um
// joystick invisível flutuante. Soltar ou cancelar para o movimento manual sem disparar toque para andar.
const GESTO = { limiar: 12, maxMs: 380, raio: 56 };
let gesto = null; // { id, x0, y0, t0, arrasto }
const joyFlut = { x: 0, z: 0 };
function gestoFim() { gesto = null; joyFlut.x = 0; joyFlut.z = 0; joy.x = 0; joy.z = 0; }
canvas.addEventListener('pointerdown', (e) => {
  if (e.button !== 0) return;
  if (e.pointerType === 'touch') {
    if (gesto) return; // só um dedo conduz
    gesto = { id: e.pointerId, x0: e.clientX, y0: e.clientY, t0: performance.now(), arrasto: false };
    try { canvas.setPointerCapture(e.pointerId); } catch {}
    return;
  }
  arrastandoClique = true;
  processarCliqueMapa(e.clientX, e.clientY);
});
canvas.addEventListener('pointermove', (e) => {
  if (gesto && e.pointerId === gesto.id) {
    const dx = e.clientX - gesto.x0, dy = e.clientY - gesto.y0;
    if (!gesto.arrasto && Math.hypot(dx, dy) > GESTO.limiar) { gesto.arrasto = true; pararNavegacao(true); }
    if (gesto.arrasto) { const v = vetorJoystick(dx, dy, GESTO.raio); joy.x = v.x; joy.z = v.z; }
    return;
  }
  if (!arrastandoClique || e.pointerType === 'touch') return;
  if (e.buttons & 1) processarCliqueMapa(e.clientX, e.clientY);
});
const gestoSolto = (e) => {
  if (!gesto || e.pointerId !== gesto.id) return;
  const curto = !gesto.arrasto && e.type === 'pointerup' && performance.now() - gesto.t0 <= GESTO.maxMs;
  const x = e.clientX, y = e.clientY;
  gestoFim();
  if (curto) processarCliqueMapa(x, y);
};
canvas.addEventListener('pointerup', gestoSolto);
canvas.addEventListener('pointercancel', gestoSolto);
canvas.addEventListener('lostpointercapture', (e) => { if (gesto && e.pointerId === gesto.id) gestoFim(); });
window.addEventListener('pointerup', () => { arrastandoClique = false; });

// O portão inicial também trata Escape. Se o aviso está na frente, feche só o aviso.
window.addEventListener('keydown', (e) => {
  if (e.defaultPrevented || e.key !== 'Escape' || pilhaModais.at(-1) !== 'modal-offline' ||
      document.querySelector('#conta-gate.vis, dialog[open], #res-batalha-overlay')) return;
  e.preventDefault();
  e.stopPropagation();
  if (!e.repeat) fecharModal('modal-offline');
}, { capture: true });

const teclas = new Set();
window.addEventListener('keydown', (e) => {
  const modalNoTopo = pilhaModais.at(-1);
  const arenaHunt = modalNoTopo === 'modal-config' &&
    window.regiaoIdleHunts?.emAndamento?.() && telaBatalha.aberta()
    ? document.getElementById('tela-batalha') : null;
  const huntSobreConfig = arenaHunt &&
    Number(arenaHunt.style.zIndex) > Number(document.getElementById('modal-config')?.style.zIndex);
  // Se o jogador reabriu a Hunt pelo indicador, não descarte a Configuração que ficou embaixo.
  if (huntSobreConfig && e.key === 'Escape') return;
  if (!e.defaultPrevented && e.key === 'Tab' && (modalNoTopo === 'modal-config' || modalNoTopo === 'modal-offline' || modalNoTopo === 'modal-idle-hunts')) {
    // O resultado e os diálogos nativos de batalha conservam seu próprio teclado.
    if (document.getElementById('res-batalha-overlay')?.getClientRects().length ||
        ((modalNoTopo !== 'modal-config' || huntSobreConfig) && document.querySelector('dialog[open]'))) return;
    const mod = huntSobreConfig ? arenaHunt : document.getElementById(modalNoTopo);
    const controles = [...mod.querySelectorAll(huntSobreConfig
      ? 'button, a[href], input, select, textarea, summary, [tabindex]' : 'button, input, select, textarea')]
      .filter((controle) => !controle.disabled && controle.tabIndex >= 0 && controle.getClientRects().length);
    const i = controles.indexOf(document.activeElement);
    if (controles.length && (i < 0 || (e.shiftKey ? i === 0 : i === controles.length - 1))) {
      e.preventDefault();
      (e.shiftKey ? controles.at(-1) : controles[0]).focus();
    }
    return;
  }
  const alvo = e.target instanceof Element ? e.target : null;
  const campo = alvo?.closest('input, select, textarea, [contenteditable]');
  const botao = alvo?.closest('button, [role="button"]');
  const ativandoBotao = botao && (e.code === 'Space' || e.code === 'Enter');
  if (e.code !== 'Escape' && (e.defaultPrevented || campo || ativandoBotao || algumModalAberto())) return;
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
  teclas.add(e.code);
  if (e.code === 'KeyE' || e.code === 'Enter') executarInteracao();
  if (e.code === 'Escape') {
    const arenaMini = document.body.classList.contains('cw-mini-arena-aberta');
    // Quando há uma ficha modal na Arena, o próprio navegador trata Escape.
    if (arenaMini && (e.defaultPrevented || alvo?.closest('dialog[open]'))) return;
    const topo = [...pilhaModais].reverse().find((id) => id !== 'modal-batalha')
      ?? [...document.querySelectorAll('.modal-bg.aberto:not(#modal-batalha)')].at(-1)?.id;
    // O mapa fica oculto durante a luta, mas continua sendo a origem do
    // resultado e da repetição automática. Escape não pode fechá-lo por baixo.
    if (topo && !(arenaMini && topo === 'modal-campanha-mini')) fecharModal(topo);
  }
});
window.addEventListener('keyup', (e) => teclas.delete(e.code));
const pressionada = (...codigos) => codigos.some((c) => teclas.has(c));

const joy = { x: 0, z: 0 };
const joyEl = document.getElementById('joy');
const joyKnob = document.getElementById('joy-knob');
let joyDedo = null;
function joyAtualizar(e) {
  const r = joyEl.getBoundingClientRect();
  const dx = e.clientX - (r.left + r.width / 2);
  const dy = e.clientY - (r.top + r.height / 2);
  const v = vetorJoystick(dx, dy, r.width / 2);
  joy.x = v.x;
  joy.z = v.z;
  const d = Math.hypot(dx, dy) || 1;
  const lim = Math.min(d, r.width * 0.3);
  joyKnob.style.transform = `translate(calc(-50% + ${(dx / d) * lim}px), calc(-50% + ${(dy / d) * lim}px))`;
}
function joyFim() {
  joyDedo = null;
  joy.x = 0;
  joy.z = 0;
  joyKnob.style.transform = 'translate(-50%, -50%)';
}
joyEl.addEventListener('pointerdown', (e) => {
  joyDedo = e.pointerId;
  joyEl.setPointerCapture(e.pointerId);
  joyAtualizar(e);
  e.preventDefault();
});
joyEl.addEventListener('pointermove', (e) => { if (e.pointerId === joyDedo) joyAtualizar(e); });
joyEl.addEventListener('pointerup', joyFim);
joyEl.addEventListener('pointercancel', joyFim);

// ---- Saídas, encontros por proximidade e setas direcionais ----
const _v = new THREE.Vector3();

function atualizarSaidasEInteracoes(agora) {
  if (!mapaAtual) return;

  // Botão contextual de interação
  const novoAlvo = algumModalAberto() ? null : encontrarAlvoInteracao();
  if (novoAlvo !== alvoInteracao) {
    alvoInteracao = novoAlvo;
    if (novoAlvo) {
      btnInteragir.textContent = `[E] ${novoAlvo.rotulo}`;
      btnInteragir.style.display = 'block';
    } else {
      btnInteragir.style.display = 'none';
    }
  }

  // Encontros por aproximação com monstros selvagens ou Boss (durante Auto-Rota ou Auto-Caça, não abre modal para selvagens)
  if (!emTransicao && !algumModalAberto() && agora >= bloqueioEncontroAte) {
    const autoCacaAtivo = Boolean(garantirEstadoIdle(save).autoCaca.ativo);
    for (const ent of entidadesMapa) {
      if (ent.tipo !== 'wild' && ent.tipo !== 'boss') continue;
      if ((autoRotaQuestId || autoCacaAtivo) && ent.tipo === 'wild') continue;
      if (Math.hypot(estado.x - ent.x, estado.z - ent.z) < ent.raio) {
        iniciarBatalha(ent.tipo, ent.dados);
        return;
      }
    }
  }

  // Transições de borda e Trem (Auto-Rota continua atravessando áreas mesmo com menus abertos!)
  if (!emTransicao && !batalhaBloqueando() && (!algumModalAberto() || Boolean(autoRotaQuestId)) && agora >= bloqueioSaidaAte) {
    const dentro = saidasAtuais.find((sa) =>
      estado.x >= sa.x0 && estado.x <= sa.x1 && estado.z >= sa.z0 && estado.z <= sa.z1
    ) || null;

    if (dentro) {
      if (dentro.tipo === 'trem') {
        if (saidaAvisoAtual !== dentro) {
          saidaAvisoAtual = dentro;
          const res = embarcarNoTrem(save);
          if (res.ok) {
            pararNavegacao(true);
            notificarQuestsConcluidas(res.concluidas);
            mostrarToast(res.mensagem, 5000);
            entrarNoMapa('REINO', dentro.chegada, true);
          } else {
            pararNavegacao(true);
            mostrarToast(res.mensagem, 4200);
          }
        }
        return;
      }
      if (dentro.tipo === 'portal_r2') {
        if (saidaAvisoAtual !== dentro) {
          saidaAvisoAtual = dentro;
          if (!regiaoDesbloqueada(save, 'r2')) {
            pararNavegacao(true);
            mostrarToast('🔒 Portal da Região 2 bloqueado: derrote Espírito da Floresta e Rei Fungo primeiro.', 4200);
          } else {
            waypointsAtuais = [];
            marcadorDestino.visible = false;
            entrarNoMapa(dentro.destino, dentro.chegada, true);
          }
        }
        return;
      }
      if (dentro.destino && MAPAS[dentro.destino]) {
        waypointsAtuais = [];
        marcadorDestino.visible = false;
        entrarNoMapa(dentro.destino, dentro.chegada, true);
        return;
      }
    } else if (saidaAvisoAtual) {
      saidaAvisoAtual = null;
    }
  }

  // Setas direcionais fora da tela
  const L = window.innerWidth;
  const A = window.innerHeight;
  const mx = 46, mt = 66, mb = 142;

  saidasAtuais.forEach((sa, i) => {
    const el = elementosSetas[i];
    if (!el) return;
    _v.set(sa.centro.x, 0, sa.centro.z).project(camera);
    const sx = (_v.x * 0.5 + 0.5) * L;
    const sy = (-_v.y * 0.5 + 0.5) * A;
    if (sx > mx && sx < L - mx && sy > mt && sy < A - 24) {
      el.style.display = 'none';
      return;
    }
    const cx = L / 2, cy = A / 2;
    const dx = sx - cx, dy = sy - cy;
    const folgaBaixo = Math.max(30, A / 2 - mb);
    const k = Math.min(
      (L / 2 - mx) / Math.max(1e-6, Math.abs(dx)),
      (A / 2 - mt) / Math.max(1e-6, Math.abs(dy)),
      dy > 0 ? folgaBaixo / dy : Infinity
    );
    el.style.left = `${cx + dx * k}px`;
    el.style.top = `${cy + dy * k}px`;
    el.querySelector('.tri').style.transform = `rotate(${Math.atan2(dy, dx) * 180 / Math.PI + 90}deg)`;
    el.style.display = 'block';
  });
}

// ---- Auto-Caça em Tempo Real no Mapa 2D (Idle Principal) ----
let alvoAutoCaca = null;
let proximoGolpeAuto = 0;
let ultimoMinimapa = 0;
let ultimoRenderMs = 0;
const _proj = new THREE.Vector3();

function projetarNaTela(wx, wz) {
  _proj.set(wx, 2.2, wz).project(camera);
  return {
    x: (_proj.x * 0.5 + 0.5) * window.innerWidth,
    y: (-_proj.y * 0.5 + 0.5) * window.innerHeight,
  };
}

function definirAutoCaca(ativo) {
  const idle = garantirEstadoIdle(save);
  idle.autoCaca.ativo = Boolean(ativo);
  if (idle.autoCaca.ativo) {
    pararNavegacao(true);
    alvoAutoCaca = null;
    resetarNavAutoCaca();
    navAutoCaca.bloqueados.clear();
    const temWild = entidadesMapa.some((e) => e.tipo === 'wild');
    if (!temWild) {
      mostrarToast('⚔️ Auto-Caça ligado! Use "Caçar" para ir a uma área com monstros.', 3000);
    } else {
      mostrarToast('⚔️ Auto-Caça ON! Caçando monstros automaticamente no mapa.', 2400);
    }
  } else {
    alvoAutoCaca = null;
    waypointsAtuais = [];
    marcadorDestino.visible = false;
  }
  salvarEstado();
  atualizarHudEstado();
}

document.getElementById('btn-autocaca')?.addEventListener('click', () => {
  const idle = garantirEstadoIdle(save);
  definirAutoCaca(!idle.autoCaca.ativo);
});

// Grade de pathfinding com folga de 1 célula em volta das paredes: o personagem tem raio, então um caminho que raspa
// a quina da máscara trava. Cai para a grade normal se não houver caminho com folga.
const cacheGradesFolga = new Map();
function gradeComFolga(mapaId) {
  if (cacheGradesFolga.has(mapaId)) return cacheGradesFolga.get(mapaId);
  const g = cacheGrids.get(mapaId);
  if (!g) return null;
  const out = new Uint8Array(g.length);
  for (let y = 0; y < GRID_H; y++) {
    for (let x = 0; x < GRID_W; x++) {
      if (!g[y * GRID_W + x]) continue;
      let livre = true;
      for (let dy = -1; dy <= 1 && livre; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          const nx = x + dx, ny = y + dy;
          if (nx < 0 || nx >= GRID_W || ny < 0 || ny >= GRID_H || !g[ny * GRID_W + nx]) { livre = false; break; }
        }
      }
      out[y * GRID_W + x] = livre ? 1 : 0;
    }
  }
  cacheGradesFolga.set(mapaId, out);
  return out;
}

// Caminho até um ponto do mapa: com folga primeiro, grade normal depois; null se o ponto é inalcançável.
function caminhoAutoCaca(destX, destZ) {
  if (!mapaAtual) return null;
  const folga = gradeComFolga(mapaAtual.id);
  const comFolga = folga && calcularCaminhoMundo(destX, destZ, { grid: folga, estrito: true });
  if (comFolga) return comFolga;
  return calcularCaminhoMundo(destX, destZ, { estrito: true });
}

function comprimentoCaminho(pts) {
  let c = 0, ax = estado.x, az = estado.z;
  for (const p of pts) { c += Math.hypot(p.x - ax, p.z - az); ax = p.x; az = p.z; }
  return c;
}

// Estado da navegação do auto-caça: rota atual, detecção de travamento e alvos temporariamente descartados.
const navAutoCaca = { rota: [], ultimaPos: null, ultimoCheck: 0, travado: 0, bloqueados: new Map(), avisouSemAlvo: false };
const BLOQUEIO_ALVO_MS = 15000;

function resetarNavAutoCaca() {
  navAutoCaca.rota = [];
  navAutoCaca.ultimaPos = null;
  navAutoCaca.travado = 0;
}

// Escolhe o alvo pelo menor CAMINHO (não pela distância em linha reta) e ignora os inalcançáveis ou descartados.
function escolherAlvoAutoCaca(agora, idle) {
  let melhor = null;
  let melhorComp = Infinity;
  let melhorRota = null;
  for (const ent of entidadesMapa) {
    if (ent.tipo !== 'wild') continue;
    if (idle.autoCaca.alvosIgnorados.includes(ent.dados.especie)) continue;
    const ate = navAutoCaca.bloqueados.get(ent.dados.id);
    if (ate && ate > agora) continue;
    const rota = caminhoAutoCaca(ent.x, ent.z);
    if (!rota) { navAutoCaca.bloqueados.set(ent.dados.id, agora + BLOQUEIO_ALVO_MS); continue; }
    const comp = comprimentoCaminho(rota);
    if (comp < melhorComp) { melhorComp = comp; melhor = ent; melhorRota = rota; }
  }
  if (melhor) {
    navAutoCaca.rota = melhorRota;
    navAutoCaca.ultimaPos = { x: estado.x, z: estado.z };
    navAutoCaca.ultimoCheck = agora;
    navAutoCaca.travado = 0;
    navAutoCaca.avisouSemAlvo = false;
  }
  return melhor;
}

// Gancho para as habilidades dos Oníricos usadas FORA da batalha por turnos (auto-caça no mapa). Cada item:
// { id, pronta(agora, alvo) => boolean, usar(agora, alvo) => { dano, ... } }. Enquanto a lista estiver vazia, vale o golpe normal.
const habilidadesOniricasForaDaBatalha = [];

let seqAbateAuto = 0;

function golpearAlvoAuto(agora, idle) {
  proximoGolpeAuto = agora + 680;
  const st = calcularStatusDetalhado(save);
  const hab = escolherHabilidadeAuto('Noctarn', alvoAutoCaca.dados.especie, idle.autoCaca.preferirVantagem);
  const crit = Math.random() < 0.22;
  const mundoMod = window.regiaoMundo?.modificadores?.() || { dano: 1, ouro: 1 };
  const dano = Math.max(12, Math.round(st.atk * hab.mult * mundoMod.dano * (crit ? 1.5 : 1) * (0.9 + Math.random() * 0.2)));
  alvoAutoCaca._hp -= dano;

  if (!algumModalAberto()) {
    const pt = projetarNaTela(alvoAutoCaca.x, alvoAutoCaca.z);
    idleUI?.spawnFlutuante(pt.x, pt.y - 18, crit ? `⚡ -${dano}!` : `-${dano}`, crit ? '#fb923c' : '#fde047', crit);
  }

  if (alvoAutoCaca._hp <= 0) {
    if (alvoAutoCaca._abatido) return;
    alvoAutoCaca._abatido = true;
    const morto = alvoAutoCaca.dados;
    const res = resolverAbateAuto(save, { ...morto, derrotaId: `auto:${morto.id}:${++seqAbateAuto}` });
    const ouroExtra = Math.round(res.gold * (mundoMod.ouro - 1));
    if (ouroExtra) { save.recompensas.gold = Math.max(0, save.recompensas.gold + ouroExtra); res.gold += ouroExtra; }
    window.regiaoMundo?.aoAbater?.(morto);
    window.regiaoExp?.aoAbater?.(morto);
    window.regiaoHW?.aoAbater?.();
    if (!algumModalAberto()) {
      const pt = projetarNaTela(alvoAutoCaca.x, alvoAutoCaca.z);
      idleUI?.spawnFlutuante(pt.x, pt.y - 42, `+${res.gold}g  +${res.xp} XP`, '#4ade80', false);
      if (res.capturado) {
        idleUI?.spawnFlutuante(pt.x, pt.y - 64, `✨ Capturou ${morto.especie}!`, '#38bdf8', true);
      }
      if (res.ovoDrop) {
        idleUI?.spawnFlutuante(pt.x, pt.y - 84, `🥚 Ovo de ${morto.especie}!`, '#facc15', true);
      }
    }
    registrarLogIdle(
      idle,
      `⚔️ ${morto.especie} Nv.${morto.nivel} → +${res.gold}g +${res.xp}XP${res.xpOniricos ? ` (Equipe +${res.xpOniricos}XP)` : ''}${res.ovoDrop ? ' · 🥚Ovo' : ''}`,
      'farm'
    );
    if (res.subiuNivel) {
      mostrarToast(`🌟 Domador subiu para o Nível ${res.novoNivel}! (+3 Pontos de Atributo)`, 3400);
    }
    // Remove e agenda respawn automático em 5s para farm contínuo
    monstrosDerrotadosSessao.add(morto.id);
    const idRespawn = morto.id;
    const mapaOrigem = mapaAtual?.id;
    const abatido = alvoAutoCaca;
    alvoAutoCaca = null;
    resetarNavAutoCaca();
    removerEntidade(abatido);
    atualizarHudEstado();
    salvarEstado();
    setTimeout(() => {
      monstrosDerrotadosSessao.delete(idRespawn);
      const jaExiste = entidadesMapa.some((e) => e.tipo === 'wild' && e.dados.id === idRespawn);
      if (mapaAtual?.id === mapaOrigem && !jaExiste) criarMonstroSelvagem(morto);
    }, window.regiaoMundo?.tempoRespawn?.(morto.especie) ?? 5000);
  }
}

function atualizarAutoCaca(agora, dt, vel) {
  const idle = garantirEstadoIdle(save);
  if (!idle.autoCaca.ativo || emTransicao || batalhaBloqueando() || !sdfAtivo) return { andando: false, rot: 0 };

  // Verifica se o alvo atual ainda existe
  if (alvoAutoCaca && !entidadesMapa.includes(alvoAutoCaca)) { alvoAutoCaca = null; resetarNavAutoCaca(); }

  if (!alvoAutoCaca) {
    alvoAutoCaca = escolherAlvoAutoCaca(agora, idle);
    if (!alvoAutoCaca) {
      // Nada alcançável agora: fica parado (animação de parado) em vez de empurrar parede; tenta de novo quando algo nascer
      if (!navAutoCaca.avisouSemAlvo && entidadesMapa.some((e) => e.tipo === 'wild')) {
        navAutoCaca.avisouSemAlvo = true;
        mostrarToast('⚔️ Auto-Caça: os monstros desta área estão fora de alcance. Aguardando…', 2600);
      }
      return { andando: false, rot: 0 };
    }
    if (!alvoAutoCaca._hp) alvoAutoCaca._hp = 50 + alvoAutoCaca.dados.nivel * 12;
  }

  const vx = alvoAutoCaca.x - estado.x;
  const vz = alvoAutoCaca.z - estado.z;
  const dist = Math.hypot(vx, vz);

  if (dist > 5.2) {
    // Detecção de travamento: se quase não saiu do lugar em ~0,35 s, refaz a rota; travado por ~1 s, descarta o alvo
    if (!navAutoCaca.ultimaPos) { navAutoCaca.ultimaPos = { x: estado.x, z: estado.z }; navAutoCaca.ultimoCheck = agora; }
    if (agora - navAutoCaca.ultimoCheck >= 350) {
      const andou = Math.hypot(estado.x - navAutoCaca.ultimaPos.x, estado.z - navAutoCaca.ultimaPos.z);
      navAutoCaca.ultimaPos = { x: estado.x, z: estado.z };
      navAutoCaca.ultimoCheck = agora;
      if (andou < vel * 0.35 * 0.35) {
        navAutoCaca.travado++;
        if (navAutoCaca.travado >= 3) {
          navAutoCaca.bloqueados.set(alvoAutoCaca.dados.id, agora + BLOQUEIO_ALVO_MS);
          alvoAutoCaca = null;
          resetarNavAutoCaca();
          return { andando: false, rot: 0 };
        }
        navAutoCaca.rota = caminhoAutoCaca(alvoAutoCaca.x, alvoAutoCaca.z) || [];
      } else {
        navAutoCaca.travado = 0;
      }
    }
    if (!navAutoCaca.rota.length) navAutoCaca.rota = caminhoAutoCaca(alvoAutoCaca.x, alvoAutoCaca.z) || [];
    if (!navAutoCaca.rota.length) {
      navAutoCaca.bloqueados.set(alvoAutoCaca.dados.id, agora + BLOQUEIO_ALVO_MS);
      alvoAutoCaca = null;
      return { andando: false, rot: 0 };
    }

    // Segue os pontos da rota; o último ponto é o do alvo, mas para ao chegar no alcance de ataque
    while (navAutoCaca.rota.length > 1 && Math.hypot(navAutoCaca.rota[0].x - estado.x, navAutoCaca.rota[0].z - estado.z) < 1.1) {
      navAutoCaca.rota.shift();
    }
    const alvoPt = navAutoCaca.rota[0];
    const wx = alvoPt.x - estado.x;
    const wz = alvoPt.z - estado.z;
    const wd = Math.hypot(wx, wz) || 1;
    const rot = Math.atan2(wx, wz);
    const passo = Math.min(Math.max(0, dist - 4.5), vel * dt);
    const p = resolverMovimentoSDF({ x: estado.x, z: estado.z }, (wx / wd) * passo, (wz / wd) * passo, RAIO, sdfAtivo);
    estado.x = THREE.MathUtils.clamp(p.x, -LARG / 2 + RAIO, LARG / 2 - RAIO);
    estado.z = THREE.MathUtils.clamp(p.z, -ALT / 2 + RAIO, ALT / 2 - RAIO);
    return { andando: true, rot };
  }

  // Em alcance: ataque em tempo real direto no mapa (sem modal!)
  const rot = Math.atan2(vx, vz);
  if (agora >= proximoGolpeAuto) golpearAlvoAuto(agora, idle);
  return { andando: false, rot };
}

// ---- Loop principal ----
let ultimo = performance.now();

function velocidadeAtual() {
  return VELOCIDADE_BASE * multVelocidade(save, montadoId); // montado: ganho da montaria; a pé: base
}

function quadro(agora) {
  requestAnimationFrame(quadro);
  const idle = garantirEstadoIdle(save);
  const minFrameMs = idle.config.economiaEnergia ? 450 : (idle.config.fpsLimite === 30 ? 32 : 0);
  if (minFrameMs && agora - ultimoRenderMs < minFrameMs) return;
  ultimoRenderMs = agora;

  const dt = Math.min(0.08, (agora - ultimo) / 1000);
  ultimo = agora;

  let andando = false;
  let rot = 0;

  // Auto-Caça e Auto-Rota NÃO pausam ao abrir menus (apenas batalha de Chefe pausa movimento)
  if (VISAO === 'jogo' && !emTransicao && !batalhaBloqueando() && sdfAtivo) {
    const modalAberto = algumModalAberto();
    let ix = modalAberto ? 0 : joy.x;
    let iz = modalAberto ? 0 : joy.z;
    if (!modalAberto) {
      if (pressionada('KeyW', 'ArrowUp')) iz += 1;
      if (pressionada('KeyS', 'ArrowDown')) iz -= 1;
      if (pressionada('KeyD', 'ArrowRight')) ix += 1;
      if (pressionada('KeyA', 'ArrowLeft')) ix -= 1;
    }
    const forca = Math.min(1, Math.hypot(ix, iz));

    let dx = 0;
    let dz = 0;
    const vel = velocidadeAtual();
    const podeSeguirWaypoints = waypointsAtuais.length > 0 && (autoRotaQuestId ? !dialogoAberto() : !modalAberto);

    if (forca > 1e-3) {
      if (waypointsAtuais.length || autoRotaQuestId) pararNavegacao(true);
      if (idle.autoCaca.ativo) definirAutoCaca(false);
      dx = ix;
      dz = -iz;
      const n = Math.hypot(dx, dz) || 1;
      andando = true;
      rot = Math.atan2(dx, dz);
      dx = (dx / n) * forca * vel * dt;
      dz = (dz / n) * forca * vel * dt;
    } else if (podeSeguirWaypoints) {
      while (waypointsAtuais.length > 1) {
        const d0 = Math.hypot(waypointsAtuais[0].x - estado.x, waypointsAtuais[0].z - estado.z);
        if (d0 < 1.1) waypointsAtuais.shift();
        else break;
      }
      const alvo = waypointsAtuais[0];
      const vx = alvo.x - estado.x;
      const vz = alvo.z - estado.z;
      const dist = Math.hypot(vx, vz);
      const tolChegada = autoInteragirAoChegar ? 2.4 : 0.75;
      if (dist <= tolChegada) {
        const deveInteragir = autoInteragirAoChegar;
        waypointsAtuais = [];
        autoInteragirAoChegar = false;
        marcadorDestino.visible = false;
        if (deveInteragir) {
          if (autoRotaQuestId && objetivoAutoRotaAtual && objetivoAutoRotaAtual.mapa === mapaAtual?.id) {
            executarObjetivoAutoRota(objetivoAutoRotaAtual);
          } else {
            executarInteracao();
          }
        }
      } else {
        andando = true;
        rot = Math.atan2(vx, vz);
        const passo = Math.min(dist, vel * dt);
        dx = (vx / dist) * passo;
        dz = (vz / dist) * passo;
      }
    } else if (idle.autoCaca.ativo) {
      const ac = atualizarAutoCaca(agora, dt, vel);
      andando = ac.andando;
      rot = ac.rot;
    }

    if (andando && (dx !== 0 || dz !== 0)) {
      const antesX = estado.x;
      const antesZ = estado.z;
      const p = resolverMovimentoSDF({ x: estado.x, z: estado.z }, dx, dz, RAIO, sdfAtivo);
      estado.x = THREE.MathUtils.clamp(p.x, -LARG / 2 + RAIO, LARG / 2 - RAIO);
      estado.z = THREE.MathUtils.clamp(p.z, -ALT / 2 + RAIO, ALT / 2 - RAIO);
      if (!autoRotaQuestId && waypointsAtuais.length && Math.hypot(estado.x - antesX, estado.z - antesZ) < 1e-4) {
        pararNavegacao(false);
      }
    }
  }

  // Modo Economia de Energia: mantém farm e HUD leve sem renderizar WebGL
  if (idle.config.economiaEnergia) {
    if (agora - ultimoMinimapa > 900) {
      ultimoMinimapa = agora;
      idleUI?.atualizarHudIdle();
    }
    return;
  }

  const emp = window.regiaoMundo?.noMapa?.empurrar(estado.x, estado.z, RAIO); // objetos sólidos do mundo
  if (emp) { estado.x = emp.x; estado.z = emp.z; }
  jogador.position.set(estado.x, camada(estado.z), estado.z);
  sombra.position.set(estado.x, camada(estado.z) - 0.005, estado.z);
  const montar = montadoVisivel(save, montadoId);
  if (!mapaCobertoNaAbertura() && apresentacaoMontaria(save)?.clipes && montariaEquipada(save) !== montadoId) prepararMontado();
  azazel.malha.visible = !montar; if (montado) montado.malha.visible = montar;
  if (montar) montado.atualizar(andando, rot, 0); else azazel.atualizar(andando, rot, 0);

  const pulso = Math.sin(agora * 0.004);
  if (marcadorDestino.visible) {
    const s = 1 + Math.sin(agora * 0.009) * 0.14;
    marcadorDestino.scale.set(s, s, 1);
  }
  const gradeAtual = mapaAtual ? gradeComFolga(mapaAtual.id) : null;
  const podeAndarSelvagem = (wx, wz) => {
    if (!gradeAtual) return true;
    const [px, py] = W2P(wx, wz);
    if (px < 24 || px > IMG_W - 24 || py < 24 || py > IMG_H - 24) return false;
    const gx = Math.min(GRID_W - 1, Math.max(0, Math.floor((px / IMG_W) * GRID_W)));
    const gy = Math.min(GRID_H - 1, Math.max(0, Math.floor((py / IMG_H) * GRID_H)));
    return Boolean(gradeAtual[gy * GRID_W + gx]);
  };
  for (const ent of entidadesMapa) {
    if (!ent.mesh) continue;
    ent.mesh.quaternion.copy(camera.quaternion);
    if (ent.tipo === 'wild' && ent.passeio) {
      const mov = atualizarPasseioSelvagem(ent.passeio, ent, dt, { podeIr: podeAndarSelvagem });
      ent.x = mov.x;
      ent.z = mov.z;
      ent.baseY = camada(ent.z) + (ent.altura || 6.4) * 0.45;
      const passoBob = mov.andando ? Math.abs(Math.sin(ent.passeio.tempoAnim * 8)) * 0.24 : pulso * 0.1;
      ent.mesh.position.set(ent.x, ent.baseY + passoBob, ent.z);
      if (ent.folha4Dir && ent.folhaTex) {
        const q = quadroFolha4Dir(ent.folha4Dir, mov.dir, mov.andando, ent.passeio.tempoAnim);
        ent.folhaTex.offset.set(q.offsetX, q.offsetY);
        ent.mesh.scale.x = 1;
      } else {
        ent.mesh.scale.x = mov.dir === 'esquerda' ? -1 : 1;
      }
    } else if (ent.tipo === 'npc') {
      // NPCs permanecem estáticos no ponto fixo, com animação idle (.mp4) ou respiração discreta
      if (!ent.dados.idle) {
        ent.mesh.scale.y = 1 + Math.sin(agora * 0.0025 + ent.x) * 0.012;
      }
      if (ent.dados.flutua) ent.mesh.position.y = ent.baseY + pulso * 0.14;
    } else if (ent.tipo === 'boss' || ent.dados.flutua) {
      ent.mesh.position.y = ent.baseY + pulso * 0.14;
    }
  }

  if (VISAO === 'geral') {
    alvoCamera.x = 0;
    alvoCamera.z = 0;
  } else {
    const seguir = primeiroQuadro ? 1 : 1 - Math.exp(-dt * 14);
    const limX = Math.max(0, LARG / 2 - camera.right);
    const dz = camera.top / SEN;
    const limZ = Math.max(0, ALT / 2 - dz);
    const zDesejado = estado.z + (ehRetrato() ? OFFSET_RETRATO_Z : 0);
    const tx = THREE.MathUtils.clamp(estado.x, -limX, limX);
    const tz = THREE.MathUtils.clamp(zDesejado, -limZ, limZ);
    alvoCamera.x += (tx - alvoCamera.x) * seguir;
    alvoCamera.z += (tz - alvoCamera.z) * seguir;
  }

  posicionarCamera();
  atualizarSaidasEInteracoes(agora);
  jogador.quaternion.copy(camera.quaternion);
  primeiroQuadro = false;

  if (agora - ultimoMinimapa > 220 && mapaAtual) {
    ultimoMinimapa = agora;
    const [jpx, jpy] = W2P(estado.x, estado.z);
    const ws = entidadesMapa.filter((e) => e.tipo === 'wild').map((e) => ({ px: e.dados.pos[0], py: e.dados.pos[1] }));
    idleUI?.atualizarMinimapa(mapaAtual, jpx, jpy, ws);
  }

  renderer.render(cena, camera);
}

window.addEventListener('resize', () => {
  enquadrar();
  renderer?.setSize(window.innerWidth, window.innerHeight, false);
});

// ---- Controlador de UI Idle (Atlas, Codex, Mochila, Temporada, Vote, Config, AFK, Tutorial) ----
idleUI = criarControladorIdleUI({
  getSave: () => save,
  getMapaAtual: () => mapaAtual,
  salvar: salvarEstado,
  mostrarToast,
  abrirModal,
  fecharModal,
  definirAutoCaca,
  abrirDiario: () => { renderizarDiario(); abrirModal('modal-diario'); },
  abrirMapa48: abrirMapaRegional,
  viajarParaMapa: async (mapaId, ligarAuto) => {
    pararNavegacao(true);
    await entrarNoMapa(mapaId, null, true);
    if (ligarAuto && mapaAtual?.id === mapaId) definirAutoCaca(true);
  },
  exportarSaveJson: () => serializarEstado(save),
  tela: telaBatalha,
  batalhaBloqueando,
  atualizarHud: atualizarHudEstado,
});

// ---- API de inspeção e testes automatizados ----
// Modo Estratégia da cidade (regras em regiao1-estrategia-regras.js, dados por cidade em regiao1-estrategia-c1.js)
window.regiaoEstrategia = iniciarEstrategia({ dados: [ESTRATEGIA_C1, ESTRATEGIA_R2, ...ESTRATEGIA_R3_R12], getSave: () => save, salvar: salvarEstado, mostrarToast, abrirModal, fecharModal, atualizarHud: atualizarHudEstado });
window.regiaoConta = iniciarConta({ getSave: () => save, salvar: salvarEstado, mostrarToast, chaveSave: chaveDeSave, resetarSave: () => { save = criarEstadoInicial(); garantirEstadoIdle(save); migrarHW(save); }, serializar: (s) => serializarEstado(s) });
window.regiaoHW = iniciarHalloween({ getSave: () => save, salvar: salvarEstado, mostrarToast, abrirModal, fecharModal, tela: telaBatalha, batalhaBloqueando, atualizarHud: atualizarHudEstado, questFeita: (q) => save.quests?.[q] === 'concluida' });
const voltarAoPonto = async (r) => { if (mapaAtual?.id !== r.mapa) await entrarNoMapa(r.mapa, [r.px, r.py], false); const w = P(r.px, r.py); estado.x = w.x; estado.z = w.z; primeiroQuadro = true; };
// Expansão 1: banner, caçadas, guilda, fazenda, oficina, calabouço, crises e herói × vilão (regras em regiao1-exp-regras.js)
window.regiaoExp = iniciarExpansao({
  getSave: () => save, salvar: salvarEstado, mostrarToast, abrirModal, fecharModal, MAPAS, MONSTROS: MONSTROS_SELVAGENS,
  irParaMapa: (id) => entrarNoMapa(id, null, false), getMapaId: () => (mapaAtual ? mapaAtual.id : null), getPosPx: () => W2P(estado.x, estado.z),
  voltarAoPonto, batalhaBloqueando, tela: telaBatalha,
  podeProcessarFazenda: () => afkInicialVerificado && !document.hidden && !idleUI?.temGanhoOfflinePendente?.(),
});
window.regiaoCampanhaMini = iniciarCampanhaMini({
  getSave: () => save, salvar: salvarEstado, mostrarToast, abrirModal, fecharModal,
  tela: telaBatalha, batalhaBloqueando, atualizarHud: atualizarHudEstado,
});
window.regiaoIdleHunts = iniciarIdleHunts({
  getSave: () => save, salvar: salvarEstado, mostrarToast, abrirModal, fecharModal,
  tela: telaBatalha, batalhaBloqueando, atualizarHud: atualizarHudEstado,
});
iniciarLayout();
iniciarPerfMobile();
if (avisoSave) setTimeout(() => mostrarToast(avisoSave, 7000), 1500);

window.regiao1 = {
  restaurarBackup: () => { const bk = guardarSave().getItem(CHAVE_BACKUP); if (!bk || !saveLegivel(bk)) return false; guardarSave().setItem(chaveDeSave, bk); return true; },
  mapaAtual: () => (mapaAtual ? mapaAtual.id : null),
  irPara: (id, px = null) => entrarNoMapa(id, px, false),
  moverPx: (px, py) => { const w = P(px, py); estado.x = w.x; estado.z = w.z; primeiroQuadro = true; },
  estado: () => ({ x: estado.x, z: estado.z, px: W2P(estado.x, estado.z) }),
  save: () => save,
  salvar: salvarEstado,
  resetarSave: () => { guardarSave().removeItem(chaveDeSave); save = criarEstadoInicial(); garantirEstadoIdle(save); salvarEstado(); },
  forma: () => 'azazel', // sem transformação: o domador é sempre o personagem do mapa
  montaria: () => ({ equipada: montariaEquipada(save), visivel: montadoVisivel(save, montadoId) }),
  velocidadeAtual,
  definirAutoCaca,
  iniciarAutoRota,
  pararAutoRota: () => pararNavegacao(true),
  autoRotaAtiva: () => autoRotaQuestId,
  escalaPersonagem: () => ({ base: ALTURA_BASE_PERSONAGEM, fator: FATOR_ESCALA_PERSONAGEM, final: ALTURA_PERSONAGEM }),
  cameraInfo: () => ({
    retrato: ehRetrato(),
    alturaPaisagem,
    alturaRetrato,
    offsetRetratoZ: ehRetrato() ? OFFSET_RETRATO_Z : 0,
    alvo: { ...alvoCamera },
  }),
  interagir: executarInteracao,
  teleportes: () => save.teleportes,
  quests: () => save.quests,
  mapasDisponiveis: () => [...ORDEM_MAPAS],
  vencerBatalhaAtual: () => { if (batalhaAtiva) encerrarBatalha(true); },
  selvagensInfo: () => entidadesMapa.filter((e) => e.tipo === 'wild').map((e) => ({
    id: e.dados.id,
    especie: e.dados.especie,
    dir: e.passeio?.dir || 'frente',
    andando: Boolean(e.passeio?.andando),
    moveu: Boolean(e.passeio?.moveu),
    folha4Dir: Boolean(e.folha4Dir),
  })),
  registrarFolhaSelvagem,
  idleUI,
};

// Inicialização
azazel.malha.visible = true;
const inicialParam = params.get('mapa')?.toUpperCase();
const inicialId = [inicialParam, save.mapaAtual].find((id) =>
  MAPAS[id] && (MAPAS[id].regiao !== 'r2' || regiaoDesbloqueada(save, 'r2')),
) || MAPA_INICIAL;
const spawnInicial = (!inicialParam && inicialId === save.mapaAtual && save.posicaoPx) ? save.posicaoPx : null;
const cargaInicial = CAMPANHA_PRINCIPAL_ATIVA ? entrarNoMapa(inicialId, spawnInicial, false) : Promise.resolve();
cargaInicial.then(() => {
  if (CAMPANHA_PRINCIPAL_ATIVA) registrarCodexArea(garantirEstadoIdle(save), inicialId);
  idleUI.atualizarHudIdle();
  // N47: com Hunt válida retomada, a janela offline anterior à Hunt ainda é
  // devida — liquida em silêncio (com aviso) em vez de sumir; a Hunt retoma
  // de forma assíncrona depois e o `persistir` dela carimba o relógio de novo.
  if (!window.regiaoIdleHunts.retomar()) idleUI.verificarGanhoOffline(false);
  else idleUI.liquidarSegundoPlano({ avisar: true });
  afkInicialVerificado = true;
});

// Segundo plano (jogo minimizado) e fechamento da página: salva carimbo ao ocultar e liquida período elegível ao retornar
document.addEventListener('visibilitychange', () => {
  if (!afkInicialVerificado) return;
  if (document.hidden) {
    const idle = garantirEstadoIdle(save);
    // O início do recibo ainda não coletado é necessário para retomar após recarregar.
    if (!idleUI?.temGanhoOfflinePendente?.()) idle.ultimoTickMs = Date.now(); // marca a saída
    salvarEstado();
  } else {
    idleUI?.liquidarSegundoPlano?.({ avisar: true });
    idleUI?.atualizarIncubadora?.();
  }
});
window.addEventListener('pagehide', () => {
  if (afkInicialVerificado) salvarEstado();
});
setInterval(() => {
  if (afkInicialVerificado && document.hidden) idleUI?.liquidarSegundoPlano?.();
}, 60000);
setInterval(() => idleUI?.atualizarIncubadora?.(), 1000);
if (renderer) requestAnimationFrame(quadro);
