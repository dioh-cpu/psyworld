import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CAPITULOS_CAMPANHA_MINI, campanhaMiniDe, iniciarFaseCampanhaMini,
  concluirFaseCampanhaMini, batalhaRapidaCampanhaMini, comprarTicketsRapidaMini, coletarBauCapitulo,
} from './regiao1-campanha-mini-regras.js';
import { reliquiasDe } from './regiao1-reliquias-regras.js';

const agoraMs = Date.UTC(2026, 0, 10);
const vitoria = { venceu: true, classes: {}, elementos: {}, todosVivos: true };
const novo = () => ({ idle: {}, recompensas: { gold: 0, diamantes: 0, xp: 0 } });
const fila = (...seq) => () => seq.shift() ?? 0.99;
const drops = (r) => r.premios.reliquias.filter((item) => item.fonte.startsWith('cm:drop:'));
function liberar(save) {
  const cm = campanhaMiniDe(save);
  for (const cap of CAPITULOS_CAMPANHA_MINI.slice(0, 2)) {
    for (const fase of cap.fases) cm.fases[fase.id] = { vencida: true, estrelas: 3, concluidas: 1 };
  }
  return cm;
}
function jogar(save, id, rng, batalhaId = id, resumo = vitoria) {
  const inicio = iniciarFaseCampanhaMini(save, id, { agoraMs, batalhaId });
  assert.equal(inicio.ok, true);
  return concluirFaseCampanhaMini(save, id, resumo, { agoraMs, batalhaId: inicio.batalhaId, rng });
}

test('1-1 dá Comum de Terra, elemento presente nas ondas atuais', () => {
  for (const [roll, elemento] of [[0, 'terra'], [0.999, 'terra']]) {
    const save = novo();
    const [drop] = drops(jogar(save, '1-1', fila(0.99, 0.499999, roll)));
    assert.deepEqual([drop.elemento, drop.raridade], [elemento, 'comum']);
    assert.equal(reliquiasDe(save).bolsa[0], drop);
  }
});

test('Distribuição exata 50/0/50 antes e 50/20/30 a partir de 1-5; mantém após mudar de capítulo', () => {
  for (const [id, esperado] of [['1-4', [50, 0, 50]], ['1-5', [50, 20, 30]], ['2-1', [50, 20, 30]]]) {
    const conta = [0, 0, 0];
    const save = novo();
    const cm = liberar(save);
    cm.primeiraVitoriaPagas[id] = true; // isola a rolagem adicional, inclusive na Elite
    for (let n = 0; n < 100; n++) {
      const [drop, extra] = drops(jogar(save, id, fila(0.99, n / 100), `${id}-${n}`));
      assert.equal(extra, undefined);
      conta[drop?.raridade === 'comum' ? 0 : drop?.raridade === 'incomum' ? 1 : 2] += 1;
    }
    assert.deepEqual(conta, esperado);
  }
});

test('Primeira Elite e Escondida preservam o garantido; baú 30★ segue Raro e único', () => {
  const save = novo();
  liberar(save);
  for (const [id, raridade] of [['1-5', 'comum'], ['1-escondida', 'rara']]) {
    const r = jogar(save, id, () => 0.99);
    assert.deepEqual(r.premios.reliquias.map((x) => [x.raridade, x.fonte]), [[raridade, `cm:${id}`]]);
    const rep = jogar(save, id, fila(0.99, 0.5), `rep-${id}`);
    assert.deepEqual(rep.premios.reliquias.map((x) => [x.raridade, x.fonte]), [['incomum', `cm:drop:${id}`]]);
  }
  assert.equal(coletarBauCapitulo(save, 1, 30).premios.reliquia.raridade, 'rara');
  assert.equal(coletarBauCapitulo(save, 1, 30).jaColetado, true);
});

test('Já pago, derrota e rápida não concedem drop extra', () => {
  const save = novo();
  liberar(save);
  assert.equal(drops(jogar(save, '1-1', fila(0.99, 0.2), 'unica')).length, 1);
  const naoRola = () => { throw Error('RNG não faz parte desse fluxo'); };
  assert.equal(jogar(save, '1-1', naoRola, 'unica').jaPago, true);
  assert.equal(jogar(save, '1-1', naoRola, 'perdeu', { ...vitoria, venceu: false }).venceu, false);
  assert.equal(comprarTicketsRapidaMini(save, 1).ok, true);
  assert.equal(batalhaRapidaCampanhaMini(save, '1-1', { agoraMs, rng: () => 0.1 }).ok, true);
  assert.equal(reliquiasDe(save).bolsa.length, 1);
});

test('Bolsa que lota após a entrada não inclui relíquia não creditada no resultado', () => {
  const save = novo();
  const inicio = iniciarFaseCampanhaMini(save, '1-1', { agoraMs, batalhaId: 'lotou-no-resultado' });
  assert.equal(inicio.ok, true);
  const bolsa = reliquiasDe(save);
  bolsa.bolsa = Array.from({ length: bolsa.capacidade }, (_, i) => ({ id: `item-${i}` }));
  const antes = bolsa.bolsa.length;
  const res = concluirFaseCampanhaMini(save, '1-1', vitoria, { agoraMs, batalhaId: inicio.batalhaId, rng: fila(0.99, 0) });
  assert.equal(res.venceu, true);
  assert.equal(drops(res).length, 0);
  assert.deepEqual(res.premios.reliquiasSemVaga, { comum: 1 });
  assert.equal(reliquiasDe(save).bolsa.length, antes);
});
