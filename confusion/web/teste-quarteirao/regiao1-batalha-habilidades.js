// Habilidades e efeitos de batalha por turnos (dados + gerador de kits). Cada Onírico tem 3 habilidades; cada uma tem só tempo de
// recarga (em rodadas), sem custo. Quanto maior a recarga, maior o dano, a cura ou o buff. O motor (regiao1-estrategia-regras.js) só lê estes dados.

import { LINHAGENS_REINOS, PAPEL_DA_CLASSE, CHEFES_REINOS, CHEFES_REGIAO } from './regiao1-kits-reinos.js';
import { FORMAS_LINHAGENS_REINOS } from '../formas-reinos.js';
import { dinossauroDoPasse } from './regiao1-dinossauros-dados.js';
import { LINHAGENS_HW } from './regiao1-halloween-dados.js';
// Efeitos de status. dot: dano a cada turno; cc: perde o turno; debuff: removido por purificação.
export const EFEITOS = {
  sangramento: { nome: 'Sangramento', icone: '🩸', debuff: true, dot: true, cor: '#ef4444' },
  queimadura: { nome: 'Queimadura', icone: '🔥', debuff: true, dot: true, cor: '#fb923c' },
  veneno: { nome: 'Veneno', icone: '☠️', debuff: true, dot: true, cor: '#84cc16' },
  atordoamento: { nome: 'Atordoamento', icone: '💫', debuff: true, cc: true, cor: '#fde047' },
  // Provisórios do Brasinha Shiny elétrico (pedido do usuário, 17/12/2026): a cada turno, chance de perder a vez.
  // Também dão choque por turno com o mesmo dano da queimadura que substituem.
  paralisia: { nome: 'Paralisia', icone: '⚡', debuff: true, dot: true, cc: true, chanceCC: 0.5, cor: '#fde047' },
  confusao: { nome: 'Confusão', icone: '🌀', debuff: true, dot: true, cc: true, chanceCC: 0.5, cor: '#c084fc' },
  congelamento: { nome: 'Congelamento', icone: '❄️', debuff: true, cc: true, cor: '#7dd3fc' },
  sono: { nome: 'Sono', icone: '💤', debuff: true, cc: true, quebraAoDano: true, cor: '#a5b4fc' },
  silencio: { nome: 'Silêncio', icone: '🔇', debuff: true, cor: '#94a3b8' },
  ataque_baixo: { nome: 'Ataque reduzido', icone: '⚔️⬇', debuff: true, cor: '#f87171' },
  defesa_baixa: { nome: 'Defesa reduzida', icone: '🛡️⬇', debuff: true, cor: '#fb7185' },
  ataque_alto: { nome: 'Ataque elevado', icone: '⚔️⬆', cor: '#facc15' },
  defesa_alta: { nome: 'Defesa elevada', icone: '🛡️⬆', cor: '#60a5fa' },
  regeneracao: { nome: 'Regeneração', icone: '💚', cor: '#4ade80' },
  escudo: { nome: 'Escudo', icone: '🔰', cor: '#38bdf8' },
  provocado: { nome: 'Provocado', icone: '🎯', cor: '#f97316' },
  provocacao: { nome: 'Provocação', icone: '🎯', cor: '#f97316' },
  invencivel: { nome: 'Invencível', icone: '✨', cor: '#fde68a' },
  veloz: { nome: 'Velocidade +50%', icone: '💨', cor: '#a5f3fc', velocidade: 0.5 },
  panico: { nome: 'Pânico', icone: '😱', cor: '#f87171', velocidade: 1.0, rouboVida: 0.3, sangraNoGolpe: { chance: 0.7, turnos: 3, valorMult: 2.0 } },
};
export const DEBUFFS = Object.keys(EFEITOS).filter((k) => EFEITOS[k].debuff);

const slug = (n) => String(n).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');
const ef = (id, turnos = 3, chance = 1, extra = {}) => ({ id, turnos, chance, ...extra });

