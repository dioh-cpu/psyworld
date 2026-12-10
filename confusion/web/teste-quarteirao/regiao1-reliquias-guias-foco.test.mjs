import assert from 'node:assert/strict';
import { test } from 'node:test';
import { criarEstadoInicial } from './regiao1-estado.js';
import { prepararContaNova } from './regiao1-conta.js';
import { renderizarPainelReliquias, tratarCliqueReliquias } from './regiao1-reliquias-ui.js';

test('guias da Bolsa restauram foco aos respectivos controles ao abrir e fechar', () => {
  const save=prepararContaNova(criarEstadoInicial(), {inicial:'Sementil',agora:1_000});
  const st={ferramentasAbertas:true};
  const focos=[];
  let html='';
  const mock={closest:()=>({querySelector:sel=>({focus:()=>focos.push(sel)})})};
  for (const [chave,id] of [['relToggleGuia','rel-guia'],['relToggleFontes','rel-fontes']]) {
    const acionar = () => tratarCliqueReliquias({[chave]:'1'}, {
      save,st,origem:mock,render:()=>{ html=renderizarPainelReliquias(save,0,st); },
      salvar:()=>assert.fail('Guias não salvam alterações'),
    });
    assert.ok(acionar());
    assert.match(html,new RegExp(`aria-controls="${id}" aria-expanded="true"`));
    assert.match(html,new RegExp(`<section id="${id}">`));
    assert.ok(acionar());
    assert.match(html,new RegExp(`aria-controls="${id}" aria-expanded="false"`));
    assert.match(html,new RegExp(`<section id="${id}" hidden>`));
  }
  assert.deepEqual(focos,['[aria-controls="rel-guia"]','[aria-controls="rel-guia"]','[aria-controls="rel-fontes"]','[aria-controls="rel-fontes"]']);
});

test('troca rápida e filtro por espaço restauram foco ao botão recriado', () => {
  const save = prepararContaNova(criarEstadoInicial(), { inicial: 'Sementil', agora: 1_000 });
  const uid = save.idle.equipe[0].uid;
  const st = { elemento: 'planta', limite: 50 };
  const focos = [];
  const seletorFormacao = '[data-rel-mudar-onirico]';
  const seletorSlot = '.rel-destino-slot button[data-rel-fparte]';
  let renderizou = false;
  const modal = { querySelectorAll(seletor) {
    assert.ok(renderizou, 'consulta os botões novos, após a renderização');
    if (seletor === seletorFormacao) {
      return [{ dataset: { relUid: 'outra-vaga' } },
        { dataset: { relUid: uid }, focus: () => focos.push(uid) }];
    }
    assert.equal(seletor, seletorSlot);
    return [{ dataset: { relFparte: 'anel' } },
      { dataset: { relFparte: 'coroa' }, focus: () => focos.push('coroa') }];
  } };
  const origem = {
    closest: seletor => seletor === '#modal-exp' ? modal : null,
    matches: seletor => seletor === seletorSlot,
  };
  const acionar = d => {
    renderizou = false;
    assert.ok(tratarCliqueReliquias(d, {
      save, st, origem, render: () => { renderizou = true; },
      salvar: () => assert.fail('seleção na Bolsa não deve salvar alterações'),
    }));
  };
  acionar({ relUid: uid, relMudarOnirico: '1' });
  assert.equal(st.uid, uid);
  assert.equal(st.elemento, null);
  acionar({ relFparte: 'coroa' });
  assert.equal(st.parte, 'coroa');
  assert.equal(st.limite, 0);
  assert.deepEqual(focos, [uid, 'coroa']);
});

test('guia Onde conseguir deixa as colunas caberem na Bolsa estreita', () => {
  const save = prepararContaNova(criarEstadoInicial(), { inicial:'Sementil', agora:1_000 });
  const html = renderizarPainelReliquias(save, 0, { ferramentasAbertas: true, fontesAberto: true });
  const guia = html.match(/<section id="rel-fontes">([\s\S]+?)<\/section>/)?.[1];
  assert.ok(guia);
  assert.match(guia, /grid-template-columns:repeat\(auto-fit,minmax\(min\(100%,210px\),1fr\)\)/);
});
