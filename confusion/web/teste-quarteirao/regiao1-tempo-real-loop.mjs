// Confusion Waves — tempo real (fatia 3a): loop determinístico de farm infinito.
// Regras 100% puras (sem DOM, sem Three.js, sem relógio).
// - Decisões de combate vêm de decidirAliado; sem alvo próximo, a equipe acompanha a patrulha.
// - Cooldowns por combatente: estado.cooldowns[uid][habilidade].
// - Inimigo derrotado reaparece em SPAWN_MS (100 passos de PASSO_MS).
// - Farm infinito: cenário vazio e maxPassos devolvem estado 'continuo'.
// - Os 4 aliados caídos pausam o farm (pausado: true); enquanto pausado, nada anda.

import {
  ALCANCE,
  u,
  distancia,
  alcanceAtaqueDe,
} from './regiao1-tempo-real-posicoes.mjs';
import {
  PASSO_MS,
  COOLDOWNS,
  iniciarLuta,
  decidirAliado,
  acaoBasicaSuporte,
  avancarCooldowns,
} from './regiao1-tempo-real-ia.mjs';
import { criarEstadoPatrulha, avancarPatrulha } from './regiao1-tempo-real-patrulha.mjs';

export const SPAWN_MS = 10_000;
export const VELOCIDADE_PADRAO = u(160); // unidades por segundo
export const passosSpawn = () => Math.round(SPAWN_MS / PASSO_MS);
export const distanciaPorPasso = (velocidade = VELOCIDADE_PADRAO, passoMs = PASSO_MS) =>
  Math.round(velocidade * (passoMs / 1000) * 10_000) / 10_000;

function clonarUnidade(ent, padraoAtk = 20) {
  return {
    uid: ent.uid,
    x: Number(ent.x) || 0,
    z: Number(ent.z) || 0,
    hp: Number(ent.hp ?? ent.hpMax ?? 100),
    hpMax: Math.max(1, Number(ent.hpMax ?? ent.hp ?? 100)),
    atk: Number(ent.atk ?? padraoAtk),
    velocidade: Number(ent.velocidade ?? VELOCIDADE_PADRAO),
    alcanceTipo: ent.alcanceTipo || null,
    elemento: ent.elemento || null,
    papel: ent.papel || null,
    semHabilidadeAtaque: Boolean(ent.semHabilidadeAtaque),
    escudo: Number(ent.escudo) || 0,
    spawnX: Number(ent.spawnX ?? ent.x) || 0,
    spawnZ: Number(ent.spawnZ ?? ent.z) || 0,
    mortoHaMs: Number(ent.mortoHaMs) || 0,
  };
}

function garantirCooldowns(cooldowns, uid) {
  if (!cooldowns[uid]) {
    cooldowns[uid] = { basico: 0, hab1: 0, hab2: 0, hab3: 0, reviver: 0 };
  }
  return cooldowns[uid];
}

export function criarEstadoLoop({ aliados = [], inimigos = [], cooldowns = {}, pausado = false, patrulha = null, area = null, montaria = false } = {}) {
  const cds = {};
  for (const [uid, mapa] of Object.entries(cooldowns || {})) {
    cds[uid] = { basico: 0, hab1: 0, hab2: 0, hab3: 0, reviver: 0, ...mapa };
  }
  const als = aliados.map((a) => {
    const c = clonarUnidade(a, 25);
    garantirCooldowns(cds, c.uid);
    return c;
  });
  const inis = inimigos.map((i) => {
    const c = clonarUnidade(i, 10);
    garantirCooldowns(cds, c.uid);
    return c;
  });
  const todosCaidos = als.length > 0 && als.every((a) => a.hp <= 0);
  const estPatrulha = patrulha || (area ? criarEstadoPatrulha({ area, montaria }) : null);
  return {
    estado: 'continuo',
    pausado: Boolean(pausado || todosCaidos),
    motivoPausa: todosCaidos ? 'todos-aliados-caidos' : (pausado ? 'manual' : null),
    tempoMs: 0,
    passos: 0,
    abates: 0,
    aliados: als,
    inimigos: inis,
    cooldowns: cds,
    patrulha: estPatrulha,
    lider: estPatrulha ? { x: estPatrulha.x, z: estPatrulha.z, montaria: estPatrulha.montaria } : null,
  };
}

function moverEmDirecao(origem, alvo, distMax) {
  const dx = alvo.x - origem.x;
  const dz = alvo.z - origem.z;
  const d = Math.hypot(dx, dz);
  if (d <= 1e-9 || distMax <= 0) return;
  const passo = Math.min(d, distMax);
  origem.x = Math.round((origem.x + (dx / d) * passo) * 10_000) / 10_000;
  origem.z = Math.round((origem.z + (dz / d) * passo) * 10_000) / 10_000;
}

