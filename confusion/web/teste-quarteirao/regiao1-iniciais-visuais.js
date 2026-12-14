// Visuais novos dos iniciais (F1): normal, roupa gratuita e shiny.
// Só apresentação: não muda atributos, chances, kit nem balanceamento.
// O indivíduo guarda a roupa em `visualInicial` ('normal' | 'gratis');
// save antigo sem o campo (ou com valor inválido) cai para normal.
// Shiny continua sendo a propriedade rara (`shiny`/`brilhante`): quando há
// asset próprio ele vence a roupa e não recebe filtro de cor por cima.
const ARTE = 'assets/confusion/interface/iniciais-novos';
const ANIM = 'assets/confusion/animacoes';

export const VISUAIS_INICIAIS = Object.freeze({
  Brasinha: Object.freeze({
    normal: Object.freeze({
      rotulo: 'Normal',
      arte: `${ARTE}/brasinha-normal.webp`,
      idle: `${ANIM}/brasinha-f1/idle-normal-lateral-20261209.webm`,
    }),
    gratis: Object.freeze({
      rotulo: 'Grátis · Alternativa roxa',
      arte: `${ARTE}/brasinha-gratis.webp`,
      idle: `${ANIM}/brasinha-f1/idle-gratis-lateral.webm`,
    }),
    // Shiny azul: só existe a arte parada aprovada; o idle shiny ainda não
    // foi entregue. Na batalha ele usa o idle da roupa com a paleta azul do
    // filtro brilhante até o idle próprio chegar (não inventar asset).
    shiny: Object.freeze({
      rotulo: 'Shiny azul',
      arte: `${ARTE}/brasinha-shiny.webp`,
      idle: null,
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
      arte: `${ARTE}/sementil-gratis.webp`,
      idle: `${ANIM}/sementil-f1/idle-gratis-lateral.webm`,
    }),
    // Shiny roxinho tem arte e idle próprios (recorte do vídeo aprovado):
    // vence a roupa e não recebe filtro de cor por cima.
    shiny: Object.freeze({
      rotulo: 'Shiny roxinho',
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
      arte: `${ARTE}/gotalume-gratis.webp`,
      idle: `${ANIM}/gotalume-f1/idle-gratis-lateral.webm`,
    }),
    // Shiny roxo tem arte e idle próprios: vence a roupa, sem filtro.
    shiny: Object.freeze({
      rotulo: 'Shiny roxo',
      arte: `${ARTE}/gotalume-shiny.webp`,
      idle: `${ANIM}/gotalume-f1/idle-shiny-lateral.webm`,
    }),
  }),
});

export const ehInicialComVisualNovo = (especie) => Object.hasOwn(VISUAIS_INICIAIS, especie || '');

// Forma efetiva simples p/ F1: formaFase ausente/1 = F1. Evoluções (F2/F3)
// mantêm a arte própria e não usam o visual do inicial.
export function ehInicialF1(u) {
  if (!u || !ehInicialComVisualNovo(u.especie)) return false;
  const forma = Math.trunc(Number(u.formaFase ?? 1));
  return !Number.isFinite(forma) || forma <= 1;
}

export function visualInicialDe(u) {
  return u?.visualInicial === 'gratis' ? 'gratis' : 'normal';
}

export const ehShinyInicial = (u) => Boolean(u?.shiny === true || u?.brilhante === true);

// Shiny com arte própria já tem a cor certa na arte parada: superfícies que
// mostram essa arte não aplicam o filtro de cor do brilhante por cima.
export function shinyInicialComArtePropria(u) {
  return ehInicialF1(u) && ehShinyInicial(u)
    && Boolean(VISUAIS_INICIAIS[u.especie].shiny?.arte);
}

// Shiny com idle próprio não recebe o filtro de cor do brilhante.
export function shinyInicialComAssetProprio(u) {
  return ehInicialF1(u) && ehShinyInicial(u)
    && Boolean(VISUAIS_INICIAIS[u.especie].shiny?.idle);
}

// Variante exibida: shiny vence a roupa quando tem arte própria.
export function varianteInicialDe(u) {
  if (!ehInicialF1(u)) return null;
  if (ehShinyInicial(u) && VISUAIS_INICIAIS[u.especie].shiny?.arte) return 'shiny';
  return visualInicialDe(u);
}

export function dadosVarianteInicial(especie, variante) {
  return VISUAIS_INICIAIS[especie]?.[variante] || null;
}

// Arte parada do indivíduo (equipe, códex, ficha, resultado). null = usar o
// resolvedor antigo da superfície.
export function arteVisualInicial(u) {
  const variante = varianteInicialDe(u);
  return variante ? dadosVarianteInicial(u.especie, variante)?.arte || null : null;
}

// Idle lateral do indivíduo. Shiny sem idle próprio cai para o idle da roupa
// (o filtro azul é aplicado pela superfície, como nos demais brilhantes).
export function idleVisualInicial(u) {
  if (!ehInicialF1(u)) return null;
  const dados = dadosVarianteInicial(u.especie, varianteInicialDe(u));
  if (dados?.idle) return dados.idle;
  return dadosVarianteInicial(u.especie, visualInicialDe(u))?.idle || null;
}

// Prévia da seleção/kit: variante pedida sem indivíduo (não concede shiny).
export function previaVisualInicial(especie, variante = 'normal') {
  const dados = dadosVarianteInicial(especie, variante);
  if (!dados) return null;
  const idle = dados.idle || dadosVarianteInicial(especie, 'normal')?.idle || null;
  return { ...dados, variante, idle, filtroAzul: variante === 'shiny' && !dados.idle };
}

// Troca a roupa do indivíduo. Só aceita variante conhecida da espécie.
export function definirVisualInicial(u, visual) {
  if (!ehInicialF1(u) || !['normal', 'gratis'].includes(visual)) return false;
  if (!dadosVarianteInicial(u.especie, visual)) return false;
  u.visualInicial = visual;
  return true;
}
