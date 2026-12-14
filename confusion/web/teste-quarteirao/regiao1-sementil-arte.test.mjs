import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { arteSementilF1, ARTE_IDLE_SEMENTIL_F1, ARTE_PERFIL_SEMENTIL_F1 } from './regiao1-sementil-arte.js';
import { renderTrilhaEvolucao } from './regiao1-ficha-evolucao-ui.js';
import { spriteVisualArena, spriteNoCampo } from './regiao1-batalha-tela.js';
import { resolverAnimacaoArena, resolverAnimacaoOnirico, caixaDoClipe } from './regiao1-poses.js';

const ler = f => readFileSync(new URL(f,import.meta.url),'utf8');
test('Sementil usa o WebP animado na escolha, sem espelhar ou cortar o enquadramento', () => {
  const conta=ler('regiao1-conta.js');
  assert.match(conta,/l.especie === 'Sementil' \? `\.\.\/\.\.\/\.\.\/\$\{arteSementilF1\(\{ reduzirMovimento: reduzir \}\)\}/);
  const css=conta.split('\n').find(l=>l.includes('[data-ini="Sementil"] .ini-palco'));
  assert.match(css,/object-position:center/);
  assert.doesNotMatch(css,/scaleX|object-view-box/);
});

test('Equipe usa o idle F1; Refúgio cinematográfico não exibe o Onírico', () => {
  const exp = ler('regiao1-expansao.js');
  assert.match(exp, /formaEfetiva\(m.especie, m.formaFase\) === 1/);
  assert.match(exp, /const perfilSementilF1 = \(animar = false\) => IMG\(arteSementilF1\(\{ animar \}\)\)/);
  assert.doesNotMatch(exp, /const repouso = sementilF1/);
  assert.match(exp, /ref-cinematica-pronta/);
  assert.match(exp, /\{ src: perfilSementilF1\(true\), espelhar: false \}/);
  assert.match(exp, /const arteCatalogoEquipe = \(m\) => \{\n +if \(sementilF1\(m\)\) return perfilSementilF1\(\);/);
  assert.match(exp, /\[data-idle-sementil\] \{ width:100%; max-width:100%; object-position:center;/);
  assert.match(exp, /!imagem.hasAttribute\('data-idle-sementil'\)\) enquadrarMediaRefugio/);
});

test('Idle da arena é o WebP com quadros; redução de movimento e miniatura usam o mesmo quadro inicial', () => {
  assert.equal(arteSementilF1({reduzirMovimento:false}), ARTE_IDLE_SEMENTIL_F1);
  assert.equal(arteSementilF1({reduzirMovimento:true}), ARTE_PERFIL_SEMENTIL_F1);
  assert.equal(arteSementilF1({animar:false,reduzirMovimento:false}), ARTE_PERFIL_SEMENTIL_F1);
  const lerWebp = caminho => readFileSync(new URL('../../../' + caminho, import.meta.url));
  const loop = lerWebp(ARTE_IDLE_SEMENTIL_F1), estatico = lerWebp(ARTE_PERFIL_SEMENTIL_F1);
  assert.equal(loop.toString('ascii',8,12), 'WEBP');
  assert.ok(loop.includes('ANIM') && loop.includes('ANMF'));
  assert.equal(estatico.toString('ascii',8,12), 'WEBP');
  assert.ok(!estatico.includes('ANIM') && !estatico.includes('ANMF'));
});

test('a ficha anima apenas o Sementil F1 atual e não toca nas artes das evoluções', () => {
  const formas = [
    { especie:'Sementil', arte:'f1.webp', atual:true },
    { especie:'Brotavel', arte:'f2.webp' },
    { especie:'Florivel', arte:'f3.webp' },
  ];
  const arteAtual = arteSementilF1({reduzirMovimento:false});
  const html = renderTrilhaEvolucao({ u:{especie:'Sementil'}, arv:{ indiceAtual:0, formas }, esc:String, img:String, arteAtual });
  assert.match(html,/data-evo-estado="atual"[^]*?arena-idle-loop\.webp/);
  assert.doesNotMatch(html,/src="f1.webp"/);
  assert.match(html,/src="f2.webp"/);
  assert.match(html,/src="f3.webp"/);
  const exp = ler('regiao1-expansao.js');
  assert.match(exp,/arteVisualInicial\(m\) \|\| \(sementilF1\(m\) \? arteSementilF1\(\) : null\)/);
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
    if (acao === 'idle') assert.match(resolverAnimacaoArena('Brasinha',acao,lado,1).url,/idle-normal-lateral/); else assert.deepEqual(resolverAnimacaoArena('Brasinha',acao,lado,1),resolverAnimacaoOnirico('Brasinha',acao,lado,1));
  }
});