// ---- kits escritos à mão ----
// tipo: 'dano' | 'cura' | 'apoio'. alvo: 'um' | 'todos' | 'aliado' | 'aliados' | 'si'. distancia: projétil (senão, corpo a corpo).
export const KITS = {
  // ---- Linhas iniciais (todas as formas da linha usam o kit da linha) ----
  Ignavor: [
    { id: 'brasa_imperial', nome: 'Brasa Imperial', icone: '🔥', tipo: 'dano', alvo: 'um', mult: 1.25, cd: 1, elemento: 'fogo', efeitos: [ef('queimadura', 3, 0.7)] },
    { id: 'juba_flamejante', nome: 'Juba Flamejante', icone: '🦁', tipo: 'dano', alvo: 'todos', mult: 1.0, cd: 3, distancia: true, elemento: 'fogo', efeitos: [ef('queimadura', 2, 0.5)] },
    { id: 'rugido_dourado', nome: 'Rugido Dourado', icone: '📣', tipo: 'apoio', alvo: 'aliados', cd: 5, elemento: 'fogo', efeitos: [ef('ataque_alto', 2), ef('defesa_alta', 2)] },
  ],
  Vaelith: [
    { id: 'arco_ciano', nome: 'Arco Ciano', icone: '🌊', tipo: 'dano', alvo: 'um', mult: 1.1, cd: 1, distancia: true, elemento: 'agua', efeitos: [ef('ataque_baixo', 2, 0.6)] },
    { id: 'veu_gelado', nome: 'Véu Gelado', icone: '❄️', tipo: 'cura', alvo: 'aliados', mult: 0.2, cd: 3, elemento: 'agua', limpa: true, efeitos: [] },
    { id: 'fenda_estelar', nome: 'Fenda Estelar', icone: '✨', tipo: 'dano', alvo: 'todos', mult: 1.2, cd: 5, distancia: true, elemento: 'agua', efeitos: [ef('congelamento', 1, 0.45)] },
  ],
  Brotavel: [
    { id: 'raiz_viva', nome: 'Raiz Viva', icone: '🌱', tipo: 'dano', alvo: 'um', mult: 1.0, cd: 1, elemento: 'planta', efeitos: [ef('provocado', 2)] },
    { id: 'espora_verde', nome: 'Espora Verde', icone: '🍃', tipo: 'apoio', alvo: 'aliados', cd: 3, elemento: 'planta', escudo: 0.1, efeitos: [ef('regeneracao', 3)] },
    { id: 'broto_fertil', nome: 'Broto Fértil', icone: '🌿', tipo: 'dano', alvo: 'todos', mult: 1.1, cd: 5, elemento: 'planta', efeitos: [ef('veneno', 3, 0.7)] },
  ],
  Solarin: [
    { id: 'raio_dourado', nome: 'Raio Dourado', icone: '☀️', tipo: 'dano', alvo: 'um', mult: 1.15, cd: 1, distancia: true, elemento: 'luz', efeitos: [ef('silencio', 1, 0.4)] },
    { id: 'chama_solar', nome: 'Chama Solar', icone: '🔆', tipo: 'cura', alvo: 'aliado', mult: 0.3, cd: 3, elemento: 'luz', efeitos: [ef('ataque_alto', 2)] },
    { id: 'aurora', nome: 'Aurora', icone: '🌅', tipo: 'cura', alvo: 'aliados', mult: 0.25, cd: 5, elemento: 'luz', limpa: true, efeitos: [ef('regeneracao', 2)] },
  ],
  // ---- Exclusivos do evento sazonal de Halloween ----
  'Abobrisco': [
    { id: 'pancada_abobora', nome: 'Pancada de Abóbora', icone: '🎃', tipo: 'dano', alvo: 'um', mult: 1.1, cd: 1, elemento: 'planta', efeitos: [ef('provocado', 2)] },
    { id: 'casca_encantada', nome: 'Casca Encantada', icone: '🔰', tipo: 'apoio', alvo: 'aliados', cd: 3, elemento: 'planta', escudo: 0.15, efeitos: [ef('defesa_alta', 2)] },
    { id: 'muralha_ramas', nome: 'Muralha de Ramas', icone: '🛡️', tipo: 'apoio', alvo: 'si', cd: 5, elemento: 'planta', escudo: 0.4, efeitos: [ef('provocacao', 3), ef('defesa_alta', 3)] },
  ],
  'Velalume': [
    { id: 'chama_gentil', nome: 'Chama Gentil', icone: '🕯️', tipo: 'cura', alvo: 'aliado', mult: 0.16, cd: 1, elemento: 'luz', efeitos: [ef('regeneracao', 3)] },
    { id: 'vigilia_velas', nome: 'Vigília de Velas', icone: '🌟', tipo: 'cura', alvo: 'aliados', mult: 0.12, cd: 3, elemento: 'luz', efeitos: [ef('regeneracao', 4)] },
    { id: 'procissao_luz', nome: 'Procissão de Luz', icone: '☀️', tipo: 'cura', alvo: 'aliados', mult: 0.3, cd: 5, elemento: 'luz', limpa: true, efeitos: [ef('regeneracao', 3)] },
  ],
  'Mortálio': [
    { id: 'sopro_etereo', nome: 'Sopro Etéreo', icone: '👻', tipo: 'dano', alvo: 'um', mult: 1.05, cd: 1, distancia: true, elemento: 'fantasma', efeitos: [ef('ataque_baixo', 2, 0.7)] },
    { id: 'veu_lamento', nome: 'Véu de Lamento', icone: '💧', tipo: 'cura', alvo: 'aliado', mult: 0.3, cd: 3, elemento: 'fantasma', limpa: true, efeitos: [] },
    { id: 'retorno_alma', nome: 'Retorno da Alma', icone: '🕊️', tipo: 'cura', alvo: 'aliado', mult: 0.2, cd: 5, elemento: 'fantasma', reviver: 0.5, efeitos: [] },
  ],
  'Vitrarco': [
    { id: 'badalada', nome: 'Badalada Sombria', icone: '🔔', tipo: 'dano', alvo: 'um', mult: 1.15, cd: 1, elemento: 'trevas', efeitos: [ef('defesa_baixa', 2, 0.7)] },
    { id: 'egide_noturna', nome: 'Égide Noturna', icone: '✨', tipo: 'apoio', alvo: 'aliado', cd: 3, elemento: 'trevas', escudo: 0.12, efeitos: [ef('invencivel', 1)] },
    { id: 'noite_imaculada', nome: 'Noite Imaculada', icone: '🌙', tipo: 'apoio', alvo: 'aliados', cd: 6, elemento: 'trevas', efeitos: [ef('invencivel', 2)] },
  ],
  // Abyssar: valores configuráveis em ABYSSAR (recargas 1, 4 e 6; velocidade 2 turnos; pânico 3 turnos)
  // Domador auxiliar: Manipulador das Oito Lâminas (aço). Controla 8 lâminas por telecinese.
  'Manipulador das Oito Lâminas': [
    { id: 'danca_oito_laminas', nome: 'Dança das Oito Lâminas', icone: '🗡️', tipo: 'dano', alvo: 'um', mult: 1.3, cd: 1, distancia: true, elemento: 'aco', efeitos: [ef('sangramento', 2, 0.6)] },
    { id: 'sincronia_telecinetica', nome: 'Sincronia Telecinética', icone: '🌀', tipo: 'apoio', alvo: 'aliados', cd: 3, elemento: 'aco', efeitos: [ef('ataque_alto', 2), ef('veloz', 2)] },
    { id: 'tempestade_oito_laminas', nome: 'Tempestade das Oito Lâminas', icone: '⚔️', tipo: 'dano', alvo: 'todos', mult: 1.7, cd: 5, distancia: true, elemento: 'aco', efeitos: [ef('sangramento', 3, 0.7)] },
  ],
  Abyssar: [
    { id: 'facada', nome: 'Facada', icone: '🔪', tipo: 'dano', alvo: 'um', mult: 1.0, cd: 1, elemento: 'trevas', pctVidaMax: 0.10, limiteChefe: 4, efeitos: [{ id: 'sangramento', turnos: 3, chance: 0.5, valorMult: 2.0 }] },
    { id: 'perseguicao', nome: 'Perseguição', icone: '🏃', tipo: 'dano', alvo: 'aleatorio', maxAlvos: 3, golpes: 5, mult: 2.0, bonusVagaVazia: 0.2, reinicia: { fator: 0.5, max: 3 }, cd: 4, elemento: 'trevas', distancia: true, efeitosSi: [{ id: 'veloz', turnos: 2 }], efeitos: [] },
    // Suprema EXCLUSIVA do Abyssar (regra do usuário): nenhuma outra espécie recebe esta habilidade, o Pânico ou o clipe dela.
    { id: 'hora_terror', nome: 'Death Time', icone: '😱', tipo: 'apoio', alvo: 'si', cd: 6, elemento: 'trevas', provocaInimigos: 3, adiantaSuprema: 1, efeitos: [{ id: 'panico', turnos: 3, velocidade: 0.5, critico: 0.10, rouboVida: 0.15 }] },
  ],

  Noctarn: [
    { id: 'mordida_umbral', nome: 'Mordida Umbral', icone: '🦷', tipo: 'dano', alvo: 'um', mult: 1.3, cd: 1, elemento: 'trevas', efeitos: [ef('sangramento', 3, 0.85)] },
    { id: 'chama_violeta', nome: 'Chama Violeta', icone: '🔥', tipo: 'dano', alvo: 'um', mult: 2.1, cd: 3, distancia: true, elemento: 'trevas', efeitos: [ef('queimadura', 3, 0.75)] },
    { id: 'veu_noturno', nome: 'Véu Noturno', icone: '🌙', tipo: 'cura', alvo: 'si', mult: 0.34, cd: 5, elemento: 'trevas', limpa: true, escudo: 0.15, efeitos: [ef('regeneracao', 2)] },
  ],
};

