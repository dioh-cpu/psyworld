// Vitrine Semanal: estrutura e controles fixos; só o palco recebe arte do destaque.
import {
  NEBULIMPERATRIZ,
  NEBULIMPERATRIZ_TIER,
  NEBULIMPERATRIZ_ARTE,
  NEBULIMPERATRIZ_IDLE_ARENA,
  BANNER_SEMANAL_NEBULIMPERATRIZ_PRECO_TICKET,
  BANNER_SEMANAL_NEBULIMPERATRIZ_GARANTIA,
  TABELA_BANNER_SEMANAL_NEBULIMPERATRIZ,
} from './regiao1-banner-semanal-nebulimperatriz-dados.js';
import { resumoBannerSemanalNebulimperatriz } from './regiao1-banner-semanal-nebulimperatriz-regras.js';
import { CHANCE_ORBE_BANNER } from './regiao1-orbes-banner.js';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const fmt = (n) => Number(n).toLocaleString('pt-BR');
const formatarChanceSemanal = (id, pct) => Number(pct).toLocaleString('pt-BR', { minimumFractionDigits: id === 'ovo_shiny' ? 2 : 0, maximumFractionDigits: 2 });
const chanceSemanal = (id) => formatarChanceSemanal(id, TABELA_BANNER_SEMANAL_NEBULIMPERATRIZ.find((linha) => linha.id === id)?.pct ?? 0);

const pastaArte = 'assets/confusion/interface/';
const ARTE_PREMIO = [
  [/^diamantes_/, 'kit-v2/recursos/diamante.png', 1],
  [/^tickets_/, 'mochila-v2/ticket-invocacao.webp', 1],
  [/^ouro_/, 'kit-v2/recursos/ouro.png', 1],
  [/^pocoes_/, 'mochila-v2/pocao-media.webp', 1],
  [/^ovo_/, 'mochila-v2/ovo-agua.webp', 2],
  [/^reliquia_comum_/, 'feedback-rodada/icones-loot/thumbs/raridades/coroa-comum.webp', 1],
  [/^reliquia_epica$/, 'feedback-rodada/icones-loot/thumbs/raridades/coroa-epica.webp', 4],
  [/^set_exclusivo$/, 'feedback-rodada/icones-loot/thumbs/raridades/coroa-mitica.webp', 5],
  [/^(?:fragmentos_miticos_|arma_exclusiva)/, 'mochila-v2/fragmentos.webp', 3],
];

// Apenas converte o recibo já lançado no save. O tier de itens não é
// recalculado: o terceiro campo é somente a intensidade visual da carta.
export function cartasDoReciboSemanal(resultados) {
  return resultados.map(r => {
    if (r.id === 'destaque') return { nome: r.especie || NEBULIMPERATRIZ, especie: r.especie || NEBULIMPERATRIZ,
      tier: NEBULIMPERATRIZ_TIER, arte: NEBULIMPERATRIZ_ARTE.transparente };
    const [, arte, tier] = ARTE_PREMIO.find(([regex]) => regex.test(r.id)) || [];
    // O Ovo Shiny é prêmio brilhante: sem a marca, a revelação não mostrava
    // moldura arco-íris, aviso nem o filtro na arte do ovo.
    const brilhante = r.id === 'ovo_shiny'
      ? { especie: NEBULIMPERATRIZ, shiny: true, item: true } : {};
    return { nome: r.titulo, tier: tier || 1, arte: arte ? pastaArte + arte : '', icone: '✦', ...brilhante };
  });
}

export function renderReciboSemanalNebulimperatriz(resultados) {
  if (!Array.isArray(resultados) || !resultados.length) return '';
  const linhas = resultados.map((r, i) => {
    const destaque = r.id === 'destaque';
    return `<li class="inv-sem-recibo-linha${destaque ? ' destaque' : ''}"><b>${i + 1}.</b> ${destaque ? '🌟 ' : ''}${esc(r.titulo)}${r.detalhe ? ` <small>${esc(r.detalhe)}</small>` : ''}</li>`;
  }).join('');
  return `<section class="inv-sem-recibo" aria-label="Resultado do Banner Semanal"><h4 tabindex="-1" data-inv-semanal-recibo>Resultado (${resultados.length})</h4><ol>${linhas}</ol><p><small>Os Oníricos recebidos estão na Equipe · as relíquias, na Bolsa · os ovos, na Mochila.</small></p></section>`;
}

