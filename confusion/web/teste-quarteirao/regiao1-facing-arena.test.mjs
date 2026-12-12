import test from 'node:test';
import assert from 'node:assert/strict';
import { resolverAnimacaoArena, resolverAnimacaoOnirico, caixaDoClipe } from './regiao1-poses.js';
import { spriteNoCampo, caixaIdlePropria } from './regiao1-batalha-tela.js';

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

test('Trovoresta e Cobrabúfalo F2 animam a vista lateral inteira sem mudar a F1', () => {
  for (const [especie,slug] of [['Trovoresta','trovoresta-f2'],['Cobrabúfalo','cobrabufalo-f2']]) {
    const caixas = [];
    for (const acao of ['idle','andar']) for (const lado of ['direita','esquerda']) {
      const r = resolverAnimacaoArena(especie,acao,lado,2);
      assert.ok(r.url.includes(`/${slug}/${acao}-direita.webm?v=`));
      assert.equal(r.espelhar,lado === 'esquerda');
      assert.equal(r.exigirAlfa,true);
      caixas.push(caixaDoClipe(r.url).inset);
      assert.deepEqual(resolverAnimacaoArena(especie,acao,lado,1),resolverAnimacaoOnirico(especie,acao,lado,1));
    }
    assert.equal(new Set(caixas).size,1);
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


test('Corujalva tem as três artes viradas para o oponente dos dois lados', () => {
  for (const formaFase of [1, 2, 3]) {
    const arte = `assets/confusion/interface/estrategia/reinos/03/oniricos/corujalva/0${formaFase}.png`;
    for (const [lado, sinal] of [['a',1], ['i',-1]]) {
      const sprite = spriteNoCampo({ especie:'Corujalva', formaFase, arte, lado });
      assert.equal(sprite.src, `../../../${arte}`);
      assert.equal(sprite.forma, formaFase);
      assert.equal(Math.sign(sprite.escalaX), sinal);
    }
  }
});

test('Florível de banner (formaFase 1 salva) aparece no porte de forma 3; Reinos seguem a formaFase', () => {
  assert.equal(spriteNoCampo({ especie: 'Florivel', formaFase: 1, lado: 'a' }).forma, 3);
  assert.equal(spriteNoCampo({ especie: 'Brotavel', formaFase: 1, lado: 'a' }).forma, 2);
  assert.equal(spriteNoCampo({ especie: 'Sementil', formaFase: 1, lado: 'a' }).forma, 1);
  assert.equal(spriteNoCampo({ especie: 'Florivel', formaFase: 1, formaVisual: 1, lado: 'i' }).forma, 1);
});

test('idle enquadrado menor que o andar usa a própria caixa, com os pés na mesma linha', () => {
  const idle = resolverAnimacaoArena('Florivel', 'idle', 'direita', 3);
  const andar = resolverAnimacaoArena('Florivel', 'andar', 'direita', 3);
  const propria = caixaIdlePropria(idle.url);
  assert.ok(propria && propria.proporcao > 1.2);
  assert.equal(caixaIdlePropria(andar.url), null);
  assert.equal(propria.inset.split(' ')[2], caixaDoClipe(andar.url).inset.split(' ')[2]);
  assert.ok(caixaIdlePropria(resolverAnimacaoArena('Voltabelha', 'idle', 'esquerda', 2).url));
  assert.equal(caixaIdlePropria(resolverAnimacaoArena('Vaelirion', 'idle', 'direita', 3).url), null);
});
