import { ehShiny } from './regiao1-mutacao-regras.js';

// Progressão sem teto (Domador e Oníricos). Até o nível 20 a curva é idêntica à do núcleo (saves antigos no mesmo nível).
// A partir do nível 21 cresce de forma quadrática (+8*(n-20)^2) para evitar saltos rápidos (50 níveis em 10 min) e manter 150+ lento.
export const xpPara = (n) => {
  const lv = Math.max(1, Math.floor(Number(n) || 1));
  if (lv <= 20) return 30 + 10 * lv;
  const k = lv - 20;
  return 30 + 10 * lv + 8 * k * k;
};
export function xpTotal(n) {
  const lv = Math.max(1, Math.floor(Number(n) || 1));
  if (lv <= 1) return 0;
  const linear = 30 * (lv - 1) + 5 * (lv - 1) * lv;
  if (lv <= 21) return linear;
  const m = lv - 21; // soma de 8 * k^2 para k = 1..m
  return linear + (8 * m * (m + 1) * (2 * m + 1)) / 6;
}
export function nivelDe(xp) {                                               // inverso exato de xpTotal via busca binária
  const x = Math.max(0, Number(xp) || 0);
  let lo = 1;
  let hi = 1;
  while (xpTotal(hi) <= x) hi *= 2;
  while (lo + 1 < hi) {
    const mid = Math.floor((lo + hi) / 2);
    if (xpTotal(mid) <= x) lo = mid;
    else hi = mid;
  }
  return lo;
}
// Ritmo de nível v2 (dez/2026): acima do Nv.100 cada nível custa mais XP ganho, para subir mais
// devagar onde os números explodem. O XP guardado no save continua na unidade da tabela acima
// (xpPara/xpTotal), então nenhum save precisa ser reescrito: o nível e a barra ficam como estão
// e só o XP que entra daqui em diante rende menos. Custo real do nível n = xpPara(n) + 30 × (n − 100)².
// Fica ×1,41 no Nv.140, ×2,15 no Nv.200, ×2,90 no Nv.300 e ×3,10 no Nv.340.
export const RITMO_XP_CFG = { aPartirDe: 100, extraQuadratico: 30 };
export function fatorRitmoXp(n) {
  const lv = Math.max(1, Math.floor(Number(n) || 1));
  const j = lv - RITMO_XP_CFG.aPartirDe;
  return j > 0 ? 1 + (RITMO_XP_CFG.extraQuadratico * j * j) / xpPara(lv) : 1;
}
// XP de verdade que o nível n pede (o que a interface deve mostrar).
export const xpParaReal = (n) => Math.round(xpPara(n) * fatorRitmoXp(n));

// Soma XP preservando o excedente: sobe quantos níveis couberem e guarda o resto
export function aplicarXp(obj, xp) {
  // N456 — nivel/xp corrompidos no save ('x', negativo, fracionário) geravam
  // subiu NaN/negativo/fantasma e podiam derrubar o nível; coage antes de somar.
  const xpAtual = Math.max(0, Number(obj.xp) || 0);
  const nivelSalvo = Math.floor(Number(obj.nivel));
  const antes = nivelSalvo >= 1 ? nivelSalvo : nivelDe(xpAtual);
  let salvo = Math.max(xpAtual, xpTotal(antes));
  let ganho = Math.max(0, Math.round(Number(xp) || 0));
  let nivel = nivelDe(salvo);
  const ultimoSemRitmo = RITMO_XP_CFG.aPartirDe;
  while (ganho > 0) {
    if (nivel <= ultimoSemRitmo) {
      // Até o Nv.100 o custo é o da tabela: soma direta até a entrada do Nv.101.
      const teto = xpTotal(ultimoSemRitmo + 1);
      if (salvo + ganho <= teto) { salvo += ganho; ganho = 0; break; }
      ganho -= teto - salvo; salvo = teto; nivel = ultimoSemRitmo + 1;
      continue;
    }
    const f = fatorRitmoXp(nivel);
    const falta = xpTotal(nivel + 1) - salvo;
    if (ganho >= falta * f) { ganho -= falta * f; salvo += falta; nivel += 1; }
    else { salvo += ganho / f; ganho = 0; }
  }
  obj.xp = Math.floor(salvo);
  obj.nivel = nivelDe(obj.xp);
  const f = fatorRitmoXp(obj.nivel);
  return { antes, depois: obj.nivel, subiu: obj.nivel - antes, sobra: Math.round((obj.xp - xpTotal(obj.nivel)) * f), proximo: xpParaReal(obj.nivel) };
}
export const previsaoXp = (obj, xp) => { const c = { nivel: obj.nivel, xp: obj.xp }; return aplicarXp(c, xp); };

