import { custoReforcoReliquia, nivelMaximoReliquia, reliquiasDe, reforcarReliquia, valorPrincipalReliquia } from './regiao1-reliquias-regras.js';
import { registrarMarco } from './regiao1-missoes-regras.js';
const amounts = [1, 5, 10];
export { amounts as LOTES_REFORCO };
const foto = r => ({ nivel: r.reforco || 0, principal: { ...r.principal, valor: valorPrincipalReliquia(r) }, secundarios: (r.secundarios || []).map(s => ({ ...s })) });
export function planoReforco(save, id, qtd) {
  if (!amounts.includes(qtd)) return { ok: false, motivo: 'Escolha +1, +5 ou +10.' };
  const rel = save?.idle?.reliquias?.bolsa?.find(x => x?.id === id);
  if (!rel) return { ok: false, motivo: 'Relíquia não encontrada.' };
  const nivel = rel.reforco || 0, teto = nivelMaximoReliquia(rel.raridade);
  if (nivel + qtd > teto) return { ok: false, motivo: `Este lote passa do limite (+${teto}).` };
  let ouro = 0;
  for (let i = 0; i < qtd; i++) ouro += custoReforcoReliquia(nivel + i, rel.raridade).ouro;
  const saldo = Number(save.recompensas?.gold) || 0;
  const motivo = saldo < ouro ? `Ouro insuficiente: custa ${ouro.toLocaleString('pt-BR')}, você tem ${saldo.toLocaleString('pt-BR')}.` : '';
  return { ok: !motivo, motivo, ouro, nivel, teto, qtd };
}
export function reforcarReliquiaLote(save, id, qtd, op) {
  const plano = planoReforco(save, id, qtd);
  if (!plano.ok) return plano;
  // O lote só toca o save depois de validar e calcular todos os passos.
  const draft = structuredClone(save);
  const antes = foto(reliquiasDe(draft).bolsa.find(p => p.id === id));
  const passos = [];
  for (let i = 0; i < qtd; i++) {
    const p = reforcarReliquia(draft, id, op);
    if (!p.ok) return p;
    passos.push(foto(p.reliquia));
  }
  save.idle.reliquias = draft.idle.reliquias;
  save.recompensas.gold = draft.recompensas.gold;
  for (const p of passos) registrarMarco(save, 'reliquia_reforco', { nivel: p.nivel });
  return { ...plano, antes, passos, depois: passos.at(-1) };
}
