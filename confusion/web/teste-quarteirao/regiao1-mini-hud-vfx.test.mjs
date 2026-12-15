import test from 'node:test';
import assert from 'node:assert/strict';
import { donoPainelHabilidades } from './regiao1-batalha-tela.js';
import { criarCtx, limitarLarguraVfxMini } from './regiao1-vfx.js';
import { caixaDoClipe } from './regiao1-vfx-caixas.js';

const a = { id: 'a0', lado: 'a', especie: 'Sementil', hp: 26 };
const segundo = { id: 'a1', lado: 'a', especie: 'Vaelirion', hp: 10 };
const i = { id: 'i0', lado: 'i', especie: 'Tatuveludo', hp: 30 };

test('painel mini troca para o aliado da vez, conserva o último no turno inimigo e nunca mistura habilidades', () => {
  assert.equal(donoPainelHabilidades(segundo, [a, segundo], a, true), segundo);
  assert.equal(donoPainelHabilidades(i, [a, segundo], segundo, true), segundo);
  assert.equal(donoPainelHabilidades(i, [a, segundo], null, true), a);
  assert.equal(donoPainelHabilidades(i, [a, { ...segundo, hp:0 }], segundo, true), a);
  assert.equal(donoPainelHabilidades(i, [{ ...a, hp:0 }], segundo, true), null);
  assert.equal(donoPainelHabilidades(i, [a], a, false), i, 'HUD legado mantém comportamento');
});

test('efeitos Mini grandes têm limite responsivo, pequeno continua no tamanho original', () => {
  assert.equal(criarCtx({ campanhaMini: true }).campanhaMini, true);
  assert.equal(criarCtx({}).campanhaMini, false);
  for (const arquivo of [
    'assets/confusion/interface/vfx/flow-lote-8/muralha_ramas.mp4',
    'assets/confusion/interface/vfx/flow-lote-1/impacto-ciano.mp4',
  ]) for (const [w,h] of [[1170,650],[390,820]]) {
    const box = caixaDoClipe(arquivo);
    const [x0,y0,x1,y1] = box;
    const prop = 9/16;
    const largura = limitarLarguraVfxMini(5000,prop,box,w,h,true);
    assert.ok(largura < 5000);
    assert.ok(largura*(x1-x0) <= w*.56 + .01);
    assert.ok(largura*prop*(y1-y0) <= h*.50 + .01);
    assert.equal(limitarLarguraVfxMini(60,prop,box,w,h,false),60);
  }
});

test('Nebulimperatriz na Mini deitada é maior que uma F3 comum (teto da fileira não achata)', async () => {
  const { readFile } = await import('node:fs/promises');
  const tela = await readFile(new URL('./regiao1-batalha-tela.js', import.meta.url), 'utf8');
  // Sem a escala visual, --mini-teto limita a altura dela à de uma F3.
  assert.match(tela, /#tela-batalha\[data-previa-hud-mini-302\]:not\(\[data-arena-de-teste\]\) \.tb-campo > \.un\[data-especie="Nebulimperatriz"\] \.un-fig \{ scale: 1\.45; transform-origin: 50% 100%; \}/);
});
