// Missões secundárias do catálogo por capítulo e Missões de Marco (conquistas com coleta única).
// Regras 100% puras (sem DOM).
import {
  CAPITULOS_CAMPANHA_MINI,
  FASES_CAMPANHA_POR_ID,
  concederDropsRepeticaoMini,
  campanhaMiniDe,
  estrelasDoCapitulo,
  adicionarEssencia,
  concederReliquiaCampanha,
  registrarGanchoMarcoCampanha,
} from './regiao1-campanha-mini-regras.js';
import { darPocao, registrarGanchoMarcoPocao } from './regiao1-halloween-regras.js';
import { expDe, registrarGanchoMarcoInvocacao } from './regiao1-exp-regras.js';
import { registrarGanchoMarcoEvolucao } from './regiao1-regras-sonho.js';
import { linhagemArmaUnicaDe } from './regiao1-torres-regras.js';

const MARE_NAS_REDES_ID = 'par_1_1';
const PARALELAS_ESPECIFICAS = {
  1: [
    { titulo: 'Maré nas Redes', npc: 'Maren, a Pescadora', fala: 'As correntes trouxeram fragmentos da tempestade até as clareiras costeiras.', tituloPerfil: 'Vigia da Maré' },
    { titulo: 'Raízes do Vale', npc: 'Helena, a Zeladora', fala: 'As trilhas antigas da praça despertam quando você limpa os espíritos errantes.', tituloPerfil: 'Guardião da Praça' },
    { titulo: 'Último Apito', npc: 'Branca, a Maquinista', fala: 'A ferrovia do vale precisa de trilhos livres até o campanário.', tituloPerfil: 'Condutor do Vale' },
  ],
  2: [
    { titulo: 'O apicultor desaparecido', npc: 'Melissa, a Apicultora', fala: 'Um dos nossos apicultores sumiu perto dos terraços dourados. Siga os favos!', tituloPerfil: 'Amigo da Colmeia' },
    { titulo: 'Resina nas Cristas', npc: 'Melissa, a Apicultora', fala: 'As cristas estão pingando resina viva. Contenha os enxames antes da colheita.', tituloPerfil: 'Limpador de Resina' },
    { titulo: 'O sino de bronze', npc: 'Bram, o Sinaleiro', fala: 'O velho sino de bronze ecoa perto das ruínas reais; recupere o badalo.', tituloPerfil: 'Portador do Sino' },
  ],
};

const NPCS_POR_CAPITULO = {
  3: 'Orin, o Falcoeiro',
  4: 'Nara da Salina',
  5: 'Tecelã Lira',
  6: 'Oleiro Thales',
  7: 'Lapidador Kael',
  8: 'Irmã Sílvia',
  9: 'Ferreiro Torin',
  10: 'Vigia Freya',
  11: 'Sábio Zafir',
  12: 'Faroleiro Cassio',
};

const ENFEITES_POR_CAPITULO = [
  'Sino de Bronze do Vale',
  'Favo Dourado de Âmbar',
  'Pena da Alvorada',
  'Ânfora do Mangue',
  'Tear do Vento',
  'Vaso de Terracota',
  'Drusa de Ametista',
  'Incensário da Bruma',
  'Bigorna Miniatura',
  'Cristal da Aurora',
  'Ampulheta de Vitral',
  'Miniatura do Farol',
];

const TITULO_PARALELA = (capNome, ordem) => [
  `Batedor de ${capNome}`, `Sentinela de ${capNome}`, `Campeão de ${capNome}`,
  `Rastreador de ${capNome}`, `Vigia de ${capNome}`, `Desbravador de ${capNome}`,
][((ordem - 1) % 6)];

const ACOES_PARALELAS_MODELOS = [
  { tipoAcao: 'fortalecer_reliquia', metaBase: 5, texto: (m) => `Fortalecer relíquias ${m} vezes` },
  { tipoAcao: 'subir_nivel_onirico', metaBase: 3, texto: (m) => `Subir o nível de Oníricos ${m} vezes` },
  { tipoAcao: 'vencer_batalha_campanha', metaBase: 2, texto: (m) => `Vencer ${m} batalhas na Campanha Mini` },
  { tipoAcao: 'vencer_andar_torre', metaBase: 2, texto: (m) => `Vencer ${m} batalhas de Torre (Estrelas, Elemental ou Única)` },
  { tipoAcao: 'vencer_calabouco', metaBase: 1, texto: (m) => `Concluir ${m} descida(s) em Calabouços de Relíquias` },
  { tipoAcao: 'invocar_banner', metaBase: 1, texto: (m) => `Realizar ${m} invocação(ões) no Banner` },
];

const MODELOS_PARALELAS_EXTRA = [
  { sufixo: 'Forja de Relíquias', obj: 'Fortalecer uma relíquia 5 vezes na aba Relíquias', req: 1, diam: 15, ouro: 250, acaoIdx: 0 },
  { sufixo: 'Treino da Equipe', obj: 'Subir o nível de Oníricos 3 vezes em batalhas ou poções', req: 2, diam: 15, ouro: 300, acaoIdx: 1 },
  { sufixo: 'Marcha na Campanha', obj: 'Vencer 2 batalhas na Campanha Mini do capítulo', req: 2, diam: 20, ouro: 350, acaoIdx: 2 },
  { sufixo: 'Ascensão nas Torres', obj: 'Concluir 2 andares nas Torres Elementais', req: 3, diam: 20, ouro: 400, acaoIdx: 3 },
  { sufixo: 'Caça às Relíquias', obj: 'Concluir 1 Calabouço de Relíquias', req: 4, diam: 20, ouro: 450, acaoIdx: 4 },
  { sufixo: 'Chamado do Banner', obj: 'Realizar 1 invocação no Banner Permanente', req: 4, diam: 20, ouro: 450, acaoIdx: 5 },
  { sufixo: 'Reforço de Elite', obj: 'Fortalecer relíquias 5 vezes', req: 5, diam: 25, ouro: 500, acaoIdx: 0 },
  { sufixo: 'Evolução de Equipe', obj: 'Subir o nível de Oníricos 3 vezes', req: 5, diam: 25, ouro: 550, acaoIdx: 1 },
  { sufixo: 'Fenda Elemental', obj: 'Vencer 2 batalhas na Campanha Mini', req: 6, diam: 25, ouro: 600, acaoIdx: 2 },
  { sufixo: 'Escalada Elemental', obj: 'Concluir 2 andares nas Torres', req: 6, diam: 25, ouro: 600, acaoIdx: 3 },
  { sufixo: 'Altar das Relíquias', obj: 'Concluir 1 Calabouço de Relíquias', req: 7, diam: 30, ouro: 650, acaoIdx: 4 },
  { sufixo: 'Ronda de Invocação', obj: 'Realizar 1 invocação no Banner', req: 7, diam: 30, ouro: 700, acaoIdx: 5 },
  { sufixo: 'Oficina de Ouro', obj: 'Fortalecer relíquias 5 vezes', req: 8, diam: 30, ouro: 750, acaoIdx: 0 },
  { sufixo: 'Treino Intenso', obj: 'Subir o nível de Oníricos 3 vezes', req: 8, diam: 30, ouro: 800, acaoIdx: 1 },
  { sufixo: 'Escudo do Povo', obj: 'Vencer 2 batalhas na Campanha Mini', req: 9, diam: 35, ouro: 850, acaoIdx: 2 },
  { sufixo: 'Desafio da Torre', obj: 'Concluir 2 andares nas Torres', req: 9, diam: 35, ouro: 900, acaoIdx: 3 },
  { sufixo: 'Crônica Final do Reino', obj: 'Concluir 1 Calabouço após o chefe', req: 10, diam: 40, ouro: 1000, acaoIdx: 4 },
];

