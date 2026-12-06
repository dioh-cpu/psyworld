// Cabidinho de visuais (aba Visuais da Equipe) e presença no Banner Semanal da Nebulimperatriz.
import { NEBULIMPERATRIZ } from './regiao1-banner-semanal-nebulimperatriz-dados.js';
import {
  VISUAIS_NEBULIMPERATRIZ, PRECO_VISUAL_LOJA, LOJA_VISUAIS_SIMULADA, visualPorId, visuaisAdquiridos,
  visualDoIndividuo, definirVisual, comprarVisualSimulado, infoPresencaVisual, marcarPresencaVisual,
  comoConseguirVisual, normalizarVisuaisSave,
} from './regiao1-nebulimperatriz-visuais-regras.js';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const raiz = (p) => `../../../${p}`;
// Estado só da tela: qual visual está em prévia, qual compra aguarda confirmação e qual Nebulimperatriz está em foco.
const ui = { ver: null, confirmar: null, uid: null };

function nebulimperatrizes(save) {
  return (save?.idle?.equipe || []).filter((m) => m?.especie === NEBULIMPERATRIZ);
}

function botaoCard(v, { adquirido, emUso, temIndividuo, uid }) {
  if (emUso) return '<span class="vis-selo vis-selo-uso">Em uso</span>';
  if (adquirido) {
    return temIndividuo
      ? `<button type="button" class="btn-pri" data-vis-usar="${esc(v.id)}" data-vis-uid="${esc(uid)}">Usar</button>`
      : '<span class="vis-selo">Seu · falta ela</span>';
  }
  if (v.origem === 'loja') {
    return ui.confirmar === v.id
      ? `<button type="button" class="btn-pri" data-vis-comprar="${esc(v.id)}" data-vis-confirmado="1">Confirmar${LOJA_VISUAIS_SIMULADA ? ' (simulado)' : ''}</button>`
      : `<button type="button" class="btn-sec" data-vis-comprar="${esc(v.id)}">Comprar · ${esc(PRECO_VISUAL_LOJA)}</button>`;
  }
  return '<span class="vis-selo vis-selo-bloq">Bloqueado</span>';
}

export function renderizarPainelVisuais(save) {
  normalizarVisuaisSave(save);
  const delas = nebulimperatrizes(save);
  const adquiridos = visuaisAdquiridos(save);
  if (!delas.some((m) => m.uid === ui.uid)) ui.uid = delas[0]?.uid || null;
  const foco = delas.find((m) => m.uid === ui.uid) || null;
  const emUso = foco ? visualDoIndividuo(foco) : null;
  const ver = visualPorId(ui.ver) || visualPorId(emUso) || VISUAIS_NEBULIMPERATRIZ[0];
  const escolha = delas.length > 1 ? `<div class="vis-individuos" role="group" aria-label="Qual Nebulimperatriz">${delas.map((m, i) =>
    `<button type="button" class="btn-sec${m.uid === ui.uid ? ' ativo' : ''}" data-vis-individuo="${esc(m.uid)}" aria-pressed="${m.uid === ui.uid}">#${i + 1} · Nv.${esc(m.nivel || 1)}${m.shiny ? ' ✨' : ''}</button>`).join('')}</div>` : '';
  const cards = VISUAIS_NEBULIMPERATRIZ.map((v) => {
    const adquirido = adquiridos.has(v.id);
    const usando = v.id === emUso;
    return `<li class="vis-card${usando ? ' em-uso' : ''}${adquirido ? '' : ' bloqueado'}${v.id === ver.id ? ' vendo' : ''}" data-vis-card="${esc(v.id)}">
      <button type="button" class="vis-mini" data-vis-ver="${esc(v.id)}" aria-label="Ver a Suprema no visual ${esc(v.nome)}"><img src="${esc(raiz(v.miniatura))}" alt="" loading="lazy" decoding="async"></button>
      <b>${v.id === 'brilhante' ? '✨ ' : ''}${esc(v.nome)}</b><small>${esc(v.cores)}</small>
      ${adquirido || v.origem === 'loja' ? '' : `<small class="vis-como">${esc(comoConseguirVisual(v.id))}</small>`}
      ${botaoCard(v, { adquirido, emUso: usando, temIndividuo: Boolean(foco), uid: foco?.uid })}
    </li>`;
  }).join('');
  const info = infoPresencaVisual(save);
  return `<section class="vis-painel" aria-label="Visuais da Nebulimperatriz">
    <header class="vis-topo">
      <div><h4>🪝 Visuais · Nebulimperatriz</h4>
      <p>Troque quando quiser entre os visuais que você já tem, inclusive o Brilhante. Muda a arte e a cor das habilidades; os atributos não mudam.</p></div>
      ${escolha}
    </header>
    ${foco ? '' : '<p class="vis-aviso">Você ainda não tem a Nebulimperatriz. Ela vem do Banner Semanal; os visuais que você comprar ou ganhar ficam guardados para ela.</p>'}
    <div class="vis-corpo">
      <figure class="vis-palco" aria-label="Prévia da Suprema">
        <video data-vis-video src="${esc(raiz(ver.suprema))}" data-loop="${esc(raiz(ver.escudo))}" muted playsinline autoplay preload="auto"
          onended="if(this.dataset.loop&&!this.loop){this.src=this.dataset.loop;this.loop=true;this.play().catch(()=>{});}"></video>
        <figcaption><b>${ver.id === 'brilhante' ? '✨ ' : ''}${esc(ver.nome)}</b><span>Véu Estelar da Imperatriz · ${esc(ver.cores)}</span></figcaption>
      </figure>
      <ul class="vis-grade">${cards}</ul>
    </div>
    <p class="vis-rodape">Galáxia Rosa grátis: presença ${info.dias}/${info.total} no banner dela.${LOJA_VISUAIS_SIMULADA ? ` Loja de Visuais · ${esc(PRECO_VISUAL_LOJA)} cada · na Lab a compra é simulada, sem cobrança.` : ''}</p>
  </section>`;
}

