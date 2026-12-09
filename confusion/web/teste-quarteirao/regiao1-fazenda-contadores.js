// Atualiza só os números: não recria os controles de escolha de trabalhador.
export function atualizarContadoresFazenda(painel, pronto, estoque, limite) {
  const atualizar = (el, texto) => { if (el.textContent !== texto) el.textContent = texto; };
  for (const el of painel.querySelectorAll('[data-fazenda-pronto]')) {
    const qtd = pronto[el.dataset.fazendaPronto]?.qtd || 0;
    atualizar(el, `${qtd} pronto${qtd === 1 ? '' : 's'} para coletar`);
  }
  for (const el of painel.querySelectorAll('[data-fazenda-estoque]')) {
    const k = el.dataset.fazendaEstoque;
    atualizar(el, `${estoque[k] || 0}/${limite(k)}`);
  }
}
