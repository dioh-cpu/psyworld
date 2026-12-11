import { ESSENCIAS_PARES } from './regiao1-campanha-mini-regras.js';
import { POCOES, rotuloXpPocaoOnirico } from './regiao1-progressao.js';
import { PARTES_RELIQUIA, CONJUNTOS_RELIQUIAS } from './regiao1-reliquias-regras.js';
import { normalizarItensRecibo } from './regiao1-bau-recibo.js';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'})[c]);
const ICONE = { diamantes: '💎', essencia: '✧', pocao: '⚗', reliquia: '◈', ouro: '🪙', tickets: '🎟️', calabouco: '🏰', arma: '⚔️' };
const pt = new Intl.NumberFormat('pt-BR');
const TAMANHOS = ['menor', 'media', 'maior'];
let arteSeq = 0;

// Use somente recursos já presentes no jogo. Um recibo com categorias
// sem arte própria continua mostrando todos os nomes e as quantidades.
const RECURSOS_MARCO = new URL('../../../assets/confusion/interface/kit-v2/recursos/', import.meta.url);
const IMAGEM_MARCO = {
  'Ouro': 'ouro.png', 'Diamantes': 'diamante.png', 'Tickets Permanentes': 'ticket.png',
  'Essência menor': 'essencia-menor.png', 'Essência média': 'essencia-media.png',
  'Essência maior': 'essencia-maior.png',
};

function artePremiosMarcos(itens) {
  const imagens = [...new Set(itens.map(({ nome }) => Object.hasOwn(IMAGEM_MARCO, nome) ? IMAGEM_MARCO[nome] : null).filter(Boolean))].slice(0, 4);
  if (!imagens.length) return '';
  return `<div class="cm-bau-palco cm-marcos-premios" aria-hidden="true">${imagens.map(arq =>
    `<img src="${esc(new URL(arq, RECURSOS_MARCO).href)}" alt="" width="64" height="64" decoding="async">`).join('')}</div>`;
}

export function itensDoBau(premios = {}) {
  const itens = [];
  const por = (tipo, nome, qtd, detalhe = '') => { if (qtd > 0) itens.push({ tipo, nome, qtd, detalhe }); };
  const essencia = (par, tamanho, qtd) => {
    const tema = ESSENCIAS_PARES[par]?.nome || par;
    const rotulo = { menor: 'menor', media: 'média', maior: 'maior' }[tamanho];
    if (tema && rotulo) por('essencia', `Essência ${rotulo}`, qtd, tema);
  };
  por('diamantes', 'Diamantes', premios.diamantes);
  if (premios.essencia) essencia(premios.essencia.par, premios.essencia.tamanho, premios.essencia.qtd);
  if (premios.essencias) for (const tam of TAMANHOS) essencia(premios.essencias.par, tam, premios.essencias[tam]);
  for (const [id, pocao] of Object.entries(POCOES)) por('pocao', pocao.nome, premios[id] ?? premios.pocoes?.[id], `${rotuloXpPocaoOnirico(pocao)} para Onírico`);
  if (premios.reliquia) {
    const { parte, conjunto, raridade } = premios.reliquia;
    const peca = PARTES_RELIQUIA[parte]?.nome || parte || 'Relíquia';
    const faixa = { comum: 'Comum', incomum: 'Incomum', rara: 'Rara', epica: 'Épica', lendaria: 'Lendária', mitica: 'Mítica' }[raridade] || raridade;
    por('reliquia', peca, 1, [faixa, CONJUNTOS_RELIQUIAS[conjunto]?.nome || conjunto].filter(Boolean).join(' · '));
  }
  return normalizarItensRecibo(itens);
}

export function detalheAtualItemDoBau({ tipo, nome, detalhe }) {
  const pocao = tipo === 'pocao' && Object.values(POCOES).find((p) => p.nome === nome);
  // O histórico guarda a quantidade e o recibo original; só a descrição em tela é atualizada.
  return pocao ? `${rotuloXpPocaoOnirico(pocao)} para Onírico` : detalhe;
}

