import { objetivoComposicaoMini } from './regiao1-mini-objetivo-time.js';
import { capituloMiniConcluido } from './regiao1-mini-capitulos.js';
import { bonusCodex, pagarDiamantesCodex } from './regiao1-codex-bonus.js';
import { ORIGEM_OVO_BRILHANTE_PERMANENTE, sortearOvo } from './regiao1-ovos-regras.js';
import { CHANCE_T5_BANNER_PCT, CHANCE_T6_BANNER_PCT, CHANCE_OVO_BRILHANTE_PERMANENTE } from './regiao1-banner-chances.js';
import { BANNER_HW } from './regiao1-halloween-dados.js';
// Regras puras da Expansão 1: banner/tickets, contratos da Guilda, Calabouço com Sanidade, Crise da cidade e Herói × Vilão.
// O estado fica em save.idle.exp. Cada recompensa é paga uma única vez (marcadores em exp.concedidos / contratos / hv).
import { criarRng, criarUnidade, criarBatalha, atorAtual, executar, decidir, LIMITE_ALIADOS } from './regiao1-estrategia-regras.js';
import { MATERIAIS_PATRULHA, MARCOS, CONTRATOS, CONTRATOS_DIARIOS_GRUPOS, CALABOUCO, CRISE, HV, FAB } from './regiao1-exp-dados.js';
import { REINOS } from '../reinos.js';
import { ESPECIES, ELEMENTO_DA_ESPECIE, LINHAS, LINHAS_REINOS } from '../species.js';
import { elementoDaRoupaInicial } from './regiao1-iniciais-visuais.js';
import { gestaoDe, avancar as avancarGestao, marcarPeriodoComoLiquidado, configurarTaxaProducaoFazenda, capacidade } from './regiao1-gestao-regras.js';
import { darPocao, hwDe, comprarPacote as comprarPacoteHalloween } from './regiao1-halloween-regras.js';
import { aplicarXp, estrelasIniciais, classeDaEspecie } from './regiao1-progressao.js';
import { ganharXpPasse } from './regiao1-passe-regras.js';
import { ehShiny, sortearShiny } from './regiao1-mutacao-regras.js';
import { ehElementoForaBannerPermanente, NOCTARN_REGRA } from './regiao1-regras-sonho.js';
import { avancarTutorialInterativo, etapaTutorialInterativo } from './regiao1-tutorial-interativo.js';

// Sanitizador do lote expde (N305/N306/N310/N320/N321): string corrompida não
// pode sobreviver ao spread nem ao `|| {}` — campo corrompido volta ao default.
const ehMapa = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const numIntOu = (v, padrao) => { const n = Number(v); return Number.isFinite(n) ? Math.max(0, Math.floor(n)) : padrao; };

export function expDe(save) {
  const idle = save.idle || (save.idle = {});
  // N278 — exp precisa ser objeto: string corrompida lança no Object.assign
  // (Cannot assign to read only property '0') antes de qualquer sub-campo.
  const e = ehMapa(idle.exp) ? idle.exp : (idle.exp = {});
  Object.assign(e, { tickets: 0, concedidos: {}, pulls: 0, tut: {}, visitouCidade: false, cacadas: { ativa: null, retorno: null, abates: 0 }, guilda: { contratos: {}, diarios: null }, fazenda: false, oficina: false, calabouco: { run: null, feitos: 0 }, crise: null, hv: {}, garantiaSemanalNebulimperatriz: { semDestaque: 0, total: 0 }, ...e });
  // N328 — fazenda/oficina/visitouCidade precisam ser booleanos: string truthy
  // sobrevive ao spread e abre a Guilda falsamente em aberto(..., 'guilda').
  // Escritores vivos só atribuem `= true`; válido passa intacto.
  e.visitouCidade = e.visitouCidade === true;
  e.fazenda = e.fazenda === true;
  e.oficina = e.oficina === true;
  // N397 — tickets precisa ser número inteiro >= 0: string sobrevive ao spread
  // do Object.assign e burla a guarda de invocar (:273, NaN), vira NaN no
  // débito (:275), burla invocarMultiplo (:318, concatenação) e destrói os 22
  // tickets de história em concederTickets (:145, 'x'+2 = 'x2'). Só validação
  // de tipo, NUNCA muda valores, taxas ou economia.
  e.tickets = numIntOu(e.tickets, 0);
  // N267 (resíduo) — ticketsSemanais idem: os créditos vivos (diárias/
  // semanais, missões e capítulo da Mini) fazem (e.ticketsSemanais || 0) + qtd
  // sobre o valor cru do spread; string concatena ('5' + 1 = '51', 'x' + 1 =
  // 'x1') e infla/destrói a carteira do banner semanal. Só valida se o campo
  // existe, para não mudar o formato de saves sem a carteira.
  if ('ticketsSemanais' in e) e.ticketsSemanais = numIntOu(e.ticketsSemanais, 0);
  // N528 — pulls/garantias precisam ser números inteiros >= 0: pulls string
  // concatena em sortearPermanente (e.pulls += 1: '5' + 1 = '51') e infla o
  // total exibido na aba Invocação; garantias string truthy lança TypeError
  // em sortearPermanente (gar.rara = ... sobre string, em strict — o N514 só
  // reordenou o débito, não normalizou o campo) e campo string concatena na
  // checagem do pity (gar.lendaria '5' + 1 = '51' >= 50 garante um T5 numa
  // rolagem comum; 'x' + 1 = 'x1' nunca garante). Container corrompido volta
  // ao default zerado; garantias ausente continua ausente (sortearPermanente
  // cria o default). Só validação de tipo, NUNCA muda valores nem taxas.
  e.pulls = numIntOu(e.pulls, 0);
  if (e.garantias !== undefined) {
    e.garantias = ehMapa(e.garantias) ? {
      rara: numIntOu(e.garantias.rara, 0),
      epica: numIntOu(e.garantias.epica, 0),
      lendaria: numIntOu(e.garantias.lendaria, 0),
    } : { rara: 0, epica: 0, lendaria: 0 };
  }
  // N323 — gratis precisa ser mapa {saldo, dia}: string/número é truthy e
  // sobrevive a `e.gratis || ...` em invocacoesGratisDe, onde g.saldo = ...
  // lança TypeError em strict mode e quebra a aba Invocação. Corrompido volta
  // a ausente e o default é recriado em invocacoesGratisDe. Sub-campos quando
  // já é objeto são o N458 (próximo lote).
  if (e.gratis !== undefined && !ehMapa(e.gratis)) delete e.gratis;
  // N458 — sub-campos de gratis precisam ser números inteiros >= 0: saldo
  // string sobrevive a invocacoesGratisDe quando dias=0 (não reescreve o
  // saldo) e burla a guarda de invocar ('x' < 1 é false e 'x' >= 1 é false —
  // cai no débito de tickets, que fica negativo); Infinity dá grátis
  // permanentes e NaN debita tickets até negativo. String numérica é coagida
  // e preservada. Só validação de tipo, NUNCA muda valores, taxas ou economia.
  if (ehMapa(e.gratis)) { e.gratis.saldo = numIntOu(e.gratis.saldo, 0); e.gratis.dia = numIntOu(e.gratis.dia, 0); }
  // N325 — tut precisa ser mapa: string sobrevive a `|| {}` e quebra as escritas dos tutoriais da Expansão.
  e.cacadas = { ativa: null, retorno: null, abates: 0, ...e.cacadas }; e.guilda = { contratos: {}, diarios: null, ...e.guilda }; e.calabouco = { run: null, feitos: 0, ...e.calabouco }; e.hv = e.hv || {}; e.tut = ehMapa(e.tut) ? e.tut : {}; e.concedidos = e.concedidos || {};
  // N305 — concedidos precisa ser mapa: string sobrevive a `|| {}` e quebra concederTickets.
  e.concedidos = ehMapa(e.concedidos) ? e.concedidos : {};
  // N306 — contratos/diarios.status precisam ser objetos: o spread mantém as strings.
  if (!ehMapa(e.guilda)) e.guilda = { contratos: {}, diarios: null };
  e.guilda.contratos = ehMapa(e.guilda.contratos) ? e.guilda.contratos : {};
  if (e.guilda.diarios !== null && !ehMapa(e.guilda.diarios)) e.guilda.diarios = null;
  if (ehMapa(e.guilda.diarios)) e.guilda.diarios.status = ehMapa(e.guilda.diarios.status) ? e.guilda.diarios.status : {};
  // N310 — crise precisa ser objeto com sub-campos válidos (estado conhecido, historico array, contadores número).
  if (e.crise !== null && !ehMapa(e.crise)) e.crise = null;
  if (ehMapa(e.crise)) {
    const c = e.crise;
    if (!CRISE.estados.includes(c.estado)) c.estado = 'saudavel';
    if (!Array.isArray(c.historico)) c.historico = ['saudavel'];
    c.tonicosDados = numIntOu(c.tonicosDados, 0);
    c.servicoEm = numIntOu(c.servicoEm, 0);
    c.zumbis = numIntOu(c.zumbis, CRISE.zumbis[c.estado] ?? 0);
  }
  // N320 — hv precisa ser mapa; entradas de capítulo também (mesmo padrão `||` em hvDe).
  e.hv = ehMapa(e.hv) ? e.hv : {};
  for (const k of Object.keys(e.hv)) {
    const h = e.hv[k];
    if (!ehMapa(h)) { e.hv[k] = { atual: 1, feitas: {}, escolha: null, fim: false }; continue; }
    if (!ehMapa(h.feitas)) h.feitas = {};
    // N515 — atual precisa ser inteiro dentro do capítulo: ausente vira
    // undefined (estadoMissao 'bloqueada', concluir sempre recusa), string
    // '2' desloca a missão atual e 99 marca tudo como feita. Capítulo sem
    // conserto no jogo. Clamp a [1, missoes+1]; capítulo desconhecido não
    // tem teto (só o piso 1).
    const total = capitulo(k)?.missoes.length;
    const teto = Number.isInteger(total) ? total + 1 : Infinity;
    h.atual = Math.min(Math.max(1, numIntOu(h.atual, 1)), teto);
  }
  // N321 — calabouco.run precisa ser objeto ou null; feitos número; sub-campos da run válidos.
  if (!ehMapa(e.calabouco)) e.calabouco = { run: null, feitos: 0 };
  e.calabouco.feitos = numIntOu(e.calabouco.feitos, 0);
  if (e.calabouco.run !== null && !ehMapa(e.calabouco.run)) e.calabouco.run = null;
  if (ehMapa(e.calabouco.run)) {
    const r = e.calabouco.run;
    r.ganhos = ehMapa(r.ganhos) ? r.ganhos : {};
    r.salasPagas = ehMapa(r.salasPagas) ? r.salasPagas : {};
    r.log = Array.isArray(r.log) ? r.log : [];
    r.vida = ehMapa(r.vida) ? r.vida : {};
    r.sala = numIntOu(r.sala, 0);
    const san = Number(r.sanidade);
    r.sanidade = Number.isFinite(san) ? Math.max(0, Math.floor(san)) : CALABOUCO.sanidadeMax;
    const hp = Number(r.hpMedia);
    r.hpMedia = Number.isFinite(hp) ? Math.max(0, Math.min(1, hp)) : 1;
  }
  return e;
}
export const questFeita = (save, q) => save.quests?.[q] === 'concluida';

