// Confusion Waves — tempo real (fatia 3b): ponte pura entre o loop e resolverAbateAuto.
// Garante que XP, ouro e drops produzidos pelos abates do loop sejam idênticos ao caminho atual.

import { PASSO_MS } from './regiao1-tempo-real-ia.mjs';
import { criarEstadoLoop, executarPasso } from './regiao1-tempo-real-loop.mjs';

export function criarPonteTempoReal(save, { inimigos = [], cooldowns = {}, pausado = false } = {}) {
  const eq = save?.idle?.equipe || [];
  const form = Array.isArray(save?.idle?.formacao) && save.idle.formacao.some(Boolean)
    ? save.idle.formacao.filter(Boolean).map((uid) => eq.find((m) => m.uid === uid)).filter(Boolean)
    : eq.slice(0, 4);

  const aliados = (form.length ? form : [{ uid: 'a0', nivel: 1 }]).map((m, idx) => ({
    uid: m.uid || `a${idx}`,
    x: 0,
    z: 0,
    hp: Number(m.hp ?? m.hpMax ?? 100),
    hpMax: Math.max(1, Number(m.hpMax ?? m.hp ?? 100)),
    atk: Math.max(20, Number(m.atk ?? (25 + (Number(m.nivel) || 1) * 4))),
    elemento: m.elemento || null,
  }));

  const metaPorUid = new Map();
  const inis = inimigos.map((mon, idx) => {
    const uid = mon.uid || `i${idx}`;
    metaPorUid.set(uid, {
      uid,
      especie: mon.especie || 'Fanalino',
      nivel: Math.max(1, Number(mon.nivel) || 1),
      elemento: mon.elemento || null,
      elementoDrop: mon.elementoDrop || null,
      derrotaId: mon.derrotaId || null,
    });
    return {
      uid,
      x: Number(mon.x) || 0,
      z: Number(mon.z) || 0,
      hp: Math.max(1, Number(mon.hp ?? mon.hpMax ?? 30)),
      hpMax: Math.max(1, Number(mon.hpMax ?? mon.hp ?? 30)),
      spawnX: Number(mon.spawnX ?? mon.x) || 0,
      spawnZ: Number(mon.spawnZ ?? mon.z) || 0,
    };
  });

  const estado = criarEstadoLoop({ aliados, inimigos: inis, cooldowns, pausado });
  estado._metaInimigos = metaPorUid;
  return estado;
}

export function avancarPonteTempoReal(
  save,
  estado,
  { resolverAbate, rng = Math.random, agoraMs = Date.now(), abaVisivel = true, passoMs = PASSO_MS } = {},
) {
  const vivosAntes = new Set(estado.inimigos.filter((i) => i.hp > 0).map((i) => i.uid));
  executarPasso(estado, { abaVisivel, passoMs });

  const recompensas = [];
  for (const ini of estado.inimigos) {
    if (vivosAntes.has(ini.uid) && ini.hp <= 0) {
      const meta = estado._metaInimigos?.get(ini.uid) || { especie: 'Fanalino', nivel: 1 };
      if (typeof resolverAbate === 'function') {
        recompensas.push(resolverAbate(save, meta, rng, agoraMs));
      }
    }
  }
  return { abatesNoPasso: recompensas.length, recompensas, estado };
}

// Executa o loop até abater o monstro informado e retorna exatamente o resultado de resolverAbate.
export function simularPonteAteAbate(
  save,
  monstro,
  { resolverAbate, rng = Math.random, agoraMs = Date.now(), maxPassos = 100 } = {},
) {
  const estado = criarPonteTempoReal(save, { inimigos: [{ ...monstro, x: 0, z: 0, hp: 20, hpMax: 20 }] });
  for (let i = 0; i < maxPassos; i += 1) {
    const r = avancarPonteTempoReal(save, estado, { resolverAbate, rng, agoraMs });
    if (r.abatesNoPasso > 0) return r.recompensas[0];
  }
  return typeof resolverAbate === 'function' ? resolverAbate(save, monstro, rng, agoraMs) : null;
}
