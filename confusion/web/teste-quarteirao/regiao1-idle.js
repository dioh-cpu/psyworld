import { XP_ONIRICO_ABATE } from './regiao1-xp-fuga.js';
import { bonusCodex } from './regiao1-codex-bonus.js';
export { bonusCodex } from './regiao1-codex-bonus.js';
import { bonusFarmReliquias } from './regiao1-reliquias-farm.js';
// Módulo Idle & Progressão da Região 1 — Confusion Waves: Double Perspective.
// Reaproveita diretamente core.js, systems.js e species.js (sem duplicar regras do núcleo).

import { criarPonteTempoReal, avancarPonteTempoReal, simularPonteAteAbate } from './regiao1-tempo-real-ponte.mjs';
import {
  nivelDomadorDe as nivelDeXp,
  progressoDoDomador,
  xpTotal as xpTotalOnirico,
  aplicarXp,
  aplicarXpDomador,
  multiplicadorXpDomador,
  multiplicadorOuroDomador,
  migrarProgressaoOniricos,
  estrelasIniciais,
} from './regiao1-progressao.js'; // progressão sem teto + curva exclusiva do Domador + estrelas/tier
import { membrosFormacao, creditarMateriaisPatrulha, liquidarPeriodoProducaoOffline } from './regiao1-exp-regras.js';
import { talvezDoce } from './regiao1-halloween-regras.js';
import {
  sanityBand,
  gatherDay,
  multElemento,
} from '../core.js';
import {
  LOGIN_CYCLE,
  loginRewardFor,
  nextLoginStreak,
  passRewardFor,
  passPremiumRewardFor,
  activeEvents,
  raidAt,
  GOLD,
  goldEncontro,
  SPHERE_PRICE,
  captureChance,
} from '../systems.js';
import {
  PASSE_CFG,
  ELEMENTOS_FRAGMENTOS_LOGIN, LOGIN_7D_CATALOGO,
  passeDe,
  ganharXpPasse,
  xpPasseOffline,
  nivelPasse,
  premioNivel,
  resgatarPasse,
  comprarNivelPasse,
  infoPasse,
  trilhaPasse,
  infoLogin7Dias,
  abrirOvoPasse,
} from './regiao1-passe-regras.js';
import { NEBULIMPERATRIZ_ARTE, NEBULIMPERATRIZ_CLASSE } from './regiao1-banner-semanal-nebulimperatriz-dados.js';
import { OVOS_DROP_CFG, sortearOvo, tentarOvoBrilhanteDerrotado, ehOvoBrilhanteCombate, ehOvoBrilhanteSemanal, ehOvoBrilhantePermanente, ehOvoImperatrizSemanal, tierDoOvo } from './regiao1-ovos-regras.js';
import { adicionarFragmentoSonho } from './regiao1-criacao-regras.js';
import { darPocao } from './regiao1-halloween-regras.js';
import { ESPECIES, ELEMENTO_DA_ESPECIE, HABILIDADES_DA_ESPECIE } from '../species.js';
import { normalizarGuardaRoupaInicial } from './regiao1-iniciais-visuais.js';
import {
  sortearDropFragmentoSonho,
  aplicarDropsOfflineFragmentos,
  fragmentosSonhoDe,
  migrarInicialNoctarn,
  linhagemInicialLegada,
  derrotasPagasDe,
  essenciasDe,
  marcarDerrotaPaga,
} from './regiao1-regras-sonho.js';
import { revancheDe } from './regiao1-revanche-regras.js';
import { energiaDe, campanhaMiniDe } from './regiao1-campanha-mini-regras.js';
import { missoesDe } from './regiao1-missoes-regras.js';
import { torresDe } from './regiao1-torres-regras.js';
import { calaboucosDe } from './regiao1-calaboucos-regras.js';
import { reliquiasDe, armasUnicasDe } from './regiao1-reliquias-regras.js';
import { domadoresDe } from './regiao1-domadores-regras.js';
import { rotacaoMissoesDe } from './regiao1-diarias-semanais-regras.js';
import { rolarMutacao, aplicarMutacao, mutacaoDe, sortearShiny } from './regiao1-mutacao-regras.js';

function garantirBlocosProgressao(save, agoraMs) {
  energiaDe(save, agoraMs);
  essenciasDe(save);
  campanhaMiniDe(save);
  missoesDe(save);
  rotacaoMissoesDe(save, agoraMs);
  torresDe(save);
  calaboucosDe(save);
  reliquiasDe(save);
  armasUnicasDe(save);
  domadoresDe(save);
}

const PASS_LEVELS = PASSE_CFG.niveis;
const passLevel = nivelPasse;

export const I18N = {
  pt: {
    menu: 'Menu',
    diario: 'Diário',
    atlas: 'Caçar',
    autoOn: 'Auto · ON',
    autoOff: 'Auto · OFF',
    transformar: '✨ Transformar',
    onirico: '✨ Onírico (+100%)',
    autorota: '🧭 Auto-Rota',
    pararRota: '⏹ Parar Rota',
    economia: 'Economia de Energia',
    hudClean: 'HUD Clean',
    instalar: 'Instalar Jogo (PWA)',
  },
  en: {
    menu: 'Menu',
    diario: 'Quests',
    atlas: 'Hunt',
    autoOn: 'Auto · ON',
    autoOff: 'Auto · OFF',
    transformar: '✨ Transform',
    onirico: '✨ Oniric (+100%)',
    autorota: '🧭 Auto-Route',
    pararRota: '⏹ Stop Route',
    economia: 'Power Saver',
    hudClean: 'Clean HUD',
    instalar: 'Install App (PWA)',
  },
  es: {
    menu: 'Menú',
    diario: 'Misiones',
    atlas: 'Cazar',
    autoOn: 'Auto · ON',
    autoOff: 'Auto · OFF',
    transformar: '✨ Transformar',
    onirico: '✨ Onírico (+100%)',
    autorota: '🧭 Auto-Ruta',
    pararRota: '⏹ Detener',
    economia: 'Ahorro de Energía',
    hudClean: 'HUD Limpio',
    instalar: 'Instalar Juego (PWA)',
  },
};

export const RELIQUIAS_CATALOGO = [
  { id: 'rel_lamina_sombra', nome: 'Lâmina da Maré Umbral', slot: 'arma', atk: 12, def: 2, hp: 10, custo: 180, desc: '+12 ATK, +2 DEF, +10 HP' },
  { id: 'rel_cajado_luz', nome: 'Bastão Prismático', slot: 'arma', atk: 18, def: 4, hp: 20, custo: 420, desc: '+18 ATK, +4 DEF, +20 HP' },
  { id: 'rel_amuleto_cristal', nome: 'Amuleto de Ametista', slot: 'amuleto', atk: 5, def: 10, hp: 35, custo: 260, desc: '+5 ATK, +10 DEF, +35 HP' },
  { id: 'rel_selo_onirico', nome: 'Selo de Vínculo Onírico', slot: 'selo', atk: 9, def: 6, hp: 25, captura: 0.08, custo: 340, desc: '+9 ATK, +6 DEF, +8% Captura' },
];

export const MISSOES_CAPTURA_LEGADAS = ['dm_capturas_3'];