// Curva exclusiva do Domador (mais lenta que a dos Oníricos: Nv.10 exige 3.090 XP, mínimo >= 10 min de história + idle)
export const xpParaDomador = (n) => {
  const lv = Math.max(1, Math.floor(Number(n) || 1));
  const k = lv - 1;
  return 90 + 35 * k + 5 * k * k;
};
export function xpTotalDomador(n) {
  const lv = Math.max(1, Math.floor(Number(n) || 1));
  if (lv <= 1) return 0;
  const m = lv - 1;
  return 90 * m + (35 * (m - 1) * m) / 2 + (5 * (m - 1) * m * (2 * m - 1)) / 6;
}
export function nivelDomadorDe(xp) {
  const x = Math.max(0, Number(xp) || 0);
  let lo = 1;
  let hi = 1;
  while (xpTotalDomador(hi) <= x) hi *= 2;
  while (lo + 1 < hi) {
    const mid = Math.floor((lo + hi) / 2);
    if (xpTotalDomador(mid) <= x) lo = mid;
    else hi = mid;
  }
  return lo;
}

// Leitura única do protagonista; o saldo legado é apenas uma referência, sem regravar o save.
export function progressoDoDomador(save) {
  const saldo = (valor) => Number.isFinite(Number(valor)) ? Math.max(0, Number(valor)) : 0;
  const xpAtual = Math.max(saldo(save?.idle?.jogador?.xp), saldo(save?.recompensas?.xp));
  const nivel = nivelDomadorDe(xpAtual);
  const xpNecessario = xpParaDomador(nivel);
  const xpNoNivel = xpAtual - xpTotalDomador(nivel);
  const xpPct = Math.min(100, Math.round(xpNoNivel / xpNecessario * 100));
  return { nivel, xpAtual, xpNecessario, xpNoNivel, xpPct };
}

// Pontos de Vínculo afetam o XP ganho em combate.
export const multiplicadorXpDomador = (jogador) => 1 + (jogador?.atributos?.vin || 0) * 0.03;
export const multiplicadorOuroDomador = (jogador) => 1 + (jogador?.atributos?.sor || 0) * 0.03;

export function aplicarXpDomador(jogador, xp) {
  const saldo = Math.max(0, Number(jogador.xp) || 0);
  const antes = nivelDomadorDe(saldo);
  jogador.xp = saldo + Math.max(0, Math.round(Number(xp) || 0));
  const depois = nivelDomadorDe(jogador.xp);
  return { antes, depois, subiu: depois - antes, sobra: jogador.xp - xpTotalDomador(depois), proximo: xpParaDomador(depois) };
}

