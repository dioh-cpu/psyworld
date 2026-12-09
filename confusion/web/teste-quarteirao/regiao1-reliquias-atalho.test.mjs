import test from 'node:test';
import assert from 'node:assert/strict';
import { criarEstadoInicial } from './regiao1-estado.js';
import { prepararContaNova } from './regiao1-conta.js';
import { concederReliquia, equiparReliquia } from './regiao1-reliquias-regras.js';
import { prepararAtalhoReforco, renderizarPainelReliquias, tratarCliqueReliquias } from './regiao1-reliquias-ui.js';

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
  assert.ok(html.includes(`data-rel-melhorar="${peça.id}"`));
  assert.doesNotMatch(html, /data-rel-ref(?:-lote)?=/);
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

test('Todas as peças equipadas oferecem o atalho nos dois lados, mas sem ações de gasto na Bolsa', () => {
  const save = prepararContaNova(criarEstadoInicial(), { inicial:'Sementil', agora:1_000 });
  const uid = save.idle.equipe[0].uid;
  for (const parte of ['coroa', 'amuleto', 'anel', 'talisma']) {
    const item = concederReliquia(save, { parte, elemento:'planta', raridade:'incomum', rng:()=>0.5 }).reliquia;
    assert.equal(equiparReliquia(save, uid, item.id).ok, true);
    const st = { uid, contextoEquipe:true };
    assert.equal(prepararAtalhoReforco(save, st, item.id), true);
    const html = renderizarPainelReliquias(save, 0, st);
    const esquerda = html.slice(html.indexOf('<aside class="rel-alvo"'), html.indexOf('</aside>'));
    const direita = html.slice(html.indexOf('<section class="rel-picker"'));
    assert.ok(esquerda.includes(`data-rel-melhorar="${item.id}" data-rel-melhorar-uid="${uid}"`));
    assert.ok(direita.includes(`data-rel-melhorar="${item.id}"`));
    assert.doesNotMatch(html, /data-rel-ref(?:-lote)?=/);
  }
});

test('Bolsa geral oferece Forja Escarlate sem abrir o menu de guias', () => {
  const save = prepararContaNova(criarEstadoInicial(), { inicial:'Sementil', agora:1_000 });
  const html = renderizarPainelReliquias(save, 0, {});
  assert.match(html, /data-rel-fundir="1">Forja Escarlate/);
  assert.match(html, /id="rel-ferramentas" hidden/);
  assert.doesNotMatch(html, /Forja e guia/);
});

test('Selecionar compatível mantém à vista a peça antiga da Bolsa filtrada', () => {
  const save = prepararContaNova(criarEstadoInicial(), { inicial:'Sementil', agora:1_000 });
  const uid = save.idle.equipe[0].uid;
  save.idle.equipe.push({uid:'segundo',especie:'Gotalume',nivel:5,estrelas:1,tier:1});
  const conceder = (elemento) => concederReliquia(save, { parte:'coroa', elemento, raridade:'comum', rng:() => .5 }).reliquia;
  const peca = conceder('agua');
  for (let i = 0; i < 50; i++) conceder('planta');
  const st = { uid, elemento:'agua', parte:'coroa', raridade:'comum' };
  const filtro = { elemento:st.elemento, parte:st.parte, raridade:st.raridade };
  const rota = new RegExp(`data-rel-uid="segundo" data-rel-foco="${peca.id}"`);
  assert.match(renderizarPainelReliquias(save,0,st), rota);
  const antes = structuredClone(save);
  let htmlApos = '';
  let focou = false;
  assert.equal(tratarCliqueReliquias({ relUid:'segundo', relFoco:peca.id }, {
    save, st, salvar: () => assert.fail('selecionar não salva'),
    render: () => { htmlApos = renderizarPainelReliquias(save,0,st); },
    focarItem: id => {
      assert.equal(id, peca.id);
      const botao = htmlApos.match(new RegExp(`data-rel-eq="${id}"[^>]*`))?.[0];
      assert.match(botao, /title="Equipar no Onírico selecionado"/);
      assert.doesNotMatch(botao, /disabled/);
      focou = true;
    },
  }), true);
  assert.ok(focou);
  assert.deepEqual(st, { uid:'segundo', ...filtro, focoReforco:null });
  assert.deepEqual(save, antes);
});
