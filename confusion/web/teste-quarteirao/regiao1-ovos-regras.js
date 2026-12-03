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
