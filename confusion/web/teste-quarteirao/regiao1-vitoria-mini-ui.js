import { botaoBauMini } from './regiao1-bau-mini-ui.js';
import { apresentacoesElementos } from './regiao1-icone-elemento.js';
import { infoClasse } from './regiao1-progressao.js';
import { attrsBrilhante } from './regiao1-brilhante.js';

export const CSS_VITORIA_MINI = `
#res-batalha-overlay[data-rb-vitoria-mini] { box-sizing:border-box; }
#res-batalha-overlay[data-rb-vitoria-mini] .rb-card {
  box-sizing:border-box; width:min(1100px,100%); max-height:100%; overflow:hidden; min-height:0;
  padding:clamp(12px,2vw,26px); gap:clamp(9px,1.6vw,18px);
  border:1px solid #d9b6739c; border-radius:18px; text-align:left;
  background:radial-gradient(ellipse at 13% 0,#433129 0%,transparent 55%),
    linear-gradient(145deg,#161e2bf8,#101722fa 65%,#171823fa);
  box-shadow:0 24px 80px #040509bf,inset 0 1px #ffdc9350;
}
.rb-mini-cabecalho { display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:5px 12px;
  border-bottom:1px solid #eac87961; padding-bottom:8px; }
.rb-mini-cabecalho small { display:block; color:#fae3b9; letter-spacing:.12em; text-transform:uppercase; font-size:10px; }
.rb-mini-cabecalho h3 { margin:1px 0; font:700 clamp(19px,3vw,39px)/1.1 Georgia,serif; color:#ffe6a2; }
.rb-mini-cabecalho p { margin:2px 0 0; color:#dfdbd1; font-size:clamp(11px,1.4vw,14px); }
.rb-mini-cabecalho .rb-estrelas { font-size:clamp(22px,5vw,54px); gap:5px; color:#ffd774; }
.rb-mini-corpo { display:grid; grid-template-columns:minmax(0,1.48fr) minmax(0,1fr); gap:clamp(7px,1.6vw,16px);
  flex:1 1 auto; min-height:0; overflow:auto; scrollbar-gutter:stable; overscroll-behavior:contain; padding-right:2px; }
.rb-mini-col { min-width:0; display:flex; flex-direction:column; gap:7px; }
#res-batalha-overlay[data-rb-vitoria-mini] .rb-sec { border:1px solid #9cbce12d; background:#081424a0; padding:8px 10px; }
#res-batalha-overlay[data-rb-vitoria-mini] .rb-sec-tit { color:#ffe7ac; font-size:clamp(11px,1.5vw,14px); }
.rb-mini-lista { list-style:none; margin:0; padding:0; display:grid; gap:5px; }
.rb-mini-membro { display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); align-items:center;
  gap:5px; padding:4px 5px; border-radius:8px; background:#263447aa; border:1px solid #dcbd7a30; }
.rb-mini-nome { grid-column:1 / 3; min-width:0; display:flex; gap:5px; align-items:center; font-size:clamp(11px,1.35vw,15px); overflow-wrap:anywhere; color:#fff3e0; }
.rb-mini-identidade { min-width:0; display:grid; gap:2px; }
.rb-mini-mvp { justify-self:start; padding:1px 5px; border-radius:4px; background:#ffe19a; color:#302010; font:bold 10px/1.15 system-ui,sans-serif; letter-spacing:.06em; }
.rb-mini-caido { justify-self:start; padding:1px 5px; border-radius:4px; background:#722c3c; color:#fff1f3; font:bold 10px/1.15 system-ui,sans-serif; }
.rb-mini-nome img { width:clamp(25px,4.5vw,50px); height:clamp(29px,5vw,50px); object-fit:contain; flex-shrink:0; }
.rb-mini-classe { color:#d6deed; font:600 clamp(10px,1.1vw,12px)/1.15 system-ui,sans-serif; }
.rb-mini-elemento { grid-column:3; display:flex; justify-self:end; align-items:center; gap:4px; min-width:0; max-width:100%; padding:2px 5px; border-radius:6px; background:#111926; border:1px solid #ffffff30; color:var(--rb-mini-elemento,#e8ebf0); font:700 clamp(10px,1.1vw,12px)/1.15 system-ui,sans-serif; }
.rb-mini-elemento > span:first-child { overflow-wrap:anywhere; }
.rb-mini-brilhante { flex:none; color:#ffdf76; }
.rb-mini-metrica { grid-row:2; display:grid; gap:2px; color:#ffe4a7; }
.rb-mini-metrica.cura { color:#a7ffc5; }
.rb-mini-metrica small { color:#e0dfd9; font-size:clamp(9px,1.1vw,12px); }
.rb-mini-metrica b { font-size:clamp(12px,1.6vw,19px); font-variant-numeric:tabular-nums; }
.rb-mini-metrica i { height:3px; background:#0d1723; border-radius:999px; }
.rb-mini-metrica i::before { display:block; content:""; height:100%; width:var(--rb-progresso); background:currentColor; border-radius:inherit; }
.rb-inimigos .rb-sec-tit small { margin-left:6px; color:#d6dbe4; font-weight:600; text-transform:none; letter-spacing:0; }
.rb-ini-lista { list-style:none; margin:0; padding:0; display:grid; gap:4px; }
.rb-ini-membro { display:grid; grid-template-columns:minmax(0,1.3fr) minmax(40px,1fr) auto; align-items:center; gap:8px;
  padding:3px 6px; border-radius:8px; background:#3a222baa; border:1px solid #f8717133; text-align:left; }
.rb-ini-membro.caido { opacity:.72; }
.rb-ini-nome { min-width:0; display:flex; align-items:center; gap:6px; color:#ffe8e8; font-size:12px; }
.rb-ini-nome > span { min-width:0; display:grid; }
.rb-ini-nome b { white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
.rb-ini-nome small { font-size:10px; line-height:1.1; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
.rb-ini-nome img { width:30px; height:30px; object-fit:contain; flex:none; }
.rb-ini-chefe { color:#fca5a5; font-weight:800; text-transform:uppercase; letter-spacing:.05em; }
.rb-ini-barra { height:6px; border-radius:999px; background:#170b10; overflow:hidden; }
.rb-ini-barra i { display:block; height:100%; border-radius:inherit; background:linear-gradient(90deg,#ef4444,#fb923c); }
.rb-ini-valor { min-width:38px; text-align:right; color:#fecaca; font-size:12px; font-variant-numeric:tabular-nums; }
.rb-mini-aviso { display:block; margin:6px 0 0; color:#d8dae3; font-size:11px; line-height:1.35; }
.rb-mini-col .rb-top-rewards { width:100%; margin:0; gap:5px; }
.rb-mini-col .rb-top-reward { min-height:0; justify-content:flex-start; padding:4px 6px; }
.rb-mini-bau .cm-bau-cartao { justify-content:flex-start; width:100%; min-height:44px; border:1px solid #cfa85b8c; text-align:left; }
.rb-mini-bau [data-bau-status] { display:block; margin:4px 0 0; font-size:11px; color:#e6d7b6; }
#res-batalha-overlay[data-rb-vitoria-mini] .rb-rodape { display:flex; flex:0 0 auto; gap:6px; justify-content:space-between;
  align-items:center; flex-wrap:wrap; flex-direction:row; padding-top:6px; border-top:1px solid #d8b76b60; }
#res-batalha-overlay[data-rb-vitoria-mini] .rb-bts { gap:5px; justify-content:flex-start; }
#res-batalha-overlay[data-rb-vitoria-mini] .rb-bts [hidden] { display:none; }
#res-batalha-overlay[data-rb-vitoria-mini] .rb-btn { min-height:44px; border-color:#cda46780; color:#fff1d8; background:#263144; }
#res-batalha-overlay[data-rb-vitoria-mini] .rb-btn.pri { color:#22190e; background:linear-gradient(145deg,#ffdc89,#cf8f3d); border-color:#ffdf9e; }
#res-batalha-overlay[data-rb-vitoria-mini] button:focus-visible { outline:2px solid #fff2b1; outline-offset:2px; }
@media(max-height:500px) {
  #res-batalha-overlay[data-rb-vitoria-mini] .rb-card { gap:5px; padding:6px 8px; border-radius:10px; }
  .rb-mini-cabecalho { padding-bottom:4px; }
  .rb-mini-cabecalho .rb-estrelas { font-size:clamp(22px,4vw,30px); }
  .rb-mini-cabecalho h3 { font-size:clamp(17px,3vw,24px); }
  .rb-mini-col { gap:4px; }
  .rb-mini-lista { gap:3px; }
  .rb-mini-membro { padding:1px 4px; }
  .rb-mini-nome img { width:27px; height:28px; }
  .rb-mini-metrica { gap:0; }
  .rb-mini-aviso { font-size:10px; }
  #res-batalha-overlay[data-rb-vitoria-mini] .rb-sec { padding:5px 6px; }
  #res-batalha-overlay[data-rb-vitoria-mini] .rb-btn { padding-inline:6px; font-size:11px; }
}
/* Em celular pequeno deitado, deixe as ações juntas sem tirar área das estatísticas. */
@media(max-height:390px) and (max-width:750px) and (orientation:landscape) {
  #res-batalha-overlay[data-rb-vitoria-mini] .rb-mini-cabecalho { padding-right:43px; }
  #res-batalha-overlay[data-rb-vitoria-mini] .rb-rodape:has(#rb-auto-box) {
    display:grid; grid-template-columns:minmax(104px,23%) minmax(0,1fr); align-items:start; gap:5px;
  }
  #res-batalha-overlay[data-rb-vitoria-mini] #rb-auto-box { gap:2px!important; justify-content:flex-start!important; }
  #res-batalha-overlay[data-rb-vitoria-mini] #rb-auto-box > [data-rb-toggle-auto] { width:100%; }
  #res-batalha-overlay[data-rb-vitoria-mini] #rb-auto-timer:empty { display:none; }
  #res-batalha-overlay[data-rb-vitoria-mini] .rb-bts { display:flex; flex-wrap:nowrap; gap:4px; }
  #res-batalha-overlay[data-rb-vitoria-mini] .rb-bts > :not([hidden]) { flex:1 1 0; min-width:44px; }
  #res-batalha-overlay[data-rb-vitoria-mini] :is(.rb-bts,#rb-auto-box) .rb-btn {
    min-height:44px; padding:3px 4px; font-size:10px; line-height:1.15; white-space:normal;
  }
}
@media(max-width:510px) and (orientation:portrait) {
  .rb-mini-corpo { grid-template-columns:minmax(0,1fr); }
}
@media(prefers-reduced-motion:reduce) {
  [data-rb-vitoria-mini] .rb-est.on { animation:none; opacity:1; transform:none; filter:none; }
}
`;

