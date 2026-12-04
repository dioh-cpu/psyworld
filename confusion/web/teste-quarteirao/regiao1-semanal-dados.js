// Banner Semanal e Evento da Semana: dados configuráveis (sem DOM, sem regras).
// Toda semana entram 3 F4: 1 de Luz ou de Trevas (alternando a cada semana, só no banner)
// e 2 de elementos comuns. Os elementos comuns não se repetem dentro do ciclo do calendário.
// A semana vira junto com as missões semanais: quinta-feira 00:00 UTC.
import { CHANCE_T5_BANNER_PCT } from './regiao1-banner-chances.js';

export const SEMANA_MS = 7 * 86_400_000;
const PASTA = 'assets/confusion/interface/eventos/semanal/f4';

export const SEMANAL_CFG = Object.freeze({
  id: 'semanal',
  nome: 'Banner Semanal',
  // Primeira semana do calendário (início de semana UTC). As semanas seguintes giram em ciclo.
  inicio: '2026-12-03',
  chanceT5Pct: CHANCE_T5_BANNER_PCT.semanal,
  chancesPct: Object.freeze({ comum: 100 - 22 - 7 - CHANCE_T5_BANNER_PCT.semanal, rara: 22, epica: 7, lendaria: CHANCE_T5_BANNER_PCT.semanal }),
  // Contadores da semana: zeram quando a semana vira.
  garantias: Object.freeze({ rara: 10, epica: 30, lendaria: 50 }),
  // Convidados do Banner Permanente que entram na semana (por raridade).
  convidados: Object.freeze({ comum: 6, rara: 4, epica: 2 }),
});

