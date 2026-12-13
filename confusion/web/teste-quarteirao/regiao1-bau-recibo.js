import { fasesDoCapitulo } from './regiao1-mini-capitulos.js';

// Recibos exibem apenas itens confirmados pelo resgate. Não determinam elegibilidade ou saldo.
const tipos = new Set(['diamantes', 'essencia', 'pocao', 'reliquia']);
export function normalizarItensRecibo(itens) {
  return (Array.isArray(itens) ? itens : []).slice(0, 8)
    .filter((i) => i && tipos.has(i.tipo) && typeof i.nome === 'string' && i.nome.trim() && Number.isFinite(i.qtd) && i.qtd > 0)
    .map(({ tipo, nome, qtd, detalhe }) => ({ tipo, nome: nome.slice(0, 100), qtd: Math.min(999999, Math.floor(qtd)), detalhe: typeof detalhe === 'string' ? detalhe.slice(0, 120) : '' }))
    .filter((i) => i.qtd > 0);
}
const MAX_RECIBOS_BAU = Array.from({ length: 12 }, (_, i) => fasesDoCapitulo(i + 1) + 3)
  .reduce((total, n) => total + n, 0);
function chaveReciboValida(chave) {
  if (/^cap:(?:[1-9]|1[0-2]):(?:10|20|30)$/.test(chave)) return true;
  const fase = /^fase:([1-9]|1[0-2])-([1-9]|1[0-9]|20)$/.exec(chave);
  if (fase) return Number(fase[2]) <= fasesDoCapitulo(fase[1]);
  // N319 — recibo do baú 3★ da fase escondida (Endless Zone).
  return /^fase:(?:[1-9]|1[0-2])-escondida$/.test(chave);
}
export function sanitizarRecibosBauMini(recibos) {
  if (!recibos || typeof recibos !== 'object' || Array.isArray(recibos)) return {};
  return Object.fromEntries(Object.entries(recibos)
    .filter(([chave]) => chaveReciboValida(chave)).slice(0, MAX_RECIBOS_BAU)
    .map(([chave, itens]) => [chave, normalizarItensRecibo(itens)]));
}
