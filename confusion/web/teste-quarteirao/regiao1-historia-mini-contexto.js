import { ARTE_DA_ESPECIE, LINHAS } from '../species.js';

export function contextoHistoriaMini(save, doc = globalThis.document) {
  const inicial = save?.conta?.inicial;
  const linha = LINHAS.find(l => [l.id, l.inicial, l.atual, l.evolucao].includes(inicial));
  const membros = Array.isArray(save?.idle?.equipe) ? save.idle.equipe : [];
  const membro = membros.find(m => m?.inicial === true && (!linha || [linha.inicial, linha.atual, linha.evolucao].includes(m.especie)));
  const base = linha ?? LINHAS.find(l => [l.inicial, l.atual, l.evolucao].includes(membro?.especie));
  const retrato = membro && ARTE_DA_ESPECIE[membro.especie];
  const dono = doc?.querySelector?.('[data-refugio] .ref-perfil img') || doc?.querySelector?.('#jog-avatar');
  return {
    starter: membro && base ? { nome: membro.especie, base: base.inicial, retrato: retrato ? `../../../${retrato}` : '' } : null,
    retratoDomador: dono?.currentSrc || dono?.getAttribute?.('src') || '',
  };
}
