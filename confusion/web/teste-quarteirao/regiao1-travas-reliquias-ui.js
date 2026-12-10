import { CUSTO_RECALIBRAR_RELIQUIA, RELIQUIAS_CFG, recalibrarReliquia } from './regiao1-reliquias-regras.js';
import { custoTravaSecundario, definirTravaSecundarioReliquia, saldoMoedasTravaReliquia } from './regiao1-travas-reliquias.js';

const esc = t => String(t ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

export function renderTravasSecundariosReliquia(save, item, fmtAttr, dono) {
  const lista = item.secundarios || [];
  if (!lista.length) return '';
  const saldo = saldoMoedasTravaReliquia(save);
  const custo = custoTravaSecundario(item);
  const nivelMin = RELIQUIAS_CFG.nivelRecalibrarMin;
  const podeRecalibrar = !item.trancada && dono?.nivel >= nivelMin && save.recompensas?.gold >= CUSTO_RECALIBRAR_RELIQUIA;
  return `<details data-rel-travas-sec="${esc(item.id)}" style="flex:1 0 100%;color:#fff3e7;font-size:12px">
    <summary>Atributos secundários · ${lista.filter(s => s.trancado === true).length}/${lista.length} protegidos</summary>
    <p style="margin:6px 0">Travar protege contra recalibração. O preço sobe com cada trava ativa nesta peça. Destravar é grátis, sem devolução.</p>
    <p style="margin:6px 0">A recalibração sorteia outro atributo. Escolha um Onírico de nível ${nivelMin} ou maior.</p>
    <p style="margin:6px 0"><strong>Saldo: ${saldo.toLocaleString('pt-BR')} moedas de calabouço</strong></p>
    <ul style="margin:0;padding:0;list-style:none">${lista.map((s, idx) => {
      const alvo = s.trancado !== true;
      const nome = fmtAttr(s.attr, s.valor);
      return `<li style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin:3px 0">
        <span>${esc(nome)}${alvo ? '' : ' · Protegido'}</span>
        <button type="button" class="btn-sec" style="min-height:44px" data-rel-trava-sec="${esc(item.id)}" data-rel-trava-indice="${idx}" data-rel-trava-valor="${alvo ? '1' : '0'}" aria-label="${esc(alvo ? `Travar ${nome} por ${custo} moedas de calabouço` : `Destravar ${nome} gratuitamente`)}" ${alvo && saldo < custo ? 'disabled' : ''}>${alvo ? `Travar · ${custo.toLocaleString('pt-BR')} moedas` : 'Destravar · Grátis'}</button>
        <button type="button" class="btn-sec" style="min-height:44px" data-rel-recalibrar="${esc(item.id)}" data-rel-dono="${esc(dono?.uid)}" data-rel-trava-indice="${idx}" ${alvo && podeRecalibrar ? '' : 'disabled'} aria-label="Recalibrar ${esc(nome)}">Recalibrar · ${CUSTO_RECALIBRAR_RELIQUIA.toLocaleString('pt-BR')} ouro</button></li>`;
    }).join('')}</ul>
  </details>`;
}

export function tocarTravaSecundarioReliquia(d, { save, salvar, render, mostrarToast, focarItem }) {
  const recalibrar = Boolean(d.relRecalibrar);
  const id = d.relRecalibrar || d.relTravaSec;
  if (!id) return false;
  const indice = Number(d.relTravaIndice);
  if (!/^\d+$/.test(d.relTravaIndice || '') || (recalibrar ? !d.relDono : !['0', '1'].includes(d.relTravaValor))) return true;
  const travar = d.relTravaValor === '1';
  const resultado = recalibrar ? recalibrarReliquia(save, id, indice, d.relDono) : definirTravaSecundarioReliquia(save, id, indice, travar);
  if (!resultado.ok) { mostrarToast?.(resultado.motivo); return true; }
  if (recalibrar || resultado.alterou) {
    salvar?.();
    mostrarToast?.(recalibrar ? 'Atributo recalibrado.' : travar ? `Atributo protegido. ${resultado.custo} moedas de calabouço usadas.` : 'Atributo destravado sem custo.');
    render?.(false);
    const detalhes = [...document.querySelectorAll('[data-rel-travas-sec]')].find(el => el.dataset.relTravasSec === id);
    if (detalhes) {
      detalhes.open = true;
      const acao = recalibrar ? 'data-rel-recalibrar' : 'data-rel-trava-sec';
      const botao = detalhes.querySelector(`[${acao}][data-rel-trava-indice="${indice}"]`);
      (botao?.disabled ? detalhes.querySelector('summary') : botao)?.focus({ preventScroll: true });
    } else focarItem?.(id);
  }
  return true;
}
