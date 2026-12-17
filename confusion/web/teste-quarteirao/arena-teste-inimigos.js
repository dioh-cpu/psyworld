// Inimigos da Arena de Teste: só Oníricos com idle animado, para a arena
// nunca mostrar figura parada. Os iniciais entram com a roupa (arte, idle,
// elemento e cor das habilidades) e sem a troca de espécie da Região 1.
const CANDIDATOS = Object.freeze([
  ['Brasinha', 9, 'gratis'],
  ['Gotalume', 10, 'gratis'],
  ['Brasinha', 9, 'shiny'],
  ['Gotalume', 10, 'shiny'],
  ['Peninha', 10, null],
]);

export function inimigosAnimadosDaArena(especieAliado, visualAliado = null) {
  const mesmoVisual = ([especie, , visual]) => especie === especieAliado
    && (visual || 'normal') === (visualAliado || 'normal');
  return CANDIDATOS.filter((c) => !mesmoVisual(c)).slice(0, 4).map(([especie, nivel, visual]) => (visual
    ? [especie, nivel, undefined, { especieFixa: true, visualInicial: visual }]
    : [especie, nivel]));
}
