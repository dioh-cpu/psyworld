import { verificarVagasReliquias } from './regiao1-bloqueio-vagas-reliquias.js';
import { bonusDropRaroCacador } from './regiao1-reliquias-farm.js';
import { premiarOvosBrilhantesDaVitoria } from './regiao1-ovos-regras.js';
// Torre de Estrelas (decidida em 02/12/2026): uma torre por tier (T1 a T6), 20 andares cada.
// Fonte jogável de Fragmentos Míticos para Oníricos do mesmo tier.
// Regras puras (sem DOM). Estado em save.idle.torreEstrelas; saldo em save.idle.fragmentosMiticos.
import { fragmentosMiticosDe, TIER_MIN, TIER_MAX } from './regiao1-progressao.js';
import { poolBanner, membrosFormacao } from './regiao1-exp-regras.js';
import { aplicarXp } from './regiao1-progressao.js';
import { capituloConcluido } from './regiao1-torres-regras.js';
import { registrarAcaoParalela } from './regiao1-missoes-regras.js';
import { ganharXpPasse } from './regiao1-passe-regras.js';

export const TORRE_ESTRELAS_CFG = {
  andares: 20,
  tentativasPorDia: 10,
  diaMs: 86_400_000,
  // Chance de 1 Fragmento Mítico por vitória (bem pequena: o fragmento aumenta muitos atributos).
  chanceDrop(andar) {
    if (andar >= 20) return 0.05;
    if (andar >= 11) return 0.02;
    return 0.01;
  },
  // Capítulo da Campanha Mini que libera cada tier. 0 = aberta desde o início.
  liberaEmCapitulo: { 1: 0, 2: 0, 3: 0, 4: 1, 5: 8, 6: 8 },
  // T6 estreia com a curva de combate de T5, sem alterar as cinco torres existentes.
  nivelBase: { 1: 12, 2: 30, 3: 50, 4: 75, 5: 100, 6: 100 },
  nivelPorAndar: { 1: 2, 2: 2.5, 3: 3, 4: 3.5, 5: 4, 6: 4 },
  bonusInimigo: { 1: 0.10, 2: 0.20, 3: 0.30, 4: 0.50, 5: 0.80, 6: 0.80 },
  ouroPrimeiraVitoria: (tier, andar) => 200 * tier + andar * 40 * tier,
  ouroRepeticao: (tier) => 80 * tier,
};

export function chanceFragmentoTorreEstrelas(save, andar) {
  return TORRE_ESTRELAS_CFG.chanceDrop(andar) * (1 + bonusDropRaroCacador(save));
}

// Mesmo efeito de avancarDiaria (regiao1-idle.js), sem importar o módulo do Idle.
export function avancarDiariaPasse(idle, tipo, qtd = 1) {
  for (const m of idle?.diarias?.itens || []) {
    if (!m || typeof m !== 'object') continue; // N406 — item null/corrompido não trava o avanço (mesma guarda do N421)
    if (m.tipo === tipo && !m.resgatada) m.progresso = Math.min(m.meta, (m.progresso || 0) + qtd);
  }
}

const clampTier = (t) => Math.max(TIER_MIN, Math.min(TIER_MAX, Math.floor(Number(t) || TIER_MIN)));
const clampAndar = (a) => Math.max(1, Math.min(TORRE_ESTRELAS_CFG.andares, Math.floor(Number(a) || 1)));

export function nivelAndarTorreEstrelas(tier, andar, cfg = TORRE_ESTRELAS_CFG) {
  const t = clampTier(tier);
  return Math.round(cfg.nivelBase[t] + (clampAndar(andar) - 1) * cfg.nivelPorAndar[t]);
}

function montarInimigos(tier, andar, cfg) {
  const pool = poolBanner();
  const doTier = pool.filter((p) => p.tier === tier);
  const reservasT6 = tier === 6 ? pool.filter((p) => p.tier === 5) : [];
  const lista = doTier.length >= 3 ? doTier : reservasT6.length >= 3 ? reservasT6 : pool;
  const nivel = nivelAndarTorreEstrelas(tier, andar, cfg);
  const forma = nivel <= 40 ? 1 : nivel <= 80 ? 2 : 3;
  const b = cfg.bonusInimigo[tier];
  const pega = (k) => lista[(andar * 7 + k * 13 + tier * 5) % lista.length];
  const chefe = andar % 10 === 0;
  const inimigos = [0, 1, 2].map((k) => {
    const p = pega(k);
    return [p.especie, Math.max(1, nivel - k), p.elemento, { forma, bonus: { hp: b, atk: b, def: b } }];
  });
  if (chefe) {
    const p = pega(3);
    inimigos[0] = [p.especie, nivel + 3, p.elemento, { forma, chefe: true, nome: `Guardião Estelar T${tier}`, bonus: { hp: b + 1.2, atk: b + 0.2, def: b + 0.15 } }];
  }
  return inimigos;
}

