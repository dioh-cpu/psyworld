import { CATALOGO_BANNERS, comprarPacoteBanner, saldoTicketsBanner } from './regiao1-exp-regras.js';
import { halloweenCapitulo8Concluido, ticketsCompradosHojeHW, LIMITE_TICKETS_SAZONAIS_DIA } from './regiao1-halloween-regras.js';

const fmt = new Intl.NumberFormat('pt-BR');

// Rótulo puro e testável das chances do banner no modal de compra de tickets.
// Ex.: Semanal "200 💎 · 4% T5 · 1% T6"; Permanente "100 💎 · 5% T5".
export function rotuloChancesBanner(cfg) {
  const base = `${fmt.format(cfg.custoUnitario)} 💎 · ${cfg.chanceT5Pct}% T5`;
  return (Number(cfg.chanceT6Pct) || 0) > 0 ? `${base} · ${cfg.chanceT6Pct}% T6` : base;
}
const TEMATICO = 'tematico';
export const TIPOS_POR_ENTRADA = Object.freeze({
  permanente: ['permanente'],
  semanal: ['semanal', 'tematico'],
  tematico: ['semanal', 'tematico'],
});

// The same purchase treatment on Permanent, Weekly and Seasonal entry buttons.
if (typeof document !== 'undefined') {
  const estilo = document.createElement('style');
  estilo.textContent = `
    button:is([data-inv-comprar-ticket],[data-hw-comprar-ticket]).btn-sec {
      min-height:36px; padding:5px 10px; border:1px solid #d9b483; border-radius:8px;
      background:linear-gradient(160deg,#553860,#2d2147) !important; color:#fff1ce !important;
      box-shadow:inset 0 1px #ffffff38,0 2px 7px #12091e99; text-shadow:0 1px 2px #170d20;
    }
    button:is([data-inv-comprar-ticket],[data-hw-comprar-ticket]).btn-sec::before {
      content:'◆'; margin-inline-end:.45em; color:#ffd078; font-size:.85em;
    }
    button:is([data-inv-comprar-ticket],[data-hw-comprar-ticket]).btn-sec:focus-visible {
      outline:2px solid #ffe5a7; outline-offset:2px;
    }
  `;
  document.head.append(estilo);
}

// Escape pertence ao diálogo de compra, inclusive se o navegador tirou o foco
// do botão de confirmação enquanto o saldo era atualizado.
export function instalarEscapeCompraTickets(dlg, documento = document) {
  const vinculo = new AbortController();
  documento.addEventListener('keydown', (event) => {
    if (!dlg.open || event.key !== 'Escape') return;
    event.preventDefault();
    event.stopPropagation();
    dlg.close();
  }, { capture: true, signal: vinculo.signal });
  dlg.addEventListener('close', () => vinculo.abort(), { once: true });
}

// Só desfaz as folhas financeiras da compra síncrona. Não substitui save,
// carteira, progresso, nem normalizações já feitas pelos provedores.
function desfazerFinanceiroCompra(save, banner) {
  const caminhos = [['recompensas', 'diamantes'], ...(
    banner === TEMATICO ? [
      ['idle', 'hw', 'tickets'], ['idle', 'hw', 'comprasTicketsDia'], ['idle', 'exp', 'ticketsEvento'],
    ] : banner === 'semanal' ? [
      ['idle', 'exp', 'ticketsSemanais'], ['idle', 'exp', 'ticketsPorBanner', 'semanal'],
    ] : [['idle', 'exp', 'tickets']]
  )];
  const folhas = caminhos.map((caminho) => {
    const chave = caminho.at(-1), pai = caminho.slice(0, -1);
    const buscar = () => pai.reduce((o, k) => o?.[k], save);
    const o = buscar();
    return { chave, buscar, existe: o != null && Object.hasOwn(o, chave), valor: o?.[chave] };
  });
  return () => {
    for (const {chave, buscar, existe, valor} of folhas) {
      const o = buscar();
      if (!o || typeof o !== 'object') continue;
      if (existe) o[chave] = valor; else delete o[chave];
    }
  };
}

