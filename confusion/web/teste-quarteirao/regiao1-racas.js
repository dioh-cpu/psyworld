// Raça é uma categoria de catálogo, não uma entrada na tabela de elementos.
// Sem palpite por elemento, banner de origem, aparência ou nome do monstro.
import { LINHAS, ESPECIES } from '../species.js';
import { CATALOGO_DINOSSAUROS } from './regiao1-dinossauros-dados.js';

export const NOMES_RACAS = Object.freeze({
  fauna: 'Fauna', dragao: 'Dragão', fada: 'Fada', dinossauro: 'Dinossauro', robo: 'Robô',
});

const linhasIniciaisFauna = new Set(['ignavor', 'vaelith', 'brotavel']);
const fauna = new Set(LINHAS.filter((l) => linhasIniciaisFauna.has(l.id))
  .flatMap((l) => [l.inicial, l.atual, l.evolucao]));
const dinossauros = new Set(CATALOGO_DINOSSAUROS.flatMap((l) => [l.nome, ...l.formas]));
const RACAS_CONFIRMADAS = Object.freeze({ Nebulimperatriz: 'fada' });

export function racaDaEspecie(especie) {
  const raca = Object.hasOwn(ESPECIES, especie) ? ESPECIES[especie]?.raca : null;
  if (raca && Object.hasOwn(NOMES_RACAS, raca)) return raca;
  if (fauna.has(especie)) return 'fauna';
  if (dinossauros.has(especie)) return 'dinossauro';
  return Object.hasOwn(RACAS_CONFIRMADAS, especie) ? RACAS_CONFIRMADAS[especie] : null;
}

// A Lab pública usa raça por padrão; outras rotas mantêm a regra publicada nelas.
export function fusaoPorRacaNaLab(local = globalThis.location) {
  return local?.origin === 'https://dioh-cpu.github.io' &&
    local?.pathname === '/psyworld/confusion/web/teste-quarteirao/regiao1.html';
}
