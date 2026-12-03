import { CONJUNTOS_RELIQUIAS, PARTES_RELIQUIA } from './regiao1-reliquias-regras.js';
import { candidatasFusaoReliquias, fundirReliquias, RECEITAS_FUSAO_RELIQUIAS } from './regiao1-fusao-reliquias.js';
import { NOME_ELEMENTO } from '../core.js';

const nomes = { comum: 'Comum', incomum: 'Incomum', rara: 'Rara', epica: 'Épica', lendaria: 'Lendária', mitica: 'Mítica' };
const esc = t => String(t ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const descrever = it => [PARTES_RELIQUIA[it.parte]?.nome || it.parte, NOME_ELEMENTO[it.elemento] || it.elemento, CONJUNTOS_RELIQUIAS[it.conjunto]?.nome || it.conjunto].join(' · ');

export function abrirFusaoReliquias({ save, salvar, render, getSave = () => save }) {
  if (document.querySelector('#rel-fusao-dialog')) return;
  const dlg = document.createElement('dialog');
  dlg.id = 'rel-fusao-dialog';
  dlg.setAttribute('aria-labelledby', 'rel-fusao-titulo');
  dlg.innerHTML = `<style>
    #rel-fusao-dialog{width:min(580px,calc(100vw - 32px));max-height:calc(100dvh - 22px);box-sizing:border-box;border:1px solid #94a3b8;border-radius:12px;background:#101a2d;color:#f0f4ff;padding:12px 14px;font:14px/1.4 system-ui;overflow:auto}
    #rel-fusao-dialog::backdrop{background:#020617de}
    #rel-fusao-dialog h2,#rel-fusao-dialog p{margin:0 0 7px}
    #rel-fusao-dialog header,#rel-fusao-dialog footer{display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap}
    #rel-fusao-dialog footer{margin-top:7px}
    #rel-fusao-dialog button,#rel-fusao-dialog select{min-height:44px;max-width:100%;padding:4px 9px;border:1px solid #9caac7;border-radius:7px;background:#27374f;color:#fff;font:inherit}
    #rel-fusao-dialog button:disabled{opacity:.48}
    #rel-fusao-dialog fieldset{min-width:0;margin:0;padding:0 7px;border:1px solid #64748b;max-height:min(38dvh,325px);overflow:auto;overscroll-behavior:contain}
    #rel-fusao-dialog fieldset label{min-height:44px;display:flex;align-items:center;gap:8px;overflow-wrap:anywhere}
    #rel-fusao-dialog :focus-visible{outline:2px solid #fde68a;outline-offset:2px}
    #rel-fusao-dialog [data-rf-confirmacao]{padding:8px;border:1px solid #fca5a5;border-radius:7px}
  </style>
  <header><h2 id="rel-fusao-titulo">Fundir Relíquias</h2><button type="button" data-rf-sair aria-label="Fechar fusão">Fechar</button></header>
  <label>Receita <select data-rf-receita autofocus>${Object.entries(RECEITAS_FUSAO_RELIQUIAS).map(([id, r]) => `<option value="${id}">${nomes[id]} → ${nomes[r.raridade]}</option>`).join('')}</select></label>
  <p>Você recebe uma peça +0 com atributos sorteados. A primeira peça marcada define o tipo, o elemento e o conjunto.</p>
  <fieldset data-rf-lista><legend>Peças disponíveis</legend></fieldset>
  <p data-rf-confirmacao hidden>Esta tentativa tem <strong>50% de chance</strong>. As <strong>10 Lendárias serão consumidas, mesmo se a fusão falhar</strong>.</p>
  <footer><p role="status" data-rf-status></p><button type="button" data-rf-voltar hidden>Rever seleção</button><button type="button" data-rf-fundir disabled>Fundir</button><button type="button" data-rf-confirmar hidden>Confirmar consumo das 10 Lendárias</button></footer>`;
  const seletor = dlg.querySelector('[data-rf-receita]');
  const lista = dlg.querySelector('[data-rf-lista]');
  const status = dlg.querySelector('[data-rf-status]');
  const aviso = dlg.querySelector('[data-rf-confirmacao]');
  const botao = dlg.querySelector('[data-rf-fundir]');
  const voltar = dlg.querySelector('[data-rf-voltar]');
  const fechar = dlg.querySelector('[data-rf-sair]');
  const confirmar = dlg.querySelector('[data-rf-confirmar]');
  let selecao = [];
  let confirmando = false;
  let finalizado = false;
  const avisar = (msg = '') => {
    const receita = RECEITAS_FUSAO_RELIQUIAS[seletor.value];
    const referencia = (getSave()?.idle?.reliquias?.bolsa || []).find(it => it.id === selecao[0]);
    status.textContent = msg || `${selecao.length}/${receita.quantidade} selecionadas${referencia ? ` · Base: ${descrever(referencia)}` : ''}`;
    botao.textContent = receita.chance < 1 ? 'Revisar tentativa (50%)' : `Fundir ${receita.quantidade} peças`;
    botao.hidden = confirmando || finalizado;
    confirmar.hidden = !confirmando || finalizado;
    botao.disabled = finalizado || selecao.length !== receita.quantidade;
    lista.disabled = seletor.disabled = confirmando || finalizado;
    aviso.hidden = voltar.hidden = !confirmando;
    for (const box of lista.querySelectorAll('input')) box.disabled = selecao.length >= receita.quantidade && !box.checked;
  };
  const preencher = (msg) => {
    selecao = [];
    confirmando = false;
    const candidatas = candidatasFusaoReliquias(getSave(), seletor.value);
    lista.innerHTML = '<legend>Peças disponíveis (não equipadas nem trancadas)</legend>' + (candidatas.length
      ? candidatas.map(it => `<label><input type="checkbox" value="${esc(it.id)}"><span>${esc(descrever(it))} · +${esc(it.reforco || 0)} · ${esc(it.id)}</span></label>`).join('')
      : '<p>Nenhuma relíquia elegível desta raridade.</p>');
    lista.scrollTop = 0;
    avisar(msg);
  };
  seletor.addEventListener('change', () => preencher());
  lista.addEventListener('change', e => {
    const t = e.target;
    if (t.type !== 'checkbox' || confirmando || finalizado) return;
    if (t.checked && selecao.length < RECEITAS_FUSAO_RELIQUIAS[seletor.value].quantidade) selecao.push(t.value);
    else selecao = selecao.filter(id => id !== t.value);
    avisar();
  });
  voltar.addEventListener('click', () => { confirmando = false; avisar(); seletor.focus(); });
  const executar = () => {
    if (finalizado || botao.disabled) return;
    if (getSave() !== save) { preencher('A partida mudou. Feche a fusão e abra novamente.'); return; }
    finalizado = true;
    botao.disabled = true;
    const r = fundirReliquias(save, selecao);
    if (!r.ok) { finalizado = false; preencher(r.motivo); return; }
    salvar?.();
    confirmando = false;
    aviso.hidden = voltar.hidden = lista.hidden = seletor.parentElement.hidden = botao.hidden = confirmar.hidden = true;
    status.textContent = r.sucesso
      ? `${nomes[r.reliquia.raridade]} recebida: ${descrever(r.reliquia)} · +0. ${r.consumidas} peças consumidas.`
      : `A fusão falhou. As ${r.consumidas} relíquias Lendárias foram consumidas. Nenhuma relíquia Mítica foi criada.`;
    fechar.focus();
    dlg.addEventListener('close', () => render?.(), { once: true });
  };
  botao.addEventListener('click', () => {
    if (finalizado || confirmando || botao.disabled) return;
    if (RECEITAS_FUSAO_RELIQUIAS[seletor.value].chance === 1) { executar(); return; }
    confirmando = true;
    avisar();
    voltar.focus();
  });
  confirmar.addEventListener('click', (e) => {
    if (!confirmando || e.detail > 1) return;
    executar();
  });
  fechar.addEventListener('click', () => dlg.close());
  dlg.addEventListener('close', () => dlg.remove(), { once: true });
  preencher();
  document.body.append(dlg);
  dlg.showModal();
}