// Poções de XP (podem cair em combate, ser fabricadas na Oficina dos Reinos e vir de missões)
export const POCOES = {
  // A primeira vitória já entrega uma pequena: um degrau de XP no nível inicial (5).
  pocao_xp_p: { nome: 'Poção de XP pequena', icone: '🧪', xp: 80 },
  pocao_xp_m: { nome: 'Poção de XP média', icone: '⚗️', xp: 1100, maxNiveisPorDose: 2 },
  pocao_xp_g: { nome: 'Poção de XP grande', icone: '🍶', xp: 2600, maxNiveisPorDose: 4 },
};
// O teto usa o custo de N níveis completos, sem apagar o XP já dentro do nível.
export function xpEfetivoPocaoOnirico(obj, pocao, qtd = 1) {
  if (!pocao) return 0;
  const doses = Math.max(1, Math.floor(Number(qtd) || 1));
  if (!Number.isFinite(doses)) return 0;
  if (!pocao.maxNiveisPorDose) return pocao.xp * doses;
  let xp = Math.max(obj.xp || 0, xpTotal(obj.nivel));
  let nivel = nivelDe(xp);
  let recebido = 0;
  for (let i = 0; i < doses; i++) {
    const limite = xpTotal(nivel + pocao.maxNiveisPorDose) - xpTotal(nivel);
    // A curva é crescente: a partir daqui toda dose já usa o XP nominal.
    if (limite >= pocao.xp) return recebido + (doses - i) * pocao.xp;
    recebido += limite;
    xp += limite;
    nivel = nivelDe(xp);
  }
  return recebido;
}

export function rotuloXpPocaoOnirico(pocao) {
  const xp = pocao.xp.toLocaleString('pt-BR');
  return pocao.maxNiveisPorDose ? `Até ${xp} XP (máx. ${pocao.maxNiveisPorDose} níveis por dose)` : `+${xp} XP`;
}

// Regra oficial de uso das Poções de XP: sem limite diário (limitado pelo saldo), elegível para qualquer Onírico possuído (equipe/banco) no fluxo geral.
export const POCOES_XP_CFG = {
  usosPorDia: null,
  maxPorClique: 50,
  alvosElegiveis: 'qualquer_onirico',
  preservaExcedente: true,
  pocoes: POCOES,
};
// Faixas de nível das 12 regiões planejadas (configuráveis): cada região aumenta a dificuldade
export const REGIOES = [[1, 25], [20, 45], [40, 70], [65, 95], [90, 120], [115, 150], [145, 180], [175, 210], [205, 240], [235, 265], [260, 285], [280, 300]];
export const nivelDaRegiao = (r, t) => { const [a, b] = REGIOES[Math.max(0, Math.min(REGIOES.length - 1, r - 1))]; return Math.round(a + (b - a) * Math.max(0, Math.min(1, t))); };

// ---------- Classes dos Oníricos (separadas do elemento e do tier) ----------
export const CLASSES_ONIRICOS = {
  tanque:    { id: 'tanque',    nome: 'Tanque',    icone: '🛡️' },
  guerreiro: { id: 'guerreiro', nome: 'Guerreiro', icone: '⚔️' },
  mago:      { id: 'mago',      nome: 'Mago',      icone: '🔮' },
  assassino: { id: 'assassino', nome: 'Assassino', icone: '🗡️' },
  suporte:   { id: 'suporte',   nome: 'Suporte',   icone: '🕯️' },
};

import { LINHAGENS_REINOS } from './regiao1-kits-reinos.js';
import { FORMAS_LINHAGENS_REINOS } from '../formas-reinos.js';
import { dinossauroDoPasse } from './regiao1-dinossauros-dados.js';
import { efeitosMutacao } from './regiao1-mutacao-regras.js';

