import { avancarRelogioHunt, atualizarAtributosAliadoHunt, criarRngHunt, fotografarCombateHunt, restaurarCombateHunt } from './regiao1-idle-hunts-continuacao.js';
import { chaveAutoHabilidades, lerAutoHabilidades, alternarHabilidadeAuto, permiteHabilidadeAuto } from './regiao1-auto-habilidades.js';
import { avisarEntradaBrilhante, CSS_ALERTA_BRILHANTE } from './regiao1-alerta-brilhante.js';
// Arena de batalha em tela inteira (paisagem): até 4 aliados e 4 inimigos em campo, até 2 inimigos na fila, HP legível acima de cada
// Onírico, ordem dos turnos, e no rodapé até 4 habilidades do Onírico da vez (ícone, nome, custo e recarga). Os efeitos vêm de
// regiao1-vfx.js, disparados uma única vez por evento. `criarArena` serve à Estratégia, aos Reinos e à Campanha; `criarTelaBatalha`
// é o overlay completo usado por missões e capítulos.
import { criarRng, criarUnidade, criarBatalha, escalarOndaEndless, atorAtual, executar, decidir, resumoBatalha, statsDoNivel, bonusAtributosDomadorMini, EFEITOS, LIMITE_ALIADOS } from './regiao1-estrategia-regras.js';
import { pagarXpFuga } from './regiao1-xp-fuga.js';
import { estadoSupremaMini } from './regiao1-mini-suprema.js';
import { perfilCombateEquipamento } from './regiao1-reliquias-regras.js';
import { caminhoIconeHabilidade, iconeHabilidade, acentoDoElemento } from './regiao1-habilidade-icones.js';
import { filtroSkinHabilidades, acentoSkinHabilidades, paletaSkinHabilidades } from './regiao1-skin-habilidades.js';
import { progressoDoDomador } from './regiao1-progressao.js';
import { criarEstadoDomadorBatalha } from './regiao1-domadores-regras.js';
import { criarCtx, tocarEvento, tocarEventoDomador, duracaoEstimada, entradaChefe } from './regiao1-vfx.js';
import { elementoFxRoupa, eventoComFxRoupa, tocarCamadaRoupaElemental } from './regiao1-vfx-roupa-elemental.js';
import { ARTE_DA_ESPECIE, ARTE_PENDENTE_ONIRICO, LINHAS, faseDaEspecie } from '../species.js';
import { porteDe, instalarCorrecaoCorpo } from './regiao1-porte.js';
import { CAIXAS_IDLE } from './regiao1-animacoes-caixas.js';
import { pref, proximaVelocidade } from './regiao1-sfx.js';
import { arteDaFormaNoCatalogo, resolverEncontroCatalogo, SUBSTITUTO_R1 } from './regiao1-encontros-regras.js';
import { BOLHA_VEU_DA_RAINHA, ID_VEU_DA_RAINHA, MAX_TENTATIVAS_BOLHA_VEU_DA_RAINHA, podeCriarBolhaVeuDaRainha, PRAZO_BOLHA_VEU_DA_RAINHA_MS, temBolhaVeuDaRainha, temEscudoVisualNebulimperatriz, temVisualOriginalNebulimperatriz, visualNebulimperatriz, deveSincronizarIdleNebulimperatriz } from './regiao1-nebulimperatriz-arena.js';
import { criarLoopAnimacao, resolverAnimacaoArena, temFundoTransparente } from './regiao1-poses.js';
import { idleCap1R2, criarIdleCap1R2, combinarIdleCap1 } from './regiao1-idles-cap1-r2.js';
import { ehBrilhante, marcarBrilhante, attrsBrilhante, previaBrilhanteAtiva } from './regiao1-brilhante.js';
import { arteVisualInicial, ehInicialComVisualNovo, elementoDaRoupaInicial, shinyInicialComArtePropria, shinyInicialComAssetProprio, visualInicialDe } from './regiao1-iniciais-visuais.js';
import { bonusInimigoShiny, sortearInimigosShiny } from './regiao1-mutacao-regras.js';
import { NOME_ELEMENTO } from '../core.js';
import { REINOS } from '../reinos.js';
import { LINHAGENS_HW } from './regiao1-halloween-dados.js';
import { CHEFES_REINOS } from './regiao1-kits-reinos.js';
import { precarregarVideosBatalha, liberarVideosBatalha } from './regiao1-perf-mobile.js?v=auditoria-20261206';
import { renderBalaoTutorialModo, tratarCliqueTutorialModo } from './regiao1-tutoriais-modos.js';

const ARTE_CHEFE_REINO = {
  ...Object.fromEntries(
    CHEFES_REINOS.map((c) => [c.nome, `assets/confusion/interface/estrategia/reinos/${String(c.reino).padStart(2, '0')}/chefe.${c.reino <= 3 ? 'webp' : 'png'}`]),
  ),
  // Chefes de Raids, Calabouços e Torres (artes de reserva por elemento até chegarem as exclusivas do Flow)
  'Titã de Cinza': 'assets/confusion/interface/estrategia/reinos/03/chefe.webp',
  'Serpe do Abismo': 'assets/confusion/interface/estrategia/reinos/11/chefe.png',
  'Coroa Solar': 'assets/confusion/interface/estrategia/reinos/01/chefe.webp',
  'Salamandra-forja': 'assets/confusion/interface/estrategia/reinos/09/chefe.png',
  'Leviatã de coral': 'assets/confusion/interface/estrategia/reinos/04/chefe.png',
  'Rainha-espora': 'assets/confusion/interface/estrategia/reinos/08/chefe.png',
  'Golem de minério': 'assets/confusion/interface/estrategia/reinos/07/chefe.png',
  'Arauto solar': 'assets/confusion/interface/estrategia/reinos/12/chefe.png',
  'Ceifador velado': 'assets/confusion/interface/estrategia/reinos/11/chefe.png',
  'Guardião da Chama': 'assets/confusion/interface/estrategia/reinos/03/chefe.webp',
  'Guardião das Marés': 'assets/confusion/interface/estrategia/reinos/10/chefe.png',
  'Guardião da Raiz': 'assets/confusion/interface/estrategia/reinos/08/chefe.png',
  'Guardião da Rocha': 'assets/confusion/interface/estrategia/reinos/06/chefe.png',
  'Guardião da Aurora': 'assets/confusion/interface/estrategia/reinos/12/chefe.png',
  'Guardião da Umbra': 'assets/confusion/interface/estrategia/reinos/11/chefe.png',
  'Soberano de Torre da Ascensão': 'assets/confusion/interface/estrategia/reinos/05/chefe.png',
  'Soberano de Torre do Abismo': 'assets/confusion/interface/estrategia/reinos/09/chefe.png',
  'Soberano de Torre do Eclipse': 'assets/confusion/interface/estrategia/reinos/02/chefe.webp',
};

