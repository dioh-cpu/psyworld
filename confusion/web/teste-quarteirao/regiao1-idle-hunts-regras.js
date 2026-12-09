// Regras puras do novo Idle AFK por Hunts (baseado na Campanha Mini + Endless existente).
// - Dividido por capítulos (1..12), somente com os elementos e formas que aparecem no capítulo.
// - Separado por fases/níveis da Campanha Mini, só com oníricos do mesmo elemento.
// - Usa ondas infinitas sem a progressão de dificuldade da Endless.

import { NOME_ELEMENTO } from '../core.js';
import { capituloChaveHunt, combinarProgressoHunt } from './regiao1-hunt-progresso.js';
import {
  CAPITULOS_CAMPANHA_MINI,
  caminhoPanoramaCapitulo,
  concederDropsRepeticaoMini,
  faseDesbloqueada,
  ONDAS_POR_CHECKPOINT_MINI,
  statusCapitulo,
} from './regiao1-campanha-mini-regras.js';

export const MULTIPLICADOR_XP_IDLE_HUNT = 0.70;

const pad2 = (n) => String(n).padStart(2, '0');

function coletarElencoElementoCapitulo(cap) {
  const porElemento = new Map();
  for (const fase of cap.fases || []) {
    for (const onda of fase.ondas || []) {
      for (const entrada of onda || []) {
        const [especie, _nv, elemento, op = {}] = entrada;
        if (!especie || !elemento || op?.chefe) continue;
        const forma = Math.max(1, Number(op?.forma) || 1);
        if (!porElemento.has(elemento)) porElemento.set(elemento, new Map());
        const mapa = porElemento.get(elemento);
        const chave = `${especie}:f${forma}`;
        if (!mapa.has(chave)) mapa.set(chave, { especie, elemento, forma });
      }
    }
  }
  return porElemento;
}

function coletarElencoElementoFase(fase, elemento) {
  const mapa = new Map();
  for (const onda of fase.ondas || []) {
    for (const entrada of onda || []) {
      const [especie, _nv, el, op = {}] = entrada;
      if (!especie || el !== elemento || op?.chefe) continue;
      const forma = Math.max(1, Number(op?.forma) || 1);
      const chave = `${especie}:f${forma}`;
      if (!mapa.has(chave)) mapa.set(chave, { especie, elemento, forma });
    }
  }
  return [...mapa.values()];
}

function montarOndasHuntFase(fase, elemento, elencoCapitulo) {
  const elencoFase = coletarElencoElementoFase(fase, elemento);
  const elenco = elencoFase.length ? elencoFase : elencoCapitulo;
  const moldeOndas = fase.ondas?.length ? fase.ondas : [fase.inimigos || []];
  let cursor = 0;
  return moldeOndas.map((onda) => {
    const tamanho = Math.max(1, onda?.length || 2);
    const saida = [];
    for (let i = 0; i < tamanho; i++) {
      const ref = onda[i] || onda[onda.length - 1];
      const nv = Math.max(1, Number(ref?.[1]) || fase.nivel || 1);
      const mob = elenco[cursor % elenco.length];
      cursor += 1;
      const referenciaHunt = ref ? [ref[0], ref[1], ref[2], ref[3] || {}] : null;
      saida.push([mob.especie, nv, elemento, { forma: mob.forma, referenciaHunt }]);
    }
    return saida;
  });
}

