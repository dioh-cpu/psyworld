import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import {
  SEMANA_MS, SEMANAL_CFG, F4_SEMANAIS, F4_POR_ESPECIE, CALENDARIO_SEMANAL, ehLuzOuTrevas,
  MISSOES_EVENTO_SEMANAL, LOJA_EVENTO_POR_ID,
} from './regiao1-semanal-dados.js';
import * as S from './regiao1-semanal-regras.js';
import { registrarMarco } from './regiao1-missoes-regras.js';
import { invocar, poolBanner, saldoTicketsBanner, CATALOGO_BANNERS } from './regiao1-exp-regras.js';
import { rotacaoMissoesDe } from './regiao1-diarias-semanais-regras.js';
import { classeDaEspecie } from './regiao1-progressao.js';
import { sanitizarIdleProgressao } from './regiao1-estado.js';
import { chocarOvo } from './regiao1-idle.js';
import { avisosAcoes } from './regiao1-avisos-acoes.js';
import { PALETA_DA_FAMILIA } from './regiao1-brilhante.js';
import { ESPECIES, ELEMENTO_DA_ESPECIE, ESPECIES_EVENTO, validarCatalogo, repetidosNoCatalogo } from '../species.js';

const RAIZ = fileURLToPath(new URL('../../../', import.meta.url));
const SEMANA_1 = Date.parse('2026-12-03T00:00:00Z');
const meio = (n) => SEMANA_1 + (n - 1) * SEMANA_MS + 3.5 * 86_400_000; // meio da semana n do calendário
const liberado = (extra = {}) => ({
  idle: { campanhaMini: { capitulosConcluidos: { 8: true } }, exp: {}, equipe: [], ...extra },
  recompensas: { gold: 0, diamantes: 0, xp: 0 },
});
// rng constante: 0.01 sorteia Comum, o primeiro candidato e nunca Shiny (0,3%).
const rngComum = () => 0.01;
// 0.97 cai na faixa da F4 (96–100); o índice do candidato varia com a chamada.
const rngF4 = () => { let i = 0; return () => (i++ % 3 === 0 ? 0.97 : ((i * 0.37) % 1)); };

test('calendário: toda semana tem 3 F4, uma de Luz ou Trevas (alternando) e duas de elementos comuns', () => {
  assert.equal(CALENDARIO_SEMANAL.length, 8);
  const usadas = new Set(), elementosComuns = new Set();
  CALENDARIO_SEMANAL.forEach((semana, i) => {
    assert.equal(semana.length, 3, `semana ${i + 1}`);
    const fs = semana.map((nome) => F4_POR_ESPECIE[nome]);
    assert.ok(fs.every(Boolean), `semana ${i + 1} cita F4 fora da lista`);
    const lt = fs.filter((f) => ehLuzOuTrevas(f.elemento));
    assert.equal(lt.length, 1, `semana ${i + 1}: exatamente 1 de Luz ou Trevas`);
    assert.equal(lt[0].elemento, i % 2 === 0 ? 'luz' : 'trevas', `semana ${i + 1}: Luz e Trevas alternam`);
    for (const f of fs.filter((x) => !ehLuzOuTrevas(x.elemento))) {
      assert.notEqual(f.elemento, 'neutro');
      assert.ok(!elementosComuns.has(f.elemento), `elemento comum repetido no ciclo: ${f.elemento}`);
      elementosComuns.add(f.elemento);
    }
    assert.ok(new Set(fs.map((f) => f.colecao)).size >= 2, `semana ${i + 1} mistura coleções`);
    for (const f of fs) { assert.ok(!usadas.has(f.especie), `${f.especie} repetida`); usadas.add(f.especie); }
  });
  assert.equal(elementosComuns.size, 16);
  assert.equal(usadas.size, F4_SEMANAIS.length);
});

