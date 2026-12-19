import { NOMES_NA_ORDEM_NUMERICA } from './regiao1-codex-numeros.js';
import { NOMES_FORMAS_HW, formaExibidaDoIndividuo, formasLegadasComNome } from './regiao1-nomes-formas.js';
import { formaEfetiva } from './regiao1-progressao.js';
import { ehShiny } from './regiao1-mutacao-regras.js';
import { corMolduraDoTier } from './regiao1-molduras-tier.js';
import { ESPECIES, ELEMENTO_DA_ESPECIE } from '../species.js';
import { NOME_ELEMENTO } from '../core.js';
import { PASSE_CFG } from './regiao1-passe-regras.js';
import { CATALOGO_DINOSSAUROS } from './regiao1-dinossauros-dados.js';
import { CHEFES_REVANCHE_CATALOGO } from './regiao1-revanche-regras.js';
import { apresentacaoElemento, chavesElementos, condizComElemento, marcaElementos, marcaElemento } from './regiao1-icone-elemento.js';
import { atributosBaseCodex, confirmarTierCodex } from './regiao1-codex-base.js';
import { LINHAGENS_HW, formaDoTier } from './regiao1-halloween-dados.js';
import { arteVisualInicial, elementoDaRoupaInicial, shinyInicialComArtePropria } from './regiao1-iniciais-visuais.js';
import { attrsBrilhante, marcarBrilhante } from './regiao1-brilhante.js';