export const MISSOES_PARALELAS_CATALOGO = CAPITULOS_CAMPANHA_MINI.flatMap((cap) => {
  const cNum = cap.capitulo;
  const esp = PARALELAS_ESPECIFICAS[cNum];
  const npcPadrao = NPCS_POR_CAPITULO[cNum] || `Emissário de ${cap.nome}`;
  const reqFases = [3, 6, 9];
  const base3 = [1, 2, 3].map((ordem) => {
    const reqNum = reqFases[ordem - 1];
    const meta = esp?.[ordem - 1] || {
      titulo: `Crônica ${cNum}.${ordem} · ${cap.nome}`,
      npc: npcPadrao,
      fala: `As trilhas de ${cap.nome} pedem apoio depois da fase ${cNum}-${reqNum}.`,
      tituloPerfil: TITULO_PARALELA(cap.nome, ordem),
    };
    const fBase = cap.fases[reqNum - 1];
    const etapas = [
      { id: 'npc', tipo: 'dialogo', npc: meta.npc, texto: meta.fala },
      { id: 'b1', tipo: 'batalha', titulo: `${meta.titulo} — Batedores`, inimigos: fBase.inimigos.slice(0, 2) },
      { id: 'b2', tipo: 'batalha', titulo: `${meta.titulo} — Guarda`, inimigos: fBase.inimigos },
    ];
    if (ordem === 3) {
      etapas.push({ id: 'b3', tipo: 'batalha', titulo: `${meta.titulo} — Confronto Final`, inimigos: cap.fases[8].inimigos });
    }
    return {
      id: `par_${cNum}_${ordem}`,
      capitulo: cNum,
      ordem,
      faseRequisitoId: `${cNum}-${reqNum}`,
      titulo: meta.titulo,
      objetivo: meta.fala,
      npc: meta.npc,
      elemento: cap.elemento,
      etapas,
      recompensa: {
        diamantes: 30,
        reliquiaRaridade: 'rara',
        reliquiaElemento: cap.elemento,
        tituloPerfil: meta.tituloPerfil,
      },
      enfeiteCapitulo: {
        id: `enf_cap_${cNum}`,
        nome: ENFEITES_POR_CAPITULO[cNum - 1],
      },
    };
  });

  const extras17 = MODELOS_PARALELAS_EXTRA.map((mod, idx) => {
    const ordem = idx + 4;
    const reqNum = mod.req;
    const fBase = cap.fases[Math.min(cap.fases.length - 1, reqNum - 1)];
    const titulo = `${mod.sufixo} · ${cap.nome}`;
    const acaoMod = ACOES_PARALELAS_MODELOS[mod.acaoIdx % ACOES_PARALELAS_MODELOS.length];
    const textoAcao = acaoMod.tipoAcao === 'vencer_batalha_campanha'
      ? `${acaoMod.texto(acaoMod.metaBase)} deste capítulo`
      : acaoMod.tipoAcao === 'invocar_banner'
        ? 'Realizar 1 invocação no Banner Permanente' : acaoMod.texto(acaoMod.metaBase);
    return {
      id: `par_${cNum}_${ordem}`,
      capitulo: cNum,
      ordem,
      faseRequisitoId: `${cNum}-${reqNum}`,
      titulo,
      objetivo: `${textoAcao} (requer fase ${cNum}-${reqNum}).`,
      npc: npcPadrao,
      elemento: cap.elemento,
      acaoObrigatoria: { tipo: acaoMod.tipoAcao, meta: acaoMod.metaBase, desc: textoAcao },
      etapas: [
        { id: 'acao', tipo: 'acao', tipoAcao: acaoMod.tipoAcao, meta: acaoMod.metaBase, titulo: textoAcao, texto: textoAcao },
        { id: 'b1', tipo: 'batalha', titulo: `${titulo} — Confronto`, inimigos: fBase.inimigos.slice(0, 2) },
      ],
      recompensa: {
        diamantes: mod.diam,
        ouro: mod.ouro * cNum,
        reliquiaRaridade: ordem % 5 === 0 ? 'rara' : null,
        reliquiaElemento: cap.elemento,
        tituloPerfil: ordem === 20 ? `Lenda de ${cap.nome}` : null,
      },
      enfeiteCapitulo: {
        id: `enf_cap_${cNum}`,
        nome: ENFEITES_POR_CAPITULO[cNum - 1],
      },
    };
  });

  return [...base3, ...extras17];
});

export const PARALELAS_POR_ID = Object.fromEntries(MISSOES_PARALELAS_CATALOGO.map((m) => [m.id, m]));

const CALABOUCOS_NOMES = [
  { id: 'forja-rubra', label: 'Calabouço de Fogo (Forja Rubra)', elementos: ['fogo', 'eletrico'] },
  { id: 'gruta-mares', label: 'Calabouço de Água (Gruta das Marés)', elementos: ['agua', 'voador'] },
  { id: 'bosque-cativo', label: 'Calabouço de Planta (Bosque Cativo)', elementos: ['planta', 'inseto'] },
  { id: 'mina-profunda', label: 'Calabouço de Rocha (Mina Profunda)', elementos: ['terra', 'pedra', 'aco'] },
  { id: 'templo-alvorecer', label: 'Calabouço de Luz (Templo do Alvorecer)', elementos: ['luz'] },
  { id: 'cripta-velada', label: 'Calabouço de Trevas (Cripta Velada)', elementos: ['trevas', 'fantasma'] },
];

// N346: elemento da relíquia do marco de calabouço. Sorteia entre os elementos
// do calabouço indicado no catálogo (mesmo padrão dos drops do calabouço,
// regiao1-calaboucos-regras.js). Marcos sem calabouço (nv10/nv13) mantêm o
// default 'fogo' — não há elemento canônico a derivar para eles.
function elementoReliquiaDoMarco(premio, rng = Math.random) {
  if (premio?.reliquia?.elemento) return premio.reliquia.elemento;
  const cal = CALABOUCOS_NOMES.find((c) => c.id === premio?.reliquia?.calabouco);
  const elementos = cal?.elementos || [];
  if (!elementos.length) return 'fogo';
  return elementos[Math.floor(rng() * elementos.length) % elementos.length];
}

