import { registrarOrbesDaInvocacao } from './regiao1-orbes-banner.js';
// Regras do evento sazonal de Halloween: banner com contador e garantias, tickets separados, doces, Torre de 4
// dificuldades × 100 andares com marcos pagos uma única vez, loja da Torre e poções de XP. Estado em save.idle.hw.
import { EDICAO, BANNER_HW, LINHAGENS_HW, DOCES, LOJA_TORRE, TORRE, RENOMEAR_HW, NOME_TICKET_RAPIDA_HALLOWEEN } from './regiao1-halloween-dados.js';
import { NEBULIMPERATRIZ, NEBULIMPERATRIZ_TIER, NEBULIMPERATRIZ_CLASSE, NEBULIMPERATRIZ_ARTE } from './regiao1-banner-semanal-nebulimperatriz-dados.js';
import { pagarDiamantesCodex } from './regiao1-codex-bonus.js';
import { aplicarXp, previsaoXp, POCOES, xpEfetivoPocaoOnirico, xpTotal, migrarProgressaoOniricos, bonusCombateIndividuo, estrelasIniciais } from './regiao1-progressao.js';
import { ganharXpPasse } from './regiao1-passe-regras.js';
import { sortearShiny } from './regiao1-mutacao-regras.js';
import { membrosFormacao } from './regiao1-exp-regras.js';
import { ultimaFaseDoCapitulo } from './regiao1-campanha-mini-regras.js';

const CAPITULO_HALLOWEEN = 8;
export const AVISO_BANNER_HALLOWEEN = 'Conclua o capítulo 8 da Campanha Mini para liberar o Banner de Halloween.';
export function halloweenCapitulo8Concluido(save) {
  const mini = save?.idle?.campanhaMini;
  const cap = CAPITULO_HALLOWEEN;
  // Saves anteriores à marcação do capítulo ainda guardam a vitória no chefe.
  return mini?.capitulosConcluidos?.[cap] === true ||
    mini?.fases?.[`${cap}-${ultimaFaseDoCapitulo(cap)}`]?.vencida === true;
}


// Saves anteriores: nomes provisórios viram os definitivos; preserva estrelas/tier e garante id estável (para Equipes)
export function migrarHW(save) {
  let mudou = false, n = 0;
  const membros = [save.idle?.equipe, save.idle?.banco]
    .flatMap(lista => Array.isArray(lista) ? lista : [])
    .filter(m => m && typeof m === 'object' && !Array.isArray(m));
  const usados = new Set(membros.map(m => m.uid).filter(Boolean));
  for (const m of membros) {
    if (Object.hasOwn(RENOMEAR_HW, m.especie)) {
      m.especie = RENOMEAR_HW[m.especie];
      mudou = true;
    }
    if (!m.uid) {
      while (usados.has(`o${n}`)) n++;
      m.uid = `o${n}`;
      usados.add(m.uid);
      mudou = true;
    }
  }
  if (migrarOvosLojaHW(save)) mudou = true;
  if (migrarProgressaoOniricos(save)) mudou = true;
  return mudou;
}
export function hwDe(save) {
  const idle = save.idle || (save.idle = {});
  const h = idle.hw || (idle.hw = {});
  // Saldo string ('5') concatenava nos créditos ('5' + 3 = '53' tickets/
  // doces na vitória da torre); normaliza como número inteiro >= 0.
  h.tickets = Math.max(0, Math.floor(Number(h.tickets) || 0));
  // N451/N398 — contador precisa ser objeto: string truthy sobrevive ao `||`
  // e `h.contador[ed.id] = pos` lança no meio do lote (com os tickets já
  // debitados). O sanitizador N309 já reconstrói o campo no load; aqui fica a
  // guarda para todo caminho direto (testes e chamadas sem loader).
  if (typeof h.contador !== 'object' || h.contador === null || Array.isArray(h.contador)) h.contador = {};
  h.doces = Math.max(0, Math.floor(Number(h.doces) || 0)); h.loja = h.loja || {};
  if (!h.pocoes || typeof h.pocoes !== 'object' || Array.isArray(h.pocoes)) h.pocoes = {};
  h.torre = h.torre || { liberada: 1, maior: {}, pagos: {}, dif: 1, andar: 1 }; h.torre.maior ||= {}; h.torre.pagos ||= {};
  h.historico = h.historico || [];
  // Créditos antigos do Passe ficaram isolados numa carteira que o banner não lia.
  // Consuma esse saldo uma única vez sem alterar recibos ou quantias de resgate.
  if (Object.hasOwn(idle.exp || {}, 'ticketsEvento')) {
    const legado = Math.floor(Number(idle.exp.ticketsEvento));
    if (Number.isFinite(legado) && legado > 0) h.tickets = (Number(h.tickets) || 0) + legado;
    delete idle.exp.ticketsEvento;
  }
  return h;
}
const dia = (d) => new Date(`${d}T00:00:00`);
// A compra sazonal usa a mesma convenção do reset diário de Invocações: dia
// civil local do dispositivo, persistido como um ordinal UTC para comparar datas.
const diaTicketSazonal = (agora) => {
  const d = new Date(agora);
  return Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000);
};
export const LIMITE_TICKETS_SAZONAIS_DIA = 20;
export function ticketsCompradosHojeHW(save, agora = new Date()) {
  const registro = save?.idle?.hw?.comprasTicketsDia;
  return Number(registro?.dia) === diaTicketSazonal(agora)
    ? Math.max(0, Number(registro.quantidade) || 0)
    : 0;
}
export const eventoAtivo = (agora = new Date(), ed = EDICAO) => agora >= dia(ed.inicio) && agora < new Date(dia(ed.fim).getTime() + 86400000);