test('F4: arte publicada, espécie de evento registrada com elemento, classe, passiva e paleta Shiny', () => {
  assert.deepEqual(validarCatalogo(), []);
  assert.deepEqual(repetidosNoCatalogo(), []);
  for (const f of F4_SEMANAIS) {
    const arq = `${RAIZ}${f.arte}`;
    assert.ok(existsSync(arq) && statSync(arq).size > 20_000, `arte ausente: ${f.arte}`);
    const e = ESPECIES[f.especie];
    assert.ok(e, `${f.especie} fora do catálogo`);
    assert.equal(e.origem, 'evento');
    assert.equal(e.arte, f.arte);
    assert.equal(ELEMENTO_DA_ESPECIE[f.especie], f.elemento);
    assert.equal(classeDaEspecie(f.especie), f.classe);
    assert.equal(e.pureza, f.elemento === 'luz' ? 'luz' : f.elemento === 'trevas' ? 'trevas' : 'neutra');
    assert.ok(e.passiva?.nome, `${f.especie} sem passiva`);
    assert.ok(PALETA_DA_FAMILIA[f.especie], `${f.especie} sem paleta Shiny`);
    assert.ok(ESPECIES_EVENTO.includes(f.especie));
  }
  // F4 não entram no Banner Permanente nem nos convidados.
  const permanente = new Set(poolBanner().map((p) => p.especie));
  assert.ok(F4_SEMANAIS.every((f) => !permanente.has(f.especie)));
});

test('semana vira na quinta 00:00 UTC, junto com as missões semanais, e o ciclo de 8 recomeça', () => {
  const s1 = S.semanaDoCalendario(SEMANA_1);
  assert.equal(s1.numero, 1);
  assert.equal(s1.posicaoCiclo, 0);
  assert.deepEqual(s1.destaques.map((f) => f.especie), CALENDARIO_SEMANAL[0]);
  assert.equal(s1.luzTrevas.especie, CALENDARIO_SEMANAL[0][0]);
  assert.equal(s1.comuns.length, 2);
  assert.equal(new Date(s1.inicioMs).toISOString(), '2026-12-03T00:00:00.000Z');
  assert.equal(new Date(s1.fimMs).toISOString(), '2026-12-10T00:00:00.000Z');
  assert.equal(S.semanaDoCalendario(s1.fimMs - 1).id, s1.id);
  const s2 = S.semanaDoCalendario(s1.fimMs);
  assert.equal(s2.posicaoCiclo, 1);
  assert.deepEqual(s2.destaques.map((f) => f.especie), CALENDARIO_SEMANAL[1]);
  assert.deepEqual(S.proximaSemana(SEMANA_1 + 1000).destaques, s2.destaques);
  assert.equal(S.semanaDoCalendario(meio(9)).posicaoCiclo, 0);
  assert.equal(S.semanaDoCalendario(meio(9)).numero, 9);
  // Mesmo índice das missões semanais.
  const save = { idle: {} };
  assert.equal(rotacaoMissoesDe(save, meio(3)).semanal.semana, S.semanaDoCalendario(meio(3)).indice);
});

test('convidados: 6 comuns, 4 raras e 2 épicas do Permanente, fixos na semana e diferentes na seguinte', () => {
  const c1 = S.convidadosDaSemana(meio(1));
  const contar = (r) => c1.filter((p) => p.raridade === r).length;
  assert.deepEqual([contar('comum'), contar('rara'), contar('epica')], [6, 4, 2]);
  assert.ok(c1.every((p) => !p.inicial && !ehLuzOuTrevas(p.elemento)));
  assert.equal(new Set(c1.map((p) => p.especie)).size, c1.length);
  assert.deepEqual(S.convidadosDaSemana(meio(1) + 3600_000).map((p) => p.especie), c1.map((p) => p.especie));
  assert.notDeepEqual(S.convidadosDaSemana(meio(2)).map((p) => p.especie), c1.map((p) => p.especie));
});

test('banner: fechado antes do capítulo 8, sem gastar ticket', () => {
  const save = { idle: { campanhaMini: { capitulosConcluidos: { 7: true } }, exp: { ticketsSemanais: 10 }, equipe: [] } };
  const r = S.invocarSemanal(save, 1, rngComum, meio(1));
  assert.equal(r.ok, false);
  assert.equal(r.bloqueado, true);
  assert.equal(save.idle.exp.ticketsSemanais, 10);
  assert.equal(save.idle.equipe.length, 0);
});