// XP da Campanha para a formação ativa (vitória inteira, derrota 30%, chefe ×2)
export function darXpCampanha(idle, { nivel = 1, chefe = false, vitoria = true } = {}, agora = Date.now()) {
  const xp = Math.round((40 + 12 * Math.max(1, nivel)) * (chefe ? 2 : 1) * (vitoria ? 1 : 0.3));
  const membros = membrosFormacao(idle).map(({ m, idx, vaga }) => ({ idx, vaga, ...aplicarXp(m, xp) }));
  ganharXpPasse(idle, vitoria ? (chefe ? 'batalhaChefe' : 'batalha') : 'derrota', null, agora);
  return { xp, membros };
}

// Formação (aba Equipes): 4 vagas com o id estável de cada Onírico (ou vazia). Vaga vazia não desloca as outras.
export function formacaoDe(idle) {
  const eq = idle.equipe || [];
  eq.forEach((m, i) => { if (!m.uid) m.uid = `o${i}_${Date.now() % 100000}`; });
  if (!Array.isArray(idle.formacao) || idle.formacao.length !== 4) {
    const salvos = Array.isArray(idle.equipeCombate) ? [...new Set(idle.equipeCombate.filter((i) => Number.isInteger(i) && eq[i]))] : [];
    const base = (salvos.length ? salvos : eq.slice(0, LIMITE_ALIADOS).map((_, i) => i)).slice(0, 4).map((i) => eq[i].uid);
    idle.formacao = [...base, null, null, null, null].slice(0, 4);
  }
  idle.formacao = idle.formacao.map((u) => (u && eq.some((m) => m.uid === u) ? u : null));
  if (!idle.formacao.some(Boolean) && eq[0]) idle.formacao[0] = eq[0].uid;
  return idle.formacao;
}
export function membrosFormacao(idle) {
  const eq = idle.equipe || [];
  return formacaoDe(idle).map((uid, vaga) => { const idx = eq.findIndex((m) => m.uid === uid); return idx >= 0 ? { m: eq[idx], idx, vaga } : null; }).filter(Boolean);
}
export function colocarNaVaga(idle, uid, vaga) {
  const f = formacaoDe(idle); const de = f.indexOf(uid);
  if (de === vaga) return f;
  const ocupante = f[vaga]; f[vaga] = uid; if (de >= 0) f[de] = ocupante ?? null; // troca se já estava em outra vaga
  return f;
}
export function trocarVagas(idle, a, b) { const f = formacaoDe(idle); [f[a], f[b]] = [f[b], f[a]]; return f; }
export function tirarDaVaga(idle, vaga) { const f = formacaoDe(idle); if (f.filter(Boolean).length <= 1) return false; f[vaga] = null; return true; }
export function indicesEquipeCombate(idle) {
  const membros = membrosFormacao(idle); if (membros.length) return membros.map((x) => x.idx);
  const equipe = idle.equipe || [];
  const salvos = Array.isArray(idle.equipeCombate) ? idle.equipeCombate : [];
  const validos = [...new Set(salvos.filter(i => Number.isInteger(i) && equipe[i]))];
  return validos.length ? validos.slice(0, LIMITE_ALIADOS) : equipe.slice(0, LIMITE_ALIADOS).map((_, i) => i);
}

export const aberto = (save, modo) => {
  const e = expDe(save);
  switch (modo) {
    case 'descanso':
    case 'equipe': return true;
    case 'banner': return questFeita(save, MARCOS.banner) || e.tickets > 0 || e.pulls > 0;
    case 'cacadas': return questFeita(save, MARCOS.cacada1);
    case 'guilda': return Boolean(save.idle.campanhaMini?.fases?.['1-1']?.vencida || e.visitouCidade || questFeita(save, MARCOS.cronicas) || e.fazenda || e.oficina || Object.keys(e.guilda.contratos || {}).length);
    case 'calabouco': return questFeita(save, MARCOS.calabouco);
    case 'cronicas': return questFeita(save, MARCOS.cronicas);
    case 'reinos': return Boolean(save.desbloqueios?.fazenda) || questFeita(save, MARCOS.reinos);
    default: return false;
  }
};

// ---- Tickets: 2 por capítulo da Mini (caps 1–10), 1 nos caps 11–12 — total 22 (N390) ----
// Decisão do João (07/12/2026): os 22 tickets de história passam a ser pagos pelos
// 12 capítulos da Mini; as missões de MISSOES_HISTORIA só se concluem no fluxo morto
// do mapa 3D e nunca pagavam. Marcador idempotente e.concedidos['capitulo-N'].
const TICKETS_POR_CAPITULO_MINI = (cap) => (cap <= 10 ? 2 : 1);
export function concederTickets(save) {
  const e = expDe(save); let n = 0;
  for (let cap = 1; cap <= 12; cap++) {
    const chave = `capitulo-${cap}`;
    if (capituloMiniConcluido(save, cap) && !e.concedidos[chave]) {
      e.concedidos[chave] = true;
      const qtd = TICKETS_POR_CAPITULO_MINI(cap);
      e.tickets += qtd; n += qtd;
    }
  }
  return n;
}

// ---- Banner Permanente (Adventurer: luz, Sombra/trevas e Noctarn ficam fora do permanente) ----
export const BANNER_PERMANENTE_ID = 'adventurer';
// T5 (lendária) = só as formas finais das 3 linhas iniciais. Garantias: 10 sem T3+ → T3, 30 sem T4+ → T4, 50 sem T5 → T5
export const CHANCES_BANNER_PERMANENTE_PCT = Object.freeze({
  comum: 100 - 22 - 7 - CHANCE_T5_BANNER_PCT.permanente,
  rara: 22,
  epica: 7,
  lendaria: CHANCE_T5_BANNER_PCT.permanente,
});
const RARIDADES = Object.entries(CHANCES_BANNER_PERMANENTE_PCT)
  .map(([nome, chance], i) => [nome, chance, [1, 3, 4, 5][i]]);
export const T5_BANNER = ['Ignaraz', 'Vaelirion', 'Florivel'];
const LINHAGENS_INICIAIS_PERMANENTE = new Set(['ignavor', 'vaelith', 'brotavel']);
export const FORMAS_INICIAIS_FORA_DO_BANNER = LINHAS.filter((l) => LINHAGENS_INICIAIS_PERMANENTE.has(l.id)).flatMap((l) => [l.inicial, l.atual]);
const INICIAIS_T4_FORA_DO_POOL_GENERICO = new Set(FORMAS_INICIAIS_FORA_DO_BANNER);
export const GARANTIAS_BANNER = { rara: 10, epica: 30, lendaria: 50 };
export function poolBanner() {
  const vistos = new Set(), pool = [];
  for (const r of Object.values(REINOS)) {
    for (const l of r.linhagens) {
      if (vistos.has(l.nome) || INICIAIS_T4_FORA_DO_POOL_GENERICO.has(l.nome)) continue;
      if (ehElementoForaBannerPermanente(l.elemento) || l.nome === NOCTARN_REGRA.especie) continue;
      vistos.add(l.nome);
      const k = [...l.nome].reduce((a, c) => a + c.charCodeAt(0), 0) % 10;
      const raridade = k < 6 ? 'comum' : k < 8 ? 'rara' : 'epica';
      const tier = RARIDADES.find((x) => x[0] === raridade)[2];
      pool.push({ especie: l.nome, elemento: l.elemento, classe: classeDaEspecie(l.nome), raridade, tier });
    }
  }
  // Formas base adicionais para o início da Mini. Não duplicar se entrarem pelo catálogo de reinos.
  for (const [especie, raridade] of [['Manguito', 'rara'], ['Mentinho', 'comum'], ['Hortinha', 'epica'], ['Musguito', 'comum']]) {
    const elemento = ELEMENTO_DA_ESPECIE[especie];
    if (vistos.has(especie) || !elemento) continue;
    vistos.add(especie);
    const tier = RARIDADES.find(([nome]) => nome === raridade)[2];
    const elementoSecundario = ESPECIES[especie].elementoSecundario;
    pool.push({ especie, elemento, ...(elementoSecundario ? { elementoSecundario } : {}), classe: classeDaEspecie(especie), raridade, tier });
  }
  // Linhagens dos Reinos 03–12 (as três formas de cada linha). Luz/trevas ficam fora, como no resto do Permanente.
  // Base = comum (T1), intermediária = rara (T3), final = épica (T4). T5 continua só para as finais dos iniciais.
  for (const l of LINHAS_REINOS) {
    for (const [especie, raridade] of [[l.inicial, 'comum'], [l.atual, 'rara'], [l.evolucao, 'epica']]) {
      const elemento = ELEMENTO_DA_ESPECIE[especie];
      if (!especie || vistos.has(especie) || !elemento || !ESPECIES[especie]?.arte) continue;
      if (ehElementoForaBannerPermanente(elemento) || elemento === 'luz') continue;
      vistos.add(especie);
      const tier = RARIDADES.find(([nome]) => nome === raridade)[2];
      const elementoSecundario = ESPECIES[especie].elementoSecundario;
      pool.push({ especie, elemento, ...(elementoSecundario ? { elementoSecundario } : {}), classe: classeDaEspecie(especie), raridade, tier });
    }
  }
  // Das linhas iniciais, só a forma final (T5) entra no Permanente. Formas base e intermediárias
  // (Brasinha, Ignavor, Gotalume, Vaelith, Sementil, Brotavel) ficam fora do banner: chegam pela escolha inicial e pela evolução.
  for (const especie of T5_BANNER) if (!vistos.has(especie)) {
    vistos.add(especie);
    const elementoSecundario = ESPECIES[especie]?.elementoSecundario;
    pool.push({ especie, elemento: ELEMENTO_DA_ESPECIE[especie], ...(elementoSecundario ? { elementoSecundario } : {}), classe: classeDaEspecie(especie), raridade: 'lendaria', tier: 5, inicial: true });
  }
  return pool;
}
export function poolBannerSombra() {
  return [{ especie: NOCTARN_REGRA.especie, elemento: NOCTARN_REGRA.elemento, classe: classeDaEspecie(NOCTARN_REGRA.especie), tier: NOCTARN_REGRA.tier, raridade: 'epica', banner: 'sombra' }];
}
// Portão do futuro banner dedicado: não muda o elenco nem as moedas do Permanente.
export const CAPITULO_LIBERA_BANNER_LUZ_TREVAS = 8;
export function bannerLuzTrevasLiberado(save) {
  return capituloMiniConcluido(save, CAPITULO_LIBERA_BANNER_LUZ_TREVAS);
}

