// Regras puras de Estrelas (por cópias), Tier (por itens raros) e Reprodução na Região 1.
// Estrelas e tier são atributos independentes da unidade; saves antigos têm tier, estrelas e nível preservados.

export const ESTRELAS_CFG = {
  min: 1,
  max: 30,
  inicioCopias: 1, // desde 1★ → 2★ exige cópias da mesma espécie (decisão do João, 14/12/2026)
  // 1 cópia em cada degrau até 5★→6★; daí em diante a curva anterior (6→7: 2, 7→8: 4,
  // 8→9: 8, 9→10: 10, 10→11: 15, 11→12: 20). Além de 12★ o custo fica em aberto (null).
  custosCopias: [1, 1, 1, 1, 1, 2, 4, 8, 10, 15, 20],
};

export const TIER_CFG = {
  min: 1,
  max: 5, // T5 é o teto
  // De T1 a T4, apenas itens específicos e difíceis de obter sobem o tier da unidade.
  itensPorTier: {
    1: { id: 'essencia_tier_2', nome: 'Essência Primeva (T1→T2)', qtd: 1 },
    2: { id: 'essencia_tier_3', nome: 'Relíquia de Ascensão (T2→T3)', qtd: 1 },
    3: { id: 'essencia_tier_4', nome: 'Coração Ancestral (T3→T4)', qtd: 1 },
    4: { id: 'essencia_tier_5', nome: 'Núcleo Mítico (T4→T5)', qtd: 1 },
  },
};

export const REPRODUCAO_CFG = {
  // Breeding sem limite (decisão do usuário, 02/12/2026): o casal pode tentar de novo na hora.
  // O limite real é o tempo de chocar e as vagas da Incubadora (regiao1-incubadora-regras.js).
  intervaloMsPorTier: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 },
  // Chances de sucesso por tier do casal (configuráveis).
  chanceSucessoPorTier: {
    1: 0.75,
    2: 0.65,
    3: 0.55,
    4: 0.45,
    5: 0.35,
  },
  // Regra de tier do filhote: 'menor' | 'maior' | 'media' (ou função (tierA, tierB, rng) => tier).
  regraTierFilhote: 'menor',
};

const clamp = (v, min, max) => Math.max(min, Math.min(max, v));

// Lê tier e estrelas preservando saves antigos (raridade, tierHW, tier, estrelas, nivel).
export function tierDaUnidade(u, cfg = TIER_CFG) {
  const bruto = Number(u?.tier ?? u?.tierHW ?? u?.raridade ?? 1);
  return clamp(Number.isFinite(bruto) ? Math.floor(bruto) : 1, cfg.min, cfg.max);
}

export function estrelasDaUnidade(u, cfg = ESTRELAS_CFG) {
  const bruto = Number(u?.estrelas ?? u?.stars ?? u?.star ?? 1);
  return clamp(Number.isFinite(bruto) ? Math.floor(bruto) : 1, cfg.min, cfg.max);
}

export function normalizarUnidade(u) {
  if (!u || typeof u !== 'object') return u;
  const tier = tierDe(u) === 6 ? 6 : tierDaUnidade(u);
  const estrelas = estrelasDaUnidade(u);
  u.tier = tier;
  u.raridade = tier;
  u.estrelas = estrelas;
  u.nivel = Math.max(1, Number(u.nivel) || 1);
  u.xp = Math.max(0, Number(u.xp) || 0);
  return u;
}

// Retorna o número de cópias exigidas para subir de `estrelasAtuais` para `estrelasAtuais + 1`.
// 0 se abaixo de inicioCopias; número > 0 nos degraus configurados; null se além do último degrau configurado (em aberto).
export function custoCopiasEstrela(estrelasAtuais, cfg = ESTRELAS_CFG) {
  if (estrelasAtuais >= cfg.max) return null;
  if (estrelasAtuais < cfg.inicioCopias) return 0;
  const degrau = estrelasAtuais - cfg.inicioCopias;
  return degrau < cfg.custosCopias.length ? cfg.custosCopias[degrau] : null;
}