// ---------- tickets ----------
export function comprarPacote(save, confirmado, quantidade = BANNER_HW.pacote.tickets, { agora = new Date() } = {}) {
  if (!halloweenCapitulo8Concluido(save)) return { ok: false, bloqueado: true, motivo: AVISO_BANNER_HALLOWEEN };
  if (!Number.isInteger(quantidade) || quantidade < 1 || quantidade > BANNER_HW.pacote.tickets) {
    return { ok: false, motivo: 'Escolha de 1 a 10 tickets.' };
  }
  const diamantes = quantidade * BANNER_HW.pacote.diamantes / BANNER_HW.pacote.tickets;
  if (!confirmado) return { ok: false, precisaConfirmar: true, motivo: `Comprar ${quantidade} Tickets de Halloween por ${diamantes}💎?` };
  if ((save.recompensas?.diamantes || 0) < diamantes) return { ok: false, motivo: `Faltam diamantes (${diamantes}💎).` };
  const compradosHoje = ticketsCompradosHojeHW(save, agora);
  const restantesHoje = Math.max(0, LIMITE_TICKETS_SAZONAIS_DIA - compradosHoje);
  if (quantidade > restantesHoje) return {
    ok: false,
    limiteDiario: true,
    compradosHoje,
    restantesHoje,
    motivo: restantesHoje
      ? `Você pode comprar mais ${restantesHoje} ticket(s) sazonais hoje (limite diário: ${LIMITE_TICKETS_SAZONAIS_DIA}).`
      : `Limite diário de ${LIMITE_TICKETS_SAZONAIS_DIA} tickets sazonais atingido.`,
  };
  const h = hwDe(save);
  save.recompensas.diamantes -= diamantes;
  h.tickets = (Number(h.tickets) || 0) + quantidade;
  h.comprasTicketsDia = { dia: diaTicketSazonal(agora), quantidade: compradosHoje + quantidade };
  return { ok: true, tipo: 'tematico', tickets: h.tickets, saldo: h.tickets, ticketsGanhos: quantidade, custoDiamantes: diamantes, compradosHoje: h.comprasTicketsDia.quantidade, restantesHoje: Math.max(0, LIMITE_TICKETS_SAZONAIS_DIA - h.comprasTicketsDia.quantidade) };
}

// ---------- banner: a posição no contador define a garantia daquela invocação ----------
export function tierDaPosicao(pos, rng = Math.random, cfg = BANNER_HW) {
  if (pos >= cfg.garantiaT5) return { tier: 5, garantia: cfg.garantiaT5 };
  if (pos % 50 === 0) return { tier: cfg.marco50, garantia: 50 };
  if (pos % 10 === 0) { const r = rng(); return { tier: r < cfg.garantia10[3] ? 3 : 4, garantia: 10 }; }
  let r = rng(), acc = 0;
  for (const t of [1, 2, 3, 4, 5, 6]) { acc += cfg.chances[t]; if (r < acc) return { tier: t, garantia: null }; }
  return { tier: 1, garantia: null };
}
// Bônus combinado de tier (1–5) + estrelas (1–30) de um membro da equipe
export const bonusDoMembro = (m) => bonusCombateIndividuo(m);
export const proximosMarcos = (n) => {
  const ateT5 = Math.max(1, BANNER_HW.garantiaT5 - n);
  const ate = (marco, exclui) => {
    let pos = n + marco - (n % marco);
    if (exclui && pos % exclui === 0) pos += marco;
    return pos - n < ateT5 ? pos - n : null;
  };
  return { ate10: ate(10, 50), ate50: ate(50), ateT5 };
};
function registrarOniricoInvocadoNaDiaria(idle) {
  const itens = idle.diarias?.itens;
  if (!Array.isArray(itens)) return;
  for (const m of itens) {
    if (m?.tipo !== 'invocacao' || m.resgatada) continue;
    const meta = Number(m.meta);
    if (Number.isFinite(meta) && meta > 0) m.progresso = Math.min(meta, (Number(m.progresso) || 0) + 1);
  }
}