// ---- Catálogo oficial de Banners separados por cadência ----
export const CATALOGO_BANNERS = {
  permanente: { id: 'permanente', nome: 'Banner Permanente', cadencia: 'permanente', chanceT5Pct: CHANCE_T5_BANNER_PCT.permanente, chanceT6Pct: CHANCE_T6_BANNER_PCT.permanente, custoLote10: 1000, custoUnitario: 100, rollsGratisDia: 10 },
  semanal:    { id: 'semanal',    nome: 'Banner Semanal',    cadencia: 'semanal', chanceT5Pct: CHANCE_T5_BANNER_PCT.semanal,    chanceT6Pct: CHANCE_T6_BANNER_PCT.semanal,    custoLote10: 2000, custoUnitario: 200, rollsGratisDia: 0 },
  quinzenal:  { id: 'quinzenal',  nome: 'Banner Quinzenal',  cadencia: 'quinzenal', chanceT5Pct: CHANCE_T5_BANNER_PCT.quinzenal,  chanceT6Pct: CHANCE_T6_BANNER_PCT.quinzenal,  custoLote10: 2000, custoUnitario: 200, rollsGratisDia: 0 },
  mensal:     { id: 'mensal',     nome: 'Banner Mensal (Passe)', cadencia: 'mensal', chanceT5Pct: CHANCE_T5_BANNER_PCT.mensal, chanceT6Pct: CHANCE_T6_BANNER_PCT.mensal, dePasse: true, custoLote10: 2000, custoUnitario: 200, rollsGratisDia: 0 },
  tematico:   { id: 'tematico',   nome: 'Banner Sazonal · Halloween', cadencia: 'tematico', chanceT5Pct: CHANCE_T5_BANNER_PCT.sazonal, chanceT6Pct: CHANCE_T6_BANNER_PCT.sazonal, custoLote10: BANNER_HW.pacote.diamantes, custoUnitario: BANNER_HW.pacote.diamantes / BANNER_HW.pacote.tickets, rollsGratisDia: 0, temas: ['halloween', 'natal', 'ano_novo', 'pascoa'] },
};

const CARTEIRA_TICKET_BANNER = Object.freeze({
  permanente: 'tickets', semanal: 'ticketsSemanais', quinzenal: 'ticketsQuinzenais', mensal: 'ticketsMensais',
});

export function saldoTicketsBanner(save, tipo) {
  if (tipo === 'tematico') return Number(save.idle?.hw?.tickets) || 0;
  const carteira = Object.hasOwn(CARTEIRA_TICKET_BANNER, tipo) ? CARTEIRA_TICKET_BANNER[tipo] : null;
  if (!carteira) return 0;
  const e = save.idle?.exp;
  return (Number(e?.[carteira]) || 0) + (tipo === 'permanente' ? 0 : Number(e?.ticketsPorBanner?.[tipo]) || 0);
}

export function comprarPacoteBanner(save, tipo = 'permanente', quantidade = 10, opcoes = {}) {
  if (tipo === 'quinzenal' || tipo === 'mensal') return { ok: false, motivo: 'Este banner foi encerrado.' };
  const cfg = Object.hasOwn(CATALOGO_BANNERS, tipo) ? CATALOGO_BANNERS[tipo] : null;
  if (!cfg) return { ok: false, motivo: 'Tipo de banner inválido.' };
  if (!Number.isInteger(quantidade) || quantidade < 1 || quantidade > 10) {
    return { ok: false, motivo: 'Escolha de 1 a 10 tickets.' };
  }
  if (tipo === 'tematico') return comprarPacoteHalloween(save, true, quantidade, opcoes);
  const custoDiamantes = cfg.custoUnitario * quantidade;
  // N500 — diamantes precisa ser número antes da guarda: string 'x' passa
  // ('x' < custo é false) e o débito vira NaN, zerando a carteira. String
  // numérica ('150') é coagida e preservada; corrompido vira 0 e recusa.
  const diamantes = Number(save.recompensas?.diamantes) || 0;
  if (diamantes < custoDiamantes) {
    return { ok: false, motivo: `Faltam diamantes (${custoDiamantes}💎 para ${quantidade} ticket(s)).` };
  }
  const saldo = saldoTicketsBanner(save, tipo) + quantidade;
  const e = expDe(save);
  e[CARTEIRA_TICKET_BANNER[tipo]] = saldo;
  if (tipo !== 'permanente' && e.ticketsPorBanner) delete e.ticketsPorBanner[tipo];
  save.recompensas.diamantes = diamantes - custoDiamantes;
  return { ok: true, tipo, custoDiamantes, ticketsGanhos: quantidade, saldo };
}

// ---- Invocações grátis diárias: +10 por dia (21h UTC−3), acumulam até 100 se não forem usadas ----
export const INVOCACOES_GRATIS_CFG = { porDia: 10, max: 100 };
const DIA_INVOCACAO_MS = 86400000;
export function invocacoesGratisDe(save, agora = Date.now(), cfg = INVOCACOES_GRATIS_CFG) {
  const e = expDe(save), hoje = Math.floor(agora / DIA_INVOCACAO_MS);
  const g = e.gratis || (e.gratis = { saldo: 0, dia: hoje - 1 });
  const dias = Math.max(0, hoje - (Number(g.dia) || hoje - 1));
  if (dias) { g.saldo = Math.min(cfg.max, (Number(g.saldo) || 0) + dias * cfg.porDia); g.dia = hoje; }
  const proximaVirada = (hoje + 1) * DIA_INVOCACAO_MS;
  return { saldo: g.saldo, max: cfg.max, porDia: cfg.porDia, proximaEmMs: g.saldo >= cfg.max ? null : proximaVirada - agora };
}
export function invocar(save, rng = Math.random, agora = Date.now(), { rngOvo = Math.random } = {}) {
  const e = expDe(save), g = invocacoesGratisDe(save, agora);
  if (g.saldo < 1 && e.tickets < 1) return { ok: false, motivo: 'Sem invocações grátis nem tickets. Amanhã chegam mais 10 grátis.' };
  // N514 — sortear ANTES de debitar: sortearPermanente pode lançar (ex.:
  // garantias corrompida — `gar.rara = ...` sobre string em strict) e o
  // ticket já debitado se perdia com o pull. Mesma regra do N442 (semanal)
  // e do N451 (Halloween), outro banner. O N405 já cobre o throw do null
  // em diarias.itens; aqui é só a ordem débito/sorteio.
  const gratis = g.saldo >= 1;
  const r = sortearPermanente(save, e, rng, gratis);
  if (gratis) e.gratis.saldo -= 1; else e.tickets -= 1;
  // Sorteio independente, só após uma invocação comum bem-sucedida. Usa a espécie
  // e o tier elegíveis já sorteados: bônus não cria um segundo pool nem altera o pity.
  if (sortearOvo(rngOvo, CHANCE_OVO_BRILHANTE_PERMANENTE)) {
    const idle = save.idle;
    const mochila = ehMapa(idle.mochila) ? idle.mochila : (idle.mochila = {});
    if (!Array.isArray(mochila.ovos)) mochila.ovos = [];
    const ovo = { especie: r.especie, tier: r.tier, forma: 'natural', shiny: true,
      origem: ORIGEM_OVO_BRILHANTE_PERMANENTE, obtidoEm: agora };
    mochila.ovos.push(ovo);
    return { ...r, ovoBrilhanteBonus: { ...ovo } };
  }
  return r;
}

let _ganchoMarcoInvocacao = null;
export function registrarGanchoMarcoInvocacao(fn) { _ganchoMarcoInvocacao = typeof fn === 'function' ? fn : null; }

