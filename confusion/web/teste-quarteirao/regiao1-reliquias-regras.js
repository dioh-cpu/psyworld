// Relíquias (reforço por raridade, recalibração nv.100, 14 conjuntos), Bolsa 200 vagas e Armas Únicas (5º espaço).
// Regras 100% puras (sem DOM). O poder é uma métrica, não um limitador do equipamento.
import { registrarGeradorReliquiaCampanha, parEssenciaDoElemento } from './regiao1-campanha-mini-regras.js';
import { SET_ZENITH_FAIRY_QUEEN } from './regiao1-banner-semanal-nebulimperatriz-dados.js';
import { CACADOR_POR_PECAS } from './regiao1-reliquias-farm.js';
import { registrarGeradorReliquiaRegiao } from './regiao1-regioes-regras.js';
import { registrarMarco } from './regiao1-missoes-regras.js';
import { linhagemArmaUnicaDe, LINHAGENS_ARMAS_UNICAS, TORRES_CFG } from './regiao1-torres-regras.js';
import { ELEMENTO_DA_ESPECIE, ESPECIES } from '../species.js';
import { CLASSE_DA_ESPECIE } from './regiao1-progressao.js';
import { LINHAGENS_REINOS } from './regiao1-kits-reinos.js';
import { elementoDaRoupaInicial } from './regiao1-iniciais-visuais.js';

export const RELIQUIAS_CFG = {
  capacidadeBase: 200,
  capacidadeMax: 500,
  reforcoMax: 200, // teto absoluto (mítica); cada raridade respeita TETO_NIVEL_RELIQUIA_POR_RARIDADE
  nivelRecalibrarMin: 100,
};

export const EXPANSAO_BOLSA_RELIQUIAS = Object.freeze({ vagas: 5, custoInicial: 10_000, aumento: 1.2 });

export function estadoExpansaoBolsaReliquias(save) {
  const r = reliquiasDe(save);
  const { vagas, custoInicial, aumento } = EXPANSAO_BOLSA_RELIQUIAS;
  const etapas = Math.floor((r.capacidade - RELIQUIAS_CFG.capacidadeBase) / vagas);
  const podeExpandir = r.capacidade + vagas <= RELIQUIAS_CFG.capacidadeMax;
  const custo = podeExpandir ? Math.round(custoInicial * aumento ** etapas) : null;
  const ouro = Math.max(0, Number(save?.recompensas?.gold) || 0);
  return { usadas: r.bolsa.length, capacidade: r.capacidade, vagas, custo, ouro, lotada: r.bolsa.length >= r.capacidade,
    podeExpandir, temOuro: podeExpandir && ouro >= custo };
}

export function comprarEspacoBolsaReliquias(save) {
  const e = estadoExpansaoBolsaReliquias(save);
  if (!e.podeExpandir) return { ok: false, motivo: 'A Bolsa de Relíquias atingiu o limite de expansão.' };
  if (!e.temOuro) return { ok: false, motivo: 'Ouro insuficiente para ampliar a bolsa.' };
  save.recompensas.gold -= e.custo;
  reliquiasDe(save).capacidade += e.vagas;
  return { ok: true, custo: e.custo, vagas: e.vagas, capacidade: e.capacidade + e.vagas };
}

export const TETO_NIVEL_RELIQUIA_POR_RARIDADE = {
  comum: 10,
  incomum: 20,
  rara: 30,
  epica: 50,
  lendaria: 80,
  mitica: 200,
};

export function nivelMaximoReliquia(raridade = 'comum') {
  return TETO_NIVEL_RELIQUIA_POR_RARIDADE[raridade] || TETO_NIVEL_RELIQUIA_POR_RARIDADE.comum;
}

export const RARIDADES_ORDEM = ['comum', 'incomum', 'rara', 'epica', 'lendaria', 'mitica'];
export const SECUNDARIOS_POR_RARIDADE = { comum: 2, incomum: 3, rara: 4, epica: 6, lendaria: 8, mitica: 10 };
const ESCALA_LEGADA = { comum: 0.28, incomum: 0.38, rara: 0.48, epica: 0.72, lendaria: 1, mitica: 1.12 };
export const GANHO_REFORCO_RELIQUIA = 0.02;
export const ESCALA_RARIDADE = Object.freeze(Object.fromEntries(RARIDADES_ORDEM.map((raridade, i) =>
  [raridade, Number(([1.2, 1.3, 1.4, 1.5, 1.6].slice(0, i).reduce((v, passo) => v * passo, 0.28)).toFixed(8))])));
const versaoAtributos = 2;
const precisao = (v) => Number(v.toFixed(8));
const multReforco = (nv) => 1 + nv * GANHO_REFORCO_RELIQUIA;
const escalaSecundario = (raridade) => (0.75 + 0.25 * ESCALA_LEGADA.comum) * (ESCALA_RARIDADE[raridade] || ESCALA_RARIDADE.comum) / ESCALA_RARIDADE.comum;
const OURO_DESMONTE_BASE = { comum: 40, incomum: 80, rara: 160, epica: 320, lendaria: 640, mitica: 1200 };

export const PARTES_RELIQUIA = {
  coroa: { id: 'coroa', nome: 'Coroa', fixo: true, opcoesPrincipais: ['vida_flat'] },
  amuleto: { id: 'amuleto', nome: 'Amuleto', fixo: true, opcoesPrincipais: ['ataque_flat'] },
  anel: { id: 'anel', nome: 'Anel', fixo: false, opcoesPrincipais: ['ataque_pct', 'vida_pct', 'defesa_pct'] },
  talisma: { id: 'talisma', nome: 'Talismã', fixo: false, opcoesPrincipais: ['velocidade', 'defesa_pct', 'vida_pct'] },
};

// Bases do atributo principal antes dos multiplicadores de raridade e reforço.
const BASE_PRINCIPAL = {
  vida_flat: 80, ataque_flat: 15, ataque_pct: 0.06, vida_pct: 0.06, defesa_pct: 0.06,
  precisao_efeito: 0.06, resistencia: 0.06, critico: 0.05, velocidade: 5, roubo_vida: 0.02,
};

export const POOL_SECUNDARIOS = Object.freeze([
  'ataque_pct', 'defesa_pct', 'vida_pct', 'velocidade_pct',
  'critico', 'dano_critico', 'roubo_vida', 'ganho_ouro', 'ganho_xp', 'chance_drop',
]);
export const FAIXAS_SECUNDARIOS = Object.freeze({
  comum:    { geral: [0.01, 0.03], danoCritico: [0.10, 0.30] },
  incomum:  { geral: [0.03, 0.05], danoCritico: [0.30, 0.40] },
  rara:     { geral: [0.05, 0.07], danoCritico: [0.40, 0.50] },
  epica:    { geral: [0.07, 0.10], danoCritico: [0.50, 0.60] },
  lendaria: { geral: [0.10, 0.13], danoCritico: [0.60, 0.70] },
  mitica:   { geral: [0.13, 0.20], danoCritico: [0.70, 1.00] },
});
function faixaSecundario(attr, raridade) {
  const f = FAIXAS_SECUNDARIOS[raridade] || FAIXAS_SECUNDARIOS.comum;
  return attr === 'dano_critico' ? f.danoCritico : f.geral;
}
// A faixa da raridade limita só o valor sorteado na origem, não o reforço.
function aplicarNivelSecundario(valor, fator) {
  const reforcado = Number(valor) * fator;
  return Number.isFinite(reforcado) ? precisao(reforcado) : 0;
}

