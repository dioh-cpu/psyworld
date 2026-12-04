// Visual Brilhante (shiny) dos Oníricos: filtro de cor em tempo real, o mesmo método do Brasinha do Kit Boas-vindas.
// A arte é tirada de saturação, recebe um ajuste de luz (gama) e passa por um mapa de gradiente de 5 tons.
// Como é filtro, o clipe, o quadro-chave, o recorte e o ponto de referência continuam os mesmos da forma normal.
// Regras de obtenção: confusion/DESIGN_SHINY.md. Aqui só fica a aparência.
import { inicialDaEspecie } from '../species.js';

// Tons do mais escuro ao mais claro. 'brasa' é a paleta original do Brasinha do Kit (Dot).
export const RAMPAS_BRILHANTE = Object.freeze({
  brasa: ['#060306', '#59061c', '#b81a29', '#f56e2e', '#fff2a1'],
  aurora: ['#061a2e', '#0b5e8a', '#19c3e6', '#8ff5ff', '#f4ffff'],
  neon: ['#1f0626', '#7a1060', '#e8309a', '#ff9ad5', '#fff0fa'],
  ouro: ['#2a1204', '#8a4a06', '#f2b411', '#ffe680', '#fffbe6'],
  esmeralda: ['#04201a', '#0b6b4a', '#1fd68a', '#9dffcf', '#f0fff8'],
  violeta: ['#14072e', '#4a1a9c', '#9b5cff', '#d3b8ff', '#f8f2ff'],
  rubi: ['#2a0509', '#8c1022', '#ef2d4a', '#ff9aa8', '#fff0f2'],
  lima: ['#142006', '#4f7a0a', '#a6e21c', '#e4ff8a', '#fbffe8'],
  coral: ['#2b0a14', '#a3243c', '#ff6b4a', '#ffc38a', '#fff6e8'],
  eletrico: ['#070b33', '#1c2fb0', '#3d7bff', '#a9c8ff', '#f2f6ff'],
  galaxia: ['#120a3a', '#4b1fa3', '#d13dd8', '#ff9ee0', '#fff2fb'],
  oceano: ['#032032', '#0a6e7c', '#2fd6a6', '#c9ff7a', '#fbffe6'],
  fenix: ['#2a0626', '#9c1450', '#ff4d3d', '#ffc23d', '#fff7d6'],
  gelo: ['#10173a', '#3a4bb0', '#7fb4ff', '#e0c8ff', '#fff8ff'],
  menta: ['#0b2422', '#1d8a7a', '#63e6c4', '#ffc4dc', '#fff6fa'],
  cobalto: ['#0a1240', '#1f3fa6', '#4f8cff', '#ffd56b', '#fffbea'],
  ametista: ['#1a0838', '#6a1fb0', '#4fc3ff', '#b8fff5', '#f4ffff'],
});