const raiz = '../../../';
const locale = new Intl.Collator('pt-BR', { sensitivity: 'base', numeric: true });
const esc = (t) => String(t ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pt = new Intl.NumberFormat('pt-BR');
const texto = (t) => String(t ?? '').normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();
const rotulos = { obtido: 'Obtido', visto: 'Visto', desconhecido: 'Não descoberto' };
const RETRATOS_PASSE = new Set(['tiranox', 'tricerax', 'veloxar', 'pteronox']);
const arteLocal = (path) => typeof path === 'string' && /^assets\/(?!.*(?:\.\.|\\|\?|#))/.test(path) ? path : '';

// Apelidos de apresentação. A espécie, seu ID e seu histórico continuam canônicos.
const FAIXAS_FORMAS_HW = ['T1–T2', 'T3–T4', 'T5'];
const ETAPAS_FORMAS_HW = ['Forma inicial', 'Forma intermediária', 'Forma final'];

export function formasHalloweenCodex(nome) {
  const linhagem = LINHAGENS_HW.find((e) => e.especie === nome);
  const vistas = new Set();
  const formas = (linhagem?.arte || []).flatMap((caminho, indice) => {
    const arte = arteLocal(caminho);
    if (!arte || vistas.has(arte)) return [];
    vistas.add(arte);
    const nomeForma = NOMES_FORMAS_HW[nome]?.[indice] || '';
    const etapa = ETAPAS_FORMAS_HW[indice];
    const faixa = FAIXAS_FORMAS_HW[indice];
    return [{ indice, arte, nome: nomeForma, etapa, faixa, rotulo: [nomeForma, etapa].filter(Boolean).join(' · ') }];
  });
  // O Abyssar usa a mesma arte oficial em todos os tiers, não há três formas para escolher.
  return formas.length > 1 ? formas : [];
}

function elencoPublicado(agora) {
  const [ano, mes] = PASSE_CFG.primeiraEdicao.split('-').map(Number);
  const data = new Date(agora);
  const meses = (data.getFullYear() - ano) * 12 + data.getMonth() + 1 - mes;
  // O Passe usa o primeiro tema também antes da data-base; não mostrar elencos futuros.
  return new Set(PASSE_CFG.temas.slice(0, Math.max(1, meses + 1))
    .flatMap((t) => t.elencoT5?.length ? t.elencoT5 : [t.especieT5]));
}

const NUMEROS_CANONICOS = new Map(NOMES_NA_ORDEM_NUMERICA.map((nome, i) => [nome, i + 1]));

export function entradasCodex(idle, agora = Date.now()) {
  const catalogo = new Map(Object.entries(ESPECIES).map(([nome, e]) => [nome, {
    nome, elemento: ELEMENTO_DA_ESPECIE[nome] || 'neutro', arte: e.arte,
    habilidades: e.habilidades || [], ...(e.elementoSecundario ? { elementoSecundario: e.elementoSecundario } : {}),
  }]));
  for (const chefe of Object.values(CHEFES_REVANCHE_CATALOGO)) {
    const nome = chefe.especieRecrutavel;
    if (nome && !catalogo.has(nome)) catalogo.set(nome, { nome, elemento: chefe.elemento, arte: chefe.arte, bossId: chefe.bossId, habilidades: [] });
  }
  const doPasse = elencoPublicado(agora);
  for (const d of CATALOGO_DINOSSAUROS) {
    // O arquivo também tem projetos de outros dinossauros: só o elenco publicado rende entradas.
    if (!doPasse.has(d.nome) || catalogo.has(d.nome)) continue;
    const retrato = RETRATOS_PASSE.has(d.id) ? `assets/confusion/interface/passe-dinossauros-v2/icones/${d.id}.png` : '';
    catalogo.set(d.nome, { nome: d.nome, elemento: d.elemento, arte: retrato, retrato: Boolean(retrato),
      habilidades: d.kit?.map((h) => h.nome).filter(Boolean) || [] });
  }
  const equipe = Array.isArray(idle?.equipe) ? idle.equipe : [];
  const primeiroPorEspecie = new Map(), variantesDaColecao = new Map(), tiersDaColecao = new Map(), formasDaColecao = new Map(), possesDaForma = new Map();
  for (const m of equipe) {
    if (!m?.especie) continue;
    if (!tiersDaColecao.has(m.especie)) tiersDaColecao.set(m.especie, new Set());
    if (!formasDaColecao.has(m.especie)) formasDaColecao.set(m.especie, new Set());
    tiersDaColecao.get(m.especie).add(confirmarTierCodex(m.tier ?? m.tierHW ?? m.raridade));
    formasDaColecao.get(m.especie).add(formaEfetiva(m.especie, m.formaFase));
    const forma = formaExibidaDoIndividuo(m);
    if (forma && formasLegadasComNome(m.especie).length) {
      const chave = `${m.especie}:${forma.indice}`;
      if (!possesDaForma.has(chave)) possesDaForma.set(chave, []);
      possesDaForma.get(chave).push({ tier: confirmarTierCodex(m.tier ?? m.tierHW ?? m.raridade), shiny: ehShiny(m) });
    }
    if (!variantesDaColecao.has(m.especie)) variantesDaColecao.set(m.especie, new Set());
    variantesDaColecao.get(m.especie).add(ehShiny(m) ? 'brilhante' : 'normal');
    if (!primeiroPorEspecie.has(m.especie) || !primeiroPorEspecie.get(m.especie).arte) primeiroPorEspecie.set(m.especie, m);
  }
  const registros = idle?.codex?.especies || {};
  const ordenado = [...catalogo.values()].sort((a, b) => locale.compare(a.nome, b.nome));
  const ids = new Map(NUMEROS_CANONICOS);
  // Entradas inéditas não renumeram o catálogo publicado. O teste de catálogo
  // exige reservar todo nome publicado em NOMES_NA_ORDEM_NUMERICA.
  for (const e of ordenado) if (!ids.has(e.nome)) ids.set(e.nome, ids.size + 1);
  return ordenado.map(e => {
    const registro = Object.hasOwn(registros, e.nome) ? registros[e.nome] : null;
    const membro = primeiroPorEspecie.get(e.nome);
    const capturas = Math.max(0, Number(registro?.capturas) || 0);
    const abates = Math.max(0, Number(registro?.abates) || 0);
    const visto = Boolean(registro || (e.bossId && idle?.codex?.bosses?.[e.bossId]));
    const estado = membro || capturas > 0 || registro?.obtido ? 'obtido' : visto ? 'visto' : 'desconhecido';
    const arteIndividual = arteLocal(arteVisualInicial(membro) || membro?.arte);
    const formas = formasHalloweenCodex(e.nome);
    const formaPreferida = formas.find((f) => f.arte === arteIndividual)?.indice
      ?? formaDoTier(membro?.tierHW ?? membro?.tier ?? 1);
    // O Códex não atribui tiers a espécies desconhecidas para decorar retratos.
    const tierIndividual = Number(membro?.tier ?? membro?.tierHW ?? membro?.raridade);
    const tierRetrato = Number.isInteger(tierIndividual) && tierIndividual >= 1 && tierIndividual <= 6
      ? tierIndividual : undefined;
    const tiers = [...(tiersDaColecao.get(e.nome) || [])], formasPossuidas = [...(formasDaColecao.get(e.nome) || [])];
    const tierOrigem = tiers.length === 1 ? tiers[0] : null;
    const formaOrigem = formasPossuidas.length === 1 ? formasPossuidas[0] : null;
    const tiersConhecidos = tiers.filter(t => t != null).sort((a, b) => a - b);
    return { ...e, id: ids.get(e.nome), estado, abates, capturas, tierRetrato, tierOrigem, formaOrigem, tiersConhecidos, possesPorForma: formasLegadasComNome(e.nome).map(f => possesDaForma.get(`${e.nome}:${f.indice}`) || []), variantesNaColecao: [...(variantesDaColecao.get(e.nome) || [])], arte: arteIndividual || arteLocal(e.arte),
      // A arte do card é a do exemplar exibido: shiny sem arte própria
      // (ex.: Nebulimperatriz) recebe o filtro brilhante, como nas demais
      // superfícies; inicial F1 shiny já mostra a arte shiny colorida.
      arteBrilhante: Boolean(membro && ehShiny(membro) && !shinyInicialComArtePropria(membro)),
      retrato: !arteIndividual && e.retrato, formas, formaPreferida,
      // O card mostra o exemplar com a roupa vestida: o elemento acompanha a roupa.
      ...(membro && elementoDaRoupaInicial(membro) ? { elemento: elementoDaRoupaInicial(membro) } : {}) };
  }).sort((a, b) => a.id - b.id);
}

// Catálogo visual expandido: IDs antigos permanecem; evoluções são vistas
// separadas, sem inventar captura ou repetir bônus de Códex.
export function entradasCodexComEvolucoes(entradas) {
  return entradas.flatMap(e => {
    const formas = formasLegadasComNome(e.nome);
    if (!formas.length) return [e];
    return formas.map(f => {
      const posses = e.possesPorForma[f.indice];
      const tiers = [...new Set(posses.map(m => m.tier))];
      const tierOrigem = tiers.length === 1 ? tiers[0] : null;
      return { ...e, id: f.indice ? `${e.id}.${f.indice + 1}` : e.id,
        nome: f.nome, nomeCanonico: e.nome, arte: f.arte, formaOrigem: f.indice + 1,
        estado: posses.length ? 'obtido' : f.indice === 0 && e.estado !== 'desconhecido' ? 'visto' : 'desconhecido',
        formas: [], formaPreferida: f.indice, tierRetrato: tierOrigem, tierOrigem,
        tiersConhecidos: tiers.filter(t=>t!=null).sort((a,b)=>a-b),
        variantesNaColecao: [...new Set(posses.map(m=>m.shiny?'brilhante':'normal'))],
        arteBrilhante: posses.length > 0 && posses.every(m => m.shiny),
      };
    });
  });
}

export function filtrarEntradasCodex(entradas, { busca = '', estado = '', elemento = '', shiny = '' } = {}) {
  const termo = texto(busca).trim();
  return entradas.filter((e) => (!termo || texto(e.nome).includes(termo) ||
    e.formas?.some((f) => f.nome && texto(f.nome).includes(termo))) && (!estado || e.estado === estado) &&
    condizComElemento(e.elemento, e.elementoSecundario, elemento) && (!shiny || e.variantesNaColecao?.includes(shiny)));
}

const CSS_CODEX = `
#modal-codex > .modal-card {
  position:relative; display:flex; flex-direction:column; gap:clamp(4px,1vh,10px); overflow:hidden;
  padding:clamp(8px,1.5vw,21px); color:#fff0de; border:0!important; border-image:none!important;
  background:linear-gradient(165deg,#17101994,#0d1020b7 75%),url('../../../assets/confusion/interface/telas-v2/codex-arquivo-farol-v2.webp') center/cover no-repeat,#151222!important;
}
#modal-codex > .modal-card > * { max-width:1720px; }
#modal-codex .modal-head { align-items:center; margin:0 auto; padding:3px 6px!important; flex:none;
  min-height:0!important; background:#101523ca!important; border:0!important; border-radius:7px; }
#modal-codex .modal-head h3 { padding-top:0; }
#modal-codex .modal-head h3 { color:#ffe7a6; font:700 clamp(19px,3vw,40px)/1.1 Georgia,serif; }
#modal-codex #codex-resumo { display:grid!important; grid-template-columns:minmax(0,1.15fr) minmax(0,1fr); gap:6px;
  padding:clamp(5px,1vw,12px); margin:0 auto; border:1px solid #c7a2837a; border-radius:9px; background:#151b29e8; flex:none; }
#modal-codex .cx-resumo { display:flex; justify-content:space-between; align-items:center; gap:6px; flex-wrap:wrap;
  font-size:clamp(10px,1.15vw,14px); color:#dfd9d0; }
#modal-codex .cx-resumo b { color:#ffe9b7; }
#modal-codex .cx-resumo-bonus { color:#b1eec5; justify-content:flex-end; }
#modal-codex .cx-interface { display:flex; flex:1; min-height:0; flex-direction:column; gap:5px; }
#modal-codex .cx-controles { display:grid; align-items:end; grid-template-columns:minmax(112px,1.6fr) repeat(3,minmax(90px,1fr)) auto;
  gap:5px 8px; background:#111724ed; padding:5px 7px; border-radius:9px; border:1px solid #9c8d765b; }
#modal-codex .cx-controles label { color:#f6dcb0; font-size:11px; font-weight:700; min-width:0; }
#modal-codex .cx-controles :is(input,select) { width:100%; box-sizing:border-box; display:block; margin-top:2px;
  border:1px solid #a591738e; border-radius:6px; min-height:36px; color:#f8eee1; background:#202b3a; padding:4px 7px; font-size:13px; }
#modal-codex .cx-controles button { min-height:36px; padding:3px 8px; }
#modal-codex .cx-controles button:disabled { opacity:.55; }
#modal-codex .cx-grade { box-sizing:border-box; display:grid; align-items:start; align-content:start;
  grid-template-columns:repeat(auto-fill,minmax(min(100%,clamp(146px,15vw,222px)),1fr));
  grid-auto-rows:max-content; gap:clamp(5px,1vw,11px); flex:1; min-height:0; padding:5px; overflow-y:auto;
  scrollbar-gutter:stable; scrollbar-color:#b59671 #1d1c2c; overscroll-behavior:contain; }
#modal-codex .cx-grade > p { grid-column:1 / -1; }
#modal-codex .cx-grade[data-cw-scroll-hint]::after { content:none; }
#modal-codex .cx-card { box-sizing:border-box; min-width:0; border:1px solid var(--cx-card-tier,#959fb580); border-radius:10px; overflow:hidden;
  background:linear-gradient(154deg,#222a3aef,#141725f6); box-shadow:0 5px 10px #03040c80; }
#modal-codex .cx-arte { display:grid; position:relative; place-items:center; min-height:100px;
  height:clamp(108px,20dvh,230px); padding:21px 6px 6px; box-sizing:border-box;
  background:radial-gradient(ellipse at 50% 65%,color-mix(in srgb,var(--cx-cor,#c7af9c) 27%,#1c2535),#131b2b 76%); }
#modal-codex .cx-arte img { width:100%; height:100%; object-fit:contain; display:block; min-height:0; filter:drop-shadow(0 4px 8px #020510bd); }
#modal-codex .cx-arte:has(img) .cx-sem-arte { display:none; }
#modal-codex .cx-sem-arte { color:#d8d5d7; font-size:12px; text-align:center; }
#modal-codex .cx-sem-arte b { display:block; color:var(--cx-cor,#d4b996); font-size:29px; line-height:1; margin-bottom:3px; }
#modal-codex .cx-id { position:absolute; top:5px; left:6px; color:#eee1ca; background:#0e1425dc;
  font-size:10px; font-variant-numeric:tabular-nums; border-radius:5px; padding:2px 4px; z-index:3; }
#modal-codex .cx-card-corpo { padding:5px 10px 10px; }
#modal-codex .cx-card h4 { margin:0; font:700 clamp(13px,1.25vw,20px)/1.13 Georgia,serif; color:#fff0d2; overflow-wrap:anywhere; }
#modal-codex .cx-card-tags { display:flex; gap:3px 7px; flex-wrap:wrap; align-items:center; margin-top:3px; font-size:11px; }
#modal-codex .cx-elemento { display:inline-flex; align-items:center; flex-wrap:wrap; gap:4px; color:var(--cx-cor,#ecc9a1); font-weight:700; }
#modal-codex .cx-elemento .marca-elemento { display:inline-flex; align-items:center; gap:3px; }
#modal-codex .cx-elemento .icone-elemento { width:17px; height:17px; object-fit:contain; }
#modal-codex .cx-status { padding:2px 4px; border-radius:4px; color:#e4e6ef; background:#33384f; }
#modal-codex .cx-card[data-cx-estado="visto"] .cx-status { color:#d8efff; background:#1e475f; }
#modal-codex .cx-card[data-cx-estado="obtido"] .cx-status { color:#c7f7d4; background:#1b4b39; }
#modal-codex .cx-card details:not([open]) > :not(summary) { display:none; }
#modal-codex .cx-card summary { padding:4px 0 2px; color:#eed3a3; font-size:11px; cursor:pointer; }
#modal-codex .cx-card details p { margin:2px 0; color:#e2d9ce; font-size:11px; line-height:1.35; }
#modal-codex .cx-stats { margin-block:4px 6px; padding:5px; border-radius:6px; background:#131d2f; }
#modal-codex .cx-stats > strong { display:block; color:#ffedc5; font-size:12px; }
#modal-codex .cx-stats > small { display:block; color:#d8e3f0; font-size:10px; }
#modal-codex .cx-stats dl { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:4px; margin:5px 0 0; }
#modal-codex .cx-stats dl > div { background:#1c2a40; border-radius:4px; padding:4px; }
#modal-codex .cx-stats dt { color:#d7e4f5; font-size:10px; }
#modal-codex .cx-stats dd { margin:0; color:#fff0d2; font-size:13px; font-weight:700; font-variant-numeric:tabular-nums; }
#modal-codex .cx-formas { border-top:1px solid #9f8a6455; margin-top:4px; }
#modal-codex .cx-formas summary { color:#ffe7af; font-weight:700; min-height:26px; }
#modal-codex .cx-formas label { display:block; color:#eadbc2; font-size:11px; }
#modal-codex .cx-formas select { box-sizing:border-box; display:block; width:100%; min-height:40px; margin-top:3px;
  padding:3px 4px; color:#fff0d2; background:#1d2939; border:1px solid #ae986d; border-radius:5px; font-size:12px; }
#modal-codex .cx-formas figure { margin:5px 0 0; padding:5px; border:1px solid #8a785d55; border-radius:6px;
  background:radial-gradient(ellipse at center,#3b3d3d,#131824 75%); }
#modal-codex .cx-formas img { display:block; width:100%; height:clamp(102px,20dvh,225px); object-fit:contain; }
#modal-codex .cx-forma-retrato { position:relative; }
#modal-codex .cx-formas img[hidden] { display:none; }
#modal-codex .cx-formas img:not([hidden]) + .cx-forma-sem-arte { display:none; }
#modal-codex .cx-formas figcaption, #modal-codex .cx-forma-sem-arte { color:#f4d69d; font-size:11px; text-align:center; }
#modal-codex .cx-rodape { display:flex; flex:none; justify-content:space-between; align-items:center;
  gap:6px; padding:4px 7px; background:#151b29ed; border:1px solid #9c8d7663; border-radius:7px; font-size:11px; color:#e2d9c7; }
#modal-codex .cx-rodape button { min-height:34px; padding:3px 7px; font-size:11px; }
#modal-codex .cx-rodape [hidden] { display:none; }
#modal-codex :is(button,input,select,summary,.cx-grade):focus-visible { outline:2px solid #ffe59e; outline-offset:1px; }
@media (max-height:490px) and (orientation:landscape) {
  #modal-codex > .modal-card { gap:4px; padding:5px 8px; }
  #modal-codex .modal-head { padding-bottom:0; min-height:0; }
  #modal-codex .modal-head h3 { font-size:19px; }
  #modal-codex #codex-resumo { padding:4px 5px; gap:4px; }
  #modal-codex .cx-resumo { gap:3px 6px; font-size:9px; }
  #modal-codex .cx-controles { padding:2px 4px; gap:4px; }
  #modal-codex .cx-controles label { font-size:10px; }
  #modal-codex .cx-controles :is(input,select,button) { min-height:34px; font-size:11px; }
  #modal-codex .cx-arte { min-height:90px; height:clamp(90px,30dvh,126px); }
  #modal-codex .cx-grade { padding:3px; }
}
@media (max-height:335px) and (orientation:landscape) {
  #modal-codex .cx-controles { grid-template-columns:minmax(104px,1.45fr) repeat(3,minmax(62px,1fr)) auto; align-items:end; }
  #modal-codex .cx-controles :is(input,select,button) { min-height:44px; }
  #modal-codex .cx-controles :is(input,select) { margin-top:1px; padding:2px 4px; }
  #modal-codex #codex-resumo { width:calc(100% - 42px); margin-left:0; }
  #modal-codex .cx-arte { min-height:70px; height:23dvh; }
  #modal-codex .cx-card-corpo { padding-inline:7px; }
  #modal-codex .cx-interface { gap:3px; }
  #modal-codex .cx-rodape { padding-block:2px; }
}
@media (max-width:520px) and (max-height:335px) and (orientation:landscape) {
  #modal-codex .modal-head { flex-wrap:nowrap; gap:3px; }
  #modal-codex .modal-head h3 { min-width:0; font-size:16px; }
  #modal-codex .modal-head .modal-recursos { min-width:0; flex:0 1 auto; gap:2px 3px; }
  #modal-codex .modal-head .btn-fechar { flex:none; min-width:44px; }
  #modal-codex #codex-resumo { width:100%; line-height:1.15!important; padding-block:2px; }
  #modal-codex .cx-arte { min-height:40px; height:16dvh; padding-top:12px; }
}
@media (max-width:550px) and (orientation:portrait) {
  #modal-codex .cx-controles { grid-template-columns:1fr 1fr; }
  #modal-codex .cx-controles label:first-child { grid-column:1 / -1; }
  #modal-codex #codex-resumo { grid-template-columns:1fr; }
  #modal-codex .cx-resumo-bonus { justify-content:flex-start; }
}
`;

function fichaAtributosBase(base, entrada) {
  if (!base) return '<p>Atributos base ainda indisponíveis para esta entrada.</p>';
  const rotuloTier = entrada.tierOrigem ? `T${base.tier} da coleção` : `Referência T${base.tier ?? 1}`;
  const explicacao = !entrada.tierOrigem && entrada.tiersConhecidos?.length
    ? `<small>Tiers confirmados na coleção: ${entrada.tiersConhecidos.map(t => `T${t}`).join(', ')}.</small>` : '';
  const valores = [['HP', base.hp], ['Ataque', base.ataque], ['Defesa', base.defesa], ['Velocidade', base.velocidade]];
  return `<section class="cx-stats" aria-label="Atributos base">
    <strong>Atributos base</strong>
    <small>Mini · Nv. ${base.nivel} · 1★ · ${rotuloTier}</small>${explicacao}
    <small>Sem bônus da conta ou equipamentos.</small>
    <dl>${valores.map(([nome, valor]) => `<div><dt>${nome}</dt><dd>${pt.format(valor)}</dd></div>`).join('')}</dl>
  </section>`;
}

// A arte da forma exibida só recebe o filtro quando todos os exemplares
// daquela forma são shiny (mesma regra do render inicial do painel).
export function aplicarFiltroFormaCodex(img, entrada, indice) {
  const posses = entrada?.possesPorForma?.[indice];
  return marcarBrilhante(img, entrada?.nome, Boolean(posses?.length && posses.every((m) => m.shiny)));
}

function painelFormasCodex(e, indice, aberto) {
  if (e.formas.length < 2) return '';
  const atual = e.formas.find((f) => f.indice === indice) || e.formas[0];
  return `<details class="cx-formas" data-cx-formas ${aberto ? 'open' : ''}>
    <summary>Formas · ${e.formas.length}</summary>
    <label>Forma exibida<select data-cx-forma-select>${e.formas.map((f) =>
      `<option value="${f.indice}" ${atual.indice === f.indice ? 'selected' : ''}>${esc(f.rotulo)}</option>`).join('')}</select></label>
    <figure><div class="cx-forma-retrato"><img data-cx-forma-arte src="${raiz + esc(atual.arte)}"${(e.possesPorForma?.[atual.indice]?.length && e.possesPorForma[atual.indice].every((m) => m.shiny)) ? attrsBrilhante({ especie: e.nome, shiny: true }) : ''} alt="${esc(atual.nome || e.nome)} · ${esc(atual.etapa)}"
      loading="lazy" decoding="async" onerror="this.hidden=true"><p class="cx-forma-sem-arte">Arte indisponível</p></div>
      <figcaption data-cx-forma-legenda>${esc(atual.rotulo)}</figcaption></figure>
  </details>`;
}

function cardCodex(e, indiceForma, mostrarFormas, mostrarFicha) {
  const el = apresentacaoElemento(e.elemento);
  const rotuloElementos = marcaElementos(e.elemento, e.elementoSecundario) || marcaElemento(e.elemento);
  const base = atributosBaseCodex(e.nomeCanonico ? { ...e, nome:e.nomeCanonico } : e, e.formas.length ? indiceForma : null);
  const tierRetrato = e.tierRetrato ?? base?.tier;
  const corBorda = tierRetrato ? corMolduraDoTier(tierRetrato) : '';
  const numero = String(e.id).padStart(typeof e.id === 'number' && e.id <= 9 ? 2 : 3, '0');
  return `<article class="cx-card" data-cx-nome="${esc(e.nome)}" data-cx-estado="${e.estado}" style="--cx-cor:${el.cor}${corBorda ? `;--cx-card-tier:${corBorda}` : ''}">
    <div class="cx-arte"><span class="cx-id">#${numero}</span>
      ${e.arte ? `<img src="${raiz + esc(e.arte)}"${e.arteBrilhante ? attrsBrilhante({ especie: e.nomeCanonico || e.nome, shiny: true }) : ''} alt="" loading="lazy" decoding="async" onerror="this.remove()">` : ''}
      <span class="cx-sem-arte"><b aria-hidden="true">✧</b>Arte indisponível</span></div>
    <div class="cx-card-corpo"><h4>${esc(e.nome)}</h4>${e.nomeCanonico ? `<small>${esc(ETAPAS_FORMAS_HW[e.formaOrigem - 1])} · ${esc(e.nomeCanonico)}</small>` : ''}
      <div class="cx-card-tags"><span class="cx-elemento">${rotuloElementos}</span><span class="cx-status">${rotulos[e.estado]}</span>${e.variantesNaColecao?.includes('brilhante') ? '<span class="cx-status" title="Você tem um exemplar Brilhante na coleção">✦ Brilhante na coleção</span>' : ''}</div>
      <details data-cx-ficha${mostrarFicha ? ' open' : ''}><summary>Ficha do Códex</summary>
        <div data-cx-atributos>${fichaAtributosBase(base, e)}</div>
        ${e.nomeCanonico && e.formaOrigem > 1 ? '<p>Histórico de descoberta contado na linhagem.</p>' : e.estado !== 'desconhecido' ? `<p>Abates: ${pt.format(e.abates)} · Capturas: ${pt.format(e.capturas)}</p>` : '<p>Sem registro de descoberta nesta conta.</p>'}
        ${e.habilidades.length ? `<p>Habilidades: ${esc(e.habilidades.slice(0, 3).join(' · '))}</p>` : ''}
        ${e.retrato ? '<p>Retrato da temporada; arte de corpo inteiro ainda indisponível.</p>' : ''}
      </details>
      ${painelFormasCodex(e, indiceForma, mostrarFormas)}
    </div>
  </article>`;
}

// Mantém sobreposição entre páginas mesmo quando a área rolável é muito baixa.
export const avancoPaginaCodex = altura => Math.max(1, altura - 10);

const montagens = new WeakMap();

function guardarEstadoDoPainel(grade, seletor, estado) {
  for (const painel of grade.querySelectorAll(seletor)) {
    const nome = painel.closest('[data-cx-nome]')?.dataset.cxNome;
    if (nome) estado.set(nome, painel.open);
  }
}
export function guardarEstadoDasFormas(grade, estado, fichas) {
  guardarEstadoDoPainel(grade, '[data-cx-formas]', estado);
  if (fichas) guardarEstadoDoPainel(grade, '[data-cx-ficha]', fichas);
}

export function montarCodex(modal, idle, { bonus, areas, chefes }) {
  if (!document.getElementById('cw-codex-css')) {
    const s = document.createElement('style');
    s.id = 'cw-codex-css';
    s.textContent = CSS_CODEX;
    document.head.append(s);
  }
  const lista = modal.querySelector('#codex-lista');
  const resumo = modal.querySelector('#codex-resumo');
  const anterior = montagens.get(lista);
  // A lista é redesenhada ao abrir (dados da coleção podem ter mudado).
  // Preserve apenas a apresentação da própria sessão, nunca de outro save.
  const memoria = anterior && anterior.idle === idle ? anterior.capturar() : null;
  anterior?.observer.disconnect();
  const entradas = entradasCodexComEvolucoes(entradasCodex(idle));
  const elementos = [...new Set(entradas.flatMap(e => chavesElementos(e.elemento, e.elementoSecundario)))].sort((a, b) =>
    locale.compare(NOME_ELEMENTO[a] || a, NOME_ELEMENTO[b] || b));
  resumo.innerHTML = `<div class="cx-resumo">
    <span><b>${pt.format(bonus.pontos)}</b> pontos · <b>${pt.format(bonus.marcos)}</b> marcos</span>
    <span>Áreas <b>${bonus.nAreas}/${areas}</b> · Chefes <b>${bonus.nBosses}/${chefes}</b></span>
  </div><div class="cx-resumo cx-resumo-bonus"><span>Bônus permanentes da conta</span>
    <span><b>+${bonus.hpPct}%</b> HP · <b>+${bonus.atkPct}%</b> ATK · <b>+${bonus.fazendaPct}%</b> Fazenda</span></div>`;
  lista.classList.add('cx-interface');
  lista.innerHTML = `<div class="cx-controles">
    <label>Buscar Onírico<input type="search" data-cx-busca placeholder="Nome do Onírico" autocomplete="off"></label>
    <label>Status<select data-cx-filtro="estado"><option value="">Todos</option>${Object.entries(rotulos).map(([id, nome]) => `<option value="${id}">${nome}</option>`).join('')}</select></label>
    <label>Shiny<select data-cx-filtro="shiny"><option value="">Todos</option><option value="brilhante">Shiny</option><option value="normal">Normal</option></select></label>
    <label>Elemento<select data-cx-filtro="elemento"><option value="">Todos</option>${elementos.map((id) => `<option value="${esc(id)}">${esc(NOME_ELEMENTO[id] || id)}</option>`).join('')}</select></label>
    <button type="button" class="btn-sec" data-cx-limpar>Limpar</button>
  </div>
  <div class="cx-grade" data-cx-grade role="region" aria-label="Catálogo de Oníricos: lista rolável" tabindex="0"></div>
  <div class="cx-rodape"><span data-cx-contagem role="status"></span><button type="button" class="btn-sec" data-cx-mais>↓ Role para ver mais</button></div>`;
  const grade = lista.querySelector('[data-cx-grade]');
  const busca = lista.querySelector('[data-cx-busca]');
  const estado = lista.querySelector('[data-cx-filtro="estado"]');
  const elemento = lista.querySelector('[data-cx-filtro="elemento"]');
  const shiny = lista.querySelector('[data-cx-filtro="shiny"]');
  const limpar = lista.querySelector('[data-cx-limpar]');
  const mais = lista.querySelector('[data-cx-mais]');
  const contagem = lista.querySelector('[data-cx-contagem]');
  const atualizarRolagem = () => {
    const espaco = grade.scrollHeight - grade.clientHeight;
    mais.hidden = espaco <= 4;
    const fim = espaco > 4 && grade.scrollTop >= espaco - 4;
    mais.textContent = fim ? '↑ Voltar ao início' : '↓ Role para ver mais';
    mais.dataset.cxTopo = String(fim);
  };
  const porNome = new Map(entradas.map((e) => [e.nome, e]));
  const selecoesFormas = memoria?.selecoesFormas ?? new Map();
  const estadosFormas = memoria?.estadosFormas ?? new Map();
  const estadosFichas = memoria?.estadosFichas ?? new Map();
  const campos = [busca, estado, elemento, shiny];
  memoria?.filtros.forEach((valor, i) => {
    const campo = campos[i];
    if (i === 0 || Array.from(campo.options).some(opcao => opcao.value === valor)) campo.value = valor;
  });
  function render(preservarPaineis = false, restaurar = false) {
    if (preservarPaineis) guardarEstadoDasFormas(grade, estadosFormas, estadosFichas);
    else if (!restaurar) { estadosFormas.clear(); estadosFichas.clear(); }
    const visiveis = filtrarEntradasCodex(entradas, { busca: busca.value, estado: estado.value, elemento: elemento.value, shiny: shiny.value });
    const termo = texto(busca.value).trim();
    grade.innerHTML = visiveis.length ? visiveis.map((e) => {
      const achada = termo && !texto(e.nome).includes(termo)
        ? e.formas.find((f) => f.nome && texto(f.nome).includes(termo)) : null;
      const escolha = selecoesFormas.get(e.nome);
      const indice = escolha?.termo === termo ? escolha.indice : (achada?.indice ?? escolha?.indice ?? e.formaPreferida);
      return cardCodex(e, indice, estadosFormas.get(e.nome) ?? Boolean(achada), estadosFichas.get(e.nome));
    }).join('') : '<p>Nenhum Onírico corresponde à busca e aos filtros.</p>';
    grade.scrollTop = 0;
    contagem.textContent = `${pt.format(visiveis.length)} de ${pt.format(entradas.length)} Oníricos listados`;
    limpar.disabled = !busca.value && !estado.value && !elemento.value && !shiny.value;
    requestAnimationFrame(atualizarRolagem);
  }
  busca.addEventListener('input', () => render());
  for (const filtro of [estado, elemento, shiny]) filtro.addEventListener('change', () => render(true));
  limpar.addEventListener('click', () => { busca.value = estado.value = elemento.value = shiny.value = ''; render(); busca.focus(); });
  mais.addEventListener('click', () => {
    const behavior = matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth';
    if (mais.dataset.cxTopo === 'true') grade.scrollTo({ top: 0, behavior });
    else grade.scrollBy({ top: avancoPaginaCodex(grade.clientHeight), behavior });
  });
  grade.addEventListener('change', (ev) => {
    const select = ev.target.closest('[data-cx-forma-select]');
    const painel = select?.closest('[data-cx-formas]');
    if (!painel) return;
    const entrada = porNome.get(painel.closest('[data-cx-nome]')?.dataset.cxNome);
    const forma = entrada?.formas.find((f) => f.indice === Number(select.value));
    if (!forma) return;
    selecoesFormas.set(entrada.nome, { indice: forma.indice, termo: texto(busca.value).trim() });
    const img = painel.querySelector('[data-cx-forma-arte]');
    img.hidden = false;
    img.alt = `${forma.nome || entrada.nome} · ${forma.etapa}`;
    img.src = raiz + forma.arte;
    aplicarFiltroFormaCodex(img, entrada, forma.indice);
    painel.querySelector('[data-cx-forma-legenda]').textContent = forma.rotulo;
    const atributos = painel.closest('[data-cx-nome]')?.querySelector('[data-cx-atributos]');
    if (atributos) atributos.innerHTML = fichaAtributosBase(atributosBaseCodex(entrada, forma.indice), entrada);
  });
  grade.addEventListener('scroll', atualizarRolagem, { passive: true });
  grade.addEventListener('toggle', atualizarRolagem, true);
  const observer = new ResizeObserver(atualizarRolagem);
  observer.observe(grade);
  montagens.set(lista, { idle, observer, capturar() {
    guardarEstadoDasFormas(grade, estadosFormas, estadosFichas);
    return { filtros: campos.map(campo => campo.value), selecoesFormas, estadosFormas, estadosFichas };
  } });
  render(false, Boolean(memoria));
}
