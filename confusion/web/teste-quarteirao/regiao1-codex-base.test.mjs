import test from 'node:test';
import assert from 'node:assert/strict';
import { atributosBaseCodex } from './regiao1-codex-base.js';
import { fichaOnirico } from './regiao1-criacao-regras.js';
import { entradasCodex } from './regiao1-codex-ui.js';

test('atributos de referência conferem com motor da Mini no Nv.1/1★, sem nível nem equipamento do save', () => {
  const entrada = Object.freeze({
    nome: 'Gotalume', tierOrigem: 4, nivel: 300, estrelas: 30,
    equip: Object.freeze({ vidaFlat: 100_000, ataquePct: 1, velocidadeFlat: 20 }),
  });
  const f = fichaOnirico({ especie: 'Gotalume', nivel: 1, estrelas: 1, tier: 4 });
  const esperado = { hp: f.hp, ataque: f.ataque, defesa: f.defesa, velocidade: f.velocidade, nivel: 1, tier: 4 };
  assert.deepEqual(atributosBaseCodex(entrada), esperado);
  assert.notDeepEqual(atributosBaseCodex({ nome: 'Gotalume', tierOrigem: 5 }), esperado);
});

test('não deduz a origem da evolução e preserva tier de cópia ou de fonte fixa confirmada', () => {
  const base = atributosBaseCodex({ nome: 'Vaelirion', tier: 5, formaFase: 3 });
  assert.equal(base.tier, null);
  assert.equal(base.nivel, 1);
  assert.equal(atributosBaseCodex({ nome: 'Vaelirion', tierOrigem: true }).tier, null);
  assert.equal(atributosBaseCodex({ nome: 'Vaelirion', tierOrigem: '4' }).tier, 4);
  const halloween = atributosBaseCodex({ nome: 'Abyssar' });
  assert.equal(halloween.tier, 5);
  assert.equal(atributosBaseCodex({ nome: 'Abyssar', tierOrigem: 3 }).tier, 3);
  assert.equal(atributosBaseCodex({ nome: 'Espírito da Floresta' }).tier, 5);
});

test('apenas as espécies jogáveis do Passe têm atributos no Códex', () => {
  const catalogo = entradasCodex({}, Date.UTC(2026, 11, 2, 12));
  const dinossauro = catalogo.find(e => e.nome === 'Tiranox');
  assert.ok(dinossauro);
  const f = fichaOnirico({ especie: 'Tiranox', nivel: 1, estrelas: 1, tier: 5 });
  assert.deepEqual(atributosBaseCodex(dinossauro), {
    hp: f.hp, ataque: f.ataque, defesa: f.defesa, velocidade: f.velocidade, nivel: 1, tier: 5,
  });
  assert.equal(atributosBaseCodex({ nome: 'Criossauro', tierOrigem: 4 }), null);
  assert.equal(atributosBaseCodex({ nome: 'nao-existe', tierOrigem: 5 }), null);
  assert.equal(atributosBaseCodex({ nome: '__proto__' }), null);
  assert.equal(atributosBaseCodex(null), null);
});

test('identifica T4 obtido de Hortigardo e não universaliza tiers ambíguos', () => {
  const H={uid:'h4',especie:'Hortigardo',tier:4,formaFase:3,estrelas:12,nivel:83};
  const buscar = (equipe) => entradasCodex({equipe}).find(e=>e.nome==='Hortigardo');
  const resumir = ({hp,ataque,defesa,velocidade,tier}) => [hp,ataque,defesa,velocidade,tier];
  assert.deepEqual(resumir(atributosBaseCodex(buscar([H]))),[207,20,20,137,4]);
  const ambiguo=buscar([H,{...H,uid:'h2',tier:2}]);
  assert.deepEqual(ambiguo.tiersConhecidos,[2,4]);
  assert.equal(ambiguo.tierOrigem,null);
  assert.deepEqual(resumir(atributosBaseCodex(ambiguo)),[152,15,15,137,null]);
});

test('Abobralto no seletor recalcula a forma final sem promover o tier de origem', () => {
  const entrada=entradasCodex({equipe:[{especie:'Abobrisco',tierHW:1,formaFase:1}]}).find(e=>e.nome==='Abobrisco');
  const base=atributosBaseCodex(entrada,0), f3=atributosBaseCodex(entrada,2);
  assert.equal(entrada.tierOrigem,1);
  assert.equal(f3.tier,1);
  assert.equal(base.hp,129);
  assert.deepEqual([f3.hp,f3.ataque,f3.defesa],[193,19,19]);
  assert.doesNotMatch(entrada.formas[2].rotulo,/T5/);
  assert.deepEqual(atributosBaseCodex({nome:'Abyssar'}),{hp:149,ataque:29,defesa:11,velocidade:121,nivel:1,tier:5});
});