// F4 do estoque atual. `elemento`, `classe` e `habilidades` valem só para estas formas exclusivas.
// As três primeiras habilidades formam o kit de batalha; a quarta fica na Ficha.
const f4 = (especie, slug, colecao, elemento, classe, habilidades) => Object.freeze({ especie, slug, colecao, elemento, classe, habilidades: Object.freeze(habilidades), arte: `${PASTA}/${slug}.webp` });
export const F4_SEMANAIS = Object.freeze([
  f4('Zênit de Safira', 'zenit-de-safira', 'dragoes', 'luz', 'mago', ['Feixe Prismático', 'Halo do Zênit', 'Decreto Estelar', 'Véu de Safira']),
  f4('Noctissangue', 'noctissangue', 'halloween', 'trevas', 'assassino', ['Presa Umbral', 'Lâmina da Lua Rubra', 'Manto Carmesim', 'Eclipse Sangrento']),
  f4('Vitrieclipse', 'vitrieclipse', 'dinossauros', 'luz', 'assassino', ['Garra de Vitral', 'Reflexo Cortante', 'Clarão do Eclipse', 'Miragem Prismática']),
  f4('Catedralis', 'catedralis', 'halloween', 'trevas', 'mago', ['Dobre Umbral', 'Vitral Profano', 'Eco da Nave Sombria', 'Dobre do Campanário']),
  f4('Selenimperatriz', 'selenimperatriz', 'dragoes', 'luz', 'suporte', ['Halo Prateado', 'Bênção Lunar', 'Luz Imperial', 'Véu da Imperatriz']),
  f4('Astranegra', 'astranegra', 'dragoes', 'trevas', 'guerreiro', ['Garra Estelar', 'Sopro da Noite', 'Rugido Astral', 'Asa do Vazio']),
  f4('Heliocoroa', 'heliocoroa', 'dragoes', 'luz', 'mago', ['Alvorada Ardente', 'Decreto do Sol', 'Feixe Coroado', 'Halo de Hélio']),
  f4('Basaltrono', 'basaltrono', 'dragoes', 'trevas', 'tanque', ['Muralha de Basalto', 'Rachadura Umbral', 'Trono de Magma', 'Desmoronamento Negro']),
  f4('Ramaprimevo', 'ramaprimevo', 'dinossauros', 'terra', 'suporte', ['Musgo Vital', 'Raízes Primevas', 'Pisada Verde', 'Broto Ancestral']),
  f4('Cabacouro-Soberano', 'cabacouro-soberano', 'halloween', 'planta', 'tanque', ['Couraça de Cabaça', 'Espinho Soberano', 'Ramas Coroadas', 'Semente do Lampião']),
  f4('Abissarca', 'abissarca', 'dragoes', 'agua', 'guerreiro', ['Garra da Arrebentação', 'Maré Abissal', 'Tromba do Abismo', 'Couraça de Recife']),
  f4('Alabastrarca', 'alabastrarca', 'dragoes', 'aco', 'tanque', ['Égide de Alabastro', 'Bigorna Real', 'Lâmina Polida', 'Couraça do Arconte']),
  f4('Eclipsarca', 'eclipsarca', 'dragoes', 'fogo', 'tanque', ['Muralha Ardente', 'Brasa do Eclipse', 'Caldeira Umbral', 'Escudo de Cinza']),
  f4('Mantissarca', 'mantissarca', 'halloween', 'inseto', 'guerreiro', ['Lâmina de Quitina', 'Pinça Noturna', 'Ferroada Ceifadora', 'Enxame da Colheita']),
  f4('Rubrimperador', 'rubrimperador', 'dragoes', 'dragao', 'guerreiro', ['Garra Rubra', 'Sopro Imperial', 'Rugido Real', 'Asa Escarlate']),
  f4('Umbrossantuário', 'umbrossantuario', 'dragoes', 'veneno', 'suporte', ['Incenso do Santuário', 'Bruma Curativa', 'Lamento Umbral', 'Cálice de Veneno']),
  f4('Orvalceleste', 'orvalceleste', 'dinossauros', 'fada', 'tanque', ['Escudo Feérico', 'Orvalho Celeste', 'Pólen Estelar', 'Véu de Orvalho']),
  f4('Velassoberano', 'velassoberano', 'dinossauros', 'eletrico', 'guerreiro', ['Chifre de Trovão', 'Corrente Dorsal', 'Rugido Elétrico', 'Faísca Soberana']),
  f4('Grisabismo', 'grisabismo', 'dinossauros', 'gelo', 'tanque', ['Couraça Glacial', 'Pisão Polar', 'Nevasca do Abismo', 'Avalanche Cinzenta']),
  f4('Escurazenite', 'escurazenite', 'dinossauros', 'voador', 'assassino', ['Rasante Sombrio', 'Bicada Cortante', 'Rapina do Zênite', 'Plumagem Noturna']),
  f4('Jaspidespota', 'jaspidespota', 'dinossauros', 'pedra', 'tanque', ['Couraça de Jaspe', 'Desabamento Real', 'Geodo Blindado', 'Pilar de Jaspe']),
  f4('Brasaimperial', 'brasaimperial', 'dinossauros', 'lutador', 'guerreiro', ['Punho Imperial', 'Soco Flamejante', 'Marrada Dourada', 'Guarda do Imperador']),
  f4('Cacarametista', 'cacarametista', 'dinossauros', 'psiquico', 'mago', ['Olhar Ametista', 'Miragem Psíquica', 'Geodo Arcano', 'Eco Telepático']),
  f4('Fumecoroado', 'fumecoroado', 'dinossauros', 'fantasma', 'assassino', ['Lâmina Espectral', 'Bruma Coroada', 'Garra de Fumaça', 'Véu Fantasma']),
]);
export const F4_POR_ESPECIE = Object.freeze(Object.fromEntries(F4_SEMANAIS.map((f) => [f.especie, f])));
export const ehLuzOuTrevas = (elemento) => elemento === 'luz' || elemento === 'trevas';