export const CATALOGO_MARCOS = [
  // Campanha
  { id: 'marco_cm_1_5', categoria: 'Campanha', titulo: 'Conclua a fase 1-5 do Capítulo 1', chave: 'cm_1_5', meta: 1, premio: { diamantes: 30 } },
  { id: 'marco_cap_1', categoria: 'Campanha', titulo: 'Conclua o Capítulo 1', chave: 'capitulosConcluidos', meta: 1, premio: { diamantes: 100 } },
  { id: 'marco_cap_3', categoria: 'Campanha', titulo: 'Conclua o Capítulo 3', chave: 'capitulosConcluidos', meta: 3, premio: { diamantes: 200 } },
  { id: 'marco_cap_6', categoria: 'Campanha', titulo: 'Conclua o Capítulo 6', chave: 'capitulosConcluidos', meta: 6, premio: { diamantes: 300 } },
  { id: 'marco_cap_12', categoria: 'Campanha', titulo: 'Conclua o Capítulo 12', chave: 'capitulosConcluidos', meta: 12, premio: { diamantes: 500 } },
  { id: 'marco_est_30_1', categoria: 'Campanha', titulo: 'Tenha 30★ em 1 capítulo', chave: 'capitulos30Estrelas', meta: 1, premio: { ticketsPermanentes: 5 } },
  { id: 'marco_est_30_3', categoria: 'Campanha', titulo: 'Tenha 30★ em 3 capítulos', chave: 'capitulos30Estrelas', meta: 3, premio: { ticketsPermanentes: 5 } },
  { id: 'marco_est_30_5', categoria: 'Campanha', titulo: 'Tenha 30★ em 5 capítulos', chave: 'capitulos30Estrelas', meta: 5, premio: { ticketsPermanentes: 6 } },
  { id: 'marco_est_30_8', categoria: 'Campanha', titulo: 'Tenha 30★ em 8 capítulos', chave: 'capitulos30Estrelas', meta: 8, premio: { ticketsPermanentes: 6 } },
  { id: 'marco_est_30_12', categoria: 'Campanha', titulo: 'Tenha 30★ em 12 capítulos', chave: 'capitulos30Estrelas', meta: 12, premio: { ticketsPermanentes: 7 } },

  // Calabouços (10 / 50 / 200 vezes para cada um dos 6 + níveis 10 e 13)
  ...CALABOUCOS_NOMES.flatMap((c) => [10, 50, 200].map((meta, idx) => ({
    id: `marco_cal_${c.id}_${meta}`,
    categoria: 'Calabouços',
    titulo: `Conclua o ${c.label} ${meta} vezes`,
    chave: `calabouco:${c.id}`,
    meta,
    premio: {
      diamantes: [30, 60, 120][idx],
      moedasCalabouco: 20,
      reliquia: { raridade: ['rara', 'epica', 'lendaria'][idx], calabouco: c.id },
    },
  }))),
  { id: 'marco_cal_nv10', categoria: 'Calabouços', titulo: 'Vença qualquer calabouço no nível 10', chave: 'calaboucoNivelMax', meta: 10, premio: { reliquia: { raridade: 'lendaria' } } },
  { id: 'marco_cal_nv13', categoria: 'Calabouços', titulo: 'Vença qualquer calabouço no nível 13', chave: 'calaboucoNivelMax', meta: 13, premio: { reliquia: { raridade: 'lendaria' }, diamantes: 50 } },

  // Torres
  { id: 'marco_torre_el_5', categoria: 'Torres', titulo: 'Conclua o andar 5 de uma Torre Elemental', chave: 'torreElementalMax', meta: 5, premio: { diamantes: 20, essencia: { par: 'ignea', tamanho: 'menor', qtd: 5 } } },
  { id: 'marco_torre_el_20', categoria: 'Torres', titulo: 'Conclua o andar 20 de uma Torre Elemental', chave: 'torreElementalMax', meta: 20, premio: { diamantes: 50, essencia: { par: 'mares', tamanho: 'media', qtd: 5 } } },
  { id: 'marco_torre_el_50', categoria: 'Torres', titulo: 'Conclua o andar 50 de uma Torre Elemental', chave: 'torreElementalMax', meta: 50, premio: { diamantes: 100, essencia: { par: 'solar', tamanho: 'maior', qtd: 5 } } },
  { id: 'marco_torre_unica_10', categoria: 'Torres', titulo: 'Conclua o andar 10 da Torre Única', chave: 'torreUnicaMax', meta: 10, premio: { fragmentoEscolha: 1 } },

  // Oníricos
  { id: 'marco_3_nv_20', categoria: 'Oníricos', titulo: 'Eleve 3 Oníricos ao nível 20', chave: 'oniricosNv20', meta: 3, premio: { pocao_xp_p: 2, diamantes: 40 } },
  { id: 'marco_3_nv_50', categoria: 'Oníricos', titulo: 'Eleve 3 Oníricos ao nível 50', chave: 'oniricosNv50', meta: 3, premio: { pocao_xp_m: 2, diamantes: 80 } },
  { id: 'marco_3_nv_100', categoria: 'Oníricos', titulo: 'Eleve 3 Oníricos ao nível 100', chave: 'oniricosNv100', meta: 3, premio: { pocao_xp_g: 2, diamantes: 150, ticketsPermanentes: 1 } },
  { id: 'marco_evo_1', categoria: 'Oníricos', titulo: 'Evolua 1 Onírico', chave: 'evolucoes', meta: 1, premio: { diamantes: 25, essencia: { par: 'verde', tamanho: 'menor', qtd: 5 } } },
  { id: 'marco_evo_5', categoria: 'Oníricos', titulo: 'Evolua 5 Oníricos', chave: 'evolucoes', meta: 5, premio: { diamantes: 60, essencia: { par: 'mineral', tamanho: 'media', qtd: 5 } } },
  { id: 'marco_evo_20', categoria: 'Oníricos', titulo: 'Evolua 20 Oníricos', chave: 'evolucoes', meta: 20, premio: { diamantes: 120, essencia: { par: 'sombria', tamanho: 'maior', qtd: 3 } } },
  { id: 'marco_6_estrelas', categoria: 'Oníricos', titulo: 'Tenha um Onírico 6★', chave: 'estrelasMax', meta: 6, premio: { ticketsPermanentes: 1 } },

  // Relíquias e Armas Únicas
  { id: 'marco_rel_conj_4', categoria: 'Relíquias', titulo: 'Equipe um conjunto completo de 4 peças', chave: 'conjunto4Pecas', meta: 1, premio: { diamantes: 50 } },
  { id: 'marco_rel_mais_15', categoria: 'Relíquias', titulo: 'Reforce uma relíquia até +15', chave: 'reforcoMax', meta: 15, premio: { moedasCalabouco: 20 } },
  { id: 'marco_arma_unica_1', categoria: 'Armas Únicas', titulo: 'Crie a primeira arma única', chave: 'armasUnicasCriadas', meta: 1, premio: { diamantes: 100 } },

  // Coleção e Social
  { id: 'marco_col_10', categoria: 'Coleção', titulo: 'Tenha 10 espécies na coleção', chave: 'especiesColecao', meta: 10, premio: { ticketsPermanentes: 1 } },
  { id: 'marco_col_30', categoria: 'Coleção', titulo: 'Tenha 30 espécies na coleção', chave: 'especiesColecao', meta: 30, premio: { ticketsPermanentes: 3 } },
  { id: 'marco_col_60', categoria: 'Coleção', titulo: 'Tenha 60 espécies na coleção', chave: 'especiesColecao', meta: 60, premio: { ticketsPermanentes: 5 } },
  { id: 'marco_social_guilda', categoria: 'Social', titulo: 'Entre numa guilda / aceite o primeiro contrato', chave: 'socialGuilda', meta: 1, premio: { ouro: 300, diamantes: 20 } },
  { id: 'marco_social_doacoes', categoria: 'Social', titulo: 'Contribua / doe 10 vezes na Guilda', chave: 'socialDoacoes', meta: 10, premio: { ouro: 600, diamantes: 40 } },
];

export const MARCOS_POR_ID = Object.fromEntries(CATALOGO_MARCOS.map((m) => [m.id, m]));