const POOL_MISSOES_DIARIAS = [
  { id: 'dm_abates_15', titulo: 'Derrotar 15 Oníricos selvagens', tipo: 'abates', meta: 15, xpPasse: 180, gold: 90, painel: 'idle', acaoRotulo: 'Escolher área Idle' },
  { id: 'dm_abates_30', titulo: 'Derrotar 30 Oníricos selvagens', tipo: 'abates', meta: 30, xpPasse: 300, gold: 160, painel: 'idle', acaoRotulo: 'Escolher área Idle' },
  { id: 'dm_batalhas_3', titulo: 'Vencer 3 batalhas na Campanha Mini ou Torre de Estrelas', tipo: 'batalhas', meta: 3, xpPasse: 240, gold: 120, painel: 'campanhaMini', acaoRotulo: 'Abrir Campanha Mini' },
  { id: 'dm_areas_5', titulo: 'Vencer 2 vezes em Calabouços de Relíquias', tipo: 'calaboucos', meta: 2, xpPasse: 200, gold: 100, painel: 'calaboucos', acaoRotulo: 'Abrir Calabouços' },
  { id: 'dm_ovos_2', titulo: 'Obter ou chocar 2 ovos', tipo: 'ovos', meta: 2, xpPasse: 260, gold: 140, painel: 'mochila-ovos', acaoRotulo: 'Abrir Mochila de Ovos' },
  { id: 'dm_boss_1', titulo: 'Fortalecer 1 relíquia', tipo: 'fortalecerReliquia', meta: 1, xpPasse: 360, gold: 220, painel: 'reliquias', acaoRotulo: 'Abrir Relíquias' },
  { id: 'dm_fusao_1', titulo: 'Fazer 1 fusão de Oníricos', tipo: 'fusao', meta: 1, xpPasse: 150, gold: 150, painel: 'mochila-fusao', acaoRotulo: 'Ir à Fusão' },
  { id: 'dm_torre_estrelas_1', titulo: 'Vencer 1 andar da Torre de Estrelas', tipo: 'torreEstrelas', meta: 1, xpPasse: 150, gold: 150, painel: 'torres:2', acaoRotulo: 'Ir à Torre' },
  { id: 'dm_invocar_10', titulo: 'Fazer 10 invocações', tipo: 'invocacao', meta: 10, xpPasse: 150, gold: 100, painel: 'oniricos:0', acaoRotulo: 'Invocar' },
];
// Lista fixa: cinco de oito atividades completam a trilha, sem trocar missões.
const DIARIAS_DO_DIA = [
  { id: 'dm_login_1', titulo: 'Resgatar o Login de 7 Dias', tipo: 'login', meta: 1, painel: 'login-diario', acaoRotulo: 'Abrir Login' },
  ...['dm_abates_15', 'dm_batalhas_3', 'dm_areas_5', 'dm_torre_estrelas_1', 'dm_boss_1']
    .map((id) => POOL_MISSOES_DIARIAS.find((m) => m.id === id)),
  { id: 'dm_chocar_1', titulo: 'Chocar 1 ovo', tipo: 'nascimento', meta: 1, painel: 'mochila-ovos', acaoRotulo: 'Abrir Incubadora' },
  { id: 'dm_invocar_1', titulo: 'Invocar 1 Onírico (a grátis conta)', tipo: 'invocacao', meta: 1, painel: 'oniricos:0', acaoRotulo: 'Invocar' },
];
const MARCOS_DIARIOS = Object.freeze([20, 40, 60, 80, 100]);
const RECOMPENSA_MARCO_DIARIO = Object.freeze({ gold: 144, xpPasse: 244 });

export const PONTOS_POR_NIVEL = 3;

export const ATRIBUTOS_DOMADOR = [
  { id: 'for', sigla: 'FOR', nome: 'Força Onírica', desc: '+3 ATK por ponto (aumenta dano de ataques e habilidades). Na Mini, cresce com a % de classe do Onírico a cada nível.' },
  { id: 'vit', sigla: 'VIT', nome: 'Vitalidade', desc: '+15 HP Máx e +1 DEF por ponto (mais resistência em áreas difíceis). Na Mini, cresce com a % de classe do Onírico a cada nível.' },
  { id: 'men', sigla: 'MEN', nome: 'Mente', desc: '+2 ATK Elemental e +1% proteção mental por ponto. Na Mini, cresce com a % de classe do Onírico a cada nível.' },
  { id: 'vin', sigla: 'VIN', nome: 'Vínculo', desc: '+3% XP ganho por ponto (fortalece o laço e acelera o progresso da equipe)' },
  { id: 'sor', sigla: 'SOR', nome: 'Sorte', desc: '+3% Ouro e +4% Fazenda por ponto' },
];

const HP_INICIAL_DOMADOR = 120;

export function criarEstadoIdle(agoraMs = Date.now()) {
  return {
    perspectiva: 'vilao', // 'vilao' (Azazel/Trevas) ou 'heroi' (Luz)
    jogador: {
      xp: 0,
      hp: HP_INICIAL_DOMADOR,
      sanidade: 100,
      abatesTotais: 0,
      capturasTotais: 0,
      atributos: { for: 0, vit: 0, men: 0, vin: 0, sor: 0 },
    },
    ultimoTickMs: agoraMs,
    modoTempoReal: false,
    autoCaca: {
      ativo: false,
      alvosIgnorados: [],
      preferirVantagem: true,
      autoCapturar: false,
      descansarHpPct: 30,
      descansarSanidadePct: 25,
      voltarMarcoEmergencia: true,
      coletarOvos: true,
    },
    codex: {
      especies: { Penumbrio: { visto: true, abates: 0, capturas: 1 } },
      areasVisitadas: { C0: true },
      bosses: {},
      itens: {},
    },
    mochila: {
      esferas: {},
      ovos: [],
      reliquiasPossuidas: [],
      equipada: {},
      ingredientes: { erva_costeira: 3, cristal_bruto: 1 },
      fragmentosSonho: { trevas: 0, fogo: 0, agua: 0, planta: 0, luz: 0, fantasma: 0, neutro: 0 },
      fragmentosChefe: {},
      itensTier: {},
      itensExclusivosChefe: {},
    },
    revanches: { cooldowns: {}, emAndamento: null, concluidas: {}, craftsPagos: {} },
    derrotasPagas: { ids: {}, ordem: [] },
    montaria: 'brumacervo',
    equipe: [
      { especie: 'Penumbrio', nivel: 5, xp: xpTotalOnirico(5), tier: 4, raridade: 4, estrelas: estrelasIniciais('inicial'), forma: 'natural', formaFase: 1, inicial: true, origem: 'inicial-padrao', uid: 'ini0' },
    ],
    login: { streak: 0, lastDay: -1 },
    passe: passeDe({ passe: null }, agoraMs),
    diarias: gerarDiariasIniciais(agoraMs),
    votos: { voteCash: 0, ultimoTopIdle: 0, ultimoIdleRank: 0, totalVotos: 0 },
    config: {
      idioma: 'pt',
      hudClean: false,
      economiaEnergia: false,
      hudEscala: 100,
      fpsLimite: 60,
      mostrarDano: true,
      orientacao: 'auto',
      modoCampanha: 'completa',
      tutorialConcluido: false,
    },
    logs: [],
    _pronto: true,
  };
}

function gerarDiariasIniciais(agoraMs) {
  const dia = Math.floor(agoraMs / 86400000);
  return {
    dia,
    modelo: 'reputacao',
    marcosResgatados: {},
    itens: DIARIAS_DO_DIA.map(({id, titulo, tipo, meta, painel, acaoRotulo}) =>
      ({ id, titulo, tipo, meta, painel, acaoRotulo, progresso: 0, resgatada: false })),
  };
}

function migrarMissoesCaptura(diarias) {
  if (!diarias || diarias.modelo === 'reputacao' || !Array.isArray(diarias.itens)) return;
  delete diarias.rerollsRestantes;
  diarias.itens = diarias.itens.map((m) => {
    if (!m || m.resgatada) return m;
    const capturaLegada = m.id === 'dm_capturas_3' || m.tipo === 'capturas';
    // O id antigo mantém o resgate único; apenas o objetivo/atalho muda.
    const def = POOL_MISSOES_DIARIAS.find((p) => p.id === (capturaLegada ? 'dm_batalhas_3' : m.id));
    if (!def) return m;
    const metaAntiga = Math.max(1, Number(m.meta) || def.meta);
    const progresso = Math.min(metaAntiga, Math.max(0, Number(m.progresso) || 0));
    // Se já estava pronto, o prêmio do dia continua pronto; progresso parcial é proporcional.
    const ajustado = capturaLegada ? 0 : Math.floor(progresso * def.meta / metaAntiga);
    if (m.tipo === def.tipo && m.painel === def.painel && m.titulo === def.titulo && m.acaoRotulo === def.acaoRotulo && metaAntiga === def.meta) return m;
    return { ...def, progresso: ajustado, resgatada: false };
  });
}

