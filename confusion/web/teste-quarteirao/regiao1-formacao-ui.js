// A formação muda só as quatro vagas de combate, nunca a coleção.
export const CSS_FORMACAO = `
  #modal-exp .formacao-pane { color:#eff6ff; display:grid; grid-template-columns:minmax(200px,1fr) minmax(200px,1.2fr); gap:8px; height:100%; min-height:0; padding:4px; }
  #modal-exp .formacao-pane section { display:flex; flex-direction:column; min-width:0; min-height:0; padding:7px; border-radius:12px; border:1px solid #6c8ea7; background:#101c30f5; }
  #modal-exp .formacao-pane h3 { font-size:15px; margin:0; color:#b8deff; }
  #modal-exp .formacao-pane p { font-size:10px; margin:3px 0 5px; color:#d0e3f7; }
  #modal-exp .formacao-slots { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:4px; }
  #modal-exp .formacao-pane button { min-height:40px; }
  #modal-exp .formacao-slots button, #modal-exp .formacao-lista button { display:flex; align-items:center; gap:6px; text-align:left; border-color:#456688; background:#162940; color:#eff6ff; padding:3px 6px; }
  #modal-exp .formacao-slots button[aria-pressed="true"] { border:2px solid #8adaff; background:#235372; }
  #modal-exp .formacao-pane button:focus-visible, #modal-exp .formacao-pane input:focus-visible { outline:2px solid #c1e6ff; outline-offset:1px; }
  #modal-exp .formacao-pane button img { object-fit:contain; width:28px; height:30px; flex:none; }
  #modal-exp .formacao-pane button small { display:block; color:#b5d3eb; font-size:9px; }
  #modal-exp .formacao-pane button b { display:block; font-size:11px; overflow-wrap:anywhere; }
  #modal-exp .formacao-remover { align-self:flex-start; margin-top:5px; }
  #modal-exp .formacao-pane label { display:block; font-size:10px; margin:4px 0; }
  #modal-exp .formacao-pane input { box-sizing:border-box; display:block; width:100%; min-height:32px; background:#0e182a; border:1px solid #587798; border-radius:6px; color:#eff6ff; padding:3px 6px; }
  #modal-exp .formacao-lista { display:grid; align-content:start; gap:4px; min-height:0; overflow:auto; overscroll-behavior:contain; padding-right:4px; }
  @media (max-width:475px) {
    #modal-exp .formacao-pane { grid-template-columns:minmax(0,1fr); height:auto; }
    #modal-exp .formacao-lista { max-height:45dvh; }
  }
`;

export function renderFormacao({ equipe, formacao, vaga, arteDe, esc }) {
  const ocupadas = formacao.filter(Boolean).length;
  const porUid = new Map(equipe.map((m) => [m.uid, m]));
  const slots = formacao.map((uid, i) => {
    const m = porUid.get(uid);
    return `<button type="button" class="btn-sec" data-form-vaga="${i}" aria-pressed="${i === vaga}">${m ? `<img src="${esc(arteDe(m))}" alt="">` : ''}
      <span><small>Posição ${i + 1}</small><b>${m ? esc(m.especie) : 'Vazia'}</b></span></button>`;
  }).join('');
  const lista = [...equipe].sort((a, b) => a.especie.localeCompare(b.especie, 'pt-BR')).map((m) => {
    const atual = formacao.indexOf(m.uid);
    return `<button type="button" class="btn-sec" data-form-uid="${esc(m.uid)}" data-form-nome="${esc(m.especie)}">
      <img src="${esc(arteDe(m))}" alt="" loading="lazy"><span><b>${esc(m.especie)}</b><small>Nv. ${esc(m.nivel || 1)} · ${atual < 0 ? 'Coleção' : `Posição ${atual + 1}`}</small></span></button>`;
  }).join('');
  return `<div class="formacao-pane">
    <section aria-label="Vagas de combate"><h3>Vagas · ${ocupadas}/${formacao.length}</h3>
      <p>1. Escolha uma vaga.</p><div class="formacao-slots">${slots}</div>
      <button type="button" class="btn-sec formacao-remover" data-form-remover="1" ${!formacao[vaga] || ocupadas <= 1 ? 'disabled' : ''}>Retirar da posição ${vaga + 1}</button>
      <p>${ocupadas <= 1 ? 'Mantenha um Onírico ativo. Você pode substituí-lo direto.' : 'Retirar da vaga mantém o Onírico na coleção.'}</p>
    </section>
    <section aria-label="Oníricos para escalar"><h3>Coleção</h3>
      <p>2. Escolha quem vai para a posição ${vaga + 1}.</p>
      <label>Buscar na coleção<input type="search" data-form-busca placeholder="Nome do Onírico" autocomplete="off"></label>
      <div class="formacao-lista">${lista}<p data-form-vazio ${lista ? 'hidden' : ''}>Nenhum Onírico encontrado.</p></div>
    </section>
  </div>`;
}