export function missoesDe(save) {
  const idle = save?.idle || (save ? (save.idle = {}) : {});
  if (!idle.missoes || typeof idle.missoes !== 'object') idle.missoes = {};
  const m = idle.missoes;
  m.paralelasAtivas ||= {};
  m.paralelasConcluidas ||= {};
  m.acoesParalelas ||= {};
  m.paralelasInicioAcao ||= {};
  m.campanhaNpcs ||= {};
  m.enfeitesRefugio ||= {};
  m.titulos ||= {};
  m.progresso ||= {};
  m.marcosColetados ||= {};
  return m;
}

function somarAcaoParalela(save, tipoAcao, qtd = 1) {
  if (!tipoAcao) return 0;
  const m = missoesDe(save);
  const n = Math.max(1, Math.floor(Number(qtd) || 1));
  m.acoesParalelas[tipoAcao] = (Number(m.acoesParalelas[tipoAcao]) || 0) + n;
  return m.acoesParalelas[tipoAcao];
}

export function registrarAcaoParalela(save, tipoAcao, qtd = 1) {
  const total = somarAcaoParalela(save, tipoAcao, qtd);
  if (tipoAcao) sincronizarParalelas(save, { avisar: true });
  return total;
}

function armasUnicasBasico(save) {
  const idle = save?.idle || (save ? (save.idle = {}) : {});
  if (!idle.armasUnicas || typeof idle.armasUnicas !== 'object') idle.armasUnicas = {};
  const a = idle.armasUnicas;
  a.fragmentos ||= {};
  a.possuidas ||= {};
  a.equipadas ||= {};
  a.poUnico = Math.max(0, Math.floor(Number(a.poUnico) || 0));
  a.escolhasPendentes = Math.max(0, Math.floor(Number(a.escolhasPendentes) || 0));
  a.liberadasPorNivel100 ||= {};
  return a;
}

// ---- Missões paralelas ----
export function paralelaDesbloqueada(save, missaoId) {
  const def = PARALELAS_POR_ID[missaoId];
  if (!def) return false;
  return Boolean(campanhaMiniDe(save).fases[def.faseRequisitoId]?.vencida);
}

const chaveAcaoParalela = (def, etapa) => etapa.tipoAcao === 'vencer_batalha_campanha'
  ? `${etapa.tipoAcao}:${def.capitulo}` : etapa.tipoAcao;
function dadosAcaoParalela(m, def, etapa, ativa) {
  if (etapa?.tipo !== 'acao') return {};
  const metaAcao = etapa.meta || 1;
  const acaoHistoricoLegado = ativa && !Object.hasOwn(m.paralelasInicioAcao, def.id);
  const chave = acaoHistoricoLegado ? etapa.tipoAcao : chaveAcaoParalela(def, etapa);
  const atual = Number(m.acoesParalelas[chave]) || 0;
  const inicio = Number(m.paralelasInicioAcao[def.id]) || 0;
  const progressoAcao = ativa ? Math.max(0, Math.min(metaAcao, atual - inicio)) : 0;
  return { metaAcao, progressoAcao, acaoPronta: progressoAcao >= metaAcao, acaoHistoricoLegado };
}

let aoMudarParalelas = null;
export function registrarAvisosParalelas(fn) {
  aoMudarParalelas = typeof fn === 'function' ? fn : null;
}
const avisoDaParalela = (def, idx) => idx === def.etapas.length
  ? { tipo:'premio', id:def.id, titulo:def.titulo }
  : def.etapas[idx]?.tipo === 'batalha'
    ? { tipo:'batalha', id:def.id, titulo:def.titulo }
    : null;

// A fase libera a missão, ações reais completam o objetivo e o diálogo fica
// disponível para leitura sem bloquear a batalha. Nunca abre a arena nem paga.
export function sincronizarParalelas(save, { capitulo = null, avisar = false } = {}) {
  const m = missoesDe(save);
  const fases = campanhaMiniDe(save).fases;
  const transicoes = [];
  for (const def of MISSOES_PARALELAS_CATALOGO) {
    if ((capitulo != null && def.capitulo !== capitulo) || m.paralelasConcluidas[def.id] || !fases[def.faseRequisitoId]?.vencida) continue;
    const anterior = m.paralelasAtivas[def.id];
    if (anterior == null) {
      m.paralelasAtivas[def.id] = 0;
      if (def.etapas[0]?.tipo === 'acao') m.paralelasInicioAcao[def.id] = Number(m.acoesParalelas[chaveAcaoParalela(def, def.etapas[0])]) || 0;
    }
    let idx = m.paralelasAtivas[def.id];
    for (let etapa = def.etapas[idx]; etapa; etapa = def.etapas[idx]) {
      if (etapa.tipo !== 'dialogo' && (etapa.tipo !== 'acao' || !dadosAcaoParalela(m, def, etapa, true).acaoPronta)) break;
      idx++;
      delete m.paralelasInicioAcao[def.id];
      const proxima = def.etapas[idx];
      if (proxima?.tipo === 'acao') m.paralelasInicioAcao[def.id] = Number(m.acoesParalelas[chaveAcaoParalela(def, proxima)]) || 0;
    }
    m.paralelasAtivas[def.id] = idx;
    const aviso = idx !== anterior && avisoDaParalela(def, idx);
    if (aviso) transicoes.push(aviso);
  }
  if (avisar && transicoes.length) aoMudarParalelas?.(save, transicoes);
  return transicoes;
}

export function listarParalelasCapitulo(save, capitulo) {
  sincronizarParalelas(save, { capitulo });
  const m = missoesDe(save);
  return MISSOES_PARALELAS_CATALOGO.filter((p) => p.capitulo === capitulo).map((p) => {
    const concluida = Boolean(m.paralelasConcluidas[p.id]);
    const desbloqueada = paralelaDesbloqueada(save, p.id);
    const passo = Number(m.paralelasAtivas[p.id]) || 0;
    const ativa = !concluida && m.paralelasAtivas[p.id] !== undefined;
    const premioPronto = ativa && passo === p.etapas.length;
    const estado = concluida ? 'concluida' : premioPronto ? 'premio' : ativa ? 'ativa' : 'bloqueada';
    return {
      ...p,
      estado,
      desbloqueada,
      concluida,
      premioPronto,
      reliquiaPendente: concluida && p.id === MARE_NAS_REDES_ID && m.reliquiaMareNasRedesPendente === true,
      etapaIdx: passo,
      etapaAtual: concluida || premioPronto ? null : (p.etapas[passo] || null),
      ...dadosAcaoParalela(m, p, concluida ? null : p.etapas[passo], ativa),
      enfeiteDesbloqueado: Boolean(m.enfeitesRefugio[p.enfeiteCapitulo.id]),
    };
  });
}

export function iniciarParalela(save, missaoId) {
  const def = PARALELAS_POR_ID[missaoId];
  if (!def) return { ok: false, motivo: 'Missão secundária não encontrada.' };
  if (!paralelaDesbloqueada(save, missaoId)) return { ok: false, motivo: `Conclua a fase ${def.faseRequisitoId} antes.` };
  const m = missoesDe(save);
  if (m.paralelasConcluidas[missaoId]) return { ok: false, jaConcluida: true, motivo: 'Missão já concluída.' };
  // Compatibilidade para outros chamadores; não há ação manual no painel.
  sincronizarParalelas(save, { capitulo:def.capitulo });
  const idx = m.paralelasAtivas[missaoId];
  const etapaAtual = def.etapas[idx] || null;
  return { ok: true, missao: def, etapaIdx: idx, etapaAtual, ...dadosAcaoParalela(m, def, etapaAtual, true) };
}