const num = new Intl.NumberFormat('pt-BR');
// Acima de 1 milhão o número inteiro não cabe na coluna em celular deitado (568px): mostra "22,9 mi" e guarda o exato no title.
const compacto = new Intl.NumberFormat('pt-BR', { notation: 'compact', maximumFractionDigits: 1 });
export const numeroMetrica = (valor) => valor >= 1e6 ? compacto.format(valor) : num.format(valor);
const registrado = (valor) => Number.isFinite(valor) && valor >= 0;
export function renderParticipantesMini({ estatisticas, rapida, venceu, esc }) {
  const titulo = '<div class="rb-sec-tit">Oníricos da batalha</div>';
  const dica = '<p class="rb-mini-aviso">Dano é o HP retirado, sem escudo nem excesso. Cura é o HP recuperado. Escudo é o dano absorvido por escudos que o Onírico concedeu.</p>';
  if (!Array.isArray(estatisticas) || !estatisticas.length) {
    return `<section class="rb-sec" aria-label="Oníricos da batalha">${titulo}<p class="rb-mini-aviso" data-rb-sem-stats>${
      rapida ? 'A Batalha Rápida não simula golpes nem curas.' : 'Os dados deste combate não estão disponíveis.'
    }</p></section>`;
  }
  // O resumo entrega os aliados na ordem da formação. Usá-la no empate
  // mantém o resultado previsível sem modificar os dados de combate.
  const danoReal = (s) => registrado(s.danoHp) ? s.danoHp : -1;
  const participantes = estatisticas.map((s, posicao) => ({ s, posicao })).sort((a, b) =>
    danoReal(b.s) - danoReal(a.s) || a.posicao - b.posicao);
  const mvp = venceu === true && !rapida && danoReal(participantes[0].s) > 0 ? participantes[0] : null;
  const max = Object.fromEntries(['danoHp', 'hpRecuperado', 'escudoAbsorvido'].map((id) => [id,
    Math.max(1, ...estatisticas.map((s) => registrado(s[id]) ? s[id] : 0))]));
  const metrica = (s, id, rotulo, classe = '') => {
    const valor = s[id];
    return `<span class="rb-mini-metrica ${classe}"><small>${rotulo}</small>
      <b data-rb-metrica="${id}"${registrado(valor) && valor >= 1e6 ? ` title="${num.format(valor)}"` : ''}>${registrado(valor) ? numeroMetrica(valor) : '—'}</b>
      <i aria-hidden="true" style="--rb-progresso:${registrado(valor) ? Math.round(100 * valor / max[id]) : 0}%"></i></span>`;
  };
  return `<section class="rb-sec" aria-label="Oníricos da batalha">${titulo}<ul class="rb-mini-lista">${participantes.map((participante) => {
    const { s } = participante;
    const classe = s.classe ? infoClasse(s.classe)?.nome : null;
    const tipos = apresentacoesElementos(s.elemento, s.elementoSecundario);
    const rotuloTipos = tipos.map((tipo) => esc(tipo.nome)).join(' / ');
    const brilhante = s.brilhante === true;
    const selo = participante === mvp ? '<span class="rb-mini-mvp" data-rb-mvp>MVP</span>' : '';
    const caido = !rapida && s.derrotadoNoFim === true
      ? '<span class="rb-mini-caido" data-rb-caido title="Terminou a batalha sem HP">Caiu</span>' : '';
    return `<li class="rb-mini-membro" data-rb-participante="${esc(s.id)}">
      <span class="rb-mini-nome">${s.arte ? `<img src="${esc(s.arte)}" data-arte-banner${brilhante && !s.artePropriaShiny ? attrsBrilhante({ especie: s.nome, shiny: true }) : ''} alt="" onerror="this.remove()">` : ''}<span class="rb-mini-identidade">${selo}<b>${esc(s.nome)}</b>${classe ? `<small class="rb-mini-classe">${esc(classe)}</small>` : ''}${caido}</span></span>
      ${tipos.length || brilhante ? `<span class="rb-mini-elemento"${tipos[0] ? ` style="--rb-mini-elemento:${esc(tipos[0].cor)}"` : ''}><span>${rotuloTipos}</span>${brilhante ? '<span class="rb-mini-brilhante" role="img" aria-label="Brilhante" title="Brilhante">★</span>' : ''}</span>` : ''}
      ${metrica(s, 'danoHp', 'Dano (HP)')}${metrica(s, 'hpRecuperado', 'Cura efetiva', 'cura')}${metrica(s, 'escudoAbsorvido', 'Escudo')}
    </li>`;
  }).join('')}</ul>${dica}</section>`;
}