// Papel padrão de espécies que não dependem dos dados de uma região
// Exclusivos de evento. O bônus de força é resolvido pela cadência em regiao1-revanche-regras.js.
export { CLASSES_ONIRICOS, CLASSE_DA_ESPECIE, classeDaEspecie, infoClasse } from './regiao1-progressao.js';
export const PODER_EXCLUSIVO = Object.fromEntries(LINHAGENS_HW.map(({ especie, cadencia }) => [especie, { cadencia }]));
export const PAPEL_PADRAO = { Penumbrio: 'ataque', Brasinha: 'ataque', Gotalume: 'suporte', Sementil: 'defesa', Solinho: 'suporte', Noctarn: 'ataque', Ignavor: 'ataque', Vaelith: 'suporte', Brotavel: 'defesa', Solarin: 'suporte', 'Abobrisco': 'defesa', 'Velalume': 'suporte', 'Mortálio': 'suporte', 'Vitrarco': 'defesa', Abyssar: 'ataque' };

// Habilidade rara preparada para o VFX violeta do Mortálio:
// regeneração, aumento de velocidade, aumento de defesa e escudo por 3 turnos.
// Alvo ('si' | 'aliado' | 'aliados'), valores (escudo, cura, cd) e vagaKit (null ou 0 | 1 | 2) ficam em aberto para fechamento.
export const MORTALIO_VIOLETA_CFG = {
  id: 'manto_violeta',          // id estável para FX_HABILIDADES.manto_violeta em regiao1-vfx.js (Claude)
  nome: 'Manto Violeta',
  icone: '🔮',
  raridade: 'rara',
  elemento: 'fantasma',
  vagaKit: null,                // null = preparada fora das 3 vagas ativas; 0, 1 ou 2 substitui a vaga correspondente no kit do Mortálio
  alvo: 'aliado',               // em aberto: 'si' | 'aliado' | 'aliados'
  cd: 4,                        // em aberto
  cura: 0,                      // em aberto (fração opcional do hpMax)
  escudo: 0.20,                 // em aberto (fração do hpMax do alvo)
  turnos: 3,                    // 3 turnos para os quatro efeitos
  clip: 'assets/confusion/interface/vfx/flow-lote-1/mortalio-violeta.mp4', // clipe oficial do Manto Violeta
  impactoMs: 520,
};