// 14 conjuntos como dados puros (Claude aplica em combate)
export const CONJUNTOS_RELIQUIAS = {
  cacador: {
    id: 'cacador',
    nome: 'Caçador',
    todosCalaboucos: true,
    pecas2: CACADOR_POR_PECAS[2],
    pecas3: CACADOR_POR_PECAS[3],
    pecas4: CACADOR_POR_PECAS[4],
  },
  sanguessuga: {
    id: 'sanguessuga',
    nome: 'Sanguessuga',
    todosCalaboucos: true,
    calabouco: 'cripta-velada',
    pecas2: { roubo_vida: 0.10, desc: '10% roubo de vida' },
    pecas4: { roubo_vida: 0.15, desc: '15% roubo de vida' },
  },
  furia: {
    id: 'furia',
    nome: 'Fúria',
    calabouco: 'forja-rubra',
    pecas2: { ataque_pct: 0.15, desc: '+15% ataque' },
    pecas4: { ataque_pct: 0.35, desc: '+35% ataque' },
  },
  muralha: {
    id: 'muralha',
    nome: 'Muralha',
    calabouco: 'mina-profunda',
    pecas2: { defesa_pct: 0.15, desc: '+15% defesa' },
    pecas4: { defesa_pct: 0.35, desc: '+35% defesa' },
  },
  vigor: {
    id: 'vigor',
    nome: 'Vigor',
    calabouco: 'bosque-cativo',
    pecas2: { vida_pct: 0.15, desc: '+15% vida' },
    pecas4: { vida_pct: 0.35, desc: '+35% vida' },
  },
  impeto: {
    id: 'impeto',
    nome: 'Ímpeto',
    calabouco: 'gruta-mares',
    pecas2: null,
    pecas4: { velocidade_pct: 0.25, desc: '+25% velocidade' },
  },
  precisao: {
    id: 'precisao',
    nome: 'Precisão',
    calabouco: 'templo-alvorecer',
    pecas2: { critico: 0.12, desc: '+12% crítico' },
    pecas4: null,
  },
  destruicao: {
    id: 'destruicao',
    nome: 'Destruição',
    calabouco: 'forja-rubra',
    pecas2: null,
    pecas4: { dano_critico: 0.40, desc: '+40% dano crítico' },
  },
  'contra-ataque': {
    id: 'contra-ataque',
    nome: 'Contra-ataque',
    calabouco: 'mina-profunda',
    pecas2: null,
    pecas4: { contraAtaqueChance: 0.20, desc: '20% de contra-atacar' },
  },
  eco: {
    id: 'eco',
    nome: 'Eco',
    calabouco: 'gruta-mares',
    pecas2: null,
    pecas4: { ecoReducaoCdChance: 0.20, desc: '20% de reduzir 1 recarga' },
  },
  imunidade: {
    id: 'imunidade',
    nome: 'Imunidade',
    calabouco: 'templo-alvorecer',
    pecas2: { imunidadePrimeiroTurno: true, desc: 'Imune a efeitos negativos no 1º turno' },
    pecas4: null,
  },
  vinculo: {
    id: 'vinculo',
    nome: 'Vínculo',
    calabouco: 'bosque-cativo',
    pecas2: null,
    pecas4: { bonusCuraEscudo: 0.20, desc: 'Curas e escudos +20%' },
  },
  'panico-contido': {
    id: 'panico-contido',
    nome: 'Pânico Contido',
    calabouco: 'cripta-velada',
    pecas2: null,
    pecas4: { panicoContido: { limiarHp: 0.30, ataque_pct: 0.20, turnos: 2, usosPorBatalha: 1 }, desc: 'Abaixo de 30% de vida, +20% ataque por 2 turnos (1×/batalha)' },
  },
  // Set exclusivo do Banner Semanal da Nebulimperatriz (decisão do João 2026-12-05):
  // só a Nebulimperatriz pode equipar (exclusivoPara). É o único set com bónus de
  // 3 peças (pecas3) — ver conjuntosAtivosDoOnirico. O bónus de 4 peças é dado
  // puro por enquanto (efeito de combate pendente no motor).
  'zenith-fairy-queen': SET_ZENITH_FAIRY_QUEEN,
};

const CONJUNTO_DEFAULT_POR_PAR = {
  ignea: 'furia',
  mares: 'impeto',
  verde: 'vigor',
  mineral: 'muralha',
  solar: 'precisao',
  sombria: 'sanguessuga',
  glacial: 'muralha',
  draconica: 'furia',
  arcana: 'eco',
};

const PAR_NOME_ICONE = {
  ignea: 'fogo-eletrico',
  mares: 'agua-voador',
  verde: 'planta-inseto',
  mineral: 'terra-pedra-aco',
  solar: 'luz-neutro',
  sombria: 'trevas-fantasma',
  glacial: 'agua-voador',
  draconica: 'fogo-eletrico',
  arcana: 'luz-neutro',
};

export function iconeReliquia(parte, elemento) {
  const parSlug = PAR_NOME_ICONE[parEssenciaDoElemento(elemento)] || 'luz-neutro';
  return `assets/confusion/interface/reliquias/${parte}-${parSlug}.png`;
}

export function reliquiasDe(save) {
  const idle = save?.idle || (save ? (save.idle = {}) : {});
  if (!idle.reliquias || typeof idle.reliquias !== 'object') idle.reliquias = {};
  const r = idle.reliquias;
  r.bolsa ||= [];
  r.equipadas ||= {};
  r.predefinicoes ||= {};
  r.capacidade = Math.max(RELIQUIAS_CFG.capacidadeBase, Math.min(RELIQUIAS_CFG.capacidadeMax, Math.floor(Number(r.capacidade) || RELIQUIAS_CFG.capacidadeBase)));
  r.poReforco = Math.max(0, Math.floor(Number(r.poReforco) || 0));
  r.seq = Math.max(r.bolsa.length, Math.floor(Number(r.seq) || 0));
  for (const item of r.bolsa) {
    if (!item?.principal) continue;
    if (item.versaoAtributos !== versaoAtributos) {
      item.principal.valor = valorPrincipalNoNivel(item.principal.attr, item.raridade, item.reforco);
      const fator = escalaSecundario(item.raridade) / (0.75 + 0.25 * (ESCALA_LEGADA[item.raridade] || ESCALA_LEGADA.comum));
      for (const sec of item.secundarios || []) sec.valor = precisao((Number(sec.valor) || 0) * fator);
      item.versaoAtributos = versaoAtributos;
    }
    const qtd = SECUNDARIOS_POR_RARIDADE[item.raridade] ?? 2;
    item.secundarios ||= [];
    if (item.secundarios.length > qtd) item.secundarios.length = qtd;
    if (item.secundarios.length < qtd) {
      // Cada save antigo completa só os espaços faltantes e conserva os já existentes.
      let estado = Array.from(String(item.id || '') + item.raridade).reduce((h,c) => Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0, 2166136261);
      const rng = () => { estado = (Math.imul(1664525, estado) + 1013904223) >>> 0; return estado / 4294967296; };
      while (item.secundarios.length < qtd) adicionarSecundario(item.secundarios, item.raridade, item.reforco, rng);
    }
  }
  return r;
}

export function valorPrincipalNoNivel(attr, raridade, reforco = 0) {
  const base = BASE_PRINCIPAL[attr] ?? BASE_PRINCIPAL.ataque_pct;
  const nv = Math.max(0, Math.min(nivelMaximoReliquia(raridade), Math.floor(Number(reforco) || 0)));
  const escala = ESCALA_RARIDADE[raridade] || ESCALA_RARIDADE.comum;
  // ATQ fixo é o principal exclusivo de Amuletos. Comum fica em 4,20;
  // Incomum começa em 15, preservando os multiplicadores dos degraus acima.
  const principal = attr === 'ataque_flat' && escala > ESCALA_RARIDADE.comum
    ? 15 * escala / ESCALA_RARIDADE.incomum
    : base * escala;
  return precisao(principal * multReforco(nv));
}

export function valorPrincipalReliquia(rel) {
  if (rel?.parte === 'amuleto' && rel.principal?.attr === 'ataque_flat') {
    return valorPrincipalNoNivel(rel.principal.attr, rel.raridade, rel.reforco);
  }
  return rel?.principal?.valor;
}

function sortearValorSecundario(attr, raridade, rng) {
  const [min, max] = faixaSecundario(attr, raridade);
  return precisao(min + rng() * (max - min));
}

// Cada espaço sorteia entre todos os tipos com a mesma chance, inclusive se
// outro espaço (ou o principal) já tiver o mesmo atributo.
function adicionarSecundario(secundarios, raridade, nivel, rng) {
  const attr = POOL_SECUNDARIOS[Math.floor(rng() * POOL_SECUNDARIOS.length) % POOL_SECUNDARIOS.length];
  secundarios.push({ attr, valor: aplicarNivelSecundario(sortearValorSecundario(attr, raridade, rng), multReforco(nivel || 0)) });
}

