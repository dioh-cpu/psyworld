import test from 'node:test';
import assert from 'node:assert/strict';
import { renderVitrineSemanal } from './regiao1-banner-semanal-nebulimperatriz-ui.js';
import { CHANCE_ORBE_BANNER } from './regiao1-orbes-banner.js';

const render = mostrarChances => renderVitrineSemanal({
  destaque: {}, arteUrl: x => x, progresso: { tickets: 0, garantia: 200 },
  chanceDestaque: 1, chanceOvoBrilhante: '0,10', precoTicket: 200, mostrarChances,
});

test('Chances semanais mantêm o cartão de Orbe e mostram o bônus fora do prêmio principal', () => {
  const pct = (CHANCE_ORBE_BANNER * 100).toLocaleString('pt-BR');
  const aberto = render(true), fechado = render(false);
  assert.ok(fechado.includes(`<dt>Orbe Semanal · bônus</dt><dd>${pct}% por invocação</dd>`));
  assert.doesNotMatch(fechado, /sem-chances-bonus/);
  assert.match(fechado, /Orbe Semanal · bônus<\/dt>.*?Ovo Brilhante Nebula<\/dt><dd>0,10%<\/dd>/s);
  assert.ok(aberto.includes(`<strong>Orbe Semanal · ${pct}% por invocação</strong>`));
  assert.match(aberto, /Bônus independente: sorteado além do prêmio principal e fora dos 100% da tabela/);
  assert.match(aberto, /Consulte o saldo na Loja de Orbes/);
  const tabela = aberto.match(/<table>.*?<\/table>/s)[0];
  assert.doesNotMatch(tabela, /Orbe Semanal/);
  const soma = [...tabela.matchAll(/<td>([0-9,]+)%<\/td>/g)]
    .reduce((total, [, porcentagem]) => total + Number(porcentagem.replace(',', '.')), 0);
  assert.ok(Math.abs(soma - 100) < 0.001);
});
