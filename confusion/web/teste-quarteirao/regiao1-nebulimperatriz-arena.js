// Assets de batalha do visual original. Não confundir com o vídeo de cenário do Refúgio.
const BASE = 'assets/confusion/interface/vfx/nebulimperatriz';
export const ID_VEU_ESTELAR = 'mini_suprema_nebulimperatriz';
export const ARTE_VEU_ESTELAR = Object.freeze({
  clip: `${BASE}/veu-estelar-arena.webm`, cinema: true, transparente: true, ult: true,
  duracaoMs: 7380, impactoMs: 7350,
});
export const IDLE_ESCUDO_NEBULIMPERATRIZ = `${BASE}/idle-escudo-arena.webm`;
export const temVisualOriginalNebulimperatriz = (u) =>
  u?.especie === 'Nebulimperatriz' && !u.brilhante && !u.shiny;
export const temEscudoVisualNebulimperatriz = (u, valorVisivel = u?.efeitos?.escudo?.valor) =>
  temVisualOriginalNebulimperatriz(u) && u.hp > 0 && Number(valorVisivel) > 0 &&
  u.efeitos?.escudo?.habilidade === ID_VEU_ESTELAR && u.efeitos.escudo.fonte === u.id;