export function garantirEstadoIdle(save, agoraMs = Date.now()) {
  const diaAtual = Math.floor(agoraMs / 86400000);
  // N439 — save.recompensas ausente quebra o loop vivo do Idle: o abate
  // automático e o ganho offline escrevem save.recompensas.gold sem guarda
  // (o load normal reconstrói, mas o save corrompido chega sem ele).
  if (!save.recompensas || typeof save.recompensas !== 'object') {
    save.recompensas = { gold: 0, diamantes: 0, xp: 0 };
  }
  // N498 — votos precisam ser números antes de qualquer soma: o spread do
  // merge preservava strings e totalVotos concatenava ('5' + 1 = '51').
  if (save.idle && typeof save.idle === 'object' && save.idle.votos && typeof save.idle.votos === 'object') {
    const v = save.idle.votos;
    v.voteCash = Math.max(0, Math.floor(Number(v.voteCash) || 0));
    v.totalVotos = Math.max(0, Math.floor(Number(v.totalVotos) || 0));
  }
  // Invocações antigas persistiam a tipagem anterior. Corrija somente esses valores;
  // não altere UIDs, nível, itens, habilidades ou a posição na formação.
  if (Array.isArray(save.idle?.equipe)) {
    for (const m of save.idle.equipe) {
      if ((m?.especie === 'Cervomusgo' && m.elemento === 'planta')
        || (m?.especie === 'Cobrabúfalo' && m.elemento === 'agua')) {
        m.elemento = ELEMENTO_DA_ESPECIE[m.especie];
      }
    }
  }
  // Guarda-roupa dos iniciais: registra a roupa shiny conquistada e converte o save antigo.
  normalizarGuardaRoupaInicial(save);
  if (save.idle && save.idle._pronto) {
    if (!save.idle.jogador.atributos) {
      save.idle.jogador.atributos = { for: 0, vit: 0, men: 0, vin: 0, sor: 0 };
    }
    if ((save.recompensas?.xp || 0) > (save.idle.jogador.xp || 0)) {
      save.idle.jogador.xp = save.recompensas.xp;
    }
    // N448 — dia não-numérico não pode regenerar as diárias e zerar o
    // progresso: normaliza para hoje e preserva os itens.
    if (save.idle.diarias && !Number.isFinite(Number(save.idle.diarias.dia))) save.idle.diarias.dia = diaAtual;
    if (!save.idle.diarias || Number(save.idle.diarias.dia) !== diaAtual) {
      save.idle.diarias = gerarDiariasIniciais(agoraMs);
    } else {
      migrarMissoesCaptura(save.idle.diarias);
    }
    passeDe(save.idle, agoraMs);
    if (save.idle.montaria === undefined) save.idle.montaria = 'brumacervo';
    fragmentosSonhoDe(save);
    revancheDe(save);
    migrarInicialNoctarn(save);
    migrarProgressaoOniricos(save);
    limparOvosNoctarnDoPasse(save);
    registrarCodexEquipe(save.idle);
    garantirBlocosProgressao(save, agoraMs);
    return save.idle;
  }
  const base = criarEstadoIdle(agoraMs);
  // Não transformar o Penumbrio provisório em posse quando um save legado perdeu a lista de membros.
  if (linhagemInicialLegada(save.conta?.inicial)) {
    base.equipe = [];
    base.codex.especies = {};
  }
  if (!save.idle || typeof save.idle !== 'object') {
    save.idle = base;
    if ((save.recompensas?.xp || 0) > 0) save.idle.jogador.xp = save.recompensas.xp;
    garantirBlocosProgressao(save, agoraMs);
    return save.idle;
  }
  save.idle = {
    ...base,
    ...save.idle,
    jogador: {
      ...base.jogador,
      ...(save.idle.jogador || {}),
      atributos: { ...base.jogador.atributos, ...(save.idle.jogador?.atributos || {}) },
    },
    modoTempoReal: Boolean(save.idle.modoTempoReal),
    autoCaca: { ...base.autoCaca, ...(save.idle.autoCaca || {}) },
    codex: {
      especies: { ...base.codex.especies, ...(save.idle.codex?.especies || {}) },
      areasVisitadas: { ...base.codex.areasVisitadas, ...(save.idle.codex?.areasVisitadas || {}) },
      bosses: { ...(save.idle.codex?.bosses || {}) },
      itens: { ...(save.idle.codex?.itens || {}) },
    },
    mochila: {
      ...base.mochila,
      ...(save.idle.mochila || {}),
      esferas: { ...(save.idle.mochila?.esferas || {}) },
      reliquiasPossuidas: Array.isArray(save.idle.mochila?.reliquiasPossuidas) ? [...save.idle.mochila.reliquiasPossuidas] : [],
      equipada: { ...(save.idle.mochila?.equipada || {}) },
      ingredientes: { ...base.mochila.ingredientes, ...(save.idle.mochila?.ingredientes || {}) },
    },
    login: { ...base.login, ...(save.idle.login || {}) },
    passe: save.idle.passe || base.passe,
    votos: { ...base.votos, ...(save.idle.votos || {}) },
    config: { ...base.config, ...(save.idle.config || {}) },
    montaria: save.idle.montaria === undefined ? 'brumacervo' : (save.idle.montaria || null),
    logs: Array.isArray(save.idle.logs) ? save.idle.logs.slice(-60) : [],
    equipe: Array.isArray(save.idle.equipe) && save.idle.equipe.length ? save.idle.equipe : base.equipe,
    _pronto: true,
  };
  passeDe(save.idle, agoraMs);
  if ((save.recompensas?.xp || 0) > (save.idle.jogador.xp || 0)) {
    save.idle.jogador.xp = save.recompensas.xp;
  }
  // N448 — dia não-numérico não pode regenerar as diárias e zerar o
  // progresso: normaliza para hoje e preserva os itens.
  if (save.idle.diarias && !Number.isFinite(Number(save.idle.diarias.dia))) save.idle.diarias.dia = diaAtual;
  if (!save.idle.diarias || Number(save.idle.diarias.dia) !== diaAtual) {
    save.idle.diarias = gerarDiariasIniciais(agoraMs);
  } else {
    migrarMissoesCaptura(save.idle.diarias);
  }
  fragmentosSonhoDe(save);
  revancheDe(save);
  // Noctarn legado precisa ler os aliases antes de preencher o tier ausente.
  migrarInicialNoctarn(save);
  migrarProgressaoOniricos(save);
  limparOvosNoctarnDoPasse(save);
  // Depois das migrações de espécie, para não marcar como obtido um nome que acabou de ser renomeado.
  registrarCodexEquipe(save.idle);
  garantirBlocosProgressao(save, agoraMs);
  return save.idle;
}

function limparOvosNoctarnDoPasse(save) {
  const ovos = save?.idle?.mochila?.ovos;
  if (!Array.isArray(ovos)) return;
  for (const ovo of ovos) {
    if (ovo && ovo.especie === 'Noctarn' && String(ovo.origem || '').startsWith('passe-')) {
      ovo.especie = 'Ignavor';
    }
  }
}

