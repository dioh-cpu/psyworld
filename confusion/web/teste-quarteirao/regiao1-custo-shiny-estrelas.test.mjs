import test from 'node:test';
import assert from 'node:assert/strict';
import { custoEvoluirEstrela, evoluirEstrela } from './regiao1-progressao.js';
import { preverSubirEstrela, subirEstrela } from './regiao1-criacao-regras.js';
import { renderTorreEstrelas } from './regiao1-torre-estrelas-ui.js';

const saveCom = (m, frags, gold = 3000) => ({
  idle: { equipe: [m], fragmentosMiticos: { [m.tier]: frags } },
  recompensas: { gold },
});

test('50% a mais só nos fragmentos, arredondado para cima em todas as faixas', () => {
  const atuais = [1, 6, 12, 18, 24];
  const custo = (de, m) => custoEvoluirEstrela(de, undefined, m);
  assert.deepEqual(atuais.map(de => custo(de).fragmentos), [1,2,3,5,8]);
  assert.deepEqual(atuais.map(de => custo(de, { shiny: true }).fragmentos), [2,3,5,8,12]);
  assert.deepEqual(atuais.map(de => custo(de, { brilhante: true }).gold), atuais.map(de => custo(de).gold));
  assert.equal(custo(30, { shiny: true }), null);
});

test('Torre mostra o custo real e aceita só o saldo Shiny suficiente', () => {
  const m = { uid: 't4-shiny', especie: 'Brasinha', nivel: 41, tier: 4, shiny: true, estrelas: 6 };
  const s = saveCom(m, 2);
  const html = renderTorreEstrelas(s, { tesTier: 4 });
  assert.match(html, /data-tes-estrela="t4-shiny" disabled[^>]*>★ 7★ · 3 ✦ \+ 250g/);
  assert.equal(evoluirEstrela(s, 0).ok, false);
  assert.equal(s.idle.fragmentosMiticos[4], 2);
  assert.equal(s.recompensas.gold, 3000);
  assert.equal(m.estrelas, 6);
  s.idle.fragmentosMiticos[4] = 3;
  assert.equal(evoluirEstrela(s, 0).ok, true);
  assert.equal(s.idle.fragmentosMiticos[4], 0);
  assert.equal(s.recompensas.gold, 2750);
  assert.equal(m.estrelas, 7);
});

test('Ficha T6 mantém cópia até 5★ e, de 5 para 6, mostra e cobra dois fragmentos sem ouro', () => {
  const m = { uid: 'principal', especie: 'Nebulimperatriz', tier: 6, shiny: true, estrelas: 4 };
  const s = saveCom(m, 1, 0);
  s.idle.equipe.push({ uid: 'copia', especie: m.especie, tier: 6, estrelas: 1 });
  assert.equal(subirEstrela(s, 0).ok, true);
  assert.equal(m.estrelas, 5);
  assert.equal(s.idle.fragmentosMiticos[6], 1);
  const preview = saldo => preverSubirEstrela(s.idle.equipe, 0, null, undefined, undefined, saldo);
  assert.equal(preview(1).fragmentosT6, 2);
  assert.equal(preview(1).ok, false);
  assert.equal(subirEstrela(s, 0).ok, false);
  s.idle.fragmentosMiticos[6] = 2;
  assert.equal(preview(2).ok, true);
  assert.equal(subirEstrela(s, 0).ok, true);
  assert.equal(m.estrelas, 6);
  assert.equal(s.idle.fragmentosMiticos[6], 0);
  assert.equal(s.recompensas.gold, 0);
});
