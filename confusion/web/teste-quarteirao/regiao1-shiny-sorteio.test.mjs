import test from 'node:test';
import assert from 'node:assert/strict';
import { MUTACAO_CFG, sortearShiny, sortearInimigosShiny, bonusInimigoShiny } from './regiao1-mutacao-regras.js';
import * as R from './regiao1-exp-regras.js';
import * as H from './regiao1-halloween-regras.js';
import { criarEstadoInicial } from './regiao1-estado.js';
import { garantirEstadoIdle, calcularGanhoOffline, aplicarGanhoOffline, registrarShinyIdle } from './regiao1-idle.js';

const sempre = () => 0; // abaixo de qualquer chance
const nunca = () => 0.5; // acima de 1%, 0,3% e 0,1%

test('chances de shiny seguem DESIGN_SHINY.md e o pedido dos banners', () => {
  assert.equal(MUTACAO_CFG.chancesShiny.inimigo, 0.01);
  assert.equal(MUTACAO_CFG.chancesShiny.inimigoIdle, 0.001);
  assert.equal(MUTACAO_CFG.chancesShiny.banner, 0.003);
  // reprodução e fusão não mudam
  assert.equal(MUTACAO_CFG.chancesShiny.reproducao, 0.001);
  assert.equal(MUTACAO_CFG.chancesShiny.fusaoRepetida, 0.01);
  assert.equal(sortearShiny('inimigo', () => 0.0099), true);
  assert.equal(sortearShiny('inimigo', () => 0.01), false);
  assert.equal(sortearShiny('banner', () => 0.0029), true);
  assert.equal(sortearShiny('banner', () => 0.003), false);
  assert.equal(sortearShiny('inimigoIdle', () => 0.00099), true);
  assert.equal(sortearShiny('inimigoIdle', () => 0.001), false);
  assert.equal(sortearShiny('origem-inexistente', sempre), false);
});

test('inimigos: 1% marca brilhante; chefe só na repetição; lista original intacta', () => {
  const lista = [['Fanalino', 5, 'fogo'], ['Vaelith', 6, 'agua', { forma: 2 }], ['Rei Fungo', 9, 'planta', { chefe: true, nome: 'Rei Fungo', bonus: { hp: 2 } }]];
  const copia = structuredClone(lista);
  const r = sortearInimigosShiny(lista, { rng: sempre });
  assert.deepEqual(lista, copia);
  assert.equal(r[0][3].brilhante, true);
  assert.equal(r[1][3].brilhante, true);
  assert.equal(r[1][3].forma, 2);
  assert.equal(r[2][3].brilhante, undefined, 'chefe na primeira vitória não sai shiny');
  const rep = sortearInimigosShiny(lista, { rng: sempre, chefeLiberado: true });
  assert.equal(rep[2][3].brilhante, true);
  assert.deepEqual(bonusInimigoShiny(rep[2][3]), { hp: 2.3, atk: 0.3, def: 0.3 });
  const nenhum = sortearInimigosShiny(lista, { rng: nunca, chefeLiberado: true });
  assert.ok(nenhum.every((spec) => spec[3]?.brilhante !== true));
});

test('inimigos: taxa observada perto de 1% com rng semeado', () => {
  let x = 12345; const rng = () => { x = (x * 1103515245 + 12345) % 2147483648; return x / 2147483648; };
  const lista = Array.from({ length: 100 }, () => ['Fanalino', 1, 'fogo']);
  let shinies = 0;
  for (let i = 0; i < 1000; i++) shinies += sortearInimigosShiny(lista, { rng }).filter((s) => s[3]?.brilhante).length;
  assert.ok(shinies > 800 && shinies < 1200, `shinies=${shinies}`);
});

const saveBanner = () => ({ quests: {}, desbloqueios: {}, recompensas: { gold: 0, diamantes: 0 }, idle: { campanhaMini: { capitulosConcluidos: { 8: true } }, equipe: [], jogador: { xp: 0 } } });

test('Banner Permanente: 0,3% de ovo shiny da espécie sorteada', () => {
  const s = saveBanner();
  R.expDe(s).gratis = { saldo: 0, dia: 1e9 }; R.expDe(s).tickets = 2;
  const a = R.invocar(s, sempre);
  assert.ok(a.ok); assert.equal(a.shiny, true);
  const m = s.idle.equipe.find((x) => x.uid === a.uid);
  assert.equal(m.shiny, true); assert.equal(m.especie, a.especie); assert.equal(m.origem, 'banner');
  const b = R.invocar(s, nunca);
  assert.ok(b.ok); assert.equal(b.shiny, false);
  assert.equal(s.idle.equipe.find((x) => x.uid === b.uid).shiny, undefined);
});

test('Banner de Halloween/sazonal: 0,3% de ovo shiny, garantias intactas', () => {
  const s = saveBanner();
  H.hwDe(s).tickets = 20;
  const r = H.invocarHW(s, 10, () => 0.001);
  assert.ok(r.ok);
  assert.ok(r.resultados.every((x) => x.shiny === true));
  assert.ok(s.idle.equipe.filter((m) => m.evento).every((m) => m.shiny === true));
  const r2 = H.invocarHW(s, 10, nunca);
  assert.ok(r2.resultados.every((x) => x.shiny === false));
});

test('Idle/AFK: 0,1% por abate fica registrado', () => {
  const s = criarEstadoInicial();
  const t0 = Date.UTC(2026, 11, 2, 12, 0, 0);
  const idle = garantirEstadoIdle(s, t0);
  idle.ultimoTickMs = t0 - 60 * 60000;
  const ganho = calcularGanhoOffline(s, 6, t0, nunca);
  const r = aplicarGanhoOffline(s, ganho, 'Vaelith', t0, nunca);
  assert.equal(r.shinies, 0);
  assert.equal(idle.shinyIdle, undefined);
  registrarShinyIdle(idle, 'Fanalino', t0, 2);
  assert.equal(idle.shinyIdle.derrotados, 2);
  assert.equal(idle.shinyIdle.ultimos.length, 2);
  idle.ultimoTickMs = t0;
  const t1 = t0 + 30 * 60000;
  const g2 = calcularGanhoOffline(s, 6, t1, nunca);
  const r2 = aplicarGanhoOffline(s, g2, 'Vaelith', t1, () => 0.0005);
  assert.equal(r2.shinies, g2.abates);
  assert.equal(idle.shinyIdle.derrotados, 2 + g2.abates);
  assert.ok(idle.shinyIdle.ultimos.length <= 20);
});