// Ciclo do calendário. Cada semana: [Luz ou Trevas, comum, comum].
// As F4 mais fortes abrem o ciclo; as que ainda serão refeitas ficam nas semanas 5 a 8.
export const CALENDARIO_SEMANAL = Object.freeze([
  ['Zênit de Safira', 'Ramaprimevo', 'Cabacouro-Soberano'],
  ['Noctissangue', 'Abissarca', 'Alabastrarca'],
  ['Vitrieclipse', 'Eclipsarca', 'Mantissarca'],
  ['Catedralis', 'Rubrimperador', 'Umbrossantuário'],
  ['Selenimperatriz', 'Orvalceleste', 'Velassoberano'],
  ['Astranegra', 'Grisabismo', 'Escurazenite'],
  ['Heliocoroa', 'Jaspidespota', 'Brasaimperial'],
  ['Basaltrono', 'Cacarametista', 'Fumecoroado'],
].map((s) => Object.freeze(s)));

// ---------- Evento da Semana ----------
// Selos saem de missões cumulativas da semana; na loja, o Ovo F4 dá uma das 2 F4 de elemento comum.
// A F4 de Luz ou Trevas continua exclusiva do banner. Selos e compras zeram quando a semana vira.
export const MISSOES_EVENTO_SEMANAL = Object.freeze([
  { id: 'es_mini_2', tipo: 'campanha_fase', titulo: 'Vença 2 fases da Campanha Mini', meta: 2, selos: 40 },
  { id: 'es_mini_5', tipo: 'campanha_fase', titulo: 'Vença 5 fases da Campanha Mini', meta: 5, selos: 60 },
  { id: 'es_mini_10', tipo: 'campanha_fase', titulo: 'Vença 10 fases da Campanha Mini', meta: 10, selos: 80 },
  { id: 'es_mini_15', tipo: 'campanha_fase', titulo: 'Vença 15 fases da Campanha Mini', meta: 15, selos: 100 },
  { id: 'es_torre_1', tipo: 'torre', titulo: 'Vença 1 andar nas Torres', meta: 1, selos: 30 },
  { id: 'es_torre_3', tipo: 'torre', titulo: 'Vença 3 andares nas Torres', meta: 3, selos: 40 },
  { id: 'es_torre_7', tipo: 'torre', titulo: 'Vença 7 andares nas Torres', meta: 7, selos: 60 },
  { id: 'es_calabouco_2', tipo: 'calabouco', titulo: 'Conclua 2 Calabouços', meta: 2, selos: 30 },
  { id: 'es_calabouco_5', tipo: 'calabouco', titulo: 'Conclua 5 Calabouços', meta: 5, selos: 40 },
  { id: 'es_calabouco_10', tipo: 'calabouco', titulo: 'Conclua 10 Calabouços', meta: 10, selos: 60 },
  { id: 'es_invocar_10', tipo: 'invocacao', titulo: 'Faça 10 invocações (Permanente ou Semanal)', meta: 10, selos: 30 },
  { id: 'es_invocar_30', tipo: 'invocacao', titulo: 'Faça 30 invocações (Permanente ou Semanal)', meta: 30, selos: 50 },
].map((m) => Object.freeze(m)));
export const MISSOES_EVENTO_POR_ID = Object.freeze(Object.fromEntries(MISSOES_EVENTO_SEMANAL.map((m) => [m.id, m])));

// Marcos do jogo (registrarMarco) que contam para o evento.
export const TIPO_EVENTO_DO_MARCO = Object.freeze({
  campanha_fase: 'campanha_fase', torre_elemental: 'torre', torre_unica: 'torre', calabouco: 'calabouco', invocacao: 'invocacao',
});

export const LOJA_EVENTO_SEMANAL = Object.freeze([
  { id: 'ovo_f4', nome: 'Ovo F4 da Semana', descricao: 'Escolha uma das 2 F4 de elemento comum da semana.', custo: 450, limiteSemana: 1 },
  { id: 'ticket_semanal', nome: 'Ticket do Banner Semanal', descricao: '1 invocação no Banner Semanal.', custo: 60, limiteSemana: 3 },
].map((i) => Object.freeze(i)));
export const LOJA_EVENTO_POR_ID = Object.freeze(Object.fromEntries(LOJA_EVENTO_SEMANAL.map((i) => [i.id, i])));