export function invocarHW(save, quantos = 1, rng = Math.random, ed = EDICAO, rngOrbe) {
  if (!halloweenCapitulo8Concluido(save)) return { ok: false, bloqueado: true, motivo: AVISO_BANNER_HALLOWEEN };
  const h = hwDe(save);
  if (h.tickets < quantos) return { ok: false, motivo: `Precisa de ${quantos} Ticket(s) de Halloween (você tem ${h.tickets}).` };
  const resultados = [];
  for (let i = 0; i < quantos; i++) { // o lote de 10 é processado em ordem, contando cada invocação
    // N451 — debita 1 ticket por sorteio, dentro do loop: se um prêmio lançar
    // no meio do lote, só os sorteios já feitos foram pagos.
    h.tickets -= 1;
    const pos = (h.contador[ed.id] || 0) + 1; h.contador[ed.id] = pos; h.total = (h.total || 0) + 1;
    const { tier, garantia } = tierDaPosicao(pos, rng);
    if (tier === 5) h.contador[ed.id] = 0; // Tier 5 (sorte ou garantia) reinicia a contagem
    if (tier === 6) {
      // T6 do sazonal = Nebulimperatriz, única T6 do jogo (decisão do João 2026-12-07).
      // Sem pity próprio; não zera o contador de T5 (T6 não é T5).
      const estrelas6 = estrelasIniciais('bannerHW');
      const novo6 = { especie: NEBULIMPERATRIZ, nivel: 1, xp: 0, tier: 6, raridade: 6, estrelas: estrelas6, forma: 'natural', formaFase: 1, classe: NEBULIMPERATRIZ_CLASSE, elemento: 'fada', elementoSecundario: 'veneno', cadencia: 'sazonal', exclusivoBanner: true, origem: 'banner', fonteBanner: ed.id, arte: NEBULIMPERATRIZ_ARTE.fundoCinza, uid: `h${ed.id.slice(-4)}${h.total || 0}_${i}` };
      pagarDiamantesCodex(save, NEBULIMPERATRIZ, NEBULIMPERATRIZ_TIER);
      const shiny6 = sortearShiny('banner', rng);
      if (shiny6) novo6.shiny = true;
      (save.idle.equipe ||= []).push(novo6);
      registrarOniricoInvocadoNaDiaria(save.idle);
      resultados.push({ pos, tier, estrelas: estrelas6, garantia, especie: NEBULIMPERATRIZ, uid: novo6.uid, shiny: shiny6 });
      continue;
    }
    const lin = LINHAGENS_HW.find((l) => l.tier === tier);
    const estrelas = estrelasIniciais('bannerHW');
    const novo = { especie: lin.especie, nivel: 1, xp: 0, tier, raridade: tier, estrelas, forma: 'natural', tierHW: tier, evento: ed.id, cadencia: lin.cadencia, origem: 'banner', fonteBanner: ed.id, uid: `h${ed.id.slice(-4)}${h.total || 0}_${i}` };
    // Ovo shiny do banner (vale para toda edição sazonal): 0,3% por invocação.
    const shiny = sortearShiny('banner', rng);
    if (shiny) novo.shiny = true;
    (save.idle.equipe ||= []).push(novo);
    registrarOniricoInvocadoNaDiaria(save.idle);
    resultados.push({ pos, tier, estrelas, garantia, especie: lin.especie, uid: novo.uid, shiny });
  }
  h.historico.push(...resultados.map((r) => `${r.pos}: T${r.tier}${r.garantia ? ` (garantia ${r.garantia})` : ''}${r.shiny ? ' ✨ shiny' : ''}`)); if (h.historico.length > 60) h.historico = h.historico.slice(-60);
  const orbesGanhos = registrarOrbesDaInvocacao(save, 'sazonal', resultados, rngOrbe);
  return { ok: true, resultados, orbesGanhos, contador: h.contador[ed.id], marcos: proximosMarcos(h.contador[ed.id]) };
}

