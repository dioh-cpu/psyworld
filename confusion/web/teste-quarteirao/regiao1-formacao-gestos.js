// Um puxador exclusivo no toque evita competir com a rolagem da coleção.
export function instalarArrasteFormacao(modal, { soltar }) {
  let arraste = null;
  let bloquearClique = false;
  let limparBloqueio;
  const escapeNoArraste = () => Boolean(arraste?.fantasma || arraste?.cancelado);
  const zona = (e) => {
    const ponto = document.elementFromPoint(e.clientX, e.clientY);
    if (!ponto || !modal.contains(ponto)) return null;
    const alvo = ponto.closest('[data-form-vaga], [data-form-colecao]');
    const origem = arraste?.fonte.dataset.formOrigem;
    const destino = alvo?.dataset.formVaga;
    return alvo && (destino !== undefined ? destino !== origem : origem !== undefined) ? alvo : null;
  };
  const limpar = () => {
    arraste?.fantasma?.remove();
    arraste?.alvo?.removeAttribute('data-form-alvo');
    arraste = null;
  };
  modal.addEventListener('pointerdown', (e) => {
    bloquearClique = false;
    if (!e.isPrimary || e.button !== 0) return;
    const fonte = e.target.closest('[data-form-uid], [data-form-origem]');
    if (!fonte || (e.pointerType !== 'mouse' && !e.target.closest('[data-form-puxador]'))) return;
    arraste = { fonte, id: e.pointerId, x: e.clientX, y: e.clientY };
  });
  // Evita o arraste nativo de imagens e seleção de texto sobre as miniaturas.
  modal.addEventListener('dragstart', (e) => {
    if (e.target.closest('.formacao-pane')) e.preventDefault();
  });
  document.addEventListener('pointermove', (e) => {
    if (!arraste || arraste.id !== e.pointerId || arraste.cancelado) return;
    if (!arraste.fonte.isConnected) { limpar(); return; }
    if (!arraste.fantasma) {
      if (Math.hypot(e.clientX - arraste.x, e.clientY - arraste.y) < 8) return;
      try { arraste.fonte.setPointerCapture(e.pointerId); } catch {}
      const fantasma = document.createElement('div');
      fantasma.className = 'formacao-fantasma';
      fantasma.textContent = arraste.fonte.dataset.formNome;
      document.body.append(fantasma);
      arraste.fantasma = fantasma;
    }
    arraste.fantasma.style.transform = `translate(${e.clientX + 12}px,${e.clientY + 9}px)`;
    const alvo = zona(e);
    if (alvo !== arraste.alvo) {
      arraste.alvo?.removeAttribute('data-form-alvo');
      arraste.alvo = alvo;
      alvo?.setAttribute('data-form-alvo', '1');
    }
  });
  document.addEventListener('pointerup', (e) => {
    if (!arraste || arraste.id !== e.pointerId) return;
    const { fonte, fantasma, cancelado } = arraste;
    const alvo = !cancelado && fantasma && zona(e);
    limpar();
    if (!fantasma && !cancelado) return;
    clearTimeout(limparBloqueio);
    bloquearClique = true;
    limparBloqueio = setTimeout(() => { bloquearClique = false; }, 350);
    if (alvo && fonte.isConnected) soltar({ fonte, alvo });
  });
  document.addEventListener('pointercancel', (e) => {
    if (arraste?.id === e.pointerId) limpar();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape' || !escapeNoArraste()) return;
    e.preventDefault();
    e.stopPropagation();
    arraste.fantasma?.remove();
    arraste.alvo?.removeAttribute('data-form-alvo');
    arraste.fantasma = null;
    arraste.alvo = null;
    arraste.cancelado = true;
  });
  modal.addEventListener('click', (e) => {
    if (!bloquearClique || !e.detail) return;
    bloquearClique = false;
    e.preventDefault();
    e.stopImmediatePropagation();
  }, true);
  return escapeNoArraste;
}
