// Mutação dos Oníricos (decidida em 02/12/2026): Corrupção, Bênção e Shiny.
// Regras puras (sem DOM). O Onírico salvo guarda `mutacao` ('corrupcao' | 'bencao') e `shiny` (true).
// Corrupção: +20% ATQ e +20% velocidade de ataque. Bênção: +20% HP e +20% em curas e escudos.
// Shiny só existe sobre uma mutação e soma mais +10% nos mesmos atributos.

export const MUTACOES = ['corrupcao', 'bencao'];

export const MUTACAO_CFG = {
  efeitos: {
    corrupcao: { atk: 0.20, vel: 0.20 },
    bencao: { hp: 0.20, cura: 0.20 },
  },
  shinyExtra: 0.10,
  chanceShiny: 0.01,
  // Chance de cada mutação por origem. O resto nasce natural.
  chances: {
    fusaoRepetida: { corrupcao: 0.10, bencao: 0.10 },
    reproducao: { corrupcao: 0.05, bencao: 0.05 },
    ovo: { corrupcao: 0.03, bencao: 0.03 },
  },
};

export const NOME_MUTACAO = { corrupcao: 'Corrupção', bencao: 'Bênção' };
export const DESCRICAO_MUTACAO = {
  corrupcao: '+20% ATQ e +20% velocidade de ataque',
  bencao: '+20% HP e +20% em curas e escudos',
};

export const mutacaoDe = (m) => (MUTACOES.includes(m?.mutacao) ? m.mutacao : null);
export const ehShiny = (m) => Boolean(mutacaoDe(m) && m?.shiny === true);

// Rola a mutação de uma origem. rng() é chamado no máximo duas vezes.
export function rolarMutacao(origem, rng = Math.random, cfg = MUTACAO_CFG) {
  const c = cfg.chances?.[origem];
  if (!c) return { mutacao: null, shiny: false };
  const r = rng();
  let acc = 0, mutacao = null;
  for (const id of MUTACOES) {
    acc += Number(c[id]) || 0;
    if (r < acc) { mutacao = id; break; }
  }
  if (!mutacao) return { mutacao: null, shiny: false };
  return { mutacao, shiny: rng() < (Number(cfg.chanceShiny) || 0) };
}

// Grava a rolagem no Onírico (ou ovo). Não remove uma mutação que ele já tenha.
export function aplicarMutacao(alvo, rolagem) {
  if (!alvo || !rolagem?.mutacao || mutacaoDe(alvo)) return alvo;
  alvo.mutacao = rolagem.mutacao;
  if (rolagem.shiny) alvo.shiny = true;
  return alvo;
}

// Efeito em fração (0.2 = +20%). hp/atk somam no bônus de atributos; vel e cura vão para o combate.
export function efeitosMutacao(m, cfg = MUTACAO_CFG) {
  const id = mutacaoDe(m);
  const out = { hp: 0, atk: 0, vel: 0, cura: 0 };
  if (!id) return out;
  const extra = ehShiny(m) ? (Number(cfg.shinyExtra) || 0) : 0;
  for (const [k, v] of Object.entries(cfg.efeitos[id] || {})) out[k] = Math.round((v + extra) * 10000) / 10000;
  return out;
}

export function rotuloMutacao(m) {
  const id = mutacaoDe(m);
  if (!id) return '';
  return `${NOME_MUTACAO[id]}${ehShiny(m) ? ' ✦ Shiny' : ''}`;
}
