// Banner Semanal da Nebulimperatriz — dados puros (decisões do João, 2026-12-05).
// Preço 200💎/ticket (NÃO 250); destaque 1% (F5, tier 6); garantido em 200x
// (40.000💎); o contador do garantido (pity) é único e persistente — nunca zera
// por rotação semanal, só zera quando o destaque sai.
// Só uma forma: a F5, tier 6 (decisão 2026-12-05 01:52). Não existem F1–F4.
//
// Arte/cinemática/idle: os ficheiros ainda NÃO estão no repo — este clone é
// esparso e não tem confusion/web/assets/. Os caminhos abaixo são os destinos
// no repo; enquanto os ficheiros não forem colocados (clone completo ou web do
// GitHub), o jogo usa a silhueta genérica no lugar da arte.

export const NEBULIMPERATRIZ = 'Nebulimperatriz';
export const NEBULIMPERATRIZ_TIER = 6;
export const NEBULIMPERATRIZ_CLASSE = 'suporte';
export const BANNER_SEMANAL_NEBULIMPERATRIZ_PRECO_TICKET = 200;
export const BANNER_SEMANAL_NEBULIMPERATRIZ_GARANTIA = 200;

export const NEBULIMPERATRIZ_PASTA = 'assets/confusion/interface/eventos/semanais/nebulimperatriz';
export const NEBULIMPERATRIZ_ARTE = {
  // F5 fundo cinza #787878, 2400×1600 (fonte: ~/workspace/imagine_media/nebulimperatriz/nebulimperatriz-f5-fundo-cinza.jpg).
  fundoCinza: `${NEBULIMPERATRIZ_PASTA}/oniricos/nebulimperatriz-f5-banner.png`,
  // Versão transparente RGBA 2400×1600 (a converter a partir da fundo cinza).
  transparente: `${NEBULIMPERATRIZ_PASTA}/oniricos/nebulimperatriz-f5-banner-transparente.webp`,
  // Cenário e personagem são camadas separadas no painel do Semanal.
  cenario: `${NEBULIMPERATRIZ_PASTA}/cenario.webp`,
  // Miniatura da abertura oficial.
  capa: `${NEBULIMPERATRIZ_PASTA}/banner.webp`,
};
// Abertura horizontal aprovada pelo João: Nebulimperatriz no galho.
export const NEBULIMPERATRIZ_CINEMATICA = `${NEBULIMPERATRIZ_PASTA}/abertura/nebulimperatriz-abertura-banner.mp4`;
// Idle 4 s em loop, fundo cinza #787878 (fonte: ~/workspace/imagine_media/nebulimperatriz/nebulimperatriz-idle.mp4).
export const NEBULIMPERATRIZ_IDLE = `${NEBULIMPERATRIZ_PASTA}/idle/nebulimperatriz-idle.mp4`;
// Idle que JÁ EXISTE no jogo (arena, webm 576×324, fundo #787878) — é o que a
// vitrine do banner mostra, animado. Os MP4 NEBULIMPERATRIZ_IDLE /
// NEBULIMPERATRIZ_IDLE_TEMATICO acima NÃO existem no repo (só a constante).
export const NEBULIMPERATRIZ_IDLE_ARENA = 'assets/confusion/interface/vfx/nebulimperatriz/visuais/original/idle-arena.webm';
// Vídeo das 4 habilidades, feito pelo Cláudio (9:16, 1080×1920, 30,6 s).
// A VERSÃO FINAL vem do João (ele melhora no Gemini) e o binário entra por
// upload, fora do git — o popup "Assistir habilidades" tem fallback até lá.
// NÃO usar o concat nebulimperatriz-4-habilidades.mp4 (55 s, 16:9) como vídeo
// do banner; ele é só fallback local.
export const NEBULIMPERATRIZ_HABILIDADES_VIDEO = `${NEBULIMPERATRIZ_PASTA}/abertura/nebulimperatriz-4-habilidades.mp4`;

