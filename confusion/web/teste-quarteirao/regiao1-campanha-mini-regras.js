import { verificarVagasReliquias } from './regiao1-bloqueio-vagas-reliquias.js';
import { fasesDoCapitulo, ultimaFaseDoCapitulo, numeroFaseEscondida, reconciliarCapitulosMini } from './regiao1-mini-capitulos.js';
export { FASES_POR_CAPITULO, fasesDoCapitulo, ultimaFaseDoCapitulo, numeroFaseEscondida } from './regiao1-mini-capitulos.js';
import { objetivoComposicaoMini } from './regiao1-mini-objetivo-time.js';
import { bonusFarmReliquias } from './regiao1-reliquias-farm.js';
// Campanha Mini (modo história no estilo Epic Seven) + contratos compartilhados de Energia e Essências.
// Regras 100% puras (sem DOM). Reaproveita REGIOES, LINHAGENS_REINOS, specChefeReino, ENCONTROS_ALTOS_AMBAR e resumoBatalha.
import { REGIOES, CLASSE_DA_ESPECIE, aplicarXp, aplicarXpDomador, multiplicadorXpDomador, multiplicadorOuroDomador } from './regiao1-progressao.js';
import { ARTE_DA_ESPECIE, ELEMENTO_DA_ESPECIE, ESPECIES } from '../species.js';
import { ELEMENTOS, NOME_ELEMENTO } from '../core.js';
import { CATALOGO_REGIOES } from './regiao1-regioes-regras.js';
import { LINHAGENS_REINOS, CHEFES_REINOS, CHEFES_REGIAO, specChefeReino } from './regiao1-kits-reinos.js';
import { ENCONTROS_ALTOS_AMBAR, CHEFES_R2 } from './regiao2-altos-ambar.js';
import { FORMAS_LINHAGENS_REINOS } from '../formas-reinos.js';
import { resolverEncontroCatalogo } from './regiao1-encontros-regras.js';
import { darPocao, talvezDoce } from './regiao1-halloween-regras.js';
import { OVOS_DROP_CFG, sortearOvo, premiarOvosBrilhantesDaVitoria } from './regiao1-ovos-regras.js';
import { ganharXpPasse } from './regiao1-passe-regras.js';
import { expDe, membrosFormacao } from './regiao1-exp-regras.js';
import * as EstrategiaRegras from './regiao1-estrategia-regras.js';
import {
  ESSENCIAS_PARES,
  parEssenciaDoElemento,
  essenciasDe,
  saldoEssencia,
  adicionarEssencia,
  consumirEssencia,
} from './regiao1-regras-sonho.js';

export {
  ESSENCIAS_PARES,
  parEssenciaDoElemento,
  essenciasDe,
  saldoEssencia,
  adicionarEssencia,
  consumirEssencia,
};

// ---- Sistema de Energia desativado (nenhum modo cobra ou bloqueia por energia; saves antigos continuam compatíveis) ----
export const ENERGIA_CFG = {
  ativa: false,
  semCusto: true,
  max: 120,
  intervaloMs: 6 * 60_000,
  ganhoPocao: 60,
  maxHistoricoBatalhas: 300,
};

export const ENERGIA_TEXTO_EXPLICATIVO = {
  titulo: 'Sem custo de Energia',
  resumo: 'Todos os modos (Campanha Mini, Torres Elementais, Torres Únicas e Calabouços) são livres e não consomem energia.',
  custos: [
    'Campanha Mini: 0 de energia (livre)',
    'Torres Elementais: 0 de energia (livre)',
    'Torres Únicas: 0 de energia (livre)',
    'Calabouços de Relíquias: 0 de energia (livre)',
  ],
};

export function energiaDe(save, agoraMs = Date.now()) {
  const idle = save?.idle || (save ? (save.idle = {}) : {});
  const tAgora = Number.isFinite(Number(agoraMs)) ? Math.floor(Number(agoraMs)) : Date.now();
  if (!idle.energia || typeof idle.energia !== 'object') {
    idle.energia = { atual: ENERGIA_CFG.max, max: ENERGIA_CFG.max, pocoes: 0, ultimoTickMs: tAgora };
  }
  const e = idle.energia;
  e.max = Math.max(ENERGIA_CFG.max, Math.floor(Number(e.max) || ENERGIA_CFG.max));
  e.pocoes = Math.max(0, Math.floor(Number(e.pocoes) || 0));
  e.atual = Math.max(0, Math.min(e.max, Number.isFinite(Number(e.atual)) ? Math.floor(Number(e.atual)) : e.max));
  if (!Number.isFinite(Number(e.ultimoTickMs)) || e.ultimoTickMs <= 0) e.ultimoTickMs = tAgora;

  if (e.atual >= e.max) {
    e.ultimoTickMs = tAgora;
  } else if (tAgora > e.ultimoTickMs) {
    const ganho = Math.floor((tAgora - e.ultimoTickMs) / ENERGIA_CFG.intervaloMs);
    if (ganho > 0) {
      e.atual = Math.min(e.max, e.atual + ganho);
      e.ultimoTickMs = e.atual >= e.max ? tAgora : e.ultimoTickMs + ganho * ENERGIA_CFG.intervaloMs;
    }
  }
  return e;
}

export const atualizarEnergia = (save, agoraMs = Date.now()) => energiaDe(save, agoraMs);

export function gastarEnergia(save, custo, agoraMs = Date.now()) {
  const e = energiaDe(save, agoraMs);
  void custo;
  return { ok: true, gasto: 0, atual: e.atual, max: e.max, semCustoEnergia: true };
}

export function darPocaoEnergia(save, qtd = 1) {
  const e = energiaDe(save);
  const n = Math.max(0, Math.floor(Number(qtd) || 0));
  e.pocoes += n;
  return e.pocoes;
}

export function usarPocaoEnergia(save, qtd = 1, agoraMs = Date.now(), cfg = ENERGIA_CFG) {
  const e = energiaDe(save, agoraMs);
  const n = Math.max(1, Math.floor(Number(qtd) || 1));
  if (e.pocoes < n) return { ok: false, motivo: 'Sem poção de energia na mochila.' };
  e.pocoes -= n;
  e.atual = Math.min(e.max, e.atual + n * cfg.ganhoPocao);
  if (e.atual >= e.max) e.ultimoTickMs = Math.floor(Number(agoraMs) || Date.now());
  return { ok: true, ganho: n * cfg.ganhoPocao, atual: e.atual, max: e.max, pocoesRestantes: e.pocoes };
}

// ---- Ganchos modulares (preenchidos por regiao1-reliquias-regras.js e regiao1-missoes-regras.js sem ciclos) ----
let _geradorReliquia = null;
let _ganchoMarco = null;
export function registrarGeradorReliquiaCampanha(fn) { _geradorReliquia = typeof fn === 'function' ? fn : null; }
export function registrarGanchoMarcoCampanha(fn) { _ganchoMarco = typeof fn === 'function' ? fn : null; }

const CONJUNTO_POR_PAR = {
  ignea: 'furia',
  mares: 'impeto',
  verde: 'vigor',
  mineral: 'muralha',
  solar: 'precisao',
  sombria: 'sanguessuga',
};

// N512 — mochila.ovos precisa ser array antes do push: string corrompida
// sobrevive ao ||= e lança no prêmio de ovo (depois da vitória marcada).
// Mesmo padrão de enfileirarOvoLojaHW (regiao1-halloween-regras.js:194);
// mochila não-objeto também é reconstruída.
function mochilaOvosMini(save) {
  const idle = (save.idle ||= {});
  const mochila = (idle.mochila && typeof idle.mochila === 'object' && !Array.isArray(idle.mochila))
    ? idle.mochila
    : (idle.mochila = {});
  if (!Array.isArray(mochila.ovos)) mochila.ovos = [];
  return mochila.ovos;
}

function garantirBolsaReliquiasBasica(save) {
  const idle = save?.idle || (save ? (save.idle = {}) : {});
  if (!idle.reliquias || typeof idle.reliquias !== 'object') {
    idle.reliquias = { bolsa: [], equipadas: {}, predefinicoes: {}, capacidade: 200, poReforco: 0, seq: 0 };
  }
  idle.reliquias.bolsa ||= [];
  idle.reliquias.equipadas ||= {};
  idle.reliquias.predefinicoes ||= {};
  idle.reliquias.capacidade = Math.max(200, Math.floor(Number(idle.reliquias.capacidade) || 200));
  idle.reliquias.poReforco = Math.max(0, Math.floor(Number(idle.reliquias.poReforco) || 0));
  idle.reliquias.seq = Math.max(0, Math.floor(Number(idle.reliquias.seq) || 0));
  return idle.reliquias;
}

export function concederReliquiaCampanha(save, { elemento = 'planta', raridade = 'comum', parte = null, conjunto = null, fonte = 'campanha-mini', rng = Math.random } = {}) {
  if (_geradorReliquia) {
    return _geradorReliquia(save, { elemento, raridade, parte, conjunto, fonte, rng });
  }
  const rel = garantirBolsaReliquiasBasica(save);
  if (rel.bolsa.length >= rel.capacidade) return { ok: false, motivo: 'Bolsa de relíquias cheia.', lotada: true };
  rel.seq += 1;
  // N425: o id precisa ser único na bolsa — avança o seq enquanto o id já
  // estiver em uso (mesmo padrão de fundirReliquias / invocarReliquiasOuro).
  while (rel.bolsa.some((it) => it?.id === `rel_${rel.seq}`)) rel.seq += 1;
  const partes = ['coroa', 'amuleto', 'anel', 'talisma'];
  const p = parte || partes[(rel.seq - 1) % partes.length];
  const conj = conjunto || CONJUNTO_POR_PAR[parEssenciaDoElemento(elemento)] || 'cacador';
  const principal = p === 'coroa' ? { attr: 'vida_flat', base: 45, porNivel: 12 }
    : p === 'amuleto' ? { attr: 'ataque_flat', base: 14, porNivel: 4 }
      : p === 'anel' ? { attr: 'ataque_pct', base: 0.04, porNivel: 0.015 }
        : { attr: 'velocidade', base: 4, porNivel: 1.4 };
  const item = {
    id: `rel_${rel.seq}`,
    parte: p,
    conjunto: conj,
    elemento,
    raridade,
    reforco: 0,
    principal,
    secundarios: [],
    trancada: false,
    fonte,
  };
  rel.bolsa.push(item);
  return { ok: true, reliquia: item };
}

