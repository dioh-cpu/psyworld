// Catálogo e regras puras das áreas grandes de farm do Idle em tempo real.
// Sem DOM/Canvas; determinístico com rng injetável.
// Consome CATALOGO_REGIOES (espécies, elementos, classes e faixas reais de r1..r12).

import { CATALOGO_REGIOES } from './regiao1-regioes-regras.js';

export const AREAS_FARM_CFG = Object.freeze({
  larguraSqm: 40,
  alturaSqm: 24,
  referenciaViewportPx: Object.freeze({ largura: 1280, altura: 720 }),
  respawnMs: 10000,
  maxInimigosAtivos: 8,
  distanciaMinSpawnSqm: 4,
  distanciaMinEntradaSqm: 5,
  alcancePorPapelSqm: Object.freeze({
    melee: 1,
    ranged: 5,
    area: 10,
    suporte: 5,
  }),
});

const CLASSE_PARA_PAPEL = Object.freeze({
  tanque: 'melee',
  atacante: 'melee',
  lutador: 'melee',
  veloz: 'melee',
  atirador: 'ranged',
  mago: 'area',
  controle: 'area',
  suporte: 'suporte',
});

export function papelDaClasse(classe) {
  return CLASSE_PARA_PAPEL[String(classe || '').toLowerCase()] || 'melee';
}

export function alcanceDoPapel(papel) {
  return AREAS_FARM_CFG.alcancePorPapelSqm[papel] ?? AREAS_FARM_CFG.alcancePorPapelSqm.melee;
}

function criarZonasSpawn(largura, altura) {
  return [
    { id: 'noroeste', x: Math.round(largura * 0.2), y: Math.round(altura * 0.22), raioSqm: 4 },
    { id: 'nordeste', x: Math.round(largura * 0.8), y: Math.round(altura * 0.22), raioSqm: 4 },
    { id: 'oeste', x: Math.round(largura * 0.16), y: Math.round(altura * 0.52), raioSqm: 4 },
    { id: 'leste', x: Math.round(largura * 0.84), y: Math.round(altura * 0.52), raioSqm: 4 },
    { id: 'sudoeste', x: Math.round(largura * 0.24), y: Math.round(altura * 0.8), raioSqm: 4 },
    { id: 'sudeste', x: Math.round(largura * 0.76), y: Math.round(altura * 0.8), raioSqm: 4 },
  ];
}

function normalizarPool(encontros, faixaNivel) {
  const [minPadrao, maxPadrao] = Array.isArray(faixaNivel) ? faixaNivel : [1, 10];
  return (encontros || []).map((e) => {
    const papel = papelDaClasse(e.classe);
    const nivelMin = Math.max(1, Number(e.nivelMin) || minPadrao);
    const nivelMax = Math.max(nivelMin, Number(e.nivelMax) || maxPadrao);
    return {
      especie: e.especie,
      elemento: e.elemento || 'normal',
      classe: e.classe || 'atacante',
      papel,
      alcanceSqm: alcanceDoPapel(papel),
      peso: Math.max(1, Number(e.peso) || 1),
      nivelMin,
      nivelMax,
      forma: Math.max(1, Number(e.forma) || 1),
    };
  });
}

export const AREAS_FARM = CATALOGO_REGIOES.map((reg) => {
  const larguraSqm = AREAS_FARM_CFG.larguraSqm;
  const alturaSqm = AREAS_FARM_CFG.alturaSqm;
  return {
    id: `farm-${reg.id}`,
    regiaoId: reg.id,
    capitulo: reg.numero,
    nome: reg.nome,
    larguraSqm,
    alturaSqm,
    pontoEntrada: { x: Math.round(larguraSqm / 2), y: Math.round(alturaSqm / 2) },
    zonasSpawn: criarZonasSpawn(larguraSqm, alturaSqm),
    faixaNivel: [...reg.faixaNivel],
    maxInimigosAtivos: AREAS_FARM_CFG.maxInimigosAtivos,
    respawnMs: AREAS_FARM_CFG.respawnMs,
    pool: normalizarPool(reg.encontros, reg.faixaNivel),
    chefe: reg.chefe ? { ...reg.chefe } : null,
  };
});

export const AREAS_FARM_POR_ID = Object.fromEntries(AREAS_FARM.map((a) => [a.id, a]));
const AREAS_POR_REGIAO = Object.fromEntries(AREAS_FARM.map((a) => [a.regiaoId, a]));

export function obterAreaFarm(idOuNumero) {
  if (typeof idOuNumero === 'number') return AREAS_FARM[idOuNumero - 1] || null;
  const chave = String(idOuNumero || '').trim();
  if (!chave) return null;
  if (AREAS_FARM_POR_ID[chave]) return AREAS_FARM_POR_ID[chave];
  if (AREAS_POR_REGIAO[chave]) return AREAS_POR_REGIAO[chave];
  const n = Number(chave);
  if (Number.isInteger(n) && n >= 1 && n <= AREAS_FARM.length) return AREAS_FARM[n - 1];
  return null;
}

