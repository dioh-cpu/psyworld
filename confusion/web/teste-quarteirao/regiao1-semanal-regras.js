// Banner Semanal e Evento da Semana: regras puras (sem DOM).
// Calendário: semanaDoCalendario. Estado da semana: save.idle.semanal (zera quando a semana vira).
// O banner e o evento abrem com o capítulo 8 da Campanha Mini, o mesmo portão do banner de Luz e Trevas.
import {
  SEMANA_MS, SEMANAL_CFG, F4_POR_ESPECIE, CALENDARIO_SEMANAL, ehLuzOuTrevas,
  MISSOES_EVENTO_SEMANAL, MISSOES_EVENTO_POR_ID, TIPO_EVENTO_DO_MARCO, LOJA_EVENTO_POR_ID,
} from './regiao1-semanal-dados.js';
import { expDe, poolBanner, bannerLuzTrevasLiberado, saldoTicketsBanner, CAPITULO_LIBERA_BANNER_LUZ_TREVAS } from './regiao1-exp-regras.js';
import { estrelasIniciais } from './regiao1-progressao.js';
import { sortearShiny } from './regiao1-mutacao-regras.js';

export const AVISO_BANNER_SEMANAL = `Conclua o capítulo ${CAPITULO_LIBERA_BANNER_LUZ_TREVAS} da Campanha Mini para liberar o Banner Semanal e o Evento da Semana.`;
export const bannerSemanalLiberado = (save) => bannerLuzTrevasLiberado(save);

const RARIDADES = ['comum', 'rara', 'epica', 'lendaria'];
const TIER_DA_RARIDADE = Object.freeze({ comum: 1, rara: 3, epica: 4, lendaria: 5 });
const mod = (a, n) => ((a % n) + n) % n;
const ms = (agora) => {
  const t = agora instanceof Date ? agora.getTime() : Number(agora);
  return Number.isFinite(t) ? t : Date.now();
};

// ---------- Calendário ----------
export const indiceSemana = (agora = Date.now()) => Math.floor(ms(agora) / SEMANA_MS);
export const INDICE_PRIMEIRA_SEMANA = indiceSemana(Date.parse(`${SEMANAL_CFG.inicio}T00:00:00Z`));

export function semanaDoCalendario(agora = Date.now()) {
  const indice = indiceSemana(agora);
  const tamanhoCiclo = CALENDARIO_SEMANAL.length;
  const posicaoCiclo = mod(indice - INDICE_PRIMEIRA_SEMANA, tamanhoCiclo);
  const destaques = CALENDARIO_SEMANAL[posicaoCiclo].map((nome) => F4_POR_ESPECIE[nome]);
  return {
    id: `semanal-${indice}`,
    indice,
    numero: indice - INDICE_PRIMEIRA_SEMANA + 1,
    posicaoCiclo,
    tamanhoCiclo,
    destaques,
    luzTrevas: destaques.find((f) => ehLuzOuTrevas(f.elemento)),
    comuns: destaques.filter((f) => !ehLuzOuTrevas(f.elemento)),
    inicioMs: indice * SEMANA_MS,
    fimMs: (indice + 1) * SEMANA_MS,
  };
}
export const proximaSemana = (agora = Date.now()) => semanaDoCalendario((indiceSemana(agora) + 1) * SEMANA_MS);

