// Fusão: na Lab, 4 Oníricos do mesmo tier com um elemento em comum (decisão de
// 18/12/2026; Onírico com 2 elementos conta para os dois). O modo por raça
// continua disponível nas regras puras, mas nenhuma tela o usa.
import { poolBanner, formacaoDe } from './regiao1-exp-regras.js';
import { ELEMENTO_DA_ESPECIE, ESPECIES } from '../species.js';
import { tierDe, estrelasDe } from './regiao1-progressao.js';
import { MUTACAO_CFG, rolarMutacao, aplicarMutacao, mutacaoDe, sortearShiny, ehShiny } from './regiao1-mutacao-regras.js';
import { racaDaEspecie } from './regiao1-racas.js';
import { CATALOGO_DINOSSAUROS } from './regiao1-dinossauros-dados.js';
import { avancarDiariaPasse } from './regiao1-torre-estrelas-regras.js';

// Lab pública: tier + elemento em comum. Outras rotas mantêm a regra publicada nelas.
export function fusaoPorTierNaLab(local = globalThis.location) {
  return local?.origin === 'https://dioh-cpu.github.io' &&
    local?.pathname === '/psyworld/confusion/web/teste-quarteirao/regiao1.html' ? { mesmoTier: true } : {};
}

export const FUSAO_CFG = {
  copias: 4,
  chanceT5: 0.02,
  ouroPorTier: { 1: 5000, 2: 20000, 3: 50000, 4: 100000, 5: 200000 },
};

// Exclusivos de Halloween e do Passe não entram na fusão.
export function ehExclusivoEvento(m) {
  return Boolean(m?.evento || m?.tierHW || m?.tema || m?.cadencia === 'sazonal'
    || Object.prototype.hasOwnProperty.call(m || {}, 'temporada')
    || String(m?.origem || '').includes('halloween') || String(m?.origem || '').includes('passe'));
}

// Motivo para um Onírico não poder ser ingrediente, ou null se pode.
export function motivoBloqueioIngrediente(save, m, { porRaca = false } = {}) {
  if (!m) return 'Onírico inválido.';
  if (tierDe(m) > 5) return 'T6 não entra na fusão.';
  if (tierDe(m) === 5) return 'Cópias T5 não entram na fusão: quatro T5 devolveriam um T4.';
  if (porRaca && !racaDaEspecie(m.especie)) return 'Raça ainda não catalogada.';
  if (m.inicial || String(m.origem || '').startsWith('inicial')) return 'O Onírico inicial não entra na fusão.';
  if (ehExclusivoEvento(m)) return 'Oníricos de Halloween e do Passe não entram na fusão.';
  if (estrelasDe(m) > 1) return 'Cópias com estrelas acima de 1★ não entram na fusão.';
  if (Number(m.formaFase) > 1) return 'Cópias evoluídas (F2/F3) não entram na fusão: a evolução se perderia.';
  if (ehShiny(m)) return 'Cópias Brilhantes (Shiny) não entram na fusão.';
  const formacao = save?.idle ? formacaoDe(save.idle) : [];
  if (m.uid && formacao.includes(m.uid)) return 'Tire o Onírico da formação ativa antes de fundir.';
  return null;
}

export const elementoPrimario = (especie) => ELEMENTO_DA_ESPECIE[especie] || 'neutro';
export const elementosFusao = (especie) => [...new Set([elementoPrimario(especie), ESPECIES[especie]?.elementoSecundario].filter(Boolean))];

export function elementosEmComum(ingredientes) {
  if (!ingredientes.length) return [];
  const listas = ingredientes.map((m) => elementosFusao(m.especie));
  return listas[0].filter((el) => listas.every((tipos) => tipos.includes(el)))
    .sort((a, b) => listas.filter((tipos) => tipos[0] === b).length - listas.filter((tipos) => tipos[0] === a).length
      || a.localeCompare(b, 'pt-BR'));
}