// ---- Catálogo da Campanha Mini: 12 capítulos × 10 fases + 1 fase escondida ----
// +100 por etapa regular, sem reiniciar entre capítulos; a escondida usa
// o valor da última etapa e não conta na trilha principal.
export function ouroDaFaseMini(fase, save, modalidade = 'primeira') {
  let anteriores = 0;
  for (let cap = 1; cap < fase.capitulo; cap++) anteriores += fasesDoCapitulo(cap);
  const base = 1000 + (anteriores + Math.min(fase.numero, fasesDoCapitulo(fase.capitulo)) - 1) * 100;
  // Preserva a proporção histórica de farm vs. vitória inicial por tipo.
  let fatia = 1;
  if (modalidade === 'repetir') fatia = fase.tipo === 'normal' ? 1 / 2 : fase.tipo === 'elite' ? 1 / 4 : 1 / 6;
  if (modalidade === 'rapida') {
    const ondas = (fase.ondas?.length || 2) >= 3 ? 1.15 : 1;
    fatia = (fase.tipo === 'normal' || fase.tipo === 'elite' ? 1 / 2 : 1 / 6) / ondas;
  }
  return Math.round(base * fatia * multiplicadorOuroDomador(save?.idle?.jogador));
}

export const CAMPANHA_MINI_CFG = {
  capitulos: 12,
  energiaPorTipo: { normal: 0, elite: 0, chefe: 0, escondida: 0 },
  ticketsPorCapitulo: 10,
  ticketsSemanaisCada: 3,
  ticketsSemanaisQtd: 10,
  coordenadasPadrao: [
    [10, 74], [20, 62], [30, 70], [40, 50], [49, 36],
    [58, 52], [68, 66], [77, 46], [85, 32], [92, 54],
  ],
  coordenadaEscondida: [62, 20],
};

const CLASSES_CONDICAO = ['guerreiro', 'tanque', 'mago', 'assassino', 'suporte'];
const ROTULO_CLASSE = { guerreiro: 'Guerreiro', tanque: 'Tanque', mago: 'Mago', assassino: 'Assassino', suporte: 'Suporte' };
const ESPECIES_R1_SELVAGENS = ['Fanalino', 'Cervomusgo', 'Cobrabúfalo', 'Tatuveludo', 'Xistolim'];
const ELEMENTOS_R1 = new Set(['inseto', 'planta', 'agua', 'terra', 'pedra']);

function specChefeRegiao(nome, nivel, arte) {
  const c = CHEFES_REGIAO.find((x) => x.nome === nome);
  const visual = arte ? { arte } : {};
  return c ? [c.nome, nivel, c.elemento, { chefe: true, nome: c.nome, bonus: { ...c.bonus }, ...visual }] : [nome, nivel, undefined, { chefe: true, nome, ...visual }];
}

export const ESPECIES_CAPITULO_2 = [...new Set(ENCONTROS_ALTOS_AMBAR.map((e) => e.especie))];

// Só a Mini troca os visitantes do Vale pela fauna de Altos do Âmbar.
// Mantém as mesmas vagas e escolhe alternativas previsíveis, sem duplicar a onda.
const SUBSTITUTOS_FAUNA_MINI_CAP2 = {
  Fanalino: ['Lavândria', 'Ventassol'],
  Cervomusgo: ['Colmeiro', 'Bronzelo', 'Calquélon'],
  Xistolim: ['Calquélon', 'Falesário', 'Latonhorn'],
  'Cobrabúfalo': ['Latonhorn', 'Âmbarasa', 'Falesário'],
};
function faunaMiniCap2(onda) {
  const usados = new Set(onda.map(([nome]) => nome));
  return onda.map((entrada) => {
    const [nome, nivel, , op] = entrada;
    const novo = !op?.chefe && SUBSTITUTOS_FAUNA_MINI_CAP2[nome]?.find((esp) => !usados.has(esp));
    if (!novo) return entrada;
    usados.add(novo);
    return [novo, nivel, ELEMENTO_DA_ESPECIE[novo], op];
  });
}


function condicaoTerceiraEstrela(cap, faseNum, elementoRegiao) {
  const semente = cap * 13 + faseNum * 7;
  const tipoIdx = semente % 3;
  if (tipoIdx === 0) {
    const cls = CLASSES_CONDICAO[semente % CLASSES_CONDICAO.length];
    return { tipo: 'classe', valor: cls, minimo: 1, texto: `Levar ao menos 1 ${ROTULO_CLASSE[cls]} na equipe` };
  }
  if (tipoIdx === 1) {
    const elsCap2 = ['fogo', 'eletrico', 'voador', 'aco'];
    const elsNovosReino = [...new Set(LINHAGENS_REINOS.filter((l) => l.reino === cap && !ELEMENTOS_R1.has(l.elemento)).map((l) => l.elemento))];
    const el = cap === 2
      ? elsCap2[faseNum % elsCap2.length]
      : (cap >= 3 && elsNovosReino.length ? elsNovosReino[faseNum % elsNovosReino.length] : elementoRegiao);
    if (cap === 1 && el === 'planta') return { tipo: 'elemento', valor: el, minimo: 1, texto: 'Levar pelo menos 1 Onírico do elemento Planta na equipe' };
    return { tipo: 'elemento', valor: el, minimo: 2, texto: `Levar ao menos 2 Oníricos do elemento ${NOME_ELEMENTO[el] || el}` };
  }
  return { tipo: 'suprema', valor: 1, minimo: 1, texto: 'Usar a quarta habilidade (Suprema) pelo menos uma vez na batalha' };
}

function nomeFormaDoReino(especie, forma = 1) {
  if (especie === 'Ignavor') {
    return forma === 1 ? 'Brasinha' : forma === 3 ? 'Ignaraz' : 'Ignavor';
  }
  const f = FORMAS_LINHAGENS_REINOS[especie];
  if (!f) return especie;
  return forma === 1 ? f.base : forma === 3 ? f.final : especie;
}

