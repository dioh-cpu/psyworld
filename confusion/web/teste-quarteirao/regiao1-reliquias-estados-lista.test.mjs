import assert from 'node:assert/strict';
import { test } from 'node:test';
import { criarEstadoInicial } from './regiao1-estado.js';
import { prepararContaNova } from './regiao1-conta.js';
import { concederReliquia } from './regiao1-reliquias-regras.js';
import { renderizarPainelReliquias, tratarCliqueReliquias } from './regiao1-reliquias-ui.js';

const conta = () => prepararContaNova(criarEstadoInicial(), { inicial:'Sementil', agora:1_000 });

test('Bolsa distingue inventário vazio de um filtro que exclui as peças existentes', () => {
  const save = conta();
  assert.match(renderizarPainelReliquias(save,0,{}), /Nenhuma relíquia na bolsa\./);
  assert.doesNotMatch(renderizarPainelReliquias(save,0,{}), /corresponde aos filtros/);
  concederReliquia(save, { parte:'coroa', elemento:'planta', raridade:'comum', rng:()=>.5 });
  const html = renderizarPainelReliquias(save,0,{ parte:'anel' });
  assert.match(html, /Nenhuma relíquia corresponde aos filtros\./);
  assert.match(html, /data-rel-limpar-filtros/);
});

test('Mostrar mais põe foco na primeira peça revelada, inclusive na página final', () => {
  const save = conta();
  const st = {};
  for (let i=0;i<61;i++) concederReliquia(save, { parte:'coroa', elemento:'planta', raridade:'comum', rng:()=>.5 });
  let itens = [];
  let foco = null;
  const render = () => {
    const html = renderizarPainelReliquias(save,0,st);
    itens = [...html.matchAll(/data-rel-item="([^"]+)"/g)].map(([,id])=>({focus:()=>{ foco=id; }}));
  };
  render();
  assert.equal(itens.length, 40);
  const modal = {querySelectorAll:selector=>{assert.equal(selector,'[data-rel-item]'); return itens;}};
  assert.equal(tratarCliqueReliquias({relMais:'1'}, {save,st,render,origem:{closest:()=>modal},salvar:()=>assert.fail('Paginar não salva') }),true);
  assert.equal(itens.length,61);
  assert.equal(foco, 'rel_21');
});
