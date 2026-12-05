import test from 'node:test';
import assert from 'node:assert/strict';
import { INICIAIS, destaqueDaEscolhaInicial, habilidadesDaEscolhaInicial } from './regiao1-conta.js';
import { criarUnidade, EFEITOS } from './regiao1-estrategia-regras.js';

test('as três escolhas continuam equivalentes e os destaques vêm do kit real da forma base', () => {
  assert.deepEqual(INICIAIS.map(({especie,elemento,classe,tier}) => [especie,elemento,classe,tier]), [
    ['Brasinha','Fogo','Guerreiro',4],['Gotalume','Água','Mago',4],['Sementil','Planta','Tanque',4],
  ]);
  const h = (esp) => {
    const d = destaqueDaEscolhaInicial(esp);
    const skill = criarUnidade({especie:esp,lado:'a',nivel:5}).kit.find((skill) => skill.id === d.tecnica);
    assert.ok(skill);
    assert.equal(d.nome, skill.nome);
    return skill;
  };
  const fogo = h('Brasinha'); assert.equal(fogo.alvo,'todos'); assert.ok(fogo.efeitos.some(a => a.id==='queimadura' && EFEITOS[a.id].dot));
  const agua = h('Gotalume'); assert.equal(agua.tipo,'cura'); assert.equal(agua.alvo,'aliados'); assert.ok(agua.limpa);
  const planta = h('Sementil'); assert.equal(planta.alvo,'aliados'); assert.ok(planta.escudo); assert.ok(planta.efeitos.some(a => a.id==='regeneracao'));
  assert.equal(destaqueDaEscolhaInicial('inválido'),null);
});

test('a ficha da escolha inclui as quatro habilidades reais da Mini e seus clipes', () => {
  for (const {especie} of INICIAIS) {
    const kit = habilidadesDaEscolhaInicial(especie);
    assert.equal(kit.length,4);
    for (const h of kit) {
      assert.ok(h.id && h.nome && h.tipo && h.alvo && h.recarga);
      assert.match(h.clip, /assets\/.*\.mp4$/);
    }
    assert.match(kit[3].efeitos.join(' '), /Suprema da Campanha Mini/);
  }
  const agua=habilidadesDaEscolhaInicial('Gotalume').find(h=>h.id==='veu_gelado');
  assert.equal(agua.alvo, 'Todos os aliados');
  assert.match(agua.efeitos.join(' '), /Cura base: .* do HP máximo do alvo/);
  assert.ok(agua.efeitos.includes('Remove efeitos negativos'));
});