function arteBau(aberto) {
  const i = `cm-bau-${++arteSeq}`;
  return `<svg class="cm-bau-arte ${aberto ? 'cm-bau-arte-aberto' : ''}" viewBox="0 0 160 126" aria-hidden="true" focusable="false">
    <defs><linearGradient id="${i}m" x2="0" y2="1" gradientUnits="objectBoundingBox"><stop stop-color="#fff0a4"/><stop offset=".46" stop-color="#cb8c3b"/><stop offset="1" stop-color="#703b1d"/></linearGradient>
    <linearGradient id="${i}w" x2="0" y2="1" gradientUnits="objectBoundingBox"><stop stop-color="#a14c28"/><stop offset="1" stop-color="#3b1819"/></linearGradient>
    <radialGradient id="${i}g"><stop stop-color="#fff6c4"/><stop offset="1" stop-color="#ffc657" stop-opacity="0"/></radialGradient></defs>
    <ellipse cx="80" cy="111" rx="62" ry="9" fill="#0009"/>
    <g class="cm-bau-luz"><ellipse cx="80" cy="51" rx="62" ry="49" fill="url(#${i}g)"/><path d="M36 26v16m-8-8h16m80-18v22m-11-11h22M81 8v18m-9-9h18m59 31v14m-7-7h14M15 50v12M9 56h12" stroke="#ffe28d" stroke-width="2.8" stroke-linecap="round"/></g>
    <g class="cm-bau-tampa"><path d="M22 66V54c0-21 14-30 32-30h53c18 0 31 13 31 30v12z" fill="url(#${i}w)" stroke="url(#${i}m)" stroke-width="6"/>
    <path d="M26 56h108M36 42c16-9 73-9 87 0" stroke="#d17e4860" fill="none" stroke-width="2"/>
    <path d="M39 29v36m82-36v36" stroke="url(#${i}m)" stroke-width="9"/></g>
    <path d="M21 64h118l-9 42H29z" fill="url(#${i}w)" stroke="url(#${i}m)" stroke-width="5"/>
    <path d="M39 67l4 38m78-38-4 38M23 71h114" stroke="url(#${i}m)" stroke-width="7"/>
    <path d="M69 68h22v18l-11 7-11-7z" fill="url(#${i}m)" stroke="#ffe094" stroke-width="1.4"/>
    <circle cx="80" cy="77" r="3.4" fill="#321823"/><path d="M80 79v5" stroke="#321823" stroke-width="3" stroke-linecap="round"/>
    <path d="M49 96h16m30 0h16" stroke="#d17e4877" stroke-width="1.5"/>
  </svg>`;
}

export function botaoBauMini({ marco, pronto, coletado, fase }) {
  const rotulo = fase ? 'Baú da fase · 3★' : `Baú do capítulo · ${marco}★`;
  const acao = coletado ? 'Ver resgate' : pronto ? 'Abrir' : 'Bloqueado';
  const atributo = fase ? `data-cm-bau-fase="${esc(fase)}"` : `data-cm-bau-cap="${esc(marco)}"`;
  return `<button type="button" class="cm-bau cm-bau-cartao ${coletado ? 'coletado' : pronto ? 'pronto' : 'bloqueado'}" ${atributo} aria-label="${esc(rotulo)}: ${acao}" ${pronto || coletado ? '' : 'disabled'}>
    ${arteBau(coletado)}<span><b>${fase ? 'Baú da fase · 3★' : `${marco}★`}</b><small>${acao}</small></span></button>`;
}

// Soma somente as linhas dos recibos gerados pelos resgates que tiveram sucesso.
export function somarItensDoBau(grupos) {
  const totais = new Map();
  for (const itens of grupos) for (const item of itens) {
    const chave = JSON.stringify([item.tipo, item.nome, item.detalhe]);
    const anterior = totais.get(chave);
    totais.set(chave, { ...item, qtd: (anterior?.qtd || 0) + item.qtd });
  }
  return [...totais.values()];
}

