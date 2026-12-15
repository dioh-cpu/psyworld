import { ehBrilhanteRevelado, garantirEstiloMolduraShiny } from './regiao1-revelacao-brilhante.js';
import { formaExibidaDoIndividuo } from './regiao1-nomes-formas.js';
import { NOME_ELEMENTO } from '../core.js';
import { fichaOnirico, raridadeRotulo } from './regiao1-criacao-regras.js';
import { infoClasse } from './regiao1-progressao.js';
import { medirSilhuetaDaArte } from './regiao1-batalha-tela.js';
import { corMolduraDoTier, molduraUnicaDoTier } from './regiao1-molduras-tier.js';
import { attrsBrilhante } from './regiao1-brilhante.js';
import { arteVisualInicial, shinyInicialComArtePropria } from './regiao1-iniciais-visuais.js';

const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
export const totalDiamantesCodex = (lote = []) =>
  lote.reduce((total, item) => total + Math.max(0, Number(item?.codexDiamantes) || 0), 0);
const fmt = (valor) => Number(valor || 0).toLocaleString('pt-BR');

const CSS = `
.inv-lote { color:#fcf3ff;border:1px solid #a781b273;border-radius:12px;padding:clamp(8px,1.4vw,16px);background:linear-gradient(128deg,#271a38,#151123 70%); }
.inv-lote :is(h4,h5,p,dl,dd,ol,ul) { margin:0; }
.inv-lote h4 { color:#ffe4a9;font:700 clamp(17px,2vw,24px) Georgia,serif; }
.inv-lote p { color:#dfcce9;font-size:12px;line-height:1.45;margin:4px 0 8px; }
.inv-lote .inv-lote-grade { display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:clamp(5px,1.05vw,12px);list-style:none;padding:0; }
.inv-lote .inv-lote-grade li { min-width:0; }
.inv-lote .inv-lote-carta { box-sizing:border-box;width:100%;height:100%;min-width:0;display:grid;grid-template-rows:auto auto 1fr;justify-items:center;align-content:start;gap:5px;border-radius:9px;border:1px solid transparent;padding:6px;background:linear-gradient(#31203d,#171221);text-align:center;color:#fff6fa;font:inherit;cursor:pointer;overflow-wrap:anywhere; }
.inv-lote .inv-lote-carta:hover { background:#3b2950; }
.inv-lote .inv-lote-carta:focus-visible,.inv-lote [data-inv-resultado-voltar]:focus-visible { outline:2px solid #fff6bd;outline-offset:2px; }
.inv-lote .inv-lote-carta b { font-size:clamp(12px,1.2vw,16px);line-height:1.18; }
.inv-lote .inv-lote-meta { color:color-mix(in srgb,var(--inv-tier) 76%,#fff);font-size:clamp(10px,1vw,12px); }
.inv-lote .inv-lote-quadro { position:relative;display:grid;place-items:center;width:100%;aspect-ratio:4 / 5;isolation:isolate;overflow:hidden;border-radius:6px;background:radial-gradient(ellipse,#443456,#20142b 78%); }
.inv-lote .inv-lote-arte { position:absolute;inset:14% 13%;width:74%;height:72%;object-fit:contain;z-index:1; }
.inv-lote .inv-lote-moldura { position:absolute;inset:0;width:100%;height:100%;object-fit:fill;pointer-events:none;z-index:2; }
.inv-lote .inv-lote-arte:not([data-inv-retrato-pronto]),.inv-lote .inv-lote-quadro:has(.inv-lote-arte[data-inv-retrato-pronto])>.inv-lote-fallback { visibility:hidden; }
.inv-lote .inv-lote-fallback { color:#ffe4ad;font-size:28px; }
.inv-lote .inv-lote-topo { display:flex;align-items:center;justify-content:space-between;gap:6px;flex-wrap:wrap;margin-bottom:8px; }
.inv-lote .inv-lote-ficha { display:grid;grid-template-columns:minmax(96px,190px) minmax(0,1fr);gap:10px;align-items:start; }
.inv-lote .inv-lote-ficha-foto { max-width:190px;width:100%; }
.inv-lote .inv-lote-stats { display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:4px; }
.inv-lote .inv-lote-stats div,.inv-lote .inv-lote-habilidades li { min-width:0;padding:6px;background:#2d203b;border:1px solid #74558280;border-radius:6px;overflow-wrap:anywhere; }
.inv-lote .inv-lote-stats dt,.inv-lote small { color:#e3d0ed;font-size:11px; }
.inv-lote .inv-lote-stats dd { color:#fff5dc;font-size:15px;font-weight:750;font-variant-numeric:tabular-nums; }
.inv-lote .inv-lote-habilidades { display:grid;gap:4px;list-style:none;padding:0;margin-top:5px; }
.inv-lote .inv-lote-habilidades small { display:block; }
.inv-lote .inv-lote-label-hab { margin-top:8px;color:#f4d49d; }
@media(max-width:670px) { .inv-lote .inv-lote-grade { grid-template-columns:repeat(3,minmax(0,1fr)); } }
@media(max-width:450px) { .inv-lote .inv-lote-grade,.inv-lote .inv-lote-stats { grid-template-columns:repeat(2,minmax(0,1fr)); } .inv-lote .inv-lote-ficha { grid-template-columns:minmax(85px,32%) minmax(0,1fr); } }
`;

