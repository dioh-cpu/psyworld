import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { telaSemSaida, garantirTelaComSaida } from './regiao1-saida-garantida.js';

// DOM mínimo: cada nó diz se está aberto/visível. A tela preta da invocação
// era o corpo vazio: o mapa da Mini e o Refúgio abertos, mas ocultos pela
// classe da arena que ficou presa depois da luta.
function criarDom({ arenaPresa = false, miniAberta = false, refugioAberto = false, batalha = false, gate = false } = {}) {
  const classes = new Set(arenaPresa ? ['cw-mini-arena-aberta'] : []);
  const nos = {
    mini: { id: 'modal-campanha-mini', aberto: miniAberta, inert: false },
    refugio: { id: 'modal-exp', aberto: refugioAberto, inert: false, refugio: true },
  };
  const visivel = (n) => n.aberto && !(classes.has('cw-mini-arena-aberta') && !batalha);
  const doc = {
    body: { classList: { contains: (c) => classes.has(c), remove: (c) => classes.delete(c), add: (c) => classes.add(c) } },
    querySelector(sel) {
      if (sel === '#conta-gate.vis') return gate ? {} : null;
      if (sel === '#tela-batalha') return { getClientRects: () => (batalha ? [1] : []) };
      return null;
    },
    querySelectorAll(sel) {
      if (sel.includes('.modal-bg.aberto')) {
        return Object.values(nos).filter((n) => n.aberto).map((n) => ({ ...n, getClientRects: () => (visivel(n) ? [1] : []) }));
      }
      return [];
    },
  };
  return { doc, classes, nos };
}

test('corpo vazio com o mapa e o Refúgio ocultos conta como tela sem saída', () => {
  assert.equal(telaSemSaida(criarDom({ arenaPresa: true, miniAberta: true }).doc), true);
  assert.equal(telaSemSaida(criarDom({ arenaPresa: true, refugioAberto: true }).doc), true);
  assert.equal(telaSemSaida(criarDom({}).doc), true);
});

test('Refúgio, mapa, arena ou tela de conta visíveis têm saída', () => {
  assert.equal(telaSemSaida(criarDom({ refugioAberto: true }).doc), false);
  assert.equal(telaSemSaida(criarDom({ miniAberta: true }).doc), false);
  assert.equal(telaSemSaida(criarDom({ batalha: true }).doc), false);
  assert.equal(telaSemSaida(criarDom({ gate: true }).doc), false);
});

test('ao sair da invocação com a classe da arena presa, a tela volta sem recarregar', () => {
  const { doc, classes } = criarDom({ arenaPresa: true, miniAberta: true });
  let refugio = 0, sincronizou = 0;
  const r = garantirTelaComSaida({ doc, sincronizarArena: () => { sincronizou++; }, abrirRefugio: () => { refugio++; } });
  assert.equal(sincronizou, 1);
  assert.equal(classes.has('cw-mini-arena-aberta'), false);
  assert.equal(r, 'classe');
  assert.equal(refugio, 0);
});

test('sem nada aberto, abre o Refúgio; com saída visível, não mexe em nada', () => {
  const vazio = criarDom({});
  let refugio = 0;
  garantirTelaComSaida({ doc: vazio.doc, abrirRefugio: () => { refugio++; vazio.nos.refugio.aberto = true; } });
  assert.equal(refugio, 1);
  const ok = criarDom({ refugioAberto: true });
  assert.equal(garantirTelaComSaida({ doc: ok.doc, abrirRefugio: () => assert.fail('não deve abrir') }), 'ok');
});

test('o mapa da Mini e o Refúgio só somem enquanto a arena está de fato na tela', () => {
  const mini = readFileSync(new URL('./regiao1-campanha-mini.js', import.meta.url), 'utf8');
  const regra = mini.match(/([^\n{}]*#modal-campanha-mini\.cm-equipe-aberta,[^{]*)\{display:none!important\}/)?.[1] || '';
  assert.doesNotMatch(regra, /body\.cw-mini-arena-aberta #modal/);
  assert.match(regra, /body\.cw-mini-arena-aberta:has\(#tela-batalha\[style\*="display: block"\]\) #modal-campanha-mini/);
  assert.match(regra, /body\.cw-mini-arena-aberta:has\(#tela-batalha\[style\*="display: block"\]\) #modal-exp:has\(\[data-refugio="1"\]\)/);
  assert.match(mini, /return \{[^}]*sincronizarCamadaArena[^}]*\}/);
});

test('fechar a invocação salva antes e confere se o jogador ficou com saída', () => {
  const base = readFileSync(new URL('./regiao1.js', import.meta.url), 'utf8');
  const fechar = base.match(/function fecharModal\(id\) \{([\s\S]*?)\n\}/)[1];
  assert.match(fechar, /if \(id === 'modal-exp'\) salvarEstado\(\);/);
  assert.match(base, /function garantirRefugioSemCampanha\(\) \{[\s\S]*?garantirTelaComSaida\(/);
  const voltar = base.match(/function voltarAoRefugioDeQualquerMenu\(\) \{([\s\S]*?)\n\}/)[1];
  assert.match(voltar, /salvarEstado\(\);/);
  assert.match(voltar, /garantirRefugioSemCampanha\(\);/);
});
