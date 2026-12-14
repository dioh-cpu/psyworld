import test from 'node:test';
import assert from 'node:assert/strict';
import { renderRecursosHud, saldosTicketsHud } from './regiao1-recursos-hud.js';

test('carteira mostra apenas os banners ativos mesmo zerados, sem criar saldo ou confundir moedas', () => {
  const s = Object.freeze({ expansao: Object.freeze({ tickets: 999 }) });
  assert.deepEqual(saldosTicketsHud(s), {
    invocacao: [['Permanente',0],['Semanal',0],['Halloween (sazonal)',0]],
    torres: [],
  });
  assert.doesNotMatch(renderRecursosHud(s), /999|Tickets do Passe/);
  assert.match(renderRecursosHud(s), /<details class="cw-tickets-hud"><summary/);
  assert.equal(s.idle, undefined);
});

test('carteira distingue tickets de invocação dos tickets por Torre, sem agregar ou duplicar', () => {
  const s = { recompensas: {gold:1234, diamantes:321}, idle: {
    exp:{tickets:11,ticketsSemanais:12,ticketsQuinzenais:13,ticketsMensais:14},
    hw:{tickets:15,torre:{tickets:16}},
    torres:{tickets:{chama:17,desconhecida:9999}},
  } };
  assert.deepEqual(saldosTicketsHud(s), {
    invocacao: [['Permanente',11],['Semanal',12],['Halloween (sazonal)',15]],
    torres: [['Torre da Chama',17]],
  });
  assert.match(renderRecursosHud(s), /1\.234/);
  assert.doesNotMatch(renderRecursosHud(s), /9\.999|Torre de Halloween|Quinzenal|Mensal/);
  assert.equal(s.idle.exp.ticketsQuinzenais, 13);
  assert.equal(s.idle.exp.ticketsMensais, 14);
});

// N363: o saldo de doces aparece no topo, no mesmo padrão de ouro e diamantes.
test('HUD mostra os doces de Halloween ao lado de ouro e diamantes', () => {
  const s = { recompensas: { gold: 217499, diamantes: 6810 }, idle: { exp: {}, hw: { doces: 1234, tickets: 0 } } };
  const html = renderRecursosHud(s);
  assert.match(html, /Doces de Halloween/);
  assert.match(html, /1\.234/);
  assert.match(html, /data-cw-saldo="doce"/);
  assert.match(html, /doce\.webp/);
});

test('painel de tickets abre para baixo no celular deitado, nunca para fora da tela', async () => {
  const { readFileSync } = await import('node:fs');
  const css = readFileSync(new URL('./regiao1-configuracoes.css', import.meta.url), 'utf8');
  assert.doesNotMatch(css, /\.cw-tickets-painel\s*\{[^}]*bottom:\s*calc\(100%/);
  assert.match(css, /@media \(max-height:500px\) and \(orientation:landscape\) \{\s*\.cw-tickets-painel \{ top:calc\(100% \+ 5px\); bottom:auto; max-height:min\(285px,calc\(100dvh - 64px\)\); \}/);
});