export function gerarReliquia({
  id = 'rel_1',
  parte = null,
  conjunto = null,
  elemento = 'planta',
  raridade = 'comum',
  principalAttr = null,
  fonte = 'drop',
  rng = Math.random,
} = {}) {
  const rar = RARIDADES_ORDEM.includes(raridade) ? raridade : 'comum';
  const partesKeys = Object.keys(PARTES_RELIQUIA);
  const p = PARTES_RELIQUIA[parte] ? parte : partesKeys[Math.floor(rng() * partesKeys.length) % partesKeys.length];
  const partDef = PARTES_RELIQUIA[p];
  const attr = principalAttr && partDef.opcoesPrincipais.includes(principalAttr)
    ? principalAttr
    : partDef.opcoesPrincipais[Math.floor(rng() * partDef.opcoesPrincipais.length) % partDef.opcoesPrincipais.length];
  const conj = CONJUNTOS_RELIQUIAS[conjunto] ? conjunto : (CONJUNTO_DEFAULT_POR_PAR[parEssenciaDoElemento(elemento)] || 'cacador');

  const qtdSec = SECUNDARIOS_POR_RARIDADE[rar] || 0;
  const secundarios = [];
  for (let i = 0; i < qtdSec; i++) adicionarSecundario(secundarios, rar, 0, rng);

  return {
    id,
    parte: p,
    conjunto: conj,
    elemento,
    raridade: rar,
    reforco: 0,
    ouroReforcoPago: 0,
    versaoAtributos,
    principal: { attr, valor: valorPrincipalNoNivel(attr, rar, 0) },
    secundarios,
    trancada: false,
    fonte,
  };
}

export function concederReliquia(save, opts = {}) {
  const r = reliquiasDe(save);
  if (r.bolsa.length >= r.capacidade) {
    return { ok: false, lotada: true, capacidade: r.capacidade, motivo: `Bolsa de relíquias lotada (${r.bolsa.length}/${r.capacidade}).` };
  }
  r.seq += 1;
  // Guarda de id único (mesma dos irmãos fundirReliquias/invocarReliquiasOuro):
  // seq dessincronizado (ex.: save importado) não pode cunhar id duplicado (N418).
  if (!opts.id) {
    const ocupadas = new Set(r.bolsa.map((x) => x?.id));
    while (ocupadas.has(`rel_${r.seq}`)) r.seq += 1;
  }
  const reliquia = gerarReliquia({ ...opts, id: opts.id || `rel_${r.seq}` });
  r.bolsa.push(reliquia);
  return { ok: true, reliquia };
}

// Registra gerador real na Campanha Mini, Calabouços e Regiões 3–12
registrarGeradorReliquiaCampanha(concederReliquia);
registrarGeradorReliquiaRegiao(concederReliquia);

function acharReliquia(save, relId) {
  return reliquiasDe(save).bolsa.find((x) => x.id === relId) || null;
}

function acharUnidade(save, uid) {
  return (save?.idle?.equipe || []).find((u) => u?.uid === uid)
    || (save?.idle?.banco || []).find((u) => u?.uid === uid)
    || null;
}

function elementoDaUnidade(u) {
  return u?.elemento || ELEMENTO_DA_ESPECIE[u?.especie] || 'neutro';
}

// N269 (decisão do João 07/12 21:48): onírico de 2 elementos equipa relíquia
// de QUALQUER um dos dois elementos (primário ou secundário). Ex.: Vaelirion
// (água+dragão) equipa relíquia de água e de dragão.
// Guarda-roupa (decisão do usuário 16/12): inicial F1 vestindo outra roupa
// equipa relíquias do elemento natural E do elemento da roupa. Trocar de roupa
// não desequipa nada.
export function elementosDaUnidade(u) {
  const els = [elementoDaUnidade(u), u?.elementoSecundario || ESPECIES[u?.especie]?.elementoSecundario, elementoDaRoupaInicial(u)].filter(Boolean);
  return [...new Set(els)];
}

function findEquippedOwner(r, relId) {
  for (const [uid, slots] of Object.entries(r.equipadas || {})) {
    for (const [parte, id] of Object.entries(slots || {})) {
      if (id === relId) return { uid, parte };
    }
  }
  return null;
}

export function custoReforcoReliquia(reforcoAtual, raridade = 'comum') {
  const prox = Math.floor(Number(reforcoAtual) || 0) + 1;
  const indiceRaridade = Math.max(0, RARIDADES_ORDEM.indexOf(raridade));
  const multRaridade = raridade === 'mitica' ? 3 * 1.20 ** 4 : 1.20 ** indiceRaridade;
  const ouro = Math.round(500 * 1.10 ** (prox - 1) * multRaridade);
  return { ouro };
}

// Peças novas registram a despesa real; saves anteriores não tinham
// histórico de preços e recebem o equivalente dos níveis na tabela atual.
export function ouroInvestidoReforcoReliquia(rel) {
  const nivel = Math.max(0, Math.min(nivelMaximoReliquia(rel?.raridade), Math.floor(Number(rel?.reforco) || 0)));
  if (!nivel) return 0;
  const registrado = rel?.ouroReforcoPago;
  if (Number.isSafeInteger(registrado) && registrado >= 0) return registrado;
  let ouro = 0;
  for (let n = 0; n < nivel; n++) ouro += custoReforcoReliquia(n, rel.raridade).ouro;
  return ouro;
}

export function reforcarReliquia(save, relId, { rng = Math.random } = {}) {
  const r = reliquiasDe(save);
  const rel = acharReliquia(save, relId);
  if (!rel) return { ok: false, motivo: 'Relíquia não encontrada.' };
  const teto = nivelMaximoReliquia(rel.raridade);
  if ((rel.reforco || 0) >= teto) {
    return { ok: false, jaMaximo: true, teto, motivo: `Relíquia ${rel.raridade} já está no nível máximo (+${teto}).` };
  }

  const custo = custoReforcoReliquia(rel.reforco || 0, rel.raridade);
  save.recompensas = save.recompensas || { gold: 0, diamantes: 0, xp: 0 };
  if ((save.recompensas.gold || 0) < custo.ouro) {
    return { ok: false, motivo: `Ouro insuficiente (precisa ${custo.ouro}, saldo ${save.recompensas.gold || 0}).` };
  }
  const ouroInvestido = ouroInvestidoReforcoReliquia(rel);
  save.recompensas.gold -= custo.ouro;
  rel.ouroReforcoPago = ouroInvestido + custo.ouro;
  rel.reforco = (rel.reforco || 0) + 1;
  rel.principal.valor = valorPrincipalNoNivel(rel.principal.attr, rel.raridade, rel.reforco);

  rel.secundarios ||= [];
  const fatorNivel = multReforco(rel.reforco) / multReforco(rel.reforco - 1);
  for (const sec of rel.secundarios) sec.valor = aplicarNivelSecundario(sec.valor, fatorNivel);
  registrarMarco(save, 'reliquia_reforco', { nivel: rel.reforco });
  return { ok: true, reliquia: rel, custo };
}

export function recalibrarReliquia(save, relId, idxSecundario, uidOuNivelOnirico, { rng = Math.random } = {}) {
  const nivelOnirico = typeof uidOuNivelOnirico === 'number'
    ? uidOuNivelOnirico
    : (acharUnidade(save, uidOuNivelOnirico)?.nivel || 1);
  if (nivelOnirico < RELIQUIAS_CFG.nivelRecalibrarMin) {
    return { ok: false, motivo: `Recalibração exige Onírico nível ${RELIQUIAS_CFG.nivelRecalibrarMin}+.` };
  }
  const r = reliquiasDe(save);
  const rel = acharReliquia(save, relId);
  if (!rel) return { ok: false, motivo: 'Relíquia não encontrada.' };
  const secAtual = rel.secundarios?.[idxSecundario];
  if (!secAtual) return { ok: false, motivo: 'Atributo secundário inválido.' };
  if (secAtual.trancado === true) return { ok: false, motivo: 'Destrave este atributo secundário antes de recalibrar.' };

  const custoOuro = 1200;
  save.recompensas = save.recompensas || { gold: 0, diamantes: 0, xp: 0 };
  if ((save.recompensas.gold || 0) < custoOuro) return { ok: false, motivo: 'Ouro insuficiente para recalibrar.' };

  const pool = POOL_SECUNDARIOS.filter((s) => s !== secAtual.attr);
  if (!pool.length) return { ok: false, motivo: 'Sem atributo secundário disponível para troca.' };

  save.recompensas.gold -= custoOuro;
  const novoAttr = pool[Math.floor(rng() * pool.length) % pool.length];
  const anterior = { ...secAtual };
  rel.secundarios[idxSecundario] = { attr: novoAttr, valor: aplicarNivelSecundario(sortearValorSecundario(novoAttr, rel.raridade, rng), multReforco(rel.reforco)) };
  return { ok: true, anterior, novo: { ...rel.secundarios[idxSecundario] }, reliquia: rel };
}