function concederReliquiaParalela(save, def) {
  return concederReliquiaCampanha(save, {
    elemento: def.recompensa.reliquiaElemento,
    raridade: def.recompensa.reliquiaRaridade,
    fonte: `par:${def.id}`,
  });
}

export function resgatarReliquiaMareNasRedes(save) {
  const m = missoesDe(save);
  if (!m.paralelasConcluidas[MARE_NAS_REDES_ID] || m.reliquiaMareNasRedesPendente !== true) {
    return { ok: false, motivo: 'Nenhuma relíquia pendente nesta missão.' };
  }
  const r = concederReliquiaParalela(save, PARALELAS_POR_ID[MARE_NAS_REDES_ID]);
  if (r.ok) delete m.reliquiaMareNasRedesPendente;
  return r;
}

export function avancarEtapaParalela(save, missaoId, resultadoBatalha = null, { etapaEsperada = null } = {}) {
  const def = PARALELAS_POR_ID[missaoId];
  if (!def) return { ok: false, motivo: 'Missão secundária não encontrada.' };
  const m = missoesDe(save);
  if (m.paralelasConcluidas[missaoId]) return { ok: false, jaConcluida: true, motivo: 'Missão já paga.' };
  if (!paralelaDesbloqueada(save, missaoId)) return { ok: false, motivo: `Conclua a fase ${def.faseRequisitoId} antes.` };
  sincronizarParalelas(save, { capitulo:def.capitulo });

  const idx = m.paralelasAtivas[missaoId];
  const etapa = def.etapas[idx];
  if (!etapa) return idx === def.etapas.length
    ? { ok: false, premioPronto: true, motivo: 'O prêmio já pode ser resgatado.' }
    : { ok: false, motivo: 'Etapa inválida.' };
  // Uma vitória pertence à etapa que abriu a arena, não à próxima etapa.
  if (etapaEsperada != null && (etapa.tipo !== 'batalha' || etapa.id !== etapaEsperada)) {
    return { ok: false, etapaAlterada: true, motivo: 'Esta etapa já foi registrada ou mudou.' };
  }
  if (etapa.tipo === 'acao') {
    const { progressoAcao: feito, metaAcao } = dadosAcaoParalela(m, def, etapa, true);
    if (feito < metaAcao) {
      return {
        ok: false,
        acaoPendente: true,
        progresso: feito,
        meta: metaAcao,
        motivo: `Objetivo pendente: ${etapa.titulo} (${feito}/${metaAcao}).`,
      };
    }
  }
  if (etapa.tipo === 'dialogo' && resultadoBatalha?.exigirContato && !resultadoBatalha?.encostou) {
    return { ok: false, semContato: true, motivo: 'Encoste no NPC para iniciar a missão.' };
  }
  if (etapa.tipo === 'batalha') {
    const venceu = Boolean(resultadoBatalha?.venceu || resultadoBatalha?.fim === 'vitoria');
    if (!venceu) return { ok: false, motivo: 'Vença a batalha para avançar.' };
  }

  const prox = idx + 1;
  m.paralelasAtivas[missaoId] = prox;
  delete m.paralelasInicioAcao[missaoId];
  const etapaAtual = def.etapas[prox] || null;
  if (etapaAtual?.tipo === 'acao') m.paralelasInicioAcao[missaoId] = Number(m.acoesParalelas[chaveAcaoParalela(def, etapaAtual)]) || 0;
  const aviso = avisoDaParalela(def, prox);
  if (aviso) aoMudarParalelas?.(save, [aviso]);
  return { ok:true, concluida:false, premioPronto: prox === def.etapas.length, etapaIdx:prox, etapaAtual,
    ...dadosAcaoParalela(m, def, etapaAtual, true) };
}

// Mesma formação inimiga usada pela arena e pela seleção de ovos/relíquias do combate.
export function inimigosBatalhaParalela(def, etapa) {
  return etapa.inimigos || [['Brumacervo', Math.max(5, def.capitulo * 12), def.recompensa?.reliquiaElemento || 'planta', {}]];
}

// Uma etapa jogada paga os drops normais de batalha, sem liberar estrelas ou
// prêmios únicos da campanha. O prêmio da missão segue no resgate manual.
export function concluirBatalhaParalela(save, missaoId, etapaId, resumo, { rng = Math.random, agoraMs = Date.now() } = {}) {
  if (!resumo || resumo.motivoFim === 'fuga' || !(resumo.venceu === true || resumo.fim === 'vitoria')) {
    return { ok: false, motivo: 'Vença a batalha para avançar.' };
  }
  const def = PARALELAS_POR_ID[missaoId];
  const etapa = def?.etapas.find(e => e.id === etapaId && e.tipo === 'batalha');
  const faseBase = FASES_CAMPANHA_POR_ID[def?.faseRequisitoId];
  if (!etapa || !faseBase) return { ok: false, motivo: 'Etapa de batalha inválida.' };

  const r = avancarEtapaParalela(save, missaoId, resumo, { etapaEsperada: etapaId });
  if (!r.ok) return r; // O progresso persistido também barra o callback duplicado após recarregar.
  const fonte = `missao-secundaria:${missaoId}:${etapaId}`;
  const { premios } = concederDropsRepeticaoMini(save, {
    ...faseBase, ondas: [inimigosBatalhaParalela(def, etapa)],
  }, resumo, { batalhaId: fonte, fonte, rng, agoraMs });
  return { ...r, premios };
}

export function resgatarPremioParalela(save, missaoId) {
  const def = PARALELAS_POR_ID[missaoId];
  if (!def) return { ok:false, motivo:'Missão secundária não encontrada.' };
  const m = missoesDe(save);
  if (m.paralelasConcluidas[missaoId]) return { ok:false, jaConcluida:true, motivo:'Missão já paga.' };
  if (!paralelaDesbloqueada(save, missaoId) || m.paralelasAtivas[missaoId] !== def.etapas.length) {
    return { ok:false, motivo:'Conclua todas as etapas antes de resgatar o prêmio.' };
  }

  // N33 — fora a Maré nas Redes (que guarda a relíquia pendente), a relíquia
  // é concedida ANTES de marcar/pagar: com a bolsa cheia a coleta falha sem
  // consumir a missão nem os diamantes, e o retry entrega tudo após liberar
  // espaço (mesmo padrão do coletarMarco, N32/N346). Antes, a missão era
  // marcada concluída e a relíquia rara se perdia para sempre.
  let relRes = { reliquia: null };
  if (def.recompensa.reliquiaRaridade && missaoId !== MARE_NAS_REDES_ID) {
    relRes = concederReliquiaParalela(save, def);
    if (!relRes.ok) {
      return { ok: false, lotada: relRes.lotada === true,
        motivo: relRes.motivo || 'Bolsa de relíquias cheia. Libere espaço e resgate de novo.' };
    }
  }

  // Prêmio único. O comprimento das etapas é o marcador persistido de prêmio pronto;
  // saves antigos já pagos mantêm o marcador de conclusão e nunca voltam a pagar.
  delete m.paralelasAtivas[missaoId];
  delete m.paralelasInicioAcao[missaoId];
  m.paralelasConcluidas[missaoId] = true;
  save.recompensas = save.recompensas || { gold: 0, diamantes: 0, xp: 0 };
  save.recompensas.diamantes += def.recompensa.diamantes || 0;
  if (def.recompensa.ouro) save.recompensas.gold += def.recompensa.ouro;
  if (def.recompensa.reliquiaRaridade && missaoId === MARE_NAS_REDES_ID) {
    relRes = concederReliquiaParalela(save, def);
  }
  const reliquiaPendente = missaoId === MARE_NAS_REDES_ID && relRes.lotada === true;
  if (reliquiaPendente) m.reliquiaMareNasRedesPendente = true;
  if (def.recompensa.tituloPerfil) m.titulos[def.recompensa.tituloPerfil] = true;

  const paralelasPrincipaisCap = MISSOES_PARALELAS_CATALOGO.filter((x) => x.capitulo === def.capitulo && x.ordem <= 3);
  let enfeiteLiberado = null;
  if (paralelasPrincipaisCap.every((x) => m.paralelasConcluidas[x.id]) && !m.enfeitesRefugio[def.enfeiteCapitulo.id]) {
    m.enfeitesRefugio[def.enfeiteCapitulo.id] = true;
    enfeiteLiberado = def.enfeiteCapitulo;
  }

  return {
    ok: true,
    concluida: true,
    premios: {
      diamantes: def.recompensa.diamantes || 0,
      ouro: def.recompensa.ouro || 0,
      reliquia: relRes.reliquia || null,
      reliquiaPendente,
      tituloPerfil: def.recompensa.tituloPerfil || null,
      enfeiteLiberado,
    },
  };
}

