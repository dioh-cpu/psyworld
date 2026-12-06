export const CACADOR_POR_PECAS = Object.freeze({
  2: Object.freeze({ xpMult: 0.15, ouroMult: 0.15, desc: '+15% XP e ouro' }),
  4: Object.freeze({ xpMult: 0.30, ouroMult: 0.30, dropRaroExtra: 0.10, desc: '+30% XP e ouro na Mini e +10% de chance relativa de drops raros elegíveis' }),
});

// Bônus de recompensa das relíquias equipadas; a média por integrante evita
// somar a mesma vantagem quatro vezes só por aumentar o tamanho da equipe.
export function bonusFarmReliquias(save, { incluirCacador = false } = {}) {
  const idle = save?.idle, r = idle?.reliquias;
  const total = { ouro: 0, xp: 0, drop: 0, dropRaroExtra: 0 };
  if (!r?.bolsa?.length || !r.equipadas || !idle?.equipe?.length) return total;
  const equipe = idle.equipe;
  const validos = new Set(equipe.map(m => m?.uid).filter(Boolean));
  const candidatos = Array.isArray(idle.formacao) && idle.formacao.length === 4
    ? idle.formacao.filter(uid => validos.has(uid))
    : Array.isArray(idle.equipeCombate) && idle.equipeCombate.length
      ? idle.equipeCombate.map(idx => equipe[idx]?.uid).filter(Boolean) : equipe.slice(0, 4).map(m => m?.uid).filter(Boolean);
  const membros = [...new Set(candidatos.length ? candidatos : [equipe[0]?.uid])].slice(0, 4);
  const bolsa = new Map(r.bolsa.filter(Boolean).map(p => [p.id, p]));
  const usados = new Set();
  const lidos = { ganho_ouro: 'ouro', ganho_xp: 'xp', chance_drop: 'drop' };
  for (const uid of membros) {
    if (!uid) continue;
    let cacador = 0;
    for (const id of Object.values(r.equipadas[uid] || {})) {
      if (usados.has(id)) continue;
      usados.add(id);
      const peca = bolsa.get(id);
      if (incluirCacador && peca?.conjunto === 'cacador') cacador++;
      for (const s of peca?.secundarios || []) {
        const k = Object.hasOwn(lidos, s.attr) ? lidos[s.attr] : null;
        if (k && Number.isFinite(s.valor) && s.valor > 0) total[k] += s.valor;
      }
    }
    const bonus = CACADOR_POR_PECAS[cacador >= 4 ? 4 : cacador >= 2 ? 2 : 0];
    if (bonus) {
      total.ouro += bonus.ouroMult;
      total.xp += bonus.xpMult;
      total.dropRaroExtra += bonus.dropRaroExtra || 0;
    }
  }
  if (membros.length) for (const k of Object.keys(total)) total[k] /= membros.length;
  return total;
}

export function bonusDropRaroCacador(save) {
  return bonusFarmReliquias(save, { incluirCacador: true }).dropRaroExtra;
}
