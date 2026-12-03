import { caminhoIconeHabilidade } from './regiao1-habilidade-icones.js';
import { FUNDOS_ORIGINAIS_EQUIPE } from './regiao1-equipe-fundos.js';
// Visuais são escolhas de apresentação: não mudam elemento, kit ou efeitos no save.
const RAIZ = 'assets/confusion/interface/';
const OBSERVATORIO = 'menus-v1/equipe/observatorio.webp';
const FOGO = 'idle-areas/fogo-area-16x9.webp';
const AGUA = 'idle-areas/agua-area-16x9.webp';
const PLANTA = 'idle-areas/planta-area-16x9.webp';
const ROCHA = 'mundo/26/bioma-caverna.webp';
const GALERIA = 'expansao1/calabouco/arena-galeria.webp';
const SANTUARIO = 'regioes/r2/arena-santuario.webp';

const TEMAS = {
  fogo: [FOGO, '#d76927', '#50311f'],
  agua: [AGUA, '#66d0ff', '#173955'],
  planta: [PLANTA, '#8edc9b', '#214e40'],
  terra: [ROCHA, '#dfa874', '#433326'],
  luz: [SANTUARIO, '#ffe192', '#514029'],
  trevas: [OBSERVATORIO, '#6ca8ff', '#173351'],
  neutro: [GALERIA, '#d5d5db', '#333a47'],
  lutador: ['expansao1/calabouco/arena-coracao.webp', '#eaac8d', '#553936'],
  voador: ['estrategia/reinos/02/arena-falesias.webp', '#86e5d5', '#244747'],
  veneno: [ROCHA, '#c391ef', '#472451'],
  psiquico: [OBSERVATORIO, '#f2aaf6', '#542c54'],
  inseto: ['mundo/26/bioma-floresta.webp', '#e5dc82', '#45502b'],
  pedra: [ROCHA, '#ded0ae', '#4a4741'],
  fantasma: ['eventos/halloween/arenas/04.webp', '#b6aafc', '#493d62'],
  eletrico: ['estrategia/reinos/02/arena-cristas.webp', '#ffe36c', '#504329'],
  gelo: [AGUA, '#b5efff', '#305064'],
  dragao: ['estrategia/reinos/02/arena-fornos.webp', '#f7a38f', '#542b34'],
  aco: [GALERIA, '#c5d6ea', '#354457'],
  fada: ['regioes/r2/arena-jardins.webp', '#ffb7c9', '#56364a'],
};
const ALIASES = {
  sombra: 'trevas', sombras: 'trevas', noturno: 'trevas', escuridao: 'trevas',
  diurno: 'luz', normal: 'neutro', vento: 'voador', ar: 'voador',
};
const normalizar = (value) => String(value ?? '').trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

export function temaDeEquipe(elemento) {
  const chave = normalizar(elemento);
  const id = Object.hasOwn(TEMAS, chave) ? chave : Object.hasOwn(ALIASES, chave) ? ALIASES[chave] : 'neutro';
  const [arquivo, brilho, fundo] = TEMAS[id];
  return { id, cenario: RAIZ + (Object.hasOwn(FUNDOS_ORIGINAIS_EQUIPE, id) ? FUNDOS_ORIGINAIS_EQUIPE[id] : arquivo), brilho, fundo };
}

const ELENCO = new Set(['abobrisco', 'abyssar', 'cervomusgo', 'cobrabufalo', 'fanalino', 'mortalio', 'tatuveludo', 'velalume', 'vitrarco', 'xistolim']);
const INICIAIS = new Set(['brasinha', 'gotalume', 'sementil', 'penumbrio', 'solinho']);
export function retratoEquipe(especie) {
  const id = normalizar(especie);
  if (ELENCO.has(id)) return RAIZ + 'invocacao-v1/elenco/' + id + '.webp';
  if (INICIAIS.has(id)) return RAIZ + 'descanso-v1/iniciais/' + id + '.webp';
  return null;
}
const ARTE_ELEMENTAL = new Set(['aco', 'agua', 'dragao', 'eletrico', 'fada', 'fantasma', 'fogo', 'gelo', 'inseto', 'lutador', 'luz', 'pedra', 'planta', 'psiquico', 'terra', 'trevas', 'veneno', 'voador']);
const GLIFOS = {
  corte: ['#ff664c', '<path d="M9 42c16-4 31-17 44-32-6 17-21 34-40 40m5-13L45 10M11 29l11-9m17 20 11-12"/><path d="m43 13 9-4-4 9" fill="currentColor"/>'],
  impulso: ['#ffd28b', '<path d="M5 39h18m-12-8h15m-5-8h10m3-10 13-4 9 2-18 15 4 12-14 13-10-1 13-14-7-11z"/><path d="m42 9 7 6 7-4z" fill="currentColor"/>'],
  terror: ['#dfb5ff', '<path d="M20 42c-9-13-11-22-5-30 5-8 25-8 31 0 8 11 2 23-5 30l-4 10H25z"/><path d="m20 23 8 2-3 7zm24 0-8 2 3 7zM28 43q3-11 7 0z" fill="currentColor"/><path d="m9 21-5-6m49 6 6-6M13 38l-8 2m48-3 8 2"/>'],
  cura: ['#8af2ac', '<path d="M17 42c-9-8-13-16-9-24 5-9 17-8 23 1 6-9 18-10 23-1 4 8 0 16-9 24L31 54z"/><path d="M22 32h18m-9-9v18"/>'],
  guarda: ['#a9ddff', '<path d="M31 7l20 8v14c-1 11-10 18-20 24-11-6-19-13-20-24V15z"/><path d="M31 15v30M17 28l14 4 14-4"/>'],
  marca: ['#e0d4ff', '<circle cx="31" cy="30" r="16"/><path d="M31 7v46M8 30h46m-26 0 3-5 3 5-3 5z"/><path d="m13 11 5 5m31-5-5 5m-31 35 5-5m31 5-5-5"/>'],
};

export function arteHabilidadeEquipe(hab, elemento) {
  const caminho = caminhoIconeHabilidade(hab);
  if (caminho) return { caminho, luz: temaDeEquipe(hab.elemento || elemento).brilho };
  const id = normalizar(hab.id);
  const efeitos = (hab.efeitos || []).map((e) => e.id).join(' ');
  let tipo = /facada|cort|lamina|garra|punhal/.test(id) ? 'corte'
    : /perseg|avan|veloz|corrida|rapido/.test(id) ? 'impulso'
      : /terror|panico|medo|assombra/.test(id + ' ' + efeitos) ? 'terror'
        : /cura|restaur|regen/.test(id + ' ' + efeitos) ? 'cura'
          : /escudo|prote|defesa|barreira/.test(id + ' ' + efeitos) ? 'guarda' : null;
  const tema = temaDeEquipe(elemento);
  if (!tipo && ARTE_ELEMENTAL.has(tema.id)) return {
    caminho: RAIZ + 'feedback-rodada/elementos-glamour/individuais/' + tema.id + '.png', luz: tema.brilho,
  };
  tipo ||= hab.tipo === 'dano' ? 'corte' : 'marca';
  const [luz, corpo] = GLIFOS[tipo];
  return { luz, svg: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 62" fill="none" stroke="currentColor" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + corpo + '</svg>' };
}
