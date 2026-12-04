// Banner Semanal e Evento da Semana (interface): 3 F4 por semana (1 de Luz ou Trevas e 2 de elementos comuns),
// missões que rendem Selos da Semana e a Loja do Evento (Ovo F4 e tickets).
// Regras em regiao1-semanal-regras.js; dados e calendário em regiao1-semanal-dados.js.
import * as S from './regiao1-semanal-regras.js';
import { SEMANAL_CFG, F4_POR_ESPECIE, LOJA_EVENTO_POR_ID } from './regiao1-semanal-dados.js';
import { saldoTicketsBanner } from './regiao1-exp-regras.js';
import { abrirCompraTicketsBanner } from './regiao1-compra-tickets-banner-ui.js';
import { revelarInvocacao } from './regiao1-revelacao.js';
import { rotuloChanceBrilhanteBanner } from './regiao1-banner-chances.js';
import { ehBrilhanteRevelado, garantirEstiloMolduraShiny } from './regiao1-revelacao-brilhante.js';
import { infoClasse } from './regiao1-progressao.js';
import { marcaElemento } from './regiao1-icone-elemento.js';
import { molduraUnicaDoTier, corMolduraDoTier } from './regiao1-molduras-tier.js';
import { ARTE_DA_ESPECIE } from '../species.js';

