import { CHEFES_REVANCHE_CATALOGO } from './regiao1-revanche-regras.js';

const nomePorDrop = new Map(Object.values(CHEFES_REVANCHE_CATALOGO)
  .flatMap(({ dropsExclusivos }) => dropsExclusivos.map(({ id, nome }) => [id, nome])));

export function itensExclusivosChefeMochila(estoque) {
  return Object.entries(estoque || {})
    .filter(([, qtd]) => qtd > 0)
    .map(([id, qtd]) => ({ nome: nomePorDrop.get(id) || `Item legado (${id})`, qtd }));
}
