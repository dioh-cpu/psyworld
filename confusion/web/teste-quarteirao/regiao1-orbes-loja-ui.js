import { saldoOrbeBanner } from './regiao1-orbes-banner.js';
import {
  CATEGORIAS_LOJA_ORBES, ROTULO_ORBE, listarCatalogoOrbes, proximaOperacaoLojaOrbes, resgatarLojaOrbes,
} from './regiao1-orbes-loja-regras.js';

const esc = texto => String(texto ?? '').replace(/[&<>"']/g, x => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[x]);
const rotuloCategoria = tipo => tipo === 'semanal' ? 'Semanais' : 'Sazonais';
export function renderCategoriasLojaOrbes(save, categoria) {
  return CATEGORIAS_LOJA_ORBES.map(tipo => `<button type="button" data-orbe-categoria="${tipo}" aria-pressed="${tipo === categoria}" class="btn-sec">${ROTULO_ORBE[tipo]}: ${saldoOrbeBanner(save, tipo)}</button>`).join('');
}

export function renderOfertasLojaOrbes(save, categoria, ofertas) {
  if (!ofertas.length) return `<p role="status">Nenhum exclusivo de rotações ${rotuloCategoria(categoria).toLowerCase()} já encerradas foi liberado para resgate.</p>`;
  return `<ul class="orbes-ofertas">${ofertas.map(o => `<li>${o.arte ? `<img src="../../../${esc(o.arte)}" alt="" loading="lazy">` : ''}
    <div><b>${esc(o.especie)} · T${o.tier}</b><small>Origem: ${esc(o.nomeEdicao)} · ${rotuloCategoria(o.categoria)}</small></div>
    <button type="button" class="btn-sec" data-orbe-oferta="${esc(o.id)}" ${saldoOrbeBanner(save, categoria) > 0 ? '' : 'disabled'}>Resgatar · 1 ${ROTULO_ORBE[categoria]}</button>
  </li>`).join('')}</ul>`;
}

export function abrirLojaOrbes({ save, getSave, salvar, render, categoriaInicial = 'semanal' }) {
  if (document.querySelector('#loja-orbes-banner[open]')) return;
  const dlg = document.createElement('dialog'), foco = document.activeElement;
  dlg.id = 'loja-orbes-banner';
  dlg.setAttribute('aria-labelledby', 'loja-orbes-titulo');
  dlg.innerHTML = `<style>
  #loja-orbes-banner{box-sizing:border-box;width:min(540px,94vw);max-height:92dvh;overflow:auto;background:#1d1529;color:#fff1dc;border:1px solid #d3aa79;border-radius:14px;padding:12px}
  #loja-orbes-banner::backdrop{background:#090710db}#loja-orbes-banner header,#loja-orbes-banner nav,#loja-orbes-banner li{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
  #loja-orbes-banner header{justify-content:space-between}#loja-orbes-banner h3,#loja-orbes-banner p{margin:0 0 8px}
  #loja-orbes-banner button{min-height:44px}#loja-orbes-banner [aria-pressed=true]{outline:2px solid #eac384}
  #loja-orbes-banner ul{padding:0;margin:0;display:grid;gap:6px;list-style:none}#loja-orbes-banner li{border:1px solid #6d5471;border-radius:8px;padding:6px}
  #loja-orbes-banner img{width:50px;height:50px;object-fit:contain}#loja-orbes-banner small{display:block}
  </style>
  <header><h3 id="loja-orbes-titulo">Loja de Orbes</h3><button type="button" class="btn-sec" data-orbe-fechar autofocus>Fechar</button></header>
  <p>Orbes vêm das invocações do banner da própria categoria. Use 1 Orbe para escolher um exclusivo de uma rotação encerrada. CC, diamantes, ouro e tickets não são aceitos.</p>
  <nav aria-label="Categorias de Orbes"></nav><p role="status" data-orbe-retorno></p><div data-orbe-corpo></div>`;
  const corpo = dlg.querySelector('[data-orbe-corpo]'), nav = dlg.querySelector('nav'), status = dlg.querySelector('[data-orbe-retorno]');
  let categoria = CATEGORIAS_LOJA_ORBES.includes(categoriaInicial) ? categoriaInicial : 'semanal';
  let confirmacao = null;
  const ofertas = () => listarCatalogoOrbes().filter(x => x.categoria === categoria);
  function pintar() {
    nav.innerHTML = renderCategoriasLojaOrbes(save, categoria);
    if (!confirmacao) {
      corpo.innerHTML = renderOfertasLojaOrbes(save, categoria, ofertas());
      return;
    }
    const { item } = confirmacao;
    corpo.innerHTML = `<p>Confirmar ${esc(item.especie)} · T${item.tier} por <b>1 ${ROTULO_ORBE[categoria]}</b>?</p>
      <button type="button" class="btn-sec" data-orbe-cancelar>Voltar</button>
      <button type="button" class="btn-pri" data-orbe-confirmar>Confirmar resgate</button>`;
    corpo.querySelector('[data-orbe-cancelar]').focus();
  }
  dlg.addEventListener('click', event => {
    const botao = event.target.closest('button');
    if (!botao || botao.disabled) return;
    const d = botao.dataset;
    if (d.orbeFechar !== undefined) { dlg.close(); return; }
    if (d.orbeCategoria !== undefined) {
      if (!CATEGORIAS_LOJA_ORBES.includes(d.orbeCategoria)) return;
      categoria = d.orbeCategoria; confirmacao = null; status.textContent = ''; pintar();
      nav.querySelector('[aria-pressed=true]')?.focus(); return;
    }
    if (d.orbeCancelar !== undefined) { confirmacao = null; pintar(); return; }
    if (d.orbeOferta) {
      const item = ofertas().find(x => x.id === d.orbeOferta);
      if (item) { confirmacao = { item, operacao: proximaOperacaoLojaOrbes(save) }; status.textContent = ''; pintar(); }
      return;
    }
    if (d.orbeConfirmar !== undefined && confirmacao) {
      if (getSave?.() !== save && getSave) { dlg.close(); return; }
      const { item, operacao } = confirmacao; confirmacao = null; botao.disabled = true;
      const r = resgatarLojaOrbes(save, item.id, categoria, operacao);
      status.textContent = r.ok ? `${r.membro.especie} entrou na sua equipe.` : r.motivo;
      if (r.ok) { salvar?.(); render?.(); }
      pintar();
    }
  });
  dlg.addEventListener('keydown', event => {
    if (event.key === 'Escape') { event.stopPropagation(); return; }
    if (event.key !== 'Tab' || event.defaultPrevented) return;
    const botoes = [...dlg.querySelectorAll('button:enabled')].filter(el => el.getClientRects().length);
    const i = botoes.indexOf(document.activeElement);
    if (botoes.length && (i < 0 || (event.shiftKey ? i === 0 : i === botoes.length - 1))) {
      event.preventDefault();
      (event.shiftKey ? botoes.at(-1) : botoes[0]).focus();
    }
  });
  dlg.addEventListener('close', () => {
    dlg.remove();
    (foco?.isConnected ? foco : document.querySelector('[data-inv-loja-orbes]'))?.focus({ preventScroll: true });
  }, { once: true });
  pintar();
  document.body.append(dlg);
  dlg.showModal();
}
