// Porte corporal dos Oníricos na batalha da Mini (prévia HUD 302).
//
// O tamanho na batalha sai do PORTE do corpo, não da forma: um Onírico só
// cresce ao evoluir quando a espécie seguinte tem outro porte. Os quatro
// portes viram uma altura-alvo para o CORPO VISÍVEL, igual para aliado e
// inimigo, idle em vídeo ou arte parada, normal, Brilhante e roupinha grátis.
//
// Como a tabela foi derivada: olhando o corpo na arte de cada espécie (sem
// asas abertas, caudas ou efeitos), comparado com os vizinhos da linha.
//   pequeno  – filhotes e criaturas de mão (a maioria das F1)
//   medio    – corpo de cão/pessoa (a maioria das F2 e F3 enxutas)
//   grande   – corpo largo/alto, montaria, árvore, fera adulta
//   colossal – chefes que ocupam a faixa inteira
// Entradas marcadas com "?" em DUVIDAS ficam para o João revisar.
// Espécie fora da tabela → médio (a forma nunca decide o tamanho).
//
// Nebulimperatriz fica de fora: segue a regra própria do PR #833 (1,45× na Mini).

export const PORTES = Object.freeze(['pequeno', 'medio', 'grande', 'colossal']);

// Linhas: [inicial, atual, evolução] → porte de cada uma.
const LINHAS_PORTE = [
  ['Penumbrio', 'Noctarn', 'Noctarion', 'pmg'],
  ['Brasinha', 'Ignavor', 'Ignaraz', 'pgg'],
  ['Gotalume', 'Vaelith', 'Vaelirion', 'pmg'],
  ['Sementil', 'Brotavel', 'Florivel', 'pmg'],
  ['Solinho', 'Solarin', 'Helíssio', 'pmg'],
  ['Peninha', 'Penacrista', 'Penarubra', 'pmg'],
  ['Grifinho', 'Grifonivo', 'Grifoneve', 'pmg'],
  ['Picabico', 'Pedrapica', 'Rocacrista', 'ppm'],
  ['Corujita', 'Corujalva', 'Alvacoruja', 'pmm'],
  ['Ventinho', 'Quenavento', 'Quenafúria', 'pmm'],
  ['Manguito', 'Mangroé', 'Mangroveu', 'pmg'],
  ['Salinho', 'Saligarra', 'Saligarrão', 'ppm'],
  ['Espumita', 'Espumor', 'Espumaré', 'pmm'],
  ['Garçota', 'Garçamar', 'Garçalança', 'pmm'],
  ['Pexinho', 'Pexodo', 'Pexodão', 'ppm'],
  ['Fiozinho', 'Fiozelo', 'Fiozelote', 'pmm'],
  ['Laninho', 'Lanúrico', 'Lanurão', 'pmm'],
  ['Riscoar', 'Cortavento', 'Gumevento', 'pmm'],
  ['Fusinho', 'Furafuso', 'Furaço', 'pmg'],
  ['Tramita', 'Tramanta', 'Tramanteia', 'pmm'],
  ['Argilita', 'Argilume', 'Argiluz', 'ppm'],
  ['Barrinho', 'Barropardo', 'Barromonte', 'pmm'],
  ['Olarinho', 'Olarinto', 'Olaritã', 'pmg'],
  ['Cindrinha', 'Cindrapo', 'Cindrário', 'pmm'],
  ['Vermelita', 'Vermelisco', 'Vermelíneo', 'pmg'],
  ['Prisminha', 'Prismaço', 'Prismalito', 'pmg'],
  ['Drusinha', 'Veludrusa', 'Velugeodo', 'ppm'],
  ['Quarinho', 'Quaracó', 'Quarzolito', 'pmm'],
  ['Fendita', 'Fendaz', 'Fendabismo', 'pmm'],
  ['Lapinha', 'Lapiolho', 'Lapivisor', 'pmg'],
  ['Nevoita', 'Névola', 'Nevolar', 'pmm'],
  ['Hortinha', 'Hortigão', 'Hortigardo', 'pmm'],
  ['Musguito', 'Musgáris', 'Musgaral', 'pmg'],
  ['Mentinho', 'Mentauro', 'Mentaurão', 'pmg'],
  ['Orvalito', 'Orvalis', 'Orvalâmina', 'ppm'],
  ['Ferrinho', 'Ferrugrão', 'Ferruforja', 'pmg'],
  ['Brasito', 'Brasastim', 'Brasamalho', 'pmg'],
  ['Magmita', 'Magmora', 'Magmorão', 'pmg'],
  ['Escorita', 'Escorvaz', 'Escorvalha', 'pmm'],
  ['Rochinha', 'Rochember', 'Rochabrasa', 'pgg'],
  ['Geadinha', 'Geadante', 'Geadaurora', 'pmg'],
  ['Uivinho', 'Uiválgido', 'Uivaneve', 'pmg'],
  ['Glacita', 'Glacivra', 'Glacivípera', 'ppm'],
  ['Nevita', 'Nevascaio', 'Nevascário', 'pmm'],
  ['Foquinha', 'Focanil', 'Focanorte', 'pmm'],
  ['Duninha', 'Dunaril', 'Dunaroc', 'ppm'],
  ['Vitrita', 'Vitralgo', 'Vitraluz', 'ppm'],
  ['Mirinha', 'Miragél', 'Miragália', 'pmm'],
  ['Sabulito', 'Sabulis', 'Sabulâmina', 'pmm'],
  ['Escarabito', 'Escaravéu', 'Escarassol', 'pmm'],
  ['Perolinha', 'Perolumo', 'Perolfarol', 'ppm'],
  ['Nacarito', 'Madrepulso', 'Madremaré', 'pmm'],
  ['Coralito', 'Corálico', 'Coralrecife', 'pmg'],
  ['Nautinho', 'Náutiluz', 'Nautifarol', 'pmm'],
  ['Mantinha', 'Mantaré', 'Mantarraia', 'pmg'],
];
const LETRA = { p: 'pequeno', m: 'medio', g: 'grande', c: 'colossal' };