export function mostrarBauMini({ titulo, itens = [], novo, aoFechar, emLote = false, falhas = [], origem = 'bau' }) {
  let modal = document.getElementById('cm-bau-recibo');
  if (!modal) {
    modal = document.createElement('dialog');
    modal.id = 'cm-bau-recibo';
    modal.setAttribute('aria-labelledby', 'cm-bau-titulo');
    modal.setAttribute('aria-describedby', 'cm-bau-desc');
    modal.className = 'cm-bau-recibo';
    modal.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') { e.stopPropagation(); e.preventDefault(); modal.close(); }
    });
    document.body.append(modal);
  }
  if (modal.open) return;
  const marcos = origem === 'marcos';
  const arteMarcos = marcos ? artePremiosMarcos(itens) : '';
  modal.classList.toggle('novo', Boolean(novo));
  modal.innerHTML = `<div class="cm-bau-recibo-grid${marcos && !arteMarcos ? ' cm-sem-arte-marcos' : ''}">
    ${marcos ? arteMarcos : `<div class="cm-bau-palco">${arteBau(true)}</div>`}
    <div class="cm-bau-painel"><p class="cm-bau-chamada">${marcos ? 'MARCOS DE PROGRESSÃO' : emLote ? 'COLETA EM LOTE' : novo ? 'RESGATE CONCLUÍDO' : 'HISTÓRICO DO BAÚ'}</p>
    <h2 id="cm-bau-titulo">${esc(titulo)}</h2>
    <p id="cm-bau-desc">${itens.length ? 'Recompensas recebidas:' : emLote ? 'Nenhuma recompensa foi recebida.' : novo ? 'Nenhum item foi entregue por este baú.' : 'Resgatado anteriormente. Este baú não tem um recibo registrado.'}</p>
    ${itens.length ? `<ul class="cm-bau-itens">${itens.map((item) => { const { tipo, nome, qtd } = item; const detalhe = detalheAtualItemDoBau(item); return `<li><span class="cm-bau-item-icone" aria-hidden="true">${ICONE[tipo] || '✧'}</span><span><b>${esc(nome)}</b>${detalhe ? `<small>${esc(detalhe)}</small>` : ''}</span><strong aria-label="${pt.format(qtd)} unidades">×${pt.format(qtd)}</strong></li>`; }).join('')}</ul>` : ''}
    ${falhas.length ? `<details class="cm-bau-falhas" open><summary>${falhas.length} ${marcos ? 'avisos da coleta' : falhas.length === 1 ? 'baú ficou pendente' : 'baús ficaram pendentes'}</summary>
      <ul>${falhas.map(({ titulo, motivo }) => `<li>${esc(titulo)}: ${esc(motivo)}</li>`).join('')}</ul></details>` : ''}
    </div>
  </div><form method="dialog"><button type="submit" autofocus>Continuar</button></form>`;
  modal.addEventListener('close', () => aoFechar?.(), { once: true });
  modal.showModal();
  if (modal.scrollHeight > modal.clientHeight + 1) {
    // Em recibos altos, o autofocus do botão final pula os primeiros itens.
    const cabecalho = modal.querySelector('#cm-bau-titulo');
    if (cabecalho) {
      cabecalho.tabIndex = -1;
      cabecalho.focus({ preventScroll: true });
    }
    modal.scrollTop = 0;
  }
}

