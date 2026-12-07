import { gerarReliquia, limparPredefinicoesDeReliquias, ouroInvestidoReforcoReliquia } from './regiao1-reliquias-regras.js';

export const RECEITAS_FUSAO_RELIQUIAS = Object.freeze({
  comum: Object.freeze({ raridade: 'incomum', quantidade: 5, chance: 1, moedas: 20 }),
  incomum: Object.freeze({ raridade: 'rara', quantidade: 5, chance: 1, moedas: 100 }),
  rara: Object.freeze({ raridade: 'epica', quantidade: 5, chance: 1, moedas: 300 }),
  lendaria: Object.freeze({ raridade: 'mitica', quantidade: 10, chance: 0.5, moedas: 5000 }),
});

export function saldoMoedasFusaoReliquias(save) {
  const n = Number(save?.idle?.calaboucos?.moedas);
  return Number.isFinite(n) ? Math.max(0, Math.floor(n)) : 0;
}

function equipadasDe(reliquias) {
  return new Set(Object.values(reliquias?.equipadas || {}).flatMap(slots => Object.values(slots || {})));
}

export function candidatasFusaoReliquias(save, raridade) {
  const r = save?.idle?.reliquias;
  const equipadas = equipadasDe(r);
  return (r?.bolsa || []).filter(it => it?.raridade === raridade && !it.trancada && !equipadas.has(it.id));
}

export const ouroADevolverNaFusao = itens => itens.reduce((soma, rel) => soma + ouroInvestidoReforcoReliquia(rel), 0);

function liquidarFusao(save, saldo, moedas, ouro) {
  save.idle.calaboucos.moedas = saldo - moedas;
  if (ouro > 0) {
    save.recompensas ||= { gold: 0, diamantes: 0, xp: 0 };
    save.recompensas.gold = (Number(save.recompensas.gold) || 0) + ouro;
  }
}

export function fundirReliquias(save, ids, { rng = Math.random } = {}) {
  const falha = motivo => ({ ok: false, motivo });
  if (!Array.isArray(ids) || !ids.length || ids.some(id => typeof id !== 'string' || !id)) return falha('Selecione as relíquias para fundir.');
  const escolhidas = new Set(ids);
  if (escolhidas.size !== ids.length) return falha('Selecione apenas relíquias diferentes.');
  const r = save?.idle?.reliquias;
  if (!Array.isArray(r?.bolsa)) return falha('Bolsa de Relíquias indisponível.');
  const itens = r.bolsa.filter(it => escolhidas.has(it?.id));
  if (itens.length !== ids.length || new Set(itens.map(it => it.id)).size !== ids.length) return falha('Uma das relíquias não está mais disponível.');
  const principal = itens.find(it => it.id === ids[0]);
  const raridade = principal.raridade;
  const receita = Object.hasOwn(RECEITAS_FUSAO_RELIQUIAS, raridade) && RECEITAS_FUSAO_RELIQUIAS[raridade];
  if (!receita) return falha('Esta raridade não pode ser usada na fusão.');
  if (ids.length !== receita.quantidade) return falha(`Selecione exatamente ${receita.quantidade} relíquias.`);
  if (itens.some(it => it.raridade !== raridade)) return falha('Todas as relíquias devem ter a mesma raridade.');
  const equipadas = equipadasDe(r);
  if (itens.some(it => it.trancada || equipadas.has(it.id))) return falha('Relíquias trancadas ou equipadas não podem ser fundidas.');
  const capacidade = Number(r.capacidade);
  if (capacidade > 0 && r.bolsa.length - ids.length + 1 > capacidade) return falha('Abra espaço na Bolsa de Relíquias.');

  const saldo = saldoMoedasFusaoReliquias(save);
  if (saldo < receita.moedas) return falha(`Moedas de calabouço insuficientes: ${saldo.toLocaleString('pt-BR')}/${receita.moedas.toLocaleString('pt-BR')}.`);
  const restantes = r.bolsa.filter(it => !escolhidas.has(it.id));
  const ouroDevolvido = ouroADevolverNaFusao(itens);
  limparPredefinicoesDeReliquias(r, ids);
  if (receita.chance < 1 && rng() >= receita.chance) {
    r.bolsa.splice(0, r.bolsa.length, ...restantes);
    liquidarFusao(save, saldo, receita.moedas, ouroDevolvido);
    return { ok: true, sucesso: false, consumidas: ids.length, moedasGastas: receita.moedas, ouroDevolvido };
  }
  let seq = Math.max(r.bolsa.length, Number.isSafeInteger(r.seq) && r.seq < Number.MAX_SAFE_INTEGER - 10000 ? r.seq : 0);
  const ocupadas = new Set([...r.bolsa.map(it => it?.id), ...equipadas]);
  while (ocupadas.has(`rel_${++seq}`)) { /* IDs únicos, inclusive para saves importados. */ }
  const reliquia = gerarReliquia({
    id: `rel_${seq}`, raridade: receita.raridade, parte: principal.parte,
    conjunto: principal.conjunto, elemento: principal.elemento, fonte: 'fusao', rng,
  });
  r.bolsa.splice(0, r.bolsa.length, ...restantes, reliquia);
  r.seq = seq;
  liquidarFusao(save, saldo, receita.moedas, ouroDevolvido);
  return { ok: true, sucesso: true, consumidas: ids.length, moedasGastas: receita.moedas, ouroDevolvido, reliquia };
}
