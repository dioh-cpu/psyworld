// Menus em celular deitado (paisagem baixa): uma coisa por vez.
// Equipe: palco do Onírico à esquerda e um painel com abas à direita
// (Atributos ou lista de Oníricos), em vez de três colunas espremidas.
// Formação: filtros da coleção recolhidos atrás de um botão.
// Só mexe em apresentação; nenhuma regra de jogo passa por aqui.

const PAISAGEM_BAIXA = '(orientation: landscape) and (max-height: 500px)';
const compacto = matchMedia(PAISAGEM_BAIXA);

const CSS = `
  .cel-eq-abas, .cel-form-filtros { display:none; }
  /* O atalho de tela cheia fica no Refúgio; nos menus ele cobria botões. */
  body:has(#modal-exp.aberto .exp-card:not(.modo-refugio)) :is(#btn-tela-cheia-global, #estado-tela-cheia) { display:none !important; }
  @media ${PAISAGEM_BAIXA} {
    /* Equipe: palco + painel único com abas. */
    html body #modal-exp[data-tela="equipe"] .eq-sheet.eq-palco-leitura.cel-dividido {
      grid-template-columns:minmax(0,1fr) clamp(230px,43vw,380px);
      grid-template-rows:auto minmax(0,1fr);
      grid-template-areas:"palco abas" "palco painel";
      gap:4px 8px;
      padding:0 calc(6px + env(safe-area-inset-right,0px)) calc(4px + env(safe-area-inset-bottom,0px)) calc(6px + env(safe-area-inset-left,0px));
    }
    html body #modal-exp .eq-sheet.cel-dividido > .eq-sheet-stage { grid-area:palco; }
    html body #modal-exp .eq-sheet.cel-dividido > :is(.eq-sheet-left,.eq-sheet-roster) { grid-area:painel; min-height:0; }
    html body #modal-exp .eq-sheet.cel-dividido > .eq-sheet-left { overflow:auto; overscroll-behavior:contain; }
    html body #modal-exp[data-cel-eq="lista"] .eq-sheet.cel-dividido > .eq-sheet-left,
    html body #modal-exp:not([data-cel-eq="lista"]) .eq-sheet.cel-dividido > .eq-sheet-roster { display:none; }
    html body #modal-exp .eq-sheet.cel-dividido > .cel-eq-abas {
      grid-area:abas; display:grid; grid-template-columns:1fr 1fr; gap:4px; min-width:0;
    }
    html body #modal-exp .cel-eq-abas > button {
      min-height:32px; padding:2px 6px; border:1px solid #b8956380; border-radius:8px;
      background:#0c101bd9; color:#e7d4c0; font:600 13px/1 Georgia,serif; cursor:pointer;
      white-space:nowrap; overflow:hidden; text-overflow:ellipsis; touch-action:manipulation;
    }
    html body #modal-exp .cel-eq-abas > button[aria-selected="true"] {
      background:linear-gradient(180deg,#2a2234,#141826); border-color:#e8c082; color:#ffe5a9;
      box-shadow:inset 0 -2px #dabe84;
    }
    html body #modal-exp .cel-eq-abas > button:focus-visible { outline:2px solid #8bd7ff; outline-offset:-2px; }
    /* Com o palco mais largo, a arte não precisa ser ampliada além da área. */
    html body #modal-exp[data-tela="equipe"] .cel-dividido .eq-sheet-art img:not([data-idle-sementil]) { transform:scale(1.12); }
    html body #modal-exp .eq-sheet.cel-dividido .eq-sheet-stage .eq-gear { width:min(100%,52px); }
    /* Textos do painel legíveis: o painel agora tem a largura de duas colunas. */
    html body #modal-exp .eq-sheet.cel-dividido .eq-sheet-stat { font-size:12px; padding:2px 1px; }
    html body #modal-exp .eq-sheet.cel-dividido .eq-sheet-left h3 { font-size:21px; }
    html body #modal-exp .eq-sheet.cel-dividido .eq-roster-top h4 { font-size:14px; margin-bottom:4px; }
    html body #modal-exp .eq-sheet.cel-dividido .eq-sheet-roster-list {
      display:grid; grid-template-columns:repeat(auto-fill,minmax(150px,1fr)); align-content:start; gap:4px;
    }
    html body #modal-exp .eq-sheet.cel-dividido .eq-roster-info > b { font-size:13px; }

    /* Formação: filtros recolhidos; a lista ganha a altura toda. */
    html body #modal-exp[data-tela="formacao"] .formacao-colecao-busca:has(.cel-form-filtros) { grid-template-columns:minmax(0,1fr) auto auto; }
    html body #modal-exp[data-tela="formacao"] .cel-form-filtros { display:inline-block; }
    html body #modal-exp[data-tela="formacao"]:not([data-cel-form-filtros="1"]) .formacao-colecao-campos { display:none; }


    /* Aviso de rolagem discreto, sem cobrir a última linha. */
    [data-cw-scroll-hint][data-cw-scroll-down="true"]::after {
      content:"⌄"; justify-content:flex-end; height:16px; margin-top:-16px; padding-right:6px;
      background:none; font-size:15px;
    }
  }
`;

function instalarEstilo() {
  if (document.getElementById('cel-menus-estilo')) return;
  const estilo = document.createElement('style');
  estilo.id = 'cel-menus-estilo';
  estilo.textContent = CSS;
  // Seletores com "html body" vencem as regras de tema da Equipe,
  // que são injetadas depois deste estilo.
  document.head.append(estilo);
}

