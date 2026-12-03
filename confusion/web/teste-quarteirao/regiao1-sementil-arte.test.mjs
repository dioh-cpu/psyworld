import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { ARTE_PERFIL_SEMENTIL_F1 } from './regiao1-sementil-arte.js';
import { spriteVisualArena, spriteNoCampo } from './regiao1-batalha-tela.js';
import { resolverAnimacaoArena, resolverAnimacaoOnirico, caixaDoClipe } from './regiao1-poses.js';

const ler = f => readFileSync(new URL(f,import.meta.url),'utf8');
test('Sementil escolhe perfil estático, espelho e nenhuma tesoura no seletor', () => {
  const conta=ler('regiao1-conta.js');
  assert.match(conta,/const clip = l.especie === 'Sementil' \? null/);
  assert.match(conta,/l.especie === 'Sementil' \? `\.\.\/\.\.\/\.\.\/\$\{ARTE_PERFIL_SEMENTIL_F1\}/);
  const css=conta.split('\n').find(l=>l.includes('[data-ini="Sementil"] .ini-palco'));
  assert.match(css,/scaleX\(-1\)/);
  assert.doesNotMatch(css,/object-view-box/);
  const ref=ler('regiao1-expansao.js');
  assert.match(ref,/perfilSementil \? IMG\(ARTE_PERFIL_SEMENTIL_F1\)/);
  assert.match(ref,/resolverAnimacaoOnirico\('Sementil', 'idle', 'direita', 1\)/);
});
test('Arena preserva o perfil inteiro e os lados, sem desativar outras mídias', () => {
  for (const lado of ['a','i']) {
    const u={especie:'Sementil',formaFase:1,lado};
    const sprite=spriteVisualArena(u);
    assert.ok(sprite.src.endsWith(ARTE_PERFIL_SEMENTIL_F1));
    assert.equal(sprite.escalaX,lado==='a'?-1:1);
    assert.equal(sprite.forma,1);
    assert.notEqual(spriteNoCampo(u).src,sprite.src); // sem mexer em telas que usam o helper comum
  }
  const f2={especie:'Brotavel',formaFase:2,lado:'a'};
  assert.deepEqual(spriteVisualArena(f2),spriteNoCampo(f2));
  for (const lado of ['direita','esquerda']) for (const acao of ['idle','andar']) {
    assert.ok(resolverAnimacaoOnirico('Sementil',acao,lado,1));
    const anim = resolverAnimacaoArena('Sementil',acao,lado,1);
    assert.match(anim.url, /-direita\.webm\?v=remaster-f1$/);
    assert.equal(anim.espelhar,lado==='esquerda');
    assert.equal(anim.exigirAlfa,true);
    assert.equal(caixaDoClipe(anim.url).proporcao,0.7732);
    assert.deepEqual(resolverAnimacaoArena('Brasinha',acao,lado,1),resolverAnimacaoOnirico('Brasinha',acao,lado,1));
  }
});