// ---- Pontos de Atributo do Domador (+3 pontos por nível) ----
export function pontosDomadorDisponiveis(save, agoraMs = Date.now()) {
  const idle = garantirEstadoIdle(save, agoraMs);
  const nivel = nivelDeXp(idle.jogador.xp);
  const total = Math.max(0, (nivel - 1) * PONTOS_POR_NIVEL);
  const a = idle.jogador.atributos || {};
  const gastos = (a.for || 0) + (a.vit || 0) + (a.men || 0) + (a.vin || 0) + (a.sor || 0);
  return Math.max(0, total - gastos);
}

export function distribuirAtributoDomador(save, attrId, qtd = 1) {
  if (!['for', 'vit', 'men', 'vin', 'sor'].includes(attrId)) return { ok: false, motivo: 'Atributo inválido.' };
  if (!Number.isSafeInteger(qtd) || qtd <= 0) return { ok: false, motivo: 'Quantidade de pontos inválida.' };
  const idle = garantirEstadoIdle(save);
  const disp = pontosDomadorDisponiveis(save);
  if (disp < qtd) return { ok: false, motivo: 'Sem pontos de Domador disponíveis.' };
  idle.jogador.atributos[attrId] = (idle.jogador.atributos[attrId] || 0) + qtd;
  if (attrId === 'vit') {
    const st = calcularStatusDetalhado(save);
    idle.jogador.hp = Math.min(st.hpMax, idle.jogador.hp + 15 * qtd);
  }
  return { ok: true, restantes: disp - qtd };
}

export function resetarAtributosDomador(save) {
  const idle = garantirEstadoIdle(save);
  idle.jogador.atributos = { for: 0, vit: 0, men: 0, vin: 0, sor: 0 };
  const st = calcularStatusDetalhado(save);
  idle.jogador.hp = Math.min(idle.jogador.hp, st.hpMax);
  return { ok: true, disponiveis: pontosDomadorDisponiveis(save) };
}

// Todo Onírico que entrou na equipe fica registrado como obtido, mesmo se depois for liberado:
// o bônus do Códex é permanente e não pode cair ao soltar um Onírico.
export function registrarCodexEquipe(idle) {
  const especies = idle?.codex?.especies;
  if (!especies || !Array.isArray(idle.equipe)) return;
  for (const m of idle.equipe) {
    const nome = m?.especie;
    if (typeof nome !== 'string' || !nome) continue;
    const entry = Object.hasOwn(especies, nome) ? especies[nome] : null;
    if (entry?.obtido) continue;
    especies[nome] = { visto: true, abates: 0, capturas: 0, ...(entry || {}), obtido: true };
  }
}

export function registrarCodexArea(idle, mapaId) {
  if (!idle.codex.areasVisitadas[mapaId]) {
    idle.codex.areasVisitadas[mapaId] = true;
    avancarDiaria(idle, 'areas', 1);
    return true;
  }
  return false;
}

export function registrarCodexEspecie(idle, especie, { abate = false, captura = false } = {}) {
  const entry = idle.codex.especies[especie] || { visto: true, abates: 0, capturas: 0 };
  entry.visto = true;
  if (abate) entry.abates += 1;
  if (captura) entry.capturas += 1;
  idle.codex.especies[especie] = entry;
}

// ---- Status Explicáveis (breakdown de cada bônus + pontos de Domador) ----
// Auto ON e AFK têm chance fixa por Onírico derrotado; Sorte e raridade não alteram o teto.
export const OVOS = { fatorDrop: OVOS_DROP_CFG.autoIdle };

export function calcularStatusDetalhado(save, agoraMs = Date.now()) {
  const idle = garantirEstadoIdle(save, agoraMs);
  const { nivel, xpAtual, xpNecessario, xpNoNivel, xpPct } = progressoDoDomador(save);

  const codex = bonusCodex(idle);
  const banda = sanityBand(idle.jogador.sanidade) || { name: 'Estável' };
  const a = idle.jogador.atributos || { for: 0, vit: 0, men: 0, vin: 0, sor: 0 };

  // Esferas e relíquias compráveis foram removidas dos fluxos ativos e atributos.
  const baseHp = HP_INICIAL_DOMADOR + (nivel - 1) * 18;
  const baseAtk = 22 + (nivel - 1) * 4;
  const baseDef = 10 + (nivel - 1) * 2;
  const attrHp = (a.vit || 0) * 15;
  const attrAtk = (a.for || 0) * 3 + (a.men || 0) * 2;
  const attrDef = (a.vit || 0) * 1;

  const hpMax = Math.round((baseHp + attrHp) * (1 + codex.hpPct / 100));
  const atk = Math.round((baseAtk + attrAtk) * (1 + codex.atkPct / 100));
  const def = Math.round(baseDef + attrDef);
  const capturaExtra = 0;
  const farmRel = bonusFarmReliquias(save);
  const xpDomador = multiplicadorXpDomador(idle.jogador);
  const ouroDomador = multiplicadorOuroDomador(idle.jogador);
  const xpMult = xpDomador * (1 + farmRel.xp);
  const goldMult = ouroDomador * (1 + farmRel.ouro);
  const temBonusFarm = farmRel.xp > 0 || farmRel.ouro > 0;
  const pct = (fator) => `+${Math.round((fator - 1) * 100)}%`;
  const pontosDisponiveis = pontosDomadorDisponiveis(save, agoraMs);

  return {
    nivel,
    xpAtual,
    xpNoNivel,
    xpNecessario,
    xpPct,
    pontosDisponiveis,
    hpMax,
    hpAtual: Math.max(0, Math.min(hpMax, Number(idle.jogador.hp) || 0)),
    atk,
    def,
    sanidade: idle.jogador.sanidade,
    bandaSanidade: banda.name,
    capturaExtra,
    xpMult,
    goldMult,
    fontes: [
      { nome: 'HP Máximo', total: hpMax, detalhe: `Base Nv.${nivel} (${baseHp}) + VIT (${attrHp}) + Codex (+${codex.hpPct}%)` },
      { nome: 'Ataque', total: atk, detalhe: `Base Nv.${nivel} (${baseAtk}) + FOR/MEN (${attrAtk}) + Codex (+${codex.atkPct}%)` },
      { nome: 'Defesa', total: def, detalhe: `Base Nv.${nivel} (${baseDef}) + VIT (${attrDef})` },
      {
        nome: temBonusFarm ? 'Multiplicadores (Domador e Relíquias)' : 'Multiplicadores (Domador)',
        total: `XP ×${xpMult.toFixed(2)} · Ouro ×${goldMult.toFixed(2)}`,
        detalhe: `Domador: ${pct(xpDomador)} XP · ${pct(ouroDomador)} Ouro` +
          (temBonusFarm ? ` | Relíquias: ${pct(1 + farmRel.xp)} XP · ${pct(1 + farmRel.ouro)} Ouro` : ''),
      },
      { nome: 'Sanidade', total: `${idle.jogador.sanidade}/100`, detalhe: `Faixa atual: ${banda.name}` },
    ],
  };
}

// ---- Auto-Caça: seleção elemental + avaliação de risco de área ----
export function avaliarRiscoArea(nivelJogador, nivelMedioArea) {
  const diff = nivelMedioArea - nivelJogador;
  if (diff <= -2) return { selo: 'Fácil', cor: '#4ade80', golpes: 18 };
  if (diff <= 2) return { selo: 'Ideal', cor: '#38bdf8', golpes: 10 };
  return { selo: 'Arriscado', cor: '#fb7185', golpes: Math.max(3, 8 - diff) };
}

export function escolherHabilidadeAuto(especieAtacante, especieAlvo, preferirVantagem = true) {
  const habs = HABILIDADES_DA_ESPECIE[especieAtacante] || ['Mordida Umbral', 'Garra de Sombra', 'Chama Violeta', 'Uivo Sinistro'];
  const elAtq = ELEMENTO_DA_ESPECIE[especieAtacante] || 'trevas';
  const elAlvo = ELEMENTO_DA_ESPECIE[especieAlvo] || 'neutro';
  const mult = multElemento(elAtq, elAlvo);
  if (preferirVantagem && mult > 1) {
    return { nome: habs[2] || habs[0], mult, critico: false };
  }
  return { nome: habs[0], mult, critico: false };
}

