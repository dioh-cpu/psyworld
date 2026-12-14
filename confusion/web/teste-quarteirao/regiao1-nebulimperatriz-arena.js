// Assets de batalha do visual original. Não confundir com o vídeo de cenário do Refúgio.
const BASE = 'assets/confusion/interface/vfx/nebulimperatriz';
export const ID_VEU_DA_RAINHA = 'veu_da_rainha';
export const BOLHA_VEU_DA_RAINHA = `${BASE}/habilidades/veu-da-rainha-bolha.webm`;
export const temBolhaVeuDaRainha = (u, valorVisivel = u?.efeitos?.escudo?.valor) =>
  u?.hp > 0 && Number(valorVisivel) > 0 && (u.especie === 'Nebulimperatriz'
    ? !temVisualOriginalNebulimperatriz(u)
    : u.efeitos?.escudo?.habilidade === ID_VEU_DA_RAINHA);
// Falha ao carregar/tocar a bolha (rede, play recusado, alfa não decodificado)
// não pode matar a bolha pelo resto do escudo: o estado é limpo e pintar tenta
// de novo, até um teto por escudo para não insistir num decodificador sem alfa.
export const MAX_TENTATIVAS_BOLHA_VEU_DA_RAINHA = 3;
// O teto expira: três timeouts transitórios no começo (rede lenta, troca de
// aba) não podem deixar a bolha invisível pelo resto do escudo, que dura até
// ser quebrado. Expirado o prazo da última falha, pintar tenta de novo com o
// contador zerado; falhar de novo renova. Mesmo prazo do idle e dos clipes.
export const PRAZO_TENTATIVAS_BOLHA_VEU_DA_RAINHA_MS = 60000;
export const podeCriarBolhaVeuDaRainha = (n, agora = Date.now()) =>
  !n?.bolhaH2 && ((n?.bolhaH2Tentativas || 0) < MAX_TENTATIVAS_BOLHA_VEU_DA_RAINHA ||
    (n?.bolhaH2UltimaFalhaEm != null &&
      agora - n.bolhaH2UltimaFalhaEm >= PRAZO_TENTATIVAS_BOLHA_VEU_DA_RAINHA_MS));
// Carregamento travado (sem error, sem loadeddata, play() pendente) também
// é falha: sem prazo, n.bolhaH2 ficava ocupado e a bolha invisível pelo
// resto do escudo. Mesmo prazo de carregarVideo no VFX.
export const PRAZO_BOLHA_VEU_DA_RAINHA_MS = 2500;
// H1/H3 são WebM com alfa sobre o campo: decodificador que descarta o alfa
// mostraria um retângulo preto viajando pela arena. Sem alfa confirmado, o
// efeito cai na coreografia Canvas (o som do clipe continua), como já fazem
// H2/Suprema, o idle e a bolha do Véu da Rainha.
export const podeMostrarEfeitoVideoNebulimperatriz = ({ efeitoVideo, reduzido, tocando, fundoTransparente } = {}) =>
  Boolean(efeitoVideo && !reduzido && tocando && fundoTransparente);
export const ID_VEU_ESTELAR = 'mini_suprema_nebulimperatriz';
// Suprema e H2 são vídeo dela mesma (personagem visível no clipe, sem sair do
// lugar e sem efeito Canvas por cima); só H1 e H3 são efeito no campo com o
// idle visível.
export const ARTE_VEU_ESTELAR = Object.freeze({
  clip: `${BASE}/veu-estelar-arena.webm`, cinema: true, transparente: true, ult: true,
  duracaoMs: 7380, impactoMs: 7350,
});
export const IDLE_ESCUDO_NEBULIMPERATRIZ = `${BASE}/idle-escudo-arena.webm`;
export const temVisualOriginalNebulimperatriz = (u) =>
  u?.especie === 'Nebulimperatriz' && !u.brilhante && !u.shiny;
// A barra visível já inclui absorção e substituição do escudo. A original
// usa um único idle com escudo e a shiny mantém sua paleta sob a bolha.
export const temEscudoVisualNebulimperatriz = (u, valorVisivel = u?.efeitos?.escudo?.valor) =>
  temVisualOriginalNebulimperatriz(u) && u.hp > 0 && Number(valorVisivel) > 0;

