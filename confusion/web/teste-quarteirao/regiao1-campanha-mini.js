import { perfilCombateEquipamento } from './regiao1-reliquias-regras.js';
import { bonusAtributosDomadorMini, statsDoNivel } from './regiao1-estrategia-regras.js';
import { criarEstadoDomadorBatalha } from './regiao1-domadores-regras.js';
import { progressoDoDomador } from './regiao1-progressao.js';
import { criarExtrasMini } from './regiao1-mini-historias-extras.js';
import { historiaMiniAtiva, capituloHistoriaAtivo, historiaProvisoriaC1Ativa, cenaProvisoriaC1, acrescentarDesfechoHistoria, prepararCenaHistoria, abrirDiarioHistoria, mostrarEpilogoHistoria, registrarCenasExtrasMini } from './regiao1-historia-mini-ui.js';
import { contextoHistoriaMini } from './regiao1-historia-mini-contexto.js';
import { bonusDropRaroCacador } from './regiao1-reliquias-farm.js';
import { verificarVagasReliquias } from './regiao1-bloqueio-vagas-reliquias.js';
import { abrirExpansaoBolsaReliquias } from './regiao1-capacidade-reliquias-ui.js';
import { abrirFusaoReliquias } from './regiao1-fusao-reliquias-ui.js';
import { marcaElemento } from './regiao1-icone-elemento.js';
import { capturarXpDaBatalha, medirXpDaBatalha } from './regiao1-resultado-xp.js';
import { abrirFichaDomadorMini, mostrarLicaoDomadorMini } from './regiao1-tutorial-domador-mini.js';
import { previaBrilhanteAtiva } from './regiao1-brilhante.js';
import { renderRecursosHud, sincronizarSaldosHud } from './regiao1-recursos-hud.js';
// Campanha Mini — tela inteira do modo história (12 capítulos com 10 a 20 fases + fase escondida)
// Conectada às regras puras em regiao1-campanha-mini-regras.js e à arena existente (telaBatalha).
import {
  CAPITULOS_CAMPANHA_MINI,
  elementosCombatidosCapituloMini,
  FASES_CAMPANHA_POR_ID,
  statusCapitulo, statusCapitulosMini, capitulosLiberadosMini,
  ultimaFaseDoCapitulo,
  ouroDaFaseMini,
  iniciarFaseCampanhaMini,
  concluirFaseCampanhaMini,
  batalhaRapidaCampanhaMini, comprarTicketsRapidaMini, saldoTicketsRapidaMini, PRECO_TICKET_RAPIDA_MINI,
  coletarBauFase,
  coletarBauCapitulo,
  bausDisponiveisCampanhaMini,
  coletarBausDisponiveisCampanhaMini,
  chancesPocaoVitoriaMini,
  progressoEndlessMini, registrarOndaEndlessMini, gerarOndaEndlessMini, caminhoPanoramaCapitulo,
  ESSENCIAS_PARES,
} from './regiao1-campanha-mini-regras.js';
import { botaoBauMini, itensDoBau, somarItensDoBau, mostrarBauMini, CSS_BAU_MINI } from './regiao1-bau-mini-ui.js';
import { garantirEstadoIdle } from './regiao1-idle.js';
import { membrosFormacao } from './regiao1-exp-regras.js';
import * as regrasExpansao from './regiao1-exp-regras.js';
import { arteDoIndividuo } from './regiao1-halloween-dados.js';
import { ARTE_DA_ESPECIE } from '../species.js';
import { mostrarResultadoBatalha, fecharResultadoBatalha } from './regiao1-resultado-ui.js';
import { marcarAlvoTutorial, renderBalaoTutorialModo, tratarCliqueTutorialModo } from './regiao1-tutoriais-modos.js';
import { aplicarFundoTelaSobDemanda } from './regiao1-perf-mobile.js';
import { etapaTutorialInterativo, definirVitoriaTutorial11 } from './regiao1-tutorial-interativo.js';

import { renderPreviaFase, CSS_PREVIA_FASE, enquadrarRetratoPrevia } from './regiao1-campanha-mini-previa.js';

import { avisoComposicaoPreviaMini, CSS_EQUIPE_PREVIA_MINI, equipeDaPreviaMini, idsDaPreviaMini, prepararEquipeDaMini, renderEquipePreviaMini, vagasMudadasPreviaMini } from './regiao1-campanha-mini-equipe.js';

// Calcula o mesmo perfil das fases regulares, mas entrega à arena apenas
// dados de combate descartáveis (sem save vivo, UIDs ou persistência).
export function prepararCombateExtraMini(save) {
  const snapshot = { idle: structuredClone(save.idle) };
  const aliados = membrosFormacao(snapshot.idle).map(({ m, vaga }) => {
    const { uid, ...aliado } = prepararEquipeDaMini(m);
    const equip = perfilCombateEquipamento(snapshot, uid, statsDoNivel(aliado.nivel));
    return { ...aliado, equip, vaga, arte: arteDoIndividuo(m), brilhante: m.brilhante === true || m.shiny === true };
  });
  return {
    aliados,
    domador: criarEstadoDomadorBatalha(snapshot),
    atributosDomadorMini: bonusAtributosDomadorMini(snapshot),
    nivelDomadorJogador: progressoDoDomador(save).nivel,
  };
}

const EXTRAS_HISTORIA = criarExtrasMini(FASES_CAMPANHA_POR_ID, caminhoPanoramaCapitulo);
registrarCenasExtrasMini(EXTRAS_HISTORIA);