export function trancarReliquia(save, relId, trancada = true) {
  const rel = acharReliquia(save, relId);
  if (!rel) return { ok: false, motivo: 'Relíquia não encontrada.' };
  rel.trancada = Boolean(trancada);
  return { ok: true, id: relId, trancada: rel.trancada };
}

export function desmontarReliquia(save, relId) {
  const r = reliquiasDe(save);
  const idx = r.bolsa.findIndex((x) => x.id === relId);
  if (idx < 0) return { ok: false, motivo: 'Relíquia não encontrada.' };
  const rel = r.bolsa[idx];
  if (rel.trancada) return { ok: false, motivo: 'Relíquia trancada não pode ser desmontada.' };
  if (findEquippedOwner(r, relId)) return { ok: false, motivo: 'Desequipe a relíquia antes de desmontar.' };

  const ouroGanho = (OURO_DESMONTE_BASE[rel.raridade] || 40) + (rel.reforco || 0) * 5;
  save.recompensas ||= { gold: 0, diamantes: 0, xp: 0 };
  r.bolsa.splice(idx, 1);
  limparPredefinicoesDeReliquias(r, [relId]);
  save.recompensas.gold = (Number(save.recompensas.gold) || 0) + ouroGanho;
  return { ok: true, ouroGanho, removida: rel };
}

export function filtrarReliquias(save, filtros = {}) {
  const r = reliquiasDe(save);
  return r.bolsa.filter((rel) => {
    if (filtros.elemento && rel.elemento !== filtros.elemento) return false;
    if (filtros.elementos && !filtros.elementos.includes(rel.elemento)) return false;
    if (filtros.parte && rel.parte !== filtros.parte) return false;
    if (filtros.conjunto && rel.conjunto !== filtros.conjunto) return false;
    if (filtros.raridade && rel.raridade !== filtros.raridade) return false;
    if (filtros.trancada !== undefined && Boolean(rel.trancada) !== Boolean(filtros.trancada)) return false;
    if (filtros.disponivel && findEquippedOwner(r, rel.id)) return false;
    return true;
  });
}

export function conjuntosAtivosDoOnirico(save, uid) {
  const r = reliquiasDe(save);
  const slots = r.equipadas[uid] || {};
  const contagem = {};
  for (const parte of Object.keys(PARTES_RELIQUIA)) {
    const rel = slots[parte] ? acharReliquia(save, slots[parte]) : null;
    if (rel?.conjunto) contagem[rel.conjunto] = (contagem[rel.conjunto] || 0) + 1;
  }
  const ativos = [];
  for (const [cid, qtd] of Object.entries(contagem)) {
    const def = CONJUNTOS_RELIQUIAS[cid];
    if (!def) continue;
    if (qtd >= 4 && def.pecas4) ativos.push({ conjunto: cid, pecas: 4, bonus: def.pecas4 });
    else if (qtd >= 3 && def.pecas3) ativos.push({ conjunto: cid, pecas: 3, bonus: def.pecas3 });
    else if (qtd >= 3 && def.pecas3) ativos.push({ conjunto: cid, pecas: 3, bonus: def.pecas3 });
    else if (qtd >= 2 && def.pecas2) ativos.push({ conjunto: cid, pecas: 2, bonus: def.pecas2 });
  }
  return ativos;
}

export function equiparReliquia(save, uid, relId) {
  const unidade = acharUnidade(save, uid);
  if (!unidade) return { ok: false, motivo: 'Onírico não encontrado.' };
  const r = reliquiasDe(save);
  const rel = acharReliquia(save, relId);
  if (!rel) return { ok: false, motivo: 'Relíquia não encontrada.' };

  const elsUnidade = elementosDaUnidade(unidade);
  if (!elsUnidade.includes(rel.elemento)) {
    return {
      ok: false,
      elementoIncompativel: true,
      motivo: `Elemento incompatível: relíquia ${rel.elemento} só equipa em Onírico ${rel.elemento} (este Onírico: ${elsUnidade.join(' + ')}).`,
    };
  }

  // Sets exclusivos por espécie (ex.: Zenith of the Fairy Queen, só a Nebulimperatriz).
  const defConjunto = rel.conjunto ? CONJUNTOS_RELIQUIAS[rel.conjunto] : null;
  if (Array.isArray(defConjunto?.exclusivoPara) && !defConjunto.exclusivoPara.includes(unidade.especie)) {
    return {
      ok: false,
      exclusivoPara: true,
      motivo: `O set ${defConjunto.nome || rel.conjunto} só pode ser equipado por ${defConjunto.exclusivoPara.join(', ')}.`,
    };
  }

  const antigoDono = findEquippedOwner(r, relId);
  // Transferência de outro Onírico passa a ser informada no retorno (N387;
  // molde do resíduo do N1: equiparArmaUnica já devolve desequipadaDe).
  let transferidaDe = null;
  if (antigoDono) {
    delete r.equipadas[antigoDono.uid][antigoDono.parte];
    if (antigoDono.uid !== uid) {
      transferidaDe = { uid: antigoDono.uid, parte: antigoDono.parte, especie: acharUnidade(save, antigoDono.uid)?.especie || null };
    }
  }

  const eq = (r.equipadas[uid] ||= {});
  eq[rel.parte] = rel.id;

  const ativos = conjuntosAtivosDoOnirico(save, uid);
  if (ativos.some((a) => a.pecas >= 4)) registrarMarco(save, 'reliquia_conjunto4', {});
  return { ok: true, uid, parte: rel.parte, reliquia: rel, conjuntosAtivos: ativos, transferidaDe };
}

export function desequiparReliquia(save, uid, parte) {
  const r = reliquiasDe(save);
  if (!r.equipadas[uid]?.[parte]) return { ok: false, motivo: 'Espaço vazio.' };
  delete r.equipadas[uid][parte];
  return { ok: true, uid, parte };
}

export function desequiparArmaUnica(save, uid) {
  const a = armasUnicasDe(save);
  if (!a.equipadas?.[uid]) return { ok: false, motivo: 'Nenhuma Arma Única equipada.' };
  const linhagem = a.equipadas[uid];
  delete a.equipadas[uid];
  return { ok: true, uid, linhagem };
}

export function desequiparTodasReliquias(save, uid) {
  if (!acharUnidade(save, uid)) return { ok: false, motivo: 'Onírico não encontrado.' };
  const r = reliquiasDe(save);
  const slots = r.equipadas[uid];
  const quantidade = Object.keys(PARTES_RELIQUIA).filter((parte) => Boolean(slots?.[parte])).length;
  // "Desequipar tudo" abrange também o 5º espaço: a Arma Única (N395).
  const armaUnica = armasUnicasDe(save).equipadas?.[uid] || null;
  if (!quantidade && !armaUnica) return { ok: false, motivo: 'Nenhuma relíquia equipada.' };
  delete r.equipadas[uid];
  if (armaUnica) desequiparArmaUnica(save, uid);
  return { ok: true, uid, quantidade, armaUnica };
}

export function limparPredefinicoesDeReliquias(r, ids) {
  const alvos = new Set(ids);
  for (const presets of Object.values(r?.predefinicoes || {})) {
    for (const slots of Object.values(presets || {})) {
      for (const parte of Object.keys(slots || {})) {
        if (alvos.has(slots[parte])) delete slots[parte];
      }
    }
  }
}

export function salvarPredefinicaoReliquias(save, uid, nome = 'padrao') {
  const r = reliquiasDe(save);
  const slots = r.equipadas[uid] || {};
  if (!Object.values(slots).some(Boolean)) {
    return { ok: false, motivo: 'Nenhuma relíquia equipada para salvar.' };
  }
  (r.predefinicoes[uid] ||= {})[nome] = { ...slots };
  return { ok: true, uid, nome, slots: { ...slots } };
}

