// ---- Codex Onírico: bônus permanentes globais para a conta ----
// Obtido = capturado, marcado como obtido (gacha, ovo, passe, inicial) ou presente na equipe,
// a mesma regra que o Códex usa para exibir o selo "Obtido".
// ---- Diamantes por onírico novo (regra do João, 2026-12-04/05) ----
// Obter uma espécie nova paga diamantes pelo tier dela, uma só vez por espécie.
// O conjunto de espécies já pagas fica em save.idle.codexDiamantesPagos.
export const DIAMANTES_CODEX_POR_TIER = Object.freeze({ 1: 30, 2: 40, 3: 50, 4: 70, 5: 100, 6: 250 });
export function pagarDiamantesCodex(save, especie, tier) {
  if (!save || typeof especie !== 'string' || !especie) return { pago: false, diamantes: 0 };
  const t = Math.max(1, Math.min(6, Math.floor(Number(tier) || 1)));
  const idle = save.idle || (save.idle = {});
  const pagos = idle.codexDiamantesPagos && typeof idle.codexDiamantesPagos === 'object'
    ? idle.codexDiamantesPagos
    : (idle.codexDiamantesPagos = {});
  if (pagos[especie]) return { pago: false, diamantes: 0, motivo: 'já pago' };
  const valor = DIAMANTES_CODEX_POR_TIER[t] || 0;
  pagos[especie] = true;
  save.recompensas = save.recompensas || {};
  save.recompensas.diamantes = (Number(save.recompensas.diamantes) || 0) + valor;
  return { pago: true, diamantes: valor, tier: t };
}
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