export const TORRE_ESTRELAS_CATALOGO = [1, 2, 3, 4, 5, 6].map((tier) => ({
  id: `estrelas_t${tier}`,
  tier,
  nome: `Torre de Estrelas T${tier}`,
  totalAndares: TORRE_ESTRELAS_CFG.andares,
  liberaEmCapitulo: TORRE_ESTRELAS_CFG.liberaEmCapitulo[tier],
  andares: Array.from({ length: TORRE_ESTRELAS_CFG.andares }, (_, i) => {
    const andar = i + 1;
    return {
      andar,
      tier,
      nivel: nivelAndarTorreEstrelas(tier, andar),
      chefe: andar % 10 === 0,
      chanceFragmento: TORRE_ESTRELAS_CFG.chanceDrop(andar),
      inimigos: montarInimigos(tier, andar, TORRE_ESTRELAS_CFG),
    };
  }),
}));

export function torreEstrelasDe(save) {
  const idle = save?.idle || (save ? (save.idle = {}) : {});
  const t = idle.torreEstrelas && typeof idle.torreEstrelas === 'object' ? idle.torreEstrelas : {};
  t.maiorAndar ||= {};
  t.pagas ||= {};
  t.batalhasPagas ||= {};
  idle.torreEstrelas = t;
  return t;
}

// Tentativas do dia (zeram na virada do dia).
function tentativasDoDia(save, agoraMs) {
  const t = torreEstrelasDe(save);
  const dia = Math.floor(agoraMs / TORRE_ESTRELAS_CFG.diaMs);
  if (!t.tentativas || t.tentativas.dia !== dia) t.tentativas = { dia, usadas: {} };
  t.tentativas.usadas ||= {};
  return t.tentativas.usadas;
}

export function torreEstrelasLiberada(save, tier) {
  const cap = TORRE_ESTRELAS_CFG.liberaEmCapitulo[clampTier(tier)];
  return !cap || capituloConcluido(save, cap);
}

export function tentativasRestantesTorreEstrelas(save, tier, agoraMs = Date.now()) {
  return Math.max(0, TORRE_ESTRELAS_CFG.tentativasPorDia - (Number(tentativasDoDia(save, agoraMs)[clampTier(tier)]) || 0));
}

export function andarTorreEstrelasDesbloqueado(save, tier, andar) {
  const a = Math.floor(Number(andar) || 0);
  if (a < 1 || a > TORRE_ESTRELAS_CFG.andares || !torreEstrelasLiberada(save, tier)) return false;
  return a <= (Number(torreEstrelasDe(save).maiorAndar[clampTier(tier)]) || 0) + 1;
}

export function iniciarAndarTorreEstrelas(save, tier, andar, { agoraMs = Date.now(), batalhaId = null } = {}) {
  const espaco = verificarVagasReliquias(save);
  if (!espaco.ok) return espaco;
  const t = clampTier(tier);
  const torre = TORRE_ESTRELAS_CATALOGO[t - 1];
  const andarDef = torre.andares[Math.floor(Number(andar) || 0) - 1];
  if (!andarDef) return { ok: false, motivo: 'Andar inválido.' };
  if (!torreEstrelasLiberada(save, t)) return { ok: false, motivo: `Conclua o Capítulo ${torre.liberaEmCapitulo} da Campanha Mini para liberar a ${torre.nome}.` };
  if (!andarTorreEstrelasDesbloqueado(save, t, andarDef.andar)) return { ok: false, motivo: 'Andar ainda bloqueado.' };
  if (tentativasRestantesTorreEstrelas(save, t, agoraMs) < 1) return { ok: false, motivo: `Limite de ${TORRE_ESTRELAS_CFG.tentativasPorDia} vitórias de hoje neste tier atingido.` };
  return {
    ok: true,
    batalhaId: batalhaId || `tes_${t}_${andarDef.andar}_${agoraMs}`,
    torre,
    andar: andarDef,
    tentativasRestantes: tentativasRestantesTorreEstrelas(save, t, agoraMs),
  };
}

function creditarXp(save, xp) {
  const idle = save?.idle;
  if (!idle || xp <= 0) return 0;
  for (const { m } of membrosFormacao(idle)) aplicarXp(m, xp);
  return xp;
}

