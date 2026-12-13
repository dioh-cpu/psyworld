import test from 'node:test';
import assert from 'node:assert/strict';
import { cacheEnquadramentoClipe, CLIPES_FLOW, iniciarClipeVfxComPrazo, usaPrazoBrotoFertilMini } from './regiao1-vfx.js';

test('VFX mantém a reprodução normal com áudio', async () => {
  const som = [];
  const v = { muted: false, async play() { som.push(!this.muted); } };
  assert.equal(await iniciarClipeVfxComPrazo(v), 'tocando');
  assert.deepEqual(som, [true]);
});

test('VFX repete mudo só se o navegador rejeita o áudio', async () => {
  const som = [];
  const v = { muted: false, async play() { som.push(!this.muted); if (!this.muted) throw Error('Autoplay'); } };
  assert.equal(await iniciarClipeVfxComPrazo(v), 'tocando');
  assert.deepEqual(som, [true, false]);
  const mudo = { muted: true, async play() { throw Error('Sem reprodução'); } };
  assert.equal(await iniciarClipeVfxComPrazo(mudo), 'falhou');
});

test('VFX abandona play pendente e não repete mudo após rejeição atrasada', async () => {
  let chamadas = 0;
  let rejeitar;
  const v = { muted: false, play() { chamadas++; return new Promise((_, r) => { rejeitar = r; }); } };
  assert.equal(await iniciarClipeVfxComPrazo(v, 15), 'tempo');
  rejeitar(Error('Falha chegou depois do prazo'));
  await Promise.resolve();
  assert.equal(chamadas, 1);
  assert.equal(v.muted, false);
});

test('prazo só do arquivo oficial Broto Fértil na Mini, sem alcançar Nebulimperatriz', () => {
  const clip = CLIPES_FLOW.broto_fertil.clip;
  const contexto = { campanhaMini: true, campo: { querySelector: () => null } };
  const ator = { dataset: { especie: 'Sementil' } };
  const alvejada = { dataset: { especie: 'Nebulimperatriz' } };
  const alvo = { dataset: { especie: 'Brasinha' } };
  const ev = { hab: { id: 'broto_fertil' }, especieAtor: 'Sementil' };
  assert.equal(usaPrazoBrotoFertilMini(contexto, clip, ev, ator, [alvo]), true);
  assert.equal(usaPrazoBrotoFertilMini({ ...contexto, campanhaMini: false }, clip, ev, ator, [alvo]), false);
  assert.equal(usaPrazoBrotoFertilMini(contexto, CLIPES_FLOW.raiz_viva.clip, ev, ator, [alvo]), false);
  assert.equal(usaPrazoBrotoFertilMini(contexto, '/outro/broto_fertil.mp4', ev, ator, [alvo]), false);
  assert.equal(usaPrazoBrotoFertilMini(contexto, clip, { ...ev, hab: { id: 'raiz_viva' } }, ator, [alvo]), false);
  assert.equal(usaPrazoBrotoFertilMini(contexto, clip, ev, alvejada, [alvo]), false);
  assert.equal(usaPrazoBrotoFertilMini(contexto, clip, { ...ev, especieAtor: 'Nebulimperatriz' }, ator, [alvo]), false);
  assert.equal(usaPrazoBrotoFertilMini(contexto, clip, ev, ator, [alvo, alvejada]), false);
  assert.equal(usaPrazoBrotoFertilMini({ ...contexto, campo: { querySelector: () => alvejada } }, clip, ev, ator, [alvo]), false);
});

test('VFX só mede e escreve enquadramento se ele mudar', () => {
  let mediu = 0, estilo = 'caixa-a';
  const escritas = [];
  const cache = cacheEnquadramentoClipe(() => { mediu++; return estilo; }, s => escritas.push(s));
  for (let i = 0; i < 120; i++) assert.equal(cache.atualizar(), true);
  assert.equal(mediu, 1);
  assert.deepEqual(escritas, ['caixa-a']);
  cache.invalidar();
  assert.equal(cache.atualizar(), true);
  assert.equal(mediu, 2);
  assert.deepEqual(escritas, ['caixa-a']);
  cache.invalidar();
  estilo = null;
  assert.equal(cache.atualizar(), false);
  estilo = 'caixa-b';
  assert.equal(cache.atualizar(), true);
  assert.deepEqual(escritas, ['caixa-a', 'caixa-b']);
});
