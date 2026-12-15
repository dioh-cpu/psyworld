import { normalizarOrbesBanner } from './regiao1-orbes-banner.js';
import { validarNickRegiao1 } from './regiao1-nick.js';
import { reconciliarCapitulosMini } from './regiao1-mini-capitulos.js';
// Estado jogável, quests, rede de teleportes, progressão do trem e persistência da Região 1.
// Código puro (sem DOM/Three.js) para permitir testes automatizados determinísticos.

import { sanitizarProgressoHunts } from './regiao1-hunt-progresso.js';
import { sanitizarRecibosBauMini } from './regiao1-bau-recibo.js';

export const SAVE_KEY_REGIAO1 = 'psyworld_regiao1_save_v1';

export const MARCOS_TELEPORTE = {
  C1: { id: 'C1', nome: 'C1 · Praça da Cidade', questId: 'q_tp_c1', requerDescobertaAntes: ['E8', 'D9'] },
  E8: { id: 'E8', nome: 'E8 · Raízes Negras', questId: 'q_tp_e8', requerDescobertaAntes: null },
  D9: { id: 'D9', nome: 'D9 · Mirante Leste', questId: 'q_tp_d9', requerDescobertaAntes: null },
  PC7: { id: 'PC7', nome: 'PC7 · Terraços do Recife', questId: 'q_tp_pc7', requerDescobertaAntes: null },
  CC7: { id: 'CC7', nome: 'CC7 · Salão dos Ecos', questId: 'q_tp_cc7', requerDescobertaAntes: null },
  REINO: { id: 'REINO', nome: 'REINO · Praça Real', questId: 'q_primeira_partida', viaTrem: true },
};

export const BOSSES_REGIAO1 = {
  BOSS_E: { id: 'BOSS_E', nome: 'Espírito da Floresta', rota: 'principal', mapaRetorno: 'E10', questId: 'q_boss_e', hp: 160, nivel: 12, elemento: 'planta' },
  BOSS_D: { id: 'BOSS_D', nome: 'Rei Fungo', rota: 'principal', mapaRetorno: 'D11', questId: 'q_boss_d', hp: 170, nivel: 12, elemento: 'trevas' },
  BOSS_S: { id: 'BOSS_S', nome: 'Siren', rota: 'opcional', mapaRetorno: 'PC9', questId: 'q_boss_s', hp: 185, nivel: 14, elemento: 'agua' },
  BOSS_C: { id: 'BOSS_C', nome: 'Golem de Ametista', rota: 'opcional', mapaRetorno: 'CC9', questId: 'q_boss_c', hp: 200, nivel: 15, elemento: 'neutro' },
};