// Ilustrações de ações básicas usam a mesma placa das habilidades, sem depender de emoji ou rede.
const ARTE_ACAO_BASICA = Object.freeze({
  atacar: { luz: '#fbbf72', svg: '<svg class="tb-acao-arte" viewBox="0 0 64 64" aria-hidden="true"><path fill="#3d1c37" d="M3 8h58v48H3z"/><path fill="#6e2341" d="M2 52C23 53 45 33 59 7l3 19C52 49 28 61 2 60Z"/><path fill="#a83746" d="M2 49c20-5 42-22 55-43C46 33 27 52 6 56Z"/><path fill="#ffac57" d="M4 48C27 36 43 21 53 9 44 28 24 46 4 51Z"/><path fill="#512639" stroke="#fee7bd" stroke-linejoin="round" stroke-width="1.6" d="m14 51 10-12-5-4 3-4 6 4 19-21 9-4-2 10-20 24 4 5-4 3-5-5-11 10Z"/><path fill="#fce5be" d="m28 37 20-22 7-4-3 8-19 23Z"/><path stroke="#fdd28b" stroke-linecap="round" d="m9 20 6-4m-3 12 3-2m34 22 5-5m-1 10 5-2"/><path fill="#ffe0a3" d="m18 14 2-4 1 4 4 1-4 1-1 4-2-4-4-1Zm28 38 1-3 1 3 3 1-3 1-1 3-1-3-3-1Z"/></svg>' },
  defender: { luz: '#85e6ff', svg: '<svg class="tb-acao-arte" viewBox="0 0 64 64" aria-hidden="true"><path fill="#152442" d="M3 8h58v48H3z"/><path fill="#243d68" d="M3 52 14 20l18-12 18 12 11 32-5 8H8Z"/><path fill="none" stroke="#4bd0e9" stroke-width="1.2" d="m4 48 9-25 19-12 19 12 9 25m-52 7 9-7m39 7-9-7M4 28l6-9m50 9-6-9"/><path fill="#2c6c92" stroke="#c4f5ff" stroke-width="2" stroke-linejoin="round" d="M32 12 49 19v14c0 9-6 18-17 24-11-6-17-15-17-24V19Z"/><path fill="#428ca9" d="M32 16v35c-9-5-13-12-13-19V22Z"/><path fill="#1c4169" d="m32 16 13 6v10c0 7-4 14-13 19Z"/><path fill="#9eedf7" d="m32 22 8 10-8 12-8-12Z"/><path fill="#eeffff" d="m32 22 3 10-3 12-3-12Z"/><path fill="#aaebff" d="m8 31 1-4 1 4 4 1-4 1-1 4-1-4-4-1Zm47 9 1-4 1 4 4 1-4 1-1 4-1-4-4-1Z"/></svg>' },
});
const esc = (t) => String(t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
// Duas fileiras desencontradas por lado. As vagas (e o alvo do motor) não mudam
// de ordem: só a posição no palco, com espaço entre as silhuetas.
export const POSICOES = {
  a: [[30, 44], [36, 91], [11, 44], [17, 91]],
  i: [[70, 44], [64, 91], [89, 44], [83, 91]],
};
// Na janela alta/larga, os pés da fileira de trás ficam sobre o piso do
// cenário. A fileira da frente fica deslocada na diagonal, como na referência.
const POSICOES_DESKTOP = {
  a: [[35, 54], [38, 94], [13, 54], [16, 94]],
  i: [[65, 54], [62, 94], [87, 54], [84, 94]],
};
const POSICOES_RETRATO = {
  a: [[36, 53], [35, 80], [14, 52], [14, 78]],
  i: [[64, 53], [65, 80], [86, 52], [86, 78]],
};
const ESCALA_EVOLUCAO = [1, 1.12, 1.24, 1.24 * 1.2];
const COR_ELEMENTO = {
  fogo: '#ffa478', agua: '#83cfff', planta: '#a0e38a', terra: '#e5ba87', luz: '#ffe395',
  trevas: '#c6a9ff', neutro: '#e2d6de', lutador: '#ff9d9c', voador: '#a9cbff',
  veneno: '#dfacfd', psiquico: '#ffb0dc', inseto: '#d3e480', pedra: '#dbc5a5',
  fantasma: '#cab1f4', eletrico: '#ffe276', gelo: '#a2e7ec', dragao: '#cab7ff',
  aco: '#bacddd', fada: '#ffc3ea',
};
// Medidas de Canvas das artes paradas da arena, na mesma amostra de 96 px.
// [largura natural, altura natural, x0, y0, x1 exclusivo, y1 exclusivo].
// Conferência e atualização em tests/e2e/perfil_batalha/silhuetas.py.
const raizArtes = new URL('../../../assets/confusion/interface/', import.meta.url).href;
const silhuetasArena = {
  'batalha/poses/ambarasa/horizontal.png': [1536, 864, 23, 6, 73, 48],
  'batalha/poses/bronzelo/horizontal.png': [1536, 864, 23, 6, 73, 48],
  'batalha/poses/calquelon/horizontal.png': [1536, 864, 25, 7, 71, 47],
  'batalha/poses/cobrabufalo/horizontal.png': [1536, 864, 25, 7, 71, 47],
  'batalha/poses/colmeiro/horizontal.png': [1536, 864, 15, 6, 81, 48],
  'batalha/poses/falesario/horizontal.png': [1536, 864, 30, 6, 66, 48],
  'batalha/poses/florivel/horizontal.png': [1536, 864, 24, 7, 71, 47],
  'batalha/poses/gotalume/horizontal.png': [1536, 864, 28, 6, 68, 48],
  'batalha/poses/ignaraz/horizontal.png': [1536, 864, 18, 6, 78, 48],
  'batalha/poses/ignavor/horizontal.png': [510, 520, 1, 1, 95, 97],
  'batalha/poses/latonhorn/horizontal.png': [1536, 864, 24, 6, 72, 48],
  'batalha/poses/lavandria/horizontal.png': [1536, 864, 21, 7, 75, 47],
  'batalha/poses/melifalcao/horizontal.png': [1536, 864, 24, 7, 72, 46],
  'batalha/poses/tatuveludo/horizontal.png': [1536, 864, 17, 6, 79, 48],
  'batalha/poses/trovoresta/horizontal.png': [1536, 864, 26, 6, 70, 48],
  'batalha/poses/vaelirion/horizontal.png': [1536, 864, 24, 6, 71, 48],
  'batalha/poses/ventassol/horizontal.png': [1536, 864, 24, 6, 72, 47],
  'batalha/poses/vesprata/horizontal.png': [1536, 864, 12, 6, 86, 47],
  'batalha/poses/voltabelha/horizontal.png': [1536, 864, 24, 6, 72, 47],
  'batalha/poses/zunifaisca/horizontal.png': [1536, 864, 33, 6, 63, 48],
  'estrategia/reinos/01/oniricos/cervomusgo/01.png': [1536, 864, 32, 6, 64, 48],
  'estrategia/reinos/01/oniricos/cervomusgo/02.png': [1536, 864, 33, 7, 63, 48],
  'estrategia/reinos/01/oniricos/cervomusgo/03.png': [1536, 864, 26, 6, 70, 48],
  'estrategia/reinos/01/oniricos/cobrabufalo/01.png': [1536, 864, 26, 8, 70, 47],
  'estrategia/reinos/01/oniricos/cobrabufalo/02.png': [1536, 864, 25, 7, 71, 47],
  'estrategia/reinos/01/oniricos/cobrabufalo/03.png': [1536, 864, 28, 8, 68, 47],
  'estrategia/reinos/01/oniricos/fanalino/01.png': [1536, 864, 24, 8, 72, 47],
  'estrategia/reinos/01/oniricos/fanalino/02.png': [1536, 864, 23, 7, 72, 47],
  'estrategia/reinos/01/oniricos/fanalino/03.png': [1536, 864, 28, 7, 68, 47],
  'estrategia/reinos/01/oniricos/tatuveludo/01.png': [1536, 864, 33, 6, 63, 48],
  'estrategia/reinos/01/oniricos/tatuveludo/02.png': [1536, 864, 17, 6, 79, 48],
  'estrategia/reinos/01/oniricos/tatuveludo/03.png': [1536, 864, 23, 6, 73, 48],
  'estrategia/reinos/01/oniricos/xistolim/01.png': [1536, 864, 21, 7, 75, 47],
  'estrategia/reinos/01/oniricos/xistolim/02.png': [1536, 864, 21, 7, 76, 47],
  'estrategia/reinos/01/oniricos/xistolim/03.png': [1536, 864, 23, 7, 73, 47],
  'eventos/semanais/nebulimperatriz/oniricos/nebulimperatriz-f5-banner-transparente.webp': [1200, 675, 4, 0, 92, 54],
};

function silhuetaPronta(img, src) {
  if (!src?.startsWith(raizArtes)) return;
  const caixa = silhuetasArena[src.slice(raizArtes.length)];
  if (!caixa || caixa[0] !== img.naturalWidth || caixa[1] !== img.naturalHeight) return;
  const [largura, altura, x0, y0, x1, y1] = caixa;
  const h = Math.max(8, Math.round(96 * altura / largura));
  const r = ((x1 - x0) * largura / 96) / ((y1 - y0) * altura / h);
  return { x0: x0 / 96, y0: y0 / h, x1: x1 / 96, y1: y1 / h, r };
}

// Mede a silhueta visível para encaixá-la na vaga com a proporção da arte.
const bboxCache = new Map();
export function medirSilhuetaDaArte(img, naArena = false) {
  const src = img.currentSrc || img.src;
  let b = bboxCache.get(src) || (naArena && silhuetaPronta(img, src));
  if (!b) {
    const { naturalWidth, naturalHeight } = img;
    if (!naturalWidth || !naturalHeight) return;
    const w = 96, h = Math.max(8, Math.round(w * naturalHeight / naturalWidth));
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    const ctx = c.getContext('2d', { willReadFrequently: true });
    if (!ctx) return;
    ctx.drawImage(img, 0, 0, w, h);
    let pixels;
    try { pixels = ctx.getImageData(0, 0, w, h).data; } catch { return; }
    let x0 = w, y0 = h, x1 = 0, y1 = 0;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      if (pixels[(y * w + x) * 4 + 3] <= 20) continue;
      x0 = Math.min(x0, x); x1 = Math.max(x1, x);
      y0 = Math.min(y0, y); y1 = Math.max(y1, y);
    }
    if (x1 <= x0 || y1 <= y0) return;
    const largura = (x1 + 1 - x0) * naturalWidth / w;
    const altura = (y1 + 1 - y0) * naturalHeight / h;
    b = { x0: x0 / w, y0: y0 / h, x1: (x1 + 1) / w, y1: (y1 + 1) / h, r: largura / altura };
    bboxCache.set(src, b);
  }
  img.style.objectViewBox = `inset(${b.y0 * 100}% ${(1 - b.x1) * 100}% ${(1 - b.y1) * 100}% ${b.x0 * 100}%)`;
  return b;
}
function recortar(img) {
  const fig = img.closest?.('.un-fig');
  if (!fig || (fig.dataset.animAtivo !== '1' && fig.dataset.poseAtiva !== '1' && fig.dataset.esperaIdle !== '1')) {
    img.style.visibility = 'visible';
  }
  if (fig?.closest('.un')?.dataset.idleSementil === '1' && img.naturalWidth && img.naturalHeight) {
    // Este WebP já foi recortado pela união dos quadros. Recortar só o
    // primeiro cortaria chifres ou focinho conforme a cabeça se move.
    fig.closest('.un').style.setProperty('--proporcao-sprite', img.naturalWidth / img.naturalHeight);
    return;
  }
  const b = medirSilhuetaDaArte(img, true);
  if (!b) return;
  img.closest('.un')?.style.setProperty('--proporcao-sprite', b.r);
}
// Perfis de batalha associados à arte original, inclusive quando ela vem de uma fase ou chefe.
// Exclusivos de Halloween (catalogo.json): todas as formas olham para a direita; a forma final do Abyssar é bem maior.
// zoom: multiplica a figura inteira (altura e largura), ancorada nos pés. Tier 5 do Abyssar = 2× o tamanho anterior.
// Abyssar: uma só arte (a da capa) em todas as formas, 15% menor que o tamanho da forma final antiga
const ESCALA_HW = { 'Abyssar': [1.3, 1.3, 1.3] }, ZOOM_HW = { 'Abyssar': [1.2, 1.2, 1.2] };
const PERFIS_HW = Object.fromEntries(LINHAGENS_HW.flatMap((l) => l.arte.map((arq, f) => [arq, { arquivo: arq, direcao: 'direita', altura: ESCALA_HW[l.especie]?.[f] ?? [1, 1.08, 1.18][f], zoom: ZOOM_HW[l.especie]?.[f] ?? 1 }])));
const PERFIS_NO_CAMPO = {
  ...PERFIS_HW,
  [ARTE_DA_ESPECIE.Noctarn]: { arquivo: 'assets/confusion/interface/batalha/noctarn-direita.webp', direcao: 'direita' },
  'assets/confusion/interface/personagens/espirito-boss-atual.webp': {
    arquivo: 'assets/confusion/interface/batalha/espirito-esquerda.webp',
    direcao: 'esquerda',
    largura: 1.20,
    altura: 1.22,
  },
};
// Sentido das demais artes em que o corpo já aparece de lado ou em três quartos.
const OLHA = {
  direita: ['Brotavel', 'Cervomusgo', 'Cobrabúfalo', 'Xistolim', 'Âmbarasa', 'Bronzelo', 'Cerifogo', 'Colmeiro', 'Falesário', 'Latonhorn', 'Trovoresta', 'Ventassol', 'Zunifaísca', 'Quenavento', 'Quenafúria', 'Manguito', 'Mangroé', 'Mangroveu', 'Espumita', 'Espumor', 'Espumaré', 'Garçota', 'Garçamar', 'Garçalança', 'Pexinho', 'Pexodo', 'Pexodão', 'Fiozinho', 'Fiozelo', 'Fiozelote', 'Laninho', 'Lanúrico', 'Lanurão', 'Riscoar', 'Cortavento', 'Gumevento', 'Fusinho', 'Furafuso', 'Furaço', 'Tramita', 'Tramanta', 'Tramanteia', 'Argilita', 'Argilume', 'Argiluz', 'Barrinho', 'Barropardo', 'Barromonte', 'Olarinho', 'Olarinto', 'Olaritã', 'Cindrinha', 'Cindrapo', 'Cindrário', 'Vermelita', 'Vermelisco', 'Vermelíneo', 'Prisminha', 'Prismaço', 'Prismalito', 'Drusinha', 'Veludrusa', 'Velugeodo', 'Quarinho', 'Quaracó', 'Quarzolito', 'Fendita', 'Fendaz', 'Fendabismo', 'Nevoita', 'Névola', 'Nevolar', 'Hortinha', 'Hortigão', 'Hortigardo', 'Musguito', 'Musgáris', 'Musgaral', 'Mentinho', 'Mentauro', 'Mentaurão', 'Orvalito', 'Orvalis', 'Orvalâmina', 'Ferrinho', 'Ferrugrão', 'Ferruforja', 'Brasito', 'Brasastim', 'Brasamalho', 'Magmita', 'Magmora', 'Magmorão', 'Escorita', 'Escorvaz', 'Escorvalha', 'Rochinha', 'Rochember', 'Rochabrasa', 'Geadinha', 'Geadante', 'Geadaurora', 'Uivinho', 'Uiválgido', 'Uivaneve', 'Glacita', 'Glacivra', 'Glacivípera', 'Nevita', 'Nevascaio', 'Nevascário', 'Foquinha', 'Focanil', 'Focanorte', 'Duninha', 'Dunaril', 'Dunaroc', 'Vitrita', 'Vitralgo', 'Vitraluz', 'Sabulito', 'Sabulis', 'Sabulâmina', 'Escarabito', 'Escaravéu', 'Escarassol', 'Coralito', 'Corálico', 'Coralrecife', 'Nautinho', 'Náutiluz', 'Nautifarol', 'Mantinha', 'Mantaré', 'Mantarraia', 'Abobrisco', 'Vitrarco'],
  esquerda: ['Vaelith', 'Fanalino', 'Tatuveludo', 'Calquélon', 'Melifalcão', 'Vesprata', 'Ignavor', 'Penacrista', 'Grifonivo', 'Pedrapica', 'Peninha', 'Penarubra', 'Grifinho', 'Grifoneve', 'Rocacrista'],
};
// Aura contínua no sprite pelo efeito mais importante ativo
function limparBolhasH2(raiz) {
  raiz.querySelectorAll('video[data-bolha-veu-da-rainha]').forEach((v) => {
    v.pause(); v.removeAttribute('src'); v.load(); v.remove();
  });
}
const AURA = ['invencivel', 'panico', 'congelamento', 'paralisia', 'confusao', 'queimadura', 'veneno', 'sangramento', 'escudo', 'sono', 'atordoamento', 'veloz', 'provocacao', 'regeneracao'];
// --cw-brilho: filtro do Visual Brilhante (regiao1-brilhante.js), vazio na forma normal.
const SOMBRA = 'var(--cw-brilho,) drop-shadow(0 4px 3px rgba(0,0,0,.55))';
const CSS_AURA = `
.arena .un[data-aura="invencivel"] .un-fig img { animation: au-inv 1.4s ease-in-out infinite; }
@keyframes au-inv { 0%,100% { filter: ${SOMBRA} drop-shadow(0 0 5px #fde68a) drop-shadow(0 0 12px #f59e0b) brightness(1.08); } 50% { filter: ${SOMBRA} drop-shadow(0 0 10px #fff7cc) drop-shadow(0 0 22px #fbbf24) brightness(1.22); } }
.arena .un[data-aura="panico"] .un-fig img { animation: au-pan .55s ease-in-out infinite; }
@keyframes au-pan { 0%,100% { filter: ${SOMBRA} drop-shadow(0 0 4px #ef4444) brightness(1); } 30% { filter: ${SOMBRA} drop-shadow(0 0 14px #dc2626) drop-shadow(0 0 4px #000) brightness(1.15) contrast(1.15); } }
/* Pânico: aura demoníaca contínua atrás do corpo */
.arena .un[data-aura="panico"] .un-fig::before, .arena .un[data-aura="panico"] .un-fig::after { content: ''; position: absolute; left: 50%; bottom: -4%; width: calc(var(--largura-sprite) * 1.15); height: calc(var(--largura-sprite) * 1.05); translate: -50% 0; z-index: -1; pointer-events: none; border-radius: 50% 50% 40% 40%; transform-origin: 50% 100%; }
.arena .un[data-aura="panico"] .un-fig::before { background: radial-gradient(ellipse 50% 62% at 50% 92%, rgba(239,68,68,.75), rgba(127,29,29,.55) 45%, rgba(20,0,4,.35) 62%, transparent 72%); filter: blur(5px); animation: au-pan-ch .32s ease-in-out infinite alternate; }
.arena .un[data-aura="panico"] .un-fig::after { background: repeating-conic-gradient(from 180deg at 50% 100%, transparent 0 7deg, rgba(220,38,38,.55) 9deg 12deg, transparent 14deg 22deg); -webkit-mask: radial-gradient(ellipse 48% 95% at 50% 100%, #000 35%, transparent 72%); mask: radial-gradient(ellipse 48% 95% at 50% 100%, #000 35%, transparent 72%); filter: blur(1.5px); animation: au-pan-ch2 .45s steps(3) infinite; }
@keyframes au-pan-ch { from { transform: scale(.94, .9); opacity: .8; } to { transform: scale(1.05, 1.1); opacity: 1; } }
@keyframes au-pan-ch2 { 0% { transform: scaleY(.9) skewX(-3deg); } 50% { transform: scaleY(1.12) skewX(3deg); } 100% { transform: scaleY(.98) skewX(0); } }
.arena .un[data-aura="congelamento"] .un-fig img { filter: ${SOMBRA} sepia(.55) hue-rotate(165deg) saturate(1.5) brightness(1.15) drop-shadow(0 0 6px #7dd3fc); }
.arena .un[data-aura="queimadura"] .un-fig img { animation: au-fogo .35s steps(2) infinite alternate; }
@keyframes au-fogo { from { filter: ${SOMBRA} drop-shadow(0 0 4px #f97316) brightness(1.05); } to { filter: ${SOMBRA} drop-shadow(0 -2px 9px #fb923c) drop-shadow(0 0 3px #fde047) brightness(1.12); } }
.arena .un[data-aura="veneno"] .un-fig img { animation: au-ven 1.6s ease-in-out infinite; }
@keyframes au-ven { 0%,100% { filter: ${SOMBRA} drop-shadow(0 0 3px #84cc16); } 50% { filter: ${SOMBRA} drop-shadow(0 0 9px #65a30d) sepia(.25) hue-rotate(40deg); } }
.arena .un[data-aura="sangramento"] .un-fig img { animation: au-san 1.2s ease-in-out infinite; }
@keyframes au-san { 0%,100% { filter: ${SOMBRA} drop-shadow(0 0 2px #dc2626); } 50% { filter: ${SOMBRA} drop-shadow(0 0 8px #b91c1c); } }
.arena .un[data-aura="escudo"] .un-fig img { filter: ${SOMBRA} drop-shadow(0 0 2px #e0f2fe) drop-shadow(0 0 8px #38bdf8); }
.arena .un[data-aura="sono"] .un-fig img, .arena .un[data-aura="atordoamento"] .un-fig img { filter: ${SOMBRA} brightness(.82) saturate(.7); }
.arena .un[data-aura="veloz"] .un-fig img { filter: ${SOMBRA} drop-shadow(-6px 0 4px rgba(165,243,252,.7)) drop-shadow(-12px 0 6px rgba(165,243,252,.35)); }
.arena .un[data-aura="provocacao"] .un-fig img { animation: au-pro 1s ease-in-out infinite; }
@keyframes au-pro { 0%,100% { filter: ${SOMBRA} drop-shadow(0 0 3px #f97316); } 50% { filter: ${SOMBRA} drop-shadow(0 0 10px #fb923c); } }
.arena .un[data-aura="regeneracao"] .un-fig img { animation: au-reg 1.8s ease-in-out infinite; }
/* Provisórios do elétrico: paralisia (choques) e confusão (giro) */
.arena .un[data-aura="paralisia"] .un-fig :is(img, video) { animation: au-par .6s linear infinite; }
@keyframes au-par { 0%,38%,64%,100% { filter: ${SOMBRA} drop-shadow(0 0 4px #facc15) brightness(1); } 42% { filter: ${SOMBRA} drop-shadow(0 0 10px #fef08a) drop-shadow(0 0 20px #60a5fa) brightness(1.7) saturate(.4); } 50% { filter: ${SOMBRA} drop-shadow(0 0 6px #fde047) brightness(1.05); } 56% { filter: ${SOMBRA} drop-shadow(0 0 12px #93c5fd) brightness(1.45) saturate(.6); } }
.arena .un[data-aura="paralisia"] .un-fig::after, .arena .un[data-aura="confusao"] .un-fig::after { position: absolute; left: 50%; bottom: calc(var(--largura-sprite, 140px) * .62); translate: -50% 0; font-size: calc(var(--largura-sprite, 140px) * .2); line-height: 1; pointer-events: none; z-index: 5; }
.arena .un[data-aura="paralisia"] .un-fig::after { content: '⚡'; filter: drop-shadow(0 0 6px #fde047) drop-shadow(0 0 2px #1e3a8a); animation: au-par-r .3s steps(2) infinite alternate; }
@keyframes au-par-r { from { transform: rotate(-14deg) scale(.95); opacity: 1; } to { transform: rotate(12deg) scale(1.15); opacity: .7; } }
.arena .un[data-aura="confusao"] .un-fig :is(img, video) { animation: au-conf 1.3s ease-in-out infinite; }
@keyframes au-conf { 0%,100% { filter: ${SOMBRA} drop-shadow(0 0 5px #c084fc) hue-rotate(0deg); } 50% { filter: ${SOMBRA} drop-shadow(0 0 12px #a855f7) hue-rotate(30deg) brightness(1.1); } }
.arena .un[data-aura="confusao"] .un-fig::after { content: '💫'; filter: drop-shadow(0 0 5px #c084fc); animation: au-conf-r 1s linear infinite; }
@keyframes au-conf-r { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
@keyframes au-reg { 0%,100% { filter: ${SOMBRA} drop-shadow(0 0 2px #4ade80); } 50% { filter: ${SOMBRA} drop-shadow(0 0 8px #86efac); } }`;
const olhaDe = (esp) => (OLHA.direita.includes(esp) ? 'direita' : OLHA.esquerda.includes(esp) ? 'esquerda' : 'frente');
const CSS = `
.arena { position: absolute; inset: 0; overflow: hidden; background: #1a0f22; color: #fff3e7; font: 12px system-ui, sans-serif; user-select: none; -webkit-user-select: none; --altura-botao: clamp(44px, 12vh, 62px); --espaco-rodape: calc(var(--altura-botao) + 16px + env(safe-area-inset-bottom, 0px)); }
.arena .tb-campo { position: absolute; inset: 0; background: center bottom / cover no-repeat #24162b; will-change: transform; }
.arena[data-missao-secundaria] .tb-cenario-secundaria { position:absolute; inset:0; width:100%; height:100%; object-fit:cover; object-position:center; pointer-events:none; }
.arena[data-missao-secundaria] .tb-campo { background-color:transparent; }
.arena[data-missao-secundaria] .tb-topo { padding-top:max(8px,env(safe-area-inset-top,0px)); }
.arena .tb-onda { position: absolute; left: 50%; top: 32%; translate: -50% 0; z-index: 60; pointer-events: none; padding: 8px 26px; border-radius: 10px; background: linear-gradient(90deg, transparent, rgba(14,10,26,.85) 20%, rgba(14,10,26,.85) 80%, transparent); animation: tb-onda var(--tb-onda-ms, 1.3s) ease-out both; }
.arena .tb-onda b { font: 800 clamp(20px, 5vh, 34px) Georgia, serif; color: #fde68a; text-shadow: 0 2px 6px #000, 0 0 14px #f59e0b88; letter-spacing: .04em; }
@media (prefers-reduced-motion: reduce) { .arena .tb-onda { animation: none; } }
@keyframes tb-onda { 0% { opacity: 0; scale: .7; } 25% { opacity: 1; scale: 1.05; } 80% { opacity: 1; scale: 1; } 100% { opacity: 0; } }
@media (orientation:landscape) and (min-height:300px) {
  #tela-batalha[data-previa-hud-mini-302].arena .tb-campo > .un[data-formacao-solo] {
    top:min(var(--mini-y),calc(100% - clamp(104px,17dvh,150px) - env(safe-area-inset-bottom,0px)));
  }
}
/* Só o cenário desliza no eixo X; as vagas e poses ficam estáveis. */
.arena .tb-fundo-ondas { position:absolute; inset:0 -4%; pointer-events:none; background-position:center; background-size:cover; background-repeat:no-repeat; }
/* figura ampliada: o HUD fica no lugar (sempre visível) e por cima do corpo */
.arena .un .un-hud { z-index: 6; translate: 0 calc((1 - var(--zoom-sprite, 1)) * var(--largura-sprite) / var(--proporcao-sprite, 1)); }
.arena .un { position: absolute; top: min(var(--posicao-y), calc(100% - var(--espaco-rodape) - 3px)); z-index: 49; width: var(--largura-un); display: flex; flex-direction: column; align-items: center; translate: -50% -100%; background: none; border: 0; padding: 0; color: inherit; cursor: default; transition: opacity var(--tempo-saida-un, .5s); --largura-vaga: clamp(80px, 14vw, 170px); --altura-base-sprite: clamp(55px, 22vh, 156px); --largura-un: calc(var(--largura-vaga) * var(--escala-evolucao, 1)); --altura-sprite: calc(var(--altura-base-sprite) * var(--escala-altura-sprite, 1) * var(--escala-evolucao, 1)); --comp-largura: clamp(1, calc(var(--proporcao-sprite, 1) / 1.15), 1.9); --largura-sprite: min(calc(var(--largura-un) * var(--comp-largura) * var(--escala-limite-corpo, 1)), calc(var(--altura-sprite) * var(--proporcao-sprite, 1))); }
.arena .un.frente { z-index: 79; --altura-base-sprite: clamp(58px, 24vh, 170px); }
.arena .un-fig { position: relative; display: flex; justify-content: center; align-items: flex-end; width: 100%; order: 2; } .arena .un-fig picture { display: flex; justify-content: center; align-items: flex-end; width: 100%; } .arena .un-fig img { width: var(--largura-sprite); height: calc(var(--largura-sprite) / var(--proporcao-sprite, 1)); object-fit: contain; visibility: hidden; filter: var(--cw-brilho,) drop-shadow(0 4px 3px rgba(0,0,0,.55)); }
.arena .un[data-idle-sementil="1"] .un-fig { filter: brightness(1.24); }
/* Loop em vídeo recortado pela caixa do alfa: mesmo encaixe da arte parada (altura de referência, limite da vaga, pés embaixo). */
.arena .un-fig > video.anim-loop.com-caixa { --largura-video: min(calc(var(--largura-un) * clamp(1, calc(var(--proporcao-video, 1) / 1.15), 1.9) * var(--escala-limite-corpo, 1)), calc(var(--altura-sprite) * var(--proporcao-video, 1))); width: var(--largura-video) !important; height: calc(var(--largura-video) / var(--proporcao-video, 1)) !important; max-width: none !important; object-fit: contain !important; object-position: center bottom !important; filter: var(--cw-brilho,) drop-shadow(0 4px 3px rgba(0,0,0,.55)); }
.arena .un[data-brilhante] .un-fig > video.anim-loop:not(.com-caixa) { filter: var(--cw-brilho); }
.arena .un[data-brilhante] .un-fig > video.anim-loop[data-paleta-shiny-propria] { filter: drop-shadow(0 4px 3px rgba(0,0,0,.55)); }
@media (orientation: portrait) { .arena .un[data-pose-retrato="1"] .un-fig img { transform: scale(var(--zoom-sprite, 1)) !important; transform-origin: 50% 100% !important; } }
.arena .un-fig[data-anim-ativo="1"] img { visibility: hidden !important; opacity: 0 !important; }
/* Um canplay tardio do idle não pode revelar outro corpo sob o clipe. */
.arena .un-fig[data-clipe-no-lugar] > video.anim-loop,
.arena .un-fig[data-clipe-no-lugar] > video[data-bolha-veu-da-rainha],
.arena .un-fig[data-clipe-no-lugar] img { visibility: hidden !important; }
.arena .un-sombra { position: absolute; left: 50%; bottom: -3%; width: calc(var(--largura-sprite) * .76); height: 9%; transform: translateX(-50%); border-radius: 50%; background: radial-gradient(closest-side, rgba(0,0,0,.55), transparent); }
/* Um anel breve no conjurador, sem modificar o vídeo, a sombra original ou a área clicável. */
.arena .un.cw-caster-pulse .un-sombra::after {
  content: ""; position: absolute; inset: -77% -26%; border-radius: 50%;
  border: 2px solid #a8f3ff; box-shadow: 0 0 0 1px #081825, inset 0 0 6px #a8f3ff, 0 0 13px #80e6ff;
  pointer-events: none; animation: cw-caster-ring var(--cw-caster-ms, 480ms) ease-out both;
}
@keyframes cw-caster-ring {
  0% { opacity: .35; transform:scale(.75); }
  24% { opacity: 1; transform:scale(.98); }
  68% { opacity: .8; }
  100% { opacity: 0; transform:scale(1.22); }
}
@media (prefers-reduced-motion: reduce) {
  .arena .un.cw-caster-pulse .un-sombra::after { animation: none; opacity: .9; }
}
.arena .un.vez .un-sombra { background: radial-gradient(closest-side, rgba(255,214,140,.0) 60%, #ffd58c 64%, transparent 70%); border: 2px solid #ffd58c; box-shadow: 0 0 10px #ffd58c88; }
.arena .un.alvo .un-sombra { border: 2px solid #fb7185; background: radial-gradient(closest-side, transparent 60%, #fb7185 64%, transparent 70%); }
.arena .un.morto { opacity: 0; pointer-events: none; } .arena .un.entrando { animation: tb-entra var(--tempo-entrada-un, .7s) ease-out; }
.arena .un.entrando[data-entrada-onda] { --deslocamento-entrada: 0px; }
@keyframes tb-entra { from { opacity: 0; transform: translateX(var(--deslocamento-entrada, 70px)); } to { opacity: 1; transform: translateX(0); } }
.arena .un-hud { position: relative; order: 1; display: flex; flex-direction: column; align-items: center; gap: 1px; width: 68%; min-width: 74px; margin-bottom: 2px; pointer-events: none; z-index: 3; }
.arena .un-nome { display: block; max-width: 100%; box-sizing: border-box; padding: 1px 5px; border: 1px solid #67a4d3; border-radius: 5px; background: #10192bf5; color: #eff9ff; font: 800 clamp(9px, 1.95dvh, 13px)/1.25 system-ui, sans-serif; text-align: center; overflow-wrap: anywhere; text-shadow: 0 1px 2px #000; }
.arena[data-arena-de-teste] .un[data-especie="Nebulimperatriz"] .un-nome { inline-size: max-content; max-inline-size: none; white-space: nowrap; overflow-wrap: normal; }
.arena[data-arena-de-teste] .un[data-especie="Nebulimperatriz"] .un-fig { scale: var(--escala-nebula-teste, 1); transform-origin: 50% 100%; pointer-events: none; }
.arena[data-arena-de-teste] .un[data-especie="Nebulimperatriz"] .un-hud { translate: 0 calc((1 - var(--escala-nebula-teste, 1) * var(--zoom-sprite, 1)) * var(--largura-sprite) / var(--proporcao-sprite, 1)); }
/* Em formação solo, mantenha nome e barras ao lado das asas. Na Mini
   o espaço de cima também precisa acomodar os ícones de efeitos ativos. */
@media (orientation: landscape) and (min-height: 300px) {
  .arena:is([data-arena-de-teste], [data-previa-hud-mini-302]) .un[data-especie="Nebulimperatriz"][data-formacao-solo] .un-hud {
    translate: clamp(-22vw, -43dvh, -16vw) var(--recuo-hud-nebula, 0px);
  }
  .arena:is([data-arena-de-teste], [data-previa-hud-mini-302]) .un.i[data-especie="Nebulimperatriz"][data-formacao-solo] .un-hud {
    translate: clamp(16vw, 43dvh, 22vw) var(--recuo-hud-nebula, 0px);
  }
  .arena[data-previa-hud-mini-302]:not([data-arena-de-teste]) .un[data-especie="Nebulimperatriz"][data-formacao-solo] {
    --recuo-hud-nebula: clamp(36px, 10dvh, 60px);
  }
}
/* A cauda dos dois idles ultrapassa as patas. Centralize somente o anel
   sob as patas, na escala da figura, sem deslocar o alvo ou os clipes. */
@media (orientation: landscape) and (min-height: 300px) {
  #tela-batalha[data-previa-hud-mini-302] .un[data-especie="Nebulimperatriz"] {
    --altura-nebula: calc(var(--altura-sprite) * var(--escala-nebula-teste, 1.45));
    --patas-x: .22; --patas-y: .13; --sentido-anel: 1;
  }
  #tela-batalha[data-previa-hud-mini-302] .un.i[data-especie="Nebulimperatriz"] { --sentido-anel: -1; }
  #tela-batalha[data-previa-hud-mini-302] .un[data-especie="Nebulimperatriz"][data-brilhante] {
    --patas-x: .13; --patas-y: .24;
  }
  #tela-batalha[data-previa-hud-mini-302] .un[data-especie="Nebulimperatriz"]:has(.un-fig[data-anim-ativo="1"]) .un-sombra {
    translate: calc(var(--sentido-anel) * var(--patas-x) * var(--altura-nebula)) calc(-1 * var(--patas-y) * var(--altura-nebula));
  }
}
/* Nebulimperatriz (normal e Brilhante): 20% maior na batalha, sem mexer na prévia da Arena de Teste. */
/* Tamanho único e estável: sem compensação por proporção (ela já tem regra própria). */
.arena .un[data-especie="Nebulimperatriz"] { --comp-largura: 1; }
.arena:not([data-arena-de-teste]) .un[data-especie="Nebulimperatriz"] { --largura-un: calc(var(--largura-vaga) * var(--escala-evolucao, 1) * 1.85); --altura-sprite: calc(var(--altura-base-sprite) * var(--escala-altura-sprite, 1) * var(--escala-evolucao, 1) * 1.85); }
@media (orientation: landscape) and (min-height: 300px) {
  #tela-batalha[data-previa-hud-mini-302]:not([data-arena-de-teste]) .tb-campo > .un[data-especie="Nebulimperatriz"] { --largura-un: min(32vw, clamp(110px, 26vw, 420px)); --altura-sprite: min(max(calc(15dvh * 1.45), calc(var(--mini-h, 15dvh) * 1.45)), var(--mini-teto, 100dvh)); }
  /* O teto da fileira (Mini 4×4) cortava o 1,45× acima e ela ficava do
     tamanho de uma F3 comum. Escala visual na figura, ancorada nos pés
     como na Arena de Teste: corpo 45% maior sem mover vaga, HUD nem alvo. */
  #tela-batalha[data-previa-hud-mini-302]:not([data-arena-de-teste]) .tb-campo > .un[data-especie="Nebulimperatriz"] .un-fig { scale: 1.45; transform-origin: 50% 100%; }
}
.arena .un.i .un-nome { border-color: #fb91a8; background: #2b1225f5; color: #fff4f7; }
.arena .un-boss-capitulo { display: block; padding: 1px 7px; border: 1px solid #f8c476; border-radius: 5px; background: #35101aed; color: #ffe2ac; font: 900 clamp(9px, 2.6dvh, 12px)/1.15 system-ui, sans-serif; letter-spacing: .08em; text-align: center; white-space: nowrap; }
.arena .un-lin { display: flex; align-items: center; gap: 3px; width: 100%; } .arena .un-nv { flex: 0 0 auto; min-width: 22px; padding: 1px 3px; text-align: center; font-weight: 800; font-size: 11px; background: rgba(20,12,30,.85); border: 1px solid #c8b08a; border-radius: 4px; }
.arena .un-shiny { flex: 0 0 auto; color: #ffe17c; font: 800 12px/1 system-ui, sans-serif; text-shadow: 0 0 3px #231328, 0 1px 2px #231328; }
.arena .un-hp { flex: 1; height: 7px; background: rgba(10,5,16,.85); border: 1px solid rgba(255,255,255,.35); border-radius: 4px; overflow: hidden; } .arena .un-hp i { display: block; height: 100%; background: linear-gradient(#6ee7b7, #10b981); transition: width .35s; } .arena .un.i .un-hp i { background: linear-gradient(#fda4af, #e11d48); }
.arena .un-pv { flex:1; min-width:0; position:relative; display:block; }
.arena .un-pv > .un-hp { display:block; }
.arena .un-escudo { position:absolute; left:0; right:0; top:calc(100% + 1px); height:3px; overflow:hidden; border-radius:3px; background:#071e37; }
.arena .un-escudo[hidden] { display:none; }
.arena .un-escudo > i { display:block; height:100%; width:0; background:linear-gradient(#96e6ff,#38a9f1); transition:width .35s; }
@media(prefers-reduced-motion:reduce) { .arena .un-escudo > i { transition:none; } }
.arena .un-elemento { padding: 0 6px; border: 1px solid var(--cor-elemento); border-radius: 8px; background: #160e20ef; color: var(--cor-elemento); font-size: clamp(9px, 2.7vh, 12px); font-weight: 750; line-height: 1.15; white-space: nowrap; }
.arena .un-efs { display: flex; gap: 1px; font-size: 11px; min-height: 13px; filter: drop-shadow(0 1px 1px #000); } .arena .un-efs span { background: rgba(10,5,16,.7); border-radius: 4px; padding: 0 2px; line-height: 13px; }
.arena .un-efs:empty { display: none; }
.arena .tb-topo { position: absolute; left: 0; right: 0; top: 0; display: flex; align-items: flex-start; gap: 8px; padding: 6px 10px; pointer-events: none; z-index: 40; background: linear-gradient(180deg, rgba(16,9,24,.82), transparent); }
.arena .tb-topo > * { pointer-events: auto; } .arena .tb-tit { flex: 1; min-width: 0; text-shadow: 0 2px 6px #000; } .arena .tb-tit b { display: block; font: 700 clamp(15px, 3.4vh, 22px) Georgia, serif; color: #fde68a; } .arena .tb-tit small { color: #d6dbe4; }
.arena .tb-ordem { display: flex; gap: 4px; justify-content: center; position: absolute; left: 50%; top: 6px; transform: translateX(-50%); } .arena .tb-ordem span { width: clamp(26px, 6.5vh, 40px); height: clamp(26px, 6.5vh, 40px); border-radius: 6px; transform: rotate(45deg) scale(.8); background: rgba(20,12,30,.88) center / 130% no-repeat; border: 2px solid #60a5fa; overflow: hidden; box-shadow: 0 2px 6px rgba(0,0,0,.6); } .arena .tb-ordem span.i { border-color: #fb7185; } .arena .tb-ordem span.cur { border-color: #ffd58c; box-shadow: 0 0 10px #ffd58c; transform: rotate(45deg) scale(1); }
.arena .tb-ordem span img { width: 100%; height: 100%; object-fit: contain; transform: rotate(-45deg) scale(1.3); }
.arena .tb-btns { display: flex; gap: 6px; flex-wrap: wrap; justify-content: flex-end; }
.arena .tb-btns button { min-height: 32px; padding: 3px 12px; font-size: 12px; font-weight: 700; border: 1px solid rgba(243,194,122,.48); border-radius: 7px; background: linear-gradient(180deg, rgba(33,19,46,.94), rgba(20,11,30,.96)), url('../../../assets/confusion/interface/kit-v2/botao-secundario-normal.png') center / 100% 100% no-repeat; background-color: #1e132c; color: #fff3e7; cursor: pointer; text-shadow: 0 1px 2px #000; }
.arena .tb-btns button.on { background: linear-gradient(180deg, rgba(124,58,15,.94), rgba(78,34,7,.96)), url('../../../assets/confusion/interface/kit-v2/botao-principal-normal.png') center / 100% 100% no-repeat; background-color: #6b310a; border-color: #fde047; color: #fff7ed; box-shadow: 0 0 8px rgba(253,224,71,.35); }
.arena .tb-fila { position: absolute; left: 50%; transform: translateX(-50%); top: clamp(46px, 13vh, 64px); display: none; align-items: center; gap: 4px; padding: 3px 8px; background: rgba(20,12,30,.86); border: 1px solid rgba(243,194,122,.45); border-radius: 8px; z-index: 40; } .arena .tb-fila img { width: clamp(24px, 7vh, 38px); height: clamp(24px, 7vh, 38px); object-fit: contain; }
.arena .tb-base { position: absolute; left: 0; right: 0; bottom: 0; display: flex; align-items: center; gap: 10px; padding: 6px 10px calc(6px + env(safe-area-inset-bottom, 0px)); min-height: var(--espaco-rodape); box-sizing: border-box; background: linear-gradient(transparent, rgba(14,8,22,.94) 38%), url('../../../assets/confusion/interface/kit-v2/cabecalho.png') center bottom / 100% 100% no-repeat; z-index: 40; }
.arena .tb-ativo { display: flex; align-items: center; gap: 8px; min-width: 0; flex: 0 1 28%; text-shadow: 0 1px 4px #000; }
.arena .tb-ativo img { flex: none; width: clamp(34px, 11vh, 56px); height: clamp(34px, 11vh, 56px); object-fit: contain; border: 1px solid #c9985366; border-radius: 9px; background: #20142b; }
.arena .tb-ativo-info { flex: 1 1 auto; min-width: 0; max-width: 210px; }
.arena .tb-ativo b { display: block; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font: 700 clamp(14px, 3.4vh, 20px) Georgia, serif; color: #fde68a; }
.arena .tb-ativo small { display: block; color: #d6dbe4; white-space: nowrap; }
.arena .tb-ativo-hp { display: block; height: 5px; margin: 3px 0 2px; background: #31223a; border-radius: 8px; overflow: hidden; }
.arena .tb-ativo-hp i { display: block; height: 100%; background: linear-gradient(90deg, #2ca46b, #a3ef9e); }
.arena .tb-ativo.i .tb-ativo-hp i { background: linear-gradient(90deg, #bd496d, #fb9aac); }
.arena .tb-hab { display: flex; gap: 6px; flex: 1; justify-content: flex-end; } .arena .tb-hab button { position: relative; flex: 0 1 clamp(78px, 17vw, 150px); min-height: var(--altura-botao); display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 1px; padding: 3px 6px; border: 1px solid rgba(243,194,122,.35); border-radius: 9px; background: linear-gradient(180deg, rgba(46,28,66,.94), rgba(26,15,40,.96)), url('../../../assets/confusion/interface/kit-v2/botao-secundario-normal.png') center / 100% 100% no-repeat; background-color: #211433; color: #fff3e7; font-size: clamp(10px, 2.6vh, 13px); font-weight: 700; line-height: 1.15; cursor: pointer; text-shadow: 0 1px 3px rgba(0,0,0,.85); }
.arena .tb-hab button:hover:not(:disabled) { background-color: #2d1b44; border-color: #fde68a; }
.arena .tb-hab button:focus-visible { outline: 2px solid #fff0a6; outline-offset: 2px; }
.arena .tb-hab-slot-legado { position:relative; display:flex; flex:0 1 clamp(78px, 17vw, 150px); min-width:0; }
.arena .tb-hab-slot-legado > [data-hab] { flex:1 1 0; min-width:0; }
.arena .tb-hab .tb-hab-info { position:absolute; inset:0 auto auto 0; z-index:2; display:flex; align-items:flex-start; justify-content:flex-start; width:25px; height:25px; min-height:25px; padding:2px; border:0; background:none; color:#fff0c8; box-shadow:none; touch-action:manipulation; }
.arena .tb-hab [data-hab-info].tb-hab-consulta { cursor: pointer; touch-action: manipulation; }
.arena .tb-hab [data-hab-info].tb-hab-consulta * { pointer-events: none; }
.arena .tb-hab .tb-hab-info:hover { background:none; }
.arena .tb-hab .tb-hab-info > span { display:grid; place-items:center; box-sizing:border-box; width:18px; height:18px; flex:none; border:1px solid #f5d48f; border-radius:50%; background:#211631; font:800 11px/1 system-ui,sans-serif; }
.arena .tb-ficha-hab { box-sizing:border-box; width:min(360px,calc(100vw - 24px)); max-height:calc(100dvh - 24px); overflow:auto; padding:14px; color:#fff0e3; background:#20182e; border:1px solid #e7c584; border-radius:12px; font:14px/1.4 system-ui,sans-serif; }
.arena .tb-ficha-hab::backdrop { background:#0805129c; }
.arena .tb-ficha-hab h2 { margin:0; color:#ffe4a8; font-size:19px; }
.arena .tb-ficha-hab p { margin:7px 0; }
.arena .tb-ficha-hab dl { margin:8px 0; }
.arena .tb-ficha-hab dl div { display:flex; justify-content:space-between; gap:8px; border-bottom:1px solid #d6bb8755; padding:4px 0; }
.arena .tb-ficha-hab dd { margin:0; text-align:right; }
.arena .tb-ficha-hab button { min-height:34px; padding:3px 11px; color:#fff3dc; background:#372447; border:1px solid #e7c584; border-radius:6px; }
.arena .tb-hab .tb-acao-arte { display: block; width: 100%; height: 100%; }
.arena .tb-hab button i { font-style: normal; font-size: clamp(14px, 4vh, 20px); } .arena .tb-hab button small { color: #d6dbe4; font-size: 9.5px; }
.arena .tb-hab button.dest { background: linear-gradient(180deg, rgba(130,60,12,.94), rgba(84,36,8,.96)), url('../../../assets/confusion/interface/kit-v2/botao-principal-normal.png') center / 100% 100% no-repeat; background-color: #6b310a; border-color: #fde047; color: #fff7ed; }
.arena .tb-hab button.dest:hover:not(:disabled) { background-color: #7c3a0f; }
.arena .tb-hab button:is(:disabled,.tb-hab-consulta) { background: linear-gradient(180deg, rgba(28,22,38,.96), rgba(18,14,26,.98)); background-color: #181322; border-color: rgba(214,219,228,.25); color: #d6dbe4; opacity: 1; filter: none; cursor: not-allowed; }
.arena .tb-hab button .rc { position: absolute; top: 2px; right: 4px; padding: 1px 5px; border-radius: 999px; background: #4c0519; border: 1px solid #fda4af; font-size: 10px; font-weight: 800; color: #ffe4e6; text-shadow: none; }
.arena .tb-aguarde { color: #d6dbe4; font-size: 12px; margin-left: auto; text-shadow: 0 1px 3px #000; }
.arena .tb-fim { position: absolute; inset: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 10px; background: rgba(13,7,19,.82); font-size: 20px; z-index: 60; text-align: center; padding: 20px; }
.arena .tb-domador { position: absolute; left: 10px; top: clamp(50px, 14vh, 72px); z-index: 42; display: flex; align-items: center; gap: 7px; padding: 4px 8px 4px 5px; border-radius: 10px; background: rgba(14, 10, 26, .9); border: 8px solid transparent; border-image: url('../../../assets/confusion/interface/kit-v2/painel-9slice.png') 28 fill stretch; box-shadow: 0 3px 12px rgba(0,0,0,.55); max-width: min(230px, 42vw); pointer-events: none; }
.arena .tb-domador[hidden] { display: none; }
.arena .tb-domador img { width: clamp(28px, 8vh, 42px); height: clamp(28px, 8vh, 42px); border-radius: 8px; object-fit: cover; border: 1.5px solid #ffd58c; flex: 0 0 auto; }
.arena .tb-domador-info { min-width: 0; flex: 1; }
.arena .tb-domador-tit { font-size: clamp(10px, 2.5vh, 12px); font-weight: 800; color: #fff3e7; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.arena .tb-domador-nv { color: #bce4ff; font-size: clamp(9px, 2.3vh, 11px); font-weight: 700; white-space: nowrap; }
.arena .tb-domador-bar { height: 6px; margin-top: 3px; border-radius: 999px; background: rgba(255,255,255,.16); overflow: hidden; }
.arena .tb-domador-bar i { display: block; height: 100%; background: linear-gradient(90deg, #38bdf8, #facc15); transition: width .28s ease; }
.arena .tb-domador-hab { margin-top: 3px; font-size: clamp(9.5px, 2.2vh, 11px); font-weight: 700; color: #fde047; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.arena .un { left: var(--posicao-x); }
.arena .tb-ordem { position: static; transform: none; margin-inline: auto; flex: none; }
.arena .tb-tit { flex: 1 1 30%; }
.arena .tb-btns { flex: 1 1 30%; }
.arena .tb-tut-dom { position: absolute; left: 50%; bottom: calc(var(--espaco-rodape, 76px) + 10px); transform: translateX(-50%); z-index: 55; width: min(460px, 92vw); }
@media (orientation: landscape) and (max-height: 500px) {
  .arena .un { --largura-vaga: clamp(65px, 13vw, 126px); }
  .arena .tb-topo { column-gap: 10px; }
  .arena .tb-ordem { gap: 4px; }
  .arena .tb-base { gap: 6px; }
  .arena .tb-ativo { flex-basis: 22%; }
  .arena .tb-tut-dom { bottom: var(--espaco-rodape); width: min(760px, 94vw); }
  .arena .tb-tut-dom .cw-tut-balao { padding: 3px 7px; margin: 0; font-size: 9px; line-height: 1.1; gap: 6px; }
  .arena .tb-tut-dom .cw-tut-balao-tit { font-size: 10px; margin-bottom: 0; }
  .arena .tb-tut-dom .cw-tut-balao-btn { padding: 3px 7px; font-size: 9px; }
}
@media (orientation: portrait) and (max-width: 600px) {
  .arena { --altura-botao: 44px; --espaco-rodape: calc(100px + env(safe-area-inset-bottom, 0px)); --espaco-dica: 0px; }
  .arena:has(.tb-tut-dom) { --espaco-dica: 76px; }
  .arena .tb-topo { display: grid; grid-template-columns: minmax(0, 1fr) auto; align-items: center; gap: 6px; padding: 6px 8px; }
  .arena .tb-tit b { font-size: 16px; }
  .arena .tb-btns { grid-column: 2; grid-row: 1; flex-wrap: nowrap; gap: 3px; }
  .arena .tb-btns button { min-height: 38px; padding-inline: 7px; font-size: 11px; }
  .arena .tb-ordem { grid-column: 1 / -1; grid-row: 2; gap: 8px; padding: 4px; }
  .arena .tb-ordem span { width: 26px; height: 26px; }
  .arena .tb-domador { top: 95px; left: 8px; min-width: 0; padding: 3px; border-width: 5px; }
  .arena .tb-domador img { width: 25px; height: 25px; }
  .arena .tb-fila { transform: none; left: auto; right: 8px; top: 95px; max-width: 46vw; }
  .arena .tb-fila img { width: 24px; height: 24px; }
  .arena .un { left: var(--posicao-x-retrato); top: min(var(--posicao-y-retrato), calc(100% - var(--espaco-rodape) - var(--espaco-dica) - 6px)); --largura-vaga: clamp(46px, 19vw, 100px); --altura-base-sprite: clamp(40px, 12vh, 96px); }
  .arena .un-hud { min-width: min(62px, 100%); }
  .arena .tb-base { flex-wrap: wrap; gap: 4px; padding-inline: 6px; }
  .arena .tb-ativo { flex: 0 1 auto; }
  .arena .tb-ativo img { width: 32px; height: 32px; }
  .arena .tb-hab { flex: 1 1 100%; gap: 3px; }
  .arena .tb-hab button { flex: 1 1 0; min-width: 0; padding-inline: 2px; font-size: 9px; overflow-wrap: anywhere; }
  .arena .tb-hab-slot-legado { flex:1 1 0; }
  .arena .tb-hab button i { font-size: 14px; }
  .arena .tb-hab button small { font-size: 8px; }
  .arena .tb-tut-dom .cw-tut-balao { padding: 4px 7px; font-size: 10px; }
}`;
let cssOk = false;
// Use apenas o evento confirmado do motor, não a carta clicada nem o alvo.
const pulsosConjurador = new WeakMap();
function marcarConjurador(evento, resolverNo, rapido = false) {
  // O motor marca habilidade de dano como 'habilidade' e cura/apoio pelo
  // tipo da carta ('cura'/'apoio'/'reviver'); 'atacar' é só o golpe básico,
  // sem hab. Exigir 'atacar' aqui matava o anel em toda conjuração real —
  // ex.: H1/H2/H3 da Nebulimperatriz. Domador tem hab/idx, mas não é unidade.
  if (!evento?.hab || evento.tipo === 'domador' ||
      !Number.isInteger(evento.idx) || evento.idx < 0) return;
  const el = resolverNo(evento.ator);
  if (!el?.isConnected) return;
  const anterior = pulsosConjurador.get(el);
  if (anterior != null) {
    clearTimeout(anterior);
    el.classList.remove('cw-caster-pulse');
    el.getBoundingClientRect(); // reinicia só quando a mesma unidade conjura duas vezes seguidas
  }
  const ms = rapido ? 380 : 480;
  el.style.setProperty('--cw-caster-ms', ms + 'ms');
  el.classList.add('cw-caster-pulse');
  const timer = setTimeout(() => {
    if (pulsosConjurador.get(el) !== timer) return;
    el.classList.remove('cw-caster-pulse');
    el.style.removeProperty('--cw-caster-ms');
    pulsosConjurador.delete(el);
  }, ms);
  pulsosConjurador.set(el, timer);
}
const injetar = () => { if (cssOk) return; cssOk = true; const s = document.createElement('style'); s.textContent = CSS + CSS_AURA + CSS_ALERTA_BRILHANTE; document.head.append(s); };
export const ARTE_ANIMACOES_V2 = {
  // Artes de formas confirmadas que ainda não constam no catálogo geral.
  Calquelon: 'assets/confusion/interface/estrategia/reinos/02/oniricos/calquelon/02.png',
  Zunifaisca: 'assets/confusion/interface/estrategia/reinos/02/oniricos/zunifaisca/02.png',
};
const arteRaiz = (esp, arte) => arte?.[esp] || ARTE_DA_ESPECIE[esp] || ARTE_ANIMACOES_V2[esp] || ARTE_CHEFE_REINO[esp] || ARTE_PENDENTE_ONIRICO;
// Linhagens dos Reinos mantêm o mesmo nome nas três formas; a arte padrão da
// espécie é a forma 2. Na batalha o aliado usa a arte da própria forma, como no Refúgio.
const FORMAS_LINHAGEM_REINO = new Map(Object.values(REINOS).flatMap((r) => r.linhagens || []).filter((l) => l.formas?.length === 3).map((l) => [l.nome, l.formas]));
export function arteDaFormaAliado(especie, forma) {
  if (LINHAS.some((l) => l.inicial === especie || l.atual === especie || l.evolucao === especie)) return null;
  const formas = FORMAS_LINHAGEM_REINO.get(especie);
  const f = Math.floor(Number(forma));
  return formas && f >= 1 && f <= 3 ? formas[f - 1] : null;
}
const caminho = (esp, arte) => `../../../${arteRaiz(esp, arte)}`;
// Retrato parado (ordem de turnos, reforços e ficha do ativo): o inicial F1
// mostra a arte da variante (normal, grátis ou shiny própria), como o sprite
// no campo e a tela de resultado; sem isso ele voltava à arte normal do
// catálogo. A forma do encontro segue valendo para os demais.
export const caminhoRetratoUnidade = (u, arte) => {
  const visual = arteVisualInicial(u);
  return visual ? `../../../${visual}` : (u.arte ? `../../../${u.arte}` : caminho(u.especie, arte));
};
// Shiny com arte própria já tem a cor certa: sem filtro brilhante por cima
// no retrato (senão a cor dobra); os demais brilhantes mantêm o filtro.
export const filtroRetratoUnidade = (u) =>
  (u.brilhante && !shinyInicialComArtePropria(u) ? attrsBrilhante(u) : '');