// Set exclusivo: só a Nebulimperatriz pode usar (decisão 2026-12-05 01:49).
export const SET_ZENITH_FAIRY_QUEEN = Object.freeze({
  id: 'zenith-fairy-queen',
  nome: 'Zenith of the Fairy Queen',
  exclusivoPara: [NEBULIMPERATRIZ],
  pecas2: {
    ataque_pct: 0.5, bonusCuraEscudo: 0.5,
    desc: '+50% dano, cura e escudo para a rainha das fadas',
  },
  pecas3: {
    supremaProntaInicio: true,
    desc: 'Começa a batalha já com a Suprema sem recarga',
  },
  pecas4: {
    // PROVISÓRIO — efeito de combate (cura ao atacar + escudo de sobrecura +
    // imunidade da equipe +100% HP máximo dela) ainda sem implementação no motor;
    // está registado aqui como dado para a integração futura.
    curaAoAtacar: { chance: 0.2, multAtaque: 1.5 },
    desc: 'Cada ataque tem 20% de chance de curar toda a equipe em 150% do ataque dela; sobrecura gera escudo acumulável. Enquanto ela estiver com escudo, toda a equipe fica imune a efeitos negativos e ela ganha +100% de HP máximo enquanto durar o escudo.',
  },
});

// Arma exclusiva dela: +1 fragmento por prémio; 10 fragmentos = 1 arma (igual à Torre).
// PROVISÓRIO — nome e efeito da arma ainda por definir pelo João.
export const ARMA_EXCLUSIVA_NEBULIMPERATRIZ = Object.freeze({
  linhagem: 'nebulimperatriz',
  fragmentosPorPremio: 1,
  fragmentosParaArma: 10,
});

// Tabela de prémios por invocação (%, soma exata 100 — ver teste).
// Quantidades: fragmentos míticos = 1 por prémio (PROVISÓRIO); peça do set =
// 1 relíquia do set exclusivo, raridade mítica (decisão do João 2026-12-07).
export const TABELA_BANNER_SEMANAL_NEBULIMPERATRIZ = Object.freeze([
  { id: 'destaque', pct: 1, titulo: 'Nebulimperatriz F5 · T6' },
  { id: 'reliquia_epica', pct: 6.14, titulo: 'Relíquia épica' },
  { id: 'set_exclusivo', pct: 2, titulo: 'Peça do set Zenith of the Fairy Queen' },
  { id: 'arma_exclusiva', pct: 0.37, titulo: 'Fragmento da arma exclusiva' },
  { id: 'tickets_permanentes_10', pct: 3.68, titulo: '10x tickets permanentes' },
  { id: 'tickets_permanentes_5', pct: 6.14, titulo: '5x tickets permanentes' },
  { id: 'tickets_permanentes_3', pct: 12.28, titulo: '3x tickets permanentes' },
  { id: 'diamantes_250', pct: 12.28, titulo: '250 diamantes' },
  { id: 'diamantes_500', pct: 6.14, titulo: '500 diamantes' },
  { id: 'diamantes_2000', pct: 1.23, titulo: '2000 diamantes' },
  { id: 'ovo_aleatorio', pct: 6.14, titulo: 'Ovo aleatório' },
  { id: 'ovo_shiny', pct: 0.37, titulo: 'Ovo brilhante' },
  { id: 'tickets_semanais_5', pct: 2.46, titulo: '5x tickets semanais' },
  { id: 'tickets_semanais_10', pct: 1.23, titulo: '10x tickets semanais' },
  { id: 'ouro_100k', pct: 12.27, titulo: '100.000 ouro' },
  { id: 'pocoes_grandes_10', pct: 9.82, titulo: '10x poções grandes de XP' },
  { id: 'reliquia_comum_incomum', pct: 6.14, titulo: 'Relíquia comum ou incomum' },
  { id: 'fragmentos_miticos_t1', pct: 2.95, titulo: 'Fragmento mítico T1' },
  { id: 'fragmentos_miticos_t2', pct: 2.46, titulo: 'Fragmento mítico T2' },
  { id: 'fragmentos_miticos_t3', pct: 1.96, titulo: 'Fragmento mítico T3' },
  { id: 'fragmentos_miticos_t4', pct: 1.47, titulo: 'Fragmento mítico T4' },
  { id: 'fragmentos_miticos_t5', pct: 0.98, titulo: 'Fragmento mítico T5' },
  { id: 'fragmentos_miticos_t6', pct: 0.49, titulo: 'Fragmento mítico T6' },
]);

// Ovos: 0,1% de vir ela (F5) no ovo aleatório; 1% de vir ela (F5) no ovo brilhante.
// O resto do ovo brilhante são outras espécies brilhantes do pool permanente.
export const OVO_BANNER_SEMANAL = Object.freeze({
  chanceElaNoOvoAleatorio: 0.001,
  chanceElaNoOvoShiny: 0.01,
});