// Ambos os fluxos de invocação passam por aqui; a revelação só exibe resultados existentes.
function sortearPermanente(save, e, rng, gratis) {
  e.pulls += 1;
  const gar = e.garantias || (e.garantias = { rara: 0, epica: 0, lendaria: 0 });
  let r = rng() * 100, alvo = 'comum', acc = 0;
  for (const [nome, taxa] of RARIDADES) { acc += taxa; if (r < acc) { alvo = nome; break; } }
  const ordem = ['comum', 'rara', 'epica', 'lendaria'], minimo = (n) => { if (ordem.indexOf(alvo) < ordem.indexOf(n)) alvo = n; };
  if (gar.lendaria + 1 >= GARANTIAS_BANNER.lendaria) minimo('lendaria');
  else if (gar.epica + 1 >= GARANTIAS_BANNER.epica) minimo('epica');
  else if (gar.rara + 1 >= GARANTIAS_BANNER.rara) minimo('rara');
  const nv = ordem.indexOf(alvo);
  gar.rara = nv >= 1 ? 0 : gar.rara + 1; gar.epica = nv >= 2 ? 0 : gar.epica + 1; gar.lendaria = nv >= 3 ? 0 : gar.lendaria + 1;
  const pool = poolBanner(); let cand = pool.filter((p) => p.raridade === alvo); if (!cand.length) cand = pool;
  const sorteado = cand[Math.floor(rng() * cand.length) % cand.length];
  const tier = RARIDADES.find((x) => x[0] === sorteado.raridade)?.[2] || 1;
  const nivel = 1, estrelas = estrelasIniciais('banner'), idle = save.idle;
  const equipe = idle.equipe ||= [];
  const uid = `b${e.pulls}_${equipe.length}`;
  // O Onírico direto conserva o roll Brilhante de 0,30%; o ovo bônus tem outro roll.
  const shiny = sortearShiny('banner', rng);
  const novo = { especie: sorteado.especie, nivel, xp: 0, tier, raridade: tier, estrelas, forma: 'natural', origem: 'banner', fonteBanner: BANNER_PERMANENTE_ID, uid };
  if (shiny) novo.shiny = true;
  // Códex: espécie nova paga diamantes pelo tier, uma só vez (regra do João).
  // N292 — o controle de já-pago é codexDiamantesPagos, dentro de
  // pagarDiamantesCodex: ele mesmo retorna 0 se a espécie já pagou. O gate
  // jaTinha (equipe/banco/obtido/capturas) bloqueava para sempre o pagamento
  // de espécie obtida primeiro por fluxo não-pagador (ovo, boot) quando ela
  // depois vinha do banner. Sem ele, o banner paga exatamente uma vez.
  const codexDiamantes = pagarDiamantesCodex(save, sorteado.especie, tier).diamantes;
  equipe.push(novo);
  // N405 — elemento null em diarias.itens lança em m.tipo depois do ticket
  // debitado e do Onírico entregue (o sanitizador N265 já filtra nulls no
  // load, mas este leitor é cru — guarda mínima no ponto do throw).
  for (const m of idle.diarias?.itens || []) if (m && m.tipo === 'invocacao' && !m.resgatada) m.progresso = Math.min(m.meta, (m.progresso || 0) + 1);
  _ganchoMarcoInvocacao?.(save, 'invocacao');
  return { ok: true, ...sorteado, uid, tier, estrelas, gratis, shiny, codexDiamantes };
}
export function invocarMultiplo(save, qtd = 10, rng = Math.random, { rngOvo = Math.random, agora = Date.now() } = {}) {
  const n = qtd === 10 ? 10 : 1;
  const e = expDe(save), g = invocacoesGratisDe(save, agora);
  if (g.saldo + e.tickets < n) return { ok: false, motivo: `Precisa de ${n} invocações (grátis ${g.saldo} + tickets ${e.tickets}).` };
  const resultados = [];
  for (let i = 0; i < n; i++) {
    const r = invocar(save, rng, agora, { rngOvo });
    if (!r.ok) break;
    resultados.push(r);
  }
  return { ok: true, qtd: resultados.length, resultados };
}

// A primeira vitória habilita um lote próprio. Não mexe em tickets nem no
// saldo diário, mas usa o mesmo banner, os mesmos resultados e o pity normal.
export function invocarPremioTutorial11(save, rng = Math.random) {
  // N490 — só avança a trilha DEPOIS dos 10 sorteios: se um sorteio lançar,
  // o passo não é consumido e o retry continua possível.
  if (etapaTutorialInterativo(save) !== 'invocacao_11') {
    return { ok: false, motivo: 'As 10 invocações da primeira vitória já foram usadas ou ainda não foram liberadas.' };
  }
  const e = expDe(save);
  const resultados = Array.from({ length: 10 }, () => sortearPermanente(save, e, rng, true));
  avancarTutorialInterativo(save, 'invocacao_11');
  return { ok: true, qtd: resultados.length, resultados };
}

// ---- Guilda e Contratos Diários ----
export function chaveDataLocal(agora = new Date()) {
  if (typeof agora === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(agora)) return agora;
  const d = agora instanceof Date ? agora : new Date(agora);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
const hashTexto = (s) => { let h = 2166136261 >>> 0; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619) >>> 0; return h || 1; };
export const diariosLiberados = (save) => expDe(save).guilda.contratos.g3 === 'entregue';
export function contratosDiariosDoDia(agora = new Date()) {
  const data = chaveDataLocal(agora), rng = criarRng(hashTexto(`guilda:${data}`));
  return CONTRATOS_DIARIOS_GRUPOS.map((grupo, idx) => {
    const base = grupo[Math.floor(rng() * grupo.length) % grupo.length];
    return { ...base, id: `d${idx + 1}`, diario: true, data, fim: 'Contrato diário concluído! Novos pedidos chegam à meia-noite.' };
  });
}
export function contratosDiariosEstado(save, agora = new Date()) {
  const e = expDe(save), data = chaveDataLocal(agora), liberado = diariosLiberados(save);
  if (!e.guilda.diarios || e.guilda.diarios.data !== data) e.guilda.diarios = { data, status: {} };
  e.guilda.diarios.status ||= {};
  const lista = contratosDiariosDoDia(data).map((c) => ({
    ...c,
    estado: !liberado ? 'bloqueado' : (e.guilda.diarios.status[c.id] || 'disponivel'),
  }));
  return { liberado, data, status: e.guilda.diarios.status, lista };
}
export const estadoContrato = (save, c, agora = new Date()) => {
  if (c.diario) return contratosDiariosEstado(save, agora).lista.find((x) => x.id === c.id)?.estado || 'bloqueado';
  const e = expDe(save), st = e.guilda.contratos[c.id];
  if (st === 'entregue') return 'entregue';
  if (c.requer && e.guilda.contratos[c.requer] !== 'entregue') return 'bloqueado';
  return st === 'ativo' ? 'ativo' : 'disponivel';
};
export function estoqueDaFab(save) { const s = fabEstado(save); return { mat: s.materiais, itens: s.gestao?.itens || {} }; }
export function fabEstado(save) {
  const e = expDe(save); const idle = save.idle;
  // N250 — fab precisa ser objeto com sub-campos válidos: string truthy
  // sobrevive a `||` e lança na atribuição em strict (Cannot create property
  // sobre string). O sanitizador já normaliza no load; isto cobre o caminho
  // direto. Corrompido volta ao default; válido passa intacto.
  const s = ehMapa(idle.exp.fab) ? idle.exp.fab : (idle.exp.fab = { materiais: { ...FAB.inicial }, estruturas: {}, trabalho: {}, profissoes: {} });
  s.materiais = { ...FAB.inicial, ...s.materiais }; s.estruturas = ehMapa(s.estruturas) ? s.estruturas : {}; s.profissoes = ehMapa(s.profissoes) ? s.profissoes : {};
  // N380 — materiais precisam ser números inteiros >= 0: valor corrompido
  // ('abc') sobrevive ao spread, concatena em creditarMateriaisPatrulha
  // ('abc'+1 = 'abc1', teto nunca dispara) e vira NaN nos débitos de
  // materiais (gasta/acaoCrise: 'abc' < 8 é falso, então debita e dá NaN).
  // Corrompido volta ao inicial (0); válido passa intacto. Só validação de
  // tipo, NUNCA muda valores, taxas ou economia.
  for (const k of Object.keys(FAB.inicial)) s.materiais[k] = numIntOu(s.materiais[k], FAB.inicial[k]);
  gestaoDe(s);
  configurarTaxaProducaoFazenda(s, 1 + bonusCodex(idle).fazendaPct / 100);
  // N45 (migração): saves que liberaram a Fazenda antes do fix têm e.fazenda
  // mas nunca ganharam o flag que o offline e a navegação leem.
  if (e.fazenda && save && typeof save === 'object') {
    if (!save.desbloqueios || typeof save.desbloqueios !== 'object') save.desbloqueios = {};
    save.desbloqueios.fazenda = true;
  }
  return s;
}
export function trabalhadoresMiniFazenda(save) {
  const equipe = save?.idle?.equipe;
  return Array.isArray(equipe) ? equipe.filter(m => typeof m?.uid === 'string' && m.uid && typeof m?.especie === 'string') : [];
}

export function definirTrabalhadorMiniFazenda(save, loc, uid, agora = Date.now()) {
  if (!expDe(save).fazenda) return { ok: false, motivo: 'Mini Fazenda bloqueada.' };
  const terreno = FAB.locais.find(x => x.id === loc);
  const s = fabEstado(save);
  const construido = terreno && FAB.estruturas.some(x =>
    x.producao && x.categoria === terreno.categoria && x.id === s.estruturas[loc]?.tipo && s.estruturas[loc]?.nivel > 0);
  if (!construido) return { ok: false, motivo: 'Construa este posto antes de designar um Onírico.' };
  if (typeof uid !== 'string' || (uid && !trabalhadoresMiniFazenda(save).some(m => m.uid === uid))) {
    return { ok: false, motivo: 'Onírico não está disponível para o posto.' };
  }
  if ((s.trabalho?.[loc] || '') === uid) return { ok: true, alterou: false };
  // Liquida o tempo passado na taxa anterior; a nova só vale daqui em diante.
  avancarFab(save, agora);
  if (!ehMapa(s.trabalho)) s.trabalho = {};
  if (uid) s.trabalho[loc] = uid;
  else delete s.trabalho[loc];
  return { ok: true, alterou: true };
}