test('banner: sem tickets não invoca; usa a carteira semanal e depois os tickets por banner', () => {
  const save = liberado({ exp: { ticketsSemanais: 1, ticketsPorBanner: { semanal: 10 } } });
  assert.equal(saldoTicketsBanner(save, 'semanal'), 11);
  assert.equal(S.invocarSemanal(liberado(), 1, rngComum, meio(1)).ok, false);
  const r = S.invocarSemanal(save, 10, rngComum, meio(1));
  assert.equal(r.ok, true);
  assert.equal(r.resultados.length, 10);
  assert.equal(save.idle.exp.ticketsSemanais, 0);
  assert.equal(save.idle.exp.ticketsPorBanner.semanal, 1);
  assert.equal(saldoTicketsBanner(save, 'semanal'), 1);
  assert.equal(S.invocarSemanal(save, 10, rngComum, meio(1)).ok, false);
  assert.equal(saldoTicketsBanner(save, 'semanal'), 1);
});

test('banner: T5 sempre é uma das 3 F4 da semana; o resto vem dos convidados', () => {
  const save = liberado({ exp: { ticketsSemanais: 400 } });
  const semana = S.semanaDoCalendario(meio(2));
  const destaques = new Set(semana.destaques.map((f) => f.especie));
  const convidados = new Map(S.convidadosDaSemana(meio(2)).map((p) => [p.especie, p]));
  const vistos = new Set();
  for (let i = 0; i < 20; i++) {
    const r = S.invocarSemanal(save, 10, rngF4(), meio(2));
    for (const x of r.resultados) {
      if (x.tier === 5) { assert.ok(destaques.has(x.especie), x.especie); vistos.add(x.especie); }
      else assert.equal(convidados.get(x.especie)?.raridade, x.raridade, x.especie);
    }
  }
  assert.equal(vistos.size, 3, 'as 3 F4 saem');
  const equipe = save.idle.equipe;
  assert.equal(new Set(equipe.map((m) => m.uid)).size, equipe.length);
  const f4 = equipe.find((m) => destaques.has(m.especie));
  assert.deepEqual([f4.tier, f4.raridade, f4.origem, f4.fonteBanner, f4.semanaBanner], [5, 5, 'banner', 'semanal', semana.indice]);
  assert.equal(CATALOGO_BANNERS.semanal.chanceT5Pct, SEMANAL_CFG.chanceT5Pct);
});

test('banner: garantias 10 (T3), 30 (T4) e 50 (F4) contam na semana e zeram quando ela vira', () => {
  const save = liberado({ exp: { ticketsSemanais: 60 } });
  const lote = [];
  for (let i = 0; i < 5; i++) lote.push(...S.invocarSemanal(save, 10, rngComum, meio(1)).resultados);
  assert.equal(lote[8].tier, 1);
  assert.deepEqual([lote[9].tier, lote[9].garantia], [3, 'rara']);
  assert.deepEqual([lote[29].tier, lote[29].garantia], [4, 'epica']);
  assert.deepEqual([lote[49].tier, lote[49].garantia], [5, 'lendaria']);
  assert.ok(S.semanaDoCalendario(meio(1)).destaques.some((f) => f.especie === lote[49].especie));
  S.invocarSemanal(save, 1, rngComum, meio(1));
  assert.deepEqual(S.proximasGarantiasSemanal(save, meio(1)), { rara: 9, epica: 29, lendaria: 49 });
  // Semana seguinte: contadores e evento zeram; o total segue para os uid.
  S.invocarSemanal(save, 1, rngComum, meio(2));
  const s = save.idle.semanal;
  assert.equal(s.semana, S.semanaDoCalendario(meio(2)).indice);
  assert.equal(s.puxadas, 1);
  assert.equal(s.total, 52);
  assert.deepEqual(S.proximasGarantiasSemanal(save, meio(2)), { rara: 9, epica: 29, lendaria: 49 });
});

