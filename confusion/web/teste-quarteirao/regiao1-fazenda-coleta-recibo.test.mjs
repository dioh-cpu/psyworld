import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { test } from 'node:test';

const fonte = readFileSync(new URL('./regiao1-expansao.js', import.meta.url), 'utf8');
const acao = fonte.match(/  (function acaoMiniFazenda\(d, atualizar\) \{[\s\S]*?\n  \})/)?.[1];

test('o recibo da Fazenda distingue falta de produção de prontas que não cabem no estoque', () => {
  const casos = [
    [{ recebido: {}, pendente: {} }, ['nada pronto'], 0],
    [{ recebido: {}, pendente: { leite: 5 } }, ['nada coletado', 'pendente (estoque cheio): 5 Leite'], 0],
    [{ recebido: { leite: 2 }, pendente: { leite: 3 } }, ['recebido 2 Leite', 'pendente (estoque cheio): 3 Leite'], 1],
  ];
  assert.ok(acao);
  for (const [r, esperado, xpEsperado] of casos) {
    const ficha = {}, resumosFazenda = new WeakMap();
    let xp = 0, atualizou = false;
    const executar = runInNewContext(`(${acao})`, {
      exp: () => ({ fazenda: true }),
      podeProcessarFazenda: () => true,
      save: () => ficha,
      processar: () => ({ concluidas: [] }),
      fab: () => ({}),
      FAB: { materiais: { leite: { nome: 'Leite' } } },
      coletarTudo: () => r,
      ganharXpPasse: () => { xp++; },
      salvar: () => {},
      resumosFazenda,
    });
    assert.equal(executar({ coletar: '1' }, (args) => { atualizou = args.somenteColeta; }), true);
    assert.equal(xp, xpEsperado);
    assert.equal(atualizou, true);
    assert.deepEqual(Array.from(resumosFazenda.get(ficha).p), esperado);
  }
});

test('a Fazenda espera o recibo offline antes de coletar materiais', () => {
  assert.ok(acao);
  let avisos = 0;
  const executar = runInNewContext(`(${acao})`, {
    exp: () => ({ fazenda: true }),
    podeProcessarFazenda: () => false,
    mostrarToast: (mensagem) => {
      assert.match(mensagem, /ganhos offline/);
      avisos++;
    },
    processar: () => assert.fail('não deve avançar a produção'),
    coletarTudo: () => assert.fail('não deve creditar materiais'),
    salvar: () => assert.fail('não deve salvar antes do recibo'),
  });
  assert.equal(executar({ coletar: '1' }, () => assert.fail('não deve atualizar a coleta')), true);
  assert.equal(avisos, 1);
});
