import { CATALOGO_BANNERS, comprarPacoteBanner, saldoTicketsBanner, bannerLuzTrevasLiberado, CAPITULO_LIBERA_BANNER_LUZ_TREVAS } from './regiao1-exp-regras.js';
import { halloweenCapitulo8Concluido } from './regiao1-halloween-regras.js';

const fmt = new Intl.NumberFormat('pt-BR');
const TEMATICO = 'tematico';
const PREVIAS = new Set(['quinzenal', 'mensal']);

export function abrirCompraTicketsBanner({ save, saldoAtual, salvar, render, atualizarHud, tipo = 'permanente' }) {
  if (document.querySelector('#comprar-tickets-banner[open]')) return;
  const origem = document.activeElement;
  const dlg = document.createElement('dialog');
  dlg.id = 'comprar-tickets-banner';
  dlg.setAttribute('aria-labelledby', 'compra-ticket-titulo');
  dlg.innerHTML = `<style>
    #comprar-tickets-banner{box-sizing:border-box;width:min(92vw,460px);max-height:92dvh;padding:14px 17px;color:#fff2de;background:#211830;border:1px solid #b78a62;border-radius:14px;overflow:auto}
    #comprar-tickets-banner::backdrop{background:#0b0715bb}
    #comprar-tickets-banner header,#comprar-tickets-banner footer,#comprar-tickets-banner .ct-campos{display:flex;align-items:center;justify-content:space-between;gap:9px;flex-wrap:wrap}
    #comprar-tickets-banner h3{margin:0;font:700 20px/1.2 Georgia,serif}
    #comprar-tickets-banner .ct-campos{margin:12px 0}
    #comprar-tickets-banner label{display:grid;gap:3px;font-size:12px;min-width:0}
    #comprar-tickets-banner select{min-height:34px;background:#2e2242;color:#fff3dc;border:1px solid #a58369;border-radius:7px;padding:3px 7px;max-width:100%}
    #comprar-tickets-banner p{margin:5px 0;font:14px/1.4 system-ui}
    #comprar-tickets-banner footer{margin-top:8px}
  </style>
  <header><h3 id="compra-ticket-titulo">Comprar tickets de invocação</h3><button type="button" class="btn-sec" data-ct-fechar>Fechar</button></header>
  <div class="ct-campos">
    <label>Banner<select data-ct-banner autofocus>${Object.values(CATALOGO_BANNERS).map(b => `<option value="${b.id}">${b.nome}</option>`).join('')}</select></label>
    <label>Quantidade<select data-ct-qtd>${Array.from({ length: 10 }, (_,i) => `<option>${i+1}</option>`).join('')}</select></label>
  </div>
  <p data-ct-preco></p><p data-ct-saldos></p><p data-ct-aviso></p><p data-ct-status aria-live="polite"></p>
  <footer><b data-ct-total></b><button type="button" class="btn-pri" data-ct-confirmar>Confirmar compra</button></footer>`;
  const get = tag => dlg.querySelector(`[data-ct-${tag}]`);
  const banner = get('banner'), qtd = get('qtd'), confirmar = get('confirmar');
  banner.value = Object.hasOwn(CATALOGO_BANNERS, tipo) ? tipo : 'permanente';
  let alterou = false, acabouDeComprar = false;
  function atualizar() {
    const id = banner.value;
    const preco = CATALOGO_BANNERS[id].custoUnitario;
    const total = preco * Number(qtd.value);
    const saldoDiamantes = Number(save.recompensas?.diamantes) || 0;
    const bloqueado = id === TEMATICO && !halloweenCapitulo8Concluido(save);
    get('preco').textContent = `${fmt.format(preco)} diamantes por ticket`;
    get('total').textContent = `Total: ${fmt.format(total)} diamantes`;
    get('saldos').textContent = `Saldo: ${fmt.format(saldoDiamantes)} diamantes · ${fmt.format(saldoTicketsBanner(save, id))} tickets deste banner`;
    get('aviso').textContent = bloqueado ? 'Conclua o capítulo 8 da Campanha Mini para liberar o Sazonal.' :
      PREVIAS.has(id) ? 'Os tickets ficam guardados. A invocação deste banner ainda não está disponível.' :
      id === 'semanal' && !bannerLuzTrevasLiberado(save) ? `Os tickets ficam guardados. O Banner Semanal abre com o capítulo ${CAPITULO_LIBERA_BANNER_LUZ_TREVAS} da Campanha Mini.` :
      saldoDiamantes < total ? 'Diamantes insuficientes.' : '';
    confirmar.disabled = acabouDeComprar || bloqueado || saldoDiamantes < total;
  }
  for (const el of [banner,qtd]) el.addEventListener('change', () => {
    acabouDeComprar = false; get('status').textContent = ''; atualizar();
  });
  confirmar.addEventListener('click', () => {
    if (confirmar.disabled) return;
    if (saldoAtual() !== save) { dlg.close(); return; }
    const r = comprarPacoteBanner(save, banner.value, Number(qtd.value));
    if (!r.ok) { atualizar(); get('status').textContent = r.motivo; return; }
    acabouDeComprar = alterou = true;
    salvar?.();
    atualizarHud?.();
    atualizar();
    get('status').textContent = `Compra feita: +${r.ticketsGanhos} ticket(s). Nenhuma invocação foi feita.`;
  });
  get('fechar').addEventListener('click', () => dlg.close());
  dlg.addEventListener('close', () => {
    dlg.remove();
    if (alterou) render?.();
    (origem?.isConnected ? origem : document.querySelector('[data-inv-comprar-ticket], [data-hw-comprar-ticket], [data-sm-comprar-ticket]'))?.focus({ preventScroll: true });
  }, { once: true });
  atualizar();
  document.body.append(dlg);
  dlg.showModal();
}