// Transfere poções de XP fabricadas na Oficina (Elixir de Foco -> pocao_xp_p) para a mochila de Halloween
export function transferirPocoesFab(save) {
  const s = fabEstado(save), itens = s.gestao?.itens || {}; let mov = 0;
  for (const [k, v] of Object.entries(itens)) if (k.startsWith('pocao_xp') && v > 0) { darPocao(save, k, v); itens[k] = 0; mov += v; }
  return mov;
}
export function avancarFab(save, agora = Date.now()) {
  const ev = avancarGestao(fabEstado(save), FAB, agora);
  const pocoesMovidas = transferirPocoesFab(save);
  return { ...ev, pocoesMovidas };
}
// N181: o período offline já foi pago em ouro por aplicarGanhoOffline; a
// produção da Fazenda não pode pagá-lo de novo ao abrir a Expansão.
export function liquidarPeriodoProducaoOffline(save, desdeMs, ateMs) {
  marcarPeriodoComoLiquidado(fabEstado(save), FAB, desdeMs, ateMs);
}
const buscarContrato = (save, id, agora) => CONTRATOS.find((x) => x.id === id) || contratosDiariosEstado(save, agora).lista.find((x) => x.id === id);
export const qtdItemDisponivel = (save, k) => {
  const { itens } = estoqueDaFab(save);
  return (itens[k] || 0) + (k.startsWith('pocao_xp') ? (hwDe(save).pocoes[k] || 0) : 0);
};
export function aceitarContrato(save, id, agora = new Date()) {
  const c = buscarContrato(save, id, agora), e = expDe(save);
  if (!c || estadoContrato(save, c, agora) !== 'disponivel') return { ok: false, motivo: 'Contrato indisponível.' };
  if (c.diario) e.guilda.diarios.status[id] = 'ativo';
  else e.guilda.contratos[id] = 'ativo';
  return { ok: true, contrato: c };
}
export function podeEntregar(save, c) {
  const { mat } = estoqueDaFab(save);
  return Object.entries(c.pede.mat || {}).every(([k, v]) => (mat[k] || 0) >= v) && Object.entries(c.pede.itens || {}).every(([k, v]) => qtdItemDisponivel(save, k) >= v);
}
export function entregarContrato(save, id, agora = new Date()) {
  const c = buscarContrato(save, id, agora), e = expDe(save);
  if (!c || estadoContrato(save, c, agora) !== 'ativo') return { ok: false, motivo: 'O contrato precisa estar aceito.' };
  if (!podeEntregar(save, c)) return { ok: false, motivo: 'Faltam itens para entregar.' };
  // N430 — recompensas precisa existir com valores numéricos ANTES de
  // qualquer consumo/crédito (padrão coletarMarco): sem ela o crédito lança
  // TypeError e o contrato já estava marcado como entregue — recompensa,
  // tickets e desbloqueio (ex.: Fazenda do g1) perdidos, sem retry.
  if (!save.recompensas || typeof save.recompensas !== 'object') save.recompensas = { gold: 0, diamantes: 0, xp: 0 };
  save.recompensas.gold = numIntOu(save.recompensas.gold, 0);
  save.recompensas.diamantes = numIntOu(save.recompensas.diamantes, 0);
  const s = fabEstado(save);
  for (const [k, v] of Object.entries(c.pede.mat || {})) s.materiais[k] -= v;
  for (const [k, v] of Object.entries(c.pede.itens || {})) {
    const emFab = Math.min(v, s.gestao.itens[k] || 0);
    if (emFab > 0) s.gestao.itens[k] -= emFab;
    const resto = v - emFab;
    if (resto > 0 && k.startsWith('pocao_xp')) hwDe(save).pocoes[k] -= resto;
  }
  // N430 — creditar ANTES de marcar como entregue: com o crédito garantido
  // acima, a marca só acontece depois do prêmio pago.
  save.recompensas.gold += c.recompensa.gold || 0;
  save.recompensas.diamantes += c.recompensa.diamantes || 0;
  if (c.recompensa.tickets) e.tickets += c.recompensa.tickets;
  if (c.diario) e.guilda.diarios.status[id] = 'entregue'; // uma única vez por dia
  else e.guilda.contratos[id] = 'entregue'; // uma única vez
  if (c.libera === 'fazenda') liberarFazenda(save, agora);
  if (c.libera === 'oficina') e.oficina = true;
  ganharXpPasse(save, 'contrato', null, agora);
  return { ok: true, contrato: c };
}
export function liberarFazenda(save, agora = Date.now()) {
  const agoraMs = agora instanceof Date ? agora.getTime() : (Number(agora) || Date.now());
  const e = expDe(save), s = fabEstado(save);
  if (!e.fazenda) {
    e.fazenda = true;
    s.estruturas = { ...s.estruturas, cur: { tipo: 'curral', nivel: 1 }, api: { tipo: 'apiario', nivel: 1 }, gal: { tipo: 'galinheiro', nivel: 1 } };
  }
  // N45: o desbloqueio que o ganho offline e a navegação leem é
  // save.desbloqueios.fazenda — sem ele a colheita offline é sempre 0 e o
  // botão da Fazenda nunca aparece, mesmo com a Fazenda liberada.
  if (save && typeof save === 'object') {
    if (!save.desbloqueios || typeof save.desbloqueios !== 'object') save.desbloqueios = {};
    save.desbloqueios.fazenda = true;
  }
  avancarGestao(s, FAB, agoraMs);
}

// Apenas abates da patrulha ativa. O contador é persistente entre áreas e
// sessões, sem tocar no RNG de ovos, XP ou drops, e não acumula no offline.
export function creditarMateriaisPatrulha(save) {
  // N205 — sem gate da Guilda: o Idle Endless anuncia fibra/cristal em todo
  // abate (regiao1-ui-idle.js:749) e resolverAbateAutoDireto (:589) já chama
  // aqui antes da Guilda abrir; o gate descartava silenciosamente os
  // materiais anunciados. O estoque é criado sob demanda por fabEstado, o
  // teto de capacidade continua valendo e os contratos seguem exigindo a
  // Guilda aberta — nada do fluxo vivo muda, só some o descarte silencioso.
  const e = expDe(save);
  const n = Math.max(0, Math.trunc(Number(e.cadenciaPatrulhaMateriais) || 0)) + 1;
  const materiais = fabEstado(save).materiais;
  const ganhos = {};
  for (const [tipo, aCada] of Object.entries(MATERIAIS_PATRULHA)) {
    if (n % aCada || materiais[tipo] >= capacidade(FAB, tipo)) continue;
    materiais[tipo] += 1;
    ganhos[tipo] = 1;
  }
  e.cadenciaPatrulhaMateriais = n % MATERIAIS_PATRULHA.cristal;
  return ganhos;
}

// ---- Cacadas ----
export function materiaisDoAbate(cacada, rng = Math.random) {
  const r = {}; if (rng() > cacada.chance) return r;
  for (const [k, [a, b]] of Object.entries(cacada.materiais)) { const n = a + Math.floor(rng() * (b - a + 1)); if (n) r[k] = n; }
  return r;
}