// Placar dos inimigos: quanto HP cada um tirou do seu time. Mostra os que
// mais bateram primeiro e resume o resto numa linha.
const LIMITE_INIMIGOS_VISIVEIS = 6;
export function renderInimigosBatalha({ estatisticas, esc, arteDe = () => '' }) {
  if (!Array.isArray(estatisticas) || !estatisticas.length) return '';
  const danoDe = (s) => registrado(s.danoHp) ? s.danoHp : 0;
  const ordenados = estatisticas.map((s, posicao) => ({ s, posicao }))
    .sort((a, b) => danoDe(b.s) - danoDe(a.s) || a.posicao - b.posicao).map(({ s }) => s);
  const visiveis = ordenados.slice(0, LIMITE_INIMIGOS_VISIVEIS);
  const resto = ordenados.slice(LIMITE_INIMIGOS_VISIVEIS);
  const max = Math.max(1, ...ordenados.map(danoDe));
  const total = ordenados.reduce((soma, s) => soma + danoDe(s), 0);
  const linha = (s) => {
    const tipos = apresentacoesElementos(s.elemento, s.elementoSecundario);
    const arte = arteDe(s);
    const pct = Math.round(100 * danoDe(s) / max);
    return `<li class="rb-ini-membro${s.derrotadoNoFim ? ' caido' : ''}" data-rb-inimigo="${esc(s.id)}">
      <span class="rb-ini-nome">${arte ? `<img src="${esc(arte)}" data-arte-banner${s.brilhante && !s.artePropriaShiny ? attrsBrilhante({ especie: s.nome, shiny: true }) : ''} alt="" onerror="this.remove()">` : ''}<span><b>${esc(s.nome)}</b>${s.chefe || tipos[0] ? `<small>${s.chefe ? '<span class="rb-ini-chefe">Chefe</span>' : ''}${s.chefe && tipos[0] ? ' · ' : ''}${tipos[0] ? `<span style="color:${esc(tipos[0].cor)}">${esc(tipos.map((t) => t.nome).join(' / '))}</span>` : ''}</small>` : ''}</span></span>
      <span class="rb-ini-barra" aria-hidden="true"><i style="width:${pct}%"></i></span>
      <b class="rb-ini-valor" data-rb-dano-inimigo>${num.format(danoDe(s))}</b>
    </li>`;
  };
  const somaResto = resto.reduce((soma, s) => soma + danoDe(s), 0);
  return `<section class="rb-sec rb-inimigos" aria-label="Dano dos inimigos" data-rb-inimigos>
    <div class="rb-sec-tit">Dano dos inimigos <small>${num.format(total)} HP no total</small></div>
    <ul class="rb-ini-lista">${visiveis.map(linha).join('')}</ul>
    ${resto.length ? `<p class="rb-mini-aviso" data-rb-inimigos-resto>Mais ${resto.length} inimigo(s): ${num.format(somaResto)} HP.</p>` : ''}
  </section>`;
}

export function renderBauVitoriaMini(bau) {
  if (!bau) return '';
  return `<section class="rb-sec rb-mini-bau" aria-label="Baú desta fase" data-rb-bau>
    ${botaoBauMini(bau)}
    <span data-bau-status>${bau.coletado ? 'Já aberto. Veja o histórico do resgate.' : bau.pronto ? 'Disponível pelo recorde de 3★ nesta fase.' : '🔒 Consiga 3★ nesta fase para abrir.'}</span>
  </section>`;
}
