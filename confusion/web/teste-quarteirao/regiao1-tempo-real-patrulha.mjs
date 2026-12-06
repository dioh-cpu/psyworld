// Confusion Waves — tempo real (patrulha): movimento automático contínuo do líder entre as 6 zonas de spawn.
// Lógica 100% pura (sem DOM, sem relógio). Todas as distâncias e tempos derivam de u() e PASSO_MS.

import { u } from './regiao1-tempo-real-posicoes.mjs';
import { PASSO_MS } from './regiao1-tempo-real-ia.mjs';
import { obterAreaFarm } from './regiao1-tempo-real-areas.mjs';

export const PATRULHA_CFG = Object.freeze({
  velocidadeBase: u(160),       // unidades/segundo sem montaria
  fatorMontaria: 1.5,           // montaria apenas acelera
  historicoMaximo: 128,         // trilha recente de diagnóstico; não limita as voltas
  toleranciaChegada: u(4),      // tolerância para considerar waypoint alcançado
});

export function velocidadePatrulha(montaria = false) {
  return PATRULHA_CFG.velocidadeBase * (montaria ? PATRULHA_CFG.fatorMontaria : 1);
}

export function passoPatrulha(montaria = false, passoMs = PASSO_MS) {
  return Math.round(velocidadePatrulha(montaria) * (passoMs / 1000) * 10_000) / 10_000;
}

export function waypointsDaArea(areaOuId = 'farm-r1') {
  if (Array.isArray(areaOuId)) {
    return areaOuId.map((z, idx) => ({
      id: z.id || `zona-${idx}`,
      x: Number(z.x) || 0,
      z: Number(z.z ?? z.y) || 0,
    }));
  }
  const area = typeof areaOuId === 'object' && areaOuId?.zonasSpawn ? areaOuId : obterAreaFarm(areaOuId);
  const zonas = area?.zonasSpawn || [];
  return zonas.map((z, idx) => ({
    id: z.id || `zona-${idx}`,
    x: Number(z.x) || 0,
    z: Number(z.z ?? z.y) || 0,
  }));
}

export function criarEstadoPatrulha({ area = 'farm-r1', waypoints = null, montaria = false, posicaoInicial = null } = {}) {
  const wps = waypointsDaArea(waypoints || area);
  const ini = posicaoInicial || (wps[0] ? { x: wps[0].x, z: wps[0].z } : { x: 0, z: 0 });
  return {
    waypoints: wps,
    indiceAlvo: 0,
    x: Number(ini.x) || 0,
    z: Number(ini.z) || 0,
    montaria: Boolean(montaria),
    voltas: 0,
    pausadaPorAggro: false,
    visitados: [],
  };
}

// Avança a patrulha por um passo fixo. Em aggro, o líder para e mantém posição/alvo para retomar depois.
export function avancarPatrulha(patrulha, { emAggro = false, passoMs = PASSO_MS } = {}) {
  if (!patrulha || !patrulha.waypoints?.length) return patrulha;
  if (emAggro) {
    patrulha.pausadaPorAggro = true;
    return patrulha;
  }
  patrulha.pausadaPorAggro = false;

  const alvo = patrulha.waypoints[patrulha.indiceAlvo];
  const dx = alvo.x - patrulha.x;
  const dz = alvo.z - patrulha.z;
  const dist = Math.hypot(dx, dz);
  const passo = passoPatrulha(patrulha.montaria, passoMs);

  if (dist <= passo + PATRULHA_CFG.toleranciaChegada) {
    patrulha.x = alvo.x;
    patrulha.z = alvo.z;
    patrulha.visitados.push(alvo.id);
    if (patrulha.visitados.length > PATRULHA_CFG.historicoMaximo) patrulha.visitados.shift();
    const proximo = (patrulha.indiceAlvo + 1) % patrulha.waypoints.length;
    if (proximo === 0) patrulha.voltas += 1;
    patrulha.indiceAlvo = proximo;
    return patrulha;
  }

  patrulha.x = Math.round((patrulha.x + (dx / dist) * passo) * 10_000) / 10_000;
  patrulha.z = Math.round((patrulha.z + (dz / dist) * passo) * 10_000) / 10_000;
  return patrulha;
}