export function renderVitrineSemanal({ destaque, arteUrl, progresso, chanceDestaque, chanceOvoBrilhante, precoTicket, recibo = '', mostrarChances = false }) {
  const nome = esc(destaque.nome);
  const meta = esc(destaque.meta);
  const img = (arquivo, classe, alt) => arquivo ? `<img class="${classe}" src="${esc(arteUrl(arquivo))}" alt="${alt}" onerror="this.remove()">` : '';
  const variante = (rotulo, idle, retrato, cenario) => `<div class="sem-variante" role="group" aria-label="${rotulo}">
    ${img(cenario, 'sem-cenario', '')}
    <div class="sem-variante-arte">
      ${img(retrato, 'sem-retrato', nome)}
      ${idle ? `<video class="sem-idle" src="${esc(arteUrl(idle))}" autoplay loop muted playsinline aria-label="Idle ${rotulo} de ${nome}" onloadeddata="this.dataset.quadro='sim'" onplaying="this.dataset.tocando='sim'" onerror="this.remove()"></video>` : ''}
      ${!retrato ? '<small class="sem-midia-indisponivel" role="status">Prévia indisponível</small>' : ''}
    </div>
    <b class="sem-variante-rotulo">${rotulo}</b>
  </div>`;
  const chanceOrbe = fmt(CHANCE_ORBE_BANNER * 100);
  const linhasChances = TABELA_BANNER_SEMANAL_NEBULIMPERATRIZ.map((linha) =>
    `<tr><td>${esc(linha.titulo || linha.id)}</td><td>${formatarChanceSemanal(linha.id, linha.pct)}%</td></tr>`).join('');
  const tabelaChances = mostrarChances ? `<div class="sem-chances-tabela" aria-label="Chances do Banner Semanal">
    <div class="sem-chances-bonus"><strong>Orbe Semanal · ${chanceOrbe}% por invocação</strong>
      <p>Bônus independente: sorteado além do prêmio principal e fora dos 100% da tabela. Consulte o saldo na Loja de Orbes.</p></div>
    <table><caption>Chances do prêmio principal por invocação</caption><tbody>${linhasChances}</tbody></table>
    <p>Destaque garantido na ${fmt(BANNER_SEMANAL_NEBULIMPERATRIZ_GARANTIA)}ª invocação sem destaque.</p></div>` : '';
  return `<section class="sem-vitrine" aria-label="Banner Semanal">
    <div class="sem-clausura">
      <section class="sem-controles" aria-label="Controles e chances do Banner Semanal">
        <header><span class="sem-chapeu">Invocação por tickets</span><h3>Banner Semanal</h3></header>
        <dl class="sem-chances">
          <div><dt>Chance do destaque</dt><dd>${esc(chanceDestaque)}%</dd></div>
          <div><dt>Garantia do destaque</dt><dd>${fmt(progresso.garantia)} invocações</dd></div>
          <div><dt>Orbe Semanal · bônus</dt><dd>${chanceOrbe}% por invocação</dd></div>
          <div><dt>Ovo Brilhante Nebula</dt><dd>${esc(chanceOvoBrilhante)}%</dd></div>
        </dl>
        <button type="button" class="btn-sec" data-inv-chances-semanal="1" aria-pressed="${mostrarChances}">${mostrarChances ? 'Ocultar chances' : 'Chances'}</button>
        ${tabelaChances}
        <div class="sem-garantia">
          <div><span>Garantia do destaque</span><b>${fmt(progresso.semDestaque)} / ${fmt(progresso.garantia)}</b></div>
          <progress aria-label="Invocações até a garantia do destaque" value="${esc(progresso.semDestaque)}" max="${esc(progresso.garantia)}"></progress>
          <small>Faltam ${fmt(progresso.faltaParaGarantido)} · não zera na rotação</small>
        </div>
        <div class="sem-saldo"><span><b>${fmt(progresso.tickets)}</b> tickets semanais</span><small>${fmt(precoTicket)} diamantes por ticket · ${fmt(progresso.total)} invocações</small></div>
        <div class="sem-acoes" aria-label="Ações do Banner Semanal">
          <button type="button" class="btn-sec" data-inv-comprar-ticket="semanal">Comprar tickets</button>
          <button type="button" class="btn-sec" data-inv-abertura-semanal="1"><span aria-hidden="true">▶</span> Ver abertura</button>
          <button type="button" class="btn-sec" data-inv-habilidades-semanal="1"><span aria-hidden="true">▶</span> Assistir habilidades</button>
          <button type="button" class="btn-sec" data-invocar-semanal="1"${progresso.tickets < 1 ? ' disabled' : ''}>Invocar ×1</button>
          <button type="button" class="btn-pri" data-invocar-semanal="10"${progresso.tickets < 10 ? ' disabled' : ''}>Invocar ×10</button>
        </div>
        <p class="sem-abertura-aviso" data-inv-abertura-aviso role="status"></p>
      </section>
      <figure class="sem-palco" aria-label="Onírico exclusivo do Banner Semanal">
        <div class="sem-variantes" aria-label="Comparação Normal e Shiny">
          ${variante('Normal', destaque.idle, destaque.retrato, destaque.cenario)}
          ${destaque.idleShiny ? variante('Shiny', destaque.idleShiny, null, destaque.cenarioShiny || destaque.cenario) : ''}
        </div>
        <figcaption><span class="sem-chapeu">Destaque exclusivo</span><h3>${nome}</h3><p>${meta}</p></figcaption>
      </figure>
    </div>
    ${recibo}
  </section>`;
}