// Catálogo pré-calculado a partir de CAPITULOS_CAMPANHA_MINI (fonte única de verdade).
export const CAPITULOS_IDLE_HUNTS = CAPITULOS_CAMPANHA_MINI.map((cap) => {
  const mapaEl = coletarElencoElementoCapitulo(cap);
  const elementos = [];
  const huntsPorElemento = {};
  for (const [elemento, mapaMobs] of mapaEl.entries()) {
    const especies = [...mapaMobs.values()];
    const formas = [...new Set(especies.map((e) => e.forma))].sort((a, b) => a - b);
    const nomeElemento = NOME_ELEMENTO[elemento] || elemento;
    elementos.push({
      elemento,
      nome: nomeElemento,
      especies,
      formas,
    });
    huntsPorElemento[elemento] = (cap.fases || []).map((fase) => {
      const ondas = montarOndasHuntFase(fase, elemento, especies);
      const unicos = new Map();
      for (const onda of ondas) {
        for (const [esp, _nv, _el, op] of onda) {
          const fm = op?.forma || 1;
          unicos.set(`${esp}:f${fm}`, { especie: esp, forma: fm });
        }
      }
      const listaEspecies = [...unicos.values()];
      const listaFormas = [...new Set(listaEspecies.map((e) => e.forma))].sort((a, b) => a - b);
      const id = `hunt:${fase.id}:${elemento}`;
      return {
        id,
        faseId: fase.id,
        capitulo: cap.capitulo,
        numero: fase.numero,
        tipo: fase.tipo,
        nivel: fase.nivel,
        elemento,
        nomeElemento,
        nome: `Hunt ${fase.id} · ${nomeElemento}`,
        arena: fase.arena || `assets/confusion/interface/estrategia/reinos/${pad2(cap.capitulo)}/arena-chefe.webp`,
        ondas,
        inimigos: ondas[ondas.length - 1],
        especies: listaEspecies,
        formas: listaFormas,
        ondasPorCiclo: ondas.length,
      };
    });
  }
  return {
    capitulo: cap.capitulo,
    id: cap.id,
    nome: cap.nome,
    faixaNivel: [...cap.faixaNivel],
    capa: cap.capa,
    elementos,
    huntsPorElemento,
  };
});

export const HUNTS_IDLE_POR_ID = Object.fromEntries(
  CAPITULOS_IDLE_HUNTS.flatMap((c) => Object.values(c.huntsPorElemento).flat()).map((h) => [h.id, h]),
);

export function listarElementosCapituloHunt(capitulo) {
  const cap = CAPITULOS_IDLE_HUNTS[Number(capitulo) - 1];
  return cap ? cap.elementos : [];
}

export function listarHuntsDoCapitulo(capitulo, elemento) {
  const cap = CAPITULOS_IDLE_HUNTS[Number(capitulo) - 1];
  if (!cap) return [];
  return cap.huntsPorElemento[elemento] || [];
}

export function obterHuntIdle(huntId) {
  return HUNTS_IDLE_POR_ID[huntId] || null;
}

export function huntDesbloqueada(save, huntOuId) {
  const hunt = typeof huntOuId === 'string' ? obterHuntIdle(huntOuId) : huntOuId;
  if (!hunt) return false;
  return faseDesbloqueada(save, hunt.faseId);
}

export function capituloHuntDesbloqueado(save, capitulo) {
  return Boolean(statusCapitulo(save, capitulo)?.desbloqueado);
}

// Repete exatamente a formação e a ficha de níveis da fase; nenhuma
// propriedade do inimigo depende do número da onda, XP aliado ou recorde.
export function gerarOndaHuntIdle(huntOuId, numero) {
  const hunt = typeof huntOuId === 'string' ? obterHuntIdle(huntOuId) : huntOuId;
  if (!hunt?.ondas.length) return [];
  const indice = (Math.max(1, Math.floor(Number(numero) || 1)) - 1) % hunt.ondas.length;
  return hunt.ondas[indice];
}

export function progressoHuntIdle(save, huntId) {
  const cap = capituloChaveHunt(huntId);
  if (!cap || !Object.hasOwn(HUNTS_IDLE_POR_ID, huntId)) return { checkpoint: 0, recorde: 0, inicio: 1 };
  const { checkpointEndless: checkpoint, recordeEndlessOnda: recorde } = combinarProgressoHunt(
    save?.idle?.progressoHunts?.[cap]?.[huntId], save?.idle?.campanhaMini?.fases?.[huntId], ONDAS_POR_CHECKPOINT_MINI,
  );
  return { checkpoint, recorde, inicio: checkpoint + 1 };
}

export function registrarOndaHuntIdle(save, huntId, onda, { fim = false } = {}) {
  const cap = capituloChaveHunt(huntId);
  if (!cap || !Object.hasOwn(HUNTS_IDLE_POR_ID, huntId) || !Number.isSafeInteger(onda) || onda < 1) return false;
  const prog = progressoHuntIdle(save, huntId);
  const checkpoint = onda % ONDAS_POR_CHECKPOINT_MINI === 0 ? Math.max(onda, prog.checkpoint) : prog.checkpoint;
  if (checkpoint === prog.checkpoint && (!fim || onda <= prog.recorde)) return false;
  const todos = ((save.idle ||= {}).progressoHunts ||= {});
  (todos[cap] ||= {})[huntId] = { checkpointEndless: checkpoint, recordeEndlessOnda: Math.max(onda, prog.recorde) };
  return true;
}