// Convidados do Banner Permanente para a semana: sorteio fixo pela semana (todo jogador vê o mesmo elenco).
function mulberry32(semente) {
  let a = semente >>> 0;
  return () => {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
let _convidados = { indice: null, lista: [] };
export function convidadosDaSemana(agora = Date.now()) {
  const indice = indiceSemana(agora);
  if (_convidados.indice === indice) return _convidados.lista;
  const rng = mulberry32(Math.imul(indice, 2654435761) ^ 0x5EED);
  const pool = poolBanner().filter((p) => !p.inicial && Object.hasOwn(SEMANAL_CFG.convidados, p.raridade));
  const lista = [];
  for (const [raridade, qtd] of Object.entries(SEMANAL_CFG.convidados)) {
    const cand = pool.filter((p) => p.raridade === raridade);
    for (let i = cand.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [cand[i], cand[j]] = [cand[j], cand[i]];
    }
    lista.push(...cand.slice(0, qtd).map((p) => Object.freeze({ ...p, tier: TIER_DA_RARIDADE[raridade] })));
  }
  _convidados = { indice, lista: Object.freeze(lista) };
  return _convidados.lista;
}

// ---------- Estado da semana ----------
const eventoVazio = () => ({ selos: 0, progresso: {}, coletadas: {}, compras: {} });
function estadoNovo(indice, total = 0) {
  return { semana: indice, puxadas: 0, garantias: { rara: 0, epica: 0, lendaria: 0 }, total, historico: [], evento: eventoVazio() };
}
const inteiro = (v, min = 0) => Math.max(min, Math.floor(Number(v) || 0));

// Lê e normaliza o estado; quando a semana virou, começa uma semana nova (o total de invocações continua).
export function semanalDe(save, agora = Date.now()) {
  const idle = save.idle || (save.idle = {});
  const indice = indiceSemana(agora);
  const atual = idle.semanal && typeof idle.semanal === 'object' && !Array.isArray(idle.semanal) ? idle.semanal : null;
  if (!atual || inteiro(atual.semana) !== indice) {
    idle.semanal = estadoNovo(indice, inteiro(atual?.total));
    return idle.semanal;
  }
  atual.puxadas = inteiro(atual.puxadas);
  atual.total = inteiro(atual.total);
  const g = atual.garantias && typeof atual.garantias === 'object' ? atual.garantias : {};
  atual.garantias = { rara: inteiro(g.rara), epica: inteiro(g.epica), lendaria: inteiro(g.lendaria) };
  if (!Array.isArray(atual.historico)) atual.historico = [];
  const ev = atual.evento && typeof atual.evento === 'object' ? atual.evento : {};
  atual.evento = {
    selos: inteiro(ev.selos),
    progresso: ev.progresso && typeof ev.progresso === 'object' ? ev.progresso : {},
    coletadas: ev.coletadas && typeof ev.coletadas === 'object' ? ev.coletadas : {},
    compras: ev.compras && typeof ev.compras === 'object' ? ev.compras : {},
  };
  return atual;
}

// Leitura sem gravar nada no save (para avisos e prévias).
export function lerSemanal(save, agora = Date.now()) {
  const indice = indiceSemana(agora);
  const atual = save?.idle?.semanal;
  if (!atual || inteiro(atual.semana) !== indice) return estadoNovo(indice, inteiro(atual?.total));
  return semanalDe({ idle: { semanal: structuredClone(atual) } }, agora);
}

// ---------- Banner Semanal ----------
let _ganchoMarco = null;
// missoes-regras registra o registrarMarco aqui (sem dependência circular).
export function registrarGanchoMarcoSemanal(fn) { _ganchoMarco = typeof fn === 'function' ? fn : null; }

function consumirTickets(save, n) {
  const e = expDe(save);
  const daCarteira = Math.min(n, inteiro(e.ticketsSemanais));
  e.ticketsSemanais = inteiro(e.ticketsSemanais) - daCarteira;
  const resto = n - daCarteira;
  if (resto > 0) {
    e.ticketsPorBanner ||= {};
    e.ticketsPorBanner.semanal = inteiro(e.ticketsPorBanner.semanal) - resto;
    if (!e.ticketsPorBanner.semanal) delete e.ticketsPorBanner.semanal;
  }
}

function sortearRaridade(s, rng) {
  const chances = SEMANAL_CFG.chancesPct, gar = s.garantias, garantias = SEMANAL_CFG.garantias;
  const r = rng() * 100;
  let alvo = 'comum', acc = 0;
  for (const nome of RARIDADES) { acc += chances[nome]; if (r < acc) { alvo = nome; break; } }
  let garantia = null;
  const minimo = (nome) => { if (RARIDADES.indexOf(alvo) < RARIDADES.indexOf(nome)) { alvo = nome; garantia = nome; } };
  if (gar.lendaria + 1 >= garantias.lendaria) minimo('lendaria');
  else if (gar.epica + 1 >= garantias.epica) minimo('epica');
  else if (gar.rara + 1 >= garantias.rara) minimo('rara');
  const nv = RARIDADES.indexOf(alvo);
  gar.rara = nv >= 1 ? 0 : gar.rara + 1;
  gar.epica = nv >= 2 ? 0 : gar.epica + 1;
  gar.lendaria = nv >= 3 ? 0 : gar.lendaria + 1;
  return { raridade: alvo, garantia };
}

// T5 (lendária) = uma das 3 F4 da semana, com a mesma chance. As demais raridades saem dos convidados da semana.
export function invocarSemanal(save, qtd = 1, rng = Math.random, agora = Date.now()) {
  if (!bannerSemanalLiberado(save)) return { ok: false, bloqueado: true, motivo: AVISO_BANNER_SEMANAL };
  const n = qtd === 10 ? 10 : 1;
  const saldo = saldoTicketsBanner(save, 'semanal');
  if (saldo < n) return { ok: false, motivo: `Precisa de ${n} Ticket(s) do Banner Semanal (você tem ${saldo}).` };
  const s = semanalDe(save, agora), semana = semanaDoCalendario(agora), convidados = convidadosDaSemana(agora);
  consumirTickets(save, n);
  const idle = save.idle, equipe = idle.equipe ||= [];
  const resultados = [];
  for (let i = 0; i < n; i++) {
    s.puxadas += 1; s.total += 1;
    const { raridade, garantia } = sortearRaridade(s, rng);
    let cand = raridade === 'lendaria' ? semana.destaques : convidados.filter((p) => p.raridade === raridade);
    if (!cand.length) cand = convidados.length ? convidados : semana.destaques;
    const sorteado = cand[Math.floor(rng() * cand.length) % cand.length];
    const tier = TIER_DA_RARIDADE[raridade];
    const estrelas = estrelasIniciais('banner');
    const shiny = sortearShiny('banner', rng);
    const novo = {
      especie: sorteado.especie, nivel: 1, xp: 0, tier, raridade: tier, estrelas, forma: 'natural',
      origem: 'banner', fonteBanner: SEMANAL_CFG.id, semanaBanner: semana.indice, uid: `s${semana.indice}_${s.total}_${i}`,
    };
    if (shiny) novo.shiny = true;
    equipe.push(novo);
    for (const m of idle.diarias?.itens || []) if (m.tipo === 'invocacao' && !m.resgatada) m.progresso = Math.min(m.meta, (m.progresso || 0) + 1);
    resultados.push({
      pos: s.puxadas, especie: sorteado.especie, elemento: sorteado.elemento, raridade, tier, estrelas,
      garantia, uid: novo.uid, shiny, destaque: raridade === 'lendaria',
    });
  }
  s.historico.push(...resultados.map((r) => `${r.pos}: T${r.tier} ${r.especie}${r.garantia ? ` (garantia ${r.garantia})` : ''}${r.shiny ? ' ✨' : ''}`));
  if (s.historico.length > 60) s.historico = s.historico.slice(-60);
  // As invocações contam para missões (diárias, secundárias e Evento da Semana) pelo mesmo marco do Permanente.
  if (_ganchoMarco) _ganchoMarco(save, 'invocacao', { qtd: n, agoraMs: ms(agora) });
  else registrarProgressoEventoSemanal(save, 'invocacao', n, agora);
  return { ok: true, resultados, semana: semana.id, saldo: saldoTicketsBanner(save, 'semanal'), garantias: { ...s.garantias } };
}

export function proximasGarantiasSemanal(save, agora = Date.now()) {
  const g = lerSemanal(save, agora).garantias, cfg = SEMANAL_CFG.garantias;
  return { rara: cfg.rara - g.rara, epica: cfg.epica - g.epica, lendaria: cfg.lendaria - g.lendaria };
}

// ---------- Evento da Semana ----------
export function registrarProgressoEventoSemanal(save, tipoMarco, qtd = 1, agora = Date.now()) {
  const tipo = TIPO_EVENTO_DO_MARCO[tipoMarco];
  if (!tipo || !save?.idle || !bannerSemanalLiberado(save)) return false;
  const ev = semanalDe(save, agora).evento;
  ev.progresso[tipo] = inteiro(ev.progresso[tipo]) + Math.max(1, Math.floor(Number(qtd) || 1));
  return true;
}

export function listarMissoesEventoSemanal(save, agora = Date.now()) {
  const ev = lerSemanal(save, agora).evento;
  return MISSOES_EVENTO_SEMANAL.map((m) => {
    const progresso = Math.min(m.meta, inteiro(ev.progresso[m.tipo]));
    const coletada = ev.coletadas[m.id] === true;
    return { ...m, progresso, coletada, pronta: !coletada && progresso >= m.meta };
  });
}

export function coletarMissaoEventoSemanal(save, id, agora = Date.now()) {
  if (!bannerSemanalLiberado(save)) return { ok: false, bloqueado: true, motivo: AVISO_BANNER_SEMANAL };
  const def = Object.hasOwn(MISSOES_EVENTO_POR_ID, id) ? MISSOES_EVENTO_POR_ID[id] : null;
  if (!def) return { ok: false, motivo: 'Missão do evento inválida.' };
  const ev = semanalDe(save, agora).evento;
  if (ev.coletadas[id]) return { ok: false, jaColetada: true, motivo: 'Recompensa já coletada nesta semana.' };
  const progresso = inteiro(ev.progresso[def.tipo]);
  if (progresso < def.meta) return { ok: false, motivo: `Objetivo incompleto (${progresso}/${def.meta}).` };
  ev.coletadas[id] = true;
  ev.selos += def.selos;
  return { ok: true, selos: def.selos, saldo: ev.selos };
}

export function coletarTodasMissoesEventoSemanal(save, agora = Date.now()) {
  let selos = 0, qtd = 0;
  for (const m of listarMissoesEventoSemanal(save, agora)) {
    if (!m.pronta) continue;
    const r = coletarMissaoEventoSemanal(save, m.id, agora);
    if (r.ok) { selos += r.selos; qtd += 1; }
  }
  return { ok: qtd > 0, qtd, selos, saldo: lerSemanal(save, agora).evento.selos };
}

export const selosTotaisDaSemana = () => MISSOES_EVENTO_SEMANAL.reduce((a, m) => a + m.selos, 0);

export function lojaEventoSemanal(save, agora = Date.now()) {
  const ev = lerSemanal(save, agora).evento;
  return Object.values(LOJA_EVENTO_POR_ID).map((it) => {
    const comprados = inteiro(ev.compras[it.id]);
    return { ...it, comprados, esgotado: comprados >= it.limiteSemana, podeComprar: comprados < it.limiteSemana && ev.selos >= it.custo };
  });
}

function pagarItem(save, it, agora) {
  const ev = semanalDe(save, agora).evento;
  const comprados = inteiro(ev.compras[it.id]);
  if (comprados >= it.limiteSemana) return { ok: false, esgotado: true, motivo: `Limite da semana atingido (${it.limiteSemana}).` };
  if (ev.selos < it.custo) return { ok: false, motivo: `Faltam selos (${it.custo} para ${it.nome}; você tem ${ev.selos}).` };
  ev.selos -= it.custo;
  ev.compras[it.id] = comprados + 1;
  return { ok: true, saldo: ev.selos };
}

// O Ovo F4 dá uma das 2 F4 de elemento comum da semana, escolhida pelo jogador. Luz e Trevas ficam só no banner.
export function comprarOvoF4Semanal(save, especie, agora = Date.now()) {
  if (!bannerSemanalLiberado(save)) return { ok: false, bloqueado: true, motivo: AVISO_BANNER_SEMANAL };
  const semana = semanaDoCalendario(agora);
  const escolha = semana.comuns.find((f) => f.especie === especie);
  if (!escolha) {
    const exclusiva = semana.luzTrevas?.especie === especie;
    return { ok: false, motivo: exclusiva ? `${especie} sai só no Banner Semanal.` : 'Escolha uma das F4 de elemento comum desta semana.' };
  }
  const pago = pagarItem(save, LOJA_EVENTO_POR_ID.ovo_f4, agora);
  if (!pago.ok) return pago;
  const ovo = { especie: escolha.especie, tier: 5, forma: 'natural', origem: 'evento-semanal', evento: semana.id, obtidoEm: ms(agora) };
  save.idle.mochila ||= {};
  save.idle.mochila.ovos ||= [];
  save.idle.mochila.ovos.push(ovo);
  return { ok: true, ovo, saldo: pago.saldo };
}

export function comprarTicketEventoSemanal(save, agora = Date.now()) {
  if (!bannerSemanalLiberado(save)) return { ok: false, bloqueado: true, motivo: AVISO_BANNER_SEMANAL };
  const pago = pagarItem(save, LOJA_EVENTO_POR_ID.ticket_semanal, agora);
  if (!pago.ok) return pago;
  const e = expDe(save);
  e.ticketsSemanais = inteiro(e.ticketsSemanais) + 1;
  return { ok: true, ticketsGanhos: 1, tickets: saldoTicketsBanner(save, 'semanal'), saldo: pago.saldo };
}

export function comprarLojaEventoSemanal(save, id, { especie = null, agora = Date.now() } = {}) {
  if (id === 'ovo_f4') return comprarOvoF4Semanal(save, especie, agora);
  if (id === 'ticket_semanal') return comprarTicketEventoSemanal(save, agora);
  return { ok: false, motivo: 'Item inválido na Loja do Evento.' };
}

// Avisos de ação pronta (sem gravar nada): ticket para invocar ou recompensa do evento para coletar.
export function avisoSemanal(save, agora = Date.now()) {
  if (!bannerSemanalLiberado(save)) return { banner: false, evento: false };
  return {
    banner: saldoTicketsBanner(save, 'semanal') >= 1,
    evento: listarMissoesEventoSemanal(save, agora).some((m) => m.pronta),
  };
}
