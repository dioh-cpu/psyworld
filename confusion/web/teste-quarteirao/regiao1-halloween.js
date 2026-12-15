import { confirmarGastoDiamantes } from './regiao1-confirmar-diamantes.js';
import { passeDe } from './regiao1-passe-regras.js';
import { renderInimigosTorre } from './regiao1-torre-encontros.js';
import { marcaElementos } from './regiao1-icone-elemento.js';
import { abrirCompraTicketsBanner } from './regiao1-compra-tickets-banner-ui.js';
import { ehBrilhanteRevelado, garantirEstiloMolduraShiny } from './regiao1-revelacao-brilhante.js';
import { attrsBrilhante } from './regiao1-brilhante.js';
import { formaExibidaDoIndividuo } from './regiao1-nomes-formas.js';
import { rotuloChanceBrilhanteBanner } from './regiao1-banner-chances.js';
import { mostrarResultadoBatalha } from './regiao1-resultado-ui.js';
import { premiarOvosBrilhantesDaVitoria } from './regiao1-ovos-regras.js';
// Evento de Halloween (interface): Banner Mensal com contador e garantias, coleção e progressão, Torre de 4 × 100 andares,
// e Loja da Torre. Regras em regiao1-halloween-regras.js; dados em regiao1-halloween-dados.js.
import * as H from './regiao1-halloween-regras.js';
import { EDICAO, BANNER_HW, LINHAGENS_HW, LOJA_TORRE, LOJA_VISUAL, arteItemLoja, TORRE, formaDoTier, BONUS_TIER, ARTES_HW, arteDoIndividuo, NOME_TICKET_RAPIDA_HALLOWEEN } from './regiao1-halloween-dados.js';
import { POCOES, aplicarXp, tierDe, estrelasDe, faixaEstrela, bonusEstrelas, infoClasse } from './regiao1-progressao.js';
import { KITS } from './regiao1-batalha-habilidades.js';
import { membrosFormacao } from './regiao1-exp-regras.js';
import { revelarInvocacao } from './regiao1-revelacao.js';
import { arteVisualInicial, shinyInicialComArtePropria } from './regiao1-iniciais-visuais.js';
const AVISO_TORRE_HALLOWEEN = 'Conclua o capítulo 8 da Campanha Mini para liberar a Torre de Halloween.';



