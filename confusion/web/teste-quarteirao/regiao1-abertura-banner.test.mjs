import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { ABERTURA_BANNER_HW, deveTocarAbertura, tocarAberturaBanner } from './regiao1-abertura-banner.js';

const aqui = dirname(fileURLToPath(import.meta.url));

test('abertura toca só na aba Banner, com evento ativo e na primeira vez', () => {
  assert.equal(deveTocarAbertura({ aba: 0, liberado: true, jaVista: false }), true);
  assert.equal(deveTocarAbertura({ aba: 0, liberado: true, jaVista: true }), false);
  assert.equal(deveTocarAbertura({ aba: 0, liberado: false, jaVista: false }), false);
  assert.equal(deveTocarAbertura({ aba: 2, liberado: true, jaVista: false }), false); // Torre
  assert.equal(deveTocarAbertura({ aba: 0, liberado: true, jaVista: false, rapido: true }), false);
});

test('clipe da abertura existe no caminho que a página usa', () => {
  const arq = resolve(aqui, ABERTURA_BANNER_HW.clip);
  assert.ok(existsSync(arq), arq);
  assert.ok(statSync(arq).size < 4 * 1024 * 1024, 'clipe leve para celular');
  assert.ok(ABERTURA_BANNER_HW.limiteMs > ABERTURA_BANNER_HW.duracaoMs);
});

test('banner de Halloween liga a abertura ao abrir e no botão Ver abertura', () => {
  const src = readFileSync(resolve(aqui, 'regiao1-halloween.js'), 'utf8');
  assert.match(src, /from '\.\/regiao1-abertura-banner\.js'/);
  assert.match(src, /deveTocarAbertura\(\{ aba, liberado: liberado\(\), jaVista: aberturaVista \}\)/);
  assert.equal((src.match(/data-hw-abertura="1"/g) || []).length, 2, 'botão no banner liberado e no bloqueado');
  assert.match(src, /deveTocarAbertura[^\n]+tocarAberturaBanner\(undefined, \{ focoAoFechar: [^\n]+#hw-fechar/);
  assert.match(src, /d\.hwAbertura\) \{\s+aberturaVista = true;\s+tocarAberturaBanner\(undefined, \{ focoAoFechar: [^\n]+data-hw-abertura/);
});

test('sem DOM, a abertura resolve sem travar', async () => {
  assert.equal(await tocarAberturaBanner(), 'sem-dom');
});

test('vídeo das 4 habilidades: config do Cláudio (9:16, 30,6 s) com fallback até a versão final do João', async () => {
  const { HABILIDADES_BANNER_NEBULIMPERATRIZ } = await import('./regiao1-abertura-banner.js');
  const { NEBULIMPERATRIZ_HABILIDADES_VIDEO } = await import('./regiao1-banner-semanal-nebulimperatriz-dados.js');
  assert.equal(HABILIDADES_BANNER_NEBULIMPERATRIZ.duracaoMs, 30600);
  assert.ok(HABILIDADES_BANNER_NEBULIMPERATRIZ.limiteMs > HABILIDADES_BANNER_NEBULIMPERATRIZ.duracaoMs);
  assert.match(HABILIDADES_BANNER_NEBULIMPERATRIZ.clip, /nebulimperatriz-4-habilidades\.mp4$/);
  assert.match(HABILIDADES_BANNER_NEBULIMPERATRIZ.clip, /eventos\/semanais\/nebulimperatriz\/abertura\//);
  assert.equal(NEBULIMPERATRIZ_HABILIDADES_VIDEO, 'assets/confusion/interface/eventos/semanais/nebulimperatriz/abertura/nebulimperatriz-4-habilidades.mp4');
  // O binário final vem do João (Gemini) por upload, fora do git — NÃO afirmar que existe.
  assert.doesNotMatch(HABILIDADES_BANNER_NEBULIMPERATRIZ.clip, /4-habilidades\.mp4.*55|concat/);
  // Fiação do botão "Assistir habilidades" no banner semanal.
  const src = readFileSync(resolve(aqui, 'regiao1-expansao.js'), 'utf8');
  assert.match(src, /HABILIDADES_BANNER_NEBULIMPERATRIZ/);
  assert.match(src, /d\.invHabilidadesSemanal !== undefined\)/);
  assert.match(src, /tocarAberturaBanner\(HABILIDADES_BANNER_NEBULIMPERATRIZ\)/);
  assert.match(src, /Não deu para carregar o vídeo das habilidades\. A versão final chega em breve\./);
  const ui = readFileSync(resolve(aqui, 'regiao1-banner-semanal-nebulimperatriz-ui.js'), 'utf8');
  assert.match(ui, /data-inv-habilidades-semanal="1"/);
});
