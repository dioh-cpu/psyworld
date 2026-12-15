import test from 'node:test';
import assert from 'node:assert/strict';
import { aplicarXp, xpTotal } from './regiao1-progressao.js';
import { capturarXpDaBatalha, medirXpDaBatalha, renderXpDaBatalha } from './regiao1-resultado-xp.js';

test('XP do resultado mede cada UID, preserva a equipe da luta e exclui XP prévio/falso dos saves antigos', () => {
  const a = { uid: 'a', especie: 'Gotalume', nivel: 5, xp: xpTotal(5) + 40 };
  const b = { uid: 'b', especie: 'Gotalume', nivel: 5, xp: 0 };
  const c = { uid: 'c', especie: 'Brasinha', nivel: 5, xp: xpTotal(5) };
  const save = { idle: { equipe: [a, b, c], formacao: ['a','b',null,null] } };
  const antes = capturarXpDaBatalha(save, [a, b]);
  aplicarXp(a, 60);
  aplicarXp(b, 16);
  aplicarXp(c, 99);
  const lista = medirXpDaBatalha(save, antes);
  assert.deepEqual(lista.map(s => [s.uid, s.ganho]), [['a',60],['b',16]]);
  assert.deepEqual(lista.map(s => [s.antes.nivel,s.depois.nivel]), [[5,6],[5,5]]);
  assert.deepEqual(lista.map(s => [s.antes.progresso,s.depois.progresso]), [[50,100*20/90],[0,20]]);
  const html = renderXpDaBatalha(lista);
  assert.match(html, /Nv\. 5 → 6 · \+60 XP/);
  assert.match(html, /Antes · Nv\. 5 · 50%/);
  assert.match(html, /Agora · Nv\. 6 · 22,2%/);
});

test('zero XP preserva as porcentagens e não desenha avanço azul', () => {
  const a = { uid: 'a', especie: 'Xistolim', nivel: 2, xp: xpTotal(2) + 10 };
  const save = { idle: { equipe: [a], formacao: ['a',null,null,null] } };
  const lista = medirXpDaBatalha(save, capturarXpDaBatalha(save));
  assert.equal(lista[0].ganho, 0);
  const html = renderXpDaBatalha(lista);
  assert.match(html, /Nv\. 2 · 0 XP/);
  assert.match(html, /Antes 20% → Agora 20%/);
  assert.doesNotMatch(html, /data-rb-xp-avanco/);
  assert.equal(renderXpDaBatalha([]), '');
});

test('N456: aplicarXp coage nivel/xp corrompidos sem subiu NaN nem queda de nível', () => {
  const a = { nivel: 'x', xp: xpTotal(5) };
  const ra = aplicarXp(a, 10);
  assert.deepEqual([ra.antes, ra.depois, ra.subiu], [5, 5, 0]);
  assert.equal(a.xp, xpTotal(5) + 10);
  const b = { nivel: -3, xp: 0 };
  assert.deepEqual(((r) => [r.antes, r.depois, r.subiu])(aplicarXp(b, 10)), [1, 1, 0]);
  const c = { nivel: 5, xp: 'x' };
  const rc = aplicarXp(c, 10);
  assert.deepEqual([rc.antes, rc.depois, rc.subiu], [5, 5, 0]);
  assert.equal(c.xp, xpTotal(5) + 10);
  const d = { nivel: 5, xp: xpTotal(5) };
  assert.equal(aplicarXp(d, 'x').subiu, 0);
  assert.equal(d.nivel, 5);
});

test('resultado XP: shiny sem arte própria recebe filtro brilhante; inicial F1 shiny não dobra a cor', () => {
  const a = { uid: 'a', especie: 'Tatuveludo', nivel: 5, xp: xpTotal(5), shiny: true };
  const b = { uid: 'b', especie: 'Brasinha', nivel: 5, xp: xpTotal(5), shiny: true, formaFase: 1 };
  const c = { uid: 'c', especie: 'Gotalume', nivel: 5, xp: xpTotal(5), shiny: true, formaFase: 1 };
  const save = { idle: { equipe: [a, b, c], formacao: ['a', 'b', 'c', null] } };
  const html = renderXpDaBatalha(medirXpDaBatalha(save, capturarXpDaBatalha(save)));
  const imgs = html.match(/<img[^>]*>/g) || [];
  assert.equal(imgs.length, 3);
  assert.match(imgs[0], /data-brilhante=/); // shiny sem arte própria: arte normal + filtro
  assert.match(imgs[1], /brasinha-shiny\.webp/);
  assert.doesNotMatch(imgs[1], /data-brilhante=/); // arte shiny já colorida
  assert.match(imgs[2], /gotalume-shiny\.webp/);
  assert.doesNotMatch(imgs[2], /data-brilhante=/); // Gotalume shiny tem arte própria roxa
});
