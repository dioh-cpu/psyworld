import test from 'node:test';
import assert from 'node:assert/strict';
import { cacheEnquadramentoClipe, CLIPES_FLOW, criarBloqueioClipesVfx, iniciarClipeVfxComPrazo, usaPrazoBrotoFertilMini } from './regiao1-vfx.js';

test('VFX mantém a reprodução normal com áudio', async () => {
  const som = [];
  const v = { muted: false, async play() { som.push(!this.muted); } };
  assert.equal(await iniciarClipeVfxComPrazo(v), 'tocando');
  assert.deepEqual(som, [true]);
});

test('VFX repete mudo só se o navegador rejeita o áudio', async () => {
  const som = [];
  const v = { muted: false, async play() { som.push(!this.muted); if (!this.muted) throw Error('Autoplay'); } };
  assert.equal(await iniciarClipeVfxComPrazo(v), 'tocando');
  assert.deepEqual(som, [true, false]);
  const mudo = { muted: true, async play() { throw Error('Sem reprodução'); } };
  assert.equal(await iniciarClipeVfxComPrazo(mudo), 'falhou');
});

test('VFX abandona play pendente e não repete mudo após rejeição atrasada', async () => {
  let chamadas = 0;
  let rejeitar;
  const v = { muted: false, play() { chamadas++; return new Promise((_, r) => { rejeitar = r; }); } };
  assert.equal(await iniciarClipeVfxComPrazo(v, 15), 'tempo');
  rejeitar(Error('Falha chegou depois do prazo'));
  await Promise.resolve();
  assert.equal(chamadas, 1);
  assert.equal(v.muted, false);
});

test('prazo só do arquivo oficial Broto Fértil na Mini, sem alcançar Nebulimperatriz', () => {
  const clip = CLIPES_FLOW.broto_fertil.clip;
  const contexto = { campanhaMini: true, campo: { querySelector: () => null } };
  const ator = { dataset: { especie: 'Sementil' } };
  const alvejada = { dataset: { especie: 'Nebulimperatriz' } };
  const alvo = { dataset: { especie: 'Brasinha' } };
  const ev = { hab: { id: 'broto_fertil' }, especieAtor: 'Sementil' };
  assert.equal(usaPrazoBrotoFertilMini(contexto, clip, ev, ator, [alvo]), true);
  assert.equal(usaPrazoBrotoFertilMini({ ...contexto, campanhaMini: false }, clip, ev, ator, [alvo]), false);
  assert.equal(usaPrazoBrotoFertilMini(contexto, CLIPES_FLOW.raiz_viva.clip, ev, ator, [alvo]), false);
  assert.equal(usaPrazoBrotoFertilMini(contexto, '/outro/broto_fertil.mp4', ev, ator, [alvo]), false);
  assert.equal(usaPrazoBrotoFertilMini(contexto, clip, { ...ev, hab: { id: 'raiz_viva' } }, ator, [alvo]), false);
  assert.equal(usaPrazoBrotoFertilMini(contexto, clip, ev, alvejada, [alvo]), false);
  assert.equal(usaPrazoBrotoFertilMini(contexto, clip, { ...ev, especieAtor: 'Nebulimperatriz' }, ator, [alvo]), false);
  assert.equal(usaPrazoBrotoFertilMini(contexto, clip, ev, ator, [alvo, alvejada]), false);
  assert.equal(usaPrazoBrotoFertilMini({ ...contexto, campo: { querySelector: () => alvejada } }, clip, ev, ator, [alvo]), false);
});

test('VFX só mede e escreve enquadramento se ele mudar', () => {
  let mediu = 0, estilo = 'caixa-a';
  const escritas = [];
  const cache = cacheEnquadramentoClipe(() => { mediu++; return estilo; }, s => escritas.push(s));
  for (let i = 0; i < 120; i++) assert.equal(cache.atualizar(), true);
  assert.equal(mediu, 1);
  assert.deepEqual(escritas, ['caixa-a']);
  cache.invalidar();
  assert.equal(cache.atualizar(), true);
  assert.equal(mediu, 2);
  assert.deepEqual(escritas, ['caixa-a']);
  cache.invalidar();
  estilo = null;
  assert.equal(cache.atualizar(), false);
  estilo = 'caixa-b';
  assert.equal(cache.atualizar(), true);
  assert.deepEqual(escritas, ['caixa-a', 'caixa-b']);
});

test('cinemática da H2/Suprema da Nebulimperatriz inicia com prazo, sem play cru', async () => {
    const { readFileSync } = await import('node:fs');
    const fonte = readFileSync(new URL('./regiao1-vfx.js', import.meta.url), 'utf8');
    const inicio = fonte.indexOf('async function tocarSupremaCinematica');
    const fim = fonte.indexOf('// Clipe que substitui o idle', inicio);
    assert.ok(inicio >= 0 && fim > inicio);
    const trecho = fonte.slice(inicio, fim);
    // play() pendente (troca de aba/decodificador) travava a batalha para
    // sempre: H1/H3 já usam o prazo; H2/Suprema caem na coreografia reserva.
    assert.match(trecho, /iniciarClipeVfxComPrazo\(v\)/);
    assert.doesNotMatch(trecho, /await v\.play\(\)/);
});

test('clipe genérico de habilidade inicia com prazo, sem play cru', async () => {
    const { readFileSync } = await import('node:fs');
    const fonte = readFileSync(new URL('./regiao1-vfx.js', import.meta.url), 'utf8');
    const inicio = fonte.indexOf('async function tocarClipe');
    const fim = fonte.indexOf('let quadroVoo;', inicio);
    assert.ok(inicio >= 0 && fim > inicio);
    const trecho = fonte.slice(inicio, fim);
    // play() pendente (troca de aba/decodificador) travava o evento para
    // sempre em qualquer clipe fora do Broto Fértil: com prazo, o retorno
    // false deixa a coreografia procedural assumir, como na Nebulimperatriz.
    assert.match(trecho, /iniciarClipeVfxComPrazo\(video\)/);
    assert.doesNotMatch(trecho, /await video\.play\(\)/);
});

