// Ícones exclusivos das habilidades de batalha, desenhados em SVG (sem arquivos de imagem).
// Cada habilidade compõe: motivo principal (1ª palavra do nome com desenho próprio), motivo secundário (2ª palavra,
// em selo no canto), selo da espécie para nomes "… de <Espécie>", cor do elemento, fundo variado pelo nome,
// marcas de alcance (área) e de recarga (pontos). A combinação é única por habilidade; o teste
// regiao1-habilidade-icones.test.mjs garante que nenhuma assinatura se repete no catálogo.
// Apresentação apenas: não altera kit, elemento ou efeitos.

const norm = (v) => String(v ?? '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
const hash = (s) => { let h = 2166136261; for (const c of String(s)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };
const r1 = (n) => Math.round(n * 10) / 10;
function poligono(cx, cy, r, lados, giro = -90) {
  const pts = [];
  for (let i = 0; i < lados; i++) { const a = (giro + (360 / lados) * i) * Math.PI / 180; pts.push(`${r1(cx + r * Math.cos(a))} ${r1(cy + r * Math.sin(a))}`); }
  return `M${pts.join('L')}z`;
}
function estrela(cx, cy, rExt, rInt, pontas, giro = -90) {
  const pts = [];
  for (let i = 0; i < pontas * 2; i++) { const r = i % 2 ? rInt : rExt, a = (giro + (180 / pontas) * i) * Math.PI / 180; pts.push(`${r1(cx + r * Math.cos(a))} ${r1(cy + r * Math.sin(a))}`); }
  return `M${pts.join('L')}z`;
}

// Cores por elemento (glifo luminoso). Trevas fica roxo, como na arte de referência da arena.
export const ACENTO_ELEMENTO = {
  fogo: '#ff8a3d', agua: '#5cc8ff', planta: '#7fe08a', terra: '#e6a768', luz: '#ffd970', trevas: '#b67cff',
  neutro: '#ddd6ea', lutador: '#ff9a7a', voador: '#8de8d8', veneno: '#a6e05a', psiquico: '#ff8fe0', inseto: '#d6e06a',
  pedra: '#d9c7a0', fantasma: '#9d8cff', eletrico: '#ffe45c', gelo: '#aeeeff', dragao: '#ff7f6e', aco: '#b9cde6', fada: '#ffb3d1',
};
const ALIAS_ELEMENTO = { sombra: 'trevas', sombras: 'trevas', noturno: 'trevas', escuridao: 'trevas', diurno: 'luz', normal: 'neutro', vento: 'voador', ar: 'voador' };
export function acentoDoElemento(elemento) {
  const k = norm(elemento);
  return ACENTO_ELEMENTO[k] || ACENTO_ELEMENTO[ALIAS_ELEMENTO[k]] || ACENTO_ELEMENTO.neutro;
}

// Motivos desenhados numa caixa de 64×64. `class="f"` recebe preenchimento translúcido da cor do elemento.
const hexF = (cx, cy, r) => `<path class="f" d="${poligono(cx, cy, r, 6, 0)}"/>`;
export const MOTIVOS = {
  lamina: '<path class="f" d="M51 8 48 19 25 42 20 37 43 14z"/><path d="M15 32l15 15M19 45l-8 8M8 51l5 5M44 18 27 35"/>',
  corte: '<path class="f" d="M9 51C22 47 44 30 55 9c-3 21-21 40-46 42z"/><path d="M16 21l4 4M45 49l3 3M8 39l4-1M30 48c10-4 18-12 22-22"/>',
  garra: '<path d="M13 12c10 10 16 24 18 41M24 7c10 11 15 26 17 43M35 5c9 11 14 25 16 41" stroke-width="4.2"/><path d="M8 30l3 2M54 14l3-2"/>',
  mordida: '<path class="f" d="M7 22c9-9 41-9 50 0l-7 3-4 10-4-8-4 10-4-10-4 10-4-8-4 8-4-10z"/><path class="f" d="M7 42c9 9 41 9 50 0l-7-3-4-8-4 8-4-9-4 9-4-9-4 9-4-8z"/>',
  ferrao: '<path class="f" d="M19 8h26c0 19-7 33-13 48-6-15-13-29-13-48z"/><path d="M20 18h24M22 28h20M25 38h14"/>',
  investida: '<path class="f" d="M22 52c3-17 14-32 35-43-7 15-10 31-17 43z"/><path d="M5 28h15M3 38h17M7 48h13M30 46l6-4"/>',
  punho: '<path class="f" d="M17 27c0-4 3-6 6-6s5 2 5 5c0-4 3-6 6-6s5 2 5 5c1-3 3-4 5-4 3 0 5 2 5 5v14c0 9-7 15-16 15h-6c-7 0-12-5-12-12v-6c-3 0-5-2-5-5s2-5 5-5z"/><path d="M28 26v8M39 25v9M23 37h15M8 12l5 5M32 3v7M56 10l-4 5"/>',
  martelo: '<path class="f" d="M10 18l17-9 13 13-9 17z"/><path d="M27 31 53 57M49 61l10-10M8 52h14M14 58h8"/>',
  chama: '<path class="f" d="M32 5c4 10 14 17 14 31a14 14 0 0 1-28 0c0-8 4-12 8-16 0 6 2 9 5 10-2-8-1-16 1-25z"/><path d="M32 53c-5 0-8-4-8-8 0-5 4-7 6-11 1 4 4 6 6 8 2 2 3 4 3 6 0 3-3 5-7 5z"/>',
  magma: '<path class="f" d="M5 57l17-26h20l17 26z"/><path d="M22 31c2-4 4-6 6-6s3 3 4 3 3-3 5-3 3 2 5 6M28 18c0-4 2-8 4-11M36 18c0-5 4-9 9-10M24 16c-2-3-4-5-9-6M29 35l-4 12M38 37l2 8"/>',
  onda: '<path class="f" d="M6 51c4-18 18-31 34-31 10 0 16 6 16 13 0 6-5 10-10 10s-8-3-8-7c0-3 2-5 5-5 2 0 3 1 3 3-1-6-11-7-17-1-5 5-6 11-6 18z"/><path d="M4 57h56"/>',
  gota: '<path class="f" d="M32 5C24 20 15 30 15 41a17 17 0 0 0 34 0c0-11-9-21-17-36z"/><path d="M23 41a9 9 0 0 0 9 9"/>',
  raio: '<path class="f" d="M37 3 13 36h15l-7 25 26-35H32z"/>',
  vento: '<path d="M5 21h31a8 8 0 1 0-8-8M5 33h45a8 8 0 1 1-8 8M9 45h21a6 6 0 1 1-6 6" stroke-width="3.4"/>',
  asa: '<path class="f" d="M7 47C13 27 30 12 57 7c-6 6-8 10-8 10 4 0 6-1 6-1-4 6-8 9-10 10h6c-6 6-12 8-16 8h4c-8 6-18 10-31 13z"/><path d="M13 43c10-6 21-15 31-27"/>',
  bico: '<path class="f" d="M7 27c10-12 27-14 39-6l13 8-15 4c-10 4-22 6-35 2-4-2-4-6-2-8z"/><path d="M9 31h47"/><circle class="f" cx="21" cy="24" r="2.5"/>',
  nevoa: '<path d="M7 21h31M14 29h39M5 37h35M18 45h37M10 53h25" stroke-width="3.6"/><path class="f" d="M40 14a8 8 0 0 1 15 7H40z"/>',
  sol: '<circle class="f" cx="32" cy="32" r="12"/><path d="M32 5v9M32 50v9M5 32h9M50 32h9M13 13l6 6M45 45l6 6M51 13l-6 6M19 45l-6 6"/>',
  aurora: '<path class="f" d="M13 45a19 19 0 0 1 38 0z"/><path d="M5 45h54M32 13v9M13 22l6 5M51 22l-6 5M7 34l7 2M57 34l-7 2M12 53h40M20 59h24"/>',
  farol: '<path class="f" d="M25 23h14l4 35H21z"/><path d="M23 23l3-8h12l3 8M29 6h6v9h-6zM22 41h20M6 10l15 8M58 10l-15 8M5 19h16M59 19H43"/>',
  brilho: '<path class="f" d="M32 5c2 15 6 23 21 27-15 4-19 12-21 27-2-15-6-23-21-27 15-4 19-12 21-27z"/><path d="M51 8l2 6 6 2-6 2-2 6-2-6-6-2 6-2zM13 45l1.5 4 4 1.5-4 1.5-1.5 4-1.5-4-4-1.5 4-1.5z"/>',
  lua: '<path class="f" d="M41 7a25 25 0 1 0 16 39A21 21 0 0 1 41 7z"/><path d="M47 14l1 3 3 1-3 1-1 3-1-3-3-1 3-1zM52 27l.7 2 2 .7-2 .7-.7 2-.7-2-2-.7 2-.7z"/>',
  gelo: '<path d="M32 5v54M9 18.5l46 27M9 45.5l46-27M26 9l6 6 6-6M26 55l6-6 6 6M7 25l8-1-1-8M57 39l-8 1 1 8M7 39l8 1-1 8M57 25l-8-1 1-8"/><path class="f" d="M32 24l7 4v8l-7 4-7-4v-8z"/>',
  rocha: '<path class="f" d="M7 55l6-17 13-4 8 9 4 12z"/><path class="f" d="M30 51l6-21 13-6 10 10-2 17z"/><path class="f" d="M19 28l6-15 11-2 4 11-9 8z"/>',
  cristal: '<path class="f" d="M32 4l12 14-4 39H24l-4-39z"/><path d="M20 18h24M32 4v53M26 18l6 39M38 18l-6 39"/><path class="f" d="M11 30l7 6-2 17h-6l-4-15z"/><path class="f" d="M53 30l-7 6 2 17h6l4-15z"/>',
  areia: '<path class="f" d="M4 47c10-12 22-14 30-8 8-10 18-12 26-6v25H4z"/><path d="M10 54c8-4 16-4 22 0M38 50c6-4 12-4 18-2"/><circle cx="46" cy="16" r="6"/><path d="M12 21h2M20 15h2M18 27h2M28 21h2"/>',
  folha: '<path class="f" d="M9 55C9 26 28 10 57 7c0 29-17 48-48 48z"/><path d="M9 55l36-36M21 43h13M29 35V24M36 28h11"/>',
  espinho: '<path d="M7 53c10-10 14-20 21-27s14-12 29-19" stroke-width="3.6"/><path class="f" d="M17 41l-9-4 11-2zM25 31l-2-11 7 9zM36 22l9 2-9 4zM45 16V7l4 7z"/>',
  coracao: '<path class="f" d="M32 55C14 43 5 33 5 22c0-8 6-14 13-14 6 0 11 3 14 8 3-5 8-8 14-8 7 0 13 6 13 14 0 11-9 21-27 33z"/><path d="M32 22v18M23 31h18" stroke-width="3.6"/>',
  escudo: '<path class="f" d="M32 5l21 7v16c0 13-9 23-21 29-12-6-21-16-21-29V12z"/><path d="M32 13v36M19 26h26"/>',
  olho: '<path class="f" d="M3 32c8-12 18-18 29-18s21 6 29 18c-8 12-18 18-29 18S11 44 3 32z"/><circle cx="32" cy="32" r="9"/><path d="M32 27v10" stroke-width="4"/>',
  rugido: '<path class="f" d="M7 24h9l12-10v36L16 40H7z"/><path d="M36 22c4 6 4 14 0 20M44 16c7 9 7 23 0 32M52 10c10 12 10 32 0 44"/>',
  sino: '<path class="f" d="M32 8c-10 0-16 8-16 20v10l-7 8h46l-7-8V28c0-12-6-20-16-20z"/><path d="M27 51a5 5 0 0 0 10 0M32 3v5M5 21l5 3M59 21l-5 3M4 32h5M60 32h-5"/>',
  lanca: '<path d="M9 55 45 19" stroke-width="3.8"/><path class="f" d="M58 6l-7 19-6-6-6-6z"/><path d="M15 43l6 6M10 58c-2-4-3-6-6-6"/>',
  pinca: '<path class="f" d="M12 56c-5-12 0-25 11-31-2-9 3-17 11-19-2 6 0 11 4 13 7-4 15-2 19 4-8-2-14 2-16 8l-2 7c-4 6-12 8-19 6 2 6 0 10-8 12z"/><path d="M34 6c4 6 10 8 18 7"/>',
  caveira: '<path class="f" d="M32 5c-13 0-22 9-22 21 0 7 3 12 8 15v9h28v-9c5-3 8-8 8-15C54 14 45 5 32 5z"/><path d="M24 50v7M32 50v7M40 50v7M20 27a5 5 0 1 0 10 0 5 5 0 1 0-10 0M34 27a5 5 0 1 0 10 0 5 5 0 1 0-10 0M32 35l-3 6h6z"/>',
  coroa: '<path class="f" d="M7 47l4-29 13 12 8-19 8 19 13-12 4 29z"/><path d="M7 54h50M32 36v5"/><circle class="f" cx="11" cy="16" r="2.5"/><circle class="f" cx="32" cy="9" r="2.5"/><circle class="f" cx="53" cy="16" r="2.5"/>',
  fio: '<path d="M10 55 50 15" stroke-width="2.8"/><path d="M47 10a6 6 0 1 1 7 7M7 37c10-8 18 4 28-4s14-10 21-6M5 49c12-6 20 2 33-6"/>',
  pegada: '<ellipse class="f" cx="32" cy="43" rx="13" ry="11"/><circle class="f" cx="15" cy="27" r="5.5"/><circle class="f" cx="25" cy="16" r="5.5"/><circle class="f" cx="39" cy="16" r="5.5"/><circle class="f" cx="49" cy="27" r="5.5"/>',
  favo: hexF(22, 22, 10) + hexF(42, 22, 10) + hexF(32, 39.5, 10) + '<path d="M14 54c6 4 14 6 18 6M50 54c-4 3-8 5-12 6"/>',
  vela: '<path class="f" d="M24 30h16v27H24z"/><path d="M32 30v-4M18 57h28M28 36v12"/><path class="f" d="M32 7c4 6 7 9 7 13a7 7 0 0 1-14 0c0-4 3-7 7-13z"/>',
  alvo: '<circle cx="32" cy="32" r="22"/><circle cx="32" cy="32" r="13"/><circle class="f" cx="32" cy="32" r="5"/><path d="M32 3v12M32 49v12M3 32h12M49 32h12"/>',
  orbita: '<circle class="f" cx="32" cy="32" r="8"/><path d="M32 7a25 25 0 0 1 23 16M32 57A25 25 0 0 1 9 41M55 23l2-9M55 23h-9M9 41l-2 9M9 41h9M12 14l4 4M52 50l-4-4"/>',
  perola: '<path class="f" d="M5 40c4-18 17-29 27-29s23 11 27 29c-10 8-44 8-54 0z"/><path d="M13 40c2-10 8-18 19-23M51 40c-2-10-8-18-19-23M32 17v26"/><circle class="f" cx="32" cy="48" r="6"/>',
  serpente: '<path d="M12 56c0-8 8-10 16-10s16-4 16-12-8-10-14-8-10-4-8-10 8-8 17-6" stroke-width="5"/><path d="M47 8l6-2-2 6"/><circle class="f" cx="44" cy="10" r="1.8"/>',
  ampulheta: '<path d="M15 5h34M15 59h34"/><path class="f" d="M19 5c0 14 13 18 13 27S19 45 19 59h26c0-14-13-18-13-27s13-13 13-27z"/><path d="M26 52h12"/>',
  espiral: '<path d="M32 32m-3 0a3 3 0 1 1 6 0a6 6 0 1 1-12 0a9 9 0 1 1 18 0a12 12 0 1 1-24 0a15 15 0 1 1 30 0a18 18 0 1 1-36 0" stroke-width="3"/>',
  nuvem: '<path class="f" d="M16 40a10 10 0 0 1 2-20 14 14 0 0 1 27-4 11 11 0 0 1 4 24z"/><path d="M27 45l-4 7h6l-4 8M40 45l-3 7M17 46l-2 5"/>',
  explosao: `<path class="f" d="${estrela(32, 32, 27, 12, 9)}"/><circle cx="32" cy="32" r="6"/>`,
  torre: '<path class="f" d="M18 58V24h28v34z"/><path d="M15 24V13h7v5h6v-5h8v5h6v-5h7v11zM28 58V46a4 4 0 0 1 8 0v12M24 32h4M36 32h4"/>',
  arcano: `<circle cx="32" cy="32" r="25"/><path class="f" d="${estrela(32, 32, 20, 8, 5)}"/><circle cx="32" cy="32" r="4"/><path d="M32 2v5M32 57v5M2 32h5M57 32h5"/>`,
  pulso: '<path class="f" d="M32 50C18 40 10 32 10 23c0-6 5-11 11-11 5 0 9 3 11 7 2-4 6-7 11-7 6 0 11 5 11 11 0 9-8 17-22 27z"/><path d="M3 34h14l4-8 6 16 5-12 3 4h26" stroke-width="2.8"/>',
};

// Palavras do nome (sem acento) → motivo. A primeira palavra com motivo define o desenho principal.
const PALAVRAS = [
  [/^(lamina|laminas|navalha)$/, 'lamina'],
  [/^(corte|cortante|lufada|facada|facetas?|facetado)$/, 'corte'],
  [/^(garra|patada|garras)$/, 'garra'],
  [/^(mordida|presa|presas|dente)$/, 'mordida'],
  [/^(ferrao|ferroada|picada|agulhada|perfuracao)$/, 'ferrao'],
  [/^(investida|marrada|chifrada|tranco|barrigada|chifre)$/, 'investida'],
  [/^(punho|soco|pancada|golpe)$/, 'punho'],
  [/^(martelada|malho|bigorna|forja|olaria|moldagem|liga)$/, 'martelo'],
  [/^(chama|brasa|brasas|ardente|flamejante|incandescente|fornalha|forno|calor|lareira|bafo|cinza)$/, 'chama'],
  [/^(magma|lava|erupcao|caldeira|escoria|fundido)$/, 'magma'],
  [/^(mare|onda|arrebentacao|espuma|recife|revoada)$/, 'onda'],
  [/^(gota|jato|orvalho|tromba|salmoura|salina|salobra|salobro|salifera|sal|salgada|lago|oasis)$/, 'gota'],
  [/^(raio|raios|descarga|faisca|corrente|trovao|eletrico)$/, 'raio'],
  [/^(vendaval|redemoinho|rajada|tempestade|sopro|lufada|ventos|vento|uivo)$/, 'vento'],
  [/^(rasante|asa|voo|plumagem|pena|mergulho|rapina)$/, 'asa'],
  [/^(bico|bicada|garca|arpao|ninho)$/, 'bico'],
  [/^(bruma|nevoa|veu|cortina|manto|miragem|incenso)$/, 'nevoa'],
  [/^(sol|solar|halo|coroado|juba)$/, 'sol'],
  [/^(aurora|alvorada|amanhecer|boreal)$/, 'aurora'],
  [/^(farol|sentinela|lume)$/, 'farol'],
  [/^(brilho|clarao|reflexo|estelar|luminosa|feixe|prateado|luz)$/, 'brilho'],
  [/^(lua|lunar|noite|noturna|noturno|eclipse|umbral|sombrio|sombria|negras|violeta)$/, 'lua'],
  [/^(gelo|gelado|gelida|gelido|glacial|nevada|nevasca|inverno|congelante|polar|branca)$/, 'gelo'],
  [/^(pedra|rocha|rochosa|cascalho|desmoronamento|desabamento|avalanche|pisao|sismico|rachadura|ruptura|fenda|tijolo|argila|barro|terracota|mineral)$/, 'rocha'],
  [/^(cristal|cristalino|quartzo|ametista|geodo|geodos|geoda|drusa|prisma|prismatico|prismatica|vitral|lapidado|estilhaco|estilhacos|refracao|mosaico|vitrea|petrificante)$/, 'cristal'],
  [/^(areia|duna|dunas|grao|movedica)$/, 'areia'],
  [/^(raiz|raizes|broto|ervas|verde|musgo|mangue|ramas|petala|polen|cha|mentolada|espora|estufa|viva)$/, 'folha'],
  [/^(espinho|urtigada|cerca)$/, 'espinho'],
  [/^(cura|curativo|curativa|restauradora|vital|alma|tonico|vaso|coracao|acolhedora)$/, 'coracao'],
  [/^(escudo|couraca|muralha|egide|casca|carapaca|blindada|protetor|pele|gordura|velo|casulo|cozida)$/, 'escudo'],
  [/^(olhar|enigma|esfinge|juizo)$/, 'olho'],
  [/^(rugido|eco|canto)$/, 'rugido'],
  [/^(badalada|badalo|sino|dobre|campanario)$/, 'sino'],
  [/^(lanca|cetro|cajado|pilar)$/, 'lanca'],
  [/^(pinca)$/, 'pinca'],
  [/^(terror|veneno|lamento)$/, 'caveira'],
  [/^(decreto|imperial|real|dourado|dourada)$/, 'coroa'],
  [/^(fio|teia|trama|tear|tecido|tecida|bordado|novelo|fuso|linho)$/, 'fio'],
  [/^(pisada|pisoteio|perseguicao)$/, 'pegada'],
  [/^(favo|colmeia|enxame|ambar|resina|escaravelho)$/, 'favo'],
  [/^(vela|velas|procissao|prece|sagrado|vigilia)$/, 'vela'],
  [/^(emboscada|alvo)$/, 'alvo'],
  [/^(danca|sincronia|telecinetica|rapido|rapida|subita)$/, 'orbita'],
  [/^(perola|nacar|madreperola|concha)$/, 'perola'],
  [/^(basilisco|bote|escamas|abissal|profundo)$/, 'serpente'],
  [/^(hora|breve)$/, 'ampulheta'],
  [/^(rolante|giratorio|giro|torno|sonifero)$/, 'espiral'],
  [/^(chuva|cataclismo)$/, 'nuvem'],
];
function motivoDaPalavra(w) { for (const [re, m] of PALAVRAS) if (re.test(w)) return m; return null; }

// Desenhos fixos para habilidades que não vêm do catálogo de nomes.
const ESPECIAIS = {
  atacar: { principal: 'garra', fundo: 0, basico: true },
  defender: { principal: 'escudo', fundo: 1, basico: true },
  mini_suprema_guerreiro: { principal: 'lamina', secundario: 'explosao', suprema: true },
  mini_suprema_tanque: { principal: 'torre', secundario: 'escudo', suprema: true },
  mini_suprema_mago: { principal: 'arcano', secundario: 'raio', suprema: true },
  mini_suprema_assassino: { principal: 'lamina', secundario: 'alvo', suprema: true },
  mini_suprema_suporte: { principal: 'pulso', secundario: 'brilho', suprema: true },
};

// Fallback por mecânica quando nenhuma palavra tem desenho.
function motivoPorMecanica(h) {
  if (h.tipo === 'cura') return 'coracao';
  if (h.tipo === 'apoio') return h.escudo ? 'escudo' : 'brilho';
  if (h.alvo === 'todos') return h.distancia ? 'explosao' : 'vento';
  return h.distancia ? 'raio' : 'corte';
}

const FUNDOS = [
  () => '<path d="M32 2v8M32 54v8M2 32h8M54 32h8M10.8 10.8l5.6 5.6M47.6 47.6l5.6 5.6M53.2 10.8l-5.6 5.6M16.4 47.6l-5.6 5.6"/>',
  () => '<circle cx="32" cy="32" r="28"/><circle cx="32" cy="32" r="22" stroke-dasharray="2 4"/>',
  () => `<path d="${poligono(32, 32, 30, 4)}"/>`,
  () => `<path d="${poligono(32, 32, 29, 6, 0)}"/>`,
  () => '<path d="M3 13V3h10M51 3h10v10M61 51v10H51M13 61H3V51"/>',
  () => `<circle cx="32" cy="32" r="27" stroke-dasharray="1 6.07" stroke-width="3"/>`,
  () => `<path d="${estrela(32, 32, 31, 24, 8)}"/>`,
  () => '<path d="M4 32 32 4l28 28-28 28z" stroke-dasharray="6 4"/>',
];

// Selo da espécie para nomes "Habilidade de <Espécie>": polígono + marca interna, escolhidos pelo nome da espécie.
function seloEspecie(especie) {
  const h = hash(norm(especie));
  const lados = 3 + (h % 6);
  const marca = (h >> 3) % 3;
  const giro = -90 + ((h >> 6) % 4) * 15;
  const interno = marca === 0 ? '<circle cx="54" cy="54" r="1.8" class="f"/>' : marca === 1 ? '<path d="M50 54h8"/>' : '<circle cx="54" cy="54" r="2.6"/>';
  return { chave: `${lados}.${marca}.${giro}`, svg: `<g class="selo"><path class="s" d="${poligono(54, 54, 8.5, lados, giro)}"/>${interno}</g>` };
}

function pontos(cd) {
  const n = cd >= 5 ? 3 : cd >= 3 ? 2 : cd >= 1 ? 1 : 0;
  let s = '';
  for (let i = 0; i < n; i++) s += `<path class="f" d="${poligono(6 + i * 7, 6, 2.6, 4)}"/>`;
  return { n, svg: s };
}

const ESCALA_SECUNDARIO = 0.36;
function camadaSecundaria(m) {
  // selo redondo no canto inferior direito, com o motivo secundário em miniatura
  const k = ESCALA_SECUNDARIO, x = 64 - 64 * k - 1, y = 64 - 64 * k - 1;
  return `<g class="sec"><circle class="s" cx="${r1(x + 32 * k)}" cy="${r1(y + 32 * k)}" r="${r1(32 * k + 2)}"/><g transform="translate(${r1(x)} ${r1(y)}) scale(${k})" stroke-width="4">${MOTIVOS[m]}</g></g>`;
}

/** Analisa a habilidade e devolve as peças do ícone (usado também pelo teste de unicidade). */
export function composicaoHabilidade(hab = {}, elemento) {
  const id = norm(hab.id || hab.nome);
  const el = norm(hab.elemento || elemento) || 'neutro';
  const esp = ESPECIAIS[id];
  const nome = norm(hab.nome || hab.id).replace(/[^a-z0-9 ]/g, ' ');
  const palavras = nome.split(/\s+/).filter(Boolean);
  let principal = esp?.principal || null, secundario = esp?.secundario || null, especie = null;
  if (!esp) {
    for (const w of palavras) {
      const m = motivoDaPalavra(w);
      if (!m) continue;
      if (!principal) principal = m; else if (m !== principal && !secundario) secundario = m;
    }
    // "… de <Espécie>" (kits gerados por espécie): a última palavra vira selo.
    const m = /\bde ([a-z]+)$/.exec(nome);
    if (m && !motivoDaPalavra(m[1]) && /[a-z]{6,}/.test(m[1])) especie = m[1];
    principal ||= motivoPorMecanica(hab);
  }
  const duplo = !esp && palavras.some((w) => /^(duplo|dupla|oito|laminas|estilhacos|geodos)$/.test(w));
  const area = !esp?.basico && (hab.alvo === 'todos' || hab.alvo === 'aliados');
  const fundo = esp?.fundo ?? hash(nome + '|' + el) % FUNDOS.length;
  const espelho = !esp && Boolean((hash(nome) >> 5) & 1) && !['coracao', 'escudo', 'sino', 'vela', 'coroa', 'caveira', 'torre'].includes(principal);
  const cd = esp?.basico ? 0 : (hab.cd || 0);
  return { id, elemento: el, principal, secundario, especie, duplo, area, fundo, espelho, cd, suprema: Boolean(esp?.suprema || hab.supremaMini), basico: Boolean(esp?.basico) };
}

/** Assinatura visual: duas habilidades com a mesma assinatura teriam ícones idênticos. */
export function assinaturaIcone(c) {
  const selo = c.especie ? seloEspecie(c.especie).chave : '';
  return [c.elemento, c.principal, c.secundario || '', selo, c.duplo ? 'D' : '', c.area ? 'A' : '', c.fundo, c.espelho ? 'E' : '', pontos(c.cd).n, c.suprema ? 'S' : ''].join('|');
}

/** SVG completo do ícone + cor do elemento. */
export function iconeHabilidade(hab = {}, elemento) {
  const c = composicaoHabilidade(hab, elemento);
  const luz = acentoDoElemento(c.elemento);
  const mot = MOTIVOS[c.principal] || MOTIVOS.corte;
  const corpo = c.duplo
    ? `<g opacity=".55" transform="translate(-7 -6) scale(.86)">${mot}</g><g transform="translate(9 9) scale(.86)">${mot}</g>`
    : mot;
  const espelhar = c.espelho ? ' transform="matrix(-1 0 0 1 64 0)"' : '';
  const area = c.area ? '<g class="area"><path d="M4 22a30 30 0 0 0 0 20M60 22a30 30 0 0 1 0 20M22 60a30 30 0 0 0 20 0"/></g>' : '';
  const sec = c.secundario ? camadaSecundaria(c.secundario) : '';
  const selo = c.especie && !c.secundario ? seloEspecie(c.especie).svg : '';
  const seloCanto = c.especie && c.secundario ? seloEspecie(c.especie).svg.replace('<g class="selo">', '<g class="selo" transform="translate(0 -44)">') : '';
  const svg = '<svg class="hab-ic" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'
    + '<style>.f{fill:currentColor;fill-opacity:.3}.s{fill:#1a0f24;stroke-width:1.6}.fundo{opacity:.28;stroke-width:1.4}.area{opacity:.75;stroke-width:2.2}</style>'
    + `<g class="fundo">${FUNDOS[c.fundo]()}</g>${area}<g class="mot"${espelhar}>${corpo}</g>${sec}${selo}${seloCanto}<g class="pips">${pontos(c.cd).svg}</g></svg>`;
  return { svg, luz, composicao: c };
}