const RAIZ = '../../../';
const esc = (t) => String(t ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const fmt = (n) => Number(n || 0).toLocaleString('pt-BR');
const COLECAO = { dragoes: 'Dragões', dinossauros: 'Dinossauros', halloween: 'Halloween' };
const ICONE_TICKET = `${RAIZ}assets/confusion/interface/invocacao-v1/tickets/elementais.png`;
const FUNDO = `${RAIZ}assets/confusion/interface/feedback-rodada/eventos/banner-semanal.png`;

export const arteDaEspecieSemanal = (especie) => F4_POR_ESPECIE[especie]?.arte || ARTE_DA_ESPECIE[especie] || `assets/monsters/${String(especie).toLowerCase()}/sprite-front.png`;

// "3d 4h", "5h 12min" ou "12min" até o fim da semana.
export function tempoRestante(ms) {
  const min = Math.max(0, Math.floor(ms / 60000));
  const d = Math.floor(min / 1440), h = Math.floor((min % 1440) / 60), m = min % 60;
  if (d > 0) return `${d}d ${h}h`;
  if (h > 0) return `${h}h ${String(m).padStart(2, '0')}min`;
  return `${m}min`;
}

export function iniciarSemanal({ getSave, salvar, mostrarToast, abrirModal, fecharModal, batalhaBloqueando = () => false, tela = null, atualizarHud = () => {} }) {
  const save = () => getSave();
  const css = document.createElement('style');
  css.textContent = `
    #modal-semanal { --sm-fundo: #160d27; --sm-painel: #23163a; --sm-borda: #6b4d93; --sm-ouro: #f5c451; --sm-ouro2: #ffe7a3; --sm-texto: #f8f1ff; --sm-suave: #d9cbef; --sm-ok: #5eead4; }
    #modal-semanal .sm-card { width: min(1060px, 99vw); max-height: calc(100dvh - 10px); overflow: hidden; display: flex; flex-direction: column; padding: 7px 10px; background: linear-gradient(#21143a, var(--sm-fundo)); color: var(--sm-texto); }
    #modal-semanal .modal-head { position: static; min-height: 0; margin-bottom: 4px; padding: 2px; align-items: center; gap: 8px; }
    #modal-semanal .modal-head h3 { flex: 1; margin: 0; font-size: clamp(15px, 2.6vw, 21px); color: var(--sm-ouro); }
    #modal-semanal .abas { display: flex; flex-wrap: wrap; gap: 5px; margin-bottom: 6px; flex-shrink: 0; }
    #modal-semanal .abas button[aria-selected="true"] { background: var(--sm-ouro); color: #21123a; font-weight: 800; }
    #modal-semanal .abas button { position: relative; }
    #modal-semanal .abas button[data-pronto]::after { content: ''; position: absolute; top: 4px; right: 4px; width: 8px; height: 8px; border-radius: 50%; background: #ffdf34; box-shadow: 0 0 6px #ffc526; }
    #modal-semanal .corpo { flex: 1 1 auto; min-height: 0; overflow-y: auto; overscroll-behavior: contain; }
    #modal-semanal .bl { background: var(--sm-painel); border: 1px solid var(--sm-borda); border-radius: 9px; padding: 9px; margin-bottom: 7px; font-size: 12.5px; line-height: 1.45; }
    #modal-semanal .bl h4 { margin: 0 0 5px; color: var(--sm-ouro2); font-size: 13.5px; }
    #modal-semanal .bl p { margin: 3px 0; }
    #modal-semanal .mut { color: var(--sm-suave); }
    #modal-semanal .ln { display: flex; flex-wrap: wrap; gap: 6px; align-items: center; margin-top: 6px; }
    #modal-semanal .sm-topo { display: flex; align-items: center; justify-content: space-between; gap: 8px; flex-wrap: wrap; margin-bottom: 7px; }
    #modal-semanal .sm-pills { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }
    #modal-semanal .sm-pill { display: inline-flex; align-items: center; gap: 4px; background: rgba(18,10,32,.9); border: 1px solid rgba(245,196,81,.45); border-radius: 9px; padding: 4px 9px; font-size: 11.5px; font-weight: 700; }
    #modal-semanal .sm-pill img { width: 18px; height: 18px; object-fit: contain; }
    #modal-semanal .sm-grid { display: grid; grid-template-columns: 136px minmax(0, 1fr); gap: 9px; align-items: stretch; }
    #modal-semanal .sm-rail { display: flex; flex-direction: column; gap: 7px; }
    #modal-semanal .sm-thumb { position: relative; width: 100%; min-height: 64px; border-radius: 10px; overflow: hidden; border: 2px solid #4b3470; background: #1a1030 center / cover no-repeat; padding: 0; cursor: pointer; color: var(--sm-texto); display: flex; align-items: flex-end; text-align: left; }
    #modal-semanal .sm-thumb.ativo { border-color: var(--sm-ouro); box-shadow: 0 0 0 2px rgba(245,196,81,.3); }
    #modal-semanal .sm-thumb span { width: 100%; padding: 14px 7px 4px; font-size: 11.5px; font-weight: 800; background: linear-gradient(transparent, rgba(14,8,26,.95)); }
    #modal-semanal .sm-main { display: flex; flex-direction: column; gap: 6px; min-width: 0; }
    #modal-semanal .sm-stage { position: relative; border-radius: 11px; border: 1.5px solid #b58a3c; overflow: hidden; background: #140b24 url('${FUNDO}') center / cover no-repeat; min-height: 290px; display: flex; flex-direction: column; justify-content: space-between; padding: 9px 11px 8px; }
    #modal-semanal .sm-stage::before { content: ''; position: absolute; inset: 0; background: linear-gradient(180deg, rgba(14,8,26,.72) 0%, rgba(14,8,26,.1) 30%, rgba(14,8,26,.25) 70%, rgba(12,6,22,.9) 100%); pointer-events: none; }
    #modal-semanal .sm-stage > * { position: relative; }
    #modal-semanal .sm-stage-head small { display: block; font-size: 10.5px; color: var(--sm-ouro2); }
    #modal-semanal .sm-stage-head b { font-size: clamp(15px, 2.3vw, 22px); font-family: Georgia, serif; text-shadow: 0 2px 8px #000; }
    #modal-semanal .sm-elenco { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1.35fr) minmax(0, 1fr); gap: 8px; align-items: end; margin-top: auto; padding-top: 4px; }
    #modal-semanal .sm-ator { display: flex; flex-direction: column; align-items: center; min-width: 0; }
    #modal-semanal .sm-ator img { width: 100%; height: 160px; object-fit: contain; object-position: center bottom; filter: drop-shadow(0 6px 10px rgba(0,0,0,.8)); }
    #modal-semanal .sm-ator.centro img { height: 210px; }
    #modal-semanal .sm-ator-info { width: 100%; text-align: center; background: rgba(16,9,28,.88); border: 1px solid rgba(245,196,81,.35); border-radius: 7px; padding: 3px 4px; margin-top: 2px; line-height: 1.2; }
    #modal-semanal .sm-ator-info b { display: block; font-size: 12px; overflow-wrap: anywhere; }
    #modal-semanal .sm-ator-info span { font-size: 10px; color: var(--sm-suave); }
    #modal-semanal .sm-ator-info .marca-elemento { display: inline-flex; align-items: center; gap: 3px; }
    #modal-semanal .sm-ator-info .icone-elemento { width: 13px; height: 13px; }
    #modal-semanal .sm-selo-f4 { display: inline-block; margin-bottom: 2px; padding: 0 6px; border-radius: 999px; font-size: 9.5px; font-weight: 900; letter-spacing: .06em; background: linear-gradient(#ffe7a3, #d49b2a); color: #2a1606; }
    #modal-semanal .sm-bar { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 7px; background: rgba(24,14,40,.94); border: 1px solid var(--sm-borda); border-radius: 10px; padding: 6px 9px; }
    #modal-semanal .sm-marcos { display: flex; flex-wrap: wrap; gap: 5px; }
    #modal-semanal .sm-marco { background: rgba(14,8,26,.88); border: 1px solid rgba(245,196,81,.4); border-radius: 6px; padding: 3px 7px; font-size: 11px; }
    #modal-semanal .sm-chance { flex: 1 0 100%; margin: 0; font-size: 12px; line-height: 1.35; }
    #modal-semanal .sm-acoes { display: flex; flex-wrap: wrap; gap: 5px; }
    #modal-semanal .grade { display: grid; grid-template-columns: repeat(auto-fill, minmax(104px, 1fr)); gap: 7px; }
    #modal-semanal .mini { background: #1b1030; border: 1px solid #4b3470; border-radius: 8px; padding: 5px; font-size: 11px; text-align: center; line-height: 1.25; min-width: 0; }
    #modal-semanal .mini-mold { position: relative; height: 84px; margin-bottom: 3px; }
    #modal-semanal .mini-mold img.sp { position: absolute; inset: 8% 10%; width: 80%; height: 84%; object-fit: contain; }
    #modal-semanal .mini-mold img.ov { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: contain; pointer-events: none; }
    #modal-semanal .mini b { display: block; overflow-wrap: anywhere; }
    #modal-semanal .res { display: flex; flex-wrap: wrap; gap: 7px; }
    #modal-semanal .res .mini { width: 100px; }
    #modal-semanal .res .mini.t5 { border-color: var(--sm-ouro); box-shadow: 0 0 12px rgba(245,196,81,.45); }
    #modal-semanal .prox { display: flex; gap: 8px; flex-wrap: wrap; }
    #modal-semanal .prox div { display: flex; align-items: center; gap: 6px; background: #1b1030; border: 1px solid #4b3470; border-radius: 8px; padding: 4px 8px 4px 4px; font-size: 11.5px; }
    #modal-semanal .prox img { width: 44px; height: 44px; object-fit: contain; }
    #modal-semanal table { width: 100%; border-collapse: collapse; font-size: 11.5px; }
    #modal-semanal td, #modal-semanal th { padding: 2px 4px; text-align: left; border-bottom: 1px solid #3c2a5c; }
    #modal-semanal .sm-saldo { display: flex; align-items: center; justify-content: space-between; gap: 8px; flex-wrap: wrap; }
    #modal-semanal .sm-saldo b { font-size: 20px; color: var(--sm-ouro); }
    #modal-semanal .sm-missao { display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 4px 10px; align-items: center; padding: 7px 0; border-bottom: 1px solid #3c2a5c; }
    #modal-semanal .sm-missao:last-child { border-bottom: 0; }
    #modal-semanal .sm-missao .barra { grid-column: 1; height: 6px; border-radius: 99px; background: #120a20; overflow: hidden; }
    #modal-semanal .sm-missao .barra i { display: block; height: 100%; background: linear-gradient(90deg, #a78bfa, var(--sm-ouro)); }
    #modal-semanal .sm-missao .feita { color: var(--sm-ok); font-weight: 700; font-size: 12px; }
    #modal-semanal .sm-loja { display: grid; grid-template-columns: repeat(auto-fill, minmax(190px, 1fr)); gap: 8px; }
    #modal-semanal .sm-item { display: flex; flex-direction: column; gap: 5px; align-items: center; text-align: center; background: radial-gradient(circle at 50% 30%, rgba(245,196,81,.18), #1b1030 65%); border: 1px solid var(--sm-borda); border-radius: 10px; padding: 8px; min-width: 0; }
    #modal-semanal .sm-item img.arte { width: 100%; height: 150px; object-fit: contain; filter: drop-shadow(0 6px 8px rgba(0,0,0,.7)); }
    #modal-semanal .sm-item img.ticket { width: 76px; height: 76px; object-fit: contain; margin: 37px 0; }
    #modal-semanal .sm-item b { font-size: 13px; }
    #modal-semanal .sm-item button { width: 100%; }
    #modal-semanal .sm-item.esgotado { opacity: .6; }
    #modal-semanal .sm-bloqueio { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 6px; margin: 6px 0; }
    #modal-semanal .sm-bloqueio img { width: 100%; height: 120px; object-fit: contain; filter: grayscale(.4) brightness(.8); }
    @media (max-width: 560px) {
      #modal-semanal .sm-grid { grid-template-columns: 1fr; }
      #modal-semanal .sm-rail { flex-direction: row; order: 2; }
      #modal-semanal .sm-thumb { min-height: 44px; flex: 1 1 0; }
      #modal-semanal .sm-thumb span { padding: 10px 5px 3px; font-size: 10px; }
      #modal-semanal .sm-stage { min-height: 230px; padding: 7px 7px 6px; }
      #modal-semanal .sm-ator img { height: clamp(78px, 24vw, 120px); }
      #modal-semanal .sm-ator.centro img { height: clamp(104px, 34vw, 160px); }
      #modal-semanal .sm-ator-info b { font-size: 10.5px; }
    }
    @media (orientation: landscape) and (max-height: 500px) {
      #modal-semanal .sm-card { padding: 4px 8px; }
      #modal-semanal .modal-head h3 { font-size: 14px; }
      #modal-semanal .abas button { min-height: 26px; padding: 2px 8px; font-size: 11px; }
      #modal-semanal .sm-grid { grid-template-columns: 104px minmax(0, 1fr); gap: 6px; }
      #modal-semanal .sm-thumb { min-height: 44px; }
      #modal-semanal .sm-stage { min-height: 160px; padding: 5px 8px; }
      #modal-semanal .sm-ator img { height: 82px; }
      #modal-semanal .sm-ator.centro img { height: 116px; }
      #modal-semanal .sm-item img.arte { height: 96px; }
    }`;
  document.head.append(css);
  const modal = document.createElement('div');
  modal.id = 'modal-semanal';
  modal.className = 'modal-bg';
  modal.innerHTML = '<div class="modal-card sm-card" role="dialog" aria-modal="true" aria-labelledby="sm-titulo"><header class="modal-head"><h3 id="sm-titulo">✦ Banner Semanal</h3><button class="btn-fechar" id="sm-fechar" aria-label="Fechar">✕</button></header><nav class="abas" id="sm-abas"></nav><div class="corpo" id="sm-corpo"></div></div>';
  document.body.append(modal);
  const $ = (q) => modal.querySelector(q);
  const ABAS = ['Banner', 'Evento', 'Loja'];
  let aba = 0, ultimos = [], revelados = [], semanaUltimos = null;

  const liberado = () => S.bannerSemanalLiberado(save());
  const img = (path) => `${RAIZ}${esc(path)}`;

  function atorHtml(f, centro) {
    const cls = infoClasse(f.classe);
    return `<div class="sm-ator ${centro ? 'centro' : ''}">
      <img src="${img(f.arte)}" alt="${esc(f.especie)}" loading="lazy">
      <div class="sm-ator-info"><span class="sm-selo-f4">F4 · T5</span><b>${esc(f.especie)}</b><span>${marcaElemento(f.elemento)} · ${cls.icone} ${esc(cls.nome)}</span></div>
    </div>`;
  }
  function cartaMini(p, extra = '') {
    const tier = p.tier || 1, cls = infoClasse(p.classe || p.especie);
    return `<div class="mini ${tier >= 5 ? 't5' : ''}"${ehBrilhanteRevelado(p) ? ' data-cw-moldura-shiny' : ''}><div class="mini-mold"><img class="sp" src="${img(arteDaEspecieSemanal(p.especie))}" alt="" loading="lazy"><img class="ov" src="${img(molduraUnicaDoTier(tier))}" alt="" onerror="this.remove()"></div><b>${esc(p.especie)}${ehBrilhanteRevelado(p) ? ' ✨' : ''}</b><span style="color:${corMolduraDoTier(tier)}">T${tier}</span> · <span class="mut">${cls.icone} ${esc(cls.nome)}</span>${extra}</div>`;
  }

  function topo(semana) {
    const s = save();
    return `<div class="sm-topo">
      <div class="sm-pills">
        <button class="btn-sec" data-sm-refugio="1" style="padding:4px 9px;font-size:11.5px">← Refúgio</button>
        <span class="sm-pill">💎 ${fmt(s.recompensas?.diamantes)}</span>
        <span class="sm-pill" title="Tickets do Banner Semanal"><img src="${ICONE_TICKET}" alt="">${fmt(saldoTicketsBanner(s, 'semanal'))}</span>
        <span class="sm-pill" title="Selos da Semana">🏅 ${fmt(S.lerSemanal(s).evento.selos)}</span>
      </div>
      <span class="sm-pill" title="A semana vira na quinta-feira (horário UTC)">⏳ Vira em ${tempoRestante(semana.fimMs - Date.now())}</span>
    </div>`;
  }

  function telaBloqueada(semana) {
    return `${topo(semana)}<section class="bl"><h4>🔒 Banner Semanal e Evento da Semana</h4><p>${esc(S.AVISO_BANNER_SEMANAL)}</p>
      <p class="mut">Toda semana entram 3 F4: uma de Luz ou de Trevas e duas de elementos comuns. As missões do evento rendem Selos para trocar por um Ovo F4.</p>
      <div class="sm-bloqueio">${semana.destaques.map((f) => `<div><img src="${img(f.arte)}" alt="${esc(f.especie)}" loading="lazy"><p class="mut" style="text-align:center">${esc(f.especie)}</p></div>`).join('')}</div></section>`;
  }

  function abaBanner() {
    const sv = save(), semana = S.semanaDoCalendario();
    if (!liberado()) return telaBloqueada(semana);
    const est = S.lerSemanal(sv), g = S.proximasGarantiasSemanal(sv), tickets = saldoTicketsBanner(sv, 'semanal');
    const hwOn = Boolean(window.regiaoHW?.liberado?.());
    const [a, b] = semana.comuns;
    const prox = S.proximaSemana();
    let h = topo(semana);
    h += `<div class="sm-grid">
      <div class="sm-rail" role="tablist" aria-label="Banners disponíveis">
        <button class="sm-thumb ativo" aria-selected="true" style="background-image:url('${FUNDO}')"><span>Semanal</span></button>
        <button class="sm-thumb" data-sm-ir="adventurer" style="background-image:url('${RAIZ}assets/confusion/interface/banners-v2/adventurer.webp')"><span>Adventurer</span></button>
        ${hwOn ? `<button class="sm-thumb" data-sm-ir="halloween" style="background-image:url('${RAIZ}assets/confusion/interface/banners-v2/halloween.webp')"><span>Halloween</span></button>` : ''}
      </div>
      <div class="sm-main">
        <div class="sm-stage">
          <div class="sm-stage-head"><small>Semana ${semana.posicaoCiclo + 1} de ${semana.tamanhoCiclo} · 3 F4 em destaque</small><b>${esc(SEMANAL_CFG.nome)}</b></div>
          <div class="sm-elenco">${atorHtml(a, false)}${atorHtml(semana.luzTrevas, true)}${atorHtml(b, false)}</div>
        </div>
        <div class="sm-bar">
          <div class="sm-marcos">
            <span class="sm-marco">T3 garantido em <b>${g.rara}</b></span>
            <span class="sm-marco">T4 em <b>${g.epica}</b></span>
            <span class="sm-marco">F4 (T5) em <b>${g.lendaria}</b></span>
            <span class="sm-marco">Nesta semana: <b>${est.puxadas}</b></span>
          </div>
          <p class="sm-chance"><b>F4 (T5): ${SEMANAL_CFG.chanceT5Pct}% por invocação</b>, uma das 3 da semana com a mesma chance. Garantida na ${SEMANAL_CFG.garantias.lendaria}ª sem F4. Os contadores zeram quando a semana vira.</p>
          <p class="sm-chance mut" data-inv-chance-brilhante>✦ ${rotuloChanceBrilhanteBanner()}</p>
          <div class="sm-acoes">
            <button type="button" class="btn-sec" data-sm-comprar-ticket="1">Comprar tickets</button>
            <button class="btn-sec" data-sm-inv="1" ${tickets >= 1 ? '' : 'disabled'}>Invocar ×1</button>
            <button class="btn-pri" data-sm-inv="10" ${tickets >= 10 ? '' : 'disabled'}>Invocar ×10</button>
          </div>
        </div>
      </div>
    </div>`;
    if (ultimos.length && semanaUltimos === semana.id) {
      if (ultimos.some(ehBrilhanteRevelado)) garantirEstiloMolduraShiny();
      h += `<div class="bl"><h4>Resultado (${ultimos.length})</h4><div class="ln" style="margin:0 0 6px"><button class="btn-pri" data-sm-rever="1">🃏 ${revelados.length && revelados.every(Boolean) ? 'Rever cartas' : 'Revelar cartas'}</button></div><div class="res">${ultimos.map((r) => cartaMini(r, r.garantia ? `<br><small class="mut">garantia</small>` : '')).join('')}</div></div>`;
    }
    const convidados = S.convidadosDaSemana();
    h += `<div class="bl"><h4>Convidados da semana (${convidados.length}) · do Banner Permanente</h4><p class="mut">Comum ${SEMANAL_CFG.chancesPct.comum}% · Rara (T3) ${SEMANAL_CFG.chancesPct.rara}% · Épica (T4) ${SEMANAL_CFG.chancesPct.epica}% · F4 (T5) ${SEMANAL_CFG.chancesPct.lendaria}%. O elenco convidado muda toda semana.</p><div class="grade">${convidados.map((p) => cartaMini(p)).join('')}</div></div>`;
    h += `<div class="bl"><h4>Próxima semana</h4><div class="prox">${prox.destaques.map((f) => `<div><img src="${img(f.arte)}" alt="" loading="lazy"><span><b>${esc(f.especie)}</b><br><span class="mut">${esc(COLECAO[f.colecao] || f.colecao)}</span></span></div>`).join('')}</div></div>`;
    h += `<div class="bl"><h4>Como funciona</h4><table><tr><th>Raridade</th><th>Chance</th><th>Garantia</th></tr>
      <tr><td>Comum (T1)</td><td>${SEMANAL_CFG.chancesPct.comum}%</td><td>–</td></tr>
      <tr><td>Rara (T3)</td><td>${SEMANAL_CFG.chancesPct.rara}%</td><td>a cada ${SEMANAL_CFG.garantias.rara} sem T3 ou melhor</td></tr>
      <tr><td>Épica (T4)</td><td>${SEMANAL_CFG.chancesPct.epica}%</td><td>a cada ${SEMANAL_CFG.garantias.epica} sem T4 ou melhor</td></tr>
      <tr><td>F4 (T5)</td><td>${SEMANAL_CFG.chancesPct.lendaria}%</td><td>na ${SEMANAL_CFG.garantias.lendaria}ª sem F4</td></tr></table>
      <p class="mut" style="margin-top:4px">Tickets semanais vêm da Campanha Mini (a cada 3 capítulos), das missões semanais, da Loja do Evento e da compra com diamantes. A F4 de ${esc(semana.luzTrevas.elemento === 'luz' ? 'Luz' : 'Trevas')} sai só no banner; as duas de elemento comum também saem no Ovo F4 da Loja do Evento.</p></div>`;
    return h;
  }

  function abaEvento() {
    const sv = save(), semana = S.semanaDoCalendario();
    if (!liberado()) return telaBloqueada(semana);
    const missoes = S.listarMissoesEventoSemanal(sv), est = S.lerSemanal(sv);
    const prontas = missoes.filter((m) => m.pronta).length;
    let h = topo(semana);
    h += `<div class="bl"><div class="sm-saldo"><div><h4 style="margin:0">Evento da Semana</h4><span class="mut">Selos da Semana: </span><b>${fmt(est.evento.selos)}</b> <span class="mut">de até ${fmt(S.selosTotaisDaSemana())} nesta semana</span></div>
      ${prontas ? `<button class="btn-pri" data-sm-coletar-todas="1">Coletar todas (${prontas})</button>` : ''}</div>
      <p class="mut">Jogue a Campanha Mini, as Torres e os Calabouços e invoque nos banners. Os Selos compram o Ovo F4 (${fmt(LOJA_EVENTO_POR_ID.ovo_f4.custo)}) e tickets na aba Loja. Selos e missões zeram quando a semana vira.</p></div>`;
    h += `<div class="bl">${missoes.map((m) => `<div class="sm-missao">
      <div><b>${esc(m.titulo)}</b> <span class="mut">· ${m.progresso}/${m.meta} · 🏅 ${m.selos}</span></div>
      ${m.coletada ? '<span class="feita">✓ Coletada</span>' : `<button class="${m.pronta ? 'btn-pri' : 'btn-sec'}" data-sm-coletar="${esc(m.id)}" ${m.pronta ? '' : 'disabled'}>Coletar</button>`}
      <div class="barra"><i style="width:${Math.round((m.progresso / m.meta) * 100)}%"></i></div>
    </div>`).join('')}</div>`;
    return h;
  }

  function abaLoja() {
    const sv = save(), semana = S.semanaDoCalendario();
    if (!liberado()) return telaBloqueada(semana);
    const itens = Object.fromEntries(S.lojaEventoSemanal(sv).map((it) => [it.id, it]));
    const ovo = itens.ovo_f4, ticket = itens.ticket_semanal;
    let h = topo(semana);
    h += `<div class="bl"><h4>🥚 ${esc(ovo.nome)} · ${ovo.comprados}/${ovo.limiteSemana} nesta semana</h4><p class="mut">${esc(ovo.descricao)} O ovo vai para a Mochila e choca na hora na Incubadora. A F4 de ${esc(semana.luzTrevas.elemento === 'luz' ? 'Luz' : 'Trevas')} (${esc(semana.luzTrevas.especie)}) sai só no banner.</p>
      <div class="sm-loja">${semana.comuns.map((f) => {
        const cls = infoClasse(f.classe);
        return `<div class="sm-item ${ovo.esgotado ? 'esgotado' : ''}"><img class="arte" src="${img(f.arte)}" alt="${esc(f.especie)}" loading="lazy"><b>${esc(f.especie)}</b><span class="mut">${marcaElemento(f.elemento)} · ${cls.icone} ${esc(cls.nome)} · ${esc(COLECAO[f.colecao] || f.colecao)}</span>
          <button class="btn-pri" data-sm-ovo="${esc(f.especie)}" ${ovo.podeComprar ? '' : 'disabled'}>${ovo.esgotado ? 'Já trocado nesta semana' : `Trocar · 🏅 ${fmt(ovo.custo)}`}</button></div>`;
      }).join('')}</div></div>`;
    h += `<div class="bl"><h4>🎫 ${esc(ticket.nome)} · ${ticket.comprados}/${ticket.limiteSemana} nesta semana</h4>
      <div class="sm-loja"><div class="sm-item ${ticket.esgotado ? 'esgotado' : ''}"><img class="ticket" src="${ICONE_TICKET}" alt=""><b>${esc(ticket.descricao)}</b>
        <button class="btn-pri" data-sm-ticket="1" ${ticket.podeComprar ? '' : 'disabled'}>${ticket.esgotado ? 'Limite da semana' : `Trocar · 🏅 ${fmt(ticket.custo)}`}</button></div></div></div>`;
    return h;
  }

  function render(zerarScroll = false) {
    const aviso = S.avisoSemanal(save());
    $('#sm-abas').innerHTML = ABAS.map((a, i) => `<button class="btn-sec" aria-selected="${i === aba}" data-sm-aba="${i}"${(i === 1 && aviso.evento) ? ' data-pronto' : ''}>${a}</button>`).join('');
    $('#sm-corpo').innerHTML = [abaBanner, abaEvento, abaLoja][aba]();
    if (zerarScroll) $('#sm-corpo').scrollTop = 0;
  }

  function abrir(a = aba) {
    if (batalhaBloqueando() || tela?.aberta?.()) return;
    aba = Number.isInteger(a) && a >= 0 && a < ABAS.length ? a : 0;
    render(true);
    abrirModal('modal-semanal');
  }

  function revelar() {
    if (!ultimos.length) return;
    if (revelados.length !== ultimos.length) revelados = ultimos.map(() => false);
    const cartas = ultimos.map((r) => ({ especie: r.especie, nome: r.especie, tier: r.tier, arte: arteDaEspecieSemanal(r.especie), elemento: r.elemento, estrelas: r.estrelas, shiny: r.shiny === true }));
    revelarInvocacao({ edicao: 'elementais', titulo: `${SEMANAL_CFG.nome} · ${cartas.length > 1 ? `lote de ${cartas.length}` : 'invocação'}`, cartas, revelados, aoRevelar: (i) => { revelados[i] = true; } }).then(() => render());
  }

  modal.addEventListener('click', (e) => {
    const t = e.target.closest('button');
    if (!t) return;
    const d = t.dataset;
    if (t.id === 'sm-fechar') { fecharModal('modal-semanal'); return; }
    if (d.smRefugio) { fecharModal('modal-semanal'); window.regiaoExp?.abrir?.('descanso'); return; }
    if (d.smIr === 'adventurer') { fecharModal('modal-semanal'); window.regiaoExp?.abrir?.('oniricos'); return; }
    if (d.smIr === 'halloween') { fecharModal('modal-semanal'); window.regiaoHW?.abrir?.(0); return; }
    if (d.smAba !== undefined) { const i = Number(d.smAba); if (Number.isInteger(i) && i >= 0 && i < ABAS.length) { aba = i; render(true); } return; }
    if (!liberado() && (d.smInv || d.smRever || d.smComprarTicket || d.smColetar || d.smColetarTodas || d.smOvo || d.smTicket)) { mostrarToast(S.AVISO_BANNER_SEMANAL, 3000); return; }
    if (d.smInv) {
      const r = S.invocarSemanal(save(), Number(d.smInv) === 10 ? 10 : 1);
      if (!r.ok) { mostrarToast(r.motivo, 2800); render(); return; }
      ultimos = r.resultados; revelados = ultimos.map(() => false); semanaUltimos = r.semana;
      salvar(); atualizarHud(); render(); revelar();
      return;
    }
    if (d.smRever) { revelar(); return; }
    if (d.smComprarTicket) { abrirCompraTicketsBanner({ save: save(), saldoAtual: save, salvar, render, atualizarHud, tipo: 'semanal' }); return; }
    if (d.smColetar) {
      const r = S.coletarMissaoEventoSemanal(save(), d.smColetar);
      mostrarToast(r.ok ? `🏅 +${r.selos} Selos da Semana` : r.motivo, 2400);
      if (r.ok) salvar();
      render(); return;
    }
    if (d.smColetarTodas) {
      const r = S.coletarTodasMissoesEventoSemanal(save());
      if (r.ok) { salvar(); mostrarToast(`🏅 +${r.selos} Selos da Semana (${r.qtd} missões)`, 2600); }
      render(); return;
    }
    if (d.smOvo) {
      const r = S.comprarOvoF4Semanal(save(), d.smOvo);
      mostrarToast(r.ok ? `🥚 Ovo F4 de ${r.ovo.especie} na Mochila: choca na hora na Incubadora.` : r.motivo, 3400);
      if (r.ok) salvar();
      render(); return;
    }
    if (d.smTicket) {
      const r = S.comprarTicketEventoSemanal(save());
      mostrarToast(r.ok ? `🎫 +1 Ticket do Banner Semanal (${r.tickets} no total)` : r.motivo, 2600);
      if (r.ok) { salvar(); atualizarHud(); }
      render(); return;
    }
  });

  return {
    abrir,
    liberado,
    aviso: () => S.avisoSemanal(save()),
    render: () => { if (modal.classList.contains('aberto')) render(); },
  };
}