// Prevê a subida de estrela e lista exatamente quais cópias da mesma espécie serão consumidas.
// (N13) Uids que nunca podem ser consumidos como cópia de estrela: formação,
// relíquias equipadas e Arma Única equipada. Vale para todos os tiers — o nome
// foi mantido por compatibilidade com a UI; o conjunto devolve uid → motivo.
export function uidsProtegidosCopiaT6(save) {
  const idle = save?.idle;
  const motivos = new Map();
  for (const uid of (Array.isArray(idle?.formacao) ? idle.formacao : [])) {
    if (uid && !motivos.has(uid)) motivos.set(uid, 'A cópia está na formação ativa.');
  }
  for (const [uid, partes] of Object.entries(idle?.reliquias?.equipadas || {})) {
    if (uid && Object.values(partes || {}).some(Boolean) && !motivos.has(uid)) motivos.set(uid, 'A cópia tem relíquias equipadas.');
  }
  for (const [uid, slug] of Object.entries(idle?.armasUnicas?.equipadas || {})) {
    if (uid && slug && !motivos.has(uid)) motivos.set(uid, 'A cópia tem uma Arma Única equipada.');
  }
  return motivos;
}

export function preverSubirEstrela(equipe, idxPrincipal, idxsCopias = null, cfg = ESTRELAS_CFG, bloqueadas = new Map(), saldoFragmentosT6 = 0, totalOvos = 0) {
  const principal = equipe?.[idxPrincipal];
  if (!principal) return { ok: false, motivo: 'Onírico principal não encontrado.' };
  const de = estrelasDaUnidade(principal, cfg);
  if (de >= cfg.max) return { ok: false, motivo: 'Estrelas já estão no máximo.' };
  const t6 = tierDe(principal) === 6;
  if (t6 && de >= T6_INICIO_FRAGMENTOS) {
    const custoT6 = custoEvoluirEstrelaT6(de, undefined, principal);
    if (!custoT6) return { ok: false, motivo: 'Estrelas já estão no máximo.' };
    const saldo = Math.max(0, Math.floor(Number(saldoFragmentosT6) || 0));
    const fragmentosT6 = custoT6.fragmentos;
    return { ok: saldo >= fragmentosT6, de, para: custoT6.para, fragmentosT6, saldoFragmentosT6: saldo,
      ...(saldo < fragmentosT6 ? { motivo: `Faltam Fragmentos Míticos T6 (${saldo}/${fragmentosT6}).` } : {}) };
  }
  const custo = t6 ? 1 : custoCopiasEstrela(de, cfg);
  if (custo === null) {
    return { ok: false, motivo: 'Custo de cópias além de 12★ ainda está em aberto.' };
  }
  // (N13) A proteção de cópias vale para todos os tiers, não só T6. Cada
  // candidata carrega `bloqueio` (null ou o motivo): o auto-pick só usa as
  // livres e a seleção manual de uma bloqueada retorna o motivo dela.
  const motivoProtegido = (u) => {
    if (!u?.uid) return null;
    if (bloqueadas instanceof Map) return bloqueadas.get(u.uid) || null;
    if (bloqueadas instanceof Set) return bloqueadas.has(u.uid) ? 'A cópia está na formação ativa ou tem equipamento.' : null;
    return null;
  };
  const totalCopias = Math.max(0, custo - totalOvos);
  const candidatas = [];
  const uidsVistos = new Set(principal.uid ? [principal.uid] : []);
  for (let i = 0; i < equipe.length; i++) {
    if (i === idxPrincipal) continue;
    const u = equipe[i];
    if (!u || u.especie !== principal.especie) continue;
    let bloqueio = null;
    if (t6 && tierDe(u) !== 6) bloqueio = 'Cópias T6 precisam ser T6.';
    else if (u === principal || (u.uid && uidsVistos.has(u.uid))) bloqueio = 'Cópia com o mesmo identificador da unidade principal.';
    else if (motivoProtegido(u)) bloqueio = motivoProtegido(u);
    else if (u.inicial === true || String(u.origem || '').startsWith('inicial')) bloqueio = 'O Onírico inicial não pode ser consumido como cópia.'; // (N352, mesmo teste da fusão)
    else if (ehShiny(u)) bloqueio = 'Cópias Brilhantes (Shiny) não podem ser consumidas como cópia.'; // (N357, mesmo teste da fusão)
    if (u.uid) uidsVistos.add(u.uid);
    candidatas.push({ idx: i, uid: u.uid || null, especie: u.especie, formaFase: formaEfetiva(u.especie, u.formaFase), nivel: Math.max(1, Number(u.nivel) || 1), tier: t6 ? 6 : tierDaUnidade(u), estrelas: estrelasDaUnidade(u, cfg), ...(bloqueio ? { bloqueio } : {}) });
  }
  const livres = candidatas.filter((c) => !c.bloqueio);
  let escolhidas = [];
  if (totalCopias > 0) {
    if (Array.isArray(idxsCopias)) {
      const vistos = new Set();
      for (const i of idxsCopias) {
        if (i === idxPrincipal || vistos.has(i)) return { ok: false, motivo: 'Seleção de cópias inválida.' };
        const cand = candidatas.find((c) => c.idx === i);
        if (!cand) return { ok: false, motivo: t6 ? 'Escolha cópias T6 livres da mesma espécie, fora da formação e sem relíquias equipadas.' : 'Todas as cópias precisam ser da mesma espécie.' };
        if (cand.bloqueio) return { ok: false, motivo: cand.bloqueio };
        vistos.add(i);
        escolhidas.push(cand);
      }
      if (escolhidas.length !== totalCopias) return { ok: false, motivo: `Selecione exatamente ${totalCopias} cópia(s) de ${principal.especie}.` };
    } else {
      // Prefere a forma menos evoluída; os demais critérios desempatarão dentro da mesma forma.
      livres.sort((a, b) => a.formaFase - b.formaFase || a.nivel - b.nivel || a.estrelas - b.estrelas || a.tier - b.tier || a.idx - b.idx);
      if (livres.length < totalCopias) {
        return { ok: false, motivo: `Faltam cópias de ${principal.especie}${t6 ? ' T6 livres' : ''}: precisa de ${totalCopias}, tem ${livres.length}.`, custo, disponiveis: livres.length };
      }
      escolhidas = livres.slice(0, totalCopias);
    }
  }
  return { ok: true, de, para: de + 1, custo, copias: escolhidas, disponiveis: livres.length };
}

