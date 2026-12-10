import { MUTACAO_CFG } from './regiao1-mutacao-regras.js';

// Taxas naturais de T5, antes dos contadores de garantia. Configurar uma
// cadência aqui não cria seu elenco, seus tickets ou um botão de invocação.
export const CHANCE_T5_BANNER_PCT = Object.freeze({
  permanente: 5,
  semanal: 4,
  quinzenal: 3,
  mensal: 2,
  sazonal: 4,
});

// Chance de T6 no sorteio por cadência (fonte única). Semanal = destaque 1%
// da tabela do semanal; sazonal = novo roll de tier 6 (decisão do João
// 2026-12-07); as demais cadências não têm T6 no sorteio.
export const CHANCE_T6_BANNER_PCT = Object.freeze({
  permanente: 0,
  semanal: 1,
  quinzenal: 0,
  mensal: 0,
  sazonal: 1,
});

export const CHANCE_OVO_BRILHANTE_PERMANENTE = 0.0037;

export const rotuloChanceBrilhanteBanner = () =>
  `${(MUTACAO_CFG.chancesShiny.banner * 100).toLocaleString('pt-BR', { maximumFractionDigits: 4 })}% por invocação de vir Brilhante · chance independente do tier`;
