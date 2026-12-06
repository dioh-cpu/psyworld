import test from 'node:test';
import assert from 'node:assert/strict';
import { POCOES, xpTotal, xpPara } from './regiao1-progressao.js';
import { hwDe, podeUsarPocao, previsaoPocao, usarPocao } from './regiao1-halloween-regras.js';
import { ganharXpDomador, desbloquearDomador, usarPocaoXpDomador } from './regiao1-domadores-regras.js';
import { CAPITULOS_CAMPANHA_MINI, batalhaRapidaCampanhaMini, campanhaMiniDe, coletarBauCapitulo, concluirFaseCampanhaMini } from './regiao1-campanha-mini-regras.js';
import { detalheAtualItemDoBau } from './regiao1-bau-mini-ui.js';

const saveComOnirico = (nivel, sobra = 0) => ({ recompensas: { gold: 0, xp: 0, diamantes: 0 }, idle: {
  equipe: [{ uid:'u', especie:'Brasinha', nivel, xp:xpTotal(nivel) + sobra }],
  hw: { pocoes: { pocao_xp_p: 1, pocao_xp_m: 4, pocao_xp_g: 4 } },
} });
const ids = ['pocao_xp_p', 'pocao_xp_m', 'pocao_xp_g'];

test('M e G limitam os saltos iniciais, chegam a +2/+4 no Nv.25 e preservam a sobra', () => {
  const esperado = [[5,[1,2,4],[80,170,380]], [15,[0,2,4],[80,370,780]],
    [25,[0,2,4],[80,1058,2572]], [50,[0,0,0],[80,1100,2600]]];
  for (const [nivel, saltos, xps] of esperado) {
    for (const [i, id] of ids.entries()) {
      const save = saveComOnirico(nivel, 3);
      const prev = podeUsarPocao(save, 'u', id);
      assert.equal(prev.xpTotal, xps[i], `${nivel}/${id}`);
      assert.equal(prev.previsao.depois, nivel + saltos[i]);
      assert.deepEqual(previsaoPocao(save, 'u', id), prev.previsao);
      const aplicado = usarPocao(save, 'u', id);
      assert.equal(aplicado.xpAplicado, xps[i]);
      assert.equal(aplicado.depois, prev.previsao.depois);
      assert.equal(save.idle.equipe[0].xp, xpTotal(nivel) + 3 + xps[i]);
      assert.equal(aplicado.saldoRestante, i === 0 ? 0 : 3);
    }
  }
  assert.equal(xpPara(25), 480);
  assert.deepEqual(ids.map((id) => POCOES[id].xp), [80,1100,2600]);
});

test('lote de poções tem mesma prévia e efeito que doses individuais, sem consumir fora do saldo', () => {
  for (const id of ids.slice(1)) {
    const lote = saveComOnirico(21, 25), umaPorVez = structuredClone(lote);
    const prevista = previsaoPocao(lote, 'u', id, 4);
    assert.equal(usarPocao(lote, 'u', id, 5).ok, false);
    assert.equal(hwDe(lote).pocoes[id], 4);
    const aplicado = usarPocao(lote, 'u', id, 4);
    for (let i=0; i<4; i++) usarPocao(umaPorVez, 'u', id);
    assert.deepEqual(lote.idle.equipe, umaPorVez.idle.equipe);
    assert.equal(aplicado.depois, prevista.depois);
    assert.equal(aplicado.sobra, prevista.sobra);
    assert.equal(hwDe(lote).pocoes[id], 0);
  }
});

test('Domador auxiliar mantém potência independente e não usa o teto de Onírico', () => {
  for (const [id, xp] of [[ids[0],80],[ids[1],12000],[ids[2],90000]]) {
    const save = saveComOnirico(25);
    campanhaMiniDe(save).capitulosConcluidos[2] = true;
    desbloquearDomador(save, 'manipulador');
    const esperado = ganharXpDomador(structuredClone(save), 'manipulador', xp);
    const obtido = usarPocaoXpDomador(save, 'manipulador', id);
    assert.equal(obtido.xp, esperado.xp);
    assert.equal(obtido.nivel, esperado.nivel);
  }
});

test('Baú de 20★ mantém quantidades, preserva pagos antigos, M começa no capítulo 4 e G no capítulo 8', () => {
  const save = saveComOnirico(25);
  const cm = campanhaMiniDe(save);
  for (let cap=1; cap<=8; cap++) for (let fase=1; fase<=10; fase++) {
    cm.fases[`${cap}-${fase}`] = { estrelas:3, vencida:true };
  }
  assert.deepEqual(coletarBauCapitulo(save,1,20).premios.essencias, { par:'verde', menor:4, media:1 });
  assert.deepEqual(coletarBauCapitulo(save,2,20).premios, { pocao_xp_p:1 });
  assert.deepEqual(coletarBauCapitulo(save,3,20).premios, { pocao_xp_p:1 });
  assert.deepEqual(coletarBauCapitulo(save,4,20).premios, { pocao_xp_m:1 });
  assert.deepEqual(coletarBauCapitulo(save,7,20).premios, { pocao_xp_m:1 });
  assert.deepEqual(coletarBauCapitulo(save,8,20).premios, { pocao_xp_g:1 });
  assert.equal(hwDe(save).pocoes.pocao_xp_g, 5);
  assert.equal(hwDe(save).pocoes.pocao_xp_m, 6);
  const legado = { ...save, idle: { ...save.idle, campanhaMini: { ...cm, bausCapituloPagos: { '2:20': true }} } };
  assert.equal(coletarBauCapitulo(legado,2,20).jaColetado, true);
  const recibo = Object.freeze({ tipo:'pocao', nome:'Poção de XP grande', qtd:1, detalhe:'+90.000 XP por unidade' });
  assert.equal(detalheAtualItemDoBau(recibo), 'Até 2.600 XP (máx. 4 níveis por dose) para Onírico');
  assert.equal(recibo.detalhe, '+90.000 XP por unidade');
});

test('No capítulo 1 poção pequena é garantida na primeira vitória de chefe/fase escondida, nem repetição manual nem rápida dá outra', () => {
  const save = saveComOnirico(45);
  const cm = campanhaMiniDe(save);
  for (let fase=1; fase<=9; fase++) cm.fases[`1-${fase}`] = { estrelas:3, vencida:true };
  const resumo = { venceu:true, todosVivos:true, classes:{}, elementos:{ planta:4 }, supremasUsadas:4 };
  for (const fase of ['1-10',CAPITULOS_CAMPANHA_MINI[0].faseEscondida.id]) {
    const primeira = concluirFaseCampanhaMini(save, fase, resumo, { batalhaId:'v-' + fase, rng:() => .99 });
    assert.deepEqual(primeira.premios.pocoes, { pocao_xp_p: 1 }, fase);
    const repetir = concluirFaseCampanhaMini(save, fase, resumo, { batalhaId:'rep-' + fase, rng:() => .99 });
    assert.deepEqual(repetir.premios.pocoes, {});
  }
  cm.fases['1-10'].estrelas = 3;
  cm.ticketsBatalhaRapida = 1;
  const rapida = batalhaRapidaCampanhaMini(save,'1-10',{ rng:() => .99 });
  assert.equal(rapida.ok, true);
  assert.equal(rapida.premios.pocoes, undefined);
  assert.equal(hwDe(save).pocoes.pocao_xp_m, 4);
  assert.equal(hwDe(save).pocoes.pocao_xp_p, 3);
});
