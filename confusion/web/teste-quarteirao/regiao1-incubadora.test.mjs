import test from 'node:test';
import assert from 'node:assert/strict';
import { criarEstadoInicial } from './regiao1-estado.js';
import { garantirEstadoIdle } from './regiao1-idle.js';
import {
  INCUBADORA_CFG, tempoChocarMs, ovoChocaNaHora, incubarOvo, incubarOvosComuns, chocarProntos, chocarTodos, estadoIncubadora, comprarVagaIncubadora, vagasIncubadora,
} from './regiao1-incubadora-regras.js';

const MIN = 60_000;
const novo = () => { const s = criarEstadoInicial(); garantirEstadoIdle(s); return s; };

test('Incubadora: tempos 5/10/20/25/50 min por tier; banner e eventos chocam na hora', () => {
  assert.deepEqual([1, 2, 3, 4, 5].map((t) => tempoChocarMs({ especie: 'Brasinha', tier: t }) / MIN), [5, 10, 20, 25, 50]);
  assert.equal(tempoChocarMs({ especie: 'Mortalio', tier: 3, evento: 'hw-2026' }), 0);
  assert.equal(tempoChocarMs({ tipo: 'ovoT5Temporada', tier: 5 }), 0);
  assert.equal(tempoChocarMs({ especie: 'Ignavor', tier: 2, origem: 'passe-2026-12' }), 0);
  assert.equal(ovoChocaNaHora({ especie: 'Brasinha', tier: 5, origem: 'reproducao' }), false);
  assert.equal(ovoChocaNaHora({ especie: 'Vaelith', tier: 4, origem: 'login-7d' }), false);
});

test('Incubadora: 4 vagas, ovo choca só depois do tempo e vira Onírico na equipe', () => {
  const s = novo(); const idle = s.idle;
  const antes = idle.equipe.length;
  idle.mochila.ovos = [1, 2, 3, 4, 5].map((t) => ({ especie: 'Brasinha', tier: t, forma: 'natural', origem: 'reproducao' }));
  const t0 = 10_000_000;
  for (let i = 0; i < 4; i++) assert.equal(incubarOvo(s, 0, t0, () => 0.9).ok, true);
  const cheio = incubarOvo(s, 0, t0, () => 0.9);
  assert.equal(cheio.ok, false);
  assert.equal(idle.mochila.ovos.length, 1);
  assert.equal(estadoIncubadora(s, t0).livres, 0);

  assert.equal(chocarProntos(s, t0 + 4 * MIN, () => 0.9).length, 0);
  assert.equal(chocarProntos(s, t0 + 5 * MIN, () => 0.9).length, 1); // T1
  assert.equal(chocarProntos(s, t0 + 25 * MIN, () => 0.9).length, 3); // T2, T3, T4
  assert.equal(idle.equipe.length, antes + 4);
  assert.equal(estadoIncubadora(s, t0 + 25 * MIN).livres, 4);
});

test('Incubadora: ovo de evento choca na hora sem ocupar vaga', () => {
  const s = novo(); const idle = s.idle; const antes = idle.equipe.length;
  idle.mochila.ovos = [{ especie: 'Mortalio', tier: 3, evento: 'hw-2026', forma: 'natural' }];
  const r = incubarOvo(s, 0, 1000, () => 0.9);
  assert.equal(r.ok, true); assert.equal(r.naHora, true);
  assert.equal(idle.equipe.length, antes + 1);
  assert.equal(estadoIncubadora(s, 1000).chocando.length, 0);
});

test('Incubadora: upgrades em ouro abrem a 5ª a 8ª vaga; sem ouro não compra', () => {
  const s = novo();
  s.recompensas.gold = 10;
  assert.equal(comprarVagaIncubadora(s).ok, false);
  s.recompensas.gold = INCUBADORA_CFG.custoUpgradeOuro.reduce((a, b) => a + b, 0);
  for (let i = 0; i < 4; i++) assert.equal(comprarVagaIncubadora(s).ok, true);
  assert.equal(vagasIncubadora(s), 8);
  assert.equal(s.recompensas.gold, 0);
  assert.equal(comprarVagaIncubadora(s).ok, false);
});

