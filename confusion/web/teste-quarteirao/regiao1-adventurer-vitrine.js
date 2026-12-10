import { NOME_ELEMENTO } from '../core.js';
import { CATALOGO_BANNERS, CHANCES_BANNER_PERMANENTE_PCT, GARANTIAS_BANNER, T5_BANNER } from './regiao1-exp-regras.js';
import { setaTutorial } from './regiao1-tutoriais-modos.js';
import { CHANCE_OVO_BRILHANTE_PERMANENTE, rotuloChanceBrilhanteBanner } from './regiao1-banner-chances.js';

const ARTE = '../../../assets/confusion/interface/invocacao-adventurer/';
const PORTRAITS = {
  Ignaraz: ['03-ignaraz.webp', 'Ignaraz'],
  Vaelirion: ['03-vaelirion.webp', 'Vaelirion'],
  Florivel: ['03-florivel.webp', 'Florível'],
};
const RARIDADES = [
  ['comum', 'Comum', '#bcc7d8'],
  ['rara', 'Rara · T3', '#83d7ff'],
  ['epica', 'Épica · T4', '#e2b3ff'],
  ['lendaria', 'Lendária · T5', '#ffe0a0'],
];
const fmt = (n) => Number(n).toLocaleString('pt-BR');
const esc = (s) => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);

// Obtem nomes, tiers, valores e disponibilidade da conta e das regras atuais.
// Não sorteia nem modifica o save. Ações continuam no delegador do Refúgio.
export function renderVitrineAdventurer({ pool, progresso, saldoGratis, verCapa, capa, invocacaoTutorial = false, mostrarChances = false }) {
  const livres = Math.max(0, Number(saldoGratis) || 0);
  const disponiveis = livres + Math.max(0, Number(progresso.tickets) || 0);
  const retratos = T5_BANNER.flatMap((especie) => {
    const at = pool.find(p => p.especie === especie);
    const arte = PORTRAITS[especie];
    if (!at || !arte) return [];
    const [file, nome] = arte;
    const elementos = [at.elemento, at.elementoSecundario].filter(Boolean).map(id => NOME_ELEMENTO[id] || id);
    return [`<li class="adv-card"><img src="${ARTE}${file}" alt=""><div><b>${nome}</b><small>T${at.tier} · ${esc(elementos.join(' / '))}</small></div></li>`];
  }).join('');
  const rows = RARIDADES.map(([key, nome, cor]) => {
    const v = CHANCES_BANNER_PERMANENTE_PCT[key];
    return `<li><span>${nome}</span><i aria-hidden="true" style="--adv-p:${v}%;--adv-cor:${cor}"></i><strong>${fmt(v)}%</strong></li>`;
  }).join('');
  const garantias = RARIDADES.slice(1).map(([key, nome]) =>
    `<span class="adv-chip">${nome.split(' · ')[1]} em até <b>${Math.max(1, GARANTIAS_BANNER[key] - (Number(progresso.garantias?.[key]) || 0))}</b></span>`).join('');
  return `<section class="adv-vitrine" aria-label="Banner Permanente Adventurer">
    <div class="adv-palco">
      <header><div><span class="adv-chapeu">Banner Permanente</span><h3>Adventurer</h3></div>
        <span style="display:flex;gap:6px"><button type="button" class="btn-sec" data-inv-chances-permanente="1" aria-pressed="${mostrarChances}">${mostrarChances ? 'Ocultar chances' : 'Chances'}</button><button type="button" class="btn-sec" data-inv-capa="1" aria-pressed="${verCapa}">${verCapa ? 'Ver elenco' : 'Ver capa'}</button></span></header>
      ${verCapa ? `<img class="adv-capa" alt="Capa do Banner Permanente Adventurer" src="${esc(capa)}">` : `<ul class="adv-elenco" aria-label="Destaques do Permanente">${retratos}</ul>`}
    </div>
    <div class="adv-controles">
      ${invocacaoTutorial ? `<section class="adv-painel adv-premio" aria-label="Tutorial de invocação">
        <div><span class="adv-chapeu">Primeira vitória · Mini 1-1</span><h4>10 invocações de presente</h4></div>
        <button type="button" class="btn-pri" data-invocar="10" data-invocar-premio="11" ${setaTutorial()}>Invocar ×10 grátis</button>
      </section>` : ''}
      ${mostrarChances ? `<section class="adv-painel" aria-label="Chances e garantias">
        <span class="adv-chapeu">Regras do Permanente</span>
        <h4>Chances por invocação</h4><ul class="adv-chances">${rows}</ul>
        <div class="adv-garantias" aria-label="Invocações restantes até a garantia">${garantias}<span class="adv-chip">Total: <b>${fmt(progresso.pulls || 0)}</b></span></div>
        <p class="adv-brilhante" data-inv-chance-brilhante>✦ Onírico Brilhante direto: ${esc(rotuloChanceBrilhanteBanner())}</p>
        <p class="adv-brilhante" data-inv-chance-ovo-brilhante><strong>Ovo Brilhante: ${fmt(CHANCE_OVO_BRILHANTE_PERMANENTE * 100)}%</strong> por invocação. Bônus independente do prêmio principal: vem na Mochila, da mesma espécie e tier sorteados. Válido em invocações diárias grátis ou com ticket; não inclui o prêmio do tutorial.</p>
      </section>` : ''}
      ${invocacaoTutorial ? '' : `<section class="adv-painel adv-compra" aria-label="Tickets permanentes"><div>
        <span class="adv-chapeu">Ticket permanente</span><h4>${fmt(CATALOGO_BANNERS.permanente.custoUnitario)} diamantes por ticket</h4>
        <p>Escolha de 1 a 10 na compra.</p></div><button type="button" class="btn-sec" data-inv-comprar-ticket="1">Comprar tickets</button>
      </section>
      <div class="adv-acoes">
        <button type="button" class="btn-sec" data-invocar="1" ${disponiveis < 1 ? 'disabled' : ''}>Invocar ×1${livres >= 1 ? ' (grátis)' : ''}</button>
        <button type="button" class="btn-pri" data-invocar="10" ${disponiveis < 10 ? 'disabled' : ''}>Invocar ×10${livres >= 10 ? ' (grátis)' : ''}</button>
      </div>
      <p class="adv-rodape">Usa invocações grátis ou tickets disponíveis.</p>`}
    </div>
  </section>`;
}

