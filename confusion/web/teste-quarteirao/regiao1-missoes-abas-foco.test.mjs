import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { test } from 'node:test';

const fonte = readFileSync(new URL('./regiao1-expansao.js', import.meta.url), 'utf8');
const trocar = fonte.match(/if \(d\.aba !== undefined\) \{([\s\S]*?)\n    \}\n    if \(painel === 'descanso'/)?.[1];

test('trocar entre Marcos, Secundárias e Campanha refoca a aba reconstruída sem rolar', () => {
  assert.ok(trocar);
  for (const n of [0, 1, 2]) {
    const chamada = [];
    const c = { d: { aba: String(n) }, PAINEIS: { missoes: { abas: ['Marcos', 'Secundárias', 'Campanha'] } },
      painel: 'missoes', aba: 0, revendo: null, hvEstado: null, render: preservar => chamada.push(['render', preservar]),
      modal: { querySelector: seletor => {
        assert.equal(seletor, '#exp-abas [data-aba][aria-selected="true"]');
        return { focus: ({ preventScroll }) => chamada.push(['foco', preventScroll]) };
      } },
    };
    runInNewContext(`(() => {${trocar}})()`, c);
    assert.equal(c.aba, n);
    assert.deepEqual(chamada, [['render', true], ['foco', true]]);
  }
});