test('Incubadora: ovos chocando sobrevivem a salvar e carregar', async () => {
  const { serializarEstado, desserializarEstado } = await import('./regiao1-estado.js');
  const s = novo();
  s.idle.mochila.ovos = [{ especie: 'Brasinha', tier: 2, origem: 'reproducao', forma: 'natural' }];
  incubarOvo(s, 0, 1000);
  const r = desserializarEstado(serializarEstado(s));
  const est = estadoIncubadora(r, 1000 + 10 * MIN);
  assert.equal(est.chocando.length, 1);
  assert.equal(est.chocando[0].pronto, true);
});

test('Incubadora: vaga também sai por materiais da Fazenda, à escolha do jogador, até 8 vagas', async () => {
  const { fabEstado } = await import('./regiao1-exp-regras.js');
  const s = novo();
  assert.equal(comprarVagaIncubadora(s, 'materiais').ok, false); // estoque vazio
  const mats = fabEstado(s).materiais; // fabEstado recria o objeto: ler depois da tentativa
  for (const c of INCUBADORA_CFG.custoUpgradeMateriais) for (const [k, q] of Object.entries(c)) mats[k] = (mats[k] || 0) + q;
  s.recompensas.gold = 0;
  for (let i = 0; i < 4; i++) assert.equal(comprarVagaIncubadora(s, 'materiais').ok, true);
  assert.equal(vagasIncubadora(s), 8);
  assert.deepEqual(Object.values(fabEstado(s).materiais).filter((q) => q !== 0), []);
  assert.equal(comprarVagaIncubadora(s, 'materiais').ok, false);
  assert.equal(s.recompensas.gold, 0); // ouro intocado
});

test('Incubadora: histórico ordenado sobrevive recarga sem repetir nascimento', async () => {
  const { serializarEstado, desserializarEstado } = await import('./regiao1-estado.js');
  const s = novo();
  const inicio = 1000;
  const fim = inicio + 10 * MIN;
  s.idle.mochila.ovos = [{ especie: 'Cervomusgo', tier: 2 }, { especie: 'Mortalio', tier: 3, evento: 'hw-2026' }];
  incubarOvo(s, 0, inicio, () => 0.9);
  incubarOvo(s, 0, inicio, () => 0.9);
  assert.deepEqual(chocarProntos(s, fim - 1, () => 0.9), []);
  assert.deepEqual(estadoIncubadora(s).historico.map(o => o.especie), ['Mortalio']);
  assert.equal(chocarProntos(s, fim + 10_000, () => 0.9).length, 1);
  const r = desserializarEstado(serializarEstado(s));
  assert.deepEqual(estadoIncubadora(r).historico, [
    { especie:'Cervomusgo', tier:2, nivel:1, quando:fim, brilhante:false },
    { especie:'Mortalio', tier:3, nivel:1, quando:inicio, brilhante:false },
  ]);
  assert.deepEqual(chocarProntos(r, fim + 30_000, () => 0.9), []);
  assert.equal(r.idle.equipe.filter(o => o.especie === 'Cervomusgo').length, 1);
});

test('N523: eclosão instantânea com falha mantém o ovo selecionado na mochila', () => {
  const s = novo();
  const invalido = { origem: 'banner-teste' };
  const valido = { origem: 'banner-teste', especie: 'Sementil' };
  s.idle.mochila.ovos = [invalido, valido];
  assert.equal(incubarOvo(s, 0, 0).ok, false);
  assert.deepEqual(s.idle.mochila.ovos, [invalido, valido]);
  assert.equal(incubarOvo(s, 1, 0, () => { throw Error('falha simulada'); }).ok, false);
  assert.deepEqual(s.idle.mochila.ovos, [invalido, valido]);
  assert.equal(incubarOvo(s, 1, 0, () => 0.99).ok, true);
  assert.deepEqual(s.idle.mochila.ovos, [invalido]);
});

