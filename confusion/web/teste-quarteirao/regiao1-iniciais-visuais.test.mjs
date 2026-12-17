import test from 'node:test';
import assert from 'node:assert/strict';
import {
  arteVisualInicial, definirVisualInicial, ehLinhagemInicial, idleVisualInicial,
  IDLE_SHINY_BRASINHA_R2, IDLE_SHINY_GOTALUME_R2, inicialDaLinhagem, previaVisualInicial, shinyInicialComArtePropria,
  shinyInicialComAssetProprio, urlIdleVisualInicial, varianteInicialDe, visualInicialDe,
} from './regiao1-iniciais-visuais.js';

test('save antigo sem visualInicial cai para normal; inválido também', () => {
  assert.equal(visualInicialDe({ especie: 'Brasinha' }), 'normal');
  assert.equal(visualInicialDe({ especie: 'Brasinha', visualInicial: 'xpto' }), 'normal');
  assert.equal(visualInicialDe(null), 'normal');
  assert.match(arteVisualInicial({ especie: 'Brasinha', formaFase: 1 }), /brasinha-normal\.webp$/);
  assert.match(idleVisualInicial({ especie: 'Brasinha' }), /idle-normal-lateral-20261209\.webm$/);
});

test('roupa grátis do Brasinha tem arte e idle próprios', () => {
  const u = { especie: 'Brasinha', formaFase: 1, visualInicial: 'gratis' };
  assert.equal(varianteInicialDe(u), 'gratis');
  assert.match(arteVisualInicial(u), /brasinha-gratis\.webp$/);
  assert.match(idleVisualInicial(u), /idle-gratis-lateral\.webm$/);
});

test('Brasinha shiny respeita a roupa escolhida e tem idle azul próprio no R2', () => {
  const u = { especie: 'Brasinha', formaFase: 1, visualInicial: 'gratis', shiny: true };
  assert.equal(varianteInicialDe(u), 'gratis');
  assert.match(arteVisualInicial(u), /brasinha-gratis\.webp$/);
  const shiny = { ...u, visualInicial: 'shiny' };
  assert.match(arteVisualInicial(shiny), /brasinha-shiny\.webp$/);
  assert.equal(idleVisualInicial(shiny), IDLE_SHINY_BRASINHA_R2);
  assert.equal(urlIdleVisualInicial(idleVisualInicial(shiny)), IDLE_SHINY_BRASINHA_R2);
  assert.equal(shinyInicialComAssetProprio(shiny), true);
  assert.match(idleVisualInicial(u), /idle-gratis-lateral\.webm$/);
  assert.equal(varianteInicialDe({ especie: 'Brasinha', brilhante: true }), 'shiny');
});

test('evolução e espécie sem visual novo não usam o resolvedor', () => {
  assert.equal(arteVisualInicial({ especie: 'Brasinha', formaFase: 2 }), null);
  assert.equal(idleVisualInicial({ especie: 'Ignavor', formaFase: 2 }), null);
  assert.equal(arteVisualInicial({ especie: 'Penumbrio', formaFase: 1 }), null);
  assert.equal(previaVisualInicial('Penumbrio', 'normal'), null);
});

test('prévia e troca de roupa validam a variante', () => {
  assert.match(previaVisualInicial('Brasinha', 'gratis').idle, /idle-gratis-lateral\.webm$/);
  assert.equal(previaVisualInicial('Brasinha', 'shiny').filtroAzul, false);
  const u = { especie: 'Brasinha', formaFase: 1 };
  assert.equal(definirVisualInicial(u, 'gratis'), true);
  assert.equal(u.visualInicial, 'gratis');
  assert.equal(definirVisualInicial(u, 'shiny'), false);
  assert.equal(definirVisualInicial({ especie: 'Penumbrio' }, 'gratis'), false);
});