// ---- Calabouço e Sanidade ----
// Nenhum dos cinco iniciais aparece como inimigo na Região 1
const POOL_CALABOUCO = ['Cervomusgo', 'Xistolim', 'Tatuveludo', 'Fanalino', 'Cobrabúfalo'];
function poderLuta(equipe, nivel, rng) {
  const papeis = {};
  const al = equipe.slice(0, 3).map((m, i) => criarUnidade({ id: `a${i}`, especie: m.especie, nivel: m.nivel || 1, lado: 'a', papeis, tier: m.tier ?? m.tierHW ?? m.raridade, estrelas: m.estrelas ?? m.stars ?? m.star, formaFase: m.formaFase, cadencia: m.cadencia, categoriaPoder: m.categoriaPoder, chefeRecrutado: m.chefeRecrutado, exclusivoBanner: m.exclusivoBanner }));
  const ini = [0, 1].map((i) => criarUnidade({ id: `i${i}`, especie: POOL_CALABOUCO[i % POOL_CALABOUCO.length], nivel, lado: 'i', papeis }));
  const b = criarBatalha(al, ini); let g = 0;
  while (!b.fim && g++ < 200) executar(b, decidir(b, atorAtual(b), rng), rng);
  return { vitoria: b.fim === 'vitoria', hpFinal: al.reduce((a, u) => a + u.hp, 0) / al.reduce((a, u) => a + u.hpMax, 0) };
}
const mediaVidaFormacao = (save, run) => {
  const form = membrosFormacao(save.idle || {});
  if (!form.length) return run.hpMedia ?? 1;
  run.vida ||= {};
  const soma = form.reduce((acc, { m }) => acc + (run.vida[m.uid] ?? run.hpMedia ?? 1), 0);
  return soma / form.length;
};
export function iniciarCalabouco(save) {
  const e = expDe(save);
  if (!aberto(save, 'calabouco')) return { ok: false, motivo: 'O calabouço abre depois de derrotar o Espírito da Floresta.' };
  const vida = {};
  for (const { m } of membrosFormacao(save.idle)) vida[m.uid] = 1;
  e.calabouco.run = { sala: 0, sanidade: CALABOUCO.sanidadeMax, vida, hpMedia: 1, ganhos: {}, salasPagas: {}, luta: null, estado: 'sala', log: [`Você desce às ${CALABOUCO.nome}.`], pago: false, resultado: null };
  return { ok: true };
}
const somar = (run, rec, mult = 1) => { for (const [k, v] of Object.entries(rec)) run.ganhos[k] = (run.ganhos[k] || 0) + Math.round(v * mult); };
export function encerrarCalabouco(save, run, motivo) {
  const e = expDe(save); if (run.pago) return run;
  // N502 — garantir recompensas ANTES de creditar (padrão N430) e marcar
  // pago SÓ DEPOIS do crédito: com recompensas corrompida o crédito lançava
  // TypeError depois de run.pago=true e o retry devolvia o run sem pagar
  // (100 ouro + 10 diamantes + 2 fibras perdidos). As transições de estado
  // (pago/estado/luta/resultado) descem junto, para depois do crédito.
  if (!save.recompensas || typeof save.recompensas !== 'object') save.recompensas = { gold: 0, diamantes: 0, xp: 0 };
  save.recompensas.gold = numIntOu(save.recompensas.gold, 0);
  save.recompensas.diamantes = numIntOu(save.recompensas.diamantes, 0);
  const perda = motivo === 'sanidade' || motivo === 'derrota' ? 0.5 : 1; // sair por escolha ou concluir preserva tudo
  const g = {}; for (const [k, v] of Object.entries(run.ganhos)) g[k] = Math.floor(v * perda);
  save.recompensas.gold += g.gold || 0; save.recompensas.diamantes += g.diamantes || 0;
  const s = fabEstado(save); for (const k of ['fibra', 'cristal']) if (g[k]) s.materiais[k] = (s.materiais[k] || 0) + g[k];
  run.pago = true; run.estado = 'fim'; run.luta = null; run.resultado = motivo;
  run.pagos = g; if (motivo === 'concluido') e.calabouco.feitos += 1;
  run.log.push(motivo === 'concluido' ? 'Calabouço concluído!' : motivo === 'saiu' ? 'Você saiu com os ganhos.' : motivo === 'sanidade' ? 'A Sanidade acabou: você foi arrastado para fora, perdendo metade dos ganhos.' : 'A equipe caiu: metade dos ganhos foi perdida.');
  return run;
}
// Uso de consumíveis entre salas: Ração reforçada (+40% vida), Tônico de Lucidez (+35 Sanidade) e Tônico Concentrado (+60 Sanidade)
export function usarItemCalabouco(save, itemId) {
  const e = expDe(save), run = e.calabouco.run;
  if (!run || run.pago || run.estado === 'fim') return { ok: false, motivo: 'Sem expedição ativa.' };
  if (run.estado === 'luta') return { ok: false, motivo: 'Conclua o combate atual antes de usar consumíveis.' };
  const s = fabEstado(save), itens = s.gestao?.itens || {};
  if (itemId === 'racao') {
    if (!(itens.racao > 0)) return { ok: false, motivo: 'Você não tem Ração reforçada.' };
    const form = membrosFormacao(save.idle);
    run.vida ||= {};
    const precisa = form.length ? form.some(({ m }) => (run.vida[m.uid] ?? run.hpMedia ?? 1) < 1) : (run.hpMedia ?? 1) < 1;
    if (!precisa) return { ok: false, motivo: 'A equipe já está com a vida cheia.' };
    itens.racao -= 1;
    for (const { m } of form) run.vida[m.uid] = Math.min(1, (run.vida[m.uid] ?? run.hpMedia ?? 1) + CALABOUCO.racao);
    run.hpMedia = form.length ? mediaVidaFormacao(save, run) : Math.min(1, (run.hpMedia ?? 1) + CALABOUCO.racao);
    run.log.push(`Ração reforçada usada: vida da equipe em ${Math.round(run.hpMedia * 100)}%.`);
    return { ok: true, run };
  }
  if (itemId === 'tonico' || itemId === 'tonico_concentrado') {
    const ganho = itemId === 'tonico_concentrado' ? CALABOUCO.tonicoConcentrado : CALABOUCO.tonico;
    const nome = itemId === 'tonico_concentrado' ? 'Tônico Concentrado' : 'Tônico de Lucidez';
    if (!(itens[itemId] > 0)) return { ok: false, motivo: `Você não tem ${nome}.` };
    if (run.sanidade >= CALABOUCO.sanidadeMax) return { ok: false, motivo: 'A Sanidade já está cheia.' };
    itens[itemId] -= 1;
    run.sanidade = Math.min(CALABOUCO.sanidadeMax, run.sanidade + ganho);
    if (run.estado === 'escolha' && run.sanidade > CALABOUCO.limiteEscolha) run.estado = 'sala';
    run.log.push(`${nome} usado: Sanidade ${run.sanidade}.`);
    return { ok: true, run };
  }
  return { ok: false, motivo: 'Item inválido.' };
}
export const usarRacaoCalabouco = (save) => usarItemCalabouco(save, 'racao');
// Prepara os inimigos de uma sala de luta ou chefe para abrir na arena (sem resolver nem pagar ainda)
export function prepararLutaCalabouco(save, rng = Math.random) {
  const e = expDe(save), run = e.calabouco.run;
  if (!run || run.pago) return { ok: false, motivo: 'Sem expedição ativa.' };
  const sala = CALABOUCO.salas[run.sala];
  if (!sala || (sala.tipo !== 'luta' && sala.tipo !== 'chefe')) return { ok: false, motivo: 'Esta sala não é de combate.' };
  run.vida ||= {};
  for (const { m } of membrosFormacao(save.idle)) if (run.vida[m.uid] == null) run.vida[m.uid] = run.hpMedia ?? 1;
  run.hpMedia = mediaVidaFormacao(save, run);
  if (run.luta && run.luta.sala === run.sala) {
    run.estado = 'luta';
    return { ok: true, run, emBatalha: true, luta: run.luta };
  }
  let inimigos;
  if (sala.tipo === 'chefe') {
    const ch = CALABOUCO.chefe;
    inimigos = [
      [ch.especie, sala.nivel, ch.elemento, { chefe: true, nome: ch.nome, bonus: { ...ch.bonus } }],
      ['Xistolim', Math.max(1, sala.nivel - 2)],
      ['Cervomusgo', Math.max(1, sala.nivel - 2)],
    ];
  } else {
    const qtd = sala.nivel >= 6 ? 3 : 2;
    inimigos = Array.from({ length: qtd }, (_, i) => [
      POOL_CALABOUCO[Math.floor(rng() * POOL_CALABOUCO.length) % POOL_CALABOUCO.length],
      Math.max(1, sala.nivel - (i > 1 ? 1 : 0)),
    ]);
  }
  run.luta = {
    sala: run.sala,
    tipo: sala.tipo,
    rotulo: sala.rotulo,
    nivel: sala.nivel,
    arena: sala.arena,
    arenaFallback: sala.arenaFallback,
    chefe: sala.tipo === 'chefe' ? CALABOUCO.chefe : null,
    inimigos,
  };
  run.estado = 'luta';
  return { ok: true, run, emBatalha: true, luta: run.luta };
}
// Resolve o combate preparado na arena: vitória soma os ganhos e persiste a vida; derrota encerra com metade dos ganhos
export function resolverLutaCalabouco(save, { vitoria, vida = null, hpFinal = null } = {}) {
  const e = expDe(save), run = e.calabouco.run;
  if (!run || run.pago) return { ok: false, motivo: 'Sem expedição ativa.' };
  const sala = CALABOUCO.salas[run.sala];
  if (!sala || (sala.tipo !== 'luta' && sala.tipo !== 'chefe')) return { ok: false, motivo: 'Esta sala não é de combate.' };
  run.salasPagas ||= {};
  if (run.salasPagas[run.sala]) return { ok: false, motivo: 'Sala já resolvida.' };
  if (!vitoria) {
    run.vida ||= {};
    for (const { m } of membrosFormacao(save.idle)) run.vida[m.uid] = 0;
    run.hpMedia = 0;
    ganharXpPasse(save, 'derrota');
    return { ok: true, run: encerrarCalabouco(save, run, 'derrota') };
  }
  run.vida ||= {};
  const form = membrosFormacao(save.idle);
  if (vida && typeof vida === 'object') {
    for (const { m } of form) if (vida[m.uid] != null) run.vida[m.uid] = Math.max(0, Math.min(1, vida[m.uid]));
  } else if (typeof hpFinal === 'number' && Number.isFinite(hpFinal)) {
    const p = Math.max(0, Math.min(1, hpFinal));
    for (const { m } of form) run.vida[m.uid] = p;
    if (!form.length) run.hpMedia = p;
  }
  run.hpMedia = mediaVidaFormacao(save, run);
  run.salasPagas[run.sala] = true;
  somar(run, CALABOUCO.recompensas[sala.tipo]);
  ganharXpPasse(save, sala.tipo === 'chefe' ? 'calaboucoChefe' : 'calabouco');
  run.log.push(`${sala.rotulo}: vitória (${Math.round(run.hpMedia * 100)}% de vida).`);
  run.luta = null; run.sala += 1; run.estado = 'sala';
  if (run.sala >= CALABOUCO.salas.length) return { ok: true, run: encerrarCalabouco(save, run, 'concluido') };
  return { ok: true, run };
}
// Avança uma sala: salas corrompidas afetam Sanidade; salas luta/chefe preparam o combate para a arena.
export function avancarSala(save, rng = Math.random, escolha = null) {
  const e = expDe(save), run = e.calabouco.run; if (!run || run.pago) return { ok: false, motivo: 'Sem expedição ativa.' };
  if (escolha === 'sair') return { ok: true, run: encerrarCalabouco(save, run, 'saiu') };
  const sala = CALABOUCO.salas[run.sala]; if (!sala) return { ok: true, run: encerrarCalabouco(save, run, 'concluido') };
  if (sala.tipo === 'corrompida') {
    if (run.sanidade <= CALABOUCO.limiteEscolha && !escolha) { run.estado = 'escolha'; return { ok: true, run, precisaEscolher: true }; }
    if (escolha === 'tonico' || escolha === 'tonico_concentrado') {
      const s = fabEstado(save); const itens = s.gestao?.itens || {};
      const ganho = escolha === 'tonico_concentrado' ? CALABOUCO.tonicoConcentrado : CALABOUCO.tonico;
      const nome = escolha === 'tonico_concentrado' ? 'Tônico Concentrado' : 'Tônico de Lucidez';
      if (!(itens[escolha] > 0)) return { ok: false, motivo: `Você não tem ${nome}.` };
      itens[escolha] -= 1; run.sanidade = Math.min(CALABOUCO.sanidadeMax, run.sanidade + ganho); run.log.push(`${nome} usado: Sanidade ${run.sanidade}.`);
    }
    const risco = escolha === 'risco';
    run.sanidade = Math.max(0, run.sanidade - CALABOUCO.perdaCorrompida);
    somar(run, CALABOUCO.recompensas.corrompida, risco ? 2 : 1);
    run.log.push(`${sala.rotulo}: Sanidade ${run.sanidade}${risco ? ' (avançou com risco, ganhos dobrados)' : ''}.`);
    run.sala += 1; run.estado = 'sala';
    if (run.sanidade <= 0) return { ok: true, run: encerrarCalabouco(save, run, 'sanidade') };
    ganharXpPasse(save, 'calaboucoSala');
    if (run.sala >= CALABOUCO.salas.length) return { ok: true, run: encerrarCalabouco(save, run, 'concluido') };
    return { ok: true, run };
  }
  if (sala.tipo === 'tesouro') {
    somar(run, CALABOUCO.recompensas.tesouro);
    ganharXpPasse(save, 'calaboucoSala');
    run.log.push(`${sala.rotulo}: baú encontrado!`);
    run.sala += 1; run.estado = 'sala';
    if (run.sala >= CALABOUCO.salas.length) return { ok: true, run: encerrarCalabouco(save, run, 'concluido') };
    return { ok: true, run };
  }
  return prepararLutaCalabouco(save, rng);
}