export const QUESTS_DEFINICOES = [
  // ---- Campanha central ----
  {
    id: 'q_pegadas',
    categoria: 'Campanha Central',
    titulo: 'Pegadas que não são minhas',
    mapas: ['C0'],
    resumo: 'Azazel acorda como Noctarn em C0. Explore o píer e examine o bote para achar uma tábua do navio.',
    pistas: ['clue_c0_pier', 'clue_c0_bote'],
    rotulosPistas: { clue_c0_pier: 'Explorar o píer de C0', clue_c0_bote: 'Examinar o bote em C0 (tábua do navio)' },
    recompensa: { gold: 80, diamantes: 15, xp: 40 },
    inicioAutomatico: true,
    liberaQuests: ['q_mare_devolveu'],
  },
  {
    id: 'q_mare_devolveu',
    categoria: 'Campanha Central',
    titulo: 'O que a maré devolveu',
    mapas: ['C0', 'C1'],
    resumo: 'Fale com a pescadora em C0 e siga até o badalo recuperado do naufrágio na praça de C1.',
    pistas: ['npc_pescadora_falou', 'clue_c1_badalo'],
    rotulosPistas: { npc_pescadora_falou: 'Falar com a pescadora em C0', clue_c1_badalo: 'Examinar o badalo do navio em C1' },
    recompensa: { gold: 100, diamantes: 20, xp: 55 },
    liberaQuests: ['q_ultimo_trem'],
  },
  {
    id: 'q_ultimo_trem',
    categoria: 'Campanha Central',
    titulo: 'O último trem',
    mapas: ['C1', 'C2', 'C3'],
    resumo: 'Fale com a maquinista entre C2 e C3 para entender os bloqueios oeste (Floresta Sombria) e leste (Floresta de Cogumelos).',
    pistas: ['npc_maquinista_falou'],
    rotulosPistas: { npc_maquinista_falou: 'Falar com a maquinista sobre os dois bloqueios' },
    recompensa: { gold: 120, diamantes: 25, xp: 60 },
    liberaQuests: ['q_guarda_arco', 'q_acima_mare', 'q_saida_pedras'],
  },
  {
    id: 'q_primeira_partida',
    categoria: 'Campanha Central',
    titulo: 'A primeira partida',
    mapas: ['C3', 'REINO'],
    resumo: 'Com Espírito da Floresta e Rei Fungo derrotados, embarque no trem em C3 e desembarque no Reino para ativar seu teleporte.',
    pistas: ['trem_desembarque_reino'],
    rotulosPistas: { trem_desembarque_reino: 'Embarcar no trem em C3 e desembarcar no Reino' },
    recompensa: { gold: 300, diamantes: 80, xp: 180 },
  },

  // ---- Floresta Sombria ----
  {
    id: 'q_guarda_arco',
    categoria: 'Floresta Sombria',
    titulo: 'O guarda do arco',
    mapas: ['E1', 'E4'],
    resumo: 'Encontre a lanterna em E1 e siga as marcas do guarda pelo arco até E4.',
    pistas: ['clue_e1_lanterna', 'clue_e4_marcas'],
    rotulosPistas: { clue_e1_lanterna: 'Encontrar a lanterna em E1', clue_e4_marcas: 'Seguir as marcas pelo arco até E4' },
    recompensa: { gold: 100, diamantes: 20, xp: 65 },
    liberaQuests: ['q_sal_raizes'],
  },
  {
    id: 'q_sal_raizes',
    categoria: 'Floresta Sombria',
    titulo: 'Sal nas raízes',
    mapas: ['E5', 'E8'],
    resumo: 'Investigue a nascente salgada em E5 e resgate o guarda-florestal elfo em E8.',
    pistas: ['clue_e5_nascente', 'npc_guarda_elfo_resgatado'],
    rotulosPistas: { clue_e5_nascente: 'Investigar nascente salgada em E5', npc_guarda_elfo_resgatado: 'Resgatar o guarda-florestal elfo em E8' },
    recompensa: { gold: 140, diamantes: 25, xp: 85 },
    liberaQuests: ['q_mulher_mata'],
  },
  {
    id: 'q_mulher_mata',
    categoria: 'Floresta Sombria',
    titulo: 'A mulher da mata',
    mapas: ['E9'],
    resumo: 'Conheça o Espírito da Floresta em E9 e feche a comporta de névoa.',
    pistas: ['npc_espirito_previa_falou', 'clue_e9_comporta'],
    rotulosPistas: { npc_espirito_previa_falou: 'Encontrar o Espírito da Floresta em E9', clue_e9_comporta: 'Fechar a comporta em E9' },
    recompensa: { gold: 160, diamantes: 30, xp: 100 },
    liberaQuests: ['q_coracao_mata'],
  },
  {
    id: 'q_coracao_mata',
    categoria: 'Floresta Sombria',
    titulo: 'O coração da mata',
    mapas: ['E10'],
    resumo: 'Siga as raízes até o santuário em E10 para abrir passagem ao confronto.',
    pistas: ['clue_e10_raizes'],
    rotulosPistas: { clue_e10_raizes: 'Seguir as raízes até o santuário em E10' },
    recompensa: { gold: 180, diamantes: 30, xp: 110 },
    liberaQuests: ['q_boss_e'],
  },
  {
    id: 'q_boss_e',
    categoria: 'Floresta Sombria',
    titulo: 'Derrote o Espírito da Floresta',
    mapas: ['BOSS_E'],
    resumo: 'Vença o Espírito da Floresta em BOSS_E. Após a vitória, retorne a pé para E10.',
    pistas: ['boss_BOSS_E_derrotado'],
    rotulosPistas: { boss_BOSS_E_derrotado: 'Derrotar o Espírito da Floresta em BOSS_E' },
    recompensa: { gold: 320, diamantes: 60, xp: 200 },
  },

  // ---- Floresta de Cogumelos ----
  {
    id: 'q_acima_mare',
    categoria: 'Floresta de Cogumelos',
    titulo: 'Acima da linha da maré',
    mapas: ['D1', 'D2'],
    resumo: 'Investigue o totem em D1 e os destroços em D2 que apontam para o interior da mata.',
    pistas: ['clue_d1_totem', 'clue_d2_destrocos'],
    rotulosPistas: { clue_d1_totem: 'Investigar o totem em D1', clue_d2_destrocos: 'Examinar destroços em D2' },
    recompensa: { gold: 100, diamantes: 20, xp: 65 },
    liberaQuests: ['q_floresta_respira'],
  },
  {
    id: 'q_floresta_respira',
    categoria: 'Floresta de Cogumelos',
    titulo: 'A floresta que respira',
    mapas: ['D4', 'D7'],
    resumo: 'Fale com o coletor goblin em D4 e leia a sequência de brilho dos fungos em D7.',
    pistas: ['npc_coletor_goblin_falou', 'clue_d7_sequencia'],
    rotulosPistas: { npc_coletor_goblin_falou: 'Aprender com o coletor goblin em D4', clue_d7_sequencia: 'Ler a sequência de brilho em D7' },
    recompensa: { gold: 140, diamantes: 25, xp: 85 },
    liberaQuests: ['q_trilha_esporos'],
  },
  {
    id: 'q_trilha_esporos',
    categoria: 'Floresta de Cogumelos',
    titulo: 'A trilha dos esporos',
    mapas: ['D8', 'D9'],
    resumo: 'Siga o rastro de esporos em D8 até o mirante D9 e descubra a descida rochosa.',
    pistas: ['clue_d8_rastro', 'clue_d9_descida'],
    rotulosPistas: { clue_d8_rastro: 'Seguir rastro de esporos em D8', clue_d9_descida: 'Descobrir a descida no mirante D9' },
    recompensa: { gold: 160, diamantes: 30, xp: 100 },
    liberaQuests: ['q_enseada_lanternas'],
  },
  {
    id: 'q_enseada_lanternas',
    categoria: 'Floresta de Cogumelos',
    titulo: 'A enseada das lanternas',
    mapas: ['D10', 'D11'],
    resumo: 'Investigue o posto abandonado em D10 e encontre a entrada do salão fúngico em D11.',
    pistas: ['clue_d10_posto', 'clue_d11_entrada'],
    rotulosPistas: { clue_d10_posto: 'Investigar posto abandonado em D10', clue_d11_entrada: 'Encontrar entrada do salão em D11' },
    recompensa: { gold: 180, diamantes: 30, xp: 110 },
    liberaQuests: ['q_boss_d'],
  },
  {
    id: 'q_boss_d',
    categoria: 'Floresta de Cogumelos',
    titulo: 'Derrote o Rei Fungo',
    mapas: ['BOSS_D'],
    resumo: 'Vença o Rei Fungo em BOSS_D. Após a vitória, retorne a pé para D11.',
    pistas: ['boss_BOSS_D_derrotado'],
    rotulosPistas: { boss_BOSS_D_derrotado: 'Derrotar o Rei Fungo em BOSS_D' },
    recompensa: { gold: 320, diamantes: 60, xp: 200 },
  },

  // ---- Praias Cristalinas ----
  {
    id: 'q_saida_pedras',
    categoria: 'Praias Cristalinas',
    titulo: 'A saída entre as pedras',
    mapas: ['E2', 'PC1'],
    resumo: 'Fale com o vigia em E2 (ele aponta o arco em E1 e a passagem oeste para PC1) e chegue a PC1.',
    pistas: ['npc_vigia_e2_falou', 'clue_pc1_chegada'],
    rotulosPistas: { npc_vigia_e2_falou: 'Falar com o vigia humano em E2', clue_pc1_chegada: 'Cruzar a passagem oeste até PC1' },
    recompensa: { gold: 110, diamantes: 20, xp: 70 },
    liberaQuests: ['q_mare_esconde'],
  },
  {
    id: 'q_mare_esconde',
    categoria: 'Praias Cristalinas',
    titulo: 'O que a maré esconde',
    mapas: ['PC2', 'PC3', 'PC4'],
    resumo: 'Atravesse as passarelas de PC2 a PC4 e investigue as marcas deixadas pela maré.',
    pistas: ['clue_pc2_marca', 'clue_pc3_marca', 'clue_pc4_marca'],
    rotulosPistas: { clue_pc2_marca: 'Marca da maré em PC2', clue_pc3_marca: 'Marca da maré em PC3', clue_pc4_marca: 'Marca da maré em PC4' },
    recompensa: { gold: 160, diamantes: 30, xp: 95 },
    liberaQuests: ['q_canto_agua'],
  },
  {
    id: 'q_canto_agua',
    categoria: 'Praias Cristalinas',
    titulo: 'O canto na água',
    mapas: ['PC5', 'PC6', 'PC9'],
    resumo: 'Siga o canto da Siren de PC5 a PC9 (PC6 também dá acesso opcional à Caverna Cintilante).',
    pistas: ['clue_pc5_canto', 'clue_pc6_gruta', 'clue_pc9_entrada'],
    rotulosPistas: { clue_pc5_canto: 'Ouvir o eco do canto em PC5', clue_pc6_gruta: 'Observar a boca da gruta em PC6', clue_pc9_entrada: 'Descobrir a entrada da arena em PC9' },
    recompensa: { gold: 190, diamantes: 35, xp: 120 },
    liberaQuests: ['q_boss_s', 'q_brilho_rocha'],
  },
  {
    id: 'q_boss_s',
    categoria: 'Praias Cristalinas',
    titulo: 'Derrote a Siren',
    mapas: ['BOSS_S'],
    resumo: 'Vença a Siren em BOSS_S. Missão própria; após a vitória, retorne a pé para PC9.',
    pistas: ['boss_BOSS_S_derrotado'],
    rotulosPistas: { boss_BOSS_S_derrotado: 'Derrotar a Siren em BOSS_S' },
    recompensa: { gold: 360, diamantes: 70, xp: 230 },
  },

  // ---- Caverna Cintilante ----
  {
    id: 'q_brilho_rocha',
    categoria: 'Caverna Cintilante',
    titulo: 'O brilho por trás da rocha',
    mapas: ['PC6', 'CC1'],
    resumo: 'Entre pela passagem oeste de PC6 até CC1 e examine os cristais da entrada.',
    pistas: ['clue_cc1_cristais'],
    rotulosPistas: { clue_cc1_cristais: 'Examinar os cristais na entrada de CC1' },
    recompensa: { gold: 130, diamantes: 25, xp: 80 },
    liberaQuests: ['q_eco_quartzo'],
  },
  {
    id: 'q_eco_quartzo',
    categoria: 'Caverna Cintilante',
    titulo: 'O eco do quartzo',
    mapas: ['CC2', 'CC4', 'CC6'],
    resumo: 'Investigue ressonâncias em CC2, CC4 e CC6 para localizar onde o Golem se concentra.',
    pistas: ['clue_cc2_eco', 'clue_cc4_eco', 'clue_cc6_eco'],
    rotulosPistas: { clue_cc2_eco: 'Ressonância em CC2', clue_cc4_eco: 'Ressonância em CC4', clue_cc6_eco: 'Ressonância em CC6' },
    recompensa: { gold: 180, diamantes: 35, xp: 115 },
    liberaQuests: ['q_salao_ametista'],
  },
  {
    id: 'q_salao_ametista',
    categoria: 'Caverna Cintilante',
    titulo: 'O salão de ametista',
    mapas: ['CC7', 'CC9'],
    resumo: 'Encontre a galeria em CC7 e abra o acesso à arena do Golem em CC9.',
    pistas: ['clue_cc7_galeria', 'clue_cc9_portal'],
    rotulosPistas: { clue_cc7_galeria: 'Inspecionar a galeria de CC7', clue_cc9_portal: 'Abrir o portal da arena em CC9' },
    recompensa: { gold: 210, diamantes: 40, xp: 135 },
    liberaQuests: ['q_boss_c'],
  },
  {
    id: 'q_boss_c',
    categoria: 'Caverna Cintilante',
    titulo: 'Derrote o Golem de Ametista',
    mapas: ['BOSS_C'],
    resumo: 'Vença o Golem de Ametista em BOSS_C. Missão própria; após a vitória, retorne a pé para CC9.',
    pistas: ['boss_BOSS_C_derrotado'],
    rotulosPistas: { boss_BOSS_C_derrotado: 'Derrotar o Golem de Ametista em BOSS_C' },
    recompensa: { gold: 400, diamantes: 80, xp: 260 },
  },

  // ---- Missões de Teleporte ----
  {
    id: 'q_tp_e8',
    categoria: 'Teleporte Regional',
    titulo: 'As pedras lembram (E8)',
    mapas: ['E8'],
    resumo: 'Limpe as raízes que cobrem o marco de E8 e ative o cristal.',
    pistas: ['tp_e8_raizes_limpas'],
    rotulosPistas: { tp_e8_raizes_limpas: 'Limpar as raízes sobre o marco em E8' },
    recompensa: { gold: 90, diamantes: 20, xp: 60 },
    ativaMarco: 'E8',
  },
  {
    id: 'q_tp_d9',
    categoria: 'Teleporte Regional',
    titulo: 'Luz do outro lado (D9)',
    mapas: ['D9'],
    resumo: 'Reproduza no pedestal de D9 a sequência de luz dos cogumelos.',
    pistas: ['tp_d9_sequencia_ok'],
    rotulosPistas: { tp_d9_sequencia_ok: 'Reproduzir a sequência luminosa no pedestal de D9' },
    recompensa: { gold: 90, diamantes: 20, xp: 60 },
    ativaMarco: 'D9',
  },
  {
    id: 'q_tp_c1',
    categoria: 'Teleporte Regional',
    titulo: 'O círculo da praça (C1)',
    mapas: ['C1'],
    resumo: 'Após descobrir E8 ou D9, fale com a zeladora em C1 e complete o circuito da praça.',
    pistas: ['npc_zeladora_c1_falou', 'clue_c1_circuito_1', 'clue_c1_circuito_2'],
    rotulosPistas: { npc_zeladora_c1_falou: 'Falar com a zeladora em C1', clue_c1_circuito_1: 'Sintonizar runa oeste da praça', clue_c1_circuito_2: 'Sintonizar runa leste da praça' },
    recompensa: { gold: 100, diamantes: 25, xp: 70 },
    ativaMarco: 'C1',
  },
  {
    id: 'q_tp_pc7',
    categoria: 'Teleporte Regional',
    titulo: 'A marca da maré (PC7)',
    mapas: ['PC7'],
    resumo: 'Alinhe as marcas do pedestal em PC7 com as referências das plataformas da praia.',
    pistas: ['tp_pc7_marcas_alinhadas'],
    rotulosPistas: { tp_pc7_marcas_alinhadas: 'Alinhar as marcas do pedestal em PC7' },
    recompensa: { gold: 110, diamantes: 25, xp: 75 },
    ativaMarco: 'PC7',
  },
  {
    id: 'q_tp_cc7',
    categoria: 'Teleporte Regional',
    titulo: 'O eco do cristal (CC7)',
    mapas: ['CC7'],
    resumo: 'Sintonize o marco de CC7 com os pulsos de três formações da galeria.',
    pistas: ['clue_cc7_pulso_1', 'clue_cc7_pulso_2', 'clue_cc7_pulso_3'],
    rotulosPistas: { clue_cc7_pulso_1: 'Pulso da formação norte', clue_cc7_pulso_2: 'Pulso da formação oeste', clue_cc7_pulso_3: 'Pulso da formação sul' },
    recompensa: { gold: 120, diamantes: 30, xp: 85 },
    ativaMarco: 'CC7',
  },

  // ---- Secundárias preservadas (nunca exigidas para o trem) ----
  {
    id: 'q_sec_canteiro',
    categoria: 'Secundária',
    titulo: 'Recuperação do canteiro',
    mapas: ['C1'],
    resumo: 'Ajude a jardineira em C1 a recuperar o canteiro da cidade para liberar o ícone da Fazenda.',
    pistas: ['npc_jardineira_c1_falou', 'clue_c1_canteiro'],
    rotulosPistas: { npc_jardineira_c1_falou: 'Falar com a jardineira em C1', clue_c1_canteiro: 'Restaurar o canteiro de C1' },
    recompensa: { gold: 90, diamantes: 15, xp: 50 },
    inicioDisponivel: true,
    desbloqueio: 'fazenda',
  },
  {
    id: 'q_sec_entrega',
    categoria: 'Secundária',
    titulo: 'Entrega da praça ao píer',
    mapas: ['C1', 'C0'],
    resumo: 'Pegue a encomenda com o mensageiro na praça de C1 e entregue no píer de C0 para aprimorar a Conexão Onírica (Transformar).',
    pistas: ['npc_mensageiro_c1_falou', 'clue_c0_entrega_pier'],
    rotulosPistas: { npc_mensageiro_c1_falou: 'Receber encomenda do mensageiro em C1', clue_c0_entrega_pier: 'Entregar encomenda no píer de C0' },
    recompensa: { gold: 90, diamantes: 15, xp: 50 },
    inicioDisponivel: true,
    desbloqueio: 'corrida',
  },
];

