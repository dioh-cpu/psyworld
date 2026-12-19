import { AVATAR_PADRAO, imagemAtivaPerfil } from './regiao1-perfil-retrato.js';
import { atualizarPostoVisitaFazenda } from './regiao1-fazenda-visita.js';
import { atualizarContadoresFazenda } from './regiao1-fazenda-contadores.js';
import { abrirLojaOrbes } from './regiao1-orbes-loja-ui.js';
import { abrirEventosDragoesQA, modoEventosDragoesQA } from './regiao1-evento-dragoes-qa.js';
import { abrirCompraTicketsBanner } from './regiao1-compra-tickets-banner-ui.js';
import { formaExibidaDoIndividuo } from './regiao1-nomes-formas.js';
import { prepararArteBanner } from './regiao1-banner-enquadramento.js';
import { CSS_ADVENTURER, renderVitrineAdventurer } from './regiao1-adventurer-vitrine.js';
import { CSS_VITRINE_SEMANAL, cartasDoReciboSemanal, renderPalcoSemanalNebulimperatriz } from './regiao1-banner-semanal-nebulimperatriz-ui.js';
import { invocarSemanalNebulimperatriz } from './regiao1-banner-semanal-nebulimperatriz-regras.js';
import { ABERTURA_BANNER_NEBULIMPERATRIZ, HABILIDADES_BANNER_NEBULIMPERATRIZ, tocarAberturaBanner } from './regiao1-abertura-banner.js';
import { NEBULIMPERATRIZ_ARTE } from './regiao1-banner-semanal-nebulimperatriz-dados.js';
import { rotuloChanceBrilhanteBanner } from './regiao1-banner-chances.js';
import { ehShiny } from './regiao1-mutacao-regras.js';
import { avisosAcoes, marcaAcaoPronta, CSS_ACOES_PRONTAS } from './regiao1-avisos-acoes.js';
import { corMolduraDoTier, molduraUnicaDoTier } from './regiao1-molduras-tier.js';
import { renderRecursosHud } from './regiao1-recursos-hud.js';
import { apresentacaoElemento, marcaElemento, marcaElementos, chavesElementos, condizComElemento } from './regiao1-icone-elemento.js';
import { previaEquipamentoMini, estadoEquipamentoParaPrevia } from './regiao1-ficha-equip-mini.js';
import { CSS_FICHA_EVOLUCAO, renderEssenciasEvolucao, renderTrilhaEvolucao } from './regiao1-ficha-evolucao-ui.js';
import { CSS_EQUIPE_SANTUARIO } from './regiao1-equipe-santuario-css.js';
import { temaDeEquipe, retratoEquipe, arteHabilidadeEquipe } from './regiao1-equipe-arte.js';
import { filtroSkinHabilidades, acentoSkinHabilidades, paletaSkinHabilidades } from './regiao1-skin-habilidades.js';
import { CSS_HABILIDADES_EQUIPE, instalarDetalhesHabilidadesEquipe, renderHabilidadeEquipe } from './regiao1-equipe-habilidades-ui.js';
import { atualizarColecaoFormacao, atualizarPedidoFormacao, CSS_FORMACAO, lerMinimosFormacao, novosFiltrosFormacao, renderFormacao } from './regiao1-formacao-ui.js';
import { instalarArrasteFormacao } from './regiao1-formacao-gestos.js';
import { aplicarPresetFormacao, autoFormarEquipe, criarPresetFormacao, excluirPresetFormacao, presetsFormacao } from './regiao1-formacao-regras.js';
import { CAMPANHA_PRINCIPAL_ATIVA, destinoCampanhaAtivo } from './regiao1-acesso-campanha.js';
// Expansão 1 (interface): navegação por modos liberados pela história, Banner/Equipe/Evolução, Caçadas e Calabouço, Guilda (contratos,
// Fazenda, Oficina, Reinos), Crônicas (Crise e Herói × Vilão) e tutoriais curtos com "Rever". Regras em regiao1-exp-regras.js.
import * as R from './regiao1-exp-regras.js';
import { MARCOS, CACADAS, POS_CACADA, FAB, PROFISSOES, CONTRATOS, TEXTO_MATERIAIS_PATRULHA, ICONE_CONTRATO, CALABOUCO, CRISE, HV, MOLDURAS_BANNER, arteMoldura } from './regiao1-exp-dados.js';
import { coletarTudo, prontoParaColetar, candidatasObra, enfileirarObras, previsaoLote, fabricarLote, repetirUltimoLote, gestaoDe, capacidade, bonusProfissao } from './regiao1-gestao-regras.js';
import { ARTE_DA_ESPECIE, ARTE_PENDENTE_ONIRICO, ELEMENTO_DA_ESPECIE, ESPECIES, linhaDaEspecie } from '../species.js';
import { REINOS } from '../reinos.js';
import { NOME_ELEMENTO } from '../core.js';
import { LIMITE_ALIADOS, criarUnidade, chanceCriticoCampanhaMini } from './regiao1-estrategia-regras.js';
import { arteDoIndividuo } from './regiao1-halloween-dados.js';
import { attrsPalcoBrilhante } from './regiao1-brilhante.js';
import { hwDe, bonusDoMembro, usarPocao, halloweenCapitulo8Concluido } from './regiao1-halloween-regras.js';
import { tierDe, estrelasDe, faixaEstrela, bonusTier, bonusEstrelas, infoClasse, progressoDoDomador, POCOES, xpEfetivoPocaoOnirico, rotuloXpPocaoOnirico, xpPara, xpTotal, fatorRitmoXp, xpParaReal, formaEfetiva } from './regiao1-progressao.js';
import { medirSilhuetaDaArte, POSICOES, spriteNoCampo, arteDaFormaAliado } from './regiao1-batalha-tela.js';
import { ganharXpPasse } from './regiao1-passe-regras.js';
import { fichaOnirico, evoluirFormaOnirico, tierDaUnidade, estrelasDaUnidade, raridadeRotulo, molduraDoTier, subirEstrela, criarTravaAcaoRepetida, preverSubirEstrela, planejarSubirEstrelaComOvos, subirEstrelaComOvos, uidsProtegidosCopiaT6, ESTRELAS_CFG } from './regiao1-criacao-regras.js';
import { revelarInvocacao } from './regiao1-revelacao.js';
import { BOSSES_REGIAO1 } from './regiao1-estado.js';
import { CHEFES_REVANCHE_CATALOGO, statusRevancheChefe, iniciarRevancheChefe, concluirRevancheChefe, previsaoCraftChefe, craftarChefe, bonusCategoriaPoder } from './regiao1-revanche-regras.js';
import { essenciasDe, ESSENCIAS_PARES } from './regiao1-campanha-mini-regras.js';
import { consultarEvolucaoForma } from './regiao1-regras-sonho.js';
import { conectarAvisosParalelas, renderizarPainelMissoes, tratarCliqueMissoes } from './regiao1-missoes-ui.js';
import { CSS_MISSOES_NORMAIS, renderizarMissoesNormais, planoMissoesNormais, mostrarSelecaoMissoesNormais } from './regiao1-missoes-normais-ui.js';
import { renderizarPainelTorres, selecionarTorreDaEssencia, tratarCliqueTorres } from './regiao1-torres-ui.js';
import { renderResultadoPermanente, totalDiamantesCodex } from './regiao1-invocacao-resultado-ui.js';
import { renderizarPainelCalaboucos, tratarCliqueCalaboucos, focarRetornoResultadoCalabouco } from './regiao1-calaboucos-ui.js';
import { abrirForjaReforco, htmlIconeSlotReliquia, limparFiltrosBolsaReliquias, renderizarPainelReliquias, resumoAtributosSecundariosReliquia, tratarCliqueReliquias } from './regiao1-reliquias-ui.js';
import { resumoDomadorAtivoHtml, renderizarPainelDomadores, tratarCliqueDomadores } from './regiao1-domadores-ui.js';
import { renderBalaoTutorialModo, renderGuiaJogadorNovo, tratarCliqueTutorialModo, marcarAlvoTutorial, setaTutorial } from './regiao1-tutoriais-modos.js';
import { avancarTutorialInterativo, etapaTutorialInterativo, renderTutorialInterativo, instrucaoTutorialInterativo } from './regiao1-tutorial-interativo.js';
import { aplicarFundoTelaSobDemanda } from './regiao1-perf-mobile.js?v=auditoria-20261206';
import { aplicarCamadasTela } from './regiao1-skins-v2.js';
import { arteSementilF1 } from './regiao1-sementil-arte.js';
import { VISUAIS_INICIAIS, ROUPAS_INICIAIS, arteVisualInicial, definirVisualInicial, ehInicialF1, ehLinhagemInicial, elementoDaRoupaInicial, guardaRoupaInicial, inicialDaLinhagem, shinyInicialComArtePropria, visualInicialDe } from './regiao1-iniciais-visuais.js';
import { enquadrarMediaRefugio, silhuetaMedia } from './regiao1-refugio-enquadramento.js';
import { escolherCaixaPalco } from './regiao1-equipe-palco-caixa.js';
import { PARTES_RELIQUIA, armaUnicaDaLinhagem, armasUnicasDe, perfilCombateEquipamento } from './regiao1-reliquias-regras.js';

// Loops frontais de maior resolução, exclusivos do palco da ficha da Equipe.
// Refúgio usa o frontal HD do Tatuveludo F2; batalhas mantêm os loops existentes em 256×256.
const esc = (t) => String(t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const IMG = (p) => `../../../${p}`;
const MV1 = (p) => IMG(`assets/confusion/interface/menus-v1/${p}`);
const ICO_EL_GLAMOUR = (el) => slugSonho(el) === 'neutro'
  ? MV1('ficha/sonho-neutro.png')
  : IMG(`assets/confusion/interface/feedback-rodada/elementos-glamour/individuais/${slugSonho(el)}.png`);
const DESCANSO_V1 = (p) => IMG(`assets/confusion/interface/descanso-v1/${p}`);
const INV_V1 = (p) => IMG(`assets/confusion/interface/invocacao-v1/${p}`);
const KIT_V2 = (p) => IMG(`assets/confusion/interface/kit-v2/${p}`);
const BANNERS_V2_ATIVO = true;
const BANNERS_V2 = (p) => IMG(`assets/confusion/interface/banners-v2/${p}`);
const ARTE_BANNER_CADENCIA = (id) => IMG(`assets/confusion/interface/feedback-rodada/eventos/banner-${id}.png`);
const CAPAS_BANNER_V1 = { adventurer: 'capas/adventurer.webp', halloween: 'capas/halloween.webp' };
const MINIATURAS_BANNER_V1 = { adventurer: 'miniaturas/adventurer.webp', halloween: 'miniaturas/halloween.webp' };
const capaBannerAtual = (id) => (BANNERS_V2_ATIVO ? BANNERS_V2(`${id}.webp`) : INV_V1(CAPAS_BANNER_V1[id] || `capas/${id}.webp`));
const miniaturaBannerAtual = (id) => (BANNERS_V2_ATIVO ? BANNERS_V2(`${id}.webp`) : INV_V1(MINIATURAS_BANNER_V1[id] || `miniaturas/${id}.webp`));
const TELA_V2_POR_PAINEL = {
  campanhaMini: 'campanha-mini',
  torres: 'torres',
  calaboucos: 'calaboucos',
  reliquias: 'reliquias',
  missoes: 'missoes',
  equipe: 'equipe',
  oniricos: 'invocacao',
  cacadas: 'batalhas',
  guilda: 'guilda',
  cronicas: 'missoes',
};
const slugArt = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '');
const INICIAIS_REPOUSO = new Set(['brasinha', 'gotalume', 'penumbrio', 'sementil', 'solinho']);
const ELENCO_INV_V1 = new Set(['abobrisco', 'abyssar', 'cervomusgo', 'cobrabufalo', 'fanalino', 'mortalio', 'tatuveludo', 'velalume', 'vitrarco', 'xistolim']);
const slugSonho = (el) => { const k = String(el || 'neutro').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''); return k === 'sombra' ? 'trevas' : k; };
const dur = (ms) => { const t = Math.max(0, Math.ceil(ms / 1000)); return t >= 3600 ? `${Math.floor(t / 3600)}h${String(Math.floor((t % 3600) / 60)).padStart(2, '0')}` : t >= 60 ? `${Math.floor(t / 60)}min${String(t % 60).padStart(2, '0')}s` : `${t}s`; };
const RARO = { comum: '#9ca3af', incomum: '#4ade80', rara: '#60a5fa', epica: '#c084fc', lendaria: '#fbbf24' };
const COR_TIER = { 1: '#9ca3af', 2: '#4ade80', 3: '#60a5fa', 4: '#c084fc', 5: '#fbbf24' };
const badgeEstrelas = (n, curto = false) => {
  const f = faixaEstrela(n);
  return `<span class="exp-est ${f.arcoIris ? 'arco' : ''}" style="--cor-est:${f.cor}">${curto ? `${f.estrelas}★` : `${'★'.repeat(f.nivelNaFaixa)}${'☆'.repeat(6 - f.nivelNaFaixa)} ${f.estrelas}★ (${esc(f.nome)})`}</span>`;
};
const cacheArte = new Map();
function resolverArte(principal, fallback) {
  if (!fallback || principal === fallback) return Promise.resolve(principal);
  if (cacheArte.has(principal)) return Promise.resolve(cacheArte.get(principal));
  return new Promise((resolve) => {
    const im = new Image();
    im.onload = () => { cacheArte.set(principal, principal); resolve(principal); };
    im.onerror = () => { cacheArte.set(principal, fallback); resolve(fallback); };
    im.src = IMG(principal);
  });
}
const icoItem = (def, emojiPadrao = '') => (def?.arte ? `<img class="exp-ico" src="${IMG(def.arte)}" alt="" data-emoji="${esc(def.icone || emojiPadrao)}" onerror="this.replaceWith(document.createTextNode(this.dataset.emoji||''))">` : (def?.icone || emojiPadrao));
const imgFallback = (arte, fallback, cls, alt = '') => `<img class="${cls}" src="${IMG(arte)}" ${fallback ? `data-fb="${IMG(fallback)}"` : ''} alt="${esc(alt)}" onerror="if(this.dataset.fb){const f=this.dataset.fb;delete this.dataset.fb;this.src=f;}else{this.style.display='none';}">`;
const TUTS = {
  banner: { titulo: 'Banner de Oníricos', passos: ['Você ganhou seu primeiro ticket ao concluir uma missão de história. Cada missão nova dá mais um, uma única vez.', 'Toque em Invocar para gastar 1 ticket e receber um Onírico novo: o Banner é a única forma de obtê-los.', 'Equipe e Evolução ficam nas outras abas deste menu.'] },
  cacadas: { titulo: 'Caçadas', passos: ['Cada Caçada é um mapa exclusivo cheio de Oníricos e de materiais para fabricar.', 'Toque em Entrar, ligue o Auto-Caça no mapa e deixe-o rodar. Ao sair, você volta ao ponto da Campanha.'], destaque: '[data-entrar]' },
  guilda: { titulo: 'Guilda dos Aventureiros', passos: ['Aqui você aceita contratos, busca o que pedem e volta para entregar.', 'O primeiro contrato pede fibras da patrulha no Idle. Toque em Aceitar para começar.', 'A Guilda conduz você à Fazenda e à Oficina.'], destaque: '[data-aceitar]' },
  fazenda: { titulo: 'Mini Fazenda', passos: ['O curral, o apiário e o galinheiro produzem leite, mel e ovos sozinhos, até com o jogo fechado.', 'Toque em Coletar tudo para recolher a produção pronta. O estoque tem teto: o que não couber fica pendente.'], destaque: '[data-coletar]' },
  oficina: { titulo: 'Oficina e Profissões', passos: ['Escolha uma receita e a quantidade: o menu mostra o que será produzido e os insumos.', 'Toque em Fabricar lote. Depois, Repetir último lote fabrica de novo sem reconfigurar.', 'A Guilda encomenda Tônicos de Lucidez para os seus contratos.'], destaque: '[data-fabricar]' },
  calabouco: { titulo: 'Calabouço e Sanidade', passos: ['A Sanidade só existe aqui. Salas corrompidas a reduzem.', 'Com a Sanidade baixa você escolhe: gastar um Tônico, avançar com risco (ganhos dobrados) ou sair com os ganhos.', 'Zerar a Sanidade faz você perder metade dos ganhos.'], destaque: '[data-cal-entrar], [data-cal-avancar]' },
  reinos: { titulo: 'Reinos', passos: ['Escolha um reino, toque em Ir e aguarde o carregamento: o mapa abre em tela cheia.', 'Arraste para mover a câmera, use zoom e toque num terreno para construir. A Prefeitura libera mais terrenos.'], destaque: '' },
  crise: { titulo: 'Crise da Vila do Norte', passos: ['A mesma vila passa por cinco estados: saudável, contaminada, tomada, purificada e reconstruída.', 'Toque no botão de ação do estado atual. Zumbis aparecem nas ruas durante o surto.', 'Purificar e reconstruir precisam de itens da Oficina e da Caçada.'], destaque: '[data-crise]' },
  hv: { titulo: 'Herói × Vilão', passos: ['Escolha o capítulo e depois a missão. Cada missão tem diálogo e uma batalha em tela inteira.', 'Na missão 5 você faz uma escolha que muda os objetivos seguintes e o desfecho.'], destaque: '[data-missao]' },
};

export function abrirConfirmacaoExclusaoPreset(painel, nome) {
  const aviso = painel.querySelector('[data-form-excluir-texto]');
  const confirmar = painel.querySelector('[data-form-excluir]');
  const cancelar = painel.querySelector('[data-form-cancelar-exclusao]');
  aviso.id = 'formacao-confirmar-exclusao-texto';
  aviso.textContent = `Excluir “${nome}”?`;
  confirmar.setAttribute('aria-describedby', aviso.id);
  cancelar.setAttribute('aria-describedby', aviso.id);
  painel.dataset.nome = nome;
  painel.hidden = false;
  cancelar.focus();
}

export function iniciarExpansao({ getSave, salvar, mostrarToast, abrirModal, fecharModal, MAPAS, MONSTROS, regiao1, irParaMapa, getMapaId, getPosPx, voltarAoPonto, batalhaBloqueando, tela, podeProcessarFazenda = () => true }) {
  const save = () => getSave();
  const exp = () => R.expDe(save());
  const fab = () => R.fabEstado(save());
  conectarAvisosParalelas(getSave);

  // ---------- Caçadas: mapas exclusivos reaproveitando arte e máscara de um mapa existente ----------
  for (const c of CACADAS) {
    const base = MAPAS[c.base]; if (!base) continue;
    MAPAS[`CAC_${c.id}`] = { ...base, id: `CAC_${c.id}`, nome: `Caçada · ${c.nome}`, saidas: [], marco: null, spawnPadrao: [512, 300], cacada: c.id };
    c.onir.forEach((esp, i) => { for (let k = 0; k < 2; k++) { const j = i * 2 + k; MONSTROS.push({ id: `w_${c.id}_${j}`, mapa: `CAC_${c.id}`, especie: esp, nivel: c.nivel[0] + (j % (c.nivel[1] - c.nivel[0] + 1)), pos: POS_CACADA[j % POS_CACADA.length], sprite: IMG(ARTE_DA_ESPECIE[esp] || `assets/monsters/${esp.toLowerCase()}/sprite-front.png`) }); } });
  }

  // ---------- CSS e DOM ----------
  const css = document.createElement('style');
  css.textContent = `
    ${CSS_FORMACAO}
    ${CSS_MISSOES_NORMAIS}
    ${CSS_HABILIDADES_EQUIPE}
    #btn-reinos, #mochila-esferas, label:has(#ac-capturar), .bar-row:has(#bar-san-fill) { display: none !important; }
    #exp-nav { position: fixed; left: 50%; bottom: calc(8px + env(safe-area-inset-bottom, 0px)); transform: translateX(-50%); z-index: 7; display: none; gap: 5px; max-width: calc(100vw - 300px); flex-wrap: wrap; justify-content: center; }
    #exp-nav button { min-height: 34px; padding: 3px 9px; font-size: 12px; }
    #exp-nav button.novo { animation: expnovo 1.2s ease-in-out infinite; } @keyframes expnovo { 50% { box-shadow: 0 0 0 5px #f3a45855; } }
    #exp-sair-cacada { position: fixed; left: 50%; top: 56px; transform: translateX(-50%); z-index: 8; display: none; }
    #modal-exp .exp-card { width: min(860px, 98vw); max-height: 100dvh; overflow: hidden; display: flex; flex-direction: column; padding: calc(8px + env(safe-area-inset-top, 0px)) calc(12px + env(safe-area-inset-right, 0px)) calc(8px + env(safe-area-inset-bottom, 0px)) calc(12px + env(safe-area-inset-left, 0px)); color: #fff3e7; }
    #modal-exp [hidden] { display: none !important; }
    #modal-exp .exp-card:not(.modo-cena) > .modal-head,
    #modal-exp .exp-card:not(.modo-cena) > .exp-abas,
    #modal-exp .exp-card:not(.modo-cena) > .exp-corpo { max-width: 980px; width: 100%; margin-left: auto; margin-right: auto; box-sizing: border-box; }
    #modal-exp .modal-head { position: static; min-height: 0; margin-bottom: 4px; padding: 4px 2px; align-items: center; gap: 6px; flex-shrink: 0; } #modal-exp .modal-head h3 { flex: 1; margin: 0; font-size: clamp(16px, 3vw, 22px); color: #fde68a; text-shadow: 0 1px 3px rgba(0,0,0,.88); }
    #modal-exp .exp-abas { display: flex; flex-wrap: wrap; gap: 5px; margin-bottom: 6px; flex-shrink: 0; } #modal-exp .exp-abas button[aria-selected="true"] { background: #f3a458; color: #21110c; font-weight: 700; }
    #modal-exp .torres-arte { padding: 8px; background: linear-gradient(rgba(15,8,26,.84),rgba(15,8,26,.9)), url('../../../assets/confusion/interface/telas-v2/torres.webp') center / cover fixed; border-radius: 12px; }
    #modal-exp[data-tela="torres"] .btn-pri, #modal-exp[data-tela="torres"] .btn-sec { background-image: none !important; color: #fff3e7; text-shadow: 0 1px 2px #000; }
    #modal-exp[data-tela="torres"] .btn-pri { background-color: #8a4b20; border: 1px solid #f2c078; }
    #modal-exp[data-tela="torres"] .btn-sec { background-color: #28172f; border: 1px solid #86634c; }
    #modal-exp[data-tela="torres"] .btn-pri:hover:not(:disabled), #modal-exp[data-tela="torres"] .btn-sec:hover:not(:disabled) { filter: brightness(1.18); }
    #modal-exp[data-tela="torres"] .btn-pri:active:not(:disabled), #modal-exp[data-tela="torres"] .btn-sec:active:not(:disabled) { filter: brightness(.8); }
    #modal-exp[data-tela="torres"] button:disabled { opacity: .6; }
    #modal-exp .torres-arte > .bl { border: 14px solid transparent; border-image: url('../../../assets/confusion/interface/feedback-rodada/painel-horizontal.png') 150 70 60 fill / 28px 14px 14px stretch !important; padding: 36px 14px 14px !important; }
    #modal-exp .torres-arte .torre-card { border-image: url('../../../assets/confusion/interface/feedback-rodada/painel-horizontal.png') 150 70 60 fill / 14px 8px 8px stretch !important; padding: 16px 10px 8px !important; }
    #modal-exp .torres-arte .torre-card.btn-pri { outline: 2px solid #fff0a5; outline-offset: -3px; }
    #modal-exp[data-tela="descanso"] { --moldura-menu: url('../../../assets/confusion/interface/feedback-rodada/molduras/moldura-refugio.png'); --reflexo-menu: rgba(255,190,92,.26); }
    #modal-exp[data-tela="torres"] { --moldura-menu: url('../../../assets/confusion/interface/feedback-rodada/molduras/moldura-torres.png'); --reflexo-menu: rgba(250,185,65,.28); }
    #modal-exp[data-tela="calaboucos"] { --moldura-menu: url('../../../assets/confusion/interface/feedback-rodada/molduras/moldura-calaboucos.png'); --reflexo-menu: rgba(148,163,184,.24); }
    #modal-exp[data-tela="campanha-mini"] { --moldura-menu: url('../../../assets/confusion/interface/feedback-rodada/molduras/moldura-campanha-mini.png'); --reflexo-menu: rgba(238,177,85,.25); }
    #modal-exp[data-tela="missoes"] { --moldura-menu: url('../../../assets/confusion/interface/feedback-rodada/molduras/moldura-missoes.png'); --reflexo-menu: rgba(222,178,115,.22); }
    #modal-exp[data-tela="invocacao"] { --moldura-menu: url('../../../assets/confusion/interface/feedback-rodada/molduras/moldura-invocacao.png'); --reflexo-menu: rgba(129,199,255,.25); }
    #modal-exp[data-tela="equipe"] { --moldura-menu: url('../../../assets/confusion/interface/feedback-rodada/molduras/moldura-equipe.png'); --reflexo-menu: rgba(232,188,115,.24); }
    #modal-exp[data-tela="colecao"] { --moldura-menu: url('../../../assets/confusion/interface/feedback-rodada/molduras/moldura-colecao.png'); --reflexo-menu: rgba(141,180,121,.23); }
    #modal-exp[data-tela="mundo"] { --moldura-menu: url('../../../assets/confusion/interface/feedback-rodada/molduras/moldura-mundo.png'); --reflexo-menu: rgba(94,163,255,.24); }
    #modal-exp[data-tela="login"] { --moldura-menu: url('../../../assets/confusion/interface/feedback-rodada/molduras/moldura-login-7-dias.png'); --reflexo-menu: rgba(255,179,87,.25); }
    #modal-exp[data-tela="configuracoes"] { --moldura-menu: url('../../../assets/confusion/interface/feedback-rodada/molduras/moldura-configuracoes.png'); --reflexo-menu: rgba(119,210,230,.22); }
    #modal-exp[data-tela="eventos"] { --moldura-menu: url('../../../assets/confusion/interface/feedback-rodada/molduras/moldura-eventos.png'); --reflexo-menu: rgba(227,133,179,.24); }
    #modal-exp[data-tela="reliquias"] { --moldura-menu: url('../../../assets/confusion/interface/feedback-rodada/molduras/moldura-reliquias.png'); --reflexo-menu: rgba(192,132,252,.25); }
    #modal-exp[data-tela="batalhas"] { --moldura-menu: url('../../../assets/confusion/interface/feedback-rodada/molduras/moldura-batalha.png'); --reflexo-menu: rgba(94,205,221,.22); }
    #modal-exp[data-tela="guilda"] { --moldura-menu: url('../../../assets/confusion/interface/feedback-rodada/molduras/moldura-painel-luxo.png'); --reflexo-menu: rgba(245,185,91,.22); }
    #modal-exp[data-tela="domadores"] { --moldura-menu: url('../../../assets/confusion/interface/feedback-rodada/molduras/moldura-domador-perfil.png'); --reflexo-menu: rgba(95,195,190,.24); }
    #modal-exp[data-tela] .exp-corpo > .bl:not(.cw-tut-balao) {
      border: 18px solid transparent;
      border-image: var(--moldura-menu, url('../../../assets/confusion/interface/feedback-rodada/molduras/moldura-desktop.png')) 100 100 fill / 24px 24px / 0 stretch;
      border-radius: 0;
      background-color: rgba(20,12,32,.72);
      animation: moldura-reflexo 8s ease-in-out infinite;
    }
    /* Aviso é uma nota curta, não uma moldura do Banner. */
    #modal-exp[data-tela="invocacao"] .exp-corpo > .bl.tut-banner {
      box-sizing: border-box;
      width: min(100%, 700px);
      margin: 0 auto 8px;
      border: 1px solid #806989;
      border-image: none;
      border-radius: 10px;
      background: #21192d;
      padding: 8px 12px;
      animation: none;
      text-shadow: none;
    }
    #modal-exp[data-tela="invocacao"] .tut-banner h4 {
      color: #ffe2af;
      text-shadow: none;
    }
    #modal-exp[data-tela="invocacao"] .tut-banner .ln { margin-top: 4px; }
    #modal-exp[data-tela="invocacao"] .tut-banner [data-tutok="banner"] { min-height: 44px; }
    @media (orientation: landscape) and (max-height: 500px) {
      #modal-exp[data-tela="invocacao"] .exp-corpo > .bl.tut-banner {
        width: min(calc(100% - 144px), 700px);
        margin-inline: 8px auto;
      }
    }
    /* Menus sem moldura de imagem: a superfície, os espaçamentos e estados
       dos controles são os mesmos; o fundo artístico permanece. */
    #modal-exp:is([data-tela="missoes"], [data-tela="reliquias"]) .exp-corpo > .bl:not(.cw-tut-balao) {
      border-image: none;
      animation: none;
    }
    #modal-exp[data-tela="calaboucos"] .exp-corpo > .bl:not(.cw-tut-balao),
    #modal-exp[data-tela="reliquias"] .exp-corpo > .bl:not(.cw-tut-balao) {
      border-image-width: 18px 18px !important;
      padding: 24px 18px 16px !important;
    }
    #modal-exp .torres-arte > .bl {
      border-image: url('../../../assets/confusion/interface/feedback-rodada/molduras/moldura-torres.png') 100 100 fill / 24px 24px / 0 stretch !important;
      padding: 30px 14px 14px !important;
    }
    @keyframes moldura-reflexo {
      0%, 72%, 100% { filter: drop-shadow(0 0 1px transparent); }
      84% { filter: drop-shadow(0 0 5px var(--reflexo-menu, rgba(255,210,130,.28))); }
      92% { filter: drop-shadow(0 0 2px var(--reflexo-menu, rgba(255,210,130,.18))); }
    }
    @media (prefers-reduced-motion: reduce) {
      #modal-exp[data-tela] .exp-corpo > .bl:not(.cw-tut-balao) { animation: none; }
    }
    @media (orientation: portrait) and (max-width: 600px) {
      #modal-exp .torres-arte { padding: 4px; }
      #modal-exp .torres-arte .torre-filtros, #modal-exp .torres-arte .torre-seletores { flex-wrap: nowrap !important; overflow-x: auto; overscroll-behavior-x: contain; padding-bottom: 6px; }
      #modal-exp .torres-arte .torre-filtros button { flex: 0 0 auto; min-height: 36px; }
      #modal-exp .torres-arte .torre-seletores button { flex: 0 0 148px !important; }
      #modal-exp .torres-arte button[data-tor-lutar-el], #modal-exp .torres-arte button[data-tor-lutar-un], #modal-exp .torres-arte button[data-tor-lutar-saz] { min-height: 44px; }
      #modal-exp .torres-detalhe > div:first-child > div:last-child { order: -1; }
      #modal-exp .torres-detalhe [data-tor-lutar-el] { order: -1; }
      #modal-exp .torres-detalhe [data-tor-auto-formar] { order: -2; }
    }
    @media (orientation: landscape) and (max-height: 500px) {
      #modal-exp .torres-arte:has(.torres-lista), #modal-exp .torres-arte:has(.torres-unicas-lista) { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 6px; }
      #modal-exp .torres-arte:has(.torres-unicas-lista) > .torres-subabas, #modal-exp .torres-arte:has(.torres-unicas-lista) > .bl:last-child { grid-column: 1 / -1; }
      #modal-exp[data-tela="torres"] .cw-tut-balao { padding: 3px 8px; margin-bottom: 3px; font-size: 10px; line-height: 1.2; }
      #modal-exp[data-tela="torres"] .cw-tut-balao-txt > div { display: inline; }
      #modal-exp[data-tela="torres"] .cw-tut-balao-tit { margin-right: 6px; }
      #modal-exp .torres-arte:has(.torres-unicas-lista) { padding: 3px; gap: 3px; }
      #modal-exp .torres-arte:has(.torres-unicas-lista) > .torres-subabas { margin-bottom: 0 !important; }
      #modal-exp .torres-arte > :is(.torres-lista, .torres-detalhe, .torres-unicas-lista, .torres-unicas-detalhe) { border-width: 8px; border-image-width: 14px 8px 8px !important; padding: 14px 8px 7px !important; }
      #modal-exp .torres-lista > div:first-child, #modal-exp .torres-unicas-lista > div:first-child { gap: 2px !important; margin-bottom: 2px !important; }
      #modal-exp .torres-lista > div:first-child b, #modal-exp .torres-lista > div:first-child .tag, #modal-exp .torres-unicas-lista > div:first-child b, #modal-exp .torres-unicas-lista > div:first-child .tag { font-size: 10px; line-height: 1.1; }
      #modal-exp .torres-arte .torre-filtros button { padding: 3px 7px !important; font-size: 10px !important; min-height: 26px !important; }
      #modal-exp .torres-arte .torre-card.btn-pri { outline: 2px solid #fff0a5 !important; box-shadow: 0 0 0 2px #fde68a, 0 0 12px rgba(253,230,138,.55) !important; }
      #modal-exp .torres-unicas-lista .torre-seletores { overflow-x: visible; }
      #modal-exp .torres-unicas-lista .torre-seletores .torre-card { flex: 1 1 0 !important; min-width: 0 !important; font-size: 10px !important; padding: 12px 7px 5px !important; }
      #modal-exp .torres-unicas-lista .torre-card small { padding: 1px 3px !important; }
      #modal-exp .torres-unicas-detalhe > div:first-child > [data-tor-lutar-un] { order: -1; }
      #modal-exp .torres-arte .torre-filtros, #modal-exp .torres-arte .torre-seletores { flex-wrap: nowrap !important; overflow-x: auto; overscroll-behavior-x: contain; padding-bottom: 4px; }
      #modal-exp .torres-arte .torre-filtros button { flex: 0 0 auto; }
      #modal-exp .torres-arte .torre-seletores button { flex: 0 0 142px !important; padding: 10px 8px 6px !important; }
      #modal-exp .torres-detalhe > div:first-child > div:last-child { order: -1; }
      #modal-exp .torres-detalhe [data-tor-lutar-el] { order: -1; }
      #modal-exp .torres-detalhe [data-tor-auto-formar] { order: -2; }
    }
    #modal-exp .exp-corpo { flex: 1 1 auto; min-height: 0; overflow-y: auto; -webkit-overflow-scrolling: touch; overscroll-behavior: contain; padding-bottom: calc(10px + env(safe-area-inset-bottom, 0px)); }
    #modal-exp .inv-v1, #modal-exp .inv-extra { max-width: 1080px; width: 100%; margin-left: auto; margin-right: auto; box-sizing: border-box; }
    #modal-exp .inv-carta-res { border: 2px solid var(--cor-tier, #9ca3af); background: linear-gradient(180deg, rgba(36,22,43,.95), rgba(18,10,28,.98)); animation: invPop .32s ease-out both; }
    #modal-exp .inv-carta-res.tier-4 { box-shadow: 0 0 12px rgba(192,132,252,.45); }
    #modal-exp .inv-carta-res.tier-5 { box-shadow: 0 0 16px rgba(251,191,36,.65); }
    #modal-exp .inv-tier-sel { display: inline-block; padding: 1px 6px; border-radius: 99px; font-size: 9.5px; font-weight: 800; color: #12091a; background: var(--cor-tier, #9ca3af); margin-bottom: 2px; }
    @keyframes invPop { from { opacity: 0; transform: translateY(8px) scale(.92); } to { opacity: 1; transform: none; } }
    #modal-exp .trilha-interativa { position: absolute; z-index: 10; top: 120px; inset-inline: 10px; margin-inline: auto; max-width: 460px; display: flex; align-items: center; gap: 8px; padding: 8px; border: 1px solid #facc15; border-radius: 10px; background: #142033; }
    #modal-exp .trilha-interativa p { margin: 2px 0 0; font-size: 12px; }
    #modal-exp .trilha-interativa button { flex: 0 0 auto; }
    #modal-exp .inv-tutorial .inv-bar { order: -1; }
    #modal-exp .inv-tutorial .inv-acoes { order: -1; }
    #modal-exp .inv-tutorial-acao { position: sticky; top: 42px; z-index: 20; display: flex; align-items: center; justify-content: space-between; gap: 8px; max-width: 1080px; margin: 6px auto; padding: 6px 8px; box-sizing: border-box; background: #142033; border: 1px solid #facc15; border-radius: 9px; font-size: 12px; }
    #modal-exp .inv-tutorial-acao button { flex-shrink: 0; min-height: 44px; }
    @media (orientation: portrait) and (max-width: 600px) {
      #modal-exp .inv-tutorial .inv-grid { grid-template-columns: minmax(0, 1fr); }
      #modal-exp .inv-tutorial .inv-rail { flex-direction: row; }
      #modal-exp .inv-tutorial .inv-thumb { flex: 1 1 0; height: 52px; }
      #modal-exp .inv-cadencia-grade { grid-template-columns: repeat(2, minmax(0, 1fr)); }
    }
    @media (max-height: 500px) { #modal-exp .trilha-interativa { top: 104px; max-width: min(380px, 54vw); } }
    @media (orientation:landscape) and (max-height:390px) {
      /* Abra espaço para o inicial sem mover a seta, o botão ou a sequência da lição. */
      #modal-exp .ref-cena > .trilha-interativa:is([data-trilha-interativa="campanha_11"],[data-trilha-interativa="campanha"]) {
        top:48px;max-width:min(360px,54vw);padding:5px 7px;gap:5px;
      }
      #modal-exp .ref-cena > .trilha-interativa:is([data-trilha-interativa="campanha_11"],[data-trilha-interativa="campanha"]) p {
        font-size:11px;line-height:1.2;
      }
    }
    @media (orientation:landscape) and (max-height:390px) and (max-width:640px) {
      /* Em 568×320 o cartão centralizado cobria o fim de "Refúgio do Farol": começa depois do título
         e termina antes do botão "Som" no canto direito. */
      #modal-exp .ref-cena > .trilha-interativa:is([data-trilha-interativa="campanha_11"],[data-trilha-interativa="campanha"]) {
        margin-inline-start:150px;max-width:min(360px,54vw,calc(100vw - 270px));
      }
    }
    #modal-exp .ref-dock.bloqueado { opacity: .55; }
    #modal-exp .bl { background: rgba(20,12,32,.92); border: 1.5px solid rgba(243,194,122,.34); border-radius: 10px; padding: 9px 11px; margin-bottom: 8px; font-size: 12.5px; line-height: 1.45; color: #fff3e7; text-shadow: 0 1px 2px rgba(0,0,0,.78); } #modal-exp .bl h4 { margin: 0 0 4px; font-size: 13.5px; color: #fde68a; text-shadow: 0 1px 3px rgba(0,0,0,.85); } #modal-exp .bl p { margin: 2px 0; color: #f1e7dd; }
    #modal-exp[data-tela="guilda"] .exp-corpo > .bl:not(.cw-tut-balao) { border: 1px solid rgba(243,194,122,.58) !important; border-image: none !important; border-radius: 11px; padding: 13px 15px !important; background: linear-gradient(145deg, rgba(24,14,34,.97), rgba(38,23,49,.96)) !important; animation: none !important; box-shadow: 0 4px 14px rgba(0,0,0,.32); }
    #modal-exp[data-tela="guilda"] .exp-corpo > .bl:not(.cw-tut-balao) h4 { margin: 0 0 7px; font-size: 15px; line-height: 1.25; color: #ffe08a; }
    #modal-exp[data-tela="guilda"] .exp-corpo > .bl:not(.cw-tut-balao) p { margin: 4px 0; font-size: 14px; line-height: 1.45; color: #fff3e7; }
    #modal-exp[data-tela="guilda"] > .exp-card {
      background: linear-gradient(90deg,#211329db,#1b132376 63%,#17101bcc),
        url('../../../assets/confusion/interface/telas-v2/guilda.webp') center 44% / cover no-repeat, #1e1425;
    }
    #modal-exp[data-tela="guilda"] .exp-abas > button { min-height:44px; }
    #modal-exp[data-tela="guilda"] .exp-corpo > .bl:not(.cw-tut-balao) {
      background:linear-gradient(145deg,#291b2ef0,#342338db) !important;
    }
    #modal-exp[data-tela="guilda"] .exp-corpo .bl button { min-height:44px; }
    #modal-exp[data-tela="guilda"] .exp-corpo:has(> .cw-guilda-patrulha) {
      display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:7px; align-content:start;
    }
    #modal-exp[data-tela="guilda"] .exp-corpo:has(> .cw-guilda-patrulha) > .bl { margin:0; }
    #modal-exp[data-tela="guilda"] .exp-corpo :is(.cw-guilda-patrulha,.cw-tut-balao,.cw-guilda-diarios) { grid-column:1 / -1; }
    #modal-exp[data-tela="guilda"] .cw-guilda-patrulha {
      display:grid; grid-template-columns:minmax(0,1fr) auto; align-items:center; column-gap:10px;
    }
    #modal-exp[data-tela="guilda"] .cw-guilda-patrulha h4 { grid-column:1; }
    #modal-exp[data-tela="guilda"] .cw-guilda-patrulha p { grid-column:1; }
    #modal-exp[data-tela="guilda"] .cw-guilda-patrulha button { grid-column:2; grid-row:1 / span 2; }
    @media (max-height:480px) and (orientation:landscape) {
      #modal-exp[data-tela="guilda"] > .exp-card > .modal-head { width:calc(100% - 42px); margin-left:0; }
      #modal-exp[data-tela="guilda"] #exp-titulo { font-size:15px; line-height:1.15; }

      #modal-exp[data-tela="guilda"] .exp-corpo > .bl:not(.cw-tut-balao) { padding:6px 8px !important; }
      #modal-exp[data-tela="guilda"] .exp-corpo > .bl:not(.cw-tut-balao) h4 { font-size:12px; margin:0 0 3px; }
      #modal-exp[data-tela="guilda"] .exp-corpo > .bl:not(.cw-tut-balao) p { font-size:11px; line-height:1.25; margin:2px 0; }
    }
    @media (orientation:portrait) {
      #modal-exp[data-tela="guilda"] .exp-corpo:has(> .cw-guilda-patrulha) { grid-template-columns:minmax(0,1fr); }
    }
    #modal-exp .tut { border-color: #7dd3fc; background: #14304a; } #modal-exp .tut-destaque { outline: 2px solid #f3a458; box-shadow: 0 0 0 4px #f3a45844; animation: expnovo 1.4s ease-in-out infinite; }
    #modal-exp .ln { display: flex; flex-wrap: wrap; gap: 6px; align-items: center; margin-top: 6px; } #modal-exp .ok { color: #4ade80; } #modal-exp .ruim { color: #fb7185; } #modal-exp .mut { color: #f1e7dd; opacity: 1; }
    #modal-exp .exp-est { color: var(--cor-est, #facc15); font-weight: 600; }
    #modal-exp .exp-est.arco { background: linear-gradient(90deg, #facc15, #f472b6, #c084fc, #38bdf8, #4ade80); -webkit-background-clip: text; background-clip: text; color: transparent; }
    @media (orientation: portrait) and (max-width: 600px) {
      #modal-exp .rel-equip-grade { grid-template-columns: minmax(0,1fr) minmax(56px,.6fr) minmax(0,1fr) !important; gap: 4px !important; }
      #modal-exp .rel-equip-grade > div { min-width: 0; overflow-wrap: anywhere; }
      #modal-exp .rel-equip-grade > div:nth-child(2) { padding: 4px !important; }
      #modal-exp .rel-equip-grade > div:nth-child(2) img { max-width: 100%; height: auto !important; }
    }
    #modal-exp .ficha-on { display: grid; grid-template-columns: 104px 1fr; gap: 10px; align-items: center; } #modal-exp .ficha-on img { width: 104px; height: 104px; object-fit: contain; background: #24162b; border-radius: 8px; padding: 4px; }
    #modal-exp .exp-ico { width: 18px; height: 18px; object-fit: contain; vertical-align: -3px; margin-right: 2px; }
    #modal-exp .card-on { display: flex; gap: 12px; align-items: center; }
    #modal-exp .card-mold { position: relative; width: 108px; height: 134px; flex: 0 0 108px; border-radius: 10px; border: 2px solid var(--cor-m, #9ca3af); background: radial-gradient(circle, #351b42, #180c20); display: flex; align-items: center; justify-content: center; overflow: hidden; }
    #modal-exp .card-mold.m5 { box-shadow: 0 0 12px #fbbf2488; animation: expnovo 1.8s ease-in-out infinite; }
    #modal-exp .card-mold img.sp { width: 82%; height: 82%; object-fit: contain; z-index: 1; }
    #modal-exp .card-mold img.ov { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: fill; pointer-events: none; z-index: 2; }
    @media (max-width: 880px) {
      #modal-exp .cal-filtros, #modal-exp .cal-seletores { flex-wrap: nowrap !important; overflow-x: auto; overscroll-behavior-x: contain; padding-bottom: 5px; }
      #modal-exp .cal-filtros button, #modal-exp .cal-seletores button { flex: 0 0 auto; min-height: 40px; }
      #modal-exp .cal-detalhe > div:first-child > div:last-child { order: -1; }
      #modal-exp .cal-detalhe [data-cal-lutar] { order: -1; min-height: 44px; }
    }
    @media (orientation: landscape) and (max-height: 500px) {
      #modal-exp[data-tela="calaboucos"] .exp-corpo:has(.cal-lista) { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 6px; }
      #modal-exp[data-tela="calaboucos"] .exp-corpo:has(.cal-lista) > .bl:last-child, #modal-exp[data-tela="calaboucos"] .exp-corpo:has(.cal-lista) > .cw-tut-balao { grid-column: 1 / -1; }
    }
    #modal-exp .cal-capa, #modal-exp .hv-capa { width: 100%; max-height: 112px; object-fit: cover; border-radius: 8px; display: block; margin-bottom: 6px; }
    #modal-exp .cal-sala { display: flex; gap: 10px; align-items: center; } #modal-exp .cal-carta { width: 64px; height: 64px; flex: 0 0 64px; border-radius: 8px; object-fit: cover; border: 1px solid #6b4a52; }
    #modal-exp .hp-eq { height: 10px; background: #12091a; border-radius: 5px; overflow: hidden; margin: 3px 0; } #modal-exp .hp-eq i { display: block; height: 100%; background: linear-gradient(90deg, #10b981, #6ee7b7); transition: width .3s; }
    #modal-exp .hv-dlg { display: flex; gap: 12px; align-items: flex-end; } #modal-exp .hv-busto { width: clamp(68px, 15vw, 108px); height: clamp(86px, 23vh, 140px); object-fit: contain; object-position: bottom; flex: 0 0 auto; filter: drop-shadow(0 3px 6px #000a); }
    #modal-exp .hv-fala { flex: 1; min-width: 0; } #modal-exp .hv-quem { display: inline-block; padding: 1px 7px; border-radius: 6px; background: #f3a45828; border: 1px solid #f3a45888; color: #f3c27a; font-weight: 700; font-size: 11.5px; margin-bottom: 4px; }
    #modal-exp .grade { display: grid; grid-template-columns: repeat(auto-fill, minmax(112px, 1fr)); gap: 7px; } #modal-exp .mini { text-align: center; font-size: 11px; background: #24162b; border: 1px solid #52335c; border-radius: 8px; padding: 6px; color: inherit; cursor: pointer; } #modal-exp .mini img { width: 100%; height: 78px; object-fit: contain; }
    #modal-exp .mini-mold { position: relative; width: 100%; aspect-ratio: 4 / 5; border-radius: 7px; background: radial-gradient(circle, #351b42, #160a1e); display: flex; align-items: center; justify-content: center; overflow: hidden; margin-bottom: 4px; }
    #modal-exp .mini-mold img.sp { width: 84%; height: 84%; object-fit: contain; z-index: 1; }
    #modal-exp .mini-mold img.ov { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: fill; pointer-events: none; z-index: 2; }
    #modal-exp .exp-card.modo-cena { position: relative; width: min(1080px, 99vw); height: min(630px, calc(100dvh - 10px)); max-height: calc(100dvh - 10px); padding: 0; border-radius: 14px; overflow: hidden; background: #140c1d; }
    #modal-exp .exp-card.modo-cena > .modal-head { position: absolute !important; top: 9px !important; right: 10px !important; z-index: 25; margin: 0 !important; padding: 0 !important; width: auto !important; min-height: 0 !important; background: transparent !important; border: 0 !important; box-shadow: none !important; }
    #modal-exp .exp-card.modo-cena > .modal-head h3 { display: none; }
    #modal-exp .exp-card.modo-cena #exp-fechar { position: static !important; margin: 0 !important; width: 32px; height: 32px; min-width: 32px; min-height: 32px; padding: 0; font-size: 15px; line-height: 1; }
    #modal-exp .exp-card.modo-cena > .exp-abas { display: none; }
    #modal-exp .exp-card.modo-cena > .exp-corpo { padding: 0; display: flex; flex-direction: column; }
    #modal-exp .exp-card.modo-refugio > .exp-corpo { overflow: hidden; }
    #modal-exp:has(.exp-card.modo-refugio) { padding: 0 !important; background: #140c1d !important; align-items: stretch; justify-content: stretch; }
    #modal-exp .exp-card.modo-refugio { width: 100vw !important; max-width: 100vw !important; height: 100dvh !important; max-height: 100dvh !important; border-radius: 0 !important; margin: 0 !important; }
    #modal-exp .ref-cena { position: relative; flex: 1 1 auto; min-height: 0; width: 100%; height: 100%; background: #171325 url('../../../assets/confusion/interface/descanso-v1/nebulimperatriz-galho-poster.webp') 66% 36% / cover no-repeat; overflow: hidden; display: flex; flex-direction: column; justify-content: space-between; }
    #modal-exp .ref-cena::before { content: ''; position: absolute; inset: 0; background: linear-gradient(180deg, rgba(16,9,24,.46) 0%, rgba(16,9,24,0) 24%, rgba(16,9,24,0) 68%, rgba(12,7,18,.78) 100%); pointer-events: none; z-index: 1; }
    #modal-exp .ref-topo { position: relative; z-index: 8; display: flex; justify-content: space-between; align-items: flex-start; gap: 8px; padding: 10px 54px 4px 12px; }
    #modal-exp .ref-cena:has(.ref-olho) .ref-topo { padding-right: 104px; }
    #modal-exp .ref-video { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; object-position: 66% 36%; pointer-events: none; visibility: hidden; }
    #modal-exp .ref-cena.ref-cinematica-pronta > .ref-video { visibility: visible; }
    #modal-exp .ref-som { position: absolute; top: 54px; right: 10px; z-index: 24; min-height: 44px; padding: 0 12px; border: 1px solid #dac1f1a6; border-radius: 15px; background: #201c36e6; color: #f7edff; cursor: pointer; font: inherit; font-size: 12px; }
    #modal-exp .ref-som[hidden],
    #modal-exp.aberto .ref-cena:has(.ref-pop) > .ref-som { display: none; }
    body:has(#modal-exp.aberto .ref-cena .ref-pop) :is(#btn-tela-cheia-global, #estado-tela-cheia) {
      display: none !important;
    }
    #modal-exp .ref-som:focus-visible { outline: 2px solid #fff0ff; outline-offset: 2px; }
    #modal-exp .ref-olho { position: absolute; top: 5px; right: 52px; z-index: 24; width: 44px; height: 44px; display: grid; place-items: center; border: 1px solid #dac1f1a6; border-radius: 50%; background: #201c36e6; color: #f7edff; cursor: pointer; }
    #modal-exp .ref-olho:focus-visible { outline: 2px solid #fff0ff; outline-offset: 2px; }
    #modal-exp .ref-olho svg { width: 22px; height: 22px; fill: none; stroke: currentColor; stroke-width: 1.7; stroke-linecap: round; stroke-linejoin: round; }
    #modal-exp .ref-olho .ref-olho-risco { display: none; }
    #modal-exp.ref-sem-hud .ref-olho { right: 10px; background: #15152b80; }
    #modal-exp.ref-sem-hud .ref-olho-risco { display: block; }
    #modal-exp.ref-sem-hud .modo-refugio > .modal-head,
    #modal-exp.ref-sem-hud .ref-cena::before,
    #modal-exp.ref-sem-hud .ref-cena > :not(.ref-olho):not(.ref-video) { display: none !important; }
    body:has(#modal-exp.aberto.ref-sem-hud) :is(#btn-tela-cheia-global, #estado-tela-cheia) { display: none !important; }
    #modal-exp .ref-perfil { display: flex; align-items: center; gap: 8px; background: rgba(24,14,34,.82); border: 1px solid rgba(243,194,122,.45); border-radius: 999px; padding: 3px 12px 3px 4px; color: #fff3e7; cursor: pointer; text-align: left; }
    #modal-exp .ref-perfil img { width: 36px; height: 36px; border-radius: 50%; object-fit: cover; border: 1.5px solid #f3c27a; background: #1e1129; }
    #modal-exp .ref-perfil b { display: block; font-size: 12.5px; line-height: 1.15; color: #fde68a; }
    #modal-exp .ref-perfil small { display: block; font-size: 10.5px; opacity: .85; white-space: nowrap; }
    #modal-exp .ref-moedas { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; justify-content: flex-end; }
    #modal-exp .ref-pill { display: inline-flex; align-items: center; gap: 5px; background: rgba(24,14,34,.84); border: 1px solid rgba(243,194,122,.36); border-radius: 10px; padding: 5px 10px; font-size: 12px; font-weight: 700; color: #fff3e7; }
    #modal-exp .ref-btn-ico { width: 34px; height: 34px; display: inline-flex; align-items: center; justify-content: center; background: rgba(24,14,34,.86); border: 1.5px solid rgba(125,211,252,.55); border-radius: 10px; cursor: pointer; padding: 4px; }
    #modal-exp .ref-config { color:#fff0c8; font-size:19px; line-height:1; }
    #modal-exp .ref-btn-ico img { width: 22px; height: 22px; object-fit: contain; }
    #modal-exp .ref-titulo { position: absolute; left: 14px; top: 58px; z-index: 6; border-left: 3px solid #f3c27a; padding-left: 9px; text-shadow: 0 2px 8px rgba(0,0,0,.85); pointer-events: none; }
    #modal-exp .ref-titulo small { display: block; font-size: 11px; color: #fde68a; opacity: .92; letter-spacing: .3px; }
    #modal-exp .ref-titulo h4 { margin: 0; font-size: clamp(16px, 2.4vw, 24px); color: #fff7ed; font-family: Georgia, serif; }
    #modal-exp .ref-lado { position: absolute; left: 12px; top: 56%; transform: translateY(-50%); z-index: 8; display: grid; grid-template-columns: repeat(2, 68px); gap: 5px; }
    #modal-exp .ref-lado button { width: 68px; display: flex; flex-direction: column; align-items: center; gap: 2px; padding: 6px 3px; border-radius: 10px; background: rgba(26,15,36,.86); border: 1px solid rgba(243,194,122,.4); color: #fff3e7; font-size: 9.5px; font-weight: 700; cursor: pointer; line-height: 1.15; text-align: center; }
    #modal-exp .ref-lado button.destaque-modo { border-color: #f59e0b; background: rgba(66,34,20,.9); color: #fde68a; }
    #modal-exp .ref-lado img { width: 20px; height: 20px; object-fit: contain; }
    #modal-exp .energia-pill, .energia-pill-global { display: inline-flex; align-items: center; gap: 5px; background: rgba(24,14,34,.9); border: 1px solid rgba(56,189,248,.55); border-radius: 10px; padding: 4px 9px; font-size: 11.5px; font-weight: 700; color: #bae6fd; white-space: nowrap; }
    #modal-exp .energia-pill button { background: #0284c7; color: #fff; border: 0; border-radius: 6px; padding: 2px 6px; font-size: 10px; font-weight: 700; cursor: pointer; }
    #modal-exp .energia-pill small { font-weight: 500; opacity: .82; font-size: 10px; }
    @media (max-height: 430px) {
      #modal-exp .ref-lado { top: 56%; grid-template-columns: repeat(2, 62px); gap: 4px; }
      #modal-exp .ref-lado button { width: 62px; padding: 4px 2px; font-size: 9px; }
      #modal-exp .ref-lado img { width: 17px; height: 17px; }
    }
    #modal-exp .ref-palco { position: absolute; inset: clamp(122px, 23vh, 180px) clamp(22px, 5vw, 96px) clamp(62px, 14vh, 118px) clamp(154px, 16vw, 275px); z-index: 4; pointer-events: none; display: grid; grid-template-columns: repeat(var(--ref-vagas), minmax(0, 1fr)); gap: clamp(5px, 1.35vw, 22px); place-items: end center; }
    #modal-exp .ref-onirico { min-width: 0; width: 100%; height: min(100%, 39vh); display: flex; flex-direction: column; align-items: center; justify-content: flex-end; background: transparent; border: 0; padding: 0; cursor: pointer; pointer-events: auto; }
    #modal-exp .ref-sprite-wrap { position: relative; display: block; flex: 0 1 auto; width: 100%; max-width: 310px; height: calc((100% - 35px) * var(--ref-porte)); min-height: 0; overflow: hidden; }
    #modal-exp .ref-sprite-wrap img.ref-sprite { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: contain; object-position: center bottom; transform-origin: center bottom; }
    #modal-exp .ref-sprite-wrap::before { content: ''; position: absolute; left: 14%; right: 14%; bottom: 0; height: 9%; min-height: 8px; border-radius: 50%; background: radial-gradient(closest-side, rgba(0,0,0,.55), rgba(0,0,0,0)); pointer-events: none; }
    #modal-exp .ref-tag { flex: 0 0 auto; margin-top: 2px; padding: 2px 9px; max-width: 100%; box-sizing: border-box; border-radius: 7px; background: rgba(20,11,28,.82); border: 1px solid rgba(243,194,122,.4); color: #fff7ed; text-align: center; line-height: 1.15; white-space: nowrap; }
    #modal-exp .ref-tag b { display: block; font-size: 11.5px; overflow: hidden; text-overflow: ellipsis; }
    #modal-exp .ref-tag small { display: block; font-size: 9.5px; color: #fde68a; }
    #modal-exp .ref-rodape { position: relative; z-index: 9; display: flex; justify-content: space-between; align-items: flex-end; gap: 8px; padding: 6px 12px calc(9px + env(safe-area-inset-bottom, 0px)); }
    #modal-exp .ref-grupo { display: flex; align-items: stretch; gap: 4px; background: rgba(22,12,32,.86); border: 1px solid rgba(243,194,122,.32); border-radius: 12px; padding: 4px; backdrop-filter: blur(4px); }
    #modal-exp .ref-dock { min-width: 60px; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 2px; padding: 5px 8px; border-radius: 9px; background: transparent; border: 1px solid transparent; color: #f6e7d8; font-size: 10.5px; font-weight: 600; cursor: pointer; }
    #modal-exp .ref-dock img { width: 22px; height: 22px; object-fit: contain; }
    #modal-exp .ref-dock.destaque { background: rgba(243,164,88,.18); border-color: #f3a458; color: #fde68a; }
    #modal-exp .ref-dock.pri { background: linear-gradient(180deg, #b8793e, #7c4923); border-color: #fde68a; color: #fff7ed; font-weight: 700; }
    #modal-exp .ref-dock.ativo-on { border-color: #4ade80; color: #86efac; }
    #modal-exp .ref-dock[disabled] { opacity: .45; cursor: not-allowed; }
    @media (orientation: portrait) and (max-width: 600px) {
      #modal-exp .ref-cena, #modal-exp .ref-cena > .ref-video { background-position: 76% center; object-position: 76% center; }
      #modal-exp .ref-cena { display: grid; grid-template-columns: minmax(0, 3fr) minmax(0, 2fr); grid-template-rows: auto auto auto auto minmax(0, 1fr) auto; gap: 5px 6px; }
      #modal-exp .ref-topo { grid-area: 1 / 1 / 2 / -1; padding-bottom: 0; }
      #modal-exp .ref-titulo { position: relative; inset: auto; grid-area: 2 / 1 / 3 / -1; margin-inline: 8px; }
      #modal-exp .ref-rodape { grid-area: 6 / 1 / 7 / -1; flex-direction: column; align-items: stretch; gap: 3px; padding: 4px 8px calc(6px + env(safe-area-inset-bottom, 0px)); }
      #modal-exp .ref-grupo { width: 100%; box-sizing: border-box; gap: 2px; padding: 2px; }
      #modal-exp .ref-dock { flex: 1 1 0; min-width: 0; min-height: 44px; padding: 4px 1px; font-size: 9px; }
      #modal-exp .ref-dock img { width: 19px; height: 19px; }
      #modal-exp .ref-lado { position: relative; inset: auto; transform: none; grid-area: 3 / 1; margin-left: 8px; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 4px; }
      #modal-exp .ref-lado button { width: 100%; min-height: 44px; padding: 4px 2px; }
      #modal-exp .ref-som { top: auto; bottom: 115px; }
      #modal-exp .ref-cena > :is(.cw-guia-novo, .trilha-interativa) { position: relative; inset: auto; transform: none; grid-area: 4 / 1 / 5 / -1; max-width: none; margin-inline: 8px; }
      #modal-exp .ref-palco { position: relative; inset: auto; grid-area: 5 / 1 / 6 / -1; display: grid; grid-template-columns: minmax(0, 1fr); place-items: center; padding-inline: 8px; gap: 6px; }
      #modal-exp .ref-palco:has(> :nth-child(2)) { grid-template-columns: repeat(2, minmax(0, 1fr)); grid-auto-rows: minmax(0, 1fr); }
      #modal-exp .ref-palco .ref-onirico:last-child:nth-child(odd) { grid-column: 1 / -1; }
      #modal-exp .ref-palco .ref-onirico { position: static; transform: none; align-self: stretch; width: min(100%, 220px); height: 100%; min-height: 0; justify-content: flex-end; }
      #modal-exp .ref-palco .ref-sprite-wrap { flex: 1 1 0; width: calc(100% * var(--ref-porte)); max-width: calc(100% * var(--ref-porte)); height: auto; max-height: 100%; min-height: 0; }
      #modal-exp .ref-palco .ref-sprite-wrap img.ref-sprite { width: 100%; height: 100%; }
      #modal-exp .ref-palco .ref-tag { flex: 0 0 auto; margin-top: 0; }
    }

    #modal-exp .ref-pop { position: absolute; right: 12px; bottom: 72px; z-index: 15; width: min(310px, calc(100% - 24px)); background: rgba(24,13,34,.96); border: 1.5px solid #f3a458; border-radius: 12px; padding: 9px; box-shadow: 0 8px 24px rgba(0,0,0,.72); }
    #modal-exp .ref-pop.topo { bottom: auto; top: 54px; }
    @media (orientation: landscape) and (max-width: 576px) {
      /* O topo pode quebrar em duas linhas nestas telas; libere os Atalhos. */
      #modal-exp .ref-pop.topo:has([data-desc-ir="idle"]) { top: 76px; }
    }
    /* O botão global de tela cheia pode ocupar a ponta direita dos Atalhos. */
    #modal-exp .ref-pop.topo h5 { padding-inline-end: 42px; }
    #modal-exp .ref-pop h5 { margin: 0 0 6px; color: #fde68a; font-size: 12.5px; display: flex; justify-content: space-between; align-items: center; }
    #modal-exp .ref-guia-missoes p { margin: 0 0 8px; color: #fff3e7; font-size: 12px; line-height: 1.35; }
    #modal-exp .ref-guia-missoes .ref-pop-btn { min-height: 44px; }
    #modal-exp .ref-pop-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 5px; }
    #modal-exp .ref-pop-btn { display: flex; align-items: center; gap: 7px; padding: 7px 8px; border-radius: 8px; background: #2c1a3c; border: 1px solid #6b4a52; color: #fff3e7; font-size: 11.5px; font-weight: 600; cursor: pointer; text-align: left; }
    #modal-exp .ref-pop-btn img { width: 20px; height: 20px; object-fit: contain; flex: 0 0 20px; }
    #modal-exp .inv-v1 { display: flex; flex-direction: column; gap: 8px; padding: 8px 10px 10px; background: #170e22; }
    #modal-exp .inv-topo { display: flex; align-items: center; justify-content: space-between; gap: 8px; flex-wrap: wrap; padding-right: 48px; }
    #modal-exp .inv-topo-esq { display: flex; align-items: center; gap: 8px; }
    #modal-exp .inv-topo-esq h4 { margin: 0; font-size: clamp(16px, 2.3vw, 22px); color: #fde68a; font-family: Georgia, serif; }
    #modal-exp .inv-grid { display: grid; grid-template-columns: 142px 1fr; gap: 10px; align-items: stretch; }
    #modal-exp .inv-rail { display: flex; flex-direction: column; gap: 7px; }
    #modal-exp .inv-thumb { position: relative; width: 100%; height: 78px; border-radius: 10px; overflow: hidden; border: 2px solid #52335c; background: #20122c; padding: 0; cursor: pointer; text-align: left; color: #fff7ed; display: grid; grid-template-rows: minmax(0, 1fr) auto; }
    #modal-exp .inv-thumb.ativo { border-color: #f3c27a; box-shadow: 0 0 0 2px rgba(243,194,122,.28); }
    #modal-exp .inv-thumb img { width: 100%; height: 100%; object-fit: contain; display: block; }
    #modal-exp .inv-thumb span { padding: 3px 7px; font-size: 11.5px; font-weight: 700; background: linear-gradient(transparent, rgba(16,8,24,.92)); }
    #modal-exp .inv-main { display: flex; flex-direction: column; gap: 7px; min-width: 0; }
    #modal-exp .inv-stage { position: relative; border-radius: 11px; border: 1.5px solid #c27848; overflow: hidden; background: #140b1e url('../../../assets/confusion/interface/invocacao-v1/palco-adventurer.webp') center 45% / cover no-repeat; min-height: 295px; display: flex; flex-direction: column; justify-content: space-between; padding: 10px 12px 8px; }
    #modal-exp .inv-stage.capa-modo { background-image: none; background-color: #100818; padding: 6px; justify-content: center; align-items: center; }
    #modal-exp .inv-stage::before { content: ''; position: absolute; inset: 0; background: linear-gradient(180deg, rgba(16,8,24,.66) 0%, rgba(16,8,24,0) 32%, rgba(16,8,24,.18) 72%, rgba(14,7,22,.82) 100%); pointer-events: none; z-index: 1; }
    #modal-exp .inv-stage.capa-modo::before { display: none; }
    #modal-exp .inv-capa-full { width: 100%; height: 280px; object-fit: contain; display: block; border-radius: 8px; }
    #modal-exp .inv-stage-head { position: relative; z-index: 3; display: flex; justify-content: space-between; align-items: flex-start; gap: 8px; }
    #modal-exp .inv-stage-head small { display: block; font-size: 10.5px; color: #fde68a; opacity: .9; }
    #modal-exp .inv-stage-head b { font-size: clamp(16px, 2.2vw, 22px); color: #fff7ed; font-family: Georgia, serif; text-shadow: 0 2px 8px #000; }
    #modal-exp .inv-cadencias { padding: 7px 8px 8px; border: 1px solid rgba(243,194,122,.32); border-radius: 10px; background: rgba(20,12,32,.82); }
    #modal-exp .inv-cadencias h5 { margin: 0 0 6px; color: #fde68a; font-size: 12px; }
    #modal-exp .inv-cadencia-grade { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 7px; }
    #modal-exp .inv-cadencia-arte { min-width: 0; overflow: hidden; margin: 0; border: 1px solid rgba(243,194,122,.36); border-radius: 8px; background: #170e22; }
    #modal-exp .inv-cadencia-arte img { display: block; width: 100%; aspect-ratio: 16 / 9; object-fit: contain; }
    #modal-exp .inv-cadencia-arte figcaption { padding: 4px 6px; color: #fff3e7; font-size: 10.5px; font-weight: 700; line-height: 1.2; text-align: center; }
    #modal-exp .inv-elenco { position: relative; z-index: 3; display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 6px; align-items: end; margin-top: auto; padding-top: 6px; }
    #modal-exp .inv-ator { display: flex; flex-direction: column; align-items: center; justify-content: flex-end; min-width: 0; }
    #modal-exp .inv-ator img { width: 100%; height: 158px; object-fit: contain; object-position: center bottom; filter: drop-shadow(0 6px 8px rgba(0,0,0,.72)); }
    #modal-exp .inv-ator.centro img { height: 192px; }
    #modal-exp .inv-ator-info { width: 100%; text-align: center; background: rgba(20,10,28,.82); border: 1px solid rgba(243,194,122,.28); border-radius: 7px; padding: 3px 4px; margin-top: 2px; line-height: 1.18; }
    #modal-exp .inv-ator-info b { display: block; font-size: 11px; color: #fff7ed; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    #modal-exp .inv-ator-info span { font-size: 9.5px; }
    #modal-exp .inv-bar { display: flex; align-items: center; justify-content: space-between; gap: 8px; flex-wrap: wrap; background: rgba(28,16,40,.92); border: 1px solid #6b4a52; border-radius: 10px; padding: 7px 10px; }
    #modal-exp .inv-shiny-chance { margin:0; padding:3px 7px; color:#ffe5ab; font-size:11px; white-space:normal; }
    #modal-exp .inv-marcos { display: flex; align-items: center; gap: 5px; flex-wrap: wrap; font-size: 11.5px; }
    #modal-exp .inv-marco { background: #190e24; border: 1px solid #8a6b52; border-radius: 6px; padding: 3px 7px; font-size: 11px; }
    #modal-exp .inv-acoes { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }
    #modal-exp .inv-res { display: grid; grid-template-columns: repeat(auto-fill, minmax(104px, 1fr)); gap: 7px; margin-top: 6px; }
    #modal-exp .inv-extra { padding: 0 10px 10px; }
    /* No banner, a silhueta deve ficar acima dos ornamentos opacos. */
    #modal-exp .inv-extra .grade:has(> .inv-elenco-carta) { grid-template-columns:repeat(5,minmax(0,1fr)); gap:clamp(5px,1.05vw,12px); }
    #modal-exp .inv-elenco-carta { min-width:0; cursor:default; border:1px solid transparent; border-radius:9px; background:linear-gradient(#31203d,#171221); color:#fff6fa; overflow-wrap:anywhere; }
    #modal-exp .inv-elenco-carta .mini-mold { aspect-ratio:4/5; border-radius:6px; isolation:isolate; background:radial-gradient(ellipse,#443456,#20142b 78%); }
    #modal-exp .inv-elenco-carta .mini-mold img.sp { position:absolute; inset:14% 13%; width:74%; height:72%; object-fit:contain; z-index:3; }
    #modal-exp .inv-elenco-carta .mini-mold img.ov { z-index:2; }
    #modal-exp .inv-elenco-nome { display:block; font-size:clamp(12px,1.2vw,16px); line-height:1.18; }
    @media(max-width:670px) { #modal-exp .inv-extra .grade:has(> .inv-elenco-carta) { grid-template-columns:repeat(3,minmax(0,1fr)); } }
    @media(max-width:450px) { #modal-exp .inv-extra .grade:has(> .inv-elenco-carta) { grid-template-columns:repeat(2,minmax(0,1fr)); } }
    #modal-exp .eq-arena { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 8px; align-items: stretch; padding: 10px; border-radius: 10px; background: linear-gradient(rgba(14,8,22,.45), rgba(14,8,22,.65)), center / cover no-repeat; margin: 6px 0; }
    #modal-exp .eq-vaga { position: relative; width: 100%; min-width: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; background: rgba(20,10,28,.82); border: 2px solid #8a6b52; border-radius: 10px; color: #fff3e7; font: 600 10.5px system-ui; padding: 6px 4px; touch-action: none; cursor: pointer; }
    #modal-exp .eq-vaga .mini-mold { width: min(82px, 100%); height: auto; aspect-ratio: 4 / 5; margin-bottom: 3px; }
    #modal-exp .eq-vaga.vazia { min-height: 112px; justify-content: center; border: none; background: url('../../../assets/confusion/interface/menus-v1/equipe/vaga-vazia.png') center / 100% 100% no-repeat; }
    #modal-exp .eq-vaga.sel { border: none; background: url('../../../assets/confusion/interface/menus-v1/equipe/vaga-selecionada.png') center / 100% 100% no-repeat; }
    #modal-exp .eq-col.sel { outline: 3px solid #fb923c; border-style: solid; }
    #modal-exp .eq-filtros { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 4px 6px; margin-bottom: 7px; }
    #modal-exp .eq-filtros label { display: grid; gap: 2px; min-width: 0; font-size: 13px; }
    #modal-exp .eq-filtros select { width: 100%; min-width: 0; min-height: 40px; padding: 4px 7px; background: #251633; color: #fff3e7; border: 1px solid #82674e; border-radius: 6px; font-size: 13px; }
    #modal-exp .equipe-pocoes { margin-top: 8px; padding: 8px; border: 1px solid rgba(125,211,252,.4); border-radius: 9px; background: rgba(12,18,36,.82); }
    #modal-exp .equipe-pocoes h5 { margin: 0 0 4px; color: #fde68a; font-size: 12px; }
    #modal-exp .equipe-pocoes p { margin: 0 0 6px; font-size: 11px; }
    #modal-exp .eq-sheet { display:grid; grid-template-columns:minmax(164px, .78fr) minmax(300px, 1.55fr) minmax(220px, .92fr); gap:10px; min-height:0; height:100%; }
    #modal-exp[data-tela="equipe"] .eq-sheet.eq-palco-ficha { grid-template-columns:clamp(128px,20vw,255px) minmax(0,1fr) clamp(162px,25vw,335px); gap:0; padding:0 clamp(5px,1vw,16px) 7px; box-sizing:border-box; }
    #modal-exp .eq-palco-ficha .eq-sheet-left, #modal-exp .eq-palco-ficha .eq-sheet-roster { padding:clamp(7px,1.15vw,18px); border-radius:0; background:linear-gradient(155deg,#1a121be8,#120c16f5); box-shadow:none; }
    #modal-exp .eq-palco-ficha .eq-sheet-left { border-right:1px solid #c9a16855; }
    #modal-exp .eq-palco-ficha .eq-sheet-roster { border-left:1px solid #c9a16855; }
    #modal-exp .eq-palco-ficha .eq-ident { display:block; margin:0 0 4px; line-height:1.3; color:#edc8ab; overflow-wrap:anywhere; }
    #modal-exp .eq-palco-ficha .eq-sheet-left h3 { margin:0; color:#fff0d6; line-height:1.1; overflow-wrap:anywhere; }
    #modal-exp .eq-palco-ficha .eq-nivel-destaque { color:#ffcd77; font-size:clamp(15px,2.2vw,24px); font-weight:750; margin-top:8px; }
    #modal-exp .eq-palco-ficha .eq-medidor-xp { display:block; width:100%; height:5px; margin:4px 0 9px; appearance:none; border:0; background:#37242d; border-radius:6px; overflow:hidden; }
    #modal-exp .eq-palco-ficha .eq-medidor-xp::-webkit-progress-bar { background:#37242d; }
    #modal-exp .eq-palco-ficha .eq-medidor-xp::-webkit-progress-value { background:#e5b56b; }
    #modal-exp .eq-palco-ficha .eq-medidor-xp::-moz-progress-bar { background:#e5b56b; }
    #modal-exp .eq-palco-ficha .eq-sheet-stat { margin:0; padding:4px 1px; border:0; border-bottom:1px solid #d4a46928; border-radius:0; background:none; color:#f6e8dd; }
    #modal-exp .eq-palco-ficha .eq-bonus summary { cursor:pointer; color:#e5c695; padding-block:4px; }
    #modal-exp .eq-palco-ficha .eq-sheet-stage { min-height:0; grid-template-columns:clamp(36px,5.7vw,76px) minmax(0,1fr) clamp(36px,5.7vw,76px); grid-template-rows:minmax(0,1fr) auto; padding:6px 8px; }
    #modal-exp .eq-palco-ficha .eq-sheet-art { min-height:0; overflow:hidden; align-self:stretch; }
    #modal-exp[data-tela="equipe"] .eq-palco-ficha .eq-sheet-art > :is(img,video) { position:absolute; inset:auto; left:0; bottom:0; width:100%; height:100%; max-height:none; max-width:none; transform:none; object-fit:contain; object-position:center bottom; }
    #modal-exp .eq-palco-ficha .eq-sheet-art > video { visibility:hidden; }
    #modal-exp .eq-palco-ficha .eq-sheet-art > [hidden] { display:none !important; }
    #modal-exp .eq-palco-ficha .eq-sheet-art[data-eq-animando="1"] > img { visibility:hidden; }
    #modal-exp .eq-palco-ficha .eq-sheet-art[data-eq-animando="1"] > video { visibility:visible; }
    #modal-exp .eq-palco-ficha .eq-gear { width:100%; }
    #modal-exp .eq-palco-ficha .eq-gear-col { gap:3px; }
    #modal-exp .eq-palco-ficha .eq-sheet-controls { gap:5px; padding:4px 1px 1px; border-top:1px solid #cba46b66; }
    #modal-exp[data-tela="equipe"] .eq-palco-ficha .eq-sheet-action > button { min-height:40px; font-size:clamp(10px,1.2vw,13px); }
    #modal-exp .eq-palco-ficha .eq-sheet-roster .eq-col { border:1px solid #c4a17135; background:linear-gradient(90deg,#281c2fcf,#211622e8); }
    #modal-exp .eq-palco-ficha .eq-sheet-roster .eq-col.em-foco { border-color:#8bd3ee; background:linear-gradient(90deg,#25516a,#1d2d45); }
    #modal-exp .eq-palco-ficha .eq-col-focus:focus-visible, #modal-exp .eq-palco-ficha .eq-sheet-action > button:focus-visible { outline:2px solid #ffe0a6; outline-offset:1px; }
    #modal-exp:has(.eq-sheet) { padding:0 !important; align-items:stretch !important; justify-content:stretch !important; }
    #modal-exp:has(.eq-sheet) > .exp-card { width:100vw !important; max-width:none !important; height:100dvh !important; max-height:100dvh !important; margin:0 !important; border-radius:0 !important; background:url('../../../assets/confusion/interface/menus-v1/equipe/fundo-ficha-16x9.webp') center/cover no-repeat; }
    #modal-exp .exp-card:has(.eq-sheet) > .exp-corpo { max-width:none; width:100%; min-height:0; padding:0; overflow:hidden; }
    #modal-exp .equipe-layout:has(.eq-sheet) { display:block; height:100%; min-height:0; }
    #modal-exp .equipe-layout:has(.eq-sheet) > .bl:first-child { display:none !important; }
    #modal-exp:has(.eq-sheet) > .exp-card { border:0 !important; box-shadow:none !important; }
    #modal-exp .eq-sheet-panel { min-width:0; min-height:0; padding:10px; border:0; border-radius:12px; background:linear-gradient(155deg,rgba(22,14,35,.94),rgba(9,7,20,.97)); box-shadow:0 8px 22px #0007; }
    #modal-exp .eq-sheet-left { overflow:auto; }
    #modal-exp .eq-sheet-left h3 { margin:0 0 2px; color:#ffe3a1; font-size:clamp(17px,2vw,25px); }
    #modal-exp .eq-sheet-left .eq-ident { color:#e8d4c2; font-size:11px; margin:0 0 8px; }
    #modal-exp .eq-sheet-stat { display:flex; justify-content:space-between; align-items:center; padding:5px 7px; margin:4px 0; border-radius:7px; background:linear-gradient(90deg,#37213dcc,#171023cc); border-left:2px solid #d7a65b; font-size:11px; }
    #modal-exp .eq-sheet-stat b { color:#fff1c9; font-variant-numeric:tabular-nums; }
    #modal-exp .eq-bonus { color:#b8e6d1; font-size:10.5px; line-height:1.35; margin-top:7px; }
    #modal-exp .eq-sheet-stage { position:relative; display:grid; grid-template-columns:72px minmax(0,1fr) 72px; grid-template-rows:minmax(0,1fr) auto auto; align-items:center; overflow:hidden; min-height:360px; background:transparent; box-shadow:none; }
    #modal-exp .eq-sheet-stage::before { content:''; position:absolute; inset:0; background:transparent; pointer-events:none; }
    #modal-exp .eq-sheet-art { z-index:1; min-width:0; height:100%; min-height:300px; display:flex; align-items:center; justify-content:center; }
    #modal-exp .eq-sheet-art { position:relative; }
    #modal-exp .eq-sheet-art img, #modal-exp .eq-sheet-art video { width:190%; height:100%; max-width:none; max-height:min(82vh,700px); object-fit:contain; object-position:center bottom; }
    #modal-exp img[data-ref-espelhar="1"] { scale:-1 1; }
    #modal-exp .eq-sheet-art img[data-idle-sementil] { width:100%; max-width:100%; object-position:center; }
    #modal-exp .eq-sheet-art video { position:absolute; left:50%; top:0; margin:0; transform:translateX(-50%); }
    #modal-exp .eq-gear-col { position:relative;z-index:2; display:flex; flex-direction:column; justify-content:space-evenly; gap:8px; height:100%; }
    #modal-exp .eq-gear { display:grid; place-items:center; gap:2px; width:68px; min-height:66px; padding:5px 3px; color:#f8ebd9; border:1px solid #b98e5e; border-radius:10px; background:linear-gradient(145deg,#352441ed,#120d1def); box-shadow:0 3px 12px #0009,inset 0 0 12px #f6d09513; font-size:9px; text-align:center; cursor:pointer; }
    #modal-exp .eq-gear-wrap { display:grid; gap:3px; justify-items:center; }
    #modal-exp .eq-gear-mini-acoes { display:flex; gap:3px; }
    #modal-exp .eq-gear-mini { min-height:22px; padding:1px 6px; font-size:9px; border-radius:6px; }
    #modal-exp .eq-gear img { width:28px; height:28px; object-fit:contain; filter:drop-shadow(0 2px 3px #000b); }
    #modal-exp .eq-gear b { color:#ffe3a1; font-size:10px; }
    #modal-exp .eq-gear-foot { grid-column:1/-1; display:flex; justify-content:center; gap:8px; padding:3px 0 0; z-index:2; }
    #modal-exp .eq-gear-foot .eq-gear { width:auto; min-height:30px; display:flex; flex-direction:row; gap:5px; padding:3px 7px; font-size:8px; }
    #modal-exp .eq-gear-foot .eq-gear img { width:18px; height:18px; }
    #modal-exp .eq-sheet-controls { grid-column:1/-1; position:relative; z-index:4; display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); gap:6px; align-items:stretch; padding:5px 2px 0; }
    #modal-exp .eq-sheet-action { min-width:0; display:flex; flex-direction:column; gap:2px; text-align:center; }
    #modal-exp .eq-sheet-action > button { min-height:35px; padding:4px 5px; border:1px solid rgba(240,198,136,.5); border-radius:8px; background:linear-gradient(145deg,#493221,#23172a); color:#fff2d8; font:700 11px system-ui; cursor:pointer; }
    #modal-exp .eq-sheet-action > button:hover { border-color:#ffe2a5; background:linear-gradient(145deg,#66482b,#34213d); }
    #modal-exp .eq-sheet-action small { display:block; min-height:1.2em; color:#dfd3c7; font-size:8px; line-height:1.2; overflow-wrap:anywhere; }
    #modal-exp .eq-level-menu { position:absolute; left:2px; bottom:calc(100% + 6px); width:min(270px,100%); padding:7px; border:1px solid rgba(240,198,136,.42); border-radius:9px; background:rgba(18,12,27,.98); box-shadow:0 6px 20px #000c; }
    #modal-exp .eq-level-menu[hidden] { display:none; }
    #modal-exp .eq-level-menu b { display:block; margin-bottom:4px; color:#ffe3a1; font-size:10px; }
    #modal-exp .eq-level-potions { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:4px; }
    #modal-exp .eq-level-potions button { min-width:0; padding:4px 5px; font-size:9px; white-space:normal; }
    #modal-exp .eq-pocao-lote { display:grid; grid-template-columns:minmax(0,1fr) auto; gap:3px 5px; align-items:end; padding:4px; border:1px solid #9476a457; border-radius:6px; }
    #modal-exp .eq-pocao-lote > b, #modal-exp .eq-pocao-lote > small { grid-column:1 / -1; overflow-wrap:anywhere; }
    #modal-exp .eq-pocao-lote label { min-width:0; font-size:9px; }
    #modal-exp .eq-pocao-lote input { box-sizing:border-box; width:100%; min-width:0; display:block; margin-top:2px; color:#fff3e7; background:#20132d; border:1px solid #a786b7; border-radius:4px; padding:3px; font-size:16px; }
    #modal-exp .eq-sheet-roster { display:flex; flex-direction:column; }
    #modal-exp .eq-sheet-roster h4 { margin:0 0 7px; color:#ffe3a1; }
    #modal-exp .eq-sheet-roster .eq-filtros { grid-template-columns:1fr 1fr; }
    #modal-exp .eq-sheet-roster-list { overflow:auto; min-height:0; display:flex; flex-direction:column; gap:5px; padding:2px 3px 4px; }
    #modal-exp .eq-sheet-roster .eq-col { display:grid; grid-template-columns:minmax(0,1fr) auto; align-items:center; gap:5px; min-height:58px; padding:3px 5px; }
    #modal-exp .eq-sheet-roster .eq-col-focus { min-width:0; display:grid; grid-template-columns:48px minmax(0,1fr); align-items:center; text-align:left; gap:7px; padding:2px; border:0; background:transparent; color:inherit; cursor:pointer; }
    #modal-exp .eq-sheet-roster .eq-col-ficha { min-height:34px; padding:3px 6px; font-size:9px; }
    #modal-exp .eq-sheet-roster .eq-col .mini-mold { width:46px; height:54px; aspect-ratio:auto; margin:0; }
    #modal-exp .marca-elemento { display:inline-flex; align-items:center; gap:4px; vertical-align:middle; }
    #modal-exp :is(.marca-elemento, .formacao-pane button) .icone-elemento {
      width:17px; height:17px; display:inline-block; object-fit:contain; flex:none;
    }
    #modal-exp .ref-tag .icone-elemento { width:16px; height:16px; }
    #modal-exp .eq-sheet-roster .eq-col .eq-roster-info { min-width:0; line-height:1.25; }
    #modal-exp .eq-sheet-roster .eq-col b { display:block; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
    #modal-exp .eq-sheet-roster .eq-col small { font-size:9px; }
    #modal-exp .eq-form-compact { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:4px; margin-top:5px; }
    #modal-exp .eq-form-compact .eq-vaga { min-height:58px; padding:3px 2px; font-size:8px; }
    #modal-exp .eq-form-compact .eq-vaga .mini-mold { width:34px; margin:0 auto 2px; }
    #modal-exp .eq-form-compact .eq-vaga.vazia { min-height:58px; }
    @media (orientation:landscape) and (max-height:500px) {
      #modal-exp[data-tela="equipe"] .equipe-layout:has(.eq-sheet) { display:block; height:100%; min-height:0; }
      #modal-exp[data-tela="equipe"] .equipe-layout > .bl:first-child { display:none !important; }
      #modal-exp[data-tela="equipe"] .eq-sheet { height:100%; grid-template-columns:minmax(150px,.76fr) minmax(270px,1.45fr) minmax(205px,.92fr); gap:6px; }
      #modal-exp[data-tela="equipe"] .eq-sheet-panel { padding:6px; }
      #modal-exp[data-tela="equipe"] .eq-sheet-controls { gap:4px; padding-top:4px; }
      #modal-exp[data-tela="equipe"] .eq-sheet-action > button { min-height:31px; padding:3px 2px; font-size:10px; }
      #modal-exp[data-tela="equipe"] .eq-sheet-action small { font-size:7.5px; }
      #modal-exp[data-tela="equipe"] .eq-level-menu { width:min(240px,100%); }
      #modal-exp[data-tela="equipe"] .eq-sheet-stage { min-height:0; }
      #modal-exp[data-tela="equipe"] .eq-sheet-art { min-height:0; }
      #modal-exp[data-tela="equipe"] .eq-sheet-art img:not([data-idle-sementil]) { height:100%; max-height:calc(100dvh - 105px); transform:scale(1.35); transform-origin:center bottom; }
      #modal-exp[data-tela="equipe"] .eq-sheet-art video { top:10px; height:100%; max-height:calc(100dvh - 105px); transform:translateX(-50%) scale(1.1); transform-origin:center bottom; }
      #modal-exp[data-tela="equipe"] .eq-gear { width:54px; min-height:43px; padding:2px; gap:1px; font-size:8px; }
      #modal-exp[data-tela="equipe"] .eq-gear img { width:20px; height:20px; }
      #modal-exp[data-tela="equipe"] .eq-gear b { font-size:9px; }
      #modal-exp[data-tela="equipe"] .eq-sheet-left h3 { font-size:16px; }
      #modal-exp[data-tela="equipe"] .eq-sheet-left .eq-ident { font-size:10px; line-height:1.15; margin-bottom:4px; }
      #modal-exp[data-tela="equipe"] .eq-sheet-stat { padding:2px 5px; margin:2px 0; font-size:10px; }
      #modal-exp[data-tela="equipe"] .eq-bonus { margin-top:4px; font-size:9.5px; line-height:1.2; }
      #modal-exp[data-tela="equipe"] .eq-sheet-roster .eq-filtros { display:flex; flex-wrap:nowrap; gap:4px; overflow-x:auto; overscroll-behavior-x:contain; padding-bottom:3px; margin-bottom:4px; }
      #modal-exp[data-tela="equipe"] .eq-sheet-roster .eq-filtros label { flex:0 0 76px; font-size:9px; }
      #modal-exp[data-tela="equipe"] .eq-sheet-roster .eq-filtros select { min-height:27px; padding:2px 3px; font-size:9px; }
      #modal-exp[data-tela="equipe"] .eq-sheet-roster .eq-filtros::after { content:'›'; position:sticky; right:0; align-self:end; flex:0 0 12px; margin-left:-12px; padding:3px 0; color:#ffe3a1; background:linear-gradient(90deg,transparent,#21172cee 55%); text-align:center; pointer-events:none; }
      #modal-exp[data-tela="equipe"] .eq-sheet-roster .eq-col { min-height:49px; }
      #modal-exp[data-tela="equipe"] .eq-sheet-roster .eq-col-focus { grid-template-columns:40px minmax(0,1fr); }
      #modal-exp[data-tela="equipe"] .eq-sheet-roster .eq-col .mini-mold { width:38px; height:44px; }
    }
    @media (orientation: landscape) and (max-height: 500px) {
      #modal-exp[data-tela="equipe"] .equipe-layout:has(.equipe-formacao) { display: grid; grid-template-columns: minmax(0, 1.3fr) minmax(0, 1fr); gap: 5px; align-items: start; }
      #modal-exp[data-tela="equipe"] .equipe-layout > .bl:first-child { grid-column: 1 / -1; padding: 4px 8px; margin: 0; }
      #modal-exp[data-tela="equipe"] .equipe-formacao, #modal-exp[data-tela="equipe"] .equipe-colecao { min-width: 0; padding: 5px 7px; margin: 0; }
      #modal-exp[data-tela="equipe"] .equipe-formacao p { font-size: 10px; line-height: 1.15; }
      #modal-exp[data-tela="equipe"] .eq-arena { padding: 4px; gap: 4px; margin: 3px 0; }
      #modal-exp[data-tela="equipe"] .eq-vaga { min-width: 0; padding: 3px 2px; font-size: 9px; overflow-wrap: anywhere; }
      #modal-exp[data-tela="equipe"] .eq-vaga .mini-mold { width: 38px; }
      #modal-exp[data-tela="equipe"] .eq-vaga.vazia { min-height: 68px; }
      #modal-exp[data-tela="equipe"] .equipe-colecao .grade { grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 4px; }
      #modal-exp[data-tela="equipe"] .eq-col { min-width: 0; font-size: 9px; padding: 3px; overflow-wrap: anywhere; }
      #modal-exp[data-tela="equipe"] .eq-col .mini-mold { max-width: 50px; margin: 0 auto 2px; }
    }

    @media (orientation: portrait) and (max-width: 600px) {
      #modal-exp[data-tela="equipe"] .grade { grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 5px; }
      #modal-exp[data-tela="equipe"] .eq-col { min-width: 0; padding: 4px; font-size: 10px; overflow-wrap: anywhere; }
      #modal-exp[data-tela="equipe"] .eq-col .mini-mold { max-width: 65px; margin: 0 auto 3px; }
      #modal-exp[data-tela="equipe"] .eq-arena { gap: 4px; padding: 6px; }
      #modal-exp[data-tela="equipe"] .eq-vaga { padding: 4px 2px; font-size: 10px; overflow-wrap: anywhere; }
      #modal-exp[data-tela="equipe"] .eq-vaga .mini-mold { width: min(60px, 100%); }
      #modal-exp[data-tela="equipe"] .eq-vaga.vazia { min-height: 92px; }
    }

    /* A Equipe é uma ficha de leitura. Formação tem controles próprios. */
    #modal-exp[data-equipe-elemento] > .exp-card { padding:env(safe-area-inset-top,0px) env(safe-area-inset-right,0px) env(safe-area-inset-bottom,0px) env(safe-area-inset-left,0px); background:
      linear-gradient(90deg,#080912b9 0%,#0b11212e 38%,#0a101928 66%,#0b101b9c 100%),
      linear-gradient(180deg,#0a0e1c3b,transparent 40%,#070d18aa 100%),
      radial-gradient(ellipse at 54% 49%,color-mix(in srgb,var(--eq-brilho,#87b6fa) 13%,transparent),color-mix(in srgb,var(--eq-fundo,#173351) 23%,transparent)),
      var(--eq-cenario,none) center/cover no-repeat,
      radial-gradient(ellipse at 52% 49%, var(--eq-fundo,#1f426b) 0, #090e1b 82%) !important; }
    #modal-exp[data-tela="equipe"] .exp-abas > button[role="tab"] { background:transparent !important; border:0 !important; border-image:none !important; border-radius:0; box-shadow:none; text-shadow:none; position:relative; font:600 clamp(13px,1.28vw,19px)/1 Georgia,serif; min-height:36px; padding:4px 12px; color:#e7d4c0; }
    #modal-exp[data-tela="equipe"] .exp-abas > button[role="tab"] + button { border-left:1px solid #d7b47558 !important; }
    #modal-exp[data-tela="equipe"] .exp-abas > button[role="tab"][aria-selected="true"] { color:#ffe5a9; box-shadow:inset 0 -2px #dabe84; }
    #modal-exp[data-tela="equipe"] .exp-abas > button[role="tab"]:focus-visible { outline:2px solid #8bd7ff; outline-offset:-2px; }
    /* Aba Domadores: o fundo do salão é claro e sem a faixa escura do Santuário; título e abas ganham sombra para continuarem legíveis. */
    #modal-exp[data-tela="equipe"]:not([data-equipe-elemento]) :is(#exp-titulo, .exp-abas > button[role="tab"]) { text-shadow:0 1px 2px #000, 0 0 6px #000e, 0 0 14px #000c; }
    #modal-exp[data-equipe-elemento] > .exp-card > :is(.modal-head,.exp-abas) { background:#090d17d9; max-width:none; }
    #modal-exp[data-equipe-elemento] > .exp-card > .modal-head { margin:0; padding:5px clamp(8px,2vw,30px); border-bottom:1px solid #d3b58247; }
    #modal-exp[data-equipe-elemento] #exp-titulo { font:700 clamp(19px,2.8vw,37px)/1.12 Georgia,serif; color:#f5d69e; }
    #modal-exp[data-equipe-elemento] > .exp-card > .exp-abas { margin:0 0 6px; padding-inline:clamp(8px,2vw,30px); flex-wrap:nowrap; }
    #modal-exp[data-tela="equipe"] .eq-sheet.eq-palco-leitura { grid-template-columns:clamp(130px,24vw,385px) minmax(0,1fr) clamp(150px,22vw,345px); gap:clamp(4px,1vw,14px); padding:0 clamp(7px,2vw,28px) clamp(7px,2vw,28px); }
    #modal-exp .eq-palco-leitura { --eq-dourado:#e8c082; --eq-linha:#b89563a0; }
    #modal-exp .eq-sheet.eq-palco-leitura :is(.eq-sheet-left,.eq-sheet-roster) { background:linear-gradient(165deg,#121421ef,#090a13e8); border:1px solid var(--eq-linha); box-shadow:inset 0 0 0 2px #1a172066,0 7px 20px #0006; border-radius:clamp(7px,1.25vw,18px); }
    #modal-exp .eq-palco-leitura .eq-sheet-stage { grid-template-columns:clamp(36px,5.35vw,72px) minmax(0,1fr) clamp(36px,5.35vw,72px); grid-template-rows:minmax(0,1fr) auto; align-items:stretch; gap:0; padding-inline:0; }
    #modal-exp .eq-palco-leitura .eq-sheet-stage::before { inset:8% 2% 0; background:radial-gradient(ellipse at 50% 56%,color-mix(in srgb, var(--eq-brilho,#789fdb) 28%, transparent),transparent 63%); }
    #modal-exp .eq-palco-leitura .eq-sheet-stage .eq-gear-col { align-self:center; min-width:0; width:100%; display:grid; grid-template-columns:minmax(0,1fr); gap:clamp(5px,2.6vh,26px); justify-items:center; z-index:2; }
    #modal-exp .eq-palco-leitura .eq-sheet-stage .eq-gear { display:grid; place-items:center; width:min(100%,66px); min-width:0; box-sizing:border-box; min-height:0; aspect-ratio:1; border:1px solid #dab67d; border-radius:9px; background:linear-gradient(140deg,#24202c,#0d111b); box-shadow:inset 0 0 0 2px #ab74484d,0 2px 8px #0009; padding:3px; }
    #modal-exp .eq-palco-leitura .eq-classe-acoes {
      display:grid; grid-template-columns:minmax(0,1fr) auto; align-items:center; gap:5px; margin-bottom:4px;
    }
    #modal-exp .eq-palco-leitura .eq-classe-acoes .eq-ident { margin:0; }
    #modal-exp .eq-classe-acoes .eq-gear-auto {
      min-height:36px; max-width:100%; padding:3px 6px; color:#fff3df;
      font-size:clamp(9px,1.15vw,13px); white-space:normal; justify-self:end;
    }
    @media (pointer:coarse) { #modal-exp .eq-classe-acoes .eq-gear-auto { min-height:44px; } }
    #modal-exp .eq-palco-leitura .eq-sheet-stage .eq-gear[data-vazio="true"] img { opacity:.48; }
    #modal-exp .eq-palco-leitura .eq-sheet-stage .eq-gear img { width:70%; height:70%; object-fit:contain; }
    #modal-exp .eq-palco-leitura .eq-sheet-left h3 { color:#fff0d6; font:700 clamp(23px,3vw,46px)/1 Georgia,serif; margin:3px 0 5px; }
    #modal-exp .eq-palco-leitura .eq-ident { color:#e9d3b1; }
    #modal-exp .eq-palco-leitura .eq-sheet-left h4 { color:#f5dcb5; font:700 clamp(14px,1.65vw,23px)/1.17 Georgia,serif; margin:7px 0 4px; display:flex; align-items:center; gap:8px; }
    #modal-exp .eq-palco-leitura .eq-sheet-left h4::after { content:""; height:1px; flex:1; background:linear-gradient(90deg,#dfb67c,transparent); }
    #modal-exp .eq-palco-leitura .eq-sheet-stat { margin:0; padding:3px 1px; border-bottom-color:#d1ac7036; line-height:1.12; font-size:clamp(11px,1.17vw,16px); }
    #modal-exp .eq-palco-leitura .eq-sheet-stat :is(i,b) { color:var(--eq-dourado); font-style:normal; }
    #modal-exp .eq-palco-leitura .eq-sheet-roster .eq-col { background:linear-gradient(100deg,#1c202c,#0c111d); border-color:var(--eq-card-tier) !important; flex:0 0 auto; padding:3px; }
    #modal-exp .eq-palco-leitura .eq-roster-info > small { display:block; overflow-wrap:anywhere; }
    #modal-exp .eq-palco-leitura .eq-roster-info > b { white-space:normal; overflow-wrap:anywhere; color:#fff1db; font:700 clamp(11px,1.46vw,20px)/1 Georgia,serif; }
    #modal-exp .eq-palco-leitura .eq-sheet-roster .eq-col.em-foco { background:linear-gradient(90deg,#143053,#102546); border-color:var(--eq-card-tier) !important; box-shadow:none; }
    #modal-exp .eq-palco-leitura .eq-sheet-roster .eq-retrato { position:relative; width:100%; aspect-ratio:1; overflow:hidden; border:0; border-radius:6px; background:radial-gradient(ellipse at center,#3d4864,#101523); box-sizing:border-box; }
    #modal-exp .eq-palco-leitura .eq-retrato[data-eq-centro] > img { position:absolute; inset:0; }
    #modal-exp .eq-palco-leitura .eq-retrato img { display:block; width:100%; height:100%; object-fit:contain; object-position:center; }

    #modal-exp .eq-palco-leitura .eq-hab-lista { list-style:none; padding:0; margin:0; display:grid; gap:3px; }
    #modal-exp .eq-palco-leitura .eq-hab-lista > li { border-bottom:1px solid #d3b58248; padding:2px 0; display:grid; align-items:center; grid-template-columns:clamp(28px,4.2vw,64px) minmax(0,1fr); gap:clamp(4px,1vw,12px); overflow-wrap:anywhere; line-height:1.12; }
    #modal-exp .eq-palco-leitura .eq-hab-lista b { display:block; font:600 clamp(11px,1.4vw,20px)/1.1 Georgia,serif; color:#fff1dd; }
    #modal-exp .eq-palco-leitura .eq-hab-lista small { display:block; margin-top:1px; color:#d1c6bc; font-size:clamp(8px,.9vw,12px); }
    #modal-exp .eq-palco-leitura .eq-hab-icone { aspect-ratio:1; display:grid; place-items:center; border:1px solid #d0a769; border-radius:7px; background:radial-gradient(ellipse,color-mix(in srgb,var(--hab-luz) 34%,#120f19),#100c16 74%); box-shadow:inset 0 0 0 2px #d0a76938; color:var(--hab-luz); }
    #modal-exp .eq-palco-leitura .eq-hab-icone :is(img,svg) { width:86%; height:86%; object-fit:contain; filter:drop-shadow(0 0 5px currentColor); }
    #modal-exp .eq-hab-icone[data-hab-skin] :is(img,svg) { filter:var(--hab-skin); }
    #modal-exp .eq-palco-leitura .eq-hab-icone[data-hab-skin] :is(img,svg) { filter:var(--hab-skin) drop-shadow(0 0 5px currentColor); }
    #modal-exp .eq-palco-leitura .eq-roster-top { flex:0 0 auto; margin-bottom:4px; }
    #modal-exp .eq-palco-leitura .eq-sheet-roster-list { flex:1 1 auto; }
    #modal-exp .eq-palco-leitura .eq-roster-top h4 { color:#f3d5a7; font:600 clamp(12px,1.4vw,20px)/1 Georgia,serif; margin:0 0 6px; }
    #modal-exp .eq-palco-leitura .eq-filtros-menu > summary { cursor:pointer; border:1px solid #cba979; background:#1c2333; color:#fbebd4; border-radius:6px; padding:7px 9px; font:700 clamp(13px,1.45vw,20px)/1 Georgia,serif; min-height:36px; box-sizing:border-box; }
    #modal-exp .eq-palco-leitura .eq-filtros-menu:not([open]) > .eq-filtros { display:none; }
    /* O painel faz parte do cabeçalho da coleção. A lista começa abaixo dele,
       sem sobreposição; em paisagem curta os dois trechos rolam separadamente. */
    #modal-exp[data-tela="equipe"] .eq-palco-leitura .eq-filtros-menu[open] > .eq-filtros {
      display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); overflow:auto;
      max-height:min(25dvh,205px); margin:4px 0 0; padding:5px; box-sizing:border-box;
      overscroll-behavior:contain; background:#121926; border:1px solid #6e8baa; border-radius:7px;
    }
    @media (orientation:landscape) and (max-height:360px) {
      #modal-exp[data-tela="equipe"] .eq-palco-leitura .eq-filtros-menu[open] > .eq-filtros { max-height:16dvh; }
    }
    #modal-exp[data-tela="equipe"] .eq-palco-leitura .eq-filtros-menu > .eq-filtros::after { content:none; }
    #modal-exp .eq-palco-leitura .eq-filtros-menu select { background:#13253e; border-color:#6e8baa; }
    #modal-exp .eq-palco-leitura :is(button,summary):focus-visible { outline:2px solid #b3dfff; outline-offset:-2px; }
    #modal-exp[data-tela="equipe"] .equipe-layout:has(> .eq-pocao-guia) {
      display:grid; grid-template-rows:auto minmax(0,1fr); min-height:0;
    }
    #modal-exp[data-tela="equipe"] .eq-pocao-guia {
      display:flex; flex-wrap:wrap; align-items:center; justify-content:space-between; gap:4px 12px;
      margin:3px clamp(5px,1vw,16px) 4px; padding:7px 12px; border-radius:7px;
      background:#14243a; color:#f1f6ff; font-size:clamp(11px,1vw,14px);
    }
    #modal-exp .eq-pocao-guia p { margin:0; }
    #modal-exp .eq-sheet-roster .eq-col-ficha[data-cw-tut-alvo] { position:relative; padding-inline-end:19px; outline-offset:-2px; }
    #modal-exp .eq-sheet-roster .eq-col-ficha[data-cw-tut-alvo]::after {
      right:3px; top:calc(50% - 9px); width:15px; height:15px; line-height:13px;
      font-size:12px; animation-name:cw-tut-aponta-dentro; translate:0 0;
    }
    #modal-exp[data-tela="equipe"] .eq-gerenciar { padding:8px; margin-block:4px; border:1px solid #6688ac88; border-radius:8px; background:#101e31; }
    #modal-exp[data-tela="equipe"] .eq-gerenciar .eq-sheet-controls { position:relative; display:grid; }
    #modal-exp[data-tela="equipe"] .eq-gerenciar .eq-level-menu { position:static; transform:none; grid-column:1/-1; }
    #modal-exp[data-tela="equipe"] .eq-gerenciar .eq-level-menu[hidden] { display:none; }
    @media (orientation:landscape) and (max-height:500px) {
      #modal-exp[data-equipe-elemento] > .exp-card > .modal-head { padding-block:2px; }
      #modal-exp[data-equipe-elemento] > .exp-card > .exp-abas { margin-bottom:3px; }
      #modal-exp[data-equipe-elemento] .exp-abas > button[role="tab"] { min-height:29px; }
      #modal-exp .eq-palco-leitura .eq-sheet-left h3 { font-size:22px; margin-block:2px; }
      #modal-exp .eq-palco-leitura .eq-sheet-left h4 { margin-block:4px 2px; }
      #modal-exp .eq-palco-leitura .eq-medidor-xp { margin:2px 0 3px; }
      #modal-exp .eq-palco-leitura .eq-sheet-stat { font-size:10px; padding:1px; }
      #modal-exp .eq-palco-leitura .eq-hab-lista { gap:0; }
      #modal-exp .eq-palco-leitura .eq-hab-lista > li { padding:1px 0; grid-template-columns:clamp(25px,3.2vw,30px) minmax(0,1fr); }
      #modal-exp .eq-palco-leitura .eq-hab-lista .eq-hab-efeito { display:none; }
      #modal-exp .eq-sheet.eq-palco-leitura :is(.eq-sheet-left,.eq-sheet-roster) { padding:6px; }
      #modal-exp .eq-palco-leitura .eq-sheet-roster .eq-col { min-height:43px; padding:2px; }
      #modal-exp .eq-palco-leitura .eq-sheet-roster .eq-col-focus { grid-template-columns:34px minmax(0,1fr); gap:4px; }
      #modal-exp .eq-palco-leitura .eq-sheet-roster-list { gap:3px; }
    }
    #modal-exp .mv1-ficha { background: linear-gradient(rgba(18,10,28,.82), rgba(18,10,28,.92)), url('../../../assets/confusion/interface/menus-v1/ficha/fundo.webp') center / cover no-repeat; border-color: #fb923c; }
    #modal-exp .mv1-chefes-topo { background: linear-gradient(rgba(18,10,28,.72), rgba(18,10,28,.9)), url('../../../assets/confusion/interface/menus-v1/chefes/fundo.webp') center / cover no-repeat; }
    #modal-exp .mv1-receita { background: linear-gradient(rgba(18,10,28,.72), rgba(18,10,28,.85)), url('../../../assets/confusion/interface/menus-v1/chefes/receita.png') center / 100% 100% no-repeat; padding: 6px 8px; border-radius: 8px; margin-top: 5px; }
    #modal-exp .ficha-equip-mini { padding:6px 8px; background:#142535; border-radius:5px; font-size:12px; line-height:1.4; color:#eff8ff; }
    #modal-exp #ficha-onirico :is([data-ficha-fechar],[data-evo-forma]) {min-height:44px;}
    #modal-exp .ficha-equip-mini summary {cursor:pointer;font-weight:700;padding-block:4px;}
    #modal-exp .ficha-equip-mini p { margin:3px 0; }
    #modal-exp .ficha-equip-mini small { color:#d1e4f1;font-size:11px; }
    #modal-exp .ficha-equip-mini-resultados { display:flex; gap:3px 12px; flex-wrap:wrap; }
    #modal-exp .ficha-equip-mini-ganho { color:#adf1cc;white-space:nowrap; }
    #modal-exp .hab-item { background: #221229; border-radius: 7px; padding: 6px 8px; margin-bottom: 4px; font-size: 11.5px; }
    #modal-exp .evo-arvore { display: flex; align-items: center; gap: 6px; overflow-x: auto; padding: 6px 2px; }
    #modal-exp .evo-no { flex: 1 1 0; min-width: 96px; text-align: center; background: url('../../../assets/confusion/interface/menus-v1/ficha/forma-bloqueada.png') center / 100% 100% no-repeat; border: none; border-radius: 8px; padding: 8px 6px; font-size: 11px; }
    #modal-exp .evo-no.atual { background-image: url('../../../assets/confusion/interface/menus-v1/ficha/forma-atual.png'); }
    #modal-exp .evo-no img { width: 72px; height: 72px; object-fit: contain; display: block; margin: 0 auto 2px; }
    #modal-exp .evo-seta { width: 24px; height: 14px; object-fit: contain; flex: 0 0 auto; }
    @media (orientation: landscape) and (max-height: 500px) {
      #modal-exp .exp-card { padding: 6px 10px; }
      #modal-exp .exp-card.modo-cena { height: calc(100dvh - 8px); padding: 0; border-radius: 10px; }
      #modal-exp .eq-arena { padding: 7px; gap: 6px; }
      #modal-exp .eq-vaga .mini-mold { width: 68px; }
      #modal-exp .eq-vaga.vazia { min-height: 92px; }
      #modal-exp .ref-topo { padding: 6px 46px 2px 10px; }
      #modal-exp .ref-perfil img { width: 30px; height: 30px; }
      #modal-exp .ref-perfil b { font-size: 11.5px; }
      #modal-exp .ref-pill { padding: 3px 8px; font-size: 11px; }
      #modal-exp .ref-btn-ico { width: 30px; height: 30px; }
      #modal-exp .ref-titulo { top: 44px; left: 10px; }
      #modal-exp .ref-titulo h4 { font-size: 16px; }
      #modal-exp .ref-lado { left: 8px; top: 53%; gap: 4px; }
      #modal-exp .ref-lado button { width: 52px; padding: 5px 2px; font-size: 9.5px; }
      #modal-exp .ref-lado img { width: 18px; height: 18px; }
      #modal-exp .ref-som { top: auto; bottom: 115px; }
      #modal-exp .ref-tag { padding: 2px 6px; }
      #modal-exp .ref-tag b { font-size: 12px; }
      #modal-exp .ref-tag small { font-size: 10px; }
      #modal-exp .ref-rodape { padding: 4px 8px 6px; }
      #modal-exp .ref-dock { min-width: 50px; padding: 4px 6px; font-size: 9.5px; }
      #modal-exp .ref-dock img { width: 18px; height: 18px; }
      #modal-exp .ref-pop { bottom: 58px; }
      #modal-exp .inv-v1 { padding: 5px 8px 6px; gap: 5px; }
      #modal-exp .inv-topo { padding-right: 40px; }
      #modal-exp .inv-grid { grid-template-columns: 112px 1fr; gap: 7px; }
      #modal-exp .inv-thumb { height: 56px; }
      #modal-exp .inv-thumb span { font-size: 10px; padding: 2px 5px; }
      #modal-exp .inv-stage { min-height: 206px; padding: 6px 8px 5px; }
      #modal-exp .inv-capa-full { height: 194px; }
      #modal-exp .inv-stage-head b { font-size: 15px; }
      #modal-exp .inv-ator img { height: 110px; }
      #modal-exp .inv-ator.centro img { height: 132px; }
      #modal-exp .inv-ator-info { padding: 2px 3px; }
      #modal-exp .inv-ator-info b { font-size: 9.5px; }
      #modal-exp .inv-ator-info span { font-size: 8.5px; }
      #modal-exp .inv-bar { padding: 5px 8px; }
      #modal-exp .inv-marco { padding: 2px 5px; font-size: 10px; }
    }
    #modal-exp .san { height: 14px; background: #12091a; border-radius: 7px; overflow: hidden; } #modal-exp .san i { display: block; height: 100%; background: linear-gradient(90deg, #7c3aed, #38bdf8); transition: width .3s; }
    #exp-crise { position: fixed; inset: 0; z-index: 56; display: none; flex-direction: column; background: #12091a; color: #fff3e7; }
    #exp-crise.vis { display: flex; } #exp-crise .cr-topo { display: flex; gap: 8px; align-items: center; padding: 6px 10px; background: rgba(26,15,34,.9); z-index: 3; } #exp-crise .cr-topo b { flex: 1; color: #f3c27a; }
    #exp-crise .cr-mapa { position: relative; flex: 1 1 auto; min-height: 0; background: center / cover no-repeat; transition: background-image .4s; overflow: hidden; }
    #exp-crise .zumbi { position: absolute; width: clamp(48px, 9vw, 90px); transform: translate(-50%, -50%); animation: zandar 2.2s ease-in-out infinite alternate; filter: drop-shadow(0 3px 3px #000a); } @keyframes zandar { from { margin-left: -14px; } to { margin-left: 14px; } }
    #exp-crise .cr-baixo { padding: 8px 10px calc(8px + env(safe-area-inset-bottom, 0px)); background: rgba(26,15,34,.94); z-index: 3; } #exp-crise .cr-baixo p { margin: 2px 0 6px; font-size: 12.5px; }
    #exp-crise .cr-etapas { display: flex; gap: 4px; margin-bottom: 6px; } #exp-crise .cr-etapas span { flex: 1; text-align: center; padding: 3px 0; font-size: 10.5px; border-radius: 6px; background: #2b1a36; } #exp-crise .cr-etapas span.on { background: #f3a458; color: #21110c; font-weight: 700; } #exp-crise .cr-etapas span.feito { background: #3f6b4a; }
    /* Tipografia de leitura nos controles e rótulos menores dos menus. */
    #modal-exp .cw-tut-balao, #modal-exp .cw-tut-balao-txt,
    #modal-exp .torres-lista > div:first-child b, #modal-exp .torres-lista > div:first-child .tag,
    #modal-exp .torres-unicas-lista > div:first-child b, #modal-exp .torres-unicas-lista > div:first-child .tag,
    #modal-exp .torres-arte .torre-filtros button, #modal-exp .torres-unicas-lista .torre-seletores .torre-card,
    #modal-exp .ref-tag small, #modal-exp .inv-stage-head small, #modal-exp .inv-ator-info span,
    #modal-exp .inv-cadencia-arte figcaption, #modal-exp .inv-marco,
    #modal-exp .energia-pill small, #modal-exp .equipe-pocoes p,
    #modal-exp .hab-item, #modal-exp .cr-etapas span {
      font-size: 13px !important;
      line-height: 1.3;
    }
    /* In-line styles in the relic renderer used 9–12px labels; keep all usable copy readable. */
    #modal-exp[data-tela="reliquias"] .exp-corpo :is(p, small, label, button, span, b, strong, h1, h2, h3, h4, li, summary) {
      font-size: max(13px, 1em) !important;
      line-height: 1.3;
    }
    @media (orientation: landscape) and (max-height: 500px) {
      #modal-exp .torres-arte .torre-filtros button,
      #modal-exp .torres-unicas-lista .torre-seletores .torre-card,
      #modal-exp .torres-lista > div:first-child b, #modal-exp .torres-lista > div:first-child .tag,
      #modal-exp .torres-unicas-lista > div:first-child b, #modal-exp .torres-unicas-lista > div:first-child .tag,
      #modal-exp .ref-tag small, #modal-exp .inv-ator-info span, #modal-exp .inv-marco { font-size: 13px !important; }
    }
    @media (orientation: landscape) and (max-height: 500px) {
      #modal-exp .missoes-paineis { display: flex !important; flex-direction: column; }
      #modal-exp .missoes-paineis > .missoes-detalhe { order: -1; width: 100%; box-sizing: border-box; }
      #modal-exp .missoes-paineis > .missoes-lista { width: 100%; box-sizing: border-box; max-height: min(30dvh, 132px) !important; }
    }
    @media (orientation: landscape) and (max-height: 500px) and (min-width: 600px) {
      #modal-exp #exp-corpo > .inv-v1 { gap: 5px; }
      #modal-exp #exp-corpo > .inv-v1 .inv-grid, #modal-exp #exp-corpo > .inv-v1 .inv-main { display: contents; }
      #modal-exp #exp-corpo > .inv-v1 .inv-topo { order: 0; }
      #modal-exp #exp-corpo > .inv-v1 .inv-bar { order: 1; width: 100%; box-sizing: border-box; padding: 4px 6px; }
      #modal-exp #exp-corpo > .inv-v1 .inv-marcos { max-width: 55%; flex-wrap: nowrap; overflow-x: auto; }
      #modal-exp #exp-corpo > .inv-v1 .inv-marco { flex: 0 0 auto; white-space: nowrap; }
      #modal-exp #exp-corpo > .inv-v1 .inv-acoes { flex: 1 1 auto; justify-content: flex-end; flex-wrap: nowrap; }
      #modal-exp #exp-corpo > .inv-v1 .inv-acoes button { flex: 1 1 0; min-width: 0; min-height: 44px; padding: 4px 6px; font-size: 12px; }
      #modal-exp #exp-corpo > .inv-v1 .inv-rail { order: 2; flex-direction: row; gap: 6px; }
      #modal-exp #exp-corpo > .inv-v1 .inv-thumb { flex: 1 1 0; width: auto; height: 42px; }
      #modal-exp #exp-corpo > .inv-v1 .inv-stage { order: 3; min-height: 160px; }
      #modal-exp #exp-corpo > .inv-v1 .inv-cadencias { order: 4; }
    }
  ` + CSS_ACOES_PRONTAS + CSS_EQUIPE_SANTUARIO + CSS_ADVENTURER + CSS_VITRINE_SEMANAL;
  document.head.append(css);

  const nav = document.createElement('div'); nav.id = 'exp-nav'; (document.getElementById('hud-rodape') || document.body).append(nav);
  const sair = document.createElement('button'); sair.id = 'exp-sair-cacada'; sair.className = 'btn-pri'; sair.textContent = '↩ Sair da Caçada'; document.body.append(sair);
  const modal = document.createElement('div'); modal.id = 'modal-exp'; modal.className = 'modal-bg';
  const estiloFichaEvolucao = document.createElement('style');
  estiloFichaEvolucao.textContent = CSS_FICHA_EVOLUCAO;
  document.head.append(estiloFichaEvolucao);
  modal.innerHTML = '<div class="modal-card exp-card" role="dialog" aria-modal="true"><header class="modal-head"><h3 id="exp-titulo"></h3><div id="exp-recursos" class="modal-recursos" hidden></div><button class="btn-sec" id="exp-rever" hidden>Rever tutorial</button><button class="btn-fechar" id="exp-fechar" aria-label="Fechar">✕</button></header><nav class="exp-abas" id="exp-abas"></nav><div class="exp-corpo" id="exp-corpo"></div></div>';
  instalarDetalhesHabilidadesEquipe(modal);
  document.body.append(modal);
  const crise = document.createElement('div'); crise.id = 'exp-crise'; document.body.append(crise);
  const $ = (q) => modal.querySelector(q);

  // Erros de imagem não borbulham. Se a arte de repouso falhar, tenta uma vez a arte canônica da espécie.
  modal.addEventListener('error', ({ target }) => {
    if (!(target instanceof HTMLImageElement) || !target.matches('.ref-sprite[data-ref-arte-alternativa]')) return;
    const alternativa = target.dataset.refArteAlternativa;
    delete target.dataset.refArteAlternativa;
    if (alternativa) {
      target.src = alternativa;
    }
  }, true);

  // ---------- estado de tela ----------
  let painel = null, aba = 0, revendo = null, loteRec = 'tonico', loteQtd = 1, hvEstado = null, fichaUid = null, descPop = null, verCapaInv = false, verSemanal = false, verChancesSemanal = false, verChancesPermanente = false, capParalela = 1; let cap = 'cap1';
  const missoesUi = { filtro: 'todas', selId: null };
  const missoesNormaisUi = { capitulo: null, fase: null };
  const torresUi = { torreElId: null, andarEl: 1, torreUnId: null, andarUn: 1, elementoFiltro: 'todos' };
  const calaboucosUi = { calId: null, nivel: 1, elementoFiltro: 'todos' };
  const reliquiasUi = { uid: null, parte: null, raridade: null, contextoEquipe: false, voltaFichaUid: null, voltaParte: null, guiaAberto: false, fontesAberto: false };
  const PAINEIS = {
    descanso: { titulo: '🏕️ Refúgio do Farol', abas: ['Refúgio'], tut: null },
    campanhaMini: { titulo: '🗺️ Campanha Mini', abas: ['Campanha Mini'], tut: null },
    torres: { titulo: '🗼 Torres', abas: ['Torres Elementais', 'Torres Únicas', 'Torre de Estrelas'], tut: null },
    calaboucos: { titulo: '🏰 Calabouços', abas: ['Calabouços'], tut: null },
    reliquias: { titulo: '💎 Relíquias & Essências', abas: ['Relíquias', 'Essências'], tut: null },
    missoes: { titulo: '📜 Missões', abas: ['Marcos', 'Secundárias', 'Campanha'], tut: null },
    equipe: { titulo: '⚔️ Equipe', abas: ['Oníricos', 'Domadores'], tut: null },
    formacao: { titulo: '⚔️ Formação', abas: ['Formação'], tut: null },
    oniricos: { titulo: '🎫 Invocação', abas: ['Invocação'], tut: 'banner' },
    cacadas: { titulo: '🏹 Caçadas & Chefes', abas: ['Caçadas', 'Calabouço', 'Chefes'], tut: 'cacadas' },
    guilda: { titulo: '🏛️ Guilda dos Aventureiros', abas: ['Contratos', 'Fazenda', 'Oficina', ...(CAMPANHA_PRINCIPAL_ATIVA ? ['Reinos'] : [])], tut: 'guilda' },
    cronicas: { titulo: '📜 Crônicas', abas: ['Crise', 'Herói × Vilão'], tut: 'crise' },
  };
  const tutDaAba = (p, a) => (p === 'guilda' ? ['guilda', null, 'oficina', 'reinos'][a] : p === 'cacadas' ? ['cacadas', 'calabouco', null][a] : p === 'cronicas' ? ['crise', 'hv'][a] : p === 'oniricos' ? 'banner' : null);
  function cartaoTut(id) {
    const t = TUTS[id]; if (!t) return '';
    const visto = exp().tut[id]; if (visto && revendo !== id) return '';
    return `<div class="bl tut${id === 'banner' ? ' tut-banner' : ''}"${id === 'banner' ? ' role="note"' : ''}><h4>📘 ${esc(t.titulo)}</h4>${t.passos.map((p, i) => `<p>${i + 1}. ${esc(p)}</p>`).join('')}<div class="ln"><button class="btn-pri" data-tutok="${id}" ${setaTutorial()}>Entendi</button></div></div>`;
  }
  const destacar = (id) => { const t = TUTS[id]; const vis = t && (!exp().tut[id] || revendo === id); if (!vis || !t.destaque) return; for (const sel of t.destaque.split(',')) { const e = $('#exp-corpo').querySelector(sel.trim()); if (e) { e.classList.add('tut-destaque'); marcarAlvoTutorial(modal, sel.trim()); break; } } };
  const fabD = () => FAB;

  // ---------- Área de Descanso (Refúgio do Farol), Invocação (×1/×10) & Equipe ----------
  function artePequena(esp) { const p = ARTE_DA_ESPECIE[esp] || ARTE_PENDENTE_ONIRICO; return IMG(p); }
  function arteElencoInv(esp) {
    const sl = slugArt(esp);
    if (ELENCO_INV_V1.has(sl)) return INV_V1(`elenco/${sl}.webp`);
    return artePequena(esp);
  }
  function formaCatalogoRefugio(m) {
    if (!m || linhaDaEspecie(m.especie)) return null;
    const sl = slugArt(m.especie);
    if (INICIAIS_REPOUSO.has(sl) || ELENCO_INV_V1.has(sl) || sl === 'abyssar') return null;
    const lin = Object.values(REINOS).flatMap((r) => r.linhagens || []).find((l) => l.nome === m.especie);
    const custom = m.arteForma || m.arte;
    if (!lin?.formas?.length || (custom && !lin.formas.includes(custom) && custom !== lin.arte)) return null;
    const fase = Math.max(1, Math.min(3, Math.floor(Number(m.formaFase ?? 1) || 1)));
    return lin.formas[fase - 1] ? { fase, arte: lin.formas[fase - 1] } : null;
  }
  const sementilF1 = (m) => slugArt(m?.especie) === 'sementil' && formaEfetiva(m.especie, m.formaFase) === 1;
  const perfilSementilF1 = (animar = false) => IMG(arteSementilF1({ animar }));
  const marcaIdleSementilF1 = (m) => sementilF1(m) ? ' data-idle-sementil' : '';
  // Inicial shiny F1 já mostra a arte shiny colorida: sem filtro brilhante por cima (senão a cor dobra).
  const palcoBrilhanteEquipe = (m) => shinyInicialComArtePropria(m) ? '' : attrsPalcoBrilhante(m);
  function arteRepouso(m) {
    if (arteVisualInicial(m)) return IMG(arteVisualInicial(m));
    if (sementilF1(m)) return perfilSementilF1();
    const sl = slugArt(m?.especie);
    if (sl === 'abyssar') return IMG('assets/confusion/interface/eventos/halloween/oniricos/abyssar/03-capa.png');
    // A capa promocional não determina a forma registrada do indivíduo.
    if (['abobrisco', 'velalume', 'mortalio', 'vitrarco'].includes(sl)) {
      const fase = Number(m.formaFase);
      const tierDaForma = [1, 3, 5][fase - 1];
      const arte = m.arteForma || m.arte || arteDoIndividuo(tierDaForma ? { ...m, tierHW: tierDaForma } : m);
      if (arte) return IMG(arte);
    }
    if (INICIAIS_REPOUSO.has(sl)) return DESCANSO_V1(`iniciais/${sl}.webp`);
    if (ELENCO_INV_V1.has(sl)) return INV_V1(`elenco/${sl}.webp`);
    return arteDe(m);
  }
  function arteFrontalDoRefugio(m) {
    if (arteVisualInicial(m)) return IMG(arteVisualInicial(m));
    if (sementilF1(m)) return perfilSementilF1();
    const sl = slugArt(m.especie);
    // As formas sazonais incluídas no indivíduo já escolhem uma ilustração
    // própria. Para as demais espécies, use o original, nunca um frame de vídeo.
    if (['abobrisco','velalume','mortalio','vitrarco','abyssar'].includes(sl)) return arteRepouso(m);
    const fase = formaEfetiva(m.especie, m.formaFase);
    const linhagem = linhaDaEspecie(m.especie);
    const nome = linhagem ? [linhagem.inicial,linhagem.atual,linhagem.evolucao][fase - 1] : m.especie;
    const caminho = formaCatalogoRefugio(m)?.arte || ARTE_DA_ESPECIE[nome];
    return caminho ? IMG(caminho) : arteRepouso(m);
  }
  function bonusCombateMembro(m) {
    const base = bonusDoMembro(m);
    const cat = bonusCategoriaPoder(m);
    if (cat.categoria === 'chefe_recrutado') {
      return { ...base, hp: (base.hp || 0) + cat.hp, atk: (base.atk || 0) + cat.atk, def: (base.def || 0) + cat.def };
    }
    return base;
  }
  function ordenarEquipeRefugio(s, idle) {
    const ativos = R.membrosFormacao(idle).map((x) => x.m);
    const base = ativos.length ? ativos.slice(0, 4) : (idle.equipe || []).slice(0, 4);
    const iniNome = s.conta?.inicial;
    const idxIni = base.findIndex((m) => m.inicial || (iniNome && m.especie === iniNome));
    if (idxIni > 0) { const [ini] = base.splice(idxIni, 1); base.unshift(ini); }
    return base;
  }
  function abaDescanso() {
    const s = save(), idle = s.idle || {};
    const mapaAtual = MAPAS[getMapaId()]?.nome || getMapaId() || 'Região 1';
    const autoOn = Boolean(idle.autoCaca?.ativo);
    const nvDomador = progressoDoDomador(s).nivel;
    const nomeJogador = s.conta?.nome || 'Azazel';
    const a = avisosAcoes(s), passe = a.passe;
    const premiosPasse = passe.aResgatar + passe.aResgatarPremium;
    const hwOn = Boolean(window.regiaoHW?.liberado?.());
    const guildaOn = R.aberto(s, 'guilda');
    const cacadasOn = R.aberto(s, 'cacadas');
    const calaboucoOn = R.aberto(s, 'calabouco');
    const cronicasOn = R.aberto(s, 'cronicas');
    const reinosOn = R.aberto(s, 'reinos');

    const olhoDisponivel = !etapaTutorialInterativo(s) && !idle.campanhaMini?.tutorialSecundariasPendente;
    let popHtml = '';
    if (descPop === 'idle') {
      const modosBat = [
        { acao: 'idle', ico: 'idle.png', tit: !CAMPANHA_PRINCIPAL_ATIVA ? 'Caçadas AFK' : autoOn ? 'Idle (Auto ON)' : 'Ativar Idle' },
        { acao: 'atlas', ico: 'cacas.png', tit: CAMPANHA_PRINCIPAL_ATIVA ? 'Atlas de Caça' : 'Onde caçar?' },
        ...(cacadasOn ? [{ acao: 'cacadas', ico: 'batalhas.png', tit: 'Caçadas & Chefes' }] : []),
        ...(hwOn ? [{ acao: 'torre', ico: 'torre.png', tit: 'Torre Halloween' }] : []),
        ...(cronicasOn ? [{ acao: 'cronicas', ico: 'cronicas.png', tit: 'Crônicas & H×V' }] : []),
      ];
      popHtml = `<section class="ref-pop topo" aria-label="Atalhos de Idle"><h5><span>Idle e caçadas</span><button class="btn-sec" type="button" aria-label="Fechar Idle" data-desc-pop="" style="padding:2px 7px;font-size:11px">✕</button></h5>
        <div class="ref-pop-grid">${modosBat.map((b) => `<button class="ref-pop-btn" data-desc-ir="${b.acao}"><img src="${DESCANSO_V1(`icones/${b.ico}`)}" alt=""><span>${esc(b.tit)}</span></button>`).join('')}</div></section>`;
    } else if (descPop === 'missoes') {
      popHtml = `<section class="ref-pop ref-guia-missoes" aria-label="Guia de missões">
        <h5><span>Não sabe por onde continuar?</span><button type="button" class="btn-sec" aria-label="Fechar guia de missões" data-desc-pop="" style="padding:2px 7px;font-size:11px">✕</button></h5>
        <p>Veja o próximo objetivo da campanha ou faça missões secundárias para ganhar recompensas.</p>
        <div class="ref-pop-grid">
          <button type="button" class="ref-pop-btn" data-desc-missoes="2">Missões principais</button>
          <button type="button" class="ref-pop-btn" data-desc-missoes="1"${marcaAcaoPronta(a.secundarias)}>Missões secundárias</button>
          <button type="button" class="ref-pop-btn" data-desc-missoes="0"${marcaAcaoPronta(a.marcos)}>Marcos e recompensas</button>
        </div>
      </section>`;
    } else if (descPop === 'atalhos') {
      const extras = [
        ...(CAMPANHA_PRINCIPAL_ATIVA ? [{ acao: 'mundo', ico: 'reinos.png', tit: 'Mundo (10 sistemas)' }] : []),
        ...(CAMPANHA_PRINCIPAL_ATIVA ? [{ acao: 'regioes', ico: 'reinos.png', tit: 'Regiões (12)' }] : []),
        ...(CAMPANHA_PRINCIPAL_ATIVA && reinosOn ? [{ acao: 'reinos', ico: 'reinos.png', tit: 'Reinos' }] : []),
        { acao: 'loja', ico: 'loja.png', tit: hwOn ? 'Loja da Torre' : 'Vote & Ganhe' },
        { acao: 'config', ico: 'atalhos.png', tit: 'Configurações' },
        { acao: 'menu', ico: 'casa.png', tit: 'Menu Principal' },
      ];
      popHtml = `<div id="ref-atalhos-menu" class="ref-pop topo"><h5><span>Atalhos do Refúgio</span><button class="btn-sec" aria-label="Fechar atalhos" data-desc-pop="" style="padding:2px 7px;font-size:11px">✕</button></h5>
        <div class="ref-pop-grid">${extras.map((b) => `<button class="ref-pop-btn" data-desc-ir="${b.acao}"><img src="${DESCANSO_V1(`icones/${b.ico}`)}" alt=""><span>${esc(b.tit)}</span></button>`).join('')}</div></div>`;
    }

    return `<div class="ref-cena" data-refugio="1">
      ${olhoDisponivel ? '<button type="button" class="ref-olho" data-ref-olho aria-pressed="false" aria-label="Ocultar interface" title="Ocultar interface"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 12s3.7-6 10-6 10 6 10 6-3.7 6-10 6-10-6-10-6Z"/><circle cx="12" cy="12" r="2.55"/><path class="ref-olho-risco" d="M4 3.5 20 20.5"/></svg></button>' : ''}
      <span data-ref-video-vaga hidden></span><button type="button" class="ref-som" data-ref-som aria-label="Som da cinemática" aria-pressed="false" hidden>Ativar som</button>
      <div class="ref-topo">
        <button class="ref-perfil" data-desc-ir="mochila" title="Abrir Domador e Mochila">
          <img src="${esc(imagemAtivaPerfil(s))}" alt="" onerror="this.onerror=null;this.src='${AVATAR_PADRAO}'">
          <span><b>${esc(nomeJogador)}</b><small>Domador · Nv.${nvDomador}</small></span>
        </button>
        <div class="ref-moedas">
          <div class="modal-recursos">${renderRecursosHud(s)}</div>
          <button type="button" class="ref-btn-ico ref-config" data-desc-ir="config" title="Configurações" aria-label="Configurações"><span aria-hidden="true">⚙</span></button>
          <button class="ref-btn-ico" data-desc-pop="${descPop === 'atalhos' ? '' : 'atalhos'}" title="Atalhos" aria-label="Atalhos" data-ref-atalhos aria-expanded="${descPop === 'atalhos'}"><img src="${DESCANSO_V1('icones/atalhos.png')}" alt=""></button>
        </div>
      </div>
      <div class="ref-titulo"><small>${esc(mapaAtual)}</small><h4>Refúgio do Farol</h4></div>
      ${s.idle?.exp?.tut?.trilha_interativa ? renderTutorialInterativo(s) : renderGuiaJogadorNovo(s)}
      <div class="ref-lado">
        <button class="destaque-modo" data-desc-ir="campanhaMini"${marcaAcaoPronta(a.baus, "Baú pronto para resgatar")}><img src="${DESCANSO_V1('icones/campanha.png')}" alt=""><span>Campanha Mini</span></button>
        <button data-desc-ir="torres"><img src="${DESCANSO_V1('icones/torre.png')}" alt=""><span>Torres</span></button>
        <button data-desc-ir="calaboucos"><img src="${DESCANSO_V1('icones/calabouco.png')}" alt=""><span>Calabouços</span></button>
        <button type="button" data-desc-pop="${descPop === 'missoes' ? '' : 'missoes'}" data-ref-guia-missoes aria-expanded="${descPop === 'missoes'}"${marcaAcaoPronta(a.marcos || a.secundarias, "Missão ou recompensa disponível")}><img src="${DESCANSO_V1('icones/missoes.png')}" alt=""><span>Missões</span></button>
        <button data-desc-ir="eventos"${marcaAcaoPronta(hwOn ? a.halloween : premiosPasse > 0)}><img src="${DESCANSO_V1('icones/eventos.png')}" alt=""><span>Eventos</span></button>
        <button type="button" data-ref-menu-idle data-desc-pop="${descPop === 'idle' ? '' : 'idle'}" aria-expanded="${descPop === 'idle'}"><img src="${DESCANSO_V1('icones/idle.png')}" alt=""><span>${CAMPANHA_PRINCIPAL_ATIVA && autoOn ? 'Idle ON' : 'Idle'}</span></button>
      </div>
      ${popHtml}
      <div class="ref-rodape">
        <div class="ref-grupo">
          <button class="ref-dock" data-desc-ir="equipe"${marcaAcaoPronta(a.equipe, "Poção de XP disponível para o tutorial")}><img src="${DESCANSO_V1('icones/equipe.png')}" alt=""><span>Equipe</span></button>
          <button class="ref-dock" data-desc-ir="reliquias"><img src="${IMG('assets/confusion/interface/feedback-rodada/icones-loot/amuleto-base.png')}" alt=""><span>Relíquias</span></button>
          <button class="ref-dock" data-desc-ir="formacao"><img src="${DESCANSO_V1('icones/batalhas.png')}" alt=""><span>Formação</span></button>
          <button class="ref-dock destaque" data-desc-ir="oniricos"${marcaAcaoPronta(a.permanente || a.halloween, "Invocação disponível")}><img src="${DESCANSO_V1('icones/invocacao.png')}" alt=""><span>Invocação</span></button>
          <button class="ref-dock" data-desc-ir="codex"><img src="${DESCANSO_V1('icones/colecao.png')}" alt=""><span>Coleção</span></button>
          <button class="ref-dock ${guildaOn ? '' : 'bloqueado'}" data-desc-ir="guilda" title="${guildaOn ? 'Abrir Guilda dos Aventureiros' : 'Vença a fase 1-1 da Campanha Mini para abrir a Guilda'}"><img src="${DESCANSO_V1('icones/guilda.png')}" alt=""><span>Guilda</span></button>
          <button class="ref-dock" data-desc-ir="mochila"><img src="${DESCANSO_V1('icones/mochila.png')}" alt=""><span>Mochila</span></button>
          <button class="ref-dock" data-desc-ir="passe" title="Passe da Temporada · Nv.${passe.nivel}/${passe.niveis}"${marcaAcaoPronta(premiosPasse > 0, "Recompensa do Passe pronta para resgatar")}><img src="${DESCANSO_V1('icones/passe.png')}" alt=""><span>Passe</span></button>
        </div>
        ${CAMPANHA_PRINCIPAL_ATIVA ? `<div class="ref-grupo"><button class="ref-dock pri" data-desc-ir="campanha"><img src="${DESCANSO_V1('icones/campanha.png')}" alt=""><span>Campanha</span></button></div>` : ''}
      </div>
    </div>`;
  }
  const resultadosPermanente = new WeakMap(); // isola lotes de contas abertas na mesma sessão.
  const resultadosSemanal = new WeakMap(); // recibos do Banner Semanal, por conta.
  function invocarPermanente(qtd, premio) {
    const etapa = etapaTutorialInterativo(save());
    if ((etapa === 'invocacao_11') !== premio) return;
    const r = premio ? R.invocarPremioTutorial11(save()) : R.invocarMultiplo(save(), qtd);
    if (r.ok) {
      const contaInvocada = save();
      resultadosPermanente.delete(contaInvocada);
      salvar();
      const cartas = r.resultados.map((c) => {
        const forma = formaExibidaDoIndividuo(c);
        return { especie: c.especie, nome: forma?.nome, tier: MOLDURAS_BANNER[c.raridade] || c.tier || 1,
          arte: arteVisualInicial(c) || forma?.arte || ARTE_DA_ESPECIE[c.especie] || '', elemento: c.elemento,
          shiny: c.shiny === true, artePropriaShiny: shinyInicialComArtePropria(c) };
      });
      const emPermanente = () => save() === contaInvocada && painel === 'oniricos'
        && !verSemanal && modal.classList.contains('aberto') && etapaTutorialInterativo(contaInvocada) !== 'invocacao_11';
      const cotacao = () => {
        if (!emPermanente()) return null;
        const gratis = Math.min(qtd, R.invocacoesGratisDe(contaInvocada).saldo);
        const tickets = qtd - gratis;
        const saldo = R.expDe(contaInvocada).tickets;
        return { pode: saldo >= tickets, texto: saldo >= tickets
          ? `Permanente: ${gratis} grátis + ${tickets} tickets.`
          : `Permanente: precisa de ${tickets} tickets; saldo ${saldo} (${gratis} grátis).` };
      };
      revelarInvocacao({ titulo: 'Banner de Oníricos', cartas, tutorial: premio, fichas: !premio, modal: !premio,
        repetirDez: !premio && qtd === 10 ? cotacao : null,
      }).then(({ fichaIndice, repetirDez }) => {
        if (save() !== contaInvocada) return;
        const ativo = Number.isInteger(fichaIndice) ? r.resultados[fichaIndice]?.uid || null : null;
        resultadosPermanente.set(contaInvocada, { lote: r.resultados, ativo, mostrarPagamento: !premio });
        if (premio) {
          const diamantes = totalDiamantesCodex(r.resultados);
          const recibo = diamantes > 0 ? ` 💎 +${diamantes.toLocaleString('pt-BR')} diamantes do Códex.` : '';
          mostrarToast(`Você recebeu os 10 Oníricos!${recibo}`);
        }
        if (repetirDez && emPermanente() && cotacao()?.pode) {
          invocarPermanente(10, false);
          return;
        }
        render();
        if (painel === 'oniricos') focarResultadoPermanente(ativo ? '[data-inv-resultado-voltar]' : '[data-inv-resultado-uid]');
      });
    } else {
      mostrarToast(r.motivo, 2800);
    }
    render();
  }

  function focarResultadoPermanente(seletor, uid = null) {
    const alvo = Array.from(modal.querySelectorAll(seletor)).find((node) => !uid || node.dataset.invResultadoUid === uid);
    if (!alvo) return;
    alvo.scrollIntoView({ block: 'nearest' });
    // O cabeçalho flutua por cima da Invocação, não ocupa espaço no scroll.
    const corpo = $('#exp-corpo'), cabecalho = modal.querySelector('.modal-head');
    if (corpo && cabecalho) {
      const rect = alvo.getBoundingClientRect(), topo = cabecalho.getBoundingClientRect();
      const sob = (r) => r.top < topo.bottom && r.bottom > topo.top && r.left < topo.right && r.right > topo.left;
      if (sob(rect)) {
        corpo.scrollTop -= Math.ceil(topo.bottom - rect.top) + 6;
      } else {
        // Os botões de invocar ficam acima do resultado: nunca pela metade atrás do "← Refúgio".
        const botoes = Array.from(corpo.querySelectorAll?.('button') || [])
          .map((b) => b.getBoundingClientRect()).filter((r) => r.height);
        const movido = (r, d) => ({ top: r.top + d, bottom: r.bottom + d, left: r.left, right: r.right });
        const folga = (sentido) => {
          let d = 0;
          for (let i = 0; i < 6; i++) {
            const cobertos = botoes.filter((r) => sob(movido(r, d)));
            if (!cobertos.length) return d;
            d += sentido > 0
              ? Math.ceil(topo.bottom - Math.min(...cobertos.map((r) => r.top + d))) + 6
              : -Math.ceil(Math.max(...cobertos.map((r) => r.bottom + d)) - (corpo.getBoundingClientRect?.().top ?? 0));
          }
          return null;
        };
        const fundo = corpo.getBoundingClientRect?.().bottom ?? Infinity;
        const desce = folga(1), sobe = folga(-1);
        if (desce && rect.top + desce + 44 <= fundo) corpo.scrollTop -= desce;
        else if (sobe && rect.top + sobe >= topo.bottom) corpo.scrollTop -= sobe;
      }
    }
    alvo.focus({ preventScroll: true });
  }

  function textoGratuitasBanner(g) {
    return `🎁 ${g.saldo}/${g.max}${g.proximaEmMs != null ? ` · +${g.porDia} em ${Math.floor(g.proximaEmMs / 3600000)}h${String(Math.floor(g.proximaEmMs / 60000) % 60).padStart(2, '0')}` : ' · cheio'}`;
  }

  function atualizarGratuitasBanner() {
    if (painel !== 'oniricos' || verSemanal || !modal.classList.contains('aberto') ||
        etapaTutorialInterativo(save()) === 'invocacao_11') return;
    const saldo = modal.querySelector('[data-inv-gratis]');
    if (!saldo) return;
    const g = R.invocacoesGratisDe(save());
    const texto = textoGratuitasBanner(g);
    if (saldo.textContent !== texto) saldo.textContent = texto;
    const disponiveis = g.saldo + R.saldoTicketsBanner(save(), 'permanente');
    for (const qtd of [1, 10]) {
      const controle = modal.querySelector(`[data-invocar="${qtd}"]`);
      if (!controle) continue;
      controle.disabled = disponiveis < qtd;
      const rotulo = `Invocar ×${qtd}${g.saldo >= qtd ? ' (grátis)' : ''}`;
      if (controle.textContent !== rotulo) controle.textContent = rotulo;
    }
  }

  function abaBanner() {
    prepararArteBanner();
    const s = save(), e = exp(), pool = R.poolBanner(), gInv = R.invocacoesGratisDe(s);
    const avisos = avisosAcoes(s);
    const invocacaoTutorial = etapaTutorialInterativo(s) === 'invocacao_11';
    const semanalAtivo = !invocacaoTutorial && verSemanal;
    const hwOn = Boolean(window.regiaoHW?.liberado?.());
    const palcoSemanalHtml = semanalAtivo ? renderPalcoSemanalNebulimperatriz({ save: s, resultados: resultadosSemanal.get(s) || null, arteUrl: IMG, mostrarChances: verChancesSemanal }) : '';
    let h = `<div class="inv-v1 inv-adventurer${semanalAtivo ? ' inv-vitrine-semanal' : ''}${invocacaoTutorial ? ' inv-adventurer-tutorial' : ''}">
      <div class="inv-topo">
        <div class="inv-topo-esq">
          <button class="btn-sec" data-desc-ir="descanso">← Refúgio</button>
          <h4>Invocação</h4>
          ${invocacaoTutorial ? '' : `<button type="button" class="btn-sec" data-inv-loja-orbes="${semanalAtivo ? 'semanal' : 'sazonal'}">Loja de Orbes</button>`}
        </div>
        <div class="ref-moedas">
          <div class="modal-recursos">${renderRecursosHud(s)}</div>
          ${invocacaoTutorial ? '' : `<span class="ref-pill" data-inv-gratis title="Invocações grátis: +${gInv.porDia} às 21h (UTC−3), acumulam até ${gInv.max}">${textoGratuitasBanner(gInv)}</span>`}
        </div>
      </div>
      <div class="inv-grid">
        <div class="inv-rail" role="group" aria-label="Banners disponíveis">
          <button class="inv-thumb${semanalAtivo ? '' : ' ativo'}" aria-current="${!semanalAtivo}" data-inv-banner-semanal="0"${marcaAcaoPronta(avisos.permanente)}><img src="${miniaturaBannerAtual('adventurer')}" alt="Banner Permanente Adventurer"><span>Adventurer<small>Banner Permanente</small></span></button>
          <button class="inv-thumb${semanalAtivo ? ' ativo' : ''}" aria-current="${semanalAtivo}" data-inv-banner-semanal="1"${invocacaoTutorial ? ' disabled' : ''}><img src="${IMG(NEBULIMPERATRIZ_ARTE.capa)}" alt="" data-fallback="${ARTE_BANNER_CADENCIA('semanal')}" onerror="if(this.dataset.fallback){const s=this.dataset.fallback;delete this.dataset.fallback;this.src=s}else{this.remove()}"><span>Nebulimperatriz<small>Semanal</small></span></button>
          <button type="button" class="inv-thumb" ${!invocacaoTutorial && hwOn ? `data-desc-ir="halloween"${marcaAcaoPronta(avisos.halloween)}` : 'disabled'}><img src="${miniaturaBannerAtual('halloween')}" alt=""><span>Halloween<small>${!hwOn ? 'Sazonal · fora de temporada' : halloweenCapitulo8Concluido(s) ? 'Sazonal' : 'Invocação · requer Capítulo 8'}</small></span></button>
        </div>
        ${semanalAtivo ? palcoSemanalHtml
          : renderVitrineAdventurer({ pool, progresso: e, saldoGratis: gInv.saldo, verCapa: verCapaInv, capa: capaBannerAtual('adventurer'),
            invocacaoTutorial, mostrarChances: verChancesPermanente })}
      </div>
    </div>`;
    if (semanalAtivo) return h; // O elenco geral é do Permanente, não deste banner.
    h += '<div class="inv-extra">';
    const resultado = resultadosPermanente.get(s);
    if (resultado) h += renderResultadoPermanente({
      save: s, lote: resultado.lote, ativo: resultado.ativo, mostrarPagamento: resultado.mostrarPagamento,
      arteCarta: arteElencoInv, arteIndividuo: (m) => arteDe(m),
    });
    h += `<div class="bl"><h4>Elenco completo no Banner (${pool.length}) · Comum ${R.CHANCES_BANNER_PERMANENTE_PCT.comum}% · Rara (T3) ${R.CHANCES_BANNER_PERMANENTE_PCT.rara}% · Épica (T4) ${R.CHANCES_BANNER_PERMANENTE_PCT.epica}% · Lendária (T5) ${R.CHANCES_BANNER_PERMANENTE_PCT.lendaria}% · garantias ${Object.values(R.GARANTIAS_BANNER).join("/")}</h4><div class="grade">${pool.map((p) => {
      const mN = MOLDURAS_BANNER[p.raridade] || p.tier || 1;
      const tierN = p.tier || mN;
      const cls = infoClasse(p.especie);
      const forma = formaExibidaDoIndividuo(p);
      return `<div class="mini inv-elenco-carta"><div class="mini-mold"><img class="sp" data-arte-banner src="${forma ? IMG(forma.arte) : arteElencoInv(p.especie)}" alt="" loading="lazy"><img class="ov" src="${IMG(molduraUnicaDoTier(tierN))}" alt="" onerror="this.remove()"></div><b class="inv-elenco-nome">${esc(forma?.nome || p.especie)}</b><span style="color:${RARO[p.raridade]}">T${tierN} · ${p.raridade}</span><br><span class="mut">${cls.icone} ${esc(cls.nome)}</span><br><small>${marcaElemento(p.elemento)}${p.elementoSecundario ? ` · <span title="O segundo elemento conta na defesa e nos golpes do mesmo tipo">${marcaElemento(p.elementoSecundario)}</span>` : ''}</small></div>`;
    }).join('')}</div></div></div>`;
    return h;
  }

  // Equipe: menu próprio com até 4 vagas sem sobreposição + cartões com nível, tier, raridade, moldura, classe e estrelas.
  // A lista escolhe o Onírico em foco; o botão Ficha abre detalhes, habilidades e evolução sem perder os controles da equipe.
  let selEq = null; // { tipo: 'col' | 'vaga', uid?, vaga? }
  let pocoesAbertas = false;
  let uidEquipeFoco = null;
  const filtrosEquipe = { tier: '', elemento: '', classe: '', estrelas: '', shiny: '', ordem: 'nivel-desc' };
  const atributosFiltroEquipe = (m) => ({
    tier: String(tierDe(m)),
    elemento: elementoDaRoupaInicial(m) || m.elemento || ELEMENTO_DA_ESPECIE[m.especie] || 'neutro',
    classe: infoClasse(m.especie).nome,
    elementoSecundario: ESPECIES[m.especie]?.elementoSecundario,
    estrelas: String(estrelasDaUnidade(m)),
    shiny: ehShiny(m) ? 'brilhante' : 'normal',
  });
  function renderFiltrosEquipe(atributos) {
    const campos = [
      ['tier', 'Tier', (n) => `T${n}`],
      ['elemento', 'Elemento', (id) => NOME_ELEMENTO[id] || id],
      ['classe', 'Classe', (nome) => nome],
      ['estrelas', 'Estrelas', (n) => `${n}★`],
      ['shiny', 'Shiny', (id) => id === 'brilhante' ? 'Brilhantes' : 'Normais'],
    ];
    return `<div class="eq-filtros"><label>Ordenar<select data-eq-filtro="ordem"><option value="nivel-desc" ${filtrosEquipe.ordem === 'nivel-desc' ? 'selected' : ''}>Nível ↓</option><option value="nivel-asc" ${filtrosEquipe.ordem === 'nivel-asc' ? 'selected' : ''}>Nível ↑</option><option value="nome" ${filtrosEquipe.ordem === 'nome' ? 'selected' : ''}>Nome A–Z</option><option value="classe" ${filtrosEquipe.ordem === 'classe' ? 'selected' : ''}>Função</option><option value="elemento" ${filtrosEquipe.ordem === 'elemento' ? 'selected' : ''}>Elemento</option></select></label>${campos.map(([id, nome, formatar]) => {
      const valores = new Set(id === 'shiny' ? ['brilhante', 'normal'] :
        id === 'elemento' ? atributos.flatMap(m => chavesElementos(m.elemento, m.elementoSecundario)) :
          atributos.map(m => m[id]));
      if (filtrosEquipe[id]) valores.add(filtrosEquipe[id]);
      const opcoes = [...valores].sort((a, b) => formatar(a).localeCompare(formatar(b), 'pt-BR', { numeric: true }));
      return `<label>${nome}<select data-eq-filtro="${id}"><option value="">Todos</option>${opcoes.map((v) => `<option value="${esc(v)}" ${v === filtrosEquipe[id] ? 'selected' : ''}>${esc(formatar(v))}</option>`).join('')}</select></label>`;
    }).join('')}</div>`;
  }
  // Linhagens dos Reinos 1 e 2 têm um nome só para as três formas: a arte segue a forma do indivíduo (como na batalha).
  const arteFormaReino = (m) => (m && !m.arte && !arteDoIndividuo(m) ? arteDaFormaAliado(m.especie, formaEfetiva(m.especie, m.formaFase)) : null);
  const arteDe = (m) => (arteVisualInicial(m) ? IMG(arteVisualInicial(m)) : m?.arte ? IMG(m.arte) : arteDoIndividuo(m) ? `../../../${arteDoIndividuo(m)}` : arteFormaReino(m) ? IMG(arteFormaReino(m)) : artePequena(m.especie));
  // Card da Equipe: frame parado, de lado e virado para a direita (pose lateral da arena quando existe).
  function arteLadoEquipe(m, arte = arteDe(m)) {
    const rel = /assets\/.+$/.exec(arte)?.[0];
    if (!rel) return { src: arte, espelhar: false };
    const lado = spriteNoCampo({ ...m, arte: rel, lado: 'a' });
    return lado.src.includes('/batalha/poses/') || lado.escalaX < 0
      ? { src: lado.src, espelhar: lado.escalaX < 0 } : { src: arte, espelhar: false };
  }
  function renderSecundariosEquipados(estado, uid, contexto) {
    const rel = estado.idle?.reliquias;
    const pecas = rel?.equipadas?.[uid] || {};
    const itens = Object.values(PARTES_RELIQUIA).flatMap(parte => {
      const equipada = rel?.bolsa?.find(item => item?.id === pecas[parte.id]);
      const resumo = resumoAtributosSecundariosReliquia(equipada);
      return resumo ? [`<li><b>${esc(parte.nome)}:</b> ${esc(resumo)}</li>`] : [];
    });
    return itens.length ? `<details open data-eq-secundarios-reliquias="${contexto}"><summary>Atributos secundários das relíquias</summary><ul style="padding-inline-start:1.2em;margin-block:.35em;overflow-wrap:anywhere">${itens.join('')}</ul></details>` : '';
  }
  function renderFichaOnirico(eq, uid, acoesFicha) {
    const idx = eq.findIndex((o) => o.uid === uid);
    if (idx < 0) return '';
    const m = eq[idx];
    const atual = save();
    const f = fichaOnirico(m, atual);
    if (!f) return '';
    const arv = f.arvore;
    const evo = consultarEvolucaoForma(save(), idx);
    const essHtml = renderEssenciasEvolucao(evo, esc, IMG);
    const requisitosNormal = arv.proxima ? `<div class="cw-evo-requisitos">
        <b>Próxima forma: ${esc(arv.proxima.para)}</b>
        ${arv.bloqueada ? `<p role="status">${esc(arv.motivoBloqueio || 'Evolução bloqueada.')}</p>` : ''}
        <p>Nível: ${f.nivel}/${evo.nivelMinimo} · Fragmentos (${esc(NOME_ELEMENTO[evo.elemento] || evo.elemento)}): ${evo.saldo}/${evo.custo}</p>
        ${essHtml}
        <button class="btn-pri" data-evo-forma="${idx}" ${evo.podeEvoluir ? '' : 'disabled'}>Evoluir</button>
        ${!evo.temEssencias ? '<button class="btn-sec" data-desc-ir="torres">Onde conseguir essências</button>' : ''}
        ${renderBalaoTutorialModo(save(), 'evolucao_essencias')}
      </div>` : `<p class="cw-evo-requisitos">${arv.possuiArvore ? 'Forma final alcançada.' : 'Esta espécie não tem outra forma cadastrada.'}</p>`;
    const arteAtual = arteVisualInicial(m) || (sementilF1(m) ? arteSementilF1() : null);
    const arvoreHtml = renderTrilhaEvolucao({ u:m, arv, evo, esc, img:IMG, requisitosNormal, acoesFicha, arteAtual });
    const temaFicha = temaDeEquipe(f.elemento);
    return `<div class="bl mv1-ficha cw-ficha-evo" id="ficha-onirico" data-tema-evolucao="${temaFicha.id}" style="--evo-cenario:url('${IMG(temaFicha.cenario)}');--evo-acento:${temaFicha.brilho};--evo-cor:${temaFicha.fundo}">
      <div class="card-on" style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap">
        <h4>${esc(f.especie)} <small class="ficha-nivel" style="font-size:.82em;color:#fde68a;white-space:nowrap"><span data-cw-nivel-uid="${esc(m.uid)}">Nv.${f.nivel}</span> · T${f.tier ?? tierDaUnidade(m)} · ${estrelasDaUnidade(m)}★</small></h4>
        <button class="btn-sec" data-ficha-fechar="1">← ${fichaDiretaMini ? 'Voltar à Campanha Mini' : 'Voltar à Equipe'}</button>
      </div>
      ${renderSecundariosEquipados(atual, m.uid, "ficha")}
      ${ehLinhagemInicial(m) ? guardaRoupaFicha(m) : ''}
      ${arvoreHtml}
    </div>`;
  }
  // A ficha e a Formação usam a mesma prévia, sem alterar a unidade nem o save.
  // Guarda-roupa (16/12/2026): toda roupa liberada da espécie pode ser vestida
  // a qualquer momento; a shiny só depois de conseguir um shiny dela.
  function guardaRoupaFicha(m) {
    const inicial = inicialDaLinhagem(m.especie);
    const liberadas = guardaRoupaInicial(save(), m.especie);
    const vestida = visualInicialDe(m);
    const botoes = ROUPAS_INICIAIS.filter((v) => VISUAIS_INICIAIS[inicial]?.[v]?.arte).map((v) => {
      const dados = VISUAIS_INICIAIS[inicial][v];
      const nome = v === 'normal' ? 'Normal' : String(dados.rotulo).replace(/^Grátis · /, '');
      const el = dados.elemento || ELEMENTO_DA_ESPECIE[inicial];
      const elemento = ehInicialF1(m) && el ? ` · ${NOME_ELEMENTO[el] || el}` : '';
      if (!liberadas.includes(v)) return `<button type="button" class="btn-sec eq-roupa" disabled aria-disabled="true" title="Consiga um ${esc(inicial)} shiny para liberar">🔒 ${esc(nome)}</button>`;
      return `<button type="button" class="btn-sec eq-roupa" data-visual-inicial="${esc(m.uid)}:${v}" aria-pressed="${vestida === v}">${esc(nome)}${esc(elemento)}</button>`;
    }).join('');
    return `<div class="ln eq-guarda-roupa" role="group" aria-label="Guarda-roupa do ${esc(m.especie)}"><small>Roupa:</small>${botoes}${m.shiny || m.brilhante ? '<small>✦ Shiny</small>' : ''}${ehInicialF1(m) ? '' : `<small>roupa do ${esc(inicial)} · arte desta forma em produção</small>`}</div>`;
  }
  function atributosExibidosNaEquipe(m, estado, ficha = fichaOnirico(m, estado)) {
    const equipamento = previaEquipamentoMini(estado, m);
    return { hp: equipamento?.hp.total ?? ficha.hp, atq: equipamento?.atk.total ?? ficha.ataque,
      def: equipamento?.def.total ?? ficha.defesa, vel: ficha.velocidade,
      elemental: ficha.ataqueElementalMini, equipamento };
  }
  function renderComparacaoMini(perfil) {
    if (!perfil || !Object.values(perfil).some((v) => v.delta !== 0)) return '';
    const num = (n) => n.toLocaleString('pt-BR');
    const itens = [['HP', perfil.hp], ['Ataque', perfil.atk], ['Defesa', perfil.def]].map(([rotulo, v]) =>
      `<span>${rotulo} <b>${num(v.total)}</b>${v.delta ? ` <span class="ficha-equip-mini-ganho">(${v.delta > 0 ? '+' : ''}${num(v.delta)})</span>` : ''}</span>`
    ).join('');
    return `<details class="ficha-equip-mini"><summary>Detalhar bônus do equipamento na Mini</summary>
      <p class="ficha-equip-mini-resultados">${itens}</p><small>Relíquias e arma única; sem buffs ou Curva de teste.</small></details>`;
  }
  function renderPocoesEquipe(uid) {
    const m = (save().idle.equipe || []).find((o) => o.uid === uid);
    if (!m) return '';
    const pocoes = hwDe(save()).pocoes || {};
    return `<section class="equipe-pocoes" aria-label="Poções de XP para ${esc(m.especie)}">
      <h5>🧪 Poções de XP · ${esc(m.especie)}</h5>
      <p class="mut">Escolha uma poção para usar neste Onírico, direto pela Equipe.</p>
      <div class="ln">${Object.entries(POCOES).map(([id, p]) => {
        const qtd = pocoes[id] || 0;
        return `<button class="btn-sec" data-eq-pocao="${esc(id)}" data-eq-pocao-alvo="${esc(m.uid)}" ${qtd ? '' : 'disabled'} title="${esc(p.nome)} · ${esc(rotuloXpPocaoOnirico(p))}">🧪 ${esc(p.nome)} ×${qtd} <small>+${xpEfetivoPocaoOnirico(m, p).toLocaleString('pt-BR')} XP nesta dose</small></button>`;
      }).join('')}</div>
    </section>`;
  }
  // A ficha usa a ilustração transparente em resolução completa. Os previews de idle
  // (256×256) são sprites de jogo e não devem ser ampliados como retrato principal.
  function renderPocaoEmLote(m, id, p, estoque) {
    const qtd = Math.max(0, Math.floor(Number(estoque[id]) || 0));
    const nome = esc(p.nome);
    const xp = xpEfetivoPocaoOnirico(m, p).toLocaleString('pt-BR');
    return `<div class="eq-pocao-lote" title="${nome} · ${esc(rotuloXpPocaoOnirico(p))}">
      <b>${esc(p.icone)} ${nome} ×${qtd}</b><small>+${xp} XP na próxima dose</small>
      <label>Qtd. <input data-eq-pocao-qtd type="number" inputmode="numeric" min="1" step="1" max="${qtd || 1}" value="1" required ${qtd ? '' : 'disabled'} aria-label="Quantidade de ${nome}"></label>
      <button type="button" class="btn-sec" data-eq-pocao="${esc(id)}" data-eq-pocao-alvo="${esc(m.uid)}" ${qtd ? '' : 'disabled'} aria-label="Usar ${nome}">Usar</button>
    </div>`;
  }
  function renderAcoesFicha(eq, m) {
    if (!m) return '';
    const idx = eq.findIndex((u) => u.uid === m.uid);
    if (idx < 0) return '';
    const estoquePocoes = hwDe(save()).pocoes || {};
    const totalPocoes = Object.values(estoquePocoes).reduce((soma, n) => soma + (Number(n) || 0), 0);
    const t6 = tierDe(m) === 6;
    const previewEstrela = preverSubirEstrela(eq, idx, null, ESTRELAS_CFG, uidsProtegidosCopiaT6(save()), save()?.idle?.fragmentosMiticos?.[6]);
    const copiasDisponiveis = previewEstrela.disponiveis ?? eq.filter((u) => u.uid !== m.uid && u.especie === m.especie).length;
    const custoEstrela = previewEstrela.custo;
    const planoOvos = planejarSubirEstrelaComOvos(save(), idx);
    const resumoEstrela = estrelasDaUnidade(m) >= ESTRELAS_CFG.max
      ? `Máximo ${ESTRELAS_CFG.max}★`
      : previewEstrela.fragmentosT6
      ? `Fragmentos Míticos T6: ${previewEstrela.saldoFragmentosT6}/${previewEstrela.fragmentosT6}`
      : previewEstrela.ok
      ? `Cópias: ${copiasDisponiveis}/${custoEstrela}`
      : (custoEstrela != null ? `Cópias: ${copiasDisponiveis}/${custoEstrela}` : 'Custo em aberto');
    return `<div class="eq-sheet-controls">
      <div class="eq-sheet-action">
        <button type="button" data-eq-pocoes-toggle="1" aria-expanded="${pocoesAbertas}" title="Usar poções de XP no Onírico selecionado">🧪 Level + <small>(${totalPocoes} poç${totalPocoes === 1 ? 'ão' : 'ões'})</small></button>
        <small>Poções de XP</small>
      </div>
      <div class="eq-sheet-action">
        <button type="button" data-eq-star-up="${esc(m.uid)}" title="${esc(previewEstrela.motivo || resumoEstrela)}">Star Up · ${estrelasDaUnidade(m)}★</button>
        <small>${esc(t6 && custoEstrela != null ? `Cópias T6 idênticas: ${copiasDisponiveis}/${custoEstrela}` : resumoEstrela)}</small>
        ${planoOvos.ok ? `<button type="button" data-eq-star-ovo="${esc(m.uid)}">Subir estrela com ovo</button>
          <small>${planoOvos.ovos.length} ovo(s) compatível(is) da Mochila${planoOvos.copias.length ? ' + ' + planoOvos.copias.length + ' cópia(s) livre(s)' : ''}</small>` : ''}
      </div>
      <div class="eq-level-menu" ${pocoesAbertas ? '' : 'hidden'}><b>Escolha a poção e a quantidade para ${esc(m.especie)}</b><div class="eq-level-potions">
        ${Object.entries(POCOES).map(([id, p]) => renderPocaoEmLote(m, id, p, estoquePocoes)).join('')}
      </div></div>
    </div>`;
  }
  function abaEquipe() {
    const idle = save().idle, eq = idle.equipe || [];
    if (fichaUid && eq.some((o) => o.uid === fichaUid)) {
      const gerenciado = eq.find((o) => o.uid === fichaUid);
      const melhorias = `<section class="eq-gerenciar" aria-label="Melhorias e equipamentos de ${esc(gerenciado.especie)}">
          <h5>Melhorias do Onírico</h5>
          <button class="btn-sec" type="button" data-eq-reliquias-uid="${esc(gerenciado.uid)}">Relíquias</button>
          ${renderAcoesFicha(eq, gerenciado)}
        </section>`;
      // Na lição obrigatória a poção continua no início, ao alcance da seta.
      const pocoesTutorial = etapaTutorialInterativo(save()) === 'pocao' ? renderPocoesEquipe(fichaUid) : '';
      return pocoesTutorial + renderFichaOnirico(eq, fichaUid, melhorias);
    }
    const atributos = eq.map(atributosFiltroEquipe);
    const visiveis = eq.filter((_, i) => Object.entries(filtrosEquipe).every(([chave, valor]) => {
      const a = atributos[i];
      return !valor || chave === 'ordem' || (chave === 'elemento'
        ? condizComElemento(a.elemento, a.elementoSecundario, valor)
        : a[chave] === valor);
    }));
    visiveis.sort((a, b) => {
      if (filtrosEquipe.ordem === 'nome') return a.especie.localeCompare(b.especie, 'pt-BR');
      if (filtrosEquipe.ordem === 'classe') return infoClasse(a.especie).nome.localeCompare(infoClasse(b.especie).nome, 'pt-BR') || a.especie.localeCompare(b.especie, 'pt-BR');
      if (filtrosEquipe.ordem === 'elemento') return (a.elemento || ELEMENTO_DA_ESPECIE[a.especie] || 'neutro').localeCompare(b.elemento || ELEMENTO_DA_ESPECIE[b.especie] || 'neutro', 'pt-BR') || a.especie.localeCompare(b.especie, 'pt-BR');
      const delta = (Number(b.nivel) || 1) - (Number(a.nivel) || 1);
      return (filtrosEquipe.ordem === 'nivel-asc' ? -delta : delta) || a.especie.localeCompare(b.especie, 'pt-BR');
    });
    let emFoco = visiveis.find((m) => m.uid === uidEquipeFoco);
    if (!emFoco && visiveis.length) {
      const uidAtivo = R.formacaoDe(idle).find(Boolean);
      emFoco = visiveis.find((m) => m.uid === uidAtivo) || visiveis[0];
    }
    // Fora da forma 2, a arte da forma atual vence o retrato padrão da espécie (que é a forma 2).
    const formaCatalogoEquipe = (m) => { const a = arteFormaReino(m); return a && !/\/02\.png$/.test(a) ? { arte: a } : null; };
    const arteCatalogoEquipe = (m) => {
      if (arteVisualInicial(m)) return IMG(arteVisualInicial(m));
      if (sementilF1(m)) return perfilSementilF1();
      const forma = formaCatalogoEquipe(m);
      return forma ? IMG(forma.arte) : arteDe(m);
    };
    const col = visiveis.map((m) => {
      const sel = m.uid === emFoco?.uid;
      const tier = tierDe(m), est = estrelasDaUnidade(m);
      return `<div class="mini eq-col${sel ? ' em-foco' : ''}" style="--eq-card-tier:${corMolduraDoTier(tier)}">
        <button class="eq-col-focus" data-eq-foco="${esc(m.uid)}" aria-label="Selecionar ${esc(m.especie)}" aria-pressed="${sel ? 'true' : 'false'}">
        <div class="eq-retrato" data-eq-centro${palcoBrilhanteEquipe(m)}><img src="${esc(arteVisualInicial(m) || sementilF1(m) || formaCatalogoEquipe(m) ? arteCatalogoEquipe(m) : (retratoEquipe(m.especie) ? IMG(retratoEquipe(m.especie)) : arteCatalogoEquipe(m)))}" alt="" loading="lazy"${marcaIdleSementilF1(m)}></div>
        <span class="eq-roster-info"><b style="color:${apresentacaoElemento(elementoDaRoupaInicial(m) || m.elemento || ELEMENTO_DA_ESPECIE[m.especie]).cor}">${esc(m.especie)}</b><small>${marcaElementos(elementoDaRoupaInicial(m) || m.elemento || ELEMENTO_DA_ESPECIE[m.especie] || 'neutro', ESPECIES[m.especie]?.elementoSecundario)}</small><small><span data-cw-nivel-uid="${esc(m.uid)}">Nv.${m.nivel || 1}</span> · <span style="color:${COR_TIER[tier] || '#cbd5e1'}">T${tier}</span> · ${badgeEstrelas(est, true)}</small></span>
        </button><button class="btn-sec eq-col-ficha" data-ficha-abrir="${m.uid}" aria-label="Abrir ficha de ${esc(m.especie)}">Ficha</button>
      </div>`;
    }).join('');
    const ff = emFoco ? fichaOnirico(emFoco, save()) : null;
    const xpNoNivel = ff ? Math.max(0, Math.min(xpPara(ff.nivel), ff.xp - xpTotal(ff.nivel))) : 0;
    const arteFoco = emFoco ? arteCatalogoEquipe(emFoco) : null;
    const ladoFoco = !emFoco ? null : arteVisualInicial(emFoco)
      ? { src: IMG(arteVisualInicial(emFoco)), espelhar: false }
      : sementilF1(emFoco)
      ? { src: perfilSementilF1(true), espelhar: false } : arteLadoEquipe(emFoco, arteFoco);
    const retratoReserva = arteFoco && arteFoco !== ladoFoco?.src ? arteFoco : null;
    const tema = temaDeEquipe(ff?.elemento);
    const rel = emFoco ? save()?.idle?.reliquias : null;
    const pecas = emFoco ? Object.values(PARTES_RELIQUIA).map((p) => {
      const equipada = (Array.isArray(rel?.bolsa) ? rel.bolsa : []).find(item => item && item.id === rel?.equipadas?.[emFoco.uid]?.[p.id]);
      const secundarios = resumoAtributosSecundariosReliquia(equipada);
      const texto = equipada ? `${p.nome} · ${equipada.conjunto} +${equipada.reforco || 0}${secundarios ? ' · ' + secundarios : ''}` : `${p.nome} · Vazio`;
      // Botões NÃO aninhados no <button class="eq-gear"> (HTML inválido e o clique cairia na Forja):
      // o wrapper carrega o slot + Trocar/Desequipar quando há peça equipada.
      return `<span class="eq-gear-wrap"><button type="button" class="eq-gear" data-eq-reliquias-uid="${esc(emFoco.uid)}" data-eq-reliquias-parte="${p.id}" data-vazio="${!equipada}" aria-label="${esc(texto)}" title="${esc(texto)}">${htmlIconeSlotReliquia(p.id, equipada)}<span class="eq-gear-label" aria-hidden="true">${esc(p.nome)}</span></button>${equipada ? `<span class="eq-gear-mini-acoes"><button type="button" class="btn-sec eq-gear-mini" data-eq-trocar-reliquia="${esc(emFoco.uid)}:${esc(p.id)}" aria-label="Trocar ${esc(p.nome)}">Trocar</button><button type="button" class="btn-sec eq-gear-mini" data-rel-deseq="${esc(emFoco.uid)}:${esc(p.id)}" aria-label="Desequipar ${esc(p.nome)}">Tirar</button></span>` : ''}</span>`;
    }) : [];

    const criticoEquip = emFoco ? perfilCombateEquipamento(estadoEquipamentoParaPrevia(save(), emFoco.uid), emFoco.uid).critico : 0;
    const criticoMini = ff ? chanceCriticoCampanhaMini(ff.classeInfo.id, criticoEquip) : 0;
    const elementoSecundarioFicha = ff ? ESPECIES[emFoco.especie]?.elementoSecundario : null;
    const formaMostrada = emFoco ? formaEfetiva(emFoco.especie, emFoco.formaFase) : 1;
    const bonusDaForma = formaMostrada === 3 ? 50 : formaMostrada === 2 ? 30 : 0;
    const statusExibido = ff ? atributosExibidosNaEquipe(emFoco, save(), ff) : null;
    const conjuntosAtributos = ff ? [['♥','HP',statusExibido.hp],['⚔','Ataque',statusExibido.atq],['⛨','Defesa',statusExibido.def],['➤','Velocidade',statusExibido.vel],
      ['✧','Crítico (Mini)',criticoMini * 100,'%'],
      ...(ff.ataqueElementalMini ? [['✦','Poder elemental (Mini)',ff.ataqueElementalMini]] : [])] : [];
    const guiaPocao = etapaTutorialInterativo(save()) === 'pocao' ? `<section class="eq-pocao-guia" aria-label="Tutorial de poções">
      <p>Selecione o Onírico que você quer fortalecer e use uma poção de XP.${emFoco ? ` Selecionado: <b>${esc(emFoco.especie)}</b>.` : ' Limpe os filtros para escolher.'}</p>
    </section>` : '';
    return guiaPocao + `<div class="eq-sheet eq-palco-ficha eq-palco-leitura" data-tema-equipe="${tema.id}">
      <section class="eq-sheet-panel eq-sheet-left" aria-label="Atributos e habilidades do Onírico selecionado">
        ${ff ? `<div class="eq-classe-acoes"><p class="eq-ident">${marcaElementos(ff.elemento, elementoSecundarioFicha)} · ${ff.classeInfo?.icone || ''} ${esc(ff.classe)}</p>
          <button type="button" class="btn-pri eq-gear-auto" data-eq-auto-equipar="1" data-rel-rec="${esc(emFoco.uid)}" title="Equipar as relíquias recomendadas neste Onírico">Auto equipar</button></div>
          <h3 style="color:${apresentacaoElemento(ff.elemento).cor}">${esc(emFoco.especie)}</h3><span class="eq-ident">Nv. ${ff.nivel} · T${ff.tier} · F${formaMostrada} · ${badgeEstrelas(ff.estrelas)}</span>
          <progress class="eq-medidor-xp" value="${xpNoNivel}" max="${xpPara(ff.nivel)}" title="${Math.round(xpNoNivel * fatorRitmoXp(ff.nivel)).toLocaleString('pt-BR')} / ${xpParaReal(ff.nivel).toLocaleString('pt-BR')} XP" aria-label="Experiência para o próximo nível"></progress>
          <h4>Atributos</h4>
          ${bonusDaForma ? `<small class="eq-ident" data-eq-bonus-forma>F${formaMostrada} · +${bonusDaForma}% de HP, Ataque, Defesa e Velocidade em relação à F1</small>` : ''}
          ${conjuntosAtributos.map(([icone,nome,valor,sufixo = '']) => `<div class="eq-sheet-stat"><span><i aria-hidden="true">${icone}</i> ${nome}</span><b>${Number(valor).toLocaleString('pt-BR')}${sufixo}</b></div>`).join('')}
          ${ff.ataqueElementalMini ? '<small>Só em habilidades que causam dano elemental; não aumenta o ataque simples.</small>' : ''}
          ${renderComparacaoMini(statusExibido.equipamento)}
          ${renderSecundariosEquipados(save(), emFoco.uid, "formacao")}
          <h4>Habilidades</h4>
          <ul class="eq-hab-lista">${ff.kitCombate.map((hb) => {
            const arte = arteHabilidadeEquipe(hb, ff.elemento);
            const skin = filtroSkinHabilidades(emFoco);
            const icone = `<span class="eq-hab-icone" aria-hidden="true" style="--hab-luz:${(skin && acentoSkinHabilidades(emFoco)) || arte.luz}${skin ? `;--hab-skin:${skin}" data-hab-skin="${paletaSkinHabilidades(emFoco)}` : ''}">${arte.caminho ? `<img src="${IMG(arte.caminho)}" alt="">` : arte.svg}</span>`;
            return renderHabilidadeEquipe(hb, ff, icone, esc);
          }).join('')}</ul>` : '<h3>Nenhum Onírico</h3><p>Nenhum Onírico corresponde aos filtros.</p>'}
      </section>
      <section class="eq-sheet-panel eq-sheet-stage" aria-label="Retrato de corpo inteiro e equipamentos do Onírico">
        <p class="eq-palco-label" aria-hidden="true">Onírico selecionado</p>
        <div class="eq-gear-col">${pecas.slice(0,2).join('')}</div>
        <div class="eq-sheet-art" data-eq-enquadrar="1"${emFoco ? palcoBrilhanteEquipe(emFoco) : ''}>${emFoco ? `<img src="${esc(ladoFoco.src)}" alt="${esc(emFoco.especie)}" loading="eager" data-eq-lado${marcaIdleSementilF1(emFoco)}${ladoFoco.espelhar ? ' data-ref-espelhar="1"' : ''}${retratoReserva ? ` data-eq-reserva="${esc(retratoReserva)}"` : ''}
          onerror="const reserva=this.dataset.eqReserva;if(reserva){delete this.dataset.eqReserva;this.removeAttribute('data-ref-espelhar');this.removeAttribute('data-idle-sementil');this.src=reserva;}else{this.hidden=true;this.nextElementSibling.hidden=false;}"><span role="status" hidden>Retrato indisponível</span>` : '<span>Selecione um Onírico</span>'}</div>
        <div class="eq-gear-col">${pecas.slice(2).join('')}</div>
        ${emFoco ? '<p class="eq-palco-legenda">Relíquias · Selecione um espaço para equipar</p>' : ''}
      </section>
      <section class="eq-sheet-panel eq-sheet-roster" aria-label="Oníricos da conta">
        <div class="eq-roster-top"><h4>Oníricos · ${visiveis.length}/${eq.length}</h4>
          <details class="eq-filtros-menu"><summary>Filtros</summary>${renderFiltrosEquipe(atributos)}</details>
        </div>
        <div class="eq-sheet-roster-list">${col || '<p>Nenhum Onírico corresponde aos filtros.</p>'}</div>
      </section>
    </div>`;
  }
  let vagaFormacao = 0, buscaFormacao = '', detalhesFormacao = false;
  let filtrosFormacao = novosFiltrosFormacao();
  function abrirFormacao({ voltarFormacaoRefugio = false } = {}) {
    if (painel && painel !== 'formacao') {
      historicoExp.push({ painel, aba, fichaUid, voltarFormacaoRefugio });
      if (historicoExp.length > 20) historicoExp.shift();
    }
    if (painel === 'descanso') origemPainelExp = 'descanso';
    painel = 'formacao'; aba = 0; fichaUid = null; selEq = null;
    vagaFormacao = 0; buscaFormacao = ''; filtrosFormacao = novosFiltrosFormacao(); detalhesFormacao = false; render(true);
    if (voltarFormacaoRefugio) modal.querySelector('[data-form-vaga="0"]')?.focus({ preventScroll: true });
  }
  function atualizarBuscaFormacao() {
    atualizarColecaoFormacao(modal.querySelector('[data-form-colecao]'), buscaFormacao, filtrosFormacao);
  }
  function limparFiltrosFormacao() {
    buscaFormacao = '';
    filtrosFormacao = novosFiltrosFormacao();
    const busca = modal.querySelector('[data-form-busca]');
    busca.value = '';
    modal.querySelectorAll('[data-form-filtro]').forEach((select) => { select.value = ''; });
    busca.focus({ preventScroll: true });
    atualizarBuscaFormacao();
  }
  function abrirDetalhesFormacao(uid) {
    const idle = save().idle;
    if (R.formacaoDe(idle)[vagaFormacao] !== uid || !idle.equipe?.some((m) => m.uid === uid)) return;
    historicoExp.push({ painel, aba, fichaUid, filtrosAntes: { ...filtrosEquipe }, uidEquipeFoco,
      formacaoDetalhesUid: uid, scrollFormacaoAntes: modal.querySelector('.formacao-lista')?.scrollTop || 0 });
    painel = 'equipe'; aba = 0; fichaUid = null; selEq = null; uidEquipeFoco = uid;
    for (const chave of Object.keys(filtrosEquipe)) {
      if (chave !== 'ordem') filtrosEquipe[chave] = '';
    }
    render(true);
    // A Equipe acabou de abrir no topo da coleção. O cartão selecionado
    // pode estar longe na lista; permita que o foco o traga à vista.
    modal.querySelector('.eq-col.em-foco [data-eq-foco]')?.focus();
  }
  function limparConfirmacaoPreset(opcoes) {
    const painel = opcoes?.querySelector('[data-form-excluir-painel]');
    if (!painel) return;
    painel.hidden = true;
    delete painel.dataset.nome;
    painel.querySelector('[data-form-excluir-texto]').textContent = '';
  }
  function tocarOpcoesFormacao(t) {
    const d = t.dataset, idle = save().idle;
    const opcoes = t.closest('details');
    const ler = (seletor) => opcoes?.querySelector(seletor)?.value || '';
    if (d.formFecharOpcoes) { limparConfirmacaoPreset(opcoes); opcoes.open = false; opcoes.querySelector('summary')?.focus(); return; }
    if (d.formCancelarExclusao) {
      limparConfirmacaoPreset(opcoes);
      opcoes.querySelector('[data-form-pedir-exclusao]')?.focus({ preventScroll: true });
      return;
    }
    if (d.formPedirExclusao) {
      const nome = ler('[data-form-preset]');
      if (!nome) { mostrarToast('Escolha qual time salvo quer excluir.', 2600); return; }
      const painelExcluir = opcoes.querySelector('[data-form-excluir-painel]');
      abrirConfirmacaoExclusaoPreset(painelExcluir, nome);
      return;
    }
    let r, aviso;
    if (d.formAuto) {
      const exigencias = lerMinimosFormacao(opcoes);
      r = autoFormarEquipe(idle, exigencias, (m) => fichaOnirico(m, null, { baseClasseMini: false }));
      aviso = 'Formação montada.';
      if (!r.ok) {
        let mensagem = `${r.motivo} Formação mantida.`;
        if (r.falta) {
          const { elemento, quantidade, disponiveis } = r.falta;
          const nome = NOME_ELEMENTO[elemento] || elemento;
          mensagem = `Pedido: ${quantidade} de ${nome}. Você tem ${disponiveis} disponíveis. Formação mantida.`;
        }
        const feedback = opcoes.querySelector('[data-form-erro]');
        feedback.hidden = false;
        feedback.textContent = mensagem;
        mostrarToast(mensagem, 4000);
        return;
      }
    } else if (d.formSalvarPreset) {
      r = criarPresetFormacao(idle, ler('[data-form-nome-preset]'));
      aviso = r.ok && `Time “${r.nome}” salvo.`;
    } else if (d.formAplicar) {
      r = aplicarPresetFormacao(idle, ler('[data-form-preset]'));
      aviso = r.ok && `Time “${r.nome}” aplicado com ${r.ocupadas}/4 Oníricos disponíveis.`;
    } else if (d.formExcluir) {
      const confirmacao = t.closest('[data-form-excluir-painel]');
      const nome = ler('[data-form-preset]');
      if (!nome || !confirmacao || confirmacao.hidden || confirmacao.dataset.nome !== nome) {
        limparConfirmacaoPreset(opcoes);
        return;
      }
      r = excluirPresetFormacao(idle, nome);
      aviso = r.ok && `Time salvo “${r.nome}” excluído. Seus Oníricos foram mantidos.`;
    } else return;
    if (!r.ok) { mostrarToast(r.motivo, 3600); return; }
    salvar(); render();
    mostrarToast(aviso, 2800);
    modal.querySelector(d.formAuto ? '.formacao-opcoes details:first-child summary' : '.formacao-opcoes details:last-child summary')?.focus();
  }
  function soltarFormacao({ fonte, alvo }) {
    if (painel !== 'formacao') return;
    const idle = save().idle;
    const origem = fonte.dataset.formOrigem;
    const destino = alvo.dataset.formVaga;
    if (destino !== undefined) {
      if (origem === destino) return;
      if (origem !== undefined) R.trocarVagas(idle, Number(origem), Number(destino));
      else {
        const uid = fonte.dataset.formUid;
        if (!idle.equipe?.some((m) => m.uid === uid)) return;
        R.colocarNaVaga(idle, uid, Number(destino));
      }
      vagaFormacao = Number(destino);
    } else if (origem !== undefined) {
      if (!R.tirarDaVaga(idle, Number(origem))) {
        mostrarToast('Mantenha um Onírico ativo. Você pode substituí-lo direto.', 3000);
        return;
      }
      vagaFormacao = Number(origem);
    } else return;
    detalhesFormacao = Boolean(R.formacaoDe(idle)[vagaFormacao]);
    salvar(); render();
    modal.querySelector(`[data-form-vaga="${vagaFormacao}"]`)?.focus({ preventScroll: true });
  }
  const escapeNoArrasteFormacao = instalarArrasteFormacao(modal, { soltar: soltarFormacao });
  function tocarFormacao(d) {
    const idle = save().idle;
    if (d.formVaga !== undefined) {
      const indice = Number(d.formVaga);
      if (!Number.isInteger(indice) || indice < 0 || indice >= R.formacaoDe(idle).length) return;
      vagaFormacao = indice;
      detalhesFormacao = Boolean(R.formacaoDe(idle)[indice]);
    } else if (d.formRemover !== undefined) {
      if (!R.formacaoDe(idle)[vagaFormacao] || !R.tirarDaVaga(idle, vagaFormacao)) return;
      salvar();
    } else if (d.formUid) {
      if (!idle.equipe?.some((m) => m.uid === d.formUid)) return;
      R.colocarNaVaga(idle, d.formUid, vagaFormacao);
      salvar();
    } else return;
    detalhesFormacao = Boolean(R.formacaoDe(idle)[vagaFormacao]);
    render();
    const foco = d.formUid ? Array.from(modal.querySelectorAll('[data-form-uid]')).find((b) => b.dataset.formUid === d.formUid) : modal.querySelector(`[data-form-vaga="${vagaFormacao}"]`);
    foco?.focus({ preventScroll: true });
  }
  function voltarDaBolsaEquipe() {
    if (painel !== 'reliquias' || !reliquiasUi.contextoEquipe) return false;
    const uid = reliquiasUi.uid, parte = reliquiasUi.voltaParte, fichaOrigem = reliquiasUi.voltaFichaUid;
    if ((save()?.idle?.equipe || []).some((m) => m.uid === uid)) uidEquipeFoco = uid;
    reliquiasUi.contextoEquipe = false; painel = 'equipe'; aba = 0; fichaUid = fichaOrigem;
    reliquiasUi.voltaFichaUid = reliquiasUi.voltaParte = reliquiasUi.focoReforco = null;
    render(true);
    const entrada = [...modal.querySelectorAll('[data-eq-reliquias-uid]')].find((el) =>
      el.dataset.eqReliquiasUid === (fichaOrigem || uid) && (el.dataset.eqReliquiasParte || null) === parte);
    (entrada || modal.querySelector('#exp-fechar'))?.focus();
    return true;
  }
  const travaConsumoFicha = criarTravaAcaoRepetida(); // N367
  function tocarEquipe(d, botao) {
    const idle = save().idle;
    if (d.eqFoco) {
      if ((idle.equipe || []).some((m) => m.uid === d.eqFoco)) uidEquipeFoco = d.eqFoco;
      fichaUid = null;
      pocoesAbertas = false;
      return true;
    }
    if (d.eqReliquiasUid) {
      reliquiasUi.uid = d.eqReliquiasUid;
      reliquiasUi.parte = Object.hasOwn(PARTES_RELIQUIA, d.eqReliquiasParte || '') ? d.eqReliquiasParte : null;
      reliquiasUi.raridade = null;
      reliquiasUi.contextoEquipe = true;
      reliquiasUi.voltaFichaUid = fichaUid;
      reliquiasUi.voltaParte = reliquiasUi.parte;
      reliquiasUi.elemento = null;
      reliquiasUi.limite = 0;
      reliquiasUi.focoReforco = null;
      painel = 'reliquias'; aba = 0;
      return true;
    }
    if (d.eqTrocarReliquia) {
      // Trocar: mesmo caminho do clique em slot vazio (abre a Bolsa filtrada no slot).
      const [uid, parte] = String(d.eqTrocarReliquia).split(':');
      if ((idle.equipe || []).some((m) => m.uid === uid) && Object.hasOwn(PARTES_RELIQUIA, parte || '')) {
        reliquiasUi.uid = uid;
        reliquiasUi.parte = parte;
        reliquiasUi.raridade = null;
        reliquiasUi.contextoEquipe = true;
        reliquiasUi.voltaFichaUid = fichaUid;
        reliquiasUi.voltaParte = parte;
        reliquiasUi.elemento = null;
        reliquiasUi.limite = 0;
        reliquiasUi.focoReforco = null;
        painel = 'reliquias'; aba = 0;
        return true;
      }
      return false;
    }
    if (d.eqPocao) {
      const alvo = String(d.eqPocaoAlvo || fichaUid || '');
      const idx = (idle.equipe || []).findIndex((m) => m.uid === alvo);
      if (idx < 0 || !Object.hasOwn(POCOES, d.eqPocao)) return true;
      const campo = botao?.closest('.eq-pocao-lote')?.querySelector('[data-eq-pocao-qtd]');
      const qtd = campo ? campo.valueAsNumber : 1;
      if (!Number.isSafeInteger(qtd) || qtd < 1) return true;
      // Duplo clique usava a poção 2×: o botão recriado continua habilitado
      // (saldo cobre outra dose) e refocado na mesma posição. A chave não
      // leva a quantidade — o render recria o campo com value=1.
      if (!travaConsumoFicha(`pocao:${alvo}:${d.eqPocao}`)) return true;
      const resultado = usarPocao(save(), String(idx), d.eqPocao, qtd);
      mostrarToast(resultado.ok ? `${resultado.qtdUsada} ${resultado.qtdUsada === 1 ? 'poção' : 'poções'} · +${resultado.xpAplicado.toLocaleString('pt-BR')} XP · Nível ${resultado.antes} → ${resultado.depois}` : resultado.motivo, 3000);
      if (resultado.ok) {
        if (avancarTutorialInterativo(save(), 'pocao')) mostrarToast('Pronto! Seu Onírico recebeu XP. Continue sua aventura.', 3500);
        salvar();
      }
      return true;
    }
    if (d.eqStarOvo) {
      if (document.getElementById('eq-star-ovo-confirmacao')?.open) return true;
      const conta = save();
      const uid = d.eqStarOvo;
      const fichaAberta = () => painel === 'equipe' && fichaUid === uid && modal.classList.contains('aberto');
      if (!fichaAberta()) return true;
      const idx = (idle.equipe || []).findIndex(m => m.uid === uid);
      const plano = planejarSubirEstrelaComOvos(conta, idx);
      if (!plano.ok) { mostrarToast(plano.motivo, 3000); return true; }
      const dlg = document.createElement('dialog');
      dlg.id = 'eq-star-ovo-confirmacao';
      dlg.setAttribute('aria-labelledby', 'eq-star-ovo-titulo');
      dlg.style.cssText = 'box-sizing:border-box;max-width:min(90vw,28rem);max-height:86dvh;overflow:auto;border-radius:12px;padding:16px;background:#231a37;color:#fff3df;border:1px solid #b48fe3';
      const lista = plano.copias.map(c => `${c.especie} · T${c.tier} · Nv. ${c.nivel} · ${c.estrelas}★`).map(x => `<li>${esc(x)}</li>`).join('');
      const nomesOvos = plano.ovos.map(o => esc(o.especie)).join(', ');
      dlg.innerHTML = `<h3 id="eq-star-ovo-titulo">Usar ovos para aumentar a estrela?</h3>
        <p>${esc(plano.principal.especie)} · ${plano.de}★ → ${plano.para}★.</p>
        <p>Consumir ${plano.ovos.length} ovo(s) normal(is) T${tierDe(plano.principal)} da Mochila, sem chocar: ${nomesOvos}.${lista ? ' Também consumirá as cópias abaixo:' : ''}</p>
        ${lista ? '<ul>' + lista + '</ul>' : ''}
        <button type="button" class="btn-sec" data-eq-star-ovo-cancelar autofocus>Cancelar</button>
        <button type="button" class="btn-pri" data-eq-star-ovo-confirmar>Consumir e aumentar estrela</button>`;
      const cancelar = dlg.querySelector('[data-eq-star-ovo-cancelar]');
      const confirmar = dlg.querySelector('[data-eq-star-ovo-confirmar]');
      let aplicada = false;
      cancelar.addEventListener('click', () => dlg.close());
      dlg.addEventListener('keydown', e => { if (e.key === 'Escape') e.stopPropagation(); });
      dlg.addEventListener('close', () => {
        dlg.remove();
        if (save() !== conta || !fichaAberta()) return;
        const origem = aplicada ? modal.querySelector('[data-eq-star-up]')
          : (botao?.isConnected ? botao
            : Array.from(modal.querySelectorAll('[data-eq-star-ovo]')).find(el => el.dataset.eqStarOvo === uid))
            || modal.querySelector('[data-eq-star-up]');
        origem?.focus({ preventScroll: true });
      }, { once: true });
      confirmar.addEventListener('click', () => {
        if (confirmar.disabled) return;
        confirmar.disabled = true;
        const atual = save() !== conta ? { ok: false, motivo: 'A conta mudou. Abra a confirmação novamente.' }
          : !fichaAberta() ? { ok: false, motivo: 'A ficha mudou. Abra a confirmação novamente.' }
            : subirEstrelaComOvos(conta, plano);
        aplicada = atual.ok;
        dlg.close();
        if (aplicada) {
          salvar();
          render();
          mostrarToast(`${atual.unidade.especie}: ${atual.de}★ → ${atual.para}★ · ${atual.ovosConsumidos} ovo(s) e ${atual.consumidas.length} cópia(s) consumida(s)`, 3400);
        } else mostrarToast(atual.motivo, 3200);
      });
      document.body.append(dlg);
      dlg.showModal();
      cancelar.focus();
      return true;
    }
    if (d.eqStarUp) {
      if (!travaConsumoFicha(`star:${d.eqStarUp}`)) return true; // N367: duplo clique
      const idx = (idle.equipe || []).findIndex((m) => m.uid === d.eqStarUp);
      if (idx < 0) { mostrarToast('Onírico não encontrado.', 2600); return true; }
      const resultado = subirEstrela(save(), idx);
      mostrarToast(resultado.ok
        ? `${resultado.unidade.especie}: ${resultado.de}★ → ${resultado.para}★ · ${resultado.fragmentosT6 ? `${resultado.fragmentosT6} Fragmento(s) Mítico(s) T6` : `${resultado.consumidas.length} cópia(s) consumida(s)`}`
        : resultado.motivo, 3200);
      if (resultado.ok) salvar();
      return true;
    }
    if (d.fichaFechar && fichaDiretaMini) {
      fecharModal('modal-exp'); painel = null; fichaUid = null; fichaDiretaMini = false;
      return true;
    }
    if (d.fichaFechar) { uidEquipeFoco = fichaUid || uidEquipeFoco; fichaUid = null; $('#exp-corpo').scrollTop = 0; return true; }
    if (d.fichaAbrir) { fichaUid = d.fichaAbrir; pocoesAbertas = false; $('#exp-corpo').scrollTop = 0; return true; }
    if (d.visualInicial) {
      const [uid, visual] = String(d.visualInicial).split(':');
      const membro = (save().idle.equipe || []).find((o) => o.uid === uid);
      if (membro && definirVisualInicial(membro, visual, save())) salvar();
      return true;
    }
    if (d.fichaEscalar) { abrirFormacao(); buscaFormacao = idle.equipe?.find((m) => m.uid === d.fichaEscalar)?.especie || ''; return true; }
    if (d.evoForma !== undefined) {
      const uidEvo = idle.equipe?.[Number(d.evoForma)]?.uid ?? d.evoForma;
      if (!travaConsumoFicha(`evo:${uidEvo}`)) return true; // N367: duplo clique
      const r = evoluirFormaOnirico(save(), Number(d.evoForma));
      mostrarToast(r.ok ? `${r.de} evoluiu para ${r.para}!` : r.motivo, 2800);
      if (r.ok) salvar();
      return true;
    }
    if (d.eqCancelar) { selEq = null; return true; }
    if (d.eqTirar !== undefined) { if (!R.tirarDaVaga(idle, Number(d.eqTirar))) mostrarToast('Mantenha ao menos um Onírico na formação.', 2200); selEq = null; salvar(); return true; }
    if (d.eqCol) {
      if (selEq?.tipo === 'vaga') { R.colocarNaVaga(idle, d.eqCol, selEq.vaga); selEq = null; salvar(); }
      else { fichaUid = null; pocoesAbertas = false; selEq = { tipo: 'col', uid: d.eqCol }; }
      return true;
    }
    if (d.eqVaga !== undefined) {
      const v = Number(d.eqVaga), f = R.formacaoDe(idle);
      if (selEq?.tipo === 'col') { R.colocarNaVaga(idle, selEq.uid, v); selEq = null; salvar(); }
      else if (selEq?.tipo === 'vaga') { if (selEq.vaga !== v) { R.trocarVagas(idle, selEq.vaga, v); salvar(); } selEq = null; }
      else if (f[v]) selEq = { tipo: 'vaga', vaga: v };
      return true;
    }
    return false;
  }
  // arrastar uma vaga sobre outra (toque ou mouse)
  (function arrastoVagas() {
    let de = null, fantasma = null;
    document.addEventListener('pointerdown', (e) => { const b = e.target.closest?.('#modal-exp .eq-vaga:not(.vazia)'); if (!b) return; de = { vaga: Number(b.dataset.eqVaga), x: e.clientX, y: e.clientY, moveu: false, img: b.querySelector('img.sp')?.src }; });
    document.addEventListener('pointermove', (e) => {
      if (!de) return; if (!de.moveu && Math.hypot(e.clientX - de.x, e.clientY - de.y) < 8) return;
      de.moveu = true; if (!fantasma) { fantasma = document.createElement('img'); fantasma.src = de.img || ''; fantasma.style.cssText = 'position:fixed;width:64px;height:64px;object-fit:contain;pointer-events:none;z-index:99;opacity:.85'; document.body.append(fantasma); }
      fantasma.style.left = `${e.clientX - 32}px`; fantasma.style.top = `${e.clientY - 32}px`;
    });
    document.addEventListener('pointerup', (e) => {
      if (!de) return; const d = de; de = null; fantasma?.remove(); fantasma = null; if (!d.moveu) return;
      const alvo = document.elementFromPoint(e.clientX, e.clientY)?.closest?.('#modal-exp .eq-vaga'); if (!alvo) return;
      const v = Number(alvo.dataset.eqVaga); if (v !== d.vaga) { R.trocarVagas(save().idle, d.vaga, v); salvar(); } selEq = null; render(); window.__eqArrastou = Date.now();
    });
  })();

  // ---------- Caçadas e Calabouço ----------
  function abaCacadas() {
    const s = fab(); let h = `<div class="bl"><h4>Materiais</h4><p>🌿 Fibra <b>${s.materiais.fibra}</b> · 💠 Cristal <b>${s.materiais.cristal}</b></p><p class="mut">Ligue o Auto-Caça (botão Auto) dentro da Caçada. Os abates rendem materiais.</p></div>`;
    for (const c of CACADAS) { const ab = R.questFeita(save(), c.requer); h += `<div class="bl"><h4>${esc(c.nome)}</h4><p>Materiais: ${Object.keys(c.materiais).map((k) => FAB.materiais[k].icone + ' ' + FAB.materiais[k].nome).join(', ')} · Oníricos: ${c.onir.join(', ')}</p>${ab ? `<div class="ln"><button class="btn-pri" data-entrar="${c.id}">Entrar</button></div>` : `<p class="ruim">🔒 Libera ao concluir a missão "${esc(c.requer)}" da história.</p>`}</div>`; }
    return h;
  }
  function abaCalabouco() {
    const e = exp(), s = fab();
    if (!R.aberto(save(), 'calabouco')) return '<div class="bl"><h4>🔒 Calabouço</h4><p>Abre depois de derrotar o Espírito da Floresta na Campanha.</p></div>';
    const run = e.calabouco.run; const itens = s.gestao.itens;
    let h = `<div class="bl">${!run || run.pago ? imgFallback(CALABOUCO.fundo, CALABOUCO.fundoFallback, 'cal-capa', CALABOUCO.nome) : ''}<h4>${esc(CALABOUCO.nome)}</h4><p>Consumíveis: 🧪 Tônico <b>${itens.tonico || 0}</b> · ${icoItem(FAB.gestao.itens.tonico_concentrado, '⚗️')} Concentrado <b>${itens.tonico_concentrado || 0}</b> · 🍲 Ração <b>${itens.racao || 0}</b> · Concluídos: ${e.calabouco.feitos}</p></div>`;
    if (!run || run.pago) {
      if (run?.pago) h += `<div class="bl"><h4>Resultado</h4>${run.log.slice(-4).map((l) => `<p>• ${esc(l)}</p>`).join('')}<p>Ganhos pagos: ${Object.entries(run.pagos || {}).map(([k, v]) => `${v} ${k}`).join(' · ') || 'nada'}</p></div>`;
      return h + `<div class="ln"><button class="btn-pri" data-cal-entrar="1">Entrar no calabouço</button></div>`;
    }
    const sala = CALABOUCO.salas[run.sala];
    const form = R.membrosFormacao(save().idle);
    const hpPct = Math.round((run.hpMedia ?? 1) * 100);
    const precisaCura = form.some(({ m }) => (run.vida?.[m.uid] ?? run.hpMedia ?? 1) < 1) || (run.hpMedia ?? 1) < 1;
    const carta = CALABOUCO.cartas?.[sala?.tipo];
    const membrosTxt = form.map(({ m }) => `${esc(m.especie)} ${Math.round((run.vida?.[m.uid] ?? run.hpMedia ?? 1) * 100)}%`).join(' · ');
    h += `<div class="bl"><div class="cal-sala">${carta ? imgFallback(carta, '', 'cal-carta', sala?.rotulo || '') : ''}<div style="flex:1;min-width:0"><h4>🧠 Sanidade ${run.sanidade}/${CALABOUCO.sanidadeMax} · ❤️ Equipe ${hpPct}%</h4><div class="san"><i style="width:${run.sanidade}%"></i></div><div class="hp-eq"><i style="width:${hpPct}%"></i></div><p class="mut">${membrosTxt}</p><p>Sala ${run.sala + 1}/${CALABOUCO.salas.length}: <b>${esc(sala?.rotulo || '')}</b> (${sala?.tipo === 'corrompida' ? 'corrompida: −' + CALABOUCO.perdaCorrompida + ' Sanidade' : sala?.tipo === 'chefe' ? 'chefe na arena' : 'combate na arena'})</p><p>Ganhos acumulados: ${Object.entries(run.ganhos).map(([k, v]) => `${v} ${k}`).join(' · ') || 'nada ainda'}</p></div></div>`;
    if (run.estado !== 'luta') {
      h += `<div class="ln"><button class="btn-sec" data-cal-item="racao" ${(itens.racao || 0) && precisaCura ? '' : 'disabled'}>🍲 Usar Ração (+${Math.round(CALABOUCO.racao * 100)}% vida)</button><button class="btn-sec" data-cal-item="tonico" ${(itens.tonico || 0) && run.sanidade < CALABOUCO.sanidadeMax ? '' : 'disabled'}>🧪 Tônico (+${CALABOUCO.tonico} San.)</button><button class="btn-sec" data-cal-item="tonico_concentrado" ${(itens.tonico_concentrado || 0) && run.sanidade < CALABOUCO.sanidadeMax ? '' : 'disabled'}>${icoItem(FAB.gestao.itens.tonico_concentrado, '⚗️')} Concentrado (+${CALABOUCO.tonicoConcentrado} San.)</button></div>`;
    }
    h += '</div>';
    if (run.estado === 'escolha') {
      h += `<div class="bl"><h4>Sanidade baixa: o que fazer?</h4><div class="ln"><button class="btn-pri" data-cal-escolha="tonico" ${(itens.tonico || 0) ? '' : 'disabled'}>🧪 Gastar Tônico (+${CALABOUCO.tonico})</button><button class="btn-pri" data-cal-escolha="tonico_concentrado" ${(itens.tonico_concentrado || 0) ? '' : 'disabled'}>${icoItem(FAB.gestao.itens.tonico_concentrado, '⚗️')} Concentrado (+${CALABOUCO.tonicoConcentrado})</button><button class="btn-sec" data-cal-escolha="risco">⚠️ Avançar com risco (ganhos ×2)</button><button class="btn-sec" data-cal-escolha="sair">🚪 Sair com os ganhos</button></div></div>`;
    } else {
      const ehCombate = sala?.tipo === 'luta' || sala?.tipo === 'chefe';
      h += `<div class="ln"><button class="btn-pri" data-cal-avancar="1">${ehCombate ? `⚔️ Lutar · ${esc(sala.rotulo)}` : 'Entrar na próxima sala'}</button><button class="btn-sec" data-cal-escolha="sair">Sair com os ganhos</button></div>`;
    }
    h += `<div class="bl">${run.log.slice(-5).map((l) => `<p class="mut">${esc(l)}</p>`).join('')}</div>`;
    return h;
  }
  async function iniciarCalaboucoBatalha(luta) {
    const idle = save().idle, run = exp().calabouco.run;
    if (!run || !luta) return;
    const membros = R.membrosFormacao(idle);
    const eq = membros.map(({ m: x, vaga }) => ({ uid: x.uid, especie: x.especie, nivel: x.nivel || 1, vaga, arte: arteDoIndividuo(x), bonus: bonusDoMembro(x), brilhante: x.brilhante === true || x.shiny === true, visualInicial: x.visualInicial }));
    const arena = await resolverArte(luta.arena, luta.arenaFallback);
    const artes = {};
    if (luta.chefe) artes[luta.chefe.nome] = await resolverArte(luta.chefe.arte, luta.chefe.arteFallback);
    fecharModal('modal-exp');
    tela.abrir({
      titulo: `Calabouço · ${luta.rotulo}`,
      sub: `Sala ${luta.sala + 1}/${CALABOUCO.salas.length}${luta.tipo === 'chefe' ? ' · Chefe' : ''}`,
      arena, aliados: eq, inimigos: luta.inimigos, artes, save: save(),
      onFim: (venceu, frac, _mini, resumo) => {
        if (resumo?.motivoFim === 'fuga') {
          R.avancarSala(save(), undefined, 'sair'); salvar(); render(); abrirModal('modal-exp'); return;
        }
        const vidaNova = {};
        if (bt) membros.forEach(({ m }, i) => { const u = bt.aliados[i]; if (u) vidaNova[m.uid] = Math.max(0, u.hp) / Math.max(1, u.hpMax); });
        const res = R.resolverLutaCalabouco(save(), { vitoria: venceu, vida: Object.keys(vidaNova).length ? vidaNova : null, hpFinal: frac });
        salvar();
        abrirModal('modal-exp');
        if (!venceu) mostrarToast('Derrota nas ruínas: metade dos ganhos foi salva.', 3200);
        else if (res.run?.resultado === 'concluido') mostrarToast('🏆 Calabouço concluído! Recompensas entregues.', 4200);
        else mostrarToast(`${luta.rotulo} vencida!`, 2400);
        render();
      },
    });
    const bt = tela.batalha();
    if (bt) {
      bt.aliados.forEach((u, i) => {
        const uid = membros[i]?.m?.uid;
        const pct = uid && run.vida?.[uid] != null ? run.vida[uid] : (run.hpMedia ?? 1);
        u.hp = pct <= 0 ? 0 : Math.max(1, Math.min(u.hpMax, Math.round(u.hpMax * pct)));
      });
      if (!bt.aliados.some((u) => u.hp > 0) && bt.aliados[0]) bt.aliados[0].hp = 1;
      tela.render();
    }
  }

  // ---------- Revanche e Criação de Chefes (#59 + kit visual #63) ----------
  function rotuloRevancheChefe(st) {
    if (!st.liberadoCampanha) return `<span class="ruim"><img class="exp-ico" src="${MV1('comum/icone-cadeado.png')}" alt="">Derrote na Campanha primeiro</span>`;
    if (st.batalhaConcorrente) return '<span class="mut">⚔️ Revanche em andamento</span>';
    if (st.emCooldown) return `<span class="mut"><img class="exp-ico" src="${MV1('comum/icone-tempo.png')}" alt="">Recarga real: ${dur(st.restanteMs)}</span>`;
    return `<span class="ok"><img class="exp-ico" src="${MV1('comum/icone-resgatado.png')}" alt="">Pronto para Revanche</span>`;
  }
  function atualizarRecargaChefes() {
    const estado = save(), agora = Date.now();
    for (const aviso of modal.querySelectorAll('[data-rev-status]')) {
      const st = statusRevancheChefe(estado, aviso.dataset.revStatus, agora);
      if (!st.ok) continue;
      const rotulo = rotuloRevancheChefe(st);
      if (aviso.innerHTML !== rotulo) aviso.innerHTML = rotulo;
      const lutar = aviso.closest('.ficha-on')?.querySelector('[data-rev-lutar]');
      if (lutar && lutar.disabled === st.podeIniciar) lutar.disabled = !st.podeIniciar;
    }
  }
  function abaChefes() {
    let h = '<div class="bl mv1-chefes-topo"><h4>👑 Revanche e Criação de Chefes</h4><p class="mut">Derrote um chefe na Campanha para liberar sua Revanche. Cada chefe tem recarga real de <b>10 minutos</b> (velocidade ×2/×3 não acelera). Junte <b>10 fragmentos</b> do mesmo chefe para criá-lo na sua coleção.</p></div>';
    for (const [bossId, def] of Object.entries(CHEFES_REVANCHE_CATALOGO)) {
      const st = statusRevancheChefe(save(), bossId);
      const prev = previsaoCraftChefe(save(), bossId);
      const infoBoss = BOSSES_REGIAO1[bossId];
      const dropsTxt = (def.dropsExclusivos || []).map((d) => `${esc(d.nome)} (${Math.round(d.chance * 100)}%)`).join(', ');
      h += `<div class="bl"><div class="ficha-on">
        <img src="${IMG(def.arte)}" alt="${esc(def.nome)}">
        <div>
          <h4>${esc(def.nome)} · Nv.${infoBoss?.nivel || 12} · ${esc(def.elemento)}</h4>
          <p><span data-rev-status="${esc(bossId)}" tabindex="-1">${rotuloRevancheChefe(st)}</span> · <img class="exp-ico" src="${MV1('chefes/fragmento.png')}" alt="">Fragmentos: <b>${st.saldoFragmentos}/${st.custoCraft}</b></p>
          <p class="mut">Vitória garante +${def.fragmentosGarantidos || 1} fragmento · Drops exclusivos: ${dropsTxt || 'nenhum'}</p>
          <div class="mv1-receita">
            <p class="mut" style="margin:0">${esc(prev.avisoRegra)}</p>
          </div>
          <div class="ln">
            <button class="btn-pri" data-rev-lutar="${bossId}" ${st.podeIniciar ? '' : 'disabled'}>⚔️ Revanche</button>
            <button class="btn-sec" data-rev-craft="${bossId}" ${prev.podeCraftar ? '' : 'disabled'}>🔨 Criar Chefe (${st.saldoFragmentos}/${prev.custoFragmentos})</button>
          </div>
        </div>
      </div></div>`;
    }
    return h;
  }
  function iniciarRevancheBatalha(bossId) {
    const r = iniciarRevancheChefe(save(), bossId);
    if (!r.ok) { mostrarToast(r.motivo, 2800); render(); return; }
    salvar();
    const idle = save().idle;
    const eq = R.membrosFormacao(idle).map(({ m: x, vaga }) => ({ uid: x.uid, especie: x.especie, nivel: x.nivel || 1, vaga, arte: x.arte || arteDoIndividuo(x), bonus: bonusCombateMembro(x), brilhante: x.brilhante === true || x.shiny === true, visualInicial: x.visualInicial }));
    const nivelChefe = BOSSES_REGIAO1[bossId]?.nivel || 12;
    const inimigos = [
      [r.chefe.nome, nivelChefe, r.chefe.elemento, { chefe: true, nome: r.chefe.nome }],
      ...(r.reforcos || []).map((rf) => [rf.especie, rf.nivel, rf.elemento, { forma: rf.forma, arte: rf.arteForma }]), // forma do catálogo
    ];
    const artes = { [r.chefe.nome]: r.chefe.arte };
    const topoChefes = $('#exp-corpo').scrollTop;
    const saveDaRevanche = save();
    fecharModal('modal-exp');
    tela.abrir({
      titulo: `Revanche · ${r.chefe.nome}`,
      sub: 'Recarga real de 10 min · Drop de Fragmentos de Chefe',
      arena: 'assets/confusion/interface/estrategia/reinos/01/arena-chefe.webp',
      aliados: eq,
      inimigos,
      artes,
      save: save(),
      onFim: (venceu, _frac, _mini, resumo) => {
        const fugiu = resumo?.motivoFim === 'fuga';
        const res = concluirRevancheChefe(save(), { batalhaId: r.batalha.batalhaId, vitoria: venceu });
        const xpPasse = !fugiu ? ganharXpPasse(save(), venceu ? 'batalhaChefe' : 'derrota').ganho : 0;
        salvar();
        abrirModal('modal-exp');
        if (!res.ok) {
          mostrarToast(res.motivo || 'Não foi possível registrar a revanche.', 3000);
        } else if (fugiu) {
          mostrarToast('Você fugiu da revanche. Recarga de 10 min iniciada.', 3000);
        } else if (venceu) {
          const drops = (res.drops || []).map((dr) => `+${dr.qtd} ${dr.nome}`).join(', ');
          mostrarToast(`👑 Revanche vencida! +${res.fragmentosGanhos} fragmento (${res.saldoFragmentos}/${previsaoCraftChefe(save(), bossId).custoFragmentos})${drops ? ` · ${drops}` : ''}${xpPasse > 0 ? ` · +${xpPasse} XP do Passe` : ''}. Recarga: 10 min.`, 4200);
        } else {
          mostrarToast('Derrota na revanche. Recarga de 10 min iniciada.', 3000);
        }
        render();
        if (save() === saveDaRevanche && painel === 'cacadas' && aba === 2 && modal.classList.contains('aberto')) {
          $('#exp-corpo').scrollTop = topoChefes;
          if (refugioEmPrimeiroPlano() && !document.querySelector('dialog[open], #res-batalha-overlay')) {
            // Revanche fica indisponível durante a recarga: foque o estado desse chefe.
            const estadoChefe = modal.querySelector(`[data-rev-status="${bossId}"]`);
            estadoChefe?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
            estadoChefe?.focus({ preventScroll: true });
          }
        }
      },
    });
  }

  // ---------- Guilda ----------
  function matTxt(c) {
    return Object.entries(c.mat || {}).map(([k, v]) => `${FAB.materiais[k].icone} ${v} ${esc(FAB.materiais[k].nome)}`)
      .concat(Object.entries(c.itens || {}).map(([k, v]) => `${icoItem(FAB.gestao.itens[k])} ${v} ${esc(FAB.gestao.itens[k].nome)}`)).join(' · ');
  }
  const recTxt = (r) => [`${r.gold || 0}g`, r.diamantes ? `${r.diamantes}💎` : '', r.tickets ? `🎫 ${r.tickets} ticket${r.tickets > 1 ? 's' : ''}` : ''].filter(Boolean).join(', ');
  // A patrulha escreve direto no estoque, inclusive enquanto a Guilda está aberta.
  // Sincronize o conteúdo sem reconstruir os cards (mantém foco e rolagem).
  function atualizarMateriaisGuilda() {
    const { mat } = R.estoqueDaFab(save());
    for (const campo of modal.querySelectorAll('[data-guilda-estoque]')) {
      const valor = String(mat[campo.dataset.guildaEstoque] || 0);
      if (campo.textContent !== valor) campo.textContent = valor;
    }
    for (const botao of modal.querySelectorAll('[data-entregar]')) {
      const c = CONTRATOS.find(c => c.id === botao.dataset.entregar)
        || R.contratosDiariosEstado(save()).lista.find(c => c.id === botao.dataset.entregar);
      if (!c) continue;
      const card = botao.closest('.bl');
      for (const campo of card.querySelectorAll('[data-guilda-requisito]')) {
        const [tipo, id, qtd] = campo.dataset.guildaRequisito.split(':');
        const tem = tipo === 'mat' ? mat[id] || 0 : R.qtdItemDisponivel(save(), id);
        const contador = campo.querySelector('b');
        const valor = `${tem}/${qtd}`;
        if (contador.textContent !== valor) contador.textContent = valor;
        campo.classList.toggle('ok', tem >= Number(qtd));
        campo.classList.toggle('ruim', tem < Number(qtd));
      }
      botao.disabled = !R.podeEntregar(save(), c);
      const falta = card.querySelector('[data-guilda-falta]');
      if (falta) falta.hidden = !botao.disabled;
    }
  }
  function abaContratos() {
    processar(false); // liquida a fabricação concluída antes de desenhar os contratos
    const { mat } = R.estoqueDaFab(save());
    const progresso = c => {
      const requisitos = [
        ...Object.entries(c.pede.mat || {}).map(([id, qtd]) => ['mat', id, FAB.materiais[id]?.nome || id, mat[id] || 0, qtd]),
        ...Object.entries(c.pede.itens || {}).map(([id, qtd]) => ['item', id, FAB.gestao.itens[id]?.nome || id, R.qtdItemDisponivel(save(), id), qtd]),
      ];
      return requisitos.length ? `<p data-guilda-progresso>Para entregar: ${requisitos.map(([tipo, id, nome, tem, qtd]) => `<span data-guilda-requisito="${esc(`${tipo}:${id}:${qtd}`)}" class="${tem >= qtd ? 'ok' : 'ruim'}">${esc(nome)} <b>${tem}/${qtd}</b></span>`).join(' · ')}</p>` : '';
    };
    let h = `<div class="bl cw-guilda-patrulha"><h4>🌿 Materiais da patrulha</h4><p>No Idle, a patrulha ativa entrega ${TEXTO_MATERIAIS_PATRULHA}. Os materiais vão direto para o estoque: 🌿 <b data-guilda-estoque="fibra">${mat.fibra}</b> · 💠 <b data-guilda-estoque="cristal">${mat.cristal}</b>.</p><button class="btn-pri" data-desc-ir="idle">Ir para o Idle</button></div>`;
    const icoC = icoItem({ arte: ICONE_CONTRATO, icone: '📜' }, '📜');
    for (const c of CONTRATOS) {
      const st = R.estadoContrato(save(), c); if (st === 'bloqueado') { h += `<div class="bl mut"><h4>🔒 ${esc(c.titulo)}</h4><p>Conclua o contrato anterior.</p></div>`; continue; }
      const pode = R.podeEntregar(save(), c);
      h += `<div class="bl"><h4 data-guilda-contrato="${esc(c.id)}" tabindex="-1">${icoC} ${esc(c.titulo)} ${st === 'entregue' ? '<span class="ok">✓ entregue</span>' : ''}</h4><p>${esc(c.texto)}</p><p>Pede: ${matTxt(c.pede)} · Recompensa: ${recTxt(c.recompensa)}</p>${st === 'disponivel' ? '<div class="ln"><button class="btn-pri" data-aceitar="' + c.id + '">Aceitar</button></div>' : st === 'ativo' ? `${progresso(c)}<div class="ln"><button class="btn-pri" data-entregar="${c.id}" ${pode ? '' : 'disabled'}>Entregar</button><span class="mut" data-guilda-falta ${pode ? 'hidden' : ''}>Faltam itens (veja Idle, Fazenda e Oficina)</span></div>` : `<p class="ok">${esc(c.fim)}</p>`}</div>`;
    }
    const diarios = R.contratosDiariosEstado(save());
    if (!diarios.liberado) {
      h += '<div class="bl mut cw-guilda-diarios"><h4>🔒 Contratos Diários da Guilda</h4><p>Conclua o contrato "Encomenda de alquimia" para desbloquear 3 contratos por dia (ouro, diamantes e Tickets), renovados à meia-noite.</p></div>';
      return h;
    }
    h += `<div class="bl cw-guilda-diarios" data-guilda-dia="${esc(diarios.data)}" style="border-color:#f3a458"><h4>📅 Contratos Diários (${esc(diarios.data)} · renovam à meia-noite)</h4><p class="mut">Três encomendas sorteadas por dia com materiais da Fazenda e itens da Oficina. Cada contrato paga ouro, diamantes e Tickets uma vez por dia.</p></div>`;
    for (const c of diarios.lista) {
      const st = c.estado, pode = R.podeEntregar(save(), c);
      h += `<div class="bl"><h4 data-guilda-contrato="${esc(c.id)}" tabindex="-1">${icoC} ${esc(c.titulo)} ${st === 'entregue' ? '<span class="ok">✓ entregue hoje</span>' : ''}</h4><p>${esc(c.texto)}</p><p>Pede: ${matTxt(c.pede)} · Recompensa: <b>${recTxt(c.recompensa)}</b></p>${st === 'disponivel' ? `<div class="ln"><button class="btn-pri" data-aceitar="${c.id}" data-contrato-dia="${esc(diarios.data)}">Aceitar</button></div>` : st === 'ativo' ? `${progresso(c)}<div class="ln"><button class="btn-pri" data-entregar="${c.id}" data-contrato-dia="${esc(diarios.data)}" ${pode ? '' : 'disabled'}>Entregar</button><span class="mut" data-guilda-falta ${pode ? 'hidden' : ''}>faltam materiais ou itens da Oficina</span></div>` : `<p class="ok">${esc(c.fim)}</p>`}</div>`;
    }
    return h;
  }
  function dadosVisitaFazenda() {
    if (!exp().fazenda) return null;
    const {idle} = save();
    const eq = idle?.equipe || [];
    const membros = (idle?.formacao || []).filter(Boolean).map((uid) => eq.find(m=>m.uid===uid)).filter(Boolean);
    const elenco = membros.length ? membros : (idle?.equipeCombate || []).map(i=>eq[i]).filter(Boolean);
    const s = fab(), pronto = prontoParaColetar(s,FAB);
    return {
      membros: (elenco.length ? elenco : eq).slice(0,4).map(m=>({
        especie:m.especie, forma:formaEfetiva(m.especie,m.formaFase), arte:arteRepouso(m),
        brilhante:m.brilhante === true || m.shiny === true, artePropriaShiny:shinyInicialComArtePropria(m),
        idleImagem:arteVisualInicial(m) ? IMG(arteVisualInicial(m)) : sementilF1(m) ? perfilSementilF1(true) : null,
      })),
      postos: FAB.locais.map(l=>{
        const e = FAB.estruturas.find(e=>e.categoria===l.categoria);
        return {loc:l.id,nome:e.nome,material:FAB.materiais[e.producao.tipo].nome,nivel:s.estruturas[l.id]?.nivel || 0,qtd:pronto[l.id]?.qtd || 0};
      }),
    };
  }

  const resumosFazenda = new WeakMap(), resumosOficina = new WeakMap();
  function abaFazenda({ somente = null, criarPosto = new Set() } = {}) {
    const e = exp();
    const cabecalho = (rotulo) => `<header class="cw-ovos-hero cw-faz-cena"><div>
        <img src="../../../assets/confusion/interface/mochila-v2/mini-fazenda.webp" alt="">
        <div><h4>Mini Fazenda</h4><p>A produção continua com o jogo fechado.</p></div></div>
        <div class="cw-faz-visita-acoes"><span class="cw-ovos-badge" data-fazenda-obras-contagem>${rotulo}</span>
        ${e.fazenda ? '<button class="btn-sec" type="button" data-fazenda-visitar>Ir para a Fazenda</button>' : ''}</div></header>`;
    if (!e.fazenda) return cabecalho('Bloqueada') + '<div class="cw-ovos-painel"><p>Conclua o contrato “Fibras para o balcão” na Guilda.</p></div>';
    const s = fab(), g = gestaoDe(s), pronto = prontoParaColetar(s, FAB);
    const trabalhadores = !somente || criarPosto.size ? R.trabalhadoresMiniFazenda(save()) : [];
    const totais = new Map(), vistos = new Map();
    const nomes = trabalhadores.map(m => {
      const nome = `${m.especie} · Nv. ${Number(m.nivel) || 1} · F${formaEfetiva(m.especie, m.formaFase)}${m.brilhante === true || m.shiny === true ? ' · Brilhante' : ''}`;
      totais.set(nome, (totais.get(nome) || 0) + 1);
      return nome;
    });
    const rotulos = nomes.map(nome => {
      if (totais.get(nome) === 1) return nome;
      const n = (vistos.get(nome) || 0) + 1;
      vistos.set(nome, n);
      return `${nome} · #${n}`;
    });
    const arteMaterial = (k) => `<img src="../../../assets/confusion/interface/expansao1/itens/${k}.webp" alt="">`;
    const recursos = Object.entries(FAB.materiais).map(([k, m]) =>
      `<li>${arteMaterial(k)}<div><b>${esc(m.nome)}</b><span data-fazenda-estoque="${esc(k)}">${s.materiais[k] || 0}/${capacidade(FAB, k)}</span></div></li>`).join('');
    const obras = candidatasObra(s, FAB).filter(c => !somente || somente.has(c.loc)).map((c) => {
      const obra = g.obras.find((o) => o.loc === c.loc), nivelAtual = s.estruturas[c.loc]?.nivel || 0;
      const tipo = c.est.producao.tipo, qtd = pronto[c.loc]?.qtd || 0;
      const uid = s.trabalho?.[c.loc] || '';
      const conhecido = trabalhadores.some(m => m.uid === uid);
      const postoHtml = nivelAtual > 0 && (!somente || criarPosto.has(c.loc)) ? `<div class="cw-faz-custo" data-fazenda-posto>
        <label for="cw-faz-encarregado-${esc(c.loc)}" class="sub">Onírico em serviço · +10% de produção</label>
        <select id="cw-faz-encarregado-${esc(c.loc)}" data-fazenda-trabalhador>
          <option value="" ${uid ? '' : 'selected'}>Sem Onírico</option>
          ${uid && !conhecido ? `<option value="${esc(uid)}" selected disabled>Designação antiga · indisponível</option>` : ''}
          ${trabalhadores.map((m, i) => `<option value="${esc(m.uid)}" ${uid === m.uid ? 'selected' : ''}>${esc(rotulos[i])}</option>`).join('')}
        </select>
        <button class="btn-sec" type="button" data-fazenda-designar="${esc(c.loc)}" aria-label="Aplicar Onírico no posto ${esc(c.est.nome)}">Aplicar</button>
      </div>` : '';
      return `<article class="cw-faz-local" data-fazenda-local="${esc(c.loc)}"><header>${arteMaterial(tipo)}<div><h5>${esc(c.est.nome)}</h5><span data-fazenda-nivel>Nível ${nivelAtual} · ${esc(FAB.materiais[tipo].nome)}</span></div></header>
        <p><b data-fazenda-pronto="${esc(c.loc)}">${qtd} pronto${qtd === 1 ? '' : 's'} para coletar</b></p>
        ${postoHtml}
        <div data-fazenda-obra-acoes>
        ${obra ? `<span class="cw-ovos-badge">Obra nv.${obra.nivel} · <time data-fazenda-obra-fim="${obra.fimEm}">${dur(obra.fimEm - Date.now())}</time></span>` : ''}
        ${c.maximo && !obra ? '<span class="sub">Nível máximo</span>' : !c.maximo && !c.emObra
          ? `<div class="cw-faz-custo"><span class="sub">Nv.${c.nivel} · ${Object.entries(c.custo).map(([k, v]) => `${v} ${esc(FAB.materiais[k].nome)}`).join(' + ')} · ${dur(c.duracao)}</span>
            <button class="btn-sec" data-melhorar="${esc(c.loc)}">Melhorar</button></div>` : ''}</div></article>`;
    }).join('');
    const contagem = `${g.obras.length}/${FAB.gestao.vagasObra} obras`;
    if (somente) return `<span data-fazenda-obras-contagem>${contagem}</span>` + obras;
    return cabecalho(contagem) + `<div data-fazenda-resumo>${resumoHtml(resumosFazenda.get(save()))}</div>` +
      `<div class="cw-ovos-painel cw-faz-estoque"><div class="cw-faz-titulo"><h5>Estoque</h5><button class="btn-pri" data-coletar="1">Coletar tudo</button></div>
      <ul class="cw-faz-materiais">${recursos}</ul></div>
      <p class="sub">Oníricos em serviço continuam disponíveis para batalhas.</p><section class="cw-faz-locais" aria-label="Produção e melhorias">${obras}</section>`;
  }
  function atualizarObrasDaFazenda(painel, concluidas) {
    if (concluidas.length) {
      const obrasFeitas = new Set(concluidas.map(obra => obra.loc));
      const cards = [...painel.querySelectorAll('[data-fazenda-local]')]
        .filter(card => obrasFeitas.has(card.dataset.fazendaLocal));
      const criarPosto = new Set(cards.filter(card => !card.querySelector('[data-fazenda-posto]'))
        .map(card => card.dataset.fazendaLocal));
      const pronto = document.createElement('template');
      pronto.innerHTML = abaFazenda({ somente: obrasFeitas, criarPosto });
      const atual = painel.querySelector('[data-fazenda-obras-contagem]');
      const novo = pronto.content.querySelector('[data-fazenda-obras-contagem]');
      if (atual && novo) atual.textContent = novo.textContent;
      for (const card of cards) {
        const fresco = [...pronto.content.querySelectorAll('[data-fazenda-local]')]
          .find(outro => outro.dataset.fazendaLocal === card.dataset.fazendaLocal);
        if (!fresco) continue;
        card.querySelector('[data-fazenda-nivel]').textContent = fresco.querySelector('[data-fazenda-nivel]').textContent;
        const acoes = card.querySelector('[data-fazenda-obra-acoes]');
        const posto = fresco.querySelector('[data-fazenda-posto]');
        if (posto && !card.querySelector('[data-fazenda-posto]')) acoes.before(posto);
        acoes.replaceWith(fresco.querySelector('[data-fazenda-obra-acoes]'));
      }
    }
    const agora = Date.now();
    for (const contador of painel.querySelectorAll('[data-fazenda-obra-fim]')) {
      const texto = dur(Number(contador.dataset.fazendaObraFim) - agora);
      if (contador.textContent !== texto) contador.textContent = texto;
    }
  }
  function atalhoFazenda() {
    return '<div class="bl"><h4>🌱 Mini Fazenda</h4><p>A produção e as melhorias da Fazenda agora ficam em Mochila › Ovos.</p><button class="btn-pri" data-guilda-mini-fazenda="1">Abrir Mini Fazenda</button></div>';
  }
  function renderMiniFazenda() {
    return (exp().fazenda ? cartaoTut('fazenda') : '') + abaFazenda();
  }
  function atualizarColetaMiniFazenda(painel) {
    const resumo = painel.querySelector('[data-fazenda-resumo]');
    if (!resumo) return false;
    const html = resumoHtml(resumosFazenda.get(save()));
    if (resumo.innerHTML !== html) resumo.innerHTML = html;
    const s = fab();
    atualizarContadoresFazenda(painel, prontoParaColetar(s, FAB), s.materiais, k => capacidade(FAB, k));
    return true;
  }
  function acaoMiniFazenda(d, atualizar) {
    if (!exp().fazenda) return false;
    if (d.tutok === 'fazenda') { exp().tut.fazenda = true; salvar(); atualizar(); return true; }
    if (!podeProcessarFazenda() && (d.fazendaDesignar !== undefined || d.coletar || d.melhorar)) {
      mostrarToast('Conclua o recibo de ganhos offline para continuar na Fazenda.', 2500);
      return true;
    }
    if (d.fazendaDesignar !== undefined) {
      const r = R.definirTrabalhadorMiniFazenda(save(), d.fazendaDesignar, d.fazendaUid);
      if (!r.ok) { mostrarToast(r.motivo, 2500); return true; }
      if (r.alterou) salvar();
      atualizar();
      return true;
    }
    if (d.coletar) { const eventos = processar(false); const r = coletarTudo(fab(), FAB); if (Object.keys(r.recebido).length) ganharXpPasse(save(), 'coleta'); const f = (o) => Object.entries(o).map(([k, v]) => `${v} ${FAB.materiais[k].nome}`).join(' · '); resumosFazenda.set(save(), { t: 'Coleta', p: [Object.keys(r.recebido).length ? `recebido ${f(r.recebido)}` : (Object.keys(r.pendente).length ? 'nada coletado' : 'nada pronto'), ...(Object.keys(r.pendente).length ? [`pendente (estoque cheio): ${f(r.pendente)}`] : [])] }); salvar(); atualizar({ somenteColeta: !eventos.concluidas.length }); return true; }
    if (d.melhorar) { processar(false); const r = enfileirarObras(fab(), FAB, [d.melhorar]); resumosFazenda.set(save(), { t: 'Melhoria', p: r.entraram.length ? ['obra iniciada'] : r.pendentes.map((p) => `${p.motivo}${p.falta ? ' ' + Object.entries(p.falta).map(([k, v]) => `${v} ${k}`).join(' ') : ''}`) }); salvar(); atualizar(); return true; }
    return false;
  }
  function renderComFocoBanner(origem, seletor) {
    const focado = document.activeElement === origem;
    render();
    if (focado) modal.querySelector(seletor)?.focus({ preventScroll: true });
  }

  function renderChancesBanner(origem, seletorControle, seletorChance, mostrar) {
    renderComFocoBanner(origem, seletorControle);
    const controle = $(seletorControle);
    if (!mostrar) { controle?.scrollIntoView({ block: 'nearest' }); return; }
    // Revele o começo da tabela sem tirar o botão de fechar da área visível.
    const primeiraChance = $(seletorChance), corpo = $('#exp-corpo');
    if (!(controle && primeiraChance && corpo)) return;
    const b = controle.getBoundingClientRect(), c = primeiraChance.getBoundingClientRect();
    const area = corpo.getBoundingClientRect(), margem = 8;
    const topo = Math.max(0, area.top) + margem;
    const base = Math.min(window.innerHeight, area.bottom) - margem;
    const inicio = Math.min(b.top, c.top), fim = Math.max(b.bottom, c.bottom);
    if (fim > base) corpo.scrollTop += Math.max(0, Math.min(fim - base, inicio - topo));
    else if (inicio < topo) corpo.scrollTop -= Math.max(0, Math.min(topo - inicio, base - fim));
  }

  function abaOficina() {
    if (!exp().oficina) return '<div class="bl"><h4>🔒 Oficina</h4><p>Conclua o contrato "Leite fresco" na Guilda.</p></div>';
    const s = fab(), g = gestaoDe(s), agora = Date.now(), pocoesMochila = hwDe(save()).pocoes || {}; let h = resumoHtml(resumosOficina.get(save()), { oficina: true });
    if (!FAB.gestao.receitas.some((r) => r.id === loteRec)) loteRec = FAB.gestao.receitas[0].id;
    const pv = previsaoLote(s, FAB, loteRec, loteQtd);
    const filaCheia = g.fabricacao.length >= FAB.gestao.filaFabricacao;
    const anterior = g.ultimoLote && previsaoLote(s, FAB, g.ultimoLote.receita, g.ultimoLote.qtd);
    const txt = (c) => Object.entries(c).map(([k, v]) => { const d = FAB.materiais[k] || FAB.gestao.itens[k]; return `${icoItem(d)} ${v} ${esc(d.nome)}`; }).join(' · ');
    const qtdItem = (k) => (k.startsWith('pocao_xp') ? (g.itens[k] || 0) + (pocoesMochila[k] || 0) : (g.itens[k] || 0));
    h += `<div class="bl"><h4>🛠️ Oficina (${g.fabricacao.length}/${FAB.gestao.filaFabricacao} lotes)</h4><p class="mut">Estoque: ${Object.entries(FAB.materiais).map(([k, m]) => `${m.icone} ${s.materiais[k] || 0}`).join(' · ')} · Itens: ${Object.entries(FAB.gestao.itens).map(([k, m]) => `${icoItem(m)} ${qtdItem(k)}`).join(' · ')}</p>
      <div class="ln">${FAB.gestao.receitas.map((r) => { const nv = bonusProfissao(s.profissoes[r.profissao] || 0).nivel, tranc = (r.nivelMin || 1) > nv; return `<button class="${r.id === loteRec ? 'btn-pri' : 'btn-sec'}" data-rec="${r.id}" aria-pressed="${r.id === loteRec}">${icoItem(r)} ${esc(r.nome)}${tranc ? ` 🔒nv.${r.nivelMin}` : (r.nivelMin > 1 ? ` (nv.${r.nivelMin})` : '')}</button>`; }).join('')}</div>
      <p class="mut">${esc(pv.rec.uso)} · Profissão: ${PROFISSOES[pv.rec.profissao].nome} (nv.${pv.nivelProfissao}${pv.reducaoTempo ? ` · −${Math.round(pv.reducaoTempo * 100)}% tempo` : ''}${pv.extra ? ` · +${pv.extra} un./lote` : ''})</p>
      <p>Quantidade: <button class="btn-sec" data-qtd="-1" aria-label="Diminuir quantidade" ${loteQtd <= 1 ? 'disabled' : ''}>−</button> <b>${loteQtd}</b> <button class="btn-sec" data-qtd="1" aria-label="Aumentar quantidade" ${loteQtd >= 30 ? 'disabled' : ''}>+</button></p><p>Produzirá <b>${txt(pv.saida)}</b>${pv.extra ? ` <span class="ok">(inclui +${pv.extra} bônus)</span>` : ''} usando ${txt(pv.insumos)} · ⏱️ ${dur(pv.duracao)}</p>
      ${!pv.nivelOk ? `<p class="ruim">Requer ${PROFISSOES[pv.rec.profissao].nome} nível ${pv.nivelMin} (atual: ${pv.nivelProfissao}).</p>` : pv.ok ? '' : `<p class="ruim">Faltam ${txt(pv.falta)}.</p>`}
      ${filaCheia ? '<p class="mut" role="status">Fila cheia. Aguarde a conclusão de um lote.</p>'
        : anterior && !anterior.ok ? `<p class="mut" data-oficina-repetir-aviso>${!anterior.nivelOk ? 'Nível de profissão insuficiente para repetir o último lote.' : `Para repetir o último lote, faltam ${txt(anterior.falta)}.`}</p>` : ''}
      <div class="ln"><button class="btn-pri" data-fabricar="1" ${pv.ok && !filaCheia ? '' : 'disabled'}>Fabricar lote</button><button class="btn-sec" data-repetir="1" ${anterior?.ok && !filaCheia ? '' : 'disabled'}>Repetir último lote${g.ultimoLote ? ` (${g.ultimoLote.qtd}× ${esc(FAB.gestao.receitas.find((r) => r.id === g.ultimoLote.receita)?.nome || g.ultimoLote.receita)})` : ''}</button></div>
      ${g.fabricacao.map((l) => { const rc = FAB.gestao.receitas.find((r) => r.id === l.receita); const fim = l.inicio + (l.seg ?? rc.seg) * 1000 * l.qtd; return `<p>${l.inicio ? '⚙️' : '⏸️'} ${l.qtd}× ${esc(rc.nome)}${l.extra ? ` (+${l.extra})` : ''} ${l.inicio ? `· <time data-oficina-lote-fim="${fim}">${dur(fim - agora)}</time>` : '· aguardando'}</p>`; }).join('')}</div>
      <div class="bl"><h4>Profissões</h4><p class="mut">Cada nível acima de 1 reduz 5% do tempo da receita (máx. 40%); a cada 3 níveis, +1 unidade por lote.</p>${Object.entries(PROFISSOES).map(([k, p]) => { const xp = s.profissoes[k] || 0, b = bonusProfissao(xp); return `<p>${p.icone} ${p.nome}: nível <b>${b.nivel}</b> <span class="mut">(${xp} xp${k !== 'fazenda' ? ` · −${Math.round(b.reducaoTempo * 100)}% tempo · +${b.extraLote} un./lote` : ''})</span></p>`; }).join('')}</div>`;
    return h;
  }
  function abaReinosGuilda() {
    const ok = R.aberto(save(), 'reinos');
    return `<div class="bl"><h4>👑 Reinos</h4><p>${ok ? 'A Guilda abriu o acesso aos Reinos: escolha um reino, toque em Ir e administre-o em tela cheia.' : 'Conclua "Recuperação do canteiro" (cidade C1) para liberar os Reinos.'}</p><div class="ln"><button class="btn-pri" data-reinos="1" ${ok ? '' : 'disabled'}>Abrir Reinos</button></div></div>`;
  }
  const resumoHtml = (resumo, { oficina = false } = {}) => (resumo ? `<div class="bl" style="border-color:#f3a458"><h4${oficina ? ' data-oficina-resumo tabindex="-1"' : ''}>Resumo: ${esc(resumo.t)}</h4>${resumo.p.map((x) => `<p>• ${esc(x)}</p>`).join('')}</div>` : '');

  // ---------- Crônicas: Herói × Vilão ----------
  function abaHV() {
    if (hvEstado) return hvTela();
    let h = `<div class="bl"><h4>Capítulos</h4>${HV.capitulos.map((c) => `<p><button class="${c.id === cap ? 'btn-pri' : 'btn-sec'}" data-cap="${c.id}">${esc(c.titulo)}</button></p>`).join('')}<p class="mut">Novos capítulos entram neste mesmo seletor.</p></div>`;
    const C = R.capitulo(cap), hv = R.hvDe(save(), cap);
    h += `<div class="bl">${C.capa ? imgFallback(C.capa, C.capaFallback, 'hv-capa', C.titulo) : ''}<h4>${esc(C.titulo)}</h4><p>${esc(C.resumo)}</p>${hv.escolha ? `<p class="mut">Sua escolha na missão 5: <b>${esc(C.missoes[4].escolha.opcoes.find((o) => o.id === hv.escolha).rotulo)}</b></p>` : ''}${hv.fim ? `<p class="ok">Capítulo concluído. ${esc(C.missoes[9].epilogo[hv.escolha] || '')}</p>` : ''}`;
    for (const m of C.missoes) { const r = R.missaoResolvida(save(), cap, m.n), est = R.estadoMissao(save(), cap, m.n); h += `<p>${m.n}. ${esc(m.titulo)} — ${est === 'feita' ? '<span class="ok">✓ feita</span>' : est === 'atual' ? `<button class="btn-pri" data-missao="${m.n}">Jogar</button>` : '<span class="mut">🔒</span>'} <span class="mut">${esc(r.objetivo || '')}</span></p>`; }
    return h + '</div>';
  }
  function hvTela() {
    const e = hvEstado, m = R.missaoResolvida(save(), cap, e.n);
    if (e.fase === 'dialogo') {
      const f = R.falaDialogoHV(m.dialogo[e.i]);
      return `<div class="bl"><h4>Missão ${m.n} · ${esc(m.titulo)}</h4><div class="hv-dlg">${f.busto ? imgFallback(f.busto, f.fallback, 'hv-busto', f.quem) : ''}<div class="hv-fala">${f.quem ? `<span class="hv-quem">${esc(f.quem)}</span>` : ''}<p>${esc(f.texto)}</p></div></div><div class="ln"><button class="btn-pri" data-hv-prox="1">Continuar</button><button class="btn-sec" data-hv-sair="1">Voltar</button></div></div>`;
    }
    if (e.fase === 'escolha') return `<div class="bl"><h4>${esc(m.escolha.titulo)}</h4><p>Sua decisão muda o objetivo da missão 7 e o desfecho do capítulo.</p><div class="ln">${m.escolha.opcoes.map((o) => `<button class="btn-pri" data-hv-escolha="${o.id}">${esc(o.rotulo)}</button>`).join('')}</div></div>`;
    return `<div class="bl"><h4>${esc(m.titulo)}</h4><p>Objetivo: ${esc(m.objetivo)}</p><div class="ln"><button class="btn-pri" data-hv-batalha="1">Entrar em batalha</button><button class="btn-sec" data-hv-sair="1">Voltar</button></div></div>`;
  }
  function iniciarHVBatalha() {
    const m = R.missaoResolvida(save(), cap, hvEstado.n), idle = save().idle;
    const eq = R.membrosFormacao(idle).map(({ m: x, vaga }) => ({ uid: x.uid, especie: x.especie, nivel: x.nivel || 1, vaga, arte: arteDoIndividuo(x), bonus: bonusDoMembro(x), brilhante: x.brilhante === true || x.shiny === true, visualInicial: x.visualInicial }));
    const artes = { Maregor: HV.chefes.Maregor.arte };
    fecharModal('modal-exp');
    tela.abrir({ titulo: `Herói × Vilão · ${m.titulo}`, arena: m.arena, aliados: eq, inimigos: m.inimigos, artes, save: save(), onFim: (venceu) => {
      abrirModal('modal-exp');
      if (!venceu) { mostrarToast('Derrota: tente de novo (nenhuma recompensa foi paga).', 2600); render(); return; }
      const r = R.concluirMissaoHV(save(), cap, hvEstado.n); hvEstado = null;
      if (r.ok) { salvar(); mostrarToast(`Missão concluída! +${r.recompensa.gold}g, +${r.recompensa.diamantes}💎${r.epilogo ? ' · ' + r.epilogo : ''}`, 5200); } else mostrarToast(r.motivo, 2800);
      render();
    } });
  }

  // ---------- Crise (tela cheia) ----------
  function desenharCrise() {
    const c = R.criseDe(save()), idx = CRISE.estados.indexOf(c.estado), s = fab(), itens = gestaoDe(s).itens;
    const acoes = { saudavel: [['surto', 'Deixar o surto chegar']], contaminada: [['conter', `Conter com 2 Tônicos (${itens.tonico || 0})`], ['aguardar', 'Aguardar (a vila será tomada)']], tomada: [['retomar', 'Retomar as ruas (combate)'], ['purificar', 'Purificar (1 Tônico + 2 Cristais)']], purificada: [['reconstruir', 'Reconstruir (8 Fibras, 4 Cristais, 100g)']], reconstruida: [['servico', '🏥 Pegar tônico no Posto de cura']] }[c.estado];
    const texto = { saudavel: 'A vila vive em paz. Nada indica o que vem aí.', contaminada: 'O surto começou: os primeiros zumbis surgem nas ruas.', tomada: 'Os zumbis dominam a vila. É preciso retomar as ruas e purificar.', purificada: 'A vila foi purificada, mas está em ruínas. Reconstrua para reabrir os serviços.', reconstruida: `A vila foi reconstruída. O ${CRISE.servico.nome} reabriu. ${CRISE.servico.texto}` }[c.estado];
    const tut = cartaoTut('crise');
    const bgPri = `assets/confusion/interface/${CRISE.arte[c.estado]}.webp`;
    const bgFb = `assets/confusion/interface/${CRISE.arteFallback[c.estado]}.webp`;
    crise.innerHTML = `<div class="cr-topo"><b>${esc(CRISE.cidade)} · ${esc(CRISE.nomes[c.estado])}</b>${exp().tut.crise ? '<button class="btn-sec" data-cr-rever="1">Rever tutorial</button>' : ''}<button class="btn-sec" id="cr-reiniciar">Reiniciar crise</button><button class="btn-fechar" id="cr-fechar">✕</button></div>
      <div class="cr-mapa" style="background-image:url('${IMG(bgPri)}'),url('${IMG(bgFb)}')">${Array.from({ length: c.zumbis }, (_, i) => { const p = CRISE.posicoes[i % CRISE.posicoes.length]; return `<img class="zumbi" style="left:${p[0]}%;top:${p[1]}%;animation-delay:${(i * 0.31).toFixed(2)}s" src="${IMG('assets/confusion/interface/' + CRISE.zumbi + '.webp')}" alt="zumbi" data-zumbi="${i}">`; }).join('')}</div>
      <div class="cr-baixo">${tut ? `<div class="bl tut" style="margin:0 0 6px"><b>📘 ${esc(TUTS.crise.titulo)}</b> ${TUTS.crise.passos.map((p, i) => `<span style="display:block">${i + 1}. ${esc(p)}</span>`).join('')}<button class="btn-pri" data-cr-tutok="1" ${setaTutorial()} style="margin-top:4px">Entendi</button></div>` : ''}<div class="cr-etapas">${CRISE.estados.map((k, i) => `<span class="${i === idx ? 'on' : i < idx ? 'feito' : ''}">${esc(CRISE.nomes[k])}</span>`).join('')}</div><p>${esc(texto)} ${c.zumbis ? `<b>Zumbis nas ruas: ${c.zumbis}</b>` : ''}</p><div class="ln" style="display:flex;gap:6px;flex-wrap:wrap">${acoes.map(([k, r]) => `<button class="btn-pri" data-crise="${k}">${esc(r)}</button>`).join('')}</div></div>`;
    crise.classList.add('vis');
    resolverArte(bgPri, bgFb).then((okPath) => {
      const m = crise.querySelector('.cr-mapa');
      if (m && R.criseDe(save()).estado === c.estado) m.style.backgroundImage = `url('${IMG(okPath)}')`;
    });
  }
  crise.addEventListener('click', (e) => {
    const t = e.target.closest('button'); if (!t) return;
    if (t.id === 'cr-fechar') { crise.classList.remove('vis'); return; }
    if (t.id === 'cr-reiniciar') { R.reiniciarCrise(save()); salvar(); desenharCrise(); return; }
    if (t.dataset.crTutok) { exp().tut.crise = true; revendo = null; salvar(); desenharCrise(); return; }
    if (t.dataset.crRever) { delete exp().tut.crise; desenharCrise(); return; }
    if (t.dataset.crise) { const r = R.acaoCrise(save(), t.dataset.crise); mostrarToast(r.ok ? r.msg : r.motivo, 3000); salvar(); desenharCrise(); }
  });

  // ---------- render do painel ----------
  let observadorRefugio = null, observadorRetratosEquipe = null, observadorFormasEvo = null;
  let videoRefugio = null;
  let falhaVideoRefugio = false;
  let prefereSomRefugio = true;
  try { prefereSomRefugio = localStorage.getItem('cw-refugio-som') !== 'off'; } catch { /* armazenamento indisponível */ }

  function gravarPreferenciaSomRefugio(ativado) {
    prefereSomRefugio = ativado;
    try { localStorage.setItem('cw-refugio-som', ativado ? 'on' : 'off'); } catch { /* vale nesta sessão */ }
  }

  function tocarSomRefugio() {
    const video = videoRefugio;
    if (!video || !prefereSomRefugio || !refugioEmPrimeiroPlano()) return;
    video.muted = false;
    atualizarSomRefugio();
    video.play().catch(erro => {
      // Abrir outro painel pode interromper play(); isso não revoga a preferência de som.
      if (video !== videoRefugio || !prefereSomRefugio || !refugioEmPrimeiroPlano() || erro?.name === 'AbortError') return;
      video.muted = true;
      video.play().catch(() => {});
      atualizarSomRefugio();
    });
  }

  function liberarVideoRefugio() {
    const video = videoRefugio;
    if (!video) return;
    videoRefugio = null;
    video.muted = true;
    video.pause();
    video.parentElement?.classList.remove('ref-cinematica-pronta');
    const botao = $('[data-ref-som]');
    if (botao) botao.hidden = true;
    video.removeAttribute('src');
    video.load();
    video.remove();
  }

  function atualizarSomRefugio() {
    const botao = $('[data-ref-som]');
    if (!botao || !videoRefugio) return;
    const som = !videoRefugio.muted;
    botao.setAttribute('aria-pressed', String(som));
    botao.textContent = som ? 'Som: ligado' : 'Ativar som';
    botao.hidden = !videoRefugio.parentElement?.classList.contains('ref-cinematica-pronta');
  }

  function refugioEmPrimeiroPlano({ ignorarMiniSuspensa = false } = {}) {
    const camada = Number(modal.style.zIndex);
    return !document.hidden && !Array.from(document.querySelectorAll('.modal-bg.aberto')).some((outro) =>
      outro !== modal && Number(outro.style.zIndex) >= camada &&
      !(ignorarMiniSuspensa && outro.id === 'modal-campanha-mini' && outro.inert));
  }

  // Só os modais abertos por estes atalhos recebem foco/retorno ao Refúgio.
  function abrirModalPeloRefugio({ seletor, focoInicial, retorno, abrirDestino }) {
    const destino = document.querySelector(seletor);
    const jaAberto = destino?.classList.contains('aberto');
    abrirDestino();
    if (jaAberto || !destino?.classList.contains('aberto')) return;

    const visivel = (el) => el?.getClientRects().length && getComputedStyle(el).visibility === 'visible';
    const avancaveis = () => Array.from(destino.querySelectorAll('button, a[href], input, select, textarea, summary, [tabindex]'))
      .filter((el) => el.tabIndex >= 0 && !el.matches(':disabled') && !el.closest('[hidden], [inert], [aria-hidden="true"]') && visivel(el));
    const outroDialogo = () => document.querySelector('dialog[open], #res-batalha-overlay');
    const noTopo = () => destino.classList.contains('aberto') && visivel(destino) && !outroDialogo() &&
      !Array.from(document.querySelectorAll('.modal-bg.aberto')).some((el) =>
        el !== destino && Number(el.style.zIndex) > Number(destino.style.zIndex));
    const aoTab = (e) => {
      if (e.key !== 'Tab' || e.defaultPrevented || !noTopo()) return;
      const botoes = avancaveis();
      const atual = botoes.indexOf(document.activeElement);
      if (botoes.length && (atual < 0 || (e.shiftKey ? atual === 0 : atual === botoes.length - 1))) {
        e.preventDefault();
        (e.shiftKey ? botoes.at(-1) : botoes[0]).focus();
      }
    };
    destino.addEventListener('keydown', aoTab);
    const observador = new MutationObserver(() => {
      if (destino.classList.contains('aberto')) return;
      observador.disconnect();
      destino.removeEventListener('keydown', aoTab);
      if (painel !== 'descanso' || !modal.classList.contains('aberto') || !refugioEmPrimeiroPlano() || outroDialogo()) return;
      const atalho = modal.querySelector(retorno);
      if (visivel(atalho)) atalho.focus({ preventScroll: true });
    });
    observador.observe(destino, { attributes: true, attributeFilter: ['class'] });
    if (noTopo()) {
      const alvo = destino.querySelector(focoInicial);
      (visivel(alvo) ? alvo : avancaveis()[0])?.focus({ preventScroll: true });
    }
  }

  function sincronizarVideoRefugio() {
    const vaga = $('[data-ref-video-vaga]');
    if (painel !== 'descanso' || !vaga || !modal.classList.contains('aberto')) {
      liberarVideoRefugio();
      falhaVideoRefugio = false;
      return;
    }
    if (falhaVideoRefugio) return;
    if (!refugioEmPrimeiroPlano()) {
      videoRefugio?.pause();
      return;
    }
    if (!videoRefugio) {
      const video = document.createElement('video');
      video.className = 'ref-video';
      video.autoplay = true;
      video.defaultMuted = true;
      video.muted = !(prefereSomRefugio && navigator.userActivation?.hasBeenActive);
      video.playsInline = true;
      video.loop = true;
      video.setAttribute('aria-hidden', 'true');
      video.poster = DESCANSO_V1('nebulimperatriz-galho-poster.webp');
      video.addEventListener('playing', () => {
        if (videoRefugio !== video) return;
        video.parentElement?.classList.add('ref-cinematica-pronta');
        atualizarSomRefugio();
      });
      video.addEventListener('error', () => {
        if (videoRefugio === video) {
          falhaVideoRefugio = true;
          liberarVideoRefugio();
        }
      });
      videoRefugio = video;
      vaga.before(video);
      video.src = DESCANSO_V1('nebulimperatriz-loop-galho.mp4');
    }
    const video = videoRefugio;
    if (video.paused) video.play().catch((erro) => {
      if (video !== videoRefugio || !refugioEmPrimeiroPlano() || !video.paused || erro?.name === 'AbortError') return;
      // Autoplay com som pode ser bloqueado: continua o vídeo mudo até um gesto.
      video.muted = true;
      atualizarSomRefugio();
      video.play().catch(() => {}); // se a mídia não carregar, só fica o pôster do próprio vídeo
    });
  }

  new MutationObserver((mudancas) => {
    if (mudancas.some(({ target }) => target.classList.contains('modal-bg'))) sincronizarVideoRefugio();
  }).observe(document.body, { subtree: true, attributes: true, attributeFilter: ['class'] });
  modal.addEventListener('click', (e) => {
    if (!e.isTrusted || painel !== 'descanso' || !videoRefugio?.muted || e.target.closest?.('[data-ref-som]')) return;
    tocarSomRefugio(); // primeiro toque permitido, mesmo em navegadores sem autoplay com áudio
  }, true);
  document.addEventListener('visibilitychange', sincronizarVideoRefugio);
  window.addEventListener('pagehide', liberarVideoRefugio);
  window.addEventListener('pageshow', sincronizarVideoRefugio);
  let leituraEquipe = null;
  function render(zerarScroll = false, { reiniciarListaEquipe = false } = {}) {
    const scrollFormacao = painel === 'formacao' && !zerarScroll ? modal.querySelector('.formacao-lista')?.scrollTop : 0;
    // Em paisagem a ficha e a bolsa têm rolagens separadas. Ao aplicar uma
    // ação sem trocar o filtro/alvo, restaure as duas depois do innerHTML.
    const paineisReliquias = ['.rel-escolha-equipe .rel-alvo', '.rel-escolha-equipe .rel-picker'];
    const scrollReliquias = painel === 'reliquias' && modal.dataset.tela === 'reliquias' && !zerarScroll
      ? paineisReliquias.map((sel) => modal.querySelector(sel)?.scrollTop ?? 0) : null;
    if (!painel) return; const P = PAINEIS[painel];
    const listaEquipeAnterior = $('.eq-sheet-roster-list');
    const emEquipe = painel === 'equipe' && aba === 0;
    if (!emEquipe || zerarScroll || reiniciarListaEquipe) leituraEquipe = null;
    else if (listaEquipeAnterior) {
      const ativo = document.activeElement;
      leituraEquipe = {
        topo: listaEquipeAnterior.scrollTop,
        uidFoco: listaEquipeAnterior.contains(ativo) ? ativo.dataset.eqFoco : null,
      };
    }
    const ehCena = painel === 'descanso' || painel === 'oniricos';
    const slugTela = TELA_V2_POR_PAINEL[painel] || painel || 'descanso';
    modal.dataset.tela = slugTela;
    const card = $('.exp-card');
    aplicarCamadasTela(card, slugTela);
    if (card) {
      card.classList.toggle('modo-cena', ehCena);
      card.classList.toggle('modo-refugio', painel === 'descanso');
      if (painel === 'descanso') {
        card.style.backgroundImage = '';
      } else if (TELA_V2_POR_PAINEL[painel]) {
        aplicarFundoTelaSobDemanda(card, TELA_V2_POR_PAINEL[painel]);
      }
    }
    $('#exp-titulo').textContent = P.titulo;
    const recEl = $('#exp-recursos');
    if (recEl) {
      recEl.hidden = ehCena;
      if (!ehCena) {
        recEl.innerHTML = renderRecursosHud(save());
      }
    }
    $('#exp-abas').innerHTML = P.abas.length > 1 ? P.abas.map((a, i) => `<button class="btn-sec" role="tab" aria-selected="${i === aba}" data-aba="${i}">${esc(a)}</button>`).join('') : '';
    const tid = tutDaAba(painel, aba); const vis = tid && TUTS[tid];
    $('#exp-fechar').hidden = !CAMPANHA_PRINCIPAL_ATIVA && painel === 'descanso';
    $('#exp-rever').hidden = ehCena || !(vis && exp().tut[tid] && revendo !== tid); $('#exp-rever').dataset.tut = tid || '';
    const etapaTutorial = etapaTutorialInterativo(save());
    let h = tid && !(painel === 'oniricos' && etapaTutorial === 'invocacao_11') ? cartaoTut(tid) : '';
    if (painel === 'descanso') h += abaDescanso();
    if (painel === 'missoes') h += aba === 2
      ? renderizarMissoesNormais(save(), missoesNormaisUi)
      : renderBalaoTutorialModo(save(), 'missoes') + renderizarPainelMissoes(save(), aba, { capParalela, st: missoesUi });
    if (painel === 'campanhaMini') h += `${renderBalaoTutorialModo(save(), 'campanha_mini')}<div class="bl"><h4>🗺️ Campanha Mini (12 Capítulos)</h4><p>Ganhe 3★ em cada fase regular do capítulo para revelar a fase escondida. Jogue no seu ritmo.</p><div class="ln"><button class="btn-pri" data-desc-ir="descanso">← Voltar ao Refúgio</button></div></div>`;
    if (painel === 'torres') h += renderBalaoTutorialModo(save(), 'torres') + `<div class="torres-arte">${renderizarPainelTorres(save(), aba, torresUi)}</div>`;
    if (painel === 'calaboucos') h += renderBalaoTutorialModo(save(), 'calaboucos_rel') + renderizarPainelCalaboucos(save(), calaboucosUi);
    if (painel === 'reliquias') h += renderizarPainelReliquias(save(), aba, reliquiasUi, { tutorialHtml: renderBalaoTutorialModo(save(), 'reliquias'), arteDoOnirico: arteFrontalDoRefugio });
    if (painel === 'equipe') h += aba === 1 ? (renderBalaoTutorialModo(save(), 'domadores') + renderizarPainelDomadores(save())) : (`<div class="equipe-layout">${resumoDomadorAtivoHtml(save())}${abaEquipe()}</div>`);
    if (painel === 'formacao') {
      const atual = save(), idle = atual.idle;
      h += renderFormacao({ equipe: idle.equipe || [], formacao: R.formacaoDe(idle), vaga: vagaFormacao, arteDe, esc,
        presets: presetsFormacao(idle), elementos: Object.entries(NOME_ELEMENTO), mostrarDetalhes: detalhesFormacao,
        busca: buscaFormacao, filtros: filtrosFormacao, atributos: atributosFiltroEquipe,
        lerStatus: (m) => atributosExibidosNaEquipe(m, atual) });
    }
    if (painel === 'oniricos') h += abaBanner();
    if (painel === 'cacadas') h += [abaCacadas, abaCalabouco, abaChefes][aba]();
    if (painel === 'guilda') h += [abaContratos, atalhoFazenda, abaOficina, abaReinosGuilda][aba]();
    if (painel === 'cronicas') h += aba === 0 ? abaCrise() : abaHV();
    observadorRefugio?.disconnect();
    observadorRefugio = null;
    observadorRetratosEquipe?.disconnect();
    observadorRetratosEquipe = null;
    observadorFormasEvo?.disconnect();
    observadorFormasEvo = null;
    if (painel !== 'descanso') liberarVideoRefugio();
    $('#exp-corpo').innerHTML = h;
    const vagaVideo = $('[data-ref-video-vaga]');
    if (videoRefugio && vagaVideo) {
      // Renderizações de atalhos não devem reiniciar a mídia nem desligar o som.
      vagaVideo.before(videoRefugio);
      if (videoRefugio.readyState >= 2 && videoRefugio.currentTime > 0) vagaVideo.parentElement.classList.add('ref-cinematica-pronta');
      atualizarSomRefugio();
    }
    sincronizarVideoRefugio();
    if (modal.classList.contains('ref-sem-hud')) alternarHudRefugio(painel === 'descanso');
    if (save().idle?.campanhaMini?.tutorialSecundariasPendente) {
      if (painel === 'descanso') marcarAlvoTutorial(modal, descPop === 'missoes' ? '[data-desc-missoes="1"]' : '[data-ref-guia-missoes]');
      if (painel === 'missoes' && aba !== 1) marcarAlvoTutorial(modal, '[data-aba="1"]');
    }
    const quadroEquipe = modal.querySelector('[data-tema-equipe]');
    if (quadroEquipe) {
      const tema = temaDeEquipe(quadroEquipe.dataset.temaEquipe);
      modal.dataset.equipeElemento = tema.id;
      modal.style.setProperty('--eq-cenario', `url("${IMG(tema.cenario)}")`);
      modal.style.setProperty('--eq-brilho', tema.brilho);
      modal.style.setProperty('--eq-fundo', tema.fundo);
    } else {
      delete modal.dataset.equipeElemento;
      for (const prop of ['--eq-cenario','--eq-brilho','--eq-fundo']) modal.style.removeProperty(prop);
    }
    if (painel === 'formacao') {
      atualizarBuscaFormacao();
      modal.querySelector('.formacao-lista').scrollTop = scrollFormacao || 0;
    }
    if (painel === 'equipe' && aba === 0 && etapaTutorial === 'pocao') {
      marcarAlvoTutorial(modal, 'button[data-eq-pocao]:not(:disabled)')
        || marcarAlvoTutorial(modal, 'button[data-eq-pocoes-toggle]')
        || marcarAlvoTutorial(modal, '.eq-col.em-foco .eq-col-ficha')
        || marcarAlvoTutorial(modal, '.eq-sheet-roster-list .eq-col-ficha');
    }
    if (painel === 'descanso') {
      const enquadrarVaga = (vaga) => {
        for (const media of vaga.children) {
          if (!media.hasAttribute('data-idle-sementil')) enquadrarMediaRefugio(media, vaga);
        }
      };
      if (typeof ResizeObserver === 'function') {
        observadorRefugio = new ResizeObserver((entradas) => entradas.forEach(({ target }) => enquadrarVaga(target)));
      }
      for (const vaga of modal.querySelectorAll('.ref-sprite-wrap')) {
        observadorRefugio?.observe(vaga);
        const img = vaga.querySelector('img');
        if (img.complete) enquadrarVaga(vaga);
        else img.addEventListener('load', () => enquadrarVaga(vaga), { once: true });
      }

    }
    // Palco da Equipe: a arte ocupa a maior área livre do painel (coluna do meio
    // ou faixa larga acima/abaixo das Relíquias), em qualquer porte e com o
    // Sementil incluído. O tamanho do menu não segue a escala de batalha.
    const enquadrarPalcoEquipe = (imagem, arte) => {
      const palco = arte.closest('.eq-sheet-stage');
      if (!palco) return;
      const alto = palco.clientHeight > palco.clientWidth * 1.05 ? '1' : '';
      if ((palco.dataset.eqPalcoAlto || '') !== alto) {
        if (alto) palco.dataset.eqPalcoAlto = '1'; else delete palco.dataset.eqPalcoAlto;
      }
      const silhueta = silhuetaMedia(imagem);
      const r = palco.getBoundingClientRect(), a = arte.getBoundingClientRect();
      if (!silhueta || !r.width || !r.height) return;
      const estilo = getComputedStyle(palco);
      const rotulo = palco.querySelector('.eq-palco-label')?.getBoundingClientRect();
      const legenda = palco.querySelector('.eq-palco-legenda')?.getBoundingClientRect();
      const util = {
        x0: r.left + (parseFloat(estilo.paddingLeft) || 0),
        x1: r.right - (parseFloat(estilo.paddingRight) || 0),
        y0: rotulo?.height ? rotulo.bottom + 2 : r.top + (parseFloat(estilo.paddingTop) || 0),
        y1: legenda?.height ? legenda.top - 2 : r.bottom - (parseFloat(estilo.paddingBottom) || 0),
      };
      const espacos = [...palco.querySelectorAll('.eq-gear-wrap, .eq-gear')]
        .map((e) => e.getBoundingClientRect()).filter((e) => e.width && e.height);
      const caixa = escolherCaixaPalco(util, espacos, silhueta, 6);
      if (!caixa) return;
      arte.dataset.eqEnquadrado = '1';
      enquadrarMediaRefugio(imagem, arte, { centrar: true, margem: 0.96,
        caixa: { x: caixa.x - a.left, y: caixa.y - a.top, w: caixa.w, h: caixa.h } });
    };
    const palcoEquipe = modal.querySelector('[data-eq-enquadrar]');
    if (palcoEquipe) {
      const lista = modal.querySelector('.eq-sheet-roster-list');
      const retratos = [...modal.querySelectorAll('[data-eq-centro]')].filter((vaga) =>
        vaga.firstElementChild && !vaga.firstElementChild.hasAttribute('data-idle-sementil'));
      const imagem = palcoEquipe.querySelector('img[data-eq-lado]');
      const ajustar = (vaga) => {
        if (!vaga.isConnected) return;
        if (vaga === palcoEquipe) {
          if (imagem && !imagem.hidden) enquadrarPalcoEquipe(imagem, palcoEquipe);
          return;
        }
        const foto = vaga.firstElementChild;
        if (foto && !foto.hasAttribute('data-idle-sementil')) enquadrarMediaRefugio(foto, vaga, { centrar: true });
      };
      const palcoInteiro = palcoEquipe.closest('.eq-sheet-stage');
      const resize = typeof ResizeObserver === 'function' ? new ResizeObserver((entradas) =>
        entradas.forEach(({ target }) => ajustar(target === palcoInteiro ? palcoEquipe : target))) : null;
      observadorRefugio = resize;
      resize?.observe(palcoEquipe);
      if (palcoInteiro && resize) { resize.observe(palcoInteiro); }
      imagem?.addEventListener('load', () => ajustar(palcoEquipe), { once: true });
      ajustar(palcoEquipe);
      if (lista && typeof IntersectionObserver === 'function') {
        // Miniaturas distantes não precisam medir alfa nem monitorar o tamanho.
        // A margem prepara as próximas antes de aparecerem durante a rolagem.
        const perto = new WeakSet();
        observadorRetratosEquipe = new IntersectionObserver((entradas) => {
          for (const { target, isIntersecting } of entradas) {
            if (isIntersecting && target.isConnected) {
              perto.add(target);
              ajustar(target);
              resize?.observe(target);
            } else {
              perto.delete(target);
              resize?.unobserve(target);
            }
          }
        }, { root: lista, rootMargin: '120px 0px' });
        for (const retrato of retratos) observadorRetratosEquipe.observe(retrato);
        lista.addEventListener('load', ({ target }) => {
          const vaga = target.parentElement;
          if (perto.has(vaga)) ajustar(vaga);
        }, true);
      } else {
        for (const retrato of retratos) {
          const foto = retrato.firstElementChild;
          if (foto.complete) ajustar(retrato);
          else foto.addEventListener('load', () => ajustar(retrato), { once: true });
          resize?.observe(retrato);
        }
      }
    }
    // Cards de "Formas e evolução": cada variação (normal, roupinha, shiny) é
    // enquadrada pelo alfa, não pelo quadro transparente, para todas ocuparem
    // o card do mesmo jeito sem cortar nada. Arte opaca fica no contain.
    const artesFormas = [...modal.querySelectorAll('#ficha-onirico .cw-evo-arte')]
      .filter((caixa) => caixa.querySelector(':scope > img'));
    if (artesFormas.length) {
      const encaixarForma = (caixa) => {
        const img = caixa.querySelector(':scope > img');
        if (!caixa.isConnected || !img || img.hidden || !img.naturalWidth) return;
        const ok = enquadrarMediaRefugio(img, caixa, { centrar: true, margem: 0.94 });
        if (ok && img.style.width) caixa.dataset.evoEnquadrado = '1';
      };
      observadorFormasEvo = typeof ResizeObserver === 'function'
        ? new ResizeObserver((entradas) => entradas.forEach(({ target }) => encaixarForma(target))) : null;
      for (const caixa of artesFormas) {
        const img = caixa.querySelector(':scope > img');
        observadorFormasEvo?.observe(caixa);
        if (img.complete) encaixarForma(caixa);
        else img.addEventListener('load', () => encaixarForma(caixa), { once: true });
      }
    }
    const btnVoltarRef = modal.querySelector('.btn-voltar-refugio');
    if (btnVoltarRef) btnVoltarRef.hidden = (painel === 'descanso');
    if (zerarScroll) $('#exp-corpo').scrollTop = 0;
    if (painel === 'missoes' && aba === 2) mostrarSelecaoMissoesNormais(modal);
    if (scrollReliquias) paineisReliquias.forEach((sel, i) => {
      const painelRel = modal.querySelector(sel);
      if (painelRel) painelRel.scrollTop = scrollReliquias[i];
    });
    destacar(tid);
    const listaEquipe = emEquipe && $('.eq-sheet-roster-list');
    if (listaEquipe && leituraEquipe) {
      const { topo, uidFoco } = leituraEquipe;
      listaEquipe.scrollTop = topo;
      if (uidFoco) listaEquipe.querySelector(`[data-eq-foco="${CSS.escape(uidFoco)}"]`)?.focus({ preventScroll: true });
      leituraEquipe = null;
    }
    if (emEquipe && etapaTutorial === 'pocao') assegurarFichaTutorialVisivel();
  }

  function atualizarColecaoAposNascimento() {
    if (painel !== 'equipe' || aba !== 0 || fichaUid || !modal.classList.contains('aberto')) return;
    const menu = '.eq-filtros-menu';
    const aberto = modal.querySelector(menu)?.open;
    const seletores = ['#exp-corpo', '.eq-sheet-left', '.eq-sheet-roster-list', '.eq-filtros'];
    const rolagens = seletores.map((s) => {
      const el = modal.querySelector(s);
      return [el?.scrollLeft ?? 0, el?.scrollTop ?? 0];
    });
    const ativo = document.activeElement;
    const atributos = ['data-eq-foco', 'data-ficha-abrir', 'data-eq-filtro', 'data-eq-reliquias-parte', 'data-eq-auto-equipar', 'data-aba'];
    const chave = modal.contains(ativo) && atributos.find((a) => ativo.hasAttribute(a));
    const valor = chave && ativo.getAttribute(chave);
    const seletorFoco = chave ? `[${chave}="${CSS.escape(valor)}"]`
      : ativo?.matches(`${menu} > summary`) ? `${menu} > summary` : null;
    render();
    const filtro = modal.querySelector(menu);
    if (filtro && aberto) filtro.open = true;
    seletores.forEach((s, i) => {
      const alvo = modal.querySelector(s);
      if (alvo) [alvo.scrollLeft, alvo.scrollTop] = rolagens[i];
    });
    if (seletorFoco) modal.querySelector(seletorFoco)?.focus({ preventScroll: true });
  }

  modal.addEventListener('toggle', (e) => {
    if (e.target.matches?.('.eq-filtros-menu') && e.target.open) assegurarFichaTutorialVisivel();
  }, true);

  function assegurarFichaTutorialVisivel() {
    const alvo = modal.querySelector('.eq-sheet-roster-list .eq-col-ficha[data-cw-tut-alvo]');
    const lista = alvo?.closest('.eq-sheet-roster-list');
    if (!lista) return;
    const caixa = lista.getBoundingClientRect(), botao = alvo.getBoundingClientRect();
    if (botao.top < caixa.top + 3) lista.scrollTop -= caixa.top + 3 - botao.top;
    else if (botao.bottom > caixa.bottom - 3) lista.scrollTop += botao.bottom - caixa.bottom + 3;
  }
  let origemPainelExp = 'campanha', fichaDiretaMini = false;
  const historicoExp = [];
  function abaCrise() { const c = R.criseDe(save()); return `<div class="bl"><h4>🧟 ${esc(CRISE.cidade)}: ${esc(CRISE.nomes[c.estado])}</h4><p>Uma crise completa numa só cidade: saudável → contaminada → tomada → purificada → reconstruída. As mudanças aparecem no mapa, com zumbis nas ruas durante o surto. Estado próprio: não altera a Campanha nem os Reinos.</p><div class="ln"><button class="btn-pri" data-crise-abrir="1">Visitar a cidade</button></div></div>`; }
  function abrir(p, a = 0, origem = 'campanha', { fichaUid: abrirFichaUid, voltarAlertaLotacaoCalabouco = false, voltarAlertaLotacaoEstrelas = false, voltarAlertaLotacaoTorre = false, focarBannerPermanente = false, voltarGuiaMissoes = null, voltarEquipeResultadoCalabouco = false } = {}) {
    if (!destinoCampanhaAtivo(p)) return;
    // Após recarregar, a Hunt pode ser retomada antes do Refúgio inicial.
    const refugioComHuntMinimizada = p === 'descanso' && tela.minimizada?.() &&
      window.regiaoIdleHunts?.emAndamento?.();
    if (tela.aberta() || (batalhaBloqueando() && !refugioComHuntMinimizada)) return;
    if (p === 'campanhaMini' && window.regiaoCampanhaMini?.abrir) {
      window.regiaoCampanhaMini.abrir();
      return;
    }
    // A Equipe iniciada na Mini é outro contexto, não um passo do histórico do Refúgio.
    if (origem === 'campanhaMini') {
      historicoExp.length = 0;
    } else if (modal.classList.contains('aberto') && painel && painel !== p) {
      const passo = { painel, aba, fichaUid };
      if (voltarAlertaLotacaoCalabouco && painel === 'calaboucos' && p === 'reliquias' && origem === 'calaboucos') {
        passo.voltarAlertaLotacaoCalabouco = true;
      } else if (voltarAlertaLotacaoEstrelas && painel === 'torres' && aba === 2 && p === 'reliquias' && origem === 'torres') {
        passo.voltarAlertaLotacaoEstrelas = true;
      } else if (voltarAlertaLotacaoTorre && painel === 'torres' && (aba === 0 || aba === 1) && p === 'reliquias' && origem === 'torres') {
        passo.voltarAlertaLotacaoTorre = true;
      } else if (painel === 'descanso' && descPop === 'missoes' && p === 'missoes' && origem === 'descanso' &&
          ['0', '1', '2'].includes(voltarGuiaMissoes)) {
        passo.voltarGuiaMissoes = voltarGuiaMissoes;
      } else if (voltarEquipeResultadoCalabouco && painel === 'calaboucos' && p === 'equipe' && origem === 'calaboucos') {
        passo.voltarEquipeResultadoCalabouco = true;
      }
      historicoExp.push(passo);
      if (historicoExp.length > 20) historicoExp.shift();
    } else if (!modal.classList.contains('aberto')) {
      historicoExp.length = 0;
    }
    if (p === 'reliquias') limparFiltrosBolsaReliquias(reliquiasUi, { abrirGeral:true });
    origemPainelExp = p === 'descanso' ? 'campanha' : origem;
    painel = p; aba = PAINEIS[p]?.abas[a] ? a : 0; revendo = null; hvEstado = null; fichaUid = null; selEq = null; descPop = null; verCapaInv = false; verSemanal = false; verChancesSemanal = false; verChancesPermanente = false;
    fichaDiretaMini = p === 'equipe' && origem === 'campanhaMini' && Boolean(abrirFichaUid &&
      save().idle?.equipe?.some(m => m.uid === abrirFichaUid));
    if (fichaDiretaMini) { fichaUid = abrirFichaUid; pocoesAbertas = false; }
    if (p === 'formacao') { vagaFormacao = 0; buscaFormacao = ''; filtrosFormacao = novosFiltrosFormacao(); detalhesFormacao = false; }
    render(true);
    abrirModal('modal-exp');
    if (p === 'missoes' && aba === 2) mostrarSelecaoMissoesNormais(modal);
    if (origem === 'campanhaMini') window.regiaoCampanhaMini?.suspenderParaEquipe(true);
    if (p === 'formacao' && origem === 'campanhaMini') {
      modal.querySelector('.formacao-slots [data-form-vaga][aria-pressed="true"]')?.focus({ preventScroll: true });
    }
    if (fichaDiretaMini) modal.querySelector('#ficha-onirico [data-ficha-fechar]')?.focus({ preventScroll: true });
    if (p === 'equipe' && historicoExp.at(-1)?.voltarEquipeResultadoCalabouco) {
      modal.querySelector('#exp-fechar')?.focus({ preventScroll: true });
    }
    if (p === 'oniricos' && etapaTutorialInterativo(save()) === 'invocacao_11') {
      modal.querySelector('[data-invocar-premio="11"]')?.focus();
    } else if (p === 'oniricos' && focarBannerPermanente) {
      modal.querySelector('.inv-rail [data-inv-banner-semanal="0"]:enabled')?.focus({ preventScroll: true });
    }
  }

  function mudarFiltroFusao(campo) {
    if (painel !== 'torres' || aba !== 3 || !campo.matches('.fus-painel [data-fus-filtro]')) return false;
    const filtro = campo.dataset.fusFiltro;
    const pos = campo.tagName === 'INPUT' ? [campo.selectionStart, campo.selectionEnd] : null;
    tratarCliqueTorres({ fusFiltro: filtro, fusValor: campo.value }, {
      save: save(), salvar, mostrarToast, render, tela, batalhaBloqueando,
      st: torresUi,
    });
    const novo = [...modal.querySelectorAll('.fus-painel [data-fus-filtro]')].find((el) => el.dataset.fusFiltro === filtro);
    novo?.focus({ preventScroll: true });
    if (pos && novo?.setSelectionRange) novo.setSelectionRange(...pos);
    return true;
  }
  modal.addEventListener('compositionend', (e) => { mudarFiltroFusao(e.target); });
  modal.addEventListener('input', (e) => {
    if (!e.isComposing && mudarFiltroFusao(e.target)) return;
    if (painel !== 'formacao' || !e.target.matches('[data-form-busca]')) return;
    buscaFormacao = e.target.value;
    atualizarBuscaFormacao();
  });
  modal.addEventListener('toggle', (e) => {
    if (e.target.matches?.('.formacao-opcoes details') && !e.target.open) limparConfirmacaoPreset(e.target);
  }, true);
  modal.addEventListener('change', (e) => {
    if (painel === 'formacao' && e.target.matches?.('[data-form-preset]')) {
      limparConfirmacaoPreset(e.target.closest('details'));
      return;
    }
    if (e.target.tagName === 'SELECT' && mudarFiltroFusao(e.target)) return;
    if (painel === 'missoes' && aba === 2 && e.target.matches('[data-mis-normal-cap]')) {
      missoesNormaisUi.capitulo = Number(e.target.value);
      missoesNormaisUi.fase = null;
      render();
      modal.querySelector('[data-mis-normal-cap]')?.focus({ preventScroll: true });
      return;
    }
    const filtroColecao = e.target.dataset?.formFiltro;
    if (painel === 'formacao' && Object.hasOwn(filtrosFormacao, filtroColecao)) {
      filtrosFormacao[filtroColecao] = e.target.value;
      atualizarBuscaFormacao();
      return;
    }
    if (painel === 'formacao' && e.target.matches?.('select[data-form-elemento], select[data-form-minimo]')) {
      atualizarPedidoFormacao(e.target.closest('details'));
      return;
    }
    if (painel === 'reliquias' && e.target.matches?.('select[data-rel-filtro]')) {
      const campo = e.target.dataset.relFiltro;
      if (['relFel', 'relFparte', 'relFrar'].includes(campo)) {
        tratarCliqueReliquias({ [campo]: e.target.value }, { save: save(), salvar, mostrarToast, render, st: reliquiasUi });
        modal.querySelector(`select[data-rel-filtro="${campo}"]`)?.focus();
      }
      return;
    }
    if (painel === 'reliquias' && e.target.matches?.('select[data-rel-alvo]')) {
      reliquiasUi.elemento = null;
      tratarCliqueReliquias({ relUid: e.target.value }, { save: save(), salvar, mostrarToast, render, st: reliquiasUi });
      modal.querySelector('select[data-rel-alvo]')?.focus();
      return;
    }
    const filtro = e.target.closest?.('select[data-eq-filtro]');
    const chave = filtro?.dataset.eqFiltro;
    if (!chave || !Object.hasOwn(filtrosEquipe, chave)) return;
    if (filtrosEquipe[chave] === filtro.value) return;
    filtrosEquipe[chave] = filtro.value;
    render(false, { reiniciarListaEquipe: true });
    const menu = modal.querySelector('.eq-filtros-menu');
    if (menu) menu.open = true;
    assegurarFichaTutorialVisivel();
    modal.querySelector(`[data-eq-filtro="${chave}"]`)?.focus({ preventScroll: true });
  });
  function alternarHudRefugio(ocultar, focar = false) {
    const olho = $('[data-ref-olho]');
    const oculto = Boolean(olho && ocultar);
    modal.classList.toggle('ref-sem-hud', oculto);
    if (!olho) return;
    const rotulo = oculto ? 'Mostrar interface' : 'Ocultar interface';
    olho.setAttribute('aria-pressed', String(oculto));
    olho.setAttribute('aria-label', rotulo);
    olho.title = rotulo;
    if (focar) olho.focus({ preventScroll: true });
  }
  window.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape' || painel !== 'descanso' || !modal.classList.contains('aberto')) return;
    if (modal.classList.contains('ref-sem-hud')) {
      e.preventDefault();
      e.stopPropagation();
      alternarHudRefugio(false, true);
    } else if (descPop === 'idle') {
      e.preventDefault();
      e.stopPropagation();
      descPop = null;
      render();
      $('[data-ref-menu-idle]')?.focus({ preventScroll: true });
    } else if ((descPop === 'missoes' || descPop === 'atalhos') &&
        !e.defaultPrevented && refugioEmPrimeiroPlano() && !tela.aberta() &&
        !document.querySelector('dialog[open], #res-batalha-overlay')) {
      const fechar = $(descPop === 'atalhos' ? '#ref-atalhos-menu [data-desc-pop=""]' : '.ref-guia-missoes [data-desc-pop=""]');
      if (!fechar?.getClientRects().length) return;
      e.preventDefault();
      e.stopPropagation();
      fechar.click();
    }
  }, true);
  modal.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape' || e.defaultPrevented || !modal.classList.contains('aberto')) return;
    const origem = historicoExp.at(-1);
    const voltaGuiaMissoes = painel === 'missoes' && origem?.voltarGuiaMissoes != null &&
      refugioEmPrimeiroPlano() && !tela.aberta() && !document.querySelector('dialog[open], #res-batalha-overlay');
    const voltaReliquiasEquipe = painel === 'reliquias' && reliquiasUi.contextoEquipe &&
      !tela.aberta() && !document.querySelector('dialog[open], #res-batalha-overlay') &&
      refugioEmPrimeiroPlano({ ignorarMiniSuspensa: origemPainelExp === 'campanhaMini' });
    const voltaReliquiasRefugio = painel === 'reliquias' && origem?.voltarReliquiasRefugio &&
      refugioEmPrimeiroPlano() && !tela.aberta() && !document.querySelector('dialog[open], #res-batalha-overlay');
    const voltaBolsaCalabouco = painel === 'reliquias' && origem?.voltarAlertaLotacaoCalabouco &&
      refugioEmPrimeiroPlano() && !tela.aberta() && !document.querySelector('dialog[open], #res-batalha-overlay');
    const voltaBolsaTorre = painel === 'reliquias' && (origem?.voltarAlertaLotacaoEstrelas || origem?.voltarAlertaLotacaoTorre) &&
      refugioEmPrimeiroPlano() && !tela.aberta() && !document.querySelector('dialog[open], #res-batalha-overlay');
    const voltaTorres = painel === 'torres' && (origem?.voltarFonteEssencias || origem?.voltarTorresRefugio);
    const voltaCalaboucos = painel === 'calaboucos' && origem?.voltarCalaboucosRefugio &&
      refugioEmPrimeiroPlano() && !tela.aberta() && !document.querySelector('dialog[open], #res-batalha-overlay');
    // O Escape durante o arraste continua chegando ao cancelamento do gesto no document.
    const formacaoNoTopo = painel === 'formacao' && !escapeNoArrasteFormacao() &&
      refugioEmPrimeiroPlano() && !tela.aberta() && !document.querySelector('dialog[open], #res-batalha-overlay');
    const fecharOpcoesFormacao = formacaoNoTopo &&
      modal.querySelector('.formacao-opcoes details[open] button[data-form-fechar-opcoes]');
    if (fecharOpcoesFormacao && fecharOpcoesFormacao.getClientRects().length) {
      e.preventDefault();
      e.stopPropagation();
      fecharOpcoesFormacao.click();
      return;
    }
    const voltaFormacao = formacaoNoTopo && origem?.voltarFormacaoRefugio;
    const equipeNoTopo = painel === 'equipe' && !tela.aberta() &&
      !document.querySelector('dialog[open], #res-batalha-overlay') &&
      refugioEmPrimeiroPlano({ ignorarMiniSuspensa: origemPainelExp === 'campanhaMini' });
    const voltaEquipe = equipeNoTopo && (origem?.voltarEquipeRefugio || origem?.formacaoDetalhesUid || origem?.voltarEquipeResultadoCalabouco);
    // Da Equipe aberta pelo resultado, saia primeiro da ficha ou dos filtros.
    // A ficha direta da prévia, porém, retorna à Mini de uma vez.
    if (voltaEquipe || (equipeNoTopo && origemPainelExp === 'campanhaMini' && !fichaDiretaMini)) {
      const fecharFicha = modal.querySelector('#ficha-onirico [data-ficha-fechar]');
      const filtrosAbertos = modal.querySelector('.eq-filtros-menu[open]');
      if (fecharFicha?.getClientRects().length || filtrosAbertos?.getClientRects().length) {
        e.preventDefault();
        e.stopPropagation();
        if (fecharFicha?.getClientRects().length) fecharFicha.click();
        else {
          filtrosAbertos.open = false;
          filtrosAbertos.querySelector('summary')?.focus({ preventScroll: true });
        }
        return;
      }
    }
    const voltarResultado = painel === 'oniricos' && refugioEmPrimeiroPlano() && !tela.aberta() &&
      !document.querySelector('dialog[open], #res-batalha-overlay') &&
      modal.querySelector('[data-inv-resultado-voltar]');
    if (voltarResultado && voltarResultado.getClientRects().length) {
      e.preventDefault();
      e.stopPropagation();
      voltarResultado.click();
      return;
    }
    const voltaGuilda = painel === 'guilda' && origem?.voltarGuildaRefugio &&
      refugioEmPrimeiroPlano() && !tela.aberta() && !document.querySelector('dialog[open], #res-batalha-overlay');
    if (!(voltaReliquiasRefugio || voltaReliquiasEquipe || voltaGuiaMissoes || voltaTorres || voltaCalaboucos || voltaBolsaCalabouco || voltaFormacao || voltaBolsaTorre || voltaEquipe || voltaGuilda)) return;
    e.preventDefault();
    e.stopPropagation();
    $('#exp-fechar')?.click();
  });
  modal.addEventListener('click', (e) => {
    const t = e.target.closest('button'); if (!t) return; const d = t.dataset;
    if (painel === 'descanso' && d.refSom !== undefined && videoRefugio) {
      const ativar = videoRefugio.muted;
      gravarPreferenciaSomRefugio(ativar);
      if (ativar) tocarSomRefugio();
      else { videoRefugio.muted = true; atualizarSomRefugio(); }
      return;
    }
    if (painel === 'descanso' && d.refOlho !== undefined) {
      alternarHudRefugio(!modal.classList.contains('ref-sem-hud'), true);
      return;
    }
    if (painel === 'formacao' && d.formLimpar !== undefined) { limparFiltrosFormacao(); return; }
    if (painel === 'formacao' && d.formDetalhes) { abrirDetalhesFormacao(d.formDetalhes); return; }
    if (painel === 'formacao' && (d.formFecharOpcoes || d.formPedirExclusao || d.formCancelarExclusao || d.formAuto || d.formSalvarPreset || d.formAplicar || d.formExcluir)) { tocarOpcoesFormacao(t); return; }
    if (painel === 'formacao' && (d.formVaga !== undefined || d.formRemover !== undefined || d.formUid)) { tocarFormacao(d); return; }
    if (!destinoCampanhaAtivo(d.descIr) || (!CAMPANHA_PRINCIPAL_ATIVA && d.reinos)) return;
    const etapa = etapaTutorialInterativo(save());
    // A trilha continua obrigatória, mas ajustes de volume e acessibilidade ficam disponíveis.
    if (painel === 'descanso' && etapa && d.descIr !== 'config' && (d.descIr || d.descPop !== undefined || d.descFicha)) {
      const instrucao = instrucaoTutorialInterativo(etapa);
      if (d.descIr !== instrucao.destino) {
        mostrarToast(instrucao.texto);
        modal.querySelector('.trilha-interativa button')?.focus();
        return;
      }
    }
    const aliadosAtuais = () => R.membrosFormacao(save().idle).map(({ m: x, vaga }) => ({
      uid: x.uid, especie: x.especie, nivel: x.nivel || 1, vaga, arte: x.arte || arteDoIndividuo(x), bonus: bonusCombateMembro(x), brilhante: x.brilhante === true || x.shiny === true, visualInicial: x.visualInicial,
      // Arte do visual do inicial p/ o resultado do Calabouço (grátis/shiny
      // própria), como na Mini (#853); sem isso o participante volta à normal.
      arteVisual: arteVisualInicial(x), artePropriaShiny: shinyInicialComArtePropria(x),
    }));
    if (painel === 'missoes' && aba === 2 && (d.misNormalFase || d.misNormalIr)) {
      if (d.misNormalFase) {
        missoesNormaisUi.fase = d.misNormalFase;
        const antes = modal.querySelector('[data-mis-normal-lista]')?.scrollTop || 0;
        render();
        const lista = modal.querySelector('[data-mis-normal-lista]');
        if (lista) lista.scrollTop = antes;
        lista?.querySelector(`[data-mis-normal-fase="${CSS.escape(d.misNormalFase)}"]`)?.focus({ preventScroll: true });
      } else if (!batalhaBloqueando() && !tela.aberta()) {
        const saveDaMissao = save();
        const plano = planoMissoesNormais(saveDaMissao, missoesNormaisUi);
        const destino = d.misNormalAtalho !== undefined ? plano.proxima : plano.fase;
        if (!destino?.desbloqueada || destino.id !== d.misNormalIr) return;
        const focar = () => {
          if (save() !== saveDaMissao) return;
          if (painel !== 'missoes' || aba !== 2 || !modal.classList.contains('aberto')) abrir('missoes', 2);
          else render();
          const ref = d.misNormalAtalho !== undefined ? '[data-mis-normal-atalho]'
            : `[data-mis-normal-ir="${CSS.escape(destino.id)}"]:not([data-mis-normal-atalho])`;
          (modal.querySelector(ref) || modal.querySelector('[data-aba="2"]'))?.focus({ preventScroll: true });
        };
        window.regiaoCampanhaMini?.abrir(destino.capitulo, { faseId: destino.id, aoVoltar: focar });
      }
      return;
    }
    if (tratarCliqueMissoes(d, {
      save: save(), getSave, salvar, mostrarToast, render, tela, batalhaBloqueando,
      aliadosDoSave: aliadosAtuais,
      setCapParalela: (n) => { capParalela = n; missoesUi.selId = null; },
      capParalela,
      st: missoesUi,
    })) return;
    if (tratarCliqueTorres(d, {
      save: save(), salvar, mostrarToast, render, tela, batalhaBloqueando,
      aliadosDoSave: aliadosAtuais, st: torresUi,
    })) return;
    if (tratarCliqueCalaboucos(d, {
      save: save(), salvar, mostrarToast, render, tela, batalhaBloqueando,
      aliadosDoSave: aliadosAtuais, st: calaboucosUi,
    })) return;
    if (d.relVoltarEquipe && voltarDaBolsaEquipe()) return;
    if (tratarCliqueReliquias(d, {
      save: save(), salvar, mostrarToast, render, st: reliquiasUi, getSave, origem: t,
      focarItem: (id) => modal.querySelector(`button[data-rel-eq="${CSS.escape(id)}"]`)?.focus(),
    })) {
      if (d.relLimparFiltros && painel === 'reliquias') {
        const partes = modal.querySelector('select[data-rel-filtro="relFparte"]:enabled');
        (partes || modal.querySelector('#exp-abas [data-aba="0"][aria-selected="true"]'))?.focus();
      }
      return;
    }
    if (d.domSel || d.domDesbl || d.domXp) {
      const domadorOrigem = document.activeElement === t ? t.closest('[data-domador]')?.dataset.domador : null;
      if (tratarCliqueDomadores(d, {
        save: save(), salvar, mostrarToast,
        render: () => {
          render();
          if (!domadorOrigem) return;
          const card = [...modal.querySelectorAll('[data-domador]')].find(el => el.dataset.domador === domadorOrigem);
          const repetir = d.domXp
            ? [...(card?.querySelectorAll('[data-dom-xp]:not(:disabled)') || [])].find(el => el.dataset.domXp === d.domXp)
            : card?.querySelector('[data-dom-sel]:not(:disabled)');
          (repetir || card?.querySelector('h4[tabindex]'))?.focus({ preventScroll: true });
        },
      })) return;
    }
    if (t.id === 'exp-fechar') {
      if (voltarDaBolsaEquipe()) return;
      if (!CAMPANHA_PRINCIPAL_ATIVA && painel === 'descanso') return;
      if (historicoExp.length) {
        const ant = historicoExp.pop();
        if (ant.filtrosAntes) { Object.assign(filtrosEquipe, ant.filtrosAntes); uidEquipeFoco = ant.uidEquipeFoco; }
        painel = ant.painel; aba = ant.aba || 0; fichaUid = ant.fichaUid || null; selEq = null; descPop = ant.voltarGuiaMissoes != null ? 'missoes' : null; verCapaInv = false; verSemanal = false; verChancesSemanal = false; verChancesPermanente = false;
        render(true);
        if (ant.formacaoDetalhesUid) {
          const lista = modal.querySelector('.formacao-lista');
          if (lista) lista.scrollTop = ant.scrollFormacaoAntes || 0;
          const detalhes = [...modal.querySelectorAll('[data-form-detalhes]')]
            .find(btn => btn.dataset.formDetalhes === ant.formacaoDetalhesUid);
          (detalhes || modal.querySelector(`[data-form-vaga="${vagaFormacao}"]`))?.focus({ preventScroll: true });
        } else if (ant.voltarEquipeResultadoCalabouco) {
          focarRetornoResultadoCalabouco();
        } else if (ant.voltarGuiaMissoes != null) {
          modal.querySelector(`.ref-guia-missoes [data-desc-missoes="${ant.voltarGuiaMissoes}"]`)?.focus({ preventScroll: true });
        } else if (ant.voltarFonteEssencias) {
          (modal.querySelector('#ficha-onirico [data-desc-ir="torres"]') ??
            modal.querySelector('#ficha-onirico [data-evo-forma]:enabled') ??
            modal.querySelector('#ficha-onirico [data-ficha-fechar]'))?.focus();
        } else if (ant.voltarTorresRefugio) {
          const atalho = modal.querySelector('.ref-lado button[data-desc-ir="torres"]:enabled');
          if (atalho?.getClientRects().length) atalho.focus();
        } else if (ant.voltarCalaboucosRefugio) {
          const atalho = modal.querySelector('.ref-lado button[data-desc-ir="calaboucos"]:enabled');
          if (atalho?.getClientRects().length) atalho.focus({ preventScroll: true });
        } else if (ant.voltarFormacaoRefugio) {
          const atalho = modal.querySelector('button.ref-dock[data-desc-ir="formacao"]:enabled');
          if (atalho?.getClientRects().length) atalho.focus({ preventScroll: true });
        } else if (ant.voltarEquipeRefugio) {
          const atalho = modal.querySelector('button.ref-dock[data-desc-ir="equipe"]:enabled');
          if (atalho?.getClientRects().length) atalho.focus({ preventScroll: true });
        } else if (ant.voltarGuildaRefugio) {
          const atalho = modal.querySelector('button.ref-dock[data-desc-ir="guilda"]:enabled');
          if (atalho?.getClientRects().length) atalho.focus({ preventScroll: true });
        } else if (ant.voltarAlertaLotacaoCalabouco) {
          // Se o jogador liberou as vagas, o atalho some. Nesse caso, volta ao andar.
          (modal.querySelector('[data-cal-liberar-vagas]:enabled') ??
            modal.querySelector('[data-cal-nv][aria-pressed="true"]'))?.focus();
        } else if (ant.voltarAlertaLotacaoEstrelas) {
          (modal.querySelector('[data-tes-liberar-vagas]:enabled') ??
            modal.querySelector('[data-tes-andar][aria-pressed="true"]'))?.focus();
        } else if (ant.voltarAlertaLotacaoTorre) {
          const atributo = ant.aba === 1 ? 'data-tor-andar-un' : 'data-tor-andar-el';
          (modal.querySelector('[data-tor-liberar-vagas]:enabled') ??
            modal.querySelector(`[${atributo}][aria-pressed="true"]`))?.focus();
        } else if (ant.voltarReliquiasRefugio) {
          const atalho = modal.querySelector('button.ref-dock[data-desc-ir="reliquias"]:enabled');
          if (atalho?.getClientRects().length) atalho.focus({ preventScroll: true });
        }
        return;
      }
      if (painel !== 'descanso' && origemPainelExp === 'descanso') {
        painel = 'descanso'; aba = 0; fichaUid = null; selEq = null; descPop = null; verCapaInv = false; verSemanal = false; verChancesSemanal = false; verChancesPermanente = false;
        render(true);
        return;
      }
      fecharModal('modal-exp'); painel = null; fichaUid = null; selEq = null; descPop = null; return;
    }
    if (d.guildaMiniFazenda && painel === 'guilda' && aba === 1) {
      window.regiao1?.idleUI?.abrirMiniFazenda?.();
      return;
    }
    if (t.id === 'exp-rever') { revendo = d.tut; render(true); return; }
    if (d.tutok) {
      const voltaBanner = d.tutok === 'banner' && painel === 'oniricos' && document.activeElement === t;
      exp().tut[d.tutok] = true; revendo = null; salvar(); render();
      if (voltaBanner) {
        modal.querySelector('[data-inv-banner-semanal][aria-current="true"]:enabled')?.focus({ preventScroll: true });
      }
      return;
    }
    if (tratarCliqueTutorialModo(d, { save: save(), salvar, aoFechar: () => {
      render();
      if (d.tutModoOk === 'torres' && painel === 'torres' && historicoExp.at(-1)?.voltarTorresRefugio) {
        modal.querySelector('#exp-abas [aria-selected="true"]')?.focus({ preventScroll: true });
      } else if (d.tutModoOk === 'calaboucos_rel' && painel === 'calaboucos' && historicoExp.at(-1)?.voltarCalaboucosRefugio) {
        $('#exp-fechar')?.focus({ preventScroll: true });
      }
    } })) return;
    if (d.aba !== undefined) {
      const novaAba = Number(d.aba);
      if (!PAINEIS[painel]?.abas[novaAba]) return;
      aba = novaAba; revendo = null; hvEstado = null; render(true);
      if (painel === 'reliquias' || painel === 'torres' || painel === 'missoes' || painel === 'guilda' || painel === 'equipe') {
        modal.querySelector('#exp-abas [data-aba][aria-selected="true"]')?.focus({ preventScroll: true });
      }
      return;
    }
    if (painel === 'descanso' && ['0', '1', '2'].includes(d.descMissoes)) {
      abrir('missoes', Number(d.descMissoes), 'descanso', { voltarGuiaMissoes: d.descMissoes });
      modal.querySelector('[data-aba][aria-selected="true"]')?.focus({ preventScroll: true });
      return;
    }
    if (d.descPop !== undefined) {
      const guiaMissoes = descPop === 'missoes' || d.descPop === 'missoes';
      const menuIdle = descPop === 'idle' || d.descPop === 'idle';
      const menuAtalhos = d.descPop === 'atalhos' || (descPop === 'atalhos' && !d.descPop);
      descPop = d.descPop || null;
      render();
      if (guiaMissoes) modal.querySelector(descPop === 'missoes' ? '[data-desc-missoes="2"]' : '[data-ref-guia-missoes]')?.focus({ preventScroll: true });
      if (menuIdle) modal.querySelector(descPop === 'idle' ? '.ref-pop [data-desc-ir="idle"]' : '[data-ref-menu-idle]')?.focus({ preventScroll: true });
      if (menuAtalhos) modal.querySelector(descPop === 'atalhos' ? '#ref-atalhos-menu [data-desc-pop=""]' : '[data-ref-atalhos]')?.focus({ preventScroll: true });
      return;
    }
    if (d.invLojaOrbes !== undefined) {
      if (etapaTutorialInterativo(save()) !== 'invocacao_11') abrirLojaOrbes({
        save: save(), getSave: save, salvar, render, categoriaInicial: d.invLojaOrbes,
      });
      return;
    }
    if (d.invComprarTicket !== undefined) {
      if (etapaTutorialInterativo(save()) !== 'invocacao_11') {
        abrirCompraTicketsBanner({ save: save(), saldoAtual: save, salvar, render, tipo: d.invComprarTicket === 'semanal' ? 'semanal' : 'permanente' });
      }
      return;
    }
    if (d.invCapa !== undefined) { verCapaInv = !verCapaInv; renderComFocoBanner(t, '[data-inv-capa]'); return; }
    if (d.invChancesSemanal !== undefined) {
      verChancesSemanal = !verChancesSemanal;
      renderChancesBanner(t, '[data-inv-chances-semanal]', '.sem-chances-tabela tr', verChancesSemanal);
      return;
    }
    if (d.invChancesPermanente !== undefined) {
      verChancesPermanente = !verChancesPermanente;
      renderChancesBanner(t, '[data-inv-chances-permanente]', '.adv-chances li', verChancesPermanente);
      return;
    }
    if (d.descFicha) { if (painel) historicoExp.push({ painel, aba, fichaUid }); origemPainelExp = 'descanso'; painel = 'equipe'; aba = 0; fichaUid = d.descFicha; selEq = null; descPop = null; render(true); return; }
    if (d.descIr) {
      const dest = d.descIr;
      descPop = null;
      if (dest === 'campanha') { fecharModal('modal-exp'); painel = null; return; }
      if (dest === 'idle') {
        render();
        if (window.regiaoIdleHunts?.abrir) {
          window.regiaoIdleHunts.abrir();
          return;
        }
        if (!CAMPANHA_PRINCIPAL_ATIVA) {
          window.regiaoIdleTempoReal?.escolherArea?.();
          return;
        }
        fecharModal('modal-exp'); painel = null;
        if (!save().idle?.autoCaca?.ativo) window.regiao1?.definirAutoCaca?.(true);
        else window.regiao1?.idleUI?.abrirConfigAutoCaca?.();
        return;
      }
      if (dest === 'guilda' && !R.aberto(save(), 'guilda')) {
        const tinhaFoco = document.activeElement === t && t.matches('.ref-dock');
        mostrarToast('🔒 Vença a fase 1-1 da Campanha Mini para abrir a Guilda.', 3000);
        render();
        if (tinhaFoco) modal.querySelector('.ref-dock[data-desc-ir="guilda"]')?.focus({ preventScroll: true });
        return;
      }
      // Menus abertos a partir do Refúgio abrem SOBRE o Refúgio e, ao fechar, voltam ao Refúgio (nunca caem na Campanha)
      render();
      if (dest === 'mundo') { window.regiaoMundo?.abrir?.(); return; }
      if (dest === 'mochila') {
        // O render do Refúgio já substituiu o botão que abriu a Mochila.
        const seletor = t.matches('.ref-perfil') ? '.ref-perfil[data-desc-ir="mochila"]' : '.ref-dock[data-desc-ir="mochila"]';
        window.regiao1?.idleUI?.abrirMochila?.('domador', { devolverFoco: () => modal.querySelector(seletor) });
        return;
      }
      if (dest === 'passe') {
        abrirModalPeloRefugio({
          seletor: '#modal-temporada', focoInicial: '.passe-cabecalho .btn-fechar',
          retorno: '.ref-dock[data-desc-ir="passe"]',
          abrirDestino: () => window.regiao1?.idleUI?.abrirTemporada?.(),
        });
        return;
      }
      if (dest === 'codex') {
        window.regiao1?.idleUI?.abrirCodex?.({
          devolverFoco: () => modal.querySelector('.ref-dock[data-desc-ir="codex"]'),
        });
        return;
      }
      if (dest === 'atlas') { window.regiao1?.idleUI?.abrirAtlas?.(); return; }
      if (dest === 'regioes') { window.regiaoRegioes?.abrir?.(); return; }
      if (dest === 'config') { window.regiao1?.idleUI?.abrirConfig?.(); return; }
      if (dest === 'menu') {
        window.regiao1?.idleUI?.abrirMenu?.({
          devolverFoco: () => modal.querySelector('.ref-pop [data-desc-ir="menu"]')
            ?? modal.querySelector('[data-refugio] button[aria-label="Atalhos"]'),
        });
        return;
      }
      if (dest === 'eventos') {
        const seletorOrigem = '.ref-lado button[data-desc-ir="eventos"]';
        const abrirHalloween = () => abrirModalPeloRefugio({
          seletor: '#modal-hw', focoInicial: '#hw-fechar', retorno: seletorOrigem,
          abrirDestino: () => window.regiaoHW?.abrir?.(0),
        });
        const abrirPasse = () => abrirModalPeloRefugio({
          seletor: '#modal-temporada', focoInicial: '.passe-cabecalho .btn-fechar', retorno: seletorOrigem,
          abrirDestino: () => window.regiao1?.idleUI?.abrirTemporada?.(),
        });
        const temHalloween = Boolean(window.regiaoHW?.liberado?.());
        if (modoEventosDragoesQA(window.location.search) && abrirEventosDragoesQA({
          temHalloween, abrirHalloween, abrirPasse,
          devolverFoco: () => painel === 'descanso' && refugioEmPrimeiroPlano()
            ? modal.querySelector(seletorOrigem) : null,
        })) return;
        if (temHalloween) abrirHalloween();
        else abrirPasse();
        return;
      }
      if (dest === 'loja') {
        const sazonal = window.regiaoHW?.liberado?.();
        const abrirLoja = () => {
          if (sazonal) window.regiaoHW.abrir(3);
          else document.getElementById('m-voto')?.click();
        };
        if (painel === 'descanso' && t.closest('.ref-pop')) {
          abrirModalPeloRefugio({
            seletor: sazonal ? '#modal-hw' : '#modal-voto',
            focoInicial: sazonal ? '#hw-fechar' : '[data-fechar="modal-voto"]',
            retorno: '.ref-topo button[aria-label="Atalhos"]',
            abrirDestino: abrirLoja,
          });
        } else abrirLoja();
        return;
      }
      if (dest === 'halloween') {
        window.regiaoHW?.abrir?.(0, {
          devolverFoco: () => painel === 'oniricos' && modal.classList.contains('aberto') && refugioEmPrimeiroPlano()
            ? modal.querySelector('.inv-rail button[data-desc-ir="halloween"]:enabled')
            : null,
        });
        return;
      }
      if (dest === 'torre') { window.regiaoHW?.abrir?.(2); return; }
      if (dest === 'calabouco') { origemPainelExp = 'descanso'; painel = 'cacadas'; aba = 1; fichaUid = null; selEq = null; render(true); return; }
      if (dest === 'reinos') { window.regiaoReinos?.abrirSeletor?.(); return; }
      if (dest === 'campanhaMini' && window.regiaoCampanhaMini?.abrir) {
        if (!CAMPANHA_PRINCIPAL_ATIVA && painel === 'descanso' && t.closest('.ref-lado')) {
          abrirModalPeloRefugio({
            seletor: '#modal-campanha-mini',
            focoInicial: '[data-cm-voltar]',
            retorno: '.ref-lado button[data-desc-ir="campanhaMini"]',
            abrirDestino: () => window.regiaoCampanhaMini.abrir(),
          });
        } else {
          if (CAMPANHA_PRINCIPAL_ATIVA) fecharModal('modal-exp');
          window.regiaoCampanhaMini.abrir();
        }
        return;
      }
      if (dest === 'formacao') {
        abrirFormacao({ voltarFormacaoRefugio: painel === 'descanso' && t.matches('button.ref-dock[data-desc-ir="formacao"]') });
        return;
      }
      if (PAINEIS[dest]) {
        const veioDasEssencias = dest === 'torres' && painel === 'equipe' && fichaUid && t.closest('#ficha-onirico');
        const veioDoAtalhoTorres = dest === 'torres' && painel === 'descanso' && t.closest('.ref-lado');
        const veioDoAtalhoCalaboucos = dest === 'calaboucos' && painel === 'descanso' && t.closest('.ref-lado');
        const veioDoAtalhoGuilda = dest === 'guilda' && painel === 'descanso' && t.matches('.ref-dock');
        const veioDoAtalhoReliquias = dest === 'reliquias' && painel === 'descanso' && t.matches('button.ref-dock[data-desc-ir="reliquias"]');
        const veioDoAtalhoEquipe = dest === 'equipe' && painel === 'descanso' && t.matches('button.ref-dock[data-desc-ir="equipe"]');
        if (veioDasEssencias) {
          historicoExp.push({ painel, aba, fichaUid, voltarFonteEssencias: true });
          const membro = save()?.idle?.equipe?.find((o) => o.uid === fichaUid);
          selecionarTorreDaEssencia(save(), torresUi, consultarEvolucaoForma(save(), membro).parEssencia);
        } else if (veioDoAtalhoTorres) historicoExp.push({ painel, aba, fichaUid, voltarTorresRefugio: true });
        else if (veioDoAtalhoCalaboucos) historicoExp.push({ painel, aba, fichaUid, voltarCalaboucosRefugio: true });
        else if (veioDoAtalhoGuilda) historicoExp.push({ painel, aba, fichaUid, voltarGuildaRefugio: true });
        else if (veioDoAtalhoEquipe) historicoExp.push({ painel, aba, fichaUid, voltarEquipeRefugio: true });
        else if (veioDoAtalhoReliquias) historicoExp.push({ painel, aba, fichaUid, voltarReliquiasRefugio: true });
        if (dest === 'reliquias') limparFiltrosBolsaReliquias(reliquiasUi, { abrirGeral:true });
        const navegandoInvocacaoTutorial = etapa === 'invocacao_11' &&
          painel === 'descanso' && dest === 'oniricos';
        if (painel === 'descanso' && dest !== 'descanso') origemPainelExp = 'descanso';
        painel = dest; aba = 0; fichaUid = null; selEq = null; verCapaInv = false; verSemanal = false; verChancesSemanal = false; verChancesPermanente = false;
        render(true);
        if (veioDoAtalhoReliquias || veioDasEssencias || veioDoAtalhoTorres || veioDoAtalhoCalaboucos || veioDoAtalhoEquipe) $('#exp-fechar')?.focus({ preventScroll: true });
        if (veioDoAtalhoGuilda) modal.querySelector('#exp-abas [data-aba="0"]')?.focus({ preventScroll: true });
        if (navegandoInvocacaoTutorial) {
          modal.querySelector('[data-invocar-premio="11"]')?.focus();
        }
        return;
      }
    }
    if (painel === 'oniricos' && (d.invResultadoUid || d.invResultadoVoltar)) {
      const resultado = resultadosPermanente.get(save());
      if (!resultado) return;
      if (d.invResultadoUid && resultado.lote.some((r) => r.uid === d.invResultadoUid)) {
        resultado.ativo = d.invResultadoUid;
        render();
        focarResultadoPermanente('[data-inv-resultado-voltar]');
      } else if (d.invResultadoVoltar && resultado.ativo) {
        const uid = resultado.ativo;
        resultado.ativo = null;
        render();
        focarResultadoPermanente('[data-inv-resultado-uid]', uid);
      }
      return;
    }
    if (d.invBannerSemanal !== undefined) {
      verSemanal = d.invBannerSemanal === '1';
      renderComFocoBanner(t, verSemanal ? '[data-inv-banner-semanal="1"]' : '[data-inv-banner-semanal="0"]');
      return;
    }
    if (d.invAberturaSemanal !== undefined) {
      const aviso = $('[data-inv-abertura-aviso]');
      if (aviso) aviso.textContent = '';
      tocarAberturaBanner(ABERTURA_BANNER_NEBULIMPERATRIZ).then((resultado) => {
        if (aviso?.isConnected && (resultado === 'erro' || resultado === 'trava')) {
          aviso.textContent = 'Não deu para carregar a abertura. Tente novamente.';
        }
      });
      return;
    }
    if (d.invHabilidadesSemanal !== undefined) {
      const aviso = $('[data-inv-abertura-aviso]');
      if (aviso) aviso.textContent = '';
      tocarAberturaBanner(HABILIDADES_BANNER_NEBULIMPERATRIZ).then((resultado) => {
        if (aviso?.isConnected && (resultado === 'erro' || resultado === 'trava')) {
          aviso.textContent = 'Não deu para carregar o vídeo das habilidades. A versão final chega em breve.';
        }
      });
      return;
    }
    if (d.invocarSemanal) {
      const contaInvocada = save();
      const emSemanal = () => save() === contaInvocada && painel === 'oniricos' && verSemanal && modal.classList.contains('aberto');
      const cotacao = () => {
        if (!emSemanal()) return null;
        const saldo = R.saldoTicketsBanner(contaInvocada, 'semanal');
        return { pode: saldo >= 10, texto: saldo >= 10 ? `Semanal: 10 tickets semanais. Saldo: ${saldo}.`
          : `Semanal: precisa de 10 tickets semanais. Saldo: ${saldo}.` };
      };
      const invocarLoteSemanal = (qtd) => {
        if (!emSemanal() || document.querySelector('dialog.rv[open]')) return;
        const r = invocarSemanalNebulimperatriz(contaInvocada, qtd);
        if (!r.ok) { mostrarToast(r.motivo, 2800); render(); return; }

        // Salva antes da animação. Sem modal ou se ele não carregar,
        // o mesmo lote já estará no recibo textual do Semanal.
        resultadosSemanal.set(contaInvocada, r.resultados);
        salvar();
        render();
        // Pausa os idles em vídeo da vitrine durante a revelação: em aparelho
        // fraco, dois vídeos grandes + diálogo modal derrubavam a aba (tela
        // preta) logo após invocar. O render do finalizar recria e retoma.
        modal.querySelectorAll('video').forEach((v) => { try { v.pause(); } catch {} });
        const finalizar = ({ repetirDez } = {}) => {
          if (!emSemanal()) return;
          if (r.orbesGanhos) mostrarToast(`+${r.orbesGanhos} · ${r.orbesGanhos === 1 ? 'Orbe Semanal' : 'Orbes Semanais'}`, 4200);
          if (repetirDez && cotacao()?.pode) { invocarLoteSemanal(10); return; }
          render();
          $('[data-inv-semanal-recibo]')?.focus();
        };
        if (typeof globalThis.HTMLDialogElement?.prototype.showModal !== 'function') { finalizar(); return; }
        revelarInvocacao({ edicao: 'semanal', titulo: 'Invocação · Banner Semanal',
          cartas: cartasDoReciboSemanal(r.resultados), modal: true, repetirDez: qtd === 10 ? cotacao : null })
          .then(finalizar, () => {
            document.querySelector('dialog.rv[data-rv-edicao="semanal"]')?.remove();
            finalizar();
          });
      };
      invocarLoteSemanal(Number(d.invocarSemanal) === 10 ? 10 : 1);
      return;
    }
    if (d.invocar) {
      const qtd = Number(d.invocar) === 10 ? 10 : 1;
      invocarPermanente(qtd, d.invocarPremio === '11' && qtd === 10);
      return;
    }
    if (Date.now() - (window.__eqArrastou || 0) < 300 && d.eqVaga !== undefined) return;
    const qtdPocao = d.eqPocao && t.closest('.eq-pocao-lote')?.querySelector('[data-eq-pocao-qtd]');
    if (qtdPocao && !qtdPocao.reportValidity()) return;
    if (d.eqReliquiasUid && d.eqReliquiasParte) {
      const estado = save();
      const id = estado.idle?.reliquias?.equipadas?.[d.eqReliquiasUid]?.[d.eqReliquiasParte];
      if (id && estado.idle.reliquias.bolsa?.some(peca => peca.id === id)) {
        abrirForjaReforco(id, { save: estado, salvar, render, getSave, uid: d.eqReliquiasUid, origem: t });
        return;
      }
    }
    if (d.eqPocoesToggle !== undefined) {
      const menu = t.closest('.eq-sheet-controls')?.querySelector('.eq-level-menu');
      if (!menu) return;
      pocoesAbertas = !pocoesAbertas;
      menu.hidden = !pocoesAbertas;
      t.setAttribute('aria-expanded', String(pocoesAbertas));
      return;
    }
    if (tocarEquipe(d, t)) {
      render();
      if (d.eqPocao) {
        const botaoPocao = [...modal.querySelectorAll('[data-eq-pocao]:enabled')].find(el =>
          el.dataset.eqPocao === d.eqPocao && el.dataset.eqPocaoAlvo === d.eqPocaoAlvo);
        (botaoPocao || modal.querySelector('#ficha-onirico [data-eq-pocoes-toggle]'))?.focus({ preventScroll: true });
      } else if (d.evoForma !== undefined) {
        const etapaAtual = modal.querySelector('#ficha-onirico .cw-evo-formas [aria-current="step"]');
        // O botão anterior pode ficar desabilitado após a evolução. Mostre e
        // anuncie a forma atual em vez de focar "Voltar" fora da área visível.
        const destino = etapaAtual || modal.querySelector('#ficha-onirico [data-ficha-fechar]');
        if (etapaAtual) etapaAtual.tabIndex = -1;
        destino?.scrollIntoView({ block: 'nearest' });
        destino?.focus({ preventScroll: true });
      }
      else if (d.fichaAbrir) modal.querySelector('#ficha-onirico [data-ficha-fechar]')?.focus({ preventScroll: true });
      else if (d.fichaFechar) modal.querySelector('.eq-col.em-foco .eq-col-ficha')?.focus({ preventScroll: true });
      return;
    }
    if (d.membroCombate !== undefined) {
      const idle = save().idle, indice = Number(d.membroCombate);
      if (!Number.isInteger(indice) || !idle.equipe?.[indice]) return;
      const ativos = R.indicesEquipeCombate(idle), selecionado = ativos.includes(indice);
      if (selecionado && ativos.length === 1) { mostrarToast('Mantenha ao menos um Onírico na equipe.', 2200); return; }
      if (!selecionado && ativos.length >= LIMITE_ALIADOS) { mostrarToast('Retire um Onírico para abrir uma vaga.', 2200); return; }
      idle.equipeCombate = selecionado ? ativos.filter(i => i !== indice) : [...ativos, indice];
      salvar(); render(); return;
    }
    if (d.entrar) { entrarCacada(d.entrar); return; }
    if (d.revLutar) { iniciarRevancheBatalha(d.revLutar); return; }
    if (d.revCraft) {
      if (!travaConsumoFicha(`revCraft:${d.revCraft}`)) return; // N100: duplo clique craftava 2 chefes e cobrava 20 fragmentos
      const r = craftarChefe(save(), d.revCraft);
      if (r.ok) {
        salvar();
        mostrarToast(`👑 ${r.unidade.especie} criado! ${r.avisoRegra}`, 4200);
      } else {
        mostrarToast(r.motivo, 2800);
      }
      render(); return;
    }
    if (d.calEntrar) { const r = R.iniciarCalabouco(save()); if (!r.ok) mostrarToast(r.motivo, 2800); salvar(); render(); return; }
    if (d.calItem) { const r = R.usarItemCalabouco(save(), d.calItem); if (!r.ok) mostrarToast(r.motivo, 2600); salvar(); render(); return; }
    if (d.calAvancar || d.calEscolha) {
      const r = R.avancarSala(save(), Math.random, d.calEscolha || null);
      if (!r.ok) { mostrarToast(r.motivo, 2800); render(); return; }
      salvar();
      if (r.emBatalha && r.luta) { iniciarCalaboucoBatalha(r.luta); return; }
      render(); return;
    }
    if (d.aceitar || d.entregar) {
      const agora = new Date();
      const tinhaFoco = document.activeElement === t;
      const contratoId = d.aceitar || d.entregar;
      const voltarAoContrato = () => {
        render();
        if (tinhaFoco) (modal.querySelector(`[data-guilda-contrato="${CSS.escape(contratoId)}"]`) ||
          modal.querySelector('#exp-abas [data-aba="0"][aria-selected="true"]'))?.focus();
      };
      if (d.contratoDia && d.contratoDia !== R.contratosDiariosDoDia(agora)[0].data) {
        voltarAoContrato();
        mostrarToast('Os contratos diários mudaram. Confira a nova lista.', 3600);
        return;
      }
      if (d.aceitar) { R.aceitarContrato(save(), d.aceitar, agora); salvar(); voltarAoContrato(); return; }
      const r = R.entregarContrato(save(), d.entregar, agora);
      if (r.ok) { mostrarToast(`Contrato entregue! ${r.contrato.fim}`, 4200); salvar(); } else mostrarToast(r.motivo, 2800);
      voltarAoContrato(); return;
    }
    if (d.rec) {
      const manterFoco = document.activeElement === t;
      loteRec = d.rec;
      render();
      if (manterFoco) modal.querySelector(`button[data-rec="${CSS.escape(d.rec)}"]`)?.focus({ preventScroll: true });
      return;
    }
    if (d.qtd) {
      const passo = Number(d.qtd);
      const novaQtd = Math.max(1, Math.min(30, loteQtd + passo));
      if (novaQtd === loteQtd) return;
      const manterFoco = document.activeElement?.dataset.qtd === d.qtd;
      loteQtd = novaQtd;
      render();
      if (manterFoco) (modal.querySelector(`[data-qtd="${passo}"]:not(:disabled)`)
        || modal.querySelector(`[data-qtd="${-passo}"]:not(:disabled)`))?.focus({ preventScroll: true });
      return;
    }
    if (d.fabricar || d.repetir) {
      // Duplo clique fabricava 2 lotes (insumos 2×, 2 vagas da fila): o botão
      // recriado continua habilitado e refocado na mesma posição.
      if (!travaConsumoFicha(d.repetir ? 'oficina:repetir' : `oficina:${loteRec}:${loteQtd}`)) return;
      const manterFoco = document.activeElement === t;
      processar(false);
      const r = d.repetir ? repetirUltimoLote(fab(), FAB) : fabricarLote(fab(), FAB, loteRec, loteQtd);
      if (r.ok) ganharXpPasse(save(), 'fabricacao');
      resumosOficina.set(save(), r.ok ? { t: 'Fabricação', p: [`lote na fila: ${Object.entries(r.previsao.saida).map(([k, v]) => `${v}× ${FAB.gestao.itens[k].nome}`).join(', ')} (usou ${Object.entries(r.previsao.insumos).map(([k, v]) => `${v} ${FAB.materiais[k].nome}`).join(', ')})`] } : { t: 'Fabricação', p: [r.motivo] });
      salvar();
      render();
      if (manterFoco) {
        const seletor = d.repetir ? '[data-repetir]:enabled' : '[data-fabricar]:enabled';
        (modal.querySelector(seletor) || modal.querySelector('[data-oficina-resumo]'))?.focus();
      }
      return;
    }
    if (d.reinos) { fecharModal('modal-exp'); window.regiaoReinos?.abrirSeletor(); return; }
    if (d.criseAbrir) { fecharModal('modal-exp'); desenharCrise(); return; }
    if (d.cap) { cap = d.cap; render(true); return; }
    if (d.missao) { const m = R.missaoResolvida(save(), cap, Number(d.missao)); hvEstado = { n: Number(d.missao), fase: 'dialogo', i: 0 }; void m; render(true); return; }
    if (d.hvProx) { const m = R.missaoResolvida(save(), cap, hvEstado.n); if (hvEstado.i + 1 < m.dialogo.length) hvEstado.i += 1; else hvEstado.fase = m.escolha && !R.hvDe(save(), cap).escolha ? 'escolha' : 'pronta'; render(); return; }
    if (d.hvEscolha) { R.escolherHV(save(), cap, hvEstado.n, d.hvEscolha); hvEstado.fase = 'pronta'; salvar(); render(); return; }
    if (d.hvSair) { hvEstado = null; render(true); return; }
    if (d.hvBatalha) { iniciarHVBatalha(); }
  });

  // ---------- Caçada: entrar e sair preservando a posição da Campanha ----------
  async function entrarCacada(id) {
    if (!CAMPANHA_PRINCIPAL_ATIVA) { window.regiaoIdleTempoReal?.escolherArea?.(); return; }
    const c = CACADAS.find((x) => x.id === id); if (!c || !R.questFeita(save(), c.requer)) return;
    const e = exp(); const [px, py] = getPosPx();
    if (!getMapaId()?.startsWith('CAC_')) e.cacadas.retorno = { mapa: getMapaId(), px, py };
    e.cacadas.ativa = id; salvar(); fecharModal('modal-exp'); painel = null;
    await irParaMapa(`CAC_${id}`);
    mostrarToast(`🏹 ${c.nome}: ligue o Auto-Caça (botão Auto) para coletar materiais.`, 4200);
  }
  async function sairCacada() {
    const e = exp(), r = e.cacadas.retorno; e.cacadas.ativa = null; e.cacadas.retorno = null; salvar();
    if (r) { await voltarAoPonto(r); mostrarToast('📍 De volta à Campanha, no ponto de onde você saiu.', 2600); }
  }
  sair.addEventListener('click', sairCacada);

  // ---------- relógio: tickets, avisos, produção, fabricação ----------
  const acumulado = {};
  function aoAbater() {
    const id = getMapaId(); if (!id?.startsWith('CAC_')) return;
    const c = CACADAS.find((x) => `CAC_${x.id}` === id); if (!c) return;
    const r = (() => { const out = {}; if (Math.random() > c.chance) return out; for (const [k, [a, b]] of Object.entries(c.materiais)) { const n = a + Math.floor(Math.random() * (b - a + 1)); if (n) out[k] = n; } return out; })();
    const s = fab(); exp().cacadas.abates += 1;
    for (const [k, v] of Object.entries(r)) { s.materiais[k] = Math.min(capacidade(FAB, k), (s.materiais[k] || 0) + v); acumulado[k] = (acumulado[k] || 0) + v; }
    if (exp().cacadas.abates % 5 === 0) { salvar(); const t = Object.entries(acumulado).map(([k, v]) => `+${v} ${FAB.materiais[k].icone}`).join(' '); if (t) mostrarToast(`Caçada: ${t}`, 1800); for (const k of Object.keys(acumulado)) delete acumulado[k]; }
  }
  function processar(avisar = true) {
    // O recibo AFK é a autoridade sobre o intervalo anterior à abertura.
    // Avançar antes de liquidá-lo faria o mesmo tempo pagar ouro e materiais.
    if (!podeProcessarFazenda()) return { concluidas: [], fabricados: [], pocoesMovidas: 0 };
    const ev = R.avancarFab(save());
    if (ev.fabricados.length) {
      resumosOficina.set(save(), {
        t: 'Fabricação concluída',
        p: ev.fabricados.map(l => `${l.qtd}× ${FAB.gestao.receitas.find(r => r.id === l.receita).nome}${l.extra ? ` (+${l.extra} bônus)` : ''}`),
      });
    }
    if (ev.concluidas.length || ev.fabricados.length || ev.pocoesMovidas) {
      salvar();
      if (avisar) {
        const partes = [
          // N250 — obra com tipo desconhecido (save corrompido): o toast usa o
          // id como fallback em vez de lançar em .nome (relógio de 1,5 s).
          ...ev.concluidas.map((o) => `${FAB.estruturas.find((x) => x.id === o.tipo)?.nome || o.tipo} nv.${o.nivel}`),
          ...ev.fabricados.map((l) => `${l.qtd + (l.extra || 0)}× ${FAB.gestao.receitas.find((r) => r.id === l.receita).nome}`),
        ];
        if (partes.length) mostrarToast(`🏗️ Concluído: ${partes.join(', ')}${ev.pocoesMovidas ? ` · 🧪 +${ev.pocoesMovidas} na mochila de Poções` : ''}`, 3600);
        else if (ev.pocoesMovidas) mostrarToast(`🧪 ${ev.pocoesMovidas} poção(ões) de XP da Oficina foram para a mochila.`, 2600);
      }
    }
    return ev;
  }
  const livre = () => !document.querySelector('.modal-bg.aberto') && !tela.aberta() && !batalhaBloqueando() && !crise.classList.contains('vis');
  // Na Campanha, a barra inferior mostra somente os menus compartilhados (Equipe, Mochila, Missões, Config) + botão Refúgio.
  // Invocação, Batalhas (Torre/Caçadas/Revanches/Calabouço/HV), Halloween/Eventos, Passe, Guilda e Crônicas ficam no Refúgio.
  const BARRA_CAMPANHA = [
    { id: 'descanso', rotulo: '🏕️ Refúgio' },
    { id: 'equipe', rotulo: '⚔️ Equipe' },
    { id: 'mochila', rotulo: '🎒 Mochila' },
    { id: 'missoes', rotulo: '📜 Missões' },
    { id: 'config', rotulo: '⚙️ Config' },
  ];
  const MODOS = { descanso: 'descanso', equipe: 'equipe', oniricos: 'banner', cacadas: 'cacadas', guilda: 'guilda', reinos: 'reinos', cronicas: 'cronicas' };
  function atualizarNav() {
    const e = exp(); const id = getMapaId();
    if (id === 'C1') e.visitouCidade = true;
    if (R.concederTickets(save()) > 0) salvar();
    sair.style.display = id?.startsWith('CAC_') ? 'block' : 'none';
    e.avisados = e.avisados || {};
    if (!CAMPANHA_PRINCIPAL_ATIVA) { nav.style.display = 'none'; return; }
    nav.style.display = 'flex';
    nav.innerHTML = BARRA_CAMPANHA.map((b) => `<button class="btn-hud" data-nav="${b.id}">${b.rotulo}</button>`).join('');
  }
  nav.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return; const k = b.dataset.nav;
    if (k === 'descanso') { exp().avisados.descanso = true; salvar(); abrir('descanso', 0, 'campanha'); return; }
    if (k === 'equipe') { exp().avisados.equipe = true; salvar(); abrir('equipe', 0, 'campanha'); return; }
    if (k === 'mochila') { window.regiao1?.idleUI?.abrirMochila?.('domador'); return; }
    if (k === 'missoes') { window.regiao1?.idleUI?.abrirDiario?.(); return; }
    if (k === 'config') { window.regiao1?.idleUI?.abrirConfig?.(); return; }
  });
  let jaAvisou = {};
  setInterval(() => {
    const eventos = processar(true); atualizarNav();
    atualizarGratuitasBanner();
    const fazenda = document.querySelector('#modal-mochila.aberto #mochila-mini-fazenda:not([hidden])');
    const visita = document.querySelector('#cw-fazenda-visita[open]');
    const painelVisivel = fazenda?.getClientRects().length;
    if ((painelVisivel || visita) && exp().fazenda) {
      const s = fab();
      const pronto = prontoParaColetar(s, FAB);
      if (painelVisivel) {
        atualizarContadoresFazenda(fazenda, pronto, s.materiais, k => capacidade(FAB, k));
        atualizarObrasDaFazenda(fazenda, eventos.concluidas);
      }
      if (visita) atualizarPostoVisitaFazenda(visita, pronto, s.estruturas);
    }
    if (painel === 'guilda' && modal.classList.contains('aberto')) {
      if (aba === 0) {
        const dia = modal.querySelector('[data-guilda-dia]')?.dataset.guildaDia;
        if (dia && dia !== R.contratosDiariosDoDia()[0].data) render();
        else atualizarMateriaisGuilda();
      }
      if (aba === 2 && (eventos.fabricados.length || eventos.pocoesMovidas)) {
        const corpo = $('#exp-corpo');
        const topo = corpo.scrollTop;
        const ativo = document.activeElement;
        const chaves = ['data-rec', 'data-qtd', 'data-fabricar', 'data-repetir', 'data-aba'];
        const chave = modal.contains(ativo) && chaves.find(k => ativo.hasAttribute(k));
        const valor = chave && ativo.getAttribute(chave);
        render();
        corpo.scrollTop = topo;
        if (chave) {
          const controle = [...modal.querySelectorAll(`button[${chave}]:not(:disabled)`)]
            .find(b => b.getAttribute(chave) === valor);
          (controle || modal.querySelector('[data-oficina-resumo]'))?.focus({ preventScroll: true });
        }
      } else if (aba === 2) {
        const agora = Date.now();
        for (const tempo of modal.querySelectorAll('[data-oficina-lote-fim]')) {
          const restante = dur(Number(tempo.dataset.oficinaLoteFim) - agora);
          if (tempo.textContent !== restante) tempo.textContent = restante;
        }
      }
    }
    if (painel === 'cacadas' && aba === 2 && modal.classList.contains('aberto')) atualizarRecargaChefes();
    if (!livre()) return; const e = exp();
    const novo = Object.entries(MODOS).find(([k, m]) => destinoCampanhaAtivo(k) && R.aberto(save(), m) && !e.avisados[k] && !jaAvisou[k]);
    if (novo) { jaAvisou[novo[0]] = true; const msg = { oniricos: '🎫 Primeiro ticket! Visite o Refúgio para invocar.', cacadas: '🏹 Nova Caçada liberada no Refúgio!', guilda: '🏛️ A Guilda dos Aventureiros abriu no Refúgio.', reinos: '👑 Reinos liberados.', cronicas: '📜 Crônicas liberadas no Refúgio.' }[novo[0]]; if (msg) mostrarToast(msg, 3600); }
  }, 1500);
  processar(false); atualizarNav();

  return { abrir, atualizarColecaoAposNascimento, renderMiniFazenda, acaoMiniFazenda, atualizarColetaMiniFazenda, dadosVisitaFazenda, aoAbater, entrarCacada, sairCacada, desenharCrise, tela, estado: exp, fab, processar, atualizarNav, atualizarGuildaAberta: () => { if (painel === 'guilda' && modal.classList.contains('aberto')) render(); }, atualizarAvisosAcoes: () => { if (['descanso','oniricos'].includes(painel) && modal.classList.contains('aberto')) render(); }, abrirCrise: desenharCrise, sair };
}
