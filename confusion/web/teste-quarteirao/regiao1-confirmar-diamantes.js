/** Confirma gastos de moeda virtual sem aplicar efeitos antes da aceitação. */
const moeda = new Intl.NumberFormat('pt-BR');
let ativo = null;

function elemento(doc, tag, texto, estilo) {
  const el = doc.createElement(tag);
  if (texto != null) el.textContent = texto;
  if (estilo) el.style.cssText = estilo;
  return el;
}

export function confirmarGastoDiamantes({ titulo, descricao, custo, saldo, aoConfirmar, botaoOrigem, validar } = {}) {
  const doc = globalThis.document;
  if (!doc?.body || ativo || !Number.isSafeInteger(custo) || custo <= 0 || typeof aoConfirmar !== 'function') return false;
  const d = elemento(doc, 'dialog', null, 'box-sizing:border-box;width:min(30rem,calc(100% - 1.5rem));max-height:calc(100dvh - 1.5rem);overflow:auto;color:#fff3df;background:#1a1830;border:1px solid #bfa0f6;border-radius:16px;box-shadow:0 12px 42px #070514be;padding:clamp(.8rem,3vw,1.25rem);overflow-wrap:anywhere');
  if (typeof d.showModal !== 'function') return false;
  d.dataset.confirmarDiamantes = '1';
  d.setAttribute('aria-labelledby','cw-diamantes-titulo');
  d.setAttribute('aria-describedby','cw-diamantes-preco');
  const amounts = Number.isSafeInteger(saldo) && saldo >= 0 ? saldo : null;
  const h = elemento(doc, 'h2', titulo || 'Confirmar gasto de diamantes', 'margin:0 0 .45em;font-size:clamp(1.05rem,3vw,1.32rem)');
  h.id='cw-diamantes-titulo';
  const p = elemento(doc, 'p', `Custo: ${moeda.format(custo)} diamantes do jogo.`, 'margin:.65em 0 .3em;font-weight:750;color:#e1ccff');
  p.id='cw-diamantes-preco';
  const status = elemento(doc, 'p', '', 'margin:.4em 0;color:#ffd5a2');
  status.setAttribute('role','status'); status.hidden=true;
  const footer = elemento(doc, 'div', null, 'display:flex;flex-wrap:wrap;justify-content:flex-end;gap:.6em;margin-top:.85em');
  const estiloBotao='box-sizing:border-box;border-radius:8px;padding:6px 12px;min-height:44px;border:1px solid #ad93cf;color:#fff8ea;background:#302847;font:inherit;cursor:pointer';
  const cancelar = elemento(doc,'button','Cancelar',estiloBotao);
  const confirmar = elemento(doc,'button',`Gastar ${moeda.format(custo)} diamantes`,estiloBotao+';background:#503478;font-weight:750');
  confirmar.type=cancelar.type='button'; confirmar.dataset.confirmarGastoDiamantes='1';
  cancelar.dataset.cancelarGastoDiamantes='1'; cancelar.autofocus=true; confirmar.disabled=true;
  footer.append(cancelar,confirmar);
  d.append(h);
  if (descricao) d.append(elemento(doc,'p',descricao,'margin:.5em 0'));
  d.append(p);
  if (amounts != null) d.append(elemento(doc,'small', `Saldo: ${moeda.format(amounts)}` + (amounts >= custo ? ` · Após a compra: ${moeda.format(amounts-custo)}` : ' · Saldo insuficiente.'),'color:#dbd0ef'));
  d.append(status,footer);

  const origem=botaoOrigem ?? doc.activeElement;
  let encerrou=false, timer;
  function fechar(reporFoco) {
    if (encerrou) return;
    encerrou=true;
    clearTimeout(timer);
    if (d.open) d.close();
    d.remove();
    if (ativo === d) ativo=null;
    if (reporFoco && origem?.isConnected && doc.activeElement !== origem) origem.focus({preventScroll:true});
  }
  cancelar.addEventListener('click',()=>fechar(true));
  d.addEventListener('cancel',e=>{ e.preventDefault(); e.stopPropagation(); fechar(true); });
  d.addEventListener('close',()=>fechar(true),{once:true});
  d.addEventListener('keydown',e=>{ if(e.key==='Escape') e.stopPropagation(); });
  d.addEventListener('click',e=>{
    if(e.target!==d || e.detail===0) return;
    const b=d.getBoundingClientRect();
    if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom) fechar(true);
  });
  confirmar.addEventListener('click',e=>{
    if(encerrou || confirmar.disabled || e.detail>1) return;
    confirmar.disabled=true; // mesmo o callback abrindo uma tela, este diálogo só cobra uma vez
    try {
      if(validar && validar() !== true) {
        status.textContent='O preço, o saldo ou a compra mudou. Cancele e tente novamente.';
        status.hidden=false; cancelar.focus(); return;
      }
    } catch {
      status.textContent='Não deu para confirmar esta compra. Nenhum diamante foi gasto.';
      status.hidden=false; cancelar.focus(); return;
    }
    fechar(true);
    aoConfirmar();
  });

  ativo=d;
  doc.body.append(d);
  try { d.showModal(); } catch { fechar(false); return false; }
  cancelar.focus({preventScroll:true});
  if(amounts == null || amounts >= custo) timer=setTimeout(()=>{ if(!encerrou) confirmar.disabled=false; },350);
  return true;
}