export const CLASSE_DA_ESPECIE = {
  // Exclusivos de Halloween
  Velalume: 'suporte',
  'Mortálio': 'mago',
  Abyssar: 'assassino',
  Abobrisco: 'tanque',
  Vitrarco: 'guerreiro',
  // Banner Semanal — Nebulimperatriz F5 (decisão do João 2026-12-05 01:55)
  Nebulimperatriz: 'suporte',
  // Cinco linhas iniciais (base, atual e evolução)
  Penumbrio: 'assassino', Noctarn: 'assassino', Noctarion: 'assassino',
  Brasinha: 'guerreiro', Ignavor: 'guerreiro', Ignaraz: 'guerreiro',
  Gotalume: 'mago', Vaelith: 'mago', Vaelirion: 'mago',
  Sementil: 'tanque', Brotavel: 'tanque', Florivel: 'tanque',
  Solinho: 'suporte', Solarin: 'suporte', 'Helíssio': 'suporte',
  // Outras espécies do catálogo e chefes de raid
  Lumivela: 'suporte', Cristalino: 'mago',
  'Titã de Cinza': 'tanque', 'Serpe do Abismo': 'assassino', 'Coroa Solar': 'mago',
  // Linhagens dos Reinos 01–02
  Fanalino: 'suporte', Cervomusgo: 'tanque', 'Cobrabúfalo': 'guerreiro', Tatuveludo: 'tanque', Xistolim: 'guerreiro',
  'Melifalcão': 'assassino', 'Lavândria': 'suporte', 'Calquélon': 'tanque', Vesprata: 'assassino', Colmeiro: 'tanque',
  Cerifogo: 'mago', 'Âmbarasa': 'guerreiro', 'Zunifaísca': 'assassino', Trovoresta: 'mago', Voltabelha: 'mago',
  'Falesário': 'guerreiro', Ventassol: 'suporte', Bronzelo: 'tanque', Latonhorn: 'guerreiro',
};

// Preenche as 50 linhagens dos Reinos 03–12 (formas base, intermediária e final) a partir de LINHAGENS_REINOS
for (const lin of LINHAGENS_REINOS) {
  CLASSE_DA_ESPECIE[lin.nome] = lin.classe;
  const formas = FORMAS_LINHAGENS_REINOS[lin.nome];
  if (formas?.base) CLASSE_DA_ESPECIE[formas.base] = lin.classe;
  if (formas?.final) CLASSE_DA_ESPECIE[formas.final] = lin.classe;
}

// Referência fora da Mini; a ficha da Mini usa a velocidade do motor de combate.
const VELOCIDADE_FICHA_BASE = Object.freeze({ assassino: 120, guerreiro: 110, suporte: 105, mago: 105, tanque: 90 });
export function velocidadeFichaOnirico(classe, nivel, estrelas = 1, baseClasseMini = true) {
  const base = !baseClasseMini && classe === 'guerreiro' ? 100 : Object.hasOwn(VELOCIDADE_FICHA_BASE, classe) ? VELOCIDADE_FICHA_BASE[classe] : 90;
  return Math.round(base + nivel * 1.2 + (estrelas - 1) * 1.5);
}

const ORDEM_CLASSES = ['guerreiro', 'mago', 'tanque', 'assassino', 'suporte'];
export function classeDaEspecie(especie) {
  if (!especie) return 'guerreiro';
  if (CLASSE_DA_ESPECIE[especie]) return CLASSE_DA_ESPECIE[especie];
  const classePasse = dinossauroDoPasse(especie)?.classe;
  if (classePasse) return classePasse;
  const h = [...String(especie)].reduce((a, c) => a + c.charCodeAt(0), 0);
  return ORDEM_CLASSES[h % ORDEM_CLASSES.length];
}
export const infoClasse = (classeOuEspecie) => CLASSES_ONIRICOS[classeOuEspecie] || CLASSES_ONIRICOS[classeDaEspecie(classeOuEspecie)];

// ---------- Tier (1 a 6): bônus direto sobre os atributos ----------
const clampInt = (v, min, max) => Math.max(min, Math.min(max, Math.floor(Number(v) || min)));
const r4 = (x) => Math.round(x * 10000) / 10000;

export const TIER_MIN = 1;
export const TIER_MAX = 6;
export const TIER_CFG = {
  min: TIER_MIN,
  max: TIER_MAX,
  ganhoPorTier: { hp: 0.15, atk: 0.15, def: 0.12 }, // mantido para compatibilidade
  // Bônus percentuais sobre HP, ATQ e DEF. Bônus de evento são somados a estes valores.
  bonusPorTier: {
    1: { hp: 0.10, atk: 0.10, def: 0.10 },
    2: { hp: 0.20, atk: 0.20, def: 0.20 },
    3: { hp: 0.30, atk: 0.30, def: 0.30 },
    4: { hp: 0.50, atk: 0.50, def: 0.50 },
    5: { hp: 0.80, atk: 0.80, def: 0.80 },
    // PROVISÓRIO — bónus do T6 (nova tier da Nebulimperatriz F5) ainda por
    // definir pelo João; segue a progressão 10/20/30/50/80 → 120.
    6: { hp: 1.20, atk: 1.20, def: 1.20 },
  },
};