// Uma paleta por família: as três formas da linha brilham com a mesma cor.
export const PALETA_DA_FAMILIA = Object.freeze({
  'Penumbrio': 'oceano', 'Brasinha': 'brasa', 'Gotalume': 'lima', 'Lumivela': 'coral', 'Sementil': 'aurora',
  'Cristalino': 'ouro', 'Abyssar': 'menta', 'Solinho': 'ametista', 'Titã de Cinza': 'cobalto', 'Serpe do Abismo': 'rubi',
  'Coroa Solar': 'gelo', 'Fanalino': 'violeta', 'Cervomusgo': 'esmeralda', 'Cobrabúfalo': 'eletrico', 'Tatuveludo': 'cobalto',
  'Xistolim': 'violeta', 'Melifalcão': 'esmeralda', 'Lavândria': 'ametista', 'Calquélon': 'aurora', 'Vesprata': 'eletrico',
  'Colmeiro': 'oceano', 'Cerifogo': 'menta', 'Âmbarasa': 'gelo', 'Zunifaísca': 'lima', 'Trovoresta': 'neon',
  'Voltabelha': 'ouro', 'Falesário': 'fenix', 'Ventassol': 'ametista', 'Bronzelo': 'galaxia', 'Latonhorn': 'menta',
  'Peninha': 'aurora', 'Grifinho': 'coral', 'Picabico': 'fenix', 'Corujita': 'eletrico', 'Ventinho': 'oceano',
  'Manguito': 'galaxia', 'Salinho': 'lima', 'Espumita': 'neon', 'Garçota': 'cobalto', 'Pexinho': 'rubi',
  'Fiozinho': 'violeta', 'Laninho': 'esmeralda', 'Riscoar': 'gelo', 'Fusinho': 'menta', 'Tramita': 'esmeralda',
  'Argilita': 'cobalto', 'Barrinho': 'ametista', 'Olarinho': 'eletrico', 'Cindrinha': 'aurora', 'Vermelita': 'gelo',
  'Prisminha': 'ouro', 'Drusinha': 'lima', 'Quarinho': 'violeta', 'Fendita': 'oceano', 'Lapinha': 'cobalto',
  'Nevoita': 'galaxia', 'Hortinha': 'galaxia', 'Musguito': 'menta', 'Mentinho': 'ametista', 'Orvalito': 'eletrico',
  'Ferrinho': 'gelo', 'Brasito': 'violeta', 'Magmita': 'aurora', 'Escorita': 'oceano', 'Rochinha': 'esmeralda',
  'Geadinha': 'cobalto', 'Uivinho': 'neon', 'Glacita': 'coral', 'Nevita': 'rubi', 'Foquinha': 'fenix',
  'Duninha': 'esmeralda', 'Vitrita': 'galaxia', 'Mirinha': 'ouro', 'Sabulito': 'ametista', 'Escarabito': 'eletrico',
  'Perolinha': 'violeta', 'Nacarito': 'menta', 'Coralito': 'gelo', 'Nautinho': 'aurora', 'Mantinha': 'coral',
  'Abobrisco': 'oceano', 'Velalume': 'esmeralda', 'Mortálio': 'gelo', 'Vitrarco': 'ametista', 'Pugilume': 'cobalto',
  'Peçonhito': 'lima', 'Mentálio': 'ouro', 'Dracovelo': 'rubi', 'Silfélia': 'lima',
  // F4 do Banner Semanal: paleta oposta à cor dominante da arte
  'Zênit de Safira': 'ouro', 'Noctissangue': 'esmeralda', 'Vitrieclipse': 'gelo', 'Catedralis': 'oceano', 'Selenimperatriz': 'lima',
  'Astranegra': 'coral', 'Heliocoroa': 'ametista', 'Basaltrono': 'aurora', 'Ramaprimevo': 'cobalto', 'Cabacouro-Soberano': 'eletrico',
  'Abissarca': 'fenix', 'Alabastrarca': 'violeta', 'Eclipsarca': 'menta', 'Mantissarca': 'lima', 'Rubrimperador': 'gelo',
  'Umbrossantuário': 'esmeralda', 'Orvalceleste': 'galaxia', 'Velassoberano': 'cobalto', 'Grisabismo': 'ouro', 'Escurazenite': 'fenix',
  'Jaspidespota': 'violeta', 'Brasaimperial': 'menta', 'Cacarametista': 'oceano', 'Fumecoroado': 'esmeralda',
});

// Artes escuras clareiam antes do gradiente para o brilho não ficar só nos tons de sombra.
export const GAMA_DA_FAMILIA = Object.freeze({
  'Penumbrio': 0.62, 'Gotalume': 0.73, 'Sementil': 0.68, 'Abyssar': 0.5, 'Titã de Cinza': 0.67, 'Serpe do Abismo': 0.69,
  'Fanalino': 0.7, 'Cervomusgo': 0.7, 'Cobrabúfalo': 0.85, 'Tatuveludo': 0.72, 'Xistolim': 0.87, 'Colmeiro': 0.75,
  'Cerifogo': 0.75, 'Âmbarasa': 0.62, 'Trovoresta': 0.76, 'Falesário': 0.68, 'Bronzelo': 0.77, 'Latonhorn': 0.83,
  'Peninha': 0.91, 'Manguito': 0.89, 'Salinho': 0.91, 'Argilita': 0.91, 'Olarinho': 0.83, 'Cindrinha': 0.76,
  'Vermelita': 0.82, 'Lapinha': 0.78, 'Ferrinho': 0.77, 'Brasito': 0.74, 'Magmita': 0.72, 'Escorita': 0.76,
  'Rochinha': 0.63, 'Abobrisco': 0.68, 'Mortálio': 0.6, 'Vitrarco': 0.73,
  'Noctissangue': 0.66, 'Catedralis': 0.68, 'Astranegra': 0.72, 'Basaltrono': 0.7, 'Abissarca': 0.8, 'Eclipsarca': 0.68,
  'Mantissarca': 0.7, 'Rubrimperador': 0.72, 'Umbrossantuário': 0.62, 'Grisabismo': 0.72, 'Escurazenite': 0.66,
  'Brasaimperial': 0.66, 'Cacarametista': 0.74, 'Fumecoroado': 0.64,
});

const RESERVA = Object.keys(RAMPAS_BRILHANTE).filter((k) => k !== 'brasa');
const hash = (s) => [...String(s)].reduce((h, c) => (h * 31 + c.codePointAt(0)) >>> 0, 7);

export function familiaBrilhante(especie) {
  return inicialDaEspecie(especie) || especie || '';
}

// Espécie fora do catálogo (evento novo, chefe) ainda recebe uma paleta fixa, sorteada pelo nome.
export function paletaBrilhante(especie) {
  const familia = familiaBrilhante(especie);
  return PALETA_DA_FAMILIA[familia] || RESERVA[hash(familia) % RESERVA.length];
}

const idSeguro = (s) => String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'x';
// Um filtro por família (paleta + gama da família).
export function idFiltroBrilhante(especie) {
  return `cw-brilho-${idSeguro(familiaBrilhante(especie))}`;
}