export const QUESTS_POR_ID = Object.fromEntries(QUESTS_DEFINICOES.map((q) => [q.id, q]));

export function criarEstadoInicial() {
  const teleportes = {};
  for (const id of Object.keys(MARCOS_TELEPORTE)) {
    teleportes[id] = { descoberto: false, ativo: false };
  }
  const quests = {};
  for (const q of QUESTS_DEFINICOES) {
    quests[q.id] = q.inicioAutomatico ? 'ativa' : q.inicioDisponivel ? 'disponivel' : 'bloqueada';
  }
  return {
    versao: 1,
    mapaAtual: 'C0',
    posicaoPx: [512, 340],
    forma: 'noctarn',
    teleportes,
    quests,
    pistas: {},
    bossesDerrotados: { BOSS_E: false, BOSS_D: false, BOSS_S: false, BOSS_C: false },
    tremLiberado: false,
    viagemTremConcluida: false,
    desbloqueios: { fazenda: false, corrida: false },
    recompensas: { gold: 0, diamantes: 0, xp: 0 },
    regioes: {
      atual: 'r1',
      chefesDerrotados: {},
      primeiraVitoria: {},
      missoes: {},
      pistas: {},
      abatesR2: 0,
    },
  };
}

function aplicarRecompensa(estado, q) {
  if (!q.recompensa) return;
  estado.recompensas.gold += q.recompensa.gold || 0;
  estado.recompensas.diamantes += q.recompensa.diamantes || 0;
  estado.recompensas.xp += q.recompensa.xp || 0;
}

export function avaliarQuests(estado) {
  const concluidasAgora = [];
  let mudou = true;
  while (mudou) {
    mudou = false;
    for (const q of QUESTS_DEFINICOES) {
      const st = estado.quests[q.id];
      if (st !== 'ativa') continue;
      const todas = q.pistas.every((p) => Boolean(estado.pistas[p]));
      if (todas) {
        estado.quests[q.id] = 'concluida';
        aplicarRecompensa(estado, q);
        if (q.ativaMarco && estado.teleportes[q.ativaMarco]) {
          estado.teleportes[q.ativaMarco].descoberto = true;
          estado.teleportes[q.ativaMarco].ativo = true;
        }
        if (q.desbloqueio) {
          estado.desbloqueios[q.desbloqueio] = true;
        }
        if (q.liberaQuests) {
          for (const prox of q.liberaQuests) {
            if (estado.quests[prox] === 'bloqueada') {
              estado.quests[prox] = 'disponivel';
            }
          }
        }
        concluidasAgora.push(q);
        mudou = true;
      }
    }
  }
  return concluidasAgora;
}

export function aceitarQuest(estado, questId) {
  const q = QUESTS_POR_ID[questId];
  if (!q) return { ok: false, concluidas: [] };
  const st = estado.quests[questId];
  if (st === 'concluida') return { ok: false, concluidas: [] };
  estado.quests[questId] = 'ativa';
  // Pistas já encontradas antes de aceitar são contabilizadas na hora
  const concluidas = avaliarQuests(estado);
  return { ok: true, concluidas };
}

export function validarContatoInteracao({ distanciaPx = null, raioPx = 56, encostou = false } = {}) {
  if (encostou === true) return true;
  if (Number.isFinite(Number(distanciaPx))) return Number(distanciaPx) <= Math.max(1, Number(raioPx) || 56);
  return false;
}

export function registrarPista(estado, pistaId, opcoes = {}) {
  // Regra de ação real: entrar no mapa NÃO conta como pegar item ou falar com NPC; exige encostar no alvo.
  if (opcoes && (opcoes.origem === 'entrada_mapa' || opcoes.encostou === false)) {
    return { nova: false, bloqueadaSemContato: true, motivo: 'Aproxime-se e encoste no objeto ou NPC para contar a missão.', concluidas: [] };
  }
  const jaTinha = Boolean(estado.pistas[pistaId]);
  estado.pistas[pistaId] = true;
  // Auto-ativa missões disponíveis que dependem diretamente desta pista se o jogador já interagiu no local
  for (const q of QUESTS_DEFINICOES) {
    if (estado.quests[q.id] === 'disponivel' && q.pistas.includes(pistaId)) {
      estado.quests[q.id] = 'ativa';
    }
  }
  const concluidas = avaliarQuests(estado);
  return { nova: !jaTinha, concluidas };
}

export function descobrirMarco(estado, marcoId) {
  const def = MARCOS_TELEPORTE[marcoId];
  if (!def || def.viaTrem) return { descobertoAgora: false, questsLiberadas: [] };
  const tp = estado.teleportes[marcoId];
  const descobertoAgora = !tp.descoberto;
  tp.descoberto = true;

  const questsLiberadas = [];
  if (marcoId !== 'C1' && def.questId && estado.quests[def.questId] === 'bloqueada') {
    estado.quests[def.questId] = 'disponivel';
    questsLiberadas.push(def.questId);
  }
  // C1 oferece sua missão após descobrir E8 ou D9
  if ((marcoId === 'E8' || marcoId === 'D9') && estado.quests.q_tp_c1 === 'bloqueada') {
    estado.quests.q_tp_c1 = 'disponivel';
    questsLiberadas.push('q_tp_c1');
  }
  return { descobertoAgora, questsLiberadas };
}

export function ativarMarcoDireto(estado, marcoId) {
  const def = MARCOS_TELEPORTE[marcoId];
  if (!def) return false;
  estado.teleportes[marcoId].descoberto = true;
  estado.teleportes[marcoId].ativo = true;
  if (def.questId && estado.quests[def.questId] !== 'concluida') {
    estado.quests[def.questId] = 'concluida';
  }
  return true;
}

export function destinosTeleporteDisponiveis(estado, origemId) {
  const origem = estado.teleportes[origemId];
  if (!origem || !origem.ativo) {
    return {
      permitido: false,
      destinos: [],
      mensagem: 'Este marco ainda está inativo (cristal cinza). Conclua a missão local para ativá-lo.',
    };
  }
  const destinos = Object.keys(MARCOS_TELEPORTE)
    .filter((id) => id !== origemId && estado.teleportes[id]?.descoberto && estado.teleportes[id]?.ativo)
    .map((id) => MARCOS_TELEPORTE[id]);
  if (destinos.length === 0) {
    return {
      permitido: true,
      destinos: [],
      mensagem: 'Marco ativo, mas ainda não há outros destinos descobertos e ativos na rede regional.',
    };
  }
  return { permitido: true, destinos, mensagem: '' };
}

export function registrarVitoriaBoss(estado, bossId) {
  const boss = BOSSES_REGIAO1[bossId];
  if (!boss) return { ok: false, tremLiberadoAgora: false, concluidas: [] };
  estado.bossesDerrotados[bossId] = true;
  const pistaBoss = `boss_${bossId}_derrotado`;
  estado.pistas[pistaBoss] = true;
  if (estado.quests[boss.questId] !== 'concluida') {
    estado.quests[boss.questId] = 'ativa';
  }
  const concluidas = avaliarQuests(estado);

  const antes = estado.tremLiberado;
  // Apenas Espírito da Floresta (BOSS_E) + Rei Fungo (BOSS_D) liberam o trem, em qualquer ordem
  if (estado.bossesDerrotados.BOSS_E && estado.bossesDerrotados.BOSS_D) {
    estado.tremLiberado = true;
    if (estado.regioes && typeof estado.regioes === 'object') {
      estado.regioes.chefesDerrotados = estado.regioes.chefesDerrotados || {};
      estado.regioes.chefesDerrotados.r1 = true;
    }
    if (estado.quests.q_primeira_partida === 'bloqueada' || estado.quests.q_primeira_partida === 'disponivel') {
      estado.quests.q_primeira_partida = 'ativa';
    }
  }
  return { ok: true, tremLiberadoAgora: !antes && estado.tremLiberado, concluidas };
}

export function embarcarNoTrem(estado) {
  if (!estado.tremLiberado) {
    const faltam = [];
    if (!estado.bossesDerrotados.BOSS_E) faltam.push('Espírito da Floresta (BOSS_E)');
    if (!estado.bossesDerrotados.BOSS_D) faltam.push('Rei Fungo (BOSS_D)');
    return {
      ok: false,
      mensagem: `🚂 Trem bloqueado: derrote ${faltam.join(' e ')} para liberar a viagem ao Reino.`,
      concluidas: [],
    };
  }
  estado.viagemTremConcluida = true;
  estado.teleportes.REINO.descoberto = true;
  estado.teleportes.REINO.ativo = true;
  estado.pistas.trem_desembarque_reino = true;
  if (estado.quests.q_primeira_partida !== 'concluida') {
    estado.quests.q_primeira_partida = 'ativa';
  }
  const concluidas = avaliarQuests(estado);
  return {
    ok: true,
    destino: 'REINO',
    mensagem: '🚂 Viagem concluída! Você desembarcou na Praça Real do Reino e liberou o destino no teleporte.',
    concluidas,
  };
}

export function progressoQuest(estado, questId) {
  const q = QUESTS_POR_ID[questId];
  if (!q) return { feitos: 0, total: 0 };
  const feitos = q.pistas.filter((p) => Boolean(estado.pistas[p])).length;
  return { feitos, total: q.pistas.length };
}

function sanitizarMapaSeguro(src, limite = 200, tipo = 'bool') {
  const out = {};
  if (!src || typeof src !== 'object' || Array.isArray(src)) return out;
  for (const [k, v] of Object.entries(src).slice(0, limite)) {
    const key = String(k).slice(0, 64);
    if (tipo === 'bool') {
      // N464 — só true (ou o 1 legado) marca pago/coletado/concluído:
      // truthy corrompido ('x', {}) não pode apagar prêmio nem baú.
      if (v === true || v === 1) out[key] = true;
    } else if (tipo === 'int' || tipo === 'int0') {
      const n = Math.floor(Number(v));
      if (Number.isFinite(n) && n >= (tipo === 'int0' ? 0 : 1)) out[key] = n;
    } else if (typeof v === 'string') {
      out[key] = v.slice(0, 120);
    }
  }
  return out;
}

