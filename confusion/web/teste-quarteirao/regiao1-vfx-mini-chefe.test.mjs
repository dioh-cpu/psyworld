import test from 'node:test';
import assert from 'node:assert/strict';
import { caixaDoClipe } from './regiao1-vfx-caixas.js';
import { clipeElemental, limitarLarguraVfxMini, limitarProceduralMini, medirClipeNoCorpo } from './regiao1-vfx.js';
import { FASES_CAMPANHA_POR_ID } from './regiao1-campanha-mini-regras.js';
import { KITS_CHEFES } from './regiao1-batalha-habilidades.js';

const paths = 'assets/confusion/interface/vfx/';
const fmt = 9/16;

test('os clipes de combate do Guardião do Sino deixam margem em retrato e paisagem', () => {
  const chefe = FASES_CAMPANHA_POR_ID['1-10'].ondas.at(-1).find(([, , , op]) => op.chefe);
  assert.equal(chefe[0], 'Guardião do Sino');
  assert.equal(chefe[2], 'luz');
  assert.deepEqual(KITS_CHEFES[chefe[0]].map(h => h.id), ['badalo_sagrado','eco_do_campanario','dobre_da_colheita']);
  const clipes = KITS_CHEFES[chefe[0]].map(h => clipeElemental(h).clip);
  assert.deepEqual(clipes, [
    paths+'flow-lote-3/explosao-dourada.mp4',
    paths+'flow-lote-3/explosao-dourada.mp4',
    paths+'flow-lote-4/lua-rubra.mp4',
  ]);
  for (const clip of new Set(clipes)) {
    const box = caixaDoClipe(clip);
    for (const [W,H] of [[390,820],[800,420]]) {
      for (const emArea of [false,true]) {
        const w = limitarLarguraVfxMini(1800,fmt,box,W,H,emArea);
        assert.ok(w <= W * (emArea ? .66 : .56));
        assert.ok(w * fmt <= H * (emArea ? .62 : .52) + .001);
        assert.ok(w * (box[2]-box[0]) <= W*(emArea ? .56 : .42) + .001);
        assert.ok(w * fmt * (box[3]-box[1]) <= H*(emArea ? .50 : .42) + .001);
      }
    }
  }
});

test('entrada/derrota do chefe respeitam capa da Mini sem perder centro/pés nem afetar arenas antigas', () => {
  const c = {x:570,y:170,w:370,h:320,pe:320};
  const campo = {clientWidth:800,clientHeight:420};
  for (const [arquivo,chao,escala] of [['entrada-luz',true,1.25],['derrota-luz',false,1.15]]) {
    const box = caixaDoClipe(paths + 'flow-lote-7/' + arquivo + '.mp4');
    const mini = medirClipeNoCorpo({campo,campanhaMini:true},c,box,fmt,chao,escala);
    const outro = medirClipeNoCorpo({campo,campanhaMini:false},c,box,fmt,chao,escala);
    assert.ok(mini.larg < outro.larg);
    assert.ok(mini.alt <= campo.clientHeight * .52 + .001);
    assert.ok(Math.abs(mini.left + mini.larg*(box[0]+box[2])/2 - c.x) < .001);
    const ancoraY = chao ? box[3] : (box[1]+box[3])/2;
    assert.ok(Math.abs(mini.top + mini.alt * ancoraY - (chao ? c.pe + c.h*.04 : c.y)) < .001);
    assert.equal(mini.opacidade,.72);
    assert.equal(outro.opacidade,1);
  }
});

test('ondas de Fúria, colunas, e extensão de água usam dimensões da Mini sem mudar outras arenas', () => {
  const campo = {clientWidth:400,clientHeight:800};
  const mini = {campo,campanhaMini:true};
  assert.equal(limitarProceduralMini(mini,500,.30),120);
  assert.equal(limitarProceduralMini(mini,500,.44,'altura'),352);
  assert.equal(limitarProceduralMini(mini,500,.36,'largura'),144);
  assert.equal(limitarProceduralMini(mini,40,.36,'largura'),40);
  assert.equal(limitarProceduralMini({campo},500,.36,'largura'),500);
});
