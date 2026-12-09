import test from 'node:test';
import assert from 'node:assert/strict';
import { criarEstadoInicial } from './regiao1-estado.js';
import { calaboucosDe, concluirCalaboucoNivel, batalhaRapidaCalabouco, sortearRaridadeCalabouco, invocarReliquiaCalabouco, sortearRaridadeInvocacaoReliquia } from './regiao1-calaboucos-regras.js';
import { tratarCliqueCalaboucos, renderizarPainelCalaboucos, premiosVisiveisCalabouco } from './regiao1-calaboucos-ui.js';

test('Tabela da invocação preserva as seis bordas, inclusive 0,7% lendária e 0,3% mítica', () => {
  for (const [r, rar] of [
    [0, 'comum'], [.799999, 'comum'], [.8, 'incomum'], [.919999, 'incomum'],
    [.92, 'rara'], [.969999, 'rara'], [.97, 'epica'], [.989999, 'epica'],
    [.99, 'lendaria'], [.996999, 'lendaria'], [.997, 'mitica'], [.999999, 'mitica'],
  ]) assert.equal(sortearRaridadeInvocacaoReliquia(() => r), rar);
});

test('0,3% por peça mítica só em vitória jogada; nenhuma lendária na tabela de andares', () => {
  for (let n = 1; n <= 13; n++) {
    assert.equal(sortearRaridadeCalabouco(n, () => .002999, true), 'mitica');
    assert.notEqual(sortearRaridadeCalabouco(n, () => .003, true), 'mitica');
    assert.notEqual(sortearRaridadeCalabouco(n, () => .002999), 'mitica');
    for (let k = 0; k < 100; k++) assert.notEqual(sortearRaridadeCalabouco(n, () => k / 100, true), 'lendaria');
  }
  const s = criarEstadoInicial(), cid = 'forja-rubra';
  const derrota = concluirCalaboucoNivel(s, cid, 1, { venceu: false }, { batalhaId: 'perdeu', rng: () => 0 });
  assert.deepEqual(derrota.premios, {});
  const vencer = () => concluirCalaboucoNivel(s, cid, 1, { venceu: true, todosVivos: true }, { batalhaId: 'vitoria', rng: () => 0 });
  const ganho = vencer().premios.reliquias;
  assert.deepEqual(ganho.map(it => it.raridade), ['mitica','mitica']);
  assert.equal(vencer().jaPago, true);
  assert.equal(s.idle.reliquias.bolsa.length, 2);
  const rapida = batalhaRapidaCalabouco(s, cid, 1, { rng: () => 0 });
  assert.deepEqual(rapida.premios.reliquias.map(it => it.raridade), ['comum','comum']);
});

test('Calabouço separa relíquias recebidas das sorteadas sem vaga e diferencia as raridades no resultado', () => {
  const s = criarEstadoInicial();
  const cid = 'forja-rubra';
  calaboucosDe(s);
  s.idle.reliquias = { capacidade:200, bolsa:Array.from({length:199}, (_, i) => ({id:`preexistente_${i}`})) };
  const luta = concluirCalaboucoNivel(s, cid, 1, { venceu:true, todosVivos:true }, { batalhaId:'luta-finalizada', rng:()=>0 });
  assert.equal(s.idle.reliquias.bolsa.length, 200);
  assert.deepEqual(luta.premios.reliquias.map(r => r.raridade), ['mitica']);
  assert.deepEqual(luta.premios.reliquiasSemVaga, { mitica:1 });
  assert.match(premiosVisiveisCalabouco(luta.premios).extras[0], /Bolsa de Relíquias cheia.*1× Mítica/);
  assert.equal(luta.premios.moedas, 7);

  const rapida = batalhaRapidaCalabouco(s, cid, 1, { rng:()=>assert.fail('Bolsa cheia não sorteia') });
  assert.equal(rapida.lotada, true);
  assert.equal(s.idle.reliquias.bolsa.length, 200);
  assert.equal(calaboucosDe(s).moedas, 7);
});

test('Concluir Calabouço exige identificador persistível antes de sortear ou avançar', () => {
  const s = criarEstadoInicial();
  const anterior = JSON.stringify(s);
  const resumo = { venceu:true, todosVivos:true };
  const rng = () => assert.fail('Não deve haver sorteio sem identificação');
  assert.match(concluirCalaboucoNivel(s, 'forja-rubra', 1, resumo, {rng}).motivo, /identificador/i);
  assert.equal(JSON.stringify(s), anterior);
});

test('Calabouço: UI desativa combate e oferece liberar espaço quando restam menos de 5 vagas', () => {
  const save = criarEstadoInicial();
  calaboucosDe(save);
  save.idle.reliquias = { capacidade: 200, bolsa: Array.from({ length: 196 }, (_, i) => ({ id: `ui-gate-${i}` })) };
  const html = renderizarPainelCalaboucos(save, { calId: 'forja-rubra', nivel: 1 });
  assert.match(html, /data-cal-lutar="forja-rubra:1" disabled/);
  assert.match(html, /data-cal-rapida="forja-rubra:1" disabled/);
  assert.match(html, /data-cal-liberar-vagas/);
  assert.match(html, /4\/5 livres/);
  assert.match(html, /5 vagas livres/);
});

test('Sorteio mantém conjunto/elemento e paga só uma vez por revelação, sem tocar em diamantes', () => {
  const save = criarEstadoInicial(), c = calaboucosDe(save), st = { calId: 'forja-rubra' };
  c.moedas = 2001;
  const diamantes = save.recompensas.diamantes;
  let commits = 0;
  const ctx = { save, st, salvar: () => commits++, render: () => {}, mostrarToast: () => {} };
  assert.equal(invocarReliquiaCalabouco(save, st.calId, 'invalido').ok, false);
  assert.equal(c.moedas, 2001);
  const d = { calInvocar: 'forja-rubra:destruicao' };
  tratarCliqueCalaboucos(d, ctx);
  tratarCliqueCalaboucos(d, ctx);
  assert.equal(commits, 1);
  assert.equal(c.moedas, 1001);
  assert.equal(save.recompensas.diamantes, diamantes);
  const [item] = save.idle.reliquias.bolsa;
  assert.equal(item.conjunto, 'destruicao');
  assert.ok(['fogo', 'eletrico'].includes(item.elemento));
  assert.equal(item.reforco, 0);
  const html = renderizarPainelCalaboucos(save, st);
  assert.match(html, /80% Comum · 12% Incomum · 5% Rara · 2% Épica · 0,7% Lendária · 0,3% Mítica/);
  assert.match(html, /icones-loot\/raridades\//);
  assert.match(html, /Enviada à bolsa/);
  assert.match(html, /data-cal-invocar="forja-rubra:destruicao" disabled/);
  tratarCliqueCalaboucos({ calFecharInvocacao: 'sim' }, ctx);
  tratarCliqueCalaboucos(d, ctx);
  assert.equal(c.moedas, 1);
  assert.equal(commits, 2);
  assert.equal(save.idle.reliquias.bolsa.length, 2);
});