test('Sementil novo: normal, outono grátis e shiny roxinho com idle próprio', () => {
  const normal = { especie: 'Sementil', formaFase: 1 };
  assert.match(arteVisualInicial(normal), /sementil-normal\.webp$/);
  assert.match(idleVisualInicial(normal), /sementil-f1\/idle-normal-lateral\.webm$/);
  const gratis = { ...normal, visualInicial: 'gratis' };
  assert.match(arteVisualInicial(gratis), /sementil-gratis\.webp$/);
  assert.match(idleVisualInicial(gratis), /idle-gratis-lateral\.webm$/);
  assert.equal(varianteInicialDe({ ...gratis, shiny: true }), 'gratis');
  const shiny = { ...normal, visualInicial: 'shiny', shiny: true };
  assert.equal(varianteInicialDe(shiny), 'shiny');
  assert.match(arteVisualInicial(shiny), /sementil-shiny\.webp$/);
  assert.match(idleVisualInicial(shiny), /idle-shiny-lateral\.webm$/);
  assert.equal(previaVisualInicial('Sementil', 'shiny').filtroAzul, false);
  const u = { especie: 'Sementil', formaFase: 1 };
  assert.equal(definirVisualInicial(u, 'gratis'), true);
});

test('shiny inicial com arte própria não recebe filtro brilhante por cima na Equipe', async () => {
  assert.equal(shinyInicialComArtePropria({ especie: 'Brasinha', formaFase: 1, shiny: true }), true);
  assert.equal(shinyInicialComArtePropria({ especie: 'Sementil', formaFase: 1, brilhante: true }), true);
  assert.equal(shinyInicialComArtePropria({ especie: 'Brasinha', formaFase: 1 }), false);
  assert.equal(shinyInicialComArtePropria({ especie: 'Brasinha', formaFase: 2, shiny: true }), false);
  assert.equal(shinyInicialComArtePropria({ especie: 'Gotalume', formaFase: 1, shiny: true }), true);
  const { readFile } = await import('node:fs/promises');
  const expansao = await readFile(new URL('./regiao1-expansao.js', import.meta.url), 'utf8');
  assert.match(expansao, /palcoBrilhanteEquipe = \(m\) => shinyInicialComArtePropria\(m\) \? '' : attrsPalcoBrilhante\(m\)/);
  assert.equal((expansao.match(/palcoBrilhanteEquipe\(/g) || []).length, 2);
});

test('Gotalume nova: normal azul, fogo grátis e shiny roxo com idle próprio', () => {
  const normal = { especie: 'Gotalume', formaFase: 1 };
  assert.match(arteVisualInicial(normal), /gotalume-normal\.webp$/);
  assert.match(idleVisualInicial(normal), /gotalume-f1\/idle-normal-lateral\.webm$/);
  const gratis = { ...normal, visualInicial: 'gratis' };
  assert.match(arteVisualInicial(gratis), /gotalume-gratis\.webp$/);
  assert.match(idleVisualInicial(gratis), /idle-gratis-lateral\.webm$/);
  assert.equal(varianteInicialDe({ ...gratis, brilhante: true }), 'gratis');
  const shiny = { ...normal, visualInicial: 'shiny', brilhante: true };
  assert.equal(varianteInicialDe(shiny), 'shiny');
  assert.match(arteVisualInicial(shiny), /gotalume-shiny\.webp$/);
  assert.equal(idleVisualInicial(shiny), IDLE_SHINY_GOTALUME_R2);
  assert.equal(urlIdleVisualInicial(idleVisualInicial(shiny)), IDLE_SHINY_GOTALUME_R2);
  assert.equal(previaVisualInicial('Gotalume', 'shiny').filtroAzul, false);
});

test('seletor de visual vale para formas evoluídas da linhagem inicial', async () => {
  for (const [especie, base] of [['Ignavor', 'Brasinha'], ['Ignaraz', 'Brasinha'], ['Brotavel', 'Sementil'], ['Florivel', 'Sementil'], ['Vaelith', 'Gotalume'], ['Vaelirion', 'Gotalume']]) {
    const u = { especie, formaFase: 3 };
    assert.equal(ehLinhagemInicial(u), true, especie);
    assert.equal(inicialDaLinhagem(especie), base);
    assert.equal(definirVisualInicial(u, 'gratis'), true, especie);
    assert.equal(u.visualInicial, 'gratis');
    assert.equal(visualInicialDe(u), 'gratis');
    // Sem asset da roupinha na forma evoluída: não inventa arte/idle da F1.
    assert.equal(arteVisualInicial(u), null, especie);
    assert.equal(idleVisualInicial(u), null, especie);
    assert.equal(definirVisualInicial(u, 'normal'), true);
  }
  assert.equal(ehLinhagemInicial({ especie: 'Penumbrio' }), false);
  assert.equal(inicialDaLinhagem('Penumbrio'), null);
  const { readFile } = await import('node:fs/promises');
  const expansao = await readFile(new URL('./regiao1-expansao.js', import.meta.url), 'utf8');
  assert.match(expansao, /ehLinhagemInicial\(m\) \? guardaRoupaFicha\(m\)/);
  assert.match(expansao, /aria-label="Guarda-roupa do/);
});

test('vitrine de shiny: só pela URL, só iniciais com arte shiny, sem mexer no save', async () => {
  const { vitrineShinyDe, ehShinyInicial } = await import('./regiao1-iniciais-visuais.js');
  assert.deepEqual([...vitrineShinyDe('')], []);
  assert.deepEqual([...vitrineShinyDe('?mapa=C0')], []);
  assert.deepEqual([...vitrineShinyDe('?vitrineShiny=Sementil,gotalume')].sort(), ['Gotalume', 'Sementil']);
  assert.deepEqual([...vitrineShinyDe('?vitrineShiny=todos')].sort(), ['Brasinha', 'Gotalume', 'Sementil']);
  assert.deepEqual([...vitrineShinyDe('?vitrineShiny=Peninha')], []);
  // No Node não há location: nada fica shiny sem a propriedade no indivíduo.
  const u = { especie: 'Sementil', formaFase: 1 };
  assert.equal(ehShinyInicial(u), false);
  assert.equal(varianteInicialDe(u), 'normal');
  assert.deepEqual(u, { especie: 'Sementil', formaFase: 1 });
});

test('vitrine de gravação troca a arte sem conceder o elemento da roupa shiny', async () => {
  const local = globalThis.location;
  try {
    globalThis.location = { search: '?vitrineShiny=todos' };
    const visuais = await import('./regiao1-iniciais-visuais.js?teste-vitrine');
    const u = { especie: 'Gotalume', formaFase: 1, visualInicial: 'gratis' };
    assert.equal(visuais.varianteInicialDe(u), 'shiny');
    assert.equal(visuais.elementoDaRoupaInicial(u), 'fogo');
  } finally {
    if (local === undefined) delete globalThis.location;
    else globalThis.location = local;
  }
});

test('arena usa o idle azul próprio sem recolorir nem alterar o Roxinho', async () => {
  const { resolverAnimacaoArena } = await import('./regiao1-poses.js');
  const azul = resolverAnimacaoArena('Brasinha', 'idle', 'direita', 1, 0, { shiny:true, visualInicial:'shiny' });
  assert.deepEqual(azul, { url:IDLE_SHINY_BRASINHA_R2, espelhar:false, fallbackSimetrico:null,
    exigirAlfa:true, pilotoVale:true, paletaShinyPropria:true });
  assert.equal(resolverAnimacaoArena('Brasinha', 'idle', 'esquerda', 1, 0, { shiny:true, visualInicial:'shiny' }).espelhar, true);
  const roxo = resolverAnimacaoArena('Brasinha', 'idle', 'direita', 1, 0, { shiny:true, visualInicial:'gratis' });
  assert.equal(roxo.url, '../../../assets/confusion/animacoes/brasinha-f1/idle-gratis-lateral.webm');
  assert.equal(roxo.paletaShinyPropria, undefined);
});

test('prévias do Shiny azul do R2 recortam a margem para o corpo ficar do tamanho do Normal', async () => {
  const m = await import('./regiao1-iniciais-visuais.js');
  assert.equal(m.caixaPreviaIdleInicial(m.IDLE_SHINY_BRASINHA_R2), 'inset(4.1667% 18.2813% 0% 4.6875%)');
  assert.equal(m.estiloPreviaIdleInicial(m.IDLE_SHINY_BRASINHA_R2), ' style="object-view-box:inset(4.1667% 18.2813% 0% 4.6875%)"');
  for (const variante of ['normal', 'gratis']) {
    const idle = m.VISUAIS_INICIAIS.Brasinha[variante].idle;
    assert.equal(m.caixaPreviaIdleInicial(idle), null);
    assert.equal(m.estiloPreviaIdleInicial(idle), '');
  }
  assert.equal(m.caixaPreviaIdleInicial('https://pub-98e0dfdeca0f44d699d9d565b0ee85c2.r2.dev/outro.webm'), null);
});