// As formas sazonais existentes continuam legíveis pelo tier histórico.
// O fluxo que comprava tier com doces foi desativado, sem tocar nos doces
// acumulados nem criar um novo requisito para evoluir as formas.
export const ehHW = (m) => Boolean(m?.tierHW);
export function infoEvolucao() { return null; }
export function evoluirHW(save, idx) {
  const m = save?.idle?.equipe?.[idx];
  if (!ehHW(m)) return { ok: false, motivo: 'Este Onírico não evolui com doces.' };
  return { ok: false, codigo: 'tier_fixo', motivo: 'O tier do Onírico é fixo. Nenhum doce foi consumido.' };
}
// Chance de drop de doce confirmada:
// - Campanha manual / batalhas: base 5% sem buffs, teto 10%.
// - Campanha Mini: base 5% sem buffs + 1% por Onírico dentro da fase, teto 15%.
// - Idle / AFK / Auto ON: base 2,5% sem buffs, teto 5%.
export function chanceDropDoce({ modo = 'campanha', bonusDropPct = 0, qtdOniricosFase = 0 } = {}) {
  const m = String(modo || 'campanha').toLowerCase();
  const ehIdle = m === 'idle' || m === 'afk' || m === 'auto';
  const ehMini = m === 'campanha_mini' || m === 'mini';
  const base = ehIdle ? DOCES.chanceIdle : DOCES.chanceBase;
  const teto = ehIdle ? DOCES.tetoIdle : ehMini ? DOCES.tetoCampanhaMini : DOCES.tetoCampanha;
  const b = Math.max(0, Number(bonusDropPct) || 0);
  const mult = b >= 100 ? b / 100 : 1 + b / 100;
  const extraMini = ehMini ? Math.max(0, Math.floor(Number(qtdOniricosFase) || 0)) * DOCES.bonusPorOniricoCampanhaMini : 0;
  return Math.min(teto, Number((base * mult + extraMini).toFixed(6)));
}
// Drop de doce (1 ou 2 doces por Onírico derrotado em qualquer recurso de batalha).
export function talvezDoce(save, origem = 'campanha', rng = Math.random, agora = new Date(), { bonusDropPct = 0, qtdOniricosFase = 0 } = {}) {
  if (!eventoAtivo(agora)) return 0;
  // N91 — o buff de Drop da Loja soma à chance do doce enquanto ativo.
  const p = chanceDropDoce({ modo: origem, bonusDropPct: bonusDropPct + bonusBuff(save, 'drop', agora), qtdOniricosFase });
  if (rng() < p) {
    const qtd = rng() < 0.5 ? DOCES.qtdMin : DOCES.qtdMax;
    hwDe(save).doces += qtd;
    return qtd;
  }
  return 0;
}
export function docesGraduaisAndar(n, total = 100) {
  const a = Math.max(1, Math.min(total, Math.floor(Number(n) || 1)));
  return Math.max(1, Math.min(20, Math.round(1 + ((a - 1) * 19) / Math.max(1, total - 1))));
}
// A loja e o banner compartilham a linhagem sazonal já cadastrada de cada tier.
function ovoDaLojaHW(item, agoraMs) {
  const linhagens = LINHAGENS_HW.filter((l) => l.tier === item.tier);
  if (linhagens.length !== 1) return null;
  return {
    especie: linhagens[0].especie, nome: item.nome, tier: item.tier, forma: 'natural',
    origem: 'loja-torre-halloween', evento: EDICAO.id, obtidoEm: agoraMs,
  };
}
function enfileirarOvoLojaHW(save, ovo) {
  const mochila = save.idle.mochila ||= {};
  if (!Array.isArray(mochila.ovos)) mochila.ovos = [];
  mochila.ovos.push(ovo);
}
// No formato antigo o saldo nunca era consumido: só converte itens conhecidos
// com recibo de compra e remove os pendentes no mesmo save, sem cobrar de novo.
function migrarOvosLojaHW(save, agoraMs = Date.now()) {
  const h = save.idle?.hw;
  if (!h?.ovos || !h.loja) return false;
  let mudou = false, restanteLote = 1000;
  for (const item of LOJA_TORRE) {
    if (item.tipo !== 'ovo' || restanteLote <= 0) continue;
    const pendente = Number(h.ovos[item.id]), comprado = Number(h.loja[item.id]);
    if (!Number.isSafeInteger(pendente) || pendente <= 0 ||
        !Number.isSafeInteger(comprado) || comprado < pendente) continue;
    const ovo = ovoDaLojaHW(item, agoraMs);
    if (!ovo) continue;
    const n = Math.min(pendente, restanteLote);
    for (let i = 0; i < n; i++) enfileirarOvoLojaHW(save, { ...ovo });
    if (pendente === n) delete h.ovos[item.id];
    else h.ovos[item.id] = pendente - n;
    restanteLote -= n;
    mudou = true;
  }
  return mudou;
}
// A caixa usa o estoque original de Estratégia R1. Não converter para a
// Fazenda nem criar uma carteira legada numa conta que não tem esse estoque.
const QTD_CAIXA_MATERIAIS_HW = 20;
const ITENS_CAIXA_MATERIAIS_HW = ['madeira', 'pedra'];
function estoqueCaixaMateriaisHW(save) {
  const estoque = save?.idle?.estrategia?.r1?.materiais;
  if (!estoque || typeof estoque !== 'object' || Array.isArray(estoque)) return null;
  for (const nome of ITENS_CAIXA_MATERIAIS_HW) {
    const d = Object.getOwnPropertyDescriptor(estoque, nome);
    if (!d ? !Object.isExtensible(estoque) : (!d.writable || !Number.isSafeInteger(d.value)
      || d.value < 0 || d.value > Number.MAX_SAFE_INTEGER - QTD_CAIXA_MATERIAIS_HW)) return null;
  }
  return estoque;
}
export const MOTIVO_CAIXA_MATERIAIS_HW = 'Indisponível: esta caixa precisa de um estoque da Estratégia.';
export const caixaMateriaisLojaDisponivel = save => Boolean(estoqueCaixaMateriaisHW(save));

