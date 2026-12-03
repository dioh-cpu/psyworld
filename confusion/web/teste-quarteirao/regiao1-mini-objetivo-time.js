// Requisitos de composição da 3ª estrela da Mini. Suprema exige uma ação em combate, não um slot reservado.
export function objetivoComposicaoMini(condicao) {
  if (condicao?.tipo === 'classe') return { campo: 'classe', valor: condicao.valor, minimo: condicao.minimo || 1 };
  if (condicao?.tipo === 'elemento') return { campo: 'elemento', valor: condicao.valor, minimo: condicao.minimo || 2 };
  return null;
}
