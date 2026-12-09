import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { criarEstadoInicial, desserializarEstado, serializarEstado } from './regiao1-estado.js';

test('Mochila de Chefes usa nomes do catálogo para drops guardados e preserva registros legados', async () => {
  const save = criarEstadoInicial();
  save.idle = { mochila:{ itensExclusivosChefe:{
    seiva_ancestral_boss_e:2, esporo_regio_boss_d:1,
    concha_abissal_boss_s:0, drop_antigo:3,
  } } };
  const reload = desserializarEstado(serializarEstado(save));
  const antes = structuredClone(reload);
  const ui = readFileSync(new URL('./regiao1-ui-idle.js', import.meta.url), 'utf8');
  assert.match(ui, /const exclusivos = itensExclusivosChefeMochila\(idle\.mochila\.itensExclusivosChefe\)/);
  assert.match(ui, /<b>\$\{escMochila\(nome\)\}<\/b><div class="sub">Drop exclusivo/);
  const { itensExclusivosChefeMochila } = await import('./regiao1-mochila-chefes.js');
  assert.deepEqual(itensExclusivosChefeMochila(reload.idle.mochila.itensExclusivosChefe), [
    {nome:'Seiva Ancestral',qtd:2},
    {nome:'Esporo Régio',qtd:1},
    {nome:'Item legado (drop_antigo)',qtd:3},
  ]);
  assert.deepEqual(itensExclusivosChefeMochila(), []);
  assert.deepEqual(reload, antes);
});