let ouvindo = false;
function prepararRetratos() {
  if (ouvindo || typeof document === 'undefined') return;
  ouvindo = true;
  document.addEventListener('load', ({ target: img }) => {
    if (!img?.matches?.('[data-inv-retrato]')) return;
    const b = medirSilhuetaDaArte(img);
    if (b) {
      // A margem guarda detalhes semitransparentes nas pontas; só retiramos
      // espaço vazio. object-fit conserva a proporção inclusive em celular.
      const pad = .035;
      const margens = [b.y0, 1 - b.x1, 1 - b.y1, b.x0].map((m) => `${Math.max(0, m - pad) * 100}%`);
      img.style.objectViewBox = `inset(${margens.join(' ')})`;
    }
    img.dataset.invRetratoPronto = '1';
  }, true);
}

export function membroResultadoPermanente(save, uid) {
  if (!uid) return null;
  return (save?.idle?.equipe || []).find((m) => m.uid === uid)
    || (save?.idle?.banco || []).find((m) => m.uid === uid) || null;
}

const tierSeguro = (n) => Math.max(1, Math.min(5, Number(n) || 1));

function quadro(arte, tier, shiny = null, semFiltro = false) {
  return `<span class="inv-lote-quadro"${shiny ? ' data-cw-moldura-shiny' : ''} aria-hidden="true">
    <span class="inv-lote-fallback">✦</span>
    ${arte ? `<img class="inv-lote-arte" data-inv-retrato src="${esc(arte)}"${shiny && !semFiltro ? attrsBrilhante(shiny) : ''} alt="" loading="lazy" decoding="async" onerror="this.remove()">` : ''}
    <img class="inv-lote-moldura" src="../../../${molduraUnicaDoTier(tier)}" alt="" loading="lazy" onerror="this.remove()">
  </span>`;
}