/** Bloco do Banner Semanal: presença diária que libera a Galáxia Rosa. */
export function renderPresencaVisualBanner(save) {
  const info = infoPresencaVisual(save);
  const pontos = Array.from({ length: info.total }, (_, i) => `<i class="${i < info.dias ? 'ok' : ''}" aria-hidden="true"></i>`).join('');
  const acao = info.ganhou
    ? '<small>Galáxia Rosa liberada! Use no cabidinho da Equipe (aba Visuais).</small>'
    : `<button type="button" class="btn-sec" data-vis-presenca="1"${info.marcouHoje ? ' disabled' : ''}>${info.marcouHoje ? 'Presença de hoje marcada' : 'Marcar presença de hoje'}</button>`;
  return `<div class="sem-presenca" aria-label="Presença no banner">
    <div><span>Presença no banner · visual grátis</span><b>${info.dias} / ${info.total}</b></div>
    <div class="sem-presenca-pontos">${pontos}</div>
    <small>7 dias, não precisam ser seguidos: Galáxia Rosa (rosa e roxo) para a Nebulimperatriz.</small>
    ${acao}
  </div>`;
}

/** Cliques do cabidinho e da presença. Devolve true quando o clique era daqui. */
export function tratarCliqueVisuais(t, { save, salvar, render, mostrarToast }) {
  const d = t?.dataset || {};
  if (d.visVer) { ui.ver = d.visVer; ui.confirmar = null; render(); return true; }
  if (d.visIndividuo) { ui.uid = d.visIndividuo; ui.ver = null; ui.confirmar = null; render(); return true; }
  if (d.visUsar) {
    const r = definirVisual(save(), d.visUid, d.visUsar);
    if (r.ok) { salvar(); ui.ver = r.visual.id; mostrarToast(`Visual ${r.visual.nome} em uso.`); }
    else mostrarToast(r.motivo, 2600);
    render(); return true;
  }
  if (d.visComprar) {
    if (!d.visConfirmado) { ui.confirmar = d.visComprar; ui.ver = d.visComprar; render(); return true; }
    const r = comprarVisualSimulado(save(), d.visComprar);
    ui.confirmar = null;
    if (r.ok) { salvar(); ui.ver = r.visual.id; mostrarToast(`Visual ${r.visual.nome} adquirido${r.simulada ? ' (compra simulada na Lab, sem cobrança)' : ''}.`, 3200); }
    else mostrarToast(r.motivo, 2600);
    render(); return true;
  }
  if (d.visPresenca) {
    const r = marcarPresencaVisual(save());
    if (r.ok) {
      salvar();
      mostrarToast(r.ganhou ? '🎁 Galáxia Rosa liberada! Use no cabidinho da Equipe.' : `Presença marcada: ${r.dias}/${r.total}.`, 3000);
    } else mostrarToast(r.motivo, 2600);
    render(); return true;
  }
  return false;
}

