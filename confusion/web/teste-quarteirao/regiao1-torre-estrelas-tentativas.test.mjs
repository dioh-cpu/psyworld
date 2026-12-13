import test from 'node:test';
import assert from 'node:assert/strict';
import {
  iniciarAndarTorreEstrelas, concluirAndarTorreEstrelas, tentativasRestantesTorreEstrelas,
} from './regiao1-torre-estrelas-regras.js';

const DIA = 86_400_000, agora = 10 * DIA, vencido = { venceu: true };
const novo = () => ({ idle: { equipe: [], formacao: [null, null, null, null] }, recompensas: { gold: 0, xp: 0, diamantes: 0 } });
const restantes = (s, t = agora) => tentativasRestantesTorreEstrelas(s, 1, t);
function iniciar(s, id, t = agora) {
  const r = iniciarAndarTorreEstrelas(s, 1, 1, { agoraMs: t, batalhaId: id });
  assert.equal(r.ok, true);
  assert.equal(r.tentativasRestantes, restantes(s, t));
  return r.batalhaId;
}
const concluir = (s, batalhaId, resultado = vencido, agoraMs = agora) =>
  concluirAndarTorreEstrelas(s, 1, 1, resultado, { batalhaId, agoraMs, rng: () => 0.99 });

test('abrir, perder, fugir e interromper não gastam nenhuma tentativa', () => {
  const s = novo();
  for (let i = 0; i < 12; i++) {
    const id = iniciar(s, `loss-${i}`);
    assert.equal(concluir(s, id, i % 2 ? { fim: 'derrota' } : { venceu: false }).venceu, false);
  }
  iniciar(s, 'interrompida');
  const reaberto = JSON.parse(JSON.stringify(s));
  iniciar(reaberto, 'apos-reload');
  assert.equal(restantes(reaberto), 10);
  assert.equal(reaberto.recompensas.gold, 0);
});

test('cada vitória cobra uma vez; ID repetido não paga nem no dia seguinte', () => {
  const s = novo(), id = iniciar(s, 'vit-1');
  assert.equal(concluir(s, id).venceu, true);
  assert.equal(restantes(s), 9);
  const gold = s.recompensas.gold;
  assert.equal(concluir(s, id).jaPago, true);
  assert.equal(concluir(s, id, vencido, agora + DIA).jaPago, true);
  assert.equal(restantes(s, agora + DIA), 10);
  assert.equal(s.recompensas.gold, gold);
});

test('preserva cota antiga e debita no dia da vitória após a virada', () => {
  const s = novo();
  s.idle.torreEstrelas = { tentativas: { dia: 9, usadas: { 1: 4, 2: 3 } } };
  const id = iniciar(s, 'virada', agora - 1);
  assert.deepEqual(s.idle.torreEstrelas.tentativas.usadas, { 1: 4, 2: 3 });
  assert.equal(concluir(s, id).venceu, true);
  assert.equal(restantes(s), 9);
  assert.deepEqual(s.idle.torreEstrelas.tentativas.usadas, { 1: 1 });
});

test('duas batalhas abertas com uma vaga restante não geram 11ª vitória nem recompensa extra', () => {
  const s = novo();
  s.idle.torreEstrelas = { tentativas: { dia: 10, usadas: { 1: 9 } } };
  const a = iniciar(s, 'simul-a'), b = iniciar(s, 'simul-b');
  assert.equal(concluir(s, a).venceu, true);
  const gold = s.recompensas.gold;
  assert.equal(concluir(s, b).limiteDiario, true);
  assert.equal(concluir(s, b).limiteDiario, true);
  assert.equal(s.recompensas.gold, gold);
  assert.equal(restantes(s), 0);
  assert.equal(iniciarAndarTorreEstrelas(s, 1, 1, { agoraMs: agora }).ok, false);
  assert.equal(concluir(s, b, vencido, agora + DIA).venceu, true);
  assert.equal(concluir(s, b, vencido, agora + DIA).jaPago, true);
});

test('derrota real e fuga não concedem XP nem reduzem tentativas', () => {
  const s = novo();
  const m = { uid: 'q1', especie: 'Brasinha', nivel: 1, xp: 0, tier: 4 };
  s.idle.equipe = [m];
  s.idle.formacao[0] = m.uid;
  assert.equal(concluir(s, iniciar(s, 'fuga'), { venceu: false, derrota: false }).premios.xpFormacao, 0);
  assert.equal(m.xp, 0);
  const perdeu = iniciar(s, 'derrota');
  assert.equal(concluir(s, perdeu, { venceu: false, derrota: true }).premios.xpFormacao, 0);
  assert.equal(m.xp, 0);
  assert.equal(concluir(s, perdeu, { venceu: false, derrota: true }).jaPago, true);
  assert.equal(m.xp, 0);
  assert.equal(restantes(s), 10);
  assert.ok(concluir(s, iniciar(s, 'vitória')).premios.xpFormacao > 0);
  assert.ok(m.xp > 0);
  assert.equal(restantes(s), 9);
});

test('save antigo esgotado recupera cinco vitórias no mesmo dia sem alterar os gastos por tier', () => {
  const s = novo();
  s.idle.torreEstrelas = { tentativas: { dia: 10, usadas: { 1: 5, 2: 3 } } };
  const r = JSON.parse(JSON.stringify(s));
  assert.equal(restantes(r), 5);
  assert.equal(tentativasRestantesTorreEstrelas(r, 2, agora), 7);
  for (let i = 0; i < 5; i++) assert.equal(concluir(r, iniciar(r, `nova-${i}`)).venceu, true);
  assert.equal(restantes(r), 0);
  assert.equal(tentativasRestantesTorreEstrelas(r, 2, agora), 7);
  assert.equal(restantes(r, agora + DIA), 10);
  assert.equal(tentativasRestantesTorreEstrelas(r, 2, agora + DIA), 10);
});

test('N406: avancarDiariaPasse tolera item null/corrompido em diarias.itens', async () => {
  const { avancarDiariaPasse } = await import('./regiao1-torre-estrelas-regras.js');
  const diaria = { tipo: 'fusao', meta: 3, progresso: 1 };
  const idle = { diarias: { itens: [null, 'corrompido', diaria] } };
  avancarDiariaPasse(idle, 'fusao', 1);
  assert.equal(diaria.progresso, 2);
});

test('N26: vitória já paga da Torre de Estrelas volta como vitória (sem prêmios), derrota já paga segue derrota', () => {
  const s = novo(), id = iniciar(s, 'n26-vit');
  assert.equal(concluir(s, id).venceu, true);
  const gold = s.recompensas.gold;
  const repetida = concluir(s, id);
  assert.equal(repetida.jaPago, true);
  assert.equal(repetida.venceu, true);
  assert.deepEqual(repetida.premios, {});
  assert.equal(s.recompensas.gold, gold);
  assert.equal(restantes(s), 9);

  const s2 = novo(), id2 = iniciar(s2, 'n26-derrota');
  assert.equal(concluir(s2, id2, { fim: 'derrota', derrota: true }).venceu, false);
  const repetida2 = concluir(s2, id2, { fim: 'derrota', derrota: true });
  assert.equal(repetida2.jaPago, true);
  assert.equal(repetida2.venceu, false);
  assert.deepEqual(repetida2.premios, {});
});
