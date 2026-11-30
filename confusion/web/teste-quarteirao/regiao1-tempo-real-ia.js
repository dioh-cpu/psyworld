// IA e uso de habilidades em tempo real (regra pura, sem renderização).
// Fonte da decisão: docs/design-tempo-real.md, bloco "Decisões fechadas (30/11)".
//
// Regras decididas pelo usuário:
// - Cooldowns por POSIÇÃO de habilidade: 1 = 3 s, 2 = 5 s, 3 = 10 s.
//   Quanto maior a recarga, mais forte a habilidade.
// - Gatilho dos aliados: quando um inimigo entra em 50% do alcance do Onírico
//   aliado, o aliado corre atrás dele.
// - Gatilho dos inimigos: campo de visão da tela inteira (16:9). Persegue até
//   1,5x esse alcance e não volta ao ponto de origem antes desse limite.
// - Luta automática: o jogador não clica para atacar.
// - Líder (Domador): se move com ou sem montaria, NÃO ataca, usa só a habilidade
//   de apoio (com cooldown) e só pode ser atingido quando os 4 aliados caírem.
// - IA aliada decide quando curar um aliado em apuros.

export const COOLDOWN_POR_SLOT = [3, 5, 10]; // segundos, por posição de habilidade

export const TEMPO_REAL_CFG = {
  cooldownPorSlot: COOLDOWN_POR_SLOT,
  fracaoVisaoAliado: 0.5,
  proporcaoTela: 16 / 9,
  visaoInimigo: 1.0,
  multiplicadorPerseguicao: 1.5,
  limiarCuraAliado: 0.35,
  ataqueAutomatico: true,
  liderAtaca: false,
  liderSoApoio: true,
};

// Cooldown, em segundos, da habilidade na posição `slot` (0, 1, 2).
export function cooldownDoSlot(slot) {
  const i = Math.max(0, Math.min(COOLDOWN_POR_SLOT.length - 1, Math.floor(Number(slot) || 0)));
  return COOLDOWN_POR_SLOT[i];
}

// Força relativa da habilidade: recarga maior, habilidade mais forte.
export function forcaDoSlot(slot) {
  return cooldownDoSlot(slot) / COOLDOWN_POR_SLOT[COOLDOWN_POR_SLOT.length - 1];
}

export function distancia(a, b) {
  const dx = (a?.x || 0) - (b?.x || 0);
  const dz = (a?.z || 0) - (b?.z || 0);
  return Math.sqrt(dx * dx + dz * dz);
}

// Alcance de visão do inimigo: tela inteira em 16:9.
export function visaoDoInimigo(alturaTela = 100, proporcao = TEMPO_REAL_CFG.proporcaoTela) {
  return Math.max(0, Number(alturaTela) || 0) * proporcao * TEMPO_REAL_CFG.visaoInimigo;
}

// Limite de perseguição (leash): 1,5x o alcance de visão.
export function limitePerseguicao(alcanceVisao) {
  return Math.max(0, Number(alcanceVisao) || 0) * TEMPO_REAL_CFG.multiplicadorPerseguicao;
}

// O inimigo nota o jogador? (aggro automático, sem clique)
export function inimigoDetecta(inimigo, alvo, alturaTela = 100) {
  return distancia(inimigo, alvo) <= visaoDoInimigo(alturaTela);
}

// O inimigo ainda pode perseguir, ou já passou do leash a partir da origem?
export function inimigoPodePerseguir(inimigo, origem, alvo, alturaTela = 100) {
  if (!alvo) return false;
  const limite = limitePerseguicao(visaoDoInimigo(alturaTela));
  const dist = distancia(inimigo, origem);
  if (dist >= limite) return false;
  return distancia(inimigo, alvo) <= distancia(inimigo, origem) + limite;
}

// O aliado corre atrás do inimigo ao notá-lo em 50% do próprio alcance.
export function aliadoDetecta(aliado, inimigo, alcanceAliado = 100) {
  const limiar = Math.max(0, Number(alcanceAliado) || 0) * TEMPO_REAL_CFG.fracaoVisaoAliado;
  return distancia(aliado, inimigo) <= limiar;
}

// IA aliada de cura: alvo em apuros (vida abaixo do limiar), o mais ferido primeiro.
export function alvoDeCura(aliados = []) {
  const feridos = aliados.filter((a) => a && a.hp > 0 && (a.hpMax || 1) > 0
    && a.hp / a.hpMax < TEMPO_REAL_CFG.limiarCuraAliado);
  if (!feridos.length) return null;
  return feridos.reduce((pior, a) => (a.hp / a.hpMax < pior.hp / pior.hpMax ? a : pior));
}

// O líder só é atingível quando todos os aliados da formação caíram.
export function liderAtingivel(aliados = []) {
  return aliados.filter((a) => a && a.hp > 0).length === 0;
}
