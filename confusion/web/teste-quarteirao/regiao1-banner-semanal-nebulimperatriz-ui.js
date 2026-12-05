// Banner Semanal da Nebulimperatriz — palco e recibo (lab, teste-quarteirao).
// HTML puro, sem DOM próprio: quem chama é regiao1-expansao.js (abaBanner).
import {
  NEBULIMPERATRIZ,
  NEBULIMPERATRIZ_TIER,
  NEBULIMPERATRIZ_ARTE,
  BANNER_SEMANAL_NEBULIMPERATRIZ_GARANTIA,
} from './regiao1-banner-semanal-nebulimperatriz-dados.js';
import { resumoBannerSemanalNebulimperatriz } from './regiao1-banner-semanal-nebulimperatriz-regras.js';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// Recibo de um lote invocado: uma linha por prémio.
export function renderReciboSemanalNebulimperatriz(resultados) {
  if (!Array.isArray(resultados) || !resultados.length) return '';
  const linhas = resultados.map((r, i) => {
    const destaque = r.id === 'destaque';
    return `<li class="inv-sem-recibo-linha${destaque ? ' destaque' : ''}"><b>${i + 1}.</b> ${destaque ? '🌟 ' : ''}${esc(r.titulo)}${r.detalhe ? ` <small>${esc(r.detalhe)}</small>` : ''}</li>`;
  }).join('');
  return `<section class="inv-sem-recibo" aria-label="Resultado do Banner Semanal"><h4>Resultado (${resultados.length})</h4><ol>${linhas}</ol><p><small>Os Oníricos recebidos estão na Equipe · as relíquias, na Bolsa · os ovos, na Mochila.</small></p></section>`;
}

// Palco do banner semanal dentro da aba de Invocação.
export function renderPalcoSemanalNebulimperatriz({ save, resultados = null, arteDestaque = null } = {}) {
  const r = resumoBannerSemanalNebulimperatriz(save);
  const arte = arteDestaque || NEBULIMPERATRIZ_ARTE.fundoCinza;
  return `<div class="inv-main inv-semanal">
    <div class="inv-stage">
      <div class="inv-stage-head"><div><small>Banner Semanal · 200💎 por invocação</small><b>${esc(NEBULIMPERATRIZ)}</b></div></div>
      <div class="inv-elenco">
        <div class="inv-ator centro">
          <img src="${esc(arte)}" alt="${esc(NEBULIMPERATRIZ)}" onerror="this.remove()">
          <div class="inv-ator-info"><b>${esc(NEBULIMPERATRIZ)}</b><span>T${NEBULIMPERATRIZ_TIER} · Fada · Veneno · Suporte</span></div>
        </div>
      </div>
    </div>
    <div class="inv-bar">
      <div class="inv-marcos">
        <span class="inv-marco">Destaque: <b>1%</b> · garantido em <b>${BANNER_SEMANAL_NEBULIMPERATRIZ_GARANTIA}</b></span>
        <span class="inv-marco">Sem destaque há <b>${r.semDestaque}</b> · falta(m) <b>${r.faltaParaGarantido}</b> para o garantido</span>
        <span class="inv-marco">Tickets semanais: <b>${r.tickets}</b></span>
        <span class="inv-marco">Total invocado: <b>${r.total}</b></span>
      </div>
      <div class="inv-acoes">
        <button type="button" class="btn-sec" data-inv-comprar-ticket="semanal">Comprar tickets</button>
        <button type="button" class="btn-sec" data-inv-abertura-semanal="1">Ver abertura</button>
        <button type="button" class="btn-sec" data-invocar-semanal="1" ${r.tickets >= 1 ? '' : 'disabled'}>Invocar ×1</button>
        <button type="button" class="btn-pri" data-invocar-semanal="10" ${r.tickets >= 10 ? '' : 'disabled'}>Invocar ×10</button>
      </div>
    </div>
    <p class="inv-marco inv-shiny-chance">✦ Ovo brilhante: 0,3% por invocação · o garantido nunca zera por rotação semanal.</p>
    ${renderReciboSemanalNebulimperatriz(resultados)}
  </div>`;
}