export function aplicarPredefinicaoReliquias(save, uid, nome = 'padrao') {
  const r = reliquiasDe(save);
  const preset = r.predefinicoes[uid]?.[nome];
  if (!preset) return { ok: false, motivo: 'Predefinição não encontrada.' };
  // Slots equipados que o preset não cobre são des-equipados (N270): aplicar o
  // conjunto restaura o conjunto, sem deixar relíquias extras para trás.
  // A Arma Única NÃO entra aqui: presets não a salvam/restauram (ver N395).
  const desequipadas = [];
  for (const parte of Object.keys(PARTES_RELIQUIA)) {
    if (!preset[parte] && r.equipadas[uid]?.[parte]) {
      delete r.equipadas[uid][parte];
      desequipadas.push(parte);
    }
  }
  const equipadas = [];
  const falhas = [];
  const transferencias = [];
  for (const parte of Object.keys(PARTES_RELIQUIA)) {
    const id = preset[parte];
    if (id) {
      const res = equiparReliquia(save, uid, id);
      if (res.ok) {
        equipadas.push(id);
        if (res.transferidaDe) transferencias.push(res.transferidaDe);
      } else falhas.push({ parte, id, motivo: res.motivo || 'Não foi possível equipar.' });
    }
  }
  if (!equipadas.length && !falhas.length) {
    return { ok: false, motivo: 'Predefinição vazia.', equipadas: [], desequipadas, transferencias };
  }
  if (falhas.length) {
    return {
      ok: false,
      motivo: `${falhas.length} relíquia(s) não puderam ser equipadas.`,
      equipadas,
      falhas,
      desequipadas,
      transferencias,
    };
  }
  return { ok: true, equipadas, desequipadas, transferencias };
}

export function equiparReliquiasRecomendadas(save, uid, { priorizarConjunto = null } = {}) {
  const unidade = acharUnidade(save, uid);
  if (!unidade) return { ok: false, motivo: 'Onírico não encontrado.' };
  const cls = CLASSE_DA_ESPECIE[unidade.especie] || 'guerreiro';
  const conjPref = priorizarConjunto || (cls === 'tanque' ? 'muralha' : cls === 'suporte' ? 'vinculo' : 'furia');

  const disponiveis = filtrarReliquias(save, { elementos: elementosDaUnidade(unidade) });
  const r = reliquiasDe(save);
  const equipadas = [];
  const transferencias = [];
  for (const parte of Object.keys(PARTES_RELIQUIA)) {
    const cands = disponiveis.filter((x) => {
      if (x.parte !== parte) return false;
      const dono = findEquippedOwner(r, x.id);
      return !dono || dono.uid === uid;
    });
    if (!cands.length) continue;
    cands.sort((a, b) => {
      const qualidade = (x) => {
        const attr = x.principal?.attr;
        const principal = (Number(valorPrincipalReliquia(x)) || 0) / valorPrincipalNoNivel(attr, x.raridade);
        // Compara a força do roll como fração do máximo da faixa, sem
        // dar a Dano Crítico peso extra apenas porque usa outra escala.
        const secundarios = (x.secundarios || []).reduce((total, s) =>
          total + (Number(s.valor) || 0) / (faixaSecundario(s.attr, x.raridade)[1] || 1), 0);
        return precisao(principal + secundarios);
      };
      return RARIDADES_ORDEM.indexOf(b.raridade) - RARIDADES_ORDEM.indexOf(a.raridade)
        || qualidade(b) - qualidade(a)
        || (b.reforco || 0) - (a.reforco || 0)
        || Number(b.conjunto === conjPref) - Number(a.conjunto === conjPref)
        || Number(b.id === r.equipadas[uid]?.[parte]) - Number(a.id === r.equipadas[uid]?.[parte])
        || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0);
    });
    const res = equiparReliquia(save, uid, cands[0].id);
    if (res.ok) {
      equipadas.push(cands[0]);
      if (res.transferidaDe) transferencias.push(res.transferidaDe);
    }
  }
  return { ok: true, equipadas, transferencias, conjuntosAtivos: conjuntosAtivosDoOnirico(save, uid) };
}

// ---- Armas Únicas (5º espaço por linhagem, dados de efeito para o combate) ----
export const ARMAS_UNICAS_CFG = {
  maxReforco: 5,
  fragmentosCriacao: TORRES_CFG.fragmentosParaArma, // 10
  bonusBase: 0.10,
  bonusPorReforco: 0.01, // +0: 10% -> +5: 15%
};

const ARMAS_UNICAS_ESPECIFICAS = {
  noctarn: { nome: 'Adaga do Eclipse Lunar', elemento: 'trevas', attr: 'critico', efeitoHabilidade: { alvo: 'suprema', tipo: 'ignorar_defesa', valor: 0.25, desc: '+25% penetração de defesa na suprema' }, efeitoPassivo: { tipo: 'buraco_negro_ataque', multDano: 0.5, desc: 'Ataques de Noctarion têm 10% de chance de abrir um Buraco Negro (0,5× ATQ em cada inimigo vivo; 50% de chance de atordoar cada alvo por 1 turno).' } },
  ignavor: { nome: 'Garras da Forja Solar', elemento: 'fogo', attr: 'ataque_pct', efeitoHabilidade: { alvo: 'passiva', tipo: 'espalhar_queimadura_abate', valor: 1, explosaoMult: 0.30, desc: 'Reaplicar sua queimadura soma a duração da habilidade. Ao morrer queimado, o inimigo explode (0,30× ATQ de Fogo) e passa a queimadura ao próximo inimigo elegível com a duração base.' } },
  vaelith: { nome: 'Cajado da Correnteza', elemento: 'agua', attr: 'ataque_pct', efeitoHabilidade: {
    alvo: 'suprema', tipo: 'espalhar_dano', valor: 0.20, desc: 'Vaelirion repete uma habilidade uma vez após abater um inimigo com ela. A Suprema mantém +20% de dano em área.',
    repetirHabilidadeAoAbaterVaelirion: true,
  } },
  brotavel: { nome: 'Égide do Bosque Vivo', elemento: 'planta', attr: 'vida_pct', efeitoHabilidade: {
    alvo: 'tecnica', tipo: 'escudo_proprio', valor: 0.15,
    desc: 'Florivel: aliados que caírem sob sua Regeneração voltam uma vez por batalha com 25% de vida e escudo de 10% por 3 turnos. A técnica mantém o escudo próprio de 15%.',
    reviverRegeneracaoFlorivel: Object.freeze({ vida: .25, escudo: .10, escudoTurnos: 3 }),
  } },
  solarin: { nome: 'Candelabro da Alvorada', elemento: 'luz', attr: 'bonus_cura', efeitoHabilidade: { alvo: 'suprema', tipo: 'purificar_aliados', valor: 1, desc: 'Remove 1 efeito negativo ao curar' }, efeitoPassivo: { tipo: 'escudo_e_renascimento_solar', escudoPct: 0.15, turnos: 3, renascerPiloto: true, desc: 'Ao atacar, protege os aliados vivos com 15% da vida máxima do primeiro alvo atingido. Renasce uma vez por batalha e protege o grupo com 100% da própria vida máxima.' } },
  abobrisco: { nome: 'Lanterna da Colheita Oca', elemento: 'planta', attr: 'defesa_pct', efeitoHabilidade: { alvo: 'tecnica', tipo: 'provocar_duracao', valor: 1, desc: 'Estende proteção ao time' } },
  velalume: { nome: 'Turíbulo da Luz Calma', elemento: 'luz', attr: 'bonus_cura', efeitoHabilidade: { alvo: 'suprema', tipo: 'regeneracao_extra', valor: 1, desc: '+1 turno de regeneração' } },
  mortalio: { nome: 'Grimório do Véu Violeta', elemento: 'fantasma', attr: 'ataque_pct', efeitoHabilidade: { alvo: 'tecnica', tipo: 'prolongar_buff', valor: 1, desc: '+1 turno em efeitos de suporte' } },
  vitrarco: { nome: 'Lâmina de Vitral Sombrio', elemento: 'trevas', attr: 'ataque_pct', efeitoHabilidade: { alvo: 'suprema', tipo: 'perfuracao', valor: 0.20, desc: '+20% dano contra escudos' } },
  abyssar: { nome: 'Ferrão do Abismo Profundo', elemento: 'trevas', attr: 'critico', efeitoHabilidade: { alvo: 'tecnica', tipo: 'recarga_abate', valor: 1, desc: '-1 recarga ao derrotar alvo' } },
};

