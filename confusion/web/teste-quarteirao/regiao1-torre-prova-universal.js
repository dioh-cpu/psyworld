// Modelo da prova isolada. Nenhuma Torre existente usa estes andares por padrão.
import {
  creditarFragmentosArmaUniversais,
  resgatarArmaComFragmentosUniversais,
} from './regiao1-fragmentos-armas-universais.js';

export const CUSTO_PROVISORIO_ARMA_UNIVERSAL = 10;
export const ANDARES_PROVA_UNIVERSAL = Object.freeze(
  [0.003, 0.005, 0.01, 0.015, 0.02, 0.03, 0.04, 0.05, 0.06, 0.07].map((chance, i) =>
    Object.freeze({ andar: i + 1, nivel: 60 + i * 10, chefe: i === 9, chance, quantidade: 1 })),
);

export function dadosAndarProvaUniversal(andar) {
  return Number.isInteger(andar) ? ANDARES_PROVA_UNIVERSAL[andar - 1] ?? null : null;
}

// Chamar somente após validar o ingresso, em liquidação síncrona e antes de
// gravar o identificador de pagamento no MESMO save. Não decide progressão,
// ingresso, prêmios normais ou duplicidade: usa o ledger de batalha do chamador.
export function sortearFragmentoVitoriaProvaUniversal(save, andar, {
  piloto = false, venceu = false, fugiu = false, jaPago = false, rng = Math.random,
} = {}) {
  const def = dadosAndarProvaUniversal(andar);
  if (piloto !== true || venceu !== true || fugiu || jaPago || !def) return { ok: true, quantidade: 0 };
  const roll = rng();
  if (!Number.isFinite(roll) || roll < 0 || roll >= 1) return { ok: false, motivo: 'Sorteio inválido.' };
  if (roll >= def.chance) return { ok: true, quantidade: 0 };
  return creditarFragmentosArmaUniversais(save, def.quantidade);
}

export function resgatarArmaProvaUniversal(save, especieFinal, { piloto = false, custo = CUSTO_PROVISORIO_ARMA_UNIVERSAL } = {}) {
  if (piloto !== true) return { ok: false, motivo: 'O resgate universal ainda não está ativo.' };
  return resgatarArmaComFragmentosUniversais(save, especieFinal, { custo });
}
