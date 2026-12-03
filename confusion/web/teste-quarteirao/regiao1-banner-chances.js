import { MUTACAO_CFG } from './regiao1-mutacao-regras.js';

// Taxas naturais de T5, antes dos contadores de garantia. Configurar uma
// cadência aqui não cria seu elenco, seus tickets ou um botão de invocação.
export const CHANCE_T5_BANNER_PCT = Object.freeze({
  permanente: 5,
  semanal: 4,
  quinzenal: 3,
  mensal: 2,
  sazonal: 1,
});

export const rotuloChanceBrilhanteBanner = () =>
  `${(MUTACAO_CFG.chancesShiny.banner * 100).toLocaleString('pt-BR', { maximumFractionDigits: 4 })}% por invocação de vir Brilhante · chance independente do tier`;
