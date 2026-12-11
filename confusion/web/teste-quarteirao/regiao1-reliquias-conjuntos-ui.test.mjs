import test from 'node:test';
import assert from 'node:assert/strict';
import { criarEstadoInicial } from './regiao1-estado.js';
import { prepararContaNova } from './regiao1-conta.js';
import { concederReliquia, desequiparReliquia, equiparReliquia, perfilCombateEquipamento } from './regiao1-reliquias-regras.js';
import { renderizarPainelReliquias } from './regiao1-reliquias-ui.js';
import { previaEquipamentoMini } from './regiao1-ficha-equip-mini.js';

const ativo = /data-rel-bonus-conjunto-ativo="furia"/;
const nenhum = /Nenhum bônus de conjunto ativo/;
const ficha = (save, uid, parte = 'coroa') => renderizarPainelReliquias(save,0,{uid,contextoEquipe:true,parte});
const init = () => {
  const save=prepararContaNova(criarEstadoInicial(),{inicial:'Sementil',agora:1_000});
  return {save, membro:save.idle.equipe[0]};
};
const gerar = (save, parte) => concederReliquia(save, { parte, conjunto:'furia', elemento:'planta', raridade:'comum', principalAttr:'vida_pct', rng:()=>.5 }).reliquia;

test('bolsa vazia declara sem bônus e o espaço vazio selecionado não se declara ativo', () => {
  const {save,membro} = init();
  const html = ficha(save,membro.uid);
  assert.match(html, nenhum);
  assert.match(html, /Selecione|Selecionada/);
  assert.match(html, /Vazia/);
  assert.doesNotMatch(html, ativo);
  assert.doesNotMatch(html, /Prévia do conjunto: Fúria/);
  const p = perfilCombateEquipamento(save,membro.uid);
  assert.deepEqual(p.conjuntosAtivos, []);
  assert.equal(p.ataquePct, 0);
  assert.equal(previaEquipamentoMini(save,membro),null);
});

test('relíquia solta na Bolsa só exibe prévia rotulada; não muda os atributos da ficha ou da Mini', () => {
  const {save,membro} = init();
  gerar(save,'coroa');
  const html = ficha(save,membro.uid);
  assert.match(html, /Prévia do conjunto: Fúria/);
  assert.match(html, /Só se aplica ao equipar 2 ou 4 peças desse conjunto no mesmo Onírico/);
  assert.match(html, nenhum);
  assert.doesNotMatch(html, ativo);
  const p = perfilCombateEquipamento(save,membro.uid);
  assert.equal(p.ataquePct,0);
  assert.equal(p.vidaFlat,0);
  assert.equal(previaEquipamentoMini(save,membro),null);
});

test('aplica 2 e 4 peças somente ao dono, retira bônus abaixo de 2 e volta aos atributos base após tirar a última', () => {
  const {save,membro} = init();
  const uid = membro.uid;
  const outro = {uid:'segundo',especie:'Gotalume',nivel:5,estrelas:1,tier:1};
  save.idle.equipe.push(outro);
  save.idle.formacao = [uid,outro.uid,null,null];
  const pecas = ['coroa','amuleto','anel','talisma'].map(p=>gerar(save,p));
  const base = perfilCombateEquipamento(save,uid);
  assert.equal(previaEquipamentoMini(save,membro),null);
  assert.ok(equiparReliquia(save,uid,pecas[0].id).ok);
  assert.doesNotMatch(ficha(save,uid), ativo);
  assert.match(ficha(save,uid), /1 peça equipada/);
  assert.ok(equiparReliquia(save,uid,pecas[1].id).ok);
  assert.match(ficha(save,uid), /data-rel-bonus-conjunto-ativo="furia"><b>Ativo · 2 peças/);
  assert.equal(perfilCombateEquipamento(save,uid).ataquePct,.15);
  assert.ok(previaEquipamentoMini(save,membro).atk.delta > 0);
  assert.doesNotMatch(ficha(save,outro.uid), ativo);
  assert.match(ficha(save,outro.uid), nenhum);
  assert.equal(perfilCombateEquipamento(save,outro.uid).ataquePct,0);
  for (const p of pecas.slice(2)) assert.ok(equiparReliquia(save,uid,p.id).ok);
  assert.match(ficha(save,uid), /data-rel-bonus-conjunto-ativo="furia"><b>Ativo · 4 peças/);
  assert.equal(perfilCombateEquipamento(save,uid).ataquePct,.35);
  for (const p of ['talisma','anel','amuleto']) assert.ok(desequiparReliquia(save,uid,p).ok);
  assert.match(ficha(save,uid), nenhum);
  assert.doesNotMatch(ficha(save,uid), ativo);
  assert.equal(perfilCombateEquipamento(save,uid).ataquePct,0);
  assert.ok(desequiparReliquia(save,uid,'coroa').ok);
  assert.deepEqual(perfilCombateEquipamento(save,uid),base);
  assert.equal(previaEquipamentoMini(save,membro),null);
});

test('N517: os quatro destinos vazios têm rótulo, sem fingir peça equipada', () => {
  const {save,membro} = init();
  const botoes = () => [...ficha(save, membro.uid).matchAll(
    /class="rel-destino-slot[^>]*><button[^>]+data-rel-fparte="[^"]+"[^>]*>(.*?)<\/button>/g
  )].map(m => m[1]);
  assert.deepEqual(botoes(), ['Coroa', 'Amuleto', 'Anel', 'Talismã']);
  assert.ok(equiparReliquia(save, membro.uid, gerar(save, 'coroa').id).ok);
  const html = botoes();
  assert.match(html[0], /<img.*coroa-comum\.png/);
  assert.deepEqual(html.slice(1), ['Amuleto', 'Anel', 'Talismã']);
});

test('Caçador anuncia os mesmos marcos que a prévia e ativa o bônus na terceira peça', () => {
  const {save,membro} = init();
  const pecas = ['coroa','amuleto','anel'].map(parte => concederReliquia(save, {
    parte, conjunto:'cacador', elemento:'planta', raridade:'comum', rng:()=>.5,
  }).reliquia);
  const previa = /Prévia do conjunto: Caçador.*?Só se aplica ao equipar 2, 3 ou 4 peças desse conjunto no mesmo Onírico/;
  assert.match(ficha(save,membro.uid), previa);
  assert.doesNotMatch(ficha(save,membro.uid), /data-rel-bonus-conjunto-ativo="cacador"/);
  for (const peca of pecas) assert.ok(equiparReliquia(save,membro.uid,peca.id).ok);
  assert.match(ficha(save,membro.uid), /data-rel-bonus-conjunto-ativo="cacador"><b>Ativo · 3 peças/);
});

test('bônus secundários mostram cada espaço, inclusive repetições, sem depender das travas', async () => {
  const {save,membro}=init();
  const item=gerar(save,'coroa');
  item.secundarios=[
    {attr:'def_pct',valor:.05},
    {attr:'def_pct',valor:.07,trancado:true},
  ];
  const {resumoAtributosSecundariosReliquia}=await import('./regiao1-reliquias-ui.js');
  assert.equal(resumoAtributosSecundariosReliquia(item),'DEF +5% · 🔒 DEF +7%');
  assert.equal(resumoAtributosSecundariosReliquia(null),'');
  const html=ficha(save,membro.uid);
  assert.match(html,/<b>Secundários:<\/b> DEF \+5% · 🔒 DEF \+7%/);
  assert.doesNotMatch(html,/\.rel-bonus-sec-inline\s*\{\s*display:\s*none/);
});