// N367 — trava de duplo clique para ações de consumo da ficha (Evoluir e
// Star Up): o 2º clique do duplo clique cai no botão recém-renderizado, na
// mesma posição, e consumia Fragmentos/Essências/cópias de novo. A trava é
// por ação+uid e só por uma janela curta; clique intencional depois dela
// (ou em outro Onírico/ação) executa normalmente.
export function criarTravaAcaoRepetida(janelaMs = 800) {
  const ultimas = new Map();
  return (chave, agoraMs = Date.now()) => {
    const ultima = ultimas.get(chave);
    if (Number.isFinite(ultima) && agoraMs - ultima < janelaMs) return false;
    ultimas.set(chave, agoraMs);
    return true;
  };
}

// Sobe 1 estrela consumindo apenas as cópias selecionadas e preservando integralmente a unidade principal.
export function subirEstrela(save, idxPrincipal, idxsCopias = null, cfg = ESTRELAS_CFG) {
  const equipe = save?.idle?.equipe;
  const alvo = equipe?.[idxPrincipal];
  if (alvo && tierDe(alvo) === 6 && estrelasDaUnidade(alvo, cfg) >= T6_INICIO_FRAGMENTOS &&
      estrelasDaUnidade(alvo, cfg) < cfg.max) {
    if (idxsCopias?.length) return { ok: false, motivo: 'Da 6ª estrela em diante, use somente Fragmentos Míticos T6.' };
    const resultado = evoluirEstrela(save, idxPrincipal);
    return resultado.ok
      ? { ...resultado, unidade: alvo, consumidas: [], fragmentosT6: resultado.fragmentos }
      : resultado;
  }
  const prev = preverSubirEstrela(equipe, idxPrincipal, idxsCopias, cfg, uidsProtegidosCopiaT6(save));
  if (!prev.ok) return prev;
  return liquidarSubidaEstrela(save, idxPrincipal, prev);
}