// Espécies sem linha: porte único, ou um por forma visual [F1, F2, F3].
const AVULSAS = {
  Lumivela: 'm', Cristalino: 'g', Abyssar: 'c', 'Titã de Cinza': 'c', 'Serpe do Abismo': 'g',
  'Coroa Solar': 'g', Fanalino: 'm', Cervomusgo: 'mmg', Cobrabúfalo: 'g', Tatuveludo: 'p',
  Xistolim: 'm', Melifalcão: 'm', Lavândria: 'p', Calquélon: 'g', Vesprata: 'p', Colmeiro: 'm',
  Cerifogo: 'm', Âmbarasa: 'm', Zunifaísca: 'p', Trovoresta: 'm', Voltabelha: 'p', Falesário: 'm',
  Ventassol: 'm', Bronzelo: 'p', Latonhorn: 'g', Abobrisco: 'm', Velalume: 'p', Mortálio: 'm',
  Vitrarco: 'g', Pugilume: 'm', Peçonhito: 'm', Mentálio: 'm', Dracovelo: 'm', Silfélia: 'm',
  // Protótipos da Arena (arte nova), pelo corpo da arte: Cortujim é filhote de
  // coruja, Cascovera coruja adulta, Carvalhópio grifo-coruja de asas largas,
  // Corvessério grifo-corvo e Coffrimorde baú-fera de quatro patas.
  Cortujim: 'p', Cascovera: 'm', Carvalhópio: 'g', Corvessério: 'g', Coffrimorde: 'g',
};

// Classificações em que a arte deixa dúvida (João revisa; não bloqueiam).
export const DUVIDAS = Object.freeze([
  'Alvacoruja', 'Quenafúria', 'Hortigardo', 'Musgaral', 'Coralrecife', 'Nautifarol',
  'Cervomusgo', 'Rochember', 'Ignavor', 'Fanalino', 'Pugilume', 'Peçonhito', 'Mentálio', 'Dracovelo', 'Silfélia',
  'Corvessério',
]);

