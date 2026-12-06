import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { criarCarregadorMontaria, montadoVisivel, multVelocidade, apresentacaoMontaria } from './regiao1-montaria.js';

test('Brumacervo tem metadados e uma folha por movimento e direção', () => {
  const base = new URL('../../../assets/characters/montado/brumacervo/', import.meta.url);
  const meta = JSON.parse(readFileSync(new URL('brumacervo.json', base), 'utf8'));
  for (const d of ['frente', 'esquerda', 'direita', 'costas']) {
    assert.ok(meta.direcoes[d].quadros > 0);
    for (const acao of ['repouso', 'caminhada']) assert.ok(existsSync(new URL(`${acao}-${d}.webp`, base)));
  }
});

test('Montaria só acelera se a apresentação equipada foi carregada', () => {
  const save = { idle: {} };
  assert.equal(multVelocidade(save), 1);
  assert.equal(multVelocidade(save, 'brumacervo'), 2);
  save.idle.montaria = null;
  assert.equal(multVelocidade(save, 'brumacervo'), 1);
  assert.equal(montadoVisivel(save, 'brumacervo'), false);
});

test('Uma tentativa de carregamento por montaria durante a sessão, mesmo se falhar', async () => {
  let consultas = 0;
  const carregar = criarCarregadorMontaria(() => { consultas++; throw new Error('arquivo indisponível'); });
  const ap = apresentacaoMontaria({ idle: {} });
  const pendente = carregar('brumacervo', ap);
  assert.equal(carregar('brumacervo', ap), null);
  assert.equal(await pendente, null);
  assert.equal(carregar('brumacervo', ap), null);
  assert.equal(consultas, 1);
});
