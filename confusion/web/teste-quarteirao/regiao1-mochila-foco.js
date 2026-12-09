const SELETOR_CONTROLES = 'a[href],button,input,select,textarea,summary,[tabindex]';
const visivel = el => Boolean(el?.isConnected && el.getClientRects().length
  && el.ownerDocument.defaultView.getComputedStyle(el).visibility === 'visible');

export function destinoTabMochila(controles, atual, voltando) {
  const primeiro = controles[0], ultimo = controles.at(-1);
  return voltando && atual === primeiro ? ultimo : !voltando && atual === ultimo ? primeiro : null;
}

export function instalarFocoMochila(modal) {
  if (!modal?.ownerDocument?.defaultView?.MutationObserver) return () => () => {};
  const doc = modal.ownerDocument;
  let devolverFoco = null;
  modal.addEventListener('keydown', evento => {
    if (evento.key !== 'Tab' || evento.defaultPrevented || evento.altKey || evento.ctrlKey || evento.metaKey) return;
    const controles = [...modal.querySelectorAll(SELETOR_CONTROLES)]
      .filter(el => el.tabIndex >= 0 && !el.matches(':disabled') && visivel(el));
    const destino = destinoTabMochila(controles, doc.activeElement, evento.shiftKey);
    if (destino) {
      evento.preventDefault();
      destino.focus();
    }
  });
  new doc.defaultView.MutationObserver(() => {
    if (modal.classList.contains('aberto') || !devolverFoco) return;
    const alvo = devolverFoco();
    devolverFoco = null;
    if (visivel(alvo)) alvo.focus({ preventScroll:true });
    else doc.querySelector('#modal-exp.aberto .ref-dock[data-desc-ir="mochila"]')?.focus({ preventScroll:true });
  }).observe(modal, { attributes:true, attributeFilter:['class'] });

  return (resolverOrigem) => {
    if (modal.classList.contains('aberto')) return () => {};
    const origem = doc.activeElement;
    devolverFoco = typeof resolverOrigem === 'function' ? resolverOrigem : () => origem;
    return () => {
      const entrada = modal.querySelector('[data-mochila-cat][aria-selected="true"]')
        || modal.querySelector('[data-fechar="modal-mochila"]');
      entrada?.focus({ preventScroll:true });
    };
  };
}