function liquidarSubidaEstrela(save, idxPrincipal, prev) {
  const equipe = save.idle.equipe;
  const principal = normalizarUnidade(equipe[idxPrincipal]);
  const remover = prev.copias.map((c) => c.idx).sort((a, b) => b - a);
  const consumidos = new Set(prev.copias.map((c) => c.uid).filter(Boolean));
  // (N496) equipeCombate guarda índices: remapear pelos uids após o splice.
  const combateUids = Array.isArray(save.idle.equipeCombate) ? save.idle.equipeCombate.map((i) => equipe[i]?.uid) : null;
  for (const idx of remover) equipe.splice(idx, 1);
  if (combateUids) save.idle.equipeCombate = combateUids.map((u) => equipe.findIndex((m) => m.uid === u)).filter((i) => i >= 0);
  // (N202) A cópia consumida sai da formação, como a fusão faz (o slot vira null).
  if (Array.isArray(save.idle.formacao)) save.idle.formacao = save.idle.formacao.map((u) => (consumidos.has(u) ? null : u));
  // (N30/N495) As relíquias da cópia consumida voltam à bolsa: só o vínculo some, como na fusão.
  const rel = save.idle.reliquias;
  for (const uid of consumidos) if (rel?.equipadas?.[uid]) delete rel.equipadas[uid];
  // (N476) A Arma Única da cópia consumida também não deixa vínculo órfão (a arma segue em possuidas).
  const armas = save.idle.armasUnicas;
  for (const uid of consumidos) if (armas?.equipadas?.[uid]) delete armas.equipadas[uid];
  principal.estrelas = prev.para;
  return { ok: true, unidade: principal, de: prev.de, para: prev.para, consumidas: prev.copias };
}

// Só ovos de espécie resolvida presentes na Mochila, nunca da fila.
function ovoEquivaleCopia(ovo, alvo) {
  if (!ovo || typeof ovo !== 'object' || Array.isArray(ovo) ||
      !Object.hasOwn(ESPECIES, ovo.especie) ||
      ehShiny(ovo) || /shiny|brilhante/i.test(String(ovo.origem || '')) ||
      Array.isArray(ovo.elenco) || ovo.tipo === 'ovoT5' || ovo.temporada) return false;
  if (ovo.especie !== alvo.especie) {
    const familia = linhaDaEspecie(alvo.especie);
    if (!familia || tierDe(alvo) === 6 || linhaDaEspecie(ovo.especie) !== familia) return false;
  }
  const tier = Number(ovo.tier);
  const informado = ovo.tier !== undefined && ovo.tier !== null;
  // A origem canônica da Nebulimperatriz resolve também o ovo normal antigo sem tier explícito.
  if (!informado && !ehOvoImperatrizSemanal(ovo)) return false;
  if (informado && (!Number.isInteger(tier) || tier < 1 || tier > 6 || tier !== tierDoOvo(ovo))) return false;
  return tierDoOvo(ovo) === tierDe(alvo);
}

export function planejarSubirEstrelaComOvos(save, idxPrincipal, cfg = ESTRELAS_CFG) {
  const equipe = save?.idle?.equipe;
  const principal = equipe?.[idxPrincipal];
  const ovos = save?.idle?.mochila?.ovos;
  const falha = motivo => ({ ok: false, motivo });
  if (!principal || !Array.isArray(ovos)) return falha('Nenhum ovo compatível na Mochila.');
  const bloqueadas = uidsProtegidosCopiaT6(save);
  const previo = preverSubirEstrela(equipe, idxPrincipal, null, cfg, bloqueadas);
  if (!Number.isInteger(previo.custo) || previo.custo <= 0) return falha('Esta estrela não usa cópias.');
  const incubando = save.idle.incubadora?.chocando;
  const emFila = new Set(Array.isArray(incubando) ? incubando.map(x => x?.ovo) : []);
  const escolhidos = [];
  for (const ovo of ovos) {
    if (!emFila.has(ovo) && ovoEquivaleCopia(ovo, principal) && ovos.indexOf(ovo) === ovos.lastIndexOf(ovo)) {
      escolhidos.push(ovo);
      if (escolhidos.length === previo.custo) break;
    }
  }
  if (!escolhidos.length) return falha('Nenhum ovo compatível na Mochila.');
  const prev = preverSubirEstrela(equipe, idxPrincipal, null, cfg, bloqueadas, 0, escolhidos.length);
  if (!prev.ok) return prev;
  return { ...prev, principal, ovos: escolhidos, referenciasCopias: prev.copias.map(c => equipe[c.idx]) };
}