function modal() { return document.getElementById('modal-exp'); }

function marcarAbas(m) {
  const lista = m.dataset.celEq === 'lista';
  for (const b of m.querySelectorAll('[data-cel-eq-aba]')) {
    b.setAttribute('aria-selected', String((b.dataset.celEqAba === 'lista') === lista));
    b.tabIndex = (b.dataset.celEqAba === 'lista') === lista ? 0 : -1;
  }
}

function prepararEquipe(m) {
  const folha = m.querySelector('.eq-sheet.eq-palco-leitura');
  if (!folha) return;
  folha.classList.add('cel-dividido');
  const painelFicha = folha.querySelector(':scope > .eq-sheet-left');
  const painelLista = folha.querySelector(':scope > .eq-sheet-roster');
  if (painelFicha && !painelFicha.id) painelFicha.id = 'cel-eq-painel-ficha';
  if (painelLista && !painelLista.id) painelLista.id = 'cel-eq-painel-lista';
  if (!folha.querySelector(':scope > .cel-eq-abas')) {
    const total = painelLista?.querySelector('.eq-roster-top h4')?.textContent.replace(/^\s*Oníricos\s*·\s*/, '') || '';
    folha.insertAdjacentHTML('afterbegin', `<div class="cel-eq-abas" role="tablist" aria-label="Painel do Onírico">
      <button type="button" role="tab" data-cel-eq-aba="ficha" aria-controls="${painelFicha?.id || ''}">Atributos</button>
      <button type="button" role="tab" data-cel-eq-aba="lista" aria-controls="${painelLista?.id || ''}">Oníricos${total ? ` · ${total}` : ''}</button>
    </div>`);
  }
  // Um passo do tutorial que aponta para um painel escondido abre esse painel.
  if (compacto.matches) {
    const alvo = folha.querySelector('[data-cw-tut-alvo]');
    if (alvo && painelLista?.contains(alvo)) m.dataset.celEq = 'lista';
    else if (alvo && painelFicha?.contains(alvo)) m.dataset.celEq = 'ficha';
  }
  marcarAbas(m);
}

function contarFiltrosFormacao(m) {
  return [...m.querySelectorAll('.formacao-colecao-campos select')].filter((s) => s.value !== '').length;
}

function atualizarBotaoFiltros(m) {
  const botao = m.querySelector('.cel-form-filtros');
  if (!botao) return;
  const n = contarFiltrosFormacao(m);
  const aberto = m.dataset.celFormFiltros === '1';
  const texto = n ? `Filtros (${n})` : 'Filtros';
  // Só escreve se mudou: trocar o texto gera mutação e o observador chamaria de novo.
  if (botao.textContent !== texto) botao.textContent = texto;
  if (botao.getAttribute('aria-expanded') !== String(aberto)) botao.setAttribute('aria-expanded', String(aberto));
}

function prepararFormacao(m) {
  const busca = m.querySelector('.formacao-colecao-busca');
  const campos = m.querySelector('.formacao-colecao-campos');
  if (!busca || !campos) return;
  if (!campos.id) campos.id = 'cel-form-campos';
  if (!busca.querySelector('.cel-form-filtros')) {
    busca.insertAdjacentHTML('beforeend', `<button type="button" class="btn-sec cel-form-filtros" aria-controls="${campos.id}" aria-expanded="false">Filtros</button>`);
  }
  atualizarBotaoFiltros(m);
}

function preparar() {
  const m = modal();
  if (!m) return;
  if (m.dataset.tela === 'equipe') prepararEquipe(m);
  else if (m.dataset.tela === 'formacao') prepararFormacao(m);
}

let agendado = false;
function agendar() {
  if (agendado) return;
  agendado = true;
  queueMicrotask(() => { agendado = false; preparar(); });
}

function ligar() {
  instalarEstilo();
  const m = modal();
  if (!m) { requestAnimationFrame(ligar); return; }
  new MutationObserver(agendar).observe(m, { childList: true, subtree: true, attributes: true, attributeFilter: ['data-tela'] });
  m.addEventListener('click', (ev) => {
    const aba = ev.target.closest?.('[data-cel-eq-aba]');
    if (aba) {
      m.dataset.celEq = aba.dataset.celEqAba;
      marcarAbas(m);
      return;
    }
    if (ev.target.closest?.('.cel-form-filtros')) {
      m.dataset.celFormFiltros = m.dataset.celFormFiltros === '1' ? '0' : '1';
      atualizarBotaoFiltros(m);
    }
  });
  m.addEventListener('keydown', (ev) => {
    const aba = ev.target.closest?.('[data-cel-eq-aba]');
    if (!aba || !['ArrowLeft', 'ArrowRight'].includes(ev.key)) return;
    const outra = aba.parentElement.querySelector(`[data-cel-eq-aba]:not([data-cel-eq-aba="${aba.dataset.celEqAba}"])`);
    if (!outra) return;
    ev.preventDefault();
    m.dataset.celEq = outra.dataset.celEqAba;
    marcarAbas(m);
    outra.focus();
  });
  m.addEventListener('change', (ev) => {
    if (ev.target.closest?.('.formacao-colecao-campos')) atualizarBotaoFiltros(m);
  });
  preparar();
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', ligar, { once: true });
else ligar();