export const BONUS_FORMA_CFG = {
  1: { hp: 0.00, atk: 0.00, def: 0.00 },
  // A DEF acompanha VIDA e ATQ na evolução (antes +10% e +22%, atrás dos +12% e +28%).
  2: { hp: 0.12, atk: 0.12, def: 0.12 }, // 2ª forma (Nv.41+)
  3: { hp: 0.28, atk: 0.28, def: 0.28 }, // 3ª forma (Nv.81+)
};

export function bonusForma(forma = 1) {
  const f = clampInt(forma, 1, 3);
  return { ...(BONUS_FORMA_CFG[f] || BONUS_FORMA_CFG[1]) };
}

const FORMA_DA_ESPECIE = {
  Penumbrio: 1, Noctarn: 2, Noctarion: 3,
  Brasinha: 1, Ignavor: 2, Ignaraz: 3,
  Gotalume: 1, Vaelith: 2, Vaelirion: 3,
  Sementil: 1, Brotavel: 2, Florivel: 3,
  Solinho: 1, Solarin: 2, 'Helíssio': 3,
};
for (const lin of LINHAGENS_REINOS) {
  const formas = FORMAS_LINHAGENS_REINOS[lin.nome];
  if (formas?.base) FORMA_DA_ESPECIE[formas.base] = 1;
  FORMA_DA_ESPECIE[lin.nome] = 2;
  if (formas?.final) FORMA_DA_ESPECIE[formas.final] = 3;
}

// formaFase salva tem precedência; formas antigas ainda são reconhecidas pelo nome da linhagem.
// Tier sazonal não participa desta inferência: ele já determina raridade/arte do evento.
export function formaEfetiva(especie, formaFase = null) {
  const informada = Number(formaFase);
  if (Number.isFinite(informada) && informada >= 1) return clampInt(informada, 1, 3);
  return FORMA_DA_ESPECIE[especie] || 1;
}

export function tierDe(m, cfg = TIER_CFG) {
  const bruto = m?.tier ?? m?.tierHW ?? (m?.inicial ? 1 : m?.raridade) ?? cfg.min;
  return clampInt(bruto, cfg.min, cfg.max);
}
export function bonusTier(tier, cfg = TIER_CFG) {
  const t = clampInt(tier, cfg.min, cfg.max);
  if (cfg.bonusPorTier?.[t]) {
    const b = cfg.bonusPorTier[t];
    return { hp: r4(b.hp), atk: r4(b.atk), def: r4(b.def) };
  }
  const k = t - 1;
  return { hp: r4(cfg.ganhoPorTier.hp * k), atk: r4(cfg.ganhoPorTier.atk * k), def: r4(cfg.ganhoPorTier.def * k) };
}

// ---------- Progressão histórica de 30 estrelas (5 faixas × 6 estrelas) ----------
export const ESTRELAS_MIN = 1;
export const ESTRELAS_MAX = 30;
export const FAIXAS_ESTRELAS = [
  { id: 'dourada',   nome: 'Dourada',   de: 1,  ate: 6,  cor: '#facc15' },
  { id: 'vermelha',  nome: 'Vermelha',  de: 7,  ate: 12, cor: '#ef4444' },
  { id: 'roxa',      nome: 'Roxa',      de: 13, ate: 18, cor: '#c084fc' },
  { id: 'laranja',   nome: 'Laranja',   de: 19, ate: 24, cor: '#fb923c' },
  { id: 'arco-iris', nome: 'Arco-íris', de: 25, ate: 30, cor: '#f472b6', arcoIris: true },
];

