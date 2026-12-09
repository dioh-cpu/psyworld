import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { criarEstadoInicial } from './regiao1-estado.js';
import {
  garantirEstadoIdle,
  avancarDiaria,
  resgatarDiaria,
} from './regiao1-idle.js';
import { passeDe, ganharXpPasse, cotaLiberada, edicaoDe } from './regiao1-passe-regras.js';
import * as H from './regiao1-halloween-regras.js';

// Lote Diárias: N399, N421, N437 (regiao1-idle.js, regiao1-halloween-regras.js,
// regiao1-ui-idle.js, regiao1-passe-regras.js). Mesma regra do N265 (sanitizar
// diarias.itens): o sanitizador de load já filtra null (regiao1-estado.js:679),
// mas os consumidores em nível de função ainda lançam — o fix tolera o item
// null/corrompido em cada sítio, como o N407 fez em registrarMarco.
// N406 foi RETIRADO do lote: conflito por arquivo com o PR #601 aberto
// (regiao1-fusao-regras.js) — segue aberto, retoma quando o #601 mesclar/fechar.

const T0 = Date.UTC(2026, 11, 8, 9, 0, 0);
const dia = (ano, mes1, d) => new Date(ano, mes1 - 1, d, 12, 0, 0);
const DMS = dia(2026, 12, 28).getTime(); // fim de dezembro: cota liberada ~nv. 100

test('N421: avancarDiaria com elemento null em diarias.itens não lança e avança a válida', () => {
  const s = criarEstadoInicial();
  const idle = garantirEstadoIdle(s, T0);
  idle.diarias.itens = [null, { id: 'dm_abates_3', tipo: 'abates', meta: 3, progresso: 1, resgatada: false }];
  let mudou;
  assert.doesNotThrow(() => { mudou = avancarDiaria(idle, 'abates', 1); });
  assert.equal(mudou, true);
  assert.equal(idle.diarias.itens[1].progresso, 2, 'a diária válida avança; o null é ignorado');
});

test('N421: avancarDiaria com só null retorna false sem lançar', () => {
  const s = criarEstadoInicial();
  const idle = garantirEstadoIdle(s, T0);
  idle.diarias.itens = [null];
  assert.equal(avancarDiaria(idle, 'abates', 1), false);
});

test('N421: avanço normal continua igual (controle)', () => {
  const s = criarEstadoInicial();
  const idle = garantirEstadoIdle(s, T0);
  idle.diarias.itens = [{ id: 'dm_abates_3', tipo: 'abates', meta: 3, progresso: 0, resgatada: false }];
  assert.equal(avancarDiaria(idle, 'abates', 2), true);
  assert.equal(idle.diarias.itens[0].progresso, 2);
});

test('N399: vencerAndar com elemento null em diarias.itens não lança e conclui o andar', () => {
  const s = { quests: {}, recompensas: { gold: 0, diamantes: 5000 }, idle: { campanhaMini: { capitulosConcluidos: { 8: true } }, equipe: [{ especie: 'Noctarn', nivel: 5, xp: 0 }], jogador: { xp: 0 } } };
  const h = H.hwDe(s);
  s.idle.diarias = { dia: 1, modelo: 'reputacao', marcosResgatados: {}, itens: [null, { id: 'dm_batalhas_3', tipo: 'batalhas', meta: 3, progresso: 0, resgatada: false }] };
  let r;
  assert.doesNotThrow(() => { r = H.vencerAndar(s, 1, 1, () => 0.99); });
  assert.equal(r.ok, true, 'o andar é concluído');
  assert.equal(r.diamantes, 10, 'prêmio do andar pago (TORRE.diamantesPorAndar)');
  assert.equal(h.torre.dif, 1, 'a torre avança para o próximo andar');
  assert.equal(h.torre.andar, 2);
  assert.equal(s.idle.diarias.itens[1].progresso, 1, 'a diária válida avança; o null é ignorado');
});

