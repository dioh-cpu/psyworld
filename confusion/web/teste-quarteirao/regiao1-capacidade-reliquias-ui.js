import { comprarEspacoBolsaReliquias, estadoExpansaoBolsaReliquias } from './regiao1-reliquias-regras.js';

const fmt = new Intl.NumberFormat('pt-BR');

export function abrirExpansaoBolsaReliquias({ save, salvar, render, mostrarToast, abrirBolsa, abrirFusao }) {
  if (document.querySelector('dialog[data-rel-vagas][open]')) return;
  const e = estadoExpansaoBolsaReliquias(save);
  const dlg = document.createElement('dialog');
  dlg.dataset.relVagas = '';
  dlg.setAttribute('aria-labelledby', 'rel-vagas-titulo');
  dlg.innerHTML = `
    <style>
      [data-rel-vagas]{box-sizing:border-box;width:min(470px,calc(100vw - 24px));max-height:90dvh;overflow:auto;padding:14px;background:#22172e;color:#fff1db;border:1px solid #ddad69;border-radius:12px}
      [data-rel-vagas]::backdrop{background:#090710bc}
      [data-rel-vagas] h3,[data-rel-vagas] p{margin:0 0 8px}
      [data-rel-vagas] .rel-vagas-acoes{display:flex;flex-wrap:wrap;gap:6px}
      [data-rel-vagas] button{min-height:44px}
    </style>
    <h3 id="rel-vagas-titulo">${e.lotada ? 'Bolsa de Relíquias cheia' : 'Ampliar Bolsa de Relíquias'}</h3>
    <p>${e.usadas}/${e.capacidade} vagas ocupadas.</p>
    ${e.lotada ? '<p>Desmonte ou funda relíquias, ou amplie a bolsa, antes de entrar.</p>' : ''}
    <p>${e.podeExpandir ? `+5 vagas por <b>${fmt.format(e.custo)} de ouro</b>. O preço sobe 20% a cada expansão.` : 'Você alcançou o limite de expansão da bolsa.'}</p>
    <p role="status">${e.podeExpandir && !e.temOuro ? `Saldo insuficiente: ${fmt.format(e.ouro)} de ouro.` : ''}</p>
    <div class="rel-vagas-acoes">
      ${abrirBolsa ? '<button type="button" class="btn-sec" data-rel-vagas-bolsa>Abrir bolsa</button>' : ''}
      ${abrirFusao ? '<button type="button" class="btn-sec" data-rel-vagas-fusao>Fusão</button>' : ''}
      ${e.podeExpandir ? `<button type="button" class="btn-pri" data-rel-vagas-comprar ${e.temOuro ? '' : 'disabled'}>Comprar +5 vagas</button>` : ''}
      <button type="button" class="btn-sec" data-rel-vagas-voltar autofocus>Voltar</button>
    </div>`;
  dlg.addEventListener('keydown', e => { if (e.key === 'Escape') e.stopPropagation(); });
  dlg.addEventListener('close', () => dlg.remove(), { once: true });
  dlg.querySelector('[data-rel-vagas-voltar]').onclick = () => dlg.close();
  if (abrirBolsa) dlg.querySelector('[data-rel-vagas-bolsa]').onclick = () => { dlg.close(); abrirBolsa(); };
  if (abrirFusao) dlg.querySelector('[data-rel-vagas-fusao]').onclick = () => { dlg.close(); abrirFusao(); };
  const comprar = dlg.querySelector('[data-rel-vagas-comprar]');
  if (comprar) comprar.onclick = () => {
    if ((globalThis.regiao1?.save?.() || save) !== save) { dlg.close(); return; }
    const atual = estadoExpansaoBolsaReliquias(save);
    if (atual.custo !== e.custo) { dlg.querySelector('[role=status]').textContent = 'O preço mudou. Feche e abra novamente para conferir.'; return; }
    const r = comprarEspacoBolsaReliquias(save);
    if (!r.ok) { dlg.querySelector('[role=status]').textContent = r.motivo; return; }
    comprar.disabled = true;
    dlg.close();
    salvar?.();
    render?.();
    mostrarToast?.(`Bolsa ampliada: ${r.capacidade} vagas.`);
  };
  document.body.append(dlg);
  dlg.showModal();
}