// Visuais da Nebulimperatriz (só aparência; não mudam atributos nem kit).
// 0 = forma base; 1–6 = visuais extras. Cada um tem idle sem escudo e, nos
// extras, idle com o escudo da Suprema. O jogador escolhe em `u.visualNebulimperatriz`.
const VIS = `${BASE}/visuais`;
const caixa = (t, r, b, l) => `inset(${t}% ${r}% ${b}% ${l}%)`;
export const VISUAIS_NEBULIMPERATRIZ = Object.freeze([
  { id: 0, nome: 'Original', idle: `${VIS}/original/idle-arena.webm`, caixaIdle: caixa(7.1, 17.7, 9.3, 14.1),
    idleEscudo: IDLE_ESCUDO_NEBULIMPERATRIZ, caixaEscudo: caixa(4.5, 16, 8.5, 14) },
  { id: 1, nome: 'Aurora Rosa', idle: `${VIS}/visual-1/idle-arena.webm`, caixaIdle: caixa(6.5, 17.5, 4.9, 12.3),
    idleEscudo: `${VIS}/visual-1/idle-escudo-arena.webm`, caixaEscudo: caixa(5.9, 17.7, 5.9, 13.9) },
  { id: 2, nome: 'Brasa Rubra', idle: `${VIS}/visual-2/idle-arena.webm`, caixaIdle: caixa(6.8, 17.7, 3.4, 12.7),
    idleEscudo: `${VIS}/visual-2/idle-escudo-arena.webm`, caixaEscudo: caixa(5.9, 17.7, 5.6, 13.5) },
  { id: 3, nome: 'Ametista', idle: `${VIS}/visual-3/idle-arena.webm`, caixaIdle: caixa(6.5, 17.5, 3.4, 12.2),
    idleEscudo: `${VIS}/visual-3/idle-escudo-arena.webm`, caixaEscudo: caixa(5.9, 17.7, 5.6, 13.7) },
  { id: 4, nome: 'Brisa Menta', idle: `${VIS}/visual-4/idle-arena.webm`, caixaIdle: caixa(6.5, 17.7, 4.9, 12.7),
    idleEscudo: `${VIS}/visual-4/idle-escudo-arena.webm`, caixaEscudo: caixa(5.9, 17.7, 5.9, 13.9) },
  { id: 5, nome: 'Galáxia', idle: `${VIS}/visual-5/idle-arena.webm`, caixaIdle: caixa(6.2, 17.2, 3.5, 11.6),
    idleEscudo: `${VIS}/visual-5/idle-escudo-arena.webm`, caixaEscudo: caixa(5.9, 17.7, 5.9, 13.7) },
  { id: 6, nome: 'Orquídea', idle: `${VIS}/visual-6/idle-arena.webm`, caixaIdle: caixa(6.5, 17.5, 3.7, 12.2),
    idleEscudo: `${VIS}/visual-6/idle-escudo-arena.webm`, caixaEscudo: caixa(5.9, 17.7, 5.9, 13.9) },
].map(Object.freeze));
export function visualNebulimperatriz(u) {
  const v = Math.trunc(Number(u?.visualNebulimperatriz ?? u?.visual ?? 0));
  return Number.isFinite(v) && v >= 0 && v < VISUAIS_NEBULIMPERATRIZ.length ? v : 0;
}
export const dadosVisualNebulimperatriz = (v) => VISUAIS_NEBULIMPERATRIZ[visualNebulimperatriz({ visualNebulimperatriz: v })];

// O pintar() sincroniza o idle quando o escudo liga/desliga
// (só visual original tem idle-escudo) OU quando o loop caiu — e o loop
// caído vale também para a shiny: sem isso, uma falha transitória no idle
// shiny deixava a arte parada pelo resto da batalha, sem retry.
export const deveSincronizarIdleNebulimperatriz = ({ especie, original, escudoAtivo, escudoAnterior, loopAtivo } = {}) =>
  especie === 'Nebulimperatriz' &&
  ((original && escudoAtivo !== Boolean(escudoAnterior)) || !loopAtivo);

export const IDLE_SHINY_NEBULIMPERATRIZ = `${VIS}/shiny/idle-arena.webm`;

