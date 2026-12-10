import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import * as mochila from './regiao1-mochila-ovo-fila.js';

test('eclosão da Mochila identifica o T5 Permanente do Passe Premium no nível 50', () => {
  assert.equal(typeof mochila.contextoRevelacaoOvoMochila,'function');
  const ovo = { tipo:'ovoT5', subtipo:'ovoT5Permanente', origem:'passe-premium-2026-12', especie:'Gotalume', elemento:'agua', temporada:'2026-12', tema:'permanente', tier:5 };
  const copia = structuredClone(ovo);
  assert.deepEqual(mochila.contextoRevelacaoOvoMochila(ovo), {
    titulo:'Passe Premium · Nível 50', nivel:50, edicao:'padrao',
    ovo:{ ...ovo, nome:'Ovo de Gotalume' },
  });
  assert.deepEqual(ovo,copia);
});

test('eclosão de ovo temático de evento não inventa nível do Passe nem tema de Dinossauros', () => {
  assert.equal(typeof mochila.contextoRevelacaoOvoMochila,'function');
  const ovo = { tipo:'ovoT5', origem:'evento-natal', tier:5 };
  const ctx = mochila.contextoRevelacaoOvoMochila(ovo);
  assert.equal(ctx.titulo,'Chocagem de ovo');
  assert.equal(ctx.nivel,1);
  assert.equal(ctx.ovo.nome,'Ovo Onírico');
  assert.equal(ctx.edicao,'padrao');
  assert.equal(mochila.contextoRevelacaoOvoMochila({ ...ovo, origem:'passe-2026-12', tema:'dragoes' }).titulo,'Passe · Nível 100');
});

test('Pular também encerra a animação de ovo em andamento, sem repetir a carta', () => {
  const arquivo = readFileSync(new URL('./regiao1-revelacao.js',import.meta.url),'utf8');
  const revela = arquivo.slice(arquivo.indexOf('export function revelarOvo('));
  assert.match(revela, /closest\('\[data-pular\]'\)[^\n]*pular\(\)/);
  const pular = revela.match(/const pular = \(\) => \{([\s\S]*?)\n    \};/)[1];
  assert.match(pular, /if \(cartaMostrada \|\| !recompensa\) return;/);
  assert.match(pular, /feito = true;[\s\S]*animacao\.cancel\(\);[\s\S]*mostrarCarta\(false\)/);
  assert.match(revela,/const mostrarCarta = \(comEfeito\) => \{\s*if \(cartaMostrada\) return;\s*cartaMostrada = true/);
  assert.match(revela,/finished.catch\(\(\) => \{\}\);\s*if \(cartaMostrada\) return;/);
});