test('Incubar todos conserva instantâneos, ordem dos comuns, temporizadores e saldo', () => {
  const s = novo();
  const t0 = 100_000;
  const ovos = s.idle.mochila.ovos;
  ovos.push(
    { especie: 'Brasinha', tier: 1 },
    { especie: 'Brasinha', tier: 5, origem: 'banner' },
    { especie: 'Sementil', tier: 2 },
    { especie: 'Sementil', tier: 5, origem: 'passe' },
    { especie: 'Gotalume', tier: 3 },
    { especie: 'Gotalume', tier: 4 },
    { especie: 'Gotalume', tier: 5 },
  );
  incubarOvo(s, 0, t0 - 10);
  const resto = [ovos[0], ovos[2], ovos[5]];
  const recompensas = structuredClone(s.recompensas);
  const equipe = structuredClone(s.idle.equipe);
  assert.deepEqual(incubarOvosComuns(s, t0), { ok: true, quantidade: 3 });
  assert.deepEqual(ovos, resto);
  assert.deepEqual(s.recompensas, recompensas);
  assert.deepEqual(s.idle.equipe, equipe);
  const ocupadas = estadoIncubadora(s, t0).chocando;
  assert.deepEqual(ocupadas.map(x => [x.ovo.tier, x.inicio, (x.fim - x.inicio) / MIN]), [
    [1, t0 - 10, 5], [2, t0, 10], [3, t0, 20], [4, t0, 25],
  ]);
  assert.match(incubarOvosComuns(s, t0).motivo, /ocupadas/);
  assert.deepEqual(ovos, resto);
});

test('Incubar todos não choca ovo instantâneo quando é o único disponível', () => {
  const s = novo();
  const ovos = s.idle.mochila.ovos;
  ovos.push({ especie: 'Sementil', tier: 5, origem: 'evento' });
  assert.match(incubarOvosComuns(s).motivo, /Nenhum ovo comum/);
  assert.equal(ovos.length, 1);
  assert.equal(estadoIncubadora(s).livres, 4);
});

test('volta após alguns vencimentos: lotação, eclosões agrupadas e histórico cronológico', async () => {
  const { serializarEstado, desserializarEstado } = await import('./regiao1-estado.js');
  const s = novo();
  const inicio = 10_000;
  const agora = inicio + 23 * MIN;
  s.idle.mochila.ovos = [
    { especie: 'Brasinha', tier: 1 },
    { especie: 'Sementil', tier: 2 },
    { especie: 'Gotalume', tier: 3 },
    { especie: 'Cervomusgo', tier: 4 },
    { especie: 'Vaelirion', tier: 5, origem: 'banner-permanente' },
    { especie: 'Ignaraz', tier: 5 },
  ];
  assert.deepEqual(incubarOvosComuns(s,inicio),{ok:true,quantidade:4});
  assert.equal(estadoIncubadora(s,inicio).livres,0);
  assert.match(incubarOvo(s,1,inicio,()=>.9).motivo,/ocupadas/);
  // Ao voltar ao jogo, a ação instantânea pode ocorrer antes da rodada do temporizador.
  assert.equal(incubarOvo(s,0,agora,()=>.9).naHora,true);
  assert.equal(estadoIncubadora(s,agora).livres,0);
  const eclodidos=chocarProntos(s,agora,()=>.9);
  assert.deepEqual(eclodidos.map(x=>x.onirico.especie),['Brasinha','Sementil','Gotalume']);
  assert.equal(new Set(eclodidos.map(x=>x.onirico.uid)).size,3);
  assert.equal(estadoIncubadora(s,agora).livres,3);
  const r=desserializarEstado(serializarEstado(s));
  const e=estadoIncubadora(r,agora);
  assert.deepEqual(e.historico.map(x=>[x.especie,x.quando]),[
    ['Vaelirion',agora],['Gotalume',inicio+20*MIN],['Sementil',inicio+10*MIN],['Brasinha',inicio+5*MIN],
  ]);
  assert.deepEqual(e.chocando.map(x=>x.ovo.especie),['Cervomusgo']);
  assert.deepEqual(r.idle.mochila.ovos.map(x=>x.especie),['Ignaraz']);
  assert.deepEqual(chocarProntos(r,agora,()=>.9),[]);
  assert.equal(chocarProntos(r,inicio+25*MIN,()=>.9)[0].onirico.especie,'Cervomusgo');
  assert.equal(estadoIncubadora(r,inicio+25*MIN).livres,4);
});