export const XP_IDLE_CFG = {
  // Reduzido para ficar abaixo do XP da Campanha Mini e manter os Oníricos sincronizados com o nível do Domador
  ativoOniricoBase: XP_ONIRICO_ABATE.base,
  ativoOniricoPorNivel: XP_ONIRICO_ABATE.porNivel,
  ativoDomadorBase: 4,
  ativoDomadorPorNivel: 0.8,    // Nv.6 = 9 XP/abate (Domador acompanha os Oníricos sem defasagem de 70 níveis)
  offlineAbatesPorMinuto: 1.6,
  offlineOniricoBase: 3,
  offlineOniricoPorNivel: 0.45, // Nv.6 = 6 XP/abate (~92 XP em 10 min offline)
  offlineDomadorBase: 3,
  offlineDomadorPorNivel: 0.6,  // Nv.6 = 7 XP/abate
};

export function criarLoopIdleTempoReal(save, opcoes = {}) {
  return criarPonteTempoReal(save, opcoes);
}

export function avancarLoopIdleTempoReal(save, estado, { rng = Math.random, agoraMs = Date.now(), abaVisivel = true, passoMs } = {}) {
  return avancarPonteTempoReal(save, estado, { resolverAbate: resolverAbateAutoDireto, rng, agoraMs, abaVisivel, passoMs });
}

export function resolverAbateAuto(save, monstro, rng = Math.random, agoraMs = Date.now()) {
  return simularPonteAteAbate(save, monstro, { resolverAbate: resolverAbateAutoDireto, rng, agoraMs });
}

// N506/N513 — mochila.ovos precisa ser array antes de qualquer push/shift:
// string corrompida sobrevive ao ||= e lança em strict; mochila não-objeto
// também é reconstruída (atribuir .ovos sobre string lançaria). Mesmo padrão
// de enfileirarOvoLojaHW (regiao1-halloween-regras.js:194).
// Exportado para a Incubadora (N522): incubarOvo também consome mochila.ovos.
export function mochilaOvosIdle(idle) {
  const mochila = (idle.mochila && typeof idle.mochila === 'object' && !Array.isArray(idle.mochila))
    ? idle.mochila
    : (idle.mochila = {});
  if (!Array.isArray(mochila.ovos)) mochila.ovos = [];
  return mochila.ovos;
}

function resolverAbateAutoDireto(save, monstro, rng = Math.random, agoraMs = Date.now()) {
  const idle = garantirEstadoIdle(save, agoraMs);
  const st = calcularStatusDetalhado(save, agoraMs);
  const nvMonstro = Math.max(1, Number(monstro?.nivel) || 1);
  const rar = nvMonstro >= 12 ? 3 : nvMonstro >= 8 ? 2 : 1;
  const gold = Math.round((goldEncontro(rar) + Math.floor(nvMonstro * 2.5)) * st.goldMult);
  const xp = Math.max(1, Math.round((XP_IDLE_CFG.ativoDomadorBase + nvMonstro * XP_IDLE_CFG.ativoDomadorPorNivel) * st.xpMult));
  const xpOniricos = Math.max(1, Math.round((XP_IDLE_CFG.ativoOniricoBase + nvMonstro * XP_IDLE_CFG.ativoOniricoPorNivel) * st.xpMult));
  const danoRecebido = Math.max(3, Math.round(nvMonstro * 3.2 - st.def * 0.45));

  save.recompensas.gold += gold;
  save.recompensas.xp += xp;
  const ganho = aplicarXpDomador(idle.jogador, xp);
  idle.jogador.hp = Math.max(1, Math.min(st.hpMax, idle.jogador.hp - danoRecebido));
  idle.jogador.abatesTotais += 1;

  const oniricosXp = membrosFormacao(idle).map(({ m, idx, vaga }) => ({
    idx,
    vaga,
    uid: m.uid,
    especie: m.especie,
    ...aplicarXp(m, xpOniricos),
  }));

  const xpPasse = ganharXpPasse(idle, 'abate', null, agoraMs).ganho;
  registrarCodexEspecie(idle, monstro.especie, { abate: true });
  avancarDiaria(idle, 'abates', 1);
  // N46: o Endless anuncia fibra/cristal da patrulha — todo abate precisa
  // creditar (mesma função das Hunts; o gate da Guilda é preservado, N205).
  const patrulha = creditarMateriaisPatrulha(save);

  const capturado = false;
  const fragmentoSonho = sortearDropFragmentoSonho(save, {
    derrotaId: monstro.derrotaId || null,
    especie: monstro.especie,
    elemento: monstro.elementoDrop || monstro.elemento,
    rng,
  });
  const docesIdle = talvezDoce(save, 'idle', rng, new Date(agoraMs));

  let ovoDrop = false;
  if (idle.autoCaca.coletarOvos && sortearOvo(rng, OVOS.fatorDrop * (1 + bonusFarmReliquias(save).drop))) {
    ovoDrop = true;
    mochilaOvosIdle(idle).push({ especie: monstro.especie, forma: 'natural', obtidoEm: agoraMs });
    avancarDiaria(idle, 'ovos', 1);
  }

  // Descanso automático (HP abaixo do limiar)
  let descansou = false;
  if ((idle.jogador.hp / st.hpMax) * 100 <= idle.autoCaca.descansarHpPct) {
    idle.jogador.hp = st.hpMax;
    descansou = true;
  }

  // Inimigo shiny no Idle (DESIGN_SHINY.md): 0,1% por abate. Sorteado por último para não mexer nos outros drops.
  const brilhante = sortearShiny('inimigoIdle', rng);
  if (brilhante) registrarShinyIdle(idle, monstro.especie, agoraMs);
  // Só abates identificados da Caça ativa: offline não conhece a espécie individual.
  const ovoBrilhante = brilhante && monstro.derrotaId && fragmentoSonho.jaPago === false
    ? tentarOvoBrilhanteDerrotado(save, monstro.especie, { rng, agoraMs }) : null;

  return { gold, xp, xpPasse, doces: docesIdle, xpOniricos, oniricosXp, danoRecebido, subiuNivel: ganho.subiu > 0, novoNivel: ganho.depois, capturado, ovoDrop, descansou, fragmentoSonho, brilhante, ovoBrilhante, especie: monstro.especie, patrulha };
}

// Histórico dos shinies derrotados no Idle/AFK; ovos exigem a espécie exata da Caça ativa.
export function registrarShinyIdle(idle, especie, agoraMs = Date.now(), qtd = 1) {
  const sh = idle.shinyIdle && typeof idle.shinyIdle === 'object' ? idle.shinyIdle : (idle.shinyIdle = {});
  sh.derrotados = Math.max(0, Math.floor(Number(sh.derrotados) || 0)) + qtd;
  sh.ultimos = Array.isArray(sh.ultimos) ? sh.ultimos : [];
  for (let i = 0; i < qtd; i++) sh.ultimos.push({ especie: especie || 'Fanalino', em: agoraMs });
  if (sh.ultimos.length > 20) sh.ultimos = sh.ultimos.slice(-20);
  return sh;
}