const caminhoU = caminhoRetratoUnidade;

// PR #245 guarda os fronts nos caminhos de forma; os lados antigos foram preservados em /batalha/poses.
const POSES_BATALHA = Object.fromEntries([
  ['assets/confusion/interface/estrategia/reinos/02/oniricos/ambarasa/02.png', 'ambarasa'],
  ['assets/confusion/interface/estrategia/reinos/02/oniricos/bronzelo/02.png', 'bronzelo'],
  ['assets/confusion/interface/estrategia/reinos/02/oniricos/calquelon/02.png', 'calquelon'],
  ['assets/confusion/interface/estrategia/reinos/01/oniricos/cobrabufalo/02.png', 'cobrabufalo'],
  ['assets/confusion/interface/estrategia/reinos/02/oniricos/colmeiro/02.png', 'colmeiro'],
  ['assets/confusion/interface/estrategia/reinos/02/oniricos/falesario/02.png', 'falesario'],
  ['assets/confusion/interface/estrategia/reinos/existentes/brotavel/03-florivel.png', 'florivel'],
  ['assets/confusion/interface/estrategia/reinos/existentes/ignavor/03-ignaraz.png', 'ignaraz'],
  ['assets/monsters/ignavor/sprite-front.png', 'ignavor'],
  ['assets/confusion/interface/estrategia/reinos/02/oniricos/latonhorn/02.png', 'latonhorn'],
  ['assets/confusion/interface/estrategia/reinos/02/oniricos/lavandria/02.png', 'lavandria'],
  ['assets/confusion/interface/estrategia/reinos/02/oniricos/melifalcao/02.png', 'melifalcao'],
  ['assets/confusion/interface/estrategia/reinos/01/oniricos/tatuveludo/02.png', 'tatuveludo'],
  ['assets/confusion/interface/estrategia/reinos/02/oniricos/trovoresta/02.png', 'trovoresta'],
  ['assets/confusion/interface/estrategia/reinos/existentes/vaelith/03-vaelirion.png', 'vaelirion'],
  ['assets/confusion/interface/estrategia/reinos/02/oniricos/ventassol/02.png', 'ventassol'],
  ['assets/confusion/interface/estrategia/reinos/02/oniricos/vesprata/02.png', 'vesprata'],
  ['assets/confusion/interface/estrategia/reinos/02/oniricos/voltabelha/02.png', 'voltabelha'],
  ['assets/confusion/interface/estrategia/reinos/02/oniricos/zunifaisca/02.png', 'zunifaisca'],
].map(([retrato, slug]) => [retrato, {
  horizontal: `assets/confusion/interface/batalha/poses/${slug}/horizontal.png`,
  retrato,
}]));
POSES_BATALHA['assets/confusion/interface/estrategia/reinos/existentes/vaelith/01-gotalume.png'] = {
  horizontal: 'assets/confusion/interface/batalha/poses/gotalume/horizontal.png',
  retrato: 'assets/confusion/interface/premium-v3/oniricos/vaelith/01-gotalume-em-pe.png',
};