test('a lista de um save antigo aparece ordenada sem gravar alterações no histórico', () => {
  const s = novo();
  const maisAntigo = { especie: 'Brasinha', quando: 10 };
  const maisNovo = { especie: 'Sementil', quando: 20 };
  s.idle.incubadora = { historico: [maisAntigo, maisNovo] };
  assert.deepEqual(estadoIncubadora(s).historico, [maisNovo, maisAntigo]);
  assert.deepEqual(s.idle.incubadora.historico, [maisAntigo, maisNovo]);
});

test('Chocar todos: prontos e na-hora nascem, comuns preenchem vagas, revelação e excedente ficam', () => {
  const s = novo(); const idle = s.idle; const antes = idle.equipe.length;
  const t0 = 20_000_000;
  idle.mochila.ovos = [
    { especie: 'Brasinha', tier: 1, origem: 'reproducao' },
    { especie: 'Mortalio', tier: 3, evento: 'hw-2026' },
    { especie: 'Vaelirion', tier: 5, tipo: 'ovoT5', temporada: '2026-12' },
    { especie: 'Sementil', tier: 2, origem: 'reproducao' },
    { especie: 'Gotalume', tier: 3, origem: 'reproducao' },
    { especie: 'Cervomusgo', tier: 4, origem: 'reproducao' },
    { especie: 'Ignaraz', tier: 5, origem: 'reproducao' },
  ];
  incubarOvo(s, 0, t0, () => 0.9); // Brasinha T1 na incubadora, pronto em t0+5min
  const r = chocarTodos(s, t0 + 5 * MIN, () => 0.9);
  assert.equal(r.ok, true);
  assert.deepEqual(r.chocados.map((x) => x.onirico.especie), ['Brasinha', 'Mortalio']);
  assert.equal(r.incubados, 4);
  assert.equal(r.pendentesRevelacao, 1);
  assert.equal(r.restantes, 1);
  assert.deepEqual(idle.mochila.ovos.map((o) => o.especie), ['Vaelirion']);
  assert.equal(idle.equipe.length, antes + 2);
  assert.equal(estadoIncubadora(s, t0 + 5 * MIN).livres, 0);
});

test('Chocar todos sem vaga e sem pronto: mensagem clara e nenhum ovo perdido', () => {
  const s = novo(); const idle = s.idle; const t0 = 30_000_000;
  idle.mochila.ovos = [1, 2, 3, 4, 5].map((t) => ({ especie: 'Brasinha', tier: t, origem: 'reproducao' }));
  for (let i = 0; i < 4; i++) incubarOvo(s, 0, t0, () => 0.9);
  const r = chocarTodos(s, t0, () => 0.9);
  assert.equal(r.ok, false);
  assert.match(r.motivo, /Incubadora cheia/);
  assert.equal(idle.mochila.ovos.length, 1);
  assert.equal(estadoIncubadora(s, t0).chocando.length, 4);
  const vazio = chocarTodos(novo(), t0, () => 0.9);
  assert.equal(vazio.ok, false);
  assert.match(vazio.motivo, /Nenhum ovo/);
});

test('duplo clique em comprar vaga da Incubadora não compra duas vagas', async () => {
  const { criarTravaAcaoRepetida } = await import('./regiao1-criacao-regras.js');
  const { readFileSync } = await import('node:fs');
  const pode = criarTravaAcaoRepetida(800);
  // 1º clique compra; o 2º do duplo clique (botão recriado na mesma posição) é barrado.
  assert.equal(pode('vaga-incubadora', 10_000), true);
  assert.equal(pode('vaga-incubadora', 10_150), false);
  // Depois da janela, compra intencional da próxima vaga libera.
  assert.equal(pode('vaga-incubadora', 10_800), true);
  // Fiação: o handler [data-moeda] passa pela trava antes de comprar/cobrar.
  const fonte = readFileSync(new URL('./regiao1-ui-idle.js', import.meta.url), 'utf8');
  assert.match(fonte, /querySelectorAll\('\[data-moeda\]'\)[\s\S]{0,300}?travaVagaIncubadora\('vaga-incubadora'\)[\s\S]{0,200}?comprarVagaIncubadora/);
});