// Mapa cujos valores são OBJETOS (ex.: revanches.concluidas/craftsPagos guardam o
// resultado da batalha/craft, espalhado no retorno jaPago/jaAplicado): só entram
// valores-objeto; string/número/bool são descartados, nunca convertidos.
function sanitizarMapaObjetos(src, limite = 200) {
  const out = {};
  if (!src || typeof src !== 'object' || Array.isArray(src)) return out;
  for (const [k, v] of Object.entries(src).slice(0, limite)) {
    if (v && typeof v === 'object' && !Array.isArray(v)) out[String(k).slice(0, 64)] = v;
  }
  return out;
}

// Lista branca explícita dos blocos novos em save.idle (mantém campos antigos intactos).
const isObj = (v) => Boolean(v && typeof v === 'object' && !Array.isArray(v));

// N250 — fab (idle.exp.fab) precisa ser objeto com sub-campos válidos: o
// sanitizador é a única guarda no load; fabEstado/gestaoDe usam `||`, que
// mantém string truthy, e os consumidores lançam em strict (atribuição sobre
// string, .push/.shift sobre string, .nivel sobre null, '2'+1 = '21').
// Corrompido volta ao default vazio (o fabEstado recria os iniciais); válido
// passa intacto. Só validação de tipo, NUNCA muda valores, taxas ou economia.
function sanitizarGestaoFab(src) {
  const base = { obras: [], producao: {}, itens: {}, fabricacao: [], ultimoLote: null, log: [], seq: 0, ts: 0 };
  if (!isObj(src)) return base;
  const obras = Array.isArray(src.obras) ? src.obras.filter((o) => isObj(o)).map((o) => ({
    ...o,
    id: typeof o.id === 'string' ? o.id.slice(0, 64) : '',
    loc: typeof o.loc === 'string' ? o.loc.slice(0, 32) : '',
    tipo: typeof o.tipo === 'string' ? o.tipo.slice(0, 32) : '',
    nivel: Math.max(0, Math.floor(Number(o.nivel) || 0)),
    inicio: Math.max(0, Math.floor(Number(o.inicio) || 0)),
    fimEm: Math.max(0, Math.floor(Number(o.fimEm) || 0)),
  })).slice(0, 64) : [];
  const producao = {};
  if (isObj(src.producao)) {
    for (const [k, v] of Object.entries(src.producao).slice(0, 64)) {
      if (!isObj(v)) continue;
      producao[String(k).slice(0, 32)] = {
        desde: Math.max(0, Math.floor(Number(v.desde) || 0)),
        acum: Math.max(0, Number(v.acum) || 0),
      };
    }
  }
  const fabricacao = Array.isArray(src.fabricacao) ? src.fabricacao.filter((l) => isObj(l)).map((l) => ({
    ...l,
    receita: typeof l.receita === 'string' ? l.receita.slice(0, 32) : '',
    qtd: Math.max(0, Math.floor(Number(l.qtd) || 0)),
    ...(Number.isFinite(Number(l.seg)) ? { seg: Math.max(0, Number(l.seg)) } : {}),
    extra: Math.max(0, Number(l.extra) || 0),
    enfileirado: Math.max(0, Math.floor(Number(l.enfileirado) || 0)),
    inicio: l.inicio == null ? null : Math.max(0, Math.floor(Number(l.inicio) || 0)),
  })).slice(0, 32) : [];
  return {
    obras,
    producao,
    itens: isObj(src.itens) ? sanitizarMapaSeguro(src.itens, 64, 'int') : {},
    fabricacao,
    // ultimoLote com receita desconhecida mantém a forma: o id é validado no
    // consumidor (aba Oficina usa ?.nome com fallback); só a forma é exigida.
    ultimoLote: isObj(src.ultimoLote) && typeof src.ultimoLote.receita === 'string' && src.ultimoLote.receita
      ? { receita: src.ultimoLote.receita.slice(0, 32), qtd: Math.max(0, Math.floor(Number(src.ultimoLote.qtd) || 0)) }
      : null,
    log: Array.isArray(src.log) ? src.log.filter((e) => isObj(e)).slice(-40) : [],
    seq: Math.max(0, Math.floor(Number(src.seq) || 0)),
    ts: Math.max(0, Math.floor(Number(src.ts) || 0)),
    ...(Number.isFinite(Number(src.concluidas)) ? { concluidas: Math.max(0, Math.floor(Number(src.concluidas))) } : {}),
  };
}

function sanitizarFab(src) {
  if (!isObj(src)) return {};
  const estruturas = {};
  if (isObj(src.estruturas)) {
    for (const [k, v] of Object.entries(src.estruturas).slice(0, 64)) {
      if (!isObj(v)) continue;
      estruturas[String(k).slice(0, 32)] = {
        tipo: typeof v.tipo === 'string' ? v.tipo.slice(0, 32) : '',
        nivel: Math.max(0, Math.floor(Number(v.nivel) || 0)),
      };
    }
  }
  return {
    materiais: isObj(src.materiais) ? sanitizarMapaSeguro(src.materiais, 64, 'int') : {},
    estruturas,
    trabalho: isObj(src.trabalho) ? sanitizarMapaSeguro(src.trabalho, 64, 'str') : {},
    profissoes: isObj(src.profissoes) ? sanitizarMapaSeguro(src.profissoes, 32, 'int') : {},
    gestao: sanitizarGestaoFab(src.gestao),
  };
}