function inferirAttrArma(classe) {
  if (classe === 'tanque') return 'vida_pct';
  if (classe === 'suporte') return 'bonus_cura';
  if (classe === 'assassino') return 'critico';
  return 'ataque_pct';
}

export const CATALOGO_ARMAS_UNICAS = Object.fromEntries(
  LINHAGENS_ARMAS_UNICAS.map((slug) => {
    const esp = ARMAS_UNICAS_ESPECIFICAS[slug];
    const reinoLin = LINHAGENS_REINOS.find((l) => linhagemArmaUnicaDe(l.nome) === slug);
    const especieOrig = reinoLin?.nome || Object.keys(ELEMENTO_DA_ESPECIE).find((k) => linhagemArmaUnicaDe(k) === slug) || slug;
    const classe = reinoLin?.classe || CLASSE_DA_ESPECIE[especieOrig] || 'guerreiro';
    const elemento = esp?.elemento || reinoLin?.elemento || ELEMENTO_DA_ESPECIE[especieOrig] || 'neutro';
    return [slug, {
      linhagem: slug,
      nome: esp?.nome || `Relíquia Ancestral de ${especieOrig}`,
      elemento,
      classe,
      attr: esp?.attr || inferirAttrArma(classe),
      valorBase: ARMAS_UNICAS_CFG.bonusBase,
      incrementoPorReforco: ARMAS_UNICAS_CFG.bonusPorReforco,
      icone: `assets/confusion/interface/armas-unicas/${slug}.png`,
      ...(esp?.efeitoPassivo ? { efeitoPassivo: Object.freeze({ ...esp.efeitoPassivo }) } : {}),
      efeitoHabilidade: esp?.efeitoHabilidade || { alvo: 'suprema', tipo: 'amplificar_suprema', valor: 0.15, desc: '+15% potência na habilidade suprema' },
    }];
  }),
);

export function armaUnicaDaLinhagem(especieOuSlug) {
  const slug = linhagemArmaUnicaDe(especieOuSlug);
  return CATALOGO_ARMAS_UNICAS[slug] || {
    linhagem: slug,
    nome: `Arma Única de ${slug}`,
    elemento: 'neutro',
    classe: 'guerreiro',
    attr: 'ataque_pct',
    valorBase: ARMAS_UNICAS_CFG.bonusBase,
    incrementoPorReforco: ARMAS_UNICAS_CFG.bonusPorReforco,
    icone: `assets/confusion/interface/armas-unicas/${slug}.png`,
    efeitoHabilidade: { alvo: 'suprema', tipo: 'amplificar_suprema', valor: 0.15, desc: '+15% potência na habilidade suprema' },
  };
}

export function armasUnicasDe(save) {
  const idle = save?.idle || (save ? (save.idle = {}) : {});
  if (!idle.armasUnicas || typeof idle.armasUnicas !== 'object') idle.armasUnicas = {};
  const a = idle.armasUnicas;
  a.fragmentos ||= {};
  a.possuidas ||= {};
  a.equipadas ||= {};
  a.poUnico = Math.max(0, Math.floor(Number(a.poUnico) || 0));
  a.escolhasPendentes = Math.max(0, Math.floor(Number(a.escolhasPendentes) || 0));
  a.liberadasPorNivel100 ||= {};
  return a;
}

export function valorAtributoArmaUnica(arma, reforco = 0) {
  const nv = Math.max(0, Math.min(ARMAS_UNICAS_CFG.maxReforco, Number(reforco) || 0));
  return Number((arma.valorBase + nv * arma.incrementoPorReforco).toFixed(4));
}

// N384: a forja grátis vale quando a linhagem tem Onírico Nv.100 (vivo em
// equipe/banco) ou o marco de Nv.100 já foi registrado (inclui chaves
// legadas com nome da espécie, tolerância do N6). Mesmo cálculo que
// criarArmaUnica usava inline; a UI consulta o mesmo predicado.
export function linhagemTemNivel100(save, especieOuLinhagem) {
  const slug = linhagemArmaUnicaDe(especieOuLinhagem);
  const a = armasUnicasDe(save);
  return Boolean(a.liberadasPorNivel100[slug])
    || Object.keys(a.liberadasPorNivel100).some((k) => a.liberadasPorNivel100[k] && linhagemArmaUnicaDe(k) === slug)
    || [...(save?.idle?.equipe || []), ...(save?.idle?.banco || [])].some((u) => u?.especie && linhagemArmaUnicaDe(u.especie) === slug && (Number(u.nivel) || 1) >= 100);
}

export function criarArmaUnica(save, especieOuLinhagem) {
  const slug = linhagemArmaUnicaDe(especieOuLinhagem);
  const a = armasUnicasDe(save);
  if (a.possuidas[slug]) return { ok: false, jaPossui: true, motivo: 'Arma única desta linhagem já foi criada.' };

  const temNv100 = linhagemTemNivel100(save, especieOuLinhagem);
  const frags = a.fragmentos[slug] || 0;

  if (!temNv100 && frags < ARMAS_UNICAS_CFG.fragmentosCriacao) {
    return { ok: false, motivo: `Faltam fragmentos para ${slug} (${frags}/${ARMAS_UNICAS_CFG.fragmentosCriacao}).` };
  }
  if (!temNv100) a.fragmentos[slug] = frags - ARMAS_UNICAS_CFG.fragmentosCriacao;
  else a.liberadasPorNivel100[slug] = true;

  a.possuidas[slug] = { reforco: 0, viaNivel100: temNv100 };
  registrarMarco(save, 'arma_unica', { linhagem: slug, qtd: 1 });
  return { ok: true, linhagem: slug, def: armaUnicaDaLinhagem(slug), estado: a.possuidas[slug], fragmentosRestantes: a.fragmentos[slug] || 0 };
}

export function reforcarArmaUnica(save, especieOuLinhagem) {
  const slug = linhagemArmaUnicaDe(especieOuLinhagem);
  const a = armasUnicasDe(save);
  const estado = a.possuidas[slug];
  if (!estado) return { ok: false, motivo: 'Crie esta arma única antes de reforçar.' };
  if ((estado.reforco || 0) >= ARMAS_UNICAS_CFG.maxReforco) {
    return { ok: false, jaMaximo: true, motivo: 'Arma única já está em +5.' };
  }
  const custoFrags = (estado.reforco || 0) + 1;
  const frags = a.fragmentos[slug] || 0;
  if (frags < custoFrags) {
    return { ok: false, motivo: `Faltam fragmentos extras para +${estado.reforco + 1} (${frags}/${custoFrags}).` };
  }
  a.fragmentos[slug] = frags - custoFrags;
  estado.reforco += 1;
  return { ok: true, linhagem: slug, reforco: estado.reforco, fragmentosRestantes: a.fragmentos[slug] };
}

export function equiparArmaUnica(save, uid, especieOuLinhagem = null) {
  const unidade = acharUnidade(save, uid);
  if (!unidade) return { ok: false, motivo: 'Onírico não encontrado.' };
  const linUnidade = linhagemArmaUnicaDe(unidade.especie);
  const slug = especieOuLinhagem ? linhagemArmaUnicaDe(especieOuLinhagem) : linUnidade;
  if (slug !== linUnidade) {
    return { ok: false, motivo: `Arma única de ${slug} só pode equipar na linhagem ${slug}.` };
  }
  const a = armasUnicasDe(save);
  if (!a.possuidas[slug]) return { ok: false, motivo: 'Arma única ainda não criada.' };
  // Arma Única é uma só por linhagem: equipar noutra unidade des-equipa a anterior (N1).
  let desequipadaDe = null;
  for (const [outroUid, slugEquipada] of Object.entries(a.equipadas || {})) {
    if (outroUid !== uid && slugEquipada === slug) {
      delete a.equipadas[outroUid];
      desequipadaDe = outroUid;
    }
  }
  a.equipadas[uid] = slug;
  return { ok: true, uid, linhagem: slug, arma: armaUnicaDaLinhagem(slug), reforco: a.possuidas[slug].reforco, desequipadaDe };
}

// ---- Agregação de bônus e medição de poder ----
const REF_STATS_NV100 = { hp: 1358, atk: 333, def: 144, vel: 100 };