// ---- Recompensa Offline (AFK) ----
// N60: ouro total creditado pelo ganho offline = gold + colheita da Fazenda
// convertida em ouro (4g/un. em aplicarGanhoOffline). O modal e os avisos
// precisam mostrar exatamente esse total.
export function ouroTotalGanhoOffline(resumo) {
  return (Number(resumo?.gold) || 0) + 4 * Math.max(0, Math.floor(Number(resumo?.colheitaFazenda) || 0));
}
export function calcularGanhoOffline(save, nivelArea = 6, agoraMs = Date.now(), rng = Math.random) {
  const idle = garantirEstadoIdle(save, agoraMs);
  const diffMs = Math.max(0, agoraMs - (idle.ultimoTickMs || agoraMs));
  const minutos = Math.min(720, Math.floor(diffMs / 60000)); // teto 12h
  if (minutos < 1) return null;

  const st = calcularStatusDetalhado(save, agoraMs);
  const codex = bonusCodex(idle);
  const nv = Math.max(1, Number(nivelArea) || 1);
  const abates = Math.max(1, Math.floor(minutos * XP_IDLE_CFG.offlineAbatesPorMinuto));
  const farmRel = bonusFarmReliquias(save);
  const gold = Math.round(abates * (12 + nv * 2.5) * st.goldMult); // N22: SOR (+3% Gold/pt) vale no offline como no ativo (st.goldMult inclui ouroDomador); o +4% Fazenda segue sem leitor (decisão de design pendente)
  const xp = Math.max(1, Math.round(abates * (XP_IDLE_CFG.offlineDomadorBase + nv * XP_IDLE_CFG.offlineDomadorPorNivel) * st.xpMult));
  const xpOniricos = Math.max(1, Math.round(abates * (XP_IDLE_CFG.offlineOniricoBase + nv * XP_IDLE_CFG.offlineOniricoPorNivel) * st.xpMult));
  let ovos = 0;
  for (let i = 0; i < abates; i++) if (sortearOvo(rng, OVOS.fatorDrop * (1 + farmRel.drop))) ovos++;
  const colheitaDia = Object.values(gatherDay('minerar', 2)).reduce((a, b) => a + b, 0) || 12;
  const colheitaFazenda = save.desbloqueios?.fazenda
    ? Math.max(1, Math.round(colheitaDia * (minutos / 1440) * (1 + codex.fazendaPct / 100)))
    : 0;

  return { minutos, abates, gold, xp, xpOniricos, ovos, colheitaFazenda, xpPasseBruto: xpPasseOffline(abates), desdeMs: idle.ultimoTickMs || agoraMs, ateMs: agoraMs };
}

export function aplicarGanhoOffline(save, resumo, especiePadrao = 'Fanalino', agoraMs = Date.now(), rng = Math.random) {
  if (!resumo) return null;
  const idle = garantirEstadoIdle(save, agoraMs);
  const loteId = `offline:${resumo.desdeMs ?? idle.ultimoTickMs ?? 0}:${resumo.ateMs ?? agoraMs}`;
  if (derrotasPagasDe(save).ids[loteId]) {
    return { jaPago: true, fragmentosSonho: { ok: true, jaPago: true, totalDropado: 0, porElemento: {} } };
  }
  // N345: marcar o lote ANTES de qualquer crédito — se um passo abaixo lançar
  // (ex.: mochila.ovos corrompida, diária null), o retry cai no early-return
  // jaPago e não re-paga o mesmo período.
  marcarDerrotaPaga(save, loteId);
  save.recompensas.gold += resumo.gold + resumo.colheitaFazenda * 4;
  // N181: o período offline já foi pago em ouro acima; a produção da Fazenda
  // não pode pagar os mesmos minutos de novo ao abrir a Expansão.
  if (Number(resumo.colheitaFazenda) > 0) {
    liquidarPeriodoProducaoOffline(save, resumo.desdeMs ?? idle.ultimoTickMs ?? 0, resumo.ateMs ?? agoraMs);
  }
  save.recompensas.xp += resumo.xp;
  aplicarXpDomador(idle.jogador, resumo.xp);
  const xpOniricos = resumo.xpOniricos ?? Math.max(0, Math.round((resumo.xp || 0) * 3.5));
  const oniricosXp = xpOniricos > 0
    ? membrosFormacao(idle).map(({ m, idx, vaga }) => ({
        idx,
        vaga,
        uid: m.uid,
        especie: m.especie,
        ...aplicarXp(m, xpOniricos),
      }))
    : [];
  idle.jogador.abatesTotais += resumo.abates;
  // Idle concede exatamente 1 XP de Passe por Onírico derrotado, respeitando a cota cumulativa da temporada
  const passeRes = ganharXpPasse(idle, 'offline', xpPasseOffline(resumo.abates), agoraMs);
  const ovosOffline = mochilaOvosIdle(idle);
  for (let i = 0; i < resumo.ovos; i++) {
    ovosOffline.push({ especie: especiePadrao, forma: 'natural', obtidoEm: agoraMs });
  }
  // N345: o lote já foi marcado antes do crédito (ver acima); o drop desta
  // primeira passagem precisa acontecer — o retry é barrado pelo early-return.
  const fragmentosSonho = aplicarDropsOfflineFragmentos(save, { loteId, abates: resumo.abates, especie: especiePadrao, rng, loteJaMarcado: true });
  let docesAfk = 0;
  const dataAfk = new Date(agoraMs);
  for (let i = 0; i < Math.min(2000, Math.max(0, Math.floor(Number(resumo.abates) || 0))); i++) {
    docesAfk += talvezDoce(save, 'afk', rng, dataAfk);
  }
  // AFK: 0,1% de shiny por abate (DESIGN_SHINY.md), sorteado depois dos outros drops.
  let shinies = 0;
  for (let i = 0; i < Math.min(2000, Math.max(0, Math.floor(Number(resumo.abates) || 0))); i++) {
    if (sortearShiny('inimigoIdle', rng)) shinies++;
  }
  if (shinies > 0) registrarShinyIdle(idle, especiePadrao, agoraMs, shinies);
  avancarDiaria(idle, 'abates', resumo.abates);
  idle.ultimoTickMs = agoraMs;
  return { ...resumo, xpOniricos, oniricosXp, jaPago: false, xpPasseGanho: passeRes.ganho, xpPasseDescartado: passeRes.descartado, fragmentosSonho, doces: docesAfk, shinies };
}

// Liquida automaticamente o tempo elegível em segundo plano (minimizado) ou com a página fechada.
export function liquidarPeriodoIdle(save, { nivelArea = 6, especiePadrao = 'Fanalino', agoraMs = Date.now(), minMinutos = 1, rng = Math.random } = {}) {
  const resumo = calcularGanhoOffline(save, nivelArea, agoraMs, rng);
  if (!resumo || resumo.minutos < minMinutos) return null;
  return aplicarGanhoOffline(save, resumo, especiePadrao, agoraMs, rng);
}

// ---- Missões Diárias fixas + Passe + Login 7 Dias ----
export function avancarDiaria(idle, tipo, qtd = 1) {
  let mudou = false;
  for (const m of idle.diarias?.itens || []) {
    if (!m || typeof m !== 'object') continue; // N421 — item null/corrompido não trava o avanço
    if (m.tipo === tipo && !m.resgatada) {
      const antes = Number(m.progresso) || 0;
      m.progresso = Math.min(m.meta, antes + qtd);
      mudou ||= m.progresso !== antes;
    }
  }
  return mudou;
}

// N509/N431 — mesmo padrão atômico do baú/missão de rotação (N463/N507):
// credita gold + XP do Passe em cópias das carteiras e só troca pelas cópias
// se o crédito inteiro der certo. Retorna o XP ganho ou null (nada creditado)
// se alguma carteira lançar; quem chama só marca o resgate depois do crédito,
// então a falha não consome o marco/diária e o retry paga uma vez.
function creditarGoldXpPasseAtomico(save, idle, gold, xpPasse, agoraMs) {
  let recompensas, teste, ganho;
  try {
    recompensas = structuredClone(save.recompensas);
    teste = { passe: structuredClone(idle.passe) };
    recompensas.gold += gold;
    ganho = ganharXpPasse(teste, 'missao', xpPasse, agoraMs).ganho;
  } catch {
    return null;
  }
  // Aplica nas carteiras originais (quem guarda referência não fica com objeto
  // velho); carteira congelada/corrompida é substituída pela cópia creditada.
  try { save.recompensas.gold = recompensas.gold; } catch { save.recompensas = recompensas; }
  if (idle.passe && typeof idle.passe === 'object' && teste.passe) {
    try { Object.assign(idle.passe, teste.passe); } catch { idle.passe = teste.passe; }
  } else idle.passe = teste.passe;
  return ganho;
}