test('evento: marcos de Mini, Torres, Calabouços e invocações rendem progresso só com o banner liberado', () => {
  const fechado = { idle: { campanhaMini: { capitulosConcluidos: {} }, exp: {} } };
  registrarMarco(fechado, 'campanha_fase', { faseId: '3-1', agoraMs: meio(1) });
  assert.equal(fechado.idle.semanal, undefined);

  const save = liberado({ exp: { tickets: 5 } });
  for (let i = 0; i < 5; i++) registrarMarco(save, 'campanha_fase', { faseId: '9-1', agoraMs: meio(1) });
  registrarMarco(save, 'torre_elemental', { andar: 4, agoraMs: meio(1) });
  registrarMarco(save, 'torre_unica', { andar: 2, agoraMs: meio(1) });
  registrarMarco(save, 'calabouco', { calabouco: 'x', nivel: 1, qtd: 1, agoraMs: meio(1) });
  registrarMarco(save, 'reliquia_reforco', { nivel: 3, agoraMs: meio(1) });
  const p = S.lerSemanal(save, meio(1)).evento.progresso;
  assert.deepEqual({ ...p }, { campanha_fase: 5, torre: 2, calabouco: 1 });
  // Invocação do Permanente passa pelo mesmo marco.
  const agora = Date.now();
  invocar(save, rngComum, agora);
  assert.equal(S.lerSemanal(save, agora).evento.progresso.invocacao, 1);
});

test('evento: cada missão paga os selos uma vez por semana e só com a meta cumprida', () => {
  const save = liberado();
  for (let i = 0; i < 2; i++) registrarMarco(save, 'campanha_fase', { faseId: '9-1', agoraMs: meio(1) });
  assert.equal(S.coletarMissaoEventoSemanal(save, 'es_mini_5', meio(1)).ok, false);
  const r = S.coletarMissaoEventoSemanal(save, 'es_mini_2', meio(1));
  assert.deepEqual([r.ok, r.selos, r.saldo], [true, 40, 40]);
  assert.equal(S.coletarMissaoEventoSemanal(save, 'es_mini_2', meio(1)).jaColetada, true);
  assert.equal(S.coletarMissaoEventoSemanal(save, 'nao_existe', meio(1)).ok, false);
  const lista = S.listarMissoesEventoSemanal(save, meio(1));
  assert.equal(lista.find((m) => m.id === 'es_mini_2').coletada, true);
  assert.equal(lista.find((m) => m.id === 'es_mini_5').progresso, 2);
  // Semana nova: selos, progresso e coletas zeram.
  assert.deepEqual(S.lerSemanal(save, meio(2)).evento, { selos: 0, progresso: {}, coletadas: {}, compras: {} });
  registrarMarco(save, 'campanha_fase', { faseId: '9-1', agoraMs: meio(2) });
  assert.equal(S.semanalDe(save, meio(2)).evento.selos, 0);
});

test('evento: a semana dá selos para o Ovo F4 com uma rotina moderada', () => {
  assert.equal(S.selosTotaisDaSemana(), MISSOES_EVENTO_SEMANAL.reduce((a, m) => a + m.selos, 0));
  assert.ok(S.selosTotaisDaSemana() >= LOJA_EVENTO_POR_ID.ovo_f4.custo);
  const save = liberado();
  const marcar = (tipo, n, dados = {}) => { for (let i = 0; i < n; i++) registrarMarco(save, tipo, { ...dados, agoraMs: meio(1) }); };
  marcar('campanha_fase', 10, { faseId: '9-2' });
  marcar('torre_elemental', 7, { andar: 1 });
  marcar('calabouco', 5, { calabouco: 'x', nivel: 1 });
  marcar('invocacao', 30);
  const r = S.coletarTodasMissoesEventoSemanal(save, meio(1));
  assert.ok(r.saldo >= LOJA_EVENTO_POR_ID.ovo_f4.custo, `saldo ${r.saldo}`);
});