// ---------- forma do encontro ----------
// O encontro define a forma (op.forma: 1–3 ou 'inicial'|'atual'|'evolucao', ou op.arte pronta). Regras dos cinco iniciais:
// nenhuma forma deles entra como inimiga na Região 1 (troca por um Onírico do Vale de Outono); a terceira forma (T5) só aparece
// na Região 2 a partir do nível 41 (abaixo disso, cai para a forma atual).
const FASES = ['inicial', 'atual', 'evolucao'];
export { SUBSTITUTO_R1 }; // mesma tabela do catálogo (#59)
export function formaDoEncontro(especie, nivel = 1, op = {}, regiao = 1) {
  const lin = LINHAS.find((l) => l.inicial === especie || l.atual === especie || l.evolucao === especie);
  if (lin) {
    const formas = [lin.inicial, lin.atual, lin.evolucao];
    if (op.especieFixa === true) {
      // Calabouços selecionam uma espécie completa (ex.: Vaelirion), não
      // uma linhagem a rebaixar pela faixa de nível da Região 1.
      const forma = formas.indexOf(especie) + 1;
      return { especie, forma, arte: op.arte || arteRaiz(especie), tier: forma === 3 ? 5 : null };
    }
    if (regiao <= 1) return { especie: SUBSTITUTO_R1[lin.id], substituido: especie, forma: null, arte: null };
    let i = typeof op.forma === 'number' ? op.forma - 1 : FASES.indexOf(op.forma); if (i < 0 || i > 2) i = formas.indexOf(especie);
    if (i === 2 && nivel < 41) i = 1;
    return { especie: formas[i], forma: i + 1, arte: op.arte || null, tier: i === 2 ? 5 : null };
  }
  let arte = op.arte || null; const f = typeof op.forma === 'number' ? op.forma : FASES.indexOf(op.forma) + 1;
  if (especie === 'Tatuveludo' && !arte) {
    // Sem forma explícita, só a arte segue o mapa; não altera o combate.
    if (f < 1 || f > 3) {
      const entrada = resolverEncontroCatalogo({ especie, nivel }, { regiao });
      return { especie, forma: null, arte: entrada.arteForma };
    }
    return { especie, forma: f, arte: arteDaFormaNoCatalogo(especie, f) };
  }
  if (!arte && f >= 1 && f <= 3) {
    const hw = LINHAGENS_HW.find((l) => l.especie === especie);
    if (hw?.arte) arte = hw.arte[f - 1];
    else { const base = ARTE_DA_ESPECIE[especie]; if (base && /\/0[123]\.(png|webp)$/.test(base)) arte = base.replace(/\/0[123]\.(png|webp)$/, `/0${f}.$1`); }
  }
  return { especie, forma: f >= 1 ? f : null, arte };
}
// Capítulos 1 e 2 da Mini exibem a arte inicial onde há uma forma visual cadastrada.
// A espécie, a forma mecânica e os dados do encontro permanecem intactos.
export function visualDoEncontroMini(f, op, capitulo) {
  if (![1, 2].includes(capitulo) || op?.chefe || op?.arte || ![2, 3].includes(f.forma)) return f;
  const original = f.arte || ARTE_DA_ESPECIE[f.especie];
  if (!/\/0[23]\.(?:png|webp)$/.test(original || '')) return f;
  return { ...f, forma: 1, arte: original.replace(/\/0[23]\.(png|webp)$/, '/01.$1') };
}
// Prévia de campanha: o mesmo resolvedor de forma e o retrato da arena (sem criar unidades).
export function retratoDoEncontro(especie, nivel, op = {}, regiao = 1, campanhaMini = false) {
  const originalF = formaDoEncontro(especie, nivel, op, regiao);
  const f = campanhaMini ? visualDoEncontroMini(originalF, op, regiao) : originalF;
  const nome = op.chefe ? (op.nome || f.especie) : f.especie;
  const original = f.arte || arteRaiz(nome);
  return { ...f, nome, retrato: POSES_BATALHA[original]?.retrato || original };
}
// Entidades do mapa: a fonte é o catálogo (resolverEncontroCatalogo, #59). Aqui só passam as que entram depois sem resolução
// (ex.: Caçadas), com o mesmo resolvedor, para mapa, Idle e arena mostrarem a mesma entidade.
export function resolverEncontrosMapa(lista, regiao = 1) {
  for (let i = 0; i < lista.length; i++) {
    const e = lista[i]; if (e._resolvido || (e.arteForma && e.forma && e.fase)) continue;
    const r = resolverEncontroCatalogo(e, { regiao }); Object.assign(e, r, { _resolvido: true });
  }
  return lista;
}
// Ajusta unidades inimigas já criadas (modos que geram inimigos fora da tela, como a Estratégia)
export function ajustarInimigos(lista, regiao = 1, papeis = {}) {
  return lista.map((u) => { const f = formaDoEncontro(u.especie, u.nivel, { forma: u.forma, arte: u.arte }, regiao); if (f.especie === u.especie) { if (f.arte) u.arte = f.arte; if (f.forma) u.forma = f.forma; return u; }
    const n = criarUnidade({ id: u.id, especie: f.especie, nivel: u.nivel, lado: u.lado, papeis }); for (const k of ['vaga', 'chefe']) if (u[k] != null) n[k] = u[k]; if (f.arte) n.arte = f.arte; if (f.forma) n.forma = f.forma; return n; });
}
// Botão de velocidade (×1/×2/×3), comum a todos os modos que usam a arena
if (typeof document !== 'undefined' && !window.__velArena) { window.__velArena = true; document.addEventListener('click', (e) => { const b = e.target.closest?.('.arena [data-vel]'); if (!b) return; e.stopPropagation(); b.textContent = `×${proximaVelocidade()}`; }, true); }

// A arte efetivamente desenhada pode ter direção diferente da arte padrão da espécie.
const DIRECAO_SPRITE_ARENA = new Map([
  ['assets/confusion/interface/estrategia/reinos/03/oniricos/corujalva/01.png', 'direita'],
  ['assets/confusion/interface/estrategia/reinos/03/oniricos/corujalva/02.png', 'direita'],
  ['assets/confusion/interface/estrategia/reinos/03/oniricos/corujalva/03.png', 'direita'],
  // As artes F1 da segunda onda da Mini 1–7 olham para a direita no arquivo.
  ['assets/confusion/interface/estrategia/reinos/04/oniricos/saligarra/01.png', 'direita'],
  ['assets/confusion/interface/estrategia/reinos/12/oniricos/madrepulso/01.png', 'direita'],
  ['assets/confusion/interface/regioes/r2/chefe-ferroada.webp', 'direita'],
  ['assets/confusion/interface/regioes/r2/chefe-sentinela.webp', 'direita'],
  ['assets/confusion/interface/regioes/r2/chefe-matriarca.webp', 'direita'],
  ['assets/confusion/interface/batalha/poses/gotalume/horizontal.png', 'direita'],
  // Artes novas da Gotalume F1 (normal, fogo grátis e shiny roxo) olham para a direita.
  ['assets/confusion/interface/iniciais-novos/gotalume-normal.webp', 'direita'],
  ['assets/confusion/interface/iniciais-novos/gotalume-gratis.webp', 'direita'],
  ['assets/confusion/interface/iniciais-novos/gotalume-shiny.webp', 'direita'],
  ['assets/confusion/interface/batalha/poses/vaelirion/horizontal.png', 'esquerda'],
  ['assets/confusion/interface/estrategia/reinos/01/oniricos/xistolim/03.png', 'esquerda'],
  ['assets/confusion/interface/estrategia/reinos/02/oniricos/zunifaisca/03.png', 'esquerda'],
  // Artes reaproveitadas pelos Calabouços que olham para a direita no arquivo.
  ['assets/confusion/interface/estrategia/reinos/03/chefe.webp', 'direita'],
  ['assets/confusion/interface/estrategia/reinos/09/chefe.png', 'direita'],
  ['assets/confusion/interface/estrategia/reinos/11/chefe.png', 'direita'],
  ['assets/confusion/interface/estrategia/reinos/03/oniricos/quenavento/03.png', 'direita'],
  ['assets/confusion/interface/estrategia/reinos/07/oniricos/lapiolho/03.png', 'direita'],  // Artes sem direção registrada caíam em "frente" e não espelhavam no lado oposto.
  ['assets/monsters/lumivela/sprite-front.png', 'direita'],
  ['assets/monsters/cristalino/sprite-front.png', 'direita'],
  ['assets/monsters/serpe-do-abismo/sprite-front.png', 'direita'],
  ['assets/confusion/interface/estrategia/reinos/01/chefe.webp', 'direita'],
  ['assets/confusion/interface/estrategia/reinos/existentes/ignavor/01-brasinha.png', 'esquerda'],
  ['assets/confusion/interface/batalha/poses/ignaraz/horizontal.png', 'esquerda'],
  ['assets/confusion/interface/estrategia/reinos/existentes/ignavor/03-ignaraz.png', 'esquerda'],
  ['assets/confusion/interface/estrategia/reinos/existentes/brotavel/01-sementil.png', 'direita'],
  ['assets/confusion/interface/batalha/poses/florivel/horizontal.png', 'esquerda'],
  ['assets/confusion/interface/estrategia/reinos/03/oniricos/pedrapica/01.png', 'esquerda'],
  ['assets/confusion/interface/estrategia/reinos/03/oniricos/pedrapica/02.png', 'esquerda'],
  ['assets/confusion/interface/estrategia/reinos/03/oniricos/pedrapica/03.png', 'esquerda'],
  ['assets/confusion/interface/estrategia/reinos/03/oniricos/quenavento/01.png', 'direita'],
  ['assets/confusion/interface/estrategia/reinos/03/oniricos/quenavento/02.png', 'direita'],
  ['assets/confusion/interface/estrategia/reinos/07/oniricos/lapiolho/01.png', 'direita'],
  ['assets/confusion/interface/estrategia/reinos/07/oniricos/lapiolho/02.png', 'direita'],
  ['assets/confusion/interface/estrategia/reinos/12/oniricos/perolumo/01.png', 'direita'],
  ['assets/confusion/interface/estrategia/reinos/12/oniricos/perolumo/02.png', 'direita'],
]);

// Nas cinco linhas iniciais o nome já diz a forma (Sementil, Brotavel, Florivel…).
// Um Florível vindo de banner pode ter formaFase 1 salva; o visual segue o nome.
const FORMA_PELO_NOME = new Map(LINHAS.flatMap((l) => [[l.inicial, 1], [l.atual, 2], [l.evolucao, 3]]));
export const formaVisualPeloNome = (especie) => FORMA_PELO_NOME.get(especie) ?? null;

export function spriteNoCampo(u, artes) {
  // Inicial F1 com visual novo: arte da roupa vence a arte antiga persistida.
  // Shiny sem asset próprio usa a arte da roupa como base (filtro de cor por
  // cima); shiny com arte/idle próprios usa a arte shiny, sem filtro.
  const arteNovo = arteVisualInicial(ehBrilhante(u) && !shinyInicialComAssetProprio(u)
    ? { ...u, shiny: false, brilhante: false } : u);
  const original = arteNovo || u.arte || arteRaiz(u.especie, artes);
  const perfil = PERFIS_NO_CAMPO[original];
  const pose = POSES_BATALHA[original];
  const arquivo = pose?.horizontal ?? perfil?.arquivo ?? original;
  const direcao = DIRECAO_SPRITE_ARENA.get(arquivo) ?? perfil?.direcao ?? olhaDe(u.especie);
  const desejada = u.lado === 'a' ? 'direita' : 'esquerda';
  const sentido = direcao !== 'frente' && direcao !== desejada ? -1 : 1;
  // A altura de referência cresce por evolução, não por raridade. As
  // proporções da arte e os perfis especiais continuam distintos por espécie.
  const forma = u.formaVisual ?? formaVisualPeloNome(u.especie) ?? ([1, 2, 3].includes(Number(u.formaFase)) ? Number(u.formaFase) :
    Number(/(?:\/0([123])(?:-[^/]*)?\.(?:png|webp)$|-f([123])\/)/.exec(original)?.slice(1).find(Boolean)) || null);
  return {
    src: `../../../${arquivo}`,
    srcRetrato: pose?.retrato ? `../../../${pose.retrato}` : null,
    escalaX: sentido * (perfil?.largura ?? 1),
    escalaAltura: forma === 1 && ['Manguito', 'Mentinho'].includes(u.especie) ? 1.22 : (perfil?.altura ?? 1),
    escalaLimiteCorpo: forma === 1 && ['Manguito', 'Mentinho'].includes(u.especie) ? 1.14 : 1,
    zoom: perfil?.zoom ?? 1,
    forma,
  };
}

export function spriteVisualArena(u, artes, { reduzirMovimento = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches } = {}) {
  const sprite = spriteNoCampo(u, artes);
  // A arte é única. A forma do encontro e a do save podem divergir.
  if (u.especie === 'Nebulimperatriz') return { ...sprite, forma: 3 };
  if (u.especie !== 'Sementil' || (sprite.forma != null && Number(sprite.forma) !== 1)) return sprite;
  // Sementil F1 com visual novo: arte da variante (normal/outono/shiny) e
  // idle lateral novo pelo loop de animação, como o Brasinha. Sem movimento
  // (reduced motion) fica a arte parada da variante.
  return { ...sprite, forma: 1, srcRetrato: null,
    escalaX: u.lado === 'i' ? -1 : 1, escalaAltura: sprite.escalaAltura * 1.23 };
}

// Clipes cujo idle foi enquadrado menor que o andar: a caixa unida (idle+andar)
// encolhia o Onírico parado. No idle usa-se a caixa do próprio idle; os pés
// continuam na mesma linha (mesmo y1) e o tamanho do corpo fica igual ao do andar.
const IDLE_COM_CAIXA_PROPRIA = new Set(['florivel-f3/direita', 'voltabelha-f2/direita']);
export function caixaIdlePropria(url) {
  const m = /animacoes\/([^/]+)\/idle-([a-z]+)\.webm(?:[?#].*)?$/.exec(url || '');
  const chave = m && `${m[1]}/${m[2]}`;
  const c = chave && IDLE_COM_CAIXA_PROPRIA.has(chave) ? CAIXAS_IDLE[chave] : null;
  if (!c) return null;
  const [w, h, x0, y0, x1, y1] = c;
  const pct = (v) => `${+(v * 100).toFixed(4)}%`;
  return { inset: `inset(${pct(y0 / h)} ${pct(1 - x1 / w)} ${pct(1 - y1 / h)} ${pct(x0 / w)})`, proporcao: +((x1 - x0) / (y1 - y0)).toFixed(4) };
}
function comCaixaIdlePropria(anim, { fig, especie, lado, forma, visual, visualInicial, shiny }) {
  const padrao = lado === 'i' ? 'esquerda' : 'direita';
  return { ...anim, definirAcao(acao = 'idle', direcao = padrao, op) {
    const ok = anim.definirAcao(acao, direcao, op);
    const res = ok ? resolverAnimacaoArena(especie, acao, direcao, forma, visual, { visualInicial, shiny }) : null;
    const caixa = res && caixaIdlePropria(res.url);
    const vid = caixa && fig.querySelector('video.anim-loop.com-caixa');
    if (vid) { vid.style.setProperty('object-view-box', caixa.inset); vid.style.setProperty('--proporcao-video', caixa.proporcao); }
    return ok;
  } };
}

// O cabeçalho descreve o mesmo aliado cujas cartas aparecem no painel.
export function donoPainelHabilidades(atual, aliados, ultimoAliado, manterAliado) {
  if (!atual || atual.lado === 'a' || !manterAliado) return atual;
  return aliados.find(u => u.id === ultimoAliado?.id && u.hp > 0)
    || aliados.find(u => u.hp > 0) || null;
}

// Um clique pendente da carta anterior não pode acionar o novo aliado.
export const cartaPertenceAoAtor = (painel, ator) =>
  Boolean(ator && (!painel || painel.dataset.dono === ator.id));

// Política de interação independe da disposição visual escolhida no Lab.
export function estadoPainelHabilidades(atual, aliados, ultimoAliado, { campanhaMini = false, auto = false, bloqueioAnimacao = false } = {}) {
  const dono = donoPainelHabilidades(atual, aliados, ultimoAliado, campanhaMini);
  const controlador = dono?.lado === 'a' ? dono : null;
  return { dono, controlador, manual: Boolean(controlador && atual?.lado === 'a' && !auto && !(campanhaMini && bloqueioAnimacao)) };
}

export function sincronizarBotaoAutoArena(botao, auto) {
  const ligado = Boolean(auto);
  const estado = String(ligado);
  botao.classList.toggle('on', ligado);
  if (botao.getAttribute('aria-pressed') !== estado) botao.setAttribute('aria-pressed', estado);
}

const TIPO_FICHA_HAB = { dano:'Ataque', cura:'Cura', apoio:'Apoio' };
const ALVO_FICHA_HAB = { um:'Um inimigo', todos:'Todos os inimigos', aleatorio:'Inimigos aleatórios', si:'Si mesmo', aliado:'Um aliado', aliados:'Todos os aliados' };
const turnosFicha = n => `${n} ${n === 1 ? 'turno' : 'turnos'}`;
const numFichaHab = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 2 });
let seqFichaHab = 0;