// ---- Crise ----
export function criseDe(save) {
  const e = expDe(save);
  if (!e.crise) e.crise = { estado: 'saudavel', zumbis: 0, historico: ['saudavel'], servicoEm: 0, tonicosDados: 0 };
  return e.crise;
}
const gasta = (save, custo) => {
  const s = fabEstado(save), itens = (s.gestao ||= { itens: {} }).itens || (s.gestao.itens = {});
  for (const [k, v] of Object.entries(custo.mat || {})) if ((s.materiais[k] || 0) < v) return false;
  for (const [k, v] of Object.entries(custo.itens || {})) if ((itens[k] || 0) < v) return false;
  if ((custo.gold || 0) > save.recompensas.gold) return false;
  for (const [k, v] of Object.entries(custo.mat || {})) s.materiais[k] -= v;
  for (const [k, v] of Object.entries(custo.itens || {})) itens[k] -= v;
  save.recompensas.gold -= custo.gold || 0; return true;
};
const ir = (c, estado) => { c.estado = estado; c.zumbis = CRISE.zumbis[estado]; c.historico.push(estado); };
export function acaoCrise(save, acao, rng = Math.random, agora = Date.now()) {
  const c = criseDe(save);
  if (acao === 'surto' && c.estado === 'saudavel') { ir(c, 'contaminada'); return { ok: true, msg: 'O surto começou: zumbis nas ruas.' }; }
  if (acao === 'aguardar' && c.estado === 'contaminada') { ir(c, 'tomada'); return { ok: true, msg: 'A vila foi tomada. As ruas são dos zumbis.' }; }
  if (acao === 'conter' && c.estado === 'contaminada') { if (!gasta(save, CRISE.custos.conter)) return { ok: false, motivo: 'Faltam 2 Tônicos de Lucidez.' }; ir(c, 'purificada'); ganharXpPasse(save, 'crise', null, agora); return { ok: true, msg: 'Surto contido: a vila foi purificada.' }; }
  if (acao === 'retomar' && c.estado === 'tomada') {
    if (c.zumbis <= 0) return { ok: false, motivo: 'Não restam zumbis.' };
    const r = poderLuta(save.idle.equipe || [], 5 + c.zumbis, rng);
    if (!r.vitoria) return { ok: false, motivo: 'A equipe foi repelida. Suba o nível dos Oníricos e tente de novo.' };
    c.zumbis = Math.max(0, c.zumbis - 3); ganharXpPasse(save, 'crise', null, agora); return { ok: true, msg: c.zumbis ? `Rua retomada: restam ${c.zumbis} zumbis.` : 'As ruas estão livres de zumbis.' };
  }
  if (acao === 'purificar' && c.estado === 'tomada') { if (c.zumbis > 0) return { ok: false, motivo: 'Retome as ruas antes de purificar.' }; if (!gasta(save, CRISE.custos.purificar)) return { ok: false, motivo: 'Faltam 1 Tônico e 2 Cristais.' }; ir(c, 'purificada'); ganharXpPasse(save, 'crise', null, agora); return { ok: true, msg: 'A vila foi purificada.' }; }
  if (acao === 'reconstruir' && c.estado === 'purificada') { if (!gasta(save, CRISE.custos.reconstruir)) return { ok: false, motivo: 'Faltam 8 Fibras, 4 Cristais e 100 de ouro.' }; ir(c, 'reconstruida'); c.servicoEm = agora; ganharXpPasse(save, 'crise', null, agora); return { ok: true, msg: 'Reconstruída: o Posto de cura reabriu.' }; }
  if (acao === 'servico' && c.estado === 'reconstruida') {
    if (agora - c.servicoEm < CRISE.servico.intervaloMs) return { ok: false, motivo: 'O posto ainda está preparando o próximo tônico.' };
    c.servicoEm = agora; const s = fabEstado(save); (s.gestao ||= { itens: {} }).itens = s.gestao.itens || {}; s.gestao.itens.tonico = (s.gestao.itens.tonico || 0) + 1; c.tonicosDados += 1; ganharXpPasse(save, 'crise', null, agora); return { ok: true, msg: 'O posto entregou 1 Tônico de Lucidez.' };
  }
  return { ok: false, motivo: 'Ação indisponível neste estado.' };
}
export const reiniciarCrise = (save) => { expDe(save).crise = null; return criseDe(save); };

// ---- Herói × Vilão ----
export function falaDialogoHV(linha) {
  const m = String(linha || '').match(/^([^:]+):\s*(.*)$/);
  if (!m) return { quem: '', chave: '', texto: String(linha || ''), busto: null, fallback: null };
  const quem = m[1].trim(), texto = m[2].trim();
  const chave = quem.split(',')[0].trim();
  const info = HV.bustos?.[quem] || HV.bustos?.[chave] || null;
  return { quem, chave, texto, busto: info?.arte || null, fallback: info?.fallback || null };
}
export function hvDe(save, capId = 'cap1') {
  const e = expDe(save); const h = e.hv[capId] || (e.hv[capId] = { atual: 1, feitas: {}, escolha: null, fim: false });
  return h;
}
export const capitulo = (id) => HV.capitulos.find((c) => c.id === id);
export function missaoResolvida(save, capId, n) {
  const h = hvDe(save, capId), m = capitulo(capId).missoes.find((x) => x.n === n);
  const v = m.porEscolha?.[h.escolha] || {};
  return { ...m, ...v, dialogo: v.dialogo || m.dialogo, inimigos: v.inimigos || m.inimigos, objetivo: v.objetivo || m.objetivo };
}
export function estadoMissao(save, capId, n) { const h = hvDe(save, capId); return h.feitas[n] ? 'feita' : n === h.atual ? 'atual' : n < h.atual ? 'feita' : 'bloqueada'; }
export function escolherHV(save, capId, n, opcaoId) {
  const h = hvDe(save, capId), m = capitulo(capId).missoes.find((x) => x.n === n);
  if (!m?.escolha || h.escolha) return { ok: false };
  if (!m.escolha.opcoes.some((o) => o.id === opcaoId)) return { ok: false };
  h.escolha = opcaoId; return { ok: true };
}
export function concluirMissaoHV(save, capId, n) {
  const h = hvDe(save, capId); const m = missaoResolvida(save, capId, n);
  if (n !== h.atual || h.feitas[n]) return { ok: false, motivo: 'Missão já concluída ou bloqueada.' }; // sem pagamento duplo
  if (m.escolha && !h.escolha) return { ok: false, motivo: 'Faça a escolha da missão antes de concluir.' };
  // N501 — garantir recompensas e poções ANTES de creditar (padrão N430) e
  // marcar a missão SÓ DEPOIS do crédito: com recompensas corrompida o
  // crédito lançava TypeError depois da marca (retry bloqueado); com
  // hw.pocoes corrompida o ouro era creditado, darPocao lançava e a poção
  // se perdia (missão já marcada). Com o crédito garantido e antes da
  // marca, um throw no meio deixa a missão aberta para retry — nada de
  // único se perde.
  if (!save.recompensas || typeof save.recompensas !== 'object') save.recompensas = { gold: 0, diamantes: 0, xp: 0 };
  save.recompensas.gold = numIntOu(save.recompensas.gold, 0);
  save.recompensas.diamantes = numIntOu(save.recompensas.diamantes, 0);
  const hw = hwDe(save);
  if (!ehMapa(hw.pocoes)) hw.pocoes = {};
  save.recompensas.gold += m.recompensa.gold || 0; save.recompensas.diamantes += m.recompensa.diamantes || 0; darPocao(save, 'pocao_xp_p');
  h.feitas[n] = true; h.atual = Math.min(capitulo(capId).missoes.length + 1, n + 1);
  ganharXpPasse(save, 'hv');
  if (n === capitulo(capId).missoes.length) h.fim = true;
  return { ok: true, recompensa: m.recompensa, fim: h.fim, epilogo: h.fim ? capitulo(capId).missoes[n - 1].epilogo?.[h.escolha] : null };
}