// ---- Missões de Marco (conquistas) ----
export function sincronizarMarcosDoSave(save) {
  const m = missoesDe(save);
  const p = m.progresso;
  const cm = campanhaMiniDe(save);
  if (cm.fases['1-5']?.vencida) p.cm_1_5 = Math.max(p.cm_1_5 || 0, 1);

  const concl = Object.keys(cm.capitulosConcluidos || {}).filter((k) => cm.capitulosConcluidos[k]).length;
  p.capitulosConcluidos = Math.max(p.capitulosConcluidos || 0, concl);

  let caps30 = 0;
  for (let c = 1; c <= 12; c++) if (estrelasDoCapitulo(save, c) >= 30) caps30 += 1;
  p.capitulos30Estrelas = Math.max(p.capitulos30Estrelas || 0, caps30);

  const eq = Array.isArray(save?.idle?.equipe) ? save.idle.equipe : [];
  const banco = Array.isArray(save?.idle?.banco) ? save.idle.banco : [];
  const membros = [], uids = new Set();
  for (const u of [...eq, ...banco]) {
    if (!u?.especie || (u.uid && uids.has(u.uid))) continue;
    if (u.uid) uids.add(u.uid);
    membros.push(u);
  }
  let n20 = 0, n50 = 0, n100 = 0, maxEst = 0;
  for (const u of membros) {
    const nv = Number(u.nivel) || 1;
    if (nv >= 20) n20 += 1;
    if (nv >= 50) n50 += 1;
    if (nv >= 100) n100 += 1;
    maxEst = Math.max(maxEst, Number(u.estrelas) || 1);
  }
  // O desbloqueio da Arma Única segue o fluxo preexistente de equipe.
  for (const u of eq) {
    if (u?.especie && Number(u.nivel) >= 100) {
      armasUnicasBasico(save).liberadasPorNivel100[linhagemArmaUnicaDe(u.especie)] = true;
    }
  }
  p.oniricosNv20 = Math.max(p.oniricosNv20 || 0, n20);
  p.oniricosNv50 = Math.max(p.oniricosNv50 || 0, n50);
  p.oniricosNv100 = Math.max(p.oniricosNv100 || 0, n100);
  p.estrelasMax = Math.max(p.estrelasMax || 0, maxEst);

  // O Códex diferencia avistar de obter. O valor antigo podia incluir só avistamentos;
  // recalculamos o progresso sem alterar nenhum recibo já coletado.
  const especiesObtidas = new Set();
  for (const [nome, ficha] of Object.entries(save?.idle?.codex?.especies || {})) {
    if (nome && (ficha?.obtido === true || Number(ficha?.capturas) > 0)) especiesObtidas.add(nome);
  }
  for (const membro of [...eq, ...banco]) {
    if (typeof membro?.especie === 'string' && membro.especie) especiesObtidas.add(membro.especie);
  }
  p.especiesColecao = especiesObtidas.size;
  return p;
}

export function registrarMarco(save, tipo, dados = {}) {
  const m = missoesDe(save);
  const p = m.progresso;
  const qtd = Math.max(1, Math.floor(Number(dados.qtd) || 1));

  switch (tipo) {
    case 'campanha_fase': {
      if (dados.faseId === '1-5') p.cm_1_5 = 1;
      break;
    }
    case 'calabouco': {
      const calId = dados.calabouco || dados.id;
      if (calId) p[`calabouco:${calId}`] = (p[`calabouco:${calId}`] || 0) + qtd;
      const nv = Math.floor(Number(dados.nivel) || 1);
      p.calaboucoNivelMax = Math.max(p.calaboucoNivelMax || 0, nv);
      break;
    }
    case 'torre_elemental': {
      const andar = Math.floor(Number(dados.andar) || 0);
      p.torreElementalMax = Math.max(p.torreElementalMax || 0, andar);
      break;
    }
    case 'torre_unica': {
      const andar = Math.floor(Number(dados.andar) || 0);
      p.torreUnicaMax = Math.max(p.torreUnicaMax || 0, andar);
      break;
    }
    case 'nivel_onirico': {
      const nv = Math.floor(Number(dados.nivel) || 1);
      if (nv >= 100 && dados.especie) armasUnicasBasico(save).liberadasPorNivel100[linhagemArmaUnicaDe(dados.especie)] = true;
      break;
    }
    case 'evolucao': {
      p.evolucoes = (p.evolucoes || 0) + qtd;
      break;
    }
    case 'estrelas': {
      p.estrelasMax = Math.max(p.estrelasMax || 0, Math.floor(Number(dados.estrelas) || 1));
      break;
    }
    case 'reliquia_conjunto4': {
      p.conjunto4Pecas = Math.max(p.conjunto4Pecas || 0, 1);
      break;
    }
    case 'reliquia_reforco': {
      p.reforcoMax = Math.max(p.reforcoMax || 0, Math.floor(Number(dados.nivel || dados.reforco) || 0));
      break;
    }
    case 'arma_unica': {
      p.armasUnicasCriadas = (p.armasUnicasCriadas || 0) + qtd;
      break;
    }
    case 'social_guilda': {
      p.socialGuilda = Math.max(p.socialGuilda || 0, 1);
      break;
    }
    case 'social_doacao': {
      p.socialDoacoes = (p.socialDoacoes || 0) + qtd;
      break;
    }
    default:
      break;
  }

  // Este é o Passe em uso, não a configuração de rotação sem tela.
  // N407: elemento nulo em diarias.itens não pode quebrar o registro (mesma
  // regra do N265 — tolerar elemento nulo; o laço só avança diárias válidas).
  const diariaTipo = { campanha_fase: 'batalhas', calabouco: 'calaboucos', reliquia_reforco: 'fortalecerReliquia' }[tipo];
  if (diariaTipo) for (const d of save.idle?.diarias?.itens || []) {
    if (!d || d.tipo !== diariaTipo || d.resgatada) continue;
    d.progresso = Math.min(d.meta, (Number(d.progresso) || 0) + qtd);
  }

  // Registra ações reais automaticamente para Missões Secundárias (sem concluir clicando sem fazer nada)
  const mapaAcao = {
    campanha_fase: 'vencer_batalha_campanha',
    calabouco: 'vencer_calabouco',
    torre_elemental: 'vencer_andar_torre',
    torre_unica: 'vencer_andar_torre',
    nivel_onirico: 'subir_nivel_onirico',
    reliquia_reforco: 'fortalecer_reliquia',
    invocacao: 'invocar_banner',
  };
  if (mapaAcao[tipo]) somarAcaoParalela(save, mapaAcao[tipo], qtd);
  if (tipo === 'campanha_fase') {
    const capitulo = Number(dados.capitulo ?? String(dados.faseId || '').split('-')[0]);
    if (Number.isInteger(capitulo) && capitulo >= 1 && capitulo <= 12) {
      somarAcaoParalela(save, `vencer_batalha_campanha:${capitulo}`, qtd);
    }
  }

  if (mapaAcao[tipo]) sincronizarParalelas(save, { avisar:true });
  return sincronizarMarcosDoSave(save);
}