export function detalhesHabilidadeBatalha(u, h, indice, { auto = false, turnoInimigo = false } = {}) {
  const sup = h.supremaMini ? estadoSupremaMini(u) : null;
  const rc = sup?.recarga ?? (u.cd?.[indice] || 0), falta = sup?.faltamAtaques || 0;
  const elemento = h.elemento || u.elemento;
  const linhas = [['Tipo', `${h.supremaMini ? 'Suprema · ' : ''}${TIPO_FICHA_HAB[h.tipo] || 'Habilidade'}`],
    ['Elemento', NOME_ELEMENTO[elemento] || elemento || 'Normal'],
    ['Alvo', ALVO_FICHA_HAB[h.alvo] || 'Conforme a habilidade'],
    ['Recarga base', h.cd > 0 ? turnosFicha(h.cd) : 'Sem recarga']];
  const efeitos = [
    ...(h.efeitos || []).map(e => EFEITOS[e.id]?.nome || e.id),
    ...(h.efeitosSi || []).map(e => `${EFEITOS[e.id]?.nome || e.id} em si mesmo`),
  ];
  if (h.limpa) efeitos.push('Remove efeitos negativos do alvo');
  if (h.provocaInimigos) efeitos.push('Provoca inimigos');
  if (h.reviver) linhas.push(['Ressurreição', `Se houver um aliado caído ainda não substituído, revive com ${numFichaHab.format(h.reviver * 100)}% do HP máximo em vez de curar um aliado vivo.`]);
  const cura = h.tipo === 'cura' ? h.mult : h.cura;
  if (cura > 0) linhas.push(['Cura base', `${numFichaHab.format(cura * 100)}% do HP máximo do alvo + 60% do Ataque de quem usa${u.elemento === 'luz' ? ', com bônus de 50% por ser de Luz' : ''}, antes de equipamentos. Limitada ao HP perdido.`]);
  if (h.escudo && h.escudoAtk != null) efeitos.push(`Escudo só em quem usa: ${numFichaHab.format(h.escudo * 100)}% do HP máximo + ${numFichaHab.format(h.escudoAtk * 100)}% do Ataque efetivo, por ${turnosFicha(h.escudoTurnos || 3)}`);
  else if (h.escudo) efeitos.push(`Escudo base: ${numFichaHab.format(h.escudo * 100)}% do HP máximo do alvo`);
  if (h.venenoAoAbsorver) efeitos.push(`${numFichaHab.format(h.venenoAoAbsorver.chance * 100)}% de chance de envenenar quem acertar o escudo com um golpe direto`);
  if (h.tipo === 'dano' && Number.isFinite(h.mult)) linhas.push(['Multiplicador base', `×${numFichaHab.format(h.mult)}`]);
  const estado = rc > 0 ? `Recarga: ${turnosFicha(rc)}`
    : falta > 0 ? `Suprema: ${falta === 1 ? 'falta 1 ataque' : `faltam ${falta} ataques`}`
      : u.efeitos?.silencio ? 'Silenciada' : 'Pronta';
  const contexto = [turnoInimigo ? 'turno do inimigo' : '', auto ? 'Auto ligado' : ''].filter(Boolean);
  return { linhas, efeitos, estado: [estado, ...contexto].join(' · ') };
}

// Ao voltar de uma aba oculta, a fila visual anterior pode ter sido descartada.
export function removerEnxamesOrfaos(campo, ativos = []) {
  const ids = new Set(ativos.map(c => String(c.id)));
  for (const clipe of campo.querySelectorAll('video[data-enxame]')) {
    if (ids.has(clipe.dataset.enxame)) continue;
    clipe.pause();
    clipe.remove();
  }
}

// O HUD só observa a fila: o motor é quem avança os turnos e abre uma rodada.
export function atorAtualSemEfeito(bt) {
  if (bt.fim) return null;
  for (const id of bt.fila) {
    const vivo = bt.ordem.find(x => x.id === id && x.hp > 0);
    if (vivo) return vivo;
  }
  return null;
}

// Não descarte o quadro do idle. A habilidade usa a caixa dele, e a
// ressurreição precisa mostrar a mesma figura sem recarregar o arquivo.
const idlesSuspensos = new WeakSet();
function sincronizarIdleOculto(video) {
  if (!video?.isConnected || !video.matches('video.anim-loop')) return;
  if (video.closest('.un.morto, .un-fig[data-clipe-no-lugar]')) {
    if (video.paused) return;
    idlesSuspensos.add(video);
    video.pause();
  } else if (idlesSuspensos.delete(video) && video.paused && video.getAttribute('src')) {
    video.play().catch(() => {});
  }
}

function observarIdles(campo) {
  // O canplay pode chegar depois da derrota ou de uma troca de escudo.
  campo.addEventListener('playing', e => sincronizarIdleOculto(e.target), true);
  // O VFX coloca e retira o atributo na troca de quadro, inclusive na falha.
  // Não ler layout nem verificar os oito vídeos em todo requestAnimationFrame.
  if (typeof MutationObserver !== 'function') return;
  const observador = new MutationObserver(mudancas => {
    for (const { target } of mudancas) sincronizarIdleOculto(target.querySelector('video.anim-loop'));
  });
  observador.observe(campo, { subtree: true, attributes: true, attributeFilter: ['data-clipe-no-lugar'] });
}

