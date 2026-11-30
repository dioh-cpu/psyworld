// Chances fixas para ovos de Oníricos obtidos em combate.
export const OVOS_DROP_CFG = Object.freeze({
  autoIdle: 0.01,
  campanhaMini: 0.03,
});

export function sortearOvo(rng = Math.random, chance = 0) {
  const p = Math.max(0, Math.min(1, Number(chance) || 0));
  return rng() < p;
}