export function resgatarDiaria(save, id, agoraMs = Date.now()) {
  const idle = garantirEstadoIdle(save, agoraMs);
  // N312 — só o save legado (modelo ausente) resgata direto: qualquer modelo
  // presente e diferente de 'reputacao' é desconhecido/corrompido e não pode
  // cair no resgate direto e pagar num save de reputação. Recompensa ausente
  // ou não-numérica soma 0, nunca NaN nem concatena.
  if (idle.diarias.modelo !== undefined) return null;
  const m = idle.diarias.itens.find((x) => x?.id === id);
  if (!m || m.resgatada || m.progresso < m.meta) return null;
  const gold = Math.max(0, Math.floor(Number(m.gold) || 0));
  const xpPasse = creditarGoldXpPasseAtomico(save, idle, gold, m.xpPasse, agoraMs);
  if (xpPasse === null) return null;
  m.resgatada = true;
  return { ...m, gold, xpPasse };
}

export function infoReputacaoDiaria(idle) {
  const d = idle?.diarias;
  if (d?.modelo !== 'reputacao') return null;
  const concluidas = DIARIAS_DO_DIA.filter((def) => d.itens?.some(m =>
    m && m.id === def.id && Number(m.progresso) >= def.meta)).length;
  const pontos = Math.min(100, concluidas * 20);
  return {
    pontos,
    marcos: MARCOS_DIARIOS.map(meta => ({
      meta, ...RECOMPENSA_MARCO_DIARIO,
      pronto: pontos >= meta,
      resgatado: d.marcosResgatados?.[meta] === true,
    })),
  };
}

export function resgatarMarcoDiario(save, meta, agoraMs = Date.now()) {
  const idle = garantirEstadoIdle(save, agoraMs);
  const marco = infoReputacaoDiaria(idle)?.marcos.find(m => m.meta === meta);
  if (!marco?.pronto || marco.resgatado) return null;
  const xpPasse = creditarGoldXpPasseAtomico(save, idle, marco.gold, marco.xpPasse, agoraMs);
  if (xpPasse === null) return null;
  idle.diarias.marcosResgatados ||= {};
  idle.diarias.marcosResgatados[meta] = true;
  return { gold: marco.gold, xpPasse };
}

// API antiga fica inativa para não substituir nem resetar progresso em saves legados.
export function trocarMissaoDiaria() {
  return { ok: false, motivo: 'As missões diárias são fixas.' };
}

export function resgatarLoginDiario(save, agoraMs = Date.now()) {
  const idle = garantirEstadoIdle(save, agoraMs);
  const info = infoLogin7Dias(save, agoraMs);
  if (info.jaColetouHoje || !info.diaDisponivel) return { ok: false, motivo: 'Login de hoje já resgatado!' };
  const item = LOGIN_7D_CATALOGO.find((x) => x.dia === info.diaDisponivel) || LOGIN_7D_CATALOGO[0];
  avancarDiaria(idle, 'login');
  // Resíduo N441/N409 — saldo string concatenava em vez de somar
  // ('5' + 100 = '5100' diamantes; '5' + 2 = '52' tickets): normalizar
  // para número antes do crédito, mesmo padrão da Loja de Voto (N432).
  if (item.tipo === 'diamantes') {
    save.recompensas.diamantes = Math.max(0, Math.floor(Number(save.recompensas.diamantes) || 0)) + item.qtd;
  } else if (item.tipo === 'tickets') {
    idle.exp = idle.exp || {};
    idle.exp.tickets = Math.max(0, Math.floor(Number(idle.exp.tickets) || 0)) + item.qtd;
  } else if (item.tipo === 'fragmentos') {
    for (const el of ELEMENTOS_FRAGMENTOS_LOGIN) adicionarFragmentoSonho(save, el, item.qtd);
  } else if (item.tipo === 'pocao') {
    for (let i = 0; i < (item.qtd || 1); i++) darPocao(save, item.id || 'pocao_xp_m');
  } else if (item.tipo === 'ovo') {
    mochilaOvosIdle(idle).push({ especie: item.especie || 'Vaelith', tier: item.tier || 4, forma: 'abencoada', origem: 'login-7d', obtidoEm: agoraMs });
  }
  // N447 — o login só é marcado como resgatado DEPOIS do crédito: se
  // avancarDiaria (ou o crédito) lançar, o retry ainda pode pagar o dia.
  // avancarDiaria fica antes do crédito porque é idempotente (progresso
  // travado na meta) e o retry a re-executa sem efeito.
  idle.login = { streak: item.dia, lastDay: info.hoje };
  return {
    ok: true,
    dia: item.dia,
    recompensa: { ...item, esferas: { comum: 0, rara: 0, epica: 0, lendaria: 0, mitica: 0 } },
  };
}

export function resgatarTudoPasse(save, agoraMs = Date.now()) {
  garantirEstadoIdle(save, agoraMs);
  const { nivel, pagos, pagosPremium } = resgatarPasse(save, agoraMs);
  const diamantes = [...pagos, ...pagosPremium].filter((p) => p.tipo === 'diamantes').reduce((a, b) => a + b.qtd, 0);
  return { nivel, pagos, pagosPremium, reward: { diamantes, gold: 0, esferas: { comum: 0, rara: 0, epica: 0, lendaria: 0, mitica: 0 } } };
}

// ---- Mochila: esferas e relíquias compráveis removidas dos fluxos ativos ----
export function comprarEsferaIdle() {
  return { ok: false, motivo: 'As esferas de captura foram retiradas: use o Banner de Oníricos.' };
}

export function comprarOuEquiparReliquia() {
  return { ok: false, motivo: 'Relíquias compráveis foram removidas dos fluxos ativos.' };
}

export function chocarPrimeiroOvo(save, rng = Math.random) {
  const idle = garantirEstadoIdle(save);
  const ovos = mochilaOvosIdle(idle);
  if (!ovos.length) return { ok: false, motivo: 'Nenhum ovo na mochila.' };
  return chocarOvo(save, ovos.shift(), rng);
}

