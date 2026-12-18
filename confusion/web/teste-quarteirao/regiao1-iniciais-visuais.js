// Visuais novos dos iniciais (F1): normal, roupa gratuita e shiny.
// Guarda-roupa (decisão do usuário, 16/12/2026): as roupas são skins da
// mesma forma base. O indivíduo guarda a roupa em `visualInicial`
// ('normal' | 'gratis' | 'shiny'); sem o campo, o shiny veste a roupa shiny
// e o resto a normal. Normal e grátis são de todos; a roupa shiny entra no
// guarda-roupa da espécie quando o jogador consegue um shiny dela.
// Cada roupa define a cor das habilidades e o elemento da F1 (`elemento`;
// a normal mantém o elemento natural). Ser shiny (`shiny`/`brilhante`)
// continua sendo a propriedade rara: trocar a roupa não tira o shiny.
const ARTE = 'assets/confusion/interface/iniciais-novos';
const ANIM = 'assets/confusion/animacoes';
// Objeto versionado no R2 da Lab; somente a roupa Shiny azul da F1 usa este clipe.
export const IDLE_SHINY_BRASINHA_R2 = 'https://pub-98e0dfdeca0f44d699d9d565b0ee85c2.r2.dev/brasinha-shiny-idle-20261216.webm';
// Objeto versionado no R2 da Lab; a roupa Shiny roxa da Gotalume F1 usa este
// recorte (sem o aro cinza nas chamas), fora do Pages.
export const IDLE_SHINY_GOTALUME_R2 = 'https://pub-98e0dfdeca0f44d699d9d565b0ee85c2.r2.dev/gotalume-shiny-idle-20261217.webm';
const IDLES_R2 = new Set([IDLE_SHINY_BRASINHA_R2, IDLE_SHINY_GOTALUME_R2]);
// Objeto versionado no R2 da Lab: recorte transparente da arte do Brasinha
// Shiny azul (a do repositório tem fundo preto). Fora do Pages e do mount.
export const ARTE_SHINY_BRASINHA_R2 = 'https://pub-98e0dfdeca0f44d699d9d565b0ee85c2.r2.dev/05a6ffd6-e047-4e9c-9194-004dd31042f7.png';
// A arte fica no mesmo caminho lógico em todo o jogo; só a imagem mostrada
// troca para o R2, venha o caminho relativo, do site ou do mount.
const ARTES_R2 = [['/iniciais-novos/brasinha-shiny.webp', ARTE_SHINY_BRASINHA_R2]];
export const urlArteR2 = src => {
  if (typeof src !== 'string' || !src) return null;
  const limpo = src.split(/[?#]/)[0];
  const par = ARTES_R2.find(([fim]) => limpo.endsWith(fim));
  return par ? par[1] : null;
};
// O palco da Equipe mede o alfa da arte num canvas; sem CORS a imagem do R2
// sujaria o canvas e a arte ficaria sem enquadramento, por baixo das Relíquias.
const usarArteR2 = (img, r2) => { img.crossOrigin = 'anonymous'; img.src = r2; };
export function trocarArtesR2(raiz) {
  for (const img of raiz?.querySelectorAll?.('img[src*="/iniciais-novos/"]') || []) {
    const r2 = urlArteR2(img.getAttribute('src'));
    if (r2) usarArteR2(img, r2);
  }
}
if (typeof document !== 'undefined' && typeof MutationObserver !== 'undefined') {
  const vigiar = () => {
    trocarArtesR2(document);
    new MutationObserver(lista => {
      for (const m of lista) {
        if (m.type === 'attributes') { const r2 = urlArteR2(m.target.getAttribute('src')); if (r2) usarArteR2(m.target, r2); continue; }
        for (const n of m.addedNodes) if (n.nodeType === 1) {
          if (n.tagName === 'IMG') { const r2 = urlArteR2(n.getAttribute('src')); if (r2) usarArteR2(n, r2); }
          else trocarArtesR2(n);
        }
      }
    }).observe(document.documentElement, { subtree: true, childList: true, attributes: true, attributeFilter: ['src'] });
  };
  if (document.documentElement) vigiar(); else document.addEventListener('DOMContentLoaded', vigiar, { once: true });
}
export const ehIdleR2 = idle => IDLES_R2.has(idle);
export const urlIdleVisualInicial = idle => !idle ? null :
  ehIdleR2(idle) ? idle : `../../../${idle}`;
// Prévias sem a caixa da arena (escolha dos iniciais, retrato da Mini): o
// clipe do R2 é 1280×720 com muita margem; este recorte dá a ele a mesma
// proporção e a mesma altura de corpo do idle Normal (640×448) no mesmo
// espaço. Só tira 30 px do topo e a margem vazia da direita.
export const caixaPreviaIdleInicial = idle =>
  idle === IDLE_SHINY_BRASINHA_R2 ? 'inset(4.1667% 18.2813% 0% 4.6875%)' : null;
export const estiloPreviaIdleInicial = idle => {
  const caixa = caixaPreviaIdleInicial(idle);
  return caixa ? ` style="object-view-box:${caixa}"` : '';
};

export const VISUAIS_INICIAIS = Object.freeze({
  Brasinha: Object.freeze({
    normal: Object.freeze({
      rotulo: 'Normal',
      arte: `${ARTE}/brasinha-normal.webp`,
      idle: `${ANIM}/brasinha-f1/idle-normal-lateral-20261209.webm`,
    }),
    gratis: Object.freeze({
      rotulo: 'Grátis · Alternativa roxa',
      elemento: 'trevas',
      arte: `${ARTE}/brasinha-gratis.webp`,
      idle: `${ANIM}/brasinha-f1/idle-gratis-lateral.webm`,
    }),
    shiny: Object.freeze({
      rotulo: 'Shiny azul',
      elemento: 'eletrico',
      arte: `${ARTE}/brasinha-shiny.webp`,
      idle: IDLE_SHINY_BRASINHA_R2,
    }),
  }),
  Sementil: Object.freeze({
    normal: Object.freeze({
      rotulo: 'Normal',
      arte: `${ARTE}/sementil-normal.webp`,
      idle: `${ANIM}/sementil-f1/idle-normal-lateral.webm`,
    }),
    gratis: Object.freeze({
      rotulo: 'Grátis · Outono',
      elemento: 'terra',
      arte: `${ARTE}/sementil-gratis.webp`,
      idle: `${ANIM}/sementil-f1/idle-gratis-lateral.webm`,
    }),
    // Shiny roxinho tem arte e idle próprios (recorte do vídeo aprovado):
    // vence a roupa e não recebe filtro de cor por cima.
    shiny: Object.freeze({
      rotulo: 'Shiny roxinho',
      elemento: 'psiquico',
      arte: `${ARTE}/sementil-shiny.webp`,
      idle: `${ANIM}/sementil-f1/idle-shiny-lateral.webm`,
    }),
  }),
  Gotalume: Object.freeze({
    normal: Object.freeze({
      rotulo: 'Normal',
      arte: `${ARTE}/gotalume-normal.webp`,
      idle: `${ANIM}/gotalume-f1/idle-normal-lateral.webm`,
    }),
    gratis: Object.freeze({
      rotulo: 'Grátis · Fogo',
      elemento: 'fogo',
      arte: `${ARTE}/gotalume-gratis.webp`,
      idle: `${ANIM}/gotalume-f1/idle-gratis-lateral.webm`,
    }),
    // Shiny roxo tem arte e idle próprios: vence a roupa, sem filtro.
    shiny: Object.freeze({
      rotulo: 'Shiny roxo',
      elemento: 'fantasma',
      arte: `${ARTE}/gotalume-shiny.webp`,
      idle: IDLE_SHINY_GOTALUME_R2,
    }),
  }),
});

export const ehInicialComVisualNovo = (especie) => Object.hasOwn(VISUAIS_INICIAIS, especie || '');

// Linhagem completa de cada inicial (F1 -> F2 -> F3). O seletor de visual
// aparece em qualquer forma da linhagem e a escolha fica guardada no
// indivíduo; a roupinha só é APLICADA onde existe asset próprio (hoje, a
// F1). Forma evoluída sem arte da roupinha mantém a arte própria dela —
// nunca inventar asset nem mostrar a arte da F1 no lugar da evoluída.
export const LINHAGEM_INICIAL = Object.freeze({
  Brasinha: 'Brasinha', Ignavor: 'Brasinha', Ignaraz: 'Brasinha',
  Sementil: 'Sementil', Brotavel: 'Sementil', Florivel: 'Sementil',
  Gotalume: 'Gotalume', Vaelith: 'Gotalume', Vaelirion: 'Gotalume',
});

// Visuais alternativos das formas evoluídas (F2/F3): estrutura pronta para
// receber arte/idle quando o João entregar as animações. Enquanto o slot
// estiver null, a forma mantém a arte/idle próprios dela e só a escolha
// fica guardada. Para ligar um asset, basta preencher arte/idle aqui.
export const VISUAIS_FORMAS_EVOLUIDAS = Object.freeze({
  Ignavor: Object.freeze({ normal: null, gratis: null }),
  Ignaraz: Object.freeze({ normal: null, gratis: null }),
  Brotavel: Object.freeze({ normal: null, gratis: null }),
  Florivel: Object.freeze({ normal: null, gratis: null }),
  Vaelith: Object.freeze({ normal: null, gratis: null }),
  Vaelirion: Object.freeze({ normal: null, gratis: null }),
});

export const dadosVisualFormaEvoluida = (especie, variante) =>
  VISUAIS_FORMAS_EVOLUIDAS[especie]?.[variante] || null;

export const inicialDaLinhagem = (especie) => LINHAGEM_INICIAL[especie || ''] || null;

export const ehLinhagemInicial = (u) => Boolean(u && inicialDaLinhagem(u.especie));

// Forma efetiva simples p/ F1: formaFase ausente/1 = F1. Evoluções (F2/F3)
// mantêm a arte própria e não usam o visual do inicial.
export function ehInicialF1(u) {
  if (!u || !ehInicialComVisualNovo(u.especie)) return false;
  const forma = Math.trunc(Number(u.formaFase ?? 1));
  return !Number.isFinite(forma) || forma <= 1;
}

export const ROUPAS_INICIAIS = Object.freeze(['normal', 'gratis', 'shiny']);

// Roupa escolhida do indivíduo (vale para a linhagem toda). Sem escolha, o
// shiny veste a roupa shiny da linhagem e o resto veste a normal.
export function visualInicialDe(u) {
  const v = u?.visualInicial;
  if (v === 'normal' || v === 'gratis') return v;
  const inicial = inicialDaLinhagem(u?.especie);
  const temShiny = Boolean(inicial && VISUAIS_INICIAIS[inicial]?.shiny?.arte);
  if (v === 'shiny') return temShiny ? 'shiny' : 'normal';
  return temShiny && (u?.shiny === true || u?.brilhante === true) ? 'shiny' : 'normal';
}

// Vitrine de shiny, só para gravar vídeo e demonstrar: com
// ?vitrineShiny=Sementil,Gotalume na URL, esses iniciais F1 aparecem com a
// arte e o idle shiny próprios em toda superfície (campanha incluída).
// Só apresentação: não grava no save e não muda atributos nem chances.
// Sem o parâmetro nada muda. "todos" liga para os iniciais com arte shiny.
function lerVitrineShiny(busca) {
  try {
    const bruto = new URLSearchParams(busca || '').get('vitrineShiny');
    if (!bruto) return new Set();
    const pedidos = bruto.split(',').map((x) => x.trim().toLowerCase()).filter(Boolean);
    const todos = pedidos.includes('todos');
    return new Set(Object.keys(VISUAIS_INICIAIS).filter((especie) => VISUAIS_INICIAIS[especie].shiny?.arte
      && (todos || pedidos.includes(especie.toLowerCase()))));
  } catch {
    return new Set();
  }
}
const VITRINE_SHINY = lerVitrineShiny(globalThis.location?.search);
export const vitrineShinyDe = lerVitrineShiny;
const naVitrineShiny = (u) => Boolean(u && VITRINE_SHINY.has(u.especie));

export const ehShinyInicial = (u) => Boolean(u?.shiny === true || u?.brilhante === true || naVitrineShiny(u));

// Shiny com arte própria já tem a cor certa na arte parada: superfícies que
// mostram essa arte não aplicam o filtro de cor do brilhante por cima.
export function shinyInicialComArtePropria(u) {
  return ehInicialF1(u) && ehShinyInicial(u)
    && Boolean(VISUAIS_INICIAIS[u.especie][varianteInicialDe(u)]?.arte);
}

// Shiny com idle próprio da roupa vestida não recebe o filtro do brilhante.
// Se uma roupa shiny estiver sem idle próprio, o idle da roupa normal
// recebe o filtro, como antes.
export function shinyInicialComAssetProprio(u) {
  if (!ehInicialF1(u) || !ehShinyInicial(u)) return false;
  return Boolean(VISUAIS_INICIAIS[u.especie][varianteInicialDe(u)]?.idle);
}

// Roupa exibida na F1: a escolhida (a vitrine de vídeo força o shiny).
export function varianteInicialDe(u) {
  if (!ehInicialF1(u)) return null;
  if (naVitrineShiny(u)) return 'shiny';
  return visualInicialDe(u);
}

// Elemento que a roupa vestida dá à F1 (null = elemento natural da espécie).
export function elementoDaRoupaInicial(u) {
  // A vitrine da URL muda a arte para gravação, sem liberar elementos.
  if (!ehInicialF1(u)) return null;
  return VISUAIS_INICIAIS[u.especie][visualInicialDe(u)]?.elemento || null;
}

// Guarda-roupa da conta, por espécie inicial: normal e grátis de todos; a
// shiny depois que o jogador tiver um shiny da linhagem (fica registrada).
export function guardaRoupaInicial(save, especie) {
  const inicial = inicialDaLinhagem(especie);
  if (!inicial) return [];
  const registradas = save?.idle?.guardaRoupa?.[inicial];
  const temShinyAgora = (save?.idle?.equipe || []).some((m) => inicialDaLinhagem(m?.especie) === inicial
    && (m.shiny === true || m.brilhante === true));
  return ROUPAS_INICIAIS.filter((v) => VISUAIS_INICIAIS[inicial][v]?.arte
    && (v !== 'shiny' || temShinyAgora || (Array.isArray(registradas) && registradas.includes('shiny'))));
}

// Registra no save as roupas shiny conquistadas e converte o save antigo,
// em que o shiny sempre aparecia de shiny mesmo com outra roupa marcada.
export function normalizarGuardaRoupaInicial(save) {
  const idle = save?.idle;
  if (!idle || !Array.isArray(idle.equipe)) return false;
  let mudou = false;
  const legado = idle.guardaRoupaVersao !== 1;
  for (const m of idle.equipe) {
    const inicial = inicialDaLinhagem(m?.especie);
    if (!inicial || !(m.shiny === true || m.brilhante === true) || !VISUAIS_INICIAIS[inicial].shiny?.arte) continue;
    idle.guardaRoupa = idle.guardaRoupa && typeof idle.guardaRoupa === 'object' ? idle.guardaRoupa : {};
    const lista = Array.isArray(idle.guardaRoupa[inicial]) ? idle.guardaRoupa[inicial] : (idle.guardaRoupa[inicial] = []);
    if (!lista.includes('shiny')) { lista.push('shiny'); mudou = true; }
    if (legado && m.visualInicial !== 'shiny' && m.visualInicial !== undefined) { m.visualInicial = 'shiny'; mudou = true; }
  }
  if (legado) { idle.guardaRoupaVersao = 1; mudou = true; }
  return mudou;
}

export function dadosVarianteInicial(especie, variante) {
  return VISUAIS_INICIAIS[especie]?.[variante] || null;
}

// Arte parada do indivíduo (equipe, códex, ficha, resultado). null = usar o
// resolvedor antigo da superfície.
export function arteVisualInicial(u) {
  const variante = varianteInicialDe(u);
  if (variante) return dadosVarianteInicial(u.especie, variante)?.arte || null;
  // F2/F3: só troca a arte quando o asset alternativo da forma existir.
  if (ehLinhagemInicial(u)) return dadosVisualFormaEvoluida(u.especie, visualInicialDe(u))?.arte || null;
  return null;
}

// Idle lateral do indivíduo. Shiny sem idle próprio cai para o idle da roupa
// (o filtro azul é aplicado pela superfície, como nos demais brilhantes).
export function idleVisualInicial(u) {
  if (!ehInicialF1(u)) {
    // F2/F3: idle alternativo só quando a animação for entregue.
    return ehLinhagemInicial(u)
      ? dadosVisualFormaEvoluida(u.especie, visualInicialDe(u))?.idle || null
      : null;
  }
  const dados = dadosVarianteInicial(u.especie, varianteInicialDe(u));
  if (dados?.idle) return dados.idle;
  return dadosVarianteInicial(u.especie, 'normal')?.idle || null;
}

// Prévia da seleção/kit: variante pedida sem indivíduo (não concede shiny).
export function previaVisualInicial(especie, variante = 'normal') {
  const dados = dadosVarianteInicial(especie, variante);
  if (!dados) return null;
  const idle = dados.idle || dadosVarianteInicial(especie, 'normal')?.idle || null;
  return { ...dados, variante, idle, filtroAzul: variante === 'shiny' && !dados.idle };
}

// Troca a roupa do indivíduo. Aceita qualquer forma da linhagem inicial
// (F1, F2 ou F3): a escolha persiste no save e é aplicada onde houver
// asset da roupinha (F1); na forma evoluída sem asset próprio ela fica
// guardada, sem trocar a arte da evolução.
// Com o save, só aceita roupa liberada no guarda-roupa da espécie.
export function definirVisualInicial(u, visual, save = null) {
  if (!ehLinhagemInicial(u) || !ROUPAS_INICIAIS.includes(visual)) return false;
  if (!dadosVarianteInicial(inicialDaLinhagem(u.especie), visual)) return false;
  if (visual === 'shiny' && !guardaRoupaInicial(save, u.especie).includes('shiny')) return false;
  u.visualInicial = visual;
  return true;
}