export function habilidadeVioletaMortalio(opcoes = {}) {
  const c = { ...MORTALIO_VIOLETA_CFG, ...opcoes };
  return {
    id: c.id,
    nome: c.nome,
    icone: c.icone,
    tipo: 'apoio',
    raridade: c.raridade,
    alvo: c.alvo,
    cd: c.cd,
    cura: c.cura,
    elemento: c.elemento,
    escudo: c.escudo,
    escudoTurnos: c.turnos,
    clip: c.clip,
    impactoMs: c.impactoMs,
    efeitos: [
      ef('regeneracao', c.turnos),
      ef('veloz', c.turnos),
      ef('defesa_alta', c.turnos),
    ],
  };
}

export function kitMortalio(opcoes = {}) {
  const base = [...KITS['Mortálio']];
  const vaga = opcoes.vagaKit !== undefined ? opcoes.vagaKit : MORTALIO_VIOLETA_CFG.vagaKit;
  if (Number.isInteger(vaga) && vaga >= 0 && vaga < base.length) base[vaga] = habilidadeVioletaMortalio(opcoes);
  return base;
}
KITS['Mortálio'].preparadaVioleta = habilidadeVioletaMortalio();

// ---- gerador por arquétipo (papel) e elemento ----
const POR_ELEMENTO = {
  fogo: { dot: 'queimadura', cc: 'atordoamento', debuff: 'ataque_baixo', buff: 'ataque_alto' },
  planta: { dot: 'veneno', cc: 'sono', debuff: 'defesa_baixa', buff: 'regeneracao' },
  agua: { dot: 'sangramento', cc: 'congelamento', debuff: 'ataque_baixo', buff: 'regeneracao' },
  terra: { dot: 'sangramento', cc: 'atordoamento', debuff: 'defesa_baixa', buff: 'defesa_alta' },
  pedra: { dot: 'sangramento', cc: 'atordoamento', debuff: 'defesa_baixa', buff: 'defesa_alta' },
  inseto: { dot: 'veneno', cc: 'sono', debuff: 'ataque_baixo', buff: 'ataque_alto' },
  voador: { dot: 'sangramento', cc: 'silencio', debuff: 'defesa_baixa', buff: 'ataque_alto' },
  eletrico: { dot: 'queimadura', cc: 'atordoamento', debuff: 'defesa_baixa', buff: 'ataque_alto' },
  aco: { dot: 'sangramento', cc: 'atordoamento', debuff: 'defesa_baixa', buff: 'defesa_alta' },
  trevas: { dot: 'sangramento', cc: 'sono', debuff: 'ataque_baixo', buff: 'ataque_alto' },
  luz: { dot: 'queimadura', cc: 'silencio', debuff: 'ataque_baixo', buff: 'ataque_alto' },
  neutro: { dot: 'sangramento', cc: 'atordoamento', debuff: 'defesa_baixa', buff: 'ataque_alto' },
};
// Formas base e finais usam o kit da linha
export const LINHA_DO_KIT = { Penumbrio: 'Noctarn', Noctarion: 'Noctarn', Brasinha: 'Ignavor', Ignaraz: 'Ignavor', Gotalume: 'Vaelith', Vaelirion: 'Vaelith', Sementil: 'Brotavel', Florivel: 'Brotavel', Solinho: 'Solarin', 'Helíssio': 'Solarin' };
// Os iniciais escolhidos pelo jogador (e as evoluções) têm papéis mais
// definidos; as cópias inimigas continuam com o kit canônico, sem buff.
export function ajustarKitInicialAliado(kit, especie) {
  const linha = LINHA_DO_KIT[especie] || especie;
  if (!['Ignavor', 'Vaelith', 'Brotavel'].includes(linha)) return kit;
  return kit.map((h) => {
    if (linha === 'Ignavor') {
      if (h.id === 'brasa_imperial') return { ...h, mult: 1.30, efeitos: [...h.efeitos, ef('sangramento', 2, 0.60)] };
    }
    if (linha === 'Vaelith') {
      if (h.id === 'arco_ciano') return { ...h, efeitos: [ef('ataque_baixo', 2, 0.70)] };
      if (h.id === 'veu_gelado') return { ...h, mult: 0.24 };
    }
    if (linha === 'Brotavel') {
      // Provocado força ataques de alvo único a mirarem quem usou a técnica;
      // o efeito antigo dava prioridade ao inimigo acertado, não ao tanque.
      if (h.id === 'raiz_viva') return { ...h, efeitos: [ef('provocado', 2)] };
      if (h.id === 'espora_verde') return { ...h, escudo: 0.12, cura: 0.05 };
    }
    return h;
  });
}
export const temKitProprio = (esp) => Boolean(KITS[esp] || KITS[LINHA_DO_KIT[esp]]);
// Noctarion (3ª forma): a Chama Violeta evolui para a Chama Noturna, erupção de fogo violeta que atinge todos os inimigos.
// Mesma recarga; dano por alvo um pouco menor que o golpe único (área), mantendo a queimadura.
export const CHAMA_NOTURNA = { id: 'chama_noturna', nome: 'Chama Noturna', icone: '🔥', tipo: 'dano', alvo: 'todos', mult: 1.5, cd: 3, distancia: true, elemento: 'trevas', efeitos: [ef('queimadura', 3, 0.6)] };
export const kitNoctarion = () => KITS.Noctarn.map((h) => (h.id === 'chama_violeta' ? CHAMA_NOTURNA : h));
// Reinos 03–12: kit pela classe da linhagem (molde) e pelos efeitos do elemento (POR_ELEMENTO); nomes e ids em regiao1-kits-reinos.js.
const ICONE_EL = { fogo: '🔥', planta: '🌿', agua: '🌊', terra: '🪨', pedra: '💎', inseto: '🐞', voador: '🪶', eletrico: '⚡', aco: '⚙️', trevas: '🌑', luz: '✨', neutro: '⭐' };
const MOLDES = {
  assassino: (E) => [
    { icone: '🗡️', tipo: 'dano', alvo: 'um', mult: 1.25, cd: 1, efeitos: [ef(E.dot, 3, 0.7)] },
    { tipo: 'dano', alvo: 'um', mult: 1.7, cd: 3, efeitos: [ef('defesa_baixa', 2, 0.8)] },
    { icone: '💢', tipo: 'dano', alvo: 'um', mult: 3.0, cd: 5, efeitos: [ef(E.dot, 3, 1)] },
  ],
  guerreiro: (E) => [
    { icone: '⚔️', tipo: 'dano', alvo: 'um', mult: 1.2, cd: 1, efeitos: [ef(E.dot, 3, 0.6)] },
    { tipo: 'dano', alvo: 'todos', mult: 1.0, cd: 3, efeitos: [ef(E.debuff, 2, 0.6)] },
    { icone: '💥', tipo: 'dano', alvo: 'um', mult: 2.6, cd: 5, efeitos: [ef(E.cc, 1, 0.6)] },
  ],
  mago: (E) => [
    { tipo: 'dano', alvo: 'um', mult: 1.1, cd: 1, distancia: true, efeitos: [ef(E.debuff, 2, 0.6)] },
    { icone: '🌀', tipo: 'dano', alvo: 'todos', mult: 1.1, cd: 3, distancia: true, efeitos: [ef(E.dot, 2, 0.6)] },
    { icone: '☄️', tipo: 'dano', alvo: 'todos', mult: 1.6, cd: 5, distancia: true, efeitos: [ef(E.cc, 1, 0.5)] },
  ],
  tanque: (E) => [
    { icone: '🛡️', tipo: 'dano', alvo: 'um', mult: 1.1, cd: 1, efeitos: [ef('provocado', 2)] },
    { icone: '🔰', tipo: 'apoio', alvo: 'aliados', cd: 3, escudo: 0.12, efeitos: [ef('defesa_alta', 3)] },
    { tipo: 'dano', alvo: 'todos', mult: 1.4, cd: 5, distancia: true, efeitos: [ef(E.cc, 1, 0.55)] },
  ],
  suporte: (E) => [
    { icone: '💚', tipo: 'cura', alvo: 'aliado', mult: 0.2, cd: 1, efeitos: [] },
    { tipo: 'cura', alvo: 'aliados', mult: 0.24, cd: 3, efeitos: [ef('regeneracao', 3)] },
    { icone: '🌟', tipo: 'apoio', alvo: 'aliados', cd: 5, limpa: true, cura: 0.14, efeitos: [ef(E.buff === 'regeneracao' ? 'ataque_alto' : E.buff, 3)] },
  ],
};
export function kitDaLinhagemReino(l) {
  const E = POR_ELEMENTO[l.elemento] || POR_ELEMENTO.neutro;
  return MOLDES[l.classe](E).map((h, i) => ({ id: slug(l.habilidades[i]), nome: l.habilidades[i], icone: ICONE_EL[l.elemento] || '⭐', ...h, elemento: l.elemento }));
}
export const KITS_REINOS = Object.fromEntries(LINHAGENS_REINOS.map((l) => [l.nome, kitDaLinhagemReino(l)]));
for (const l of LINHAGENS_REINOS) {
  PAPEL_PADRAO[l.nome] ??= PAPEL_DA_CLASSE[l.classe];
  // formas base e final (catálogo em formas-reinos.js) herdam o kit e o papel da linhagem
  for (const f of Object.values(FORMAS_LINHAGENS_REINOS[l.nome] || {})) { LINHA_DO_KIT[f] ??= l.nome; PAPEL_PADRAO[f] ??= PAPEL_DA_CLASSE[l.classe]; }
}
// Chefes dos reinos: golpe com dano contínuo, técnica em área com o enfraquecimento do elemento e golpe especial em área
// com controle e ataque elevado para o próprio chefe.
export function kitDoChefeReino(c) {
  const E = POR_ELEMENTO[c.elemento] || POR_ELEMENTO.neutro, ic = ICONE_EL[c.elemento] || '👑';
  return [
    { icone: ic, tipo: 'dano', alvo: 'um', mult: 1.3, cd: 1, efeitos: [ef(E.dot, 3, 0.7)] },
    { icone: '🌀', tipo: 'dano', alvo: 'todos', mult: 1.15, cd: 3, distancia: true, efeitos: [ef(E.debuff, 2, 0.7)] },
    { icone: '👑', tipo: 'dano', alvo: 'todos', mult: 1.9, cd: 5, distancia: true, efeitos: [ef(E.cc, 1, 0.6)], efeitosSi: [ef('ataque_alto', 2)] },
  ].map((h, i) => ({ id: slug(c.habilidades[i]), nome: c.habilidades[i], ...h, elemento: c.elemento, ...(i === 1 && c.enxame ? { enxame: { ...c.enxame } } : {}) }));
}
export const KITS_CHEFES = Object.fromEntries([...CHEFES_REINOS, ...CHEFES_REGIAO].map((c) => [c.nome, kitDoChefeReino(c)]));
for (const c of [...CHEFES_REINOS, ...CHEFES_REGIAO]) PAPEL_PADRAO[c.nome] ??= 'ataque';

