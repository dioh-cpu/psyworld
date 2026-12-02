import test from 'node:test';
import assert from 'node:assert/strict';
import { FASES_CAMPANHA_POR_ID } from './regiao1-campanha-mini-regras.js';
import { formaDoEncontro, retratoDoEncontro, visualDoEncontroMini } from './regiao1-batalha-tela.js';
import { previaFase } from './regiao1-campanha-mini-previa.js';

test('Mini 1-9: as três ondas mostram as formas iniciais sem alterar os encontros', () => {
  const fase = FASES_CAMPANHA_POR_ID['1-9'];
  const original = structuredClone(fase);
  assert.equal(fase.ondas.length, 3);
  assert.deepEqual(fase.ondas.map(o => o.map(t => t[1])), [[21,21], [23,23,23], [24,24,24]]);
  const previa = previaFase(fase);
  for (const [w, onda] of fase.ondas.entries()) {
    for (const [i, [esp, nv, el, op]] of onda.entries()) {
      const combate = formaDoEncontro(esp, nv, op, 1);
      assert.equal(combate.forma, 2);
      assert.match(combate.arte, /\/02\.png$/);
      const visual = visualDoEncontroMini(combate, op, 1);
      assert.equal(visual.forma, 1);
      assert.equal(visual.especie, combate.especie);
      assert.match(visual.arte, /\/01\.png$/);
      assert.equal(previa.ondas[w][i].retrato, visual.arte);
      assert.equal(previa.ondas[w][i].nome, esp);
      assert.equal(previa.ondas[w][i].elemento, el);
    }
  }
  assert.deepEqual(fase, original);
});

test('Mini C2 exibe PNG regional da primeira forma sem alterar chefes/formas mecânicas', () => {
  for (const id of ['2-2','2-5','2-9','2-13']) {
    const fase = FASES_CAMPANHA_POR_ID[id];
    const previa = previaFase(fase);
    for (const [w, onda] of fase.ondas.entries()) for (const [i, [esp,nv,el,op]] of onda.entries()) {
      const bruto = formaDoEncontro(esp,nv,op,2), visual = visualDoEncontroMini(bruto,op,2);
      if (op.chefe) { assert.equal(visual,bruto); continue; }
      assert.equal(visual.forma,1);
      assert.match(visual.arte,/reinos\/02\/oniricos\/[^/]+\/01\.png$/);
      assert.equal(previa.ondas[w][i].retrato,visual.arte);
    }
  }
});

test('Mini deixa capítulos 3–4, chefes/arte explícita e os outros modos intactos', () => {
  for (const id of ['3-9', '4-1']) {
    const fase = FASES_CAMPANHA_POR_ID[id];
    for (const onda of fase.ondas) for (const [esp,nv,_el,op] of onda) {
      assert.deepEqual(retratoDoEncontro(esp, nv, op, fase.capitulo, true),
        retratoDoEncontro(esp, nv, op, fase.capitulo, false));
    }
  }
  const chefe = FASES_CAMPANHA_POR_ID['1-10'].ondas.flat().find(t => t[3].chefe);
  assert.ok(chefe);
  assert.deepEqual(retratoDoEncontro(chefe[0], chefe[1], chefe[3], 1, true),
    retratoDoEncontro(chefe[0], chefe[1], chefe[3], 1));
  assert.match(retratoDoEncontro('Xistolim', 21, { forma: 2 }, 1).arte, /\/02\.png$/);
  const data = { especie: 'Xistolim', forma: 2, arte: 'perfis/chefes/02.png' };
  assert.equal(visualDoEncontroMini(data, { arte: data.arte }, 1), data);
});
