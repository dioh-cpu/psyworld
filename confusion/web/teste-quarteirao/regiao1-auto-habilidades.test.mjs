import test from 'node:test';
import assert from 'node:assert/strict';
import { chaveAutoHabilidades, lerAutoHabilidades, alternarHabilidadeAuto } from './regiao1-auto-habilidades.js';
import { atorAtual, criarBatalha, criarUnidade, decidir, executar, resumoBatalha } from './regiao1-estrategia-regras.js';
const rng = () => .9;
const montar = (campanhaMini = true) => {
  const a = criarUnidade({ id:'a', especie:'Brasinha', nivel:30, lado:'a' });
  const i = criarUnidade({ id:'i', especie:'Fanalino', nivel:5, lado:'i' });
  a.hp = a.hpMax = i.hp = i.hpMax = 90000;
  const b = criarBatalha([a], [i], { campanhaMini });
  return { a,i,b };
};
test('Suprema autorizada e pronta tem prioridade; o X só afeta o Auto', () => {
  const {a,b} = montar();
  assert.equal(autorSup().idx === 3, false);
  function autorSup() {return decidir(b,a,rng);}
  a.supremaMini.ataques = 2;
  assert.equal(autorSup().idx, 3);
  assert.equal(alternarHabilidadeAuto(a,a.kit[3]),false);
  assert.notEqual(autorSup().idx,3);
  assert.equal(atorAtual(b),a);
  executar(b,{tipo:'habilidade',idx:3},rng);
  assert.equal(resumoBatalha(b).supremasUsadas,1);
  assert.equal(a.supremaMini.recarga,4);
});
test('com as quatro marcadas X, o Auto ataca em vez de defender/esperar', () => {
  const {a,b,i} = montar();
  for (const h of a.kit) alternarHabilidadeAuto(a,h);
  a.supremaMini.ataques = 2; a.hp = 5; a.papel = 'defesa';
  assert.equal(decidir(b,a,()=>0).tipo,'atacar');
  assert.equal(atorAtual(b),a);
  executar(b,decidir(b,a,()=>0),()=>0);
  assert.equal(b.evento.tipo,'atacar');
  // Máscaras de aliados nunca são consultadas pelo Auto inimigo.
  i.autoHabilidadesBloqueadas = new Set(i.kit.map(h=>h.id));
  assert.equal(decidir(b,i,()=>0).tipo,'habilidade');
});
test('persistência separada por conta e UID, padrão ligado e falha de storage segura', () => {
  const {a} = montar();
  const dados = new Map();
  const storage = {getItem:k=>dados.get(k),setItem:(k,v)=>dados.set(k,v)};
  a.chaveAutoHabilidades = chaveAutoHabilidades('conta-A','m1');
  assert.equal(lerAutoHabilidades(storage,a.chaveAutoHabilidades).size,0);
  alternarHabilidadeAuto(a,a.kit[3],storage);
  assert.ok(lerAutoHabilidades(storage,a.chaveAutoHabilidades).has(a.kit[3].id));
  assert.equal(lerAutoHabilidades(storage,chaveAutoHabilidades('conta-A','m2')).size,0);
  assert.equal(lerAutoHabilidades(storage,chaveAutoHabilidades('conta-B','m1')).size,0);
  alternarHabilidadeAuto(a,a.kit[3],storage);
  assert.equal(lerAutoHabilidades(storage,a.chaveAutoHabilidades).size,0);
  assert.doesNotThrow(()=>lerAutoHabilidades({getItem(){throw new Error('off')}},a.chaveAutoHabilidades));
});