function montarInimigosFase(cap, faseNum, nivel, tipo, elementoRegiao) {
  if (tipo === 'chefe') {
    const chefe = specChefeReino(cap, nivel);
    if (cap === 2) {
      return [
        chefe,
        ['Colmeiro', Math.max(1, nivel - 2), ELEMENTO_DA_ESPECIE.Colmeiro || 'inseto', { forma: 2 }],
        ['Vesprata', Math.max(1, nivel - 2), ELEMENTO_DA_ESPECIE.Vesprata || 'aco', { forma: 2 }],
      ];
    }
    const pool = cap === 1 ? ESPECIES_R1_SELVAGENS : LINHAGENS_REINOS.filter((l) => l.reino === cap).map((l) => l.nome);
    const r1 = pool[0] || 'Fanalino';
    const r2 = pool[1 % pool.length] || r1;
    const formaRef = cap === 1 ? 1 : nivel <= 40 ? 1 : nivel <= 80 ? 2 : 3;
    return [
      chefe,
      [r1, Math.max(1, nivel - 2), ELEMENTO_DA_ESPECIE[r1] || elementoRegiao, { forma: formaRef }],
      [r2, Math.max(1, nivel - 2), ELEMENTO_DA_ESPECIE[r2] || elementoRegiao, { forma: formaRef }],
    ];
  }

  if (cap === 2) {
    // Capítulo 2 usa todas as 18 linhagens selvagens reais de Altos do Âmbar: formas 01 nas fases iniciais e 02 nas finais
    if (faseNum === 3) {
      const ch = CHEFES_R2.BOSS_R2_FERROADA;
      return [
        specChefeRegiao(ch.nome, nivel + 1, ch.sprite.replace(/^\.\.\/\.\.\/\.\.\//, '')),
        ...ch.reforcos.map((esp) => [esp, nivel - 1, ELEMENTO_DA_ESPECIE[esp], { forma: 1 }]),
      ];
    }
    if (faseNum === 5) {
      const ch = CHEFES_R2.BOSS_R2_MATRIARCA;
      return [
        specChefeRegiao(ch.nome, nivel + 2, ch.sprite.replace(/^\.\.\/\.\.\/\.\.\//, '')),
        ...ch.reforcos.map((esp) => [esp, nivel, ELEMENTO_DA_ESPECIE[esp], { forma: 2 }]),
      ];
    }
    if (faseNum === 8) {
      const ch = CHEFES_R2.BOSS_R2_SENTINELA;
      return [
        specChefeRegiao(ch.nome, nivel + 2, ch.sprite.replace(/^\.\.\/\.\.\/\.\.\//, '')),
        ...ch.reforcos.map((esp) => [esp, nivel, ELEMENTO_DA_ESPECIE[esp], { forma: 2 }]),
      ];
    }
    if (tipo === 'escondida') {
      const ch = CHEFES_R2.BOSS_R2_SENTINELA;
      return [
        specChefeRegiao(ch.nome, nivel + 2, ch.sprite.replace(/^\.\.\/\.\.\/\.\.\//, '')),
        ['Voltabelha', nivel, ELEMENTO_DA_ESPECIE.Voltabelha, { forma: 2 }],
        ['Latonhorn', nivel, ELEMENTO_DA_ESPECIE.Latonhorn, { forma: 2 }],
      ];
    }
    const idxCap2 = { 1: 0, 2: 3, 4: 6, 6: 9, 7: 12, 9: 15 };
    const offset = idxCap2[faseNum] ?? ((faseNum - 1) * 3);
    const forma = faseNum <= 4 ? 1 : 2;
    const esp1 = ESPECIES_CAPITULO_2[offset % ESPECIES_CAPITULO_2.length];
    const esp2 = ESPECIES_CAPITULO_2[(offset + 1) % ESPECIES_CAPITULO_2.length];
    const esp3 = ESPECIES_CAPITULO_2[(offset + 2) % ESPECIES_CAPITULO_2.length];
    return [esp1, esp2, esp3].map((esp, i) => [
      esp,
      Math.max(21, nivel - (i === 2 ? 1 : 0)),
      ELEMENTO_DA_ESPECIE[esp] || 'inseto',
      { forma },
    ]);
  }

  if (cap === 1) {
    const a = ESPECIES_R1_SELVAGENS[(faseNum - 1) % ESPECIES_R1_SELVAGENS.length];
    const b = ESPECIES_R1_SELVAGENS[faseNum % ESPECIES_R1_SELVAGENS.length];
    const c = ESPECIES_R1_SELVAGENS[(faseNum + 2) % ESPECIES_R1_SELVAGENS.length];
    const forma = 1;
    if (tipo === 'elite' || tipo === 'escondida') {
      return [
        resolverEncontroCatalogo({ especie: a, nivel: nivel + 1, formaCadastrada: forma }, { regiao: 1 }),
        resolverEncontroCatalogo({ especie: b, nivel, formaCadastrada: forma }, { regiao: 1 }),
        resolverEncontroCatalogo({ especie: c, nivel, formaCadastrada: forma }, { regiao: 1 }),
      ].map((x) => [x.especie, x.nivel, x.elemento, { forma: x.forma, ...(tipo === 'elite' ? { elite: true } : {}) }]);
    }
    return [
      [a, nivel, ELEMENTO_DA_ESPECIE[a] || 'planta', { forma }],
      [b, Math.max(1, nivel - 1), ELEMENTO_DA_ESPECIE[b] || 'inseto', { forma }],
    ];
  }

  // Reinos 3–12: prioriza os elementos novos de cada reino antes dos elementos antigos da R1
  const linhagens = LINHAGENS_REINOS
    .filter((l) => l.reino === cap)
    .sort((a, b) => Number(ELEMENTOS_R1.has(a.elemento)) - Number(ELEMENTOS_R1.has(b.elemento)));
  const forma = nivel <= 40 ? 1 : nivel <= 80 ? 2 : 3;
  const pick = (i) => {
    const lin = linhagens[(faseNum + i - 1) % linhagens.length];
    const nome = nomeFormaDoReino(lin.nome, forma);
    return [nome, Math.max(1, nivel - (i === 0 ? 0 : 1)), lin.elemento, { forma, ...(i === 0 && tipo === 'elite' ? { elite: true } : {}) }];
  };
  return tipo === 'elite' || tipo === 'escondida' ? [pick(0), pick(1), pick(2)] : [pick(0), pick(1)];
}

// Calibração auditada em 300 lutas/fase por inicial (Cap. 1) via fonte única tools/simular_iniciais_cap1.mjs
// (time realista de 4 Oníricos das 10 invocações grátis + Azazel + curva de XP Campanha/Idle AFK):
// 1-1..1-3 >=95% para CADA um dos 5 iniciais, 1-4..1-7 ~85%, 1-8..1-10 ~70%.
// 1-1 é uma introdução solo: mantém a formação e sobe os níveis gradualmente.
// Os adversários F1 estão nos Nv.2–3, com ataque reduzido para preservar a estreia solo.
// Da 1-2 em diante vale o time de 4.
export const CALIBRACAO_ONDAS_CAP1 = {
  1: { qtds: [1, 2], nvs: [2, 3], especies: [['Tatuveludo'], ['Olarinho', 'Tatuveludo']], bonus: { atk: -0.55 }, bonusPorVaga: { '1:1': { atk: -0.8, hp: -0.25 } } },
  2: { qtds: [2, 2], nvs: [6, 7], especies: [['Salinho', 'Pexinho'], ['Hortinha', 'Coralito']], bonus: { atk: -0.12, hp: -0.06 } },
  3: { qtds: [2, 3], nvs: [6, 7], especies: [['Peninha', 'Vermelita'], ['Cindrinha', 'Peninha', 'Vermelita']], bonus: { atk: -0.22, hp: -0.10 } },
  4: { qtds: [2, 2, 3], nvs: [8, 9, 10], especies: [['Manguito', 'Mentinho'], ['Mentinho', 'Manguito'], ['Manguito', 'Mentinho', 'Mentinho']] },
  5: { qtds: [2, 2, 3], nvs: [11, 12, 13], especies: [['Fendita', 'Salinho'], ['Peninha', 'Mentinho'], ['Tatuveludo', 'Cindrinha', 'Manguito']] },
  6: { qtds: [2, 2, 3], nvs: [15, 16, 17], especies: [['Olarinho', 'Tatuveludo'], ['Fendita', 'Barrinho'], ['Tatuveludo', 'Olarinho', 'Fendita']] },
  7: { qtds: [2, 2, 3], nvs: [16, 17, 19], especies: [['Mantinha', 'Hortinha'], ['Salinho', 'Nacarito'], ['Coralito', 'Pexinho', 'Mantinha']] },
  8: { qtds: [2, 3, 3], nvs: [19, 21, 22], especies: [['Brasito', 'Peninha'], ['Vermelita', 'Cindrinha', 'Peninha'], ['Brasito', 'Magmita', 'Vermelita']] },
  9: { qtds: [2, 3, 3], nvs: [21, 23, 24], especies: [['Mentinho', 'Manguito'], ['Manguito', 'Mentinho', 'Mentinho'], ['Mentinho', 'Manguito', 'Manguito']] },
  10: { qtds: [2, 3, 3], nvs: [23, 24, 24], especies: [['Xistolim', 'Cervomusgo'], ['Cervomusgo', 'Fanalino', 'Xistolim'], ['CHEFE', 'Xistolim', 'Cervomusgo']] },
};

// Calibração dos Capítulos 2–12 refeita em dez/2026 para o balanço de defesa v2 (curva única de
// atributos + defesa percentual), no motor real da Mini: scripts/calibrar_capitulos_mini_v2.mjs.
// Alvo: o perfil ATRASADO (uma forma, um tier e uma estrela abaixo do perfil oficial, metade das
// relíquias) bate as metas oficiais: fases 1–3 95%, 4–7 85%, 8–9 70%, chefe 70%. O perfil oficial
// fica acima delas. Refeita sem o golpe do Domador (ele só dá pontos e passiva, sem agir na luta).
// Valores anteriores (curva por classe + defesa subtrativa) no histórico do git.
export const CALIBRACAO_CAPITULOS_2_12 = {
  2:  { inicio:  0.19, meio:  0.01, fim:  0.24, chefe:  0.49 },
  3:  { inicio:  0.57, meio:  0.41, fim:  0.97, chefe:  1.13 },
  4:  { inicio:  1.28, meio:  1.33, fim:  2.47, chefe:  2.83 },
  5:  { inicio:  1.13, meio:  1.05, fim:  2.22, chefe:  2.62 },
  6:  { inicio:  0.95, meio:  1.30, fim:  2.75, chefe:  3.61 },
  7:  { inicio:  1.23, meio:  1.51, fim:  3.49, chefe:  4.43 },
  8:  { inicio:  1.91, meio:  2.17, fim:  3.97, chefe:  4.96 },
  9:  { inicio:  2.22, meio:  1.94, fim:  3.79, chefe:  4.35 },
  10: { inicio:  1.43, meio:  1.58, fim:  3.11, chefe:  3.51 },
  11: { inicio:  1.61, meio:  1.68, fim:  2.98, chefe:  3.36 },
  12: { inicio:  1.76, meio:  1.51, fim:  2.70, chefe:  3.44 },
};

function aplicarCalibracaoCap2a12(ondas, cap, faseNum, tipo) {
  const cfg = CALIBRACAO_CAPITULOS_2_12[cap];
  if (!cfg || tipo === 'escondida') return ondas;
  const bVal = faseNum <= 3 ? cfg.inicio : faseNum <= 7 ? cfg.meio : faseNum <= 9 ? cfg.fim : cfg.chefe;
  return ondas.map((onda) => onda.map(([nome, nv, el, op]) => {
    const baseOp = op || {};
    const baseB = baseOp.bonus || {};
    const scale = baseOp.chefe ? 0.65 : 1;
    const bonus = {
      ...baseB,
      hp: Number(Math.max(-0.5, (baseB.hp || 0) + bVal * scale).toFixed(3)),
      atk: Number(Math.max(-0.5, (baseB.atk || 0) + bVal * 0.85 * scale).toFixed(3)),
      def: Number(Math.max(-0.5, (baseB.def || 0) + bVal * 0.5 * scale).toFixed(3)),
    };
    return [nome, nv, el, { ...baseOp, bonus }];
  }));
}

function montarOndasFase(cap, faseNum, nivel, tipo, elementoRegiao) {
  if (cap === 1 && tipo !== 'escondida' && CALIBRACAO_ONDAS_CAP1[faseNum]) {
    const cfg = CALIBRACAO_ONDAS_CAP1[faseNum];
    // O Capítulo 1 usa formas base; o Guardião mantém a entrada própria.
    const forma = 1;
    return cfg.qtds.map((qtd, w) => {
      const nv = cfg.nvs[w];
      const ehFinal = w === cfg.qtds.length - 1;
      const lista = [];
      for (let k = 0; k < qtd; k++) {
        if (ehFinal && tipo === 'chefe' && k === 0) {
          lista.push(specChefeReino(1, nv));
        } else {
          const sp = cfg.especies?.[w]?.[k] || ESPECIES_R1_SELVAGENS[(faseNum + w * 2 + k) % ESPECIES_R1_SELVAGENS.length];
          const el = ELEMENTO_DA_ESPECIE[sp] || elementoRegiao;
          const bonusVaga = cfg.bonusPorVaga?.[`${w}:${k}`];
          lista.push([sp, nv, el, { forma, ...(cfg.bonus || bonusVaga ? { bonus: { ...cfg.bonus, ...bonusVaga } } : {}), ...(ehFinal && tipo === 'elite' && k === 0 ? { elite: true } : {}) }]);
        }
      }
      return lista;
    });
  }
  const ondaFinal = montarInimigosFase(cap, faseNum, nivel, tipo, elementoRegiao);
  const totalOndas = !tipo || tipo === 'normal' ? (faseNum <= 3 ? 2 : 3) : 3;
  const poolCap = cap === 1
    ? ESPECIES_R1_SELVAGENS
    : cap === 2
      ? ESPECIES_CAPITULO_2
      : LINHAGENS_REINOS.filter((l) => l.reino === cap).map((l) => l.nome);
  const formaBase = cap === 1 ? 1 : (nivel <= 40 ? 1 : nivel <= 80 ? 2 : 3);
  const criarMob = (offset, deltaNv) => {
    const raw = poolCap[(faseNum * 3 + offset) % poolCap.length] || 'Fanalino';
    const nome = cap >= 3 ? nomeFormaDoReino(raw, formaBase) : raw;
    const el = ELEMENTO_DA_ESPECIE[nome] || ELEMENTO_DA_ESPECIE[raw] || elementoRegiao;
    return [nome, Math.max(1, nivel - deltaNv), el, { forma: formaBase }];
  };
  const onda1 = [criarMob(0, 2), criarMob(1, 2)];
  const bruto = totalOndas === 2
    ? [onda1, ondaFinal]
    : [onda1, [criarMob(2, 1), criarMob(3, 1), criarMob(4, 2)], ondaFinal];
  const ondasRegionais = cap === 2 ? bruto.map(faunaMiniCap2) : bruto;
  return cap >= 2 ? aplicarCalibracaoCap2a12(ondasRegionais, cap, faseNum, tipo) : ondasRegionais;
}

// Visitas temáticas em vagas já existentes. A Mini não vira fonte de ovos
// nem cria encontros AFK/Endless de espécies reservadas a outros modos.
const VISITAS_MINI = Object.freeze({
  '11-6': { onda: 1, vaga: 2, especie: 'Mortálio' },
  '12-7': { onda: 0, vaga: 0, especie: 'Vaelirion' },
});
function inserirVisitaMini(id, ondas) {
  const visita = VISITAS_MINI[id];
  if (!visita) return ondas;
  const { onda, vaga, especie } = visita;
  const anterior = ondas[onda]?.[vaga];
  if (!anterior || anterior[3]?.chefe || !ARTE_DA_ESPECIE[especie]) return ondas;
  const [especieOriginal, nivel, elementoOriginal, op] = anterior;
  // Só substitui um oponente duplicado: o ovo continua podendo vir de
  // um Onírico realmente enfrentado, com o mesmo peso e ordem anteriores.
  if (!ondas.some((grupo, i) => grupo.some((u, j) =>
    (i !== onda || j !== vaga) && u[0] === especieOriginal))) return ondas;
  ondas[onda][vaga] = [especie, nivel, ELEMENTO_DA_ESPECIE[especie], {
    ...op, especieFixa: true, visitaMini: { especieOriginal, elementoOriginal },
  }];
  return ondas;
}

// Esta lista descreve as ondas de combate; não altera o elemento do baú,
// da essência do capítulo nem o pool (distinto) usado para caçadas e Endless.
export function elementosCombatidosCapituloMini(capitulo) {
  const cap = CAPITULOS_CAMPANHA_MINI.find((c) => c.capitulo === capitulo);
  if (!cap) return [];
  const ocorrencias = new Map();
  for (const fase of cap.fases) for (const onda of fase.ondas) {
    for (const [especie, , elemento] of onda) {
      const tipos = new Set([elemento || ELEMENTO_DA_ESPECIE[especie], ESPECIES[especie]?.elementoSecundario]);
      for (const el of tipos) if (ELEMENTOS.includes(el)) ocorrencias.set(el, (ocorrencias.get(el) || 0) + 1);
    }
  }
  return [...ocorrencias.keys()].sort((a, b) => ocorrencias.get(b) - ocorrencias.get(a)
    || ELEMENTOS.indexOf(a) - ELEMENTOS.indexOf(b));
}

function visitasDaFaseMini(fase) {
  return new Set((fase.ondas || []).flat().filter((i) => i?.[3]?.visitaMini).map((i) => i[0]));
}
function especieOvoMini(inimigo) {
  return Array.isArray(inimigo)
    ? (inimigo[3]?.visitaMini?.especieOriginal ?? inimigo[0])
    : inimigo?.especie;
}
const elementoReliquiaDoEncontroMini = (inimigo) =>
  inimigo?.[3]?.visitaMini?.elementoOriginal ?? inimigo?.[2];
function resumoSemOvosDeVisitasMini(resumo, visitas) {
  if (!visitas.size || !Array.isArray(resumo?.shiniesDerrotados)) return resumo;
  return { ...resumo, shiniesDerrotados: resumo.shiniesDerrotados.filter((u) => !visitas.has(u.especie)) };
}

export const CAPITULOS_CAMPANHA_MINI = REGIOES.map((faixa, idx) => {
  const cap = idx + 1;
  const regInfo = CATALOGO_REGIOES[idx];
  const chefeReino = CHEFES_REINOS.find((c) => c.reino === cap);
  const elemento = cap === 1 ? (regInfo?.chefe?.elemento || 'planta') : (chefeReino?.elemento || regInfo?.chefe?.elemento || 'neutro');
  const [nvMin, nvMax] = faixa;
  const totalFases = fasesDoCapitulo(cap);
  const fases = [];
  for (let num = 1; num <= totalFases; num++) {
    const tipo = num === 5 ? 'elite' : num === totalFases ? 'chefe' : 'normal';
    const nivel = Math.round(nvMin + ((nvMax - nvMin) * (num - 1)) / (totalFases - 1));
    const id = `${cap}-${num}`;
    const coords = CAMPANHA_MINI_CFG.coordenadasPadrao;
    const [x, y] = coords[num - 1] || coords[coords.length - 1];
    const nomeEspecialCap2 = cap === 2
      ? (num === 3 ? '2-3 · Ferroada Rubra' : num === 5 ? '2-5 · Matriarca de Resina' : num === 8 ? '2-8 · Sentinela de Geoda' : num === 10 ? '2-10 · Rainha da Colmeia Dourada' : null)
      : null;
    const ondas = inserirVisitaMini(id, montarOndasFase(cap, num, nivel, tipo, elemento));
    fases.push({
      id,
      capitulo: cap,
      numero: num,
      escondida: false,
      tipo,
      nome: nomeEspecialCap2 || (tipo === 'chefe' ? `${id} · ${regInfo.chefe.nome}` : tipo === 'elite' ? `${id} · Guardião de Elite` : `${id} · ${regInfo.nome}`),
      nivel,
      energia: CAMPANHA_MINI_CFG.energiaPorTipo[tipo],
      coord: [x, y],
      ondas,
      inimigos: ondas[ondas.length - 1],
      condicaoEstrela3: condicaoTerceiraEstrela(cap, num, elemento),
    });
  }
  const nivelEsc = nvMax + 3;
  const numEsc = numeroFaseEscondida(cap);
  const ondasEsc = montarOndasFase(cap, numEsc, nivelEsc, 'escondida', elemento);
  const escondida = {
    id: `${cap}-escondida`,
    capitulo: cap,
    numero: numEsc,
    escondida: true,
    tipo: 'escondida',
    nome: `Endless Zone · ${regInfo.nome}`,
    nivel: nivelEsc,
    energia: CAMPANHA_MINI_CFG.energiaPorTipo.escondida,
    coord: [...CAMPANHA_MINI_CFG.coordenadaEscondida],
    requisitoEstrelas: totalFases * 3,
    ondas: ondasEsc,
    inimigos: ondasEsc[ondasEsc.length - 1],
    condicaoEstrela3: condicaoTerceiraEstrela(cap, numEsc, elemento),
    reliquiaGarantida: 'rara',
  };
  const capStr = String(cap).padStart(2, '0');
  return {
    capitulo: cap,
    id: `cap-${capStr}`,
    nome: regInfo?.nome || `Capítulo ${cap}`,
    elemento,
    parEssencia: parEssenciaDoElemento(elemento),
    faixaNivel: [...faixa],
    capa: `assets/confusion/interface/campanha-mini/cap-${capStr}.webp`,
    mapaArte: `assets/confusion/interface/campanha-mini/mapa-${capStr}.webp`,
    fases,
    faseEscondida: escondida,
  };
});

export const FASES_CAMPANHA_POR_ID = Object.fromEntries(
  CAPITULOS_CAMPANHA_MINI.flatMap((c) => [...c.fases, c.faseEscondida]).map((f) => [f.id, f]),
);

export const ONDAS_POR_CHECKPOINT_MINI = 10;

const chaveEndlessValida = (faseId, permitirHunt = false) =>
  Boolean(FASES_CAMPANHA_POR_ID[faseId]?.escondida || (permitirHunt && typeof faseId === 'string' && faseId.startsWith('hunt:')));

export function progressoEndlessMini(save, faseId, { permitirHunt = false } = {}) {
  if (!chaveEndlessValida(faseId, permitirHunt)) return { checkpoint: 0, recorde: 0, inicio: 1 };
  return progressoEndlessNoEstado(campanhaMiniDe(save), faseId);
}

function progressoEndlessNoEstado(cm, faseId) {
  const registro = cm.fases[faseId] || {};
  const seguro = n => Number.isSafeInteger(n) && n >= 0 ? n : 0;
  const checkpoint = Math.floor(seguro(registro.checkpointEndless) / ONDAS_POR_CHECKPOINT_MINI) * ONDAS_POR_CHECKPOINT_MINI;
  return { checkpoint, recorde: Math.max(seguro(registro.recordeEndlessOnda), checkpoint), inicio: checkpoint + 1 };
}

export function registrarOndaEndlessMini(save, faseId, onda, { fim = false, permitirHunt = false } = {}) {
  if (!chaveEndlessValida(faseId, permitirHunt) || !Number.isSafeInteger(onda) || onda < 1) return false;
  const prog = progressoEndlessMini(save, faseId, { permitirHunt });
  const checkpoint = onda % ONDAS_POR_CHECKPOINT_MINI === 0 ? Math.max(onda, prog.checkpoint) : prog.checkpoint;
  if (!fim && checkpoint === prog.checkpoint) return false;
  if (checkpoint === prog.checkpoint && onda <= prog.recorde) return false;
  const cm = campanhaMiniDe(save);
  const registro = cm.fases[faseId] ||= {};
  registro.checkpointEndless = checkpoint;
  registro.recordeEndlessOnda = Math.max(onda, prog.recorde);
  return true;
}

export const PANORAMAS_CAPITULO_DISPONIVEIS = Object.freeze([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);

export function caminhoPanoramaCapitulo(capitulo) {
  const cap = Math.floor(Number(capitulo) || 0);
  if (!PANORAMAS_CAPITULO_DISPONIVEIS.includes(cap)) return null;
  return `assets/confusion/interface/batalha-v2/cap-${String(cap).padStart(2, '0')}-panorama.webp`;
}

const POOL_ONIRICOS_CAPITULO = new Map(
  CAPITULOS_CAMPANHA_MINI.map((cap) => {
    const mapa = new Map();
    for (const f of cap.fases) {
      for (const onda of f.ondas || []) {
        for (const [especie, , elemento, op = {}] of onda) {
          if (op?.chefe || op?.visitaMini) continue;
          const forma = Math.max(1, Math.floor(Number(op?.forma) || 1));
          const el = elemento || ELEMENTO_DA_ESPECIE[especie] || cap.elemento;
          const chave = `${especie}#${forma}`;
          if (!mapa.has(chave)) mapa.set(chave, Object.freeze({ especie, elemento: el, forma }));
        }
      }
    }
    return [cap.capitulo, Object.freeze([...mapa.values()])];
  }),
);

// Pool oficial do capítulo: somente os elementos e as formas que aparecem nas fases dele.
export function poolOniricosCapituloMini(capitulo) {
  const cap = Math.max(1, Math.min(CAPITULOS_CAMPANHA_MINI.length, Math.floor(Number(capitulo) || 1)));
  return POOL_ONIRICOS_CAPITULO.get(cap) || [];
}

export function elementosDoCapituloMini(capitulo) {
  return [...new Set(poolOniricosCapituloMini(capitulo).map((item) => item.elemento))];
}

export function formasDoCapituloMini(capitulo) {
  return [...new Set(poolOniricosCapituloMini(capitulo).map((item) => item.forma))].sort((a, b) => a - b);
}

// Gera uma onda aleatória da Endless (e do Idle AFK) usando somente oníricos,
// elementos e formas que aparecem no capítulo da fase.
export function gerarOndaEndlessMini(fase, numero, { rng = Math.random, quantidade = null, elemento = null } = {}) {
  const onda = Math.max(1, Math.floor(Number(numero) || 1));
  const cap = Math.max(1, Math.min(CAPITULOS_CAMPANHA_MINI.length, Math.floor(Number(fase?.capitulo) || 1)));
  const molde = fase?.ondas?.length ? fase.ondas[(onda - 1) % fase.ondas.length] : null;
  const aumento = onda - 1;

  const poolBase = poolOniricosCapituloMini(cap);
  const poolFiltrado = elemento ? poolBase.filter((item) => item.elemento === elemento) : poolBase;
  const pool = poolFiltrado.length ? poolFiltrado : poolBase;

  if (!pool.length && molde) {
    return molde.map(([especie, nv, el, op = {}]) => [especie, nv + aumento, el, {
      ...op,
      bonus: { ...op.bonus, hp: (op.bonus?.hp || 0) + aumento * .06, atk: (op.bonus?.atk || 0) + aumento * .04, def: (op.bonus?.def || 0) + aumento * .04 },
    }]);
  }

  const qtd = Math.max(1, Math.min(4, Math.floor(Number(quantidade) || molde?.length || 3)));
  const disponiveis = [...pool];
  const nivelPadrao = Math.max(1, Number(fase?.nivel) || CAPITULOS_CAMPANHA_MINI[cap - 1]?.faixaNivel?.[1] || 10);
  const saida = [];

  for (let i = 0; i < qtd; i++) {
    const lista = disponiveis.length ? disponiveis : pool;
    const raw = Number(rng());
    const frac = Number.isFinite(raw) ? Math.min(0.999999, Math.max(0, raw)) : 0;
    const idx = Math.floor(frac * lista.length);
    const escolhido = disponiveis.length ? disponiveis.splice(idx, 1)[0] : lista[idx];
    const nvMolde = molde?.[i]?.[1] ?? molde?.[0]?.[1] ?? nivelPadrao;
    const opMolde = molde?.[i]?.[3] || {};
    const bonusBase = opMolde.bonus || {};
    saida.push([
      escolhido.especie,
      Math.max(1, nvMolde + aumento),
      escolhido.elemento,
      {
        forma: escolhido.forma,
        bonus: {
          ...bonusBase,
          hp: (bonusBase.hp || 0) + aumento * 0.06,
          atk: (bonusBase.atk || 0) + aumento * 0.04,
          def: (bonusBase.def || 0) + aumento * 0.04,
        },
      },
    ]);
  }

  return saida;
}

// ---- Estado no save ----
export function campanhaMiniDe(save) {
  const idle = save?.idle || (save ? (save.idle = {}) : {});
  if (!idle.campanhaMini || typeof idle.campanhaMini !== 'object') {
    idle.campanhaMini = {};
  }
  const cm = idle.campanhaMini;
  cm.fases ||= {};
  cm.primeiraVitoriaPagas ||= {};
  cm.bausFasePagos ||= {};
  cm.bausCapituloPagos ||= {};
  cm.semanaisPagos ||= {};
  cm.batalhasPagas ||= {};
  return reconciliarCapitulosMini(cm);
}

export function estrelasDoCapitulo(save, capitulo) {
  const cap = CAPITULOS_CAMPANHA_MINI[capitulo - 1];
  if (!cap) return 0;
  return estrelasDoCapituloNoEstado(campanhaMiniDe(save), cap);
}

function estrelasDoCapituloNoEstado(cm, cap) {
  return cap.fases.reduce((acc, f) => acc + Math.max(0, Math.min(3, Number(cm.fases[f.id]?.estrelas) || 0)), 0);
}

export function faseDesbloqueada(save, faseId) {
  const f = FASES_CAMPANHA_POR_ID[faseId];
  if (!f) return false;
  return faseDesbloqueadaNoEstado(campanhaMiniDe(save), f);
}

function faseDesbloqueadaNoEstado(cm, f) {
  if (f.escondida) return estrelasDoCapituloNoEstado(cm, CAPITULOS_CAMPANHA_MINI[f.capitulo - 1]) >= (f.requisitoEstrelas ?? 30);
  if (f.capitulo === 1 && f.numero === 1) return true;
  if (f.numero === 1) {
    const ant = f.capitulo - 1;
    return Boolean(cm.fases[`${ant}-${ultimaFaseDoCapitulo(ant)}`]?.vencida);
  }
  return Boolean(cm.fases[`${f.capitulo}-${f.numero - 1}`]?.vencida);
}

function capituloDesbloqueadoNoEstado(cm, capitulo) {
  return capitulo === 1 || Boolean(cm.fases[`${capitulo - 1}-${ultimaFaseDoCapitulo(capitulo - 1)}`]?.vencida);
}

// A navegação só precisa dos bloqueios, sem montar fichas de fases e recompensas.
export function capitulosLiberadosMini(save) {
  const cm = campanhaMiniDe(save);
  return CAPITULOS_CAMPANHA_MINI.filter(({ capitulo }) => capituloDesbloqueadoNoEstado(cm, capitulo))
    .map(({ capitulo }) => capitulo);
}

export function statusCapitulo(save, capitulo) {
  const cap = CAPITULOS_CAMPANHA_MINI[capitulo - 1];
  if (!cap) return null;
  return statusCapituloNoEstado(campanhaMiniDe(save), cap);
}

function statusCapituloNoEstado(cm, cap) {
  const { capitulo } = cap;
  const estrelas = estrelasDoCapituloNoEstado(cm, cap);
  const desbloqueado = capituloDesbloqueadoNoEstado(cm, capitulo);
  const concluido = Boolean(cm.capitulosConcluidos[capitulo]);
  const escondidaAberta = estrelas >= (cap.faseEscondida?.requisitoEstrelas ?? 30);
  const baus = [10, 20, 30].map((marco) => ({
    marco,
    atingido: estrelas >= marco,
    coletado: Boolean(cm.bausCapituloPagos[`${capitulo}:${marco}`]),
  }));
  return {
    ...cap,
    desbloqueado,
    concluido,
    estrelas,
    estrelasMax: cap.fases.length * 3,
    escondidaAberta,
    baus,
    fasesStatus: cap.fases.map((f) => ({
      ...f,
      desbloqueada: faseDesbloqueadaNoEstado(cm, f),
      vencida: Boolean(cm.fases[f.id]?.vencida),
      estrelas: Number(cm.fases[f.id]?.estrelas) || 0,
      bauColetado: Boolean(cm.bausFasePagos[f.id]),
    })),
    escondidaStatus: {
      ...cap.faseEscondida,
      endless: progressoEndlessNoEstado(cm, cap.faseEscondida.id),
      desbloqueada: escondidaAberta,
      vencida: Boolean(cm.fases[cap.faseEscondida.id]?.vencida),
      estrelas: Number(cm.fases[cap.faseEscondida.id]?.estrelas) || 0,
      bauColetado: Boolean(cm.bausFasePagos[cap.faseEscondida.id]),
    },
  };
}

// Listagens normalizam o estado uma vez, não uma vez para cada uma das 240 fases.
export function statusCapitulosMini(save) {
  const cm = campanhaMiniDe(save);
  return CAPITULOS_CAMPANHA_MINI.map(cap => statusCapituloNoEstado(cm, cap));
}

// ---- Avaliação de 3 estrelas usando resumoBatalha(b) ----
function normalizarResumo(batalhaOuResumo) {
  if (!batalhaOuResumo || typeof batalhaOuResumo !== 'object') {
    return { venceu: false, todosVivos: false, classes: {}, elementos: {}, supremasUsadas: 0 };
  }
  if ('venceu' in batalhaOuResumo && 'classes' in batalhaOuResumo && 'elementos' in batalhaOuResumo) {
    return batalhaOuResumo;
  }
  if (typeof EstrategiaRegras.resumoBatalha === 'function' && Array.isArray(batalhaOuResumo.aliados)) {
    return EstrategiaRegras.resumoBatalha(batalhaOuResumo);
  }
  const time = Array.isArray(batalhaOuResumo.aliados) ? batalhaOuResumo.aliados : [];
  const conta = (campo, fnFallback) => time.reduce((m, u) => {
    const k = u?.[campo] || (fnFallback ? fnFallback(u) : 'neutro');
    m[k] = (m[k] || 0) + 1;
    return m;
  }, {});
  const vivos = time.filter((u) => (u?.hp ?? 0) > 0).length;
  // N186 — o caminho alternativo também conta o elemento secundário
  // (mesmo critério de resumoBatalha/elementosCombatidosCapituloMini).
  const contaElementos = time.reduce((m, u) => {
    const primario = u?.elemento || ELEMENTO_DA_ESPECIE[u?.especie] || 'neutro';
    for (const el of new Set([primario, u?.elementoSecundario || ESPECIES[u?.especie]?.elementoSecundario])) {
      if (!el) continue;
      m[el] = (m[el] || 0) + 1;
    }
    return m;
  }, {});
  return {
    venceu: batalhaOuResumo.fim === 'vitoria',
    todosVivos: batalhaOuResumo.fim === 'vitoria' && vivos === time.length,
    classes: conta('classe', (u) => CLASSE_DA_ESPECIE[u?.especie] || 'guerreiro'),
    elementos: contaElementos,
    supremasUsadas: batalhaOuResumo.supremas?.a || batalhaOuResumo.supremasUsadas || 0,
  };
}

export function avaliarEstrelasFase(faseOuId, batalhaOuResumo) {
  const fase = typeof faseOuId === 'string' ? FASES_CAMPANHA_POR_ID[faseOuId] : faseOuId;
  if (!fase) return { total: 0, estrela1: false, estrela2: false, estrela3: false };
  const r = normalizarResumo(batalhaOuResumo);
  if (!r.venceu) return { total: 0, estrela1: false, estrela2: false, estrela3: false, resumo: r };
  const e1 = true;
  const e2 = Boolean(r.todosVivos);
  const c = fase.condicaoEstrela3;
  let e3 = false;
  const objetivo = objetivoComposicaoMini(c);
  if (objetivo) {
    const contagem = objetivo.campo === 'classe' ? r.classes : r.elementos;
    e3 = (contagem?.[objetivo.valor] || 0) >= objetivo.minimo;
  }
  else if (c.tipo === 'suprema') e3 = (r.supremasUsadas || 0) >= (c.minimo || 1);
  return {
    total: 1 + (e2 ? 1 : 0) + (e3 ? 1 : 0),
    estrela1: e1,
    estrela2: e2,
    estrela3: e3,
    resumo: r,
  };
}

// ---- Execução da fase, recompensas únicas e Batalha Rápida ----
export function iniciarFaseCampanhaMini(save, faseId, { agoraMs = Date.now(), batalhaId = null } = {}) {
  const fase = FASES_CAMPANHA_POR_ID[faseId];
  if (!fase) return { ok: false, motivo: 'Fase não encontrada.' };
  const espaco = verificarVagasReliquias(save);
  if (!espaco.ok) return espaco;
  if (!faseDesbloqueada(save, faseId)) return { ok: false, motivo: 'Fase bloqueada.' };
  const g = gastarEnergia(save, fase.energia, agoraMs);
  if (!g.ok) return g;
  const id = batalhaId || `cm_${fase.id}_${agoraMs}`;
  return { ok: true, batalhaId: id, fase, energiaRestante: g.atual };
}

function creditarXpFormacao(save, xp, uids = null) {
  const idle = save?.idle;
  if (!idle || xp <= 0) return;
  let subiram = 0;
  const equipe = uids ? (idle.equipe || []).filter(m => uids.includes(m.uid)) : membrosFormacao(idle).map(({ m }) => m);
  for (const m of equipe) if (aplicarXp(m, xp).subiu > 0) subiram += 1;
  if (subiram) _ganchoMarco?.(save, 'nivel_onirico', { qtd: subiram });
}

function xpVitoriaMini(fase, primeira = false) {
  const base = primeira ? 60 + fase.nivel * 8 : 30 + fase.nivel * 4;
  return Math.round(base * ((fase.ondas?.length || 2) >= 3 ? 1.35 : 1.15));
}

export const PRECO_TICKET_RAPIDA_MINI = 10;

export function saldoTicketsRapidaMini(save) {
  const n = save?.idle?.campanhaMini?.ticketsBatalhaRapida;
  return Number.isSafeInteger(n) && n > 0 ? n : 0;
}

export function comprarTicketsRapidaMini(save, quantidade) {
  const custo = quantidade * PRECO_TICKET_RAPIDA_MINI;
  const saldo = saldoTicketsRapidaMini(save);
  if (!Number.isSafeInteger(quantidade) || quantidade < 1 ||
      !Number.isSafeInteger(custo) || !Number.isSafeInteger(saldo + quantidade)) {
    return { ok: false, motivo: 'Escolha uma quantidade inteira de tickets maior que zero.' };
  }
  if (!(save?.recompensas?.diamantes >= custo)) return { ok: false, motivo: 'Diamantes insuficientes.' };
  save.recompensas.diamantes -= custo;
  campanhaMiniDe(save).ticketsBatalhaRapida = saldo + quantidade;
  return { ok: true, custo, quantidade, ticketsRestantes: saldo + quantidade };
}

function creditarXpVitoriaDomador(save, xpFormacao, multiplicadorXp = 1) {
  const jogador = (save.idle ||= {}).jogador ||= { xp: 0 };
  const mult = multiplicadorXpDomador(jogador);
  const xp = Math.round(Math.max(1, Math.round(xpFormacao * 0.1 * mult)) * multiplicadorXp);
  aplicarXpDomador(jogador, xp);
  save.recompensas.xp = (Number(save.recompensas.xp) || 0) + xp;
  return { xpDomador: xp, xpFormacao: Math.round(Math.round(xpFormacao * mult) * multiplicadorXp) };
}

function marcarBatalhaPaga(cm, batalhaId) {
  if (!batalhaId) return;
  cm.batalhasPagas[batalhaId] = true;
  const keys = Object.keys(cm.batalhasPagas);
  if (keys.length > ENERGIA_CFG.maxHistoricoBatalhas) {
    for (const k of keys.slice(0, keys.length - ENERGIA_CFG.maxHistoricoBatalhas)) delete cm.batalhasPagas[k];
  }
}

const CAPITULO_POCAO_MEDIA_MINI = 4;
const CAPITULO_POCAO_GRANDE_MINI = 8;

function pocaoMediaOuPequenaMini(capitulo) {
  return capitulo >= CAPITULO_POCAO_MEDIA_MINI ? 'pocao_xp_m' : 'pocao_xp_p';
}

// Um drop adicional por vitória jogada, inclusive na repetição. Os
// percentuais base somam 25%. O bônus de raros eleva só Média/Grande.
export function chancesPocaoVitoriaMini(fase, dropRaroExtra = 0) {
  if (!fase) return {};
  const especial = fase.tipo !== 'normal';
  const media = fase.capitulo >= CAPITULO_POCAO_MEDIA_MINI ? (especial ? 8 : 5) : 0;
  const grande = fase.capitulo >= CAPITULO_POCAO_GRANDE_MINI ? (especial ? 4 : 2) : 0;
  return { pocao_xp_p: 25 - media - grande, pocao_xp_m: media * (1 + dropRaroExtra), pocao_xp_g: grande * (1 + dropRaroExtra) };
}

export function sortearPocaoVitoriaMini(fase, rng = Math.random, dropRaroExtra = 0) {
  let prob = rng() * 100;
  for (const [id, chance] of Object.entries(chancesPocaoVitoriaMini(fase, dropRaroExtra))) {
    if (prob < chance) return id;
    prob -= chance;
  }
  return null;
}

// N199: a relíquia sorteada que não cabe na bolsa não some em silêncio —
// registra em premios.reliquiasSemVaga (mesmo formato do Calabouço) para a
// UI avisar. Não muda taxas nem recompensas.
function registrarReliquiaSemVaga(premios, raridade) {
  const mapa = (premios.reliquiasSemVaga ||= {});
  mapa[raridade] = (mapa[raridade] || 0) + 1;
}

export function concluirFaseCampanhaMini(save, faseId, batalhaOuResumo, { batalhaId = null, agoraMs = Date.now(), rng = Math.random, previa = false } = {}) {
  const fase = FASES_CAMPANHA_POR_ID[faseId];
  if (!fase) return { ok: false, motivo: 'Fase não encontrada.' };
  if (!faseDesbloqueada(save, faseId)) return { ok: false, motivo: 'Fase bloqueada.' };
  const cm = campanhaMiniDe(save);
  if (batalhaId && cm.batalhasPagas[batalhaId]) {
    // N252 — vitória já paga volta como vitória (sem prêmios), não como
    // derrota: duplo onFim não pode mostrar Derrota (espelho N214/N215).
    const avalPaga = avaliarEstrelasFase(fase, batalhaOuResumo);
    const venceuPaga = batalhaOuResumo?.motivoFim !== 'fuga' && avalPaga.estrela1;
    return { ok: true, jaPago: true, venceu: venceuPaga, estrelas: venceuPaga ? avalPaga.total : 0, premios: {} };
  }

  const aval = avaliarEstrelasFase(fase, batalhaOuResumo);
  const derrotaReal = batalhaOuResumo?.derrota === true || batalhaOuResumo?.fim === 'derrota';
  if (batalhaOuResumo?.motivoFim === 'fuga' || (!aval.estrela1 && !derrotaReal)) {
    return { ok: true, fugiu: true, venceu: false, estrelas: 0, premios: {}, primeiraDerrota: false };
  }
  if (!aval.estrela1) {
    // Oníricos que morrem na batalha também ganham XP (30% na derrota, igual para vivos e derrotados da formação)
    const xpDerrota = Math.max(5, Math.round((60 + fase.nivel * 8) * 0.3));
    creditarXpFormacao(save, xpDerrota);
    if (batalhaId) marcarBatalhaPaga(cm, batalhaId);
    // O resumo marca derrota só depois do fim real da arena, não ao fugir.
    const primeiraDerrota = !previa && derrotaReal && cm.dicaPrimeiraDerrotaVista !== true;
    if (primeiraDerrota) {
      cm.dicaPrimeiraDerrotaVista = true;
      cm.licaoDomadorMiniPendente = true;
    }
    return { ok: true, jaPago: false, venceu: false, estrelas: 0, detalhesEstrelas: aval, premios: { xpFormacao: xpDerrota }, primeiraDerrota };
  }

  // N480: crédito atômico com a marcação — marcar antes de creditar, para um
  // throw no meio do crédito (ex.: darPocao com hw.pocoes corrompido) não
  // permitir re-pagamento do ciclo no retry.
  if (batalhaId) marcarBatalhaPaga(cm, batalhaId);

  const cap = CAPITULOS_CAMPANHA_MINI[fase.capitulo - 1];
  const prev = cm.fases[fase.id] || { vencida: false, estrelas: 0, concluidas: 0 };
  // Capture antes de registrar a vitória: os leitores reconciliam o marcador
  // com a fase final, mas a primeira conclusão real ainda precisa pagar.
  const capituloJaConcluido = Boolean(cm.capitulosConcluidos[fase.capitulo]);
  const estAntes = prev.estrelas || 0;
  prev.vencida = true;
  prev.estrelas = Math.max(estAntes, aval.total);
  prev.concluidas = (prev.concluidas || 0) + 1;
  cm.fases[fase.id] = prev;

  save.recompensas = save.recompensas || { gold: 0, diamantes: 0, xp: 0 };
  const premios = { ouro: 0, diamantes: 0, doces: 0, ovos: 0, xpFormacao: 0, pocoes: {}, essencias: {}, reliquias: [], ticketsPermanentes: 0, ticketsSemanais: 0 };
  const farmRel = bonusFarmReliquias(save, { incluirCacador: true });
  premios.xpPasse = ganharXpPasse(save, 'campanhaMiniFase', 10, agoraMs).ganho;
  const totalInimigosFase = (fase.ondas || []).reduce((acc, onda) => acc + (onda?.length || 0), 0) || (fase.inimigos?.length || 1);
  for (let i = 0; i < totalInimigosFase; i++) {
    premios.doces += talvezDoce(save, 'campanha_mini', rng, new Date(agoraMs), { qtdOniricosFase: totalInimigosFase });
  }
  const visitas = visitasDaFaseMini(fase);
  if (sortearOvo(rng, OVOS_DROP_CFG.campanhaMini * (1 + farmRel.drop))) {
    const inimigos = (fase.ondas || []).flat().map(especieOvoMini).filter(Boolean);
    const especie = inimigos.length ? inimigos[Math.floor(rng() * inimigos.length)] : 'Fanalino';
    mochilaOvosMini(save).push({ especie, forma: 'natural', origem: 'campanha-mini', obtidoEm: agoraMs });
    premios.ovos = 1;
    premios.ovoComum = especie; // Só identifica o prêmio visual; o ovo já foi concedido acima.
  }


  if (!cm.primeiraVitoriaPagas[fase.id]) {
    cm.primeiraVitoriaPagas[fase.id] = true;
    premios.ouro = ouroDaFaseMini(fase, save);
    if (fase.tipo === 'normal') {
      premios.diamantes = 10;
      premios.pocoes.pocao_xp_p = 1;
    } else if (fase.tipo === 'elite') {
      premios.diamantes = 20;
      premios.pocoes.pocao_xp_p = 2;
      const r = concederReliquiaCampanha(save, { elemento: cap.elemento, raridade: 'comum', fonte: `cm:${fase.id}`, rng });
      if (r.ok) premios.reliquias.push(r.reliquia);
      else if (r.lotada) registrarReliquiaSemVaga(premios, 'comum');
    } else if (fase.tipo === 'chefe') {
      premios.diamantes = 30;
      premios.pocoes[pocaoMediaOuPequenaMini(fase.capitulo)] = 1;
      premios.essencias = { par: cap.parEssencia, menor: 5, media: 2 };
    } else if (fase.tipo === 'escondida') {
      premios.diamantes = 30;
      premios.pocoes[pocaoMediaOuPequenaMini(fase.capitulo)] = 1;
      const r = concederReliquiaCampanha(save, { elemento: cap.elemento, raridade: 'rara', fonte: `cm:${fase.id}`, rng });
      if (r.ok) premios.reliquias.push(r.reliquia);
      else if (r.lotada) registrarReliquiaSemVaga(premios, 'rara');
    }
    premios.xpFormacao = xpVitoriaMini(fase, true);
  } else {
    // Repetição manual da fase dá recompensa base reduzida (sem repetir prêmios únicos)
    premios.ouro = ouroDaFaseMini(fase, save, 'repetir');
    premios.xpFormacao = xpVitoriaMini(fase);
  }

  // Conclusão de capítulo (vencer o chefe pela 1ª vez): 10 tickets permanentes + 10 semanais a cada 3 capítulos
  if (fase.tipo === 'chefe' && !capituloJaConcluido) {
    cm.capitulosConcluidos[fase.capitulo] = true;
    const e = expDe(save);
    e.tickets = (e.tickets || 0) + CAMPANHA_MINI_CFG.ticketsPorCapitulo;
    premios.ticketsPermanentes += CAMPANHA_MINI_CFG.ticketsPorCapitulo;
    if (fase.capitulo % CAMPANHA_MINI_CFG.ticketsSemanaisCada === 0 && !cm.semanaisPagos[fase.capitulo]) {
      cm.semanaisPagos[fase.capitulo] = true;
      e.ticketsSemanais = (e.ticketsSemanais || 0) + CAMPANHA_MINI_CFG.ticketsSemanaisQtd;
      premios.ticketsSemanais += CAMPANHA_MINI_CFG.ticketsSemanaisQtd;
    }
  }

  // Também permite receber o ovo ao revisitar o chefe em saves que já concluíram
  // o capítulo antes da recompensa existir, sem reabrir os demais bônus únicos.
  if (fase.tipo === 'chefe' && fase.capitulo === 4 && !cm.ovoLuzTrevasPago) {
    const especie = rng() < 0.5 ? 'Penumbrio' : 'Solinho';
    mochilaOvosMini(save).push({ especie, forma: 'natural', origem: 'campanha-mini-capitulo-4', obtidoEm: agoraMs });
    cm.ovoLuzTrevasPago = true;
    premios.ovos += 1;
    premios.ovoLuzTrevas = especie;
  }

  // Uma rolagem por vitória jogada, adicional às recompensas garantidas.
  const chanceReliquia = rng() / (1 + farmRel.drop);
  const liberaIncomum = fase.capitulo > 1 || fase.numero >= 5;
  const raridade = chanceReliquia < 0.5 ? 'comum' : liberaIncomum && chanceReliquia < 0.7 + 0.2 * farmRel.dropRaroExtra ? 'incomum' : null;
  if (raridade) {
    // Sorteia entre os elementos distintos de todas as ondas, sem pesar espécies repetidas.
    const inimigos = fase.ondas?.length ? fase.ondas.flat() : (fase.inimigos || []);
    const elementos = [...new Set(inimigos.map(elementoReliquiaDoEncontroMini).filter(Boolean))];
    const elemento = elementos.length > 1 ? elementos[Math.floor(rng() * elementos.length)] : elementos[0];
    const drop = concederReliquiaCampanha(save, {
      elemento: elemento || cap.elemento, raridade, fonte: `cm:drop:${fase.id}`, rng,
    });
    if (drop.ok && drop.reliquia) premios.reliquias.push(drop.reliquia);
    else if (drop.lotada) registrarReliquiaSemVaga(premios, raridade);
  }

  premios.ouro = Math.round(premios.ouro * (1 + farmRel.ouro));
  premios.xpFormacao = Math.round(premios.xpFormacao * (1 + farmRel.xp));
  save.recompensas.gold += premios.ouro;
  save.recompensas.diamantes += premios.diamantes;
  Object.assign(premios, creditarXpVitoriaDomador(save, premios.xpFormacao));
  creditarXpFormacao(save, premios.xpFormacao);
  for (const [pocId, q] of Object.entries(premios.pocoes)) darPocao(save, pocId, q);
  if (premios.essencias.menor) adicionarEssencia(save, cap.parEssencia, 'menor', premios.essencias.menor);
  if (premios.essencias.media) adicionarEssencia(save, cap.parEssencia, 'media', premios.essencias.media);

  premiarOvosBrilhantesDaVitoria(save, resumoSemOvosDeVisitasMini(aval.resumo, visitas), premios, { batalhaId, rng, agoraMs });
  // Rola depois dos prêmios existentes para não mudar as chances de ovos,
  // relíquias ou doces. Batalha rápida usa outra função e não passa por aqui.
  if (!previa) {
    const pocaoExtra = sortearPocaoVitoriaMini(fase, rng, farmRel.dropRaroExtra);
    if (pocaoExtra) {
      darPocao(save, pocaoExtra, 1);
      premios.pocoes[pocaoExtra] = (premios.pocoes[pocaoExtra] || 0) + 1;
    }
  }

  const estrelasCap = estrelasDoCapitulo(save, fase.capitulo);
  if (_ganchoMarco) {
    _ganchoMarco(save, 'campanha_fase', { faseId: fase.id, capitulo: fase.capitulo, numero: fase.numero, tipo: fase.tipo, estrelas: prev.estrelas, estrelasCapitulo: estrelasCap, concluidoCapitulo: Boolean(cm.capitulosConcluidos[fase.capitulo]) });
  }

  return {
    ok: true,
    jaPago: false,
    venceu: true,
    estrelas: aval.total,
    estrelasMaximasFase: prev.estrelas,
    estrelasCapitulo: estrelasCap,
    capituloConcluido: Boolean(cm.capitulosConcluidos[fase.capitulo]),
    detalhesEstrelas: aval,
    premios,
    agoraMs,
  };
}

// Reaproveita exatamente o mesmo drop e as mesmas chances de repetição da Campanha Mini
// (ouro, XP da formação/domador/passe, doces, ovos, relíquias, ovos brilhantes e poções).
export function concederDropsRepeticaoMini(
  save,
  fase,
  batalhaOuResumo,
  { batalhaId = null, agoraMs = Date.now(), rng = Math.random, previa = false, elementoReliquia = null, fonte = null, uidsFormacao = null, multiplicadorXp = 1 } = {},
) {
  if (!fase) return { ok: false, motivo: 'Fase não encontrada.' };
  const cm = campanhaMiniDe(save);
  if (batalhaId && cm.batalhasPagas[batalhaId]) {
    // N252 — drops de repetição só são concedidos em vitória; a repetição
    // já paga volta como vitória (sem prêmios), não como derrota.
    return { ok: true, jaPago: true, venceu: true, premios: {} };
  }
  // N349: crédito atômico com a marcação — marcar antes de creditar, para um
  // throw no meio do crédito não permitir re-pagamento integral do ciclo.
  if (batalhaId) marcarBatalhaPaga(cm, batalhaId);
  const cap = CAPITULOS_CAMPANHA_MINI[(fase.capitulo || 1) - 1] || CAPITULOS_CAMPANHA_MINI[0];
  save.recompensas = save.recompensas || { gold: 0, diamantes: 0, xp: 0 };
  const premios = { ouro: 0, diamantes: 0, doces: 0, ovos: 0, xpFormacao: 0, pocoes: {}, essencias: {}, reliquias: [], ticketsPermanentes: 0, ticketsSemanais: 0 };
  const farmRel = bonusFarmReliquias(save, { incluirCacador: true });
  premios.xpPasse = ganharXpPasse(save, 'campanhaMiniFase', 10, agoraMs).ganho;
  const totalInimigosFase = (fase.ondas || []).reduce((acc, onda) => acc + (onda?.length || 0), 0) || (fase.inimigos?.length || 1);
  for (let i = 0; i < totalInimigosFase; i++) {
    premios.doces += talvezDoce(save, 'campanha_mini', rng, new Date(agoraMs), { qtdOniricosFase: totalInimigosFase });
  }
  const visitas = visitasDaFaseMini(fase);
  if (sortearOvo(rng, OVOS_DROP_CFG.campanhaMini * (1 + farmRel.drop))) {
    const inimigos = (fase.ondas || []).flat().map(especieOvoMini).filter(Boolean);
    const especie = inimigos.length ? inimigos[Math.floor(rng() * inimigos.length)] : 'Fanalino';
    mochilaOvosMini(save).push({ especie, forma: 'natural', origem: fonte || 'campanha-mini', obtidoEm: agoraMs });
    premios.ovos = 1;
    premios.ovoComum = especie;
  }

  premios.ouro = ouroDaFaseMini(fase, save, 'repetir');
  premios.xpFormacao = xpVitoriaMini(fase);

  const chanceReliquia = rng() / (1 + farmRel.drop);
  const liberaIncomum = fase.capitulo > 1 || fase.numero >= 5;
  const raridade = chanceReliquia < 0.5 ? 'comum' : liberaIncomum && chanceReliquia < 0.7 + 0.2 * farmRel.dropRaroExtra ? 'incomum' : null;
  if (raridade) {
    const inimigos = fase.ondas?.length ? fase.ondas.flat() : (fase.inimigos || []);
    const elementos = [...new Set(inimigos.map(elementoReliquiaDoEncontroMini).filter(Boolean))];
    const elemento = elementoReliquia || (elementos.length > 1 ? elementos[Math.floor(rng() * elementos.length)] : elementos[0]);
    const drop = concederReliquiaCampanha(save, {
      elemento: elemento || cap.elemento, raridade, fonte: fonte || `cm:drop:${fase.id}`, rng,
    });
    if (drop.ok && drop.reliquia) premios.reliquias.push(drop.reliquia);
    else if (drop.lotada) registrarReliquiaSemVaga(premios, raridade);
  }

  premios.ouro = Math.round(premios.ouro * (1 + farmRel.ouro));
  premios.xpFormacao = Math.round(premios.xpFormacao * (1 + farmRel.xp));
  save.recompensas.gold += premios.ouro;
  save.recompensas.diamantes += premios.diamantes;
  Object.assign(premios, creditarXpVitoriaDomador(save, premios.xpFormacao, multiplicadorXp));
  creditarXpFormacao(save, premios.xpFormacao, uidsFormacao);
  for (const [pocId, q] of Object.entries(premios.pocoes)) darPocao(save, pocId, q);

  premiarOvosBrilhantesDaVitoria(save, resumoSemOvosDeVisitasMini(batalhaOuResumo, visitas), premios, { batalhaId, rng, agoraMs });
  if (!previa) {
    const pocaoExtra = sortearPocaoVitoriaMini(fase, rng, farmRel.dropRaroExtra);
    if (pocaoExtra) {
      darPocao(save, pocaoExtra, 1);
      premios.pocoes[pocaoExtra] = (premios.pocoes[pocaoExtra] || 0) + 1;
    }
  }

  return { ok: true, jaPago: false, venceu: true, premios, agoraMs };
}

export function batalhaRapidaCampanhaMini(save, faseId, { agoraMs = Date.now(), rng = Math.random } = {}) {
  const fase = FASES_CAMPANHA_POR_ID[faseId];
  if (!fase) return { ok: false, motivo: 'Fase não encontrada.' };
  const espaco = verificarVagasReliquias(save);
  if (!espaco.ok) return espaco;
  if (fase.escondida) return { ok: false, motivo: 'A Endless Zone só pode ser jogada na arena.' };
  const cm = campanhaMiniDe(save);
  if ((cm.fases[faseId]?.estrelas || 0) < 3) {
    return { ok: false, motivo: 'Batalha rápida exige 3★ nesta fase.' };
  }
  const saldo = saldoTicketsRapidaMini(save);
  if (!saldo) return { ok: false, motivo: 'Você precisa de 1 Ticket de Batalha Rápida.' };
  const g = gastarEnergia(save, fase.energia, agoraMs);
  if (!g.ok) return g;

  const cap = CAPITULOS_CAMPANHA_MINI[fase.capitulo - 1];
  const farmRel = bonusFarmReliquias(save, { incluirCacador: true });
  const ouro = Math.round(ouroDaFaseMini(fase, save, 'rapida') * (1 + farmRel.ouro));
  const xpFormacaoBase = Math.round(xpVitoriaMini(fase) * (1 + farmRel.xp));
  const dropouEssencia = rng() < Math.min(1, 0.15 * (1 + farmRel.drop));
  save.recompensas = save.recompensas || { gold: 0, diamantes: 0, xp: 0 };
  save.recompensas.gold += ouro;
  const { xpFormacao, xpDomador } = creditarXpVitoriaDomador(save, xpFormacaoBase);
  creditarXpFormacao(save, xpFormacao);
  if (dropouEssencia) adicionarEssencia(save, cap.parEssencia, 'menor', 1);
  cm.ticketsBatalhaRapida = saldo - 1;

  return {
    ok: true,
    rapida: true,
    ticketsRestantes: saldo - 1,
    energiaRestante: g.atual,
    premios: { ouro, xpFormacao, xpDomador, essencia: dropouEssencia ? { par: cap.parEssencia, tamanho: 'menor', qtd: 1 } : null },
  };
}

export function coletarBauFase(save, faseId) {
  const fase = FASES_CAMPANHA_POR_ID[faseId];
  if (!fase) return { ok: false, motivo: 'Fase não encontrada.' };
  const cm = campanhaMiniDe(save);
  if ((cm.fases[faseId]?.estrelas || 0) < 3) return { ok: false, motivo: 'Precisa de 3★ nesta fase.' };
  if (cm.bausFasePagos[faseId]) return { ok: false, jaColetado: true, motivo: 'Baú da fase já coletado.' };

  const cap = CAPITULOS_CAMPANHA_MINI[fase.capitulo - 1];
  const tam = fase.capitulo <= 4 ? 'menor' : fase.capitulo <= 8 ? 'media' : 'maior';
  save.recompensas = save.recompensas || { gold: 0, diamantes: 0, xp: 0 };
  save.recompensas.diamantes += 20;
  adicionarEssencia(save, cap.parEssencia, tam, 1);
  // N499: marcar só depois de creditar — se o crédito lançar, o retry ainda
  // paga (antes o prêmio se perdia para sempre).
  cm.bausFasePagos[faseId] = true;
  return { ok: true, faseId, premios: { diamantes: 20, essencia: { par: cap.parEssencia, tamanho: tam, qtd: 1 } } };
}

export function coletarBauCapitulo(save, capitulo, marco, rng = Math.random) {
  const cap = CAPITULOS_CAMPANHA_MINI[capitulo - 1];
  if (!cap) return { ok: false, motivo: 'Capítulo inválido.' };
  if (![10, 20, 30].includes(marco)) return { ok: false, motivo: 'Marco de baú inválido (10, 20 ou 30).' };
  const estrelas = estrelasDoCapitulo(save, capitulo);
  if (estrelas < marco) return { ok: false, motivo: `Faltam estrelas (${estrelas}/${marco}★).` };
  const cm = campanhaMiniDe(save);
  const chave = `${capitulo}:${marco}`;
  if (cm.bausCapituloPagos[chave]) return { ok: false, jaColetado: true, motivo: 'Baú do capítulo já coletado.' };

  save.recompensas = save.recompensas || { gold: 0, diamantes: 0, xp: 0 };
  const premios = {};
  if (marco === 10) {
    premios.diamantes = 100 * capitulo;
    save.recompensas.diamantes += premios.diamantes;
  } else if (capitulo === 1 && marco === 20) {
    // Este prêmio pode ser resgatado antes do primeiro chefe. Não saltar
    // dezenas de níveis nem reabrir o identificador do resgate original.
    const par = cap.parEssencia;
    adicionarEssencia(save, par, 'menor', 4);
    adicionarEssencia(save, par, 'media', 1);
    premios.essencias = { par, menor: 4, media: 1 };
  } else if (marco === 20) {
    const id = capitulo >= CAPITULO_POCAO_GRANDE_MINI ? 'pocao_xp_g' : pocaoMediaOuPequenaMini(capitulo);
    darPocao(save, id, 1);
    premios[id] = 1;
  } else if (marco === 30) {
    const r = concederReliquiaCampanha(save, { elemento: cap.elemento, raridade: 'rara', fonte: `cm:bau30:${capitulo}`, rng });
    if (!r.ok || !r.reliquia) return { ok: false, motivo: r.motivo || 'Relíquia indisponível.' };
    premios.reliquia = r.reliquia;
  }
  cm.bausCapituloPagos[chave] = true;
  return { ok: true, capitulo, marco, premios };
}


// Baús de fase disponíveis de todos os capítulos abertos.
export function bausDeFaseDisponiveisCampanhaMini(save) {
  const candidatos = [];
  for (const { capitulo } of CAPITULOS_CAMPANHA_MINI) {
    const estado = statusCapitulo(save, capitulo);
    if (!estado?.desbloqueado) continue;
    for (const { id, desbloqueada, estrelas, bauColetado } of estado.fasesStatus) {
      if (desbloqueada && estrelas >= 3 && !bauColetado)
        candidatos.push({ faseId: id, chave: `fase:${id}`, titulo: `Fase ${id} · 3★` });
    }
    // N319 — a fase escondida (Endless Zone) também grava estrelas e tem baú
    // de 3★ devedor (coletarBauFase paga); sem isto ele era inalcançável.
    const esc = estado.escondidaStatus;
    if (esc?.desbloqueada && esc.estrelas >= 3 && !esc.bauColetado)
      candidatos.push({ faseId: esc.id, chave: `fase:${esc.id}`, titulo: `Endless Zone ${capitulo} · 3★` });
  }
  return candidatos;
}

export function bausDisponiveisCampanhaMini(save, capituloAtual = null) {
  const fases = bausDeFaseDisponiveisCampanhaMini(save);
  if (!Number.isInteger(capituloAtual)) return fases;
  const estado = statusCapitulo(save, capituloAtual);
  if (!estado?.desbloqueado) return fases;
  const marcos = estado.baus.filter(({ atingido, coletado }) => atingido && !coletado)
    .map(({ marco }) => ({ capitulo: capituloAtual, marco, chave: `cap:${capituloAtual}:${marco}`,
      titulo: `Capítulo ${capituloAtual} · ${marco}★` }));
  return [...fases, ...marcos];
}

export function coletarBausDisponiveisCampanhaMini(save, capituloAtual = null) {
  const coletados = [], falhas = [];
  for (const ref of bausDisponiveisCampanhaMini(save, capituloAtual)) {
    const r = ref.faseId ? coletarBauFase(save, ref.faseId) : coletarBauCapitulo(save, ref.capitulo, ref.marco);
    if (r.ok) coletados.push({ ...ref, premios: r.premios });
    else falhas.push({ ...ref, motivo: r.motivo || 'Baú indisponível.' });
  }
  return { coletados, falhas };
}

// Preserva os consumidores que explicitamente pedem só baús de fase.
export function coletarBausDeFaseDisponiveisCampanhaMini(save) {
  return coletarBausDisponiveisCampanhaMini(save);
}
