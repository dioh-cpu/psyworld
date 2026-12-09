import { ICONES_PERFIL_POR_ID } from './regiao1-perfil-regras.js';

export const AVATAR_PADRAO = '../../../assets/confusion/interface/descanso-v1/avatar-azazel.webp';
const AVATAR_ICONE_170 = {
  padrao: AVATAR_PADRAO,
  'icone-tiranox': '../../../assets/confusion/interface/passe-dinossauros-v2/icones/tiranox.png',
  'icone-tricerax': '../../../assets/confusion/interface/passe-dinossauros-v2/icones/tricerax.png',
  'icone-veloxar': '../../../assets/confusion/interface/passe-dinossauros-v2/icones/veloxar.png',
  'icone-pteronox': '../../../assets/confusion/interface/passe-dinossauros-v2/icones/pteronox.png',
};
export const srcIconePerfil = (ic) => AVATAR_ICONE_170[ic.id] || (ic.arq ? `../../../${ic.arq}` : AVATAR_PADRAO);

export const temFotoAprovada = pf => Boolean(pf.foto?.status === 'aprovada' && pf.foto.url);
export const usaFotoAprovada = pf => pf.retrato !== 'icone' && temFotoAprovada(pf);

// O mesmo retrato aprovado ou ícone equipado é usado no Refúgio e no Domador.
export function imagemAtivaPerfil(save) {
  const pf = save?.idle?.jogador?.perfil || {};
  if (usaFotoAprovada(pf)) return pf.foto.url;
  return srcIconePerfil(ICONES_PERFIL_POR_ID[pf.icone] || ICONES_PERFIL_POR_ID.padrao);
}