const esc = (t) => String(t ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const pad2 = (n) => String(n).padStart(2, '0');
const KIT_CM = (p) => `../../../assets/confusion/interface/kit-v2/${p}`;
const CAMPANHA_MINI_V2_ATIVO = false; // ativar quando GPT entregar assets/confusion/interface/campanha-mini-v2/
const capaCapitulo = (num) => (CAMPANHA_MINI_V2_ATIVO
  ? `../../../assets/confusion/interface/campanha-mini-v2/cap-${pad2(num)}.webp`
  : `../../../assets/confusion/interface/estrategia/reinos/${pad2(num)}/cidade-conceito.webp`);
const MAPA_VALE_OUTONO = '../../../assets/confusion/interface/campanha-mini-v2/vale-outono-mapa-v1.webp';
const ARTE_VITRINE_VALE = '../../../assets/confusion/interface/campanha-mini/vitrine-vale.webp';
const arteMapaCapitulo = (num) => Number(num) === 1 ? MAPA_VALE_OUTONO : capaCapitulo(num);

// O Capítulo 1 conserva a trilha desenhada para o Vale de Outono.
const PONTOS_TRILHA = [
  [10, 74], [20, 56], [30, 72], [40, 48], [50, 32],
  [60, 56], [69, 74], [78, 52], [86, 66], [92, 34],
];
const PONTO_ESCONDIDA = [50, 78];

// Cinco pinos por fileira em serpentina; a sexta coluna é reservada à fase escondida.
export function coordenadasTrilhaMini(capitulo, total) {
  if (capitulo === 1) return { pontos: PONTOS_TRILHA, escondida: PONTO_ESCONDIDA };
  const colunas = 5, fileiras = Math.ceil(total / colunas);
  const margemY = fileiras <= 3 ? 16 : 13;
  const pontos = Array.from({ length: total }, (_, i) => {
    const f = Math.floor(i / colunas), c = i % colunas;
    const coluna = f % 2 ? colunas - 1 - c : c;
    return [10 + coluna * 16.5, margemY + f * (100 - 2 * margemY) / Math.max(1, fileiras - 1)];
  });
  return { pontos, escondida: [91.5, 100 - margemY] };
}

export function proximaFaseAposVitoriaMini(fase) {
  return !fase.escondida && fase.numero < ultimaFaseDoCapitulo(fase.capitulo)
    ? `${fase.capitulo}-${fase.numero + 1}` : null;
}

const COR_EL = {
  fogo: '#fb923c', agua: '#38bdf8', planta: '#4ade80', terra: '#fbbf24', luz: '#fde047',
  trevas: '#c084fc', neutro: '#e2e8f0', lutador: '#f87171', voador: '#60a5fa',
  veneno: '#d8b4fe', psiquico: '#f472b6', inseto: '#a3e635', pedra: '#e7c9a9',
  fantasma: '#c4b5fd', eletrico: '#fde047', gelo: '#67e8f9', dragao: '#a5b4fc',
  aco: '#cbd5e1', fada: '#f9a8d4',
};

const CSS_CM = `
#modal-campanha-mini.modal-bg{padding:0!important;z-index:55}
#modal-campanha-mini.cm-equipe-aberta,
body.cw-mini-arena-aberta #modal-campanha-mini,
body.cw-mini-arena-aberta #modal-exp:has([data-refugio="1"]){display:none!important}
#modal-campanha-mini .cm-shell{width:100vw;height:100dvh;max-width:100vw;max-height:100dvh;padding:env(safe-area-inset-top,0px) env(safe-area-inset-right,0px) env(safe-area-inset-bottom,0px) env(safe-area-inset-left,0px);box-sizing:border-box;background:linear-gradient(180deg,rgba(14,9,24,.84),rgba(8,6,18,.95));background-size:cover;background-position:center;color:#fff3e7;display:flex;flex-direction:column;overflow:hidden}
.cm-top{display:flex;align-items:center;gap:8px;padding:7px 14px;background:linear-gradient(180deg,rgba(24,13,36,.92),rgba(12,7,22,.96)),url('../../../assets/confusion/interface/kit-v2/cabecalho.png') center / 100% 100% no-repeat;border-bottom:1px solid rgba(243,194,122,.38);flex-shrink:0}
.cm-top h3{margin:0;font-size:15px;color:#fde68a;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;text-shadow:0 1px 3px rgba(0,0,0,.85)}
.cm-top .cm-sub{font-size:11.5px;color:#d6dbe4;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;text-shadow:0 1px 2px rgba(0,0,0,.8)}
.cm-top .cm-dir{margin-left:auto;display:flex;align-items:center;gap:6px;flex-shrink:0}
.cm-guia-interativo{flex:none;padding:5px 12px;background:#142033;border-bottom:1px solid #facc15;font-size:12px;color:#fff3e7}
.cm-btn{background:url('../../../assets/confusion/interface/kit-v2/botao-secundario-normal.png') center / 100% 100% no-repeat,#221836;border:1px solid rgba(243,194,122,.28);color:#fff3e7;border-radius:8px;padding:6px 12px;font-size:12px;font-weight:700;cursor:pointer;white-space:nowrap;text-shadow:0 1px 2px rgba(0,0,0,.85)}
.cm-tutorial-pocao{box-sizing:border-box;max-width:min(92vw,460px);max-height:90dvh;overflow:auto;padding:20px;color:#fff3dc;background:#20172e;border:2px solid #e1b875;border-radius:14px}
.cm-tutorial-pocao::backdrop{background:#0b0715c9}
.cm-tutorial-pocao h2{font:700 clamp(19px,4vw,25px)/1.15 Georgia,serif;margin:0 0 10px}
.cm-tutorial-pocao p{font:14px/1.5 system-ui;margin:0 0 16px}
.cm-tutorial-pocao form{display:flex;flex-wrap:wrap;justify-content:flex-end;gap:8px}
.cm-tutorial-pocao .cm-btn{min-height:44px}
.cm-tutorial-pocao .pri::before{content:"↓";display:inline-block;margin-right:.5em;color:#fff1a1;font-weight:900}
@media(max-width:700px){.cm-top{flex-wrap:wrap}.cm-top .cm-dir{flex-wrap:wrap;flex-shrink:1}}
.cm-btn:hover:not(:disabled){background-image:url('../../../assets/confusion/interface/kit-v2/botao-secundario-hover.png');border-color:#fde68a}
.cm-btn.pri{background:url('../../../assets/confusion/interface/kit-v2/botao-principal-normal.png') center / 100% 100% no-repeat,linear-gradient(135deg,#c9863f,#8a4f21);border-color:#fde68a;color:#fff7ed}
.cm-btn.pri:hover:not(:disabled){background-image:url('../../../assets/confusion/interface/kit-v2/botao-principal-hover.png')}
.cm-btn.ouro{background:url('../../../assets/confusion/interface/kit-v2/botao-principal-normal.png') center / 100% 100% no-repeat,linear-gradient(135deg,#b45309,#d97706);border-color:#fde047;color:#fff7ed}
.cm-btn:disabled{background-image:url('../../../assets/confusion/interface/kit-v2/botao-secundario-desativado.png');opacity:.55;cursor:not-allowed}
.cm-body{flex:1;min-height:0;overflow-y:auto;overflow-x:hidden;-webkit-overflow-scrolling:touch;padding:10px 14px;display:flex;flex-direction:column;gap:10px;max-width:1160px;width:100%;margin:0 auto;box-sizing:border-box}
.cm-caps{display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:10px}
.cm-cap{position:relative;padding:0;text-align:left;border-radius:12px;overflow:hidden;border:1px solid rgba(243,194,122,.36);background:linear-gradient(180deg,rgba(26,16,42,.95),rgba(13,9,24,.98));cursor:pointer;display:flex;flex-direction:column;transition:transform .12s,border-color .12s,box-shadow .12s;box-shadow:0 6px 18px rgba(0,0,0,.45)}
.cm-cap:hover{transform:translateY(-2px);border-color:#fde68a;box-shadow:0 8px 22px rgba(243,194,122,.22)}
.cm-cap.bloq{opacity:.68;filter:grayscale(.35)}
.cm-cap-img{height:98px;width:100%;object-fit:cover;display:block;background:#0a162b}
.cm-cap-info{padding:8px 10px;display:flex;flex-direction:column;gap:4px}
.cm-cap-tit{display:flex;justify-content:space-between;align-items:center;gap:6px;font-size:12.5px;font-weight:700;color:#fff3e7;text-shadow:0 1px 2px rgba(0,0,0,.8)}
.cm-cap-meta{display:flex;flex-direction:column;align-items:flex-start;gap:5px;font-size:11px;color:#d6dbe4}
.cm-cap-elementos{display:flex;flex-wrap:wrap;gap:3px;min-width:0}
#modal-campanha-mini .cm-cap-elementos .cm-tag{padding:1px 4px;font-size:9.5px}
#modal-campanha-mini .cm-cap-elementos img.icone-elemento{width:12px;height:12px}
.cm-tag{display:inline-flex;align-items:center;padding:2px 7px;border-radius:999px;font-size:10.5px;font-weight:700;background:rgba(15,23,42,.88);color:#fff3e7;border:1px solid rgba(255,255,255,.22)}
.cm-cap-lock{position:absolute;top:7px;right:7px;background:rgba(8,6,18,.88);border:1px solid rgba(243,194,122,.4);color:#fff3e7;border-radius:999px;padding:2px 8px;font-size:11px;font-weight:700}
.cm-cap-estrelas{color:#fde047;font-weight:800;font-size:11.5px;text-shadow:0 1px 2px rgba(0,0,0,.85)}
.cm-mapa-wrap{display:grid;grid-template-columns:1fr 330px;gap:12px;flex:1;min-height:0;overflow:hidden}
.cm-mapa-col{display:flex;flex-direction:column;gap:8px;min-height:0}
.cm-mapa-canvas{position:relative;flex:1;min-height:220px;border-radius:14px;overflow:hidden;border:2px solid rgba(243,194,122,.38);background:radial-gradient(circle at 50% 45%,#1a1433,#090714);box-shadow:inset 0 0 36px rgba(0,0,0,.65),0 8px 24px rgba(0,0,0,.5)}
.cm-mapa-viewport{flex:1;min-width:0;min-height:0;overflow:auto;display:flex;overscroll-behavior:contain}
.cm-mapa-denso .cm-mapa-col{min-width:0}
.cm-mapa-denso .cm-mapa-canvas{flex:1 0 auto;min-width:340px;min-height:var(--cm-trilha-altura)}
.cm-mapa-denso .cm-no{width:44px;height:44px;font-size:11px}
.cm-mapa-denso .cm-no.elite,.cm-mapa-denso .cm-no.escondida{width:46px;height:46px}
.cm-mapa-denso .cm-no.chefe{width:50px;height:50px}
.cm-mapa-denso .cm-no.sel,.cm-mapa-denso .cm-no:focus-visible{z-index:2}
.cm-mapa-bg{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;opacity:.52;pointer-events:none;filter:saturate(1.1) contrast(1.04)}
.cm-mapa-scrim{position:absolute;inset:0;background:radial-gradient(ellipse at center,rgba(12,8,24,.18) 0%,rgba(8,6,18,.62) 100%);pointer-events:none}
.cm-mapa-svg{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}
.cm-no{position:absolute;transform:translate(-50%,-50%);width:46px;height:46px;border-radius:50%;border:2px solid #7dd3fc;background:radial-gradient(circle at 35% 30%,#1e3a5f,#0a1529);color:#fff3e7;display:flex;flex-direction:column;align-items:center;justify-content:center;cursor:pointer;font-size:11px;font-weight:800;line-height:1.05;padding:0;box-shadow:0 4px 14px rgba(0,0,0,.7),inset 0 1px 2px rgba(255,255,255,.35);text-shadow:0 1px 2px rgba(0,0,0,.9);transition:transform .12s,box-shadow .12s}
.cm-no:hover{transform:translate(-50%,-50%) scale(1.1);box-shadow:0 0 16px rgba(125,211,252,.65),0 4px 14px rgba(0,0,0,.75)}
.cm-no.elite{width:54px;height:54px;border-color:#fbbf24;background:radial-gradient(circle at 35% 30%,#92400e,#3b1506);box-shadow:0 0 14px rgba(251,191,36,.38),0 4px 14px rgba(0,0,0,.75)}
.cm-no.chefe{width:62px;height:62px;border-color:#f87171;background:radial-gradient(circle at 35% 30%,#991b1b,#3b070c);font-size:12px;box-shadow:0 0 18px rgba(248,113,113,.45),0 4px 16px rgba(0,0,0,.8)}
.cm-no.escondida{width:54px;height:54px;border-color:#d8b4fe;background:radial-gradient(circle at 35% 30%,#6b21a8,#2a0845);box-shadow:0 0 16px rgba(216,180,254,.45),0 4px 14px rgba(0,0,0,.75)}
.cm-no.bloq{border-color:#64748b;background:rgba(15,23,42,.88);color:#d6dbe4;opacity:.72;cursor:not-allowed}
.cm-no.sel{box-shadow:0 0 0 3px #fde047,0 0 20px rgba(253,224,71,.65),0 4px 16px rgba(0,0,0,.8);border-color:#fef08a}
.cm-no.atual{animation:cmPulso 1.5s ease-in-out infinite;border-color:#fde047}
@keyframes cmPulso{0%,100%{box-shadow:0 0 0 2px rgba(253,224,71,.65)}50%{box-shadow:0 0 0 9px rgba(253,224,71,.15)}}
.cm-no-est{font-size:9.5px;color:#fde047;letter-spacing:-1px;margin-top:1px}
.cm-baus{display:flex;gap:6px;align-items:center;flex-wrap:wrap;background:rgba(16,10,28,.92);border:1px solid rgba(243,194,122,.32);border-radius:10px;padding:6px 10px;flex-shrink:0}
.cm-bau{display:flex;align-items:center;gap:4px;padding:4px 9px;border-radius:8px;border:1px solid rgba(255,255,255,.22);background:rgba(24,18,40,.92);color:#fff3e7;font-size:11px;font-weight:700;cursor:pointer}
.cm-bau.pronto{border-color:#fde047;background:rgba(180,83,9,.58);color:#fef08a}
.cm-bau.coletado{border-color:#4ade80;background:rgba(20,83,45,.48);color:#bbf7d0;cursor:default}
.cm-ficha{background:linear-gradient(180deg,rgba(24,14,38,.96),rgba(13,8,24,.98));border:2px solid rgba(243,194,122,.42);border-radius:12px;padding:10px;display:flex;flex-direction:column;gap:7px;min-height:0;overflow:hidden;box-shadow:0 8px 24px rgba(0,0,0,.55)}
.cm-ficha-scroll{flex:1;min-height:0;overflow-y:auto;-webkit-overflow-scrolling:touch;display:flex;flex-direction:column;gap:7px;padding-right:2px}
.cm-ficha h4{margin:0;font-size:14px;color:#fde68a;display:flex;justify-content:space-between;align-items:center;gap:6px;text-shadow:0 1px 2px rgba(0,0,0,.85);flex-shrink:0}
.cm-box{background:rgba(10,6,20,.86);border:1px solid rgba(243,194,122,.28);border-radius:9px;padding:7px 9px;font-size:11.5px;color:#d6dbe4;line-height:1.4}
.cm-box b{color:#fff3e7}
.cm-conds{margin:4px 0 0;padding-left:0;list-style:none;display:flex;flex-direction:column;gap:3px}
.cm-conds li{font-size:11.5px;color:#d6dbe4}
.cm-conds li.ok{color:#fde047;font-weight:700}
.cm-acoes{display:grid;grid-template-columns:1fr 1fr;gap:6px;padding-top:6px;border-top:1px solid rgba(243,194,122,.22);flex-shrink:0}
.cm-acoes .cm-btn.full{grid-column:1 / -1}
.cm-acoes .cm-btn{background-image:none!important;background-color:#28172f}
.cm-acoes .cm-btn.pri{background-color:#8a4b20}
/* Piloto do Vale: mais área de mapa sem alterar a trilha ou os status das fases. */
#modal-campanha-mini .cm-shell:has(.cm-mapa-wrap.vale-outono){background-image:linear-gradient(160deg,#251b19,#111419 76%)!important}
.cm-body:has(.cm-mapa-wrap.vale-outono){max-width:1440px}
.cm-mapa-wrap.vale-outono{grid-template-columns:minmax(0,1fr) clamp(245px,23vw,310px)}
.vale-outono .cm-mapa-canvas{border-color:#b08255;background:#272b23}
.vale-outono .cm-mapa-viewport{flex:1;min-width:0;min-height:0;overflow:auto;display:flex;overscroll-behavior:contain}
.cm-mapa-denso .cm-mapa-col{min-width:0}
.cm-mapa-denso .cm-mapa-canvas{flex:1 0 auto;min-width:340px;min-height:var(--cm-trilha-altura)}
.cm-mapa-denso .cm-no{width:44px;height:44px;font-size:11px}
.cm-mapa-denso .cm-no.elite,.cm-mapa-denso .cm-no.escondida{width:46px;height:46px}
.cm-mapa-denso .cm-no.chefe{width:50px;height:50px}
.cm-mapa-denso .cm-no.sel,.cm-mapa-denso .cm-no:focus-visible{z-index:2}
.cm-mapa-bg{opacity:1;filter:none;object-position:center 54%}
.vale-outono .cm-mapa-scrim{background:linear-gradient(180deg,rgba(21,25,24,.38),transparent 30%,transparent 72%,rgba(20,19,15,.29));box-shadow:inset 0 0 50px rgba(18,20,20,.24)}
.vale-outono .cm-rota-fundo{stroke:#22170f;stroke-width:6;vector-effect:non-scaling-stroke;opacity:.88}
.vale-outono .cm-rota{stroke:#f8d795;stroke-width:3;stroke-dasharray:4 6;vector-effect:non-scaling-stroke}
.vale-outono .cm-no{min-width:50px;min-height:50px;font-size:13px}
.vale-outono .cm-no.bloq{opacity:1;border-color:#8995a4;background:#242830;color:#f0e8dc}
.vale-outono .cm-no.sel{z-index:2}
.vale-outono .cm-no:focus-visible{outline:3px solid #fff1b2;outline-offset:4px;z-index:3}
.vale-outono .cm-no-est{font-size:10px}
.vale-outono .cm-ficha{background:linear-gradient(160deg,#2a201b,#151117 75%);border-color:#8e674b}
.cm-mapa-local{position:absolute;top:12px;left:14px;display:grid;gap:2px;padding:7px 10px;border:1px solid #a17551;border-radius:7px;background:rgba(26,21,17,.83);color:#ffe4ad;pointer-events:none}
.cm-mapa-local span{font-size:9px;line-height:1.1;letter-spacing:.15em;text-transform:uppercase;color:#efd4a9}
.cm-mapa-local b{font:700 clamp(15px,2vw,22px)/1.1 Georgia,serif}
.cm-cap[data-cm-cap="1"] .cm-cap-img{height:clamp(112px,19vh,170px);object-position:50% 49%}
@media (max-width:880px),(max-height:440px){
  .cm-mapa-wrap.vale-outono{grid-template-columns:minmax(0,1fr) clamp(194px,27vw,228px)}
  .vale-outono .cm-no{min-width:44px;min-height:44px;font-size:11px}
  .vale-outono .cm-no.chefe{font-size:11.5px}
  .cm-mapa-local{top:7px;left:8px;padding:4px 7px}
  .cm-cap[data-cm-cap="1"] .cm-cap-img{height:clamp(92px,24vh,110px)}
}
@media (max-width:680px) and (orientation:portrait), (max-width:460px){.cm-mapa-wrap.vale-outono{grid-template-columns:minmax(0,1fr)}}
@media (prefers-reduced-motion:reduce){.vale-outono .cm-no{animation:none;transition:none}}
.cm-res-bg{position:fixed;inset:0;background:rgba(2,6,23,.84);z-index:75;display:flex;align-items:center;justify-content:center;padding:12px}
.cm-res-card{width:min(450px,96vw);max-height:92dvh;overflow-y:auto;background:linear-gradient(180deg,#1a1230,#0c0818);border:2px solid #fde68a;border-radius:16px;padding:16px;text-align:center;display:flex;flex-direction:column;gap:10px;box-shadow:0 16px 40px rgba(0,0,0,.65);color:#fff3e7}
.cm-res-estrelas{display:flex;justify-content:center;gap:10px;font-size:34px;line-height:1}
.cm-res-est{opacity:.22;transform:scale(.65);filter:grayscale(1)}
.cm-res-est.acessa{animation:cmEstrela .45s ease-out forwards}
.cm-res-est.d1{animation-delay:.12s}
.cm-res-est.d2{animation-delay:.42s}
.cm-res-est.d3{animation-delay:.72s}
@keyframes cmEstrela{0%{opacity:.2;transform:scale(.5) rotate(-18deg);filter:grayscale(1)}65%{opacity:1;transform:scale(1.24) rotate(6deg);filter:none}100%{opacity:1;transform:scale(1) rotate(0);filter:none}}
.cm-res-destaque{background:linear-gradient(135deg,rgba(180,83,9,.55),rgba(146,64,14,.35));border:1px solid #fde047;border-radius:10px;padding:8px 10px;color:#fef08a;font-size:12px;font-weight:700}
.cm-res-premios{display:flex;flex-wrap:wrap;justify-content:center;gap:6px}
.cm-res-bts{display:flex;gap:8px;justify-content:center;flex-wrap:wrap}
@media (max-width:880px),(max-height:440px){
  .cm-top{padding:4px 10px;gap:6px}
  .cm-top h3{font-size:13px}
  .cm-top .cm-sub{font-size:10.5px}
  .cm-body{padding:6px 10px;gap:6px}
  .cm-caps{grid-template-columns:repeat(auto-fill,minmax(160px,1fr));gap:7px}
  .cm-cap-img{height:64px}
  .cm-mapa-wrap{grid-template-columns:1fr 255px;gap:8px}
  .cm-mapa-canvas{min-height:160px}
  .cm-no{width:34px;height:34px;font-size:9.5px}
  .cm-no.elite,.cm-no.escondida{width:42px;height:42px}
  .cm-no.chefe{width:48px;height:48px;font-size:10.5px}
  .cm-baus{padding:4px 7px;gap:4px}
  .cm-bau{padding:3px 6px;font-size:10px}
  .cm-ficha{padding:7px;gap:5px}
  .cm-ficha h4{font-size:12.5px}
  .cm-box{padding:5px 7px;font-size:10.5px}
  .cm-btn{padding:5px 8px;font-size:11px}
}
.cm-antes-repetir{font-size:12px;align-self:end;flex-shrink:0;min-height:44px;padding:5px 9px}
.cm-antes-repetir[aria-pressed=true]{color:#e5f9ff;border-color:#9ce4ef;background:#17475e}
.cm-acoes:has([data-cm-auto-formar]){grid-template-columns:repeat(4,minmax(0,1fr))}
.cm-acoes:has([data-cm-auto-formar]) .cm-btn.full{grid-column:auto}
.cm-acoes:has([data-cm-auto-formar]) .cm-btn{min-width:0;white-space:normal;line-height:1.1}
@media (orientation:landscape) and (max-height:500px){
  .cm-acoes{grid-template-columns:repeat(3,minmax(0,1fr));gap:4px}
  .cm-acoes .cm-btn.full{grid-column:auto}
  .cm-acoes .cm-btn{min-width:0;min-height:40px;padding:4px 2px;font-size:10px;white-space:normal;line-height:1.1}
}
@media (max-width:680px){
  .cm-acoes{grid-template-columns:repeat(3,minmax(0,1fr));gap:4px}
  .cm-acoes .cm-btn.full{grid-column:auto}
  .cm-acoes .cm-btn{min-width:0;min-height:44px;padding:5px 3px;font-size:10px;white-space:normal;line-height:1.1}
}
/* Em paisagem, a ficha continua ao lado do mapa e só seus detalhes rolam;
   empilhar a ficha abaixo do mapa tira as ações da primeira tela. */
@media (max-width:680px) and (orientation:landscape){
  .cm-mapa-wrap{grid-template-columns:minmax(0,1fr) minmax(0,40%);grid-template-rows:minmax(0,1fr);gap:6px}
}
@media (max-width:680px) and (orientation:portrait), (max-width:460px){
  .cm-mapa-wrap{grid-template-columns:1fr;overflow-y:auto}
  .cm-mapa-canvas{min-height:190px;flex:none}
  .cm-ficha{overflow:visible}
  .cm-mapa-denso .cm-mapa-viewport{min-height:var(--cm-trilha-altura)}
}
/* A arte envolve o mapa; é decoração e nunca recebe clique. */
#modal-campanha-mini .cm-shell{
  background:linear-gradient(90deg,rgba(10,21,27,.7),rgba(13,24,32,.31) 48%,rgba(11,18,28,.78)),url('../../../assets/confusion/interface/campanha-mini/vitrine-vale.webp') center / cover no-repeat,#111f2a;
}
#modal-campanha-mini .cm-top{background:linear-gradient(105deg,rgba(30,45,45,.98),rgba(18,28,38,.91));border-bottom-color:#9e8864}
#modal-campanha-mini .cm-cap{background:linear-gradient(150deg,#233338,#121d28);border-color:#9a8161}
#modal-campanha-mini .cm-cap-info{background:linear-gradient(140deg,rgba(76,69,53,.47),transparent 70%)}
#modal-campanha-mini .cm-cap-tit>span:first-child{min-width:0}
#modal-campanha-mini .cm-cap-estrelas{white-space:nowrap}
#modal-campanha-mini .cm-tag{display:inline-flex;align-items:center;gap:4px}
#modal-campanha-mini .marca-elemento{display:inline-flex;align-items:center;gap:3px;white-space:nowrap}
#modal-campanha-mini img.icone-elemento{display:inline-block;width:15px;height:15px;object-fit:contain}
#modal-campanha-mini .cm-btn:focus-visible,
#modal-campanha-mini .cm-cap:focus-visible{outline:2px solid #ffe5a8;outline-offset:-3px}
@media (orientation:landscape) and (max-width:570px){
  #modal-campanha-mini .cm-mapa-wrap.cm-com-equipe{
    grid-template-columns:minmax(0,1fr) minmax(152px,34%) minmax(92px,21%);
    grid-template-rows:minmax(0,1fr);overflow:hidden;flex:1;gap:5px;
  }
  #modal-campanha-mini .cm-top{flex-wrap:nowrap}
  #modal-campanha-mini .cm-dir{flex:1 1 0;min-width:0;overflow-x:auto;flex-wrap:nowrap}
  #modal-campanha-mini .cm-dir>.modal-recursos{flex-wrap:nowrap;flex:none}
  #modal-campanha-mini .cm-dir>:is(a,button){flex:none}
  #modal-campanha-mini .cm-top>div:nth-child(2){max-width:29%}
  #modal-campanha-mini .cm-com-equipe .cm-mapa-viewport{min-height:0}
  #modal-campanha-mini .cm-com-equipe.vale-outono .cm-mapa-canvas{min-width:246px}
  #modal-campanha-mini .cm-com-equipe .cm-ficha{overflow:hidden;padding:4px;gap:4px}
  #modal-campanha-mini .cm-com-equipe .cm-ficha-scroll{min-height:38px}
  #modal-campanha-mini .cm-com-equipe .cm-antes-repetir{min-height:32px;max-width:100%;white-space:normal;line-height:1.12}
  #modal-campanha-mini .cm-com-equipe .cm-acoes:has([data-cm-auto-formar]){grid-template-columns:repeat(4,minmax(0,1fr))}
  #modal-campanha-mini .cm-com-equipe .cm-acoes .cm-btn{font-size:9px;padding-inline:1px;overflow-wrap:anywhere}
  #modal-campanha-mini .cm-com-equipe .cm-equipe-pre{height:auto;max-height:100%;overflow:auto}
  #modal-campanha-mini .cm-com-equipe .cm-equipe-pre ol{grid-template-columns:minmax(0,1fr)}
}
@media(prefers-reduced-motion:reduce){#modal-campanha-mini .cm-no.atual{animation:none}}
/* Painel aprovado: capítulos, fases/ondas e equipe/objetivo na mesma tela. */
#modal-campanha-mini .cm-shell:has(.cm-painel-aprovado){
 background-image:linear-gradient(110deg,#0713206b,#07132046),url('../../../assets/confusion/interface/campanha-mini/vitrine-vale.webp')!important;
}
#modal-campanha-mini .cm-body:has(.cm-painel-aprovado){padding:clamp(5px,1.1vw,18px);gap:7px}
#modal-campanha-mini .cm-painel-aprovado{
 display:grid;grid-template-columns:minmax(99px,.39fr) minmax(0,1fr) minmax(0,1.08fr);
 grid-template-rows:minmax(0,1fr);gap:clamp(4px,1.2vw,16px);flex:1;overflow:hidden;color:#edf4fc
}
#modal-campanha-mini .cm-painel-aprovado :is(.cm-ficha,.cm-rail-cap,.cm-equipe-pre,.cm-painel-objetivo), #modal-campanha-mini .cm-painel-dock{
 background:#09182bf5;border:1px solid #62a5b9;border-radius:clamp(7px,1.2vw,17px);box-shadow:none
}
#modal-campanha-mini .cm-rail-cap{display:flex;flex-direction:column;min-height:0;padding:clamp(4px,1.1vw,16px);gap:5px}
#modal-campanha-mini .cm-rail-cap h4,#modal-campanha-mini .cm-painel-titulo>span:first-child,#modal-campanha-mini .cm-painel-objetivo b,#modal-campanha-mini .cm-equipe-pre h4,
#modal-campanha-mini .cm-painel-aprovado .cm-previa-fase h5{font:800 clamp(10px,1.1vw,17px)/1.12 system-ui;color:#86e4eb;letter-spacing:.04em;text-transform:uppercase;margin:0}
#modal-campanha-mini .cm-rail-cap>div{display:grid;align-content:start;gap:5px;overflow:auto;min-height:0}
#modal-campanha-mini .cm-rail-cap button,#modal-campanha-mini .cm-painel-aprovado .cm-mapa-canvas button{
 display:flex;align-items:center;gap:6px;text-align:left;min-height:44px;min-width:0;border:1px solid #5795a8;
 border-radius:9px;padding:4px 7px;background:#11273b;color:#fff0d6;cursor:pointer
}
#modal-campanha-mini .cm-rail-cap button[aria-current=step],#modal-campanha-mini .cm-painel-aprovado .cm-mapa-canvas button.sel{border-color:#82f4f2;background:#175762;box-shadow:none}
#modal-campanha-mini .cm-rail-cap button[aria-disabled=true]{opacity:.67}
#modal-campanha-mini .cm-rail-cap button b{font:700 clamp(12px,1.65vw,26px)/1 Georgia,serif}
#modal-campanha-mini .cm-rail-cap strong,#modal-campanha-mini .cm-rail-cap small{display:block;font-size:clamp(9px,1vw,14px);line-height:1.1}
#modal-campanha-mini .cm-rail-cap small{color:#b1cbd9;margin-top:3px}
#modal-campanha-mini .cm-painel-aprovado .cm-ficha{min-height:0;padding:clamp(5px,1vw,16px);gap:5px}
#modal-campanha-mini .cm-painel-titulo{flex:none;min-width:0}
#modal-campanha-mini .cm-painel-titulo .cm-cap-elementos{margin:2px 0 5px}
@media(orientation:landscape) and (max-height:430px){#modal-campanha-mini .cm-painel-titulo .cm-cap-elementos{gap:2px;margin:1px 0 2px}#modal-campanha-mini .cm-painel-titulo .cm-cap-elementos .cm-tag{padding:0 3px;line-height:1.15}}
#modal-campanha-mini .cm-painel-titulo h4{font:700 clamp(14px,2.1vw,32px)/1.05 Georgia,serif;color:#ffedcf;padding:3px 0}
#modal-campanha-mini .cm-painel-titulo progress{display:block;width:100%;height:6px;accent-color:#48c0cd}
#modal-campanha-mini .cm-painel-aprovado .cm-mapa-canvas{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:5px;flex:none;overflow:auto;
 min-height:0;min-width:0;max-height:clamp(48px,16vh,150px);padding:1px;border:0;background:none;box-shadow:none;border-radius:0}
#modal-campanha-mini .cm-painel-aprovado .cm-mapa-canvas button{position:static;width:auto;height:auto;min-width:0;min-height:44px;transform:none;
 flex-direction:column;justify-content:center;animation:none;padding:2px;font-size:clamp(9px,1vw,15px);box-shadow:none;white-space:nowrap}
#modal-campanha-mini .cm-painel-direito{min-width:0;min-height:0;display:flex;gap:5px;flex-direction:column}
#modal-campanha-mini .cm-painel-direito .cm-equipe-pre{flex:1;align-self:stretch;padding:clamp(5px,1vw,15px);overflow:auto}
#modal-campanha-mini .cm-painel-direito .cm-equipe-pre li{display:grid;grid-template-columns:clamp(33px,4.6vw,68px) minmax(0,1fr) auto;
 grid-template-rows:auto auto auto;align-items:center;justify-items:stretch;text-align:left;padding:4px 6px;background:#10273b;border-color:#509aae}
#modal-campanha-mini .cm-painel-direito .cm-equipe-pre ol{display:grid;grid-template-columns:1fr;gap:5px}
#modal-campanha-mini .cm-painel-direito .cm-eq-retrato{grid-row:1/4;width:100%;height:auto;max-width:none;aspect-ratio:1;
 border-radius:50%;background:#09182b;border:1px solid #5babbd;box-sizing:border-box}
#modal-campanha-mini .cm-painel-direito .cm-eq-texto{grid-column:2;grid-row:1;min-width:0}
#modal-campanha-mini .cm-painel-direito .cm-eq-texto b{font:700 clamp(11px,1.65vw,24px)/1.12 Georgia,serif}
#modal-campanha-mini .cm-painel-direito .cm-eq-vaga-label{display:none!important}
#modal-campanha-mini .cm-painel-direito .cm-eq-tipo{grid-column:2;grid-row:2;line-height:1.1;color:#c0dfeb}
#modal-campanha-mini .cm-painel-direito .cm-eq-tipo img.icone-elemento{width:13px;height:13px}
#modal-campanha-mini .cm-painel-direito .cm-eq-ficha{grid-column:3;grid-row:1/4;min-height:40px;padding:3px 7px}
#modal-campanha-mini .cm-painel-direito .cm-eq-stats{grid-column:2;grid-row:3;display:grid;grid-template-columns:repeat(4,minmax(0,1fr))}
#modal-campanha-mini :is(.cm-painel-objetivo,.cm-painel-dock){display:flex;align-items:center;justify-content:space-between;gap:4px;padding:clamp(4px,.7vw,11px)}
#modal-campanha-mini .cm-painel-objetivo{flex-wrap:wrap}
#modal-campanha-mini .cm-painel-objetivo .cm-acoes{display:flex!important;gap:4px;border:0;padding:0;flex-wrap:wrap;min-width:0;max-width:100%}
#modal-campanha-mini .cm-painel-objetivo small{display:block;font-size:clamp(9px,1vw,13px)}
#modal-campanha-mini .cm-painel-objetivo [data-cm-lutar],#modal-campanha-mini .cm-equipe-pre header [data-cm-auto-formar]{background:#146577!important;color:#f4ffff;border-color:#88e3ed;font-weight:800}
#modal-campanha-mini .cm-painel-objetivo .cm-antes-repetir{min-height:44px;padding:3px 5px;white-space:normal;font-size:10px}
#modal-campanha-mini .cm-painel-ondas{display:flex;gap:4px;overflow:auto;padding-bottom:3px}
#modal-campanha-mini .cm-painel-ondas button,#modal-campanha-mini .cm-painel-dock :is(button,span){flex:none;
 border:1px solid #528c9e;border-radius:7px;background:#132d40;color:#fff0d6;padding:3px 7px;font:700 clamp(10px,1vw,14px)/1.12 system-ui;min-height:28px}
#modal-campanha-mini .cm-painel-ondas button[aria-pressed=true],#modal-campanha-mini .cm-painel-dock [aria-current=page]{background:#146577;border-color:#82dbe3}
#modal-campanha-mini .cm-painel-aprovado .cm-previa-onda summary{display:none}
#modal-campanha-mini .cm-painel-aprovado .cm-previa-inimigo{background:#142c40}
#modal-campanha-mini .cm-painel-aprovado .cm-previa-fase{padding:4px;background:#0d2032}
#modal-campanha-mini .cm-painel-dock{flex:none;overflow:auto}
@media(orientation:portrait),(min-height:431px){#modal-campanha-mini .cm-rail-cap .cm-atalho-baus{display:none}}
#modal-campanha-mini .cm-painel-dock span{display:grid;align-items:center}
@media(orientation:landscape) and (max-height:430px){
 #modal-campanha-mini .cm-shell:has(.cm-painel-aprovado) .cm-bau-resgates{display:none}
 #modal-campanha-mini .cm-painel-aprovado .cm-ficha>h4{font-size:10px}
 #modal-campanha-mini .cm-painel-aprovado .cm-rail-cap button{gap:4px;padding:3px;font-size:9px}
 #modal-campanha-mini .cm-painel-aprovado .cm-rail-cap button small{display:none}
 #modal-campanha-mini .cm-painel-aprovado .cm-rail-cap button.cm-atalho-baus{margin-top:auto;min-height:28px}
 #modal-campanha-mini .cm-painel-aprovado .cm-rail-cap .cm-atalho-baus:disabled{opacity:.5}
 #modal-campanha-mini .cm-painel-direito .cm-equipe-pre li{grid-template-columns:25px minmax(0,1fr) auto;min-height:26px;padding:1px 3px;gap:1px 4px}
 #modal-campanha-mini .cm-painel-direito .cm-eq-ficha{min-height:24px;font-size:9px;padding:1px 3px}
 #modal-campanha-mini .cm-painel-direito .cm-eq-texto small[data-cw-nivel-uid]{display:inline;margin-left:4px;font-size:8px}
 #modal-campanha-mini .cm-painel-aprovado .cm-mapa-canvas{max-height:45px}
 #modal-campanha-mini .cm-painel-aprovado .cm-mapa-canvas button{min-height:39px}
 #modal-campanha-mini .cm-painel-aprovado .cm-previa-fase .cm-previa-inimigo{min-height:26px}
 #modal-campanha-mini .cm-painel-direito .cm-eq-tipo{font-size:8px}
 #modal-campanha-mini .cm-painel-direito .cm-equipe-pre ol{gap:2px}
 #modal-campanha-mini .cm-painel-direito .cm-equipe-pre{gap:3px}
 #modal-campanha-mini .cm-painel-direito .cm-equipe-pre header .cm-btn{padding:2px 5px}
 #modal-campanha-mini .cm-painel-aprovado .cm-previa-fase .cm-previa-meta{font-size:9px}
 #modal-campanha-mini .cm-shell:has(.cm-painel-aprovado) .cm-top{flex-wrap:nowrap}
 #modal-campanha-mini .cm-shell:has(.cm-painel-aprovado) .cm-dir{flex:1 1 0;min-width:0;overflow-x:auto;flex-wrap:nowrap}
 #modal-campanha-mini .cm-shell:has(.cm-painel-aprovado) .cm-dir>*{flex:none}
 #modal-campanha-mini .cm-painel-aprovado{grid-template-columns:minmax(76px,.35fr) minmax(0,1fr) minmax(0,1.04fr)}
 #modal-campanha-mini .cm-painel-direito .cm-equipe-pre li::before{content:none}
 #modal-campanha-mini .cm-painel-direito .cm-eq-stats{display:none}
 #modal-campanha-mini .cm-painel-titulo progress,#modal-campanha-mini .cm-painel-objetivo div:first-child small{display:none}
 #modal-campanha-mini .cm-painel-objetivo .cm-acoes .cm-btn{min-height:35px;padding:2px 4px;font-size:9px}
 #modal-campanha-mini .cm-painel-dock button{font-size:10px;padding-inline:4px}
}
/* No celular baixo, um aviso de time pode consumir toda a altura flexível
   da prévia. Nessa situação só a coluna da fase rola, preservando Lutar. */
@media(orientation:landscape) and (max-height:350px){
 #modal-campanha-mini .cm-painel-aprovado .cm-ficha:has(> :is(#cm-aviso-composicao,[data-cm-alerta-sobrevivencia])){
  overflow-y:auto;overscroll-behavior:contain
 }
 #modal-campanha-mini .cm-painel-aprovado .cm-ficha:has(> :is(#cm-aviso-composicao,[data-cm-alerta-sobrevivencia])) > .cm-ficha-scroll{
  flex:none;overflow:visible
 }
}
@media(orientation:portrait) and (max-width:660px){
 #modal-campanha-mini .cm-painel-aprovado{grid-template-columns:1fr;grid-template-rows:auto auto auto;flex:none;overflow:visible}
 #modal-campanha-mini .cm-rail-cap>div{display:flex;overflow:auto}
 #modal-campanha-mini .cm-rail-cap button{flex:0 0 91px}
 #modal-campanha-mini .cm-painel-aprovado .cm-mapa-canvas{max-height:148px}
 #modal-campanha-mini .cm-painel-dock{position:sticky;bottom:0;z-index:5}
}

`;

function garantirEstilo() {
  if (document.getElementById('cm-style')) return;
  const s = document.createElement('style');
  s.id = 'cm-style';
  s.textContent = CSS_CM + CSS_BAU_MINI + CSS_PREVIA_FASE + CSS_EQUIPE_PREVIA_MINI;
  document.head.appendChild(s);
}

function garantirModal() {
  let m = document.getElementById('modal-campanha-mini');
  if (m) return m;
  m = document.createElement('div');
  m.id = 'modal-campanha-mini';
  m.className = 'modal-bg';
  m.dataset.tela = 'campanha-mini';
  m.innerHTML = `<div class="cm-shell">
    <div class="cm-top">
      <button class="cm-btn" data-cm-voltar="1">← Refúgio</button>
      <div style="min-width:0"><h3 id="cm-titulo">Campanha Mini</h3><div class="cm-sub" id="cm-sub"></div></div>
      <div class="cm-dir">
        ${historiaMiniAtiva() ? '<button class="cm-btn" type="button" data-cm-diario>Diário da história</button>' : ''}
        <div id="cm-recursos" class="modal-recursos"></div>
      </div>
    </div>
    <aside class="cm-bau-resgates" aria-label="Baús disponíveis da Campanha Mini">
      <button class="cm-btn ouro" type="button" data-cm-coletar-baus aria-describedby="cm-contagem-baus" disabled>Coletar tudo</button>
      <span id="cm-contagem-baus" data-cm-contagem-baus role="status">Nenhum baú disponível</span>
    </aside>
    <div class="cm-guia-interativo" id="cm-guia-interativo" role="status" hidden></div>
    <div class="cm-body" id="cm-body"></div>
  </div>`;
  document.body.appendChild(m);
  return m;
}

function estrelasTxt(n) {
  const v = Math.max(0, Math.min(3, Number(n) || 0));
  return '★'.repeat(v) + '☆'.repeat(3 - v);
}

const NOME_POCAO_MINI = { pocao_xp_p: 'Pequena', pocao_xp_m: 'Média', pocao_xp_g: 'Grande' };

function formatarPremiosChips(premios) {
  if (!premios) return '';
  const chips = [];
  if (premios.ouro) chips.push(`🪙 +${premios.ouro}`);
  if (premios.diamantes) chips.push(`💎 +${premios.diamantes}`);
  if (premios.xpFormacao) chips.push(`✨ +${premios.xpFormacao} XP`);
  if (premios.pocoes) {
    for (const [id, q] of Object.entries(premios.pocoes)) {
      if (q > 0) chips.push(`🧪 Poção de XP ${NOME_POCAO_MINI[id] || id} ×${q}`);
    }
  }
  if (premios.essencias?.menor) chips.push(`💠 Essência Menor ×${premios.essencias.menor}`);
  if (premios.essencias?.media) chips.push(`💠 Essência Média ×${premios.essencias.media}`);
  if (premios.reliquias?.length) chips.push(`🏺 Relíquia ×${premios.reliquias.length}`);
  if (premios.ticketsPermanentes) chips.push(`🎟️ +${premios.ticketsPermanentes} Tickets`);
  if (premios.ticketsSemanais) chips.push(`🎫 +${premios.ticketsSemanais} Semanais`);
  return chips.map((c) => `<span class="cm-tag">${esc(c)}</span>`).join('');
}

const RARIDADE_MINI = { comum: 'Comum', incomum: 'Incomum', rara: 'Rara', epica: 'Épica', lendaria: 'Lendária', mitica: 'Mítica' };
// N199: converte reliquiasSemVaga (regras) no aviso visível do resultado
// (mesmo padrão de premiosVisiveisCalabouco).
export function premiosVisiveisCampanhaMini(premios) {
  const semVaga = Object.entries(premios?.reliquiasSemVaga || {});
  if (!semVaga.length) return premios;
  const detalhes = semVaga.map(([raridade, qtd]) => `${qtd}× ${RARIDADE_MINI[raridade] || raridade}`).join(' · ');
  const aviso = `Bolsa de Relíquias cheia: não recebidas (${detalhes}). Libere espaço antes da próxima vitória.`;
  return { ...premios, extras: [...(premios.extras || []), aviso] };
}

export function rotularOndaPreviaEndless(painel, fase) {
  if (!fase?.escondida || !fase.endless?.inicio) return;
  const titulo = painel.querySelector('.cm-previa-onda summary b');
  if (titulo) titulo.textContent = `Onda ${fase.endless.inicio}`;
}

export function explicarElencoPreviaEndless(painel, fase) {
  if (!fase?.escondida) return;
  const previa = painel.querySelector('.cm-previa-fase');
  const titulo = previa?.querySelector('h5');
  if (!titulo) return;
  titulo.textContent = 'Exemplos de inimigos';
  const aviso = previa.ownerDocument.createElement('p');
  aviso.setAttribute('data-cm-endless-exemplo', '');
  aviso.textContent = 'O elenco é sorteado ao entrar. Retratos e vantagens são exemplos.';
  titulo.after(aviso);
}

export function iniciarCampanhaMini({ getSave, salvar, mostrarToast, abrirModal, fecharModal, tela, batalhaBloqueando, atualizarHud: atualizarHudGeral }) {
  garantirEstilo();
  const modal = garantirModal();
  const titEl = modal.querySelector('#cm-titulo');
  const subEl = modal.querySelector('#cm-sub');
  const recEl = modal.querySelector('#cm-recursos');
  const coletarBausBtn = modal.querySelector('[data-cm-coletar-baus]');
  const contagemBaus = modal.querySelector('[data-cm-contagem-baus]');
  const body = modal.querySelector('#cm-body');
  body.addEventListener('error', (event) => {
    if (event.target.matches?.('[data-cm-retrato]')) event.target.hidden = true;
  }, true);
  body.addEventListener('load', (event) => {
    if (event.target.matches?.('[data-cm-retrato]')) enquadrarRetratoPrevia(event.target);
  }, true);
  const guiaEl = modal.querySelector('#cm-guia-interativo');
  const voltarBtn = modal.querySelector('[data-cm-voltar]');

  function avisarVagasReliquias() {
    const save = getSave();
    abrirExpansaoBolsaReliquias({
      save, salvar, render: renderMapa, mostrarToast, minimoLivre: 5,
      abrirBolsa: () => globalThis.regiaoExp?.abrir?.('reliquias', 0, 'campanhaMini'),
      abrirFusao: () => abrirFusaoReliquias({ save, salvar, render: renderMapa, getSave }),
    });
  }

  let visao = 'capitulos'; // 'capitulos' | 'mapa'
  let capAtual = 1;
  // Disponível primeiro com a rota de prévia, para comparar com a tela atual sem tocar nos saves.
  const painelAprovado = new URLSearchParams(location.search).get('miniLayout') !== 'antigo';
  let voltarOrigem = null;
  let faseSelId = '1-1';
  let feedbackEquipeMini = null;
  let batalhaMiniEmCurso = false;
  function sincronizarCamadaArena() {
    if (batalhaMiniEmCurso && !tela.ativa()) batalhaMiniEmCurso = false;
    document.body.classList.toggle('cw-mini-arena-aberta', batalhaMiniEmCurso && tela.aberta());
  }
  // A arena continua no mesmo nó ao minimizar, restaurar ou encerrar silenciosamente.
  // Preservamos o histórico dos modais: ocultar nesta camada não é fechar o mapa.
  const noArena = document.getElementById('tela-batalha');
  if (noArena) new MutationObserver(sincronizarCamadaArena).observe(noArena, { attributes: true, attributeFilter: ['style'] });
  function atualizarHud() {
    atualizarHudGeral?.();
    window.regiaoExp?.atualizarAvisosAcoes?.();
  }
  // HUD atual para jogadores; a comparação antiga fica acessível apenas por URL de QA.
  const previaHudMini302 = new URLSearchParams(window.location.search).get('batalha-preview') !== 'antigo';
  let ultimoHtmlRecursos = null;
  function atualizarRecursosTop() {
    const save = getSave();
    const disponiveis = bausDisponiveisCampanhaMini(save, visao === 'mapa' ? capAtual : null).length;
    coletarBausBtn.disabled = disponiveis === 0;
    contagemBaus.textContent = disponiveis ? `${disponiveis} ${disponiveis === 1 ? 'baú disponível' : 'baús disponíveis'}` : 'Nenhum baú disponível';
    if (recEl) {
      const html = renderRecursosHud(save);
      if (html !== ultimoHtmlRecursos) {
        const ticketsAbertos = recEl.querySelector('.cw-tickets-hud')?.open;
        recEl.innerHTML = html;
        ultimoHtmlRecursos = html;
        if (ticketsAbertos) recEl.querySelector('.cw-tickets-hud').open = true;
      } else {
        sincronizarSaldosHud(save, recEl);
      }
    }
  }

  function proximaFaseDoMapa(st) {
    for (const f of st.fasesStatus) {
      if (f.desbloqueada && !f.vencida) return f.id;
    }
    return st.fasesStatus[st.fasesStatus.length - 1]?.id || `${st.capitulo}-1`;
  }

  function renderElementosCapitulo(capitulo) {
    const tipos = elementosCombatidosCapituloMini(capitulo).map((elemento) => {
      const cor = COR_EL[elemento] || '#38bdf8';
      return `<span class="cm-tag" data-elemento="${elemento}" style="border-color:${cor};color:${cor}">${marcaElemento(elemento)}</span>`;
    }).join('');
    return `<span class="cm-cap-elementos" aria-label="Elementos dos inimigos">${tipos}</span>`;
  }

  function renderCapitulos() {
    const save = getSave();
    const ensino = orientarPrimeiraBatalha(save, 'Abra o Capítulo 1 e vença a fase 1-1.');
    voltarBtn.textContent = voltarOrigem ? '← Missões' : '← Refúgio';
    titEl.textContent = '🗺️ Campanha Mini';
    subEl.textContent = '12 capítulos · 10 a 20 fases, mais uma Endless Zone secreta por capítulo';
    atualizarRecursosTop();

    const cards = statusCapitulosMini(save).map((cap) => {
      const faixa = cap.faixaNivel ? `Nv. ${cap.faixaNivel[0]}–${cap.faixaNivel[1]}` : '';
      return `<button type="button" class="cm-cap ${cap.desbloqueado ? '' : 'bloq'}" data-cm-cap="${cap.capitulo}" aria-disabled="${!cap.desbloqueado}">
        <img class="cm-cap-img" src="${arteMapaCapitulo(cap.capitulo)}" ${cap.capitulo === 1 ? `onerror="this.onerror=null;this.src='${capaCapitulo(1)}'"` : ''} alt="${esc(cap.nome)}" loading="lazy" />
        ${cap.desbloqueado ? '' : '<span class="cm-cap-lock">🔒 Bloqueado</span>'}
        <span class="cm-cap-info">
          <span class="cm-cap-tit">
            <span>Cap. ${cap.capitulo} · ${esc(cap.nome)}</span>
            <span class="cm-cap-estrelas">★ ${cap.estrelas}/${cap.estrelasMax}</span>
          </span>
          <span class="cm-cap-meta">
            ${renderElementosCapitulo(cap.capitulo)}
            <span>${esc(faixa)}</span>
          </span>
        </span>
      </button>`;
    }).join('');
    body.innerHTML = `${renderBalaoTutorialModo(save, 'campanha_mini')}${renderBalaoTutorialModo(save, 'ondas')}<div class="cm-caps">${cards}</div>`;
    if (ensino) marcarAlvoTutorial(body, '[data-cm-cap="1"]');
    inserirGuiaSecundarias();
  }

  function montarPainelAprovado(save, st, fase, faseAtualId) {
    const grid = body.querySelector('.cm-mapa-wrap');
    if (!grid) return;
    grid.classList.add('cm-painel-aprovado');
    grid.classList.remove('cm-com-equipe','vale-outono','cm-mapa-denso');
    const mapa = grid.querySelector('.cm-mapa-col');
    const ficha = grid.querySelector('.cm-ficha');
    const equipe = grid.querySelector('.cm-equipe-pre');
    const fases = grid.querySelector('.cm-mapa-canvas');
    const trilha = grid.querySelector('.cm-mapa-viewport');
    const baus = mapa.querySelector('.cm-baus');
    const lista = document.createElement('aside');
    lista.className = 'cm-rail-cap';
    lista.setAttribute('aria-label','Capítulos');
    const liberados = new Set(capitulosLiberadosMini(save));
    lista.innerHTML = `<h4>Capítulos</h4><div>
      ${CAPITULOS_CAMPANHA_MINI.map(({capitulo,nome})=>{
        const atual = capitulo === st.capitulo;
        const concluido = Boolean(save.idle?.campanhaMini?.capitulosConcluidos?.[capitulo]);
        const liberado = capitulo === 1 || concluido || Boolean(save.idle?.campanhaMini?.capitulosConcluidos?.[capitulo - 1]) || liberados.has(capitulo);
        return `<button type="button" data-cm-cap="${capitulo}" aria-current="${atual ? 'step' : 'false'}" aria-disabled="${!liberado}">
          <b>${String(capitulo).padStart(2,'0')}</b><span><strong>${atual ? 'Atual' : concluido ? 'Concluído' : liberado ? 'Disponível' : 'Bloqueado'}</strong><small>${esc(nome)}</small></span></button>`;
      }).join('')}
    </div>`;
    const atalhoBaus = document.createElement('button');
    atalhoBaus.type='button';
    atalhoBaus.className='cm-atalho-baus';
    atalhoBaus.textContent='Coletar baús';
    atalhoBaus.disabled=coletarBausBtn.disabled;
    atalhoBaus.addEventListener('click',()=>coletarBausBtn.click());
    lista.append(atalhoBaus);
    grid.prepend(lista);
    const cab = document.createElement('header');
    cab.className = 'cm-painel-titulo';
    cab.innerHTML = `<span>Capítulo ${st.capitulo}</span><h4>${esc(st.nome)}</h4>
      ${renderElementosCapitulo(st.capitulo)}
      <progress max="${Math.max(1,st.fasesStatus.length)}" value="${st.fasesStatus.filter(f=>f.vencida).length}" aria-label="Fases vencidas"></progress>`;
    for (const n of fases.querySelectorAll(':scope > :not(button)')) n.remove();
    // Mantemos exatamente os botões existentes para preservar tutorial e atalhos.
    ficha.querySelector('.cm-ficha-scroll').before(fases);
    ficha.prepend(cab);
    mapa.remove();
    ficha.querySelector('.cm-ficha-scroll').append(baus);
    trilha.remove();
    const ac = ficha.querySelector('.cm-acoes');
    const auto = ac.querySelector('[data-cm-auto-formar]');
    if (auto) {
      auto.textContent = 'Autoformar';
      equipe.querySelector('header').append(auto);
    }
    const comandos = document.createElement('div');
    comandos.className = 'cm-painel-objetivo';
    const obj = document.createElement('div');
    obj.innerHTML = `<b>Objetivo</b><small>${!fase.desbloqueada ? 'Conclua a fase anterior' : fase.escondida ? 'Sobreviva a novas ondas' : 'Vença a batalha para concluir a fase'}</small>`;
    comandos.append(obj,ac);
    const repetir = ficha.querySelector('.cm-antes-repetir');
    if (repetir) comandos.append(repetir);
    const painelDireito = document.createElement('div');
    painelDireito.className = 'cm-painel-direito';
    equipe.before(painelDireito);
    painelDireito.append(equipe,comandos);
    const caixaOndas = ficha.querySelector('.cm-previa-fase');
    const ondas = [...(caixaOndas?.querySelectorAll('.cm-previa-onda') || [])];
    if (ondas.length) {
      const nav = document.createElement('div');
      nav.className = 'cm-painel-ondas';
      nav.setAttribute('role','group');
      nav.setAttribute('aria-label','Ondas da fase selecionada');
      ondas.forEach((item,i)=>{
        const sum=item.querySelector('summary'), b=document.createElement('button');
        const qtd=sum.querySelector('span')?.textContent;
        const titulo = sum.querySelector('b')?.textContent || `Onda ${i+1}`;
        b.type='button'; b.textContent=`${titulo} · ${qtd}`;
        b.setAttribute('aria-pressed',String(item.open));
        b.addEventListener('click',()=>{ ondas.forEach((o,j)=>{o.open=j===i;}); [...nav.children].forEach((c,j)=>c.setAttribute('aria-pressed',String(j===i))); });
        nav.appendChild(b);
      });
      ondas[0].before(nav);
      const dicas=caixaOndas.querySelector('.cm-previa-dicas');
      if (dicas) caixaOndas.append(dicas);
    }
    const dock = document.createElement('nav');
    dock.className='cm-painel-dock';
    dock.setAttribute('aria-label','Atalhos');
    dock.innerHTML=`${[['descanso','Refúgio'],['equipe','Equipe'],['formacao','Formação'],['reliquias','Relíquias'],['missoes','Missões']].map(([id,nome])=>`<button type="button" data-cm-painel-atalho="${id}">${nome}</button>`).join('')}<span aria-current="page">Campanha Mini</span>`;
    body.append(dock);
    grid.querySelector(`[data-cm-fase="${CSS.escape(fase.id || faseAtualId)}"]`)?.scrollIntoView({block:'nearest',inline:'nearest'});
    lista.querySelector('[aria-current="step"]')?.scrollIntoView({block:'nearest',inline:'nearest'});
  }

  function renderMapa() {
    const save = getSave();
    const ensino = orientarPrimeiraBatalha(save, 'Selecione a fase 1-1 e toque em Lutar.');
    const st = statusCapitulo(save, capAtual);
    if (!st) { visao = 'capitulos'; renderCapitulos(); return; }
    voltarBtn.textContent = voltarOrigem ? '← Missões' : '← Capítulos';
    titEl.textContent = painelAprovado ? 'Campanha Mini' : `Cap. ${st.capitulo} · ${st.nome}`;
    const estrelasParaEscondida = st.escondidaStatus.requisitoEstrelas ?? st.estrelasMax;
    subEl.textContent = `★ ${st.estrelas}/${st.estrelasMax} · ${st.escondidaAberta ? 'Endless Zone liberada!' : `Endless Zone: ${estrelasParaEscondida}★`}`;
    atualizarRecursosTop();

    const faseAtualId = proximaFaseDoMapa(st);
    const todasFases = [...st.fasesStatus, ...(st.escondidaAberta ? [st.escondidaStatus] : [])];
    if (!todasFases.some((f) => f.id === faseSelId)) faseSelId = faseAtualId;
    const faseSel = todasFases.find((f) => f.id === faseSelId) || st.fasesStatus[0];
    const gateVagas = verificarVagasReliquias(save);

    const extra = capituloHistoriaAtivo(st.capitulo) ? EXTRAS_HISTORIA[`extra:C${st.capitulo}`] : null;
    const extraAberta = extra && save?.idle?.campanhaMini?.fases?.[extra.aposFase]?.vencida === true;

    const valeOutono = st.capitulo === 1;
    const anterior = body.querySelector(`.cm-mapa-viewport[data-capitulo="${st.capitulo}"]`);
    const scroll = anterior && [anterior.scrollLeft, anterior.scrollTop];
    const focoFase = body.contains(document.activeElement) ? document.activeElement.dataset?.cmFase : null;
    const trilha = painelAprovado ? null : coordenadasTrilhaMini(st.capitulo, st.fasesStatus.length);
    const pontosStr = trilha?.pontos.map(([x, y]) => `${x},${y}`).join(' ');
    const posicaoNo = (ponto) => ponto ? ` style="left:${ponto[0]}%;top:${ponto[1]}%"` : '';
    const nosHtml = st.fasesStatus.map((f, idx) => {
      const cls = ['cm-no', f.tipo];
      if (!f.desbloqueada) cls.push('bloq');
      if (f.id === faseAtualId && f.desbloqueada && !f.vencida) cls.push('atual');
      if (f.id === faseSel.id) cls.push('sel');
      const icone = !f.desbloqueada ? '🔒' : f.tipo === 'chefe' ? '👑' : f.tipo === 'elite' ? '⚔️' : '';
      return `<button class="${cls.join(' ')}"${posicaoNo(trilha?.pontos[idx])} data-cm-fase="${f.id}" aria-pressed="${f.id === faseSel.id}" aria-label="${esc(`Fase ${f.id} · ${f.nome}${f.desbloqueada ? '' : ' · bloqueada'}`)}" title="${esc(f.nome)}">
        <span>${icone ? `${icone} ` : ''}${f.id}</span>
        ${f.desbloqueada ? `<span class="cm-no-est">${estrelasTxt(f.estrelas)}</span>` : ''}
      </button>`;
    }).join('');

    const escNo = st.escondidaAberta ? (() => {
      const f = st.escondidaStatus;
      return `<button class="cm-no escondida ${f.id === faseSel.id ? 'sel' : ''}"${posicaoNo(trilha?.escondida)} data-cm-fase="${f.id}" aria-pressed="${f.id === faseSel.id}" title="${esc(f.nome)} · Onda ${f.endless.inicio}">
        <span>∞</span>
        <span class="cm-no-est">Onda ${f.endless.inicio}</span>
      </button>`;
    })() : '';

    const bausHtml = st.baus.map((b) => botaoBauMini({ marco: b.marco, pronto: b.atingido, coletado: b.coletado })).join('');

    const parNome = ESSENCIAS_PARES[st.parEssencia]?.nome || st.parEssencia || 'Essência';
    const ouroPrev = (modo) => ouroDaFaseMini(faseSel, save, modo).toLocaleString('pt-BR');
    const ouroPrimeira = `🪙 ${ouroPrev('primeira')}`;
    const recompPrev = faseSel.tipo === 'chefe'
      ? `${ouroPrimeira} · 💎 30 · 💠 Essências (${parNome}) · 🎟️ +10 Tickets (1ª vez${st.capitulo % 3 === 0 ? ' + 10 Semanais' : ''})`
      : faseSel.tipo === 'elite'
        ? `${ouroPrimeira} · 💎 20 · 🏺 Relíquia Comum`
        : faseSel.tipo === 'escondida'
          ? `${ouroPrimeira} · 💎 30 · 🏺 Relíquia Rara`
          : `${ouroPrimeira} · 💎 10 · 🧪 Poção XP`;
    const ovoLuzTrevas = faseSel.tipo === 'chefe' && faseSel.capitulo === 4
      ? (save.idle?.campanhaMini?.ovoLuzTrevasPago ? 'recebido' : 'disponivel') : '';

    const podeRapida = !faseSel.escondida && faseSel.estrelas >= 3 && faseSel.desbloqueada;
    const saldoRapida = saldoTicketsRapidaMini(save);


    const slots = equipeDaPreviaMini(save);
    const avisoComposicao = avisoComposicaoPreviaMini(faseSel, slots, save.idle?.equipe);
    const nivelSugerido = faseSel.desbloqueada && !faseSel.escondida ? regrasExpansao.nivelRecomendadoAutoFormar?.(faseSel) : null;
    const abaixo = nivelSugerido > 1 ? slots.filter(m => m && (Number(m.nivel) || 1) < nivelSugerido).sort((a,b) => (Number(a.nivel) || 1) - (Number(b.nivel) || 1)) : [];
    const alertaSobrevivencia = abaixo.length ? `${abaixo[0].especie} Nv. ${Number(abaixo[0].nivel) || 1}${abaixo.length > 1 ? ` e mais ${abaixo.length - 1}` : ''} abaixo do nível sugerido (${nivelSugerido}). Treinar ajuda a terminar com todos vivos.` : '';
    const idSlots = idsDaPreviaMini(slots).join('|');
    const feedback = feedbackEquipeMini?.save === save && feedbackEquipeMini.fase === faseSel.id && feedbackEquipeMini.idSlots === idSlots ? feedbackEquipeMini : null;
    const alturaTrilha = st.fasesStatus.length > 15 ? 254 : 210;
    body.innerHTML = `<div class="cm-mapa-wrap cm-com-equipe ${valeOutono ? 'vale-outono' : 'cm-mapa-denso'}" style="--cm-trilha-altura:${alturaTrilha}px">
      <div class="cm-mapa-col">
        <div class="cm-mapa-viewport" data-capitulo="${st.capitulo}">
        <div class="cm-mapa-canvas">
          ${painelAprovado ? '' : `<img class="cm-mapa-bg" src="${valeOutono ? ARTE_VITRINE_VALE : arteMapaCapitulo(st.capitulo)}" ${valeOutono ? `onerror="this.onerror=null;this.src='${capaCapitulo(1)}'"` : ''} alt="" />
          <div class="cm-mapa-scrim"></div>
          <svg class="cm-mapa-svg" viewBox="0 0 100 100" preserveAspectRatio="none">
            ${valeOutono ? `<polyline class="cm-rota-fundo" points="${pontosStr}" fill="none" stroke-linecap="round" stroke-linejoin="round" />` : ''}
            <polyline class="cm-rota" points="${pontosStr}" fill="none" stroke="rgba(253,230,138,.62)" stroke-width="1.5" stroke-dasharray="2.6 1.8" stroke-linecap="round" stroke-linejoin="round" />
          </svg>
          ${valeOutono ? '<div class="cm-mapa-local" aria-hidden="true"><span>Capítulo I</span><b>Vale de Outono</b></div>' : ''}`}
          ${nosHtml}
          ${escNo}
        </div>
        </div>
        <div class="cm-baus">
          <span style="font-size:11.5px;color:#fde68a;font-weight:700">Baús do Capítulo (★ ${st.estrelas}/${st.estrelasMax}):</span>
          ${bausHtml}
        </div>
      </div>
      <div class="cm-ficha">
        <h4>
          <span>${esc(faseSel.nome.startsWith(faseSel.id + ' ·') ? faseSel.nome : `${faseSel.id} · ${faseSel.nome}`)}</span>
          <span class="cm-cap-estrelas">${estrelasTxt(faseSel.estrelas)}</span>
        </h4>
        <div class="cm-ficha-scroll">
          ${extra ? `<div class="cm-box" data-cm-extra-ficha><b>Rota opcional · ${esc(extra.nome)}</b>
            <p class="mut">Duas ondas. Não gasta energia, não dá prêmios e não altera o progresso.</p>
            <button type="button" class="cm-btn" data-cm-extra="${esc(extra.id)}" ${extraAberta ? '' : 'disabled'}>${extraAberta ? 'Jogar rota opcional' : `Libera após ${esc(extra.aposFase)}`}</button>
          </div>` : ''}
          ${renderPreviaFase(faseSel.escondida ? { ...faseSel, ondas: [gerarOndaEndlessMini(faseSel, faseSel.endless.inicio)] } : faseSel)}
          ${faseSel.escondida ? `<div class="cm-box" data-cm-endless><b>Ondas infinitas · Recorde: ${faseSel.endless.recorde}</b><div class="mut">Ondas cada vez mais fortes, na mesma batalha. Próxima entrada: onda ${faseSel.endless.inicio}. O jogo salva a cada 10 ondas vencidas.</div></div>` : `<div class="cm-box">
            <b>Condições das 3 Estrelas:</b>
            <ul class="cm-conds">
              <li class="${faseSel.estrelas >= 1 ? 'ok' : ''}">★ Vencer a batalha</li>
              <li class="${faseSel.estrelas >= 2 ? 'ok' : ''}">★ Todos os aliados vivos ao final</li>
              <li class="${faseSel.estrelas >= 3 ? 'ok' : ''}">★ ${esc(faseSel.condicaoEstrela3?.texto || 'Usar suprema')}</li>
            </ul>
          </div>`}
          <div class="cm-box">
            <b>${faseSel.escondida ? "Recompensas nas três primeiras ondas da tentativa:" : "Recompensas (1ª vitória):"}</b>
            <div style="margin-top:3px;color:#fde68a">${esc(faseSel.escondida && faseSel.vencida ? `🪙 ${ouroPrev("repetir")} · XP e chance de espólios` : recompPrev)}</div>
            <div class="mut" data-cm-pocao-drop>🧪 Poções de XP ${faseSel.escondida ? "ao completar três ondas na tentativa" : "ao vencer (inclusive ao repetir)"}:
              ${Object.entries(chancesPocaoVitoriaMini(faseSel, bonusDropRaroCacador(save))).filter(([,chance]) => chance > 0)
                .map(([id,chance]) => `${NOME_POCAO_MINI[id]} ${chance.toLocaleString('pt-BR', { maximumFractionDigits: 2 })}%`).join(' · ')}
            </div>
            ${faseSel.vencida && !faseSel.escondida ? `<div class="mut">Ouro ao repetir: ${ouroPrev('repetir')}${podeRapida ? ` · rápida: ${ouroPrev('rapida')}` : ''}</div>` : ''}
            ${ovoLuzTrevas ? `<div class="mut" data-cm-ovo-luz-trevas="${ovoLuzTrevas}">🥚 Ovo único de Luz/Trevas · Penumbrio ou Solinho · ${ovoLuzTrevas === 'recebido' ? 'Já recebido' : 'Ao vencer a batalha jogada'}</div>` : ''}
            ${!faseSel.escondida ? `<div style="margin-top:6px">${botaoBauMini({ fase: faseSel.id, pronto: faseSel.estrelas >= 3, coletado: faseSel.bauColetado })}</div>` : ''}
          </div>
        </div>
        ${!faseSel.escondida && faseSel.vencida && faseSel.desbloqueada && !ensino
          ? `<button type="button" class="cm-btn cm-antes-repetir" data-cm-repetir-antes="${esc(faseSel.id)}" aria-label="Repetição automática" aria-pressed="${repeticaoPreparada(faseSel.id, save)}" title="Só começa ao tocar em Lutar. Recomeça esta fase após cada vitória.">${textoRepeticaoAntes(repeticaoPreparada(faseSel.id, save))}</button>` : ''}
        ${avisoComposicao ? `<p class="cm-box mut" id="cm-aviso-composicao" role="status">${esc(avisoComposicao)}</p>` : ''}
        ${alertaSobrevivencia && !feedback?.risco ? `<p class="cm-box mut" data-cm-alerta-sobrevivencia>${esc(alertaSobrevivencia)}</p>` : ''}
        <div class="cm-acoes">
          <button class="cm-btn" data-cm-formacao="1">🛡️ Formação</button>
          ${!faseSel.escondida ? `<button class="cm-btn" data-cm-rapida="${faseSel.id}" ${podeRapida && gateVagas.ok ? '' : 'disabled'} title="${!gateVagas.ok ? 'Mantenha 5 vagas livres na Bolsa de Relíquias' : podeRapida ? (saldoRapida ? 'Usa 1 Ticket de Batalha Rápida' : 'Compre tickets para usar nesta fase') : 'Libera ao atingir 3★ nesta fase'}">${podeRapida && !saldoRapida ? 'Comprar tickets' : `⏩ Batalha rápida${podeRapida ? ` (${saldoRapida})` : ' · Requer 3★'}`}</button>` : ""}
          ${typeof regrasExpansao.autoFormarParaFase === 'function' ? `<button class="cm-btn" data-cm-auto-formar="${faseSel.id}" ${avisoComposicao ? 'aria-describedby="cm-aviso-composicao"' : ''} aria-label="Auto formar para a fase, sem mínimos da Formação" title="Seleciona Oníricos para esta fase. Não usa os mínimos da Formação.">✨ Auto formar fase</button>` : ''}
          ${podeRapida && saldoRapida ? `<button type="button" class="cm-btn" data-cm-comprar-rapida="1">Comprar tickets</button>` : ''}
          <button class="cm-btn pri full" data-cm-lutar="${faseSel.id}" ${faseSel.desbloqueada && gateVagas.ok ? '' : 'disabled'}>${faseSel.escondida ? `⚔️ Entrar na onda ${faseSel.endless.inicio}` : "⚔️ Lutar"}</button>
          ${!gateVagas.ok ? `<button class="cm-btn full" data-cm-liberar-vagas>🎒 Bolsa de Relíquias · ${gateVagas.livres}/5 livres</button><p class="cm-box mut full" role="status">${esc(gateVagas.motivo)}</p>` : ''}
        </div>
      </div>
      ${renderEquipePreviaMini(slots, feedback, save, painelAprovado)}
    </div>`;
    rotularOndaPreviaEndless(body, faseSel);
    explicarElencoPreviaEndless(body, faseSel);
    if (painelAprovado) montarPainelAprovado(save, st, faseSel, faseAtualId);
    const viewport = body.querySelector('.cm-mapa-viewport');
    if (viewport) {
      if (scroll) viewport.scrollTo(...scroll);
      else viewport.querySelector('.cm-no.sel')?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    }
    if (focoFase) body.querySelector(`[data-cm-fase="${CSS.escape(focoFase)}"]`)?.focus({ preventScroll: true });
    if (ensino) marcarAlvoTutorial(body, faseSel.id === '1-1' ? '[data-cm-lutar="1-1"]' : '[data-cm-fase="1-1"]');
    inserirGuiaSecundarias();
  }

  function orientarPrimeiraBatalha(save, instrucao) {
    const etapa = etapaTutorialInterativo(save);
    const mostrar = etapa === 'campanha_11' || etapa === 'campanha';
    guiaEl.hidden = !mostrar;
    guiaEl.textContent = mostrar ? `${instrucao} ${etapa === 'campanha_11' ? 'A primeira vitória rende 10 invocações grátis.' : 'Vença para continuar.'}` : '';
    return mostrar;
  }

  function abrirPendenciaTutorial() {
    if (etapaTutorialInterativo(getSave()) !== 'invocacao_11') return false;
    window.regiaoExp?.abrir('oniricos', 0, 'campanhaMini');
    return true;
  }

  function abrirCompraRapida() {
    if (document.getElementById('cm-compra-rapida')?.open) return;
    const estado = getSave();
    const faseDaCompra = faseSelId;
    let compraConfirmada = false;
    const caixa = document.createElement('dialog');
    caixa.id = 'cm-compra-rapida';
    caixa.className = 'cm-tutorial-pocao';
    caixa.setAttribute('aria-labelledby', 'cm-compra-rapida-titulo');
    caixa.innerHTML = `<h2 id="cm-compra-rapida-titulo">Tickets de Batalha Rápida</h2>
      <p>${PRECO_TICKET_RAPIDA_MINI} diamantes por ticket. Válidos na Campanha Mini em fases com 3★.</p>
      <form>
        <label>Quantidade <input type="number" name="qtd" min="1" step="1" value="1" required></label>
        <p role="status" data-rapida-total></p>
        <button type="button" class="cm-btn" data-rapida-cancelar>Voltar</button>
        <button class="cm-btn pri" type="submit">Comprar</button>
      </form>`;
    const form = caixa.querySelector('form'), input = form.elements.qtd;
    const aviso = caixa.querySelector('[data-rapida-total]');
    const atualizar = () => {
      const quantidade = input.valueAsNumber;
      const total = quantidade * PRECO_TICKET_RAPIDA_MINI;
      const cotacaoValida = Number.isSafeInteger(quantidade) && quantidade > 0 && Number.isSafeInteger(total);
      aviso.textContent = `Saldo: ${saldoTicketsRapidaMini(estado)} tickets · Total: ${cotacaoValida ? total : '—'} diamantes${cotacaoValida ? '' : ' · Digite uma quantidade inteira válida.'}`;
    };
    caixa.addEventListener('keydown', e => { if (e.key === 'Escape') e.stopPropagation(); });
    caixa.addEventListener('close', () => {
      caixa.remove();
      // A atualização do mapa substitui o botão original depois da compra.
      if (!compraConfirmada || getSave() !== estado || visao !== 'mapa' || faseSelId !== faseDaCompra ||
          document.activeElement !== document.body || !modal.classList.contains('aberto') || modal.inert ||
          document.querySelector('dialog[open], #res-batalha-overlay')) return;
      (body.querySelector('[data-cm-comprar-rapida]:enabled') ??
        body.querySelector('[data-cm-rapida]:enabled'))?.focus();
    }, { once: true });
    caixa.querySelector('[data-rapida-cancelar]').onclick = () => caixa.close();
    input.addEventListener('input', atualizar);
    form.addEventListener('submit', e => {
      e.preventDefault();
      if (getSave() !== estado) { caixa.close(); return; }
      const r = comprarTicketsRapidaMini(estado, input.valueAsNumber);
      if (!r.ok) { aviso.textContent = r.motivo; return; }
      compraConfirmada = true;
      salvar?.();
      atualizarHud?.();
      renderMapa();
      atualizar();
    });
    atualizar();
    document.body.append(caixa);
    caixa.showModal();
  }

  let repeticao = null;
  let limparControleRepeticao = null;
  const textoRepeticaoAntes = ativo => `🔁 Repetição automática: ${ativo ? 'Ligada' : 'Desligada'}`;
  function repeticaoPreparada(faseId, save = getSave()) {
    return repeticao?.fase === faseId && repeticao.save === save && repeticao.contaUid === save.conta?.uid;
  }
  function pintarRepeticaoAntes() {
    const botao = modal.querySelector('[data-cm-repetir-antes]');
    if (!botao) return;
    const ativo = repeticaoPreparada(botao.dataset.cmRepetirAntes);
    botao.setAttribute('aria-pressed', String(ativo));
    botao.textContent = textoRepeticaoAntes(ativo);
  }
  function pararRepeticao() {
    repeticao = null;
    limparControleRepeticao?.();
    pintarRepeticaoAntes();
  }
  window.addEventListener('pagehide', pararRepeticao);

  function repeticaoPodeContinuar(save, contaUid) {
    const seletorBloqueio = '#conta-gate.vis, #modal-exp.aberto:not([data-tela="descanso"]), #modal-config.aberto';
    return modal.classList.contains('aberto') && !modal.inert
      && !document.querySelector(seletorBloqueio) && getSave() === save && save.conta?.uid === contaUid;
  }

  function montarRepeticaoNoResultado(overlay, fase, save, suspenderAutoProxima) {
    const repetirManual = overlay.querySelector('[data-rb-rep]');
    if (!repetirManual) return;
    const botao = document.createElement('button');
    botao.type = 'button';
    botao.className = 'rb-btn';
    botao.dataset.cmRepetirAuto = fase.id;
    const status = document.createElement('span');
    status.className = 'rb-chip';
    status.setAttribute('role','status');
    repetirManual.after(botao, status);
    let timer = null;
    let removeuParaRepetir = false;
    const pintar = (restante) => {
      const ativo = restante != null;
      botao.setAttribute('aria-pressed', String(ativo));
      botao.textContent = ativo ? 'Cancelar repetição' : 'Repetição automática';
      status.hidden = !ativo;
      status.textContent = ativo ? `Repetir ${fase.id} em ${restante}s` : '';
    };
    const parar = () => {
      clearInterval(timer);
      timer = null;
      pintar();
    };
    const contaUid = save.conta?.uid;
    const podeContinuar = () => overlay.isConnected && repeticaoPodeContinuar(save, contaUid);
    limparControleRepeticao = parar;
    function armar() {
      if (!podeContinuar()) { pararRepeticao(); return; }
      suspenderAutoProxima?.();
      repeticao = { fase: fase.id, save, contaUid };
      const prazo = performance.now() + 3000;
      pintar(3);
      timer = setInterval(() => {
        if (!podeContinuar()) { pararRepeticao(); return; }
        const segundos = Math.ceil((prazo - performance.now()) / 1000);
        if (segundos > 0) { pintar(segundos); return; }
        parar();
        removeuParaRepetir = true;
        const focoDoResultado = overlay.contains(document.activeElement);
        fecharResultadoBatalha();
        if (!iniciarLuta(fase.id, { repetirAuto: true })) pararRepeticao();
        else if (focoDoResultado) focarControlesDaArenaMini();
      }, 500);
    }
    botao.addEventListener('click', () => { if (timer) pararRepeticao(); else armar(); });
    const teclado = (e) => {
      if (timer && e.key === 'Escape') { pararRepeticao(); e.stopImmediatePropagation(); }
    };
    window.addEventListener('keydown', teclado, true);
    const observarFechamento = new MutationObserver(() => {
      if (overlay.isConnected) return;
      observarFechamento.disconnect();
      window.removeEventListener('keydown', teclado, true);
      parar();
      if (limparControleRepeticao === parar) limparControleRepeticao = null;
      if (!removeuParaRepetir && repeticao?.fase === fase.id && repeticao.save === save) pararRepeticao();
    });
    observarFechamento.observe(document.body, { childList: true });
    pintar();
    if (repeticao?.fase === fase.id && repeticao.save === save) armar();
  }

  // Mapa e vitória compartilham o mesmo resgate, recibo e histórico.
  function abrirBauMapa({ fase, marco, aoFechar }) {
    const estado = getSave();
    const cm = estado.idle.campanhaMini;
    const chave = fase ? `fase:${fase}` : `cap:${capAtual}:${marco}`;
    const coletado = fase ? cm.bausFasePagos[fase] : cm.bausCapituloPagos[`${capAtual}:${marco}`];
    let itens = cm.recibosBau?.[chave] || [];
    if (!coletado) {
      const r = fase ? coletarBauFase(estado, fase) : coletarBauCapitulo(estado, capAtual, marco);
      if (!r.ok) { mostrarToast?.(r.motivo || 'Baú indisponível.'); return false; }
      itens = itensDoBau(r.premios);
      (cm.recibosBau ||= {})[chave] = itens;
      salvar?.();
      atualizarHud?.();
      renderMapa();
    }
    mostrarBauMini({
      titulo: fase ? `Baú da fase ${fase} · 3★` : `Baú do capítulo ${capAtual} · ${marco}★`,
      itens, novo: !coletado, aoFechar,
    });
    return true;
  }

  function lerBauVitoria(fase) {
    if (fase.escondida) return null;
    const estado = getSave().idle.campanhaMini;
    return { fase: fase.id, pronto: (estado.fases[fase.id]?.estrelas || 0) >= 3, coletado: Boolean(estado.bausFasePagos[fase.id]) };
  }

  function focarControlesDaArenaMini() {
    // Um diálogo eventualmente aberto durante a transição mantém seu foco.
    if (document.querySelector('dialog[open], #res-batalha-overlay')) return;
    const atual = document.activeElement;
    if (atual !== document.body && atual?.closest('.modal-bg.aberto')) return;
    const arena = document.getElementById('tela-batalha');
    (arena?.querySelector('[data-auto]:enabled') ?? arena?.querySelector('[data-vel]:enabled'))
      ?.focus({ preventScroll: true });
  }

  function mostrarResultado(fase, res, minimizada = false, estatisticas, xpParticipantes, primeiraVitoria = false) {
    const proxId = proximaFaseAposVitoriaMini(fase);
    const stCap = statusCapitulo(getSave(), fase.capitulo);
    const proxDesbl = Boolean(proxId && stCap?.fasesStatus?.some((f) => f.id === proxId && f.desbloqueada));
    const pendencia = etapaTutorialInterativo(getSave()) === 'invocacao_11';
    const estrelas = res.rapida ? 3 : (res.estrelas || 0);
    const estrelasMaximasFase = res.estrelasMaximasFase
      ?? getSave().idle?.campanhaMini?.fases?.[fase.id]?.estrelas ?? estrelas;
    const destaqueBanner = res.premios?.ticketsPermanentes
      ? `🎉 Capítulo ${fase.capitulo} concluído! +${res.premios.ticketsPermanentes} Tickets Permanentes${res.premios.ticketsSemanais ? ` + ${res.premios.ticketsSemanais} Tickets Semanais!` : '!'}`
      : null;
    const save = getSave();
    const liberarRepeticao = res.venceu === true && !res.rapida && !pendencia;
    if (!liberarRepeticao || minimizada || repeticao?.save !== save || repeticao?.fase !== fase.id) pararRepeticao();
    let suspenderAutoProxima;
    const overlay = mostrarResultadoBatalha({
      origem: 'campanha-mini',
      titulo: res.rapida ? '⏩ Batalha Rápida Concluída' : res.venceu ? '🏆 Vitória na Campanha Mini!' : '💀 Derrota',
      subtitulo: fase.nome.startsWith(fase.id + ' ·') ? `Fase ${fase.nome}` : `Fase ${fase.id} · ${fase.nome}`,
      venceu: res.venceu !== false,
      rapida: Boolean(res.rapida),
      estrelas,
      estrelasMaximasFase,
      detalhesEstrelas: res.detalhesEstrelas,
      condicaoEstrela3Texto: fase.condicaoEstrela3?.texto || '',
      destaqueBanner,
      dicaPrimeiraDerrota: res.primeiraDerrota === true
        ? 'Não desanime, você pode repetir quantas vezes quiser as batalhas anteriores, pegar relíquias, equipar, e então passar novas fases! Verifique se você tem invocações disponíveis! Bom jogo <3'
        : '',
      onDomadorMini: res.primeiraDerrota === true ? () => {
        pararRepeticao();
        renderMapa();
        if (!abrirFichaDomadorMini(getSave(), salvar)) mostrarLicaoDomadorMini(getSave(), salvar);
      } : null,
      save: getSave(),
      xpPorOnirico: res.premios?.xpFormacao || 0,
      premios: premiosVisiveisCampanhaMini(res.premios),
      estatisticas,
      xpParticipantes,
      lerBauMini: res.venceu && !fase.escondida ? () => lerBauVitoria(fase) : null,
      onBauMini: (aoFechar) => {
        pararRepeticao();
        return abrirBauMapa({ fase: fase.id, aoFechar });
      },
      onEquipeMini: !pendencia ? () => {
        pararRepeticao();
        window.regiaoExp?.abrir('equipe', 0, 'campanhaMini');
        const equipe = document.querySelector('#modal-exp.aberto[data-tela="equipe"]');
        if (equipe && modal.inert && modal.classList.contains('aberto')) {
          focoEquipeResultadoMini = true;
          equipe.querySelector('#exp-fechar')?.focus({ preventScroll: true });
        }
      } : null,
      podeProxima: !res.primeiraDerrota && proxDesbl && !pendencia,
      suspenderAutoProxima: Boolean(repeticao) || document.hidden,
      aoIniciarAutoProxima: pararRepeticao,
      aoPrepararSuspensaoAutoProxima: (suspender) => { suspenderAutoProxima = suspender; },
      rotuloProxima: 'Próxima fase →',
      onProxima: ({ manual = false, focoDoResultado = false } = {}) => {
        faseSelId = proxId;
        if (manual && (capituloHistoriaAtivo(FASES_CAMPANHA_POR_ID[proxId]?.capitulo) ||
            (historiaProvisoriaC1Ativa() && cenaProvisoriaC1(`mini:${proxId}:pre`)))) {
          renderMapa();
          if (iniciarComHistoria(proxId, body.querySelector('[data-cm-lutar]'))) return;
        }
        if (!iniciarLuta(proxId)) renderMapa();
        else if (manual || focoDoResultado) focarControlesDaArenaMini();
      },
      podeRepetir: !res.primeiraDerrota && !pendencia,
      onRepetir: () => {
        if (iniciarLuta(fase.id)) focarControlesDaArenaMini();
      },
      rotuloVoltar: res.primeiraDerrota ? 'Entendi' : pendencia ? 'Resgatar 10 invocações grátis' : '🗺️ Mapa',
      destaqueVoltar: pendencia,
      onVoltar: () => {
        pararRepeticao();
        if (!abrirPendenciaTutorial()) {
          renderMapa();
          if (!mostrarLicaoDomadorMini(getSave(), salvar) && modal.classList.contains('aberto')) {
            body.querySelector('[data-cm-fase][aria-pressed="true"]')?.focus();
          }
        }
      },
    });
    if (primeiraVitoria && res.venceu && !res.rapida) acrescentarDesfechoHistoria(overlay, `mini:${fase.id}:pre`);
    if (liberarRepeticao) montarRepeticaoNoResultado(overlay, fase, save, suspenderAutoProxima);
  }

  function fecharResultado() {
    pararRepeticao();
    fecharResultadoBatalha();
  }

  // A leitura não prepara batalhas nem grava progresso. A arena segue pelo fluxo oficial.
  function iniciarComHistoria(faseId, focoRetorno) {
    const fase = FASES_CAMPANHA_POR_ID[faseId];
    if (!fase || fase.escondida || !(capituloHistoriaAtivo(fase.capitulo) ||
      (historiaProvisoriaC1Ativa() && cenaProvisoriaC1(`mini:${faseId}:pre`)))) return false;
    const save = getSave();
    const estado = save?.idle?.campanhaMini?.fases;
    if (estado?.[faseId]?.vencida || batalhaBloqueando?.()) return false;
    const anterior = fase.numero > 1 ? `${fase.capitulo}-${fase.numero - 1}`
      : CAPITULOS_CAMPANHA_MINI[fase.capitulo - 2]?.fases.at(-1)?.id;
    if (anterior && estado?.[anterior]?.vencida !== true) return false;
    return prepararCenaHistoria({
      id: `mini:${faseId}:pre`, ...contextoHistoriaMini(save), getSave, focoRetorno,
      iniciar: () => getSave() === save && modal.classList.contains('aberto') && Boolean(iniciarLuta(faseId) && tela.ativa()),
      onErro: () => mostrarToast?.('A batalha não abriu. Volte ao mapa para tentar novamente.'),
    });
  }

  function iniciarExtraHistoria(id, focoRetorno) {
    const extra = EXTRAS_HISTORIA[id];
    const save = getSave();
    const pode = () => extra && extra.capitulo === capAtual && capituloHistoriaAtivo(extra.capitulo) &&
      getSave() === save && modal.classList.contains('aberto') && !tela.ativa() && !batalhaBloqueando?.() &&
      save?.idle?.campanhaMini?.fases?.[extra.aposFase]?.vencida === true;
    if (!pode()) return;
    const contexto = contextoHistoriaMini(save);
    const abrirArena = () => {
      if (!pode()) return false;
      const combate = prepararCombateExtraMini(save);
      if (!combate.aliados.length) { mostrarToast?.('Prepare uma formação antes de entrar.'); return false; }
      pararRepeticao();
      batalhaMiniEmCurso = true;
      const ondas = structuredClone(extra.ondas);
      tela.abrir({
        titulo: 'Campanha Mini · Rota opcional', sub: extra.nome,
        regiao: extra.capitulo, campanhaMini: true, previaHudMini302,
        arena: extra.arena, arenaPanorama: extra.arena,
        ...combate, inimigos: ondas[0], ondas: ondas.slice(1),
        semShiny: true, xpFuga: false, ritmo: 420, auto: false,
        onBotao: (dados) => dados.habAuto !== undefined,
        resultadoDireto: true, autoContinuar: (b) => Boolean(b.fim) && !tela.minimizada(),
        onFim: (venceu) => {
          sincronizarCamadaArena();
          if (getSave() !== save || !modal.classList.contains('aberto')) return;
          const retorno = body.querySelector('[data-cm-extra]:enabled');
          if (venceu && mostrarEpilogoHistoria({ id: `${id}:epilogo`, ...contexto, getSave, focoRetorno: retorno })) return;
          mostrarToast?.(venceu ? 'Rota concluída, sem alterar seu progresso.' : 'Rota encerrada, sem alterar seu progresso.');
          retorno?.focus({ preventScroll: true });
        },
      });
      sincronizarCamadaArena();
      return tela.ativa();
    };
    if (!prepararCenaHistoria({ id: `${id}:pre`, ...contexto, getSave, focoRetorno, iniciar: abrirArena })) abrirArena();
  }

  function iniciarLuta(faseId, { repetirAuto = false } = {}) {
    if (!repetirAuto) pararRepeticao();
    if (abrirPendenciaTutorial() || mostrarLicaoDomadorMini(getSave(), salvar)) return;
    if (batalhaBloqueando?.()) { mostrarToast?.('Já existe uma batalha em andamento.'); return; }
    const save = getSave();
    // Chefe shiny só na repetição de fase já vencida (DESIGN_SHINY.md).
    const faseJaVencida = save?.idle?.campanhaMini?.fases?.[faseId]?.vencida === true;
    const ini = iniciarFaseCampanhaMini(save, faseId);
    if (!ini.ok) { if (ini.lotada) avisarVagasReliquias(); else mostrarToast?.(ini.motivo || 'Não foi possível iniciar a fase.'); atualizarRecursosTop(); return; }
    salvar?.();
    atualizarRecursosTop();
    const fase = ini.fase;
    const progEndless = fase.escondida ? progressoEndlessMini(save, fase.id) : null;
    let ondasEndlessVencidas = 0, premiosEndless = {};
    let xpEndless;
    const contaUidDaLuta = save.conta?.uid;
    const previa = new URLSearchParams(window.location.search).get('batalha-preview') === '302' || previaBrilhanteAtiva();
    const idle = garantirEstadoIdle(save);
    const aliados = membrosFormacao(idle).map(({ m, vaga }) => ({
      ...prepararEquipeDaMini(m),
      vaga,
      arte: arteDoIndividuo(m),
      brilhante: m.brilhante === true || m.shiny === true,
    }));
    const arenaUrl = fase.arena || `assets/confusion/interface/estrategia/reinos/${pad2(fase.capitulo)}/arena-chefe.webp`;
    // Os panoramas da Mini colocam as duas fileiras no chão da pintura, no
    // enquadramento do Capítulo 1. Arenas explícitas mantêm seu cenário.
    const panoramaCap = caminhoPanoramaCapitulo(fase.capitulo);
    const arenaPanorama = fase.arena || !panoramaCap ? null
      : fase.capitulo >= 2 ? panoramaCap
      : previaHudMini302 && fase.tipo !== 'chefe' ? panoramaCap
      : null;
    batalhaMiniEmCurso = true;
    tela.abrir({
      titulo: progEndless ? 'Endless Zone' : `Campanha Mini · ${fase.id}`,
      campanhaMini: true,
      chefeCapituloMini: fase.tipo === 'chefe',
      chefeRepeticao: faseJaVencida,
      previaHudMini302,
      sub: fase.nome,
      arena: arenaUrl,
      arenaPanorama,
      aliados,
      inimigos: progEndless ? gerarOndaEndlessMini(fase, progEndless.inicio) : fase.ondas?.[0] || fase.inimigos,
      ...(progEndless ? { endless: {
        inicio: progEndless.inicio,
        gerar: numero => gerarOndaEndlessMini(fase, numero),
        aoVencer: (numero, resumo) => {
          if (getSave() !== save || save.conta?.uid !== contaUidDaLuta || previa) return;
          ondasEndlessVencidas++;
          const marcou = registrarOndaEndlessMini(save, fase.id, numero);
          let xpPago = false;
          if (ondasEndlessVencidas === fase.ondas.length) {
            const antes = capturarXpDaBatalha(save, aliados);
            const { premios, venceu } = concluirFaseCampanhaMini(save, fase.id, { ...resumo, venceu: true, todosVivos: resumo.vivosNoFim === resumo.tamanhoTime }, { batalhaId: ini.batalhaId });
            xpPago = venceu === true;
            premiosEndless = premios || {};
            xpEndless = medirXpDaBatalha(save, antes);
            atualizarHud?.();
          }
          if (marcou || ondasEndlessVencidas === fase.ondas.length) salvar?.();
          if (marcou) mostrarToast?.(`Checkpoint salvo: onda ${numero} vencida.`);
          return xpPago;
        },
      } } : { ondas: fase.ondas?.slice(1) || [] }), // asutaroto: fase.ondas = [[onda1], [onda2], [onda3]]
      ritmo: 420,
      regiao: fase.capitulo,
      save,
      // Abandonar não paga XP; vitórias e checkpoints já liquidados ficam intactos.
      xpFuga: false,
      // A arena abre os espólios ou a derrota sem outro botão. Só a
      // repetição escolhida no resultado pode iniciar outra luta.
      resultadoDireto: true,
      autoContinuar: (b) => Boolean(b.fim) && !tela.minimizada(),
      onFim: (venceu, _frac, _eraMin, resumo) => {
        sincronizarCamadaArena();
        if (getSave() !== save || save.conta?.uid !== contaUidDaLuta) { pararRepeticao(); return; }
        const resumoFinal = resumo || { venceu: Boolean(venceu), todosVivos: false, classes: {}, elementos: {}, supremasUsadas: 0 };
        if (progEndless) {
          const ate = progEndless.inicio + ondasEndlessVencidas - 1;
          if (ondasEndlessVencidas && registrarOndaEndlessMini(save, fase.id, ate, { fim: true })) salvar?.();
          const { inicio } = progressoEndlessMini(save, fase.id);
          pararRepeticao(); renderMapa();
          mostrarResultadoBatalha({
            origem: 'endless-mini',
            venceu: false,
            motivo: resumoFinal.motivoFim,
            titulo: 'Endless Zone · tentativa encerrada',
            subtitulo: `${ondasEndlessVencidas} onda(s) vencida(s) nesta tentativa · próxima entrada: onda ${inicio}`,
            save, premios: premiosVisiveisCampanhaMini(premiosEndless), xpParticipantes: xpEndless,
            estatisticas: resumo?.estatisticas,
            rotuloVoltar: '🗺️ Mapa',
            onVoltar: () => {
              renderMapa();
              if (!modal.inert && modal.classList.contains('aberto')) {
                body.querySelector('[data-cm-fase][aria-pressed="true"]')?.focus();
              }
            },
          });
          return;
        }
        const antesXp = capturarXpDaBatalha(save, aliados);
        const res = concluirFaseCampanhaMini(save, fase.id, resumoFinal, { batalhaId: ini.batalhaId, previa });
        if (res.fugiu) {
          pararRepeticao();
          atualizarHud?.();
          renderMapa();
          if (modal.classList.contains('aberto') && !document.querySelector('dialog[open], #res-batalha-overlay')) {
            // O Refúgio permanece aberto abaixo da Mini. Só bloqueie o foco
            // se houver outro modal visível na frente do mapa.
            const zMapa = Number(getComputedStyle(modal).zIndex) || 0;
            const modalNaFrente = [...document.querySelectorAll('.modal-bg.aberto:not(#modal-campanha-mini)')]
              .some((el) => el.getClientRects().length && (Number(getComputedStyle(el).zIndex) || 0) >= zMapa);
            if (!modalNaFrente) body.querySelector(`[data-cm-lutar="${CSS.escape(fase.id)}"]:enabled`)?.focus({ preventScroll: true });
          }
          return;
        }
        if (res.jaPago) {
          pararRepeticao();
          atualizarHud?.();
          renderMapa();
          mostrarToast?.('O resultado desta batalha já foi registrado.');
          return;
        }
        const xpParticipantes = medirXpDaBatalha(save, antesXp);
        if (res.venceu) definirVitoriaTutorial11(getSave(), fase.id);
        salvar?.();
        atualizarHud?.();
        renderMapa();
        const estatisticas = resumo?.estatisticas?.map((stat) => {
          // O id de arena a0..a3 é atribuído em ordem ao snapshot da formação inicial.
          const entrada = aliados[Number(/^a(\d+)$/.exec(stat.id)?.[1])];
          const arte = entrada?.arte || ARTE_DA_ESPECIE[stat.nome] || (stat.nome ? `assets/monsters/${stat.nome.toLowerCase()}/sprite-front.png` : '');
          return { ...stat, arte: arte ? `../../../${arte}` : '' };
        });
        mostrarResultado(fase, res, _eraMin, estatisticas, xpParticipantes, !faseJaVencida);
        if (res.venceu && !faseJaVencida && !_eraMin && fase.tipo === 'chefe') {
          mostrarEpilogoHistoria({ id: `mini:${fase.id}:epilogo`, ...contextoHistoriaMini(save), getSave, focoRetorno: document.activeElement });
        }
      },
    });
    sincronizarCamadaArena();
    return true;
  }

  function render() {
    if (visao === 'mapa') renderMapa();
    else renderCapitulos();
  }

  function inserirGuiaSecundarias() {
    if (!getSave().idle?.campanhaMini?.tutorialSecundariasPendente || body.querySelector('[data-cm-guia-secundarias]')) return;
    body.insertAdjacentHTML('afterbegin', '<div class="cm-guia-interativo" role="note">Vencer fases da Mini libera novas missões secundárias. <button type="button" class="cm-btn pri" data-cm-guia-secundarias="1">Ir ao Refúgio para abrir Missões</button></div>');
    marcarAlvoTutorial(body, '[data-cm-guia-secundarias]');
  }

  document.addEventListener('cw-tutorial-secundarias-pronto', () => {
    if (modal.classList.contains('aberto') && !modal.inert) render();
  });

  modal.addEventListener('click', (e) => {
    const t = e.target.closest('button, [data-cm-cap]');
    if (!t) return;
    if (t.hasAttribute('data-cm-diario')) {
      abrirDiarioHistoria({ ...contextoHistoriaMini(getSave()), getSave, focoRetorno: t });
      return;
    }
    if (t.dataset.cmExtra) { iniciarExtraHistoria(t.dataset.cmExtra, t); return; }
    if (t.dataset.cmRepetirAntes) {
      const faseId = t.dataset.cmRepetirAntes;
      const save = getSave();
      const cap = statusCapitulo(save, capAtual);
      const fase = [...(cap?.fasesStatus || []), cap?.escondidaStatus].find(f => f?.id === faseId);
      if (faseId !== faseSelId || !fase?.vencida || !fase.desbloqueada || !repeticaoPodeContinuar(save, save.conta?.uid)) return;
      if (repeticaoPreparada(faseId, save)) pararRepeticao();
      else { repeticao = { fase: faseId, save, contaUid: save.conta?.uid }; pintarRepeticaoAntes(); }
      return;
    }
    if (t.dataset.cmLutar) {
      const faseId = t.dataset.cmLutar;
      const save = getSave();
      const repetirAuto = repeticaoPreparada(faseId, save) && repeticaoPodeContinuar(save, save.conta?.uid);
      if (!repetirAuto && iniciarComHistoria(faseId, t)) return;
      if (!iniciarLuta(faseId, { repetirAuto })) pararRepeticao();
      return;
    }
    pararRepeticao();
    if (tratarCliqueTutorialModo(t.dataset, { save: getSave(), salvar, aoFechar: () => render() })) return;
    if (t.dataset.cmGuiaSecundarias) {
      fecharResultado(); fecharModal('modal-campanha-mini'); window.regiaoExp?.abrir('descanso');
      return;
    }
    if (t.dataset.cmPainelAtalho) {
      const painel = t.dataset.cmPainelAtalho;
      if (painel === 'formacao' || painel === 'equipe') window.regiaoExp?.abrir(painel, 0, 'campanhaMini');
      else { fecharResultado(); fecharModal('modal-campanha-mini'); window.regiaoExp?.abrir(painel); }
      return;
    }
    if (t.dataset.cmVoltar) {
      if (voltarOrigem) { fecharResultado(); fecharModal('modal-campanha-mini'); return; }
      if (visao === 'mapa') { visao = 'capitulos'; renderCapitulos(); }
      else { fecharResultado(); fecharModal('modal-campanha-mini'); window.regiaoExp?.abrir('descanso'); }
      return;
    }
    if (t.dataset.cmCap) {
      const num = Number(t.dataset.cmCap);
      const st = statusCapitulo(getSave(), num);
      if (!st?.desbloqueado) { mostrarToast?.(`Vença o Capítulo ${num - 1} para desbloquear.`); return; }
      if (visao === 'mapa' && capAtual === num) return;
      const focoVeioDoCapitulo = document.activeElement === t;
      capAtual = num;
      faseSelId = proximaFaseDoMapa(st);
      visao = 'mapa';
      renderMapa();
      if (focoVeioDoCapitulo) body.querySelector('[data-cm-fase][aria-pressed="true"]')?.focus({ preventScroll: true });
      return;
    }
    if (t.dataset.cmFase) {
      faseSelId = t.dataset.cmFase;
      renderMapa();
      return;
    }
    if (t.hasAttribute('data-cm-coletar-baus')) {
      if (coletarBausBtn.disabled || document.querySelector('#cm-bau-recibo[open]')) return;
      coletarBausBtn.disabled = true;
      const save = getSave();
      const { coletados, falhas } = coletarBausDisponiveisCampanhaMini(save, visao === 'mapa' ? capAtual : null);
      const recibos = save.idle.campanhaMini.recibosBau ||= {};
      const grupos = coletados.map(({ chave, premios }) => (recibos[chave] = itensDoBau(premios)));
      if (coletados.length) {
        salvar?.();
        atualizarHud?.();
      }
      render();
      if (!coletados.length && !falhas.length) return;
      mostrarBauMini({
        titulo: coletados.length === 1 ? '1 baú coletado' : `${coletados.length} baús coletados`,
        itens: somarItensDoBau(grupos),
        novo: coletados.length > 0,
        falhas,
        emLote: true,
        aoFechar: () => {
          const atalho = modal.querySelector('.cm-atalho-baus');
          const destino = [atalho, coletarBausBtn].find(botao => botao && !botao.disabled && botao.getClientRects().length);
          (destino || voltarBtn).focus({ preventScroll: true });
        },
      });
      return;
    }
    if (t.dataset.cmBauCap || t.dataset.cmBauFase) {
      const marco = Number(t.dataset.cmBauCap);
      const fase = t.dataset.cmBauFase;
      abrirBauMapa({ fase, marco, aoFechar: () => [...modal.querySelectorAll(fase ? '[data-cm-bau-fase]' : '[data-cm-bau-cap]')]
          .find((botao) => fase ? botao.dataset.cmBauFase === fase : Number(botao.dataset.cmBauCap) === marco)?.focus({ preventScroll: true }) });
      return;
    }
    if (t.dataset.cmFichaUid) {
      const uid = t.dataset.cmFichaUid;
      if (!idsDaPreviaMini(equipeDaPreviaMini(getSave())).includes(uid)) return;
      focoFichaMini = uid;
      window.regiaoExp?.abrir('equipe', 0, 'campanhaMini', { fichaUid: uid });
      return;
    }
    if (t.dataset.cmFormacao) {
      // Deixa o capítulo e a fase montados sob a Formação para o X/Escape voltar aqui.
      window.regiaoExp?.abrir('formacao', 0, 'campanhaMini');
      focoFormacaoMini = modal.inert;
      return;
    }
    if (t.dataset.cmAutoFormar) {
      const fase = FASES_CAMPANHA_POR_ID[t.dataset.cmAutoFormar];
      if (!fase || typeof regrasExpansao.autoFormarParaFase !== 'function') return;
      const save = getSave();
      const slotsAntes = equipeDaPreviaMini(save);
      const antes = idsDaPreviaMini(slotsAntes);
      const nomesAntes = slotsAntes.map(m => m?.especie || 'Vazia');
      const forcarObjetivo = t.dataset.cmForcarObjetivo === '1';
      const resultado = regrasExpansao.autoFormarParaFase(save, fase, { forcarObjetivo });
      const depois = idsDaPreviaMini(equipeDaPreviaMini(save));
      const vagas = vagasMudadasPreviaMini(antes, depois);
      const erro = resultado.ok ? (resultado.objetivoPendente?.mensagem || resultado.avisoRiscoObjetivo?.mensagem || null) : (resultado.motivo || 'Não foi possível formar a equipe.');
      const risco = resultado.ok && resultado.objetivoPendente?.risco === true;
      feedbackEquipeMini = { save, fase: fase.id, idSlots: depois.join('|'), vagas, nomesAntes, erro, risco };
      if (resultado.ok && vagas.length) salvar?.();
      renderMapa();
      body.querySelector('[data-cm-auto-formar]')?.focus({ preventScroll:true });
      body.querySelector('.cm-eq-retorno')?.scrollIntoView({ block:'nearest', inline:'nearest' });
      return;
    }
    if (t.dataset.cmComprarRapida) { abrirCompraRapida(); return; }
    if (t.dataset.cmLiberarVagas !== undefined) { avisarVagasReliquias(); return; }
    if (t.dataset.cmRapida) {
      if (abrirPendenciaTutorial() || mostrarLicaoDomadorMini(getSave(), salvar)) return;
      const fase = FASES_CAMPANHA_POR_ID[t.dataset.cmRapida];
      const estado = getSave();
      if (!saldoTicketsRapidaMini(estado)) { abrirCompraRapida(); return; }
      const antesXp = capturarXpDaBatalha(estado);
      const r = batalhaRapidaCampanhaMini(estado, t.dataset.cmRapida);
      const xpParticipantes = medirXpDaBatalha(estado, antesXp);
      if (!r.ok) { if (r.lotada) avisarVagasReliquias(); else mostrarToast?.(r.motivo || 'Batalha rápida indisponível.'); atualizarRecursosTop(); return; }
      definirVitoriaTutorial11(getSave(), fase.id);
      salvar?.();
      atualizarHud?.();
      renderMapa();
      mostrarResultado(fase, { ...r, venceu: true }, false, undefined, xpParticipantes);
    }
  });

  function abrir(capitulo = null, { faseId, aoVoltar } = {}) {
    pararRepeticao();
    if (abrirPendenciaTutorial()) return;
    if (painelAprovado && !capitulo && !faseId && !['campanha','campanha_11'].includes(etapaTutorialInterativo(getSave()))) {
      capitulo = capitulosLiberadosMini(getSave()).at(-1) || 1;
      faseSelId = null;
    }
    const cap = capitulo ? statusCapitulo(getSave(), capitulo) : null;
    const destino = faseId ? [...(cap?.fasesStatus || []), cap?.escondidaStatus]
      .find((f) => f?.id === faseId && f.desbloqueada) : null;
    if (faseId && !destino) return false;
    voltarOrigem = typeof aoVoltar === 'function' ? aoVoltar : null;
    if (cap?.desbloqueado) {
      capAtual = capitulo;
      if (destino) faseSelId = destino.id;
      visao = 'mapa';
    } else {
      visao = 'capitulos';
    }
    const shell = modal.querySelector('.cm-shell');
    if (shell) aplicarFundoTelaSobDemanda(shell, 'campanha-mini');
    render();
    abrirModal('modal-campanha-mini');
    if (destino) voltarBtn.focus({ preventScroll: true });
    mostrarLicaoDomadorMini(getSave(), salvar);
    return true;
  }

  let focoFichaMini = null, focoFormacaoMini = false, focoEquipeResultadoMini = false;
  function suspenderParaEquipe(ativo) {
    if (ativo) pararRepeticao();
    if (!ativo && voltarOrigem && !modal.classList.contains('aberto')) {
      const retorno = voltarOrigem;
      voltarOrigem = null;
      queueMicrotask(retorno);
    }
    if (modal.inert === ativo) return;
    modal.inert = ativo;
    modal.classList.toggle('cm-equipe-aberta', ativo);
    if (!ativo && modal.classList.contains('aberto')) {
      render();
      const alvo = focoFichaMini
        ? [...body.querySelectorAll('[data-cm-ficha-uid]')].find(b => b.dataset.cmFichaUid === focoFichaMini)
        : focoFormacaoMini ? body.querySelector('[data-cm-formacao]')
        : focoEquipeResultadoMini ? (body.querySelector('[data-cm-fase][aria-pressed="true"]') || voltarBtn)
        : null;
      alvo?.focus({ preventScroll: true });
      alvo?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    }
    if (!ativo) { focoFichaMini = null; focoFormacaoMini = false; focoEquipeResultadoMini = false; }
  }
  return { abrir, render, fecharResultado, suspenderParaEquipe, descartarRetornoOrigem: () => { voltarOrigem = null; } };
}
