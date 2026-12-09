import test from 'node:test';
import assert from 'node:assert/strict';
import { renderFormacao, novosFiltrosFormacao, atualizarColecaoFormacao } from './regiao1-formacao-ui.js';

const equipe = [
  { uid: 'm1', especie: 'Lúmen', nivel: 3, classe: 'Mago', elemento: 'fogo' },
  { uid: 'm2', especie: 'Semente', nivel: 3, classe: 'Suporte', elemento: 'planta' },
  { uid: 'm3', especie: 'Bruma', nivel: 7, classe: 'Mago', elemento: 'agua' },
];
const esc = s => String(s).replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;');
const atributos = m => ({ ...m, tier:'1', estrelas:'1', shiny:'normal' });

test('Formação oferece seletor nativo de classe e associa a classe a cada card', () => {
  const h = renderFormacao({ equipe, formacao:['m1',null,null,null], vaga:0, arteDe:()=>'', esc, presets:[], elementos:[], atributos,
    filtros:{...novosFiltrosFormacao(),classe:'Mago'} });
  assert.match(h, /Classe<select data-form-filtro="classe"><option value="">Todos<\/option>/);
  assert.match(h, /<option value="Mago" selected>Mago<\/option>/);
  assert.match(h, /<option value="Suporte">Suporte<\/option>/);
  assert.equal((h.match(/data-colecao-classe="Mago"/g)||[]).length, 2);
  assert.match(h, /data-form-origem="0"/);
});

test('Classe combina com busca e elemento e Limpar restaura a lista', () => {
  const itens = equipe.map(m => ({
    dataset:{formNome:m.especie,formClasse:m.classe}, hidden:false,
    getAttribute:k=>({'data-colecao-classe':m.classe,'data-colecao-elemento':m.elemento}[k]),
  }));
  const vazio={}, contagem={}, limpar={};
  const lista={scrollTop:25,querySelectorAll:()=>itens,querySelector:()=>vazio};
  const colecao={querySelector:s=>({'.formacao-lista':lista,'[data-form-contagem]':contagem,'[data-form-limpar]':limpar}[s])};
  atualizarColecaoFormacao(colecao,'',{...novosFiltrosFormacao(),classe:'Mago'});
  assert.deepEqual(itens.map(i=>i.hidden),[false,true,false]);
  assert.equal(contagem.textContent,'2 de 3');
  atualizarColecaoFormacao(colecao,'lumen',{...novosFiltrosFormacao(),classe:'Mago',elemento:'fogo'});
  assert.deepEqual(itens.map(i=>i.hidden),[false,true,true]);
  assert.equal(lista.scrollTop,25);
  assert.equal(limpar.disabled,false);
  atualizarColecaoFormacao(colecao,'bruma',{...novosFiltrosFormacao(),classe:'Suporte'});
  assert.equal(vazio.hidden,false);
  atualizarColecaoFormacao(colecao,'suporte',novosFiltrosFormacao());
  assert.deepEqual(itens.map(i=>i.hidden),[true,false,true]);
  atualizarColecaoFormacao(colecao,'',novosFiltrosFormacao());
  assert.deepEqual(itens.map(i=>i.hidden),[false,false,false]);
  assert.equal(limpar.disabled,true);
});

test('Só T5 recebe o acabamento nas bordas do retrato fixo da vaga e da coleção', () => {
  const equipe = [{ uid:'t4', especie:'Penacrista', tier:4 }, { uid:'t5', especie:'Vaelirion', tier:5 }];
  const html = renderFormacao({ equipe, formacao:['t4','t5',null,null], vaga:1,
    arteDe:m=>m.especie+'.png', esc:String, presets:[], elementos:[],
    atributos:m=>({ ...m, classe:'guerreiro', elemento:'agua', estrelas:1, shiny:false }) });
  assert.equal((html.match(/data-moldura-tier="5" src="[^"]+moldura-t5.png"/g) || []).length, 2);
  assert.equal((html.match(/data-moldura-tier="" src="[^"]+t4.svg"/g) || []).length, 2);
  assert.match(html, /formacao-vaga-arte"><img class="formacao-retrato" src="Vaelirion.png" alt=""><img class="formacao-moldura-tier" data-moldura-tier="5"/);
  assert.match(html, /formacao-lista-retrato"><img src="Vaelirion.png" alt="" loading="lazy"><img class="formacao-moldura-tier" data-moldura-tier="5"/);
});

test('Digitar na Formação reusa a busca normalizada e só altera cards cuja visibilidade mudou', () => {
  let leituras = 0, escritas = 0;
  const card = (especie, classe) => {
    let oculto = false;
    return {
      dataset: {
        get formNome() { leituras++; return especie; },
        get formClasse() { leituras++; return classe; },
      },
      get hidden() { return oculto; },
      set hidden(v) { escritas++; oculto = v; },
    };
  };
  const itens = [card('Quaracó', 'Assassino'), card('Sementil', 'Tanque')];
  const vazio = {}, contagem = {}, limpar = {};
  const lista = { scrollTop: 18, querySelectorAll: () => itens, querySelector: () => vazio };
  const colecao = { querySelector: (s) => ({
    '.formacao-lista': lista, '[data-form-contagem]': contagem, '[data-form-limpar]': limpar,
  }[s]) };
  const filtros = novosFiltrosFormacao();
  atualizarColecaoFormacao(colecao, '', filtros);
  assert.deepEqual([leituras, escritas, contagem.textContent], [0, 0, '2 de 2']);
  atualizarColecaoFormacao(colecao, 'QUARA', filtros);
  assert.deepEqual([leituras, escritas, contagem.textContent], [4, 1, '1 de 2']);
  atualizarColecaoFormacao(colecao, 'quaracó', filtros);
  assert.deepEqual([leituras, escritas, contagem.textContent], [4, 1, '1 de 2']);
  atualizarColecaoFormacao(colecao, 'tanque', filtros);
  assert.deepEqual([leituras, escritas, contagem.textContent], [4, 3, '1 de 2']);
  assert.deepEqual(itens.map(i => i.hidden), [true, false]);
});
