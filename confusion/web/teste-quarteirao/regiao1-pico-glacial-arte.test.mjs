import test from 'node:test';
import assert from 'node:assert/strict';
import { CALABOUCOS_POR_ID } from './regiao1-calaboucos-regras.js';
import { formaDoEncontro, retratoDoEncontro, spriteVisualArena } from './regiao1-batalha-tela.js';

test('Pico Glacial usa a mesma arte explícita da Hidra na prévia e arena, sem alterar o encontro', () => {
  const d = CALABOUCOS_POR_ID['pico-glacial'];
  assert.equal(d.arteChefe,'assets/monsters/serpe-do-abismo/sprite-front.png');
  const [chefe, ...lacaios] = d.niveis[0].inimigos;
  const [especie, nivel, elemento, op] = chefe;
  assert.deepEqual([especie,nivel,elemento], ['Hidra Gélida',19,'gelo']);
  assert.deepEqual(op.bonus,{hp:2.1,atk:.25,def:.2});
  assert.deepEqual(lacaios.map(([e,n,t])=>[e,n,t]), [['Cervomusgo',15,'veneno'],['Musguito',15,'veneno']]);
  const previa=retratoDoEncontro(especie,nivel,op,1);
  const arena=formaDoEncontro(especie,nivel,op,1);
  assert.equal(previa.retrato,d.arteChefe);
  assert.equal(arena.arte,d.arteChefe);
  assert.equal(arena.especie,'Hidra Gélida');
  assert.equal(spriteVisualArena({ ...arena, lado:'i', formaFase:1 }).escalaX,-1);
  assert.ok(d.niveis.every(a=>a.inimigos[0][3].arte===d.arteChefe));
  assert.ok(!CALABOUCOS_POR_ID['forja-rubra'].niveis[0].inimigos[0][3].arte);
});