export function sanitizarIdleProgressao(idle) {
  if (!isObj(idle)) return {};
  const out = { ...idle };
  if ('config' in idle || idle._pronto === true) {
    const cfg = isObj(idle.config) ? idle.config : {};
    const escala = Number(cfg.hudEscala);
    out.config = {
      ...cfg,
      idioma: ['pt', 'en', 'es'].includes(cfg.idioma) ? cfg.idioma : 'pt',
      hudClean: cfg.hudClean === true,
      economiaEnergia: cfg.economiaEnergia === true,
      tutorialConcluido: cfg.tutorialConcluido === true,
      mostrarDano: typeof cfg.mostrarDano === 'boolean' ? cfg.mostrarDano : true,
      hudEscala: Number.isFinite(escala) && escala >= 80 && escala <= 115 ? Math.round(escala) : 100,
      fpsLimite: Number(cfg.fpsLimite) === 30 ? 30 : 60,
    };
  }
  for (const k of ['energia', 'essencias', 'campanhaMini', 'reliquias', 'missoes', 'missoesRotacao', 'armasUnicas', 'torres', 'calaboucos', 'domadores']) {
    if (k in out && !isObj(out[k])) delete out[k];
  }

  // N264 — ultimoTickMs precisa ser número finito (mesmo padrão de energia.ultimoTickMs):
  // string corrompida vira NaN no ganho offline e envenena o ouro para sempre. 0 é falsy
  // em calcularGanhoOffline (idle.ultimoTickMs || agoraMs) e zera o ganho sem NaN.
  if ('ultimoTickMs' in out) {
    out.ultimoTickMs = Math.max(0, Math.floor(Number(idle.ultimoTickMs) || 0));
  }

  // N294 — votos precisa ser objeto com campos numéricos: voteCash/totalVotos
  // string concatenam em registrarVotoPortal (regiao1-idle.js:868-869, '5'+1 =
  // '51') e voteCash='x' é fail-open em resgatarLojaVoto (:878-879, 'x' < 2 é
  // falso → concede 40 diamantes repetido, voteCash vira NaN). ultimoTopIdle /
  // ultimoIdleRank string também é fail-open (agoraMs - 'x' = NaN, NaN < cd é
  // falso → 1 voto grátis por corrupção do campo). O ramo _pronto de
  // garantirEstadoIdle não toca votos; o sanitizador é a única guarda.
  // Votos ausente continua ausente (garantirEstadoIdle mescla com a base no
  // ramo não-_pronto); votos presente mas corrompido vira o default zerado.
  // A correção cobre o mesmo sítio do N282 (duplicata exata — NÃO desduplicar
  // aqui; a limpeza do estado aguarda aval do João).
  if ('votos' in out) {
    const v = idle.votos;
    out.votos = isObj(v) ? {
      voteCash: Math.max(0, Math.floor(Number(v.voteCash) || 0)),
      totalVotos: Math.max(0, Math.floor(Number(v.totalVotos) || 0)),
      ultimoTopIdle: Math.max(0, Math.floor(Number(v.ultimoTopIdle) || 0)),
      ultimoIdleRank: Math.max(0, Math.floor(Number(v.ultimoIdleRank) || 0)),
    } : { voteCash: 0, ultimoTopIdle: 0, ultimoIdleRank: 0, totalVotos: 0 };
  }

  // N300 — colecao precisa ser objeto com valores array de strings: colecao
  // string quebra entregar (regiao1-passe-regras.js:199-200, col[k] = ... sobre
  // string lança em strict) e trava o resgate do Passe no 1º cosmético (moldura
  // nv 5); colecao={molduras:'x'} quebra no .push. Preserva qualquer chave com
  // array válido (string-filtrado, teto 200) para não perder coleção futura.
  // Coleção ausente continua ausente (entregar cria com || {}).
  if ('colecao' in out) {
    if (!isObj(idle.colecao)) {
      out.colecao = {};
    } else {
      const col = {};
      for (const [k, v] of Object.entries(idle.colecao)) {
        if (Array.isArray(v)) col[String(k).slice(0, 32)] = v.filter((x) => typeof x === 'string').map((x) => x.slice(0, 64)).slice(0, 200);
      }
      out.colecao = col;
    }
  }

  // N265 — diarias precisa ser objeto com itens array de objetos: itens string
  // trava o modal Diárias (itens.map, regiao1-ui-idle.js:1722) e infoReputacaoDiaria
  // (itens.some, regiao1-idle.js:733); elemento null quebra avancarDiaria (m.tipo,
  // :707-714) e infoReputacaoDiaria (m.id, :733-735). dia 0 força a regeneração
  // do dia em garantirEstadoIdle; itens com id desconhecido seguem para
  // migrarMissoesCaptura (só o modelo legado), com meta/progresso já numéricos.
  // resgatada usa === true: valor corrompido truthy não pode marcar como resgatada
  // uma diária que o jogador ainda não coletou.
  if (!isObj(idle.diarias)) {
    out.diarias = { dia: 0, modelo: 'reputacao', marcosResgatados: {}, itens: [] };
  } else {
    const d = idle.diarias;
    const itens = Array.isArray(d.itens)
      ? d.itens.filter((m) => m && typeof m === 'object' && typeof m.id === 'string' && m.id).map((m) => {
          const meta = Math.max(1, Math.floor(Number(m.meta) || 1));
          return {
            id: m.id.slice(0, 48),
            titulo: typeof m.titulo === 'string' ? m.titulo.slice(0, 120) : '',
            tipo: typeof m.tipo === 'string' ? m.tipo.slice(0, 32) : '',
            meta,
            painel: typeof m.painel === 'string' ? m.painel.slice(0, 48) : '',
            acaoRotulo: typeof m.acaoRotulo === 'string' ? m.acaoRotulo.slice(0, 64) : '',
            progresso: Math.max(0, Math.min(meta, Math.floor(Number(m.progresso) || 0))),
            resgatada: m.resgatada === true,
            ...(Number.isFinite(Number(m.gold)) ? { gold: Math.max(0, Math.floor(Number(m.gold))) } : {}),
            ...(Number.isFinite(Number(m.xpPasse)) ? { xpPasse: Math.max(0, Math.floor(Number(m.xpPasse))) } : {}),
          };
        })
      : [];
    out.diarias = {
      dia: Math.max(0, Math.floor(Number(d.dia) || 0)),
      // modelo ausente/não-string NÃO vira 'reputacao': a ausência de modelo é o
      // marcador de save legado que dispara migrarMissoesCaptura (dm_capturas_3 →
      // dm_batalhas_3); carimbar 'reputacao' aqui pularia a migração (regressão
      // detectada por regiao1-regras-asutaroto.test.mjs, Percurso 2).
      ...(typeof d.modelo === 'string' ? { modelo: d.modelo.slice(0, 32) } : {}),
      marcosResgatados: sanitizarMapaSeguro(d.marcosResgatados, 16, 'bool'),
      itens,
    };
  }

  // N277 — logs precisa ser array de objetos: registrarLogIdle faz idle.logs.push
  // e o throw no Coletar AFK pula o salvar (a marca de derrotasPagas fica só em
  // memória e a mesma janela offline é paga de novo no reload). Entrada não-objeto
  // também quebra sincronizarLogSessao (l.ts em null).
  if (!Array.isArray(idle.logs)) {
    out.logs = [];
  } else {
    out.logs = idle.logs.filter((l) => l && typeof l === 'object');
  }

  // N279 — equipe precisa ser array de objetos: string não tem .forEach (formacaoDe)
  // e itera caracteres no boot via migrarProgressaoOniricos (m.estrelas em primitiva
  // lança em strict); elemento null lança em m.estrelas; migrarHW faz .map sobre
  // a string. Sem teto: o jogo não tem teto para a equipe; só descarta não-objetos.
  // Equipe ausente continua ausente (garantirEstadoIdle restaura a base); equipe
  // presente mas corrompida vira [] (o jogo trata equipe vazia sem lançar).
  if ('equipe' in out) {
    out.equipe = Array.isArray(idle.equipe) ? idle.equipe.filter((m) => m && typeof m === 'object') : [];
  }

  // N355 — banco precisa ser array: leitores usam (idle.banco || []).some/.find e string
  // truthy quebra. Sem teto: o jogo não tem teto para o banco; só descarta não-objetos.
  if ('banco' in out) {
    out.banco = Array.isArray(idle.banco) ? idle.banco.filter((m) => m && typeof m === 'object') : [];
  }

  // N506 — mochila precisa ser objeto com ovos array de objetos: ovos string
  // quebra o ganho offline (aplicarGanhoOffline, regiao1-idle.js:718, push
  // lança depois de creditar o ouro), o abate, a Mini e o banner semanal, e
  // chocarPrimeiroOvo (:854, shift lança). Só os campos ovos e fragmentosSonho
  // (N317) são normalizados; os demais campos da mochila seguem intactos
  // (garantirEstadoIdle já os mescla).
  // Sem teto: o jogo não tem teto para ovos (N172, fora do lote); só descarta
  // não-objetos, como equipe/banco/logs. Mochila ausente continua ausente.
  // N317 — fragmentosSonho precisa ser mapa de ints: valor string concatena
  // em entregar (regiao1-passe-regras.js, '10' + 5 = '105') e infla o saldo.
  // 'int' descarta não-numéricos e zeros (chave ausente ≡ 0 em
  // fragmentosSonhoDe); válido passa intacto.
  if ('mochila' in out) {
    const m = idle.mochila;
    out.mochila = (m && typeof m === 'object' && !Array.isArray(m))
      ? {
          ...m,
          ovos: Array.isArray(m.ovos) ? m.ovos.filter((o) => o && typeof o === 'object') : [],
          // Só normaliza quando o campo existe: ausente continua ausente
          // (entregar usa || {} e fragmentosSonhoDe preenche a base).
          ...('fragmentosSonho' in m
            ? { fragmentosSonho: isObj(m.fragmentosSonho) ? sanitizarMapaSeguro(m.fragmentosSonho, 32, 'int') : {} }
            : {}),
        }
      : { ovos: [] };
  }

  // N261 — derrotasPagas precisa ser { ids: mapa bool, ordem: string[] }: ids string
  // sobrevive a derrotasPagasDe e quebra marcarDerrotaPaga (re-pagamento infinito do offline).
  // Teto 500 = maxDerrotasHistorico de marcarDerrotaPaga.
  if (isObj(idle.derrotasPagas)) {
    const dp = idle.derrotasPagas;
    out.derrotasPagas = {
      ids: sanitizarMapaSeguro(dp.ids, 500, 'bool'),
      ordem: Array.isArray(dp.ordem) ? dp.ordem.filter((x) => typeof x === 'string').map((x) => x.slice(0, 64)).slice(0, 500) : [],
    };
  } else if ('derrotasPagas' in out) {
    out.derrotasPagas = { ids: {}, ordem: [] };
  }

  if (isObj(idle.energia)) {
    const e = idle.energia;
    const max = Math.max(120, Math.floor(Number(e.max) || 120));
    out.energia = {
      atual: Math.max(0, Math.min(max, Number.isFinite(Number(e.atual)) ? Math.floor(Number(e.atual)) : max)),
      max,
      pocoes: Math.max(0, Math.floor(Number(e.pocoes) || 0)),
      ultimoTickMs: Math.max(0, Math.floor(Number(e.ultimoTickMs) || 0)),
    };
  }

  if (isObj(idle.essencias)) {
    const ess = {};
    for (const par of ['ignea', 'mares', 'verde', 'mineral', 'solar', 'sombria', 'glacial', 'draconica', 'arcana']) {
      const cur = idle.essencias[par];
      if (isObj(cur)) {
        ess[par] = {
          menor: Math.max(0, Math.floor(Number(cur.menor) || 0)),
          media: Math.max(0, Math.floor(Number(cur.media) || 0)),
          maior: Math.max(0, Math.floor(Number(cur.maior) || 0)),
        };
      }
    }
    out.essencias = ess;
  }

  const progressoHunts = sanitizarProgressoHunts(idle.progressoHunts, idle.campanhaMini?.fases);
  if (Object.keys(progressoHunts).length) out.progressoHunts = progressoHunts;
  if (isObj(idle.campanhaMini)) {
    const cm = idle.campanhaMini;
    const fases = {};
    if (cm.fases && typeof cm.fases === 'object') {
      for (const [k, v] of Object.entries(cm.fases).filter(([id]) => !id.startsWith('hunt:')).slice(0, 512)) {
        if (v && typeof v === 'object') {
          fases[String(k).slice(0, 32)] = {
            // N466 — truthy corrompido ('x', 1) não pode marcar a fase como
            // vencida (concluía o capítulo no reconciliarCapitulosMini).
            vencida: v.vencida === true,
            estrelas: Math.max(0, Math.min(3, Math.floor(Number(v.estrelas) || 0))),
            concluidas: Math.max(0, Math.floor(Number(v.concluidas) || 0)),
            ...(/^([1-9]|1[0-2])-escondida$/.test(k) ? Object.fromEntries(
              ['checkpointEndless', 'recordeEndlessOnda'].filter(c => Number.isSafeInteger(v[c]) && v[c] >= 0).map(c => [c, v[c]]),
            ) : {}),
          };
        }
      }
    }
    out.campanhaMini = reconciliarCapitulosMini({
      fases,
      primeiraVitoriaPagas: sanitizarMapaSeguro(cm.primeiraVitoriaPagas, 256, 'bool'),
      ...(Number.isSafeInteger(cm.ticketsBatalhaRapida) && cm.ticketsBatalhaRapida > 0
        ? { ticketsBatalhaRapida: cm.ticketsBatalhaRapida } : {}),
      bausFasePagos: sanitizarMapaSeguro(cm.bausFasePagos, 256, 'bool'),
      bausCapituloPagos: sanitizarMapaSeguro(cm.bausCapituloPagos, 60, 'bool'),
      ...(cm.recibosBau ? { recibosBau: sanitizarRecibosBauMini(cm.recibosBau) } : {}),
      capitulosConcluidos: sanitizarMapaSeguro(cm.capitulosConcluidos, 24, 'bool'),
      semanaisPagos: sanitizarMapaSeguro(cm.semanaisPagos, 24, 'bool'),
      ovoLuzTrevasPago: cm.ovoLuzTrevasPago === true,
      dicaPrimeiraDerrotaVista: cm.dicaPrimeiraDerrotaVista === true,
      licaoDomadorMiniPendente: cm.licaoDomadorMiniPendente === true,
      tutorialSecundariasPendente: cm.tutorialSecundariasPendente === true,
      batalhasPagas: sanitizarMapaSeguro(cm.batalhasPagas, 300, 'bool'),
    });
  }

  if (idle.reliquias && typeof idle.reliquias === 'object') {
    const r = idle.reliquias;
    const cap = Math.max(200, Math.min(500, Math.floor(Number(r.capacidade) || 200)));
    const bolsa = Array.isArray(r.bolsa)
      ? r.bolsa.slice(0, cap).filter((x) => x && typeof x === 'object' && typeof x.id === 'string').map((x) => ({
          id: String(x.id).slice(0, 32),
          parte: String(x.parte || 'coroa').slice(0, 16),
          conjunto: String(x.conjunto || 'cacador').slice(0, 24),
          elemento: String(x.elemento || 'planta').slice(0, 16),
          raridade: String(x.raridade || 'comum').slice(0, 16),
          reforco: Math.max(0, Math.min(x.raridade === 'mitica' ? 200 : 100, Math.floor(Number(x.reforco) || 0))),
          ...(Number.isSafeInteger(x.ouroReforcoPago) && x.ouroReforcoPago >= 0 ? { ouroReforcoPago: x.ouroReforcoPago } : {}),
          ...(x.versaoAtributos === 2 ? { versaoAtributos: 2 } : {}),
          principal: x.principal && typeof x.principal === 'object'
            ? { attr: String(x.principal.attr || 'vida_flat').slice(0, 24), valor: Number.isFinite(Number(x.principal.valor)) ? Number(x.principal.valor) : 0 }
            : { attr: 'vida_flat', valor: 0 },
          secundarios: Array.isArray(x.secundarios)
            ? x.secundarios.slice(0, 10).filter((s) => s && typeof s === 'object').map((s) => ({
                attr: String(s.attr || 'ataque_pct').slice(0, 24),
                valor: Number.isFinite(Number(s.valor)) ? Number(s.valor) : 0,
                ...(s.trancado === true ? { trancado: true } : {}),
              }))
            : [],
          trancada: Boolean(x.trancada),
          fonte: String(x.fonte || '').slice(0, 40),
        }))
      : [];
    // O Banco não tem o antigo teto de 120/200 membros. Preserve os vínculos
    // dos Oníricos existentes e mantenha o orçamento legado para UIDs órfãos.
    const plantel = new Set([...(out.equipe || []), ...(out.banco || [])].map(on => on?.uid).filter(uid => typeof uid === 'string'));
    const deOniricos = (registros, limiteLegado) => {
      const entradas = isObj(registros) ? Object.entries(registros) : [];
      return [
        ...entradas.filter(([uid]) => plantel.has(uid)),
        ...entradas.slice(0, limiteLegado).filter(([uid]) => !plantel.has(uid)),
      ];
    };
    const equipadas = {};
    let vinculos = 0;
    for (const [uid, eq] of deOniricos(r.equipadas, 200)) {
      if (vinculos >= cap) break;
      if (!isObj(eq)) continue;
      const slots = sanitizarMapaSeguro(eq, 8, 'str');
      if (!Object.keys(slots).length) continue;
      equipadas[String(uid).slice(0, 64)] = slots;
      vinculos += 1;
    }
    const predefinicoes = {};
    for (const [uid, sets] of deOniricos(r.predefinicoes, 120)) {
      if (!isObj(sets)) continue;
      const clean = {};
      for (const [nome, slots] of Object.entries(sets).slice(0, 8)) {
        if (isObj(slots)) clean[String(nome).slice(0, 32)] = sanitizarMapaSeguro(slots, 6, 'str');
      }
      predefinicoes[String(uid).slice(0, 64)] = clean;
    }
    out.reliquias = {
      bolsa,
      equipadas,
      predefinicoes,
      capacidade: cap,
      poReforco: Math.max(0, Math.floor(Number(r.poReforco) || 0)),
      seq: Math.max(0, Math.floor(Number(r.seq) || 0)),
    };
  }

  if (idle.missoes && typeof idle.missoes === 'object') {
    const m = idle.missoes;
    const campanhaNpcs = {};
    if (m.campanhaNpcs && typeof m.campanhaNpcs === 'object') {
      for (const [id, v] of Object.entries(m.campanhaNpcs).slice(0, 60)) {
        if (v && typeof v === 'object') {
          campanhaNpcs[String(id).slice(0, 32)] = {
            estado: ['disponivel', 'ativa', 'pronta', 'concluida'].includes(v.estado) ? v.estado : 'disponivel',
            progresso: Math.max(0, Math.floor(Number(v.progresso) || 0)),
          };
        }
      }
    }
    out.missoes = {
      paralelasAtivas: sanitizarMapaSeguro(m.paralelasAtivas, 300, 'int0'),
      paralelasInicioAcao: sanitizarMapaSeguro(m.paralelasInicioAcao, 300, 'int0'),
      paralelasConcluidas: sanitizarMapaSeguro(m.paralelasConcluidas, 300, 'bool'),
      ...(m.reliquiaMareNasRedesPendente === true && m.paralelasConcluidas?.par_1_1 === true
        ? { reliquiaMareNasRedesPendente: true } : {}),
      acoesParalelas: sanitizarMapaSeguro(m.acoesParalelas, 40, 'int'),
      campanhaNpcs,
      enfeitesRefugio: sanitizarMapaSeguro(m.enfeitesRefugio, 24, 'bool'),
      titulos: sanitizarMapaSeguro(m.titulos, 300, 'bool'),
      progresso: sanitizarMapaSeguro(m.progresso, 100, 'int'),
      marcosColetados: sanitizarMapaSeguro(m.marcosColetados, 100, 'bool'),
      ...(Number.isSafeInteger(m.marcoInvocacoesPermanentesResgatado) && m.marcoInvocacoesPermanentesResgatado >= 50 &&
        m.marcoInvocacoesPermanentesResgatado % 50 === 0 ? { marcoInvocacoesPermanentesResgatado: m.marcoInvocacoesPermanentesResgatado } : {}),
    };
  }

  if (idle.armasUnicas && typeof idle.armasUnicas === 'object') {
    const a = idle.armasUnicas;
    const possuidas = {};
    if (a.possuidas && typeof a.possuidas === 'object') {
      for (const [slug, st] of Object.entries(a.possuidas).slice(0, 120)) {
        if (st && typeof st === 'object') {
          possuidas[String(slug).slice(0, 32)] = {
            reforco: Math.max(0, Math.min(5, Math.floor(Number(st.reforco) || 0))),
            viaNivel100: Boolean(st.viaNivel100),
          };
        }
      }
    }
    out.armasUnicas = {
      fragmentos: sanitizarMapaSeguro(a.fragmentos, 120, 'int'),
      possuidas,
      equipadas: sanitizarMapaSeguro(a.equipadas, 200, 'str'),
      poUnico: Math.max(0, Math.floor(Number(a.poUnico) || 0)),
      ...(Number.isSafeInteger(a.fragmentosUniversais) && a.fragmentosUniversais >= 0
        ? { fragmentosUniversais: a.fragmentosUniversais } : {}),
      escolhasPendentes: Math.max(0, Math.floor(Number(a.escolhasPendentes) || 0)),
      liberadasPorNivel100: sanitizarMapaSeguro(a.liberadasPorNivel100, 120, 'bool'),
    };
  }

  if (idle.torres && typeof idle.torres === 'object') {
    const t = idle.torres;
    const elementais = {};
    if (t.elementais && typeof t.elementais === 'object') {
      for (const [id, v] of Object.entries(t.elementais).slice(0, 12)) {
        if (v && typeof v === 'object') {
          elementais[String(id).slice(0, 24)] = {
            maiorAndar: Math.max(0, Math.min(100, Math.floor(Number(v.maiorAndar) || 0))),
            pagas: sanitizarMapaSeguro(v.pagas, 120, 'bool'),
          };
        }
      }
    }
    const unicas = {};
    if (t.unicas && typeof t.unicas === 'object') {
      for (const [id, v] of Object.entries(t.unicas).slice(0, 8)) {
        if (v && typeof v === 'object') {
          unicas[String(id).slice(0, 24)] = {
            maiorAndar: Math.max(0, Math.min(100, Math.floor(Number(v.maiorAndar) || 0))),
            pagas: sanitizarMapaSeguro(v.pagas, 120, 'bool'),
          };
        }
      }
    }
    const unicasDiarias = {};
    if (t.unicasDiarias && typeof t.unicasDiarias === 'object') {
      for (const [id, v] of Object.entries(t.unicasDiarias).slice(0, 8)) {
        if (v && typeof v === 'object') unicasDiarias[String(id).slice(0, 24)] = sanitizarMapaSeguro(v, 120, 'int');
      }
    }
    const sazonais = {};
    if (t.sazonais && typeof t.sazonais === 'object') {
      for (const [id, v] of Object.entries(t.sazonais).slice(0, 8)) {
        if (v && typeof v === 'object') {
          sazonais[String(id).slice(0, 24)] = {
            ciclo: Math.max(0, Math.floor(Number(v.ciclo) || 0)),
            maiorAndar: Math.max(0, Math.min(100, Math.floor(Number(v.maiorAndar) || 0))),
            pagas: sanitizarMapaSeguro(v.pagas, 120, 'bool'),
          };
        }
      }
    }
    const comprasTickets = {};
    if (t.comprasTickets && typeof t.comprasTickets === 'object') {
      for (const [id, v] of Object.entries(t.comprasTickets).slice(0, 32)) {
        if (v && typeof v === 'object') {
          comprasTickets[String(id).slice(0, 24)] = {
            dia: Math.max(0, Math.floor(Number(v.dia) || 0)),
            qtd: Math.max(0, Math.min(20, Math.floor(Number(v.qtd) || 0))),
          };
        }
      }
    }
    out.torres = {
      elementais,
      treinoDiario: {
        dia: Math.max(0, Math.floor(Number(t.treinoDiario?.dia) || 0)),
        usos: Math.max(0, Math.min(10, Math.floor(Number(t.treinoDiario?.usos) || 0))),
      },
      unicas,
      unicasDiarias,
      sazonais,
      recompensasUnicas: sanitizarMapaSeguro(t.recompensasUnicas, 16, 'int'),
      tickets: sanitizarMapaSeguro(t.tickets, 32, 'int'),
      comprasTickets,
      batalhasPagas: sanitizarMapaSeguro(t.batalhasPagas, 300, 'bool'),
    };
  }

  // N278 — exp precisa ser objeto: exp string sobrevive ao sanitizador e expDe
  // lança no Object.assign (Cannot assign to read only property '0') — quebra
  // menu Expansão, invocação e Login 7d. expDe já preenche os defaults.
  if ('exp' in out) {
    if (!isObj(idle.exp)) {
      out.exp = {};
    } else {
      const exp = { ...idle.exp };
      if (Object.hasOwn(exp, 'orbesBanner')) exp.orbesBanner = normalizarOrbesBanner(exp.orbesBanner);
      if (isObj(idle.exp.ticketsPorBanner)) {
        exp.ticketsPorBanner = sanitizarMapaSeguro(idle.exp.ticketsPorBanner, 16, 'int');
      }
      // N250 — fab precisa ser objeto com sub-campos válidos (sanitizarFab):
      // o bloco passava cru e travava avancarGestao (gestao/obras/producao/
      // fabricacao/log string, profissoes/estruturas string, elemento null,
      // nivel string, ultimoLote corrompido).
      if ('fab' in idle.exp) exp.fab = sanitizarFab(idle.exp.fab);
      out.exp = exp;
    }
  }

  // N301 — hw precisa ser objeto: o container string passa cru (não está na
  // lista de exclusão) e hwDe lança TypeError ao atribuir h.tickets = 0 sobre a
  // string — quebra Fazenda/Mochila/poções/Torre/Halloween e o loop vivo via
  // talvezDoce. hwDe já preenche os defaults quando o container é {}.
  // Sub-campos de hw quando hw JÁ é objeto são N309 (próximo disparo).
  if ('hw' in out && !isObj(idle.hw)) {
    out.hw = {};
  }

  // N309 — hw precisa validar TODOS os sub-campos quando hw JÁ é objeto (o N301
  // só validava o container): tickets/contador/doces/pocoes/loja/historico/
  // comprasTicketsDia/total passam crus via ...h e a torre passa crua via
  // ...h.torre (rapidasPagas) ou inteira quando não-objeto. Reconstruir tudo
  // explicitamente, sem spread — hwDe é a única guarda depois do load e usa
  // ||= / atribuição direta, que mantém string truthy e lança em strict.
  if (isObj(idle.hw)) {
    const h = idle.hw;
    const lojaDiaria = {};
    if (isObj(h.lojaDiaria)) {
      for (const [id, v] of Object.entries(h.lojaDiaria).slice(0, 32)) {
        if (isObj(v)) lojaDiaria[String(id).slice(0, 32)] = { dia: Math.max(0, Math.floor(Number(v.dia) || 0)), qtd: Math.max(0, Math.min(50, Math.floor(Number(v.qtd) || 0))) };
      }
    }
    const buffsAtivos = {};
    if (isObj(h.buffsAtivos)) {
      for (const [id, v] of Object.entries(h.buffsAtivos).slice(0, 16)) {
        if (isObj(v)) buffsAtivos[String(id).slice(0, 24)] = { bonusPct: Math.max(0, Math.min(500, Number(v.bonusPct) || 0)), ateMs: Math.max(0, Math.floor(Number(v.ateMs) || 0)) };
      }
    }
    // Torre não-objeto vira o default de hwDe; rapidasPagas string quebra
    // batalhaRapidaHalloween (Object.defineProperty sobre string, depois de
    // creditar prêmios e consumir o ticket).
    const torreHw = isObj(h.torre) ? {
      liberada: Math.max(1, Math.min(4, Math.floor(Number(h.torre.liberada) || 1))),
      dif: Math.max(1, Math.min(4, Math.floor(Number(h.torre.dif) || 1))),
      andar: Math.max(1, Math.min(100, Math.floor(Number(h.torre.andar) || 1))),
      tickets: Math.max(0, Math.floor(Number(h.torre.tickets) || 0)),
      maior: sanitizarMapaSeguro(h.torre.maior, 8, 'int'),
      pagos: sanitizarMapaSeguro(h.torre.pagos, 80, 'bool'),
      andaresPagos: sanitizarMapaSeguro(h.torre.andaresPagos, 450, 'bool'),
      rapidasPagas: sanitizarMapaSeguro(h.torre.rapidasPagas, 450, 'bool'),
    } : { liberada: 1, maior: {}, pagos: {}, dif: 1, andar: 1 };
    out.hw = {
      tickets: Math.max(0, Math.floor(Number(h.tickets) || 0)),
      contador: sanitizarMapaSeguro(h.contador, 32, 'int'),
      doces: Math.max(0, Math.floor(Number(h.doces) || 0)),
      pocoes: sanitizarMapaSeguro(h.pocoes, 32, 'int'),
      loja: sanitizarMapaSeguro(h.loja, 64, 'int'),
      torre: torreHw,
      historico: Array.isArray(h.historico)
        ? h.historico.filter((x) => typeof x === 'string').map((x) => x.slice(0, 120)).slice(-60)
        : [],
      comprasTicketsDia: isObj(h.comprasTicketsDia)
        ? { dia: Math.max(0, Math.floor(Number(h.comprasTicketsDia.dia) || 0)), quantidade: Math.max(0, Math.floor(Number(h.comprasTicketsDia.quantidade) || 0)) }
        : { dia: 0, quantidade: 0 },
      total: Math.max(0, Math.floor(Number(h.total) || 0)),
      lojaDiaria,
      ovos: sanitizarMapaSeguro(h.ovos, 32, 'int'),
      buffsAtivos,
      cosmeticos: sanitizarMapaSeguro(h.cosmeticos, 64, 'bool'),
    };
  }

  // N324 — torreEstrelas precisa ser objeto com sub-mapas válidos: torreEstrelasDe
  // usa ||=, que mantém string truthy, e concluirAndarTorreEstrelas escreve em
  // maiorAndar/pagas/batalhasPagas/tentativas.usadas — atribuição sobre string
  // lança TypeError em strict e trava a Torre de Estrelas na primeira vitória.
  // Ausente continua ausente (torreEstrelasDe cria {}).
  if ('torreEstrelas' in out) {
    const t = idle.torreEstrelas;
    out.torreEstrelas = isObj(t) ? {
      maiorAndar: sanitizarMapaSeguro(t.maiorAndar, 8, 'int'),
      pagas: sanitizarMapaSeguro(t.pagas, 200, 'bool'),
      batalhasPagas: sanitizarMapaSeguro(t.batalhasPagas, 50, 'bool'),
      tentativas: isObj(t.tentativas)
        ? { dia: Math.max(0, Math.floor(Number(t.tentativas.dia) || 0)), usadas: sanitizarMapaSeguro(t.tentativas.usadas, 8, 'int') }
        : {},
    } : {};
  }

  // N337 — incubadora precisa ser objeto com chocando array de entradas válidas:
  // atualizarIncubadora lê o campo cru e .some lança com chocando string a cada
  // segundo; entrada com fim não-numérico nunca choca (agora >= 'lixo' é falso)
  // e estadoIncubadora devolve restanteMs NaN — a vaga fica ocupada para sempre.
  // Entradas com fim inválido são descartadas (o ovo já estava perdido: com fim
  // corrompido ele nunca chocaria). Ausente continua ausente.
  if ('incubadora' in out) {
    const inc = idle.incubadora;
    out.incubadora = isObj(inc) ? {
      upgrades: Math.max(0, Math.floor(Number(inc.upgrades) || 0)),
      chocando: Array.isArray(inc.chocando)
        ? inc.chocando
          .filter((x) => x && typeof x === 'object' && x.ovo && Number.isFinite(Number(x.fim)))
          .map((x) => ({ ovo: x.ovo, inicio: Math.max(0, Math.floor(Number(x.inicio) || 0)), fim: Math.floor(Number(x.fim)) }))
          .slice(0, 8)
        : [],
      historico: Array.isArray(inc.historico)
        ? inc.historico.filter((r) => r && typeof r === 'object').slice(0, 100)
        : [],
    } : {};
  }

  // N360 — revanches precisa ser objeto com sub-mapas válidos: revancheDe usa
  // ||=, que mantém string truthy, e concluirRevancheChefe/craftarChefe escrevem
  // em cooldowns/concluidas/craftsPagos — atribuição sobre string lança TypeError
  // e trava a conclusão da revanche (e o craft). concluidas/craftsPagos guardam
  // OBJETOS resultado (espalhados no retorno jaPago/jaAplicado) — preservar as
  // entradas-objeto, nunca converter para bool. emAndamento truthy não-objeto
  // trava a revanche para sempre (Boolean). Ausente continua ausente.
  if ('revanches' in out) {
    const r = idle.revanches;
    out.revanches = isObj(r) ? {
      cooldowns: sanitizarMapaSeguro(r.cooldowns, 32, 'int'),
      concluidas: sanitizarMapaObjetos(r.concluidas, 200),
      craftsPagos: sanitizarMapaObjetos(r.craftsPagos, 64),
      emAndamento: isObj(r.emAndamento) ? r.emAndamento : null,
    } : { cooldowns: {}, emAndamento: null, concluidas: {}, craftsPagos: {} };
  }

  if (isObj(idle.calaboucos)) {
    const c = idle.calaboucos;
    out.calaboucos = {
      maiorNivel: sanitizarMapaSeguro(c.maiorNivel, 16, 'int'),
      todosVivos: sanitizarMapaSeguro(c.todosVivos, 200, 'bool'),
      moedas: Math.max(0, Math.floor(Number(c.moedas) || 0)),
      batalhasPagas: sanitizarMapaSeguro(c.batalhasPagas, 300, 'bool'),
    };
  }

  if (isObj(idle.domadores)) {
    const d = idle.domadores;
    const progresso = {};
    if (isObj(d.progresso)) {
      for (const [id, v] of Object.entries(d.progresso).slice(0, 12)) {
        if (isObj(v)) {
          progresso[String(id).slice(0, 24)] = {
            nivel: Math.max(1, Math.min(100, Math.floor(Number(v.nivel) || 1))),
            xp: Math.max(0, Math.floor(Number(v.xp) || 0)),
          };
        }
      }
    }
    const desbloqueados = sanitizarMapaSeguro(d.desbloqueados, 12, 'bool');
    desbloqueados.azazel = true;
    const ativo = typeof d.ativo === 'string' && d.ativo.slice(0, 24) || 'azazel';
    out.domadores = {
      ativo: desbloqueados[ativo] ? ativo : 'azazel',
      desbloqueados,
      progresso,
      eventosPagos: sanitizarMapaSeguro(d.eventosPagos, 300, 'bool'),
    };
  }

  if (isObj(idle.missoesRotacao)) {
    const r = idle.missoesRotacao;
    const dia = isObj(r.diaria) ? r.diaria : {};
    const sem = isObj(r.semanal) ? r.semanal : {};
    out.missoesRotacao = {
      diaria: {
        dia: Math.max(0, Math.floor(Number(dia.dia) || 0)),
        progresso: sanitizarMapaSeguro(dia.progresso, 24, 'int'),
        coletadas: sanitizarMapaSeguro(dia.coletadas, 24, 'bool'),
        bauColetado: dia.bauColetado === true,
      },
      semanal: {
        semana: Math.max(0, Math.floor(Number(sem.semana) || 0)),
        progresso: sanitizarMapaSeguro(sem.progresso, 24, 'int'),
        coletadas: sanitizarMapaSeguro(sem.coletadas, 24, 'bool'),
        bauColetado: sem.bauColetado === true,
      },
    };
  }

  // N276 — jogador precisa ser objeto: com string/número, o ramo _pronto de
  // garantirEstadoIdle lança ao escrever jogador.atributos e o boot quebra.
  // Espelho de criarEstadoIdle (regiao1-idle.js:186-193); hp 120 = HP_INICIAL_DOMADOR.
  if (!isObj(idle.jogador)) {
    out.jogador = { xp: 0, hp: 120, sanidade: 100, abatesTotais: 0, capturasTotais: 0, atributos: { for: 0, vit: 0, men: 0, vin: 0, sor: 0 } };
  }

  // N275 — codex precisa ser um mapa válido: especies string quebra registrarCodexEquipe
  // (especies[nome] = ... sobre string lança em strict) e o boot quebra. Entradas com a
  // forma { visto, abates, capturas, obtido? } de registrarCodexEspecie.
  if (!isObj(idle.codex)) {
    out.codex = { especies: {}, areasVisitadas: {}, bosses: {}, itens: {} };
  } else {
    const cx = idle.codex;
    const especies = {};
    if (isObj(cx.especies)) {
      for (const [nome, v] of Object.entries(cx.especies).slice(0, 512)) {
        if (v && typeof v === 'object' && !Array.isArray(v)) {
          especies[String(nome).slice(0, 64)] = {
            visto: Boolean(v.visto),
            abates: Math.max(0, Math.floor(Number(v.abates) || 0)),
            capturas: Math.max(0, Math.floor(Number(v.capturas) || 0)),
            ...(v.obtido === true ? { obtido: true } : {}),
          };
        }
      }
    }
    out.codex = {
      especies,
      areasVisitadas: sanitizarMapaSeguro(cx.areasVisitadas, 512, 'bool'),
      bosses: sanitizarMapaSeguro(cx.bosses, 512, 'bool'),
      itens: sanitizarMapaSeguro(cx.itens, 512, 'bool'),
    };
  }

  if (isObj(idle.jogador) && isObj(idle.jogador.perfil)) {
    const pf = idle.jogador.perfil;
    const limpaLista = (arr, defVal) => {
      const base = Array.isArray(arr) ? arr.filter((x) => typeof x === 'string').map((x) => x.slice(0, 48)).slice(0, 100) : [];
      if (!base.includes(defVal)) base.unshift(defVal);
      return [...new Set(base)];
    };
    const foto = isObj(pf.foto)
      ? {
          status: ['nenhuma', 'pendente', 'aprovada', 'reprovada'].includes(pf.foto.status) ? pf.foto.status : 'nenhuma',
          url: typeof pf.foto.url === 'string' ? pf.foto.url.slice(0, 512) : null,
          motivo: typeof pf.foto.motivo === 'string' ? pf.foto.motivo.slice(0, 160) : '',
        }
      : { status: 'nenhuma', url: null, motivo: '' };
    out.jogador = {
      ...idle.jogador,
      perfil: {
        moldura: typeof pf.moldura === 'string' ? pf.moldura.slice(0, 48) : 'farol',
        icone: typeof pf.icone === 'string' ? pf.icone.slice(0, 48) : 'padrao',
        retrato: pf.retrato === 'icone' ? 'icone' : 'foto',
        desbloqueadas: limpaLista(pf.desbloqueadas, 'farol'),
        iconesDesbloqueados: limpaLista(pf.iconesDesbloqueados, 'padrao'),
        foto,
      },
    };
  } else if (isObj(idle.jogador) && 'perfil' in idle.jogador) {
    // N303 — perfil precisa ser objeto: perfil string passa cru e entregar
    // atribui perfil.desbloqueadas sobre a string (TypeError) no resgate
    // Premium do Passe (molduras 10/30/60/90, ícones 20/40/70/80). Reconstrói
    // com os mesmos defaults do bloco acima (como perfilDomadorDe já faz no
    // cartão do Domador). Perfil ausente continua ausente (entregar e
    // perfilDomadorDe recriam com || {}).
    out.jogador = {
      ...idle.jogador,
      perfil: {
        moldura: 'farol', icone: 'padrao', retrato: 'foto',
        desbloqueadas: ['farol'], iconesDesbloqueados: ['padrao'],
        foto: { status: 'nenhuma', url: null, motivo: '' },
      },
    };
  }

  // N266 — atributos precisam ser números finitos >= 0 (só validação de tipo;
  // NUNCA muda taxas, valores de SOR, recompensas, chances ou economia): sor = {}
  // (truthy, passa pelo || 0) dá NaN em multiplicadorOuroDomador
  // (regiao1-progressao.js:76) e envenena o ouro do Idle/offline; string em for
  // trava os pontos de Domador (lock-out / NaN). O bloco vai DEPOIS do de perfil,
  // que reconstrói out.jogador a partir de idle.jogador.
  // N298 — hp precisa ser número finito >= 0 e abatesTotais inteiro >= 0: hp
  // string vira NaN em resolverAbateAutoDireto (regiao1-idle.js:573) e em hpJog
  // (regiao1.js:1187) e envenena a batalha manual; o descanso automático nunca
  // dispara com NaN. abatesTotais string concatena (:574, :690, '5'+1 = '51').
  // hp não-numérico volta a 120 (HP_INICIAL_DOMADOR, mesmo default do bloco
  // N276); hp 0 é válido (o descanso restaura) e é preservado. Só validação
  // de tipo. N527 — jogador.xp NÃO é seguro: a vitória manual e a quest
  // somam direto (regiao1.js idle.jogador.xp += xpGanho), então xp string
  // concatena ('5' + 25 = '525') e infla o nível do Domador. Normaliza só
  // se o campo existe, sem mudar o formato de saves sem xp.
  if (isObj(out.jogador)) {
    const atr = out.jogador.atributos;
    const numAttr = (v) => (Number.isFinite(Number(v)) ? Math.max(0, Math.floor(Number(v))) : 0);
    out.jogador = {
      ...out.jogador,
      hp: Number.isFinite(Number(out.jogador.hp)) ? Math.max(0, Math.floor(Number(out.jogador.hp))) : 120,
      abatesTotais: Math.max(0, Math.floor(Number(out.jogador.abatesTotais) || 0)),
      atributos: { for: numAttr(atr?.for), vit: numAttr(atr?.vit), men: numAttr(atr?.men), vin: numAttr(atr?.vin), sor: numAttr(atr?.sor) },
    };
    if ('xp' in out.jogador) out.jogador.xp = Math.max(0, Math.floor(Number(out.jogador.xp) || 0));
  }

  return out;
}

