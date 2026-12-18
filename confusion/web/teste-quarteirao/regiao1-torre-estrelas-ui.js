import { renderInimigosTorre } from './regiao1-torre-encontros.js';
import { capturarXpDaBatalha, medirXpDaBatalha } from './regiao1-resultado-xp.js';
// Aba "Torre de Estrelas" das Torres e Fusão (desde 14/12/2026 na Mochila).
import {
  TORRE_ESTRELAS_CFG,
  TORRE_ESTRELAS_CATALOGO,
  torreEstrelasDe,
  torreEstrelasLiberada,
  tentativasRestantesTorreEstrelas,
  andarTorreEstrelasDesbloqueado,
  iniciarAndarTorreEstrelas,
  concluirAndarTorreEstrelas,
  chanceFragmentoTorreEstrelas,
  previaPremiosTorreEstrelas,
} from './regiao1-torre-estrelas-regras.js';
import { FUSAO_CFG, temIngredientesFusao, fundir, planoFusao, motivoBloqueioIngrediente, categoriasFusao, categoriasEmComum, fusaoPorTierNaLab } from './regiao1-fusao-regras.js';
import { fragmentosMiticosDe, tierDe, estrelasDe, textoEstrelas, custoEvoluirEstrela, custoEvoluirEstrelaT6, T6_INICIO_FRAGMENTOS, evoluirEstrela, corEstrela } from './regiao1-progressao.js';
import { ehShiny, rotuloMutacao, mutacaoDe, MUTACAO_CFG, NOME_MUTACAO, DESCRICAO_MUTACAO } from './regiao1-mutacao-regras.js';
import { ARTE_DA_ESPECIE } from '../species.js';
import { arteDoIndividuo } from './regiao1-halloween-dados.js';
import { NOMES_RACAS } from './regiao1-racas.js';
import { NOME_ELEMENTO } from '../core.js';
import { mostrarResultadoBatalha } from './regiao1-resultado-ui.js';
import { verificarVagasReliquias } from './regiao1-bloqueio-vagas-reliquias.js';
import { abrirExpansaoBolsaReliquias } from './regiao1-capacidade-reliquias-ui.js';
import { abrirFusaoReliquias } from './regiao1-fusao-reliquias-ui.js';
import { attrsBrilhante } from './regiao1-brilhante.js';
import { arteVisualInicial, shinyInicialComArtePropria } from './regiao1-iniciais-visuais.js';
import { criarTravaAcaoRepetida } from './regiao1-criacao-regras.js';

export function podeLutarTorreEstrelas(save, tier, andar) {
  return verificarVagasReliquias(save).ok && andarTorreEstrelasDesbloqueado(save, tier, andar)
    && tentativasRestantesTorreEstrelas(save, tier) > 0;
}