// Reaproveita exatamente o mesmo drop e as mesmas chances da Campanha Mini.
export function concluirCicloHuntIdle(
  save,
  huntOuId,
  resumo,
  { batalhaId = null, agoraMs = Date.now(), rng = Math.random, previa = false, uidsFormacao = null } = {},
) {
  const hunt = typeof huntOuId === 'string' ? obterHuntIdle(huntOuId) : huntOuId;
  if (!hunt) return { ok: false, motivo: 'Hunt não encontrada.' };
  if (!huntDesbloqueada(save, hunt)) return { ok: false, motivo: 'Hunt bloqueada.' };
  return concederDropsRepeticaoMini(save, hunt, resumo, {
    batalhaId,
    agoraMs,
    rng,
    previa,
    elementoReliquia: hunt.elemento,
    fonte: `idle-hunt:${hunt.id}`,
    multiplicadorXp: MULTIPLICADOR_XP_IDLE_HUNT,
    uidsFormacao,
  });
}

export function criarPremiosHuntVazio() {
  return {
    ouro: 0,
    diamantes: 0,
    doces: 0,
    ovos: 0,
    xpFormacao: 0,
    xpDomador: 0,
    xpPasse: 0,
    pocoes: {},
    essencias: {},
    reliquiasAgrupadas: [],
    ovosBrilhantesPorEspecie: {},
    ovosComunsPorEspecie: {},
  };
}

// Só o resumo conserva grupos. As fichas completas já foram pagas na
// mochila/bolsa, e nunca devem ser duplicadas no checkpoint.
function somarReliquiaHunt(resumo, item) {
  const { parte = 'coroa', raridade = 'comum', elemento = '', conjunto = '' } = item;
  const grupos = (resumo.reliquiasAgrupadas ||= []);
  let grupo = grupos.find(r => r.parte === parte && r.raridade === raridade && r.elemento === elemento && r.conjunto === conjunto);
  if (!grupo) { grupo = { parte, raridade, elemento, conjunto, qtd: 0 }; grupos.push(grupo); }
  grupo.qtd++;
}

function somarOvoHunt(mapa, especie, qtd = 1) {
  const chave = typeof especie === 'string' ? especie : '';
  if (qtd > 0 && !['__proto__', 'constructor', 'prototype'].includes(chave)) {
    mapa[chave] = (mapa[chave] || 0) + qtd;
  }
}

export function compactarPremiosHunt(resumo) {
  // O inventário e os recibos não dependem deste resumo visual.
  const mapa = (v) => v && typeof v === 'object' && !Array.isArray(v);
  const numero = (v) => {
    const n = typeof v === 'number' || typeof v === 'string' ? Number(v) : 0;
    return Number.isFinite(n) && n >= 0 ? n : 0;
  };
  if (!mapa(resumo)) return criarPremiosHuntVazio();
  const padrao = criarPremiosHuntVazio();
  for (const [chave, valor] of Object.entries(padrao)) {
    if (typeof valor === 'number') resumo[chave] = numero(resumo[chave]);
  }
  for (const chave of ['pocoes', 'essencias', 'ovosBrilhantesPorEspecie', 'ovosComunsPorEspecie', 'reliquiasSemVaga']) {
    if (chave === 'reliquiasSemVaga' && resumo[chave] == null) continue;
    resumo[chave] = Object.fromEntries(Object.entries(mapa(resumo[chave]) ? resumo[chave] : {})
      .filter(([k]) => !['__proto__', 'constructor', 'prototype'].includes(k))
      .map(([k, v]) => [k, chave === 'essencias' && k === 'par' && typeof v === 'string' ? v : numero(v)]));
  }
  resumo.reliquiasAgrupadas = Array.isArray(resumo.reliquiasAgrupadas)
    ? resumo.reliquiasAgrupadas.filter(mapa).map(g => ({ ...g, qtd: numero(g.qtd) })) : [];
  if (Array.isArray(resumo.reliquias)) {
    for (const item of resumo.reliquias) if (mapa(item)) somarReliquiaHunt(resumo, item);
    delete resumo.reliquias;
  }
  if (Array.isArray(resumo.ovosBrilhantes)) {
    for (const especie of resumo.ovosBrilhantes) somarOvoHunt(resumo.ovosBrilhantesPorEspecie, especie);
    // O formato antigo só sabia a espécie do último ovo comum. Não atribua
    // aos outros ovos a espécie errada: mostre a contagem sem espécie.
    somarOvoHunt(resumo.ovosComunsPorEspecie, '', (resumo.ovos || 0) - resumo.ovosBrilhantes.length);
    delete resumo.ovosBrilhantes;
    delete resumo.ovoComum;
  }
  return resumo;
}