export function comprarLoja(save, id, aplicar = {}, { agoraMs = Date.now(), confirmado = false } = {}) {
  const h = hwDe(save), it = LOJA_TORRE.find((x) => x.id === id);
  if (!it) return { ok: false, motivo: 'Item inexistente.' };
  const estoque = it.tipo === 'materiais' ? estoqueCaixaMateriaisHW(save) : null;
  if (it.tipo === 'materiais' && !estoque) return { ok: false, indisponivel: true, motivo: MOTIVO_CAIXA_MATERIAIS_HW };
  const ovo = it.tipo === 'ovo' ? ovoDaLojaHW(it, agoraMs) : null;
  if (it.tipo === 'ovo' && !ovo) return { ok: false, motivo: 'Ovo indisponível.' };
  // Cosmético é único por conta: comprar de novo só cobraria de novo sem entregar nada.
  if (it.tipo === 'cosmetico' && h.cosmeticos?.[id]) {
    return { ok: false, motivo: `Você já possui ${it.nome}.` };
  }
  const comprados = Number(h.loja[id]) || 0;
  if (it.limiteConta && comprados >= it.limiteConta) {
    return { ok: false, limiteConta: true, motivo: `Limite de ${it.limiteConta} por conta atingido para ${it.nome}.` };
  }
  const diaAtual = Math.floor(agoraMs / 86400000);
  if (it.limiteDiario) {
    h.lojaDiaria ||= {};
    const reg = h.lojaDiaria[id] || { dia: diaAtual, qtd: 0 };
    if (reg.dia !== diaAtual) { reg.dia = diaAtual; reg.qtd = 0; }
    if (reg.qtd >= it.limiteDiario) {
      return { ok: false, limiteDiario: true, motivo: `Limite diário de ${it.limiteDiario} atingido hoje.` };
    }
    h.lojaDiaria[id] = reg;
  }
  const moeda = it.moeda || 'doces';
  if (!confirmado) return { ok: false, precisaConfirmar: true, motivo: `Comprar ${it.nome} por ${it.custo}${moeda === 'diamantes' ? '💎' : '🍬'}?` };
  if (moeda === 'diamantes') {
    save.recompensas = save.recompensas || { gold: 0, diamantes: 0, xp: 0 };
    if ((save.recompensas.diamantes || 0) < it.custo) return { ok: false, motivo: `Faltam diamantes (${it.custo}💎).` };
    save.recompensas.diamantes -= it.custo;
  } else {
    if (h.doces < it.custo) return { ok: false, motivo: `Faltam doces (${it.custo}🍬).` };
    h.doces -= it.custo;
  }
  h.loja[id] = comprados + 1;
  if (it.limiteDiario) h.lojaDiaria[id].qtd += 1;
  if (it.tipo === 'pocao') h.pocoes[id] = (h.pocoes[id] || 0) + 1;
  else if (it.tipo === 'ouro') { save.recompensas = save.recompensas || { gold: 0, diamantes: 0, xp: 0 }; save.recompensas.gold += it.qtd || 50000; }
  else if (it.tipo === 'buff') { h.buffsAtivos ||= {}; h.buffsAtivos[it.efeito] = { bonusPct: it.bonusPct, ateMs: agoraMs + (it.duracaoMs || 3600000) }; }
  else if (it.tipo === 'cosmetico') { h.cosmeticos ||= {}; h.cosmeticos[id] = true; }
  else if (ovo) enfileirarOvoLojaHW(save, ovo);
  else if (it.tipo === 'ticket_torre') { h.torre.tickets = (h.torre.tickets || 0) + (it.qtd || 1); }
  else if (estoque) for (const nome of ITENS_CAIXA_MATERIAIS_HW) estoque[nome] = (estoque[nome] || 0) + QTD_CAIXA_MATERIAIS_HW;
  else aplicar[it.tipo]?.(it);
  return { ok: true, item: it };
}

