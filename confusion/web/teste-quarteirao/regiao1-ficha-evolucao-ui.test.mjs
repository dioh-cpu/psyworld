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
test('Halloween preserva a forma atual e não oferece evolução por doces', () => {
  const u = { especie:'Abobrisco', tierHW:1 };
  assert.deepEqual(estados(render(u)), ['atual','distinta','distinta']);
  assert.deepEqual(estados(render({ ...u, tierHW:4 })), ['distinta','atual','distinta']);
  assert.match(render(u), /tier de origem não muda/);
  assert.doesNotMatch(render(u), /data-evo-sazonal|Avançar tier/);
  const a = { especie:'Abyssar', tierHW:5 };
  assert.deepEqual(modeloFormas(a, arv, null).formas.map((x) => Boolean(x.arte)), [false,false,true]);
  assert.deepEqual(estados(render(a)), ['indisponivel','indisponivel','atual']);
});
