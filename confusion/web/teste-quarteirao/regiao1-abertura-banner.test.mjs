import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { ABERTURA_BANNER_NEBULIMPERATRIZ, tocarAberturaBanner } from './regiao1-abertura-banner.js';

const aqui = dirname(fileURLToPath(import.meta.url));

test('Halloween abre direto na capa estática, sem solicitar abertura antiga', () => {
  const src = readFileSync(resolve(aqui, 'regiao1-halloween.js'), 'utf8');
  const player = readFileSync(resolve(aqui, 'regiao1-abertura-banner.js'), 'utf8');
  assert.doesNotMatch(src, /tocarAberturaBanner|data-hw-abertura|d\.hwAbertura|aberturaVista/);
  assert.doesNotMatch(player, /abyssar-abertura-banner\.mp4/);
  assert.match(src, /banners-v2\/abyssar-destaque\.webp/);
  assert.match(src, /if \(retornoBanner\) \$\('#hw-fechar'\)\?\.focus/);
});

test('sem DOM, a abertura resolve sem travar', async () => {
  assert.equal(await tocarAberturaBanner(ABERTURA_BANNER_NEBULIMPERATRIZ), 'sem-dom');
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
