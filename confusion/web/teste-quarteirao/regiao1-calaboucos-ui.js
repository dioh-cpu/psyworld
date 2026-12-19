import { abrirExpansaoBolsaReliquias } from './regiao1-capacidade-reliquias-ui.js';
import { abrirFusaoReliquias } from './regiao1-fusao-reliquias-ui.js';
import { capturarXpDaBatalha, medirXpDaBatalha } from './regiao1-resultado-xp.js';
// Interface de Calabouços de Relíquias e invocação de relíquias por moedas.
import {
  CALABOUCOS_CFG,
  PESOS_INVOCACAO_RELIQUIA,
  CALABOUCOS_CATALOGO,
  CALABOUCOS_POR_ID,
  calaboucosDe,
  bloqueioCalabouco,
  moedasPorVitoriaCalabouco,
  ouroPorVitoriaCalabouco,
  chanceSegundaReliquiaCalabouco,
  pesosRaridadeRecompensaCalabouco,
  nivelCalaboucoDesbloqueado,
  podeBatalhaRapidaCalabouco,
  iniciarCalaboucoNivel,
  concluirCalaboucoNivel,
  batalhaRapidaCalabouco,
  invocarReliquiaCalabouco,
} from './regiao1-calaboucos-regras.js';
import { bonusDropRaroCacador } from './regiao1-reliquias-farm.js';
import { verificarVagasReliquias } from './regiao1-bloqueio-vagas-reliquias.js';
import { NOME_ELEMENTO } from '../core.js';
import { ELEMENTO_DA_ESPECIE } from '../species.js';
import { medirSilhuetaDaArte, retratoDoEncontro } from './regiao1-batalha-tela.js';
import { apresentacaoElemento, marcaElementos } from './regiao1-icone-elemento.js';
import { CONJUNTOS_RELIQUIAS, PARTES_RELIQUIA, nivelMaximoReliquia, reliquiasDe } from './regiao1-reliquias-regras.js';
import { mostrarResultadoBatalha } from './regiao1-resultado-ui.js';
import { criarRepeticaoAuto } from './regiao1-repeticao-auto.js';
import { ARTE_DA_ESPECIE } from '../species.js';
import * as regrasExpansao from './regiao1-exp-regras.js';
import { retratoDomadorResultado } from './regiao1-domadores-regras.js';