export function areaFarmDesbloqueada(area, save) {
  const alvo = typeof area === 'object' && area ? area : obterAreaFarm(area);
  if (!alvo) return false;
  if (alvo.capitulo <= 1) return true;
  if (!save) return false;
  const cm = save.campanhaMini || save.idle?.campanhaMini;
  return Boolean(cm?.capitulosConcluidos?.[alvo.capitulo - 1]);
}

export function listarAreasFarm(save = null) {
  return AREAS_FARM.map((area) => ({
    ...area,
    desbloqueada: save === null ? true : areaFarmDesbloqueada(area, save),
  }));
}

export function sortearInimigoDaArea(area, rng = Math.random) {
  const alvo = typeof area === 'object' && area ? area : obterAreaFarm(area);
  if (!alvo || !alvo.pool.length) return null;

  const pesoTotal = alvo.pool.reduce((acc, item) => acc + item.peso, 0);
  let roleta = Math.min(0.999999, Math.max(0, Number(rng()) || 0)) * pesoTotal;
  let escolhido = alvo.pool[alvo.pool.length - 1];
  for (const item of alvo.pool) {
    roleta -= item.peso;
    if (roleta < 0) {
      escolhido = item;
      break;
    }
  }

  const span = Math.max(0, escolhido.nivelMax - escolhido.nivelMin);
  const nivel = escolhido.nivelMin + Math.floor(Math.min(0.999999, Math.max(0, Number(rng()) || 0)) * (span + 1));

  return {
    areaId: alvo.id,
    especie: escolhido.especie,
    elemento: escolhido.elemento,
    classe: escolhido.classe,
    papel: escolhido.papel,
    alcanceSqm: escolhido.alcanceSqm,
    nivel,
    forma: escolhido.forma,
  };
}

function distSqm(a, b) {
  return Math.hypot((a.x || 0) - (b.x || 0), (a.y || 0) - (b.y || 0));
}

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

export function gerarSpawnNaArea(area, ocupados = [], rng = Math.random) {
  const alvo = typeof area === 'object' && area ? area : obterAreaFarm(area);
  if (!alvo || !alvo.zonasSpawn.length) return null;

  const maxX = alvo.larguraSqm - 1;
  const maxY = alvo.alturaSqm - 1;
  let melhor = null;

  for (let tentativa = 0; tentativa < 24; tentativa++) {
    const idxZona = Math.floor(Math.min(0.999999, Math.max(0, Number(rng()) || 0)) * alvo.zonasSpawn.length);
    const zona = alvo.zonasSpawn[idxZona];
    const ang = (Number(rng()) || 0) * Math.PI * 2;
    const dist = (Number(rng()) || 0) * zona.raioSqm;
    const x = Number(clamp(zona.x + Math.cos(ang) * dist, 1, maxX).toFixed(2));
    const y = Number(clamp(zona.y + Math.sin(ang) * dist, 1, maxY).toFixed(2));
    const candidato = { x, y, zonaId: zona.id };

    if (distSqm(candidato, alvo.pontoEntrada) < AREAS_FARM_CFG.distanciaMinEntradaSqm) continue;
    const colide = ocupados.some((o) => distSqm(candidato, o) < AREAS_FARM_CFG.distanciaMinSpawnSqm);
    if (!colide) return candidato;
    if (!melhor) melhor = candidato;
  }

  const fallbackZona = alvo.zonasSpawn[ocupados.length % alvo.zonasSpawn.length];
  return melhor || { x: fallbackZona.x, y: fallbackZona.y, zonaId: fallbackZona.id };
}

export function montarPoolInicialArea(area, quantidade = null, rng = Math.random) {
  const alvo = typeof area === 'object' && area ? area : obterAreaFarm(area);
  if (!alvo) return [];
  const qtd = Math.max(0, Math.floor(quantidade ?? alvo.maxInimigosAtivos));
  const gerados = [];
  const ocupados = [];

  for (let i = 0; i < qtd; i++) {
    const inimigo = sortearInimigoDaArea(alvo, rng);
    const pos = gerarSpawnNaArea(alvo, ocupados, rng);
    if (!inimigo || !pos) continue;
    ocupados.push(pos);
    gerados.push({
      id: `${alvo.id}-ini-${i + 1}`,
      ...inimigo,
      x: pos.x,
      y: pos.y,
      zonaId: pos.zonaId,
      respawnMs: alvo.respawnMs,
    });
  }
  return gerados;
}