let _ganchoMarcoPocao = null;
export function registrarGanchoMarcoPocao(fn) { _ganchoMarcoPocao = typeof fn === 'function' ? fn : null; }

// ---------- poções de XP (Onírico da equipe/banco, por índice ou uid), preservando o excedente ----------
export function alvoXp(save, alvo) {
  if (alvo === 'domador') return null;
  let m = null;
  if (typeof alvo === 'string' && !/^\d+$/.test(alvo)) {
    m = (save.idle?.equipe || []).find((u) => u?.uid === alvo)
      || (save.idle?.banco || []).find((u) => u?.uid === alvo)
      || null;
  } else {
    m = save.idle?.equipe?.[Number(alvo)] || null;
  }
  if (!m) return null;
  return { obj: { nivel: m.nivel || 1, xp: Math.max(m.xp || 0, xpTotal(m.nivel || 1)) }, salvar: (o) => { m.xp = o.xp; m.nivel = o.nivel; } };
}
export const previsaoPocao = (save, alvo, pocao, qtd = 1) => {
  const a = alvoXp(save, alvo);
  const n = Math.max(1, Math.floor(Number(qtd) || 1));
  return a && POCOES[pocao] ? previsaoXp(a.obj, xpEfetivoPocaoOnirico(a.obj, POCOES[pocao], n)) : null;
};
export function podeUsarPocao(save, alvo, pocao, qtd = 1) {
  const n = Math.max(1, Math.floor(Number(qtd) || 1));
  const h = hwDe(save);
  const saldo = Math.max(0, Math.floor(Number(h.pocoes[pocao]) || 0));
  if (!POCOES[pocao]) return { ok: false, motivo: 'Poção inválida.', saldo };
  if (alvo === 'domador') return { ok: false, motivo: 'Esta poção de XP é de Onírico e não pode ser usada no Domador principal.', saldo };
  if (saldo < n) return { ok: false, motivo: `Faltam poções (precisa ${n}, saldo ${saldo}).`, saldo };
  const a = alvoXp(save, alvo);
  if (!a) return { ok: false, motivo: 'Alvo inválido.', saldo };
  const xpTotal = xpEfetivoPocaoOnirico(a.obj, POCOES[pocao], n);
  return { ok: true, saldo, qtd: n, xpTotal, previsao: previsaoXp(a.obj, xpTotal) };
}
export function usarPocao(save, alvo, pocao, qtd = 1) {
  const chk = podeUsarPocao(save, alvo, pocao, qtd);
  if (!chk.ok) return { ok: false, motivo: chk.motivo };
  const h = hwDe(save);
  const a = alvoXp(save, alvo);
  h.pocoes[pocao] -= chk.qtd;
  const r = aplicarXp(a.obj, chk.xpTotal);
  a.salvar(a.obj);
  if (r.subiu > 0) _ganchoMarcoPocao?.(save, 'nivel_onirico', { nivel: r.depois });
  return { ok: true, qtdUsada: chk.qtd, xpAplicado: chk.xpTotal, saldoRestante: h.pocoes[pocao], ...r };
}
export const darPocao = (save, id, n = 1) => { const h = hwDe(save); h.pocoes[id] = (h.pocoes[id] || 0) + n; };