const esc = (t) => String(t ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const ARTE_VITRINE = '../../../assets/confusion/interface/calaboucos/vitrine/';
const arteLocal = (id) => `${ARTE_VITRINE}${esc(id)}.webp`;
const ARENA_FALLBACK = 'assets/confusion/interface/estrategia/reinos/01/arena-chefe.webp';
const ELEMENTOS = [...new Set(CALABOUCOS_CATALOGO.flatMap((c) => c.elementos))];
const icoEl = (el) => `../../../assets/confusion/interface/feedback-rodada/elementos-glamour/individuais/${el === 'sombra' ? 'trevas' : el}.png`;
const nomeEl = (el) => NOME_ELEMENTO[el] || el;
const nomeConjunto = (id) => CONJUNTOS_RELIQUIAS[id]?.nome || id;
const fmtPct = new Intl.NumberFormat('pt-BR', { style: 'percent', maximumFractionDigits: 1 });
const pct = (v) => fmtPct.format(v);
const ICO_RELIQUIA = { coroa: '👑', amuleto: '📿', anel: '💍', talisma: '🔮' };
const COR_RELIQUIA = { comum: '#cbd5e1', incomum: '#4ade80', rara: '#38bdf8', epica: '#c4a1ff', lendaria: '#ffcf72', mitica: '#ff9de3' };
const RAR = { comum: 'Comum', incomum: 'Incomum', rara: 'Rara', epica: 'Épica', lendaria: 'Lendária', mitica: 'Mítica' };

export function previaInimigosCalabouco(inimigos = []) {
  return inimigos.map(([especie, nivel, elemento, op = {}]) => {
    const f = retratoDoEncontro(especie, nivel, op, 1); // A tela de luta dos Calabouços passa regiao:1.
    return {
      nome: f.nome,
      nivel,
      elemento: (!f.substituido && elemento) || ELEMENTO_DA_ESPECIE[f.especie] || 'neutro',
      retrato: f.retrato,
      chefe: Boolean(op.chefe),
    };
  });
}

// Calcula o retângulo da imagem inteira em relação ao card quadrado. Ao
// centralizar a silhueta, mantém uma borda de segurança para pixels suaves
// e limita o zoom de imagens com uma área opaca excepcionalmente pequena.
export function enquadramentoRetratoCalabouco(b, largura, altura) {
  if (!b || !(largura > 0 && altura > 0 && b.x1 > b.x0 && b.y1 > b.y0)) return null;
  const proporcao = largura / altura;
  const dX = b.x1 - b.x0, dY = b.y1 - b.y0;
  const escala = Math.min(.80 / Math.max(dX * proporcao, dY), 3 / Math.max(1, proporcao));
  const w = escala * proporcao, h = escala;
  return { w, h, x: .5 - w * (b.x0 + b.x1) / 2, y: .5 - h * (b.y0 + b.y1) / 2 };
}

let observandoRetratos = false;
function observarRetratosCalaboucos() {
  if (observandoRetratos || typeof document === 'undefined') return;
  observandoRetratos = true;
  // Eventos de imagem não borbulham; captura funciona também após redesenhar
  // o andar. medirSilhuetaDaArte já memoriza a leitura por URL.
  document.addEventListener('load', ({ target: img }) => {
    if (!img?.matches?.('[data-cal-retrato]')) return;
    const caixa = medirSilhuetaDaArte(img);
    img.style.objectViewBox = ''; // O card calcula o próprio encaixe a partir da caixa.
    const ajuste = enquadramentoRetratoCalabouco(caixa, img.naturalWidth, img.naturalHeight);
    if (ajuste) {
      const emPct = (valor) => `${valor * 100}%`;
      img.style.width = emPct(ajuste.w);
      img.style.height = emPct(ajuste.h);
      img.style.left = emPct(ajuste.x);
      img.style.top = emPct(ajuste.y);
      img.dataset.calCentralizado = '1';
    }
    img.dataset.carregado = '1';
  }, true);
}

const CSS = `
#modal-exp[data-tela="calaboucos"] .exp-card { box-sizing:border-box; width:min(1450px,98vw); }
#modal-exp[data-tela="calaboucos"] .exp-card > :is(.modal-head,.exp-corpo) { max-width:none; }

.cal-dg { --cal-ouro:#f4d39b; --cal-mudo:#d2cfdf; background:linear-gradient(110deg,#100d1aeb,#1413299e 58%,#100c18e0),url('../../../assets/confusion/interface/menus-v1/calaboucos/cripta-reliquias.webp') center / cover,#151224; border:1px solid #a98b5d88; border-radius:14px; color:#faf1e3; padding:clamp(8px,1.6vw,20px); }
.cal-dg :where(h3,h4,h5,p,dl,dd) { margin:0; }
.cal-dg h3 { font:700 clamp(19px,3vw,31px) Georgia,serif; color:var(--cal-ouro); }
.cal-dg h4 { font-size:clamp(14px,1.8vw,20px); color:var(--cal-ouro); }
.cal-dg h5 { font-size:12px; color:#f1dbb7; }
.cal-dg p,.cal-dg small { color:var(--cal-mudo); font-size:11px; line-height:1.45; }
.cal-dg header { display:flex; align-items:center; justify-content:space-between; gap:8px; flex-wrap:wrap; }
.cal-dg .cal-dg-banner { min-height:clamp(64px,12dvh,102px); padding:7px 10px; border:1px solid #a98b5d61; border-radius:9px; background:linear-gradient(90deg,#161021ee,#1912275e 64%,#151022af),url('../../../assets/confusion/interface/menus-v1/calaboucos/cripta-reliquias.webp') center 45% / cover; text-shadow:0 2px 4px #120917; }
.cal-dg .cal-dg-saldo { background:#292139; border:1px solid #bc975e; color:#ffe0a7; padding:6px 10px; border-radius:7px; font-size:12px; }
.cal-dg .cal-dg-layout { display:grid; grid-template-columns:minmax(0,.78fr) minmax(0,1.08fr) minmax(0,1.36fr); grid-template-areas:"locais andar inimigos"; gap:9px; margin-top:10px; }
.cal-dg .cal-dg-catalogo { grid-area:locais; }
.cal-dg .cal-dg-andar { grid-area:andar; }
.cal-dg .cal-dg-inimigos { grid-area:inimigos; }
.cal-dg .cal-dg-grade-inimigos { list-style:none; margin:8px 0 0; padding:0; display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); align-items:stretch; gap:7px; }
.cal-dg .cal-dg-inimigo { min-width:0; display:flex; flex-direction:column; border:1px solid #79648b; border-radius:8px; overflow:hidden; background:#232037; }
.cal-dg .cal-dg-inimigo[data-chefe] { border-color:#e0ae6c; }
.cal-dg .cal-dg-arte-inimigo { position:relative; display:grid; place-items:center; width:100%; aspect-ratio:1; overflow:hidden; isolation:isolate; background:radial-gradient(ellipse at 50% 57%,color-mix(in srgb,var(--cal-el,#aaa2cc) 29%,#302342),#121124 77%); }
.cal-dg .cal-dg-arte-inimigo > span { font-size:clamp(24px,4vw,45px); color:#f3d598a0; }
.cal-dg .cal-dg-arte-inimigo img { position:absolute; inset:0; width:100%; height:100%; object-fit:contain; box-sizing:border-box; padding:5px; }
.cal-dg .cal-dg-arte-inimigo img[data-cal-centralizado] { right:auto; bottom:auto; max-width:none; max-height:none; padding:0; object-fit:fill; }
.cal-dg .cal-dg-arte-inimigo:not(:has(img[data-carregado])) img, .cal-dg .cal-dg-arte-inimigo:has(img[data-carregado]) > span { visibility:hidden; }
.cal-dg .cal-dg-inimigo-info { display:grid; align-content:start; gap:2px; padding:6px; overflow-wrap:anywhere; }
.cal-dg .cal-dg-inimigo-info > b { color:#fff5df; font-size:clamp(11px,1.25vw,15px); line-height:1.22; }
.cal-dg .cal-dg-inimigo-info > small { color:var(--cal-el,#e7d6f0); }
.cal-dg .cal-dg-inimigo-info .cal-dg-chefe { color:#ffd58c; font-weight:750; }
@media (max-width:1050px) { .cal-dg .cal-dg-layout { grid-template-columns:minmax(0,.74fr) minmax(0,1.35fr); grid-template-areas:"locais andar" "locais inimigos"; } }

.cal-dg article,.cal-dg aside,.cal-dg .cal-dg-loja { min-width:0; background:#171525e8; border:1px solid #a98b5d55; padding:9px; border-radius:10px; }
.cal-dg .cal-dg-filtros { margin-top:7px; display:flex; gap:4px; overflow-x:auto; padding:2px 2px 5px; }
.cal-dg button { min-height:36px; min-width:0; padding:4px 7px; overflow-wrap:anywhere; }
.cal-dg button.btn-sec { color:#f1e8f4; background:#262239; border:1px solid #857397; border-radius:7px; }
.cal-dg button.btn-pri { color:#2d1b24; background:linear-gradient(160deg,#ffe0a0,#c59862); border:1px solid #f2ce7d; border-radius:7px; }
.cal-dg button.btn-pri small { color:#392a3a; }
.cal-dg button:disabled { opacity:.55; cursor:not-allowed; }
.cal-dg button:focus-visible, .cal-dg summary:focus-visible { outline:2px solid #fff0b5; outline-offset:1px; }
.cal-dg .cal-dg-filtros button { display:inline-flex; align-items:center; gap:4px; flex:none; }
.cal-dg .cal-dg-filtros img { width:15px; height:15px; object-fit:contain; }
.cal-dg .cal-dg-locais { display:grid; grid-template-columns:repeat(auto-fit,minmax(min(100%,132px),1fr)); gap:5px; margin-top:4px; }
.cal-dg .cal-dg-local { text-align:left; line-height:1.25; display:grid; align-content:center; gap:2px; }
.cal-dg .cal-dg-local small { font-size:10px; }
.cal-dg .cal-dg-local[aria-pressed="true"] { box-shadow:0 0 0 1px #ffe6a0; }
.cal-dg .cal-dg-niveis { display:grid; grid-template-columns:repeat(auto-fit,minmax(43px,1fr)); gap:4px; margin:7px 0; }
.cal-dg .cal-dg-nv { font-size:11px; }
.cal-dg .cal-dg-nv[data-bloqueado] { opacity:.7; }
.cal-dg .cal-dg-acoes,.cal-dg .cal-dg-compras { display:flex; flex-wrap:wrap; gap:5px; margin-top:7px; }
.cal-dg .cal-dg-premios { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:5px; margin:7px 0; }
.cal-dg .cal-dg-premios > div,.cal-dg .cal-dg-raridades > div { padding:5px 7px; background:#242239; border-radius:6px; }
.cal-dg dt { font-size:11px; }
.cal-dg dd { color:#ffe3ad; font-size:14px; font-weight:700; font-variant-numeric:tabular-nums; }
.cal-dg .cal-dg-raridades { margin-top:5px; display:grid; grid-template-columns:repeat(auto-fit,minmax(72px,1fr)); gap:4px; }
.cal-dg .cal-dg-raridades small { display:block; }
.cal-dg .cal-dg-loja { margin-top:8px; }
.cal-dg .cal-dg-revelacao { display:flex; flex-wrap:wrap; align-items:center; gap:8px; padding:8px; border:1px solid var(--cal-rar); border-radius:10px; background:radial-gradient(ellipse at left, #413643, #1d1829 70%); color:var(--cal-rar); }
.cal-dg .cal-dg-revelacao img { width:58px; height:58px; object-fit:contain; }
.cal-dg .cal-dg-revelacao small { display:block; color:#eee3e8; }
.cal-dg .cal-dg-revelacao button { min-height:44px; margin-left:auto; }
@media (prefers-reduced-motion:no-preference) {
  .cal-dg .cal-dg-revelacao img { animation:cal-dg-revelar 480ms ease-out both; }
  @keyframes cal-dg-revelar { from { opacity:0; transform:scale(.65); filter:brightness(1.7); } to { opacity:1; transform:scale(1); filter:none; } }
}
@media (pointer:coarse) { .cal-dg button { min-height:44px; } }
@media (max-width:900px) { .cal-dg .cal-dg-locais { max-height:clamp(145px,52dvh,260px); overflow:auto; padding:2px 4px 2px 2px; scrollbar-color:#8d79a8 transparent; } }
/* Vitrine de duas colunas baseada na arte revisada. Os comandos continuam nativos. */
#modal-exp[data-tela="calaboucos"] .cal-dg{--cal-ouro:#f6ebd4;--cal-mudo:#c4d3e3;
 background:linear-gradient(110deg,#0a1726a8,#0a14266b),url('../../../assets/confusion/interface/calaboucos/vitrine/fundo.webp') center / cover,#101a29;border-color:#4c7086}
#modal-exp[data-tela="calaboucos"] .cal-dg :is(article,aside){background:#101d30ed;border-color:#487489;padding:clamp(6px,1.15vw,16px)}
.cal-dg .cal-dg-banner{background:none;min-height:0;align-items:center;border:0;padding:3px 2px 5px}
.cal-dg .cal-dg-layout{grid-template-columns:minmax(0,.87fr) minmax(0,1fr);grid-template-areas:"locais andar";gap:clamp(5px,1.2vw,16px)}
.cal-dg .cal-dg-filtros{flex-wrap:wrap;gap:3px}
.cal-dg .cal-dg-filtros button{min-height:28px;padding:2px 5px}
.cal-dg .cal-dg-locais{grid-template-columns:repeat(3,minmax(0,1fr));max-height:none;overflow:visible}
.cal-dg .cal-dg-local:is(.btn-sec,.btn-pri),.cal-dg .cal-dg-local-hero{background:linear-gradient(0deg,#0c1529f5,#0f21365c),var(--cal-local) center / cover,#132742;color:#fff6dd;border:1px solid #4d8b9d;text-shadow:0 1px 3px #01060f}
.cal-dg .cal-dg-local:is(.btn-sec,.btn-pri){min-height:clamp(72px,11vw,130px);align-content:end;padding:5px;box-sizing:border-box}
.cal-dg .cal-dg-local:is(.btn-sec,.btn-pri) small{color:#d5e8ee}
.cal-dg .cal-dg-local[aria-pressed="true"]{box-shadow:inset 0 0 0 1px #91eaf3}
.cal-dg .cal-dg-local-hero{border-radius:7px;min-height:58px;padding:5px 8px;box-sizing:border-box}
.cal-dg .cal-dg-local-hero :is(img,.icone-elemento), .cal-dg .cal-dg-inimigo-info .icone-elemento{height:13px;width:13px}
.cal-dg .cal-dg-niveis{grid-template-columns:repeat(7,minmax(0,1fr));gap:3px}
.cal-dg .cal-dg-nv{min-height:29px;padding:2px}
.cal-dg .cal-dg-grade-inimigos{margin:3px 0 8px}
.cal-dg .cal-dg-inimigo{display:grid;grid-template-columns:clamp(29px,4.35vw,63px) minmax(0,1fr);align-items:center;background:#1c3047;border-color:#3a6177}
.cal-dg .cal-dg-arte-inimigo{background:transparent}
.cal-dg .cal-dg-inimigo-info{padding:3px;gap:1px}
.cal-dg .cal-dg-chances{border-top:1px solid #487489;margin-top:4px;padding:4px 1px;color:#ceecf6;font-size:11px}
.cal-dg .cal-dg-chances summary{cursor:pointer}
.cal-dg .cal-dg-premios{grid-template-columns:repeat(3,minmax(0,1fr));gap:3px;margin:4px 0}
.cal-dg :is(.cal-dg-premios,.cal-dg-raridades)>div{background:#1a2d43}
.cal-dg .cal-dg-andar .btn-pri,.cal-dg .cal-dg-filtros .btn-pri{background:#254f62;color:#effcff;border-color:#89cbd8}
@media (orientation:landscape) and (max-height:480px){
 #modal-exp[data-tela="calaboucos"] .cal-dg{padding:4px}
 .cal-dg .cal-dg-banner h3{font-size:16px}
 .cal-dg .cal-dg-banner p,.cal-dg .cal-dg-catalogo>p{display:none}
 .cal-dg .cal-dg-saldo{font-size:10px;padding:2px 4px}
 .cal-dg .cal-dg-layout{margin-top:2px}
 .cal-dg .cal-dg-local:is(.btn-sec,.btn-pri){min-height:44px;font-size:9px;padding:2px}
 .cal-dg .cal-dg-local small{font-size:8px;line-height:1.12}
 .cal-dg .cal-dg-filtros button{min-height:22px;font-size:8px;gap:2px;padding:1px 3px}
 .cal-dg .cal-dg-filtros img{width:10px;height:10px}
 .cal-dg .cal-dg-local-hero{min-height:31px;padding:3px 4px}
 .cal-dg .cal-dg-local-hero div>small{display:none}
 .cal-dg .cal-dg-local-hero h4{font-size:11px}
 .cal-dg .cal-dg-local-hero div>div{font-size:9px}
 .cal-dg .cal-dg-niveis{margin:3px 0}
 .cal-dg .cal-dg-nv{min-height:28px;font-size:9px}
 .cal-dg .cal-dg-inimigos h4,.cal-dg .cal-dg-andar h5{font-size:10px}
 .cal-dg .cal-dg-grade-inimigos{gap:3px;margin:2px 0 4px}
 .cal-dg .cal-dg-inimigo-info>b,.cal-dg .cal-dg-inimigo-info>small{font-size:8px;line-height:1.1}
 .cal-dg .cal-dg-premios>div{padding:3px}
 .cal-dg :is(dt,dd){font-size:8px}
 .cal-dg .cal-dg-andar{display:flex;flex-direction:column}
 .cal-dg .cal-dg-andar .cal-dg-acoes{margin:3px 0;gap:3px}
 .cal-dg .cal-dg-arte-inimigo{max-height:35px}
 .cal-dg .cal-dg-inimigo{grid-template-columns:clamp(24px,4vw,38px) minmax(0,1fr)}
 .cal-dg .cal-dg-inimigo-info .icone-elemento{width:9px;height:9px}
 .cal-dg .cal-dg-acoes .btn-pri{min-height:34px}
 .cal-dg .cal-dg-acoes .btn-sec{min-height:30px}
 .cal-dg .cal-dg-acoes button{font-size:9px}
}
@media (orientation:portrait) and (max-width:680px){
 .cal-dg .cal-dg-layout{grid-template-columns:minmax(0,1fr);grid-template-areas:"locais" "andar"}
}
`;

const CSS_ALTAR = `
.cal-dg-loja.cal-altar-ametista {
  background: #160c29;
  border-color: #a98bde;
}
.cal-altar-ametista-arte {
  position: relative;
  overflow: hidden;
  height: clamp(118px, 31vw, 248px);
  margin-bottom: 10px;
  border-radius: 8px;
  background: #160c29 url(../../../assets/confusion/interface/reliquias/altar-ametista-otimizado.webp) center 57% / cover;
}
.cal-altar-ametista .cal-dg-revelacao {
  box-shadow: inset 0 0 24px #a16de15c;
}
.cal-altar-ametista-arte.ativo::after {
  content: '';
  position: absolute;
  inset: 0;
  background: radial-gradient(ellipse at 50% 58%, #f1d5ffb0, #a052e54d 19%, transparent 40%);
}
@media (prefers-reduced-motion: no-preference) {
  .cal-altar-ametista-arte.ativo::after {
    animation: cal-ametista-invocar 800ms ease-out both;
  }
  .cal-altar-ametista .cal-dg-revelacao {
    animation: cal-ametista-revelar 520ms ease-out both;
  }
  @keyframes cal-ametista-invocar {
    0% { opacity: 0; transform: translateY(20%) scale(.4); }
    40% { opacity: 1; }
    100% { opacity: 0; transform: translateY(-18%) scale(1.25); }
  }
  @keyframes cal-ametista-revelar {
    from { opacity: .45; transform: translateY(8px); }
    to { opacity: 1; transform: translateY(0); }
  }
}
`;

function instalarEstiloCalabouco(id, css, antesId) {
  const doc = globalThis.document;
  if (!doc?.head?.insertBefore || doc.getElementById(id)) return;
  const estilo = doc.createElement('style');
  estilo.id = id;
  estilo.textContent = css;
  // Se o Altar foi aberto primeiro pela Bolsa, o estilo geral ainda vem antes do dele.
  doc.head.insertBefore(estilo, antesId ? doc.getElementById(antesId) : null);
}

// Usado tanto no Calabouço quanto no atalho "Invocar relíquias".
export function renderizarAltarAmetista(save, st, cal) {
  instalarEstiloCalabouco('estilo-altar-ametista', CSS_ALTAR);
  const c = calaboucosDe(save);
  const bolsa = reliquiasDe(save);
  const preco = CALABOUCOS_CFG.custoInvocacaoReliquia;
  const faltam = Math.max(0, preco - c.moedas);
  const recebida = st.ultimaInvocacao?.calId === cal.id ? st.ultimaInvocacao.reliquia : null;
  const lotada = bolsa.bolsa.length >= bolsa.capacidade;
  return `<section class="cal-dg-loja cal-altar-ametista" aria-label="Altar Ametista · Invocação de relíquias">
      <div class="cal-altar-ametista-arte${recebida ? ' ativo' : ''}" aria-hidden="true"></div>
      <header><h4>Altar Ametista · ${esc(cal.nome)}</h4><b>${preco.toLocaleString('pt-BR')} moedas de calabouço</b></header>
      <p>Escolha o conjunto. O elemento do local e a peça são sorteados. A relíquia começa em +0. Não é preciso desbloquear o combate.</p>
      <p data-cal-invocacao-chances>${Object.entries(PESOS_INVOCACAO_RELIQUIA).map(([rar, peso]) => `${pct(peso / 100)} ${RAR[rar]}`).join(' · ')}</p>
      <p tabindex="-1" data-cal-saldo-altar>${faltam === 1 ? 'Falta 1 moeda.' : faltam ? `Faltam ${faltam.toLocaleString('pt-BR')} moedas.` : 'Saldo suficiente.'} ${lotada ? 'Bolsa de relíquias cheia.' : ''}</p>
      ${recebida ? `<div class="cal-dg-revelacao" style="--cal-rar:${COR_RELIQUIA[recebida.raridade]}">
        <img src="../../../assets/confusion/interface/feedback-rodada/icones-loot/raridades/${esc(recebida.parte)}-${esc(recebida.raridade)}.png" alt="" onerror="this.hidden=true">
        <div role="status"><strong>${ICO_RELIQUIA[recebida.parte] || ''} ${esc(PARTES_RELIQUIA[recebida.parte]?.nome || recebida.parte)} ${esc(RAR[recebida.raridade])} +0</strong><small>${esc(nomeConjunto(recebida.conjunto))} · ${esc(nomeEl(recebida.elemento))} · Enviada à bolsa</small></div>
        <button type="button" class="btn-sec" data-cal-fechar-invocacao="sim">Concluir</button></div>` : ''}
      <div class="cal-dg-compras">${cal.conjuntos.map((conj) => `<button type="button" class="btn-sec" data-cal-invocar="${cal.id}:${esc(conj)}" ${faltam || lotada || recebida ? 'disabled' : ''}>Invocar · ${esc(nomeConjunto(conj))}</button>`).join('')}</div>
    </section>`;
}

const locaisNoFiltro = (elemento) => ELEMENTOS.includes(elemento)
  ? CALABOUCOS_CATALOGO.filter((local) => local.elementos.includes(elemento))
  : CALABOUCOS_CATALOGO;
const localSelecionado = (st, locais) => locais.find((local) => local.id === st.calId) || locais[0];
const andarSelecionado = (st, maior) => Math.max(1, Math.min(CALABOUCOS_CFG.maxNiveis, st.nivel || maior + 1));

function selecionarLocal(save, st, anterior, proximo) {
  st.calId = proximo.id;
  if (anterior?.id === proximo.id) return;
  const maior = Number(calaboucosDe(save).maiorNivel[proximo.id]) || 0;
  st.nivel = Math.min(CALABOUCOS_CFG.maxNiveis, maior + 1);
}

export function renderizarPainelCalaboucos(save, st) {
  instalarEstiloCalabouco('estilo-calaboucos', CSS, 'estilo-altar-ametista');
  observarRetratosCalaboucos();
  const c = calaboucosDe(save);
  const elFiltro = ELEMENTOS.includes(st.elementoFiltro) ? st.elementoFiltro : 'todos';
  const locais = locaisNoFiltro(elFiltro);
  const cal = localSelecionado(st, locais);
  const bloqueioLocal = bloqueioCalabouco(save, cal.id);
  const maior = Number(c.maiorNivel[cal.id]) || 0;
  const nvSel = andarSelecionado(st, maior);
  const nvDef = cal.niveis[nvSel - 1];
  const desbl = nivelCalaboucoDesbloqueado(save, cal.id, nvSel);
  const rapidaOk = podeBatalhaRapidaCalabouco(save, cal.id, nvSel);
  reliquiasDe(save);
  const gateVagas = verificarVagasReliquias(save);
  const requisitoAcao = bloqueioLocal || (!desbl ? `Vença o andar ${nvSel - 1} para liberar este andar.`
    : !gateVagas.ok ? gateVagas.motivo
      : !rapidaOk ? 'Vença este andar com todos vivos para liberar a batalha rápida.' : '');
  const textoPecas = gateVagas.ok
    ? `1 garantida · ${pct(chanceSegundaReliquiaCalabouco(save))} de chance de uma segunda`
    : gateVagas.livres === 0 ? 'Bolsa cheia · libere espaço para receber relíquias.'
      : `Libere mais ${gateVagas.faltam} ${gateVagas.faltam === 1 ? 'vaga' : 'vagas'} antes de lutar.`;
  const pesosRaridade = pesosRaridadeRecompensaCalabouco(nvSel, bonusDropRaroCacador(save));
  const soma = Object.values(pesosRaridade).reduce((total, p) => total + p, 0);
  const filtro = (el, nome) => `<button type="button" class="${elFiltro === el ? 'btn-pri' : 'btn-sec'}" data-cal-filtro-el="${el}" aria-pressed="${elFiltro === el}">${el !== 'todos' ? `<img src="${icoEl(el)}" alt="" loading="lazy" onerror="this.hidden=true">` : ''}${esc(nome)}</button>`;

  return `<section class="cal-dg" aria-label="Calabouços de Relíquias">
    <header class="cal-dg-banner"><div><h3>Calabouços de Relíquias</h3><p>${CALABOUCOS_CATALOGO.length} locais · ${ELEMENTOS.length} elementos · ${CALABOUCOS_CFG.maxNiveis} andares por local</p></div>
      <strong class="cal-dg-saldo">🪙 ${c.moedas.toLocaleString('pt-BR')} moedas de calabouço</strong></header>
    <div class="cal-dg-layout">
      <aside class="cal-dg-catalogo" aria-label="Locais e filtros">
        <h4>Escolha um local</h4><p>Vários elementos podem levar ao mesmo local. O filtro não muda os elementos sorteados.</p>
        <div class="cal-dg-filtros" role="group" aria-label="Filtrar locais por elemento">${filtro('todos','Todos')} ${ELEMENTOS.map((el) => filtro(el,nomeEl(el))).join('')}</div>
        <div class="cal-dg-locais">${locais.map((x) => `<button type="button" class="cal-dg-local ${x.id === cal.id ? 'btn-pri' : 'btn-sec'}" data-cal-id="${esc(x.id)}" aria-pressed="${x.id === cal.id}" style="--cal-local:url('${arteLocal(x.id)}')">
          <strong>${esc(x.nome)}</strong><small>${esc(x.elementos.map(nomeEl).join(' · '))}</small><small>${bloqueioCalabouco(save, x.id) ? '🔒 Capítulo 8' : `${Number(c.maiorNivel[x.id]) || 0}/${CALABOUCOS_CFG.maxNiveis} andares vencidos`}</small></button>`).join('')}</div>
      </aside>
      <article class="cal-dg-andar" aria-label="Andar e recompensas">
        <header class="cal-dg-local-hero" style="--cal-local:url('${arteLocal(cal.id)}')"><div><small>Local selecionado</small><h4>${esc(cal.nome)} · Andar ${nvSel}</h4><div>${cal.elementos.map((el) => marcaElementos(el)).join(' ')}</div></div>${!desbl ? '<span>🔒 Bloqueado</span>' : ''}</header>
        <div class="cal-dg-niveis" role="group" aria-label="Escolher andar">${cal.niveis.map((n) => {
          const aberto = nivelCalaboucoDesbloqueado(save, cal.id, n.nivel);
          const rapido = podeBatalhaRapidaCalabouco(save, cal.id, n.nivel);
          return `<button type="button" class="cal-dg-nv ${n.nivel === nvSel ? 'btn-pri' : 'btn-sec'}" data-cal-nv="${n.nivel}" aria-pressed="${n.nivel === nvSel}" aria-label="Andar ${n.nivel}${!aberto ? ', bloqueado' : rapido ? ', batalha rápida disponível' : ''}" ${aberto ? '' : 'data-bloqueado'}>${n.nivel}${rapido ? ' ⏩' : aberto ? '' : ' 🔒'}</button>`;
        }).join('')}</div>
        <div class="cal-dg-acoes">
          <button type="button" class="btn-pri" data-cal-lutar="${cal.id}:${nvSel}" ${desbl && gateVagas.ok ? '' : 'disabled'}>⚔️ Lutar · Andar ${nvSel}</button>
          <button type="button" class="btn-sec" data-cal-rapida="${cal.id}:${nvSel}" ${rapidaOk && gateVagas.ok ? '' : 'disabled'}>⏩ Rápida</button>
          ${!gateVagas.ok ? `<button type="button" class="btn-sec" data-cal-liberar-vagas>🎒 Liberar espaço (${gateVagas.livres}/5 livres)</button>` : ''}
          ${desbl && !bloqueioLocal && maior >= nvSel ? `<button type="button" class="btn-sec cal-dg-antes-repetir" data-cal-repetir-antes="${cal.id}:${nvSel}" aria-label="Repetição automática" aria-pressed="${repeticaoCal.preparada(`${cal.id}:${nvSel}`, save)}" title="Só começa ao tocar em Lutar. Recomeça este andar após cada vitória.">${textoRepeticaoAntes(repeticaoCal.preparada(`${cal.id}:${nvSel}`, save))}</button>` : ''}
          ${typeof regrasExpansao.autoFormarParaFase === 'function' ? `<button type="button" class="btn-sec" data-cal-auto-formar="${cal.id}:${nvSel}" ${bloqueioLocal ? 'disabled' : ''}>✨ Auto formar</button>` : ''}
        </div>
      <section class="cal-dg-inimigos" aria-label="Inimigos deste andar">
        <h4>Inimigos do andar · ${nvSel}</h4>
        ${desbl ? `<ul class="cal-dg-grade-inimigos">${previaInimigosCalabouco(nvDef.inimigos).map((i) => {
          const elemento = apresentacaoElemento(i.elemento);
          return `<li class="cal-dg-inimigo" ${i.chefe ? 'data-chefe' : ''} style="--cal-el:${elemento.cor}">
            <span class="cal-dg-arte-inimigo" aria-hidden="true"><span>${i.chefe ? '♛' : '✦'}</span>
              ${i.retrato ? `<img src="../../../${esc(i.retrato)}" alt="" loading="lazy" decoding="async" data-cal-retrato onerror="this.remove()">` : ''}</span>
            <div class="cal-dg-inimigo-info"><b>${esc(i.nome)}</b><small>Nv. ${esc(i.nivel)} · ${marcaElementos(i.elemento)}</small>${i.chefe ? '<small class="cal-dg-chefe">Chefe</small>' : ''}</div>
          </li>`;
        }).join('')}</ul>` : `<p>${esc(bloqueioLocal || 'Desbloqueie este andar para ver os inimigos.')}</p>`}
      </section>
        <h5>Recompensas por vitória</h5>
        <dl class="cal-dg-premios"><div><dt>Moedas de calabouço</dt><dd data-cal-moedas-vitoria>+${moedasPorVitoriaCalabouco(nvSel)}</dd></div><div><dt>Ouro</dt><dd data-cal-ouro-vitoria>+${ouroPorVitoriaCalabouco(save, nvSel)}</dd></div><div><dt>Peças de relíquia</dt><dd>${textoPecas}</dd></div><div><dt>Mítica por peça · só na vitória jogada</dt><dd>${pct(CALABOUCOS_CFG.chanceMiticaVitoria)}</dd></div></dl>
        <details class="cal-dg-chances"><summary>Elementos, conjuntos e chances por raridade</summary>
        <p>Os elementos têm a mesma chance entre: <strong>${esc(cal.elementos.map(nomeEl).join(', '))}</strong>.</p>
        <p>Conjuntos possíveis: <strong>${esc(cal.conjuntos.map(nomeConjunto).join(', '))}</strong>. As peças começam em <strong>+0</strong> e precisam de espaço na bolsa.</p>
        <dl class="cal-dg-raridades" aria-label="Chances de raridade por peça">${Object.entries(pesosRaridade).map(([rar, peso]) =>
          `<div><dt>${RAR[rar] || esc(rar)}</dt><dd>${pct(peso / soma * (1 - CALABOUCOS_CFG.chanceMiticaVitoria))}<small>Limite de melhoria: +${nivelMaximoReliquia(rar)}</small></dd></div>`).join('')}
          <div><dt>Mítica</dt><dd>${pct(CALABOUCOS_CFG.chanceMiticaVitoria)}<small>Só na vitória jogada · +${nivelMaximoReliquia('mitica')}</small></dd></div></dl>
        <p>Na Batalha Rápida, as chances das outras raridades são proporcionais, sem Mítica. Ovos Shiny só podem cair em batalhas jogadas.</p>
        </details>
        ${requisitoAcao ? `<p role="status" data-cal-requisito-acao>${esc(requisitoAcao)}</p>` : ''}
      </article>
    </div>
    ${renderizarAltarAmetista(save, st, cal)}
  </section>`;
}

export function tratarCliqueAltarAmetista(d, { save, salvar, mostrarToast, st, renderSelecao, aoRevelar }) {
  if (d.calFecharInvocacao) {
    const anterior = st.ultimaInvocacao;
    st.ultimaInvocacao = null;
    if (anterior) renderSelecao('data-cal-invocar', `${anterior.calId}:${anterior.reliquia.conjunto}`);
    return true;
  }
  if (d.calInvocar) {
    const [cid, conj] = d.calInvocar.split(':');
    if (st.ultimaInvocacao?.calId === cid) return true;
    const r = invocarReliquiaCalabouco(save, cid, conj);
    if (r.ok) {
      st.ultimaInvocacao = { calId: cid, reliquia: r.reliquia };
      salvar();
      renderSelecao('data-cal-fechar-invocacao', 'sim');
      aoRevelar?.();
    } else mostrarToast(r.motivo || 'Não foi possível invocar.');
    return true;
  }
  return false;
}

function avisarBolsaCheiaCalabouco(ctx) {
  repeticaoCal.parar();
  const { save, salvar, render, mostrarToast } = ctx;
  abrirExpansaoBolsaReliquias({
    save, salvar, render, mostrarToast,
    minimoLivre: 5,
    abrirBolsa: () => globalThis.regiaoExp?.abrir?.('reliquias', 0, 'calaboucos', { voltarAlertaLotacaoCalabouco: true }),
    abrirFusao: () => abrirFusaoReliquias({ save, salvar, render, getSave: () => globalThis.regiao1?.save?.() || save }),
  });
}

export function acoesResultadoCalabouco(save, cid, nv, { venceu = false, rapida = false } = {}) {
  const vagas = verificarVagasReliquias(save);
  const liberado = vagas.ok && !bloqueioCalabouco(save, cid);
  return {
    proxima: Boolean(!rapida && venceu && liberado && nv < CALABOUCOS_CFG.maxNiveis
      && nivelCalaboucoDesbloqueado(save, cid, nv + 1)),
    repetir: Boolean(liberado && (rapida ? podeBatalhaRapidaCalabouco(save, cid, nv)
      : nivelCalaboucoDesbloqueado(save, cid, nv))),
    aviso: vagas.ok ? '' : vagas.motivo,
  };
}

export function andarAposResultadoCalabouco(save, nv, venceu) {
  // O loot pode preencher as vagas exigidas para entrar no próximo andar.
  return venceu && verificarVagasReliquias(save).ok ? Math.min(CALABOUCOS_CFG.maxNiveis, nv + 1) : nv;
}

export function focarRetornoResultadoCalabouco() {
  const painel = globalThis.document?.querySelector('#modal-exp.aberto[data-tela="calaboucos"]');
  const alvo = painel?.querySelector('[data-cal-liberar-vagas]:enabled')
    ?? painel?.querySelector('[data-cal-nv][aria-pressed="true"]:enabled')
    ?? painel?.querySelector('#exp-fechar');
  alvo?.focus();
}

function renderPreservandoChancesCalabouco(render) {
  const seletorChances = '.cal-dg .cal-dg-chances';
  const chancesAbertas = globalThis.document?.querySelector(seletorChances)?.open;
  render();
  if (chancesAbertas) {
    const chances = globalThis.document?.querySelector(seletorChances);
    if (chances) chances.open = true;
  }
}

export function tratarCliqueCalaboucos(d, ctx) {
  const { save, salvar, mostrarToast, render, tela, batalhaBloqueando, aliadosDoSave, st } = ctx;
  if (d.calRepetirAntes) {
    const [cid, nvStr] = d.calRepetirAntes.split(':');
    const nv = Number(nvStr);
    const vencido = (Number(calaboucosDe(save).maiorNivel[cid]) || 0) >= nv;
    if (vencido && nivelCalaboucoDesbloqueado(save, cid, nv) && !bloqueioCalabouco(save, cid)) repeticaoCal.alternar(d.calRepetirAntes, save);
    return true;
  }
  // Qualquer outra ação no painel desliga a repetição preparada, como na Mini.
  if (!d.calLutar) repeticaoCal.parar();
  if (d.calLiberarVagas !== undefined) { avisarBolsaCheiaCalabouco(ctx); return true; }
  function renderSelecao(atributo, valor) {
    renderPreservandoChancesCalabouco(render);
    const campo = globalThis.document?.querySelector(`.cal-dg [${atributo}="${valor}"]`);
    if (atributo === 'data-cal-invocar' && (!campo || campo.disabled)) {
      globalThis.document?.querySelector('.cal-dg [data-cal-saldo-altar]')?.focus();
      return;
    }
    if (!campo) return;
    campo.focus({ preventScroll: true });
    const rolarHorizontal = atributo === 'data-cal-filtro-el';
    const rolarVertical = atributo === 'data-cal-id';
    if (!rolarHorizontal && !rolarVertical) return;
    const lista = campo.parentElement;
    const a = campo.getBoundingClientRect(), b = lista.getBoundingClientRect();
    if (rolarHorizontal) {
      if (a.left < b.left) lista.scrollLeft += a.left - b.left;
      else if (a.right > b.right) lista.scrollLeft += a.right - b.right;
    } else {
      if (a.top < b.top) lista.scrollTop += a.top - b.top;
      else if (a.bottom > b.bottom) lista.scrollTop += a.bottom - b.bottom;
    }
  }
  if (d.calFiltroEl) {
    const anterior = localSelecionado(st, locaisNoFiltro(st.elementoFiltro));
    st.elementoFiltro = d.calFiltroEl;
    const proximo = localSelecionado({ calId: anterior.id }, locaisNoFiltro(st.elementoFiltro));
    selecionarLocal(save, st, anterior, proximo);
    renderSelecao('data-cal-filtro-el', d.calFiltroEl);
    return true;
  }
  if (d.calId) {
    const visiveis = locaisNoFiltro(st.elementoFiltro);
    const proximo = visiveis.find((local) => local.id === d.calId);
    if (!proximo) return true;
    selecionarLocal(save, st, localSelecionado(st, visiveis), proximo);
    renderSelecao('data-cal-id', d.calId);
    return true;
  }
  if (d.calNv) {
    const local = localSelecionado(st, locaisNoFiltro(st.elementoFiltro));
    const maior = Number(calaboucosDe(save).maiorNivel[local.id]) || 0;
    const anterior = andarSelecionado(st, maior);
    st.nivel = Number(d.calNv);
    if (st.nivel !== anterior) renderSelecao('data-cal-nv', st.nivel);
    return true;
  }
  if (tratarCliqueAltarAmetista(d, { save, salvar, mostrarToast, st, renderSelecao,
    aoRevelar: () => globalThis.document?.querySelector('.cal-dg-revelacao')?.scrollIntoView({ block: 'nearest' }),
  })) return true;
  if (d.calRapida) {
    const [cid, nvStr] = d.calRapida.split(':');
    const nv = Number(nvStr);
    const cal = CALABOUCOS_POR_ID[cid];
    const antesXp = capturarXpDaBatalha(save);
    const r = batalhaRapidaCalabouco(save, cid, nv);
    const xpParticipantes = medirXpDaBatalha(save, antesXp);
    if (r.ok) {
      salvar();
      renderPreservandoChancesCalabouco(render);
      const acoes = acoesResultadoCalabouco(save, cid, nv, { venceu: true, rapida: true });
      mostrarResultadoBatalha({
        titulo: `⚡ ${cal?.nome || 'Calabouço'} · Nv.${nv}`,
        subtitulo: acoes.aviso || 'Batalha rápida concluída',
        venceu: true,
        rapida: true,
        origem: 'calabouco',
        save,
        premios: premiosVisiveisCalabouco(r.premios),
        xpParticipantes,
        podeRepetir: acoes.repetir,
        onRepetir: () => tratarCliqueCalaboucos({ calRapida: `${cid}:${nv}` }, ctx),
        rotuloVoltar: '🏰 Voltar',
        onVoltar: focarRetornoResultadoCalabouco,
      });
    } else if (r.lotada) avisarBolsaCheiaCalabouco(ctx);
    else mostrarToast(r.motivo || 'Batalha rápida indisponível.');
    return true;
  }
  if (d.calAutoFormar) {
    const [cid, nvStr] = d.calAutoFormar.split(':');
    const nivel = CALABOUCOS_POR_ID[cid]?.niveis?.[Number(nvStr) - 1];
    if (!nivel || typeof regrasExpansao.autoFormarParaFase !== 'function') return true;
    const resultado = regrasExpansao.autoFormarParaFase(save, nivel);
    if (resultado.ok) { salvar(); mostrarToast('Formação ajustada para este nível.'); }
    else mostrarToast(resultado.motivo || 'Não foi possível formar a equipe.');
    renderSelecao('data-cal-auto-formar', `${cid}:${Number(nvStr)}`);
    return true;
  }
  if (d.calLutar) return iniciarLutaCalabouco(d.calLutar, ctx, { repetirAuto: repeticaoCal.preparada(d.calLutar, save) });
  return false;
}

// ---- Luta e resultado (menu global de pós-batalha) ----
export function premiosVisiveisCalabouco(premios) {
  const semVaga = Object.entries(premios?.reliquiasSemVaga || {});
  if (!semVaga.length) return premios;
  const detalhes = semVaga.map(([raridade, qtd]) => `${qtd}× ${RAR[raridade] || raridade}`).join(' · ');
  const aviso = `Bolsa de Relíquias cheia: não recebidas (${detalhes}). Libere espaço antes da próxima vitória.`;
  return { ...premios, extras: [...(premios.extras || []), aviso] };
}

const textoRepeticaoAntes = (ativo) => `🔁 Repetição automática: ${ativo ? 'Ligada' : 'Desligada'}`;
let ctxRepeticao = null;

function pintarRepeticaoAntes() {
  const doc = globalThis.document;
  if (!doc) return;
  const save = repeticaoCal.ativa?.save;
  for (const botao of doc.querySelectorAll('[data-cal-repetir-antes]')) {
    const ativo = Boolean(save && repeticaoCal.preparada(botao.dataset.calRepetirAntes, save));
    botao.setAttribute('aria-pressed', String(ativo));
    botao.textContent = textoRepeticaoAntes(ativo);
  }
}

function repeticaoCalPodeContinuar(save, contaUid) {
  const doc = globalThis.document;
  if (!doc) return false;
  if (doc.querySelector('#conta-gate.vis, #modal-config.aberto')) return false;
  // No jogo, o painel vive no #modal-exp; repetir só enquanto ele mostra os Calabouços.
  const modal = doc.getElementById('modal-exp');
  if (modal && (!modal.classList.contains('aberto') || modal.inert || modal.dataset.tela !== 'calaboucos')) return false;
  const saveAtual = globalThis.regiao1?.save?.();
  if (saveAtual && saveAtual !== save) return false;
  return save?.conta?.uid === contaUid;
}

export const repeticaoCal = criarRepeticaoAuto({
  podeContinuar: repeticaoCalPodeContinuar,
  iniciar: (chave) => Boolean(ctxRepeticao && iniciarLutaCalabouco(chave, ctxRepeticao, { repetirAuto: true }) === 'iniciou'),
  aoMudar: pintarRepeticaoAntes,
});

export function estatisticasComArte(resumo, aliados) {
  return resumo?.estatisticas?.map((stat) => {
    // O id de arena a0..a3 segue a ordem do snapshot da formação inicial.
    const entrada = aliados[Number(/^a(\d+)$/.exec(stat.id || '')?.[1])];
    const arte = stat.domador ? retratoDomadorResultado(stat.id) : entrada?.arteVisual || entrada?.arte || ARTE_DA_ESPECIE[stat.nome] || (stat.nome ? `assets/monsters/${String(stat.nome).toLowerCase()}/sprite-front.png` : '');
    return { ...stat, arte: arte ? `../../../${arte}` : '', artePropriaShiny: entrada?.artePropriaShiny === true };
  });
}

// Retorna 'iniciou' quando a luta abriu; true quando o clique foi tratado sem abrir.
function iniciarLutaCalabouco(chave, ctx, { repetirAuto = false } = {}) {
  const { save, salvar, mostrarToast, render, tela, batalhaBloqueando, aliadosDoSave, st } = ctx;
  if (!repetirAuto) repeticaoCal.parar();
  if (batalhaBloqueando?.()) { mostrarToast('Já existe uma batalha em andamento.'); return true; }
  const [cid, nvStr] = chave.split(':');
  const nv = Number(nvStr);
  // Chefe shiny só na repetição de nível já vencido (DESIGN_SHINY.md).
  const nivelJaVencido = (Number(save?.idle?.calaboucos?.maiorNivel?.[cid]) || 0) >= nv;
  const ini = iniciarCalaboucoNivel(save, cid, nv);
  if (!ini.ok) {
    repeticaoCal.parar();
    if (ini.lotada) avisarBolsaCheiaCalabouco(ctx);
    else mostrarToast(ini.motivo || 'Não foi possível iniciar o calabouço.');
    render();
    return true;
  }
  ctxRepeticao = ctx;
  st.nivel = nv; // Repetir pelo resultado pode iniciar o andar anterior ao selecionado.
  salvar();
  render();
  const aliados = aliadosDoSave();
  const contaUidDaLuta = save.conta?.uid;
  tela.abrir({
    titulo: `${ini.calabouco.nome} · Nv.${nv}`,
    sub: `Calabouço de Relíquias`,
    arena: ARENA_FALLBACK,
    aliados,
    inimigos: ini.nivel.inimigos,
    chefeRepeticao: nivelJaVencido,
    ritmo: 420,
    regiao: 1,
    save,
    // Igual à Campanha Mini: a arena abre direto o resultado global.
    resultadoDireto: true,
    autoContinuar: (b) => Boolean(b.fim) && !tela.minimizada?.(),
    onFim: (venceu, _f, eraMin, resumo) => {
      const saveAtual = globalThis.regiao1?.save?.();
      if ((saveAtual && saveAtual !== save) || save.conta?.uid !== contaUidDaLuta) { repeticaoCal.parar(); return; }
      if (resumo?.motivoFim === 'fuga') {
        repeticaoCal.parar();
        render();
        const doc = globalThis.document;
        const painel = doc?.querySelector('#modal-exp.aberto[data-tela="calaboucos"]');
        if (painel && !painel.inert && !doc.hidden && !doc.querySelector('#conta-gate.vis, #modal-config.aberto, dialog[open], #res-batalha-overlay')) {
          focarRetornoResultadoCalabouco();
        }
        return;
      }
      const antesXp = capturarXpDaBatalha(save, aliados);
      const res = concluirCalaboucoNivel(save, cid, nv, resumo || { venceu: Boolean(venceu), todosVivos: false }, { batalhaId: ini.batalhaId });
      salvar();
      const xpParticipantes = medirXpDaBatalha(save, antesXp);
      if (res.venceu) st.nivel = andarAposResultadoCalabouco(save, nv, res.venceu);
      render();
      mostrarResultadoCalabouco({ ctx, cal: ini.calabouco, cid, nv, res, minimizada: eraMin, estatisticas: estatisticasComArte(resumo, aliados), estatisticasInimigos: resumo?.estatisticasInimigos, xpParticipantes });
    },
  });
  return 'iniciou';
}

function mostrarResultadoCalabouco({ ctx, cal, cid, nv, res, minimizada, estatisticas, estatisticasInimigos, xpParticipantes }) {
  const { save } = ctx;
  const chave = `${cid}:${nv}`;
  const venceu = Boolean(res.venceu);
  const acoes = acoesResultadoCalabouco(save, cid, nv, { venceu });
  const liberarRepeticao = venceu && acoes.repetir;
  if (!liberarRepeticao || minimizada || !repeticaoCal.preparada(chave, save)) repeticaoCal.parar();
  let suspenderAutoProxima;
  const overlay = mostrarResultadoBatalha({
    origem: 'calabouco',
    titulo: venceu ? `🏆 ${cal.nome} · Andar ${nv}` : `💀 Derrota no Andar ${nv}`,
    // N26: vitória já paga mostra o aviso em vez do subtítulo normal
    // (espelho de regiao1-torres-ui.js:414/466, N214/N215).
    subtitulo: acoes.aviso || (res.jaPago
      ? (venceu ? 'Vitória já registrada — sem prêmios.' : 'Resultado já registrado — sem prêmios.')
      : (venceu
        ? `${cal.nome} · Andar ${nv}${res.todosVivos ? ' · Todos vivos, ⚡ Batalha Rápida liberada!' : ''}`
        : 'Calabouço de Relíquias')),
    venceu,
    save,
    premios: premiosVisiveisCalabouco(res.premios),
    estatisticas,
    estatisticasInimigos,
    xpParticipantes,
    onEquipeMini: () => {
      repeticaoCal.parar();
      globalThis.regiaoExp?.abrir?.('equipe', 0, 'calaboucos', { voltarEquipeResultadoCalabouco: true });
    },
    podeProxima: acoes.proxima,
    suspenderAutoProxima: Boolean(repeticaoCal.ativa) || Boolean(globalThis.document?.hidden),
    aoIniciarAutoProxima: () => repeticaoCal.parar(),
    aoPrepararSuspensaoAutoProxima: (suspender) => { suspenderAutoProxima = suspender; },
    rotuloProxima: `Andar ${nv + 1} →`,
    onProxima: () => iniciarLutaCalabouco(`${cid}:${nv + 1}`, ctx),
    podeRepetir: acoes.repetir,
    onRepetir: () => iniciarLutaCalabouco(chave, ctx),
    rotuloVoltar: '🏰 Voltar',
    onVoltar: () => {
      repeticaoCal.parar();
      focarRetornoResultadoCalabouco();
    },
  });
  if (liberarRepeticao) repeticaoCal.montarNoResultado(overlay, { chave, rotulo: `Andar ${nv}`, save, suspenderAutoProxima });
  return overlay;
}
