// Chances fixas para ovos de Oníricos obtidos em combate.
import { NEBULIMPERATRIZ, NEBULIMPERATRIZ_TIER } from './regiao1-banner-semanal-nebulimperatriz-dados.js';
import { linhaDaEspecie, faseDaEspecie } from '../species.js';
import { LINHAGENS_HW } from './regiao1-halloween-dados.js';

export const ORIGEM_OVO_BRILHANTE_PERMANENTE = 'banner-permanente-ovo-brilhante';
export const ehOvoBrilhantePermanente = (ovo) => ovo?.origem === ORIGEM_OVO_BRILHANTE_PERMANENTE && ovo.shiny === true;

export const ORIGEM_OVO_SEMANAL = 'banner-semanal-nebulimperatriz';
export const ORIGEM_OVO_BRILHANTE_SEMANAL = 'banner-semanal-nebulimperatriz-shiny';
export const ehOvoImperatrizSemanal = (ovo) => ovo?.especie === NEBULIMPERATRIZ
  && (ovo.origem === ORIGEM_OVO_SEMANAL || ovo.origem === ORIGEM_OVO_BRILHANTE_SEMANAL);
export const ehOvoBrilhanteSemanal = (ovo) => ovo?.origem === ORIGEM_OVO_BRILHANTE_SEMANAL && ovo.shiny === true;

// N71 — tier canônico da espécie (ver log fix-lote-ovos-n48-n71-n101-n452-n23.md).
// NÃO usa o poolBanner nem o hash de raridade do gacha: só dados explícitos do
// jogo e a decisão do João (linhas iniciais: intermediária T4, final T5).
// Precedência: T5 do Passe > Penumbrio (4, time inicial) > linhagem de
// Halloween > fase da linhagem > 1 (mínimo do jogo; o fallback 2 não tinha base).
const ESPECIES_T5_PASSE = new Set(['Tiranox', 'Vaelith', 'Solarin', 'Ignavor']); // PASSE_CFG.temas[].especieT5
const TIER_HW = new Map(LINHAGENS_HW.map((l) => [l.especie, l.tier]));
export function tierDaEspecie(especie) {
  if (typeof especie !== 'string' || !especie) return 1;
  if (ESPECIES_T5_PASSE.has(especie)) return 5;
  if (especie === 'Penumbrio') return 4; // time inicial padrão (regiao1-idle.js)
  if (TIER_HW.has(especie)) return TIER_HW.get(especie);
  const linha = linhaDaEspecie(especie);
  if (!linha) return 1;
  const fase = faseDaEspecie(especie);
  const dosReinos = linha.reino !== undefined; // LINHAS_REINOS tem `reino`; LINHAS não
  if (fase === 'inicial') return 1;
  if (fase === 'atual') return dosReinos ? 3 : 4;
  if (fase === 'evolucao') return dosReinos ? 4 : 5;
  return 1;
}

// A origem também reconstitui o T6 dos ovos já guardados antes da correção.
export const tierDoOvo = (ovo) => ehOvoImperatrizSemanal(ovo) ? NEBULIMPERATRIZ_TIER
  : (Number.isFinite(Number(ovo?.tier)) && Number(ovo.tier) >= 1 && Number(ovo.tier) <= 6
    ? Math.floor(Number(ovo.tier))
    : tierDaEspecie(ovo?.especie));

export const OVOS_DROP_CFG = Object.freeze({
  autoIdle: 0.01,
  campanhaMini: 0.03,
  brilhanteDerrotado: 0.10,
});

export function sortearOvo(rng = Math.random, chance = 0) {
  const p = Math.max(0, Math.min(1, Number(chance) || 0));
  return rng() < p;
}

export const ORIGEM_OVO_BRILHANTE_COMBATE = 'shiny-derrotado';
export const ehOvoBrilhanteCombate = (ovo) => ovo?.origem === ORIGEM_OVO_BRILHANTE_COMBATE && ovo.shiny === true;

// O chamador liquida o combate/abate uma só vez e fornece a espécie canônica realmente derrotada.
export function tentarOvoBrilhanteDerrotado(save, especie, { rng = Math.random, agoraMs = Date.now() } = {}) {
  if (typeof especie !== 'string' || !especie.trim() || !sortearOvo(rng, OVOS_DROP_CFG.brilhanteDerrotado)) return null;
  // N512/N513 — mochila.ovos precisa ser array antes do push: mesmo padrão
  // de enfileirarOvoLojaHW; mochila não-objeto também é reconstruída.
  const idle = (save.idle ||= {});
  const mochila = (idle.mochila && typeof idle.mochila === 'object' && !Array.isArray(idle.mochila))
    ? idle.mochila
    : (idle.mochila = {});
  if (!Array.isArray(mochila.ovos)) mochila.ovos = [];
  const ovo = { especie, forma: 'natural', shiny: true, origem: ORIGEM_OVO_BRILHANTE_COMBATE, obtidoEm: agoraMs };
  mochila.ovos.push(ovo);
  return ovo;
}

// Recebe apenas o resumo do motor já aceito pelo liquidante de vitória do modo jogado.
// Prêmios de derrota/rápida ou lutas de prévia/editor não são fontes de ovo.
export function premiarOvosBrilhantesDaVitoria(save, resumo, premios, { batalhaId, rng, agoraMs } = {}) {
  if (!batalhaId || !Array.isArray(resumo?.shiniesDerrotados)) return;
  const vistos = new Set(), ovosBrilhantes = [];
  for (const { id, especie } of resumo.shiniesDerrotados) {
    if (!id || vistos.has(id)) continue;
    vistos.add(id);
    const ovo = tentarOvoBrilhanteDerrotado(save, especie, { rng, agoraMs });
    if (ovo) ovosBrilhantes.push(ovo.especie);
  }
  if (ovosBrilhantes.length) {
    premios.ovos = (premios.ovos || 0) + ovosBrilhantes.length;
    premios.ovosBrilhantes = ovosBrilhantes;
  }
}