export function executarPasso(estado, { abaVisivel = true, passoMs = PASSO_MS } = {}) {
  if (estado.pausado) return estado;
  if (estado.aliados.length > 0 && estado.aliados.every((a) => a.hp <= 0)) {
    estado.pausado = true;
    estado.motivoPausa = 'todos-aliados-caidos';
    return estado;
  }

  estado.tempoMs += passoMs;
  estado.passos += 1;
  estado.abatidosNoPasso = [];

  // Patrulha automática do líder: para no aggro e retoma do mesmo ponto depois
  if (estado.patrulha) {
    const origemLider = { x: estado.patrulha.x, z: estado.patrulha.z };
    const emAggro = estado.inimigos.some((i) => i.hp > 0 && iniciarLuta(i, estado.aliados, origemLider).luta);
    avancarPatrulha(estado.patrulha, { emAggro, passoMs });
    estado.lider = { x: estado.patrulha.x, z: estado.patrulha.z, montaria: estado.patrulha.montaria };
  }

  // Avança cooldowns por combatente
  for (const uid of Object.keys(estado.cooldowns)) {
    estado.cooldowns[uid] = avancarCooldowns(estado.cooldowns[uid], passoMs, { abaVisivel });
  }

  // Respawn de inimigos derrotados em SPAWN_MS
  for (const ini of estado.inimigos) {
    if (ini.hp <= 0) {
      ini.mortoHaMs += passoMs;
      if (ini.mortoHaMs >= SPAWN_MS) {
        ini.hp = ini.hpMax;
        ini.x = ini.spawnX;
        ini.z = ini.spawnZ;
        ini.mortoHaMs = 0;
      }
    }
  }

  // Decisões dos aliados (fonte única: decidirAliado)
  for (const al of estado.aliados) {
    const cd = garantirCooldowns(estado.cooldowns, al.uid);
    const dec = decidirAliado({ ...al, cdAtaque: cd.basico }, estado.inimigos);
    if (dec.acao === 'caido') continue;
    if (dec.acao === 'esperar') {
      if (estado.patrulha) {
        // Sem isso, o líder anda e vê a presa, mas os Oníricos no ponto
        // inicial nunca alcançam o gatilho de perseguição da própria IA.
        const presaDoLider = estado.inimigos
          .filter(i => i.hp > 0 && iniciarLuta(i, [], estado.lider).luta)
          .sort((a, b) => distancia(a, al) - distancia(b, al))[0];
        moverEmDirecao(al, presaDoLider || estado.lider, distanciaPorPasso(al.velocidade, passoMs));
      }
      continue;
    }

    if (dec.acao === 'curar') {
      if (cd.hab1 <= 0) {
        al.hp = Math.min(al.hpMax, al.hp + Math.round(al.hpMax * 0.25));
        cd.hab1 = COOLDOWNS.hab1;
      }
      continue;
    }

    if (dec.acao === 'perseguir') {
      const alvo = estado.inimigos.find((i) => i.uid === dec.alvoUid && i.hp > 0);
      if (alvo) moverEmDirecao(al, alvo, distanciaPorPasso(al.velocidade, passoMs));
      continue;
    }

    if (dec.acao === 'atacar') {
      if (al.semHabilidadeAtaque) {
        if (cd.basico <= 0) {
          const alvoSup = estado.aliados.find((x) => x.hp > 0) || al;
          const resSup = acaoBasicaSuporte(al, alvoSup);
          if (resSup.acao === 'curar') alvoSup.hp = Math.min(alvoSup.hpMax, alvoSup.hp + resSup.valor);
          if (resSup.acao === 'escudo') alvoSup.escudo += resSup.valor;
          cd.basico = COOLDOWNS.basico;
        }
        continue;
      }
      const alvo = estado.inimigos.find((i) => i.uid === dec.alvoUid && i.hp > 0);
      if (!alvo) continue;
      const alc = alcanceAtaqueDe(al);
      if (distancia(al, alvo) > alc) {
        moverEmDirecao(al, alvo, distanciaPorPasso(al.velocidade, passoMs));
        continue;
      }
      if (cd.hab1 <= 0) {
        alvo.hp = Math.max(0, alvo.hp - Math.round(al.atk * 1.5));
        cd.hab1 = COOLDOWNS.hab1;
        if (alvo.hp <= 0) { alvo.mortoHaMs = 0; estado.abates += 1; estado.abatidosNoPasso.push(alvo.uid); }
      } else if (cd.basico <= 0) {
        alvo.hp = Math.max(0, alvo.hp - al.atk);
        cd.basico = COOLDOWNS.basico;
        if (alvo.hp <= 0) { alvo.mortoHaMs = 0; estado.abates += 1; estado.abatidosNoPasso.push(alvo.uid); }
      }
    }
  }

  // Checa se todos os aliados caíram após o passo
  if (estado.aliados.length > 0 && estado.aliados.every((a) => a.hp <= 0)) {
    estado.pausado = true;
    estado.motivoPausa = 'todos-aliados-caidos';
  }
  return estado;
}

export function simularLoop(config = {}, { maxPassos = 100, abaVisivel = true, passoMs = PASSO_MS } = {}) {
  const estado = criarEstadoLoop(config);
  for (let i = 0; i < maxPassos; i += 1) {
    if (estado.pausado) break;
    executarPasso(estado, { abaVisivel, passoMs });
  }
  estado.estado = 'continuo';
  return estado;
}
