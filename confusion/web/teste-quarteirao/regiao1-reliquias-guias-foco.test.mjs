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
