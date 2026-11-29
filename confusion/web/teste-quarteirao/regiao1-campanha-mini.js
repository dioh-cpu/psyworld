// Campanha Mini — tela inteira do modo história (12 capítulos × 10 fases + fase escondida)
// Conectada às regras puras em regiao1-campanha-mini-regras.js e à arena existente (telaBatalha).
import {
  CAPITULOS_CAMPANHA_MINI,
  FASES_CAMPANHA_POR_ID,
  statusCapitulo,
  iniciarFaseCampanhaMini,
  concluirFaseCampanhaMini,
  batalhaRapidaCampanhaMini,
  coletarBauFase,
  coletarBauCapitulo,
  ESSENCIAS_PARES,
} from './regiao1-campanha-mini-regras.js';
import { garantirEstadoIdle } from './regiao1-idle.js';
import { membrosFormacao } from './regiao1-exp-regras.js';
import * as regrasExpansao from './regiao1-exp-regras.js';
import { bonusDoMembro } from './regiao1-halloween-regras.js';
import { arteDoIndividuo } from './regiao1-halloween-dados.js';
import { NOME_ELEMENTO } from '../core.js';
import { mostrarResultadoBatalha, fecharResultadoBatalha } from './regiao1-resultado-ui.js';
import { renderBalaoTutorialModo, tratarCliqueTutorialModo } from './regiao1-tutoriais-modos.js';
import { aplicarFundoTelaSobDemanda } from './regiao1-perf-mobile.js';
import { avancarTutorialInterativo, etapaTutorialInterativo } from './regiao1-tutorial-interativo.js';

