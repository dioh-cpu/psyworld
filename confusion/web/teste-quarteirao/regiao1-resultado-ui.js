import { POCOES } from './regiao1-progressao.js';
import { CAMPANHA_PRINCIPAL_ATIVA } from './regiao1-acesso-campanha.js';
import { garantirEstiloOvos, renderIconeOvo, visualOvo } from './regiao1-ovo-ui.js';
import { CSS_RESULTADO_XP, renderXpDaBatalha } from './regiao1-resultado-xp.js';
// Tela de resultado de batalha compartilhada (Campanha Mini, Torres, Calabouços e Regiões)
// Mostra XP por Onírico da formação, itens e relíquias com moldura de raridade e botão Repetir quando permitido.
import { membrosFormacao, invocacoesGratisDe, expDe } from './regiao1-exp-regras.js';
import { PARTES_RELIQUIA, fontesDeReliquia, ONDE_CONSEGUIR_RELIQUIAS } from './regiao1-reliquias-regras.js';
import { ONDE_CONSEGUIR_ESSENCIAS, ONDE_CONSEGUIR_FRAGMENTOS } from './regiao1-regras-sonho.js';
import { NOME_ELEMENTO } from '../core.js';
import { ARTE_DA_ESPECIE, ELEMENTO_DA_ESPECIE, ESPECIES } from '../species.js';
import { elementoDaRoupaInicial } from './regiao1-iniciais-visuais.js';
import { apresentacoesElementos } from './regiao1-icone-elemento.js';
import { setaTutorial } from './regiao1-tutoriais-modos.js';
import { prepararArteBanner } from './regiao1-banner-enquadramento.js';
import { CSS_VITORIA_MINI, renderBauVitoriaMini, renderInimigosBatalha, renderParticipantesMini } from './regiao1-vitoria-mini-ui.js';

// Modos que usam o layout global de vitória (o da Campanha Mini), cada um com
// o próprio rótulo no cabeçalho. Os demais seguem no cartão compacto.
export const LAYOUT_RESULTADO_GLOBAL = Object.freeze({
  'campanha-mini': 'Campanha Mini',
  calabouco: 'Calabouço de Relíquias',
  'missao-secundaria': 'Missão secundária',
});

