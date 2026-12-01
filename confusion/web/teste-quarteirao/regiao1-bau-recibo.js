// Recibos exibem apenas itens confirmados pelo resgate. Não determinam elegibilidade ou saldo.
const tipos = new Set(['diamantes', 'essencia', 'pocao', 'reliquia']);
export function normalizarItensRecibo(itens) {
  return (Array.isArray(itens) ? itens : []).slice(0, 8)
    .filter((i) => i && tipos.has(i.tipo) && typeof i.nome === 'string' && i.nome.trim() && Number.isFinite(i.qtd) && i.qtd > 0)
    .map(({ tipo, nome, qtd, detalhe }) => ({ tipo, nome: nome.slice(0, 100), qtd: Math.min(999999, Math.floor(qtd)), detalhe: typeof detalhe === 'string' ? detalhe.slice(0, 120) : '' }))
    .filter((i) => i.qtd > 0);
}
export function sanitizarRecibosBauMini(recibos) {
  if (!recibos || typeof recibos !== 'object' || Array.isArray(recibos)) return {};
  return Object.fromEntries(Object.entries(recibos).slice(0, 160)
    .filter(([chave]) => /^(fase:(?:[1-9]|1[0-2])-(?:[1-9]|10)|cap:(?:[1-9]|1[0-2]):(?:10|20|30))$/.test(chave))
    .map(([chave, itens]) => [chave, normalizarItensRecibo(itens)]));
}