const esc = (t) => String(t ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const pad2 = (n) => String(n).padStart(2, '0');
const KIT_CM = (p) => `../../../assets/confusion/interface/kit-v2/${p}`;
const CAMPANHA_MINI_V2_ATIVO = false; // ativar quando GPT entregar assets/confusion/interface/campanha-mini-v2/
const capaCapitulo = (num) => (CAMPANHA_MINI_V2_ATIVO
  ? `../../../assets/confusion/interface/campanha-mini-v2/cap-${pad2(num)}.webp`
  : `../../../assets/confusion/interface/estrategia/reinos/${pad2(num)}/cidade-conceito.webp`);
const COORDS_CM_V2 = {}; // preenchido por campanha-mini-v2/coordenadas.json quando disponível

// Coordenadas automáticas em trilha sinuosa (% do mapa) — prontas para substituir por campanha-mini-v2/coordenadas.json quando o GPT entregar.
const PONTOS_TRILHA = [
  [10, 74], [20, 56], [30, 72], [40, 48], [50, 32],
  [60, 56], [69, 74], [78, 52], [86, 66], [92, 34],
];
const PONTO_ESCONDIDA = [50, 78];

const COR_EL = {
  fogo: '#fb923c', agua: '#38bdf8', planta: '#4ade80', terra: '#fbbf24', luz: '#fde047',
  trevas: '#c084fc', neutro: '#e2e8f0', lutador: '#f87171', voador: '#60a5fa',
  veneno: '#d8b4fe', psiquico: '#f472b6', inseto: '#a3e635', pedra: '#e7c9a9',
  fantasma: '#c4b5fd', eletrico: '#fde047', gelo: '#67e8f9', dragao: '#a5b4fc',
  aco: '#cbd5e1', fada: '#f9a8d4',
};

const CSS_CM = `
#modal-campanha-mini.modal-bg{padding:0!important;z-index:55}
#modal-campanha-mini .cm-shell{width:100vw;height:100dvh;max-width:100vw;max-height:100dvh;padding:env(safe-area-inset-top,0px) env(safe-area-inset-right,0px) env(safe-area-inset-bottom,0px) env(safe-area-inset-left,0px);box-sizing:border-box;background:linear-gradient(180deg,rgba(14,9,24,.84),rgba(8,6,18,.95));background-size:cover;background-position:center;color:#fff3e7;display:flex;flex-direction:column;overflow:hidden}
.cm-top{display:flex;align-items:center;gap:8px;padding:7px 14px;background:linear-gradient(180deg,rgba(24,13,36,.92),rgba(12,7,22,.96)),url('../../../assets/confusion/interface/kit-v2/cabecalho.png') center / 100% 100% no-repeat;border-bottom:1px solid rgba(243,194,122,.38);flex-shrink:0}
.cm-top h3{margin:0;font-size:15px;color:#fde68a;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;text-shadow:0 1px 3px rgba(0,0,0,.85)}
.cm-top .cm-sub{font-size:11.5px;color:#d6dbe4;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;text-shadow:0 1px 2px rgba(0,0,0,.8)}
.cm-top .cm-dir{margin-left:auto;display:flex;align-items:center;gap:6px;flex-shrink:0}
.cm-guia-interativo{flex:none;padding:5px 12px;background:#142033;border-bottom:1px solid #facc15;font-size:12px;color:#fff3e7}
.cm-btn{background:url('../../../assets/confusion/interface/kit-v2/botao-secundario-normal.png') center / 100% 100% no-repeat,#221836;border:1px solid rgba(243,194,122,.28);color:#fff3e7;border-radius:8px;padding:6px 12px;font-size:12px;font-weight:700;cursor:pointer;white-space:nowrap;text-shadow:0 1px 2px rgba(0,0,0,.85)}
.cm-btn:hover:not(:disabled){background-image:url('../../../assets/confusion/interface/kit-v2/botao-secundario-hover.png');border-color:#fde68a}
.cm-btn.pri{background:url('../../../assets/confusion/interface/kit-v2/botao-principal-normal.png') center / 100% 100% no-repeat,linear-gradient(135deg,#c9863f,#8a4f21);border-color:#fde68a;color:#fff7ed}
.cm-btn.pri:hover:not(:disabled){background-image:url('../../../assets/confusion/interface/kit-v2/botao-principal-hover.png')}
.cm-btn.ouro{background:url('../../../assets/confusion/interface/kit-v2/botao-principal-normal.png') center / 100% 100% no-repeat,linear-gradient(135deg,#b45309,#d97706);border-color:#fde047;color:#fff7ed}
.cm-btn:disabled{background-image:url('../../../assets/confusion/interface/kit-v2/botao-secundario-desativado.png');opacity:.55;cursor:not-allowed}
.cm-body{flex:1;min-height:0;overflow-y:auto;overflow-x:hidden;-webkit-overflow-scrolling:touch;padding:10px 14px;display:flex;flex-direction:column;gap:10px;max-width:1160px;width:100%;margin:0 auto;box-sizing:border-box}
.cm-caps{display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:10px}
.cm-cap{position:relative;border-radius:12px;overflow:hidden;border:1px solid rgba(243,194,122,.36);background:linear-gradient(180deg,rgba(26,16,42,.95),rgba(13,9,24,.98));cursor:pointer;display:flex;flex-direction:column;transition:transform .12s,border-color .12s,box-shadow .12s;box-shadow:0 6px 18px rgba(0,0,0,.45)}
.cm-cap:hover{transform:translateY(-2px);border-color:#fde68a;box-shadow:0 8px 22px rgba(243,194,122,.22)}
.cm-cap.bloq{opacity:.68;filter:grayscale(.35)}
.cm-cap-img{height:98px;width:100%;object-fit:cover;display:block;background:#0a162b}
.cm-cap-info{padding:8px 10px;display:flex;flex-direction:column;gap:4px}
.cm-cap-tit{display:flex;justify-content:space-between;align-items:center;gap:6px;font-size:12.5px;font-weight:700;color:#fff3e7;text-shadow:0 1px 2px rgba(0,0,0,.8)}
.cm-cap-meta{display:flex;justify-content:space-between;align-items:center;font-size:11px;color:#d6dbe4}
.cm-tag{display:inline-flex;align-items:center;padding:2px 7px;border-radius:999px;font-size:10.5px;font-weight:700;background:rgba(15,23,42,.88);color:#fff3e7;border:1px solid rgba(255,255,255,.22)}
.cm-cap-lock{position:absolute;top:7px;right:7px;background:rgba(8,6,18,.88);border:1px solid rgba(243,194,122,.4);color:#fff3e7;border-radius:999px;padding:2px 8px;font-size:11px;font-weight:700}
.cm-cap-estrelas{color:#fde047;font-weight:800;font-size:11.5px;text-shadow:0 1px 2px rgba(0,0,0,.85)}
.cm-mapa-wrap{display:grid;grid-template-columns:1fr 330px;gap:12px;flex:1;min-height:0;overflow:hidden}
.cm-mapa-col{display:flex;flex-direction:column;gap:8px;min-height:0}
.cm-mapa-canvas{position:relative;flex:1;min-height:220px;border-radius:14px;overflow:hidden;border:2px solid rgba(243,194,122,.38);background:radial-gradient(circle at 50% 45%,#1a1433,#090714);box-shadow:inset 0 0 36px rgba(0,0,0,.65),0 8px 24px rgba(0,0,0,.5)}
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
.cm-ini-lista{display:flex;flex-wrap:wrap;gap:5px;margin-top:4px}
.cm-ini-chip{background:rgba(26,18,46,.94);border:1px solid rgba(243,194,122,.28);border-radius:7px;padding:3px 7px;font-size:11px;color:#fff3e7}
.cm-conds{margin:4px 0 0;padding-left:0;list-style:none;display:flex;flex-direction:column;gap:3px}
.cm-conds li{font-size:11.5px;color:#d6dbe4}
.cm-conds li.ok{color:#fde047;font-weight:700}
.cm-acoes{display:grid;grid-template-columns:1fr 1fr;gap:6px;padding-top:6px;border-top:1px solid rgba(243,194,122,.22);flex-shrink:0}
.cm-auto-formar-toggle{grid-column:1 / -1;display:flex;align-items:center;gap:6px;min-width:0;color:#d6dbe4;font-size:10.5px;line-height:1.25;cursor:pointer}
.cm-auto-formar-toggle input{margin:0;flex:0 0 auto;accent-color:#fde047}
.cm-acoes .cm-btn.full{grid-column:1 / -1}
.cm-acoes .cm-btn{background-image:none!important;background-color:#28172f}
.cm-acoes .cm-btn.pri{background-color:#8a4b20}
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
.cm-acoes:has([data-cm-auto-formar]){grid-template-columns:repeat(4,minmax(0,1fr))}
.cm-acoes:has([data-cm-auto-formar]) .cm-btn.full{grid-column:auto}
.cm-acoes:has([data-cm-auto-formar]) .cm-btn{min-width:0;white-space:normal;line-height:1.1}
@media (orientation:landscape) and (max-height:500px){
  .cm-acoes{grid-template-columns:repeat(3,minmax(0,1fr));gap:4px}
  .cm-acoes .cm-btn.full{grid-column:auto}
  .cm-acoes .cm-btn{min-width:0;min-height:40px;padding:4px 2px;font-size:10px;white-space:normal;line-height:1.1}
}
@media (max-width:680px){
  .cm-mapa-wrap{grid-template-columns:1fr;overflow-y:auto}
  .cm-mapa-canvas{min-height:190px;flex:none}
  .cm-ficha{overflow:visible}
  .cm-acoes{grid-template-columns:repeat(3,minmax(0,1fr));gap:4px}
  .cm-acoes .cm-btn.full{grid-column:auto}
  .cm-acoes .cm-btn{min-width:0;min-height:44px;padding:5px 3px;font-size:10px;white-space:normal;line-height:1.1}
}
`;

function garantirEstilo() {
  if (document.getElementById('cm-style')) return;
  const s = document.createElement('style');
  s.id = 'cm-style';
  s.textContent = CSS_CM;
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
        <span id="cm-recursos" class="modal-recursos"></span>
      </div>
    </div>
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

function formatarPremiosChips(premios) {
  if (!premios) return '';
  const chips = [];
  if (premios.ouro) chips.push(`🪙 +${premios.ouro}`);
  if (premios.diamantes) chips.push(`💎 +${premios.diamantes}`);
  if (premios.xpFormacao) chips.push(`✨ +${premios.xpFormacao} XP`);
  if (premios.pocoes) {
    for (const [id, q] of Object.entries(premios.pocoes)) {
      if (q > 0) chips.push(`🧪 ${id.replace('pocao_xp_', 'XP ').toUpperCase()} ×${q}`);
    }
  }
  if (premios.essencias?.menor) chips.push(`💠 Essência Menor ×${premios.essencias.menor}`);
  if (premios.essencias?.media) chips.push(`💠 Essência Média ×${premios.essencias.media}`);
  if (premios.reliquias?.length) chips.push(`🏺 Relíquia ×${premios.reliquias.length}`);
  if (premios.ticketsPermanentes) chips.push(`🎟️ +${premios.ticketsPermanentes} Tickets`);
  if (premios.ticketsSemanais) chips.push(`🎫 +${premios.ticketsSemanais} Semanais`);
  return chips.map((c) => `<span class="cm-tag">${esc(c)}</span>`).join('');
}

export function iniciarCampanhaMini({ getSave, salvar, mostrarToast, abrirModal, fecharModal, tela, batalhaBloqueando, atualizarHud }) {
  garantirEstilo();
  const modal = garantirModal();
  const titEl = modal.querySelector('#cm-titulo');
  const subEl = modal.querySelector('#cm-sub');
  const recEl = modal.querySelector('#cm-recursos');
  const body = modal.querySelector('#cm-body');
  const guiaEl = modal.querySelector('#cm-guia-interativo');
  const voltarBtn = modal.querySelector('[data-cm-voltar]');

  let visao = 'capitulos'; // 'capitulos' | 'mapa'
  let capAtual = 1;
  let faseSelId = '1-1';
  let resultadoOverlay = null;

  function atualizarRecursosTop() {
    const save = getSave();
    if (recEl) {
      const gold = Number(save.recompensas?.gold || 0).toLocaleString('pt-BR');
      const diam = Number(save.recompensas?.diamantes || 0).toLocaleString('pt-BR');
      const tick = Number(save.expansao?.tickets || 0);
      recEl.innerHTML = `<span class="modal-rec-pill" title="Ouro: evoluções, reforço de relíquias e compras"><img class="kit-rec-ico" src="${KIT_CM('recursos/ouro.png')}" alt="Ouro">${gold}</span><span class="modal-rec-pill" title="Diamantes: Passe Premium, invocações e pacotes"><img class="kit-rec-ico" src="${KIT_CM('recursos/diamante.png')}" alt="Diamantes">${diam}</span><span class="modal-rec-pill" title="Tickets de Invocação do Banner Permanente"><img class="kit-rec-ico" src="${KIT_CM('recursos/ticket.png')}" alt="Tickets">${tick}</span>`;
    }
  }

  function proximaFaseDoMapa(st) {
    for (const f of st.fasesStatus) {
      if (f.desbloqueada && !f.vencida) return f.id;
    }
    return st.fasesStatus[st.fasesStatus.length - 1]?.id || `${st.capitulo}-1`;
  }

  function renderCapitulos() {
    const save = getSave();
    orientarPrimeiraBatalha(save, 'Abra o Capítulo 1 e vença a fase 1-1 para ganhar sua primeira poção de XP.');
    voltarBtn.textContent = '← Refúgio';
    titEl.textContent = '🗺️ Campanha Mini';
    subEl.textContent = '12 capítulos · 10 fases + fase escondida aos 30★';
    atualizarRecursosTop();

    const cards = CAPITULOS_CAMPANHA_MINI.map((cap) => {
      const st = statusCapitulo(save, cap.capitulo);
      const cor = COR_EL[cap.elemento] || '#38bdf8';
      const nomeEl = NOME_ELEMENTO[cap.elemento] || cap.elemento;
      const faixa = cap.faixaNivel ? `Nv. ${cap.faixaNivel[0]}–${cap.faixaNivel[1]}` : '';
      return `<div class="cm-cap ${st.desbloqueado ? '' : 'bloq'}" data-cm-cap="${cap.capitulo}">
        <img class="cm-cap-img" src="${capaCapitulo(cap.capitulo)}" alt="${esc(cap.nome)}" loading="lazy" />
        ${st.desbloqueado ? '' : '<span class="cm-cap-lock">🔒 Bloqueado</span>'}
        <div class="cm-cap-info">
          <div class="cm-cap-tit">
            <span>Cap. ${cap.capitulo} · ${esc(cap.nome)}</span>
            <span class="cm-cap-estrelas">★ ${st.estrelas}/30</span>
          </div>
          <div class="cm-cap-meta">
            <span class="cm-tag" style="border-color:${cor};color:${cor}">${esc(nomeEl)}</span>
            <span>${esc(faixa)}</span>
          </div>
        </div>
      </div>`;
    }).join('');
    body.innerHTML = `${renderBalaoTutorialModo(save, 'campanha_mini')}${renderBalaoTutorialModo(save, 'ondas')}<div class="cm-caps">${cards}</div>`;
  }

  function renderMapa() {
    const save = getSave();
    orientarPrimeiraBatalha(save, 'Selecione a fase 1-1 e toque em Lutar. A primeira vitória rende uma poção de XP.');
    const st = statusCapitulo(save, capAtual);
    if (!st) { visao = 'capitulos'; renderCapitulos(); return; }
    voltarBtn.textContent = '← Capítulos';
    titEl.textContent = `Cap. ${st.capitulo} · ${st.nome}`;
    subEl.textContent = `★ ${st.estrelas}/30 · ${st.escondidaAberta ? 'Fase escondida aberta!' : 'Complete 30★ para abrir a fase escondida'}`;
    atualizarRecursosTop();

    const faseAtualId = proximaFaseDoMapa(st);
    const todasFases = [...st.fasesStatus, ...(st.escondidaAberta ? [st.escondidaStatus] : [])];
    if (!todasFases.some((f) => f.id === faseSelId)) faseSelId = faseAtualId;
    const faseSel = todasFases.find((f) => f.id === faseSelId) || st.fasesStatus[0];

    const pontosStr = PONTOS_TRILHA.map(([x, y]) => `${x},${y}`).join(' ');
    const nosHtml = st.fasesStatus.map((f, idx) => {
      const [x, y] = PONTOS_TRILHA[idx] || [50, 50];
      const cls = ['cm-no', f.tipo];
      if (!f.desbloqueada) cls.push('bloq');
      if (f.id === faseAtualId && f.desbloqueada && !f.vencida) cls.push('atual');
      if (f.id === faseSel.id) cls.push('sel');
      const icone = !f.desbloqueada ? '🔒' : f.tipo === 'chefe' ? '👑' : f.tipo === 'elite' ? '⚔️' : '';
      return `<button class="${cls.join(' ')}" style="left:${x}%;top:${y}%" data-cm-fase="${f.id}" title="${esc(f.nome)}">
        <span>${icone ? `${icone} ` : ''}${f.id}</span>
        ${f.desbloqueada ? `<span class="cm-no-est">${estrelasTxt(f.estrelas)}</span>` : ''}
      </button>`;
    }).join('');

    const escNo = st.escondidaAberta ? (() => {
      const f = st.escondidaStatus;
      const [x, y] = PONTO_ESCONDIDA;
      return `<button class="cm-no escondida ${f.id === faseSel.id ? 'sel' : ''}" style="left:${x}%;top:${y}%" data-cm-fase="${f.id}" title="Fase Escondida · ${esc(f.nome)}">
        <span>✨ ${f.id}</span>
        <span class="cm-no-est">${estrelasTxt(f.estrelas)}</span>
      </button>`;
    })() : '';

    const bausHtml = st.baus.map((b) => {
      const cls = b.coletado ? 'coletado' : b.atingido ? 'pronto' : '';
      const txt = b.coletado ? `✓ ${b.marco}★` : b.atingido ? `🎁 Coletar ${b.marco}★` : `🔒 ${b.marco}★`;
      return `<button class="cm-bau ${cls}" data-cm-bau-cap="${b.marco}" ${b.atingido && !b.coletado ? '' : 'disabled'}>${txt}</button>`;
    }).join('');

    const inimigosHtml = (faseSel.inimigos || []).map(([esp, nv, el, op]) => {
      const nome = op?.nome || esp;
      const cor = COR_EL[el] || '#e2e8f0';
      return `<span class="cm-ini-chip">${op?.chefe ? '👑 ' : ''}${esc(nome)} <span style="color:#d6dbe4">Nv.${nv}</span> <span style="color:${cor}">●</span></span>`;
    }).join('');

    const parNome = ESSENCIAS_PARES[st.parEssencia]?.nome || st.parEssencia || 'Essência';
    const recompPrev = faseSel.tipo === 'chefe'
      ? `🪙 ${600 * st.capitulo} · 💎 30 · 💠 Essências (${parNome}) · 🎟️ +10 Tickets (1ª vez${st.capitulo % 3 === 0 ? ' + 10 Semanais' : ''})`
      : faseSel.tipo === 'elite'
        ? `🪙 ${400 * st.capitulo} · 💎 20 · 🏺 Relíquia Comum`
        : faseSel.tipo === 'escondida'
          ? `🪙 ${600 * st.capitulo} · 💎 30 · 🏺 Relíquia Rara`
          : `🪙 ${200 * st.capitulo} · 💎 10 · 🧪 Poção XP`;

    const podeBauFase = !faseSel.escondida && faseSel.estrelas >= 3 && !faseSel.bauColetado;
    const podeRapida = faseSel.estrelas >= 3 && faseSel.desbloqueada;
    const numOndas = Array.isArray(faseSel.ondas) && faseSel.ondas.length ? faseSel.ondas.length : (Number(faseSel.numero || 1) <= 3 ? 2 : 3);

    body.innerHTML = `<div class="cm-mapa-wrap">
      <div class="cm-mapa-col">
        <div class="cm-mapa-canvas">
          <img class="cm-mapa-bg" src="${capaCapitulo(st.capitulo)}" alt="" />
          <div class="cm-mapa-scrim"></div>
          <svg class="cm-mapa-svg" viewBox="0 0 100 100" preserveAspectRatio="none">
            <polyline points="${pontosStr}" fill="none" stroke="rgba(253,230,138,.62)" stroke-width="1.5" stroke-dasharray="2.6 1.8" stroke-linecap="round" stroke-linejoin="round" />
          </svg>
          ${nosHtml}
          ${escNo}
        </div>
        <div class="cm-baus">
          <span style="font-size:11.5px;color:#fde68a;font-weight:700">Baús do Capítulo (★ ${st.estrelas}/30):</span>
          ${bausHtml}
        </div>
      </div>
      <div class="cm-ficha">
        <h4>
          <span>${esc(faseSel.id)} · ${esc(faseSel.nome)}</span>
          <span class="cm-cap-estrelas">${estrelasTxt(faseSel.estrelas)}</span>
        </h4>
        <div class="cm-ficha-scroll">
          <div class="cm-box">
            <div><b>Nível recomendado:</b> ${faseSel.nivel} · <b>🌊 Ondas:</b> ${numOndas}</div>
            <div style="margin-top:4px"><b>Inimigos:</b></div>
            <div class="cm-ini-lista">${inimigosHtml}</div>
          </div>
          <div class="cm-box">
            <b>Condições das 3 Estrelas:</b>
            <ul class="cm-conds">
              <li class="${faseSel.estrelas >= 1 ? 'ok' : ''}">★ Vencer a batalha</li>
              <li class="${faseSel.estrelas >= 2 ? 'ok' : ''}">★ Todos os aliados vivos ao final</li>
              <li class="${faseSel.estrelas >= 3 ? 'ok' : ''}">★ ${esc(faseSel.condicaoEstrela3?.texto || 'Usar suprema')}</li>
            </ul>
          </div>
          <div class="cm-box">
            <b>Recompensas (1ª vitória):</b>
            <div style="margin-top:3px;color:#fde68a">${esc(recompPrev)}</div>
            ${!faseSel.escondida ? `<div style="margin-top:6px"><button class="cm-btn ${podeBauFase ? 'ouro' : ''}" data-cm-bau-fase="${faseSel.id}" ${podeBauFase ? '' : 'disabled'}>${faseSel.bauColetado ? '✓ Baú 3★ coletado' : '🎁 Baú 3★ (20💎 + Essência)'}</button></div>` : ''}
          </div>
        </div>
        <div class="cm-acoes">
          ${typeof regrasExpansao.autoFormarParaFase === 'function' ? `<label class="cm-auto-formar-toggle" title="Reavalia a equipe automaticamente ao iniciar cada fase, preservando sua formação enquanto estiver desligado"><input type="checkbox" data-cm-auto-formar-continuo ${save.idle?.autoFormarCampanhaMini ? 'checked' : ''} /> Auto formar automaticamente a cada fase</label>` : ''}
          <button class="cm-btn" data-cm-formacao="1">🛡️ Formação</button>
          <button class="cm-btn" data-cm-rapida="${faseSel.id}" ${podeRapida ? '' : 'disabled'} title="${podeRapida ? 'Concluir instantaneamente (já tem 3★)' : 'Libera ao atingir 3★ nesta fase'}">⏩ Batalha rápida</button>
          ${typeof regrasExpansao.autoFormarParaFase === 'function' ? `<button class="cm-btn" data-cm-auto-formar="${faseSel.id}" aria-label="Auto formar com melhores Oníricos para essa fase" title="Auto formar com melhores Oníricos para essa fase">✨ Auto formar</button>` : ''}
          <button class="cm-btn pri full" data-cm-lutar="${faseSel.id}" ${faseSel.desbloqueada ? '' : 'disabled'}>⚔️ Lutar</button>
        </div>
      </div>
    </div>`;
  }

  function orientarPrimeiraBatalha(save, instrucao) {
    const primeiraFase = statusCapitulo(save, 1)?.fasesStatus[0];
    const mostrar = save.idle?.exp?.tut?.trilha_interativa === 'pocao' && !primeiraFase?.vencida;
    guiaEl.hidden = !mostrar;
    guiaEl.textContent = mostrar ? instrucao : '';
  }

  function mostrarResultado(fase, res) {
    const proxId = !fase.escondida && fase.numero < 10 ? `${fase.capitulo}-${fase.numero + 1}` : null;
    const stCap = statusCapitulo(getSave(), fase.capitulo);
    const proxDesbl = Boolean(proxId && stCap?.fasesStatus?.some((f) => f.id === proxId && f.desbloqueada));
    const ensinarPocao = etapaTutorialInterativo(getSave()) === 'pocao';
    const estrelas = res.rapida ? 3 : (res.estrelas || 0);
    const destaqueBanner = res.premios?.ticketsPermanentes
      ? `🎉 Capítulo ${fase.capitulo} concluído! +${res.premios.ticketsPermanentes} Tickets Permanentes${res.premios.ticketsSemanais ? ` + ${res.premios.ticketsSemanais} Tickets Semanais!` : '!'}`
      : null;
    mostrarResultadoBatalha({
      titulo: res.rapida ? '⏩ Batalha Rápida Concluída' : res.venceu ? '🏆 Vitória na Campanha Mini!' : '💀 Derrota',
      subtitulo: `Fase ${fase.id} · ${fase.nome}`,
      venceu: res.venceu !== false,
      rapida: Boolean(res.rapida),
      estrelas,
      detalhesEstrelas: res.detalhesEstrelas,
      condicaoEstrela3Texto: fase.condicaoEstrela3?.texto || '',
      destaqueBanner,
      save: getSave(),
      xpPorOnirico: res.premios?.xpFormacao || 0,
      premios: res.premios,
      podeProxima: proxDesbl && !ensinarPocao,
      rotuloProxima: 'Próxima fase →',
      onProxima: () => { faseSelId = proxId; renderMapa(); },
      podeRepetir: !ensinarPocao,
      onRepetir: () => iniciarLuta(fase.id),
      rotuloVoltar: ensinarPocao ? 'Abrir Equipe' : '🗺️ Mapa',
      onVoltar: () => {
        if (!ensinarPocao) { renderMapa(); return; }
        fecharModal('modal-campanha-mini');
        window.regiaoExp?.abrir('equipe', 0, 'descanso');
        mostrarToast?.('Você recebeu uma poção de XP! Escolha um Onírico e use a poção nele.');
      },
    });
  }

  function fecharResultado() {
    fecharResultadoBatalha();
  }

  function iniciarLuta(faseId) {
    if (batalhaBloqueando?.()) { mostrarToast?.('Já existe uma batalha em andamento.'); return; }
    const save = getSave();
    const ini = iniciarFaseCampanhaMini(save, faseId);
    if (!ini.ok) { mostrarToast?.(ini.motivo || 'Não foi possível iniciar a fase.'); atualizarRecursosTop(); return; }
    if (save.idle?.autoFormarCampanhaMini && typeof regrasExpansao.autoFormarParaFase === 'function') {
      const auto = regrasExpansao.autoFormarParaFase(save, ini.fase);
      if (auto.ok) {
        salvar?.();
        const requisito = auto.requisitoEstrela3;
        if (requisito?.atendido === false) {
          const faltam = Math.max(0, requisito.minimo - requisito.disponiveis);
          mostrarToast?.(`Equipe ajustada; faltam ${faltam} Onírico(s) de ${requisito.valor} para a 3ª estrela.`);
        } else if (requisito?.acaoNecessaria) {
          mostrarToast?.('Equipe ajustada. Use uma suprema durante a batalha para a 3ª estrela.');
        }
      }
    }
    salvar?.();
    atualizarRecursosTop();
    const fase = ini.fase;
    const idle = garantirEstadoIdle(save);
    const aliados = membrosFormacao(idle).map(({ m, vaga }) => ({
      uid: m.uid,
      especie: m.especie,
      nivel: m.nivel || 1,
      ...(m.elemento ? { elemento: m.elemento } : {}),
      bonus: bonusDoMembro(m),
      vaga,
      arte: arteDoIndividuo(m),
    }));
    // Fundo da LUTA (não o mapa do capítulo): pronto para batalha-v2/cap-XX-panorama.webp (e cap-XX-chefe.webp) quando o GPT entregar
    const BATALHA_V2_ATIVO = false;
    const arenaV2 = fase.tipo === 'chefe'
      ? `assets/confusion/interface/batalha-v2/cap-${pad2(fase.capitulo)}-chefe.webp`
      : `assets/confusion/interface/batalha-v2/cap-${pad2(fase.capitulo)}-panorama.webp`;
    const arenaUrl = fase.arena || (BATALHA_V2_ATIVO ? arenaV2 : `assets/confusion/interface/estrategia/reinos/${pad2(fase.capitulo)}/arena-chefe.webp`);
    tela.abrir({
      titulo: `Campanha Mini · ${fase.id}`,
      sub: fase.nome,
      arena: arenaUrl,
      aliados,
      inimigos: fase.ondas?.[0] || fase.inimigos,
      ondas: fase.ondas?.slice(1) || [], // asutaroto: fase.ondas = [[onda1], [onda2], [onda3]]
      ritmo: 420,
      regiao: fase.capitulo,
      save,
      onFim: (venceu, _frac, _eraMin, resumo) => {
        const resumoFinal = resumo || { venceu: Boolean(venceu), todosVivos: false, classes: {}, elementos: {}, supremasUsadas: 0 };
        const res = concluirFaseCampanhaMini(getSave(), fase.id, resumoFinal, { batalhaId: ini.batalhaId });
        salvar?.();
        atualizarHud?.();
        renderMapa();
        mostrarResultado(fase, res);
      },
    });
  }

  function render() {
    if (visao === 'mapa') renderMapa();
    else renderCapitulos();
  }

  modal.addEventListener('click', (e) => {
    const t = e.target.closest('button, [data-cm-cap]');
    if (!t) return;
    if (tratarCliqueTutorialModo(t.dataset, { save: getSave(), salvar, aoFechar: () => render() })) return;
    if (t.dataset.cmVoltar) {
      if (visao === 'mapa') { visao = 'capitulos'; renderCapitulos(); }
      else { fecharResultado(); fecharModal('modal-campanha-mini'); window.regiaoExp?.abrir('descanso'); }
      return;
    }
    if (t.dataset.cmCap) {
      const num = Number(t.dataset.cmCap);
      const st = statusCapitulo(getSave(), num);
      if (!st?.desbloqueado) { mostrarToast?.(`Vença o Capítulo ${num - 1} para desbloquear.`); return; }
      capAtual = num;
      faseSelId = proximaFaseDoMapa(st);
      visao = 'mapa';
      renderMapa();
      return;
    }
    if (t.dataset.cmFase) {
      faseSelId = t.dataset.cmFase;
      renderMapa();
      return;
    }
    if (t.dataset.cmBauCap) {
      const r = coletarBauCapitulo(getSave(), capAtual, Number(t.dataset.cmBauCap));
      if (r.ok) { salvar?.(); atualizarHud?.(); renderMapa(); mostrarToast?.(`Baú ${t.dataset.cmBauCap}★ coletado!`); }
      else mostrarToast?.(r.motivo || 'Baú indisponível.');
      return;
    }
    if (t.dataset.cmBauFase) {
      const r = coletarBauFase(getSave(), t.dataset.cmBauFase);
      if (r.ok) { salvar?.(); atualizarHud?.(); renderMapa(); mostrarToast?.('Baú 3★ coletado! +20 💎 + Essência'); }
      else mostrarToast?.(r.motivo || 'Baú indisponível.');
      return;
    }
    if (t.dataset.cmFormacao) {
      fecharModal('modal-campanha-mini');
      window.regiaoExp?.abrir('equipe');
      return;
    }
    if (t.dataset.cmAutoFormar) {
      const fase = FASES_CAMPANHA_POR_ID[t.dataset.cmAutoFormar];
      if (!fase || typeof regrasExpansao.autoFormarParaFase !== 'function') return;
      const resultado = regrasExpansao.autoFormarParaFase(getSave(), fase);
      if (resultado.ok) {
        salvar?.();
        const objetivo = resultado.requisitoEstrela3;
        mostrarToast?.(objetivo?.atendido === false
          ? `Formação ajustada; faltam ${Math.max(0, objetivo.minimo - objetivo.disponiveis)} Onírico(s) de ${objetivo.valor} para a 3ª estrela.`
          : objetivo?.acaoNecessaria
            ? 'Formação ajustada. Use uma suprema durante a batalha para a 3ª estrela.'
            : 'Formação ajustada para esta fase.');
      }
      else mostrarToast?.(resultado.motivo || 'Não foi possível formar a equipe.');
      renderMapa();
      return;
    }
    if (t.dataset.cmLutar) {
      iniciarLuta(t.dataset.cmLutar);
      return;
    }
    if (t.dataset.cmRapida) {
      const fase = FASES_CAMPANHA_POR_ID[t.dataset.cmRapida];
      const r = batalhaRapidaCampanhaMini(getSave(), t.dataset.cmRapida);
      if (!r.ok) { mostrarToast?.(r.motivo || 'Batalha rápida indisponível.'); atualizarRecursosTop(); return; }
      salvar?.();
      atualizarHud?.();
      renderMapa();
      mostrarResultado(fase, { ...r, venceu: true });
    }
  });

  modal.addEventListener('change', (e) => {
    const controle = e.target.closest?.('[data-cm-auto-formar-continuo]');
    if (!controle) return;
    const save = getSave();
    const idle = garantirEstadoIdle(save);
    idle.autoFormarCampanhaMini = Boolean(controle.checked);
    salvar?.();
    mostrarToast?.(idle.autoFormarCampanhaMini
      ? 'Auto formar será aplicado ao iniciar cada fase.'
      : 'Auto formar por fase desativado.');
    renderMapa();
  });

  function abrir(capitulo = null) {
    if (etapaTutorialInterativo(getSave()) === 'invocacao') {
      mostrarToast?.('Faça uma invocação de 10 primeiro.');
      return;
    }
    if (avancarTutorialInterativo(getSave(), 'campanha')) {
      salvar?.();
      mostrarToast?.('Escolha uma fase e prepare sua equipe para a aventura.');
    }
    if (capitulo && statusCapitulo(getSave(), capitulo)?.desbloqueado) {
      capAtual = capitulo;
      visao = 'mapa';
    } else {
      visao = 'capitulos';
    }
    const shell = modal.querySelector('.cm-shell');
    if (shell) aplicarFundoTelaSobDemanda(shell, 'campanha-mini');
    render();
    abrirModal('modal-campanha-mini');
  }

  return { abrir, render, fecharResultado };
}