test('loja: Ovo F4 só das 2 F4 de elemento comum, 1 por semana, e choca T5 na hora', () => {
  const save = liberado();
  const semana = S.semanaDoCalendario(meio(1));
  S.semanalDe(save, meio(1)).evento.selos = 1000;
  assert.match(S.comprarOvoF4Semanal(save, semana.luzTrevas.especie, meio(1)).motivo, /só no Banner Semanal/);
  assert.equal(S.comprarOvoF4Semanal(save, CALENDARIO_SEMANAL[3][1], meio(1)).ok, false); // F4 de outra semana
  assert.equal(S.lerSemanal(save, meio(1)).evento.selos, 1000);
  const escolha = semana.comuns[1].especie;
  const r = S.comprarOvoF4Semanal(save, escolha, meio(1));
  assert.equal(r.ok, true);
  assert.equal(r.saldo, 1000 - LOJA_EVENTO_POR_ID.ovo_f4.custo);
  assert.deepEqual(save.idle.mochila.ovos.map((o) => [o.especie, o.tier, o.evento]), [[escolha, 5, semana.id]]);
  assert.equal(S.comprarOvoF4Semanal(save, semana.comuns[0].especie, meio(1)).esgotado, true);
  const chocado = chocarOvo(save, save.idle.mochila.ovos.shift(), () => 0.5);
  assert.equal(chocado.ok, true);
  assert.deepEqual([chocado.onirico.especie, chocado.onirico.tier, chocado.onirico.raridade], [escolha, 5, 5]);
  // Semana seguinte libera outro ovo.
  S.semanalDe(save, meio(2)).evento.selos = 500;
  assert.equal(S.comprarOvoF4Semanal(save, S.semanaDoCalendario(meio(2)).comuns[0].especie, meio(2)).ok, true);
});

test('loja: sem selos não compra; ticket semanal até 3 por semana', () => {
  const save = liberado();
  const semana = S.semanaDoCalendario(meio(1));
  assert.match(S.comprarOvoF4Semanal(save, semana.comuns[0].especie, meio(1)).motivo, /Faltam selos/);
  S.semanalDe(save, meio(1)).evento.selos = 400;
  for (let i = 1; i <= 3; i++) {
    const r = S.comprarLojaEventoSemanal(save, 'ticket_semanal', { agora: meio(1) });
    assert.equal(r.ok, true);
    assert.equal(r.tickets, i);
  }
  assert.equal(S.comprarTicketEventoSemanal(save, meio(1)).esgotado, true);
  assert.equal(S.lerSemanal(save, meio(1)).evento.selos, 400 - 3 * LOJA_EVENTO_POR_ID.ticket_semanal.custo);
  assert.equal(S.comprarLojaEventoSemanal(save, 'nada', { agora: meio(1) }).ok, false);
  assert.equal(S.comprarTicketEventoSemanal({ idle: { exp: {} } }, meio(1)).bloqueado, true);
});

test('save: o estado semanal atravessa o sanitizador e os avisos não alteram o save', () => {
  const save = liberado({ exp: { ticketsSemanais: 3 } });
  S.invocarSemanal(save, 1, rngComum, meio(1));
  registrarMarco(save, 'calabouco', { calabouco: 'x', nivel: 1, agoraMs: meio(1) });
  const limpo = sanitizarIdleProgressao(JSON.parse(JSON.stringify(save.idle)));
  assert.deepEqual(limpo.semanal, JSON.parse(JSON.stringify(save.idle.semanal)));
  const sujo = sanitizarIdleProgressao({ semanal: { semana: '9', puxadas: -4, garantias: { lendaria: 999 }, historico: 'x', evento: { selos: -1, progresso: { torre: 'a' }, compras: [] } } });
  assert.deepEqual(sujo.semanal, { semana: 9, puxadas: 0, garantias: { rara: 0, epica: 0, lendaria: SEMANAL_CFG.garantias.lendaria }, total: 0, historico: [], evento: { selos: 0, progresso: {}, coletadas: {}, compras: {} } });
  assert.equal(sanitizarIdleProgressao({ semanal: [] }).semanal, undefined);

  const antes = structuredClone(save);
  const a = avisosAcoes(save, meio(2));
  assert.deepEqual(a.semanal, { banner: true, evento: false });
  assert.deepEqual(save, antes);
  assert.deepEqual(S.avisoSemanal({ idle: { exp: { ticketsSemanais: 5 } } }, meio(1)), { banner: false, evento: false });
});