const PREFIXO_MARCO_INVOCACOES = 'marco_invocacoes_permanentes_';
const PASSO_MARCO_INVOCACOES = 50;
const TICKETS_POR_MARCO_INVOCACOES = 10;

function totalInvocacoesPermanentes(save) {
  const total = Number(save?.idle?.exp?.pulls);
  return Number.isSafeInteger(total) && total > 0 ? total : 0;
}

function ultimoMarcoInvocacoesResgatado(m) {
  const meta = m.marcoInvocacoesPermanentesResgatado;
  return Number.isSafeInteger(meta) && meta >= PASSO_MARCO_INVOCACOES && meta % PASSO_MARCO_INVOCACOES === 0 ? meta : 0;
}

function definirMarcoInvocacoes(meta, qtd) {
  return {
    id: PREFIXO_MARCO_INVOCACOES + meta,
    categoria: 'Invocações',
    titulo: `Realize ${meta} invocações no Banner Permanente${qtd > 1 ? ` · ${qtd} marcos acumulados` : ''}`,
    meta,
    premio: { ticketsPermanentes: TICKETS_POR_MARCO_INVOCACOES * qtd },
  };
}

function listarMarcoInvocacoes(save, m) {
  const total = totalInvocacoesPermanentes(save);
  const pago = ultimoMarcoInvocacoesResgatado(m);
  const atingido = Math.floor(total / PASSO_MARCO_INVOCACOES) * PASSO_MARCO_INVOCACOES;
  const pronto = atingido > pago;
  const meta = pronto ? atingido : pago + PASSO_MARCO_INVOCACOES;
  const qtd = pronto ? (atingido - pago) / PASSO_MARCO_INVOCACOES : 1;
  return { ...definirMarcoInvocacoes(meta, qtd), atual: Math.min(total, meta), coletado: false, pronto, recorrente: true };
}

function coletarMarcoInvocacoes(save, marcoId) {
  const sufixo = marcoId.slice(PREFIXO_MARCO_INVOCACOES.length);
  const meta = Number(sufixo);
  if (!Number.isSafeInteger(meta) || String(meta) !== sufixo || meta < PASSO_MARCO_INVOCACOES || meta % PASSO_MARCO_INVOCACOES !== 0) {
    return { ok: false, motivo: 'Marco não encontrado.' };
  }
  const m = missoesDe(save);
  const pago = ultimoMarcoInvocacoesResgatado(m);
  if (meta <= pago) return { ok: false, jaColetado: true, motivo: 'Prêmio já coletado.' };
  const atual = totalInvocacoesPermanentes(save);
  if (atual < meta) return { ok: false, motivo: `Progresso insuficiente (${atual}/${meta}).` };
  const def = definirMarcoInvocacoes(meta, (meta - pago) / PASSO_MARCO_INVOCACOES);
  const e = expDe(save);
  e.tickets = (e.tickets || 0) + def.premio.ticketsPermanentes;
  m.marcoInvocacoesPermanentesResgatado = meta;
  return { ok: true, marco: def, premio: { ...def.premio } };
}

export function listarMarcos(save) {
  const m = missoesDe(save);
  const p = sincronizarMarcosDoSave(save);
  const existentes = CATALOGO_MARCOS.map((def) => {
    const atual = Math.min(def.meta, Number(p[def.chave]) || 0);
    const coletado = Boolean(m.marcosColetados[def.id]);
    const pronto = !coletado && (Number(p[def.chave]) || 0) >= def.meta;
    return { ...def, atual, coletado, pronto };
  });
  return [...existentes, listarMarcoInvocacoes(save, m)];
}

export function listarMarcosPorCategoria(save) {
  const grupos = {};
  for (const item of listarMarcos(save)) {
    (grupos[item.categoria] ||= []).push(item);
  }
  return grupos;
}

export function temPremioMissaoPendente(save) {
  return listarMarcos(save).some((x) => x.pronto);
}

export function coletarMarco(save, marcoId, rng = Math.random) {
  if (typeof marcoId === 'string' && marcoId.startsWith(PREFIXO_MARCO_INVOCACOES)) return coletarMarcoInvocacoes(save, marcoId);
  const def = MARCOS_POR_ID[marcoId];
  if (!def) return { ok: false, motivo: 'Marco não encontrado.' };
  const m = missoesDe(save);
  if (m.marcosColetados[marcoId]) return { ok: false, jaColetado: true, motivo: 'Prêmio já coletado.' };
  const p = sincronizarMarcosDoSave(save);
  const atual = Number(p[def.chave]) || 0;
  if (atual < def.meta) return { ok: false, motivo: `Progresso insuficiente (${atual}/${def.meta}).` };

  const pr = def.premio;
  const entregue = {};
  save.recompensas = save.recompensas || { gold: 0, diamantes: 0, xp: 0 };

  // N434: reparo de save corrompido ANTES de creditar qualquer coisa.
  // hw.pocoes / idle.exp como string lançam TypeError no crédito (darPocao /
  // expDe); uma string não guarda contagem alguma, então resetar para {}
  // não perde nada — e evita marcar o marco antes de um crédito que falha.
  if (pr.pocao_xp_p || pr.pocao_xp_m || pr.pocao_xp_g) {
    const hw = save.idle?.hw;
    if (hw && (typeof hw.pocoes !== 'object' || hw.pocoes === null || Array.isArray(hw.pocoes))) hw.pocoes = {};
  }
  if (pr.ticketsPermanentes || pr.ticketsSemanais) {
    if (save.idle && (typeof save.idle.exp !== 'object' || save.idle.exp === null || Array.isArray(save.idle.exp))) save.idle.exp = {};
  }

  // N32 + N346: a relíquia é concedida ANTES de marcar o marco e antes dos
  // demais créditos. Com a bolsa cheia, concederReliquiaCampanha retorna
  // { ok:false, lotada:true } sem efeitos — a coleta falha sem consumir o
  // marco e sem creditar o resto, e o retry funciona após liberar espaço.
  // O elemento vem do calabouço do catálogo (N346), não do default 'fogo'.
  if (pr.reliquia) {
    const res = concederReliquiaCampanha(save, { elemento: elementoReliquiaDoMarco(pr, rng), raridade: pr.reliquia.raridade || 'lendaria', fonte: `marco:${marcoId}`, rng });
    if (!res.ok) return { ok: false, motivo: res.motivo || 'Bolsa de relíquias cheia.', lotada: res.lotada };
    entregue.reliquia = res.reliquia || null;
  }

  if (pr.ouro) { save.recompensas.gold += pr.ouro; entregue.ouro = pr.ouro; }
  if (pr.diamantes) { save.recompensas.diamantes += pr.diamantes; entregue.diamantes = pr.diamantes; }
  if (pr.ticketsPermanentes) { const e = expDe(save); e.tickets = (e.tickets || 0) + pr.ticketsPermanentes; entregue.ticketsPermanentes = pr.ticketsPermanentes; }
  if (pr.ticketsSemanais) { const e = expDe(save); e.ticketsSemanais = (e.ticketsSemanais || 0) + pr.ticketsSemanais; entregue.ticketsSemanais = pr.ticketsSemanais; }
  for (const poc of ['pocao_xp_p', 'pocao_xp_m', 'pocao_xp_g']) {
    if (pr[poc]) { darPocao(save, poc, pr[poc]); entregue[poc] = pr[poc]; }
  }
  if (pr.essencia) {
    adicionarEssencia(save, pr.essencia.par, pr.essencia.tamanho, pr.essencia.qtd);
    entregue.essencia = { ...pr.essencia };
  }
  if (pr.moedasCalabouco) {
    const cal = (save.idle.calaboucos ||= {});
    cal.moedas = (Number(cal.moedas) || 0) + pr.moedasCalabouco;
    entregue.moedasCalabouco = pr.moedasCalabouco;
  }
  if (pr.fragmentoEscolha) {
    armasUnicasBasico(save).escolhasPendentes += pr.fragmentoEscolha;
    entregue.fragmentoEscolha = pr.fragmentoEscolha;
  }
  // N32 + N434: marcar SÓ após todos os créditos terem sucesso. Se um
  // crédito falhar, o marco segue não-coletado e o retry entrega o prêmio.
  m.marcosColetados[marcoId] = true;
  return { ok: true, marco: def, premio: entregue };
}

