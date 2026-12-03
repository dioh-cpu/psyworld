// Invocação regular de relíquias por Ouro, independente dos Calabouços.
import { CALABOUCOS_CATALOGO } from './regiao1-calaboucos-regras.js';
import { RELIQUIAS_CFG, gerarReliquia, reliquiasDe } from './regiao1-reliquias-regras.js';

export const BANNER_RELIQUIAS_OURO = Object.freeze({
  preco: 50_000,
  quantidade: 10,
  chances: Object.freeze({ comum: 60, incomum: 30, rara: 10 }),
});
export const ELEMENTOS_BANNER_RELIQUIAS_OURO = Object.freeze(
  [...new Set(CALABOUCOS_CATALOGO.flatMap(c => c.elementos))],
);

export function sortearRaridadeReliquiaOuro(rng = Math.random) {
  const rolagem = rng();
  let limite = 0;
  for (const [raridade, peso] of Object.entries(BANNER_RELIQUIAS_OURO.chances)) {
    limite += peso;
    if (rolagem < limite / 100) return raridade;
  }
  return 'rara'; // RNG padrão nunca chega a 1.
}

export function estadoBannerReliquiasOuro(save) {
  const rel = save?.idle?.reliquias;
  const capacidade = Math.max(RELIQUIAS_CFG.capacidadeBase, Math.min(RELIQUIAS_CFG.capacidadeMax, Math.floor(Number(rel?.capacidade) || RELIQUIAS_CFG.capacidadeBase)));
  const vagas = Math.max(0, capacidade - (rel?.bolsa?.length || 0));
  const ouro = Math.max(0, Math.floor(Number(save?.recompensas?.gold) || 0));
  const { preco, quantidade } = BANNER_RELIQUIAS_OURO;
  const motivo = vagas < quantidade ? `Você precisa de ${quantidade} vagas livres na Bolsa de Relíquias.`
    : ouro < preco ? 'Ouro insuficiente.' : null;
  return { ok: !motivo, motivo, vagas, ouro };
}

export function invocarReliquiasOuro(save, { rng = Math.random } = {}) {
  const estado = estadoBannerReliquiasOuro(save);
  if (!estado.ok) return estado;
  const { quantidade, preco } = BANNER_RELIQUIAS_OURO;
  const bolsaAntes = save.idle?.reliquias?.bolsa || [];
  const emUso = new Set(bolsaAntes.map(it => it.id));
  let seq = Math.max(bolsaAntes.length, Math.floor(Number(save.idle?.reliquias?.seq) || 0));
  const reliquias = [];
  // Gerar todo o lote antes de debitar ou tocar na bolsa.
  for (let i = 0; i < quantidade; i++) {
    const pool = ELEMENTOS_BANNER_RELIQUIAS_OURO;
    const elemento = pool[Math.min(pool.length - 1, Math.floor(rng() * pool.length))];
    const raridade = sortearRaridadeReliquiaOuro(rng);
    do { seq++; } while (emUso.has(`rel_${seq}`));
    reliquias.push(gerarReliquia({ id: `rel_${seq}`, elemento, raridade, fonte: 'banner-reliquias-ouro', rng }));
  }
  const rel = reliquiasDe(save);
  rel.bolsa.push(...reliquias);
  rel.seq = seq;
  save.recompensas.gold = estado.ouro - preco;
  return { ok: true, reliquias, ouroRestante: save.recompensas.gold };
}
