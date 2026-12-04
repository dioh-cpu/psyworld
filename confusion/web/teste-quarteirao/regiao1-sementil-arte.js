// O idle lateral remasterizado já olha à direita. Ambos os WebP têm
// o enquadramento comum de todo o loop, sem cortar a silhueta em movimento.
const PASTA_IDLE_SEMENTIL_F1 = 'assets/confusion/animacoes/sementil-f1/';
export const ARTE_PERFIL_SEMENTIL_F1 = `${PASTA_IDLE_SEMENTIL_F1}arena-idle-rest.webp`;
export const ARTE_IDLE_SEMENTIL_F1 = `${PASTA_IDLE_SEMENTIL_F1}arena-idle-loop.webp`;

export function arteSementilF1({ animar = true, reduzirMovimento = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches } = {}) {
  return animar && !reduzirMovimento ? ARTE_IDLE_SEMENTIL_F1 : ARTE_PERFIL_SEMENTIL_F1;
}