test('N399: render de Diárias ignora item null/corrompido em vez de lançar (teste de fonte)', () => {
  // O render vive dentro de criarControladorIdleUI (DOM); o teste comportamental
  // em Node exigiria stub de documento inteiro — precedente do lote Reforço e do
  // N61: teste de fonte. Falha no HEAD (map direto) e passa com o fix.
  const src = readFileSync(new URL('./regiao1-ui-idle.js', import.meta.url), 'utf8');
  const linha = src.split('\n').find((l) => l.includes('idle.diarias.itens'));
  assert.ok(linha, 'render de Diárias existe');
  assert.match(linha, /\.filter\(/, 'itens passam por filtro antes do map');
  assert.match(linha, /\.map\(\(m\)/, 'itens ainda renderizam com map');
  assert.doesNotMatch(linha, /idle\.diarias\.itens\.map\(/, 'o map direto sem filtro não existe mais');
});

test('N437: ganharXpPasse com quanto não-numérico soma 0 e NÃO zera o XP acumulado', () => {
  const s = criarEstadoInicial();
  garantirEstadoIdle(s, DMS);
  const p = passeDe(s, DMS);
  p.xp = 5000;
  const r = ganharXpPasse(s.idle, 'missao', 'x', DMS);
  assert.equal(r.ganho, 0);
  assert.equal(r.descartado, 0);
  assert.equal(p.xp, 5000, 'os 5000 XP acumulados continuam intactos');
});

test('N437: ganharXpPasse com quanto numérico e string numérica continua igual (controle)', () => {
  const s = criarEstadoInicial();
  garantirEstadoIdle(s, DMS);
  const p = passeDe(s, DMS);
  p.xp = 5000;
  assert.equal(ganharXpPasse(s.idle, 'missao', 10, DMS).ganho, 10);
  assert.equal(p.xp, 5010);
  assert.equal(ganharXpPasse(s.idle, 'missao', '5', DMS).ganho, 5);
  assert.equal(p.xp, 5015);
});

test('N437: resgatarDiaria legada com xpPasse string paga o gold sem zerar o XP do Passe', () => {
  const s = criarEstadoInicial();
  const idle = garantirEstadoIdle(s, DMS);
  const p = passeDe(s, DMS);
  p.xp = 5000;
  // Item próprio (id fora do POOL_MISSOES_DIARIAS) para migrarMissoesCaptura
  // não reconstruir o item dentro de resgatarDiaria e perder o xpPasse 'x'.
  idle.diarias.itens = [{ id: 'dm_legado_n437', titulo: 'Legado', tipo: 'abates', meta: 1, progresso: 1, painel: '', acaoRotulo: 'Ir caçar', gold: 100, xpPasse: 'x', resgatada: false }];
  idle.diarias.modelo = undefined; // save legado: resgate direto (regra N312)
  const gold0 = s.recompensas.gold;
  const r = resgatarDiaria(s, 'dm_legado_n437', DMS);
  assert.ok(r, 'missão completa é resgatável');
  assert.equal(r.resgatada, true);
  assert.equal(s.recompensas.gold - gold0, 100, 'gold da missão pago');
  assert.equal(p.xp, 5000, 'XP do Passe intacto após o resgate com xpPasse string');
});


test('o aviso do resgate diário legado informa o XP efetivamente creditado quando a cota limita o ganho', () => {
  const s = criarEstadoInicial();
  const idle = garantirEstadoIdle(s, DMS);
  const p = passeDe(s, DMS);
  const cota = cotaLiberada(edicaoDe(DMS));
  p.xp = cota - 2;
  idle.diarias.modelo = undefined;
  idle.diarias.itens = [{ id: 'dm_legado_recibo', titulo: 'Legado', tipo: 'abates', meta: 1, progresso: 1, gold: 100, xpPasse: 150, resgatada: false }];
  const antes = s.recompensas.gold;
  const r = resgatarDiaria(s, 'dm_legado_recibo', DMS);
  assert.equal(r.xpPasse, 2);
  assert.equal(p.xp, cota);
  assert.equal(r.gold, 100);
  assert.equal(s.recompensas.gold - antes, 100);
  assert.equal(idle.diarias.itens[0].xpPasse, 150);
  assert.equal(resgatarDiaria(s, 'dm_legado_recibo', DMS), null);
});
