import test from 'node:test';
import assert from 'node:assert/strict';
import { criarEstadoInicial } from './regiao1-estado.js';
import { prepararContaNova } from './regiao1-conta.js';
import { concederReliquia, equiparReliquia } from './regiao1-reliquias-regras.js';
import { prepararAtalhoReforco, renderizarPainelReliquias } from './regiao1-reliquias-ui.js';

test('Atalho da equipada abre a peça certa na Bolsa, mesmo antiga, e mantém retorno à ficha', () => {
  const save = prepararContaNova(criarEstadoInicial(), { inicial:'Sementil', agora:1_000 });
  const uid = save.idle.equipe[0].uid;
  const conceder = () => concederReliquia(save, { parte:'coroa', elemento:'planta', raridade:'comum', rng:() => 0.5 }).reliquia;
  const peça = conceder();
  assert.equal(equiparReliquia(save, uid, peça.id).ok, true);
  for (let i = 0; i < 44; i++) conceder();
  const st = { uid, contextoEquipe:true, voltaFichaUid:uid, voltaParte:null, parte:'anel', elemento:'fogo', raridade:'rara' };
  const antes = structuredClone(save);
  assert.equal(prepararAtalhoReforco(save, st, peça.id), true);
  assert.deepEqual(save, antes, 'Abrir não reforça a peça nem escreve no save');
  assert.deepEqual([st.uid, st.voltaFichaUid, st.parte, st.elemento, st.raridade], [uid, uid, 'coroa', 'planta', null]);
  const html = renderizarPainelReliquias(save, 0, st);
  assert.equal(/data-rel-item="([^"]+)"/.exec(html)?.[1], peça.id, 'Peça antiga exibida mesmo fora da primeira página');
  assert.match(html, /data-rel-foco-reforco/);
  assert.ok(html.includes(`data-rel-ref="${peça.id}"`));
  assert.ok(html.includes(`data-rel-ref-lote="${peça.id}"`));
  assert.match(html, /data-rel-voltar-equipe="1">← Ficha/);
});

test('Atalho rejeita item fora do slot, dono incorreto e item ausente', () => {
  const save = { idle:{ reliquias:{ bolsa:[{ id:'r1', parte:'coroa', elemento:'planta' }], equipadas:{ a:{ coroa:'r1' } } } } };
  const st = { uid:'b', parte:'anel', elemento:'fogo' };
  const antes = { ...st };
  assert.equal(prepararAtalhoReforco(save, st, 'r1'), false);
  assert.equal(prepararAtalhoReforco(save, st, 'inexistente'), false);
  assert.deepEqual(st, antes);
  save.idle.reliquias.equipadas.a.coroa = 'trocada';
  assert.equal(prepararAtalhoReforco(save, { uid:'a' }, 'r1'), false);
});
