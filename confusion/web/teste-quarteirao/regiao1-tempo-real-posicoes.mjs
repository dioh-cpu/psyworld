// Confusion Waves — tempo real (fatia 1): posições fixas, alcances e constantes.
// Regras 100% puras (sem DOM, sem Three.js, sem relógio). Fonte: docs/design-tempo-real.md (lab 500aa57).
//
// Decisões aplicadas (uma linha cada):
// - Líder anda com ou sem montaria (a montaria só acelera); anda durante a luta e não é alvo até os 4 Oníricos caírem.
// - Os 4 Oníricos aliados se movem ao mesmo tempo.
// - Gatilho dos aliados: o aliado corre quando o inimigo entra em 50% do alcance dele.
// - Perseguição do inimigo: até 1,5x o alcance de visão, sem voltar antes desse limite.
// - Visão do inimigo: tela inteira em 16:9 (1280x720) como unidade de referência.
// - HUD nas bordas com margem de 16 px.

export const TELA = {
  largura: 1280,
  altura: 720,
  aspecto: 16 / 9,
  margemHud: 16,
};

// Alcances em unidades da tela de referência (32 px = 1 unidade).
export const PX_POR_UNIDADE = 40;
export const u = (px) => px / PX_POR_UNIDADE;

export const ALCANCE = {
  visaoInimigo: u(TELA.largura),        // tela inteira em 16:9
  perseguicaoFator: 1.5,                // até 1,5x o alcance de visão
  gatilhoAliado: 0.5,                   // 50% do alcance de perseguição
  alcanceAtaqueAliado: u(160),
  alcanceAtaqueInimigo: u(150),
  alcanceApoioDomador: u(200),
  basicoMelee: u(40),                   // 1 sqm
  basicoRanged: u(200),                 // 5 sqm
  habilidadeArea: u(400),               // 10 sqm (melee e ranged)
};

export const perseguicaoMaxima = () => ALCANCE.visaoInimigo * ALCANCE.perseguicaoFator;

export function alcanceAtaqueDe(combatente, { area = false } = {}) {
  if (area) return ALCANCE.habilidadeArea;
  const tipo = String(combatente?.alcanceTipo || '').toLowerCase();
  if (tipo === 'melee') return ALCANCE.basicoMelee;
  if (tipo === 'ranged') return ALCANCE.basicoRanged;
  return ALCANCE.alcanceAtaqueAliado;
}

// 4 slots aliados relativos ao líder (formação em losango, como no mapa).
export const SLOTS_ALIADOS = [
  { vaga: 0, nome: 'frente', dx: 0, dz: -1.6 },
  { vaga: 1, nome: 'esquerda', dx: -1.8, dz: 0.4 },
  { vaga: 2, nome: 'direita', dx: 1.8, dz: 0.4 },
  { vaga: 3, nome: 'retaguarda', dx: 0, dz: 1.8 },
];

// 6 slots inimigos: 4 no campo ativo + 2 reservas (formação 4x4 do design).
export const SLOTS_INIMIGOS = [
  { vaga: 0, nome: 'atirador-1', dx: -2.4, dz: -1.0, reserva: false },
  { vaga: 1, nome: 'atirador-2', dx: 2.4, dz: -1.0, reserva: false },
  { vaga: 2, nome: 'tenaz-1', dx: -1.2, dz: 0.6, reserva: false },
  { vaga: 3, nome: 'tenaz-2', dx: 1.2, dz: 0.6, reserva: false },
  { vaga: 4, nome: 'reserva-1', dx: -3.6, dz: 0.6, reserva: true },
  { vaga: 5, nome: 'reserva-2', dx: 3.6, dz: 0.6, reserva: true },
];

export const SLOTS_ATIVOS_INIMIGO = SLOTS_INIMIGOS.filter((s) => !s.reserva).length;
export const TOTAL_SLOTS_INIMIGO = SLOTS_INIMIGOS.length;
export const LIMITE_ALIADOS_TEMPO_REAL = SLOTS_ALIADOS.length;

export function posicaoDoSlot(slot, lider = { x: 0, z: 0 }) {
  const dx = Number(slot?.dx) || 0;
  const dz = Number(slot?.dz) || 0;
  const lx = Number(lider?.x) || 0;
  const lz = Number(lider?.z) || 0;
  return { x: lx + dx, z: lz + dz };
}

export function posicoesDosAliados(lider = { x: 0, z: 0 }, vagas = null) {
  const usar = Array.isArray(vagas) && vagas.length ? vagas : SLOTS_ALIADOS.map((s) => s.vaga);
  return usar
    .map((v) => SLOTS_ALIADOS.find((s) => s.vaga === v))
    .filter(Boolean)
    .map((s) => ({ vaga: s.vaga, nome: s.nome, ...posicaoDoSlot(s, lider) }));
}

export function posicoesDosInimigos(centro = { x: 0, z: 0 }, { incluirReservas = false } = {}) {
  return SLOTS_INIMIGOS
    .filter((s) => incluirReservas || !s.reserva)
    .map((s) => ({ vaga: s.vaga, nome: s.nome, reserva: s.reserva, ...posicaoDoSlot(s, centro) }));
}

export const distancia = (a, b) => Math.hypot((Number(b?.x) || 0) - (Number(a?.x) || 0), (Number(b?.z) || 0) - (Number(a?.z) || 0));

// Campo de visão do inimigo: tela inteira em 16:9 (retângulo, não círculo).
export function dentroDaVisao(ponto, origem = { x: 0, z: 0 }) {
  const meiaLargura = u(TELA.largura) / 2;
  const meiaAltura = u(TELA.altura) / 2;
  const dx = Math.abs((Number(ponto?.x) || 0) - (Number(origem?.x) || 0));
  const dz = Math.abs((Number(ponto?.z) || 0) - (Number(origem?.z) || 0));
  return dx <= meiaLargura && dz <= meiaAltura;
}

export const gatilhoDoAliado = () => perseguicaoMaxima() * ALCANCE.gatilhoAliado;
export const dentroDoAlcanceAliado = (inimigo, aliado) => distancia(inimigo, aliado) <= ALCANCE.alcanceAtaqueAliado;
export const dentroDoGatilhoAliado = (inimigo, aliado) => distancia(inimigo, aliado) <= gatilhoDoAliado(aliado);
export const dentroDoApoioDomador = (aliado, lider) => distancia(aliado, lider) <= ALCANCE.alcanceApoioDomador;

export function dentroDaPerseguicao(ponto, origem = { x: 0, z: 0 }) {
  return distancia(ponto, origem) <= perseguicaoMaxima();
}

// Escala da tela de referência: a tela real é tratada como unidade.
export function escalaTela(larguraReal, alturaReal) {
  const l = Math.max(1, Number(larguraReal) || TELA.largura);
  const a = Math.max(1, Number(alturaReal) || TELA.altura);
  return { escala: l / TELA.largura, largura: l, altura: a, paisagem: l >= a };
}
