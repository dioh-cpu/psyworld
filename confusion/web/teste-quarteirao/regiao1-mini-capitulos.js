// Fases por capítulo (VIGENTE_CONFUSION_WAVES.md, seção 2):
// 1 = 10; 2 = 13; 3 = 15; 4 em diante = 20 (fixo).
export const FASES_POR_CAPITULO = { 1: 10, 2: 13, 3: 15 };
export function fasesDoCapitulo(capitulo) {
  const n = Math.floor(Number(capitulo) || 0);
  if (n <= 0) return 0;
  return FASES_POR_CAPITULO[n] ?? 20;
}
export function ultimaFaseDoCapitulo(capitulo) {
  return fasesDoCapitulo(capitulo);
}
// O acesso à Endless Zone vem depois da trilha regular e não libera Torre.
export function numeroFaseEscondida(capitulo) {
  return fasesDoCapitulo(capitulo) + 1;
}

// A vitória da fase final regular é a evidência disponível nos saves legados.
export function reconciliarCapitulosMini(cm) {
  const concluidos = cm.capitulosConcluidos ||= {};
  for (let cap = 1; cap <= 12; cap++) {
    if (concluidos[cap] !== true && cm.fases?.[`${cap}-${ultimaFaseDoCapitulo(cap)}`]?.vencida === true) {
      concluidos[cap] = true;
    }
  }
  return cm;
}

// Progresso da Mini também persistido pela fase nos saves anteriores ao marcador do capítulo.
export function capituloMiniConcluido(save, capitulo) {
  const cm = save?.idle?.campanhaMini;
  return cm?.capitulosConcluidos?.[capitulo] === true
    || cm?.fases?.[`${capitulo}-${ultimaFaseDoCapitulo(capitulo)}`]?.vencida === true;
}