const TABELA = new Map();
for (const [a, b, c, s] of LINHAS_PORTE) [a, b, c].forEach((nome, i) => TABELA.set(nome, LETRA[s[i]]));
for (const [nome, s] of Object.entries(AVULSAS)) TABELA.set(nome, s.length === 1 ? LETRA[s] : [...s].map(l => LETRA[l]));

export const ESPECIE_FORA_DO_PORTE = 'Nebulimperatriz';

/** Porte da espécie na forma visual dada (1–3). `fase` não decide (compatibilidade). */
export function porteDe(especie, forma = 1, fase = null) {
  if (especie === ESPECIE_FORA_DO_PORTE) return null;
  const v = TABELA.get(especie);
  if (Array.isArray(v)) return v[Math.min(Math.max(Number(forma) || 1, 1), 3) - 1];
  if (v) return v;
  // Sem linha na tabela: porte padrão médio. Nem a forma nem a fase decidem.
  return 'medio';
}

export const tabelaDePortes = () => Object.fromEntries(TABELA);

// Quanto do quadro do idle o corpo visível ocupa: [fração da altura, folga
// transparente embaixo dos pés, ambas sobre a altura do quadro], medido no
// Chromium com alfa > 100. A folga desce a figura para os pés pisarem no anel
// (catálogo de idles da arena). Sem entrada → 1 (arte parada já vem recortada).
// Os idles do Cap. 1 já encaixam o corpo sólido em 294/414 da altura; a
// fração aqui é a altura total do quadro (corpo + efeitos) sobre a altura.
export const FRACAO_CORPO_IDLE = Object.freeze({
  'confusion/animacoes/sementil-f1/idle-normal-lateral.webm': [0.61, 0.171],
  'confusion/animacoes/sementil-f1/idle-gratis-lateral.webm': [0.514, 0.276],
  'confusion/animacoes/sementil-f1/idle-shiny-lateral.webm': [0.59, 0.162],
  'confusion/animacoes/gotalume-f1/idle-normal-lateral.webm': [0.624, 0.165],
  'confusion/animacoes/gotalume-f1/idle-gratis-lateral.webm': [0.511, 0.271],
  'confusion/animacoes/gotalume-f1/idle-shiny-lateral.webm': [0.519, 0.271],
  'confusion/animacoes/brasinha-f1/idle-normal-lateral-20261209.webm': [0.886, 0.067],
  'confusion/animacoes/brasinha-f1/idle-gratis-lateral.webm': [0.771, 0.077],
  // Shiny azul no R2 (chave = caminho do objeto): corpo 537/720 do quadro
  // recortado e folga igual à do Normal na mesma altura (0,067 × 0,746/0,886).
  'brasinha-shiny-idle-20261216.webm': [0.746, 0.056],
  'gotalume-shiny-idle-20261217.webm': [0.519, 0.271],
  'confusion/animacoes/hortinha/idle-direita.webm': [0.695, 0.01],
  'hortinha-idle-20261218.webm': [0.695, 0.01],
  'confusion/animacoes/voltabelha-f2/idle-direita.webm': [0.435, 0.007],
  'confusion/animacoes/ventassol-f2/idle-direita.webm': [0.762, 0.014],
  'confusion/animacoes/ignaraz-f3/idle-direita.webm': [0.867, 0.01],
  'confusion/animacoes/vesprata-f2/idle-direita.webm': [0.878, 0.054],
  'confusion/animacoes/colmeiro-f2/idle-direita.webm': [0.898, 0.102],
  'confusion/animacoes/lavandria-f2/idle-direita.webm': [0.905, 0.075],
  'confusion/animacoes/tatuveludo-f2/idle-direita.webm': [0.925, 0.014],
  'confusion/animacoes/carvalhopio-oracular-f4/idle-direita.webm': [0.79, 0.155],
  // Cap. 1 (encaixe por ENCAIXE_F1): (pés − topo) / corpo × 294/414, até 1,08.
  'arena/olarinho-f1-idle.webm': [0.948, 0],
  'arena/tatuveludo-f1-idle.webm': [0.893, 0],
  'arena/peninha-f1-idle.webm': [0.909, 0],
  'arena/salinho-f1-idle.webm': [1.08, 0],
  'arena/pexinho-f1-idle.webm': [1.06, 0],
  'arena/nacarito-f1-idle.webm': [1.08, 0],
  'arena/mantinha-f1-idle.webm': [1.08, 0],
  'arena/magmita-f1-idle.webm': [1.023, 0],
  'confusion/animacoes/capitulo-1/coralico-f1-idle.webm': [1.044, 0],
  'confusion/animacoes/capitulo-1/barropardo-f1-idle.webm': [0.88, 0],
  'confusion/animacoes/capitulo-1/cindrapo-f1-idle.webm': [1.08, 0],
  'confusion/animacoes/capitulo-1/brasastim-f1-idle.webm': [1.08, 0],
  'confusion/animacoes/capitulo-1/fendaz-f1-idle.webm': [1.08, 0],
});