export function categoriasFusao(especie, { porRaca = false } = {}) {
  return porRaca ? [racaDaEspecie(especie)].filter(Boolean) : elementosFusao(especie);
}

export function categoriasEmComum(ingredientes, { porRaca = false, mesmoTier = false } = {}) {
  if (!porRaca) {
    if (mesmoTier && ingredientes.some((m) => tierDe(m) !== tierDe(ingredientes[0]))) return [];
    return elementosEmComum(ingredientes);
  }
  const raca = racaDaEspecie(ingredientes[0]?.especie);
  const tier = tierDe(ingredientes[0]);
  return tier <= 5 && raca && ingredientes.every((m) => racaDaEspecie(m.especie) === raca && tierDe(m) === tier) ? [raca] : [];
}

export function candidatosFusao(categoria, tier, ingredientes, { porRaca = false } = {}) {
  const pool = poolBanner().filter((p) => porRaca
    ? racaDaEspecie(p.especie) === categoria
    : [p.elemento, p.elementoSecundario, ...elementosFusao(p.especie)].includes(categoria));
  // Por raça, o Permanente não cobre todas as raças: sem o catálogo da raça o pool
  // fica vazio e o fallback devolve só os próprios ingredientes (N366).
  const poolRaca = porRaca && categoria === 'dinossauro'
    ? [...pool, ...CATALOGO_DINOSSAUROS.map((d) => ({ especie: d.nome, tier: d.tierBase, elemento: d.elemento }))]
    : pool;
  const doTier = poolRaca.filter((p) => p.tier === tier);
  // Se o Permanente não tem aquele tier no elemento, o resultado ainda nasce no
  // tier sorteado, com espécie do elemento. Ingredientes são a última alternativa.
  const nomes = [...new Set(doTier.length ? doTier.map((p) => p.especie)
    : pool.length ? pool.map((p) => p.especie) : ingredientes.filter((m) => !porRaca || racaDaEspecie(m.especie) === categoria).map((m) => m.especie))];
  const novas = nomes.filter((n) => !ingredientes.some((m) => m.especie === n));
  return (novas.length ? novas : nomes).sort((a, b) => a.localeCompare(b, 'pt-BR'));
}

export const custoFusao = (tier) => FUSAO_CFG.ouroPorTier[Math.max(1, Math.min(5, Math.floor(Number(tier) || 1)))];

export function planoFusao(ingredientes, opcoes = {}) {
  const categoria = categoriasEmComum(ingredientes, opcoes)[0];
  if (!categoria) return null;
  const tierMaior = Math.max(...ingredientes.map((m) => tierDe(m)));
  const tierBase = Math.min(4, tierMaior);
  const chanceT5 = !(opcoes.porRaca || opcoes.mesmoTier) || tierMaior === 4 ? FUSAO_CFG.chanceT5 : 0;
  return { ...(opcoes.porRaca ? { raca: categoria } : { elemento: categoria }), tierBase, chanceT5, custo: custoFusao(tierMaior),
    candidatosBase: candidatosFusao(categoria, tierBase, ingredientes, opcoes),
    candidatosT5: chanceT5 ? candidatosFusao(categoria, 5, ingredientes, opcoes) : [] };
}

export function temIngredientesFusao(save, opcoes = {}) {
  const porElemento = new Map();
  for (const m of save?.idle?.equipe || []) {
    if (!m?.uid || motivoBloqueioIngrediente(save, m, opcoes)) continue;
    for (const el of categoriasFusao(m.especie, opcoes)) {
      const grupo = opcoes.porRaca || opcoes.mesmoTier ? `${el}:${tierDe(m)}` : el;
      if (!porElemento.has(grupo)) porElemento.set(grupo, new Set());
      const ids = porElemento.get(grupo);
      ids.add(m.uid);
      if (ids.size >= FUSAO_CFG.copias) return true;
    }
  }
  return false;
}

