import test from 'node:test';
import { renderizarAltarAmetista } from './regiao1-calaboucos-ui.js';
import assert from 'node:assert/strict';
import {
  CALABOUCOS_CATALOGO,
  CALABOUCOS_CFG,
  calaboucoDoElemento,
  calaboucosDe,
  bloqueioCalabouco,
  iniciarCalaboucoNivel,
  concluirCalaboucoNivel,
  nivelCalaboucoDesbloqueado,
  podeBatalhaRapidaCalabouco,
  batalhaRapidaCalabouco,
  invocarReliquiaCalabouco,
} from './regiao1-calaboucos-regras.js';
import { ultimaFaseDoCapitulo } from './regiao1-campanha-mini-regras.js';
import { criarEstadoInicial, serializarEstado, desserializarEstado } from './regiao1-estado.js';

const diurno = 'templo-alvorecer', noturno = 'cripta-velada';
const chefe = `8-${ultimaFaseDoCapitulo(8)}`;
const vencedor = { venceu: true, todosVivos: true };
const msg = 'Conclua o capítulo 8 da Campanha Mini para liberar este calabouço.';
const rng = () => 0.5;

test('Luz e Trevas (inclui Fantasma no mesmo calabouço) ficam bloqueados até concluir C8', () => {
  const s = criarEstadoInicial();
  assert.equal(calaboucoDoElemento('luz').id, diurno);
  assert.equal(calaboucoDoElemento('trevas').id, noturno);
  assert.equal(calaboucoDoElemento('fantasma').id, noturno);
  assert.equal(chefe, '8-20');
  s.idle ||= {};
  s.idle.campanhaMini = {
    capitulosConcluidos: { 7: true, 8: false },
    fases: { '8-1': { vencida: true }, '8-10': { vencida: true }, '8-19': { vencida: true }, [chefe]: { vencida: false } },
  };
  const c = calaboucosDe(s);
  c.moedas = 2000;
  c.maiorNivel[noturno] = 3; c.todosVivos[`${noturno}:3`] = true;
  c.maiorNivel[diurno] = 2; c.todosVivos[`${diurno}:2`] = true;
  const antes = structuredClone(s);
  for (const d of CALABOUCOS_CATALOGO) {
    if (![diurno, noturno].includes(d.id)) {
      assert.equal(bloqueioCalabouco(s, d.id), null);
      assert.equal(nivelCalaboucoDesbloqueado(s, d.id, 1), true);
      continue;
    }
    assert.equal(bloqueioCalabouco(s, d.id), msg);
    assert.equal(nivelCalaboucoDesbloqueado(s, d.id, 1), false);
    assert.equal(podeBatalhaRapidaCalabouco(s, d.id, c.maiorNivel[d.id]), false);
    assert.equal(iniciarCalaboucoNivel(s, d.id, 1).motivo, msg);
    assert.equal(concluirCalaboucoNivel(s, d.id, 1, vencedor, { batalhaId: 'bloqueada', rng }).motivo, msg);
    assert.equal(batalhaRapidaCalabouco(s, d.id, c.maiorNivel[d.id], { rng }).motivo, msg);
  }
  assert.deepEqual(s, antes); // consulta e todas as ações bloqueadas preservam estado/saldo
});

test('Altar aceita Luz e Trevas sem liberar as lutas, desde que haja moedas e espaço', () => {
  const s = criarEstadoInicial(), c = calaboucosDe(s);
  for (const id of [diurno, noturno]) {
    const cal = CALABOUCOS_CATALOGO.find(d => d.id === id);
    assert.equal(bloqueioCalabouco(s,id),msg);
    assert.match(invocarReliquiaCalabouco(s,id,cal.conjuntos[0],{rng}).motivo,/moedas/);
    c.moedas = 1000;
    assert.doesNotMatch(renderizarAltarAmetista(s, {}, cal), /data-cal-invocar="[^"]+" disabled/);
    const sorteio = invocarReliquiaCalabouco(s,id,cal.conjuntos[0],{rng});
    assert.ok(sorteio.ok);
    assert.ok(cal.elementos.includes(sorteio.reliquia.elemento));
    assert.equal(c.moedas,0);
    assert.equal(iniciarCalaboucoNivel(s,id,1).ok,false);
  }
});

test('Marco do C8 ou vitória histórica no chefe habilitam os dois locais e preservam progresso', () => {
  for (const historico of [false, true]) {
    let s = criarEstadoInicial();
    s.idle ||= {};
    s.idle.campanhaMini = historico ? { fases: { [chefe]: { vencida: true, estrelas: 1 } } } : { capitulosConcluidos: { 8: true } };
    calaboucosDe(s).moedas = 3000;
    s = desserializarEstado(serializarEstado(s));
    for (const id of [diurno, noturno]) {
      assert.equal(bloqueioCalabouco(s, id), null);
      assert.equal(nivelCalaboucoDesbloqueado(s, id, 2), false);
      const inicio = iniciarCalaboucoNivel(s, id, 1);
      assert.ok(inicio.ok);
      const fim = () => concluirCalaboucoNivel(s, id, 1, vencedor, { batalhaId: inicio.batalhaId, rng });
      assert.ok(fim().venceu);
      assert.ok(fim().jaPago);
      assert.ok(podeBatalhaRapidaCalabouco(s, id, 1));
      assert.ok(batalhaRapidaCalabouco(s, id, 1, { rng }).ok);
      assert.ok(nivelCalaboucoDesbloqueado(s, id, 2));
      const c = calaboucosDe(s), antes = c.moedas;
      assert.ok(invocarReliquiaCalabouco(s, id, inicio.calabouco.conjuntos[0], { rng }).ok);
      assert.equal(c.moedas, antes - CALABOUCOS_CFG.custoInvocacaoReliquia);
    }
  }
});