const esc = (t) => String(t ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

// Preferência da próxima fase: a arena ainda funciona quando o navegador
// bloqueia armazenamento local. Nesse caso, a escolha vale nesta aba.
const CHAVE_AUTO_PROXIMA = 'cw_auto_prox';
let autoProximaSessao = null;
function lerAutoProxima() {
  if (autoProximaSessao !== null) return autoProximaSessao;
  try { return localStorage.getItem(CHAVE_AUTO_PROXIMA) === '1'; } catch { return false; }
}
function guardarAutoProxima(ativa) {
  try {
    localStorage.setItem(CHAVE_AUTO_PROXIMA, ativa ? '1' : '0');
    autoProximaSessao = null;
  } catch { autoProximaSessao = ativa; }
}

const COR_RAR = {
  comum: '#cbd5e1',
  incomum: '#4ade80',
  rara: '#38bdf8',
  epica: '#c084fc',
  lendaria: '#fde047',
  mitica: '#f472d0',
};

const CSS_RES = `
#res-batalha-overlay{position:fixed;inset:0;background:linear-gradient(180deg,rgba(2,6,23,.72),rgba(2,6,23,.88)),url('../../../assets/confusion/interface/feedback-rodada/fundo-proxima-fase.png') center / cover no-repeat;z-index:80;display:flex;align-items:center;justify-content:center;padding:calc(10px + env(safe-area-inset-top,0px)) calc(10px + env(safe-area-inset-right,0px)) calc(10px + env(safe-area-inset-bottom,0px)) calc(10px + env(safe-area-inset-left,0px))}
.rb-card{width:min(540px,96vw);max-height:92dvh;overflow-y:auto;-webkit-overflow-scrolling:touch;background:linear-gradient(180deg,rgba(26,18,48,.88),rgba(12,8,24,.94)),url('../../../assets/confusion/interface/feedback-rodada/glamour/painel-resultados.png') center / 100% 100% no-repeat;border:2px solid #fde68a;border-radius:16px;padding:14px 16px;color:#fff3e7;display:flex;flex-direction:column;gap:10px;box-shadow:0 18px 44px rgba(0,0,0,.68);text-align:center}
.rb-card [data-rb-scroll]:focus-visible{outline:2px solid #fff2b1;outline-offset:-2px}
.rb-card.derrota{border-color:#f87171}
.rb-mini-recorde{text-align:center;color:#d6dbe4;font-size:11.5px;margin-top:4px}
.rb-estrelas{display:flex;justify-content:center;gap:10px;font-size:32px;line-height:1}
.rb-est{opacity:.22;transform:scale(.65);filter:grayscale(1)}
.rb-est.on{animation:rbEst .42s ease-out forwards}
.rb-est.d1{animation-delay:.1s}.rb-est.d2{animation-delay:.35s}.rb-est.d3{animation-delay:.6s}
@keyframes rbEst{0%{opacity:.2;transform:scale(.5) rotate(-18deg);filter:grayscale(1)}65%{opacity:1;transform:scale(1.22) rotate(6deg);filter:none}100%{opacity:1;transform:scale(1) rotate(0);filter:none}}
.rb-sec{background:#091529;border:1px solid #1e3a5f;border-radius:10px;padding:8px 10px;text-align:left}
.rb-sec-tit{font-size:11px;font-weight:800;color:#93c5fd;margin-bottom:6px;text-transform:uppercase;letter-spacing:.4px}
.rb-xp-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(105px,1fr));gap:6px}
.rb-xp-card{background:#0f203b;border:1px solid #26466d;border-radius:8px;padding:5px 7px;font-size:11px;display:flex;flex-direction:column;gap:2px}
.rb-xp-card b{color:#f8fafc;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.rb-xp-val{color:#86efac;font-weight:800}
.rb-top-rewards{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;margin:2px auto 0;width:min(350px,100%)}
.rb-top-reward{display:flex;align-items:center;justify-content:center;gap:8px;min-height:48px;padding:6px 10px;border:1px solid rgba(253,230,138,.5);border-radius:10px;background:linear-gradient(135deg,rgba(60,38,24,.92),rgba(18,26,50,.94));box-shadow:inset 0 1px rgba(255,255,255,.08),0 4px 12px rgba(0,0,0,.22);text-align:left}
.rb-top-reward img,.rb-xp-icon{width:30px;height:30px;flex:0 0 auto;object-fit:contain;filter:drop-shadow(0 2px 4px rgba(0,0,0,.55))}
.rb-xp-icon{color:#8ee8fb}
.rb-top-reward span{display:flex;flex-direction:column;gap:1px;min-width:0}
.rb-top-reward small{font-size:9px;text-transform:uppercase;letter-spacing:.4px;color:#cbd5e1}
.rb-top-reward b{font-size:15px;color:#fef3c7;white-space:nowrap}
.rb-premios{display:grid;grid-template-columns:repeat(auto-fill,minmax(68px,1fr));gap:7px;justify-items:stretch}
.rb-loot-card{min-height:68px;min-width:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;padding:5px;border:1px solid rgba(148,163,184,.42);border-radius:10px;background:linear-gradient(155deg,rgba(34,49,77,.96),rgba(12,20,39,.98));box-shadow:inset 0 1px rgba(255,255,255,.07),0 4px 9px rgba(0,0,0,.2)}
.rb-loot-card img{width:38px;height:38px;object-fit:contain;filter:drop-shadow(0 2px 3px rgba(0,0,0,.45))}
.rb-loot-emoji{height:38px;display:flex;align-items:center;justify-content:center;font-size:26px}
.rb-loot-card b{font-size:11px;color:#fef3c7;line-height:1.1}
.rb-loot-card small{max-width:100%;font-size:8.5px;color:#d6dbe4;line-height:1.1;white-space:normal;overflow-wrap:anywhere;text-align:center}
.rb-chip{display:inline-flex;align-items:center;gap:4px;padding:4px 8px;border-radius:8px;background:#132645;border:1px solid #335c8a;font-size:11.5px;font-weight:700;color:#f8fafc}
.rb-rel-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(92px,1fr));gap:7px;margin-top:7px}
.rb-rel{aspect-ratio:1;border-radius:10px;padding:6px;background:linear-gradient(155deg,#172944,#0d1c36);border:2px solid var(--cor-rar,#94a3b8);box-shadow:0 0 10px color-mix(in srgb,var(--cor-rar,#94a3b8) 28%,transparent);font-size:10px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;overflow:hidden;text-align:center}
.rb-rel img{width:42px;height:42px;object-fit:contain;filter:drop-shadow(0 2px 4px rgba(0,0,0,.45))}
.rb-rel-rar{font-size:10px;font-weight:800;text-transform:uppercase;color:var(--cor-rar,#94a3b8)}
.rb-destaque{background:linear-gradient(135deg,rgba(180,83,9,.55),rgba(146,64,14,.35));border:1px solid #fde047;border-radius:10px;padding:7px 10px;color:#fef08a;font-size:12px;font-weight:700}
.rb-bts{display:flex;gap:8px;justify-content:center;flex-wrap:wrap;margin-top:2px}
.rb-btn{background:#122544;border:1px solid #38bdf8;color:#e0f2fe;border-radius:8px;padding:7px 13px;font-size:12px;font-weight:700;cursor:pointer}
.rb-btn.pri{background:linear-gradient(135deg,#0284c7,#2563eb);border-color:#7dd3fc;color:#fff}
/* Arte e tratamento próprios da Mini; não troca a identidade dos demais modos. */
#res-batalha-overlay[data-rb-origem="campanha-mini"]{background:linear-gradient(180deg,rgba(6,15,32,.12),rgba(4,14,28,.46)),url('../../../assets/confusion/interface/feedback-rodada/vale-ecos-da-mare.webp') center / cover no-repeat #101f35}
[data-rb-origem="campanha-mini"] .rb-card{border:0;border-radius:14px;background:linear-gradient(170deg,rgba(9,30,48,.93),rgba(7,18,33,.94));box-shadow:0 14px 40px rgba(2,9,20,.36)}
[data-rb-origem="campanha-mini"] :is(.rb-sec,.rb-xp-card,.rb-top-reward,.rb-loot-card){border:0;box-shadow:none;background:rgba(106,154,193,.115)}
[data-rb-origem="campanha-mini"] .rb-rodape{background:transparent}
/* Os wrappers não alteram a hierarquia visual do flex em desktop. */
.rb-corpo,.rb-rodape{display:contents}
@media (max-height:510px){
  .rb-card{padding:10px 12px;gap:6px;overflow:hidden;min-height:0}
  .rb-corpo{display:flex;flex:1 1 auto;min-height:0;flex-direction:column;gap:6px;overflow-y:auto;overscroll-behavior:contain;scrollbar-gutter:stable}
  .rb-corpo>*{flex-shrink:0}
  .rb-rodape{display:flex;flex:0 0 auto;flex-direction:column;gap:4px;padding-top:4px;border-top:1px solid #61738f;background:#160f25}
  .rb-rodape .rb-bts{margin-top:0}
  .rb-card .rb-btn{min-height:44px;padding:5px 10px;font-size:12px}
  .rb-estrelas{font-size:24px}
  .rb-sec{padding:6px 8px}
}
`;

function garantirCss() {
  if (document.getElementById('rb-style')) return;
  const s = document.createElement('style');
  s.id = 'rb-style';
  s.textContent = CSS_RES + CSS_VITORIA_MINI + CSS_RESULTADO_XP;
  document.head.appendChild(s);
}

export function fecharResultadoBatalha() {
  document.getElementById('res-batalha-overlay')?.remove();
}

export function mostrarResultadoBatalha(op = {}) {
  prepararArteBanner(); // retratos 16:9 cortam só o transparente, senão o bicho vira um ponto no ícone
  garantirCss();
  fecharResultadoBatalha();

  const venceu = op.venceu !== false;
  const saiuSemDerrota = !venceu && op.motivo === 'fuga';
  const rotuloModoGlobal = LAYOUT_RESULTADO_GLOBAL[op.origem];
  const vitoriaMini = venceu && Boolean(rotuloModoGlobal);
  const premios = op.premios || {};
  const xpVal = Number(op.xpPorOnirico ?? premios.xpFormacao ?? 0) || 0;
  const xpDomador = Math.max(0, Number(premios.xpDomador) || 0);
  const ouroVal = Math.max(0, Number(premios.ouro) || 0);
  const asset = (p) => `../../../assets/confusion/interface/${p}`;
  const resumoTopoHtml = xpVal > 0 || xpDomador > 0 || ouroVal > 0
    ? `<div class="rb-top-rewards" aria-label="Recompensas principais">
        ${xpVal > 0 ? `<div class="rb-top-reward"><svg class="rb-xp-icon" viewBox="0 0 28 28" aria-hidden="true" focusable="false"><path fill="currentColor" d="M13 1.5l2.3 8.2 8.2 2.3-8.2 2.3-2.3 8.2-2.3-8.2-8.2-2.3 8.2-2.3zM22 15.5l1.3 4.2 4.2 1.3-4.2 1.3-1.3 4.2-1.3-4.2-4.2-1.3 4.2-1.3z"/></svg><span><small>XP por Onírico</small><b>+${xpVal} XP</b></span></div>` : ''}
        ${xpDomador > 0 ? `<div class="rb-top-reward"><span><small>XP do Domador</small><b>+${xpDomador} XP</b></span></div>` : ''}
        ${ouroVal > 0 ? `<div class="rb-top-reward"><img src="${asset('kit-v2/recursos/ouro.png')}" alt=""><span><small>Ouro</small><b>+${ouroVal}</b></span></div>` : ''}
      </div>`
    : '';
  const lootCards = [];
  const addLoot = (nome, qtd, caminho, emoji = '🎁') => {
    const n = Number(qtd) || 0;
    if (n <= 0) return;
    const icon = caminho ? `<img src="${asset(caminho)}" alt="" onerror="this.remove()">` : `<span class="rb-loot-emoji" aria-hidden="true">${emoji}</span>`;
    lootCards.push(`<div class="rb-loot-card" title="${esc(nome)} ×${n}">${icon}<b>×${n}</b><small>${esc(nome)}</small></div>`);
  };
  const qtdDoLoot = (item) => item && typeof item === 'object' ? (item.qtd ?? item.quantidade ?? 1) : item;
  if (premios.xpPasse) addLoot('XP do Passe', premios.xpPasse, 'descanso-v1/icones/passe.png');
  if (premios.diamantes) addLoot('Diamantes', premios.diamantes, 'kit-v2/recursos/diamante.png');
  if (premios.moedas && op.origem !== 'calabouco') addLoot('Moedas', premios.moedas, 'kit-v2/recursos/ouro.png');
  const moedasCalabouco = premios.moedasCalabouco ?? (op.origem === 'calabouco' ? premios.moedas : 0);
  if (moedasCalabouco) addLoot('Moedas de Calabouço', moedasCalabouco, null, '🪙');
  if (premios.ticketsPermanentes) addLoot('Tickets Permanentes', premios.ticketsPermanentes, 'kit-v2/recursos/ticket.png');
  if (premios.ticketsSemanais) addLoot('Tickets Semanais', premios.ticketsSemanais, 'kit-v2/recursos/ticket.png');
  if (premios.ticketsEvento) addLoot('Tickets de evento', premios.ticketsEvento, 'eventos/halloween/itens/ticket.webp');
  // N46: materiais da patrulha (fibra/cristal) creditados no Idle Endless.
  if (premios.materiais && typeof premios.materiais === 'object') {
    const nomesMateriais = { fibra: 'Fibra', cristal: 'Cristal' };
    for (const [k, v] of Object.entries(premios.materiais)) {
      addLoot(nomesMateriais[k] || k, v, `expansao1/itens/${k}.webp`);
    }
  }
  const acrescentarOvo = (ovo, qtd) => {
    if (qtd <= 0) return;
    const v = visualOvo(ovo);
    const nome = `Ovo${v.shiny ? ' Shiny' : ''}${ovo.especie ? ` de ${ovo.especie}` : ''}`;
    garantirEstiloOvos();
    lootCards.push(`<div class="rb-loot-card" title="${esc(nome)} · ${esc(v.nomeElemento)} ×${qtd}">${renderIconeOvo(ovo, { tamanho: 38 })}<b>×${qtd}</b><small>${esc(nome)}</small></div>`);
  };
  const ovosBrilhantes = Array.isArray(premios.ovosBrilhantes) ? premios.ovosBrilhantes : [];
  const shiniesPorEspecie = premios.ovosBrilhantesPorEspecie;
  if (shiniesPorEspecie) {
    for (const [especie, qtd] of Object.entries(shiniesPorEspecie)) acrescentarOvo({ especie, shiny: true }, qtd);
  } else {
    for (const especie of new Set(ovosBrilhantes)) {
      acrescentarOvo({ especie, shiny: true }, ovosBrilhantes.filter(e => e === especie).length);
    }
  }
  if (premios.ovoLuzTrevas) acrescentarOvo({ especie: premios.ovoLuzTrevas }, 1);
  if (premios.ovosComunsPorEspecie) {
    for (const [especie, qtd] of Object.entries(premios.ovosComunsPorEspecie)) acrescentarOvo({ especie }, qtd);
  } else {
    // O total já inclui os ovos brilhantes e o prêmio especial, exibidos acima.
    const ovosComuns = (Number(premios.ovos) || 0) - ovosBrilhantes.length - Number(Boolean(premios.ovoLuzTrevas));
    acrescentarOvo({ especie: premios.ovoComum }, ovosComuns);
  }
  if (premios.doces) addLoot('Doces de evento', premios.doces, 'eventos/halloween/itens/doce.webp');
  if (premios.fragmentos) addLoot(`Fragmento ${premios.linhagemSorteada || 'Único'}`, premios.fragmentos, 'feedback-rodada/icones-loot/fragmento-base.png');
  if (premios.fragmentosUniversais) addLoot('Fragmento Universal de Arma', premios.fragmentosUniversais, 'feedback-rodada/icones-loot/fragmento-base.png');
  if (premios.fragmentosMiticos) {
    const tier = Number(premios.tier);
    const rotulo = Number.isInteger(tier) && tier >= 1 && tier <= 6 ? `Fragmento Mítico T${tier}` : 'Fragmento Mítico';
    addLoot(rotulo, premios.fragmentosMiticos, 'feedback-rodada/icones-loot/fragmento-base.png');
  }
  if (premios.fragmentoArma) addLoot('Fragmento de Arma Única', qtdDoLoot(premios.fragmentoArma), 'feedback-rodada/icones-loot/arma-unica-base.png');
  if (premios.escolhaFragmento) addLoot('Escolha de fragmento', premios.escolhaFragmento, 'feedback-rodada/icones-loot/fragmento-base.png');
  const qtdFragmentoSonho = Number(qtdDoLoot(premios.fragmentoSonho)) || 0;
  const fragmentosSonho = Object.entries(premios.fragmentosSonho || {}).filter(([, qtd]) => Number(qtd) > 0);
  if (qtdFragmentoSonho > 0) addLoot('Fragmento de sonho', qtdFragmentoSonho, 'kit-v2/recursos/fragmento-de-sonho.png');
  for (const [elemento, qtd] of fragmentosSonho) addLoot(`Fragmento ${NOME_ELEMENTO[elemento] || elemento}`, qtd, 'kit-v2/recursos/fragmento-de-sonho.png');
  if (premios.poUnico) addLoot('Pó Único', premios.poUnico, 'kit-v2/recursos/po-unico.png');
  // (N177) Recompensa própria da Torre Única (Brasa da Ascensão / Núcleo do
  // Abismo / Prisma do Eclipse): só exibição na tela de resultado — sem
  // inventário, consumo ou forja para o item.
  if (premios.recompensaTorre) addLoot(premios.recompensaTorre.nome, qtdDoLoot(premios.recompensaTorre), null, '⚔️');
  const iconeEssencia = (tamanho) => {
    const t = String(tamanho || '').toLowerCase();
    return t.includes('maior') || t === 'g' ? 'essencia-maior.png' : t.includes('media') || t.includes('média') || t === 'm' ? 'essencia-media.png' : 'essencia-menor.png';
  };
  const parEssencia = premios.essencia?.par || premios.essencias?.par || premios.parEssencia;
  const nomeEssencia = (par, tamanho) => {
    const nome = ONDE_CONSEGUIR_ESSENCIAS[par]?.nome || 'Essência';
    const rotulo = { menor: 'Menor', media: 'Média', maior: 'Maior' }[tamanho];
    return rotulo ? `${nome} · ${rotulo}` : nome;
  };
  if (premios.essencia) {
    const { par, tamanho, qtd } = premios.essencia;
    addLoot(nomeEssencia(par || parEssencia, tamanho), qtd, `kit-v2/recursos/${iconeEssencia(tamanho)}`);
  }
  for (const tamanho of ['menor', 'media', 'maior']) {
    addLoot(nomeEssencia(premios.essencias?.par || parEssencia, tamanho), premios.essencias?.[tamanho], `kit-v2/recursos/${iconeEssencia(tamanho)}`);
  }
  if (premios.pocoes) {
    for (const [id, q] of Object.entries(premios.pocoes)) {
      const pocaoPequenaMini = id === 'pocao_xp_p' && ['campanha-mini', 'endless-mini'].includes(op.origem);
      if (q > 0) addLoot(POCOES[id]?.nome || id.replace('pocao_xp_', 'Poção XP '), q,
        pocaoPequenaMini ? 'mochila-v2/pocao-pequena.webp' : `eventos/halloween/itens/${id}.webp`);
    }
  }
  const extrasHtml = Array.isArray(premios.extras) ? premios.extras.filter(Boolean).map((txt) => `<span class="rb-chip">${esc(txt)}</span>`).join('') : '';
  const lootHtml = lootCards.length || extrasHtml ? `${lootCards.join('')}${extrasHtml}` : '<span style="grid-column:1 / -1;font-size:11.5px;color:#d6dbe4">Sem recompensas extras.</span>';

  const reliquias = Array.isArray(premios.reliquiasAgrupadas) ? premios.reliquiasAgrupadas
    : Array.isArray(premios.reliquias) ? premios.reliquias : [];
  const relHtml = reliquias.length
    ? `<div class="rb-rel-grid">${reliquias.map((r) => {
        const cor = COR_RAR[r.raridade] || '#cbd5e1';
        const parte = PARTES_RELIQUIA[r.parte]?.nome || r.parte || 'Relíquia';
        const elNome = NOME_ELEMENTO[r.elemento] || r.elemento || '';
        const fontesR = fontesDeReliquia(r.conjunto || r.parte || 'coroa');
        const ondeR = fontesR.length ? fontesR[0].local : 'Calabouços e Campanha Mini';
        const slug = (valor) => String(valor || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
        const parteSlug = slug(r.parte);
        const tipo = ['coroa', 'amuleto', 'anel', 'talisma'].includes(parteSlug) ? parteSlug : 'coroa';
        const raridadeSlug = Object.hasOwn(COR_RAR, r.raridade) ? r.raridade : 'comum';
        return `<div class="rb-rel" style="--cor-rar:${cor}" title="${esc(fontesR.map((f) => `${f.modo}: ${f.local}`).join(' · '))}">
          <img src="${asset(`feedback-rodada/icones-loot/thumbs/raridades/${tipo}-${raridadeSlug}.webp`)}" width="42" height="42" decoding="async" fetchpriority="low" alt="" onerror="if(this.dataset.rbThumbFallback){this.remove();return;}this.dataset.rbThumbFallback='1';this.src='${asset(`feedback-rodada/icones-loot/thumbs/${tipo}-base.webp`)}'">
          <div class="rb-rel-rar">${esc(r.raridade || 'comum')} · ${esc(elNome)}</div>
          <div><b>${esc(parte)}${r.qtd > 1 ? ` ×${Math.floor(Number(r.qtd))}` : ''}</b></div>
          <div style="color:#d6dbe4;font-size:9px;line-height:1.2">${esc(r.conjunto || ondeR)}</div>
        </div>`;
      }).join('')}</div>`
    : '';

  const dicasFontes = [];
  if (premios.essencia || premios.essencias?.menor || premios.essencias?.media || premios.essencias?.maior) {
    const fEss = parEssencia && ONDE_CONSEGUIR_ESSENCIAS[parEssencia]?.fontes?.[0];
    dicasFontes.push(`💠 Essências: ${fEss ? `${fEss.modo} (${fEss.local})` : 'Torres Elementais (1–50) e Campanha Mini'}`);
  }
  if (qtdFragmentoSonho > 0 || fragmentosSonho.length) {
    const elFrag = String(premios.fragmentoSonho?.elemento || '').toLowerCase();
    const fFrag = elFrag && ONDE_CONSEGUIR_FRAGMENTOS[elFrag]?.fontes?.[0];
    dicasFontes.push(`✨ Fragmentos: ${fFrag ? `${fFrag.modo} (${fFrag.local})` : 'Combate, Idle, Campanha Mini e Torres Elementais'}`);
  }
  if (premios.fragmentoArma || premios.poUnico) {
    const fArma = ONDE_CONSEGUIR_RELIQUIAS?.armaUnica?.fontes?.[0];
    dicasFontes.push(`⚔️ Arma Única: ${fArma ? `${fArma.modo} (${fArma.local})` : 'Torres Únicas (Ascensão, Abismo, Eclipse)'}`);
  }
  const fontesResumoHtml = dicasFontes.length
    ? `<div style="margin-top:6px;padding-top:5px;border-top:1px solid rgba(255,255,255,.12);font-size:10.5px;color:#d6dbe4;line-height:1.4"><b style="color:#7dd3fc">🗺️ Onde conseguir mais:</b> ${dicasFontes.map((x) => esc(x)).join(' · ')}</div>`
    : '';

  const formacao = op.save?.idle ? membrosFormacao(op.save.idle) : [];
  const xpHtml = renderXpDaBatalha(op.xpParticipantes);

  // Gráfico de dano e destaques (mais dano, mais cura, mais escudo)
  const stats = op.estatisticas || op.resumo?.estatisticas || [];
  const temStatsReais = Array.isArray(stats) && stats.length > 0;
  // Batalha rápida não simula golpes: sem estatísticas reais não há o que
  // desenhar — a nota abaixo substitui o gráfico zerado do fallback.
  const listaStats = vitoriaMini ? [] : temStatsReais ? stats
    : op.rapida ? [] : formacao.map(({ m }) => ({ nome: m.especie, elemento: elementoDaRoupaInicial(m) || m.elemento || ELEMENTO_DA_ESPECIE[m.especie],
      elementoSecundario: ESPECIES[m.especie]?.elementoSecundario, dano: m.danoCausado || 0, cura: m.curaFeita || 0, escudo: m.escudoDado || 0 }));
  const maxDano = Math.max(1, ...listaStats.map((s) => Number(s.dano) || 0));
  const topDano = [...listaStats].sort((a, b) => (b.dano || 0) - (a.dano || 0))[0];
  const temDestaqueDano = topDano && (op.origem !== 'idle-hunt' || Number(topDano.dano || 0) !== 0);
  const topCura = [...listaStats].sort((a, b) => (b.cura || 0) - (a.cura || 0))[0];
  const topEscudo = [...listaStats].sort((a, b) => (b.escudo || 0) - (a.escudo || 0))[0];
  const statsHtml = listaStats.length
    ? `<div class="rb-sec">
        <div class="rb-sec-tit">📊 Desempenho da Batalha</div>
        <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:6px;font-size:11px">
          ${temDestaqueDano ? `<span class="rb-chip">⚔️ Mais dano: ${esc(topDano.nome)} (${topDano.dano || 0})</span>` : ''}
          ${topCura && topCura.cura > 0 ? `<span class="rb-chip">💚 Mais cura: ${esc(topCura.nome)} (${topCura.cura})</span>` : ''}
          ${topEscudo && topEscudo.escudo > 0 ? `<span class="rb-chip">🛡️ Mais escudo: ${esc(topEscudo.nome)} (${topEscudo.escudo})</span>` : ''}
        </div>
        <div style="display:flex;flex-direction:column;gap:4px">${listaStats.map((s) => {
          const pct = Math.min(100, Math.round(((Number(s.dano) || 0) / maxDano) * 100));
          const tipos = apresentacoesElementos(s.elemento, s.elementoSecundario);
          const dupla = tipos.length > 1 ? `<small style="display:block;color:#d6deed;white-space:normal;overflow-wrap:anywhere">${esc(tipos.map(t => t.nome).join(' / '))}</small>` : '';
          return `<div style="display:flex;align-items:center;gap:6px;font-size:11px">
            <span style="width:92px;text-align:left;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(s.nome)}${dupla}</span>
            <div style="flex:1;height:7px;background:#0a1528;border-radius:999px;overflow:hidden"><div style="width:${pct}%;height:100%;background:linear-gradient(90deg,#f59e0b,#fde047)"></div></div>
            <span style="width:44px;text-align:right;color:#fde68a">${s.dano || 0}</span>
          </div>`;
        }).join('')}</div>
      </div>`
    : (!vitoriaMini && op.rapida
      ? `<div class="rb-sec"><div class="rb-sec-tit">📊 Desempenho da Batalha</div><p class="rb-mini-aviso" data-rb-sem-stats>A Batalha Rápida não simula golpes nem curas.</p></div>`
      : '');

  const statsInimigos = op.rapida ? [] : (op.estatisticasInimigos || op.resumo?.estatisticasInimigos || []);
  const arteInimigo = (s) => {
    const arte = s.arte || ARTE_DA_ESPECIE[s.nome] || (s.nome ? `assets/monsters/${String(s.nome).toLowerCase()}/sprite-front.png` : '');
    return arte ? `../../../${arte}` : '';
  };
  const inimigosHtml = renderInimigosBatalha({ estatisticas: statsInimigos, esc, arteDe: arteInimigo });

  const mostraRecorde = op.origem === 'campanha-mini' && typeof op.estrelasMaximasFase === 'number'
    && op.estrelasMaximasFase > op.estrelas;
  const estrelasExibidas = mostraRecorde ? op.estrelasMaximasFase : op.estrelas;
  const estrelasHtml = typeof estrelasExibidas === 'number'
    ? `<div>
      <div class="rb-estrelas" role="img" aria-label="${mostraRecorde ? 'Melhor resultado da fase: ' : ''}${estrelasExibidas} de 3 estrelas">
        ${[1, 2, 3].map((i) => `<span class="rb-est ${estrelasExibidas >= i ? `on d${i}` : ''}">★</span>`).join('')}
      </div>
      ${mostraRecorde ? `<div class="rb-mini-recorde">Melhor da fase · Nesta tentativa: ${op.estrelas} de 3</div>` : ''}
    </div>`
    : '';

  const condsHtml = op.detalhesEstrelas && !op.rapida
    ? `<div class="rb-sec" style="font-size:11.5px">
        <div style="color:${op.detalhesEstrelas.estrela1 ? '#fde047' : '#d6dbe4'}">${op.detalhesEstrelas.estrela1 ? '✓' : '✗'} Vencer a batalha</div>
        <div style="color:${op.detalhesEstrelas.estrela2 ? '#fde047' : '#d6dbe4'}">${op.detalhesEstrelas.estrela2 ? '✓' : '✗'} Todos os aliados vivos</div>
        <div style="color:${op.detalhesEstrelas.estrela3 ? '#fde047' : '#d6dbe4'}">${op.detalhesEstrelas.estrela3 ? '✓' : '✗'} ${esc(op.condicaoEstrela3Texto || '')}</div>
      </div>`
    : '';

  const irAoDomadorMini = !venceu && op.origem === 'campanha-mini' && op.dicaPrimeiraDerrota && typeof op.onDomadorMini === 'function';
  const tempoEsgotado = !venceu && (op.tempoEsgotado || op.motivo === 'limite_rodadas' || window.__cwFimMotivo === 'limite_rodadas');
  window.__cwFimMotivo = null;
  let gratis = 0, tickets = 0;
  if (!venceu && op.save) {
    try {
      gratis = Number(invocacoesGratisDe(op.save).saldo) || 0;
      tickets = Number(expDe(op.save).tickets) || 0;
    } catch { gratis = 0; tickets = 0; }
  }
  const dicasHtml = venceu || saiuSemDerrota ? '' : `<div class="rb-sec rb-dicas" style="background:#160c24;border:1px solid #fde68a;border-radius:10px;padding:8px;color:#fff3e7;font-size:12px;line-height:1.4">
      <div class="rb-sec-tit" style="color:#fde68a">💡 Como ficar mais forte</div>
      ${op.origem === 'campanha-mini' && op.dicaPrimeiraDerrota ? `<p data-rb-primeira-derrota style="margin:4px 0 8px">${esc(op.dicaPrimeiraDerrota)}</p>` : ''}
      ${tempoEsgotado ? '<div data-rb-tempo="1" style="color:#fff3e7"><b>⏱️ Tempo esgotado</b> — o limite de rodadas acabou antes de vencer. Traga mais dano ou um time mais forte.</div>' : ''}
      ${op.dicaPrimeiraDerrota ? '' : `<div style="margin-top:4px">🎫 Invocações grátis: ${gratis} · Tickets Permanentes: ${tickets} <button class="rb-btn" data-rb-ir="oniricos">${gratis > 0 || tickets > 0 ? 'Invocar' : 'Ver Invocação'}</button></div>
      ${CAMPANHA_PRINCIPAL_ATIVA
        ? '<div style="margin-top:4px">⚔️ Ligue o Auto ou deixe no AFK para subir de nível <button class="rb-btn" data-rb-ir="afk">Auto / AFK</button></div>'
        : '<div style="margin-top:4px">⚔️ Treine mesmo fora do jogo <button class="rb-btn" data-rb-ir="afk">Caçadas AFK</button></div>'}
      <div style="margin-top:4px">💎 Evolua ou equipe relíquias <button class="rb-btn" data-rb-ir="equipe">Equipe</button> <button class="rb-btn" data-rb-ir="reliquias">Relíquias</button></div>`}
    </div>`;
  const podeAutoProxima = venceu && Boolean(op.podeProxima);
  const autoAtivo = podeAutoProxima && !op.suspenderAutoProxima && lerAutoProxima();
  const el = document.createElement('div');
  el.id = 'res-batalha-overlay';
  if (rotuloModoGlobal) el.dataset.rbOrigem = op.origem;
  if (vitoriaMini) el.dataset.rbVitoriaMini = '';
  const recompensasHtml = `<div class="rb-sec">
      <div class="rb-sec-tit">🎁 Recompensas &amp; Relíquias</div>
      <div class="rb-premios">${lootHtml}</div>
      ${relHtml}
      ${fontesResumoHtml}
    </div>`;
  const corpoMini = vitoriaMini ? `<header class="rb-mini-cabecalho">
      <div><small>${esc(op.rotuloModo || rotuloModoGlobal)}</small><h3 id="rb-vitoria-titulo">${op.rapida ? 'Batalha rápida concluída' : 'Vitória!'}</h3>
        ${op.subtitulo ? `<p>${esc(op.subtitulo)}</p>` : ''}</div>
      ${estrelasHtml}
    </header>
    <div class="rb-mini-corpo" data-rb-scroll role="region" aria-label="Detalhes e recompensas da batalha" tabindex="-1">
      <div class="rb-mini-col">
        ${renderParticipantesMini({ estatisticas: op.estatisticas, rapida: op.rapida, venceu: op.venceu !== false, esc })}
        ${inimigosHtml}
        ${condsHtml}
      </div>
      <div class="rb-mini-col">
        ${resumoTopoHtml}
        ${xpHtml}
        ${renderBauVitoriaMini(op.lerBauMini?.())}
        ${op.destaqueBanner ? `<div class="rb-destaque">${esc(op.destaqueBanner)}</div>` : ''}
        ${op.ocultarRecompensas ? '' : recompensasHtml}
      </div>
    </div>` : '';
  el.innerHTML = `<div class="rb-card ${venceu || saiuSemDerrota ? '' : 'derrota'}" role="dialog" aria-modal="true" aria-labelledby="rb-vitoria-titulo" tabindex="-1">
    ${vitoriaMini ? corpoMini : `<div class="rb-corpo" data-rb-scroll role="region" aria-label="Detalhes e recompensas da batalha" tabindex="-1">
    <h3 id="rb-vitoria-titulo" style="margin:0;color:${venceu || saiuSemDerrota ? '#fde047' : '#fca5a5'}">${esc(op.titulo || (venceu ? '🏆 Vitória!' : saiuSemDerrota ? 'Batalha abandonada' : '💀 Derrota'))}</h3>
    ${op.subtitulo ? `<div style="font-size:12px;color:#93c5fd">${esc(op.subtitulo)}</div>` : ''}
    ${resumoTopoHtml}
    ${estrelasHtml}
    ${condsHtml}
    ${op.destaqueBanner ? `<div class="rb-destaque">${esc(op.destaqueBanner)}</div>` : ''}
    ${dicasHtml}
    ${xpHtml}
    ${statsHtml}
    ${inimigosHtml}
    ${op.ocultarRecompensas ? '' : recompensasHtml}
    </div>`}
    <div class="rb-rodape">
    ${podeAutoProxima ? `<div id="rb-auto-box" style="display:flex;align-items:center;justify-content:center;gap:8px;flex-wrap:wrap;font-size:11.5px">
      <button class="rb-btn ${autoAtivo ? 'pri' : ''}" data-rb-toggle-auto="1">${autoAtivo ? '⚡ Batalha automática: ATIVA' : '⚡ Habilitar batalha automática'}</button>
      <span id="rb-auto-timer" style="color:#fde047;font-weight:700"></span>
      <button type="button" class="rb-btn" data-rb-cancelar-auto="1" ${autoAtivo ? '' : 'hidden'}>✕ Cancelar</button>
    </div>` : ''}
    <div class="rb-bts">
      ${op.podeProxima ? `<button class="rb-btn pri" data-rb-prox="1">${esc(op.rotuloProxima || 'Próxima fase agora →')}</button>` : ''}
      ${op.podeRepetir ? `<button class="rb-btn" data-rb-rep="1">${esc(op.rotuloRepetir || '🔁 Repetir')}</button>` : ''}
      ${op.avisoRepetir ? `<span class="rb-chip" role="status">${esc(op.avisoRepetir)}</span>` : ''}
      ${vitoriaMini && op.onEquipeMini ? '<button class="rb-btn" data-rb-equipe="1">Equipe</button>' : ''}
      ${irAoDomadorMini ? '<button type="button" class="rb-btn pri" data-rb-domador-mini="1" style="min-height:44px">Ir ao Domador</button>' : ''}
      <button class="rb-btn ${op.podeProxima || irAoDomadorMini ? '' : 'pri'}" data-rb-voltar="1" ${op.destaqueVoltar ? setaTutorial() : ''}>${esc(op.rotuloVoltar || '🏠 Voltar ao Refúgio')}</button>
    </div>
    </div>
  </div>`;

  const exibirCancelarAuto = (mostrar, devolverFoco = false) => {
    const cancelar = el.querySelector('[data-rb-cancelar-auto]');
    if (!cancelar) return;
    const devolver = !mostrar && (devolverFoco || cancelar === document.activeElement);
    cancelar.hidden = !mostrar;
    if (devolver) el.querySelector('[data-rb-toggle-auto]')?.focus?.({ preventScroll: true });
  };

  let timerId = null;
  let segRestantes = 3;
  const pararTimer = () => {
    if (timerId) { clearInterval(timerId); timerId = null; }
    const tEl = el.querySelector('#rb-auto-timer');
    if (tEl) tEl.textContent = '';
  };
  const iniciarTimer = () => {
    pararTimer();
    if (!podeAutoProxima) return;
    op.aoIniciarAutoProxima?.();
    segRestantes = 3;
    const tEl = el.querySelector('#rb-auto-timer');
    if (tEl) tEl.textContent = `Próxima fase em ${segRestantes}s...`;
    timerId = setInterval(() => {
      if (!el.isConnected) { pararTimer(); return; }
      segRestantes -= 1;
      if (segRestantes <= 0) {
        const opMini = op.origem === 'campanha-mini';
        const focoDoResultado = opMini && el.contains(document.activeElement);
        pararTimer();
        fecharResultadoBatalha();
        if (opMini) op.onProxima?.({ focoDoResultado });
        else op.onProxima?.();
      } else if (tEl) {
        tEl.textContent = `Próxima fase em ${segRestantes}s...`;
      }
    }, 1000);
  };
  if (autoAtivo) iniciarTimer();

  el.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.rbToggleAuto) {
      const novo = op.aoIniciarAutoProxima ? !b.classList.contains('pri') : !lerAutoProxima();
      guardarAutoProxima(novo);
      b.textContent = novo ? '⚡ Batalha automática: ATIVA' : '⚡ Habilitar batalha automática';
      b.classList.toggle('pri', novo);
      exibirCancelarAuto(novo);
      if (novo) iniciarTimer(); else pararTimer();
      return;
    }
    if (b.dataset.rbCancelarAuto) {
      pararTimer();
      guardarAutoProxima(false);
      const tog = el.querySelector('[data-rb-toggle-auto]');
      if (tog) { tog.textContent = '⚡ Habilitar batalha automática'; tog.classList.remove('pri'); }
      exibirCancelarAuto(false, true);
      return;
    }
    pararTimer();
    if (vitoriaMini && b.closest('[data-rb-bau]') && b.dataset.cmBauFase) {
      suspenderAuto();
      const aoFechar = () => el.querySelector('[data-rb-bau] button')?.focus({ preventScroll: true });
      if (op.onBauMini?.(aoFechar)) {
        const anterior = el.querySelector('[data-rb-bau]');
        anterior.outerHTML = renderBauVitoriaMini(op.lerBauMini?.());
      }
      return;
    }
    if (vitoriaMini && b.dataset.rbEquipe) {
      fecharResultadoBatalha();
      op.onEquipeMini?.();
      return;
    }
    if (irAoDomadorMini && b.dataset.rbDomadorMini) {
      fecharResultadoBatalha();
      op.onDomadorMini();
      return;
    }
    if (b.dataset.rbIr) {
      const alvo = b.dataset.rbIr; fecharResultadoBatalha(); op.onVoltar?.();
      setTimeout(() => {
        if (alvo !== 'afk') window.regiaoExp?.abrir?.(alvo);
        else if (CAMPANHA_PRINCIPAL_ATIVA) document.getElementById('btn-autocaca-cfg')?.click();
        else window.regiaoIdleTempoReal?.escolherArea?.();
      }, 60);
      return;
    }
    if (b.dataset.rbProx) { fecharResultadoBatalha(); op.onProxima?.({ manual: true }); }
    else if (b.dataset.rbRep) { fecharResultadoBatalha(); op.onRepetir?.(); }
    else if (b.dataset.rbVoltar) { fecharResultadoBatalha(); op.onVoltar?.(); }
  });
  // Um modo exclusivo da Mini pode suspender Próxima sem mudar a preferência salva.
  const suspenderAuto = () => {
    pararTimer();
    const toggle = el.querySelector('[data-rb-toggle-auto]');
    if (toggle) { toggle.textContent = '⚡ Habilitar batalha automática'; toggle.classList.remove('pri'); }
    exibirCancelarAuto(false);
  };
  op.aoPrepararSuspensaoAutoProxima?.(suspenderAuto);
  document.body.appendChild(el);
  const card = el.querySelector?.('.rb-card');
  card?.focus?.({ preventScroll: true });
  const corpo = el.querySelector?.('[data-rb-scroll]');
  const atualizarFocoRolagem = () => {
    if (!corpo?.getClientRects) return;
    corpo.tabIndex = corpo.getClientRects().length && corpo.scrollHeight > corpo.clientHeight + 1 ? 0 : -1;
  };
  atualizarFocoRolagem();
  el.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      el.querySelector('[data-rb-voltar]')?.click();
    } else if (event.key === 'Tab') {
      atualizarFocoRolagem();
      const botoes = [...el.querySelectorAll('button:not(:disabled), [data-rb-scroll][tabindex="0"]')].filter((b) => b.getClientRects().length);
      const atual = botoes.indexOf(document.activeElement);
      if (botoes.length && (atual < 0 || (event.shiftKey ? atual === 0 : atual === botoes.length - 1))) {
        event.preventDefault();
        (event.shiftKey ? botoes.at(-1) : botoes[0]).focus();
      }
    }
  });
  return el;
}
