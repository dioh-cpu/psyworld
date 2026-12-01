// Confusion Waves — tempo real (fatia 2): decisões puras da IA.
// Sem DOM, sem Three.js, sem relógio próprio: recebe o estado e devolve a intenção.
// Fonte: docs/design-tempo-real.md (lab 500aa57) + decisões do usuário de 30/11.
//
// Decisões aplicadas (uma linha cada):
// - Onírico derrotado volta na mesma batalha somente se um aliado usar habilidade de reviver; sem reviver, só na próxima luta.
// - Cooldown da habilidade de reviver no Idle: 90 segundos.
// - Cooldowns em tempo real: 3 s (1ª), 5 s (2ª), 10 s (3ª); na Campanha Mini seguem em rodadas.
// - Passo da simulação fixo de 100 ms, ordem determinística.
// - Aba em segundo plano: cooldowns congelam; o Idle offline usa a mesma simulação determinística.
// - Gatilho da luta: aggro automático pelo campo de visão (tela inteira 16:9), sem toque e sem clique.
// - Aliados correm quando o inimigo entra em 50% do alcance deles; perseguição até 1,5x o alcance de visão.
// - Líder anda com ou sem montaria, não ataca, usa só a habilidade de apoio, e só é atingível quando os 4 Oníricos caem.
// - Os 4 Oníricos se movem ao mesmo tempo; a IA decide quando curar.
// - Luz (diurno): +50% de cura e +50% de buff de escudo; Trevas (noturno): +30% de ATK e +50% relativo na chance de efeito negativo.

import {
  ALCANCE,
  dentroDaVisao,
  dentroDoGatilhoAliado,
  dentroDoAlcanceAliado,
  dentroDaPerseguicao,
  perseguicaoMaxima,
  distancia,
} from './regiao1-tempo-real-posicoes.mjs';

export const PASSO_MS = 100;

export const COOLDOWNS = Object.freeze({
  basico: 1_000,
  hab1: 3_000,
  hab2: 5_000,
  hab3: 10_000,
  reviver: 90_000,
});

export const CURA = Object.freeze({
  hpPctApuros: 0.35,     // cura quando o aliado cai abaixo de 35% da vida
  hpPctCritico: 0.2,     // abaixo disso, prioridade máxima
  escudoPctApuros: 0.5,  // escudo quando abaixo de 50%
  suporteBasicoPct: 0.1, // suporte sem ataque cura ou dá escudo de 10% da vida máxima do alvo
});

export const ELEMENTO_BONUS = Object.freeze({
  luz: { curaMult: 1.5, escudoMult: 1.5 },
  trevas: { atkMult: 1.3, efeitoNegativoMult: 1.5 },
});

// Luz: +50% de cura e de escudo nas habilidades correspondentes.
export function bonusDeLuz(elemento) {
  return String(elemento || '').toLowerCase() === 'luz' ? ELEMENTO_BONUS.luz : { curaMult: 1, escudoMult: 1 };
}

// Trevas: +30% de ATK e +50% RELATIVO sobre a chance atual (20% vira 30%).
export function bonusDeTrevas(elemento) {
  return String(elemento || '').toLowerCase() === 'trevas' ? ELEMENTO_BONUS.trevas : { atkMult: 1, efeitoNegativoMult: 1 };
}

export function chanceEfeitoNegativo(chanceAtual, elemento) {
  const base = Math.max(0, Number(chanceAtual) || 0);
  const bruto = base * bonusDeTrevas(elemento).efeitoNegativoMult;
  return Math.min(1, Math.round(bruto * 10_000) / 10_000);
}

export function curaAplicada(curaBase, elemento) {
  const c = Math.max(0, Number(curaBase) || 0);
  return Math.round(c * bonusDeLuz(elemento).curaMult * 100) / 100;
}

export function escudoAplicado(escudoBase, elemento) {
  const e = Math.max(0, Number(escudoBase) || 0);
  return Math.round(e * bonusDeLuz(elemento).escudoMult * 100) / 100;
}

export function ataqueComElemento(atkBase, elemento) {
  const a = Math.max(0, Number(atkBase) || 0);
  return Math.round(a * bonusDeTrevas(elemento).atkMult * 100) / 100;
}

// ---- Cooldowns ----
export function cooldownDe(habilidade) {
  const c = COOLDOWNS[habilidade];
  return Number.isFinite(c) ? c : 0;
}

export function podeUsar(estado, habilidade, agoraMs, { abaVisivel = true, ultimoMs = null } = {}) {
  const cd = cooldownDe(habilidade);
  if (!cd) return { ok: false, motivo: 'Habilidade sem cooldown definido.' };
  if (!abaVisivel) return { ok: false, congelado: true, motivo: 'Aba em segundo plano: cooldowns congelam.' };
  const t = Number(agoraMs);
  const ultimo = Number.isFinite(Number(estado?.[habilidade])) ? Number(estado[habilidade]) : (ultimoMs ?? null);
  if (ultimo === null) return { ok: true, restanteMs: 0 };
  const restante = cd - (t - ultimo);
  return restante <= 0 ? { ok: true, restanteMs: 0 } : { ok: false, restanteMs: restante };
}

// Avança os cooldowns por um passo determinístico. Com a aba oculta, nada anda.
export function avancarCooldowns(cooldowns = {}, passoMs = PASSO_MS, { abaVisivel = true } = {}) {
  const out = { ...cooldowns };
  if (!abaVisivel) return out;
  const passo = Math.max(0, Math.floor(Number(passoMs) || 0));
  for (const k of Object.keys(out)) out[k] = Math.max(0, (Number(out[k]) || 0) - passo);
  return out;
}