// ---------- Torre ----------
const POOL = ['Noctarn', 'Ignavor', 'Vaelith', 'Brotavel', 'Fanalino', 'Cervomusgo', 'Cobrabúfalo', 'Tatuveludo', 'Xistolim', 'Melifalcão', 'Lavândria', 'Calquélon', 'Vesprata', 'Colmeiro', 'Cerifogo', 'Âmbarasa', 'Zunifaísca', 'Trovoresta', 'Voltabelha', 'Falesário', 'Ventassol', 'Bronzelo', 'Latonhorn'];
// Curva suave no começo (expoente 1,25) e um alívio nos 10 primeiros andares da Dificuldade 1, para os iniciais chegarem aos primeiros tickets
export function nivelDoAndar(dif, andar) { const [a, b] = TORRE.dificuldades[dif - 1].nivel; const t = (andar - 1) / 99; const nv = a + (b - a) * Math.pow(t, 1.25); return Math.max(1, Math.round(nv) - (dif === 1 && andar > 1 && andar <= 10 ? 1 : 0)); }
// Composição varia por andar (determinística): 2 a 6 inimigos (até 4 em campo + 2 na fila). Múltiplos de 10 têm chefe.
export function andar(dif, n) {
  const nv = nivelDoAndar(dif, n), qtd = Math.min(6, 2 + Math.floor((n - 1) / 20) + (n % 10 === 0 ? 1 : 0) + (dif - 1));
  const sem = (n * 7 + dif * 13) % POOL.length;
  const inimigos = Array.from({ length: qtd }, (_, i) => [POOL[(sem + i * 5) % POOL.length], Math.max(1, nv - (i % 3 === 2 ? 2 : 0))]);
  if (n % 10 === 0) inimigos[0] = [POOL[(sem + 3) % POOL.length], nv + 2, undefined, { chefe: true, bonus: { hp: 2.2, atk: 0.35, def: 0.3 } }];
  return { dif, n, nivel: nv, recomendado: nv, inimigos, arena: TORRE.arenas[dif - 1], marco: n % 10 === 0, diamantes: TORRE.diamantesPorAndar, doces: docesGraduaisAndar(n, 100) };
}
export const proximaRecompensa = (save, dif) => { const h = hwDe(save); const m = h.torre.maior[dif] || 0; const alvo = Math.min(100, (Math.floor(m / 10) + 1) * 10); return h.torre.pagos[`${dif}:${alvo}`] ? null : { andar: alvo, tickets: TORRE.ticketsPorMarco }; };
export const saldoTicketRapidaHalloween = (save) =>
  Math.max(0, Math.floor(Number(save?.idle?.hw?.torre?.tickets) || 0));

const avisoTorreCapitulo8 = () => ({
  ok: false, motivo: 'Conclua o capítulo 8 da Campanha Mini para liberar a Torre de Halloween.',
});

export function iniciarAndarHW(save, dif, n) {
  if (!halloweenCapitulo8Concluido(save)) return avisoTorreCapitulo8();
  const t = hwDe(save).torre;
  if (!Number.isInteger(dif) || dif < 1 || dif > TORRE.dificuldades.length || dif > t.liberada) {
    return { ok: false, motivo: 'Dificuldade bloqueada.' };
  }
  if (!Number.isInteger(n) || n < 1 || n > 100 || n > (t.maior[dif] || 0) + 1) {
    return { ok: false, motivo: 'Vença o andar anterior primeiro.' };
  }
  return { ok: true, andar: andar(dif, n), gastouTicket: false, ticketsRestantes: saldoTicketRapidaHalloween(save) };
}

export const xpAndarHalloween = (nivel, venceu = true) => venceu ? Math.round(40 + 12 * nivel) : 0;

// N91 — leitores dos buffs da Loja de Halloween (comprarLoja, tipo 'buff').
// bonusBuff devolve o bônus ativo de um efeito ('xp' | 'drop' | 'ouro') ou 0
// (sem buff, expirado ou malformado). Não apaga buff expirado: só leitura.
// O buff de ouro NÃO tem leitor aqui: nenhum caminho vivo do Halloween concede
// ouro (a Torre paga diamantes/doces/poção) — ver fix-lote-halloween-N91.
const msDe = (agora) => agora instanceof Date ? agora.getTime() : (Number(agora) || Date.now());
export function bonusBuff(save, efeito, agora = Date.now()) {
  const b = hwDe(save).buffsAtivos?.[efeito];
  if (typeof b !== 'object' || b === null) return 0;
  const pct = Number(b.bonusPct);
  if (!Number.isFinite(pct) || pct <= 0) return 0;
  if (!(Number(b.ateMs) > msDe(agora))) return 0;
  return Math.min(500, pct);
}
// XP da Torre com o buff de XP ativo (vitória manual e Batalha Rápida).
export const xpTorreComBuff = (save, nivel, venceu = true, agora = Date.now()) =>
  venceu ? Math.round(xpAndarHalloween(nivel, true) * (1 + bonusBuff(save, 'xp', agora) / 100)) : 0;

