// Lote missoes-marcos: N32 (bolsa cheia consome o marco), N346 (relíquia
// sempre de Fogo), N407 (elemento null em diarias.itens), N434 (poção com
// hw.pocoes corrompido). Cada teste falha no HEAD ba5e5fbb e passa após o fix.
import test from 'node:test';
import assert from 'node:assert/strict';
import { coletarMarco, registrarMarco, missoesDe } from './regiao1-missoes-regras.js';
import { criarEstadoInicial } from './regiao1-estado.js';
import { garantirEstadoIdle } from './regiao1-idle.js';
import { concederReliquia, reliquiasDe } from './regiao1-reliquias-regras.js';
import { expDe } from './regiao1-exp-regras.js';
import { hwDe } from './regiao1-halloween-regras.js';

const novoSave = () => {
  const s = criarEstadoInicial();
  garantirEstadoIdle(s, 10_000_000);
  s.idle.equipe = [
    { uid: 'u0', especie: 'Brasinha', nivel: 100, xp: 0, tier: 4, estrelas: 6 },
    { uid: 'u1', especie: 'Gotalume', nivel: 100, xp: 0, tier: 4, estrelas: 2 },
    { uid: 'u2', especie: 'Sementil', nivel: 100, xp: 0, tier: 4, estrelas: 1 },
  ];
  s.idle.formacao = ['u0', 'u1', 'u2', null];
  return s;
};

function encherBolsa(s) {
  const rel = reliquiasDe(s);
  for (let i = 0; i < 200; i++) assert.ok(concederReliquia(s, { elemento: 'agua' }).ok);
  assert.equal(rel.bolsa.length, 200);
  return rel;
}

test('N32: marco com prêmio de relíquia e bolsa cheia NÃO consome o marco', () => {
  const s = novoSave();
  encherBolsa(s);
  for (let i = 0; i < 10; i++) registrarMarco(s, 'calabouco', { calabouco: 'forja-rubra', nivel: 13 });
  const diamAntes = s.recompensas.diamantes;
  const r = coletarMarco(s, 'marco_cal_forja-rubra_10');
  assert.equal(r.ok, false);
  assert.equal(r.lotada, true);
  assert.match(r.motivo || '', /Bolsa de relíquias/);
  assert.equal(missoesDe(s).marcosColetados['marco_cal_forja-rubra_10'], undefined);
  assert.equal(s.recompensas.diamantes, diamAntes); // nada creditado na tentativa falha
  // Libera 1 vaga: o retry entrega tudo, uma única vez.
  reliquiasDe(s).bolsa.pop();
  const r2 = coletarMarco(s, 'marco_cal_forja-rubra_10');
  assert.equal(r2.ok, true);
  assert.equal(r2.premio.reliquia?.raridade, 'rara');
  assert.equal(s.recompensas.diamantes, diamAntes + 30);
  assert.equal(coletarMarco(s, 'marco_cal_forja-rubra_10').jaColetado, true);
  assert.equal(s.recompensas.diamantes, diamAntes + 30); // sem duplicar
});

test('N346: marco de calabouço paga a relíquia com elemento do calabouço', () => {
  const s = novoSave();
  for (let i = 0; i < 10; i++) registrarMarco(s, 'calabouco', { calabouco: 'gruta-mares', nivel: 1 });
  for (let i = 0; i < 10; i++) registrarMarco(s, 'calabouco', { calabouco: 'mina-profunda', nivel: 1 });
  registrarMarco(s, 'calabouco', { calabouco: 'forja-rubra', nivel: 10 });
  registrarMarco(s, 'calabouco', { calabouco: 'forja-rubra', nivel: 13 });
  // Gruta das Marés: elementos ['agua','voador'] — rng 0 sorteia o 1º, 0.99 o 2º.
  assert.equal(coletarMarco(s, 'marco_cal_gruta-mares_10', () => 0).premio.reliquia.elemento, 'agua');
  const s2 = novoSave();
  for (let i = 0; i < 10; i++) registrarMarco(s2, 'calabouco', { calabouco: 'gruta-mares', nivel: 1 });
  assert.equal(coletarMarco(s2, 'marco_cal_gruta-mares_10', () => 0.99).premio.reliquia.elemento, 'voador');
  // Mina Profunda: ['terra','pedra','aco'] — rng 0.99 sorteia 'aco'.
  assert.equal(coletarMarco(s, 'marco_cal_mina-profunda_10', () => 0.99).premio.reliquia.elemento, 'aco');
  // Marcos de nível não têm calabouço no catálogo: default 'fogo' preservado.
  assert.equal(coletarMarco(s, 'marco_cal_nv10').premio.reliquia.elemento, 'fogo');
  assert.equal(coletarMarco(s, 'marco_cal_nv13').premio.reliquia.elemento, 'fogo');
});

test('N407: elemento null em diarias.itens não quebra registrarMarco', () => {
  const s = novoSave();
  s.idle.diarias = { itens: [null, { tipo: 'calaboucos', meta: 5, progresso: 0, resgatada: false }] };
  assert.doesNotThrow(() => registrarMarco(s, 'calabouco', { calabouco: 'forja-rubra', nivel: 1 }));
  assert.equal(missoesDe(s).progresso['calabouco:forja-rubra'], 1);
  assert.equal(s.idle.diarias.itens[1].progresso, 1);
  assert.doesNotThrow(() => registrarMarco(s, 'calabouco', { calabouco: 'forja-rubra', nivel: 1 }));
  assert.equal(s.idle.diarias.itens[1].progresso, 2);
});

test('N434: marco com poção e hw.pocoes corrompido credita as poções', () => {
  const s = novoSave();
  s.idle.hw = { pocoes: 'x' };
  const diamAntes = s.recompensas.diamantes;
  const r = coletarMarco(s, 'marco_3_nv_20');
  assert.equal(r.ok, true);
  assert.equal(r.premio.pocao_xp_p, 2);
  assert.equal(r.premio.diamantes, 40);
  assert.equal(s.recompensas.diamantes, diamAntes + 40);
  assert.equal(typeof hwDe(s).pocoes, 'object');
  assert.equal(hwDe(s).pocoes.pocao_xp_p, 2);
  assert.equal(missoesDe(s).marcosColetados.marco_3_nv_20, true);
});

test('N434 (ramo tickets): marco com idle.exp corrompido credita o ticket', () => {
  const s = novoSave();
  const ticketsAntes = expDe(s).tickets || 0;
  s.idle.exp = 'x';
  const r = coletarMarco(s, 'marco_6_estrelas');
  assert.equal(r.ok, true);
  assert.equal(r.premio.ticketsPermanentes, 1);
  assert.equal(expDe(s).tickets, ticketsAntes + 1);
  assert.equal(missoesDe(s).marcosColetados.marco_6_estrelas, true);
});