// ---- Reviver: o derrotado só volta na MESMA batalha por habilidade de reviver ----
export function podeReviver(estado, agoraMs, { abaVisivel = true } = {}) {
  return podeUsar(estado, 'reviver', agoraMs, { abaVisivel });
}

export function decidirReviver(estado, agoraMs, aliados = [], { abaVisivel = true } = {}) {
  const caidos = aliados.filter((a) => (Number(a?.hp) || 0) <= 0);
  if (!caidos.length) return { acao: 'nenhuma', motivo: 'Nenhum aliado caído.' };
  const pronto = podeReviver(estado, agoraMs, { abaVisivel });
  if (!pronto.ok) return { acao: 'nenhuma', motivo: pronto.motivo, restanteMs: pronto.restanteMs ?? null };
  return { acao: 'reviver', alvoUid: caidos[0].uid ?? null, cooldownMs: COOLDOWNS.reviver };
}

// Sem reviver, o caído fica fora até a próxima luta.
export function entraNaProximaLuta(decidiuReviver) {
  return decidiuReviver?.acao !== 'reviver';
}

// ---- Aggro e perseguição ----
export function iniciarLuta(inimigo, aliados = [], origem = { x: 0, z: 0 }) {
  if (dentroDaVisao(inimigo, origem)) return { luta: true, motivo: 'aggro-por-visao' };
  const gatilho = aliados.some((a) => dentroDoGatilhoAliado(inimigo, a));
  if (gatilho) return { luta: true, motivo: 'aliado-correu' };
  return { luta: false, motivo: 'fora-da-visao' };
}

export function decidirAliado(aliado, inimigos = [], { curar = true } = {}) {
  if (!aliado || (Number(aliado.hp) || 0) <= 0) return { acao: 'caido' };
  const hpMax = Math.max(1, Number(aliado.hpMax) || 1);
  const pct = (Number(aliado.hp) || 0) / hpMax;
  if (curar && pct <= CURA.hpPctApuros) {
    return { acao: 'curar', prioridade: pct <= CURA.hpPctCritico ? 'critica' : 'normal', pct };
  }
  const vivo = aliado.cdAtaque === 0;
  const alvo = inimigos.find((i) => (Number(i?.hp) || 0) > 0 && dentroDoAlcanceAliado(i, aliado)) || null;
  if (alvo) return { acao: 'atacar', alvoUid: alvo.uid ?? null, pronto: vivo };
  const maisProximo = inimigos
    .filter((i) => (Number(i?.hp) || 0) > 0)
    .sort((a, b) => distancia(a, aliado) - distancia(b, aliado))[0] || null;
  if (maisProximo && dentroDoGatilhoAliado(maisProximo, aliado)) {
    return { acao: 'perseguir', alvoUid: maisProximo.uid ?? null };
  }
  return { acao: 'esperar' };
}

export function decidirInimigo(inimigo, alvos = [], origem = { x: 0, z: 0 }) {
  if (!inimigo || (Number(inimigo.hp) || 0) <= 0) return { acao: 'morto' };
  const vivos = alvos.filter((a) => (Number(a?.hp) || 0) > 0);
  if (!vivos.length) return { acao: 'sem-alvo' };
  const maisProximo = vivos.sort((a, b) => distancia(a, inimigo) - distancia(b, inimigo))[0];
  if (dentroDoAlcanceAliado(maisProximo, inimigo)) return { acao: 'atacar', alvoUid: maisProximo.uid ?? null };
  if (!dentroDaPerseguicao(maisProximo, origem)) {
    return { acao: 'recuar', motivo: 'limite-de-perseguicao', limite: perseguicaoMaxima() };
  }
  return { acao: 'perseguir', alvoUid: maisProximo.uid ?? null };
}

// ---- Líder ----
export function liderAtingivel(aliados = []) {
  const vivos = aliados.filter((a) => (Number(a?.hp) || 0) > 0).length;
  return { atingivel: vivos === 0, aliadosVivos: vivos, motivo: vivos === 0 ? 'todos-cairam' : 'ha-aliados-vivos' };
}

export function decidirLider(lider, aliados = [], { apoioPronto = false, alvoApoio = null } = {}) {
  if (apoioPronto && alvoApoio) return { acao: 'apoiar', habilidade: 'apoio', alvoUid: alvoApoio.uid ?? null, ataca: false };
  return { acao: 'mover', ataca: false, montaria: Boolean(lider?.montaria), motivo: 'sem-acao-de-ataque' };
}

export function alvoDeApoio(aliados = []) {
  const vivos = aliados.filter((a) => (Number(a?.hp) || 0) > 0 && Number(a?.hpMax) > 0);
  if (!vivos.length) return null;
  const ordenado = [...vivos].sort((a, b) => (a.hp / a.hpMax) - (b.hp / b.hpMax));
  return ordenado[0] || null;
}

// Suporte sem habilidade de ataque: cura ou dá escudo de 10% da vida máxima do alvo (com bônus de Luz).
export function acaoBasicaSuporte(suporte, alvo, { modo = 'curar' } = {}) {
  if (!suporte || !alvo || (Number(alvo.hp) || 0) <= 0) return { acao: 'nenhuma', valor: 0, cooldownMs: 0 };
  const base = Math.max(0, Number(alvo.hpMax) || 0) * CURA.suporteBasicoPct;
  const usarEscudo = modo === 'escudo' || (Number(alvo.hp) || 0) >= (Number(alvo.hpMax) || 0);
  const valor = usarEscudo
    ? escudoAplicado(base, suporte.elemento)
    : curaAplicada(base, suporte.elemento);
  return {
    acao: usarEscudo ? 'escudo' : 'curar',
    alvoUid: alvo.uid ?? null,
    valor,
    cooldownMs: COOLDOWNS.basico,
  };
}