// Habilidades H1–H3 da Imperatriz: cinemática com fundo transparente (VP9 alfa,
// 512×288, som do próprio clipe). Cada visual aponta para a pasta dele; enquanto
// o visual não tiver clipes próprios, usa os da forma original (sem duplicar arquivos).
const HAB = `${BASE}/habilidades`;
export const HABILIDADES_NEBULIMPERATRIZ = Object.freeze({
  // H1 multi-hit: 5 hits durante o efeito + explosão em área (último tempo).
  polen_errante: { arquivo: 'h1-arena.webm', duracaoMs: 8000, efeitoVideo: true, corteFeixe: true,
    impactosMs: [3200, 3900, 4600, 5300, 6000, 6700],
    impactosMsShiny: [3500, 4000, 4500, 5000, 5500, 6200], duracaoMsShiny: 7858 },
  veu_da_rainha: { arquivo: 'h2-arena.webm', duracaoMs: 7100 },
  // H3 multi-hit em área: furacão 3 hits de 1 em 1 s + dispersão das borboletas
  // (5 hits curtos). Furacão ampliado na arena (escalaEfeito).
  enxame_venenoso: { arquivo: 'h3-arena.webm', duracaoMs: 7600, efeitoVideo: true, escalaEfeito: 1.12, percorreInimigos: true,
    impactosMs: [3800, 4800, 5800, 6300, 6550, 6800, 7050, 7300],
    impactosMsShiny: [3500, 4500, 5500, 6000, 6300, 6600, 6900, 7200], duracaoMsShiny: 8000 },
});
// Visuais que já têm clipes próprios em habilidades/visual-N/ (preencher ao subir).
export const VISUAIS_COM_HABILIDADES = new Set([]);
// Cores dos efeitos isolados nos WebM, independentes da cor do corpo.
const PALETAS = {
  polen_errante: [['#cca1ff', '#ffe2ff'], ['#ffbccc', '#b4fff2', '#fff0bb']],
  veu_da_rainha: [['#78ebba', '#d7ffef'], ['#a3f4ef', '#efceff']],
  enxame_venenoso: [['#65c877', '#ceafff', '#d3ffdf'], ['#ffbcca', '#a1efdb', '#d7bfff', '#ffe5ad']],
  [ID_VEU_ESTELAR]: [['#bd83ff', '#88ffea'], ['#eedbff', '#fff3f8']],
};
export function coresNebulimperatriz(id, visual) {
  return PALETAS[id][visual === null ? 1 : 0];
}
export function arteHabilidadeNebulimperatriz(especie, habId, visual = 0) {
  if (especie !== 'Nebulimperatriz') return null;
  if (visual === null) {
    const v = {
      polen_errante: ['h1', 7936], veu_da_rainha: ['h2', 10027],
      enxame_venenoso: ['h3', 7936], [ID_VEU_ESTELAR]: ['suprema', 10000],
    }[habId];
    if (!v) return null;
    const h = HABILIDADES_NEBULIMPERATRIZ[habId];
    return { clip: `${HAB}/shiny/${v[0]}-arena.webm`, cinema: true, transparente: true,
      ...(habId === ID_VEU_ESTELAR || habId === ID_VEU_DA_RAINHA ? {} : { efeitoNoCampo: true }),
      efeitoVideo: Boolean(h?.efeitoVideo), escalaEfeito: h?.escalaEfeito,
      corteFeixe: Boolean(h?.corteFeixe), percorreInimigos: Boolean(h?.percorreInimigos),
      ult: habId === ID_VEU_ESTELAR, duracaoMs: h?.duracaoMsShiny ?? v[1],
      impactoMs: h?.impactoMs ?? v[1] - 200,
      impactosMs: h?.impactosMsShiny ?? h?.impactosMs };
  }
  const h = HABILIDADES_NEBULIMPERATRIZ[habId];
  if (!h) return null;
  const v = visualNebulimperatriz({ visualNebulimperatriz: visual });
  const pasta = v && VISUAIS_COM_HABILIDADES.has(v) ? `visual-${v}` : 'original';
  return { clip: `${HAB}/${pasta}/${h.arquivo}`, cinema: true, transparente: true,
    ...(habId === ID_VEU_DA_RAINHA ? {} : { efeitoNoCampo: true }),
    efeitoVideo: Boolean(h.efeitoVideo), escalaEfeito: h.escalaEfeito,
    corteFeixe: Boolean(h.corteFeixe), percorreInimigos: Boolean(h.percorreInimigos),
    duracaoMs: h.duracaoMs, impactoMs: h.impactoMs ?? h.duracaoMs - 200, impactosMs: h.impactosMs };
}
