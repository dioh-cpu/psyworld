import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

const ler = (arq) => readFileSync(new URL(arq, import.meta.url), 'utf8');

test('voltar da Bolsa refoca só o alerta de vagas aberto pelo Calabouço', () => {
  const cal = ler('./regiao1-calaboucos-ui.js');
  const exp = ler('./regiao1-expansao.js');
  const mini = ler('./regiao1-campanha-mini.js');
  assert.match(cal, /abrirBolsa: .*\('reliquias', 0, 'calaboucos', \{ voltarAlertaLotacaoCalabouco: true \}\)/);
  assert.match(exp, /voltarAlertaLotacaoCalabouco && painel === 'calaboucos' && p === 'reliquias' && origem === 'calaboucos'/);
  assert.match(exp, /render\(true\);[\s\S]+?else if \(ant\.voltarAlertaLotacaoCalabouco\)[\s\S]+?\[data-cal-liberar-vagas\]:enabled[\s\S]+?\?\?\s*modal\.querySelector\('\[data-cal-nv\]\[aria-pressed="true"\]'\)\)\?\.focus\(\)/);
  assert.match(mini, /abrirBolsa: .*\('reliquias', 0, 'campanhaMini'\)/);
  assert.doesNotMatch(mini, /voltarAlertaLotacaoCalabouco/);
});

test('Escape da Bolsa aberta pelo alerta de vagas usa a mesma volta contextual do X', () => {
  const exp = ler('./regiao1-expansao.js');
  assert.match(exp, /const voltaBolsaCalabouco = painel === 'reliquias' && origem\?\.voltarAlertaLotacaoCalabouco &&\s+refugioEmPrimeiroPlano\(\) && !tela\.aberta\(\) && !document\.querySelector\('dialog\[open\], #res-batalha-overlay'\)/);
  assert.match(exp, /voltaCalaboucos \|\| voltaBolsaCalabouco \|\| voltaFormacao/);
});
