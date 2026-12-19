import { NOME_ELEMENTO } from '../core.js';
import { PARTES_RELIQUIA, CONJUNTOS_RELIQUIAS } from './regiao1-reliquias-regras.js';
import { BANNER_RELIQUIAS_OURO, estadoBannerReliquiasOuro, invocarReliquiasOuro } from './regiao1-banner-reliquias-ouro-regras.js';

const esc = (t) => String(t ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const nomeRar = { comum: 'Comum', incomum: 'Incomum', rara: 'Rara' };
const icoParte = { coroa: '👑', amuleto: '📿', anel: '💍', talisma: '🔮' };
const fmt = (v) => v.toLocaleString('pt-BR');
const titulo = 'Cofre de Topázio · Relíquias por Ouro';
const CSS = `
.rel-ouro-banner{padding:12px;border:1px solid #866439;border-radius:12px;background:#21152b;color:#fff2dc}
.rel-ouro-arte {
  position: relative;
  overflow: hidden;
  height: clamp(118px, 31vw, 248px);
  margin-bottom: 10px;
  border-radius: 8px;
  background: #21152b url(../../../assets/confusion/interface/reliquias/cofre-topazio-otimizado.webp) center 49% / cover;
}
.rel-ouro-arte.aberto::after {
  content: '';
  position: absolute;
  inset: 0;
  background: radial-gradient(ellipse 49% 12% at 50% 37%, #fff3c8d9, #ffb73c80 40%, transparent);
}
@media (prefers-reduced-motion: no-preference) {
  .rel-ouro-arte.aberto::after {
    animation: rel-ouro-abrir 640ms ease-out both;
  }
  @keyframes rel-ouro-abrir {
    0% { opacity: 0; transform: scaleX(.18); }
    32% { opacity: 1; transform: scaleX(1); }
    100% { opacity: 0; transform: scaleX(1.45); }
  }
}
.rel-ouro-banner header,.rel-ouro-banner .rel-ouro-acoes{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap}
.rel-ouro-banner :is(h3,p){margin:0 0 5px}.rel-ouro-banner h3{font-size:clamp(16px,2vw,23px);color:#ffdc94}
.rel-ouro-banner p,.rel-ouro-banner small{font-size:12px;color:#eee0d7}
.rel-ouro-banner button{min-height:44px}
.rel-ouro-itens{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,123px),1fr));gap:6px;list-style:none;margin:8px 0;padding:0}
.rel-ouro-itens li{display:grid;grid-template-columns:34px minmax(0,1fr);align-items:center;gap:4px;min-width:0;padding:6px;border-radius:7px;background:#261e30;border-left:3px solid #cbd5e1;overflow-wrap:anywhere}
.rel-ouro-itens li[data-rar="incomum"]{border-color:#7ddf9e}.rel-ouro-itens li[data-rar="rara"]{border-color:#78cef4}.rel-ouro-itens img{width:34px;height:34px;object-fit:contain}
.rel-ouro-itens b,.rel-ouro-itens small{display:block}.rel-ouro-itens b{font-size:12px}
@media(prefers-reduced-motion:no-preference){.rel-ouro-itens img{animation:rel-ouro-brilho 540ms cubic-bezier(.2,.77,.38,1.18) both;animation-delay:calc(var(--ord,0) * 34ms)}@keyframes rel-ouro-brilho{from{opacity:.35;transform:scale(.78)}to{opacity:1;transform:scale(1)}}}
`;

function card(item, index) {
  const { parte, elemento, raridade, conjunto } = item;
  return `<li data-rar="${esc(raridade)}" style="--ord:${index}"><img src="../../../assets/confusion/interface/feedback-rodada/icones-loot/raridades/${esc(parte)}-${esc(raridade)}.png" alt="" onerror="this.replaceWith(document.createTextNode('${icoParte[parte] || '◆'}'))">
    <div><b>${esc(PARTES_RELIQUIA[parte]?.nome || parte)} ${esc(nomeRar[raridade])}</b><small>${esc(NOME_ELEMENTO[elemento] || elemento)} · ${esc(CONJUNTOS_RELIQUIAS[conjunto]?.nome || conjunto)}</small></div></li>`;
}

export function renderizarBannerReliquiasOuro(save, st) {
  const { vagas, ouro, motivo } = estadoBannerReliquiasOuro(save);
  const { quantidade, preco, chances } = BANNER_RELIQUIAS_OURO;
  const obtidas = st.bannerOuroObtidas;
  return `<style>${CSS}</style><section class="bl rel-ouro-banner" aria-label="${titulo}">
    <div class="rel-ouro-arte${obtidas ? ' aberto' : ''}" aria-hidden="true"></div>
    <header><h3>${titulo}</h3><strong data-rel-ouro-saldo>${fmt(ouro)} de ouro disponível</strong></header>
    <p>${Object.entries(chances).map(([rar, peso]) => `${peso}% ${nomeRar[rar]}`).join(' · ')} por peça.</p>
    <p>Lote de ${quantidade} por ${fmt(preco)} de ouro. Elementos variados, sem usar diamantes, tickets ou moedas de calabouço.</p>
    ${obtidas ? `<p role="status"><b>${obtidas.length} relíquias enviadas à bolsa</b></p><ul class="rel-ouro-itens" aria-label="Relíquias obtidas">${obtidas.map(card).join('')}</ul>` : ''}
    <div class="rel-ouro-acoes">
      ${obtidas ? '<button type="button" class="btn-sec" data-rel-ouro-fechar="1">Concluir</button>' :
        `<button type="button" class="btn-pri" data-rel-ouro-invocar="1" ${motivo ? 'disabled' : ''}>Invocar ${quantidade} · ${fmt(preco)} ouro</button>`}
      <small>${vagas} vagas livres. ${motivo || ''}</small>
    </div>
  </section>`;
}

export function tratarCliqueBannerReliquiasOuro(d, { save, salvar, mostrarToast, render, st }) {
  if (d.relOuroFechar) {
    st.bannerOuroObtidas = null;
    render(true);
    globalThis.document?.querySelector('[data-rel-ouro-invocar]')?.focus();
    return true;
  }
  if (!d.relOuroInvocar) return false;
  if (st.bannerOuroObtidas) return true;
  const resultado = invocarReliquiasOuro(save);
  if (!resultado.ok) { mostrarToast(resultado.motivo); return true; }
  st.bannerOuroObtidas = resultado.reliquias;
  salvar();
  render(true);
  globalThis.document?.querySelector('[data-rel-ouro-fechar]')?.focus();
  return true;
}