// N335 — prévia dos prêmios da vitória (ouro + XP de formação), mesma conta do
// concluirAndarTorreEstrelas, para o painel anunciar exatamente o que paga.
export function previaPremiosTorreEstrelas(save, tier, andar) {
  const t = clampTier(tier);
  const andarDef = TORRE_ESTRELAS_CATALOGO[t - 1].andares[Math.floor(Number(andar) || 0) - 1];
  if (!andarDef) return null;
  const primeira = !torreEstrelasDe(save).pagas[`${t}:${andarDef.andar}`];
  const xpBase = Math.round(10 + andarDef.nivel * 0.6);
  return {
    primeira,
    ouro: primeira ? TORRE_ESTRELAS_CFG.ouroPrimeiraVitoria(t, andarDef.andar) : TORRE_ESTRELAS_CFG.ouroRepeticao(t),
    xpFormacao: primeira ? xpBase : Math.round(xpBase * 0.5),
  };
}

export function concluirAndarTorreEstrelas(save, tier, andar, resultado = { venceu: true }, { agoraMs = Date.now(), batalhaId = null, rng = Math.random } = {}) {
  const t = clampTier(tier);
  const torre = TORRE_ESTRELAS_CATALOGO[t - 1];
  const andarDef = torre.andares[Math.floor(Number(andar) || 0) - 1];
  if (!andarDef) return { ok: false, motivo: 'Andar inválido.' };
  const est = torreEstrelasDe(save);
  // N26 (resíduo Torre de Estrelas) — vitória já paga volta como vitória (sem
  // prêmios), não como derrota: duplo onFim não pode mostrar Derrota (espelho N214/N215/N252).
  if (batalhaId && est.batalhasPagas[batalhaId]) return { ok: true, jaPago: true, venceu: Boolean(resultado?.venceu || resultado?.fim === 'vitoria'), premios: {} };
  if (!andarTorreEstrelasDesbloqueado(save, t, andarDef.andar)) return { ok: false, motivo: 'Andar ainda bloqueado.' };
  const venceu = Boolean(resultado?.venceu || resultado?.fim === 'vitoria');
  // Liquida no dia da vitória: abrir/fugir/recarregar nunca reserva uma vaga.
  // Revalida o limite aqui também para dois resultados iniciados com a mesma vaga.
  const usadas = venceu ? tentativasDoDia(save, agoraMs) : null;
  const anteriores = usadas ? (Number(usadas[t]) || 0) : 0;
  if (anteriores >= TORRE_ESTRELAS_CFG.tentativasPorDia) {
    return { ok: false, limiteDiario: true, motivo: 'Limite de vitórias de hoje nesta torre atingido.' };
  }
  if (batalhaId) {
    est.batalhasPagas[batalhaId] = true;
    const ks = Object.keys(est.batalhasPagas);
    if (ks.length > 50) for (const k of ks.slice(0, ks.length - 50)) delete est.batalhasPagas[k];
  }
  if (!venceu) return { ok: true, venceu: false, premios: { xpFormacao: 0 } };

  usadas[t] = anteriores + 1;

  save.recompensas = save.recompensas || { gold: 0, diamantes: 0, xp: 0 };
  est.maiorAndar[t] = Math.max(Number(est.maiorAndar[t]) || 0, andarDef.andar);
  const previa = previaPremiosTorreEstrelas(save, t, andarDef.andar);
  const primeira = previa.primeira;
  est.pagas[`${t}:${andarDef.andar}`] = true;
  const ouro = previa.ouro;
  save.recompensas.gold = (save.recompensas.gold || 0) + ouro;
  const premios = { ouro, fragmentosMiticos: 0, tier: t, xpFormacao: creditarXp(save, previa.xpFormacao) };
  if (rng() < chanceFragmentoTorreEstrelas(save, andarDef.andar)) {
    fragmentosMiticosDe(save)[t] += 1;
    premios.fragmentosMiticos = 1;
  }
  registrarAcaoParalela(save, 'vencer_andar_torre', 1);
  avancarDiariaPasse(save.idle, 'torreEstrelas', 1);
  avancarDiariaPasse(save.idle, 'batalhas', 1);
  premios.xpPasse = ganharXpPasse(save.idle, 'torre', null, agoraMs).ganho;
  premiarOvosBrilhantesDaVitoria(save, resultado, premios, { batalhaId, rng, agoraMs });
  return { ok: true, venceu: true, primeiraVitoria: primeira, premios };
}