/** Chave do clipe: caminho depois de /assets/ (ou o caminho do host do Cap. 1). */
export function chaveDoClipe(src) {
  if (typeof src !== 'string' || !src) return null;
  let caminho;
  try { caminho = new URL(src, 'https://x.invalid/').pathname; } catch { return null; }
  caminho = decodeURIComponent(caminho);
  const i = caminho.indexOf('/assets/');
  return i >= 0 ? caminho.slice(i + 8) : caminho.replace(/^\//, '');
}

/** [fração, folga] do corpo no quadro; o andar usa a mesma caixa do idle. */
export function fracaoCorpoDoClipe(src) {
  const chave = chaveDoClipe(src);
  if (!chave) return null;
  if (FRACAO_CORPO_IDLE[chave]) return FRACAO_CORPO_IDLE[chave];
  if (/\/andar[^/]*\.webm$/.test(chave)) {
    const pasta = chave.slice(0, chave.lastIndexOf('/') + 1);
    const lado = /esquerda/.test(chave) ? 'esquerda' : 'direita';
    const par = Object.keys(FRACAO_CORPO_IDLE).find(k => k.startsWith(pasta) && k.includes(lado))
      ?? Object.keys(FRACAO_CORPO_IDLE).find(k => k.startsWith(pasta));
    if (par) return FRACAO_CORPO_IDLE[par];
  }
  // Mesmo clipe espelhado (idle-esquerda) usa a medida do idle-direita.
  const espelho = chave.replace('esquerda', 'direita');
  return FRACAO_CORPO_IDLE[espelho] ?? null;
}

function aplicarFracao(video) {
  const un = video.closest?.('.un');
  if (!un || !un.dataset.porte) return;
  if (!video.classList.contains('anim-loop') && !video.closest('.un-fig')) return;
  const f = fracaoCorpoDoClipe(video.currentSrc || video.src);
  if (f && f[0] > 0) {
    un.style.setProperty('--fracao-corpo', String(f[0]));
    un.style.setProperty('--base-corpo', String(f[1] || 0));
    // A fração foi medida no 2×2, onde o loop recortado mantém a própria
    // escala; o 4×4 a desconta (--largura-video / --escala-loop).
    const escala = video.classList.contains('com-caixa') ? Number.parseFloat(video.style.getPropertyValue('--escala-loop')) : 1;
    un.style.setProperty('--escala-clipe', String(Number.isFinite(escala) && escala > 0 ? escala : 1));
  } else {
    for (const v of ['--fracao-corpo', '--base-corpo', '--escala-clipe']) un.style.removeProperty(v);
  }
}

/** Ajusta a fração do corpo sempre que um idle carrega um quadro (troca de clipe incluída). */
export function instalarCorrecaoCorpo(raiz) {
  if (!raiz || raiz.__correcaoCorpo) return;
  raiz.__correcaoCorpo = true;
  const ouvir = (ev) => { if (ev.target?.tagName === 'VIDEO') aplicarFracao(ev.target); };
  raiz.addEventListener('loadeddata', ouvir, true);
}
