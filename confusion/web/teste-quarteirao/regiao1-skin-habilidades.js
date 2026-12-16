// Cor das habilidades conforme a skin (variação) do Onírico: ícones e efeitos
// acompanham a cor da arte (o elemento da roupa fica em regiao1-iniciais-visuais.js).
// A roupa normal nunca recebe filtro.
import { ELEMENTO_DA_ESPECIE } from '../species.js';
import { ehInicialF1, varianteInicialDe } from './regiao1-iniciais-visuais.js';
import { RAMPAS_BRILHANTE, ehBrilhante, paletaBrilhante } from './regiao1-brilhante.js';
import { acentoDoElemento } from './regiao1-habilidade-icones.js';

// Iniciais com arte própria por variação: a paleta segue a cor da arte.
export const PALETA_HABILIDADES_VARIANTE = Object.freeze({
  Brasinha: Object.freeze({ gratis: 'violeta', shiny: 'brasa' }), // roxa · azul-ciano
  Gotalume: Object.freeze({ gratis: 'coral', shiny: 'violeta' }), // fogo · roxo
  Sementil: Object.freeze({ gratis: 'fenix', shiny: 'galaxia' }), // outono colorido · roxinho
});

// Paleta (chave de RAMPAS_BRILHANTE) das habilidades, ou null na skin normal.
export function paletaSkinHabilidades(u) {
  if (!u?.especie) return null;
  if (ehInicialF1(u)) {
    // F1 com roupa: a paleta é a da roupa vestida (o shiny de roupa normal fica sem cor).
    const familia = PALETA_HABILIDADES_VARIANTE[u.especie] || {};
    return familia[varianteInicialDe(u)] || null;
  }
  // Demais shinies (todas as espécies e formas): mesma paleta do filtro da arte.
  return ehBrilhante(u) ? paletaBrilhante(u.especie) : null;
}

function hsl(hex) {
  const n = parseInt(String(hex).slice(1, 7), 16);
  const r = (n >> 16 & 255) / 255, g = (n >> 8 & 255) / 255, b = (n & 255) / 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min, l = (max + min) / 2;
  if (!d) return { h: 0, s: 0, l };
  const s = d / (1 - Math.abs(2 * l - 1));
  const h = max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return { h: (h * 60 + 360) % 360, s, l };
}

// Tom de destaque da skin (contorno e brilho da placa), ou null na normal.
export function acentoSkinHabilidades(u) {
  const paleta = paletaSkinHabilidades(u);
  return paleta ? (RAMPAS_BRILHANTE[paleta] || RAMPAS_BRILHANTE.aurora)[3] : null;
}

// Filtro CSS barato (GPU) que leva a cor do elemento do Onírico para a cor da
// skin. '' quando não há skin.
export function filtroSkinHabilidades(u, elementoBase = ELEMENTO_DA_ESPECIE[u?.especie] || u?.elemento) {
  const paleta = paletaSkinHabilidades(u);
  if (!paleta) return '';
  const alvo = hsl((RAMPAS_BRILHANTE[paleta] || RAMPAS_BRILHANTE.aurora)[2]);
  const base = hsl(acentoDoElemento(elementoBase));
  // Elemento acinzentado (neutro): sépia dá o matiz (~38°) que a rotação leva ao alvo.
  if (base.s < 0.35) return `sepia(.7) saturate(2.6) hue-rotate(${Math.round((alvo.h - 38 + 360) % 360)}deg)`;
  return `hue-rotate(${Math.round((alvo.h - base.h + 360) % 360)}deg) saturate(1.15)`;
}

// Atributos para o contêiner do ícone (o <img>/<svg> filho recebe o filtro pela CSS).
export function attrsSkinHabilidade(u, elementoBase) {
  const filtro = filtroSkinHabilidades(u, elementoBase);
  return filtro ? ` data-hab-skin="${paletaSkinHabilidades(u)}"` : '';
}