export function criarArena(host, { artes = {}, miniCap1 = false } = {}) {
  injetar(); host.classList.add('arena');
  host.innerHTML = '<div class="tb-campo"></div><div class="tb-topo"><div class="tb-tit"></div><div class="tb-ordem"></div><div class="tb-btns"></div></div><div class="tb-domador" hidden></div><div class="tb-fila"></div><div class="tb-base"></div><div class="tb-sobre"></div>';
  const campo = host.querySelector('.tb-campo'), q = (s) => host.querySelector(s);
  observarIdles(campo);
  const missaoSecundaria = host.hasAttribute('data-missao-secundaria');
  let cenarioSecundaria = null;
  if (missaoSecundaria) {
    cenarioSecundaria = document.createElement('img');
    cenarioSecundaria.className = 'tb-cenario-secundaria';
    cenarioSecundaria.alt = '';
    cenarioSecundaria.draggable = false;
    cenarioSecundaria.setAttribute('aria-hidden', 'true');
    host.prepend(cenarioSecundaria);
  }
  host._observarFaixasArena?.disconnect();
  if (host.hasAttribute('data-previa-hud-mini-302') && typeof ResizeObserver === 'function') {
    const observar = new ResizeObserver((entradas) => {
      for (const {target} of entradas) {
        const chave = target.classList.contains('tb-topo') ? '--mini-hud-superior' : '--mini-hud-inferior';
        const h = target.getBoundingClientRect().height;
        if (h > 0) campo.style.setProperty(chave, `${Math.ceil(h)}px`);
      }
    });
    observar.observe(q('.tb-topo'));
    observar.observe(q('.tb-base'));
    host._observarFaixasArena = observar;
  }
  let b = null, nos = new Map(), hpVis = new Map(), pend = new Set(), alvoSel = null;
  let animacao = null, ultimaOp = {}, opArt = artes, extraTopoHtml = null, ultimoAliadoHud = null;
  let fundoOndas = null, rolagemOndas = null;
  // O controlador também repinta enquanto aguarda uma ação manual. Durante
  // essas esperas, não recrie retratos e indicadores que não mudaram.
  const htmlRenderizado = new WeakMap();
  function atualizarMarkup(el, html) {
    if (htmlRenderizado.get(el) === html) return;
    el.innerHTML = html;
    htmlRenderizado.set(el, html);
  }
  const baseHabilidades = q('.tb-base');
  baseHabilidades.addEventListener('click', e => {
    const botao = e.target.closest('[data-hab-info]');
    if (!botao) return;
    // Não passa pelo executor de turnos, inclusive nas arenas incorporadas.
    e.stopPropagation();
    if (!b || b.fim || q('[data-tb-ficha-hab][open]')) return;
    const u = b.aliados.find(a => a.id === botao.dataset.habInfoUid);
    const indice = Number(botao.dataset.habInfo);
    const hab = u?.kit[indice];
    if (!hab) return;
    const turnoInimigo = atorAtualSemEfeito(b)?.lado === 'i';
    const dados = detalhesHabilidadeBatalha(u, hab, indice, { auto: Boolean(ultimaOp.auto), turnoInimigo });
    const dlg = document.createElement('dialog');
    const titulo = `cw-ficha-hab-${++seqFichaHab}`;
    dlg.className = 'tb-ficha-hab';
    dlg.dataset.tbFichaHab = '';
    dlg.setAttribute('aria-labelledby', titulo);
    dlg.innerHTML = `<h2 id="${titulo}">${esc(hab.nome)}</h2><p>${esc(u.especie)} · ${esc(dados.estado)} <small>(ao abrir)</small></p>
      <dl>${dados.linhas.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>
      ${dados.efeitos.length ? `<p><b>Efeitos:</b> ${esc(dados.efeitos.join(' · '))}</p>` : ''}
      <button type="button" data-tb-ficha-fechar autofocus>Fechar</button>`;
    const fecharFicha = dlg.querySelector('[data-tb-ficha-fechar]');
    fecharFicha.addEventListener('click', e => { e.stopPropagation(); dlg.close(); });
    dlg.addEventListener('keydown', (e) => {
      if (e.key !== 'Tab' || e.defaultPrevented) return;
      // O diálogo tem um único controle: Tab e Shift+Tab não saem para a arena.
      e.preventDefault();
      fecharFicha.focus({ preventScroll: true });
    });
    dlg.addEventListener('close', () => {
      dlg.remove();
      const cartas = [...baseHabilidades.querySelectorAll('[data-hab-info]')];
      const origem = cartas.find(alvo => alvo.dataset.habInfoUid === u.id && Number(alvo.dataset.habInfo) === indice);
      (origem || cartas[0] || q('[data-auto]'))?.focus({ preventScroll:true });
    }, { once:true });
    host.append(dlg);
    dlg.showModal();
  });
  const posicaoOndaMini = (numero, total) => `translateX(${-3.6 * (numero - 1) / Math.max(1, total - 1)}%)`;
  const no = (id) => nos.get(id)?.el;
  const reforcosPendentes = () => b.inimigos.filter(u => !nos.has(u.id));
  function vagaDe(u) { if (Number.isInteger(u.vaga)) return u.vaga; const lista = u.lado === 'a' ? b.aliados : b.inimigos; return Math.max(0, lista.indexOf(u)); }
  const fatorTransicaoMini = () => b?.campanhaMini && pref.velocidade === 3 ? 3 : 1;
  function pintarAlvo({ el, u }) {
    const selecionado = alvoSel === u.id && u.hp > 0;
    el.classList.toggle('alvo', selecionado);
    if (u.lado === 'i') el.setAttribute('aria-pressed', String(selecionado));
  }
  function criarNo(u, entrando, entradaOnda = false) {
    const vaga = vagaDe(u);
    // Formação de um não usa as coordenadas de uma fileira 4×4: a vaga
    // real permanece a mesma, mas o único corpo ocupa o centro do seu lado.
    const lista = u.lado === 'a' ? b.aliados : b.inimigos;
    const solo = (b.campanhaMini || missaoSecundaria || host.hasAttribute('data-previa-hud-mini-302')) && lista.length === 1 && (u.lado === 'a' || !b.esperaI.length);
    const xSolo = u.lado === 'a' ? 32 : 68;
    const [x, altura] = solo ? [xSolo, 68] : POSICOES[u.lado][vaga];
    const [xDesktop, alturaDesktop] = solo ? [xSolo, 68] : POSICOES_DESKTOP[u.lado][vaga];
    const [xRetrato, alturaRetrato] = solo ? [xSolo, 68] : POSICOES_RETRATO[u.lado][vaga];
    const frente = vaga % 2 === 1;
    const sprite = spriteVisualArena(u, opArt);
    const elemento = Object.hasOwn(NOME_ELEMENTO, u.elemento) ? u.elemento : 'neutro';
    const tipoSecundario = u.elementoSecundario !== elemento && Object.hasOwn(NOME_ELEMENTO, u.elementoSecundario)
      ? u.elementoSecundario : null;
    const nomeTipos = [elemento, tipoSecundario].filter(Boolean).map(e => NOME_ELEMENTO[e]).join(' / ');
    const el = document.createElement('button'); el.className = `un ${u.lado}${frente ? ' frente' : ''}${entrando ? ' entrando' : ''}`; el.dataset.un = u.id; el.dataset.especie = u.especie; { const skinHab = filtroSkinHabilidades(u); if (skinHab) el.dataset.habSkin = skinHab; } { const fxRoupa = elementoFxRoupa(u); if (fxRoupa) el.dataset.fxRoupa = fxRoupa; } if (sprite.srcRetrato) el.dataset.poseRetrato = '1'; if (u.chefe) { el.dataset.chefe = '1'; el.dataset.elemento = elemento; }
    if (entradaOnda) el.dataset.entradaOnda = '1';
    if (sprite.idleSementil) el.dataset.idleSementil = '1';
    if (u.brilhante && !shinyInicialComAssetProprio(u)) marcarBrilhante(el, u.especie); // shiny com asset próprio já tem a cor certa
    el.style.setProperty('--posicao-x', `${x.toFixed(1)}%`);
    el.style.setProperty('--posicao-x-retrato', `${xRetrato}%`);
    el.style.setProperty('--posicao-y-retrato', `${alturaRetrato}%`);
    el.style.setProperty('--posicao-y', `${altura}%`);
    el.style.setProperty('--posicao-x-desktop', `${xDesktop}%`);
    el.style.setProperty('--posicao-y-desktop', `${alturaDesktop}%`);
    if (solo) {
      el.dataset.formacaoSolo = '1';
      el.style.setProperty('--mini-x', `${xSolo}%`);
      el.style.setProperty('--mini-y', '68%');
    }
    if (host.hasAttribute('data-previa-hud-mini-302')) {
      el.dataset.formaFase = String(sprite.forma || 1);
      el.dataset.vaga = String(vaga); // preserva vagas vazias e a posição dos reforços
      // Altura na Mini pelo porte corporal (regiao1-porte.js), não pela forma.
      const porte = (sprite.forma || 1) <= 3 ? porteDe(u.especie, sprite.forma || 1, faseDaEspecie(u.especie)) : null;
      if (porte) el.dataset.porte = porte;
    }
    el.style.setProperty('--escala-evolucao', ESCALA_EVOLUCAO[(sprite.forma || 1) - 1]);
    if (host.hasAttribute('data-arena-de-teste') && u.especie === 'Nebulimperatriz') {
      // F5 só nesta prévia: compensa a transparência dentro do vídeo, sem ampliar o botão-alvo.
      const escalaAtual = ESCALA_EVOLUCAO[(sprite.forma || 1) - 1] ?? 1;
      el.style.setProperty('--escala-nebula-teste', (ESCALA_EVOLUCAO[2] * 1.85) / escalaAtual);
    }
    if (sprite.escalaAltura !== 1) el.style.setProperty('--escala-altura-sprite', sprite.escalaAltura);
    if (sprite.escalaLimiteCorpo !== 1) el.style.setProperty('--escala-limite-corpo', sprite.escalaLimiteCorpo);
    if (sprite.zoom !== 1) el.style.setProperty('--zoom-sprite', sprite.zoom); // o HUD sobe junto com a arte ampliada (não cobre o rosto)
    const imgStyle = sprite.escalaX === 1 && sprite.zoom === 1 ? '' : `style="transform:scale(${sprite.escalaX * sprite.zoom}, ${sprite.zoom});transform-origin:50% 100%"`;
    const imgMarkup = `<img decoding="async" src="${sprite.src}" ${imgStyle} alt="${esc(u.especie)}">`;
    const picture = sprite.srcRetrato ? `<picture><source media="(orientation: portrait)" srcset="${sprite.srcRetrato}">${imgMarkup}</picture>` : imgMarkup;
    const seloBoss = u.lado === 'i' && u.chefe && u.bossCapituloMini ? '<span class="un-boss-capitulo">BOSS</span>' : '';
    el.innerHTML = `<span class="un-sombra"></span><span class="un-fig">${picture}</span><span class="un-hud">${seloBoss}<b class="un-nome" title="${esc(u.especie)}">${esc(u.especie)}</b><span class="un-lin"><b class="un-nv">${u.nivel}</b><span class="un-pv"><span class="un-hp"><i style="width:100%"></i></span><span class="un-escudo" role="img" hidden><i></i></span></span>${u.brilhante ? '<span class="un-shiny" role="img" aria-label="Brilhante" title="Brilhante">★</span>' : ''}</span><span class="un-elemento" style="--cor-elemento:${COR_ELEMENTO[elemento]}">${esc(nomeTipos)}</span><span class="un-efs"></span></span>`;
    const imagem = el.querySelector('.un-fig img');
    imagem.addEventListener('load', () => recortar(imagem));
    // Não trocar o idle por poses PNG: os vídeos de ação seguem no VFX.
    const clipCap1 = idleCap1R2({ especie: u.especie, forma: sprite.forma, lado: u.lado, miniCap1: miniCap1 && b.campanhaMini === true, brilhante: u.brilhante });
    // forma da evolução em uso (1/2/3): pelo save ou pela arte (…/0N.png) — cada forma toca o próprio loop
    const semIdleBrasinha = ehInicialComVisualNovo(u.especie) && sprite.forma === 1 &&
      globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (!sprite.idleSementil) {
      const visual = u.especie !== 'Nebulimperatriz' ? 0 : temVisualOriginalNebulimperatriz(u) ? visualNebulimperatriz(u) : null;
      const visualInicial = visualInicialDe(u);
      const fig = el.querySelector('.un-fig');
      // Inicial com visual novo: só a sombra até o idle novo tocar (a arte parada é outra pose).
      const esperaIdleNovo = ehInicialComVisualNovo(u.especie) && sprite.forma === 1 && !semIdleBrasinha;
      const legado = comCaixaIdlePropria(criarLoopAnimacao({ fig, base: imagem, especie: u.especie, lado: u.lado, forma: sprite.forma, visual, visualInicial, shiny: ehBrilhante(u), ocultarBaseAteIdle: esperaIdleNovo }),
        { fig, especie: u.especie, lado: u.lado, forma: sprite.forma, visual, visualInicial, shiny: ehBrilhante(u) });
      el._anim = legado;
      if (clipCap1) {
        const idle = criarIdleCap1R2({ fig, base: imagem, clip: clipCap1, validarAlfa: temFundoTransparente });
        el._anim = combinarIdleCap1({ idle, legado });
        el.dataset.idleCap1R2 = '1';
      }
      // O lateral novo deve ser o primeiro clipe do Brasinha normal. A entrada
      // continua pelo movimento da arena, sem puxar o andar do visual anterior.
      if (entrando && !entradaOnda && !(ehInicialComVisualNovo(u.especie) && sprite.forma === 1)) el._anim.definirAcao('idle'); // andar tinha outro tamanho: pulava pro idle
      else if (!semIdleBrasinha) el._anim.definirAcao('idle');
    }
    imagem.addEventListener('error', () => { imagem.title = 'Arte pendente'; imagem.src = `../../../${ARTE_PENDENTE_ONIRICO}`; }, { once: true });
    pintarAlvo({ el, u });
    campo.append(el); nos.set(u.id, { el, u, vaga, escudo: escudoRestante(u) }); hpVis.set(u.id, u.hp);
    avisarEntradaBrilhante(host, b, u);
    if (entrando) setTimeout(() => {
      el.classList.remove('entrando');
      if (!entradaOnda) {
        if (semIdleBrasinha) el._anim?.destruir();
        else el._anim?.definirAcao(nos.get(u.id)?.escudoNebulimperatriz ? 'idle-escudo' : 'idle');
      }
    }, 800 / fatorTransicaoMini());
    return el;
  }
  const escudoRestante = (u) => {
    const n = Number(u.efeitos?.escudo?.valor);
    return u.hp > 0 && Number.isFinite(n) && n > 0 ? n : 0;
  };
  const aplicarHp = (id) => { pend.delete(id); const n = nos.get(id); if (!n) return; hpVis.set(id, n.u.hp); n.escudo = escudoRestante(n.u); pintar(n); };
  function pintar(n) {
    const u = n.u, hp = hpVis.get(u.id) ?? u.hp;
    const nivel = n.el.querySelector('.un-nv');
    if (nivel.textContent !== String(u.nivel)) nivel.textContent = u.nivel;
    n.el.querySelector('.un-hp i').style.width = `${Math.max(0, Math.round(hp / u.hpMax * 100))}%`;
    const barra = n.el.querySelector('.un-escudo'), escudo = n.escudo;
    barra.hidden = !escudo;
    barra.firstElementChild.style.width = `${Math.min(100, 100 * escudo / Math.max(1, u.hpMax))}%`;
    if (escudo) {
      const rotulo = `Escudo: ${escudo} HP restantes`;
      barra.title = rotulo; barra.setAttribute('aria-label', rotulo);
    } else {
      barra.removeAttribute('title'); barra.removeAttribute('aria-label');
    }
    atualizarMarkup(n.el.querySelector('.un-efs'), Object.entries(u.efeitos || {}).map(([id, e]) => `<span title="${esc(EFEITOS[id]?.nome || id)}">${(EFEITOS[id]?.icone || '').slice(0, 2)}<small>${e.turnos}</small></span>`).join(''));
    if (u.especie === 'Nebulimperatriz' && n.el._anim) {
      const ativo = temEscudoVisualNebulimperatriz(u, escudo);
      // Também tenta de novo quando o loop caiu (falha de rede no idle ou no
      // idle-escudo): sem isso a flag já marcada impedia qualquer retry e a
      // arte parada ficava até o escudo cair e voltar. Durante o carregamento
      // definirAcao da mesma ação não recarrega (src igual); o teto de falhas
      // por arquivo fica em criarLoopAnimacao.
      if (deveSincronizarIdleNebulimperatriz({ especie: u.especie,
        original: temVisualOriginalNebulimperatriz(u), escudoAtivo: ativo,
        escudoAnterior: n.escudoNebulimperatriz, loopAtivo: n.el._anim.ativo() })) {
        n.escudoNebulimperatriz = ativo;
        if (globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches) n.el._anim.destruir();
        else n.el._anim.definirAcao(ativo ? 'idle-escudo' : 'idle', undefined, { fallbackEstatico: true });
      }
    }
    const bolha = temBolhaVeuDaRainha(u, escudo) &&
      !globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (bolha && podeCriarBolhaVeuDaRainha(n)) {
      // Teto expirado: ciclo novo de tentativas, senão uma única falha
      // renovava o bloqueio por mais um prazo inteiro.
      if ((n.bolhaH2Tentativas || 0) >= MAX_TENTATIVAS_BOLHA_VEU_DA_RAINHA) {
        n.bolhaH2Tentativas = 0;
        n.bolhaH2UltimaFalhaEm = null;
      }
      const v = document.createElement('video');
      v.dataset.bolhaVeuDaRainha = '';
      v.src = `../../../${BOLHA_VEU_DA_RAINHA}`;
      v.muted = true; v.loop = true; v.playsInline = true;
      v.setAttribute('aria-hidden', 'true');
      v.style.cssText = 'position:absolute;inset:-9%;width:118%;height:118%;object-fit:contain;pointer-events:none;z-index:2;visibility:hidden';
      n.bolhaH2 = v;
      n.el.querySelector('.un-fig').append(v);
      // Limpa o estado junto com o vídeo: sem isso n.bolhaH2 apontava para o
      // vídeo removido e a bolha nunca voltava enquanto o escudo durasse.
      let tocou = false, prazoBolha;
      const falhar = () => {
        clearTimeout(prazoBolha);
        if (n.bolhaH2 !== v) return;
        n.bolhaH2 = null;
        n.bolhaH2Tentativas = (n.bolhaH2Tentativas || 0) + 1;
        n.bolhaH2UltimaFalhaEm = Date.now();
        limparBolhasH2(n.el);
      };
      v.addEventListener('loadeddata', () => {
        if (temFundoTransparente(v)) v.style.visibility = '';
        else falhar();
      }, { once: true });
      v.addEventListener('playing', () => { tocou = true; clearTimeout(prazoBolha); }, { once: true });
      v.addEventListener('error', falhar, { once: true });
      v.play().catch(() => { if (v.isConnected) falhar(); });
      // Travada carregando/tocando: expira no mesmo falhar() e pintar tenta
      // de novo enquanto o escudo dura (teto por escudo continua valendo).
      prazoBolha = setTimeout(() => { if (!tocou) falhar(); }, PRAZO_BOLHA_VEU_DA_RAINHA_MS);
    } else if (!bolha && (n.bolhaH2 || n.bolhaH2Tentativas)) {
      limparBolhasH2(n.el);
      n.bolhaH2 = null;
      n.bolhaH2Tentativas = 0;
      n.bolhaH2UltimaFalhaEm = null;
    }
    const morto = u.hp <= 0 && !pend.has(u.id);
    if (n.el.classList.contains('morto') !== morto) {
      n.el.classList.toggle('morto', morto);
      sincronizarIdleOculto(n.el.querySelector('video.anim-loop'));
    }
    n.el.tabIndex = morto ? -1 : 0;
    const aura = AURA.find((id) => u.efeitos?.[id]) || ''; if (n.el.dataset.aura !== aura) n.el.dataset.aura = aura;
  }
  function montar(nova) {
    removerEnxamesOrfaos(campo, b === nova && !nova.fim ? nova.campos : []);
    if (b !== nova) ultimoAliadoHud = null;
    limparBolhasH2(campo);
    b = nova; campo.querySelectorAll('.un').forEach((e) => { e._anim?.destruir?.(); e.remove(); }); nos = new Map(); hpVis = new Map(); pend = new Set(); alvoSel = null; animacao = null;
    rolagemOndas?.cancel(); rolagemOndas = null;
    host.querySelectorAll('.tb-onda').forEach((faixa) => faixa.remove());
    if (b.campanhaMini && !b.endless && b.totalOndas > 1) {
      if (!fundoOndas) {
        fundoOndas = document.createElement('div');
        fundoOndas.className = 'tb-fundo-ondas';
        fundoOndas.setAttribute('aria-hidden', 'true');
        campo.prepend(fundoOndas);
      }
      fundoOndas.style.transform = posicaoOndaMini(b.onda, b.totalOndas);
    } else if (fundoOndas) { fundoOndas.remove(); fundoOndas = null; }
    campo.toggleAttribute('data-formacao-4x4', b.aliados.length === 4 && b.inimigos.length === 4);
    [...b.aliados, ...b.inimigos].forEach((u) => criarNo(u, false)); if (b.evento) b.evento.mostrado = true;
        precarregarVideosBatalha(b, { substituir: true }); // batalha nova: fila da anterior não vaza
  }
  function proximoEfeito() {
    if (animacao) return null;
    if (b.evento && !b.evento.mostrado) {
      b.evento.mostrado = true;
      return b.evento;
    }
    if (!b.antes?.length) return null;
    const antes = b.antes;
    b.antes = [];
    return { antes };
  }
  function atualizar(nova, op = {}) {
    ultimaOp = op;
    opArt = op.artes || opArt;
    if (nova !== b) montar(nova);
    if (host.id === 'tela-batalha') {
      const fundo = op.arena ? `url('../../../${op.arena}')` : 'none';
      // A pintura nova é opaca. Manter o original abaixo garante fallback
      // se a requisição falhar ou se a imagem não puder ser decodificada.
      host.style.backgroundImage = op.arenaPanorama
        ? `url('../../../${op.arenaPanorama}'), ${fundo}`
        : fundo;
      if (cenarioSecundaria && op.arena) {
        const src = `../../../${op.arena}`;
        if (cenarioSecundaria.getAttribute('src') !== src) cenarioSecundaria.setAttribute('src', src);
      }
      if (fundoOndas) fundoOndas.style.backgroundImage = host.style.backgroundImage;
      campo.style.backgroundImage = 'none';
    } else if (op.arena) campo.style.backgroundImage = `url('../../../${op.arena}')`;
    const ev = proximoEfeito();
    if (ev) {
      for (const r of ev.alvos || []) pend.add(r.id);
      for (const c of ev.contras || []) pend.add(c.em);
      for (const x of ev.antes || []) if (x.alvo) pend.add(x.alvo);
      if (ev.escudoProprio || ev.hab?.tipo === 'cura' || ev.hab?.tipo === 'apoio') pend.add(ev.ator);
      for (const r of b.eventoDomador?.alvos || []) pend.add(r.id);
    }
    const atual = b.fim ? null : atorAtualSemEfeito(b);
    for (const n of nos.values()) { if (!pend.has(n.u.id)) { hpVis.set(n.u.id, n.u.hp); n.escudo = escudoRestante(n.u); } pintar(n); n.el.classList.toggle('vez', Boolean(atual) && n.u === atual); pintarAlvo(n); }
    const iniciarFx = ev || (!animacao && reforcosPendentes().length);
    desenharTopo(op); desenharDomador(op);
    desenharBase(op, atual, b.campanhaMini && Boolean(animacao || iniciarFx));
    const rapido = Boolean(op.auto);
    if (ev && !ev.arteAtor) ev.arteAtor = nos.get(ev.ator)?.el.querySelector('.un-fig img')?.getAttribute('src') || ''; // forma do atacante (clipes por forma)
    // H2/Suprema da Nebulimperatriz tocam no quadro do idle: sem idle
    // pronto/visível o cinema devolve false e cai na reserva, então a
    // estimativa do automático segue a reserva (mesma guarda do VFX).
    const idleAtor = ev?.especieAtor === 'Nebulimperatriz'
      && (ev.hab?.id === ID_VEU_DA_RAINHA || ev.hab?.id === 'mini_suprema_nebulimperatriz')
      ? nos.get(ev.ator)?.el.querySelector('.un-fig > video.anim-loop') : null;
    const semIdleAtor = Boolean(ev?.especieAtor === 'Nebulimperatriz'
      && (ev.hab?.id === ID_VEU_DA_RAINHA || ev.hab?.id === 'mini_suprema_nebulimperatriz')
      && (!idleAtor || idleAtor.readyState < 2
        || getComputedStyle(idleAtor).display === 'none'));
    const duracao = ev ? duracaoEstimada(ev, rapido, undefined, undefined, undefined, semIdleAtor) : 0;
    if (iniciarFx) tocar(ev, rapido, duracao);
    return duracao;
  }

  async function tocar(ev, rapido, duracao) {
    const atual = { ate: performance.now() + duracao };
    animacao = atual;
    const ctx = criarCtx({
      arena: host, campo, rapido, campanhaMini: b?.campanhaMini === true,
      mostrarDano: ultimaOp.mostrarDano !== false,
      no: id => animacao === atual ? no(id) : null,
      aplicarHp: id => { if (animacao === atual) aplicarHp(id); },
      hpVisivel: id => hpVis.get(id),
      reduzirHpVisivel: (id, hp) => {
        const n = nos.get(id);
        if (animacao !== atual || !n || !Number.isFinite(hp)) return;
        hpVis.set(id, Math.min(n.u.hpMax, Math.max(0, hp)));
        pintar(n);
      },
    });
    if (ev) {
      marcarConjurador(ev, id => animacao === atual ? no(id) : null, rapido);
      try { await tocarEventoComRoupa(ctx, ev); } catch (e) { console.warn('vfx', e); }
    }
    if (animacao !== atual || !campo.isConnected) return;
    if (b?.eventoDomador) {
      const evDom = b.eventoDomador;
      b.eventoDomador = null;
      desenharDomador(ultimaOp);
      try { await tocarEventoDomador(ctx, evDom); } catch (e) { console.warn('vfx-domador', e); }
    }
    if (animacao !== atual || !campo.isConnected) return;
    for (const id of nos.keys()) aplicarHp(id);
    // Troca de onda: cenário e faixa sinalizam a transição; os aliados mantêm o Idle.
    const ondaEv = ev?.onda || ev?.antes?.find?.((x) => x.tipo === 'onda');
    if (ondaEv) { await transicaoOnda(ondaEv, rapido); if (animacao !== atual || !campo.isConnected) return; }
    // O motor já trocou a vaga. Na tela, espere o corpo anterior sumir antes de inserir o reforço.
    const reforcos = reforcosPendentes();
    if (reforcos.length) {
      const vagas = new Set(reforcos.map(vagaDe));
      const derrotados = [...nos.values()].filter(n => n.u.lado === 'i' && n.u.hp <= 0 && vagas.has(n.vaga));
      await Promise.allSettled(derrotados.flatMap(({ el }) => el.getAnimations()
        .filter(a => a.transitionProperty === 'opacity').map(a => a.finished)));
      if (animacao !== atual || !campo.isConnected) return;
      for (const { el, u } of derrotados) { el._anim?.destruir?.(); el.remove(); nos.delete(u.id); hpVis.delete(u.id); }
      const entradas = reforcos.map(u => criarNo(u, true, Boolean(ondaEv)));
      // Quem entra agora (reforço da espera ou onda nova/endless) não estava
      // no montar(): sem pré-carga aqui, a primeira conjuração carrega a frio
      // e um timeout de 2,5 s marca o clipe como falho por 60 s — ex.:
      // H1/H2 da Nebulimperatriz caindo na reserva. Só os que entram (e a
      // espera seguinte), para os clipes deles irem na frente da fila.
      precarregarVideosBatalha({ aliados: [], inimigos: reforcos, esperaI: b.esperaI });
      desenharTopo(ultimaOp);
      await Promise.allSettled(entradas.flatMap(el => el.getAnimations()
        .filter(a => a.animationName === 'tb-entra').map(a => a.finished)));
      if (animacao !== atual || !campo.isConnected) return;
    }
    animacao = null;
    atualizar(b, ultimaOp);
  }
  async function transicaoOnda(o, rapido) {
    const t = (rapido ? 650 : 1300) / fatorTransicaoMini(), espera = (ms) => new Promise((r) => setTimeout(r, ms));
    for (const [id, n] of [...nos]) if (n.u.lado === 'i' && n.u.hp <= 0) { n.el._anim?.destruir?.(); n.el.remove(); nos.delete(id); hpVis.delete(id); }
    const faixa = document.createElement('div'); faixa.className = 'tb-onda'; faixa.style.setProperty('--tb-onda-ms', `${t}ms`); faixa.innerHTML = `<b>Onda ${o.para}${o.endless ? " · ∞" : "/" + o.total}</b>`; host.append(faixa);
    const reduzido = matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (fundoOndas && b.campanhaMini) {
      const camada = fundoOndas;
      const inicio = camada.style.transform;
      const destino = posicaoOndaMini(o.para, o.total);
      camada.style.transform = destino;
      if (reduzido) await espera(t);
      else {
        const anim = camada.animate([{ transform: inicio }, { transform: destino }], { duration: t, easing: 'linear' });
        rolagemOndas = anim;
        await anim.finished.catch(() => {});
        if (rolagemOndas === anim) rolagemOndas = null;
      }
    } else {
      const fundo = host.id === 'tela-batalha' ? host : campo;
      const pos = fundo.style.backgroundPositionX || '50%';
      const alvo = `${Math.min(100, (o.para - 1) * (100 / Math.max(1, o.total - 1)))}%`;
      const anim = reduzido ? null : fundo.animate([{ backgroundPositionX: pos }, { backgroundPositionX: alvo }], { duration: t, easing: 'ease-in-out' });
      fundo.style.backgroundPositionX = alvo;
      if (anim) {
        rolagemOndas = anim;
        await anim.finished.catch(() => {});
        if (rolagemOndas === anim) rolagemOndas = null;
      } else await espera(t);
    }
    faixa.remove();
  }
  function desenharTopo(op) {
    const ondas = b.endless ? ` · Onda ${b.onda} · ∞` : b.totalOndas > 1 ? ` · Onda ${Number(b.onda) || 1}/${Number(b.totalOndas)}` : '';
    const hudMini = host.hasAttribute('data-previa-hud-mini-302');
    atualizarMarkup(q('.tb-tit'), hudMini
      ? `<span class="tb-mini-marca" aria-hidden="true">Confusion<br>Waves</span><div class="tb-mini-fase"><b>${esc(op.titulo || '')}</b><small>${esc(op.sub || '')}</small></div><strong class="tb-mini-turno">Rodada ${b.rodada}${ondas}</strong>`
      : `<b>${esc(op.titulo || '')}</b><small>${esc(op.sub || '')}${op.sub ? ' · ' : ''}Rodada ${b.rodada}${ondas}</small>`);
    const topo = q('.tb-btns');
    let velocidade = topo.querySelector('[data-vel]'), autoBtn = topo.querySelector('[data-auto]'), extra = topo.querySelector('[data-extra-topo]');
    if (!velocidade || !autoBtn || !extra) {
      topo.innerHTML = '<button type="button" data-vel="1" title="Velocidade"></button><button type="button" data-auto="1">Auto</button><span data-extra-topo style="display:contents"></span>';
      velocidade = topo.querySelector('[data-vel]'); autoBtn = topo.querySelector('[data-auto]'); extra = topo.querySelector('[data-extra-topo]');
      extraTopoHtml = null;
    }
    const novoExtra = op.extraTopo || '';
    if (extraTopoHtml !== novoExtra) {
      const focoAvancoSazonal = document.activeElement === extra.querySelector('[data-hw-auto]');
      extra.innerHTML = novoExtra;
      extraTopoHtml = novoExtra;
      if (focoAvancoSazonal) extra.querySelector('[data-hw-auto]:enabled')?.focus({ preventScroll: true });
    }
    const textoVelocidade = `×${pref.velocidade}`;
    if (velocidade.textContent !== textoVelocidade) velocidade.textContent = textoVelocidade;
    const fator = fatorTransicaoMini();
    host.style.setProperty('--tempo-entrada-un', `${700 / fator}ms`);
    host.style.setProperty('--tempo-saida-un', `${500 / fator}ms`);
    sincronizarBotaoAutoArena(autoBtn, op.auto);
    const totalRetratos = host.id === 'tela-batalha' ? 8 : 5;
    const prox = (b.fim ? [] : b.fila).map((id) => b.ordem.find((x) => x.id === id)).filter((u) => u && nos.has(u.id) && u.hp > 0).slice(0, totalRetratos);
    const ordemVisivel = hudMini
      ? [...new Map([...prox, ...b.ordem.filter((u) => nos.has(u.id) && u.hp > 0)].map((u) => [u.id, u])).values()].slice(0, totalRetratos)
      : prox;
    const faixa = q('.tb-ordem');
    faixa.setAttribute('aria-label', hudMini ? 'Oníricos em campo' : 'Ordem de turnos');
    const atual = atorAtualSemEfeito(b);
    atualizarMarkup(faixa, ordemVisivel.map(u => {
      const emTurno = u.id === atual?.id;
      return `<span class="${u.lado === 'a' ? '' : 'i'} ${emTurno ? 'cur' : ''}"${emTurno ? ' aria-current="step"' : ''} title="${esc(emTurno ? `Na vez: ${u.especie}` : u.especie)}"><img src="${caminhoU(u, opArt)}"${filtroRetratoUnidade(u)} alt="${esc(u.especie)}"></span>`;
    }).join(''));
    const fila = [...reforcosPendentes(), ...b.esperaI];
    const f = q('.tb-fila'); f.style.display = fila.length ? 'flex' : 'none'; f.title = 'Oníricos inimigos que entram quando uma vaga fica livre.';
    f.setAttribute('aria-label', `Reforços inimigos: ${fila.length}`);
    atualizarMarkup(f, `Reforços: ${fila.length} ${fila.map((u) => `<img src="${caminhoU(u, opArt)}"${filtroRetratoUnidade(u)} alt="${esc(u.especie)}">`).join('')}`);
  }
  function desenharDomador(op) {
    const elDom = q('.tb-domador');
    if (!elDom) return;
    const dom = b?.domador || op?.domador || null;
    if (!dom) { elDom.hidden = true; return; }
    elDom.hidden = false;
    const retrato = dom.id === 'azazel'
      ? '../../../assets/confusion/interface/descanso-v1/avatar-azazel.webp'
      : `../../../${dom.arte?.retrato || dom.retrato || 'assets/confusion/interface/descanso-v1/avatar-azazel.webp'}`;
    const maxB = Math.max(1, Number(dom.barraMax ?? dom.energiaMax ?? 100) || 100);
    const atualB = Math.max(0, Math.min(maxB, Number(dom.barraEnergia ?? dom.barra ?? dom.energia ?? 0) || 0));
    const pct = Math.round((atualB / maxB) * 100);
    const habNome = (b?.evento?.ator === 'domador' && b.evento?.hab?.nome)
      || b?.evento?.domador?.hab?.nome
      || dom.habilidadeAtiva
      || dom.ultimaHabilidade
      || '';
    const nivelJogador = op?.nivelDomadorJogador;
    const nivelInfo = nivelJogador != null
      ? `<div class="tb-domador-nv">Domador · Nv.${nivelJogador}</div>` : '';
    atualizarMarkup(elDom, `<img src="${retrato}" alt="${esc(dom.nome || 'Domador')}"><div class="tb-domador-info"><div class="tb-domador-tit">${esc(dom.nome || 'Domador')} · Nv.${dom.nivel || 1}</div>${nivelInfo}<div class="tb-domador-bar" role="progressbar" aria-label="Próxima habilidade do Domador" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${pct}" title="Progresso da próxima habilidade do Domador"><i style="width:${pct}%"></i></div>${habNome ? `<div class="tb-domador-hab">✨ ${esc(habNome)}</div>` : ''}</div>`);
  }
  // O motor e o VFX podem atualizar entre o início e o fim de um toque.
  // Atualiza apenas o conteúdo do cartão, preservando seu botão e foco enquanto
  // o mesmo aliado pode consultar a mesma habilidade.
  function pintarBaseHabilidades(base, html) {
    if (base._tbMarkup === html) return;
    base._tbMarkup = html;
    const rascunho = document.createElement('template');
    rascunho.innerHTML = html;
    const novo = rascunho.content.querySelector('.tb-hab');
    const anterior = base.querySelector('.tb-hab');
    if (!novo || !anterior || anterior.className !== novo.className
      || anterior.children.length !== novo.children.length
      || anterior.dataset.dono !== novo.dataset.dono) { base.replaceChildren(rascunho.content); return; }
    // Mover uma carta do template altera sua coleção de filhos ao vivo.
    const novasCartas = [...novo.children];
    [...anterior.children].forEach((slot, i) => {
      const outro = novasCartas[i];
      const botao = slot.querySelector(':scope > .tb-hab-consulta');
      const prox = outro.querySelector(':scope > .tb-hab-consulta');
      if (slot.outerHTML === outro.outerHTML) return;
      if (!botao || !prox || botao.dataset.habInfo !== prox.dataset.habInfo) { slot.replaceWith(outro); return; }
      for (const { name, value } of prox.attributes) {
        if (botao.getAttribute(name) !== value) botao.setAttribute(name, value);
      }
      if (botao.innerHTML !== prox.innerHTML) botao.innerHTML = prox.innerHTML;
      const novoAuto = outro.querySelector('[data-hab-auto]');
      const auto = slot.querySelector('[data-hab-auto]');
      if (auto && novoAuto && auto.outerHTML !== novoAuto.outerHTML) auto.replaceWith(novoAuto);
    });
    // A ficha do dono e os números de HP não são alvos de toque.
    for (const node of [...base.children]) if (node !== anterior) node.remove();
    for (const node of [...rascunho.content.children]) {
      if (node === novo) break;
      base.insertBefore(node, anterior);
    }
  }
  function desenharBase(op, atual, bloqueioAnimacao = false) {
    const base = q('.tb-base'); const pintar = html => pintarBaseHabilidades(base, html);
    if (b.fim) { pintar(''); return; }
    if (!atual) { pintar('<span class="tb-aguarde">Preparando o próximo turno…</span>'); return; }
    const hudNovo = host.hasAttribute('data-previa-hud-mini-302');
    if (atual.lado === 'a') ultimoAliadoHud = atual;
    const { dono, controlador: u, manual } = estadoPainelHabilidades(atual, b.aliados, ultimoAliadoHud, {
      campanhaMini: b.campanhaMini, auto: op.auto, bloqueioAnimacao,
    });
    if (!dono) { pintar('<span class="tb-aguarde">Turno do inimigo…</span>'); return; }
    const nome = esc(dono.especie);
    const hp = hpVis.get(dono.id) ?? dono.hp;
    const pctHp = Math.max(0, Math.min(100, hp * 100 / (dono.hpMax || 1)));
    const tiposDono = [...new Set([dono.elemento, dono.elementoSecundario])]
      .filter(tipo => Object.hasOwn(NOME_ELEMENTO, tipo));
    const marcasDono = tiposDono.map(tipo => `<i class="tb-ativo-el" role="img" style="--el:${acentoDoElemento(tipo)}" title="${esc(NOME_ELEMENTO[tipo])}" aria-label="${esc(NOME_ELEMENTO[tipo])}"></i>`).join('');
    const ativo = hudNovo
      ? `<div class="tb-ativo ${dono.lado}"><span class="tb-ativo-ret"><img src="${caminhoU(dono, opArt)}"${filtroRetratoUnidade(dono)} alt=""></span><div class="tb-ativo-info"><b title="${nome}">${marcasDono}<span>${nome}</span></b><div class="tb-ativo-linha"><em>HP</em><span class="tb-ativo-hp" aria-hidden="true"><i style="width:${pctHp}%"></i></span><small>${hp} / ${dono.hpMax}</small></div></div></div>`
      : `<div class="tb-ativo ${dono.lado}"><img src="${caminhoU(dono, opArt)}"${filtroRetratoUnidade(dono)} alt=""><div class="tb-ativo-info"><b title="${nome}">${nome}</b><span class="tb-ativo-hp" aria-hidden="true"><i style="width:${pctHp}%"></i></span><small>${hp} / ${dono.hpMax} HP</small></div></div>`;
    if (!u) { pintar(ativo + (hudNovo ? '<span class="tb-hab-sep" aria-hidden="true"></span>' : '') + `<span class="tb-aguarde">${atual.lado === 'i' ? 'Turno do inimigo…' : 'Atacando automaticamente…'}</span>`); return; }
    if (hudNovo) { pintar(ativo + painelHabilidadesMini(u, manual, bloqueioAnimacao)); return; }
    const glifo = (h) => {
      const ic = ARTE_ACAO_BASICA[h.id] || iconeHabilidade(h, u.elemento);
      const classe = 'style="display:inline-block;width:32px;height:32px;line-height:0" aria-hidden="true"';
      const caminho = caminhoIconeHabilidade(h);
      const img = caminho ? `<img src="../../../${esc(caminho)}" style="width:100%;height:100%;object-fit:contain" alt="">` : ic.svg;
      return `<i ${classe}>${img}</i>`;
    };
    const btn = (h, i) => {
      const sup = h.supremaMini ? estadoSupremaMini(u) : null;
      const rc = sup?.recarga ?? (u.cd?.[i] || 0);
      const bloq = rc > 0 || Boolean(sup?.faltamAtaques) || Object.keys(u.efeitos || {}).includes('silencio');
      const desativado = !manual || bloq;
      if (sup) {
        const status = sup.faltamAtaques === 2 ? 'Faltam 2 ataques' : sup.faltamAtaques === 1 ? 'Falta 1 ataque'
          : rc > 1 ? `${rc} turnos de recarga` : rc === 1 ? '1 turno de recarga' : bloq ? 'Silenciado' : 'Disponível';
        return agruparHabilidade(u, h, i, `<button data-hab="${i}" data-hab-suprema ${desativado ? 'disabled' : ''} class="${bloq ? '' : 'dest'}" title="${esc(h.nome)}" aria-label="Suprema: ${esc(h.nome)}. ${status}">${glifo(h)}${esc(h.nome)}<small>Suprema · ${status}</small></button>`, desativado);
      }
      return agruparHabilidade(u, h, i, `<button data-hab="${i}" ${desativado ? 'disabled' : ''} class="${!bloq && i === 1 ? 'dest' : ''}" title="${esc(h.nome)}">${glifo(h)}${esc(h.nome)}<small>⟳ recarga ${h.cd}${rc ? ` · aguarde ${rc}` : ''}</small>${rc ? `<span class="rc">${rc}</span>` : ''}</button>`, desativado);
    };
    const simples = (acao, nome) => `<button data-acao="${acao}" class="basico" ${manual ? '' : 'disabled'}>${glifo({ id: acao, nome })}${esc(nome)}<small>sem recarga</small></button>`;
    pintar(ativo + `<div class="tb-hab" data-dono="${esc(u.id)}" role="group" aria-label="Ações de batalha">${simples('atacar', 'Atacar')}${u.kit.map(btn).join('')}${simples('defender', 'Defender')}</div>`);
  }
  function agruparHabilidade(u, h, i, botao, desativado, hudNovo = false) {
    const label = esc(`Ver detalhes de ${h.nome}`);
    const attrsInfo = `data-hab-info="${i}" data-hab-info-uid="${esc(u.id)}" aria-haspopup="dialog"`;
    const info = desativado ? '' : `<button type="button" class="tb-hab-info" ${attrsInfo} aria-label="${label}" title="${label}"><span aria-hidden="true">i</span></button>`;
    let controleAuto = '';
    if (hudNovo && b.campanhaMini) {
      const ligado = permiteHabilidadeAuto(u, h);
      const textoAuto = esc(`Auto de ${u.especie}: ${h.nome}. ${ligado ? 'Ativa' : 'Desativada'}`);
      controleAuto = `<button type="button" class="tb-hab-auto" data-hab-auto="${i}" data-hab-un="${esc(u.id)}" aria-pressed="${ligado}" aria-label="${textoAuto}" title="${textoAuto}">${ligado ? '◯' : '✕'}</button>`;
    }
    return `<div class="${hudNovo ? 'tb-hab-slot' : 'tb-hab-slot-legado'}">${controleAuto}${desativado ? botao
      .replace(/^<button(?: type="button")? data-hab="\d+"(?: data-hab-suprema)?/, `<button type="button" ${attrsInfo}`)
      .replace(/ disabled(?=[ >])/, '').replace('class="', 'class="tb-hab-consulta ')
      : botao}${info}</div>`;
  }
  // Painel de habilidades do HUD da Mini: placa com ícone exclusivo (regiao1-habilidade-icones.js), nome curto embaixo
  // e o estado (recarga, suprema carregando, silêncio) desenhado sobre a placa. O texto completo fica no aria-label/title.
  function painelHabilidadesMini(u, manual, bloqueioAnimacao) {
    const silenciado = Object.keys(u.efeitos || {}).includes('silencio');
    const placa = (hab, elemento, sobre = '') => {
      const ic = ARTE_ACAO_BASICA[hab.id] || iconeHabilidade(hab, elemento);
      const caminho = caminhoIconeHabilidade(hab);
      const arte = caminho ? `<img class="tb-hab-arte" src="../../../${esc(caminho)}" ${hab.arteSuprema?.icone ? '' : 'style="object-fit:contain"'} alt="" draggable="false">` : ic.svg;
      // Skin (shiny, roupinha): ícone e contorno seguem a cor da arte; ações básicas e skin normal ficam como estão.
      const skin = !ARTE_ACAO_BASICA[hab.id] && filtroSkinHabilidades(u);
      const estiloSkin = skin ? `;--hab-skin:${skin}" data-hab-skin="${paletaSkinHabilidades(u)}` : '';
      return `<span class="tb-hab-placa${caminho ? ' com-arte' : ''}" aria-hidden="true" style="--hab-acento:${(skin && acentoSkinHabilidades(u)) || ic.luz}${estiloSkin}">${arte}${sobre}</span>`;
    };
    const botao = ({ attrs, classe, hab, nome, status, sobre = '', desativado }) => `<button type="button" ${attrs} class="tb-hab-btn ${classe}" ${desativado ? 'disabled' : ''} title="${esc(nome)} · ${esc(status)}" aria-label="${esc(nome)}. ${esc(status)}">${placa(hab, u.elemento, sobre)}<span class="tb-hab-nome">${esc(nome)}</span></button>`;
    const simples = (acao, nome, id) => botao({ attrs: `data-acao="${acao}"`, classe: 'basico', hab: { id, nome }, nome, status: bloqueioAnimacao ? 'Aguarde a ação anterior' : 'Sem recarga', desativado: !manual });
    const hab = (h, i) => {
      const sup = h.supremaMini ? estadoSupremaMini(u) : null;
      const rc = sup?.recarga ?? (u.cd?.[i] || 0);
      const falta = sup?.faltamAtaques || 0;
      const bloq = rc > 0 || falta > 0 || silenciado;
      let status, sobre = '', classe = '';
      if (rc > 0) {
        status = rc === 1 ? 'Aguarde 1 turno de recarga' : `Aguarde ${rc} turnos de recarga`;
        sobre = `<span class="tb-hab-rc"><b>${rc}</b><small>${rc === 1 ? 'turno' : 'turnos'}</small></span>`;
        classe = 'recarga';
      } else if (falta > 0) {
        status = falta === 1 ? 'Falta 1 ataque para liberar' : `Faltam ${falta} ataques para liberar`;
        const total = 2, feitos = Math.max(0, total - falta);
        sobre = `<span class="tb-hab-carga" title="${feitos}/${total}">${Array.from({ length: total }, (_, k) => `<i class="${k < feitos ? 'on' : ''}"></i>`).join('')}</span>`;
        classe = 'carregando';
      } else if (silenciado) {
        status = 'Silenciado'; sobre = '<span class="tb-hab-rc"><b>✕</b><small>silêncio</small></span>'; classe = 'recarga';
      } else {
        status = sup ? 'Suprema pronta' : `Pronta · recarga ${h.cd} ${h.cd === 1 ? 'turno' : 'turnos'}`;
        classe = 'pronta';
      }
      if (sup) { classe += ' suprema'; status = `Suprema · ${status}`; }
      const principal = botao({ attrs: `data-hab="${i}"${sup ? ' data-hab-suprema' : ''}`, classe, hab: { ...h, id: h.id || h.nome }, nome: h.nome, status, sobre, desativado: !manual || bloq });
      return agruparHabilidade(u, h, i, principal, !manual || bloq, true);
    };
    return `<span class="tb-hab-sep" aria-hidden="true"></span><div class="tb-hab tb-hab-mini" data-dono="${esc(u.id)}" role="group" aria-label="Ações de batalha">${simples('atacar', 'Atacar', 'atacar')}${u.kit.map(hab).join('')}${simples('defender', 'Defender', 'defender')}</div>`;
  }
  function fim(html) { q('.tb-sobre').innerHTML = html ? `<div class="tb-fim">${html}</div>` : ''; }
  return { atualizar, montar, fim, alvo: () => alvoSel, definirAlvo: (id) => { alvoSel = alvoSel === id ? null : id; for (const n of nos.values()) pintarAlvo(n); }, limparAlvo: () => { alvoSel = null; for (const n of nos.values()) pintarAlvo(n); }, ocupada: () => Boolean(animacao), restante: () => animacao ? Math.max(16, animacao.ate - performance.now()) : 0, campo, raiz: host };
}