export function subirEstrelaComOvos(save, plano, cfg = ESTRELAS_CFG) {
  const equipe = save?.idle?.equipe, ovos = save?.idle?.mochila?.ovos;
  if (!Array.isArray(equipe) || !Array.isArray(ovos) || !plano?.ok ||
      !Array.isArray(plano.ovos) || !Array.isArray(plano.referenciasCopias)) {
    return { ok: false, motivo: 'Confirmação de ovos inválida.' };
  }
  const idxPrincipal = equipe.indexOf(plano.principal);
  const atual = planejarSubirEstrelaComOvos(save, idxPrincipal, cfg);
  const mesmasReferencias = (a, b) => a.length === b.length && a.every((x,i) => x === b[i]);
  if (idxPrincipal < 0 || !atual.ok || atual.de !== plano.de || atual.custo !== plano.custo ||
      !mesmasReferencias(atual.ovos, plano.ovos) || !mesmasReferencias(atual.referenciasCopias, plano.referenciasCopias) ||
      Object.isFrozen(atual.principal) || Object.isSealed(ovos) || (atual.copias.length > 0 && Object.isSealed(equipe))) {
    return { ok: false, motivo: 'Os materiais mudaram. Abra a confirmação novamente.' };
  }
  const indicesOvos = atual.ovos.map(ovo => ovos.indexOf(ovo)).sort((a,b) => b-a);
  const resultado = liquidarSubidaEstrela(save, idxPrincipal, atual);
  for (const idx of indicesOvos) ovos.splice(idx, 1);
  return { ...resultado, ovosConsumidos: indicesOvos.length };
}

// Endpoint legado: tier pertence ao Onírico desde a obtenção e não é
// treinável. Não normaliza o save nem lê/desconta estoque de ascensão.
export function subirTierUnidade(save, idxUnidade) {
  const u = save?.idle?.equipe?.[idxUnidade];
  if (!u) return { ok: false, motivo: 'Onírico não encontrado.' };
  return { ok: false, codigo: 'tier_fixo', motivo: 'O tier é fixo desde a obtenção. Você pode aumentar as estrelas.' };
}

import { rolarMutacao, aplicarMutacao, ehShiny } from './regiao1-mutacao-regras.js';

// ---- Reprodução ----
function repDe(save) {
  const idle = save.idle || (save.idle = {});
  if (!idle.reproducao || typeof idle.reproducao !== 'object') idle.reproducao = { cooldowns: {} };
  if (!idle.reproducao.cooldowns || typeof idle.reproducao.cooldowns !== 'object') idle.reproducao.cooldowns = {};
  return idle.reproducao;
}

export function chaveCasal(uA, uB, idxA, idxB) {
  const a = uA?.uid || `idx_${idxA}`;
  const b = uB?.uid || `idx_${idxB}`;
  return a < b ? `${a}|${b}` : `${b}|${a}`;
}

export function tierFilhote(tierA, tierB, rng = Math.random, cfg = REPRODUCAO_CFG) {
  if (typeof cfg.regraTierFilhote === 'function') return clamp(Math.round(cfg.regraTierFilhote(tierA, tierB, rng)), 1, 5);
  if (cfg.regraTierFilhote === 'maior') return Math.max(tierA, tierB);
  if (cfg.regraTierFilhote === 'media') return Math.floor((tierA + tierB) / 2);
  return Math.min(tierA, tierB);
}

