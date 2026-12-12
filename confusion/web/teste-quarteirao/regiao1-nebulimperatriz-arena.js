// Assets de batalha do visual original. Não confundir com o vídeo de cenário do Refúgio.
const BASE = 'assets/confusion/interface/vfx/nebulimperatriz';
export const ID_VEU_DA_RAINHA = 'veu_da_rainha';
export const BOLHA_VEU_DA_RAINHA = `${BASE}/habilidades/veu-da-rainha-bolha.webm`;
export const temBolhaVeuDaRainha = (u, valorVisivel = u?.efeitos?.escudo?.valor) =>
  u?.hp > 0 && Number(valorVisivel) > 0 && u.efeitos?.escudo?.habilidade === ID_VEU_DA_RAINHA;
export const ID_VEU_ESTELAR = 'mini_suprema_nebulimperatriz';
// noLugar: o clipe substitui o idle no mesmo quadro (mesmo tamanho visível e base),
// sem tela cheia. Vale para H1, H2 e H3. A suprema (Véu Estelar) é a única que toca
// na tela, como cinemática.
export const ARTE_VEU_ESTELAR = Object.freeze({
  clip: `${BASE}/veu-estelar-arena.webm`, cinema: true, transparente: true, ult: true,
  duracaoMs: 7380, impactoMs: 7350,
});
export const IDLE_ESCUDO_NEBULIMPERATRIZ = `${BASE}/idle-escudo-arena.webm`;
export const temVisualOriginalNebulimperatriz = (u) =>
  u?.especie === 'Nebulimperatriz' && !u.brilhante && !u.shiny;
export const temEscudoVisualNebulimperatriz = (u, valorVisivel = u?.efeitos?.escudo?.valor) =>
  temVisualOriginalNebulimperatriz(u) && u.hp > 0 && Number(valorVisivel) > 0 &&
  u.efeitos?.escudo?.habilidade === ID_VEU_ESTELAR && u.efeitos.escudo.fonte === u.id;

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

export const IDLE_SHINY_NEBULIMPERATRIZ = `${VIS}/shiny/idle-arena.webm`;

// Habilidades H1–H3 da Imperatriz: cinemática com fundo transparente (VP9 alfa,
// 512×288, som do próprio clipe). Cada visual aponta para a pasta dele; enquanto
// o visual não tiver clipes próprios, usa os da forma original (sem duplicar arquivos).
const HAB = `${BASE}/habilidades`;
export const HABILIDADES_NEBULIMPERATRIZ = Object.freeze({
  polen_errante: { arquivo: 'h1-arena.webm', duracaoMs: 8000 },
  veu_da_rainha: { arquivo: 'h2-arena.webm', duracaoMs: 7100 },
  enxame_venenoso: { arquivo: 'h3-arena.webm', duracaoMs: 7600 },
});
// Recortes dos clipes H1 e H3 (frações do quadro, medidas nos próprios vídeos).
// Ela fica no lugar do idle; o efeito sai do quadro e vai até o alvo:
// raio: o feixe se estica da boca até o alvo e a explosão nasce no alvo;
// area: o furacão nasce na frente dela e viaja até o meio do time atingido.
// efeitoS: instante do clipe em que o efeito aparece (antes disso só ela).
export const PARTES_NEBULIMPERATRIZ = Object.freeze({
  original: {
    polen_errante: { tipo: 'raio', boca: [0.5, 0.47], impacto: [0.86, 0.5], impactoIni: 0.7, efeitoS: 2.9 },
    enxame_venenoso: { tipo: 'area', corte: 0.47, base: [0.66, 0.88], efeitoS: 3.0, viagemMs: 1000 },
  },
  shiny: {
    polen_errante: { tipo: 'raio', boca: [0.63, 0.48], impacto: [0.8, 0.49], impactoIni: 0.68, efeitoS: 1.1 },
    enxame_venenoso: { tipo: 'area', corte: 0.48, base: [0.73, 0.9], efeitoS: 2.7, viagemMs: 1000 },
  },
});
// Visuais que já têm clipes próprios em habilidades/visual-N/ (preencher ao subir).
export const VISUAIS_COM_HABILIDADES = new Set([]);
export function arteHabilidadeNebulimperatriz(especie, habId, visual = 0) {
  if (especie !== 'Nebulimperatriz') return null;
  if (visual === null) {
    const v = {
      polen_errante: ['h1', 7936], veu_da_rainha: ['h2', 10027],
      enxame_venenoso: ['h3', 7936], [ID_VEU_ESTELAR]: ['suprema', 10000],
    }[habId];
    if (!v) return null;
    // A suprema é a única que toca na tela; H1, H2 e H3 tocam no lugar do idle.
    const suprema = habId === ID_VEU_ESTELAR;
    const partes = PARTES_NEBULIMPERATRIZ.shiny[habId];
    return { clip: `${HAB}/shiny/${v[0]}-arena.webm`, cinema: true, transparente: true,
      ...(suprema ? {} : { noLugar: true }), ...(partes ? { partes } : {}), ult: suprema, duracaoMs: v[1], impactoMs: v[1] - 200 };
  }
  const h = HABILIDADES_NEBULIMPERATRIZ[habId];
  if (!h) return null;
  const v = visualNebulimperatriz({ visualNebulimperatriz: visual });
  const pasta = v && VISUAIS_COM_HABILIDADES.has(v) ? `visual-${v}` : 'original';
  // Os clipes da forma original entram e saem com 4–6 quadros de esmaecimento.
  // Tocamos só o trecho opaco para a troca com o idle não piscar.
  const partes = pasta === 'original' ? PARTES_NEBULIMPERATRIZ.original[habId] : null;
  return { clip: `${HAB}/${pasta}/${h.arquivo}`, cinema: true, transparente: true, noLugar: true, ...(partes ? { partes } : {}),
    corteInicioS: 0.21, corteFimS: 0.3, duracaoMs: h.duracaoMs - 510, impactoMs: h.duracaoMs - 710 };
}
