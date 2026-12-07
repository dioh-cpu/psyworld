// Chave reversível da Lab: desativa somente a campanha antiga e sua navegação.
export const CAMPANHA_PRINCIPAL_ATIVA = false;

// (N195) Só os modais da campanha antiga seguem legados: Diário, Mapa e
// Teleporte são usados pelo jogo vivo (Refúgio) e não podem ser bloqueados.
const MODAIS_LEGADOS = new Set(['modal-mundo', 'modal-regioes', 'modal-reinos']);
const DESTINOS_LEGADOS = new Set(['campanha', 'mundo', 'regioes', 'reinos']);

export const modalCampanhaAtivo = (id) => CAMPANHA_PRINCIPAL_ATIVA || !MODAIS_LEGADOS.has(id);
export const destinoCampanhaAtivo = (id) => CAMPANHA_PRINCIPAL_ATIVA || !DESTINOS_LEGADOS.has(id);