export function podeReproduzir(save, idxA, idxB, agoraMs = Date.now(), cfg = REPRODUCAO_CFG) {
  const equipe = save?.idle?.equipe || [];
  if (idxA === idxB || !equipe[idxA] || !equipe[idxB]) return { ok: false, motivo: 'Escolha dois Oníricos distintos.' };
  const a = equipe[idxA], b = equipe[idxB];
  if (a.especie !== b.especie) return { ok: false, motivo: 'Os dois Oníricos precisam ser da mesma espécie.' };
  const tierRef = Math.max(tierDaUnidade(a), tierDaUnidade(b));
  const intervaloMs = cfg.intervaloMsPorTier[tierRef] ?? cfg.intervaloMsPorTier[1];
  const chance = cfg.chanceSucessoPorTier[tierRef] ?? 0.5;
  const chave = chaveCasal(a, b, idxA, idxB);
  const ate = repDe(save).cooldowns[chave] || 0;
  if (agoraMs < ate) {
    return { ok: false, motivo: 'Casal em intervalo de espera.', restanteMs: ate - agoraMs, intervaloMs, chance, chave };
  }
  return { ok: true, intervaloMs, chance, tierRef, chave };
}

// Tenta gerar um ovo da própria espécie (inclusive de evento). Pais permanecem na coleção.
// Em caso de falha (ou sucesso), o casal aguarda o intervalo inteiro antes de tentar outra vez.
export function tentarReproduzir(save, idxA, idxB, rng = Math.random, agoraMs = Date.now(), cfg = REPRODUCAO_CFG) {
  const check = podeReproduzir(save, idxA, idxB, agoraMs, cfg);
  if (!check.ok) return check;
  const equipe = save.idle.equipe;
  const a = equipe[idxA], b = equipe[idxB];
  repDe(save).cooldowns[check.chave] = agoraMs + check.intervaloMs;
  const sucesso = rng() < check.chance;
  if (!sucesso) {
    return { ok: true, sucesso: false, intervaloMs: check.intervaloMs, proximoEm: agoraMs + check.intervaloMs };
  }
  const tierOvo = tierFilhote(tierDaUnidade(a), tierDaUnidade(b), rng, cfg);
  const moch = save.idle.mochila || (save.idle.mochila = {});
  moch.ovos = moch.ovos || [];
  const ovo = {
    especie: a.especie,
    tier: tierOvo,
    forma: 'natural',
    origem: 'reproducao',
    obtidoEm: agoraMs,
    ...(a.evento || b.evento ? { evento: a.evento || b.evento } : {}),
  };
  aplicarMutacao(ovo, rolarMutacao('reproducao', rng));
  moch.ovos.push(ovo);
  return { ok: true, sucesso: true, ovo, intervaloMs: check.intervaloMs, proximoEm: agoraMs + check.intervaloMs };
}

// ---- Evolução por Fragmentos de Sonho elementais (#59), Iniciais (T4→T4→T5) e Ficha unificada (#57 + #58 + #59) ----
import { dinossauroDoPasse } from './regiao1-dinossauros-dados.js';
import { elementoDaRoupaInicial } from './regiao1-iniciais-visuais.js';
import { kitComElementoDaRoupa } from './regiao1-kit-roupa.js';
import { LINHAS, linhaDaEspecie, ELEMENTO_DA_ESPECIE, ARTE_DA_ESPECIE, ESPECIES } from '../species.js';
import { REINOS } from '../reinos.js';
import { bonusAtributosDomadorMini, criarUnidade } from './regiao1-estrategia-regras.js';
import { EFEITOS } from './regiao1-batalha-habilidades.js';
import { tierDe, estrelasDe, formaEfetiva, faixaEstrela, bonusTier, bonusEstrelas, infoClasse, classeDaEspecie, velocidadeFichaOnirico, custoEvoluirEstrelaT6, evoluirEstrela, T6_INICIO_FRAGMENTOS } from './regiao1-progressao.js';
import {
  FRAGMENTOS_SONHO_CFG,
  fragmentosSonhoDe,
  saldoFragmentoSonho,
  adicionarFragmentoSonho,
  consultarEvolucaoForma,
  evoluirFormaPorFragmentos,
} from './regiao1-regras-sonho.js';

export { fragmentosSonhoDe, adicionarFragmentoSonho };
export const saldoFragmentoElemental = saldoFragmentoSonho;

export const EVOLUCAO_CFG = {
  custoBaseParaSegunda: FRAGMENTOS_SONHO_CFG.custoBaseParaSegunda,
  custoSegundaParaTerceira: FRAGMENTOS_SONHO_CFG.custoSegundaParaTerceira,
  linhagensIniciais: new Set(LINHAS.map((l) => l.id)),
  tierIniciaisPorFase: { inicial: 4 }, // tier na obtenção; as formas preservam o valor do membro
};

