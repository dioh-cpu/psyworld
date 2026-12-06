import { NOMES_NA_ORDEM_NUMERICA } from './regiao1-codex-numeros.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { entradasCodex, entradasCodexComEvolucoes, filtrarEntradasCodex } from './regiao1-codex-ui.js';
import { renderFormacao, atualizarColecaoFormacao } from './regiao1-formacao-ui.js';
import { chavesElementos, condizComElemento } from './regiao1-icone-elemento.js';

test('Codex reserva os números 01–09, mantém números das outras formas e não duplica IDs', () => {
  const vazio = entradasCodex({ equipe: [] }, new Date('2026-12-04T12:00:00Z'));
  assert.deepEqual(vazio.slice(0, 9).map(e => [e.id, e.nome]), [
    [1, 'Brasinha'], [2, 'Ignavor'], [3, 'Ignaraz'], [4, 'Gotalume'], [5, 'Vaelith'],
    [6, 'Vaelirion'], [7, 'Sementil'], [8, 'Brotavel'], [9, 'Florivel'],
  ]);
  const expandido = entradasCodexComEvolucoes(vazio);
  assert.equal(new Set(expandido.map(e => String(e.id))).size, expandido.length);
  assert.deepEqual(expandido.filter(e => e.nomeCanonico === 'Tatuveludo').map(e => [e.id, e.nome]), [
    [178, 'Tatuveludo'], ['178.2', 'Tatuvelor'], ['178.3', 'Tatubastião'],
  ]);
  const vael = filtrarEntradasCodex(expandido, { busca: 'vaelirion', elemento: 'dragao' });
  assert.deepEqual(vael.map(e => [e.id,e.elemento,e.elementoSecundario]), [[6, 'agua', 'dragao']]);
  assert.equal(filtrarEntradasCodex(expandido, { busca: 'Vaelirion', elemento: 'agua', estado: 'obtido' }).length, 0);
  assert.equal(filtrarEntradasCodex(expandido, { busca: 'Vaelirion', elemento: 'fogo' }).length, 0);
});

test('Códex mantém os números publicados ao acrescentar um destaque ou mudar de temporada', () => {
  const antes = entradasCodex({}, new Date(2026, 11, 4, 12));
  const depois = entradasCodex({}, new Date(2030, 11, 4, 12));
  const ids = new Map(depois.map(e => [e.nome, e.id]));
  assert.equal(new Set(NOMES_NA_ORDEM_NUMERICA).size, NOMES_NA_ORDEM_NUMERICA.length);
  for (const e of depois) assert.equal(e.nome, NOMES_NA_ORDEM_NUMERICA[e.id - 1], 'Reserve o número de cada nova espécie');
  for (const e of antes) assert.equal(ids.get(e.nome), e.id, e.nome);
  assert.ok(ids.get('Nebulimperatriz') > ids.get('Tatuveludo'));
});

test('Formação oferece tipo secundário e intersecciona filtro de classe sem perder o primário', () => {
  const elementos = [['agua','Água'], ['dragao','Dragão'], ['inseto','Inseto'], ['fada','Fada']];
  const equipe = [
    { uid:'v', especie:'Vaelirion', nivel:14, tier:5, estrelas:1, classe:'Guerreiro', elemento:'agua', elementoSecundario:'dragao' },
    { uid:'l', especie:'Lavândria', nivel:14, tier:1, estrelas:1, classe:'Assassino', elemento:'inseto', elementoSecundario:'fada' },
  ];
  const html = renderFormacao({ equipe, formacao:['v','l',null,null], vaga:0, arteDe:()=>'', esc:String,
    presets:[], elementos, atributos:m=>({...m, shiny:'normal'}) });
  const controles = html.split('data-form-filtro="elemento"')[1].split('</select>')[0];
  for (const [valor,nome] of elementos) assert.ok(controles.includes(`value="${valor}">${nome}</option>`));
  const botoes = equipe.map(m => ({
    dataset:{ formNome:m.especie, formClasse:m.classe },
    getAttribute:chave=>({'data-colecao-classe':m.classe, 'data-colecao-elemento':m.elemento,
      'data-colecao-elemento-secundario':m.elementoSecundario})[chave],
  }));
  const caixaVazia = {}, contador = {}, limpar = {};
  const lista = { querySelectorAll:()=>botoes, querySelector:()=>caixaVazia, scrollTop:25 };
  const colecao = {querySelector:seletor=>({'.formacao-lista':lista,'[data-form-limpar]':limpar,'[data-form-contagem]':contador})[seletor]};
  atualizarColecaoFormacao(colecao, '', {elemento:'dragao', classe:'Guerreiro'});
  assert.deepEqual(botoes.map(x=>x.hidden), [false,true]);
  assert.equal(contador.textContent, '1 de 2');
  atualizarColecaoFormacao(colecao, '', {elemento:'agua'});
  assert.deepEqual(botoes.map(x=>x.hidden), [false,true]);
  atualizarColecaoFormacao(colecao, '', {elemento:'fada', classe:'Guerreiro'});
  assert.deepEqual(botoes.map(x=>x.hidden), [true,true]);
  assert.equal(caixaVazia.hidden,false);
  assert.equal(lista.scrollTop,25);
  assert.deepEqual(chavesElementos('agua','Água'), ['agua']);
  assert.equal(condizComElemento('agua','dragao','Dragão'), true);
  assert.equal(condizComElemento('agua','dragao','fada'), false);
});