export const CSS_ADVENTURER = `
  #modal-exp #exp-corpo > .inv-v1.inv-adventurer {
    box-sizing:border-box; padding:clamp(10px,2vw,30px); gap:clamp(8px,1.35vw,20px);
    border-radius:14px; color:#f4eddf;
    background:#112034 linear-gradient(90deg,#10233715 16%,#10233736 47%,#0d1924d9);
    background-image:linear-gradient(90deg,#10233715 16%,#10233736 47%,#0d1924d9),url('../../../assets/confusion/interface/invocacao-adventurer/cenario.webp');
    background-size:cover;background-position:center;background-repeat:no-repeat;
  }
  #modal-exp #exp-corpo > .inv-adventurer > .inv-topo { order:0; }
  #modal-exp #exp-corpo > .inv-adventurer .inv-topo-esq h4{
    color:#fff6e7;font-size:clamp(18px,2.3vw,30px);font-weight:700;letter-spacing:.035em;
  }
  #modal-exp #exp-corpo > .inv-adventurer .inv-grid { display:grid; grid-template-columns:minmax(0,1fr); gap:clamp(8px,1.3vw,17px); order:1; }
  #modal-exp #exp-corpo > .inv-adventurer .inv-rail { display:flex;flex-direction:row;gap:8px;order:0; }
  #modal-exp #exp-corpo > .inv-adventurer .inv-thumb{
    flex:1 1 0;width:auto;min-width:0;min-height:44px;height:clamp(60px,8.5vh,82px);display:flex;align-items:end;isolation:isolate;
    color:#fff6e9;border:1px solid #a0aec28c;background:linear-gradient(110deg,#111c33fb,#18284191);
  }
  #modal-exp #exp-corpo > .inv-adventurer .inv-thumb.ativo {border-color:#91edd7;box-shadow:inset 0 0 14px #6cadba59,0 0 8px #76b4cf59}
  #modal-exp #exp-corpo > .inv-adventurer .inv-thumb img{
    position:absolute; right:0; width:68%; object-fit:cover; object-position:center 43%; opacity:.89; z-index:-2;
  }
  #modal-exp #exp-corpo > .inv-adventurer .inv-thumb::after{
    content:'';position:absolute;inset:0;z-index:-1;background:linear-gradient(90deg,#131f35 18%,#131f35cc 42%,#141a2f16);
    pointer-events:none;
  }
  #modal-exp #exp-corpo > .inv-adventurer .inv-thumb span{
    display:grid;gap:1px;text-align:left;line-height:1.14;background:none;
    padding:6px 9px;font:700 clamp(13px,1.7vw,20px) Georgia,serif;white-space:normal;text-shadow:0 1px 3px #050910;
  }
  #modal-exp #exp-corpo > .inv-adventurer .inv-thumb small{font:600 clamp(10px,1.12vw,13px) system-ui;color:#e3e8f3}
  #modal-exp #exp-corpo > .inv-adventurer .inv-thumb:disabled { cursor:not-allowed;opacity:.84; }
  #modal-exp #exp-corpo > .inv-adventurer .inv-cadencias{order:2;background:#132239ed;border:1px solid #a8b8ca52}
  #modal-exp #exp-corpo > .inv-adventurer .inv-cadencias summary{cursor:pointer;color:#d8e8f5;font-weight:700;padding:5px}
  #modal-exp .adv-vitrine{display:grid;grid-template-columns:minmax(0,1.05fr) minmax(0,1fr);align-items:end;gap:clamp(10px,1.8vw,23px)}
  #modal-exp .adv-palco,#modal-exp .adv-controles{min-width:0}
  #modal-exp .adv-palco header{display:flex;justify-content:space-between;align-items:end;gap:6px;margin:0 0 10px}
  #modal-exp .adv-chapeu{color:#bde9ef;text-transform:uppercase;font:750 clamp(9px,1.0vw,13px) system-ui;letter-spacing:.13em}
  #modal-exp .adv-palco h3{font:700 clamp(24px,3.4vw,48px) Georgia,serif;color:#fff9e8;text-shadow:0 2px 5px #000a;margin:0}
  #modal-exp .adv-elenco{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;margin:0;padding:0;list-style:none}
  #modal-exp .adv-card{display:grid;grid-template-rows:minmax(0,1fr) auto;text-align:center;min-width:0;overflow:hidden;
    border-radius:10px;border:1px solid #d7be8385;background:radial-gradient(ellipse,#415776ad,#122138e7 78%);
    box-shadow:0 4px 13px #080b1685}
  #modal-exp .adv-card img{display:block;width:100%;height:clamp(78px,17vh,172px);object-fit:contain;box-sizing:border-box;padding:6px 3px;filter:drop-shadow(0 4px 5px #030a12)}
  #modal-exp .adv-card div{background:#0d1d30ed;padding:5px 2px;display:grid;gap:1px}
  #modal-exp .adv-card b{font:700 clamp(12px,1.65vw,20px) Georgia,serif;color:#fff7eb}
  #modal-exp .adv-card small{color:#ffe0ad;font-size:clamp(9px,1.03vw,13px)}
  #modal-exp .adv-capa{display:block;width:100%;height:clamp(132px,34vh,340px);object-fit:contain;border-radius:10px;background:#0d1428cd}
  #modal-exp .adv-controles{display:grid;gap:clamp(6px,1vw,14px)}
  #modal-exp .adv-painel{border:1px solid #a5b6c689;border-radius:10px;background:linear-gradient(130deg,#1f354df5,#111f35fa);
    padding:clamp(8px,1.35vw,19px);box-shadow:0 4px 13px #080b1685;min-width:0}
  #modal-exp .adv-painel h4{font:700 clamp(16px,2vw,26px) Georgia,serif;color:#fff4df;margin:2px 0 6px}
  #modal-exp .adv-chances{display:grid;gap:6px;margin:0;padding:0;list-style:none;font-size:clamp(11px,1.13vw,15px)}
  #modal-exp .adv-chances li{display:grid;grid-template-columns:7.7em 1fr 3em;align-items:center;gap:6px}
  #modal-exp .adv-chances strong{text-align:right;color:#fff5dd}
  #modal-exp .adv-chances i{height:6px;border-radius:6px;background:#a9bed444;overflow:hidden}
  #modal-exp .adv-chances i::before{content:'';display:block;height:100%;width:var(--adv-p);background:var(--adv-cor);border-radius:inherit}
  #modal-exp .adv-garantias{display:flex;gap:4px;flex-wrap:wrap;border-top:1px solid #b2c3db3d;padding-top:6px;margin-top:7px}
  #modal-exp .adv-chip{background:#102034;color:#e9eef8;border:1px solid #a3c2d052;padding:2px 5px;border-radius:5px;font-size:clamp(10px,1.1vw,13px)}
  #modal-exp .adv-brilhante{margin:6px 0 0;color:#f1d8ff;font-size:clamp(11px,1.1vw,14px)}
  #modal-exp .adv-premio{display:flex;align-items:center;justify-content:space-between;gap:8px;border-color:#e3c36e}
  #modal-exp .adv-premio h4{margin:2px 0}
  #modal-exp .adv-premio .btn-pri{flex-shrink:0}
  #modal-exp .inv-adventurer-tutorial .adv-vitrine{align-items:start}
  @media(orientation:landscape) and (min-width:520px) and (max-width:599px) {
    #modal-exp .inv-adventurer-tutorial .adv-vitrine{grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:8px}
    #modal-exp .inv-adventurer-tutorial .adv-premio{flex-wrap:wrap}
  }
  #modal-exp .adv-compra{display:flex;justify-content:space-between;align-items:center;gap:5px}
  #modal-exp .adv-compra h4{font-size:clamp(13px,1.6vw,21px);margin:1px 0}
  #modal-exp .adv-compra p,#modal-exp .adv-rodape{margin:0;color:#d7e4f0;font-size:clamp(10px,1.03vw,13px)}
  #modal-exp .adv-rodape{text-align:right;text-shadow:0 1px 3px #000}
  #modal-exp .adv-acoes{display:grid;grid-template-columns:1fr 1.16fr;gap:6px}
  #modal-exp .adv-acoes .btn-sec{background:linear-gradient(125deg,#2e5969,#182e4a);border:1px solid #8fc9dc;color:#fff7e8}
  #modal-exp .adv-acoes .btn-pri{background:linear-gradient(130deg,#614d8b,#345e67);border:1px solid #d8bcf6;color:#fff7eb}
  #modal-exp .adv-vitrine button{min-height:44px}
  #modal-exp .adv-vitrine button:not(:disabled):focus-visible,#modal-exp .inv-adventurer .inv-thumb:not(:disabled):focus-visible{
    outline:2px solid #e3fff3;outline-offset:2px
  }
  @media(max-width:599px) {
    #modal-exp .adv-vitrine{grid-template-columns:1fr}
    #modal-exp .adv-card img{height:100px}
    #modal-exp #exp-corpo > .inv-adventurer .inv-thumb span{font-size:13px;padding:4px 5px}
    #modal-exp #exp-corpo > .inv-adventurer > .inv-topo {padding-right:37px}
    #modal-exp .adv-brilhante,#modal-exp .adv-rodape,#modal-exp .adv-compra p {font-size:12px}
  }
  @media(orientation:landscape) and (max-height:500px) and (min-width:600px) {
    #modal-exp #exp-corpo > .inv-v1.inv-adventurer{padding:6px 10px;gap:5px}
    #modal-exp #exp-corpo > .inv-adventurer .inv-grid{gap:5px}
    #modal-exp #exp-corpo > .inv-adventurer .inv-thumb{height:44px}
    #modal-exp .adv-vitrine{gap:7px;align-items:end}
    #modal-exp .adv-controles{gap:4px}
    #modal-exp .adv-painel{padding:6px 8px}
    #modal-exp .adv-painel h4{margin:1px 0 4px}
    #modal-exp .adv-chances{gap:1px}
    #modal-exp .adv-garantias{padding-top:3px;margin-top:4px}
    #modal-exp .adv-brilhante{margin-top:2px}
    #modal-exp .adv-rodape{display:none}
    #modal-exp .adv-acoes button{font-size:13px}
    #modal-exp .adv-compra p{display:none}
  }
`;