export const CSS_VISUAIS_NEBULIMPERATRIZ = `
  #modal-exp .vis-painel {display:grid;gap:8px;min-width:0;color:#f5eee1;margin:4px auto 0;max-width:1240px;padding:clamp(8px,1.2vw,14px);box-sizing:border-box;border:1px solid #c5a98059;border-radius:12px;background:linear-gradient(160deg,#171a2eef,#100f1fef);box-shadow:0 10px 30px #05060fa0}
  #modal-exp .vis-topo {display:flex;gap:8px;align-items:flex-start;justify-content:space-between;flex-wrap:wrap}
  #modal-exp .vis-topo h4 {margin:0;color:#ffe6b9;font:700 clamp(16px,1.6vw,21px) Georgia,serif}
  #modal-exp .vis-topo p {margin:2px 0 0;font-size:12px;color:#e2deee;max-width:70ch}
  #modal-exp .vis-individuos {display:flex;gap:5px;flex-wrap:wrap}
  #modal-exp .vis-individuos .ativo {outline:2px solid #f3d29c}
  #modal-exp .vis-aviso {margin:0;padding:7px 9px;border:1px solid #c9a46f80;border-radius:8px;background:#2a2036;font-size:12px}
  #modal-exp .vis-corpo {display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.12fr);gap:10px;min-width:0}
  #modal-exp .vis-palco {position:relative;margin:0;min-width:0;border:1px solid #c5a98066;border-radius:10px;overflow:hidden;background:#787878;aspect-ratio:16/9;align-self:start}
  #modal-exp .vis-palco video {display:block;width:100%;height:100%;object-fit:contain}
  #modal-exp .vis-palco figcaption {position:absolute;left:0;right:0;bottom:0;display:grid;gap:1px;padding:6px 10px;background:linear-gradient(0deg,#141225e6,transparent);text-shadow:0 1px 3px #000}
  #modal-exp .vis-palco figcaption b {color:#fff3dc;font:700 clamp(14px,1.4vw,18px) Georgia,serif}
  #modal-exp .vis-palco figcaption span {font-size:11px;color:#eadff5}
  #modal-exp .vis-grade {list-style:none;margin:0;padding:0 2px 0 0;display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:6px;align-content:start;max-height:min(62dvh,470px);overflow:auto}
  #modal-exp .vis-card {display:grid;gap:3px;align-content:start;padding:5px;border:1px solid #8f86ad66;border-radius:9px;background:#1b1f34;min-width:0;text-align:center}
  #modal-exp .vis-card.vendo {border-color:#f3d29c}
  #modal-exp .vis-card.em-uso {background:#2a2440;box-shadow:inset 0 0 0 1px #f3d29c99}
  #modal-exp .vis-card.bloqueado .vis-mini img {filter:saturate(.55) brightness(.75)}
  #modal-exp .vis-mini {padding:0;border:0;background:#787878;border-radius:6px;cursor:pointer;aspect-ratio:16/9;overflow:hidden}
  #modal-exp .vis-mini img {display:block;width:100%;height:100%;object-fit:contain}
  #modal-exp .vis-card b {font-size:12px;color:#fff3dc;overflow-wrap:anywhere}
  #modal-exp .vis-card small {font-size:10.5px;color:#d9d4e8;overflow-wrap:anywhere}
  #modal-exp .vis-card .vis-como {color:#f3d29c}
  #modal-exp .vis-card button:not(.vis-mini) {min-height:34px;font-size:11.5px;padding:4px 6px}
  #modal-exp .vis-selo {display:block;padding:6px 4px;border-radius:7px;background:#232842;font-size:11px;color:#d9d4e8}
  #modal-exp .vis-selo-uso {background:#3b2f57;color:#ffe6b9;font-weight:700}
  #modal-exp .vis-selo-bloq {color:#a9a4bd}
  #modal-exp .vis-rodape {margin:0;font-size:11px;color:#cfc8e2}
  #modal-exp .sem-presenca {display:grid;gap:4px;border-top:1px solid #c4a68040;padding-top:5px}
  #modal-exp .sem-presenca > div:first-child {display:flex;justify-content:space-between;gap:4px;flex-wrap:wrap}
  #modal-exp .sem-presenca span {font-size:clamp(12px,1.05vw,15px);color:#e5e4ef}
  #modal-exp .sem-presenca b {color:#ffe6b9}
  #modal-exp .sem-presenca small {color:#cdd0de;font-size:clamp(11px,.93vw,14px)}
  #modal-exp .sem-presenca-pontos {display:flex;gap:4px}
  #modal-exp .sem-presenca-pontos i {flex:1;height:7px;border-radius:9px;background:#3d3c53}
  #modal-exp .sem-presenca-pontos i.ok {background:linear-gradient(90deg,#d6a6f0,#ffd9a6)}
  #modal-exp .sem-presenca button {min-height:40px}
  @media (orientation:landscape) and (max-height:500px) {
    #modal-exp .vis-topo p {display:none}
    #modal-exp .vis-corpo {grid-template-columns:minmax(0,1fr) minmax(0,1.05fr);gap:6px}
    #modal-exp .vis-painel {margin-top:0;padding:6px}
    #modal-exp .vis-grade {grid-template-columns:repeat(4,minmax(0,1fr));max-height:calc(100dvh - 120px)}
    #modal-exp .vis-card small:not(.vis-como) {display:none}
    #modal-exp .vis-rodape {display:none}
  }
  @media (orientation:portrait) and (max-width:650px) {
    #modal-exp .vis-corpo {grid-template-columns:minmax(0,1fr)}
  }
`;