// ---- Auto formar com melhores Oníricos para a fase (elementos da fase + força, tipagem, nível, estrelas e tier) ----
import { multElemento } from '../core.js';

export function extrairElementosFase(faseOuInimigos) {
  const els = [];
  const pushEl = (e) => {
    const s = String(e || '').toLowerCase().trim();
    if (s && s !== 'neutro') els.push(s);
  };
  const lerListaInimigos = (lista) => {
    if (!Array.isArray(lista)) return;
    for (const item of lista) {
      if (Array.isArray(item)) {
        const el = item[2] || ELEMENTO_DA_ESPECIE[item[0]];
        pushEl(el);
      } else if (item && typeof item === 'object') {
        pushEl(item.elemento || ELEMENTO_DA_ESPECIE[item.especie]);
      } else if (typeof item === 'string') {
        pushEl(ELEMENTO_DA_ESPECIE[item] || item);
      }
    }
  };
  if (Array.isArray(faseOuInimigos)) {
    lerListaInimigos(faseOuInimigos);
  } else if (faseOuInimigos && typeof faseOuInimigos === 'object') {
    if (Array.isArray(faseOuInimigos.ondas)) {
      for (const onda of faseOuInimigos.ondas) lerListaInimigos(onda);
    }
    if (Array.isArray(faseOuInimigos.inimigos)) lerListaInimigos(faseOuInimigos.inimigos);
    if (Array.isArray(faseOuInimigos.elementos)) {
      for (const el of faseOuInimigos.elementos) pushEl(el);
    }
    if (faseOuInimigos.elemento) pushEl(faseOuInimigos.elemento);
  }
  return [...new Set(els)];
}

export function pontuarOniricoParaFase(m, elementosFase = []) {
  const el = String(elementoDaRoupaInicial(m) || m?.elemento || ELEMENTO_DA_ESPECIE[m?.especie] || 'neutro').toLowerCase();
  const nivel = Math.max(1, Math.floor(Number(m?.nivel) || 1));
  const tier = Math.max(1, Math.min(5, Math.floor(Number(m?.tier ?? m?.tierHW ?? m?.raridade) || 1)));
  const estrelas = Math.max(1, Math.min(30, Math.floor(Number(m?.estrelas) || 1)));

  let vantagemMedia = 1;
  if (elementosFase.length > 0) {
    let soma = 0;
    for (const elInim of elementosFase) {
      const atkMult = multElemento(el, elInim);
      const defMult = multElemento(elInim, el);
      soma += atkMult * 0.7 + (defMult <= 0.5 ? 1.4 : defMult >= 2 ? 0.6 : 1.0) * 0.3;
    }
    vantagemMedia = soma / elementosFase.length;
  }

  // Raridade e estrelas diferenciam membros treinados; não fazem um recém-invocado
  // contar como vários níveis de treino por si só. Mantém o peso original a partir do nível 10.
  const treino = Math.min(1, nivel / 10);
  const forcaBase = nivel * 12 + ((tier - 1) * 35 + (estrelas - 1) * 14) * treino;
  const score = Math.round(forcaBase * vantagemMedia * 100) / 100;
  return { score, forcaBase, vantagemMedia: Math.round(vantagemMedia * 100) / 100, elemento: el, nivel, tier, estrelas };
}

function nivelDeReferenciaAutoFormar(faseOuInimigos) {
  const listas = Array.isArray(faseOuInimigos)
    ? [faseOuInimigos]
    : [faseOuInimigos?.inimigos, ...(Array.isArray(faseOuInimigos?.ondas) ? faseOuInimigos.ondas : [])];
  let maior = 0;
  for (const lista of listas) {
    if (!Array.isArray(lista)) continue;
    for (const inimigo of lista) {
      const n = Number(Array.isArray(inimigo) ? inimigo[1] : inimigo?.nivel);
      if (Number.isFinite(n) && n > maior) maior = n;
    }
  }
  return maior;
}

// É uma referência de prontidão, nunca um requisito para entrar na luta.
export function nivelRecomendadoAutoFormar(faseOuInimigos) {
  return Math.ceil(nivelDeReferenciaAutoFormar(faseOuInimigos) * 2 / 3);
}
export const nivelProntoAutoFormar = nivelRecomendadoAutoFormar;

export function autoFormarParaFase(save, faseOuInimigos, { aplicar = true, maxVagas = 4, forcarObjetivo = false } = {}) {
  const idle = save?.idle;
  const equipe = Array.isArray(idle?.equipe) ? idle.equipe : [];
  const elementosFase = extrairElementosFase(faseOuInimigos);
  if (!equipe.length) {
    return { ok: false, motivo: 'Nenhum Onírico disponível na equipe.', elementosFase, formacao: [null, null, null, null], selecionados: [] };
  }

  const uidsDaColecao = new Set(equipe.map(m => m?.uid).filter(Boolean));
  const vistos = new Set();
  // Usa as ondas reais, não o nível indicado na capa. É preferência, não trava:
  // um elenco curto ainda pode preencher as vagas e tentar a fase.
  const nivelPronto = nivelRecomendadoAutoFormar(faseOuInimigos);
  const candidatos = equipe
    .map((m, idx) => {
      if (!m) return null;
      let uid = m.uid;
      if (!uid) {
        uid = `o${idx}`;
        for (let i = 1; uidsDaColecao.has(uid) || vistos.has(uid); i++) uid = `o${idx}-${i}`;
        if (aplicar) m.uid = uid;
      }
      if (vistos.has(uid)) return null;
      vistos.add(uid);
      const aval = pontuarOniricoParaFase(m, elementosFase);
      const brilhante = ehShiny(m);
      // Na fase/calabouço, a preferência não substitui o cálculo elemental.
      const prioridade = aval.score * (brilhante ? 1.2 : 1);
      return { uid, idx, especie: m.especie, ...aval, brilhante, prioridade };
    })
    .filter(Boolean);

  candidatos.sort((a, b) =>
    Number(b.nivel >= nivelPronto) - Number(a.nivel >= nivelPronto)
    || (a.nivel < nivelPronto && b.nivel < nivelPronto ? b.nivel - a.nivel : 0)
    || b.prioridade - a.prioridade
    || Number(b.brilhante) - Number(a.brilhante)
    || b.score - a.score
    || b.nivel - a.nivel
    || b.tier - a.tier
    || b.estrelas - a.estrelas
    || a.idx - b.idx
  );

  const vagas = Math.max(1, Math.min(4, Math.floor(Number(maxVagas) || 4)));
  const objetivo = objetivoComposicaoMini(faseOuInimigos?.condicaoEstrela3);
  // A batalha cria aliados pela classe/elemento canônicos da espécie, sem contar elemento secundário ou alias de save.
  const confere = (c) => objetivo && objetivo.valor === (objetivo.campo === 'classe'
    ? classeDaEspecie(c.especie) : (ELEMENTO_DA_ESPECIE[c.especie] || 'neutro'));
  const compativeis = objetivo ? candidatos.filter(confere) : [];
  const pedidoObjetivo = compativeis.slice(0, Math.min(objetivo?.minimo || 0, vagas));
  // Reserva vagas para objetivos sem tirar do time alguém que já está pronto.
  // Se ainda há espaço, candidatos abaixo da recomendação continuam elegíveis.
  const prontosNaBase = candidatos.slice(0, vagas).filter(c => c.nivel >= nivelPronto).length;
  let espacoSemDeslocarPronto = vagas - prontosNaBase;
  const poupados = [];
  const incluidosComRisco = [];
  const reservados = new Set();
  for (const c of pedidoObjetivo) {
    if (c.nivel < nivelPronto) {
      if (!forcarObjetivo && espacoSemDeslocarPronto <= 0) { poupados.push(c); continue; }
      espacoSemDeslocarPronto--;
      incluidosComRisco.push(c);
    }
    reservados.add(c.uid);
  }
  const restantes = candidatos.filter(c => !reservados.has(c.uid)).slice(0, vagas - reservados.size);
  const idsEscolhidos = new Set([...reservados, ...restantes.map(c => c.uid)]);
  const escolhidos = candidatos.filter(c => idsEscolhidos.has(c.uid));
  const formacao = escolhidos.map((c) => c.uid);
  let objetivoPendente;
  if (objetivo && reservados.size < objetivo.minimo) {
    const requisito = faseOuInimigos.condicaoEstrela3.texto || `${objetivo.minimo} de ${objetivo.valor}`;
    const risco = poupados.length > 0 && pedidoObjetivo.length === objetivo.minimo;
    const motivo = risco
      ? `Mantivemos os Oníricos mais preparados: ${poupados.map(c => `${c.especie} (Nv.${c.nivel})`).join(', ')} abaixo do Nv.${nivelPronto} sugerido.`
      : compativeis.length < objetivo.minimo
        ? `A coleção tem ${compativeis.length} de ${objetivo.minimo} Oníricos compatíveis.`
        : `A formação comporta ${vagas} de ${objetivo.minimo} Oníricos exigidos.`;
    objetivoPendente = { ...objetivo, selecionados: reservados.size, mensagem: `3ª estrela pendente: ${requisito}. ${motivo}`, ...(risco ? { risco: true } : {}) };
  }
  const avisoRiscoObjetivo = incluidosComRisco.length ? {
    nivelPronto,
    candidatos: incluidosComRisco.map(({ uid, especie, nivel }) => ({ uid, especie, nivel })),
    mensagem: `Objetivo da 3ª estrela: ${incluidosComRisco.map(c => `${c.especie} (Nv.${c.nivel})`).join(', ')} na formação, abaixo do Nv.${nivelPronto} sugerido.`,
  } : null;
  while (formacao.length < 4) formacao.push(null);

  if (aplicar && idle) {
    idle.formacao = [...formacao];
  }
  return { ok: true, elementosFase, formacao, selecionados: escolhidos, ...(objetivoPendente ? { objetivoPendente } : {}), ...(avisoRiscoObjetivo ? { avisoRiscoObjetivo } : {}) };
}