export function abrirCompraTicketsBanner({ save, saldoAtual, salvar, render, atualizarHud, tipo = 'permanente' }) {
  if (document.querySelector('#comprar-tickets-banner[open]')) return;
  const entrada = Object.hasOwn(TIPOS_POR_ENTRADA, tipo) ? tipo : 'permanente';
  const permitidos = TIPOS_POR_ENTRADA[entrada];
  const seletorOrigem = entrada === 'tematico' ? '[data-hw-comprar-ticket]'
    : entrada === 'semanal' ? '[data-inv-comprar-ticket="semanal"]' : '[data-inv-comprar-ticket="1"]';
  const origem = document.activeElement?.matches(seletorOrigem) ? document.activeElement : null;
  const dlg = document.createElement('dialog');
  dlg.id = 'comprar-tickets-banner';
  dlg.setAttribute('aria-labelledby', 'compra-ticket-titulo');
  dlg.setAttribute('aria-describedby', 'compra-ticket-resumo');
  dlg.innerHTML = `<style>
    #comprar-tickets-banner {
      box-sizing:border-box; width:min(92vw,460px); max-width:calc(100vw - 18px);
      max-height:calc(100dvh - 18px); padding:clamp(10px,2.4vw,17px);
      color:#fff2de; background:linear-gradient(145deg,#2a1b3b 0%,#171225 72%,#21152e 100%);
      border:1px solid #d3aa79; border-radius:16px; box-shadow:0 18px 58px #05030db8, inset 0 1px #ffffff20;
      overflow:auto; scrollbar-width:thin;
    }
    #comprar-tickets-banner::backdrop { background:#080610d9; backdrop-filter:blur(3px); }
    #comprar-tickets-banner * { box-sizing:border-box; }
    #comprar-tickets-banner [hidden] { display:none !important; }
    #comprar-tickets-banner header { display:flex; align-items:center; justify-content:space-between; gap:8px; padding-bottom:8px; border-bottom:1px solid #d3aa794b; }
    #comprar-tickets-banner h3 { margin:0; font:700 clamp(18px,4vw,22px)/1.15 Georgia,serif; color:#ffe8bd; }
    #comprar-tickets-banner [data-ct-fechar] { min-height:38px; padding:5px 11px; }
    #comprar-tickets-banner .ct-intro { margin:7px 0 8px; color:#d8ccdf; font:12px/1.3 system-ui,sans-serif; }
    #comprar-tickets-banner .ct-banners { display:grid; grid-template-columns:repeat(var(--ct-opcoes),minmax(0,1fr)); gap:7px; }
    #comprar-tickets-banner .ct-banner {
      display:grid; grid-template-columns:30px minmax(0,1fr); align-items:center; gap:7px;
      min-width:0; min-height:55px; padding:6px 8px; text-align:left; color:#fff2de;
      background:#170f24cc; border:1px solid #88694e; border-radius:10px; cursor:pointer;
    }
    #comprar-tickets-banner .ct-banner[aria-pressed="true"] {
      border-color:#ffd17a; background:linear-gradient(140deg,#61452a80,#31233e);
      box-shadow:inset 0 0 0 1px #ffe1a140,0 0 14px #f6bd5440;
    }
    #comprar-tickets-banner .ct-banner:focus-visible,
    #comprar-tickets-banner button:focus-visible,
    #comprar-tickets-banner select:focus-visible { outline:2px solid #ffe5a7; outline-offset:2px; }
    #comprar-tickets-banner .ct-gem {
      display:grid; place-items:center; width:29px; height:29px; border:1px solid #dbb86eaa;
      border-radius:9px; color:#ffe18f; background:radial-gradient(circle at 35% 25%,#fff4c6,#b98138 48%,#33213d 80%);
      font-size:16px; text-shadow:0 1px 4px #34203c;
    }
    #comprar-tickets-banner .ct-banner[data-ct-id="tematico"] .ct-gem { color:#e4c9ff; background:radial-gradient(circle at 35% 25%,#fff4ff,#9b70c2 48%,#33213d 80%); }
    #comprar-tickets-banner .ct-banner b { display:block; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; font:700 13px/1.2 system-ui,sans-serif; }
    #comprar-tickets-banner .ct-banner small { display:block; margin-top:2px; color:#d5c6d9; font:11px/1.2 system-ui,sans-serif; }
    #comprar-tickets-banner .ct-line { display:flex; align-items:center; justify-content:space-between; gap:8px; margin-top:8px; }
    #comprar-tickets-banner label { display:flex; align-items:center; gap:7px; font:600 12px system-ui,sans-serif; color:#e6d8e9; }
    #comprar-tickets-banner select { min-height:38px; max-width:92px; padding:5px 9px; color:#fff0d8; background:#2d2140; border:1px solid #ad8964; border-radius:8px; font:700 14px system-ui,sans-serif; }
    #comprar-tickets-banner .ct-price { color:#ffe5a2; font:700 14px/1.2 system-ui,sans-serif; text-align:right; }
    #comprar-tickets-banner .ct-summary { display:grid; grid-template-columns:1fr auto; gap:3px 9px; align-items:center; margin-top:7px; padding:7px 9px; border-radius:9px; background:#0807148c; }
    #comprar-tickets-banner .ct-summary span { color:#d3c8dc; font:11px/1.25 system-ui,sans-serif; }
    #comprar-tickets-banner .ct-summary b { color:#fff1ce; font:700 13px/1.2 system-ui,sans-serif; text-align:right; }
    #comprar-tickets-banner [data-ct-aviso],#comprar-tickets-banner [data-ct-status] { margin:5px 0 0; min-height:0; color:#ffd882; font:11px/1.3 system-ui,sans-serif; }
    #comprar-tickets-banner [data-ct-status]:empty { display:none; }
    #comprar-tickets-banner footer { display:flex; align-items:center; justify-content:space-between; gap:8px; margin-top:8px; }
    #comprar-tickets-banner .ct-total { font:700 15px/1.2 Georgia,serif; color:#fff0c3; }
    #comprar-tickets-banner [data-ct-confirmar] {
      min-height:44px; padding:7px 13px; white-space:nowrap; border:1px solid #ffd87c;
      border-radius:9px; background:linear-gradient(170deg,#f8ce79,#c68a3d) !important;
      color:#251630 !important; font:800 13px/1.1 system-ui,sans-serif;
      box-shadow:inset 0 1px #ffe6b0,0 3px 10px #10091e90; text-shadow:none;
    }
    #comprar-tickets-banner [data-ct-confirmar]:disabled { opacity:.56; cursor:not-allowed; filter:saturate(.6); }
    @media (max-width:380px) {
      #comprar-tickets-banner .ct-banner { grid-template-columns:24px minmax(0,1fr); gap:4px; padding:5px; min-height:49px; }
      #comprar-tickets-banner .ct-gem { width:23px; height:23px; font-size:13px; }
      #comprar-tickets-banner .ct-banner b { font-size:11px; }
      #comprar-tickets-banner .ct-banner small { font-size:10px; }
      #comprar-tickets-banner .ct-intro { display:none; }
      #comprar-tickets-banner footer { gap:5px; }
      #comprar-tickets-banner [data-ct-confirmar] { padding-inline:8px; font-size:12px; }
    }
    @media (max-height:430px) and (orientation:landscape) {
      #comprar-tickets-banner { padding:9px 12px; }
      #comprar-tickets-banner header { padding-bottom:4px; }
      #comprar-tickets-banner [data-ct-fechar] { min-height:32px; }
      #comprar-tickets-banner .ct-intro {
        position:absolute; width:1px; height:1px; padding:0; margin:-1px;
        overflow:hidden; clip-path:inset(50%); white-space:nowrap;
      }
      #comprar-tickets-banner .ct-banners { margin-top:4px; }
      #comprar-tickets-banner .ct-banner { min-height:46px; padding:4px 6px; }
      #comprar-tickets-banner .ct-gem { width:24px; height:24px; }
      #comprar-tickets-banner .ct-line,#comprar-tickets-banner .ct-summary { margin-top:5px; }
      #comprar-tickets-banner .ct-summary { padding:5px 7px; }
      #comprar-tickets-banner [data-ct-aviso],#comprar-tickets-banner [data-ct-status] { margin-top:2px; }
      #comprar-tickets-banner footer { margin-top:5px; }
    }
  </style>
  <header><h3 id="compra-ticket-titulo">Comprar tickets</h3><button type="button" class="btn-sec" data-ct-fechar aria-label="Cancelar compra de tickets">✕</button></header>
  <p class="ct-intro" id="compra-ticket-resumo">${entrada === 'permanente' ? 'Banner Permanente.' : 'Escolha um banner de evento.'} A compra não faz invocação.</p>
  <div class="ct-banners" data-ct-banners style="--ct-opcoes:${permitidos.length}" role="group" aria-label="Escolha do banner">
    ${permitidos.map((id) => { const cfg = CATALOGO_BANNERS[id]; return `<button type="button" class="ct-banner" data-ct-id="${id}" aria-pressed="false" aria-label="${cfg.nome}">
      <span class="ct-gem" aria-hidden="true">${id === 'tematico' ? '✦' : id === 'semanal' ? '✧' : '◆'}</span>
      <span><b>${id === 'tematico' ? 'Sazonal' : id === 'semanal' ? 'Semanal' : 'Permanente'}</b><small>${rotuloChancesBanner(cfg)}</small></span>
    </button>`; }).join('')}
  </div>
  <div class="ct-line">
    <label for="ct-qtd">Quantidade
      <select id="ct-qtd" data-ct-qtd aria-label="Quantidade de tickets"></select>
    </label>
    <span class="ct-price" data-ct-preco></span>
  </div>
  <div class="ct-summary" aria-live="polite">
    <span>Tickets neste banner</span><b data-ct-saldo></b>
    <span>Saldo atual</span><b data-ct-diamantes></b>
    <span data-ct-limite-label hidden>Disponíveis hoje</span><b data-ct-limite hidden></b>
  </div>
  <p data-ct-aviso aria-live="polite"></p>
  <p data-ct-status aria-live="polite"></p>
  <footer><b class="ct-total" data-ct-total></b><button type="button" class="btn-pri" data-ct-confirmar>Confirmar compra</button></footer>`;

  const get = (tag) => dlg.querySelector(`[data-ct-${tag}]`);
  const qtd = get('qtd'), confirmar = get('confirmar');
  const cards = [...dlg.querySelectorAll('[data-ct-id]')];
  let estado = save, comprando = false, ultimaCompra = -Infinity, cotacao;
  let selecionado = permitidos.includes(tipo) ? tipo : permitidos[0];
  let relogioEsgotado = null;
  function pararRelogioEsgotado() {
    if (relogioEsgotado === null) return;
    clearInterval(relogioEsgotado);
    relogioEsgotado = null;
  }
  function atualizarCotaEsgotada() {
    if (!dlg.isConnected || !dlg.open || selecionado !== TEMATICO
        || !cotacao || cotacao.restantes !== 0) return pararRelogioEsgotado();
    const atual = saldoAtual ? saldoAtual() : estado;
    if (atual && ticketsCompradosHojeHW(atual) < LIMITE_TICKETS_SAZONAIS_DIA) atualizar();
  }



  function mudarBanner(id) {
    if (!permitidos.includes(id)) return;
    selecionado = id;
    cards.forEach((card) => card.setAttribute('aria-pressed', String(card.dataset.ctId === id)));
    get('status').textContent = '';
    atualizar();
  }
  cards.forEach((card) => card.addEventListener('click', () => mudarBanner(card.dataset.ctId)));

  function atualizarOpcoesQtd(maximo) {
    const quantidadeAntes = Number(qtd.value) || 1;
    const max = Math.max(0, Math.min(10, maximo));
    qtd.replaceChildren();
    if (!max) {
      const option = document.createElement('option');
      option.value = '0'; option.textContent = '0'; qtd.append(option);
      qtd.disabled = true;
      return 0;
    }
    qtd.disabled = false;
    for (let n = 1; n <= max; n++) {
      const option = document.createElement('option');
      option.value = String(n); option.textContent = String(n); qtd.append(option);
    }
    const next = Math.min(max, Math.max(1, quantidadeAntes));
    qtd.value = String(next);
    return next;
  }

  function atualizar() {
    if (saldoAtual) estado = saldoAtual();
    const cfg = CATALOGO_BANNERS[selecionado];
    const seasonal = selecionado === TEMATICO;
    const bloqueado = seasonal && (!estado || !halloweenCapitulo8Concluido(estado));
    const comprados = seasonal && estado ? ticketsCompradosHojeHW(estado) : 0;
    const restantes = seasonal ? Math.max(0, LIMITE_TICKETS_SAZONAIS_DIA - comprados) : 10;
    const quantidade = atualizarOpcoesQtd(bloqueado ? 0 : restantes);
    const preco = cfg.custoUnitario;
    const total = preco * quantidade;
    const saldoDiamantes = Math.max(0, Number(estado?.recompensas?.diamantes) || 0);

    get('preco').textContent = `${fmt.format(preco)} 💎 por ticket`;
    get('saldo').textContent = fmt.format(estado ? saldoTicketsBanner(estado, selecionado) : 0);
    get('diamantes').textContent = `${fmt.format(saldoDiamantes)} 💎`;
    get('limite-label').hidden = !seasonal;
    get('limite').hidden = !seasonal;
    get('limite').textContent = seasonal ? `${fmt.format(restantes)} / ${fmt.format(LIMITE_TICKETS_SAZONAIS_DIA)}` : '';
    get('total').textContent = `Total: ${fmt.format(total)} 💎`;
    get('aviso').textContent = bloqueado ? 'Conclua o Capítulo 8 da Campanha Mini para liberar o sazonal.'
      : seasonal && !restantes ? `Limite de ${LIMITE_TICKETS_SAZONAIS_DIA} tickets sazonais hoje atingido.`
        : saldoDiamantes < total ? 'Diamantes insuficientes.' : '';
    cotacao = { estado, selecionado, quantidade, preco, total, saldoDiamantes, bloqueado, restantes };
    confirmar.disabled = !estado || bloqueado || !quantidade || !restantes && seasonal || saldoDiamantes < total || comprando;
    confirmar.setAttribute('aria-label', `Confirmar compra de ${quantidade} ticket(s) por ${fmt.format(total)} diamantes`);
    confirmar.setAttribute('aria-busy', String(comprando));
    // Só uma cota já esgotada é atualizada sozinha: não havia oferta que o
    // jogador pudesse aceitar. Uma cotação ativa ainda passa pela reconfirmação.
    if (seasonal && !bloqueado && !restantes) {
      if (relogioEsgotado === null) relogioEsgotado = setInterval(atualizarCotaEsgotada, 1500);
    } else pararRelogioEsgotado();
  }

  for (const card of cards) card.setAttribute('aria-pressed', String(card.dataset.ctId === selecionado));
  qtd.addEventListener('change', () => { get('status').textContent = ''; atualizar(); });
  confirmar.addEventListener('click', () => {
    if (confirmar.disabled || comprando) return;
    const agora = Date.now();
    if (agora - ultimaCompra < 450) return;
    const anterior = cotacao;
    atualizar();
    if (!anterior || confirmar.disabled || Object.keys(anterior).some((k) => anterior[k] !== cotacao[k])) {
      get('status').textContent = 'A oferta ou o saldo mudou. Confira a compra novamente.';
      return;
    }
    ultimaCompra = agora;
    comprando = true;
    confirmar.disabled = true;
    confirmar.setAttribute('aria-busy', 'true');
    const desfazer = desfazerFinanceiroCompra(cotacao.estado, cotacao.selecionado);
    const r = comprarPacoteBanner(cotacao.estado, cotacao.selecionado, cotacao.quantidade);
    if (!r.ok) {
      comprando = false;
      atualizar();
      get('status').textContent = r.motivo || 'Não foi possível concluir a compra.';
      return;
    }
    let persistido;
    try { persistido = salvar?.(); } catch { persistido = false; }
    // Os dois chamadores reais recebem o retorno síncrono de salvarEstado.
    if (persistido === false) {
      desfazer();
      comprando = false;
      atualizar();
      atualizarHud?.();
      get('status').textContent = 'Não foi possível salvar a compra. Nenhum diamante foi cobrado.';
      return;
    }
    atualizarHud?.();
    if (saldoAtual) estado = saldoAtual();
    get('status').textContent = `Adicionados ${fmt.format(r.ticketsGanhos)} tickets. Nenhuma invocação foi feita.`;
    render?.();
    // Refresh after the parent redraw, which keeps this dialog mounted on <body>.
    requestAnimationFrame(() => { comprando = false; atualizar(); });
  });
  get('fechar').addEventListener('click', () => dlg.close());
  dlg.addEventListener('cancel', (event) => { event.preventDefault(); dlg.close(); });
  dlg.addEventListener('close', () => {
    pararRelogioEsgotado();
    dlg.remove();
    (origem?.isConnected ? origem : document.querySelector(seletorOrigem))?.focus({ preventScroll: true });
  }, { once: true });

  mudarBanner(selecionado);
  document.body.append(dlg);
  dlg.showModal();
  instalarEscapeCompraTickets(dlg);
}