export function renderResultadoPermanente({ save, lote, ativo, arteCarta, arteIndividuo, mostrarPagamento = false }) {
  if (!lote?.length) return '';
  prepararRetratos();
  garantirEstiloMolduraShiny();
  const carta = lote.find((r) => r.uid === ativo);
  const alvo = carta && membroResultadoPermanente(save, carta.uid);
  // A ficha normal também normaliza o inventário usado pela evolução. Esta
  // consulta não exibe evolução e não deve escrever nele — mas precisa do
  // Códex e da equipe para o bônus de HP/ATQ bater com a ficha da coleção
  // (N122); sem eles, bonusCodex via 0 espécies e zerava o bônus.
  const ficha = alvo && fichaOnirico(alvo, { idle: {
    jogador: save?.idle?.jogador, codex: save?.idle?.codex, equipe: save?.idle?.equipe,
  } });
  const formaFicha = formaExibidaDoIndividuo(alvo || carta);
  const conteudo = carta ? `<div class="inv-lote-topo">
      <h4 id="inv-lote-titulo">${esc(formaFicha?.nome || ficha?.especie || carta.especie)}</h4>
      <button type="button" class="btn-sec" data-inv-resultado-voltar="1">← Voltar ao resultado</button>
    </div>
    ${ficha ? `<div class="inv-lote-ficha" data-inv-ficha-uid="${esc(ficha.uid)}">
      <div class="inv-lote-ficha-foto">${quadro(formaFicha && !alvo.arte ? `../../../${formaFicha.arte}` : arteIndividuo(alvo), tierSeguro(ficha.tier), ehBrilhanteRevelado(alvo) ? alvo : null, !(formaFicha && !alvo.arte) && shinyInicialComArtePropria(alvo))}</div>
      <div><p>Nível ${fmt(ficha.nivel)} · T${ficha.tier} · ${fmt(ficha.estrelas)} ★ · ${esc(NOME_ELEMENTO[ficha.elemento] || ficha.elemento)} · ${esc(ficha.classe)}</p>
        <dl class="inv-lote-stats">${[['HP',ficha.hp],['ATQ',ficha.ataque],['DEF',ficha.defesa],['VEL',ficha.velocidade]].map(([rotulo, valor]) => `<div><dt>${rotulo}</dt><dd>${fmt(valor)}</dd></div>`).join('')}</dl>
        <h5 class="inv-lote-label-hab">Habilidades</h5><ul class="inv-lote-habilidades">${ficha.habilidades.map((h) => `<li><b>${esc(h.icone)} ${esc(h.nome)}</b><small>Recarga: ${fmt(h.recarga)} ${h.recarga === 1 ? 'turno' : 'turnos'}</small></li>`).join('')}</ul>
      </div>
    </div>` : '<p>Este Onírico não está mais disponível na coleção.</p>'}` :
    `<h4 id="inv-lote-titulo">Resultado (${lote.length})</h4><p>Selecione um Onírico para ver a ficha do indivíduo recebido.</p>
      <ol class="inv-lote-grade">${lote.map((r, idx) => {
        const tier = tierSeguro(r.tier), classe = infoClasse(r.especie);
        const forma = formaExibidaDoIndividuo(r), nome = forma?.nome || r.especie;
        return `<li><button type="button" class="inv-lote-carta" style="--inv-tier:${corMolduraDoTier(tier)}" data-inv-resultado-uid="${esc(r.uid)}" aria-label="Ver ficha de ${esc(nome)}, resultado ${idx + 1}">
          ${quadro(arteVisualInicial(r) ? `../../../${arteVisualInicial(r)}` : forma ? `../../../${forma.arte}` : arteCarta(r.especie), tier, ehBrilhanteRevelado(r) ? { especie: r.especie, shiny: true } : null, shinyInicialComArtePropria(r))}
          <b>${ehBrilhanteRevelado(r) ? '✨ ' : ''}${esc(nome)}${ehBrilhanteRevelado(r) ? ' · Shiny' : ''}</b><span class="inv-lote-meta">T${tier} · ${esc(raridadeRotulo(tier))}<br>${esc(classe.nome)} · Ver ficha</span>
        </button></li>`;
      }).join('')}</ol>`;
  const gratis = lote.filter(item => item.gratis === true).length;
  const tickets = lote.length - gratis;
  const pagamento = !carta && mostrarPagamento ? `<p data-inv-resultado-pagamento>Usadas: ${fmt(gratis)} grátis · ${fmt(tickets)} ${tickets === 1 ? 'ticket' : 'tickets'}.</p>` : '';
  const diamantes = totalDiamantesCodex(lote);
  const recibo = !carta && diamantes > 0 ? `<p class="inv-lote-codex">💎 +${fmt(diamantes)} diamantes do Códex</p>` : '';
  const ovos = lote.flatMap((r) => r.ovoBrilhanteBonus ? [r.ovoBrilhanteBonus] : []);
  const bonus = !carta && ovos.length ? `<p class="inv-lote-ovos" data-inv-resultado-ovos>✦ Ovo Brilhante na Mochila: ${ovos.map((ovo) => `${esc(ovo.especie)} · T${tierSeguro(ovo.tier)}`).join(' · ')}.</p>` : '';
  return `<style>${CSS}</style><section class="inv-lote" aria-labelledby="inv-lote-titulo">${pagamento}${recibo}${bonus}${conteudo}</section>`;
}
