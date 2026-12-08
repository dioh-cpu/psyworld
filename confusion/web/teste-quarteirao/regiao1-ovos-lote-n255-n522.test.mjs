// Lote ovos N255 + N522.
// N522 — incubarOvo não pode lançar com mochila.ovos não-array (mesma regra
// do N512; PR #628/#629: cada sítio consumidor valida antes de mutar
// mochila.ovos). N255 — o ovo do banner semanal carrega o tier da entrada
// do pool (o mesmo tier que o banner daria à espécie invocada direto).
// N71 fora deste lote: sem fonte confiável espécie→tier no HEAD (ver log
// fix-lote-ovos-n71-n255-n522.md) — segue aberto. Sem mudar chances, tiers
// de espécies, economia ou a Nebulimperatriz (sub-caso dela intacto).
import test from 'node:test';
import assert from 'node:assert/strict';
import { criarEstadoInicial } from './regiao1-estado.js';
import { garantirEstadoIdle } from './regiao1-idle.js';
import { incubarOvo } from './regiao1-incubadora-regras.js';
import {
  NEBULIMPERATRIZ,
  NEBULIMPERATRIZ_TIER,
  TABELA_BANNER_SEMANAL_NEBULIMPERATRIZ,
} from './regiao1-banner-semanal-nebulimperatriz-dados.js';
import { concederPremioBannerSemanal } from './regiao1-banner-semanal-nebulimperatriz-regras.js';
import { poolBanner } from './regiao1-exp-regras.js';
import { tierDoOvo } from './regiao1-ovos-regras.js';

const T0 = Date.UTC(2026, 10, 23, 12, 0, 0);
const rngFixo = (v) => () => v;
const linha = (id) => TABELA_BANNER_SEMANAL_NEBULIMPERATRIZ.find((l) => l.id === id);
const saveComOvos = (ovos) => {
  const s = criarEstadoInicial();
  garantirEstadoIdle(s, T0);
  s.idle.mochila.ovos = ovos;
  return s;
};
// rngFixo(0.5): 1ª chamada evita a Nebulimperatriz (0,1%/1%); 2ª escolhe a
// entrada do pool no índice floor(0.5 * len) — a mesma nos dois casos.
const entradaPoolRng05 = () => {
  const pool = poolBanner();
  return pool[Math.floor(0.5 * pool.length) % pool.length];
};

test('N522: incubarOvo com mochila.ovos string não lança e não incuba nada', () => {
  const s = saveComOvos('x');
  const r = incubarOvo(s, 0, T0);
  assert.equal(r.ok, false, 'sem ovo incubável, sem throw');
  assert.equal(r.motivo, 'Nenhum ovo na mochila.');
  assert.equal(Array.isArray(s.idle.mochila.ovos), true, 'ovos normalizado para array');
  assert.equal(s.idle.mochila.ovos.length, 0, 'nenhum ovo inventado');
});

test('N522: ovo comum válido incuba na vaga (regressão)', () => {
  const s = saveComOvos([{ especie: 'Fanalino', forma: 'natural', obtidoEm: T0 }]);
  const r = incubarOvo(s, 0, T0);
  assert.equal(r.ok, true);
  assert.equal(r.naHora, false, 'ovo comum ocupa vaga');
  assert.equal(s.idle.mochila.ovos.length, 0, 'ovo sai da mochila');
  assert.equal(s.idle.incubadora.chocando.length, 1, 'ovo na Incubadora');
  assert.equal(s.idle.incubadora.chocando[0].ovo.especie, 'Fanalino');
});

test('N522: ovo de banner choca na hora (regressão)', () => {
  const s = saveComOvos([{ especie: 'Fanalino', forma: 'natural', origem: 'banner-semanal-nebulimperatriz', obtidoEm: T0 }]);
  const r = incubarOvo(s, 0, T0);
  assert.equal(r.ok, true);
  assert.equal(r.naHora, true, 'ovo de banner não ocupa vaga');
  assert.equal(s.idle.mochila.ovos.length, 0, 'ovo sai da mochila');
});

test('N255: ovo_aleatorio do Permanente carrega o tier da entrada do pool', () => {
  const s = { idle: {}, recompensas: { diamantes: 10000, gold: 0 } };
  concederPremioBannerSemanal(s, linha('ovo_aleatorio'), rngFixo(0.5));
  const ovo = s.idle.mochila.ovos[0];
  const entrada = entradaPoolRng05();
  assert.equal(ovo.especie, entrada.especie, 'espécie sorteada do pool');
  assert.equal(ovo.shiny, false);
  assert.equal(ovo.tier, entrada.tier, 'tier carimbado do pool, não o fallback 2');
  assert.equal(tierDoOvo(ovo), entrada.tier, 'choca no tier do pool');
});

test('N255: ovo_shiny do Permanente carrega o tier da entrada do pool', () => {
  const s = { idle: {}, recompensas: { diamantes: 10000, gold: 0 } };
  concederPremioBannerSemanal(s, linha('ovo_shiny'), rngFixo(0.5));
  const ovo = s.idle.mochila.ovos[0];
  const entrada = entradaPoolRng05();
  assert.equal(ovo.especie, entrada.especie, 'espécie sorteada do pool');
  assert.equal(ovo.shiny, true);
  assert.equal(ovo.tier, entrada.tier, 'tier carimbado do pool, não o fallback 2');
  assert.equal(tierDoOvo(ovo), entrada.tier, 'choca no tier do pool');
});

test('N255: ovo da Nebulimperatriz segue T6 pela origem (regressão, fora da varredura)', () => {
  const s = { idle: {}, recompensas: { diamantes: 10000, gold: 0 } };
  concederPremioBannerSemanal(s, linha('ovo_aleatorio'), rngFixo(0.0005));
  const ovo = s.idle.mochila.ovos[0];
  assert.equal(ovo.especie, NEBULIMPERATRIZ);
  assert.equal(ovo.tier, NEBULIMPERATRIZ_TIER, 'tier 6 via origem, sem tocar no sub-caso');
  assert.equal(tierDoOvo(ovo), NEBULIMPERATRIZ_TIER);
});