export function renderPalcoSemanalNebulimperatriz({ save, resultados = null, arteUrl = (path) => `../../../${path}`, mostrarChances = false } = {}) {
  return renderVitrineSemanal({
    destaque: {
      nome: NEBULIMPERATRIZ,
      meta: `T${NEBULIMPERATRIZ_TIER} · Fada · Veneno · Suporte`,
      cenario: NEBULIMPERATRIZ_ARTE.cenario || NEBULIMPERATRIZ_ARTE.capa,
      retrato: NEBULIMPERATRIZ_ARTE.transparente,
      idle: NEBULIMPERATRIZ_IDLE_ARENA,
      cenarioShiny: 'assets/confusion/interface/eventos/dragoes/nebulimperatriz-santuario-lunar.webp',
      idleShiny: 'assets/confusion/interface/vfx/nebulimperatriz/visuais/shiny/idle-arena.webm',
    },
    arteUrl,
    progresso: resumoBannerSemanalNebulimperatriz(save),
    chanceDestaque: chanceSemanal('destaque'),
    chanceOvoBrilhante: chanceSemanal('ovo_shiny'),
    precoTicket: BANNER_SEMANAL_NEBULIMPERATRIZ_PRECO_TICKET,
    recibo: renderReciboSemanalNebulimperatriz(resultados),
    mostrarChances,
  });
}

