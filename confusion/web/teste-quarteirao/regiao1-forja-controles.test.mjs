import assert from 'node:assert/strict';
import { test } from 'node:test';
import { criarEstadoInicial } from './regiao1-estado.js';
import { prepararContaNova } from './regiao1-conta.js';
import { concederReliquia, nivelMaximoReliquia } from './regiao1-reliquias-regras.js';
import { planoReforco } from './regiao1-reforco-lote.js';
import * as forja from './regiao1-fusao-reliquias-ui.js';

test('Forja explica perto dos botões se falta ouro ou se o lote ultrapassa o teto, só na UI', () => {
  assert.equal(typeof forja.htmlLoteReforcoForja,'function');
  const save = prepararContaNova(criarEstadoInicial(), { inicial:'Sementil', agora:1000 });
  const r = concederReliquia(save, { parte:'coroa', elemento:'planta', raridade:'comum', rng:()=>.5 }).reliquia;
  r.reforco = nivelMaximoReliquia(r.raridade) - 2;
  const antes = structuredClone(save);
  const curto = planoReforco(save,r.id,1), longo = planoReforco(save,r.id,5);
  const {htmlLoteReforcoForja:html}=forja;
  const hf = html(1,curto,{hp:1,atk:0,def:0});
  assert.match(hf, /<button[^>]*aria-describedby="rf-ref-motivo-1 rf-ref-impacto-1"[^>]*disabled/);
  assert.match(hf, /<small id="rf-ref-motivo-1">Ouro insuficiente/);
  const ht = html(5,longo);
  assert.match(ht, /<small id="rf-ref-motivo-5">Este lote passa do limite/);
  assert.doesNotMatch(ht, /ouro<\/button>/);
  assert.deepEqual(save,antes);
  save.recompensas.gold = curto.ouro;
  const ha = html(1,planoReforco(save,r.id,1));
  assert.doesNotMatch(ha,/disabled|rf-ref-motivo/);
});

test('Forja devolve foco ao botão Melhorar certo quando a mesma peça aparece no slot e na Bolsa', () => {
  assert.equal(typeof forja.destinoFocoReforco,'function');
  const slot = {dataset:{relMelhorar:'r1',relMelhorarUid:'m1'}};
  const bolsa = {dataset:{relMelhorar:'r1'}};
  const ficha = {dataset:{eqReliquiasUid:'m1',eqReliquiasParte:'coroa'}};
  const opcoes = [slot,bolsa,ficha];
  const escolher = origem => forja.destinoFocoReforco(opcoes,{origem,id:'r1',uid:'m1',parte:'coroa'});
  assert.equal(escolher({dataset:bolsa.dataset}),bolsa);
  assert.equal(escolher({dataset:slot.dataset}),slot);
  assert.equal(escolher({dataset:ficha.dataset}),ficha);
  const conectada = {...bolsa,isConnected:true};
  assert.equal(escolher(conectada),conectada);
});