export function filtroBrilhante(especie) {
  return `url(#${idFiltroBrilhante(especie)})`;
}

const canal = (hex, i) => (parseInt(hex.slice(1 + 2 * i, 3 + 2 * i), 16) / 255).toFixed(3).replace(/\.?0+$/, '') || '0';
export function tabelaRampa(id) {
  const tons = RAMPAS_BRILHANTE[id] || RAMPAS_BRILHANTE.aurora;
  return [0, 1, 2].map((i) => tons.map((t) => canal(t, i)).join(' '));
}

export function svgFiltroBrilhante(especie) {
  const familia = familiaBrilhante(especie);
  const [r, g, b] = tabelaRampa(paletaBrilhante(especie));
  const gama = GAMA_DA_FAMILIA[familia];
  const luz = gama ? `<feComponentTransfer><feFuncR type="gamma" exponent="${gama}"/><feFuncG type="gamma" exponent="${gama}"/><feFuncB type="gamma" exponent="${gama}"/></feComponentTransfer>` : '';
  return `<filter id="${idFiltroBrilhante(especie)}" color-interpolation-filters="sRGB"><feColorMatrix type="saturate" values="0"/>${luz}`
    + `<feComponentTransfer><feFuncR type="table" tableValues="${r}"/><feFuncG type="table" tableValues="${g}"/><feFuncB type="table" tableValues="${b}"/></feComponentTransfer></filter>`;
}

// O filtro SVG precisa existir no documento. Cria só o da família pedida, uma vez.
export function garantirFiltroBrilhante(especie, documento = globalThis.document) {
  if (!documento?.createElementNS) return null;
  const id = idFiltroBrilhante(especie);
  if (documento.getElementById(id)) return id;
  let defs = documento.getElementById('cw-brilho-defs');
  if (!defs) {
    const svg = documento.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('aria-hidden', 'true'); svg.setAttribute('width', '0'); svg.setAttribute('height', '0');
    svg.setAttribute('style', 'position:absolute;width:0;height:0;overflow:hidden;pointer-events:none');
    svg.innerHTML = '<defs id="cw-brilho-defs"></defs>';
    (documento.body || documento.documentElement).append(svg);
    defs = documento.getElementById('cw-brilho-defs');
  }
  defs.insertAdjacentHTML('beforeend', svgFiltroBrilhante(especie));
  if (!documento.getElementById('cw-brilho-css')) {
    const css = documento.createElement('style');
    css.id = 'cw-brilho-css';
    // Imagens e clipes marcados recebem o filtro guardado em --cw-brilho; a arena compõe o mesmo valor com a sombra.
    css.textContent = ':is(img,video)[data-brilhante],[data-brilhante-palco]>:is(img,video):not([data-moldura-tier]){filter:var(--cw-brilho) drop-shadow(0 0 4px rgba(255,255,255,.18))}';
    documento.head?.append(css);
  }
  return id;
}

// Prévia: ?brilhante=1 na URL (ou localStorage cw-brilhante-previa=1) mostra todos os Oníricos brilhantes.
export function previaBrilhanteAtiva(janela = globalThis.window) {
  try {
    if (new URLSearchParams(janela?.location?.search || '').get('brilhante') === '1') return true;
    return janela?.localStorage?.getItem('cw-brilhante-previa') === '1';
  } catch { return false; }
}

export function ehBrilhante(onirico) {
  return onirico?.brilhante === true || onirico?.shiny === true || (Boolean(onirico) && previaBrilhanteAtiva());
}

// Marca um <img>/<video> ou um contêiner: define --cw-brilho e o atributo que liga a regra de CSS.
export function marcarBrilhante(el, especie, ativo = true) {
  if (!el) return el;
  if (!ativo) { delete el.dataset.brilhante; el.style.removeProperty('--cw-brilho'); return el; }
  garantirFiltroBrilhante(especie, el.ownerDocument);
  el.dataset.brilhante = paletaBrilhante(especie);
  el.style.setProperty('--cw-brilho', filtroBrilhante(especie));
  return el;
}

// Para HTML montado em texto: atributos prontos para colar num <img>/<video> (garante o filtro no documento).
export function attrsBrilhante(onirico) {
  if (!ehBrilhante(onirico)) return '';
  garantirFiltroBrilhante(onirico.especie);
  return ` data-brilhante="${paletaBrilhante(onirico.especie)}" style="--cw-brilho:${filtroBrilhante(onirico.especie)}"`;
}

// Para um contêiner cujo <img>/<video> filho direto é o Onírico (Equipe, Ficha, Refúgio). Molduras ficam de fora.
export function attrsPalcoBrilhante(onirico) {
  if (!ehBrilhante(onirico)) return '';
  garantirFiltroBrilhante(onirico.especie);
  return ` data-brilhante-palco="${paletaBrilhante(onirico.especie)}" style="--cw-brilho:${filtroBrilhante(onirico.especie)}"`;
}
