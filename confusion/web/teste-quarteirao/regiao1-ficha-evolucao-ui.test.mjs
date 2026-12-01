import test from 'node:test';
import assert from 'node:assert/strict';
import { modeloFormas, renderTrilhaEvolucao } from './regiao1-ficha-evolucao-ui.js';

const arv = { indiceAtual: 0, formas: [{ especie:'Base', arte:'base.png', atual:true }, { especie:'Segunda', arte:'segunda.png' }, { especie:'Final', arte:'final.png' }] };
const render = (u, evo = null, doces = 0, a = arv) => renderTrilhaEvolucao({ u, evo, doces, arv:a, idx:0, esc:String, img:String, requisitosNormal:'' });
const estados = (html) => Array.from(html.matchAll(/data-evo-estado="([^"]+)"/g), (m) => m[1]);

test('a forma seguinte depende da elegibilidade da regra; as futuras ficam bloqueadas', () => {
  assert.deepEqual(estados(render({}, { proximaFase:2, podeEvoluir:false })), ['atual','bloqueada','bloqueada']);
  assert.deepEqual(estados(render({}, { proximaFase:2, podeEvoluir:true })), ['atual','elegivel','bloqueada']);
  assert.deepEqual(estados(render({}, null, 0, { indiceAtual:0, formas:arv.formas.slice(0,1) })), ['atual','indisponivel','indisponivel']);
});
test('só tiers sazonais que trocam a forma destacam a próxima coluna', () => {
  const u = { especie:'Abobrisco', tierHW:1 };
  assert.deepEqual(estados(render(u, null, 20)), ['atual','bloqueada','bloqueada']);
  assert.match(render(u, null, 20), /mesma forma/);
  assert.deepEqual(estados(render({ ...u, tierHW:2 }, null, 0)), ['atual','bloqueada','bloqueada']);
  assert.deepEqual(estados(render({ ...u, tierHW:2 }, null, 20)), ['atual','elegivel','bloqueada']);
  assert.deepEqual(estados(render({ ...u, tierHW:4 }, null, 20)), ['evoluida','atual','elegivel']);
  assert.deepEqual(modeloFormas({ especie:'Abyssar', tierHW:5 }, arv, null).formas.map((x) => Boolean(x.arte)), [false,false,true]);
});