export const RARIDADE_DO_TIER = { 1: 'comum', 2: 'incomum', 3: 'rara', 4: 'epica', 5: 'lendaria' };

export function classeDaUnidade(u) {
  const esp = typeof u === 'string' ? u : u?.especie;
  return infoClasse(esp).nome;
}

export const raridadeRotulo = (tier) => RARIDADE_DO_TIER[clamp(Number(tier) || 1, 1, 5)] || 'comum';
export const molduraDoTier = (tier) => `assets/confusion/interface/banner/moldura-${clamp(Number(tier) || 1, 1, 5)}.png`;

function linhagemReinoPorNome(especie) {
  for (const r of Object.values(REINOS)) {
    for (const l of r.linhagens || []) {
      if (l.nome === especie) return l;
    }
  }
  return null;
}

// Árvore conectada com as 3 formas usando o contrato oficial de regiao1-regras-sonho.js (#59).
export function arvoreEvolucaoDe(u, save = null) {
  const obj = typeof u === 'string' ? { especie: u } : u;
  const esp = obj?.especie;
  const consulta = consultarEvolucaoForma(save, obj);
  const linha = linhaDaEspecie(esp);
  const reinoLin = linha ? null : linhagemReinoPorNome(esp);

  let formas;
  if (linha) {
    formas = [
      { fase: 'inicial', rotulo: 'Base', especie: linha.inicial, arte: ARTE_DA_ESPECIE[linha.inicial] || null, atual: consulta.faseAtual === 1, tierFixo: 4 },
      { fase: 'atual', rotulo: '2ª Forma', especie: linha.atual, arte: ARTE_DA_ESPECIE[linha.atual] || null, atual: consulta.faseAtual === 2, tierFixo: 4 },
      { fase: 'evolucao', rotulo: '3ª Forma', especie: linha.evolucao, arte: ARTE_DA_ESPECIE[linha.evolucao] || null, atual: consulta.faseAtual === 3, tierFixo: 5 },
    ];
  } else if (reinoLin) {
    formas = [
      { fase: 'inicial', rotulo: 'Base', especie: reinoLin.nome, arte: reinoLin.formas?.[0] || reinoLin.arte || null, atual: consulta.faseAtual === 1 },
      { fase: 'atual', rotulo: '2ª Forma', especie: reinoLin.nome, arte: reinoLin.formas?.[1] || reinoLin.arte || null, atual: consulta.faseAtual === 2 },
      { fase: 'evolucao', rotulo: '3ª Forma', especie: reinoLin.nome, arte: reinoLin.formas?.[2] || reinoLin.arte || null, atual: consulta.faseAtual === 3 },
    ];
  } else {
    return {
      possuiArvore: false,
      linhagemInicial: false,
      elemento: consulta.elemento,
      faseAtual: 'unica',
      indiceAtual: 0,
      formas: [{ fase: 'unica', especie: esp, arte: ARTE_DA_ESPECIE[esp] || null, atual: true }],
      proxima: null,
    };
  }

  const indiceAtual = Math.max(0, (consulta.faseAtual || 1) - 1);
  const proxima = consulta.proximaFase
    ? {
        de: consulta.de,
        para: consulta.para,
        faseNova: consulta.proximaFase,
        custo: consulta.custo,
        saldo: consulta.saldo,
        faltam: consulta.faltam,
        elemento: consulta.elemento,
        itemId: consulta.itemId,
        parEssencia: consulta.parEssencia,
        essenciaNome: consulta.essenciaNome,
        custoEssencias: consulta.custoEssencias,
        saldoEssencias: consulta.saldoEssencias,
        faltamEssencias: consulta.faltamEssencias,
        temEssencias: consulta.temEssencias,
        podeEvoluir: consulta.podeEvoluir,
        tierNovo: null,
      }
    : null;

  return {
    possuiArvore: true,
    linhaId: linha?.id || reinoLin?.nome || null,
    linhagemInicial: consulta.linhagemInicial,
    elemento: consulta.elemento,
    faseAtual: formas[indiceAtual]?.fase || 'inicial',
    indiceAtual,
    formas,
    proxima,
    bloqueada: Boolean(consulta.bloqueada),
    motivoBloqueio: consulta.bloqueada ? consulta.motivo : null,
  };
}

