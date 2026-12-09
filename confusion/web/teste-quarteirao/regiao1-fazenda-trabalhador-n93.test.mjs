import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFileSync } from 'node:fs';
import { criarEstadoInicial, serializarEstado, desserializarEstado } from './regiao1-estado.js';
import { avancarFab, definirTrabalhadorMiniFazenda, fabEstado, trabalhadoresMiniFazenda } from './regiao1-exp-regras.js';

const HORA = 3_600_000;
const t = Date.UTC(2026, 11, 1);
function novo() {
  const s = criarEstadoInicial();
  s.idle = { exp: { fazenda: true }, equipe: [{ especie: 'Brasinha', nivel: 5, uid: 'real' }], formacao: ['real', null, null, null] };
  fabEstado(s).estruturas.cur = { tipo: 'curral', nivel: 1 };
  return s;
}
test('N93: produção antes da designação conserva a taxa base; após a designação usa bônus existente', () => {
  const s = novo();
  avancarFab(s, t);
  assert.equal(definirTrabalhadorMiniFazenda(s, 'cur', 'real', t + HORA).alterou, true);
  assert.equal(fabEstado(s).gestao.producao.cur.acum, 12);
  avancarFab(s, t + 2 * HORA);
  assert.ok(Math.abs(fabEstado(s).gestao.producao.cur.acum - 25.2) < 1.e-8);
  const rec = desserializarEstado(serializarEstado(s));
  assert.equal(fabEstado(rec).trabalho.cur, 'real');
  assert.equal(rec.idle.formacao[0], 'real', 'trabalho não tira o aliado do combate');
  assert.equal(definirTrabalhadorMiniFazenda(rec, 'cur', '', t + 2 * HORA).alterou, true);
  assert.equal(fabEstado(rec).trabalho.cur, undefined);
  avancarFab(rec, t + 3 * HORA);
  assert.ok(Math.abs(fabEstado(rec).gestao.producao.cur.acum - 37.2) < 1.e-8);
});
test('N93: rejeita unidade desconhecida, posto inexistente ou não construído e Fazenda bloqueada', () => {
  const s = novo();
  assert.equal(trabalhadoresMiniFazenda(s).length, 1);
  assert.equal(definirTrabalhadorMiniFazenda(s, 'cur', 'falso', t).ok, false);
  assert.equal(definirTrabalhadorMiniFazenda(s, '__proto__', 'real', t).ok, false);
  assert.equal(definirTrabalhadorMiniFazenda(s, 'api', 'real', t).ok, false);
  s.idle.exp.fazenda = false;
  assert.equal(definirTrabalhadorMiniFazenda(s, 'cur', 'real', t).ok, false);
  assert.deepEqual(fabEstado(s).trabalho, {});
});
test('N93: seletor existente na Mini Fazenda da Mochila encaminha escolha à regra', () => {
  const ler = nome => readFileSync(new URL(nome, import.meta.url), 'utf8');
  assert.match(ler('./regiao1-expansao.js'), /data-fazenda-trabalhador[\s\S]*data-fazenda-designar/);
  assert.match(ler('./regiao1-expansao.js'), /R\.definirTrabalhadorMiniFazenda\(save\(\), d\.fazendaDesignar, d\.fazendaUid\)/);
  assert.match(ler('./regiao1-ui-idle.js'), /fazendaUid: alvo\.closest\('\[data-fazenda-posto\]'\)/);
});
