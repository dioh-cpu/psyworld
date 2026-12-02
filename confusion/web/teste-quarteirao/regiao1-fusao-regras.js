// Fusão de 4 Oníricos iguais (decidida em 02/12/2026).
// 4 cópias da mesma espécie e do mesmo tier viram 1 Onírico do mesmo tier, sorteado no Banner Permanente
// entre as espécies que têm o elemento dos ingredientes (primário ou secundário). Nunca ganha elemento novo.
// A própria espécie continua no sorteio; quando ela repete, rola a mutação da fusão.
// Regras puras (sem DOM).
import { poolBanner, formacaoDe } from './regiao1-exp-regras.js';
import { ELEMENTO_DA_ESPECIE, ESPECIES } from '../species.js';
import { tierDe, estrelasDe } from './regiao1-progressao.js';
import { rolarMutacao, aplicarMutacao, mutacaoDe } from './regiao1-mutacao-regras.js';
import { avancarDiariaPasse } from './regiao1-torre-estrelas-regras.js';

export const FUSAO_CFG = {
  copias: 4,
  ouroPorTier: { 1: 5000, 2: 20000, 3: 50000, 4: 100000, 5: 200000 },
};

// Exclusivos de Halloween e do Passe não entram na fusão.
export function ehExclusivoEvento(m) {
  return Boolean(m?.evento || m?.tierHW || m?.tema || m?.cadencia === 'sazonal'
    || Object.prototype.hasOwnProperty.call(m || {}, 'temporada')
    || String(m?.origem || '').includes('halloween') || String(m?.origem || '').includes('passe'));
}

// Motivo para um Onírico não poder ser ingrediente, ou null se pode.
export function motivoBloqueioIngrediente(save, m) {
  if (!m) return 'Onírico inválido.';
  if (m.inicial || String(m.origem || '').startsWith('inicial')) return 'O Onírico inicial não entra na fusão.';
  if (ehExclusivoEvento(m)) return 'Oníricos de Halloween e do Passe não entram na fusão.';
  if (estrelasDe(m) > 1) return 'Cópias com estrelas acima de 1★ não entram na fusão.';
  const formacao = save?.idle ? formacaoDe(save.idle) : [];
  if (m.uid && formacao.includes(m.uid)) return 'Tire o Onírico da formação ativa antes de fundir.';
  return null;
}

export const elementoPrimario = (especie) => ELEMENTO_DA_ESPECIE[especie] || 'neutro';
const elementosDaEspecie = (p) => [p.elemento, p.elementoSecundario || ESPECIES[p.especie]?.elementoSecundario].filter(Boolean);

// Espécies que podem sair da fusão. A própria espécie sempre está na lista.
export function candidatosFusao(especie, tier) {
  const el = elementoPrimario(especie);
  const pool = poolBanner().filter((p) => elementosDaEspecie(p).includes(el));
  let lista = pool.filter((p) => p.tier === tier);
  if (!lista.length) lista = pool; // T2 não existe no Permanente: usa o elemento inteiro, mantendo o tier
  const nomes = [...new Set(lista.map((p) => p.especie))];
  if (!nomes.includes(especie)) nomes.push(especie);
  return nomes.sort((a, b) => a.localeCompare(b, 'pt-BR'));
}

export const custoFusao = (tier) => FUSAO_CFG.ouroPorTier[Math.max(1, Math.min(5, Math.floor(Number(tier) || 1)))];

// Grupos de 4+ ingredientes livres (mesma espécie e tier). As cópias de menor nível vêm primeiro.
export function gruposFusao(save) {
  const mapa = new Map();
  for (const m of save?.idle?.equipe || []) {
    if (!m?.uid || motivoBloqueioIngrediente(save, m)) continue;
    const tier = tierDe(m), chave = `${m.especie}|${tier}`;
    if (!mapa.has(chave)) mapa.set(chave, { especie: m.especie, tier, elemento: elementoPrimario(m.especie), membros: [] });
    mapa.get(chave).membros.push(m);
  }
  return [...mapa.values()]
    .map((g) => {
      g.membros.sort((a, b) => (a.nivel || 1) - (b.nivel || 1) || (a.xp || 0) - (b.xp || 0));
      return { ...g, qtd: g.membros.length, sugeridos: g.membros.slice(0, FUSAO_CFG.copias).map((m) => m.uid), custo: custoFusao(g.tier), candidatos: candidatosFusao(g.especie, g.tier) };
    })
    .filter((g) => g.qtd >= FUSAO_CFG.copias)
    .sort((a, b) => b.tier - a.tier || a.especie.localeCompare(b.especie, 'pt-BR'));
}

export function fundir(save, uids, rng = Math.random, agoraMs = Date.now()) {
  const idle = save?.idle;
  const equipe = idle?.equipe || [];
  const lista = [...new Set(Array.isArray(uids) ? uids : [])];
  if (lista.length !== FUSAO_CFG.copias) return { ok: false, motivo: `Escolha exatamente ${FUSAO_CFG.copias} cópias.` };
  const ingredientes = lista.map((u) => equipe.find((m) => m.uid === u));
  if (ingredientes.some((m) => !m)) return { ok: false, motivo: 'Uma das cópias não está mais na coleção.' };
  const { especie } = ingredientes[0], tier = tierDe(ingredientes[0]);
  if (ingredientes.some((m) => m.especie !== especie || tierDe(m) !== tier)) return { ok: false, motivo: 'As 4 cópias precisam ser da mesma espécie e do mesmo tier.' };
  for (const m of ingredientes) { const motivo = motivoBloqueioIngrediente(save, m); if (motivo) return { ok: false, motivo }; }
  const custo = custoFusao(tier);
  save.recompensas = save.recompensas || { gold: 0, diamantes: 0, xp: 0 };
  if ((save.recompensas.gold || 0) < custo) return { ok: false, motivo: `Falta ouro (${custo.toLocaleString('pt-BR')} para T${tier}).` };

  const candidatos = candidatosFusao(especie, tier);
  const sorteada = candidatos[Math.floor(rng() * candidatos.length) % candidatos.length];
  const repetiu = sorteada === especie;

  save.recompensas.gold -= custo;
  // Relíquias equipadas voltam para a bolsa (a bolsa guarda a peça; só o vínculo some).
  const rel = idle.reliquias;
  for (const u of lista) if (rel?.equipadas?.[u]) delete rel.equipadas[u];
  idle.equipe = equipe.filter((m) => !lista.includes(m.uid));
  if (Array.isArray(idle.formacao)) idle.formacao = idle.formacao.map((u) => (lista.includes(u) ? null : u));

  idle.fusoes = (Number(idle.fusoes) || 0) + 1;
  const novo = {
    especie: sorteada, nivel: 1, xp: 0, tier, raridade: tier, estrelas: 1, forma: 'natural',
    origem: 'fusao', obtido: true, uid: `f${idle.fusoes}_${agoraMs % 100000}`,
  };
  if (repetiu) aplicarMutacao(novo, rolarMutacao('fusaoRepetida', rng));
  idle.equipe.push(novo);

  avancarDiariaPasse(idle, 'fusao', 1);
  return { ok: true, custo, consumidos: lista, onirico: novo, repetiu, mutacao: mutacaoDe(novo), shiny: novo.shiny === true, candidatos };
}
