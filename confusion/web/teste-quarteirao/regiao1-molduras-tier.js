const PASTA = 'assets/confusion/interface/';

export const CORES_MOLDURAS_TIER = Object.freeze({
  1: '#9ca3af',
  2: '#4ade80',
  3: '#60a5fa',
  4: '#c084fc',
  5: '#fbbf24',
});

const tierValido = (tier) => {
  const n = Number(tier);
  return Number.isFinite(n) ? Math.max(1, Math.min(5, Math.trunc(n))) : 1;
};

export const corMolduraDoTier = (tier) => CORES_MOLDURAS_TIER[tierValido(tier)];

// Uma única sobreposição decorativa. O nome/nível/tier seguem no texto do cartão.
export function molduraUnicaDoTier(tier) {
  const t = tierValido(tier);
  return PASTA + (t === 5 ? 'kit-v2/moldura-t5.png' : `molduras-tier/t${t}.svg`);
}
