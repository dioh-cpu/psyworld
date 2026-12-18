// Saída garantida: depois de fechar um menu, o jogador precisa ver alguma
// tela com botão (Refúgio, mapa da Mini, arena ou conta). Uma marca de
// camada presa (ex.: a da arena da Mini) podia esconder o mapa e o Refúgio
// ao mesmo tempo e deixar só o fundo escuro, sem saída além do F5.

function temCaixa(el) {
  return Boolean(el && typeof el.getClientRects === 'function' && el.getClientRects().length);
}

export function telaSemSaida(doc = globalThis.document) {
  if (!doc) return false;
  if (doc.querySelector('#conta-gate.vis')) return false;
  if (temCaixa(doc.querySelector('#tela-batalha'))) return false;
  for (const el of doc.querySelectorAll('.modal-bg.aberto, .rv, dialog[open], #res-batalha-overlay')) {
    if (!el.inert && temCaixa(el)) return false;
  }
  return true;
}

export function garantirTelaComSaida({ doc = globalThis.document, sincronizarArena, abrirRefugio } = {}) {
  if (!telaSemSaida(doc)) return 'ok';
  sincronizarArena?.();
  if (!telaSemSaida(doc)) return 'arena';
  // A arena já não está na tela: a marca que oculta mapa/Refúgio não vale mais.
  if (!temCaixa(doc.querySelector('#tela-batalha'))) doc.body?.classList?.remove('cw-mini-arena-aberta');
  if (!telaSemSaida(doc)) return 'classe';
  abrirRefugio?.();
  return telaSemSaida(doc) ? 'sem-saida' : 'refugio';
}
