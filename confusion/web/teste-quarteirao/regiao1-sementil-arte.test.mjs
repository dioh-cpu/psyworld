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
  assert.match(ref,/const repouso = arteFrontalDoRefugio\(m\)/);
  assert.doesNotMatch(ref,/class="ref-anim"|refugio-respirar/);
});
test('Escolha, Refúgio e Equipe usam o mesmo perfil inteiro do Sementil F1', () => {
  assert.equal(ARTE_PERFIL_SEMENTIL_F1, 'assets/confusion/interface/descanso-v1/iniciais/direcoes/sementil/perfil-esquerdo.webp');
  const exp = ler('regiao1-expansao.js');
  assert.match(exp, /formaEfetiva\(m.especie, m.formaFase\) === 1/);
  assert.match(exp, /const perfilSementilF1 = \(\) => IMG\(ARTE_PERFIL_SEMENTIL_F1\)/);
  for (const fn of ['function arteRepouso(m)', 'function arteFrontalDoRefugio(m)', 'const arteCatalogoEquipe = (m) =>']) {
    assert.match(exp.slice(exp.indexOf(fn) + fn.length), /^ \{\n +if \(sementilF1\(m\)\) return perfilSementilF1\(\);/);
  }
  assert.match(exp, /class="ref-sprite"[^>]+espelhoSementilF1/);
  assert.match(exp, /class="eq-retrato"[^\n]+espelhoSementilF1/);
  assert.match(exp, /\{ src: arteCatalogoEquipe\(emFoco\), espelhar: true \}/);
});

test('Arena usa o idle remasterizado ou o mesmo quadro sem movimento, em ambos os lados', () => {
  for (const lado of ['a','i']) {
    const u={especie:'Sementil',formaFase:1,lado};
    const sprite=spriteVisualArena(u);
    assert.ok(sprite.src.endsWith('arena-idle-loop.webp'));
    assert.equal(sprite.escalaX,lado==='i'?-1:1);
    assert.equal(sprite.escalaAltura,1.23);
    assert.equal(sprite.idleSementil,true);
    assert.ok(spriteVisualArena(u,undefined,{reduzirMovimento:true}).src.endsWith('arena-idle-rest.webp'));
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