const esc = (t) => String(t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
// Snapshot do aliado na Torre de Halloween: carrega o visual do inicial
// (grátis/shiny própria) p/ o campo, como na Campanha Mini e na Hunt;
// sem isso o inicial F1 com roupa grátis lutava com o idle normal.
export function aliadoTorreHalloween(m, vaga) {
  return { uid: m.uid, especie: m.especie, nivel: m.nivel || 1, bonus: H.bonusDoMembro(m), vaga,
    arte: arteDoIndividuo(m), arteVisual: arteVisualInicial(m), artePropriaShiny: shinyInicialComArtePropria(m),
    brilhante: m.brilhante === true || m.shiny === true, visualInicial: m.visualInicial };
}

export function renderizarAbaHalloweenComFoco(modal, origem, indice, render) {
  const focado = origem === origem.ownerDocument.activeElement;
  render(true);
  if (focado) modal.querySelector(`#hw-abas [data-aba="${indice}"]`)?.focus({ preventScroll: true });
}

export function listarColecaoHalloween({ equipe, banco } = {}) {
  const vistos = new Set();
  return [...(Array.isArray(equipe) ? equipe : []), ...(Array.isArray(banco) ? banco : [])].filter(m => {
    if (!H.ehHW(m) || (m.uid && vistos.has(m.uid))) return false;
    if (m.uid) vistos.add(m.uid);
    return true;
  });
}

// Janela mínima entre armar a confirmação da loja (doces) e aceitar o
// clique em "Confirmar": o botão nasce na mesma posição do botão de compra,
// então o 2º clique de um duplo clique confirmaria sem o jogador ver a
// confirmação. Mesma janela das travas de duplo clique (N367).
export const JANELA_CONFIRMACAO_LOJA_HW_MS = 800;
export function confirmacaoLojaHalloweenPronta(armadaEm, agoraMs = Date.now()) {
  return Number.isFinite(armadaEm) && armadaEm > 0 && agoraMs - armadaEm >= JANELA_CONFIRMACAO_LOJA_HW_MS;
}
export function rotuloCompraLojaHalloween({ nome, custo, moeda, saldo, semEstoque, jaTem, limiteConta, limiteDiario, confirmando }) {
  if (semEstoque) return `${nome}: ${H.MOTIVO_CAIXA_MATERIAIS_HW}`;
  if (jaTem) return `Já adquirido: ${nome}`;
  if (limiteConta) return `Limite da conta atingido: ${nome}`;
  if (limiteDiario) return `Limite diário atingido: ${nome}`;
  if (saldo < custo) return `Saldo insuficiente para ${nome}: custa ${custo} ${moeda}`;
  return `${confirmando ? 'Confirmar compra de' : 'Comprar'} ${nome} por ${custo} ${moeda}`;
}

const FORMA = ['base', 'segunda', 'final'];
const COR = { 1: '#9ca3af', 2: '#60a5fa', 3: '#c084fc', 4: '#fbbf24', 5: '#f43f5e', 6: '#e9d5ff' };
// Cards do último lote invocado. Shiny usa a arte normal da linhagem, então
// recebe o filtro brilhante (como na revelação); sem ele a cor some no card.
export function renderResultadoInvocacaoHW(ultimos) {
  return `<div class="bl"><h4>Resultado (${ultimos.length})</h4><div class="res">${ultimos.map((r) => { const lin = LINHAGENS_HW.find((l) => l.especie === r.especie); const nome = formaExibidaDoIndividuo(r)?.nome || r.especie; const sp = lin ? lin.arte[formaDoTier(r.tier)] : ''; const cls = infoClasse(lin?.classe || r.especie); return `<div class="res-card" style="color:${COR[r.tier]}"><div class="res-mold ${r.tier >= 5 ? 'm5' : ''}"${ehBrilhanteRevelado(r) ? ' data-cw-moldura-shiny' : ''} style="--cor-m:${COR[r.tier]}">${sp ? `<img class="sp" src="../../../${sp}" alt="${esc(r.especie)}"${ehBrilhanteRevelado(r) ? attrsBrilhante({ especie: r.especie, shiny: true }) : ''}>` : ''}<img class="ov" src="../../../assets/confusion/interface/banner/moldura-${r.tier}.png" alt="" onerror="this.style.display='none'"></div><b>#${r.pos} ${esc(nome)}${ehBrilhanteRevelado(r) ? ' · Shiny' : ''}</b><br>T${r.tier} · ${r.estrelas || 1}★ · ${esc(cls.nome)}${r.garantia ? `<br>gar.${r.garantia}` : ''}</div>`; }).join('')}</div></div>`;
}

// Card da Coleção: shiny usa a arte normal da linhagem, então recebe o
// filtro brilhante (como no resultado); sem ele a cor some no card.
export function renderColecionadoHalloween(m) {
  const lin = LINHAGENS_HW.find((l) => l.especie === m.especie);
  const t = tierDe(m), est = estrelasDe(m), cls = infoClasse(lin?.classe || m.especie);
  const b0 = BONUS_TIER(t), bEst = bonusEstrelas(est);
  return `<div class="bl hw-colecionado"><img class="ph" src="../../../${arteDoIndividuo(m)}" alt=""${ehBrilhanteRevelado(m) ? attrsBrilhante({ especie: m.especie, shiny: true }) : ''}><div><h4 style="color:${COR[t]}">${esc(m.especie)} · T${t} · forma ${FORMA[formaDoTier(t)]} · nv.${m.nivel || 1}</h4>
        <p>${cls.icone} Classe: <b>${esc(cls.nome)}</b> · Elemento: <b>${marcaElementos(lin?.elemento || 'neutro')}</b> · Estrelas: ${htmlEstrelas(est)}</p>
        <p class="mut">Bônus Tier T${t}: ${fmtBonus(b0)} · Bônus ${est}★: ${fmtBonus(bEst)}</p><p class="mut">Outras formas: desbloqueio indisponível.</p></div></div>`;
}

const fmtBonus = (b) => `vida +${Math.round((b.hp || 0) * 100)}%, ataque +${Math.round((b.atk || 0) * 100)}%, defesa +${Math.round((b.def || 0) * 100)}%`;
const htmlEstrelas = (n) => {
  const f = faixaEstrela(n);
  return `<span class="hw-est ${f.arcoIris ? 'arco' : ''}" style="--cor-est:${f.cor}">${'★'.repeat(f.nivelNaFaixa)}${'☆'.repeat(6 - f.nivelNaFaixa)} <b>${f.estrelas}★</b> (${esc(f.nome)})</span>`;
};

// Só mede o XP efetivamente creditado pela regra existente, incluindo o teto do Passe.
export function medirLiquidacaoPasseHalloween(save, liquidar, agora) {
  const antes = passeDe(save, agora)?.xp || 0;
  const resultado = liquidar();
  return { resultado, xpPasse: Math.max(0, (passeDe(save, agora)?.xp || 0) - antes) };
}

export function proximoAndarAutomatico(venceu, autoAvancar, andar) {
  return venceu && autoAvancar && andar < TORRE.totalAndares ? andar + 1 : null;
}

export function iniciarHalloween({ getSave, salvar, mostrarToast, abrirModal, fecharModal, tela, batalhaBloqueando, atualizarHud = () => {} }) {
  const save = () => getSave(), hw = () => H.hwDe(save());
  const css = document.createElement('style');
  css.textContent = `
    #modal-hw .hw-card { width: min(1060px, 99vw); max-height: calc(100dvh - 10px); overflow: hidden; display: flex; flex-direction: column; padding: 7px 10px; background: linear-gradient(#24132b, #160c1f); }
    #modal-hw .modal-head { position: static; min-height: 0; margin-bottom: 4px; padding: 2px 2px; align-items: center; gap: 8px; } #modal-hw .modal-head h3 { flex: 1; margin: 0; font-size: clamp(15px, 2.6vw, 21px); color: #fb923c; }
    #modal-hw .abas { display: flex; flex-wrap: wrap; gap: 5px; margin-bottom: 6px; flex-shrink: 0; } #modal-hw .abas button[aria-selected="true"] { background: #fb923c; color: #21110c; font-weight: 700; }
    #modal-hw .corpo { flex: 1 1 auto; min-height: 0; overflow-y: auto; overscroll-behavior: contain; } #modal-hw .bl { background: #3a1f3f; border: 1px solid #7c4a5a; border-radius: 8px; padding: 9px; margin-bottom: 7px; font-size: 12.5px; line-height: 1.45; } #modal-hw .bl h4 { margin: 0 0 4px; color: #fdba74; font-size: 13.5px; } #modal-hw .bl p { margin: 2px 0; }
    #modal-hw .ln { display: flex; flex-wrap: wrap; gap: 6px; align-items: center; margin-top: 6px; } #modal-hw .mut { color: #f1e7dd; opacity: 1; font-weight: 500; } #modal-hw .ok { color: #4ade80; } #modal-hw .ruim { color: #fb7185; }
    #modal-hw .hw-est { color: var(--cor-est, #facc15); font-weight: 600; }
    #modal-hw .hw-est.arco { background: linear-gradient(90deg, #facc15, #f472b6, #c084fc, #38bdf8, #4ade80); -webkit-background-clip: text; background-clip: text; color: transparent; }
    #modal-hw .hw-hero { display: flex; flex-direction: column; gap: 7px; margin-bottom: 8px; }
    #modal-hw .hw-topo { display: flex; align-items: center; justify-content: space-between; gap: 8px; flex-wrap: wrap; }
    #modal-hw .hw-pills { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }
    #modal-hw .hw-pill { display: inline-flex; align-items: center; gap: 4px; background: rgba(24,14,34,.88); border: 1px solid rgba(251,146,60,.4); border-radius: 9px; padding: 4px 9px; font-size: 11.5px; font-weight: 700; color: #fff3e7; }
    #modal-hw .hw-grid { display: grid; grid-template-columns: 136px 1fr; gap: 9px; align-items: stretch; }
    #modal-hw .hw-rail { display: flex; flex-direction: column; gap: 7px; }
    #modal-hw .hw-thumb { position: relative; width: 100%; height: 74px; border-radius: 10px; overflow: hidden; border: 2px solid #5a3466; background: #1e0f29; padding: 0; cursor: pointer; text-align: left; color: #fff7ed; display: grid; grid-template-rows: minmax(0, 1fr) auto; }
    #modal-hw .hw-thumb.ativo { border-color: #fb923c; box-shadow: 0 0 0 2px rgba(251,146,60,.3); }
    #modal-hw .hw-thumb img { width: 100%; height: 100%; object-fit: contain; display: block; }
    #modal-hw .hw-thumb span { padding: 3px 7px; font-size: 11px; font-weight: 700; background: linear-gradient(transparent, rgba(16,8,24,.92)); }
    #modal-hw .hw-main { display: flex; flex-direction: column; gap: 6px; min-width: 0; }
    #modal-hw .hw-stage { position: relative; border-radius: 11px; border: 1.5px solid #c26a3c; overflow: hidden; background: #140a1d url('../../../assets/confusion/interface/feedback-rodada/eventos/banner-halloween.png') center 35% / cover no-repeat; min-height: 280px; display: flex; flex-direction: column; justify-content: space-between; padding: 9px 11px 8px; }
    #modal-hw .hw-stage.capa-modo { background-image: none; background-color: #100818; padding: 6px; justify-content: center; align-items: center; }
    #modal-hw .hw-stage::before { content: ''; position: absolute; inset: 0; background: linear-gradient(180deg, rgba(16,8,24,.68) 0%, rgba(16,8,24,0) 32%, rgba(16,8,24,.18) 72%, rgba(14,7,22,.84) 100%); pointer-events: none; z-index: 1; }
    #modal-hw .hw-stage.capa-modo::before { display: none; }
    #modal-hw .hw-capa-full { width: 100%; height: 264px; object-fit: contain; display: block; border-radius: 8px; }
    #modal-hw .hw-stage-head { position: relative; z-index: 3; display: flex; justify-content: space-between; align-items: flex-start; gap: 8px; flex-wrap: wrap; }
    #modal-hw .hw-stage-head small { display: block; font-size: 10.5px; color: #fdba74; opacity: .92; }
    #modal-hw .hw-stage-head b { font-size: clamp(15px, 2.2vw, 22px); color: #fff7ed; font-family: Georgia, serif; text-shadow: 0 2px 8px #000; }
    #modal-hw .hw-elenco { position: relative; z-index: 3; display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)) minmax(0, 1.65fr) repeat(2, minmax(0, 1fr)); gap: 6px; align-items: end; margin-top: auto; padding-top: 4px; }
    #modal-hw .hw-ator { display: flex; flex-direction: column; align-items: center; justify-content: flex-end; min-width: 0; }
    #modal-hw .hw-ator img { width: 100%; height: 150px; object-fit: contain; object-position: center bottom; filter: drop-shadow(0 6px 9px rgba(0,0,0,.78)); }
    #modal-hw .hw-ator.hw-hero-fig img { height: 214px; object-position: center; border-radius: 8px; }
    #modal-hw .hw-ator-info { width: 100%; text-align: center; background: rgba(20,10,28,.84); border: 1px solid rgba(251,146,60,.3); border-radius: 7px; padding: 3px 4px; margin-top: 2px; line-height: 1.18; }
    #modal-hw .hw-ator-info b { display: block; font-size: 11px; color: #fff7ed; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    #modal-hw .hw-ator-info span { font-size: 9.5px; }
    #modal-hw .hw-bar { display: flex; align-items: center; justify-content: space-between; gap: 7px; flex-wrap: wrap; background: rgba(28,15,38,.92); border: 1px solid #7c4a5a; border-radius: 10px; padding: 6px 9px; }
    #modal-hw .hw-chance { flex: 1 0 100%; margin: 0; color: #fff3e7; font-size: 12px; line-height: 1.35; }
    #modal-hw .hw-marcos { display: flex; flex-wrap: wrap; gap: 5px; }
    #modal-hw .hw-marco { background: rgba(18,9,26,.85); border: 1px solid #fb923c66; border-radius: 6px; padding: 3px 7px; font-size: 11px; }
    #modal-hw .hw-acoes { display: flex; flex-wrap: wrap; gap: 5px; align-items: center; }
    @media (orientation: landscape) and (max-height: 500px) {
      #modal-hw .hw-card { padding: 4px 8px; }
      #modal-hw .modal-head { margin-bottom: 2px; padding: 0 2px; }
      #modal-hw .modal-head h3 { font-size: 14px; }
      #modal-hw .modal-head .btn-fechar { position: static; margin: 0; width: 28px; height: 28px; min-width: 28px; min-height: 28px; padding: 0; font-size: 14px; }
      #modal-hw .abas { margin-bottom: 3px; gap: 4px; }
      #modal-hw .abas button { min-height: 26px; padding: 2px 8px; font-size: 11px; }
      #modal-hw .hw-hero { gap: 4px; margin-bottom: 5px; }
      #modal-hw .hw-pill { padding: 2px 7px; font-size: 10px; }
      #modal-hw .hw-topo button { min-height: 24px; padding: 2px 7px !important; font-size: 10px !important; }
      #modal-hw .hw-grid { grid-template-columns: 104px 1fr; gap: 6px; }
      #modal-hw .hw-thumb { height: 48px; }
      #modal-hw .hw-thumb span { font-size: 9.5px; padding: 2px 5px; }
      #modal-hw .hw-stage { min-height: 146px; padding: 4px 7px 3px; }
      #modal-hw .hw-capa-full { height: 140px; }
      #modal-hw .hw-stage-head b { font-size: 13.5px; }
      #modal-hw .hw-stage-head small { font-size: 9px; }
      #modal-hw .hw-ator img { height: 78px; }
      #modal-hw .hw-ator.hw-hero-fig img { height: 120px; }
      #modal-hw .hw-ator-info { padding: 1px 3px; }
      #modal-hw .hw-ator-info b { font-size: 9.5px; }
      #modal-hw .hw-ator-info span { font-size: 8.5px; }
      #modal-hw .hw-bar { padding: 4px 6px; gap: 4px; }
      #modal-hw .hw-marco { padding: 2px 5px; font-size: 9.5px; }
      #modal-hw .hw-acoes button { min-height: 28px; padding: 3px 8px; font-size: 11px; }
    }
    @media (max-width: 560px) { #modal-hw .hw-grid { grid-template-columns: 1fr; } #modal-hw .hw-rail { flex-direction: row; } #modal-hw .hw-thumb { height: 54px; } }
    @media (orientation: portrait) and (max-width: 600px) {
      #modal-hw .hw-elenco { grid-template-columns: repeat(2, minmax(0, 1fr)) minmax(0, 2.25fr) repeat(2, minmax(0, 1fr)); gap: 3px; }
      #modal-hw .hw-ator img { height: clamp(56px, 18vw, 108px); }
      #modal-hw .hw-ator.hw-hero-fig img { height: clamp(92px, 32vw, 185px); }
      #modal-hw .hw-ator-info { box-sizing: border-box; padding-inline: 2px; }
      #modal-hw .hw-ator-info b { white-space: normal; overflow-wrap: anywhere; font-size: clamp(8px, 2.6vw, 11px); }
    }
    #modal-hw .grade { display: grid; grid-template-columns: repeat(auto-fill, minmax(145px, 1fr)); gap: 7px; } #modal-hw .lin { background: #24112a; border: 1px solid #5a3466; border-radius: 8px; padding: 7px; font-size: 11.5px; } #modal-hw .lin .ph { font-size: 34px; text-align: center; }
    #modal-hw .res { display: flex; flex-wrap: wrap; gap: 8px; }
    #modal-hw .res-card { width: 96px; text-align: center; font-size: 10.5px; line-height: 1.25; }
    #modal-hw .res-mold { position: relative; width: 96px; height: 120px; border-radius: 9px; border: 2px solid var(--cor-m, #9ca3af); background: radial-gradient(circle, #351b42, #180c20); display: flex; align-items: center; justify-content: center; overflow: hidden; margin-bottom: 3px; }
    #modal-hw .res-mold.m5 { box-shadow: 0 0 12px #fbbf2488; animation: hw-ouro 1.8s ease-in-out infinite alternate; }
    @keyframes hw-ouro { from { box-shadow: 0 0 6px #fbbf2466; } to { box-shadow: 0 0 16px #f59e0bcc; } }
    #modal-hw .res-mold img.sp { position: relative; width: 80%; height: 80%; object-fit: contain; z-index: 3; }
    #modal-hw .res-mold img.ov { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: fill; pointer-events: none; z-index: 2; }
    #modal-hw img.ph { display: block; width: 100%; height: 114px; object-fit: contain; } #modal-hw .ico { width: 20px; height: 20px; object-fit: contain; vertical-align: middle; } #modal-hw .capa { width: 100%; max-height: 150px; object-fit: cover; object-position: center 25%; border-radius: 8px; display: block; margin-bottom: 6px; }
    #modal-hw .hw-loja { position: relative; border-radius: 12px; border: 1.5px solid #b8742f; overflow: hidden; background: #140a1d url('../../../${LOJA_VISUAL.fundo}') center top / cover no-repeat; box-shadow: inset 0 0 40px rgba(0,0,0,.65); }
    #modal-hw .hw-loja-topo { position: relative; height: 150px; background: url('../../../${ARTES_HW.loja}') center 40% / cover no-repeat; display: flex; align-items: flex-end; justify-content: space-between; gap: 8px; padding: 10px 12px; flex-wrap: wrap; }
    #modal-hw .hw-loja-topo::before { content: ''; position: absolute; inset: 0; background: linear-gradient(180deg, rgba(16,8,24,.05) 30%, rgba(20,9,28,.92) 100%); }
    #modal-hw .hw-loja-topo > * { position: relative; }
    #modal-hw .hw-loja-titulo small { display: block; font-size: 10.5px; letter-spacing: .14em; text-transform: uppercase; color: #fdba74; }
    #modal-hw .hw-loja-titulo b { font-family: Georgia, 'Times New Roman', serif; font-size: clamp(19px, 3.2vw, 28px); color: #ffe7c2; text-shadow: 0 2px 0 #4a1d0c, 0 0 14px rgba(251,146,60,.65); }
    #modal-hw .hw-loja-saldo { display: flex; gap: 6px; flex-wrap: wrap; }
    #modal-hw .hw-loja-saldo span { display: inline-flex; align-items: center; gap: 5px; background: rgba(24,10,32,.9); border: 1px solid #d4a24c; border-radius: 999px; padding: 4px 11px 4px 5px; font-weight: 800; font-size: 13px; color: #fff3e0; box-shadow: 0 0 10px rgba(212,162,76,.35); }
    #modal-hw .hw-loja-saldo img { width: 24px; height: 24px; object-fit: contain; }
    #modal-hw .hw-loja-corpo { padding: 4px 10px 12px; }
    #modal-hw .hw-loja-sec { display: flex; align-items: center; gap: 8px; margin: 12px 2px 8px; font-family: Georgia, serif; font-size: 15px; font-weight: 700; color: #fcd9a8; text-shadow: 0 1px 4px #000; }
    #modal-hw .hw-loja-sec::before, #modal-hw .hw-loja-sec::after { content: ''; flex: 1; height: 1px; background: linear-gradient(90deg, transparent, #d4a24c99, transparent); }
    #modal-hw .hw-loja-grade { display: grid; grid-template-columns: repeat(auto-fill, minmax(118px, 150px)); justify-content: center; gap: 10px 8px; }
    #modal-hw .hw-item { display: flex; flex-direction: column; align-items: center; gap: 5px; min-width: 0; }
    #modal-hw .hw-item-card { position: relative; width: 100%; aspect-ratio: 2 / 3; border-radius: 10px; background: radial-gradient(circle at 50% 42%, var(--glow, #7c3aed55) 0%, rgba(30,12,40,.92) 58%, rgba(14,6,20,.96) 100%); transition: transform .15s ease, filter .15s ease; }
    #modal-hw .hw-item:hover .hw-item-card { transform: translateY(-2px); filter: brightness(1.08); }
    #modal-hw .hw-item-card .arte { position: absolute; left: 12%; right: 12%; top: 13%; height: 62%; width: 76%; object-fit: contain; filter: drop-shadow(0 6px 8px rgba(0,0,0,.7)); }
    #modal-hw .hw-item-card .moldura { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: fill; pointer-events: none; }
    #modal-hw .hw-item-card .nome { position: absolute; left: 14%; right: 14%; top: 80%; height: 15%; display: flex; align-items: center; justify-content: center; text-align: center; font-size: clamp(9px, 1.15vw, 11px); line-height: 1.05; font-weight: 700; color: #fff3e0; text-shadow: 0 1px 2px #000; overflow: hidden; }
    #modal-hw .hw-item-card .selo { position: absolute; left: 14%; top: 10.4%; transform: translate(-50%, -50%); width: 21%; aspect-ratio: 1; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-size: clamp(7px, .9vw, 9.5px); letter-spacing: -.02em; font-weight: 900; color: #ffe7c2; background: radial-gradient(#4c1d63, #24092f); text-shadow: 0 1px 2px #000; }
    #modal-hw .hw-item-card .limite { position: absolute; right: 9%; top: 6%; background: rgba(20,8,28,.88); border: 1px solid #d4a24c88; border-radius: 6px; padding: 1px 5px; font-size: 9.5px; font-weight: 700; color: #fcd9a8; }
    #modal-hw .hw-item.esgotado .hw-item-card { filter: grayscale(.85) brightness(.6); }
    #modal-hw .hw-item-comprar { width: 100%; display: inline-flex; align-items: center; justify-content: center; gap: 4px; min-height: 30px; padding: 3px 6px; border-radius: 8px; border: 1px solid #f0b35a; background: linear-gradient(#c2410c, #7c2d12); color: #fff7ed; font-weight: 800; font-size: 13px; cursor: pointer; box-shadow: 0 2px 0 #3b1307, 0 0 10px rgba(251,146,60,.35); }
    #modal-hw .hw-item-comprar img { width: 18px; height: 18px; object-fit: contain; }
    #modal-hw .hw-item-comprar:disabled { background: linear-gradient(#4a3550, #2c1d33); border-color: #6b4f73; color: #c9b8cf; box-shadow: none; cursor: not-allowed; }
    #modal-hw .hw-item-comprar.confirmando { background: linear-gradient(#15803d, #14532d); border-color: #4ade80; box-shadow: 0 2px 0 #052e16, 0 0 10px rgba(74,222,128,.45); }
    #modal-hw .hw-item-cancelar { width: 100%; min-height: 26px; padding: 2px 6px; border-radius: 8px; border: 1px solid #6b4f73; background: #2c1d33; color: #e7d6ee; font-weight: 700; font-size: 12px; cursor: pointer; }
    @media (orientation: landscape) and (max-height: 500px) { #modal-hw .hw-loja-topo { height: 92px; padding: 6px 9px; } #modal-hw .hw-loja-grade { grid-template-columns: repeat(auto-fill, minmax(100px, 1fr)); } }
    @media (max-width: 420px) { #modal-hw .hw-loja-grade { grid-template-columns: repeat(3, minmax(0, 1fr)); justify-content: stretch; gap: 8px 5px; } #modal-hw .hw-loja-topo { height: 118px; } #modal-hw .hw-item-comprar { font-size: 11.5px; min-height: 28px; } }
    #modal-hw .hw-galeria-pintada {
      padding:clamp(5px,1vw,14px); border-radius:12px; border:1px solid #a77369;
      background:linear-gradient(105deg,#15112dc2,#2d1838a0),url('../../../assets/confusion/interface/eventos/halloween/santuario-outonal.webp') center / cover,#211532
    }
    #modal-hw .hw-vitrine-topo {display:flex;align-items:center;justify-content:space-between;gap:6px;flex-wrap:wrap;padding:6px 10px;margin-bottom:8px;
      border:1px solid #c6856f8f;border-radius:9px;background:linear-gradient(110deg,#22162af0,#331f3bc0)}
    #modal-hw .hw-vitrine-topo h4 {margin:0;font:700 clamp(18px,3vw,31px) Georgia,serif;color:#ffdeb0}
    #modal-hw .hw-vitrine-topo small {letter-spacing:.08em;color:#ffd3aa;font-size:10px}
    #modal-hw .hw-vitrine-topo p {margin:1px 0;font-size:12px;color:#eee0ef}
    #modal-hw .hw-galeria-pintada .bl {background:#21182cea;border-color:#a07381}
    #modal-hw .hw-colecao-grade {display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,210px),1fr));gap:7px}
    #modal-hw .hw-colecao-grade .hw-colecionado {display:grid;grid-template-columns:minmax(50px,.45fr) 1fr;gap:6px;margin:0;align-items:center}
    #modal-hw .hw-colecionado>.ph {width:100%;height:auto;min-height:60px;aspect-ratio:1;object-fit:contain;object-position:center}
    #modal-hw .hw-galeria-pintada .icone-elemento,#modal-hw .hw-colecionado .icone-elemento {width:14px;height:14px;vertical-align:middle}
    #modal-hw .hw-torre-painel {display:grid;grid-template-columns:minmax(0,.7fr) minmax(0,1.5fr);align-items:start;gap:7px}
    #modal-hw .hw-torre-painel>.hw-lado {min-width:0}
    #modal-hw .hw-torre-painel .bl {margin-bottom:5px}
    #modal-hw .hw-torre-painel .torre-encontro h5 {font-size:12px;margin:6px 0 3px;color:#ffddba}
    #modal-hw .hw-torre-painel .torre-encontro ul {list-style:none;display:flex;gap:4px;overflow:auto;margin:0;padding:0 1px 3px}
    #modal-hw .hw-torre-painel .torre-encontro li {display:grid;grid-template-columns:32px 1fr;align-items:center;gap:3px;min-width:98px;padding:3px;background:#382447;border:1px solid #9a6278;border-radius:7px}
    #modal-hw .hw-torre-painel .torre-encontro li.torre-inimigo-chefe {border-color:#eebe70}
    #modal-hw .hw-torre-painel .torre-encontro li :is(b,small) {display:block;font-size:10px}
    #modal-hw .hw-torre-painel .torre-encontro img:not(.icone-elemento) {width:32px;height:36px;object-fit:contain;display:block}
    #modal-hw .hw-loja.hw-galeria-pintada .hw-loja-topo {background:linear-gradient(0deg,#2c1536ee,#4b254e44),url('../../../assets/confusion/interface/eventos/halloween/santuario-outonal.webp') center 58% / cover;min-height:48px;height:clamp(58px,14dvh,116px);border-radius:8px}
    #modal-hw .hw-loja.hw-galeria-pintada .hw-loja-corpo {border-radius:8px;background:#27172de6;margin-top:5px}
    #modal-hw .hw-loja.hw-galeria-pintada .hw-item-card {border:1px solid #b28777;background:radial-gradient(ellipse at 50% 55%,var(--glow),#211331 72%)}
    @media (orientation:landscape) and (max-height:465px) {
      #modal-hw .hw-galeria-pintada .bl {padding:5px;font-size:10px;line-height:1.3}
      #modal-hw .hw-torre-painel .hw-lado>div>.ln {gap:4px}
      #modal-hw .hw-torre-painel .hw-lado>div>.ln :is(button,label) {font-size:10px;min-height:28px}
      #modal-hw .hw-galeria-pintada .hw-vitrine-topo {padding:3px 6px;margin-bottom:4px}
      #modal-hw .hw-galeria-pintada .hw-vitrine-topo small {display:none}
      #modal-hw .hw-galeria-pintada .hw-vitrine-topo h4 {font-size:15px}
      #modal-hw .hw-torre-painel .torre-encontro h5 {margin:3px 0 2px}
      #modal-hw .hw-torre-painel .torre-encontro img:not(.icone-elemento) {height:29px}
    }
    @media (orientation:portrait) and (max-width:520px) { #modal-hw .hw-torre-painel {grid-template-columns:1fr} }
    #modal-hw table { width: 100%; border-collapse: collapse; font-size: 11.5px; } #modal-hw td, #modal-hw th { padding: 2px 4px; text-align: left; border-bottom: 1px solid #4a2a50; }`;
  document.head.append(css);
  const modal = document.createElement('div'); modal.id = 'modal-hw'; modal.className = 'modal-bg';
  modal.innerHTML = '<div class="modal-card hw-card" role="dialog" aria-modal="true"><header class="modal-head"><h3>🎃 Halloween</h3><button class="btn-fechar" id="hw-fechar" aria-label="Fechar">✕</button></header><nav class="abas" id="hw-abas"></nav><div class="corpo" id="hw-corpo"></div></div>';
  document.body.append(modal); const $ = (q) => modal.querySelector(q);
  const ABAS = ['Banner', 'Coleção', 'Torre', 'Loja'];
  let aba = 0, confirmar = null, confirmarDesde = 0, ultimos = [], dif = 1, autoAvancar = false, emTorre = null, verCapaHW = true, verChancesHW = false;

  // O banner continua condicionado apenas à edição; apenas Banner e Torre exigem o capítulo da Mini.
  let sequenciaRapida = 0;
  const escolhaRapida = {};
  const liberado = () => H.eventoAtivo();
  const torreAberta = () => H.halloweenCapitulo8Concluido(save());
  const I = (p, cls = 'ico') => `<img class="${cls}" src="../../../${p}" alt="">`;
  const INV_HW = (p) => `../../../assets/confusion/interface/invocacao-v1/${p}`;
  const CAPA_ABYSSAR = '../../../assets/confusion/interface/banners-v2/abyssar-destaque.webp';
  const ph = (lin, forma) => `<img class="ph" src="../../../${lin.arte[forma]}" alt="${esc(lin.especie)}" loading="lazy">`;

  function abaBanner() {
    if (!H.halloweenCapitulo8Concluido(save())) return `<section class="bl">
      <img class="hw-capa-full" src="${CAPA_ABYSSAR}" onerror="this.onerror=null;this.src='${INV_HW('capas/halloween.webp')}'" alt="Abyssar, destaque do Banner de Halloween">
      <h4>🔒 Banner de Halloween</h4><p>${H.AVISO_BANNER_HALLOWEEN}</p>
    </section>`;
    const sv = save(), h = hw(), n = h.contador[EDICAO.id] || 0, m = H.proximosMarcos(n), comuns = sv.idle.exp?.tickets || 0;
    const gold = Number(sv.recompensas?.gold || 0).toLocaleString('pt-BR');
    const diamantes = Number(sv.recompensas?.diamantes || 0).toLocaleString('pt-BR');
    // Ordem real do elenco da edição com Abyssar (T5) centralizado
    const ordemHW = ['abobrisco', 'velalume', 'abyssar', 'mortalio', 'vitrarco'];
    const elencoHW = ordemHW.map((sl) => LINHAGENS_HW.find((l) => l.slug === sl)).filter(Boolean);
    const chances = verChancesHW ? `<h4>Chances e regras</h4><table><tr><th>Tier</th>${[1, 2, 3, 4, 5, 6].map((t) => `<th>T${t}</th>`).join('')}</tr><tr><td>Normal</td>${[1, 2, 3, 4, 5, 6].map((t) => `<td>${(BANNER_HW.chances[t] * 100).toFixed(0)}%</td>`).join('')}</tr><tr><td>A cada 10</td><td>–</td><td>–</td><td>${BANNER_HW.garantia10[3] * 100}%</td><td>${BANNER_HW.garantia10[4] * 100}%</td><td>–</td><td>–</td></tr><tr><td>A cada 50</td><td colspan="3"></td><td>100%</td><td></td><td></td></tr><tr><td>Na ${BANNER_HW.garantiaT5}ª sem T5</td><td colspan="4"></td><td>100%</td><td></td></tr></table><p class="mut" style="margin-top:4px">A garantia de T5 tem prioridade sobre as demais. As garantias usam a contagem desde o último T5; tickets e contador ficam guardados se a edição voltar. T6 só sai no roll normal (1%), sem garantia própria.</p>` : '';
    let s = `<div class="hw-hero">
      <div class="hw-topo">
        <div class="hw-pills">
          <button class="btn-sec" data-hw-refugio="1" style="padding:4px 9px;font-size:11.5px">← Refúgio</button>
          <span class="hw-pill">🪙 ${gold}</span>
          <span class="hw-pill">💎 ${diamantes}</span>
          <span class="hw-pill"><img class="ico" src="${INV_HW('tickets/halloween.png')}" alt="">HW: ${h.tickets} <span class="mut" style="font-weight:400">(comuns: ${comuns})</span></span>
        </div>
        <span class="hw-pills"><button class="btn-sec" data-hw-capa="1" style="padding:4px 9px;font-size:11px">${verCapaHW ? 'Ver Elenco' : 'Ver Capa'}</button></span>
      </div>
      <div class="hw-grid">
        <div class="hw-rail" role="group" aria-label="Banners disponíveis">
          <button class="hw-thumb ativo" aria-current="true"><img src="${CAPA_ABYSSAR}" onerror="this.onerror=null;this.src='${INV_HW('miniaturas/halloween.webp')}'" alt="Banner de Halloween"><span>Halloween</span></button>
          <button class="hw-thumb" data-hw-adventurer="1"><img src="../../../assets/confusion/interface/banners-v2/adventurer.webp" onerror="this.src='${INV_HW('miniaturas/adventurer.webp')}'" alt="Banner Permanente Adventurer"><span>Adventurer</span></button>
        </div>
        <div class="hw-main">
          <div class="hw-stage ${verCapaHW ? 'capa-modo' : ''}">
            ${verCapaHW
              ? `<img class="hw-capa-full" src="${CAPA_ABYSSAR}" onerror="this.onerror=null;this.src='${INV_HW('capas/halloween.webp')}'" alt="Abyssar, destaque do Banner de Halloween">`
              : `<div class="hw-stage-head"><div><small>Evento · ${EDICAO.inicio} a ${EDICAO.fim}</small><b>${esc(EDICAO.nome)}</b></div></div>
                 <div class="hw-elenco">${elencoHW.map((l) => `
                   <div class="hw-ator ${l.slug === 'abyssar' ? 'hw-hero-fig' : ''}">
                     <img src="${l.slug === 'abyssar' ? CAPA_ABYSSAR : INV_HW(`elenco/${l.slug}.webp`)}" alt="${esc(l.especie)}" onerror="this.onerror=null;this.src='../../../${l.arte[l.tier >= 5 ? 2 : 0]}'">
                     <div class="hw-ator-info"><b>${esc(l.especie)}</b><span style="color:${COR[l.tier]}">T${l.tier} · ${esc(l.elemento)}</span></div>
                   </div>`).join('')}</div>`}
          </div>
          <div class="hw-bar">
            <div class="hw-marcos">
              <span class="hw-marco">T5: <b>${n}</b> (tot. ${h.total || 0})</span>
              <span class="hw-marco">10★ T3/T4: <b>${m.ate10 ?? "–"}</b></span>
              <span class="hw-marco">50★ T4: <b>${m.ate50 ?? "–"}</b></span>
              <span class="hw-marco">${BANNER_HW.garantiaT5}★ T5: <b>${m.ateT5}</b></span>
            </div>
            <p class="hw-chance"><b>Abyssar (T5): ${Math.round(BANNER_HW.chances[5] * 100)}% por invocação normal.</b> Garantido na ${BANNER_HW.garantiaT5}ª sem T5. O contador desta edição é mantido ao sair da tela.</p>
            <p class="hw-chance"><b>Nebulimperatriz (T6): ${Math.round(BANNER_HW.chances[6] * 100)}% por invocação normal.</b> Sem garantia própria; não zera o contador de T5.</p>
            <p class="hw-chance">Orbe Sazonal: 1% por invocação · bônus independente.</p>
            <p class="hw-chance" data-inv-chance-brilhante>✦ ${rotuloChanceBrilhanteBanner()}</p>
            <div class="hw-acoes">
              <button class="btn-sec" data-inv="1" ${h.tickets >= 1 ? '' : 'disabled'}>Invocar ×1</button>
              <button class="btn-pri" data-inv="10" ${h.tickets >= 10 ? '' : 'disabled'}>Invocar ×10</button>
              <button type="button" class="btn-sec" data-hw-comprar-ticket="1">Comprar tickets</button>
              <button type="button" class="btn-sec" data-hw-chances="1" aria-controls="hw-chances-painel" aria-pressed="${verChancesHW}">${verChancesHW ? 'Ocultar chances' : 'Chances'}</button>
            </div>
          </div>
          <div class="bl" id="hw-chances-painel"${verChancesHW ? '' : ' hidden'}>${chances}</div>
        </div>
      </div>
    </div>`;
    if (ultimos.some(ehBrilhanteRevelado)) garantirEstiloMolduraShiny();
if (ultimos.length) s += renderResultadoInvocacaoHW(ultimos);
    s += `<div class="bl"><h4>Oníricos exclusivos da edição</h4><div class="grade">${LINHAGENS_HW.map((l) => { const cls = infoClasse(l.classe || l.especie); return `<div class="lin">${ph(l, 0)}<b style="color:${COR[l.tier]}">T${l.tier} · ${esc(l.especie)}</b><br><span class="mut">${cls.icone} ${esc(cls.nome)} · ${esc(l.elemento)}</span><p>${esc(l.resumo)}</p>${(KITS[l.especie] || []).map((k) => `<div>${k.icone} ${esc(k.nome)} <span class="mut">⟳${k.cd}</span></div>`).join('')}</div>`; }).join('')}</div></div>`;
    return s;
  }
  function abaColecao() {
    const h = hw(), lista = listarColecaoHalloween(save().idle);
    let s = `<section class="hw-galeria-pintada" aria-label="Coleção de Halloween"><header class="hw-vitrine-topo"><div><small>Halloween · Coleção</small><h4>Oníricos da edição</h4></div><p>${I(ARTES_HW.doce)} Doces de Halloween: ${h.doces}</p></header><div class="bl"><p class="mut">O tier de origem é fixo. O nível sobe com XP e as estrelas sobem pela Ficha. Use Doces de Halloween na Loja da Torre.</p></div>`;
    if (!lista.length) return s + '<div class="bl"><p>Nenhum Onírico de Halloween ainda. Invoque no Banner.</p></div></section>';
    s += '<div class="hw-colecao-grade">';
    for (const m of lista) s += renderColecionadoHalloween(m);
    return s + '</div></section>';
  }
  function equipeTorre() { return membrosFormacao(save().idle).map(({ m, vaga }) => aliadoTorreHalloween(m, vaga)); }
  function abaTorre() {
    const h = hw(), t = h.torre;
    const topo = '<header class="hw-vitrine-topo"><div><small>Halloween · Provação</small><h4>Torre de Halloween</h4></div></header>';
    if (!torreAberta()) return `<section class="hw-galeria-pintada">${topo}<div class="bl"><p>🔒 ${AVISO_TORRE_HALLOWEEN}</p></div></section>`;
    let s = `<section class="hw-galeria-pintada" aria-label="Torre de Halloween">${topo}<div class="hw-torre-painel"><div class="hw-lado"><div class="bl"><p>Quatro dificuldades de 100 andares. A primeira vitória em cada múltiplo de 10 dá <b>3 Tickets de Halloween</b> (30 por dificuldade, 120 no total). Vencer o andar 100 libera a próxima dificuldade.</p><div class="ln">${TORRE.dificuldades.map((d, k) => `<button class="${dif === k + 1 ? 'btn-pri' : 'btn-sec'}" data-dif="${k + 1}" aria-pressed="${dif === k + 1}" ${k + 1 <= t.liberada ? '' : 'disabled'}>${k + 1 <= t.liberada ? '' : '🔒 '}Dificuldade ${k + 1} (nv. ${d.nivel[0]}–${d.nivel[1]})</button>`).join('')}</div></div></div><div class="hw-lado">`;
    const maior = t.maior[dif] || 0, prox = Math.min(100, maior + 1), a = H.andar(dif, prox), rec = H.proximaRecompensa(save(), dif);
    const nvEq = Math.max(0, ...equipeTorre().map((m) => m.nivel));
    const chanceDoce = (modo) => H.chanceDropDoce({ modo }).toLocaleString('pt-BR', { style: 'percent' });
    s += `<div class="bl"><h4>Dificuldade ${dif} · andar ${prox}${maior >= 100 ? ' (concluída)' : ''}</h4>
      <div class="ln"><button class="btn-pri" data-entrar="${prox}">Entrar no andar ${prox}</button><label><input type="checkbox" id="hw-auto" ${autoAvancar ? 'checked' : ''}> Avançar automaticamente</label></div>
      ${renderInimigosTorre(a.inimigos, 1, true)}
      <p>Maior andar vencido: <b>${maior}</b>/100 · nível recomendado: <b>${a.recomendado}</b> · sua equipe: nv. ${nvEq} ${nvEq + 5 < a.recomendado ? '<span class="ruim">(abaixo do recomendado)</span>' : ''}</p>
      <p>Inimigos: ${a.inimigos.length} (até 4 em campo, ${Math.max(0, a.inimigos.length - 4)} na fila)${a.marco ? ' · <b>andar de chefe</b>' : ''}</p>
      <p>Próxima recompensa: ${rec ? `🎫 ${rec.tickets} tickets no andar ${rec.andar}` : 'marcos desta dificuldade já pagos'}.<br>🍬 Chance base: ${chanceDoce('andar')} por vitória no andar. Na vitória jogada, mais ${chanceDoce('abate')} por inimigo derrotado. O bônus de drop ativo pode aumentar essas chances. Também há chance de poção de XP.</p>
</div>`;
    const saldo = H.saldoTicketRapidaHalloween(save());
    const maxRapido = Math.max(0, Math.min(100, Math.floor(Number(maior) || 0)));
    const selecionado = Math.min(maxRapido, escolhaRapida[dif] || maxRapido);
    s += `<div class="bl" data-hw-bloco-rapida><h4>⚡ Batalha Rápida</h4>
      <p><b>${NOME_TICKET_RAPIDA_HALLOWEEN}</b> · saldo: <strong data-hw-saldo-rapida>${saldo}</strong></p>
      <p>Use 1 ticket para receber as recompensas de repetição de um andar que você já venceu, sem abrir a arena.</p>
      ${maxRapido ? `<div class="ln"><label>Andar já vencido <select data-hw-andar-rapido>${Array.from({length:maxRapido}, (_, i) =>
        `<option value="${i + 1}" ${selecionado === i + 1 ? 'selected' : ''}>Andar ${i + 1}</option>`).join('')}</select></label>
      <button class="btn-pri" data-hw-rapida="hw:${Date.now()}:${++sequenciaRapida}" ${!saldo || !liberado() ? 'disabled' : ''}>⚡ Batalha Rápida · 1 ticket</button></div>` : '<p>Vença um andar na arena para liberar a Batalha Rápida.</p>'}</div>`;
    return s + '</div></div></section>';
  }
  function abaLoja() {
    const h = hw(), dia = Math.floor(Date.now() / 86400000), diamantes = save().recompensas?.diamantes || 0;
    const GLOW = { ovo_t1: '#b4784666', ovo_t2: '#4ade8055', ovo_t4: '#c084fc66', ovo_t5: '#fbbf2477', buff_xp_20: '#c084fc55', buff_drop_20: '#4ade8055', buff_ouro_20: '#fbbf2455', ticket_torre_diario: '#38bdf855' };
    const card = (it) => {
      const diamante = it.moeda === 'diamantes', saldo = diamante ? diamantes : h.doces;
      const comprados = Number(h.loja[it.id]) || 0, hoje = h.lojaDiaria?.[it.id]?.dia === dia ? h.lojaDiaria[it.id].qtd : 0;
      const jaTem = it.tipo === 'cosmetico' && Boolean(h.cosmeticos?.[it.id]);
      const semEstoque = it.tipo === 'materiais' && !H.caixaMateriaisLojaDisponivel(save());
      const limiteConta = it.limiteConta && comprados >= it.limiteConta;
      const limiteDiario = it.limiteDiario && hoje >= it.limiteDiario;
      const esgotado = limiteConta || limiteDiario || jaTem;
      const confirmando = confirmar === it.id;
      const selo = it.tier ? `T${it.tier}` : it.tipo === 'buff' ? `+${it.bonusPct}%` : it.tipo === 'pocao' ? 'XP' : it.qtd >= 1000 ? `${it.qtd / 1000}k` : '';
      const limite = it.limiteConta ? `${comprados}/${it.limiteConta}` : it.limiteDiario ? `${hoje}/${it.limiteDiario} hoje` : '';
      const moedaIco = diamante ? '<span aria-hidden="true">💎</span>' : `<img src="../../../${ARTES_HW.doce}" alt="">`;
      const arte = arteItemLoja(it.id);
      const rotulo = rotuloCompraLojaHalloween({ ...it, moeda: diamante ? 'diamantes' : 'doces',
        saldo, semEstoque, jaTem, limiteConta, limiteDiario, confirmando });
      return `<div class="hw-item${esgotado ? ' esgotado' : ''}" title="${esc(it.nome)}">
        <div class="hw-item-card" style="--glow:${GLOW[it.id] || '#fb923c44'}">${arte ? `<img class="arte" src="../../../${arte}" alt="" loading="lazy">` : ''}<img class="moldura" src="../../../${LOJA_VISUAL.card}" alt=""><span class="selo">${selo || '✦'}</span>${limite ? `<span class="limite">${limite}</span>` : ''}<span class="nome">${esc(LOJA_VISUAL.curto?.[it.id] || it.nome)}</span></div>
        <button class="hw-item-comprar${confirmando ? ' confirmando' : ''}" data-loja="${it.id}" ${!semEstoque && !esgotado && saldo >= it.custo ? '' : 'disabled'} aria-label="${esc(rotulo)}">${semEstoque ? 'Indisponível' : jaTem ? 'Comprado ✓' : esgotado ? 'Esgotado' : confirmando ? `✓ Confirmar ${moedaIco}${it.custo.toLocaleString('pt-BR')}` : `${moedaIco}${it.custo.toLocaleString('pt-BR')}`}</button>
        ${confirmando ? `<button class="hw-item-cancelar" data-cancelar="1" aria-label="Cancelar compra">✕ Cancelar</button>` : ''}
        ${semEstoque ? `<small data-hw-estoque-legado>${esc(H.MOTIVO_CAIXA_MATERIAIS_HW)}</small>` : ''}
      </div>`;
    };
    const porId = new Map(LOJA_TORRE.map((it) => [it.id, it])), usados = new Set();
    const secoes = LOJA_VISUAL.secoes.map((sec) => { const itens = sec.itens.map((id) => porId.get(id)).filter(Boolean); itens.forEach((it) => usados.add(it.id)); return { ...sec, itens }; });
    const resto = LOJA_TORRE.filter((it) => !usados.has(it.id));
    if (resto.length) secoes.push({ id: 'outros', nome: 'Outros', icone: '🎁', itens: resto });
    return `<section class="hw-loja hw-galeria-pintada" aria-label="Loja da Torre">
      <header class="hw-loja-topo"><div class="hw-loja-titulo"><small>Halloween · Doces da Torre</small><b>Loja da Torre</b></div>
        <div class="hw-loja-saldo"><span title="Doces de Halloween"><img src="../../../${ARTES_HW.doce}" alt="">${h.doces.toLocaleString('pt-BR')}</span><span title="Diamantes">💎 ${diamantes.toLocaleString('pt-BR')}</span></div></header>
      <div class="hw-loja-corpo">${secoes.filter((sec) => sec.itens.length).map((sec) => `<h5 class="hw-loja-sec">${sec.icone} ${esc(sec.nome)}</h5><div class="hw-loja-grade">${sec.itens.map(card).join('')}</div>`).join('')}</div>
    </section>`;
  }
  function render(zerarScroll = false) {
    $('#hw-abas').innerHTML = ABAS.map((a, i) => `<button class="btn-sec" aria-selected="${i === aba}" data-aba="${i}">${a}</button>`).join('');
    $('#hw-corpo').innerHTML = (aba === 0 && ultimos.length && H.halloweenCapitulo8Concluido(save()) ? `<div class="ln"><button class="btn-pri" data-rever-hw="1">🃏 ${reveladosHW.length && reveladosHW.every(Boolean) ? 'Rever cartas' : 'Revelar cartas'}</button></div>` : '') + [abaBanner, abaColecao, abaTorre, abaLoja][aba]();
    if (zerarScroll) $('#hw-corpo').scrollTop = 0;
  }
  let retornoBanner = null;
  function cancelarRetornoBanner() {
    retornoBanner?.disconnect();
    retornoBanner = null;
  }
  function abrir(a = aba, { devolverFoco } = {}) {
    if (emTorre && tela.ativa() && tela.minimizada()) { tela.restaurar(); return; } // voltar à Torre reabre a arena da luta em segundo plano
    if (batalhaBloqueando() || tela.aberta()) return; aba = Number.isInteger(a) && a >= 0 && a < ABAS.length ? a : 0; confirmar = null; verCapaHW = true; render(true); abrirModal('modal-hw');
    cancelarRetornoBanner();
    if (devolverFoco && modal.classList.contains('aberto')) {
      // Escape fecha pela pilha global; o botão de origem é recriado nesse fechamento.
      retornoBanner = new MutationObserver(() => {
        if (modal.classList.contains('aberto')) return;
        cancelarRetornoBanner();
        if (tela.aberta() || document.querySelector('dialog[open], #res-batalha-overlay, #abertura-hw')) return;
        const origem = devolverFoco();
        if (origem?.getClientRects().length) origem.focus({ preventScroll: true });
      });
      retornoBanner.observe(modal, { attributes: true, attributeFilter: ['class'] });
    }
    if (retornoBanner) $('#hw-fechar')?.focus({ preventScroll: true });
  }

  // ---------- Torre: entrar com carregamento e arena em tela inteira ----------
  const espera = (ms) => new Promise((r) => setTimeout(r, ms));
  async function entrarAndar(d, n) {
    if (!torreAberta()) { mostrarToast(AVISO_TORRE_HALLOWEEN, 3200); return; }
    cancelarRetornoBanner();
    fecharModal('modal-hw');
    const tr = document.getElementById('reinos-trans');
    if (tr) { tr.innerHTML = `<div style="font-size:20px">🎃 Torre de Halloween</div><div>Dificuldade ${d} · andar ${n}</div><div class="barra"><i style="width:0"></i></div>`; tr.classList.add('vis'); await espera(30); tr.classList.add('opaco'); await espera(250); const i = tr.querySelector('.barra i'); for (const v of [40, 80, 100]) { if (i) i.style.width = `${v}%`; await espera(180); } }
    lutar(d, n);
    if (tr) { tr.classList.remove('opaco'); await espera(350); tr.classList.remove('vis'); tr.innerHTML = ''; }
  }
  function lutar(d, n, minimizada = false) {
    if (!torreAberta()) { mostrarToast(AVISO_TORRE_HALLOWEEN, 3200); return; }
    const a = H.andar(d, n); emTorre = { d, n };
    const batalhaId = `hw-shiny:${d}:${n}:${Date.now()}`;
    let resultadoLiquidado = false;
    tela.abrir({
      titulo: () => `🎃 Torre · Dificuldade ${d}`, sub: () => `Andar ${n}/100 · recomendado nv.${a.recomendado}`, arena: a.arena, aliados: equipeTorre(), inimigos: a.inimigos, ritmo: 360, save: save(),
      extraTopo: () => `<button data-hw-auto="1" class="${autoAvancar ? 'on' : ''}">Avançar auto</button><button data-min="1">Minimizar</button><button data-fugir="1">Sair</button>`,
      indicador: (b) => `🎃 Torre D${d} · andar ${n} · ${b.fim ? (b.fim === 'vitoria' ? 'vitória' : 'derrota') : 'em combate'}`,
      onBotao: (ds, { render: r }) => { if (ds.hwAuto) { autoAvancar = !autoAvancar; r(); return true; } return false; },
      autoContinuar: (b) => autoAvancar && b.fim === 'vitoria',
      iniciarMinimizada: minimizada, // o avanço automático continua minimizado se a luta anterior estava minimizada
      notificarFim: (b) => mostrarToast(b.fim === 'vitoria' ? `🎃 Andar ${n} vencido. Toque no indicador para ver o resultado.` : `💀 Derrota no andar ${n}. Toque no indicador ou volte à Torre.`, 6000),
      onFim: (venceu, _frac, mini, resumo) => {
        if (resultadoLiquidado) return;
        resultadoLiquidado = true;
        if (resumo?.motivoFim === 'fuga') { emTorre = null; abrir(2); return; }
        if (!venceu) { emTorre = null; mostrarToast(`Derrota no andar ${n}. Fortaleça a equipe e tente de novo.`, 3200); salvar(); abrir(2); return; }
        const atual = save(), agora = new Date();
        const { resultado: r, xpPasse } = medirLiquidacaoPasseHalloween(atual, () => H.vencerAndar(atual, d, n, Math.random, agora), agora);
        if (!r.ok) {
          emTorre = null;
          mostrarToast(r.motivo || 'Não foi possível registrar a vitória.', 3200);
          abrir(2);
          return;
        }
        // Só a vitória registrada concede XP à equipe em campo (N91: com buff).
        const xp = H.xpTorreComBuff(atual, a.nivel, true, agora);
        for (const { m } of membrosFormacao(atual.idle)) aplicarXp(m, xp);
        let doces = 0;
        for (let k = 0; k < a.inimigos.length; k++) doces += H.talvezDoce(atual, 'abate', Math.random, agora);
        premiarOvosBrilhantesDaVitoria(atual, resumo, r, { batalhaId });
        salvar();
        const msg = [`Andar ${n} vencido!`, r.tickets ? `+${r.tickets} 🎫` : '', r.diamantes ? `+${r.diamantes} diamantes` : '', xpPasse ? `+${xpPasse} XP do Passe` : '', r.doce + doces ? `+${r.doce + doces} 🍬` : '', r.pocao ? `+1 ${POCOES[r.pocao].nome}` : '', r.liberou ? `Dificuldade ${r.liberou} liberada!` : '', ...(r.ovosBrilhantes || []).map(especie => `Ovo Shiny de ${especie}`)].filter(Boolean).join(' · ');
        mostrarToast(msg, 3800);
        const proximo = proximoAndarAutomatico(venceu, autoAvancar, n);
        if (proximo) lutar(d, proximo, Boolean(mini)); else { emTorre = null; abrir(2); }
      },
    });
  }

  // Revelação animada do resultado gravado (cartas de costas; reabre com o que já foi revelado)
  let reveladosHW = [];
  function revelarHW() {
    if (!ultimos.length) return; if (reveladosHW.length !== ultimos.length) reveladosHW = ultimos.map(() => false);
    const cartas = ultimos.map((r) => { const lin = LINHAGENS_HW.find((l) => l.especie === r.especie); return { especie: r.especie, nome: formaExibidaDoIndividuo(r)?.nome, tier: r.tier, arte: lin ? lin.arte[formaDoTier(r.tier)] : '', elemento: lin?.elemento, shiny: r.shiny === true }; });
    revelarInvocacao({ edicao: 'halloween', titulo: `${EDICAO.nome} · ${cartas.length > 1 ? `lote de ${cartas.length}` : 'invocação'}`, cartas, revelados: reveladosHW, aoRevelar: (i) => { reveladosHW[i] = true; } }).then(() => render());
  }
  modal.addEventListener('keydown', (e) => {
    if (e.key !== 'Tab' || e.defaultPrevented || !retornoBanner || !modal.classList.contains('aberto') ||
        document.querySelector('dialog[open], #res-batalha-overlay, #abertura-hw')) return;
    const camada = Number(modal.style.zIndex);
    if ([...document.querySelectorAll('.modal-bg.aberto')].some(outro => outro !== modal && Number(outro.style.zIndex) > camada)) return;
    const botoes = [...modal.querySelectorAll('button:enabled, input:enabled, select:enabled, a[href], [tabindex="0"]')]
      .filter(el => el.tabIndex >= 0 && el.getClientRects().length && !el.closest('[inert], [hidden], [aria-hidden="true"]'));
    const i = botoes.indexOf(document.activeElement);
    if (botoes.length && (i < 0 || (e.shiftKey ? i === 0 : i === botoes.length - 1))) {
      e.preventDefault();
      (e.shiftKey ? botoes.at(-1) : botoes[0]).focus();
    }
  });
  modal.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape' || e.defaultPrevented || !confirmar || aba !== 3 || !modal.classList.contains('aberto')) return;
    const cancelar = modal.querySelector('[data-cancelar]');
    if (!cancelar) return;
    e.preventDefault();
    e.stopPropagation();
    cancelar.click();
  });
  modal.addEventListener('click', (e) => {
    if (e.target.closest('.btn-voltar-refugio, [data-hw-refugio], [data-hw-adventurer]')) cancelarRetornoBanner();
  }, true);
  modal.addEventListener('click', (e) => {
    const t = e.target.closest('button, input'); if (!t) return; const d = t.dataset;
    if (t.id === 'hw-fechar') { fecharModal('modal-hw'); return; }
    if (d.hwRefugio) { fecharModal('modal-hw'); window.regiaoExp?.abrir?.('descanso'); return; }
    if (d.hwAdventurer) {
      const focarBannerPermanente = document.activeElement === t;
      fecharModal('modal-hw');
      window.regiaoExp?.abrir?.('oniricos', 0, 'campanha', { focarBannerPermanente });
      return;
    }
    if ((d.hwCapa || d.inv || d.reverHw || d.pacote || d.pacoteOk) && !H.halloweenCapitulo8Concluido(save())) {
      confirmar = null; mostrarToast(H.AVISO_BANNER_HALLOWEEN, 2800); return;
    }
    if (d.hwCapa || d.hwChances !== undefined) {
      const focado = document.activeElement === t;
      if (d.hwCapa) verCapaHW = !verCapaHW;
      else verChancesHW = !verChancesHW;
      render();
      const controle = modal.querySelector(d.hwCapa ? '[data-hw-capa]' : '[data-hw-chances]');
      if (focado) controle?.focus({ preventScroll: true });
      if (!d.hwCapa) {
        const revelar = verChancesHW ? modal.querySelector('#hw-chances-painel table') : controle;
        revelar?.scrollIntoView({ block: 'nearest' });
      }
      return;
    }
    if (d.aba !== undefined) {
      const i = Number(d.aba);
      if (Number.isInteger(i) && i >= 0 && i < ABAS.length) {
        aba = i;
        confirmar = null;
        renderizarAbaHalloweenComFoco(modal, t, i, render);
      }
      return;
    }
    if (d.cancelar) {
      const item = confirmar;
      confirmar = null;
      render();
      const compra = [...modal.querySelectorAll('[data-loja]:enabled')].find((botao) => botao.dataset.loja === item);
      (compra || $('#hw-abas [data-aba="3"]'))?.focus();
      return;
    }
    if (d.inv) {
      const r = H.invocarHW(save(), Number(d.inv));
      if (!r.ok) mostrarToast(r.motivo, 2800);
      else {
        ultimos = r.resultados;
        // Cada lote novo precisa começar com as cartas fechadas; o estado anterior
        // só vale para rever o mesmo resultado.
        reveladosHW = ultimos.map(() => false);
        salvar();
        if (r.orbesGanhos) mostrarToast(`+${r.orbesGanhos} · ${r.orbesGanhos === 1 ? 'Orbe Sazonal' : 'Orbes Sazonais'}`, 4200);
        revelarHW();
      }
      render(); return;
    }
    if (d.reverHw) { revelarHW(); return; }
    if (d.hwComprarTicket !== undefined) {
      if (H.halloweenCapitulo8Concluido(save())) {
        abrirCompraTicketsBanner({ save: save(), saldoAtual: save, salvar, render, atualizarHud, tipo: 'tematico' });
      }
      return;
    }
    if (d.dif) {
      const focado = document.activeElement === t;
      dif = Number(d.dif);
      render();
      if (focado) modal.querySelector(`[data-dif="${dif}"]:enabled`)?.focus({ preventScroll: true });
      return;
    }
    if (t.id === 'hw-auto') { autoAvancar = t.checked; return; }
    if (d.hwRapida) {
      if (batalhaBloqueando?.() || emTorre) { mostrarToast('Já existe uma batalha em andamento.'); return; }
      const andarRapido = Number(modal.querySelector('[data-hw-andar-rapido]')?.value);
      const atual = save(), agora = new Date();
      const { resultado: r, xpPasse } = medirLiquidacaoPasseHalloween(atual,
        () => H.batalhaRapidaHalloween(atual, dif, andarRapido, { agora, acaoId: d.hwRapida }), agora);
      if (!r.ok) { mostrarToast(r.motivo); return; }
      escolhaRapida[dif] = andarRapido;
      salvar();
      atualizarHud();
      render();
      mostrarResultadoBatalha({
        titulo: `⚡ Torre de Halloween · Andar ${andarRapido}`,
        subtitulo: 'Batalha Rápida concluída · 1 ticket usado',
        venceu: true, rapida: true, save: save(), premios: {
          doces: r.premios.doce, xpFormacao: r.premios.xpFormacao, xpPasse,
          pocoes: r.premios.pocao ? { [r.premios.pocao]: 1 } : {},
        },
        rotuloVoltar: 'Voltar à Torre de Halloween',
      });
      return;
    }
    if (d.entrar) { entrarAndar(dif, Number(d.entrar)); return; }
    if (d.loja) {
      const item = LOJA_TORRE.find((it) => it.id === d.loja);
      if (item?.moeda === 'diamantes') {
        const cotado = save(), custo = item.custo;
        const saldo = Number(cotado?.recompensas?.diamantes) || 0;
        confirmarGastoDiamantes({
          titulo: 'Confirmar compra na Loja da Torre',
          descricao: item.nome,
          custo,
          saldo,
          botaoOrigem: t,
          validar: () => save() === cotado && modal.classList.contains('aberto') && aba === 3 &&
            t.isConnected && !t.disabled && item.custo === custo &&
            (Number(cotado?.recompensas?.diamantes) || 0) === saldo && saldo >= custo,
          aoConfirmar: () => {
            const r = H.comprarLoja(cotado, item.id, undefined, { confirmado: true });
            mostrarToast(r.ok ? `Comprado: ${r.item.nome}` : r.motivo, 2600);
            if (r.ok) { salvar(); atualizarHud(); }
            render();
            [...modal.querySelectorAll('[data-loja]:enabled')].find((b) => b.dataset.loja === item.id)
              ?.focus({ preventScroll: true });
          },
        });
        return;
      }
      if (confirmar !== d.loja) {
        const previa = H.comprarLoja(save(), d.loja, undefined, { confirmado: false });
        if (previa.precisaConfirmar) {
          confirmar = d.loja;
        confirmarDesde = Date.now();
          render();
          // Começa pela saída segura, nunca pelo botão que efetiva a compra.
          $('[data-cancelar]')?.focus();
          return;
        }
        mostrarToast(previa.motivo, 2600); render(); return;
      }
      // Duplo clique: ignora o clique que cai no "Confirmar" recém-nascido
      // na mesma posição; a confirmação continua armada para o clique real.
      if (!confirmacaoLojaHalloweenPronta(confirmarDesde)) return;
      confirmar = null;
      const r = H.comprarLoja(save(), d.loja, undefined, { confirmado: true });
      mostrarToast(r.ok ? `Comprado: ${r.item.nome}` : r.motivo, 2600); salvar(); if (r.ok && (r.item.moeda === 'diamantes' || r.item.tipo === 'ouro')) atualizarHud(); render(); return;
    }
  });

  // poções fabricadas na Oficina dos Reinos vão para a mochila
  setInterval(() => {
    const est = save().idle?.estrategia || {}; let mov = 0;
    for (const s of Object.values(est)) for (const [k, v] of Object.entries(s.gestao?.itens || {})) if (k.startsWith('pocao_xp') && v > 0) { H.darPocao(save(), k, v); s.gestao.itens[k] = 0; mov += v; }
    if (mov) { salvar(); mostrarToast(`🧪 ${mov} poção(ões) de XP da Oficina foram para a mochila.`, 2600); }
  }, 2000);

  return {
    abrir, liberado, estado: hw, lutar, emTorre: () => emTorre,
    navHtml: () => (liberado() ? '<button class="btn-hud" data-nav="halloween">🎃 Halloween</button>' : ''),
    aoAbater: () => { if (H.talvezDoce(save(), 'abate')) { salvar(); mostrarToast('🍬 Doce de Halloween!', 2000); } },
  };
}