// ---------- overlay completo (missões e capítulos) ----------
function armazenamentoAutoHabilidades() {
  try {
    return new URLSearchParams(window.location.search).has('testeLocal') ? window.sessionStorage : window.localStorage;
  } catch { return null; }
}
// Roupa com elemento próprio (Psíquico, Fantasma): o golpe troca o clipe da
// espécie pelo do elemento e ganha a camada desenhada por cima. A cor do clipe
// vem do plano (o filtro da skin é para os clipes da espécie).
export async function tocarEventoComRoupa(ctx, ev) {
  const A = ev?.ator != null ? ctx.no?.(ev.ator) : null;
  const elemento = A?.dataset?.fxRoupa;
  const plano = elemento && eventoComFxRoupa(ev, elemento);
  if (!plano) return tocarEvento(ctx, ev);
  const skin = A.dataset.habSkin;
  if (plano.filtro) A.dataset.habSkin = plano.filtro; else delete A.dataset.habSkin;
  const camada = tocarCamadaRoupaElemental(ctx, plano.ev, elemento).catch(() => {});
  try { await tocarEvento(ctx, plano.ev); }
  finally { if (skin) A.dataset.habSkin = skin; else delete A.dataset.habSkin; }
  await camada;
}
// As habilidades do inicial F1 seguem o elemento da roupa vestida (dano e
// efeitos de tipo); a força, a recarga e os efeitos continuam os do kit.
export function vestirRoupaInimigo(u, visualInicial) {
  u.visualInicial = visualInicial;
  const roupa = elementoDaRoupaInicial(u);
  if (roupa) {
    u.elemento = roupa;
    if (u.elementoSecundario === roupa) delete u.elementoSecundario;
    u.kit = kitComElementoDaRoupa(u.kit, roupa);
  }
  const arte = arteVisualInicial(u);
  if (arte) u.arte = arte;
  return u;
}
// Provisório (17/12/2026): na roupa elétrica, a queimadura do kit vira
// paralisia no golpe de alvo único e confusão no golpe em área.
const efeitoEletrico = (h, e) => (e?.id === 'queimadura' ? { ...e, id: h.alvo === 'todos' ? 'confusao' : 'paralisia' } : e);
export function kitComElementoDaRoupa(kit, elemento) {
  if (!elemento || !Array.isArray(kit)) return kit;
  return kit.map((h) => {
    if (!h) return h;
    const n = h.elemento && h.elemento !== elemento ? { ...h, elemento } : h;
    return elemento === 'eletrico' && Array.isArray(n.efeitos) && n.efeitos.some((e) => e?.id === 'queimadura')
      ? { ...n, efeitos: n.efeitos.map((e) => efeitoEletrico(n, e)) } : n;
  });
}
// A prévia de equipe usa a mesma preparação que a arena, sem iniciar uma luta.
export function prepararAliadoDaArena(m, i, c, papeis = c.papeis || {},
  atributosDomadorMini = c.campanhaMini ? bonusAtributosDomadorMini(c.save) : null) {
  const equip = m.equip || (c.save && m.uid ? perfilCombateEquipamento(c.save, m.uid, statsDoNivel(m.nivel || 1, papeis[m.especie])) : null);
  // N99 — repassar o elemento e o papel declarados do membro (chefes
  // craftados: craftarChefe grava elemento/papel). criarUnidade já aceita
  // `elemento` (undefined dispara o default); o papel vai pelo mapa papeis.
  const papeisEfetivos = m.papel ? { ...papeis, [m.especie]: m.papel } : papeis;
  const roupa = elementoDaRoupaInicial(m);
  const u = criarUnidade({ id: `a${i}`, especie: m.especie, nivel: m.nivel || 1, lado: 'a', papeis: papeisEfetivos, elemento: roupa || m.elemento, tier: m.tier ?? m.tierHW ?? m.raridade, estrelas: m.estrelas ?? m.stars ?? m.star, formaFase: m.formaFase, cadencia: m.cadencia, categoriaPoder: m.categoriaPoder, chefeRecrutado: m.chefeRecrutado, exclusivoBanner: m.exclusivoBanner, bonus: { ...(c.bonus || {}), ...(m.bonus || {}) }, equip, curvaNivelMiniPiloto: c.campanhaMini === true, baseClasseMini: c.campanhaMini === true, atributosDomadorMini });
  if (roupa) u.kit = kitComElementoDaRoupa(u.kit, roupa);
  return u;
}