export function serializarEstado(estado) {
  return JSON.stringify(estado);
}

export function desserializarEstado(texto) {
  const base = criarEstadoInicial();
  if (!texto) return base;
  try {
    const salvo = JSON.parse(texto);
    if (!salvo || typeof salvo !== 'object') return base;
    if (typeof salvo.mapaAtual === 'string') base.mapaAtual = salvo.mapaAtual;
    if (Array.isArray(salvo.posicaoPx) && salvo.posicaoPx.length === 2) base.posicaoPx = salvo.posicaoPx;
    if (salvo.forma === 'azazel' || salvo.forma === 'noctarn') base.forma = salvo.forma;
    if (salvo.teleportes && typeof salvo.teleportes === 'object') {
      for (const id of Object.keys(base.teleportes)) {
        if (salvo.teleportes[id]) {
          base.teleportes[id] = {
            descoberto: Boolean(salvo.teleportes[id].descoberto),
            ativo: Boolean(salvo.teleportes[id].ativo),
          };
        }
      }
    }
    if (salvo.quests && typeof salvo.quests === 'object') {
      for (const id of Object.keys(base.quests)) {
        if (['bloqueada', 'disponivel', 'ativa', 'concluida'].includes(salvo.quests[id])) {
          base.quests[id] = salvo.quests[id];
        }
      }
    }
    if (salvo.pistas && typeof salvo.pistas === 'object') {
      base.pistas = { ...salvo.pistas };
    }
    if (salvo.bossesDerrotados && typeof salvo.bossesDerrotados === 'object') {
      for (const id of Object.keys(base.bossesDerrotados)) {
        base.bossesDerrotados[id] = Boolean(salvo.bossesDerrotados[id]);
      }
    }
    base.tremLiberado = Boolean(salvo.tremLiberado);
    base.viagemTremConcluida = Boolean(salvo.viagemTremConcluida);
    if (salvo.desbloqueios && typeof salvo.desbloqueios === 'object') {
      // N471 — desbloqueios.fazenda precisa exigir booleano: save com
      // 'fazenda':'x' virava true com Boolean() e exibia o botão da Fazenda
      // sem a quest de desbloqueio ter sido concluída.
      base.desbloqueios.fazenda = salvo.desbloqueios.fazenda === true;
      base.desbloqueios.corrida = Boolean(salvo.desbloqueios.corrida);
    }
    if (salvo.recompensas && typeof salvo.recompensas === 'object') {
      base.recompensas.gold = Number(salvo.recompensas.gold) || 0;
      base.recompensas.diamantes = Number(salvo.recompensas.diamantes) || 0;
      base.recompensas.xp = Number(salvo.recompensas.xp) || 0;
    }
    if (salvo.regioes && typeof salvo.regioes === 'object') {
      const reg = salvo.regioes;
      if (typeof reg.atual === 'string' && /^r([1-9]|1[0-2])$/.test(reg.atual)) {
        base.regioes.atual = reg.atual;
      }
      const copiarBoolMap = (src) => {
        const out = {};
        if (src && typeof src === 'object') {
          for (const [k, v] of Object.entries(src).slice(0, 100)) {
            if (v) out[String(k).slice(0, 64)] = true;
          }
        }
        return out;
      };
      base.regioes.chefesDerrotados = copiarBoolMap(reg.chefesDerrotados);
      base.regioes.primeiraVitoria = copiarBoolMap(reg.primeiraVitoria);
      base.regioes.pistas = copiarBoolMap(reg.pistas);
      if (reg.missoes && typeof reg.missoes === 'object') {
        const out = {};
        for (const [k, v] of Object.entries(reg.missoes).slice(0, 100)) {
          if (['disponivel', 'ativa', 'concluida'].includes(v)) out[String(k).slice(0, 64)] = v;
        }
        base.regioes.missoes = out;
      }
      base.regioes.progressoMissoes = sanitizarMapaSeguro(reg.progressoMissoes, 120, 'int');
      base.regioes.abatesR2 = Math.max(0, Math.floor(Number(reg.abatesR2) || 0));
    }
    if (base.tremLiberado || (base.bossesDerrotados.BOSS_E && base.bossesDerrotados.BOSS_D)) {
      base.regioes.chefesDerrotados.r1 = true;
    }
    if (salvo.idle && typeof salvo.idle === 'object') {
      base.idle = sanitizarIdleProgressao(salvo.idle);
    }
    // conta da versão pública: inicial escolhido, concessão do bônus e validade do VIP
    if (salvo.conta && typeof salvo.conta === 'object') {
      const c = salvo.conta;
      const nome = validarNickRegiao1(c.nome);
      base.conta = { ...(nome ? { nome } : {}), uid: typeof c.uid === 'string' ? c.uid : undefined, inicial: typeof c.inicial === 'string' ? c.inicial : undefined, bonusEm: Number(c.bonusEm) || undefined, vipAte: Number(c.vipAte) || undefined };
    }
    return base;
  } catch {
    return base;
  }
}
