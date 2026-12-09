import assert from 'node:assert/strict';
import { test } from 'node:test';
import { criarEstadoInicial } from './regiao1-estado.js';
import { prepararContaNova } from './regiao1-conta.js';
import { concederReliquia, equiparReliquia, reliquiasDe } from './regiao1-reliquias-regras.js';
import { renderizarPainelReliquias, tratarCliqueReliquias } from './regiao1-reliquias-ui.js';

const conta = () => prepararContaNova(criarEstadoInicial(), {inicial:'Sementil',agora:1_000});
const botao = (html, tipo) => html.match(new RegExp(`<button[^>]+data-rel-preset-${tipo}=([^>]+)>`))?.[0];
const obter = (save, parte) => concederReliquia(save, {parte, elemento:'planta', raridade:'comum', rng:()=>.5}).reliquia;

test('Predefinição indisponível é explicada; vazio legado não aplica nem desmonta o conjunto atual', () => {
  const save=conta(), uid=save.idle.equipe[0].uid, st={uid};
  const html=()=>renderizarPainelReliquias(save,0,st);
  assert.match(html(),/Nenhum conjunto salvo/);
  assert.match(botao(html(),'save'),/disabled/);
  assert.match(botao(html(),'load'),/disabled/);
  const peca=obter(save,'coroa');
  assert.ok(equiparReliquia(save,uid,peca.id).ok);
  reliquiasDe(save).predefinicoes[uid]={padrao:{}};
  assert.doesNotMatch(botao(html(),'save'),/disabled/);
  assert.match(botao(html(),'load'),/disabled/);
  tratarCliqueReliquias({relPresetLoad:uid},{save,st,salvar:()=>assert.fail('Preset vazio não salva'),render:()=>{},mostrarToast:()=>{}});
  assert.equal(save.idle.reliquias.equipadas[uid].coroa,peca.id);
  assert.match(html(),/data-rel-preset-aviso[^>]*>Nenhum conjunto salvo/);
});

test('Salvar e Aplicar mantêm a área de opções aberta e exibem o resultado em vez de só avisar fora do painel', () => {
  const save=conta(), uid=save.idle.equipe[0].uid, st={uid};
  const peca=obter(save,'coroa'), extra=obter(save,'anel');
  assert.ok(equiparReliquia(save,uid,peca.id).ok);
  let html='';
  let focou=0;
  const detalhes={open:false,querySelector:()=>({focus:()=>{focou++;}})};
  const origem={closest:()=>({querySelector:()=>detalhes})};
  const render=()=>{html=renderizarPainelReliquias(save,0,st); detalhes.open=false;};
  const ops={save,st,salvar:()=>{},render,mostrarToast:()=>{},origem};
  tratarCliqueReliquias({relPresetSave:uid},ops);
  assert.ok(detalhes.open);
  assert.match(html,/Conjunto salvo: 1 relíquia\./);
  assert.match(html,/data-rel-preset-aviso[^>]*>💾 Predefinição salva!/);
  assert.ok(equiparReliquia(save,uid,extra.id).ok);
  tratarCliqueReliquias({relPresetLoad:uid},ops);
  assert.ok(detalhes.open);
  assert.match(html,/data-rel-preset-aviso[^>]*>📥 Predefinição aplicada! \(1 extra\(s\) desequipada\(s\)\)/);
  assert.equal(save.idle.reliquias.equipadas[uid].coroa,peca.id);
  assert.equal(save.idle.reliquias.equipadas[uid].anel,undefined);
  assert.equal(focou,2);
});