// Origem das estrelas, custos de evolução e valores de bônus configuráveis para balanceamento
export const ESTRELAS_CFG = {
  min: ESTRELAS_MIN,
  max: ESTRELAS_MAX,
  origem: {
    padrao: 1,
    inicial: 1,
    banner: 1,
    bannerHW: 1,
    ovo: 1,
    fontesEvolucao: ['fragmentos_miticos_torre_estrelas'],
  },
  custosPorFaixa: {
    dourada:     { fragmentos: 1, gold: 100 },
    vermelha:    { fragmentos: 2, gold: 250 },
    roxa:        { fragmentos: 3, gold: 500 },
    laranja:     { fragmentos: 5, gold: 1000 },
    'arco-iris': { fragmentos: 8, gold: 2000 },
  },
  // Ganho crescente e perceptível por estrela adicional (1★ = base +0%; cada estrela faz diferença real em combate).
  // A DEF ganha o mesmo que VIDA e ATQ (antes ganhava 80%).
  ganhoPorFaixa: {
    dourada:     { hp: 0.050, atk: 0.050, def: 0.050 }, // ★2..★6  (+25% em 6★)
    vermelha:    { hp: 0.060, atk: 0.060, def: 0.060 }, // ★7..★12
    roxa:        { hp: 0.070, atk: 0.070, def: 0.070 }, // ★13..★18
    laranja:     { hp: 0.080, atk: 0.080, def: 0.080 }, // ★19..★24
    'arco-iris': { hp: 0.100, atk: 0.100, def: 0.100 }, // ★25..★30
  },
};

export const estrelasIniciais = (origem = 'padrao', cfg = ESTRELAS_CFG) => clampInt(cfg.origem?.[origem] ?? cfg.origem?.padrao ?? 1, cfg.min, cfg.max);

export function faixaEstrela(estrelas = 1) {
  const n = clampInt(estrelas, ESTRELAS_MIN, ESTRELAS_MAX);
  const f = FAIXAS_ESTRELAS.find((x) => n >= x.de && n <= x.ate) || FAIXAS_ESTRELAS[0];
  return { ...f, estrelas: n, nivelNaFaixa: ((n - 1) % 6) + 1 };
}
export const corEstrela = (estrelas = 1) => faixaEstrela(estrelas).cor;
export function textoEstrelas(estrelas = 1) {
  const f = faixaEstrela(estrelas);
  return `${'★'.repeat(f.nivelNaFaixa)} (${f.estrelas}★ ${f.nome})`;
}

// Preserva estrelas de saves antigos (estrelas, stars ou star) quando o dado existir
export function estrelasDe(m, cfg = ESTRELAS_CFG) {
  const legado = m?.estrelas ?? m?.stars ?? m?.star;
  if (legado !== undefined && legado !== null && Number.isFinite(Number(legado)) && Number(legado) >= 1) {
    return clampInt(legado, cfg.min, cfg.max);
  }
  const origem = m?.inicial ? 'inicial' : m?.tierHW ? 'bannerHW' : 'padrao';
  return estrelasIniciais(origem, cfg);
}

export function bonusEstrelas(estrelas = 1, cfg = ESTRELAS_CFG) {
  const n = clampInt(estrelas, cfg.min, cfg.max);
  let hp = 0, atk = 0, def = 0;
  for (let s = 2; s <= n; s++) {
    const f = faixaEstrela(s);
    const g = cfg.ganhoPorFaixa?.[f.id] || { hp: 0, atk: 0, def: 0 };
    hp += g.hp || 0; atk += g.atk || 0; def += g.def || 0;
  }
  return { hp: r4(hp), atk: r4(atk), def: r4(def) };
}

export function bonusCombateIndividuo(m, cfgEstrelas = ESTRELAS_CFG, cfgTier = TIER_CFG) {
  if (!m) return {};
  const tier = tierDe(m, cfgTier), estrelas = estrelasDe(m, cfgEstrelas);
  const bt = bonusTier(tier, cfgTier), be = bonusEstrelas(estrelas, cfgEstrelas);
  const mut = efeitosMutacao(m);
  return {
    hp: r4(bt.hp + be.hp + mut.hp),
    atk: r4(bt.atk + be.atk + mut.atk),
    def: r4(bt.def + be.def + mut.def),
    _tier: tier,
    _estrelas: estrelas,
    _cadencia: m.cadencia || null,
    _formaFase: formaEfetiva(m.especie, m.formaFase),
    _jaTemTier: true,
    _jaTemEstrelas: true,
    ...(mut.vel || mut.cura ? { _mutacao: { vel: mut.vel, cura: mut.cura } } : {}),
  };
}

