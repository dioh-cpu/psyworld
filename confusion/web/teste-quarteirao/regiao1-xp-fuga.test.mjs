import test from 'node:test';
import assert from 'node:assert/strict';
import { atorAtual, criarBatalha, criarUnidade, executar } from './regiao1-estrategia-regras.js';
import { XP_ONIRICO_ABATE, pagarXpFuga } from './regiao1-xp-fuga.js';
import { XP_IDLE_CFG } from './regiao1-idle.js';

const u = (id,lado,nivel) => criarUnidade({ id, lado, nivel, especie: lado === 'a' ? 'Brasinha' : 'Tatuveludo' });
const rng = () => 0.5;
const focar = (b, id) => { b.fila = [id]; b.iniciado = null; };
const atacar = (b, a, i) => {
  focar(b, a.id);
  executar(b, { tipo: 'atacar', alvo: i.id }, rng);
};
const mundo = () => ({ recompensas: { gold: 10, diamantes: 42 }, idle: {
  jogador: { xp: 7 }, equipe: [{ uid: 'a', nivel: 1, xp: 0 }, { uid: 'nao-entrou', nivel: 1, xp: 0 }],
} });

test('Fuga paga exclusivamente XP dos inimigos realmente abatidos, em todas as ondas e aos UIDs da luta', () => {
  const save = mundo(), a = u('a','a',20), i = u('i','i',5), j = u('j','i',10), k = u('k','i',15);
  a.atk = 10000;
  const b = criarBatalha([a], [i], { ondas: [[j,k]] });
  atacar(b,a,i);
  assert.equal(b.onda,2);
  j.efeitos.queimadura = { turnos: 1, valor: j.hp, fonte: a.id };
  focar(b,j.id);
  atorAtual(b);
  assert.equal(j.hp,0);
  assert.ok(k.hp > 0);
  assert.equal(pagarXpFuga(save,b,[{uid:'a'}]),null);
  b.motivoFim = 'fuga';
  assert.deepEqual(pagarXpFuga(save,b,[{uid:'a'},{uid:'a'}]),{ xpPorOnirico: 17, abates: 2, participantes: 1 });
  assert.equal(pagarXpFuga(save,b,[{uid:'a'}]),null);
  assert.equal(save.idle.equipe[0].xp,17);
  assert.equal(save.idle.equipe[1].xp,0);
  assert.equal(save.idle.jogador.xp,7);
  assert.deepEqual(save.recompensas,{ gold: 10, diamantes: 42 });
});

test('Fuga considera reforços, não repete inimigo revivido e não paga vitória/derrota', () => {
  const save = mundo(), a = u('a','a',30), i = u('i','i',5), j = u('j','i',10), k = u('k','i',12);
  a.atk = 10000;
  const b = criarBatalha([a],[i,j,k],{ativos:2});
  b.motivoFim = 'fuga';
  assert.equal(pagarXpFuga(save,b,[{uid:'a'}]),null);
  b.motivoFim = null;
  atacar(b,a,i);
  assert.deepEqual(b.inimigos.map(x=>x.id),['k','j']);
  atacar(b,a,k);
  k.hp = k.hpMax;
  atacar(b,a,k);
  assert.deepEqual(b.abatesFuga,{n:2,xp:18});
  for(const fim of ['derrota','vitoria']){
    b.fim = fim; b.motivoFim = 'fuga';
    assert.equal(pagarXpFuga(save,b,[{uid:'a'}]),null);
  }
  assert.equal(save.idle.equipe[0].xp,0);
});

test('Ciclo Endless já pago zera o XP de fuga; ondas só registradas não o perdem', () => {
  assert.equal(XP_ONIRICO_ABATE.base, XP_IDLE_CFG.ativoOniricoBase);
  assert.equal(XP_ONIRICO_ABATE.porNivel, XP_IDLE_CFG.ativoOniricoPorNivel);
  const save = mundo(), a = u('a','a',30), ini = u('w1','i',5);
  a.atk = 10000;
  const b = criarBatalha([a],[ini],{ endless: { inicio: 1, aoVencer: numero=>numero===1,
    gerar: n => n===2 ? [u('w2','i',10)] : [u('w3_a','i',15),u('w3_b','i',20)],
  }});
  atacar(b,a,ini);
  assert.equal(b.abatesFuga,null);
  atacar(b,a,b.inimigos[0]);
  assert.deepEqual(b.abatesFuga,{n:1,xp:10});
  atacar(b,a,b.inimigos[0]);
  b.motivoFim = 'fuga';
  assert.deepEqual(pagarXpFuga(save,b,[{uid:'a'}]),{xpPorOnirico:23,abates:2,participantes:1});
});

test('a taxa da Hunt incide uma vez sobre o saldo dos abates restantes', () => {
  const s = mundo();
  const b = { motivoFim: 'fuga', abatesFuga: { n: 2, xp: 23 } };
  assert.deepEqual(pagarXpFuga(s,b,[{uid:'a'}],0.7),{xpPorOnirico:16,abates:2,participantes:1});
  assert.equal(s.idle.equipe[0].xp,16);
  assert.equal(pagarXpFuga(s,b,[{uid:'a'}],0.7),null);
});

test('abate em Hunt dispara a patrulha só uma vez por inimigo, inclusive por dano contínuo', () => {
  const a = u('a','a',30), i = u('i','i',5), j = u('j','i',10);
  a.atk = 10000;
  let abates = 0;
  const b = criarBatalha([a],[i,j],{ endless: { inicio: 1, aoAbater: () => abates++, gerar: n => [u('w'+n,'i',12)] } });
  atacar(b,a,i);
  i.hp = i.hpMax;
  atacar(b,a,i);
  assert.equal(abates,1);
  j.efeitos.queimadura = { turnos: 1, valor: j.hp, fonte: a.id };
  focar(b,j.id);
  atorAtual(b);
  assert.equal(abates,2);
  assert.equal(b.abatesFuga.n,2);
});
