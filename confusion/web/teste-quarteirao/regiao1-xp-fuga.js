import { aplicarXp } from './regiao1-progressao.js';

// A mesma régua por abate do combate ativo: não paga uma fração fictícia da vitória.
export const XP_ONIRICO_ABATE = Object.freeze({ base: 4, porNivel: 0.6 });

export function registrarAbateXpFuga(b, inimigo) {
  if (inimigo.lado !== 'i' || inimigo.abateFugaComputado || inimigo.hp > 0) return;
  inimigo.abateFugaComputado = true;
  const saldo = (b.abatesFuga ||= { n: 0, xp: 0 });
  const nivel = Math.max(1, Number(inimigo.nivel) || 1);
  saldo.n += 1;
  saldo.xp += Math.max(1, Math.round(XP_ONIRICO_ABATE.base + XP_ONIRICO_ABATE.porNivel * nivel));
  return true;
}

export function pagarXpFuga(save, b, aliados = [], multiplicador = 1) {
  if (b?.motivoFim !== 'fuga' || b.fim || b.xpFugaLiquidado || !save?.idle) return null;
  const fator = Number.isFinite(multiplicador) ? Math.max(0, Math.min(1, multiplicador)) : 1;
  const xpPorOnirico = Math.round((b.abatesFuga?.xp || 0) * fator);
  if (!xpPorOnirico) return null;
  const uids = new Set(aliados.map(a => a?.uid).filter(Boolean));
  const participantes = (save.idle.equipe || []).filter(a => uids.has(a.uid));
  if (!participantes.length) return null;
  b.xpFugaLiquidado = true;
  for (const a of participantes) aplicarXp(a, xpPorOnirico);
  return { xpPorOnirico, abates: b.abatesFuga.n, participantes: participantes.length };
}