export const CSS_BAU_MINI = `
.cm-bau-resgates{display:flex;align-items:center;justify-content:center;gap:8px;padding:4px 10px;flex-shrink:0;background:#1d152bec;border-bottom:1px solid #b8864e60;font-size:11px;color:#ead7ba}
.cm-bau-resgates .cm-btn{min-height:34px}
.cm-bau-falhas{margin-top:8px;color:#ffe3a6;font-size:12px}
.cm-bau-falhas ul{padding-inline-start:17px;margin:.3em 0}

.cm-bau-cartao{min-height:43px;gap:6px;position:relative;text-align:left}
.cm-bau-cartao span{display:grid;gap:3px;line-height:1.05}
.cm-bau-cartao small{font-size:9px;color:#e6d3b2}
.cm-bau-cartao.coletado{cursor:pointer}
.cm-bau-cartao.bloqueado{opacity:.65;cursor:not-allowed}
.cm-bau-cartao .cm-bau-arte{display:block;width:36px;height:31px}
.cm-bau-luz{opacity:0}
.cm-bau-arte-aberto .cm-bau-luz{opacity:1}
.cm-bau-arte-aberto .cm-bau-tampa{transform:translateY(-17px) rotate(-10deg);transform-origin:50% 60%}
.cm-bau-recibo{border:1px solid #e5ac58;border-radius:15px;width:min(620px, calc(100vw - 30px));max-height:calc(100dvh - 24px);box-sizing:border-box;overflow:auto;padding:clamp(12px,3vw,23px);background:radial-gradient(ellipse at 19% 30%,#3d2a35 0,transparent 50%),#151122;color:#fff3e7;box-shadow:0 22px 80px #000b}
.cm-bau-recibo::backdrop{background:#080610bc}
.cm-bau-recibo-grid{display:grid;grid-template-columns:minmax(84px,1fr) minmax(0,1.7fr);gap:clamp(9px,3vw,24px);align-items:center}
.cm-bau-recibo-grid.cm-sem-arte-marcos{grid-template-columns:minmax(0,1fr)}
.cm-marcos-premios{display:flex;justify-content:center;align-content:center;flex-wrap:wrap;gap:7px}
.cm-marcos-premios img{width:clamp(30px,9vw,64px);height:auto;aspect-ratio:1;object-fit:contain;background:#302039;border:1px solid #dbad6445;border-radius:9px;box-sizing:border-box;padding:3px}
.cm-bau-palco .cm-bau-arte{display:block;width:100%;max-height:160px}
.cm-bau-chamada{letter-spacing:.16em;font-size:10px;font-weight:800;color:#ecc16e}
.cm-bau-recibo h2{font-size:clamp(17px,3.5vw,26px);line-height:1.12;margin:.15em 0 .32em}
.cm-bau-recibo p{margin:.2em 0 .65em}
#cm-bau-desc{font-size:13px}
.cm-bau-itens{list-style:none;margin:0;padding:0;display:grid;gap:5px}
.cm-bau-itens li{display:grid;grid-template-columns:25px minmax(0,1fr) auto;align-items:center;gap:7px;padding:5px 7px;border:1px solid #dbad6445;border-radius:8px;background:#302039}
.cm-bau-itens b,.cm-bau-itens strong{font-size:13px;line-height:1.1}
.cm-bau-itens strong,.cm-bau-item-icone{color:#ffe4a1}
.cm-bau-itens small{display:block;font-size:11px;color:#ead7ba;margin-top:2px}
.cm-bau-recibo form{display:flex;justify-content:flex-end;margin-top:11px}
.cm-bau-recibo form button{min-height:40px;padding:6px 19px;border-radius:8px;border:1px solid #e6b767;color:#21142a;background:#f5cc81;font-weight:800;cursor:pointer}
.cm-bau-recibo :focus-visible,.cm-bau-cartao:focus-visible{outline:2px solid #fff2ae;outline-offset:2px}
@media(max-width:680px){#modal-campanha-mini .cm-mapa-wrap{grid-auto-rows:max-content;align-content:start}}
@media(max-width:420px){.cm-bau-recibo-grid{grid-template-columns:1fr}.cm-bau-palco .cm-bau-arte{max-height:86px}.cm-bau-recibo form button{width:100%}}
@media(prefers-reduced-motion:no-preference){
.cm-bau-recibo.novo .cm-bau-tampa{animation:cm-bau-abre .56s cubic-bezier(.3,.7,.2,1) both}
.cm-bau-recibo.novo .cm-bau-luz{animation:cm-bau-brilha .64s .09s both}
.cm-bau-recibo.novo .cm-bau-itens{animation:cm-bau-revela .3s .28s both}
}
@keyframes cm-bau-abre{0%,20%{transform:none}75%{transform:translateY(-22px) rotate(-14deg)}100%{transform:translateY(-17px) rotate(-10deg)}}
@keyframes cm-bau-brilha{0%{opacity:0}58%{opacity:1;transform:translateY(-4px)}100%{opacity:1;transform:none}}
@keyframes cm-bau-revela{from{opacity:.2;transform:translateY(7px)}to{opacity:1;transform:none}}
`;