// Abre um ovo já retirado da mochila (ou da Incubadora) e coloca o Onírico na equipe.
export function chocarOvo(save, ovo, rng = Math.random) {
  const idle = garantirEstadoIdle(save);
  if (!ovo) return { ok: false, motivo: 'Nenhum ovo para chocar.' };
  // N422: ovo não-objeto ou sem espécie string válida não choca — sem criar
  // membro nem tocar no Codex. Ovo de Passe com elenco segue pelo pool.
  if (typeof ovo !== 'object') return { ok: false, motivo: 'Ovo inválido.' };
  const especieValida = typeof ovo.especie === 'string' && ovo.especie.trim().length > 0;
  const poolPasse = (ovo.tipo === 'ovoT5' || ovo.temporada)
    && (Array.isArray(ovo.elenco) && ovo.elenco.length > 0 || !ovo.especie);
  if (!especieValida && !poolPasse) return { ok: false, motivo: 'Ovo inválido: espécie ausente.' };
  const tier = tierDoOvo(ovo);
  const usarPoolPasse = (ovo.tipo === 'ovoT5' || ovo.temporada) && (Array.isArray(ovo.elenco) && ovo.elenco.length > 0 || !ovo.especie);
  const novo = usarPoolPasse
    ? abrirOvoPasse(ovo, rng)
    : {
        especie: ovo.especie,
        nivel: 1,
        xp: 0,
        tier,
        raridade: tier,
        estrelas: estrelasIniciais('ovo'),
        forma: ovo.forma || 'natural',
        ...(ovo.temporada ? { temporada: ovo.temporada } : {}),
        ...(ovo.evento ? { evento: ovo.evento } : {}),
        ...(ovo.origem === 'loja-torre-halloween' && ovo.evento ? { tierHW: tier, cadencia: 'sazonal' } : {}),
        ...(ovo.origem ? { origem: ovo.origem } : {}),
        ...(ehOvoImperatrizSemanal(ovo) ? {
          formaFase: 1, classe: NEBULIMPERATRIZ_CLASSE, elemento: 'fada', elementoSecundario: 'veneno',
          cadencia: 'semanal', exclusivoBanner: true, fonteBanner: 'semanal', arte: NEBULIMPERATRIZ_ARTE.fundoCinza,
        } : {}),
      };
  // Ovo da Reprodução já vem rolado; os demais rolam a chance de ovo ao chocar.
  if (ovo.origem === 'reproducao') aplicarMutacao(novo, { mutacao: mutacaoDe(ovo), shiny: ovo.shiny === true });
  else if (ehOvoBrilhanteCombate(ovo) || ehOvoBrilhanteSemanal(ovo) || ehOvoBrilhantePermanente(ovo)) aplicarMutacao(novo, { shiny: true });
  else aplicarMutacao(novo, rolarMutacao('ovo', rng));
  // N23 — toda unidade precisa nascer com uid (formação e relíquias buscam
  // por uid). Contador monotônico no save + índice na equipe: único por save,
  // sem consumir o rng do nascimento. Vale para os dois ramos (o uid de
  // abrirOvoPasse, quando existe, é substituído pelo do contador).
  {
    const n = (idle.nascimentos = (Math.max(0, Math.floor(Number(idle.nascimentos) || 0)) + 1));
    novo.uid = `ovo${n}_${idle.equipe.length}`;
  }
  idle.equipe.push(novo);
  registrarCodexEspecie(idle, novo.especie, { captura: true });
  avancarDiaria(idle, 'ovos', 1);
  return { ok: true, ovo, onirico: novo };
}

// ---- Vote e Ganhe (TopIdle 12h / IdleRank 24h) ----
export const PRECOS_LOJA_VOTO = Object.freeze({ diamantes: 2, ovo_evento: 3 });
export function tempoRestanteVoto(votos, portal, agoraMs = Date.now()) {
  const cd = portal === 'topidle' ? 12 * 3600000 : 24 * 3600000;
  const campo = portal === 'topidle' ? 'ultimoTopIdle' : 'ultimoIdleRank';
  return Math.max(0, cd - (agoraMs - (votos?.[campo] || 0)));
}
export function registrarVotoPortal(save, portal, agoraMs = Date.now()) {
  const idle = garantirEstadoIdle(save, agoraMs);
  const campo = portal === 'topidle' ? 'ultimoTopIdle' : 'ultimoIdleRank';
  if (tempoRestanteVoto(idle.votos, portal, agoraMs) > 0) {
    return { ok: false, motivo: 'Voto em recarga para esta plataforma.' };
  }
  idle.votos[campo] = agoraMs;
  // N461: normalizar o saldo para inteiro ≥ 0 antes de incrementar — saldo
  // corrompido (string não-numérica, NaN) voltava a concatenar ('abc1').
  idle.votos.voteCash = Math.max(0, Math.floor(Number(idle.votos.voteCash) || 0)) + 1;
  // N498 — totalVotos também precisa da normalização (N461): string '5'
  // concatenava ('51') e inflava o contador a cada voto.
  idle.votos.totalVotos = Math.max(0, Math.floor(Number(idle.votos.totalVotos) || 0)) + 1;
  return { ok: true, voteCash: idle.votos.voteCash };
}

export function resgatarLojaVoto(save, item) {
  const idle = garantirEstadoIdle(save);
  if (item === 'esferas') return { ok: false, motivo: 'Esferas de captura foram removidas da loja.' };
  const custo = PRECOS_LOJA_VOTO[item];
  // N461: normalizar o saldo para inteiro ≥ 0 antes da guarda/débito — saldo
  // corrompido virava NaN no débito e liberava compras infinitas.
  const saldo = Math.max(0, Math.floor(Number(idle.votos.voteCash) || 0));
  idle.votos.voteCash = saldo;
  if (!custo || saldo < custo) return { ok: false, motivo: 'Vote Cash insuficiente.' };
  // N432 — creditar ANTES de debitar (padrão N447/N463/N507/N509): carteira
  // congelada ou mochila não-extensível lançava depois do débito e o Vote
  // Cash se perdia sem recompensa. Diamantes também são normalizados para
  // número (string concatenava: '5' + 40 = '540'). O débito fica por último;
  // a normalização do saldo acima já provou que idle.votos é gravável.
  try {
    if (item === 'diamantes') {
      save.recompensas.diamantes = Math.max(0, Math.floor(Number(save.recompensas.diamantes) || 0)) + 40;
    }
    // N101 — Solarin é T5 (espécie T5 do tema astral, PASSE_CFG.temas): o ovo vendido carrega o tier.
    if (item === 'ovo_evento') mochilaOvosIdle(idle).push({ especie: 'Solarin', tier: 5, forma: 'abencoada', obtidoEm: Date.now() });
  } catch {
    return { ok: false, motivo: 'Não foi possível entregar a recompensa. Tente de novo.' };
  }
  idle.votos.voteCash = saldo - custo;
  return { ok: true };
}

function formatarEfeitoEvento(ev, padrao) {
  if (!ev) return padrao;
  if (ev.efeito) return ev.efeito;
  const partes = [];
  const drop = Math.round((ev.bonus?.drop || 0) * 100);
  const exp = Math.round((ev.bonus?.xp || ev.bonus?.captura || 0) * 100);
  if (drop > 0) partes.push(`+${drop}% Drop`);
  if (exp > 0) partes.push(`+${exp}% Bônus`);
  return partes.length ? partes.join(' · ') : padrao;
}

export function resumoEventosAtuais(agoraMs = Date.now()) {
  const ev = activeEvents(agoraMs);
  const r = raidAt(agoraMs);
  const restanteMin = r.aberto ? Math.max(1, Math.ceil((r.inicioMs + 60 * 60000 - agoraMs) / 60000)) : 0;
  const abreEmMin = !r.aberto ? Math.max(1, Math.ceil((r.proximoMs - agoraMs) / 60000)) : 0;
  const semanalBase = ev.semanal || { nome: 'Lua Prateada', efeito: '+10% XP' };
  const mensalBase = ev.mensal || { nome: 'Temporada Atual', efeito: 'Bônus mensal' };
  return {
    semanal: { ...semanalBase, efeito: formatarEfeitoEvento(semanalBase, '+10% Bônus Semanal') },
    mensal: { ...mensalBase, efeito: formatarEfeitoEvento(mensalBase, 'Bônus mensal') },
    raid: { ...r, restanteMin, abreEmMin },
    passMax: PASS_LEVELS,
    loginCiclo: LOGIN_CYCLE.length,
  };
}

export function registrarLogIdle(idle, texto, tipo = 'farm') {
  idle.logs.push({ ts: Date.now(), tipo, texto });
  if (idle.logs.length > 50) idle.logs.shift();
}

export {
  ESPECIES, PASS_LEVELS, passLevel, passRewardFor, passPremiumRewardFor, SPHERE_PRICE, GOLD,
  ganharXpPasse, comprarNivelPasse, infoPasse, premioNivel, trilhaPasse, infoLogin7Dias, LOGIN_7D_CATALOGO,
};
