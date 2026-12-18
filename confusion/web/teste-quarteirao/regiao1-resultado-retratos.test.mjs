import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { renderParticipantesMini, renderInimigosBatalha } from './regiao1-vitoria-mini-ui.js';
import { renderXpDaBatalha } from './regiao1-resultado-xp.js';

const aqui = dirname(fileURLToPath(import.meta.url));
const esc = (t) => String(t ?? '');

test('Resultado: os retratos dos Oníricos cortam só o transparente da arte 16:9', () => {
  // fendaz/02.png e florivel são 1536×864 com o bicho no meio: no ícone de 22 px sobrava só um pontinho.
  const s = { id: 'a', nome: 'Fendaz', arte: '../../../assets/oniricos/fendaz/02.png', danoHp: 10 };
  assert.match(renderParticipantesMini({ estatisticas: [s], venceu: true, esc }), /<img src="[^"]*fendaz\/02\.png" data-arte-banner/);
  assert.match(renderInimigosBatalha({ estatisticas: [{ ...s, id: 'i' }], esc, arteDe: (x) => x.arte }), /<img src="[^"]*fendaz\/02\.png" data-arte-banner/);
  const xp = renderXpDaBatalha([{ uid: 'u', nome: 'Fendaz', arte: 'assets/oniricos/fendaz/02.png', antes: { nivel: 1, progresso: 0 }, depois: { nivel: 1, progresso: 0.5 }, ganho: 5 }]);
  assert.match(xp, /<img src="[^"]*fendaz\/02\.png" data-arte-banner/);
});

test('Resultado liga o enquadramento antes de desenhar a tela', () => {
  const src = readFileSync(resolve(aqui, 'regiao1-resultado-ui.js'), 'utf8');
  assert.match(src, /import \{ prepararArteBanner \} from '\.\/regiao1-banner-enquadramento\.js'/);
  const corpo = src.slice(src.indexOf('export function mostrarResultadoBatalha'));
  assert.match(corpo.slice(0, 400), /prepararArteBanner\(\)/);
});
