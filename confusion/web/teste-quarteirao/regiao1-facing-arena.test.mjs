import test from 'node:test';
import assert from 'node:assert/strict';
import { resolverAnimacaoArena, resolverAnimacaoOnirico } from './regiao1-poses.js';
import { spriteNoCampo } from './regiao1-batalha-tela.js';

test('arena corrige apenas o arquivo lateral comprovado, por espécie, forma e ação', () => {
  const clips = [
    ['Florivel',3,'idle'], ['Florivel',3,'andar'], ['Latonhorn',2,'andar'], ['Lavândria',2,'andar'],
    ['Voltabelha',2,'idle'], ['Voltabelha',2,'andar'], ['Vesprata',2,'idle'], ['Vesprata',2,'andar'],
    ['Zunifaísca',2,'idle'],
  ];
  for (const [esp,forma,acao] of clips) {
    for (const lado of ['direita','esquerda']) {
      const antes = resolverAnimacaoOnirico(esp,acao,lado,forma);
      const arena = resolverAnimacaoArena(esp,acao,lado,forma);
      assert.equal(arena.url, antes.url);
      assert.equal(arena.espelhar, lado === 'direita', [esp,forma,acao,lado].join(' '));
      assert.notEqual(arena.espelhar, antes.espelhar);
    }
  }
  for (const [esp,forma,acao,lado] of [
    ['Latonhorn',2,'idle','direita'],['Lavândria',2,'idle','esquerda'],['Zunifaísca',2,'andar','direita'],
    ['Vaelirion',3,'idle','direita'], ['Cervomusgo',1,'idle','esquerda'], ['Florivel',3,'idle','frente'],
  ]) assert.deepEqual(resolverAnimacaoArena(esp,acao,lado,forma), resolverAnimacaoOnirico(esp,acao,lado,forma));
});

test('Trovoresta usa estática lateral íntegra na arena, sem remover o cadastro externo', () => {
  for (const acao of ['idle','andar']) for (const lado of ['direita','esquerda']) {
    assert.equal(resolverAnimacaoArena('Trovoresta',acao,lado,2),null);
    assert.ok(resolverAnimacaoOnirico('Trovoresta',acao,lado,2));
  }
  assert.match(spriteNoCampo({especie:'Trovoresta',formaFase:2,lado:'a'}).src,/trovoresta\/horizontal\.png$/);
});

test('fallback estático orienta a arte final exata, não toda uma espécie', () => {
  const casos = [
    ['Ferroada Rubra',null,'assets/confusion/interface/regioes/r2/chefe-ferroada.webp',1],
    ['Gotalume',1,undefined,1],
    ['Vaelirion',3,undefined,-1],
    ['Xistolim',3,'assets/confusion/interface/estrategia/reinos/01/oniricos/xistolim/03.png',-1],
    ['Xistolim',1,'assets/confusion/interface/estrategia/reinos/01/oniricos/xistolim/01.png',1],
    ['Zunifaísca',3,'assets/confusion/interface/estrategia/reinos/02/oniricos/zunifaisca/03.png',-1],
    ['Lavândria',2,undefined,0],
  ];
  for (const [especie,formaFase,arte,sinal] of casos) {
    assert.equal(Math.sign(spriteNoCampo({especie,formaFase,arte,lado:'a'}).escalaX),sinal || 1,especie);
    assert.equal(Math.sign(spriteNoCampo({especie,formaFase,arte,lado:'i'}).escalaX),-sinal || 1,especie);
  }
});