export function custoEvoluirEstrela(estrelasAtuais = 1, cfg = ESTRELAS_CFG, unidade = null) {
  const atual = clampInt(estrelasAtuais, cfg.min, cfg.max);
  if (atual >= cfg.max) return null;
  const prox = atual + 1, faixa = faixaEstrela(prox);
  const c = cfg.custosPorFaixa?.[faixa.id] || { fragmentos: 1, gold: 0 };
  const base = c.fragmentos || 0;
  const fragmentos = ehShiny(unidade) ? Math.ceil(base * 1.5) : base;
  return { de: atual, para: prox, faixa, fragmentos, gold: c.gold || 0 };
}

export const T6_INICIO_FRAGMENTOS = 5;

export function custoEvoluirEstrelaT6(estrelasAtuais, cfg = ESTRELAS_CFG, unidade = null) {
  if (estrelasAtuais < T6_INICIO_FRAGMENTOS) return null;
  const custo = custoEvoluirEstrela(estrelasAtuais, cfg, unidade);
  return custo ? { ...custo, gold: 0 } : null;
}

// Saldo de Fragmentos Míticos separado por tier.
export function fragmentosMiticosDe(save) {
  const idle = save?.idle || (save ? (save.idle = {}) : {});
  const f = idle.fragmentosMiticos && typeof idle.fragmentosMiticos === 'object' ? idle.fragmentosMiticos : {};
  for (let t = TIER_MIN; t <= TIER_MAX; t++) f[t] = Math.max(0, Math.floor(Number(f[t]) || 0));
  idle.fragmentosMiticos = f;
  return f;
}

export function evoluirEstrela(save, idx, cfg = ESTRELAS_CFG) {
  const m = save?.idle?.equipe?.[idx];
  if (!m) return { ok: false, motivo: 'Onírico inválido.' };
  const tier = tierDe(m), estrelas = estrelasDe(m, cfg);
  if (tier === 6 && estrelas < T6_INICIO_FRAGMENTOS) {
    return { ok: false, motivo: 'Até 5★, use uma cópia T6 livre da mesma espécie na Ficha.' };
  }
  const custo = tier === 6 ? custoEvoluirEstrelaT6(estrelas, cfg, m) : custoEvoluirEstrela(estrelas, cfg, m);
  if (!custo) return { ok: false, motivo: 'Estrelas no máximo (30★).' };
  const frags = fragmentosMiticosDe(save), gold = save.recompensas?.gold || 0;
  if (frags[tier] < custo.fragmentos) return { ok: false, motivo: `Faltam Fragmentos Míticos T${tier} (${frags[tier]}/${custo.fragmentos}).` };
  if (tier !== 6 && gold < custo.gold) return { ok: false, motivo: `Falta ouro (${custo.gold}g).` };
  frags[tier] -= custo.fragmentos;
  if (custo.gold) save.recompensas.gold = gold - custo.gold;
  m.estrelas = custo.para;
  m.tier = tier;
  return { ok: true, ...custo, tier, bonus: bonusEstrelas(m.estrelas, cfg) };
}

// Normaliza tier (1..5) e estrelas (1..30) na equipe preservando valores de saves antigos
export function migrarProgressaoOniricos(save, cfg = ESTRELAS_CFG) {
  let mudou = false;
  for (const m of save?.idle?.equipe || []) {
    const est = estrelasDe(m, cfg), t = tierDe(m);
    if (m.estrelas !== est) { m.estrelas = est; mudou = true; }
    if (m.tier !== t) { m.tier = t; mudou = true; }
  }
  return mudou;
}

