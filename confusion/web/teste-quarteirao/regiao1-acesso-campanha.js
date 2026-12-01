// Chave reversível da Lab: desativa somente a campanha antiga e sua navegação.
export const CAMPANHA_PRINCIPAL_ATIVA = false;

const MODAIS_LEGADOS = new Set(['modal-diario', 'modal-mapa', 'modal-mundo', 'modal-regioes', 'modal-reinos', 'modal-teleporte']);
const DESTINOS_LEGADOS = new Set(['campanha', 'mundo', 'regioes', 'reinos']);

export const modalCampanhaAtivo = (id) => CAMPANHA_PRINCIPAL_ATIVA || !MODAIS_LEGADOS.has(id);
export const destinoCampanhaAtivo = (id) => CAMPANHA_PRINCIPAL_ATIVA || !DESTINOS_LEGADOS.has(id);