test('chefe, enxame e meteoros iniciam com prazo, sem play cru aguardado', async () => {
    const { readFileSync } = await import('node:fs');
    const fonte = readFileSync(new URL('./regiao1-vfx.js', import.meta.url), 'utf8');
    // Últimos play() crus aguardados do VFX: derrota do chefe (aguardada no
    // fim do evento), enxame (antes de aplicar o golpe) e cinema de
    // meteoros. Pendente (troca de aba/decodificador) travava a batalha
    // para sempre; com prazo, o fluxo segue e o clipe dissolve/aplica.
    for (const [ini, fim] of [
      ['async function clipeNoCorpo', 'export async function entradaChefe'],
      ['async function enxameInicio', 'const blobs = new Map'],
      ['async function cinemaMeteoros', '// Duração aproximada'],
    ]) {
      const a = fonte.indexOf(ini), b = fonte.indexOf(fim, a);
      assert.ok(a >= 0 && b > a, ini);
      const trecho = fonte.slice(a, b);
      assert.match(trecho, /iniciarClipeVfxComPrazo\(v\)/, ini);
      assert.doesNotMatch(trecho, /await v\.play\(\)/, ini);
    }
});

test('fetch do clipe com início tem prazo na fonte e no overlay da lab', async () => {
    const { readFileSync } = await import('node:fs');
    // carregarVideo com início (cinema de meteoros) baixa o arquivo inteiro
    // via fetch antes de aplicar o golpe: conexão travada sem prazo segurava
    // a batalha para sempre. O overlay já limitava a origem remota (R2), mas
    // a local ia sem prazo; a fonte não tinha prazo nenhum.
      const fonte = readFileSync(new URL('./regiao1-vfx.js', import.meta.url), 'utf8');
      const a = fonte.indexOf('async function carregarVideo');
      const trecho = fonte.slice(a, fonte.indexOf('// Áudio do clipe', a));
      assert.match(trecho, /fetch\(url, \{ ?signal: AbortSignal\.timeout\(2400\) ?\}\)/);
      assert.doesNotMatch(trecho, /fetch\(url\)/);
      const overlay = readFileSync(new URL(
            '../../../ops/pages-release/overlays/lab-routine/confusion/web/teste-quarteirao/regiao1-vfx.js',
            import.meta.url), 'utf8');
      const b = overlay.indexOf('async function carregarFonteVideo');
      const trechoOverlay = overlay.slice(b, overlay.indexOf('// Áudio do clipe', b));
      assert.match(trechoOverlay, /fetch\(url, \{ ?signal: AbortSignal\.timeout\(2400\) ?\}\)/);
      assert.doesNotMatch(trechoOverlay, /remoto \? \{ ?signal/);
});

test('clipe que falhou uma vez volta a ser tentado depois do prazo, não só no F5', () => {
  // Timeout transitório (rede lenta/troca de aba) marcava o clipe como falho
  // pela sessão inteira: H1/H3 da Nebulimperatriz (normal e shiny) caíam na
  // coreografia Canvas até recarregar a página, mesmo com a rede de volta.
  let agora = 1000;
  const bloqueio = criarBloqueioClipesVfx({ prazoMs: 60000, agora: () => agora });
  assert.equal(bloqueio.has('h1-arena.webm'), false);
  bloqueio.add('h1-arena.webm');
  assert.equal(bloqueio.has('h1-arena.webm'), true);
  agora += 59999;
  assert.equal(bloqueio.has('h1-arena.webm'), true);
  agora += 1;
  assert.equal(bloqueio.has('h1-arena.webm'), false);
  // Falhar de novo renova o prazo; carregar limpa o registro.
  bloqueio.add('h1-arena.webm');
  agora += 30000;
  bloqueio.delete('h1-arena.webm');
  assert.equal(bloqueio.has('h1-arena.webm'), false);
});

test('cinema H2/Suprema que não toca bloqueia o clipe, sem cobrar o cinema na estimativa', async () => {
    const { readFileSync } = await import('node:fs');
    // Play recusado/pendente, erro no meio ou prazo estourado devolvia false
    // sem bloquear o clipe: a apresentação caía na reserva (~1,2 s), mas a
    // estimativa do automático cobrava o cinema inteiro (7–10 s) a cada
    // conjuração, como já acontecia com o alfa não decodificado. Bloqueado
    // por 60 s, a estimativa segue a reserva e depois tenta de novo.
    for (const caminho of ['./regiao1-vfx.js',
      '../../../ops/pages-release/overlays/lab-routine/confusion/web/teste-quarteirao/regiao1-vfx.js']) {
      const fonte = readFileSync(new URL(caminho, import.meta.url), 'utf8');
      const inicio = fonte.indexOf('async function tocarSupremaCinematica');
      const fim = fonte.indexOf('// Clipe que substitui o idle', inicio);
      assert.ok(inicio >= 0 && fim > inicio, caminho);
      const trecho = fonte.slice(inicio, fim);
      assert.match(trecho, /iniciarClipeVfxComPrazo\(v\) !== 'tocando'\) \{ clipesFalhos\.add\(cfg\.clip\); return false; \}/, caminho);
      assert.match(trecho, /catch \{ clipesFalhos\.add\(cfg\.clip\); return false; \}/, caminho);
      assert.match(trecho, /if \(!tocou\) \{ clipesFalhos\.add\(cfg\.clip\); return false; \}/, caminho);
    }
});
