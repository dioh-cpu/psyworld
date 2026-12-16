import assert from 'node:assert/strict';
import { test } from 'node:test';
import { escolherCaixaPalco } from './regiao1-equipe-palco-caixa.js';

const palco = { x0: 0, y0: 20, x1: 500, y1: 620 };
// Espaços no alto, como no PC (painel mais alto que largo).
const espacos = [
  { left: 10, top: 30, right: 78, bottom: 98 }, { left: 10, top: 110, right: 78, bottom: 178 },
  { left: 422, top: 30, right: 490, bottom: 98 }, { left: 422, top: 110, right: 490, bottom: 178 },
];
const comprido = { x0: 0.1, y0: 0.2, x1: 0.8, y1: 0.8, proporcao: 16 / 9 }; // Gotalume
const alto = { x0: 0.3, y0: 0.05, x1: 0.7, y1: 0.95, proporcao: 1 };

test('comprido usa a faixa larga abaixo dos espaços', () => {
  const c = escolherCaixaPalco(palco, espacos, comprido);
  assert.equal(c.nome, 'abaixo');
  assert.equal(c.w, 500);
  assert.ok(c.y >= 178);
});

test('nenhuma caixa encosta nos espaços nem sai do painel', () => {
  for (const s of [comprido, alto]) {
    const c = escolherCaixaPalco(palco, espacos, s);
    assert.ok(c.x >= palco.x0 && c.y >= palco.y0 && c.x + c.w <= palco.x1 && c.y + c.h <= palco.y1);
    for (const e of espacos) {
      const cruza = c.x < e.right && c.x + c.w > e.left && c.y < e.bottom && c.y + c.h > e.top;
      assert.equal(cruza, false, `${c.nome} cruza um espaço`);
    }
  }
});

test('espaços no meio da altura (celular) deixam a coluna central', () => {
  const p = { x0: 0, y0: 16, x1: 514, y1: 290 };
  const e = [
    { left: 6, top: 60, right: 84, bottom: 138 }, { left: 6, top: 163, right: 84, bottom: 241 },
    { left: 430, top: 60, right: 508, bottom: 138 }, { left: 430, top: 163, right: 508, bottom: 241 },
  ];
  const c = escolherCaixaPalco(p, e, alto);
  assert.equal(c.nome, 'centro');
  assert.equal(c.x, 90);
  assert.equal(c.w, 334);
});

test('sem silhueta medida não decide nada', () => {
  assert.equal(escolherCaixaPalco(palco, espacos, null), null);
});
