// ---- Codex Onírico: bônus permanentes globais para a conta ----
// Obtido = capturado, marcado como obtido (gacha, ovo, passe, inicial) ou presente na equipe,
// a mesma regra que o Códex usa para exibir o selo "Obtido".
export function bonusCodex(idle) {
  const codex = idle?.codex || {};
  const registros = codex.especies || {};
  const naEquipe = new Set((Array.isArray(idle?.equipe) ? idle.equipe : [])
    .map((m) => m?.especie).filter((e) => typeof e === 'string' && e));
  const vistas = new Set([...Object.keys(registros), ...naEquipe]);
  const nEspecies = vistas.size;
  const nCapturadas = [...vistas].filter((nome) => {
    const r = Object.hasOwn(registros, nome) ? registros[nome] : null;
    return naEquipe.has(nome) || Boolean(r?.obtido) || (Number(r?.capturas) || 0) > 0;
  }).length;
  const nAreas = Object.keys(codex.areasVisitadas || {}).length;
  const nBosses = Object.keys(codex.bosses || {}).length;
  const pontos = nEspecies * 10 + nCapturadas * 15 + nAreas * 5 + nBosses * 40;
  const marcos = Math.floor(pontos / 60);
  return {
    nEspecies,
    nCapturadas,
    nAreas,
    nBosses,
    pontos,
    marcos,
    hpPct: Math.min(20, marcos * 2),
    atkPct: Math.min(17.5, marcos * 1.5),
    capturaPct: 0,
    fazendaPct: Math.min(20, marcos * 2),
  };
}
