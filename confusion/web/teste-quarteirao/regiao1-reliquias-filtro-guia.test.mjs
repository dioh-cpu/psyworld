import assert from 'node:assert/strict';
import { test } from 'node:test';
import { criarEstadoInicial } from './regiao1-estado.js';
import { prepararContaNova } from './regiao1-conta.js';
import { concederReliquia, desmontarReliquia, equiparReliquia } from './regiao1-reliquias-regras.js';
import { bonusFarmReliquias } from './regiao1-reliquias-farm.js';
import { renderizarPainelReliquias } from './regiao1-reliquias-ui.js';
import { TUTORIAIS_MODOS } from './regiao1-tutoriais-modos.js';

const conta = () => prepararContaNova(criarEstadoInicial(), {inicial:'Sementil',agora:1_000});
const opcoesEl = html => html.match(/<select[^>]+data-rel-filtro="relFel"[^>]*>(.*?)<\/select>/)?.[1];

test('filtro Dragão continua identificado depois de desmontar sua última relíquia', () => {
  const save = conta();
  concederReliquia(save, {parte:'coroa',elemento:'planta',raridade:'comum',rng:()=>.5});
  const p = concederReliquia(save, {parte:'coroa',elemento:'dragao',raridade:'comum',rng:()=>.5}).reliquia;
  const st = {uid:save.idle.equipe[0].uid,elemento:'dragao'};
  assert.match(opcoesEl(renderizarPainelReliquias(save,0,st)),/value="dragao" selected/);
  assert.ok(desmontarReliquia(save,p.id).ok);
  const html = renderizarPainelReliquias(save,0,st);
  assert.match(opcoesEl(html),/value="dragao" selected/);
  assert.doesNotMatch(opcoesEl(html),/value="todos" selected/);
  assert.match(html,/Nenhuma relíquia corresponde aos filtros/);
});

test('guia e tutorial não dizem que todos os bônus de conjunto substituem os anteriores', () => {
  const save = conta();
  const uid = save.idle.equipe[0].uid;
  for (const parte of ['coroa','amuleto','anel','talisma']) {
    const p = concederReliquia(save,{parte,elemento:'planta',conjunto:'cacador',raridade:'comum',rng:()=>.5}).reliquia;
    assert.ok(equiparReliquia(save,uid,p.id).ok);
  }
  const base = bonusFarmReliquias(save);
  const farm = bonusFarmReliquias(save,{incluirCacador:true});
  for (const [campo,delta] of [['dropRaroExtra',.10],['ouro',.30],['xp',.30]])
    assert.ok(Math.abs(farm[campo]-base[campo]-delta)<1e-9);
  const html = renderizarPainelReliquias(save,0,{uid,ferramentasAbertas:true,guiaAberto:true});
  assert.match(html,/Caçador acumula os de 2, 3 e 4 peças/);
  assert.doesNotMatch(html,/o bônus de 4 peças substitui o de 2/);
  assert.match(TUTORIAIS_MODOS.reliquias.texto,/No Caçador, os bônus de 2, 3 e 4 peças se acumulam/);
});
