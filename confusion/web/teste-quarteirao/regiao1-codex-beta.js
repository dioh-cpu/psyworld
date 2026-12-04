// F4 que entram no Banner Semanal quando o Beta lançar (2 por semana, ciclo de 8 semanas).
// Ficam no Códex desde já como "Beta · Banner Semanal"; não entram em nenhum sorteio daqui.
const PASTA = 'assets/confusion/interface/eventos/semanal/f4';
const f4 = (nome, slug, elemento, classe, semana) => Object.freeze({ nome, slug, elemento, classe, semana, arte: `${PASTA}/${slug}.webp` });
export const F4_BETA_CODEX = Object.freeze([
  f4('Ramaprimevo', 'ramaprimevo', 'terra', 'suporte', 1),
  f4('Cabacouro-Soberano', 'cabacouro-soberano', 'planta', 'tanque', 1),
  f4('Abissarca', 'abissarca', 'agua', 'guerreiro', 2),
  f4('Alabastrarca', 'alabastrarca', 'aco', 'tanque', 2),
  f4('Eclipsarca', 'eclipsarca', 'fogo', 'tanque', 3),
  f4('Mantissarca', 'mantissarca', 'inseto', 'guerreiro', 3),
  f4('Rubrimperador', 'rubrimperador', 'dragao', 'guerreiro', 4),
  f4('Umbrossantuário', 'umbrossantuario', 'veneno', 'suporte', 4),
  f4('Orvalceleste', 'orvalceleste', 'fada', 'tanque', 5),
  f4('Velassoberano', 'velassoberano', 'eletrico', 'guerreiro', 5),
  f4('Grisabismo', 'grisabismo', 'gelo', 'tanque', 6),
  f4('Escurazenite', 'escurazenite', 'voador', 'assassino', 6),
  f4('Jaspidespota', 'jaspidespota', 'pedra', 'tanque', 7),
  f4('Brasaimperial', 'brasaimperial', 'lutador', 'guerreiro', 7),
  f4('Cacarametista', 'cacarametista', 'psiquico', 'mago', 8),
  f4('Fumecoroado', 'fumecoroado', 'fantasma', 'assassino', 8),
]);