export function batalhaRapidaHalloween(save, dif, n, { rng = Math.random, agora = new Date(), acaoId = null } = {}) {
  if (!halloweenCapitulo8Concluido(save)) return avisoTorreCapitulo8();
  if (!eventoAtivo(agora)) return { ok: false, motivo: 'A Torre de Halloween não está em uma edição ativa.' };
  const ini = iniciarAndarHW(save, dif, n);
  if (!ini.ok) return ini;
  const t = hwDe(save).torre;
  const registros = t.rapidasPagas || {};
  if (acaoId && Object.hasOwn(registros, acaoId)) return { ok: false, jaPago: true, motivo: 'Esta batalha rápida já foi concluída.' };
  if (n > (Number(t.maior[dif]) || 0)) return { ok: false, motivo: 'Vença este andar antes de usar a Batalha Rápida.' };
  const saldo = saldoTicketRapidaHalloween(save);
  if (saldo < 1) return { ok: false, motivo: `Você precisa de 1 ${NOME_TICKET_RAPIDA_HALLOWEEN}.` };
  const membros = membrosFormacao(save.idle);
  if (!membros.length) return { ok: false, motivo: 'Coloque um Onírico na formação.' };
  const premios = vencerAndar(save, dif, n, rng, agora, { somenteRepeticao: true });
  if (!premios.ok) return premios;
  t.tickets = saldo - 1;
  if (acaoId) {
    t.rapidasPagas = registros;
    Object.defineProperty(registros, acaoId, { value: true, enumerable: true, configurable: true });
    const ids = Object.keys(registros);
    if (ids.length > 40) for (const id of ids.slice(0, ids.length - 40)) delete registros[id];
  }
  premios.xpFormacao = xpTorreComBuff(save, ini.andar.nivel, true, agora);
  for (const { m } of membros) aplicarXp(m, premios.xpFormacao);
  return { ok: true, rapida: true, premios, ticketsRestantes: t.tickets };
}
// Vitória: registra o andar e paga o marco junto, uma única vez (mesmo recarregando ou repetindo o andar)
export function vencerAndar(save, dif, n, rng = Math.random, agora = new Date(), { somenteRepeticao = false } = {}) {
  if (!halloweenCapitulo8Concluido(save)) return avisoTorreCapitulo8();
  const h = hwDe(save), t = h.torre;
  if (dif > t.liberada) return { ok: false, motivo: 'Dificuldade bloqueada.' };
  if (n > (t.maior[dif] || 0) + 1) return { ok: false, motivo: 'Vença o andar anterior primeiro.' };
  const chaveAndar = `${dif}:a:${n}`;
  t.andaresPagos ||= {};
  const primeiraVez = !somenteRepeticao && !t.andaresPagos[chaveAndar];
  if (!somenteRepeticao) t.maior[dif] = Math.max(t.maior[dif] || 0, n);
  const r = { ok: true, tickets: 0, diamantes: 0, doce: 0, pocao: null, liberou: null };
  if (primeiraVez) {
    t.andaresPagos[chaveAndar] = true;
    save.recompensas = save.recompensas || { gold: 0, diamantes: 0, xp: 0 };
    save.recompensas.diamantes = Math.max(0, Math.floor(Number(save.recompensas.diamantes) || 0)) + TORRE.diamantesPorAndar;
    r.diamantes = TORRE.diamantesPorAndar;
    const docesAndar = docesGraduaisAndar(n, 100);
    h.doces += docesAndar;
    r.doce += docesAndar;
  }
  const chave = `${dif}:${n}`;
  if (!somenteRepeticao && n % 10 === 0 && !t.pagos[chave]) { t.pagos[chave] = true; h.tickets += TORRE.ticketsPorMarco; r.tickets = TORRE.ticketsPorMarco; }
  if (!somenteRepeticao && n === 100 && dif < TORRE.dificuldades.length && t.liberada <= dif) { t.liberada = dif + 1; r.liberou = dif + 1; }
  r.doce += talvezDoce(save, 'andar', rng, agora);
  if (rng() < TORRE.chancePocao) { const id = dif >= 3 ? 'pocao_xp_g' : dif === 2 ? 'pocao_xp_m' : 'pocao_xp_p'; darPocao(save, id); r.pocao = id; }
  ganharXpPasse(save, 'torre', null, agora);
  for (const m of save.idle?.diarias?.itens || []) if (m?.tipo === 'batalhas' && !m.resgatada) m.progresso = Math.min(m.meta, m.progresso + 1); // N399 — item null não trava a vitória
  if (!somenteRepeticao) { t.dif = dif; t.andar = Math.min(100, n + 1); }
  return r;
}