export function fundir(save, uids, rng = Math.random, agoraMs = Date.now(), opcoes = {}) {
  const idle = save?.idle;
  const equipe = idle?.equipe || [];
  const lista = [...new Set(Array.isArray(uids) ? uids : [])];
  if (lista.length !== FUSAO_CFG.copias || uids.length !== FUSAO_CFG.copias || lista.some((uid) => !uid)) return { ok: false, motivo: `Escolha exatamente ${FUSAO_CFG.copias} cópias.` };
  const ingredientes = lista.map((u) => equipe.find((m) => m.uid === u));
  if (ingredientes.some((m) => !m)) return { ok: false, motivo: 'Uma das cópias não está mais na coleção.' };
  for (const m of ingredientes) { const motivo = motivoBloqueioIngrediente(save, m, opcoes); if (motivo) return { ok: false, motivo }; }
  const plano = planoFusao(ingredientes, opcoes);
  if (!plano) return { ok: false, motivo: opcoes.porRaca ? 'Os 4 Oníricos precisam ser da mesma raça e do mesmo tier.' : opcoes.mesmoTier ? 'Os 4 Oníricos precisam ser do mesmo tier e ter um elemento em comum.' : 'Os 4 Oníricos precisam ter um elemento em comum.' };
  const { custo } = plano;
  if ((save.recompensas?.gold || 0) < custo) return { ok: false, motivo: `Falta ouro (${custo.toLocaleString('pt-BR')}).` };

  const t5 = plano.chanceT5 > 0 && rng() < plano.chanceT5;
  const tier = t5 ? 5 : plano.tierBase;
  const candidatos = t5 ? plano.candidatosT5 : plano.candidatosBase;
  if (!candidatos.length) return { ok: false, motivo: 'Nenhum resultado catalogado para esta fusão.' };
  const sorteada = candidatos[Math.min(candidatos.length - 1, Math.floor(rng() * candidatos.length))];
  const repetiu = ingredientes.some((m) => m.especie === sorteada);
  const shiny = sortearShiny('fusaoRepetida', rng);

  save.recompensas.gold -= custo;
  // Relíquias equipadas voltam para a bolsa (a bolsa guarda a peça; só o vínculo some).
  const rel = idle.reliquias;
  for (const u of lista) if (rel?.equipadas?.[u]) delete rel.equipadas[u];
  const armas = idle.armasUnicas;
  for (const u of lista) if (armas?.equipadas?.[u]) delete armas.equipadas[u];
  // (N496) equipeCombate guarda índices: remapear pelos uids, senão os
  // índices passam a apontar para outras unidades (ou para fora da equipe).
  const combateUids = Array.isArray(idle.equipeCombate) ? idle.equipeCombate.map((i) => equipe[i]?.uid) : null;
  idle.equipe = equipe.filter((m) => !lista.includes(m.uid));
  if (combateUids) idle.equipeCombate = combateUids.map((u) => idle.equipe.findIndex((m) => m.uid === u)).filter((i) => i >= 0);
  if (Array.isArray(idle.formacao)) idle.formacao = idle.formacao.map((u) => (lista.includes(u) ? null : u));

  idle.fusoes = (Number(idle.fusoes) || 0) + 1;
  const novo = {
    especie: sorteada, nivel: 1, xp: 0, tier, raridade: tier, estrelas: 1, forma: 'natural',
    origem: 'fusao', obtido: true, uid: `f${idle.fusoes}_${agoraMs % 100000}`,
  };
  const mutacao = repetiu ? rolarMutacao('fusaoRepetida', rng, { chances: MUTACAO_CFG.chances }).mutacao : null;
  aplicarMutacao(novo, { mutacao, shiny });
  idle.equipe.push(novo);

  avancarDiariaPasse(idle, 'fusao', 1);
  return { ok: true, custo, ...(opcoes.porRaca ? { raca: plano.raca } : { elemento: plano.elemento }), consumidos: lista, onirico: novo, repetiu, mutacao: mutacaoDe(novo), shiny: novo.shiny === true, candidatos };
}