export const CSS_VITRINE_SEMANAL = `
  #modal-exp #exp-corpo > .inv-adventurer.inv-vitrine-semanal {
    background:#111423 radial-gradient(ellipse at 10% 2%,#353451 0%,#181c30 52%,#101322 100%);
    border:1px solid #c0a58356;
  }
  #modal-exp .sem-vitrine {min-width:0;display:grid;gap:10px;color:#f5eee1}
  #modal-exp .sem-clausura {
    min-width:0;display:grid;grid-template-columns:minmax(245px, 1fr) minmax(0, 1.95fr);
    border:1px solid #ad95bb;outline:1px solid #c8a5795e;outline-offset:3px;border-radius:12px;
    background:linear-gradient(150deg,#202a40,#15182b);box-shadow:0 10px 32px #08091590;overflow:hidden;
  }
  #modal-exp .sem-controles {min-width:0;padding:clamp(12px,2.05vw,30px);display:grid;align-content:center;gap:clamp(7px,1.25vh,14px);border-right:1px solid #c4a68069}
  #modal-exp .sem-chapeu {display:block;color:#f0ce9f;text-transform:uppercase;letter-spacing:.14em;font:750 clamp(10px, .96vw,13px) system-ui}
  #modal-exp .sem-controles h3,#modal-exp .sem-palco h3 {margin:0;color:#fff7e7;font:700 clamp(25px,3.25vw,46px) / 1.05 Georgia,serif}
  #modal-exp .sem-controles h3 {font-size:clamp(23px,2.75vw,36px)}
  #modal-exp .sem-chances {display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:5px;margin:0}
  #modal-exp .sem-chances div {padding:6px 7px;border:1px solid #b8adcc60;border-radius:8px;background:#1518289c}
  #modal-exp .sem-chances dt,#modal-exp .sem-garantia span,#modal-exp .sem-saldo span {font-size:clamp(12px,1.05vw,15px);color:#e5e4ef}
  #modal-exp .sem-chances dd {margin:2px 0 0;color:#ffe6b9;font-weight:800}
  #modal-exp .sem-garantia {display:grid;gap:4px}
  #modal-exp .sem-garantia div {display:flex;gap:4px;justify-content:space-between;flex-wrap:wrap}
  #modal-exp .sem-garantia b,#modal-exp .sem-saldo b {color:#ffe6b9}
  #modal-exp .sem-garantia progress {display:block;width:100%;height:8px;appearance:none;border:0;border-radius:20px;background:#3d3c53;overflow:hidden}
  #modal-exp .sem-garantia progress::-webkit-progress-bar {background:#3d3c53}
  #modal-exp .sem-garantia progress::-webkit-progress-value {background:linear-gradient(90deg,#c6a3e6,#ffe0a1);border-radius:20px}
  #modal-exp .sem-garantia progress::-moz-progress-bar {background:linear-gradient(90deg,#c6a3e6,#ffe0a1);border-radius:20px}
  #modal-exp .sem-garantia small,#modal-exp .sem-saldo small {display:block;color:#cdd0de;font-size:clamp(11px, .93vw,14px)}
  #modal-exp .sem-saldo {border-top:1px solid #c4a68040;padding-top:5px}
  #modal-exp .sem-acoes {display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:5px}
  #modal-exp .sem-acoes button {min-width:0;min-height:44px;padding:5px 6px;border:1px solid #9b94b9;border-radius:8px;color:#fff7eb;background:linear-gradient(135deg,#394462,#28283e)}
  #modal-exp .sem-acoes .btn-pri {border-color:#dab67f;color:#21172c;background:linear-gradient(135deg,#f9dbab,#cba5da)}
  #modal-exp .sem-acoes button:disabled {opacity:.58;cursor:not-allowed}
  #modal-exp .sem-abertura-aviso {margin:0;color:#ffdcab;font-size:clamp(12px,1vw,14px)}
  #modal-exp .sem-abertura-aviso:empty {position:absolute;width:1px;height:1px;overflow:hidden}
  #modal-exp .sem-acoes button:focus-visible {outline:2px solid #ffdfac;outline-offset:2px}
  #modal-exp .sem-palco {isolation:isolate;min-width:0;min-height:clamp(280px,45vh,545px);position:relative;margin:0;display:flex;align-items:end;overflow:hidden;background:radial-gradient(ellipse at 55% 40%,#483e68,#211b3b 65%,#17172c)}
  #modal-exp .sem-palco::before {content:'';position:absolute;z-index:1;inset:0;background:linear-gradient(180deg,#15172815 5%,transparent 52%,#151728ce 100%);pointer-events:none}
  #modal-exp .sem-palco::after {content:'';position:absolute;z-index:3;inset:6px;border:1px solid #f0d4ae5e;border-radius:6px;pointer-events:none}
  #modal-exp .sem-cenario {position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:center}
  #modal-exp .sem-variantes {position:absolute;z-index:2;inset:0;display:grid;grid-auto-flow:column;grid-auto-columns:minmax(0,1fr)}
  #modal-exp .sem-variante {position:relative;isolation:isolate;overflow:hidden;padding:9px 6px clamp(84px,15%,112px);min-width:0;min-height:0;display:grid;grid-template-rows:minmax(0,1fr) auto;text-align:center}
  #modal-exp .sem-variante + .sem-variante {border-left:1px solid #f0d4ae5e;padding-inline:0;margin-inline-start:-4%}
  #modal-exp .sem-variante-arte {position:relative;z-index:1;min-width:0;min-height:0;display:grid;place-items:center;container-type:size}
  #modal-exp .sem-retrato,#modal-exp .sem-idle {position:absolute;inset:0;width:100%;height:100%;object-fit:contain;object-position:center;border:0;border-radius:0;background:transparent;filter:drop-shadow(0 5px 8px #0a0717a0)}
  /* Coordenadas da silhueta ao longo dos loops oficiais: Normal 14–83% x 6–91%;
     Shiny 11–95% x 0–100%. Amplia a figura sem recortar as partes animadas. */
  #modal-exp .sem-idle {
    --sem-video-largura:min(132cqw,194cqh); --sem-video-centro:52%;
    inset:auto; left:var(--sem-video-centro); top:50%;
    width:var(--sem-video-largura); height:auto; max-width:none; max-height:none;
    transform:translate(-50%,-50%);
  }
  #modal-exp .sem-variante + .sem-variante .sem-idle {
    --sem-video-largura:min(119cqw,174cqh); --sem-video-centro:46.85%;
  }
  #modal-exp .sem-idle:not([data-quadro]):not([data-tocando]) {visibility:hidden}
  #modal-exp .sem-variante-arte:has(.sem-idle:is([data-quadro],[data-tocando])) :is(.sem-retrato,.sem-midia-indisponivel) {visibility:hidden}
  #modal-exp .sem-midia-indisponivel {color:#fff4e8;text-shadow:0 1px 5px #09051a}
  #modal-exp .sem-variante-rotulo {position:relative;justify-self:center;margin:3px 0;color:#fff1dd;font-size:clamp(11px,1.2vw,16px);text-shadow:0 1px 4px #09051a;padding:3px 10px;border-radius:99px;background:#171526b8}
  #modal-exp .sem-chances-tabela {border:1px solid #b8adcc60;border-radius:8px;background:#1518289c;padding:6px 7px;max-height:220px;overflow:auto}
  #modal-exp .sem-chances-bonus {padding:5px 6px;margin:0 0 6px;border:1px solid #b8adcc60;border-radius:6px;background:#292344;color:#ffe6b9;font-size:clamp(11px,1vw,14px)}
  #modal-exp .sem-chances-tabela table {width:100%;border-collapse:collapse;font-size:clamp(11px,1vw,14px)}
  #modal-exp .sem-chances-tabela caption {text-align:left;color:#ffe6b9;font-weight:800;padding-bottom:4px}
  #modal-exp .sem-chances-tabela td {padding:2px 3px;border-bottom:1px solid #b8adcc33}
  #modal-exp .sem-chances-tabela td:last-child {text-align:right;color:#ffe6b9;font-weight:700;white-space:nowrap}
  #modal-exp .sem-chances-tabela p {margin:5px 0 0;color:#cdd0de;font-size:clamp(10px,.95vw,13px)}
  #modal-exp .sem-palco figcaption {position:relative;box-sizing:border-box;z-index:4;max-width:100%;padding:clamp(13px,2vw,25px);text-shadow:0 2px 6px #11091d;background:linear-gradient(90deg,#151728d9,transparent);border-radius:0 12px 0 0}
  #modal-exp .sem-palco h3 {overflow-wrap:anywhere}
  #modal-exp .sem-palco p {color:#fff0d8;margin:3px 0 0;font-size:clamp(12px,1.12vw,16px)}
  #modal-exp .sem-vitrine > .inv-sem-recibo {padding:10px 14px;border:1px solid #ba9bb666;border-radius:9px;background:#182338}
  #modal-exp .sem-vitrine > .inv-sem-recibo h4,#modal-exp .sem-vitrine > .inv-sem-recibo p {margin:4px 0}
  @media (orientation:landscape) and (max-height:500px) {
    #modal-exp .sem-clausura {grid-template-columns:minmax(228px, 1fr) minmax(0, 1.75fr)}
    #modal-exp .sem-controles {padding:7px 9px;gap:4px}
    #modal-exp .sem-controles h3 {font-size:20px}
    #modal-exp .sem-palco {min-height:231px;align-self:start;height:clamp(231px,76dvh,330px)}
    #modal-exp .sem-variante {padding-bottom:69px}
    #modal-exp .sem-palco h3 {font-size:clamp(22px,3.4vw,31px)}
    #modal-exp .sem-palco figcaption {padding:9px 12px}
    #modal-exp .sem-acoes button {font-size:12px}
  }
  @media (orientation:portrait) and (max-width:650px), (max-width:500px) {
    #modal-exp .sem-clausura {grid-template-columns:minmax(0,1fr)}
    #modal-exp .sem-controles {border-right:0;border-top:1px solid #c4a68069}
    #modal-exp .sem-palco {grid-row:1;min-height:clamp(210px,55vw,300px)}
    #modal-exp .sem-palco figcaption {padding:12px 14px}
  }
`;