export function calcularBonusEquipamentoOnirico(save, unidadeOuUid, statsBase = REF_STATS_NV100) {
  const u = typeof unidadeOuUid === 'string' ? acharUnidade(save, unidadeOuUid) : unidadeOuUid;
  const uid = u?.uid || (typeof unidadeOuUid === 'string' ? unidadeOuUid : null);
  const r = reliquiasDe(save);
  const a = armasUnicasDe(save);

  const mods = {
    vida_flat: 0,
    ataque_flat: 0,
    vida_pct: 0,
    ataque_pct: 0,
    defesa_pct: 0,
    velocidade: 0,
    velocidade_pct: 0,
    critico: 0,
    dano_critico: 0,
    roubo_vida: 0,
    precisao_efeito: 0,
    resistencia: 0,
    bonus_cura: 0,
  };

  const slots = (uid && r.equipadas[uid]) || {};
  let pisoAtaqueAmuleto = 0;
  for (const parte of Object.keys(PARTES_RELIQUIA)) {
    const rel = slots[parte] ? acharReliquia(save, slots[parte]) : null;
    if (!rel) continue;
    if (rel.principal?.attr in mods) mods[rel.principal.attr] += Number(valorPrincipalReliquia(rel)) || 0;
    // O ATQ inicial prometido do Amuleto Incomum+ é efetivo ao equipar;
    // o excedente continua escalando pelos atributos reais ou pelo nível.
    if (parte === 'amuleto' && rel.principal?.attr === 'ataque_flat' && RARIDADES_ORDEM.indexOf(rel.raridade) >= 1) pisoAtaqueAmuleto = 15;
    for (const s of rel.secundarios || []) {
      if (s?.attr in mods) mods[s.attr] += Number(s.valor) || 0;
    }
  }

  const conjuntosAtivos = uid ? conjuntosAtivosDoOnirico(save, uid) : [];
  const efeitosEspeciais = {};
  for (const ativo of conjuntosAtivos) {
    for (const [k, v] of Object.entries(ativo.bonus || {})) {
      if (k === 'desc') continue;
      if (k in mods && typeof v === 'number') mods[k] += v;
      else efeitosEspeciais[k] = v;
    }
  }

  const slugArma = uid ? a.equipadas[uid] : null;
  let armaUnicaInfo = null;
  if (slugArma && a.possuidas[slugArma]) {
    const def = armaUnicaDaLinhagem(slugArma);
    const ref = Number(a.possuidas[slugArma].reforco) || 0;
    const val = valorAtributoArmaUnica(def, ref);
    if (def.attr in mods) mods[def.attr] += val;
    armaUnicaInfo = { ...def, reforco: ref, valorAtributo: val };
  }

  // Flats são calibrados em Nv.100; escalam pelo nível ou stats reais da unidade para não inflar níveis baixos.
  const hpBase = Math.max(100, Number(statsBase?.hp) || REF_STATS_NV100.hp);
  const atkBase = Math.max(20, Number(statsBase?.atk) || REF_STATS_NV100.atk);
  const defBase = Math.max(20, Number(statsBase?.def) || REF_STATS_NV100.def);
  const usouStatsReais = Boolean(statsBase && statsBase !== REF_STATS_NV100 && Number.isFinite(Number(statsBase.hp)));
  const fatorNivelFlat = u?.nivel ? Math.max(0.15, Math.min(1, Number(u.nivel) / 100)) : 1;
  const fatorHpFlat = usouStatsReais ? Math.max(0.15, Math.min(1, hpBase / REF_STATS_NV100.hp)) : fatorNivelFlat;
  const fatorAtkFlat = usouStatsReais ? Math.max(0.15, Math.min(1, atkBase / REF_STATS_NV100.atk)) : fatorNivelFlat;
  mods.vida_flat = Math.round(mods.vida_flat * fatorHpFlat);
  mods.ataque_flat = Math.round(pisoAtaqueAmuleto + (mods.ataque_flat - pisoAtaqueAmuleto) * fatorAtkFlat);

  // Métrica de comparação: soma valor esperado do crítico e pesa ataque ×1,6.
  // Nenhum resultado desta estimativa reduz os atributos aplicados no combate.
  const poderRelativoDe = (m) => {
    const multHp = 1 + m.vida_pct + m.vida_flat / hpBase;
    const multAtk = 1 + m.ataque_pct + m.ataque_flat / atkBase;
    const critEV = Math.min(0.65, m.critico) * (0.5 + Math.min(0.8, m.dano_critico));
    const atkEfetivo = multAtk * (1 + critEV) - 1;
    const hpEfetivo = multHp - 1;
    const defEfetiva = m.defesa_pct * 0.5;
    const velEfetiva = m.velocidade_pct + m.velocidade / 100;
    const sustEfetiva = m.roubo_vida * 0.5 + m.bonus_cura * 0.25 + (m.precisao_efeito + m.resistencia) * 0.12;
    return hpEfetivo * 0.48 + atkEfetivo * (0.38 * 1.6) + defEfetiva * 0.34 + velEfetiva * 0.25 + sustEfetiva * 0.22;
  };

  const ganhoPoder = Number(poderRelativoDe(mods).toFixed(4));
  void defBase;
  return {
    atributos: mods,
    conjuntosAtivos,
    efeitosEspeciais,
    armaUnica: armaUnicaInfo,
    // Nomes do contrato legado, agora sempre com o mesmo valor.
    ganhoPoderBruto: ganhoPoder,
    ganhoPoderFinal: ganhoPoder,
    fatorTetoAplicado: false,
    fatorTeto: 1,
  };
}

// Contrato direto para o motor de combate do Claude (regiao1-estrategia-regras.js)
export function perfilCombateEquipamento(save, unidadeOuUid, statsBase = REF_STATS_NV100) {
  const res = calcularBonusEquipamentoOnirico(save, unidadeOuUid, statsBase);
  const a = res.atributos;
  const e = res.efeitosEspeciais || {};
  return {
    vidaFlat: a.vida_flat,
    ataqueFlat: a.ataque_flat,
    vidaPct: a.vida_pct,
    ataquePct: a.ataque_pct,
    defesaPct: a.defesa_pct,
    velocidadeFlat: a.velocidade,
    velocidadePct: a.velocidade_pct,
    critico: a.critico,
    danoCritico: a.dano_critico,
    rouboVida: a.roubo_vida,
    precisaoEfeito: a.precisao_efeito,
    resistenciaEfeito: a.resistencia,
    bonusCuraEscudo: Number(((a.bonus_cura || 0) + (e.bonusCuraEscudo || 0)).toFixed(4)),
    contraAtaque: e.contraAtaqueChance || 0,
    ecoRecarga: e.ecoReducaoCdChance || 0,
    imunidadeTurnos: e.imunidadePrimeiroTurno ? 1 : 0,
    panicoContido: e.panicoContido ? { ...e.panicoContido } : null,
    armaUnica: res.armaUnica,
    conjuntosAtivos: res.conjuntosAtivos,
    ganhoPoderBruto: res.ganhoPoderBruto,
    ganhoPoderFinal: res.ganhoPoderFinal,
    fatorTetoAplicado: res.fatorTetoAplicado,
    fatorTeto: res.fatorTeto,
  };
}

