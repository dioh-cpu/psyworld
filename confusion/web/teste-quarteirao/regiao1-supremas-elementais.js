// Supremas por elemento: as artes do usuário (Flow, zips partes 1 a 8, 02/12/2026) dão o visual da suprema da Campanha Mini
// de todo Onírico de T1 a T4. A mecânica continua a da classe (regiao1-mini-suprema.js); o clipe e o ícone vêm do elemento,
// então a cor da suprema é a cor do elemento. Cada vídeo tem uma imagem gêmea (mesmo motivo) que vira o ícone do HUD.
// Arquivos: assets/confusion/interface/vfx/flow-lote-10/<arte>.mp4 e <arte>.webp (tools/processar_supremas_elementais.py).
// T5 fica de fora (reservado às supremas próprias), e o Abyssar nunca recebe arte daqui: a Hora do Terror é exclusiva dele.

const PASTA = 'assets/confusion/interface/vfx/flow-lote-10/';
export const TIER_MAX_SUPREMA_ELEMENTAL = 4;
export const ESPECIES_FORA_DA_SUPREMA_ELEMENTAL = new Set(['Abyssar']);

// impactoMs (pico de brilho do clipe) por arte; a caixa do efeito fica em regiao1-vfx-caixas.js.
const IMPACTO = {
  'fogo-plasma': 1600, 'aura-ambar': 1500,
  'agua-vortice': 1000, 'agua-portal': 1000, 'agua-cupula': 1500, 'agua-calice': 1000,
  'gelo-lotus': 1000, 'gelo-flor': 1200,
  'planta-lanca': 1700, 'planta-lotus-ramas': 1000, 'planta-lotus-esmeralda': 1800, 'planta-coracao-jade': 1700,
  'inseto-enxame': 800, 'veneno-vortice': 1000, 'veneno-frasco': 1000,
  'terra-tectonica': 1000, 'pedra-geodo': 1800, 'pedra-diamante': 1000,
  'voador-ciclone': 1000, 'voador-bussola': 1000, 'voador-clave': 1000,
  'eletrico-nucleo': 800, 'aco-laminas': 1000, 'trevas-materia-escura': 1300,
  'luz-esfera': 1400, 'luz-glifo': 1600, 'luz-asas': 1000, 'luz-caduceu': 1800,
  'neutro-espiral': 1500, 'neutro-ampulheta': 1000, 'neutro-luas': 1500,
  'fantasma-chama': 1000, 'psiquico-olho': 1500, 'psiquico-metatron': 1800, 'psiquico-gota': 1800,
  'dragao-vortice': 1000, 'dragao-escamas': 1300, 'fada-brilho': 1000, 'fada-lotus': 1000, 'fada-arvore': 900,
};
export const ARTES_SUPREMA = Object.keys(IMPACTO);

// Elemento → arte por papel da suprema. dano = Golpe Decisivo (guerreiro) e Corte Preciso (assassino); mago = Surto Arcano
// (área); tanque = Bastião Onírico (escudo); suporte = Pulso Restaurador (cura). Papel ausente cai em dano.
export const SUPREMAS_POR_ELEMENTO = {
  fogo: { dano: 'fogo-plasma', tanque: 'aura-ambar', suporte: 'aura-ambar' },
  agua: { dano: 'agua-vortice', mago: 'agua-portal', tanque: 'agua-cupula', suporte: 'agua-calice' },
  gelo: { dano: 'gelo-lotus', tanque: 'gelo-flor', suporte: 'gelo-flor' },
  planta: { dano: 'planta-lanca', mago: 'planta-lotus-ramas', tanque: 'planta-lotus-esmeralda', suporte: 'planta-coracao-jade' },
  inseto: { dano: 'inseto-enxame' },
  veneno: { dano: 'veneno-vortice', tanque: 'veneno-frasco', suporte: 'veneno-frasco' },
  terra: { dano: 'terra-tectonica' },
  pedra: { dano: 'pedra-geodo', tanque: 'pedra-diamante', suporte: 'pedra-diamante' },
  voador: { dano: 'voador-ciclone', tanque: 'voador-bussola', suporte: 'voador-clave' },
  eletrico: { dano: 'eletrico-nucleo' },
  aco: { dano: 'aco-laminas' },
  trevas: { dano: 'trevas-materia-escura', mago: 'dragao-vortice', tanque: 'fantasma-chama', suporte: 'fantasma-chama' },
  luz: { dano: 'luz-esfera', mago: 'luz-caduceu', tanque: 'luz-glifo', suporte: 'luz-asas' },
  neutro: { dano: 'neutro-espiral', tanque: 'neutro-ampulheta', suporte: 'neutro-luas' },
  fantasma: { dano: 'fantasma-chama' },
  lutador: { dano: 'aura-ambar' },
  psiquico: { dano: 'psiquico-olho', tanque: 'psiquico-metatron', suporte: 'psiquico-gota' },
  dragao: { dano: 'dragao-vortice', tanque: 'dragao-escamas', suporte: 'dragao-escamas' },
  fada: { dano: 'fada-brilho', tanque: 'fada-arvore', suporte: 'fada-lotus' },
};

const PAPEL_DA_CLASSE = { guerreiro: 'dano', assassino: 'dano', mago: 'mago', tanque: 'tanque', suporte: 'suporte' };

/** Configuração de clipe (mesmo formato de FX_HABILIDADES) e ícone da arte. */
export function configArteSuprema(arte, { tipo = 'dano' } = {}) {
  if (!IMPACTO[arte]) return null;
  // golpe: centralizado no alvo; escudo e cura: base nos pés, cobrindo o time (área usa a caixa medida do clipe)
  const ancora = tipo === 'dano' ? { centro: 0.5, escala: 3.2 } : { chao: 0.9, escala: 3.8 };
  return { arte, clip: `${PASTA}${arte}.mp4`, icone: `${PASTA}${arte}.webp`, impactoMs: IMPACTO[arte], duracaoMs: 3000, ult: true, ...ancora };
}

/** Arte da suprema para o Onírico (null quando a regra não se aplica: T5, espécie exclusiva ou elemento sem arte). */
export function arteSupremaElemental({ especie, elemento, classe, tier = 1, tipo } = {}) {
  if (ESPECIES_FORA_DA_SUPREMA_ELEMENTAL.has(especie)) return null;
  if ((Number(tier) || 1) > TIER_MAX_SUPREMA_ELEMENTAL) return null;
  const tabela = SUPREMAS_POR_ELEMENTO[elemento] || SUPREMAS_POR_ELEMENTO.neutro;
  const papel = PAPEL_DA_CLASSE[classe] || 'dano';
  return configArteSuprema(tabela[papel] || tabela.dano, { tipo });
}
