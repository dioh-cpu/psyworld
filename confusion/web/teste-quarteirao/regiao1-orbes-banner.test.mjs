import test from 'node:test';
import assert from 'node:assert/strict';
import { invocarSemanalNebulimperatriz } from './regiao1-banner-semanal-nebulimperatriz-regras.js';
import { invocarHW } from './regiao1-halloween-regras.js';
import { EDICAO } from './regiao1-halloween-dados.js';
import { consumirOrbeBanner, saldoOrbeBanner } from './regiao1-orbes-banner.js';
import { serializarEstado, desserializarEstado } from './regiao1-estado.js';

function saveNovo() {
  return { idle: { campanhaMini: { capitulosConcluidos: { 8: true } }, equipe: [],
    exp: { ticketsSemanais: 10 }, hw: { tickets: 10 } }, recompensas: { diamantes: 0, gold: 0, xp: 0 } };
}
const removerBonus = ({ orbeGanho, ...d }) => d;
test('lote semanal tem dez rolagens bônus e não muda o prêmio ou a garantia', () => {
  const s = saveNovo(), controle = saveNovo();
  const t = Date.UTC(2026, 11, 9);
  let chamadas = 0;
  const com = invocarSemanalNebulimperatriz(s, 10, () => 0.42, t, () => (++chamadas <= 2 ? 0.00999 : 0.01));
  const sem = invocarSemanalNebulimperatriz(controle, 10, () => 0.42, t, () => 0.01);
  assert.equal(chamadas, 10);
  assert.equal(com.orbesGanhos, 2);
  assert.equal(sem.orbesGanhos, 0);
  assert.equal(saldoOrbeBanner(s, 'semanal'), 2);
  assert.equal(saldoOrbeBanner(s, 'sazonal'), 0);
  assert.deepEqual(com.resultados.map(removerBonus), sem.resultados);
  assert.deepEqual(com.resumo, sem.resumo);
  assert.equal(s.idle.exp.ticketsSemanais, controle.idle.exp.ticketsSemanais);
});
test('sazonal usa carteira separada e só sorteia depois de uma invocação paga com ticket do jogo', () => {
  const s = saveNovo();
  let chamadas = 0;
  const rodar = () => { chamadas++; return 0; };
  const r = invocarHW(s, 1, () => 0.42, EDICAO, rodar);
  assert.equal(r.orbesGanhos, 1);
  assert.equal(saldoOrbeBanner(s, 'semanal'), 0);
  assert.equal(saldoOrbeBanner(s, 'sazonal'), 1);
  const salvo = desserializarEstado(serializarEstado(s));
  assert.equal(saldoOrbeBanner(salvo, 'sazonal'), 1);
  assert.equal(consumirOrbeBanner(salvo, 'semanal'), false);
  assert.equal(consumirOrbeBanner(salvo, 'sazonal'), true);
  assert.equal(consumirOrbeBanner(salvo, 'sazonal'), false);
  assert.equal(invocarHW(s, 10, () => 0.42, EDICAO, rodar).ok, false);
  assert.equal(chamadas, 1);
});