// Simula arquétipos de build (+9 rara, +12 épica, +15 lendária × conjuntos + Arma Única +5) para calibração do motor
export function simularTabelaEquilibrioReliquias() {
  const simular = (nomeBuild, { raridade = 'lendaria', nivel = 15, conjuntos = ['furia', 'furia', 'furia', 'furia'], comArma = true } = {}) => {
    const mock = {
      recompensas: { gold: 9_999_999, diamantes: 0, xp: 0 },
      idle: {
        equipe: [{ uid: 'sim0', especie: 'Ignaraz', nivel: 100, xp: 0, tier: 5, estrelas: 6 }],
        reliquias: { bolsa: [], equipadas: {}, predefinicoes: {}, capacidade: 200, poReforco: 999_999, seq: 0 },
        armasUnicas: { fragmentos: {}, possuidas: {}, equipadas: {}, poUnico: 0, escolhasPendentes: 0, liberadasPorNivel100: { ignavor: true } },
        missoes: { paralelasAtivas: {}, paralelasConcluidas: {}, enfeitesRefugio: {}, titulos: {}, progresso: {}, marcosColetados: {} },
      },
    };
    const partes = [
      ['coroa', 'vida_flat'],
      ['amuleto', 'ataque_flat'],
      ['anel', 'ataque_pct'],
      ['talisma', 'velocidade'],
    ];
    if (nivel > 0 || raridade !== 'nenhuma') {
      partes.forEach(([parte, attr], i) => {
        const rel = concederReliquia(mock, {
          parte,
          elemento: 'fogo',
          raridade,
          conjunto: conjuntos[i % conjuntos.length],
          principalAttr: attr,
          rng: () => 0.75,
        }).reliquia;
        for (let k = 0; k < nivel; k++) reforcarReliquia(mock, rel.id, { rng: () => 0.75 });
        equiparReliquia(mock, 'sim0', rel.id);
      });
    }
    if (comArma) {
      mock.idle.armasUnicas.fragmentos.ignavor = 20;
      criarArmaUnica(mock, 'Ignaraz');
      for (let k = 0; k < 5; k++) reforcarArmaUnica(mock, 'Ignaraz');
      equiparArmaUnica(mock, 'sim0', 'Ignaraz');
    }
    const perfil = perfilCombateEquipamento(mock, 'sim0');
    return {
      build: nomeBuild,
      conjuntos,
      raridade,
      nivelReforco: nivel,
      comArmaUnica: comArma,
      ganhoPoderBruto: perfil.ganhoPoderBruto,
      ganhoPoderFinal: perfil.ganhoPoderFinal,
      fatorTetoAplicado: perfil.fatorTetoAplicado,
      perfil,
    };
  };

  const cenarios = [
    simular('sem_equipamento', { nivel: 0, raridade: 'nenhuma', conjuntos: [], comArma: false }),
    simular('midgame_rara_9', { raridade: 'rara', nivel: 9, conjuntos: ['furia', 'furia', 'precisao', 'precisao'], comArma: false }),
    simular('epica_12_precisao_imunidade', { raridade: 'epica', nivel: 12, conjuntos: ['precisao', 'precisao', 'imunidade', 'imunidade'], comArma: true }),
    simular('lendaria_15_cacador_farm', { raridade: 'lendaria', nivel: 15, conjuntos: ['cacador', 'cacador', 'cacador', 'cacador'], comArma: false }),
  ];

  for (const cid of ['furia', 'destruicao', 'impeto', 'muralha', 'vigor', 'sanguessuga', 'contra-ataque', 'eco', 'vinculo', 'panico-contido']) {
    cenarios.push(simular(`lendaria_15_${cid}_arma5`, { raridade: 'lendaria', nivel: 15, conjuntos: [cid, cid, cid, cid], comArma: true }));
  }
  return cenarios;
}

// ---- Guia do Sistema (4 Relíquias + 1 Arma Única) e Fontes ("Onde conseguir") para a UI ----
export const GUIA_SISTEMA_RELIQUIAS = {
  titulo: 'Como funciona o Equipamento',
  espacosReliquias: 4,
  espacosArmaUnica: 1,
  partes: ['Coroa (Vida fixa)', 'Amuleto (Ataque fixo)', 'Anel (Atributo variável)', 'Talismã (Atributo variável)'],
  resumo: 'Cada Onírico equipa 4 Relíquias do próprio elemento (primário ou secundário) (Coroa, Amuleto, Anel e Talismã) + 1 Arma Única exclusiva da sua linhagem.',
  regras: [
    'Conjuntos ativam bônus nas quantidades indicadas na ficha. Em geral vale o bônus da maior quantidade atingida; o Caçador acumula os de 2, 3 e 4 peças.',
    'Relíquias só podem ser equipadas em Oníricos de um dos seus elementos (primário ou secundário).',
    'Cada nível soma 2% sobre os atributos base. Ouro: 500 no +1 comum, +10% por nível e +20% por raridade. Mítica tem teto +200 e custa 3× o ouro da Lendária no mesmo nível. Só Ouro em todos os níveis. Espaços de atributos: 2, 3, 4, 6, 8 e 10, da Comum à Mítica; reforçar não troca os atributos.',
    'Recalibração libera no nível 100 do Onírico para trocar um atributo secundário.',
    'Arma Única (5º espaço): desbloqueada com 10 fragmentos da linhagem nas Torres Únicas ou grátis ao atingir Nv.100, reforçável até +5.',
    'Todos os modos de farm (Calabouços, Torres e Campanha Mini) são livres de energia.',
  ],
};

const NOME_CALABOUCO_POR_ID = {
  'forja-rubra': 'Forja Rubra (Fogo / Elétrico)',
  'gruta-mares': 'Gruta das Marés (Água / Voador)',
  'bosque-cativo': 'Bosque Cativo (Planta / Inseto)',
  'mina-profunda': 'Mina Profunda (Terra / Pedra / Aço)',
  'templo-alvorecer': 'Templo do Alvorecer (Luz)',
  'cripta-velada': 'Cripta Velada (Trevas / Fantasma)',
  'pico-glacial': 'Pico Glacial (Gelo / Veneno)',
  'arena-draconica': 'Arena Dracônica (Lutador / Dragão)',
  'santuario-arcano': 'Santuário Arcano (Psíquico / Fada)',
};

export const ONDE_CONSEGUIR_RELIQUIAS = {
  conjuntos: Object.fromEntries(
    Object.values(CONJUNTOS_RELIQUIAS).map((c) => {
      const fontes = [];
      if (c.todosCalaboucos) {
        fontes.push({ modo: 'Calabouços', local: 'Todos os 9 Calabouços', detalhe: 'Cai em qualquer calabouço de relíquias (Nv.1–13).' });
      } else if (c.calabouco && NOME_CALABOUCO_POR_ID[c.calabouco]) {
        fontes.push({ modo: 'Calabouço', local: NOME_CALABOUCO_POR_ID[c.calabouco], detalhe: 'Drop dedicado do calabouço e disponível na Loja de Moedas do Calabouço.' });
      }
      fontes.push({ modo: 'Campanha Mini', local: 'Fases Elite (X-5), Escondidas e Baú 30★', detalhe: 'Recompensa garantida de primeira vitória e baús de estrelas.' });
      return [c.id, { id: c.id, nome: c.nome, fontes }];
    }),
  ),
  partes: Object.fromEntries(
    Object.values(PARTES_RELIQUIA).map((p) => [
      p.id,
      {
        id: p.id,
        nome: p.nome,
        fontes: [
          { modo: 'Calabouços', local: 'Qualquer Calabouço (Nv.1–13)', detalhe: 'Todas as 4 partes (Coroa, Amuleto, Anel, Talismã) dropam igualmente.' },
          { modo: 'Campanha Mini e Missões', local: 'Fases Elite, Paralelas e Marcos', detalhe: 'Recompensas garantidas na progressão.' },
        ],
      },
    ]),
  ),
  moedasCalabouco: {
    nome: 'Moedas de Calabouço',
    fontes: [
      { modo: 'Calabouços', local: 'Vitórias', detalhe: 'Ganhe moedas ao vencer andares para invocar ou travar atributos.' },
      { modo: 'Missões', local: 'Diárias, Semanais e Marcos', detalhe: 'Recompensas de Calabouços e reforço.' },
    ],
  },
  armaUnica: {
    nome: 'Arma Única e Fragmentos Únicos',
    fontes: [
      { modo: 'Torres Únicas', local: '3 Torres Únicas (Ascensão, Abismo, Eclipse)', detalhe: 'Fragmentos da linhagem e Pó Único (5 Pós = 1 fragmento à escolha).' },
      { modo: 'Progressão', local: 'Nível 100 do Onírico', detalhe: 'Libera a criação gratuita da Arma Única da linhagem.' },
    ],
  },
};

export function fontesDeReliquia(conjuntoOuTipo) {
  if (ONDE_CONSEGUIR_RELIQUIAS.conjuntos[conjuntoOuTipo]) return ONDE_CONSEGUIR_RELIQUIAS.conjuntos[conjuntoOuTipo].fontes;
  if (ONDE_CONSEGUIR_RELIQUIAS.partes[conjuntoOuTipo]) return ONDE_CONSEGUIR_RELIQUIAS.partes[conjuntoOuTipo].fontes;
  if (ONDE_CONSEGUIR_RELIQUIAS[conjuntoOuTipo]) return ONDE_CONSEGUIR_RELIQUIAS[conjuntoOuTipo].fontes;
  return [];
}