// Evolui a forma pela regra única de regiao1-regras-sonho.js (#59).
export function evoluirFormaOnirico(save, idxUnidade, opcoes = {}) {
  const res = evoluirFormaPorFragmentos(save, idxUnidade, opcoes);
  if (!res.ok) return res;
  return { ...res, saldoRestante: res.saldoDepois };
}

// Ficha completa unificada (#57 estrelas/tier/classe/combate + #58 moldura/habilidades + #59 evolução por Fragmentos de Sonho).
export function fichaOnirico(u, save = null, { baseClasseMini = true } = {}) {
  if (!u) return null;
  const tier = tierDe(u);
  const estrelas = estrelasDe(u);
  const faixa = faixaEstrela(estrelas);
  const nivel = Math.max(1, Number(u.nivel) || 1);
  const esp = u.especie;
  const elemento = elementoDaRoupaInicial(u) || ELEMENTO_DA_ESPECIE[esp] || dinossauroDoPasse(esp)?.elemento || u.elemento || 'neutro';
  const clsInfo = infoClasse(esp);
  const unidadeCombate = criarUnidade({
    id: u.uid || 'ficha',
    especie: esp,
    nivel,
    lado: 'a',
    baseClasseMini,
    curvaNivelMiniPiloto: baseClasseMini,
    atributosDomadorMini: baseClasseMini ? bonusAtributosDomadorMini(save) : null,
    tier,
    estrelas,
    formaFase: u.formaFase,
    classe: classeDaEspecie(esp),
    elemento,
    categoriaPoder: u.categoriaPoder || null,
    chefeRecrutado: Boolean(u.chefeRecrutado),
    exclusivoBanner: Boolean(u.exclusivoBanner),
  });
  // A ficha mostra o mesmo kit da batalha: com a roupa elemental vestida,
  // elemento e efeitos de tipo das habilidades seguem a roupa.
  const roupa = elementoDaRoupaInicial(u);
  if (roupa) unidadeCombate.kit = kitComElementoDaRoupa(unidadeCombate.kit, roupa);
  const velocidade = unidadeCombate.velocidadeNivel == null
    ? velocidadeFichaOnirico(clsInfo.id, nivel, estrelas, baseClasseMini)
    : Math.round(unidadeCombate.velocidadeNivel);
  const kit = (unidadeCombate.kit || []).slice(0, 3).map((h) => ({
    id: h.id,
    nome: h.nome,
    icone: h.icone || '✨',
    tipo: h.tipo,
    alvo: h.alvo,
    recarga: h.cd || 1,
    mult: h.mult || null,
    efeitos: (h.efeitos || []).map((e) => ({ id: e.id, nome: EFEITOS[e.id]?.nome || e.id, icone: EFEITOS[e.id]?.icone || '', turnos: e.turnos, chance: e.chance ?? 1 })),
  }));
  const arvore = arvoreEvolucaoDe(u, save);
  return {
    uid: u.uid || null,
    especie: esp,
    nivel,
    xp: Math.max(0, Number(u.xp) || 0),
    elemento,
    elementoSecundario: ESPECIES[esp]?.elementoSecundario || u.elementoSecundario || null,
    classe: clsInfo.nome,
    classeInfo: clsInfo,
    papel: unidadeCombate.papel,
    tier,
    raridade: raridadeRotulo(tier),
    moldura: molduraDoTier(tier),
    estrelas,
    faixaEstrela: faixa,
    bonusTier: bonusTier(tier),
    bonusEstrelas: bonusEstrelas(estrelas),
    categoriaPoder: unidadeCombate.categoriaPoder,
    hp: unidadeCombate.hpMax,
    ataque: unidadeCombate.atk,
    defesa: unidadeCombate.def,
    ataqueElementalMini: unidadeCombate.atkElementalMini || 0,
    velocidade,
    habilidades: kit,
    kitCombate: unidadeCombate.kit.slice(0, 3),
    arvore,
  };
}



import { ehOvoImperatrizSemanal, tierDoOvo } from './regiao1-ovos-regras.js';