export function ondaDoInimigoHunt(id, primeira) {
  const onda = /^w(\d+)_/.exec(id);
  return onda ? Number(onda[1]) : primeira;
}

export function reterShiniesNaoPagosHunt(b, sessao) {
  if (!Array.isArray(b?.shiniesReais)) return;
  b.shiniesReais = b.shiniesReais.filter(u => u.hp > 0 || ondaDoInimigoHunt(u.id, sessao.inicio) > sessao.ultimaOndaPaga);
}

export function acumularPremiosHunt(acumulado, ganho) {
  const dst = compactarPremiosHunt(acumulado || criarPremiosHuntVazio());
  if (!ganho) return dst;
  dst.ouro += Number(ganho.ouro) || 0;
  dst.diamantes += Number(ganho.diamantes) || 0;
  dst.doces += Number(ganho.doces) || 0;
  dst.ovos += Number(ganho.ovos) || 0;
  dst.xpFormacao += Number(ganho.xpFormacao) || 0;
  dst.xpDomador += Number(ganho.xpDomador) || 0;
  dst.xpPasse += Number(ganho.xpPasse) || 0;
  for (const [id, qtd] of Object.entries(ganho.pocoes || {})) {
    if (qtd > 0) dst.pocoes[id] = (dst.pocoes[id] || 0) + qtd;
  }
  for (const [k, qtd] of Object.entries(ganho.essencias || {})) {
    if (typeof qtd === 'number' && qtd > 0) dst.essencias[k] = (dst.essencias[k] || 0) + qtd;
    else if (k === 'par' && qtd) dst.essencias.par = qtd;
  }
  for (const item of ganho.reliquias || []) if (item) somarReliquiaHunt(dst, item);
  // N199: a perda por bolsa cheia registrada em cada ciclo sobrevive ao resumo.
  for (const [rar, qtd] of Object.entries(ganho.reliquiasSemVaga || {})) {
    if (qtd > 0) { const m = (dst.reliquiasSemVaga ||= {}); m[rar] = (m[rar] || 0) + qtd; }
  }
  const shinies = ganho.ovosBrilhantes || [];
  for (const especie of shinies) somarOvoHunt(dst.ovosBrilhantesPorEspecie, especie);
  somarOvoHunt(dst.ovosComunsPorEspecie, ganho.ovoComum, (Number(ganho.ovos) || 0) - shinies.length);
  return dst;
}

// Monta a configuração da tela de batalha usando o enquadramento idêntico ao da Campanha 1
// (campanhaMini: true + previaHudMini302: true) e o motor de ondas infinitas da Endless.
export function montarConfigBatalhaHuntIdle(hunt, { aliados, save, inicio = 1, aoVencer, aoAbater, onFim, autoContinuar, continuacaoHunt = null } = {}) {
  const arenaPanorama = caminhoPanoramaCapitulo(hunt.capitulo);
  return {
    titulo: `Idle AFK · ${hunt.nome}`,
    sub: `Nv.${hunt.nivel} · Ondas ∞ · Somente ${hunt.nomeElemento}`,
    campanhaMini: true,
    chefeCapituloMini: false,
    chefeRepeticao: true,
    previaHudMini302: true,
    arena: hunt.arena,
    arenaPanorama,
    aliados,
    inimigos: gerarOndaHuntIdle(hunt, inicio),
    endless: {
      inicio,
      gerar: (numero) => gerarOndaHuntIdle(hunt, numero),
      aoVencer,
      aoAbater,
    },
    ritmo: 420,
    xpFuga: true, // Encerrar Hunt liquida os abates já feitos no ciclo ainda aberto.
    xpFugaMultiplicador: MULTIPLICADOR_XP_IDLE_HUNT,
    continuacaoHunt,
    inimigosFixosHunt: true,
    extraTopo: '<button data-min="1">Minimizar</button><button data-fugir="1">Encerrar Hunt</button>',
    indicador: b => b.fim ? 'Hunt concluída · Ver resultado' : `Hunt em andamento · Onda ${b.onda}`,
    regiao: hunt.capitulo,
    save,
    resultadoDireto: true,
    autoContinuar,
    onFim,
  };
}
