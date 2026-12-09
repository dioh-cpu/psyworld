// Gate compartilhado para preservar espaço de recompensas antes de começar conteúdo.
export const VAGAS_MINIMAS_RELIQUIAS_PARA_BATALHA = 5;

export function verificarVagasReliquias(save, minimo = VAGAS_MINIMAS_RELIQUIAS_PARA_BATALHA) {
  const rel = save?.idle?.reliquias;
  const capacidade = Math.max(200, Math.min(500, Math.floor(Number(rel?.capacidade) || 200)));
  const usadas = Array.isArray(rel?.bolsa) ? rel.bolsa.length : 0;
  const livres = Math.max(0, capacidade - usadas);
  if (livres >= minimo) return { ok: true, livres, usadas, capacidade, faltam: 0 };
  const faltam = minimo - livres;
  return {
    ok: false, lotada: true, livres, usadas, capacidade, faltam,
    motivo: livres === 0
      ? 'Bolsa de Relíquias cheia. Libere espaço ou amplie a bolsa antes de entrar.'
      : `Você precisa de pelo menos ${minimo} vagas livres na Bolsa de Relíquias; libere mais ${faltam} antes de entrar.`,
  };
}