export function kitDe(especie, papel, elemento, nomes = []) {
  if (especie === 'Noctarion') return kitNoctarion();
  if (especie === 'Mortálio') return Number.isInteger(MORTALIO_VIOLETA_CFG.vagaKit) ? kitMortalio() : KITS['Mortálio'];
  if (KITS[especie]) return KITS[especie];
  if (KITS[LINHA_DO_KIT[especie]]) return KITS[LINHA_DO_KIT[especie]];
  if (KITS_CHEFES[especie]) return KITS_CHEFES[especie];
  if (KITS_REINOS[especie]) return KITS_REINOS[especie];
  if (KITS_REINOS[LINHA_DO_KIT[especie]]) return KITS_REINOS[LINHA_DO_KIT[especie]];
  const dino = dinossauroDoPasse(especie);
  if (dino) return dino.kit.map((h) => {
    // Os efeitos benéficos de um golpe ficam no conjurador, não no inimigo atingido.
    const efeitos = h.efeitos.map((e) => ({ ...e }));
    const efeitosSi = h.tipo === 'dano' ? efeitos.filter((e) => EFEITOS[e.id] && !EFEITOS[e.id].debuff) : [];
    return {
      ...h,
      icone: ICONE_EL[dino.elemento] || '⭐',
      efeitos: efeitos.filter((e) => !efeitosSi.includes(e)),
      ...(efeitosSi.length ? { efeitosSi } : {}),
    };
  });
  const E = POR_ELEMENTO[elemento] || POR_ELEMENTO.neutro, n = (i) => nomes[Math.min(i, nomes.length - 1)] || 'Golpe';
  const mk = (i, h) => ({ id: slug(n(i)), nome: n(i), elemento, ...h });
  // Nebulimperatriz (F5, T6): H2 cura a equipe e dá escudo de 10% da vida máxima por 3 turnos;
  // H3 acerta todos com dano igual a 100% da vida máxima dela e 50% de chance de envenenar (decisão do usuário, 07/12/2026).
  if (especie === 'Nebulimperatriz') return [
    // H1 multi-hit (João, 13/12): 5 hits de 15% no alvo (restantes vão ao próximo
    // vivo se ele cair) + explosão final em área de 25% em todos = 100% no alvo.
    mk(0, { icone: '⚔️', tipo: 'dano', alvo: 'um', mult: 1.2, acertos: 5, fracaoAcerto: 0.15, explosaoArea: 0.25, cd: 1, efeitos: [ef(E.dot, 3, 0.7)] }),
    mk(1, { icone: '🛡️', tipo: 'cura', alvo: 'aliados', mult: 0.2, cd: 3, escudo: 0.10, escudoTurnos: 3, efeitos: [] }),
    // H3 multi-hit em área (João, 13/12): furacão 3 hits de 25% (1/s) em todos +
    // dispersão das borboletas 5 hits de 5% em todos = 100% do dano atual por alvo.
    mk(2, { icone: '🦋', tipo: 'dano', alvo: 'todos', mult: 1, cd: 5, distancia: true, danoVidaMaxConjurador: 1, acertosArea: [0.25, 0.25, 0.25, 0.05, 0.05, 0.05, 0.05, 0.05], efeitos: [ef('veneno', 3, 0.5)] }),
  ];
  if (papel === 'defesa') return [
    mk(0, { icone: '🛡️', tipo: 'dano', alvo: 'um', mult: 1.1, cd: 1, efeitos: [ef('provocado', 2)] }),
    mk(1, { icone: '🔰', tipo: 'apoio', alvo: 'aliados', cd: 3, escudo: 0.12, efeitos: [ef('defesa_alta', 3)] }),
    mk(2, { icone: '💥', tipo: 'dano', alvo: 'todos', mult: 1.5, cd: 5, distancia: true, efeitos: [ef(E.cc, 1, 0.55)] }),
  ];
  if (papel === 'suporte') return [
    mk(0, { icone: '💚', tipo: 'cura', alvo: 'aliado', mult: 0.2, cd: 1, efeitos: [] }),
    mk(1, { icone: '🌿', tipo: 'cura', alvo: 'aliados', mult: 0.24, cd: 3, efeitos: [ef('regeneracao', 3)] }),
    mk(2, { icone: '✨', tipo: 'apoio', alvo: 'aliados', cd: 5, limpa: true, cura: 0.14, efeitos: [ef(E.buff === 'regeneracao' ? 'ataque_alto' : E.buff, 3)] }),
  ];
  return [
    mk(0, { icone: '⚔️', tipo: 'dano', alvo: 'um', mult: 1.2, acertos: 3, cd: 1, efeitos: [ef(E.dot, 3, 0.7)] }), // 3 raios; se o alvo cair, os restantes vão ao próximo vivo
    mk(1, { icone: '🌪️', tipo: 'dano', alvo: 'todos', mult: 1.05, cd: 3, distancia: true, efeitos: [ef(E.debuff, 2, 0.6)] }),
    mk(2, { icone: '💢', tipo: 'dano', alvo: 'um', mult: 2.9, cd: 5, distancia: true, efeitos: [ef(E.cc, 1, 0.6)] }),
  ];
}
