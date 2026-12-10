export const TETO_NIVEL_RELIQUIA_POR_RARIDADE = {
  comum: 10,
  incomum: 20,
  rara: 30,
  epica: 50,
  lendaria: 80,
  mitica: 200,
};

export function nivelMaximoReliquia(raridade = 'comum') {
  return Object.hasOwn(TETO_NIVEL_RELIQUIA_POR_RARIDADE, raridade)
    ? TETO_NIVEL_RELIQUIA_POR_RARIDADE[raridade] : TETO_NIVEL_RELIQUIA_POR_RARIDADE.comum;
}

export const RARIDADES_ORDEM = ['comum', 'incomum', 'rara', 'epica', 'lendaria', 'mitica'];
