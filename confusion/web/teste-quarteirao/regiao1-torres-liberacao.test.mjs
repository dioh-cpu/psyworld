import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ultimaFaseDoCapitulo } from './regiao1-campanha-mini-regras.js';
import {
  iniciarAndarTorreElemental, iniciarAndarTorreSazonal, iniciarAndarTorreUnica,
  liberacaoTorres, torreLiberada, torresDesbloqueadas,
} from './regiao1-torres-regras.js';
import { iniciarAndarTorreEstrelas, torreEstrelasLiberada } from './regiao1-torre-estrelas-regras.js';

const chefe = (cap) => `${cap}-${ultimaFaseDoCapitulo(cap)}`;
const salvar = (campanhaMini) => ({ idle: { campanhaMini } });
const casos = [
  { chave: 'elemental', cap: 4, iniciar: (s) => iniciarAndarTorreElemental(s, 'chama', 1) },
  { chave: 'unica', cap: 10, iniciar: (s) => iniciarAndarTorreUnica(s, 'ascensao', 1) },
  { tier: 4, cap: 1, iniciar: (s) => iniciarAndarTorreEstrelas(s, 4, 1) },
  { tier: 5, cap: 8, iniciar: (s) => iniciarAndarTorreEstrelas(s, 5, 1) },
];

for (const { chave, tier, cap, iniciar } of casos) {
  const verificar = (save, aberta) => {
    if (tier) assert.equal(torreEstrelasLiberada(save, tier), aberta);
    else {
      assert.equal(liberacaoTorres(save)[chave].liberada, aberta);
      assert.equal(torreLiberada(save, chave), aberta);
      assert.equal(torresDesbloqueadas(save).includes(chave), aberta);
    }
    const antes = structuredClone(save);
    const inicio = iniciar(save);
    assert.equal(inicio.ok, aberta);
    if (!aberta) {
      assert.match(inicio.motivo, new RegExp(`Capítulo ${cap}\\b`));
      assert.deepEqual(save, antes, 'uma tentativa bloqueada não altera o save');
    }
  };
  test(`Torre ${chave ?? `T${tier}`}: desbloqueia após vencer C${cap} em saves atuais e legados`, () => {
    verificar(salvar({ capitulosConcluidos: { [cap]: true } }), true);
    verificar(salvar({ capitulosConcluidos: { [cap]: false }, fases: { [chefe(cap)]: { vencida: true } } }), true);
    verificar(salvar({
      capitulosConcluidos: { [cap]: false },
      fases: {
        [chefe(cap)]: { vencida: false },
        [`${cap}-${ultimaFaseDoCapitulo(cap) - 1}`]: { vencida: true },
        [`${cap}-${ultimaFaseDoCapitulo(cap) + 1}`]: { vencida: true },
      },
    }), false);
  });
}

test('Torres de Estrelas T1–T3 não exigem progresso de campanha', () => {
  for (const tier of [1, 2, 3]) {
    const save = salvar({});
    assert.equal(torreEstrelasLiberada(save, tier), true);
    assert.equal(iniciarAndarTorreEstrelas(save, tier, 1).ok, true);
  }
});

test('Torres de ciclo apagaram os atalhos, não os registros de jogadores', () => {
  const save = salvar({ capitulosConcluidos: { 4: true, 10: true } });
  for (const chave of ['quinzenal', 'mensal']) {
    assert.equal(liberacaoTorres(save)[chave], undefined);
    assert.equal(torreLiberada(save, chave), false);
    assert.equal(torresDesbloqueadas(save).includes(chave), false);
    assert.equal(iniciarAndarTorreSazonal(save, chave, 1).aposentada, true);
  }
  assert.deepEqual(save, salvar({ capitulosConcluidos: { 4: true, 10: true } }));
});