// ---- Missões da Campanha com NPC: falar (encostar) -> cumprir no local -> voltar ao NPC para entregar ----
export const MISSOES_CAMPANHA_NPC_CATALOGO = [
  {
    id: 'camp_npc_r1_praia',
    regiao: 1,
    npcId: 'npc_pescadora_maren',
    npcNome: 'Maren, a Pescadora',
    npcMapa: 'C1',
    localObjetivo: 'E1',
    objetivo: 'Derrotar 5 Oníricos selvagens na Trilha E1 e voltar à Maren em C1.',
    meta: 5,
    premio: { ouro: 350, diamantes: 30 },
  },
  {
    id: 'camp_npc_r1_cogumelos',
    regiao: 1,
    npcId: 'npc_coletor_goblin',
    npcNome: 'Coletor Goblin',
    npcMapa: 'D4',
    localObjetivo: 'D7',
    objetivo: 'Derrotar 6 Oníricos na Floresta de Cogumelos (D7) e retornar ao Coletor Goblin em D4.',
    meta: 6,
    premio: { ouro: 450, diamantes: 40 },
  },
  {
    id: 'camp_npc_r2_colmeia',
    regiao: 2,
    npcId: 'npc_melissa_apicultora',
    npcNome: 'Melissa, a Apicultora',
    npcMapa: 'R2_PRACA',
    localObjetivo: 'R2_TERRACOS',
    objetivo: 'Derrotar 8 Oníricos nos Terraços Dourados e entregar a missão para Melissa.',
    meta: 8,
    premio: { ouro: 700, diamantes: 60 },
  },
];

export const MISSOES_CAMPANHA_NPC_POR_ID = Object.fromEntries(MISSOES_CAMPANHA_NPC_CATALOGO.map((x) => [x.id, x]));

export function aceitarMissaoCampanhaNpc(save, missaoId, { encostouNpc = false } = {}) {
  const def = MISSOES_CAMPANHA_NPC_POR_ID[missaoId];
  if (!def) return { ok: false, motivo: 'Missão de campanha não encontrada.' };
  if (!encostouNpc) return { ok: false, semContato: true, motivo: `Aproxime-se e encoste em ${def.npcNome} para aceitar a missão.` };
  const m = missoesDe(save);
  const cur = m.campanhaNpcs[missaoId];
  if (cur?.estado === 'concluida') return { ok: false, jaConcluida: true, motivo: 'Missão já entregue.' };
  if (cur?.estado === 'ativa' || cur?.estado === 'pronta') return { ok: true, missao: def, estado: cur };
  m.campanhaNpcs[missaoId] = { estado: 'ativa', progresso: 0 };
  return { ok: true, missao: def, estado: m.campanhaNpcs[missaoId] };
}

export function registrarProgressoMissaoCampanhaNpc(save, missaoId, { localAtual = null, abates = 1 } = {}) {
  const def = MISSOES_CAMPANHA_NPC_POR_ID[missaoId];
  if (!def) return { ok: false, motivo: 'Missão de campanha não encontrada.' };
  const m = missoesDe(save);
  const cur = m.campanhaNpcs[missaoId];
  if (!cur || cur.estado !== 'ativa') return { ok: false, motivo: 'Aceite a missão com o NPC antes.' };
  if (localAtual !== def.localObjetivo) {
    return { ok: false, localIncorreto: true, motivo: `Vá até ${def.localObjetivo} para cumprir este objetivo.` };
  }
  cur.progresso = Math.min(def.meta, (cur.progresso || 0) + Math.max(1, Math.floor(Number(abates) || 1)));
  if (cur.progresso >= def.meta) cur.estado = 'pronta';
  return { ok: true, missao: def, progresso: cur.progresso, meta: def.meta, prontaParaEntregar: cur.estado === 'pronta' };
}

export function entregarMissaoCampanhaNpc(save, missaoId, { encostouNpc = false } = {}) {
  const def = MISSOES_CAMPANHA_NPC_POR_ID[missaoId];
  if (!def) return { ok: false, motivo: 'Missão de campanha não encontrada.' };
  if (!encostouNpc) return { ok: false, semContato: true, motivo: `Volte e encoste em ${def.npcNome} para entregar a missão.` };
  const m = missoesDe(save);
  const cur = m.campanhaNpcs[missaoId];
  if (!cur || cur.estado === 'concluida') return { ok: false, jaConcluida: cur?.estado === 'concluida', motivo: 'Missão indisponível para entrega.' };
  if (cur.estado !== 'pronta' || (cur.progresso || 0) < def.meta) {
    return { ok: false, motivo: `Objetivo incompleto (${cur.progresso || 0}/${def.meta}).` };
  }
  cur.estado = 'concluida';
  save.recompensas = save.recompensas || { gold: 0, diamantes: 0, xp: 0 };
  save.recompensas.gold += def.premio.ouro || 0;
  save.recompensas.diamantes += def.premio.diamantes || 0;
  return { ok: true, missao: def, premio: { ...def.premio } };
}

// Registra ganchos automáticos sem criar dependência circular.
registrarGanchoMarcoCampanha(registrarMarco);
registrarGanchoMarcoEvolucao(registrarMarco);
registrarGanchoMarcoPocao(registrarMarco);
registrarGanchoMarcoInvocacao(registrarMarco);
