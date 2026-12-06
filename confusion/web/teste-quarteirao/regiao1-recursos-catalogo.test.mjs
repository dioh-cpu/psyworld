import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { NPCS_REGIOES_3_12 } from './regioes-3-12-mapas.js';
import { MORTALIO_VIOLETA_CFG } from './regiao1-batalha-habilidades.js';
import { CLIPES_FLOW } from './regiao1-vfx.js';

test('todos os guias das regiões 3–12 apontam para um retrato do repositório', () => {
  assert.equal(NPCS_REGIOES_3_12.length, 10);
  for (const guia of NPCS_REGIOES_3_12) {
    assert.ok(existsSync(new URL(guia.sprite, import.meta.url)), `${guia.mapa}: ${guia.sprite}`);
  }
});

test('Manto Violeta aponta para o mesmo clipe de disco no kit e no VFX', () => {
  const cfg = MORTALIO_VIOLETA_CFG;
  assert.equal(CLIPES_FLOW[cfg.id].clip, cfg.clip);
  assert.ok(existsSync(new URL(`../../../${cfg.clip}`, import.meta.url)));
});