const esc = (t) => String(t ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const ARENA = 'assets/confusion/interface/estrategia/reinos/01/arena-chefe.webp';
const num = (n) => Math.round(Number(n) || 0).toLocaleString('pt-BR');
const pct = (x) => `${Math.round(x * 10000) / 100}%`.replace('.', ',');
const CAIXA = 'box-sizing:border-box;border-radius:12px;padding:10px 12px;margin-bottom:8px;background:linear-gradient(145deg,rgba(31,20,43,.96),rgba(13,10,25,.96));border:1px solid rgba(243,194,122,.35);color:#fff3e7';
const SELO_MUT = (m) => {
  const rot = rotuloMutacao(m);
  if (!rot) return '';
  const id = mutacaoDe(m) || 'shiny';
  const cor = id === 'corrupcao' ? '#f87171' : id === 'bencao' ? '#fde68a' : '#a5f3fc';
  return ` <span class="tag" data-mutacao="${id}" style="color:${cor};border-color:${cor}">${esc(rot)}</span>`;
};

function chipsFragmentos(save) {
  const f = fragmentosMiticosDe(save);
  return TORRE_ESTRELAS_CATALOGO.map(({ tier: t }) => `<span class="tag" data-frag-mitico="${t}" style="background:rgba(12,8,24,.82);color:#fff3e7">✦ T${t}: <b>${f[t]}</b></span>`).join(' ');
}

const tierEstrelasSelecionado = (st) => Math.max(1, Math.min(TORRE_ESTRELAS_CATALOGO.length, Math.floor(Number(st.tesTier) || 1)));

export function renderTorreEstrelas(save, st) {
  const tier = tierEstrelasSelecionado(st);
  const torre = TORRE_ESTRELAS_CATALOGO[tier - 1];
  const est = torreEstrelasDe(save);
  const maior = Number(est.maiorAndar[tier]) || 0;
  const andarSel = Math.max(1, Math.min(torre.totalAndares, Number(st.tesAndar) || Math.min(torre.totalAndares, maior + 1)));
  const andarDef = torre.andares[andarSel - 1];
  const liberada = torreEstrelasLiberada(save, tier);
  const andarLiberado = andarTorreEstrelasDesbloqueado(save, tier, andarSel);
  const tent = tentativasRestantesTorreEstrelas(save, tier);
  const gateVagas = verificarVagasReliquias(save);
  const motivoLuta = !andarLiberado ? `Vença o andar ${andarSel - 1} para liberar este andar.`
    : tent === 0 ? `Limite de ${TORRE_ESTRELAS_CFG.tentativasPorDia} vitórias de hoje atingido no T${tier}.` : '';
  const abasTier = TORRE_ESTRELAS_CATALOGO.map((t) => {
    const lib = torreEstrelasLiberada(save, t.tier);
    return `<button class="${t.tier === tier ? 'btn-pri' : 'btn-sec'}" data-tes-tier="${t.tier}" aria-pressed="${t.tier === tier}" style="padding:5px 10px;font-size:11.5px">⭐ T${t.tier}${lib ? ` · ${Number(est.maiorAndar[t.tier]) || 0}/${t.totalAndares}` : ` 🔒 Cap. ${t.liberaEmCapitulo}`}</button>`;
  }).join('');
  const andares = torre.andares.map((a) => {
    const ok = andarTorreEstrelasDesbloqueado(save, tier, a.andar);
    return `<button class="${a.andar === andarSel ? 'btn-pri' : 'btn-sec'}" data-tes-andar="${a.andar}" aria-pressed="${a.andar === andarSel}" style="padding:4px 7px;font-size:11px;${ok ? '' : 'opacity:.5'}">${a.chefe ? '👑 ' : ''}${a.andar}${a.andar <= maior ? ' ✓' : ok ? '' : ' 🔒'}</button>`;
  }).join('');
  const corpoTorre = liberada
    ? `<div style="display:flex;gap:4px;flex-wrap:wrap;margin:6px 0">${andares}</div>
      <div style="display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap;align-items:flex-start">
        <div style="flex:1;min-width:200px">
          <h4 style="margin:0 0 4px;color:#fde68a">${esc(torre.nome)} · Andar ${andarSel}/${torre.totalAndares}${andarDef.chefe ? ' · 👑 Chefe' : ''}</h4>
          <div style="font-size:12px">Nível recomendado <b>${andarDef.nivel}</b> · Chance de Fragmento Mítico T${tier}: <b>${pct(chanceFragmentoTorreEstrelas(save, andarSel))}</b> por vitória</div>
          ${(() => { const pv = previaPremiosTorreEstrelas(save, tier, andarSel); return pv ? `<div style="font-size:12px" data-tes-previa>Recompensas da ${pv.primeira ? '1ª vitória' : 'repetição'}: <b>${num(pv.ouro)} ouro</b> · <b>${num(pv.xpFormacao)} XP de formação</b></div>` : ''; })()}
          ${renderInimigosTorre(andarDef.inimigos, 1, andarLiberado)}
        </div>
        <div style="display:flex;flex-direction:column;gap:6px;align-items:flex-end">
          <span class="tag">Vitórias restantes hoje: <b>${tent}/${TORRE_ESTRELAS_CFG.tentativasPorDia}</b></span>
          <button class="btn-pri" data-tes-lutar="${tier}:${andarSel}" ${andarLiberado && tent > 0 && gateVagas.ok ? '' : 'disabled'}${motivoLuta ? ' aria-describedby="tes-motivo-luta"' : ''}>⚔️ Lutar</button>
          ${motivoLuta ? `<p id="tes-motivo-luta" role="status">${esc(motivoLuta)}</p>` : ''}
          ${!gateVagas.ok ? `<button class="btn-sec" data-tes-liberar-vagas>🎒 Bolsa de Relíquias · ${gateVagas.livres}/5 livres</button><p role="status">${esc(gateVagas.motivo)}</p>` : ''}
        </div>
      </div>`
    : `<p style="margin:6px 0 0" data-tes-bloqueada="${tier}">🔒 Conclua o Capítulo ${torre.liberaEmCapitulo} da Campanha Mini para liberar a ${esc(torre.nome)}.</p>`;

  // Subir estrelas dos Oníricos deste tier
  const frags = fragmentosMiticosDe(save)[tier];
  const doTier = (save?.idle?.equipe || []).filter((m) => m?.uid && tierDe(m) === tier)
    .sort((a, b) => estrelasDe(b) - estrelasDe(a) || (b.nivel || 1) - (a.nivel || 1));
  const linhas = doTier.length ? doTier.map((m) => {
    const estrelas = estrelasDe(m);
    const t6PorCopia = tier === 6 && estrelas < T6_INICIO_FRAGMENTOS;
    const c = tier === 6 ? custoEvoluirEstrelaT6(estrelas, undefined, m) : custoEvoluirEstrela(estrelas, undefined, m);
    const pode = c && frags >= c.fragmentos && (tier === 6 || (save.recompensas?.gold || 0) >= c.gold);
    return `<div class="tes-linha" style="display:flex;justify-content:space-between;align-items:center;gap:8px;padding:5px 0;border-top:1px solid rgba(243,194,122,.15);flex-wrap:wrap">
      <span><b>${esc(m.especie)}</b> Nv.${m.nivel || 1} · <span style="color:${corEstrela(estrelasDe(m))}">${esc(textoEstrelas(estrelasDe(m)))}</span>${SELO_MUT(m)}</span>
      ${c ? `<button class="${pode ? 'btn-pri' : 'btn-sec'}" data-tes-estrela="${esc(m.uid)}" ${pode ? '' : 'disabled'} style="padding:4px 9px;font-size:11px">★ ${c.para}★ · ${c.fragmentos} ✦${c.gold ? ` + ${num(c.gold)}g` : ''}</button>` : t6PorCopia ? '<span class="tag">Até 5★: 1 cópia T6 da mesma espécie na Ficha</span>' : '<span class="tag">30★ máximo</span>'}
    </div>`;
  }).join('') : `<p class="mut" style="margin:4px 0 0;font-size:12px">Você não tem Oníricos T${tier}.</p>`;

  return `<div style="${CAIXA}" class="tes-painel">
      <div style="display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap;align-items:center">
        <b style="color:#fde68a">⭐ Torre de Estrelas</b><span style="display:flex;gap:4px;flex-wrap:wrap">${chipsFragmentos(save)}</span>
      </div>
      <p style="margin:6px 0;font-size:12px">T1 a T5 podem usar Fragmentos Míticos do próprio tier. T6 usa uma cópia T6 da mesma espécie por estrela até 5★, na Ficha. Da 6ª à 30ª estrela, usa só Fragmentos Míticos T6. Brilhantes gastam 50% a mais de fragmentos, arredondando para cima. Cada torre tem ${TORRE_ESTRELAS_CFG.andares} andares. Você pode registrar até ${TORRE_ESTRELAS_CFG.tentativasPorDia} vitórias por dia por tier.</p>
      <div style="display:flex;gap:6px;flex-wrap:wrap">${abasTier}</div>
      ${corpoTorre}
    </div>
    <div style="${CAIXA}" class="tes-estrelas">
      <b style="color:#fde68a">★ Subir estrelas · Oníricos T${tier}</b> <span class="tag">✦ T${tier}: ${frags}${tier !== 6 ? ` · ${num(save.recompensas?.gold)}g` : ''}</span>
      ${linhas}
    </div>`;
}

const FUS_CSS = `
#modal-exp[data-tela="torres"] .exp-card:has(.fus-painel) > :is(.modal-head,.exp-abas,.exp-corpo){max-width:1220px}
.fus-painel{--fus-txt:#eef6ff;display:grid;gap:12px;padding:clamp(6px,1vw,16px);color:var(--fus-txt);text-shadow:none}
.fus-painel :is(header,.fus-selecao,.fus-colecao){border-radius:14px;background:#132638;padding:clamp(8px,1.4vw,16px);min-width:0}
.fus-painel header{background:linear-gradient(120deg,#122332,#203346 68%,#244c4b);display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:4px 14px}
.fus-painel :is(h4,h5,p){margin:0}.fus-painel h4{font-size:clamp(16px,2.4vw,24px);color:#f4faff}.fus-painel h5{font-size:15px;color:#f4faff}
.fus-painel header p{flex-basis:100%;color:#cfe0ee;font-size:13px}
.fus-painel .fus-layout{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.36fr);gap:12px;align-items:start}
.fus-painel .fus-selecao,.fus-painel .fus-colecao{display:grid;gap:8px}
.fus-painel .fus-toplinha{display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:5px}
.fus-painel .fus-slots,.fus-painel .fus-inventario{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px}
.fus-painel .fus-inventario{grid-template-columns:repeat(auto-fill,minmax(min(100%,112px),1fr))}
.fus-painel :is(.fus-slot,.fus-item){position:relative;display:grid;gap:3px;justify-items:center;align-content:start;width:100%;min-width:0;min-height:44px;background:#1f3448;border:1px solid #527291;border-radius:10px;padding:6px;color:#eff9ff;box-sizing:border-box;text-align:center;white-space:normal;overflow-wrap:anywhere;font:inherit}
.fus-painel .fus-slot[data-vazio]{border-style:dashed;background:#192d3e;color:#bdd0df}
.fus-painel .fus-inventario button[aria-pressed=true]{border-color:#89e2cd;background:#214b4b;color:#f5fffd}
.fus-painel .fus-item[aria-disabled=true]{background:#192a3a;color:#d7e2ea;cursor:not-allowed}
.fus-painel .fus-arte{display:block;width:100%;height:clamp(46px,12dvh,104px);object-fit:contain;filter:drop-shadow(0 5px 7px #0009)}
/* Only trim measured transparent padding of these exact stock PNGs. */
.fus-painel img[src$="/mentauro/01.png"]{object-view-box:inset(31% 32% 7% 32%)}
.fus-painel img[src$="/mangroe/01.png"]{object-view-box:inset(15% 27% 9% 28%)}
.fus-painel .fus-slot .fus-arte{height:clamp(42px,10dvh,86px)}
.fus-painel .fus-vazio-arte{display:grid;place-items:center;font-size:21px;color:#9fb6c9}
.fus-painel img.fus-arte + .fus-vazio-arte{display:none}.fus-painel img.fus-arte[hidden] + .fus-vazio-arte{display:grid}
.fus-painel .fus-filtros{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,103px),1fr));gap:5px}
.fus-painel [data-fus-filtros-mais]{display:none}
.fus-painel .fus-filtros label{display:grid;gap:2px;min-width:0;font-size:12px;color:#e4eff8}
.fus-painel :is(select,input){width:100%;box-sizing:border-box;min-height:38px;background:#0f2030;border:1px solid #6a8ca7;color:#f1f8ff;border-radius:6px;padding:4px}
.fus-painel :is(button,select,input,summary):focus-visible{outline:2px solid #a8e8ff;outline-offset:2px}
.fus-painel .fus-acoes{display:flex;flex-wrap:wrap;gap:6px}.fus-painel .fus-acoes button{min-height:44px}
.fus-painel small{font-size:11.5px;color:#cfdce6}
.fus-painel [data-fus-resultado]{background:#193d3d;border-radius:9px;padding:8px 12px}
@media(max-height:450px) and (orientation:landscape){
  .fus-painel{gap:5px;padding:2px}
  .fus-painel header{padding:5px 8px}
  .fus-painel header p{font-size:11.5px}
  .fus-painel .fus-layout{gap:5px}
  .fus-painel .fus-selecao,.fus-painel .fus-colecao{gap:5px;padding:7px}
  .fus-painel .fus-filtros{grid-template-columns:repeat(3,minmax(0,1fr))}
  .fus-painel .fus-filtros > :nth-child(n+4){grid-column:auto}
  .fus-painel .fus-filtros:not([data-aberto]) > :nth-child(n+4){display:none}
  .fus-painel [data-fus-filtros-mais]{display:block;justify-self:start;min-height:34px}
  .fus-painel .fus-slot{padding:4px}
  .fus-painel .fus-slot .fus-arte{height:34px}
}
@media(max-width:570px){.fus-painel .fus-layout{grid-template-columns:1fr}.fus-painel .fus-slots{grid-template-columns:repeat(4,minmax(0,1fr))}}
@media(pointer:coarse){.fus-painel :is(select,input){min-height:44px}}
`;

const fusArte = (m) => {
  const url = arteVisualInicial(m) || m.arteForma || arteDoIndividuo(m) || m.arte || ARTE_DA_ESPECIE[m.especie];
  // Shiny sem arte própria recebe o filtro brilhante no retrato (como nas
  // demais superfícies); inicial F1 shiny já mostra a arte shiny colorida.
  const filtro = (m.shiny === true || m.brilhante === true) && !shinyInicialComArtePropria(m)
    ? attrsBrilhante({ especie: m.especie, shiny: true }) : '';
  return (url ? `<img class="fus-arte" src="../../../${esc(url)}"${filtro} alt="" loading="lazy" decoding="async" onerror="this.hidden=true">` : '') +
    '<span class="fus-arte fus-vazio-arte" aria-hidden="true">✦</span>';
};
const motivoIncompativelFusao = (escolhidos, m, opcoes) => {
  if (compativelFusao(escolhidos, m, opcoes)) return null;
  if (opcoes.mesmoTier && escolhidos.length && tierDe(escolhidos[0]) !== tierDe(m)) return 'Tier diferente dos espaços preenchidos.';
  if (!opcoes.porRaca) return 'Sem elemento em comum com os espaços preenchidos.';
  const mesmaRaca = categoriasFusao(escolhidos[0]?.especie, opcoes)[0] === categoriasFusao(m.especie, opcoes)[0];
  return mesmaRaca ? 'Tier diferente dos espaços preenchidos.' : 'Raça diferente dos espaços preenchidos.';
};
const compativelFusao = (escolhidos, m, opcoes) => categoriasEmComum([...escolhidos, m], opcoes).length > 0;
function escolhaFusao(save, st, opcoes) {
  const col = (save.idle?.equipe || []).filter((m) => m?.uid);
  const ids = Array.isArray(st.fusIds) ? st.fusIds : [];
  const membros = ids.map((uid) => col.find((m) => m.uid === uid)).filter(Boolean)
    .filter((m, i, todos) => todos.findIndex((x) => x.uid === m.uid) === i && !motivoBloqueioIngrediente(save, m, opcoes));
  return membros.reduce((lista, m) => lista.length < FUSAO_CFG.copias && compativelFusao(lista, m, opcoes) ? [...lista, m] : lista, []);
}
const fusNormalizar = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();

export function renderFusao(save, st) {
  const col = (save.idle?.equipe || []).filter((m) => m?.uid);
  const opcoes = fusaoPorTierNaLab();
  const porRaca = Boolean(opcoes.porRaca);
  const nomes = porRaca ? NOMES_RACAS : NOME_ELEMENTO;
  const rotuloFiltro = porRaca ? 'Raça' : 'Elemento';
  const compativel = porRaca ? 'da mesma raça e do mesmo tier' : opcoes.mesmoTier ? 'do mesmo tier e com um elemento em comum' : 'com um elemento em comum';
  const escolhidos = escolhaFusao(save, st, opcoes);
  const plano = planoFusao(escolhidos, opcoes);
  const chave = porRaca ? plano?.raca : plano?.elemento;
  const selecionado = new Set(escolhidos.map((m) => m.uid));
  const metas = new Map(col.map((m) => [m.uid, { motivo: motivoBloqueioIngrediente(save, m, opcoes), tipos: categoriasFusao(m.especie, opcoes) }]));
  const ult = st.fusUltimo;
  const chanceMut = Object.values(MUTACAO_CFG.chances.fusaoRepetida).reduce((a, b) => a + b, 0);
  const resultado = ult ? `<div data-fus-resultado role="status"><b>✨ Nasceu ${esc(ult.especie)} T${ult.tier}</b>${SELO_MUT(ult)}
    <p>${ult.repetiu ? (ult.mutacao ? `Espécie repetida com ${esc(NOME_MUTACAO[ult.mutacao])}: ${esc(DESCRICAO_MUTACAO[ult.mutacao])}.` : 'Espécie repetida, sem Mutação desta vez.') : (porRaca ? 'Outra espécie da mesma raça.' : 'Outra espécie compatível com o elemento.')}${ult.shiny ? ' Saiu Shiny: +30% de HP, ATQ e DEF.' : ''}</p></div>` : '';
  const custo = chave ? plano.custo : 0;
  const ouro = Number(save.recompensas?.gold || 0);
  const pronto = escolhidos.length === FUSAO_CFG.copias && ouro >= custo;
  const assinatura = JSON.stringify(escolhidos.map((m) => m.uid));
  const confirmando = pronto && st.fusConfirmar === assinatura;
  const slots = Array.from({ length: FUSAO_CFG.copias }, (_, i) => {
    const m = escolhidos[i];
    return m ? `<button type="button" class="fus-slot" data-fus-item="${esc(m.uid)}" aria-label="Tirar ${esc(m.especie)} nível ${m.nivel || 1} da vaga ${i + 1}">${fusArte(m)}<b>${esc(m.especie)}</b><small>T${tierDe(m)} · Nv.${m.nivel || 1} · Tirar</small></button>`
      : `<div class="fus-slot" data-vazio><span class="fus-arte fus-vazio-arte" aria-hidden="true">+</span><b>Vaga ${i + 1}</b><small>Vazia</small></div>`;
  }).join('');
  const f = st.fusFiltros || {};
  const sel = (k, titulo, lista, padrao = '') => `<label>${titulo}<select aria-label="${esc(titulo)}" data-fus-filtro="${k}">${lista.map(([v, t]) => `<option value="${esc(v)}" ${String(f[k] ?? padrao) === String(v) ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select></label>`;
  const elementos = [...new Set([...metas.values()].flatMap((x) => x.tipos))]
    .sort((a,b) => (nomes[a] || a).localeCompare(nomes[b] || b, 'pt-BR'));
  const filtrados = col.filter((m) => {
    const { motivo, tipos } = metas.get(m.uid);
    if (f.busca && !fusNormalizar(m.especie).includes(fusNormalizar(f.busca))) return false;
    if (f.tier && tierDe(m) !== Number(f.tier)) return false;
    const filtro = porRaca ? f.raca : f.elemento;
    if (filtro && !tipos.includes(filtro)) return false;
    if (f.shiny && (ehShiny(m) ? 'brilhante' : 'normal') !== f.shiny) return false;
    if (f.estrelas && estrelasDe(m) !== Number(f.estrelas)) return false;
    if (f.nivel && (Number(m.nivel) || 1) !== Number(f.nivel)) return false;
    if (f.estado === 'livres' && (motivo || chave && !compativelFusao(escolhidos, m, opcoes)) || f.estado === 'bloqueados' && !(motivo || chave && !compativelFusao(escolhidos, m, opcoes))) return false;
    return true;
  }).sort((a,b) => (f.ordem === 'alto' ? (b.nivel || 1) - (a.nivel || 1) : f.ordem === 'baixo' ? (a.nivel || 1) - (b.nivel || 1) : 0)
    || a.especie.localeCompare(b.especie,'pt-BR') || (a.nivel || 1) - (b.nivel || 1));
  const opcoesNum = (dados, atual, rotulo) =>
    [...new Set([...dados, Number(atual)].filter((n) => n > 0))].sort((a,b)=>a-b).map((n) => [n, rotulo(n)]);
  const limite = Math.max(48, Number(st.fusLimite) || 0);
  const cartas = filtrados.slice(0, limite).map((m) => {
    const { motivo, tipos } = metas.get(m.uid);
    const escolhido = selecionado.has(m.uid);
    const bloqueio = !escolhido && (motivo || (chave && motivoIncompativelFusao(escolhidos, m, opcoes)) || (escolhidos.length >= FUSAO_CFG.copias ? 'As quatro vagas estão preenchidas.' : null));
    return `<button type="button" class="fus-item" data-fus-item="${esc(m.uid)}" aria-pressed="${escolhido}" aria-disabled="${Boolean(bloqueio)}">${fusArte(m)}<b>${esc(m.especie)}</b><small>T${tierDe(m)} · Nv.${m.nivel || 1} · ${estrelasDe(m)}★</small><small>${esc(tipos.map((el) => nomes[el] || el).join(' / ') || 'Raça a catalogar')}</small>${escolhido ? '<small>✓ Selecionado</small>' : bloqueio ? `<small>🔒 ${esc(bloqueio)}</small>` : ''}</button>`;
  }).join('');
  const temIngredientes = temIngredientesFusao(save, opcoes);
  return `<style>${FUS_CSS}</style><section class="fus-painel" aria-label="Fusão de Oníricos">
    <header><h4>🔮 Fusão de Oníricos</h4><b>${num(ouro)} ouro</b><p>Escolha 4 Oníricos livres ${compativel}. ${porRaca ? 'O resultado é da mesma raça, mas pode ter outro elemento. Só quatro T4 têm 2% de chance de gerar um T5. T5 não entra na fusão. T6 não entra na fusão. A chance de Shiny é de 1%, em sorteio separado.' : opcoes.mesmoTier ? 'O resultado sai do mesmo tier, com o elemento em comum. Onírico com 2 elementos conta para os dois. Só quatro T4 têm 2% de chance de gerar um T5. T5 não entra na fusão. T6 não entra na fusão. A chance de Shiny é de 1%, em sorteio separado.' : 'Cada fusão tem 2% de chance de T5 e 1% de Shiny, em sorteios separados.'}</p></header>
    ${resultado}
    <div class="fus-layout">
      <section class="fus-selecao" aria-label="Ingredientes da fusão">
        <div class="fus-toplinha"><h5>Ingredientes</h5><b role="status">${escolhidos.length}/${FUSAO_CFG.copias}</b></div>
        <div class="fus-slots">${slots}</div>
        ${chave ? `<p><b>Custo: ${num(custo)} ouro</b>${ouro < custo ? ` · Faltam ${num(custo - ouro)}` : ''}</p>` : `<small>Custo por tier: ${Object.entries(FUSAO_CFG.ouroPorTier).map(([t, v]) => `T${t} ${num(v)}`).join(' · ')} ouro</small>`}
        ${plano ? `<details><summary>Resultados possíveis · ${esc(nomes[chave] || chave)}</summary><p>T${plano.tierBase} (${pct(1 - plano.chanceT5)}): ${plano.candidatosBase.map(esc).join(', ')}.</p>${plano.chanceT5 ? `<p>T5 (${pct(plano.chanceT5)}): ${plano.candidatosT5.map(esc).join(', ')}.</p>` : ''}<p>As espécies têm a mesma chance dentro de cada lista. Se repetir uma espécie usada, ${pct(chanceMut)} de Mutação.</p></details>` : ''}
        ${confirmando ? `<p role="status">Esta fusão consome os 4 Oníricos escolhidos e ${num(custo)} ouro. O resultado será T${plano.tierBase}${plano.chanceT5 ? ', exceto se sair T5 (2%)' : ''}.</p><div class="fus-acoes"><button class="btn-pri" type="button" data-fus-confirmar="1">Confirmar fusão</button><button class="btn-sec" type="button" data-fus-cancelar="1">Cancelar</button></div>`
         : `<div class="fus-acoes"><button class="btn-pri" type="button" data-fus-fundir="1" ${pronto ? '' : 'disabled'}>Revisar fusão</button>${chave ? '<button class="btn-sec" type="button" data-fus-limpar="1">Limpar vagas</button>' : ''}</div>`}
      </section>
      <section class="fus-colecao" aria-label="Coleção de Oníricos">
        <div class="fus-toplinha"><h5>Coleção</h5><small>${filtrados.length} de ${col.length}</small></div>
        <div class="fus-filtros" id="fus-filtros"${st.fusMaisFiltros ? ' data-aberto' : ''}>
          <label>Espécie<input type="search" data-fus-filtro="busca" value="${esc(f.busca || '')}" placeholder="Buscar"></label>
          ${sel('tier','Tier',[['','Todos'],...[1,2,3,4,5].map((t) => [t,`T${t}`])])}
          ${sel(porRaca ? 'raca' : 'elemento',rotuloFiltro,[['','Todos'],...elementos.map((el) => [el,nomes[el] || el])])}
          ${sel('shiny','Shiny',[['','Todos'],['brilhante','Brilhantes'],['normal','Normais']])}
          ${sel('estrelas','Estrelas',[['','Todas'],...opcoesNum(col.map((m)=>estrelasDe(m)),f.estrelas,(n)=>`${n}★`)])}
          ${sel('nivel','Nível',[['','Todos'],...opcoesNum(col.map((m)=>Number(m.nivel)||1),f.nivel,(n)=>`Nv. ${n}`)])}
          ${sel('ordem','Ordenar nível',[['','Espécie'],['alto','Maior primeiro'],['baixo','Menor primeiro']])}
          ${sel('estado','Disponibilidade',[['','Todos'],['livres','Livres / compatíveis'],['bloqueados','Bloqueados']])}
        </div>
        <button class="btn-sec" type="button" data-fus-filtros-mais="1" aria-controls="fus-filtros" aria-expanded="${Boolean(st.fusMaisFiltros)}">${st.fusMaisFiltros ? 'Menos filtros' : 'Mais filtros'}${Object.values({nivel:f.nivel,shiny:f.shiny,estrelas:f.estrelas,ordem:f.ordem,estado:f.estado}).some(Boolean) ? ' · ativos' : ''}</button>
        ${temIngredientes ? '' : `<small data-fus-vazio>Não há 4 Oníricos livres ${compativel}. O inicial, membros da formação ativa, cópias T5, cópias acima de 1★ e exclusivos de Halloween/Passe são protegidos.</small>`}
        <div class="fus-inventario">${cartas || '<p>Nenhum Onírico neste filtro.</p>'}</div>
        ${filtrados.length > limite ? `<button class="btn-sec" type="button" data-fus-mais="1">Mostrar mais (${filtrados.length - limite})</button>` : ''}
      </section>
    </div>
  </section>`;
}

function renderFusaoComFoco(render, seletor, uid = null) {
  const origem = typeof document !== 'undefined' ? document.activeElement : null;
  const tinhaFoco = Boolean(origem?.closest('.fus-painel'));
  render();
  if (!tinhaFoco) return;
  const alvos = [...document.querySelectorAll(seletor)];
  const alvo = alvos.find((b) => uid == null || b.dataset.fusItem === uid)
    || document.querySelector('.fus-painel [data-fus-filtro="busca"]');
  alvo?.focus({ preventScroll:true });
}

export function tratarCliqueFusao(d, { save, salvar, mostrarToast, render, st }) {
  const opcoesFusao = fusaoPorTierNaLab();
  if (d.fusFiltro) {
    if (!Object.hasOwn({ busca:1, tier:1, elemento:1, raca:1, shiny:1, estrelas:1, nivel:1, ordem:1, estado:1 }, d.fusFiltro)) return true;
    (st.fusFiltros ||= {})[d.fusFiltro] = String(d.fusValor || '');
    st.fusLimite = 0; render(); return true;
  }
  if (d.fusFiltrosMais) { st.fusMaisFiltros = !st.fusMaisFiltros; renderFusaoComFoco(render, '.fus-painel [data-fus-filtros-mais]'); return true; }
  if (d.fusMais) {
    const limiteAnterior = Math.max(48, Number(st.fusLimite) || 0);
    const documento = globalThis.document;
    const tinhaFoco = documento?.activeElement?.matches('.fus-painel [data-fus-mais]');
    st.fusLimite = limiteAnterior + 48;
    render();
    if (tinhaFoco) {
      const cards = documento.querySelectorAll('.fus-painel .fus-inventario [data-fus-item]');
      (cards[limiteAnterior] || documento.querySelector('.fus-painel [data-fus-filtro="busca"]'))?.focus();
    }
    return true;
  }
  if (d.fusItem) {
    const escolhidos = escolhaFusao(save, st, opcoesFusao);
    const ids = escolhidos.map((m) => m.uid);
    const i = ids.indexOf(d.fusItem);
    if (i >= 0) ids.splice(i, 1);
    else {
      const m = (save.idle?.equipe || []).find((x) => x.uid === d.fusItem);
      const motivo = motivoBloqueioIngrediente(save, m, opcoesFusao)
        || motivoIncompativelFusao(escolhidos, m, opcoesFusao)
        || (ids.length >= FUSAO_CFG.copias ? 'As quatro vagas estão ocupadas.' : null);
      if (motivo) { mostrarToast(motivo); return true; }
      ids.push(m.uid);
    }
    st.fusIds = ids; st.fusConfirmar = null;
    renderFusaoComFoco(render, '.fus-painel .fus-inventario [data-fus-item]', d.fusItem); return true;
  }
  if (d.fusLimpar) {
    st.fusIds = []; st.fusConfirmar = null;
    renderFusaoComFoco(render, '.fus-painel [data-fus-filtro="busca"]'); return true;
  }
  if (d.fusFundir) {
    const membros = escolhaFusao(save, st, opcoesFusao);
    if (membros.length !== FUSAO_CFG.copias || (save.recompensas?.gold || 0) < planoFusao(membros, opcoesFusao).custo) return true;
    st.fusConfirmar = JSON.stringify(membros.map((m) => m.uid));
    // Revisar não é consentir: o próximo Enter nunca deve consumir as cópias.
    renderFusaoComFoco(render, '.fus-painel [data-fus-cancelar]'); return true;
  }
  if (d.fusCancelar) { st.fusConfirmar = null; renderFusaoComFoco(render, '.fus-painel [data-fus-fundir]'); return true; }
  if (d.fusConfirmar) {
    const ids = escolhaFusao(save, st, opcoesFusao).map((m) => m.uid);
    const esperado = st.fusConfirmar;
    st.fusConfirmar = null;
    if (ids.length !== FUSAO_CFG.copias || esperado !== JSON.stringify(ids)) {
      mostrarToast('As cópias mudaram. Revise antes de confirmar.'); render(); return true;
    }
    const r = fundir(save, ids, Math.random, Date.now(), opcoesFusao);
    if (r.ok) {
      salvar();
      st.fusIds = [];
      st.fusUltimo = { ...r.onirico, repetiu: r.repetiu };
      mostrarToast(`🔮 Fusão concluída: ${r.onirico.especie} T${r.onirico.tier}${r.mutacao ? ` com ${NOME_MUTACAO[r.mutacao]}` : ''}${r.shiny ? ' ✦ Shiny' : ''}!`);
    } else mostrarToast(r.motivo);
    render();
    return true;
  }
  return false;
}

const travaEstrelaTorre = criarTravaAcaoRepetida();

export function tratarCliqueTorreEstrelas(d, { save, salvar, mostrarToast, render, tela, batalhaBloqueando, aliadosDoSave, st, onVoltarResultado }) {
  if (d.tesLiberarVagas !== undefined) {
    abrirExpansaoBolsaReliquias({ save, salvar, render, mostrarToast, minimoLivre: 5,
      abrirBolsa: () => globalThis.regiaoExp?.abrir?.('reliquias', 0, 'torres', { voltarAlertaLotacaoEstrelas: true }),
      abrirFusao: () => abrirFusaoReliquias({ save, salvar, render, getSave: () => globalThis.regiao1?.save?.() || save }),
    });
    return true;
  }
  if (d.tesTier) {
    const tier = Number(d.tesTier);
    if (tier === tierEstrelasSelecionado(st)) return true;
    st.tesTier = tier;
    st.tesAndar = null;
    render();
    return true;
  }
  if (d.tesAndar) { st.tesAndar = Number(d.tesAndar); render(); return true; }
  if (d.tesEstrela) {
    // Duplo clique (resíduo do N367): o botão recriado na mesma posição já
    // oferece a estrela seguinte; sem trava, um gesto subia 2★ gastando
    // Fragmentos Míticos e ouro duas vezes. Trava curta por Onírico.
    if (!travaEstrelaTorre(`tesEstrela:${d.tesEstrela}`)) return true;
    const idx = (save.idle?.equipe || []).findIndex((m) => m.uid === d.tesEstrela);
    const r = evoluirEstrela(save, idx);
    if (r.ok) { salvar(); mostrarToast(`★ ${save.idle.equipe[idx].especie} subiu para ${r.para}★!`); } else mostrarToast(r.motivo);
    render();
    return true;
  }
  if (tratarCliqueFusao(d, { save, salvar, mostrarToast, render, st })) return true;
  if (d.tesLutar) {
    if (batalhaBloqueando?.()) { mostrarToast('Já existe uma batalha em andamento.'); return true; }
    const [tStr, aStr] = d.tesLutar.split(':');
    const tier = Number(tStr), andarNum = Number(aStr);
    const ini = iniciarAndarTorreEstrelas(save, tier, andarNum);
    if (!ini.ok) {
      if (ini.lotada) abrirExpansaoBolsaReliquias({ save, salvar, render, mostrarToast, minimoLivre: 5,
        abrirBolsa: () => globalThis.regiaoExp?.abrir?.('reliquias', 0, 'torres', { voltarAlertaLotacaoEstrelas: true }),
        abrirFusao: () => abrirFusaoReliquias({ save, salvar, render, getSave: () => globalThis.regiao1?.save?.() || save }),
      });
      else mostrarToast(ini.motivo);
      render(); return true;
    }
    st.tesAndar = andarNum;
    salvar();
    render();
    const aliados = aliadosDoSave();
    tela.abrir({
      titulo: `${ini.torre.nome} · Andar ${andarNum}`,
      sub: ini.andar.chefe ? 'Guardião Estelar' : `Nível ${ini.andar.nivel}`,
      arena: ARENA,
      aliados,
      inimigos: ini.andar.inimigos,
      ritmo: 420,
      save,
      regiao: 1,
      resultadoDireto: true,
      autoContinuar: (b) => Boolean(b.fim) && !tela.minimizada?.(),
      onFim: (venceu, _f, _m, resumo) => {
        if (resumo?.motivoFim === 'fuga') {
          render();
          const doc = globalThis.document;
          const painel = doc?.querySelector('#modal-exp.aberto[data-tela="torres"]');
          if (painel && !painel.inert && !doc.hidden && !doc.querySelector('#conta-gate.vis, #modal-config.aberto, dialog[open], #res-batalha-overlay')) {
            onVoltarResultado?.();
          }
          return;
        }
        const antesXp = capturarXpDaBatalha(save, aliados);
        const res = concluirAndarTorreEstrelas(save, tier, andarNum, resumo || { venceu: Boolean(venceu) }, { batalhaId: ini.batalhaId });
        if (!res.ok) { mostrarToast(res.motivo); render(); return; }
        const xpParticipantes = medirXpDaBatalha(save, antesXp);
        salvar();
        if (res.venceu) st.tesAndar = Math.min(TORRE_ESTRELAS_CFG.andares, andarNum + 1);
        render();
        const p = res.premios || {};
        const vagas = verificarVagasReliquias(save);
        mostrarResultadoBatalha({
          titulo: res.venceu ? `⭐ ${ini.torre.nome} · Andar ${andarNum}` : `💀 Derrota no Andar ${andarNum}`,
          subtitulo: vagas.motivo || (res.venceu ? (p.fragmentosMiticos ? 'Fragmento Mítico encontrado!' : 'Sem Fragmento Mítico desta vez.') : ini.torre.nome),
          venceu: Boolean(res.venceu),
          save,
          premios: { ouro: p.ouro || 0, xpFormacao: p.xpFormacao || 0, xpPasse: p.xpPasse, ovosBrilhantes: p.ovosBrilhantes, fragmentosMiticos: p.fragmentosMiticos, tier: p.tier },
          resumo: resumo || { venceu: Boolean(venceu) },
          xpParticipantes,
          podeProxima: Boolean(res.venceu && podeLutarTorreEstrelas(save, tier, andarNum + 1)),
          rotuloProxima: `Andar ${andarNum + 1} →`,
          onProxima: () => tratarCliqueTorreEstrelas({ tesLutar: `${tier}:${andarNum + 1}` }, { save, salvar, mostrarToast, render, tela, batalhaBloqueando, aliadosDoSave, st, onVoltarResultado }),
          podeRepetir: podeLutarTorreEstrelas(save, tier, andarNum),
          onRepetir: () => tratarCliqueTorreEstrelas({ tesLutar: `${tier}:${andarNum}` }, { save, salvar, mostrarToast, render, tela, batalhaBloqueando, aliadosDoSave, st, onVoltarResultado }),
          rotuloVoltar: '⭐ Voltar à Torre de Estrelas',
          onVoltar: onVoltarResultado,
        });
      },
    });
    return true;
  }
  return false;
}