/** Layout visual da batalha: o da Mini vale para todo modo, salvo pedido explícito do antigo. */
export function layoutMiniNaBatalha(c = {}, busca = globalThis.location?.search || '') {
  if (c.previaHudMini302 === false) return false;
  if (new URLSearchParams(busca).get('batalha-preview') === 'antigo') return Boolean(c.previaHudMini302);
  return true;
}
export function criarTelaBatalha({ getSaveAtivo, aoReceberXpFuga } = {}) {
  const el = document.createElement('div'); el.id = 'tela-batalha'; el.style.cssText = 'position:fixed;inset:0;z-index:58;display:none'; document.body.append(el);
  instalarCorrecaoCorpo(el);
  let rng = criarRng(Date.now() % 100000); let b = null, cfg = null, timer = null, auto = true, arena = null, minimizada = false;
  // Segundo plano: com a janela minimizada (ou a aba oculta/suspensa) a luta automática segue pelo tempo decorrido, sem animação.
  // Ao voltar, a arena é remontada no estado atual (ou mostra o resultado). onFim é chamado uma única vez.
  let fechado = false, emFundoAntes = false, marca = 0, avisadoFim = false, restauracaoHuntPendente = false, processandoFundoHunt = false;
  const vel = () => pref.velocidade;
  const passoFundo = () => 650 / vel(); // duração real de um turno sem animação
  const emFundo = () => minimizada || document.hidden;
  const hunt = () => cfg?.continuacaoHunt;
  function gravarHunt({ fundo = false, forcar = false } = {}) {
    const c = hunt(); if (!c || !b) return;
    if (!fundo) { c.sessao.marca = Date.now(); c.sessao.velocidade = vel(); }
    c.sessao.auto = auto;
    c.sessao.combate = fotografarCombateHunt(b);
    c.persistir({ forcar: forcar || Boolean(b.fim) });
  }
  function atualizarAliadosHunt() {
    if (!hunt()?.valida()) return;
    for (const [i, u] of b.aliados.entries()) {
      const anterior = cfg.aliados[i], nivel = hunt().nivelDoAliado(anterior?.uid);
      if (!Number.isFinite(nivel) || nivel <= u.nivel) continue;
      atualizarAtributosAliadoHunt(u, prepararAliadoDaArena({ ...anterior, nivel }, i, cfg));
    }
  }
  function avancarFundo() {
    if (!b) return;
    const c = hunt();
    if (c) {
      if (!c.valida()) { encerrarSilencioso(); return; }
      if (b.fim) return;
      const lote = avancarRelogioHunt(c.sessao, Date.now(), () => {
        atualizarAliadosHunt();
        let u;
        processandoFundoHunt = true;
        try {
          u = atorAtual(b);
          if (u) executar(b, decidir(b, u, rng), rng);
        } finally { processandoFundoHunt = false; }
        // Nível do XP pago numa onda vale já para a próxima.
        atualizarAliadosHunt();
        return Boolean(u && !b.fim);
      });
      c.pendente = lote.pendente;
      if (lote.passos) gravarHunt({ fundo: true });
      b.antes = []; b.eventoDomador = null;
      if (b.evento) b.evento.mostrado = true;
      return;
    }
    if (b.fim) { b.eventoDomador = null; return; }
    const agora = Date.now(); let n = Math.min(400, Math.floor((agora - marca) / passoFundo()));
    while (n-- > 0 && !b.fim) { const u = atorAtual(b); if (!u) break; if (u.lado === 'a' && !auto) { marca = agora; break; } executar(b, decidir(b, u, rng), rng); marca += passoFundo(); }
    if (agora - marca > passoFundo() * 2) marca = agora - passoFundo();
    b.antes = []; b.eventoDomador = null;
    if (b.evento) b.evento.mostrado = true; // eventos pulados não são reanimados ao voltar
  }
  function voltarDoFundo() {
    if (!emFundoAntes) return;
    avancarFundo();
    if (!b) return;
    if (hunt()?.pendente) {
      // Muitas horas são reprocessadas em lotes sem perder o tempo que falta.
      minimizada = true; el.style.display = 'none'; desenharInd(); return;
    }
    emFundoAntes = false;
    if (!minimizada && arena) { arena.montar(b); render(); if (b.fim) terminar(); }
  }
  document.addEventListener('visibilitychange', () => {
    if (!b) return;
    if (document.hidden) {
      liberarIdlesArena();
      liberarVideosBatalha();
      if (!emFundoAntes) { emFundoAntes = true; marca = Date.now(); if (hunt()) gravarHunt({ forcar: true }); }
      agendar(400);
    } else {
      if (!minimizada) voltarDoFundo();
      agendar(250);
    }
  });
  const ind = document.createElement('div'); ind.id = 'tela-ind'; ind.style.cssText = 'position:fixed;left:50%;top:50px;transform:translateX(-50%);z-index:64;display:none;align-items:center;gap:8px;background:rgba(33,19,41,.95);border:1px solid #c59c67;color:#fff3e7;border-radius:99px;padding:5px 8px 5px 12px;font:600 12px system-ui;pointer-events:auto'; document.body.append(ind);
  const extra = () => (typeof cfg.extraTopo === 'function' ? cfg.extraTopo() : cfg.extraTopo) ?? '<button data-fugir="1">Fugir</button>';
  let nivelDomadorJogador = null;
  const titulo = () => ({ nivelDomadorJogador, titulo: typeof cfg.titulo === 'function' ? cfg.titulo() : cfg.titulo, sub: (typeof cfg.sub === 'function' ? cfg.sub() : cfg.sub) || '', auto, extraTopo: extra(), mostrarDano: (cfg.save ?? getSaveAtivo?.())?.idle?.config?.mostrarDano !== false, arena: cfg.arena, arenaPanorama: cfg.arenaPanorama, artes: cfg.artes });
  function render() { if (minimizada) { desenharInd(); return 0; } return arena.atualizar(b, titulo()); }
  function desenharInd() {
    ind.style.display = minimizada && b ? 'flex' : 'none';
    if (!minimizada || !b) return;
    const texto = hunt()?.pendente ? 'Hunt · recuperando ondas…' : cfg.indicador ? cfg.indicador(b) : b.fim ? (b.fim === 'vitoria' ? '🏆 Vitória concluída' : '💀 Derrota') : `Combate em segundo plano · rodada ${b.rodada}`;
    let label = ind.querySelector('[data-ind-label]');
    let abrir = ind.querySelector('[data-ind-abrir]');
    if (!label || !abrir) {
      ind.innerHTML = '<span data-ind-label></span><button type="button" class="btn-pri" data-ind-abrir="1"></button>';
      label = ind.querySelector('[data-ind-label]');
      abrir = ind.querySelector('[data-ind-abrir]');
    }
    if (label.textContent !== texto) label.textContent = texto;
    const acao = b.fim ? 'Ver resultado' : 'Abrir';
    if (abrir.textContent !== acao) abrir.textContent = acao;
  }
  function liberarIdlesArena() {
    el.querySelectorAll('.un').forEach(n => n._anim?.destruir());
  }
  function minimizar(moverFoco = false) {
    if (!b) return;
    if (hunt()) { if (!emFundoAntes) gravarHunt({ forcar: true }); emFundoAntes = true; }
    liberarIdlesArena();
    liberarVideosBatalha();
    minimizada = true; el.style.display = 'none'; desenharInd();
    if (moverFoco) ind.querySelector('[data-ind-abrir]')?.focus({ preventScroll: true });
    agendar(200);
  }
  function restaurar() {
    if (!b) return;
    const moverFoco = document.activeElement === ind.querySelector('[data-ind-abrir]');
    avancarFundo();
    if (!b || hunt()?.pendente) { if (b) { restauracaoHuntPendente = true; agendar(16); } return; }
    restauracaoHuntPendente = false; emFundoAntes = false; minimizada = false;
    el.style.display = 'block'; arena = criarArena(el, { artes: cfg.artes, miniCap1: cfg.campanhaMini === true && (cfg.regiao === 1 || cfg.arenaDeTeste === true) }); arena.montar(b); render();
    desenharInd();
    if (b.fim) {
      terminar();
      if (moverFoco) el.querySelector('[data-continuar]')?.focus({ preventScroll: true });
      return;
    }
    if (moverFoco) el.querySelector('[data-min]')?.focus({ preventScroll: true });
    agendar(300);
  }
  ind.addEventListener('click', (e) => { if (e.target.closest('[data-ind-abrir]')) restaurar(); });
  function agendar(delay) { clearTimeout(timer); timer = setTimeout(passo, delay); }
  function passo() {
    if (!b) return;
    if (hunt() && !hunt().valida()) { encerrarSilencioso(); return; }
    if (emFundo()) {
      if (!emFundoAntes) { emFundoAntes = true; marca = Date.now(); }
      avancarFundo(); desenharInd();
      if (!b) return;
      if (restauracaoHuntPendente && !hunt()?.pendente && !document.hidden) { restaurar(); return; }
      if (b.fim) { if (cfg.autoContinuar?.(b)) fechar(b.fim === 'vitoria'); else if (!avisadoFim) { avisadoFim = true; cfg.notificarFim?.(b); } return; } // sem autoContinuar, o resultado espera o jogador voltar (com aviso)
      agendar(hunt()?.pendente && !document.hidden ? 16 : 500); return;
    }
    if (emFundoAntes) { voltarDoFundo(); if (!b || minimizada) { if (b) agendar(16); return; } }
    if (arena.ocupada()) { agendar(arena.restante() + 30); return; }
    if (b.fim) {
      if (cfg.autoContinuar?.(b)) {
        const concluida = b;
        clearTimeout(timer);
        timer = setTimeout(() => {
          if (b !== concluida || fechado) return;
          if (cfg.autoContinuar?.(b)) fechar(b.fim === 'vitoria');
          else if (emFundo()) agendar(0);
          else terminar();
        }, 700 / vel());
        return;
      }
      terminar(); return;
    }
    atualizarAliadosHunt();
    const u = atorAtual(b, { pausarParaVisual: true });
    if (!u || b.antes?.length) { gravarHunt(); const d = render(); agendar(d + 120); return; }
    if (u.lado === 'i' || auto) { if (hunt()) hunt().sessao.marca = Date.now(); executar(b, decidir(b, u, rng), rng); atualizarAliadosHunt(); gravarHunt(); const d = render(); agendar(d + (b.fim ? 350 : (cfg.ritmo || 380) + 120) / vel()); }
    else { render(); agendar(300); }
  }
  function terminar() {
    if (cfg.resultadoDireto) { fechar(b.fim === 'vitoria'); return; }
    arena.fim(`<b>${b.fim === 'vitoria' ? '🏆 Vitória!' : '💀 Derrota'}</b><button class="btn-pri" data-continuar="1">Continuar</button>`);
  }
  function abrir(c) {
    el.toggleAttribute('data-arena-de-teste', c.arenaDeTeste === true);
    el.toggleAttribute('data-missao-secundaria', c.missaoSecundaria === true);
    // Layout de batalha da Mini (porte corporal, pés no anel, HUD colado ao corpo)
    // em todos os modos: Torres, Calabouços, mapa e revanches também. Só a URL de
    // QA ?batalha-preview=antigo, ou previaHudMini302: false explícito, volta ao antigo.
    el.toggleAttribute('data-previa-hud-mini-302', layoutMiniNaBatalha(c));
    // Modos que ganharam o layout agora (antes clássico): marca para ajustes que
    // não devem mexer na Campanha Mini nem nos idles.
    el.toggleAttribute('data-layout-mini-novo', layoutMiniNaBatalha(c) && !c.previaHudMini302);
    nivelDomadorJogador = c.campanhaMini && c.save ? progressoDoDomador(c.save).nivel : null;
    cfg = c; auto = c.auto !== false; minimizada = Boolean(c.iniciarMinimizada); fechado = false; emFundoAntes = false; avisadoFim = false; restauracaoHuntPendente = false; if (c.semente != null) rng = criarRng(c.semente); el.style.display = minimizada ? 'none' : 'block'; desenharInd(); arena = criarArena(el, { artes: c.artes, miniCap1: c.campanhaMini === true && (c.regiao === 1 || c.arenaDeTeste === true) });
    const cont = c.continuacaoHunt;
    const huntFixa = c.inimigosFixosHunt === true;
    if (cont) {
      rng = criarRngHunt(cont.sessao, 'rngCombate', c.semente);
      auto = cont.sessao.auto !== false;
      emFundoAntes = Boolean(c.iniciarMinimizada);
    }
    const papeis = c.papeis || {};
    for (const m of c.aliados) if (m.arte) c.artes = { ...(c.artes || {}), [m.especie]: m.arte }; // arte conforme o tier do indivíduo
    if (arena && c.artes) arena = criarArena(el, { artes: c.artes, miniCap1: c.campanhaMini === true && (c.regiao === 1 || c.arenaDeTeste === true) });
    const atributosDomadorMini = c.campanhaMini ? bonusAtributosDomadorMini(c.save) : null;
    const al = c.aliados.slice(0, LIMITE_ALIADOS).map((m, i) => {
      const u = prepararAliadoDaArena(m, i, c, papeis, atributosDomadorMini);
      if (c.fracaoHpInicial != null) u.hp = Math.max(1, Math.round(u.hpMax * c.fracaoHpInicial));
      if (m.uid) u.uid = m.uid;
      // A Arena de Teste pode exibir uma F4 provisória sem alterar o cálculo ou o save.
      if (c.arenaDeTeste === true && m.formaFase === 4) u.formaVisual = 4;
      if (ehBrilhante(m)) u.brilhante = true;
      if (m.visualInicial) u.visualInicial = m.visualInicial;
      if (Number.isInteger(m.vaga)) u.vaga = m.vaga;
      if (c.campanhaMini) {
        u.chaveAutoHabilidades = chaveAutoHabilidades(c.save?.conta?.uid, m.uid);
        u.autoHabilidadesBloqueadas = lerAutoHabilidades(armazenamentoAutoHabilidades(), u.chaveAutoHabilidades);
      }
      if (!m.arte) { const arteForma = arteDaFormaAliado(u.especie, u.formaFase); if (arteForma) u.arte = arteForma; }
      return u;
    });
    const montarInimigos = (lista, pre) => lista.slice(0, 6).map(([esp, nv, elemento, op], i) => {
      const f = formaDoEncontro(esp, nv, op || {}, c.regiao ?? 1); // forma definida no encontro (e regra dos iniciais)
      const u = criarUnidade({ id: `${pre}${i}`, especie: f.especie, nivel: nv, lado: 'i', papeis, elemento: f.substituido ? undefined : elemento, bonus: bonusInimigoShiny(op), curvaNivelMiniPiloto: c.campanhaMini === true });
      if (huntFixa && op?.referenciaHunt) {
        const [espRef, nvRef, elRef, opRef] = op.referenciaHunt;
        const refForma = formaDoEncontro(espRef, nvRef, opRef, c.regiao ?? 1);
        const ref = criarUnidade({ id: u.id, especie: refForma.especie, nivel: nvRef, lado: 'i', papeis,
          elemento: refForma.substituido ? undefined : elRef, bonus: bonusInimigoShiny(opRef), curvaNivelMiniPiloto: true });
        for (const k of ['hp', 'hpMax', 'atk', 'def', 'velocidadeNivel', 'velMutacao']) {
          if (ref[k] == null) delete u[k]; else u[k] = ref[k];
        }
        // Arte/kit do elenco selecionado; o elemento primário continua o da Hunt.
        u.elemento = elemento;
        if (u.elementoSecundario === elemento) delete u.elementoSecundario;
      }
      if (op?.brilhante === true || op?.shiny === true || previaBrilhanteAtiva()) u.brilhante = true;
      u.brilhanteReal = !c.semShiny && !previaBrilhanteAtiva() && ehBrilhante(op);
      if (u.brilhanteReal) u.especieOvoBrilhante = f.especie;
      if (f.arte) u.arte = f.arte;
      if (f.forma) { u.forma = f.forma; u.formaFase = f.forma; }
      // Inimigo inicial F1 vestindo uma roupa (Arena de Teste): arte, idle,
      // elemento e cor das habilidades seguem a roupa, como no aliado.
      if (op?.visualInicial) vestirRoupaInimigo(u, op.visualInicial);
      if (op?.chefe) {
        u.chefe = true; u.especie = op.nome || u.especie;
        if (c.campanhaMini === true && c.chefeCapituloMini === true) u.bossCapituloMini = true;
      }
      const visual = c.campanhaMini ? visualDoEncontroMini(f, op, c.regiao ?? 1) : f;
      if (visual !== f) {
        u.arte = visual.arte; u.formaVisual = visual.forma;
      }
      return u;
    });
    // Inimigo shiny (DESIGN_SHINY.md): 1% por inimigo em toda batalha; chefe só na repetição (c.chefeRepeticao).
    // Com semente (testes), o sorteio usa outra sequência fixa para não mexer no rng da luta.
    const rngShiny = cont ? criarRngHunt(cont.sessao, 'rngBrilhantes', c.semente + 7919) : c.semente != null ? criarRng(Number(c.semente) + 7919) : Math.random;
    const sortearShinyLista = (lista) => (c.semShiny ? lista : sortearInimigosShiny(lista, { rng: rngShiny, chefeLiberado: c.chefeRepeticao === true }));
    const baseEndless = c.endless && !huntFixa ? montarInimigos(c.endless.gerar(1), 'base_') : null;
    const metasEndless = baseEndless ? Object.fromEntries(['hpMax', 'atk', 'def'].map(k => [k, baseEndless.reduce((s, u) => s + u[k], 0)])) : null;
    const gerarEndless = numero => {
      const unidades = montarInimigos(sortearShinyLista(c.endless.gerar(numero)), `w${numero}_`);
      return huntFixa ? unidades : escalarOndaEndless(unidades, metasEndless, numero);
    };
    const ini = cont?.sessao.combate ? [] : c.endless ? gerarEndless(c.endless.inicio) : montarInimigos(sortearShinyLista(c.inimigos), 'i');
    const ondas = (c.ondas || []).map((lista, k) => montarInimigos(sortearShinyLista(lista), `w${k + 2}_`)); // ondas seguintes (formato de c.inimigos)
    const domador = c.domador || (c.save ? criarEstadoDomadorBatalha(c.save) : null);
    const endless = c.endless ? {
      inicio: c.endless.inicio,
      aoVencer: c.endless.aoVencer,
      aoAbater: c.endless.aoAbater ? () => {
        const emSegundoPlano = emFundo() || processandoFundoHunt;
        if (cont) c.endless.aoAbater({
          emFundo: emSegundoPlano, momento: processandoFundoHunt ? cont.sessao.marca : Date.now(),
        });
        else if (!emSegundoPlano) c.endless.aoAbater();
      } : undefined,
      gerar: gerarEndless,
    } : null;
    if (cont?.sessao.combate) {
      b = restaurarCombateHunt(cont.sessao.combate, endless);
      if (!b) { encerrarSilencioso(); return false; }
    } else {
      b = criarBatalha(al, ini, { domador, ondas, endless, campanhaMini: c.campanhaMini === true, atributosDomadorMini });
      b.log.push(`${c.titulo}: ${ini.length} inimigo(s).`);
      for (const u of [...ini, ...ondas.flat()]) if (u.brilhante && !previaBrilhanteAtiva()) b.log.push(`✨ ${u.especie} brilhante apareceu!`);
      if (cont) gravarHunt({ forcar: true });
    }
    if (cont) b.rngCampo = rng;
    arena.montar(b); render();
    if (c.save && domador && !minimizada) {
      const tutHtml = renderBalaoTutorialModo(c.save, 'domador_batalha');
      if (tutHtml) {
        const box = document.createElement('div');
        box.className = 'tb-tut-dom';
        box.innerHTML = tutHtml;
        box.addEventListener('click', (ev) => {
          const btn = ev.target.closest('button');
          if (btn && tratarCliqueTutorialModo(btn.dataset, { save: c.save, salvar: () => window.regiao1?.salvar?.(), aoFechar: () => box.remove() })) {
            ev.stopPropagation();
          }
        });
        el.append(box);
      }
    }
    // entrada do chefe: o primeiro turno espera o clipe (fora do modo minimizado)
    const temChefe = ini.some((u) => u.chefe) && !minimizada;
    if (temChefe) entradaChefe(criarCtx({ arena: el, campo: el.querySelector('.tb-campo') || el, no: (id) => el.querySelector(`[data-un="${id}"]`), aplicarHp: () => {}, campanhaMini: Boolean(b?.campanhaMini) })).catch(() => {});
    agendar((700 + (temChefe ? 2300 : 0)) / vel());
  }
  function fechar(venceu) {
    if (fechado) return;
    fechado = true;
    const eraMinimizada = minimizada;
    clearTimeout(timer);
    minimizada = false;
    ind.style.display = 'none';
    const frac = b ? b.ordem.filter(u => u.lado === 'a').reduce((a, u) => a + Math.max(0, u.hp), 0) / Math.max(1, b.ordem.filter(u => u.lado === 'a').reduce((a, u) => a + u.hpMax, 0)) : 1;
    const resumo = b ? resumoBatalha(b) : null;
    if (resumo && b.motivoFim) resumo.motivoFim = b.motivoFim;
    const saveDaLuta = cfg?.save;
    // Fugir não paga XP em batalhas normais. Encerrar uma Hunt tem liquidação própria.
    const xpFuga = resumo?.motivoFim === 'fuga' && saveDaLuta && saveDaLuta === getSaveAtivo?.()
      && cfg.xpFuga === true && !cfg.arenaDeTeste && !previaBrilhanteAtiva()
      ? pagarXpFuga(saveDaLuta, b, b.aliados, cfg.xpFugaMultiplicador) : null;
    if (xpFuga) resumo.xpFuga = xpFuga;
    window.__cwFimMotivo = b?.motivoFim || null;
    el.style.display = 'none'; el._observarFaixasArena?.disconnect(); limparBolhasH2(el); liberarIdlesArena(); el.innerHTML = ''; liberarVideosBatalha();
    const f = cfg?.onFim; b = null;
    // O modo encerra o checkpoint antes do salvamento final do XP da fuga.
    try { f?.(venceu, frac, eraMinimizada, resumo); }
    finally { if (xpFuga && saveDaLuta === getSaveAtivo?.()) aoReceberXpFuga?.(xpFuga); }
  }
  function encerrarSilencioso() { clearTimeout(timer); minimizada = false; ind.style.display = 'none'; el.style.display = 'none'; el._observarFaixasArena?.disconnect(); limparBolhasH2(el); liberarIdlesArena(); el.innerHTML = ''; liberarVideosBatalha(); b = null; }
  el.addEventListener('click', (e) => {
    const t = e.target.closest('button'); if (!t || !b) return;
    if (t.dataset.min) { minimizar(document.activeElement === t); return; }
    if (cfg.onBotao && cfg.onBotao(t.dataset, { render, b })) return;
    if (t.dataset.habAuto !== undefined && b.campanhaMini && !b.fim) {
      const aliado = b.aliados.find(a => a.id === t.dataset.habUn && a.hp > 0);
      const h = aliado?.kit[Number(t.dataset.habAuto)];
      if (!h) return;
      const ligado = alternarHabilidadeAuto(aliado, h, armazenamentoAutoHabilidades());
      t.setAttribute('aria-pressed', String(ligado));
      const label = `Auto de ${aliado.especie}: ${h.nome}. ${ligado ? 'Ativa' : 'Desativada'}`;
      t.setAttribute('aria-label', label); t.title = label;
      t.textContent = ligado ? '◯' : '✕';
      gravarHunt({ fundo: true, forcar: true });
      return;
    }
    if (t.dataset.auto) { auto = !auto; gravarHunt({ fundo: true, forcar: true }); render(); if (auto) agendar(200); return; }
    if (t.dataset.fugir) {
      // Se o combate já concluiu (p.ex. durante o último VFX), não reclassifique a vitória/derrota.
      if (b.fim) { fechar(b.fim === 'vitoria'); return; }
      b.motivoFim = 'fuga'; fechar(false); return;
    }
    if (t.dataset.continuar) { fechar(b.fim === 'vitoria'); return; }
    if (t.dataset.un) { const u = b.ordem.find((x) => x.id === t.dataset.un); if (u?.hp > 0 && u.lado === 'i') arena.definirAlvo(u.id); return; }
    if (arena.ocupada()) return;
    atualizarAliadosHunt();
    const u = atorAtual(b, { pausarParaVisual: true });
    if (!u || b.antes?.length) { gravarHunt(); agendar(render() + 120); return; }
    if (u.lado !== 'a') return;
    const painel = t.closest('.tb-hab');
    if (!cartaPertenceAoAtor(painel, u)) { agendar(render() + 120); return; }
    if (hunt()) hunt().sessao.marca = Date.now();
    if (t.dataset.hab !== undefined) executar(b, { tipo: 'habilidade', idx: Number(t.dataset.hab), alvo: arena.alvo() || undefined }, rng);
    else if (t.dataset.acao) executar(b, { tipo: t.dataset.acao, alvo: arena.alvo() || undefined }, rng);
    else return;
    atualizarAliadosHunt(); gravarHunt();
    arena.limparAlvo(); const d = render(); agendar(d + (b.fim ? 350 : 250) / vel());
  });
  return { abrir, aberta: () => el.style.display === 'block', ativa: () => Boolean(b), batalha: () => b, fechar, encerrarSilencioso, minimizar, restaurar, minimizada: () => minimizada, render };
}
