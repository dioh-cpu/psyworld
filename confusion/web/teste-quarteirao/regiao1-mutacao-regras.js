// Mutação e Shiny dos Oníricos (decididos em 02/12/2026).
// Regras puras (sem DOM). O Onírico salvo guarda `mutacao` ('corrupcao' | 'bencao') e `shiny` (true).
// Corrupção: +20% ATQ e +20% velocidade de ataque. Bênção: +20% HP e +20% em curas e escudos.
// Shiny (confusion/DESIGN_SHINY.md): +30% de HP/ATQ/DEF base, independente da mutação e somado a ela.

export const MUTACOES = ['corrupcao', 'bencao'];

export const MUTACAO_CFG = {
  efeitos: {
    corrupcao: { atk: 0.20, vel: 0.20 },
    bencao: { hp: 0.20, cura: 0.20 },
  },
  shiny: { hp: 0.30, atk: 0.30, def: 0.30 },
  // Chance de cada mutação por origem. O resto nasce natural.
  chances: {
    fusaoRepetida: { corrupcao: 0.10, bencao: 0.10 },
    reproducao: { corrupcao: 0.05, bencao: 0.05 },
    ovo: { corrupcao: 0.03, bencao: 0.03 },
  },
  // Chance de Shiny por origem, rolada à parte da mutação.
  chancesShiny: {
    fusaoRepetida: 0.01,
    reproducao: 0.01, // DESIGN_SHINY.md: ovo de breeding nasce shiny em 1% (igual à Fusão)
    ovo: 0.01, // N48 — DESIGN_SHINY.md: ovo de breeding nasce shiny em 1% (igual à Fusão); rolamento da eclosão (rolarMutacao('ovo'), regiao1-idle.js) — sem ele, ovos normais nunca chocavam shiny
    inimigo: 0.01, // DESIGN_SHINY.md: inimigo de batalha (Campanha Mini, chefes, Torres, Calabouços, eventos)
    inimigoIdle: 0.001, // DESIGN_SHINY.md: Idle/AFK, por abate
    banner: 0.003, // ovo shiny em qualquer banner (permanente, sazonal, Halloween), por invocação
  },
};

export const NOME_MUTACAO = { corrupcao: 'Corrupção', bencao: 'Bênção' };
export const DESCRICAO_MUTACAO = {
  corrupcao: '+20% ATQ e +20% velocidade de ataque',
  bencao: '+20% HP e +20% em curas e escudos',
};

export const mutacaoDe = (m) => (MUTACOES.includes(m?.mutacao) ? m.mutacao : null);
// Duas marcas no save: `shiny` (Fusão/Reprodução) e `brilhante` (visual, regiao1-brilhante.js). As duas contam.
export const ehShiny = (m) => m?.shiny === true || m?.brilhante === true;

// Inimigo shiny (op.brilhante/op.shiny no encontro): mesmo +30% de HP/ATQ/DEF base, somado ao bônus do encontro.
export function bonusInimigoShiny(op, cfg = MUTACAO_CFG) {
  const base = { ...(op?.bonus || {}) };
  if (!ehShiny(op)) return base;
  for (const [k, v] of Object.entries(cfg.shiny || {})) base[k] = Math.round(((Number(base[k]) || 0) + v) * 10000) / 10000;
  return base;
}

// Sorteia só o Shiny de uma origem de chancesShiny (inimigo, inimigoIdle, banner...). Chama rng() uma vez.
export function sortearShiny(origem, rng = Math.random, cfg = MUTACAO_CFG) {
  const chance = Number(cfg.chancesShiny?.[origem]) || 0;
  return chance > 0 && rng() < chance;
}

// Marca inimigos de um encontro ([especie, nivel, elemento, op]) como shiny com a chance de 'inimigo'.
// Chefe só pode sair shiny na repetição de conteúdo já vencido (chefeLiberado). Já marcados ficam como estão.
// Devolve uma lista nova; a original (definição da fase) não muda.
export function sortearInimigosShiny(lista, { rng = Math.random, chefeLiberado = false, origem = 'inimigo', cfg = MUTACAO_CFG } = {}) {
  if (!Array.isArray(lista)) return lista;
  return lista.map((spec) => {
    if (!Array.isArray(spec)) return spec;
    const op = spec[3] || {};
    // Participações temáticas sem recompensa não geram um Shiny incapturável.
    if (op.visitaMini || ehShiny(op)) return spec;
    if (op.chefe && !chefeLiberado) return spec;
    if (!sortearShiny(origem, rng, cfg)) return spec;
    const novo = spec.slice();
    novo[3] = { ...op, brilhante: true };
    return novo;
  });
}

// Rola mutação e Shiny de uma origem: rng() é chamado uma vez para cada (quando a origem tem chance).
export function rolarMutacao(origem, rng = Math.random, cfg = MUTACAO_CFG) {
  const c = cfg.chances?.[origem];
  let mutacao = null;
  if (c) {
    const r = rng();
    let acc = 0;
    for (const id of MUTACOES) {
      acc += Number(c[id]) || 0;
      if (r < acc) { mutacao = id; break; }
    }
  }
  const chanceShiny = Number(cfg.chancesShiny?.[origem]) || 0;
  const shiny = chanceShiny > 0 && rng() < chanceShiny;
  return { mutacao, shiny };
}

// Grava a rolagem no Onírico (ou ovo). Nunca remove o que ele já tem.
export function aplicarMutacao(alvo, rolagem) {
  if (!alvo || !rolagem) return alvo;
  if (rolagem.mutacao && !mutacaoDe(alvo)) alvo.mutacao = rolagem.mutacao;
  if (rolagem.shiny) alvo.shiny = true;
  return alvo;
}

// Efeito em fração (0.2 = +20%). hp/atk/def somam no bônus de atributos; vel e cura vão para o combate.
export function efeitosMutacao(m, cfg = MUTACAO_CFG) {
  const out = { hp: 0, atk: 0, def: 0, vel: 0, cura: 0 };
  const id = mutacaoDe(m);
  if (id) for (const [k, v] of Object.entries(cfg.efeitos[id] || {})) out[k] += v;
  if (ehShiny(m)) for (const [k, v] of Object.entries(cfg.shiny || {})) out[k] += v;
  for (const k of Object.keys(out)) out[k] = Math.round(out[k] * 10000) / 10000;
  return out;
}

export function rotuloMutacao(m) {
  const partes = [];
  const id = mutacaoDe(m);
  if (id) partes.push(NOME_MUTACAO[id]);
  if (ehShiny(m)) partes.push('✦ Shiny');
  return partes.join(' ');
}
