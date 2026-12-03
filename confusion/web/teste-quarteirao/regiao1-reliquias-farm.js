// Bônus de recompensa das relíquias equipadas; a média por integrante evita
// somar a mesma vantagem quatro vezes só por aumentar o tamanho da equipe.
export function bonusFarmReliquias(save) {
  const idle = save?.idle, r = idle?.reliquias;
  const total = { ouro: 0, xp: 0, drop: 0 };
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
    for (const id of Object.values(r.equipadas[uid] || {})) {
      if (usados.has(id)) continue;
      usados.add(id);
      for (const s of bolsa.get(id)?.secundarios || []) {
        const k = Object.hasOwn(lidos, s.attr) ? lidos[s.attr] : null;
        if (k && Number.isFinite(s.valor) && s.valor > 0) total[k] += s.valor;
      }
    }
  }
  if (membros.length) for (const k of Object.keys(total)) total[k] /= membros.length;
  return total;
}
