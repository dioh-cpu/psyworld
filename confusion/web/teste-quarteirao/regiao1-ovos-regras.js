// Chances fixas para ovos de Oníricos obtidos em combate.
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
  const mochila = ((save.idle ||= {}).mochila ||= {});
  const ovo = { especie, forma: 'natural', shiny: true, origem: ORIGEM_OVO_BRILHANTE_COMBATE, obtidoEm: agoraMs };
  (mochila.ovos ||= []).push(ovo);
  return ovo;
}
