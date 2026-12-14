import test from 'node:test';
import assert from 'node:assert/strict';
import { medirSilhuetaDaArte } from './regiao1-batalha-tela.js';
import { recortarChroma } from './regiao1-vfx.js';
import {
  LIMITE_VIDEOS_MOBILE,
  LIMITE_VIDEOS_DESKTOP,
  coletarClipesBatalha,
  criarPoolVideos,
  mesclarFilaPrecarregamento,
} from './regiao1-perf-mobile.js';

function fakeVideoFactory() {
  const criados = [];
  const criar = (url) => {
    const v = {
      url,
      src: url,
      paused: false,
      loaded: 0,
      removedSrc: false,
      pause() { this.paused = true; },
      removeAttribute(attr) { if (attr === 'src') { this.src = ''; this.removedSrc = true; } },
      load() { this.loaded += 1; },
    };
    criados.push(v);
    return v;
  };
  return { criar, criados };
}

test('coletarClipesBatalha seleciona somente os clipes do time e dos inimigos atuais, sem duplicatas', () => {
  const b = {
    aliados: [
      { especie: 'Ignavor', kit: [{ id: 'brasa_imperial', tipo: 'dano', elemento: 'fogo' }, { id: 'juba_flamejante', tipo: 'dano', elemento: 'fogo' }] },
      { especie: 'Vaelith', kit: [{ id: 'pulso_astral', tipo: 'dano', elemento: 'agua' }] },
    ],
    inimigos: [
      { especie: 'Fanalino', kit: [{ id: 'ferrao_fanalino', tipo: 'dano', elemento: 'inseto' }] },
      { especie: 'Ignavor', kit: [{ id: 'brasa_imperial', tipo: 'dano', elemento: 'fogo' }] },
    ],
    esperaI: [
      { especie: 'Cervomusgo', kit: [{ id: 'espinho_cervo', tipo: 'apoio', elemento: 'planta', cura: 0.2 }] },
    ],
  };

  const urls = coletarClipesBatalha(b);
  assert.ok(urls.length >= 3, 'Deve coletar clipes para o time e inimigos da batalha');
  assert.equal(new Set(urls).size, urls.length, 'URLs devem ser únicas');
  assert.ok(urls.every((u) => u.endsWith('.mp4')), 'Todos os clipes coletados devem apontar para .mp4');
});

test('criarPoolVideos aplica limite LRU de vídeos em memória e libera buffers ao evictar e encerrar batalha', () => {
  const { criar, criados } = fakeVideoFactory();
  const pool = criarPoolVideos({ maxMemoria: 3, mobile: true, criarElemento: criar });

  const inseridas1 = pool.precarregarUrls(['a.mp4', 'b.mp4', 'c.mp4', 'd.mp4']);
  assert.deepEqual(inseridas1, ['a.mp4', 'b.mp4', 'c.mp4']);
  assert.equal(pool.estatisticas().ativos, 3);
  assert.equal(pool.estatisticas().totalEvictados, 0);

  // Tocar 'a.mp4' renova LRU; inserir 'd.mp4' evicta 'b.mp4' e libera src/decoder
  pool.precarregarUrls(['a.mp4']);
  pool.precarregarUrls(['d.mp4']);
  const st = pool.estatisticas();
  assert.equal(st.ativos, 3);
  assert.deepEqual(st.urls, ['c.mp4', 'a.mp4', 'd.mp4']);
  assert.equal(st.totalEvictados, 1);

  const evictado = criados.find((v) => v.url === 'b.mp4');
  assert.equal(evictado.paused, true);
  assert.equal(evictado.removedSrc, true);
  assert.ok(evictado.loaded >= 1);

  // Ao sair da batalha no celular, libera todos os decoders
  pool.liberarTodos(0);
  assert.equal(pool.estatisticas().ativos, 0);
  assert.equal(LIMITE_VIDEOS_MOBILE, 8);
  assert.equal(LIMITE_VIDEOS_DESKTOP, 10);
});

test('oito Oníricos em campo entram na reserva antes dos segundos clipes e das ondas futuras', () => {
  const unidade = (i) => ({ especie: 'Fixture', hp: 100,
    kit: [{ clip: `onirico-${i}-a.mp4` }, { clip: `onirico-${i}-b.mp4` }] });
  const ativos = Array.from({ length: 8 }, (_, i) => unidade(i));
  const b = { aliados: ativos.slice(0, 4), inimigos: [...ativos.slice(4), { ...unidade(99), hp: 0 }], esperaI: [unidade(100)] };
  const urls = coletarClipesBatalha(b);
  assert.deepEqual(urls.slice(0, 8), ativos.map((_, i) => `../../../onirico-${i}-a.mp4`));
  assert.ok(!urls.some(url => url.includes('onirico-99')));
  assert.equal(urls.at(-1), '../../../onirico-100-b.mp4');
});

test('arena usa a caixa conhecida sem Canvas e volta a medir outra versão da imagem', (t) => {
  const src = new URL('../../../assets/confusion/interface/batalha/poses/bronzelo/horizontal.png', import.meta.url).href;
  const img = { currentSrc: src, naturalWidth: 1536, naturalHeight: 864, style: {} };
  const caixa = medirSilhuetaDaArte(img, true);
  assert.equal(caixa.x0, 23 / 96);
  assert.equal(caixa.x1, 73 / 96);
  assert.equal(caixa.r, 50 / 42);
  assert.match(img.style.objectViewBox, /^inset\(/);
  // No Node não há Canvas. Um contexto indisponível simula o mesmo fallback do jogo.
  const anterior = globalThis.document;
  t.after(() => {
    if (anterior === undefined) delete globalThis.document;
    else globalThis.document = anterior;
  });
  let leituras = 0;
  globalThis.document = { createElement() { leituras++; return { getContext: () => null }; } };
  assert.equal(medirSilhuetaDaArte({ ...img, currentSrc: src + '?v=outra' }, true), undefined);
  assert.equal(medirSilhuetaDaArte({ ...img, naturalWidth: 1024 }, true), undefined);
  assert.equal(medirSilhuetaDaArte(img), undefined);
  assert.equal(leituras, 3);
});

test('Aço e Pedra mantêm cada valor de alfa, cor e remoção de verde do recorte anterior', () => {
  const dados = new Uint8ClampedArray(256 * 256 * 8);
  const referencia = new Uint8ClampedArray(dados.length);
  let i = 0;
  for (let m = 0; m < 256; m++) {
    for (let verde = 0; verde < 256; verde++) {
      for (const [r, b] of [[m, 0], [0, m]]) {
        const k = verde - m;
        dados.set([r, verde, b, 173], i);
        const alfa = k > 0 ? Math.round(255 * Math.max(0, Math.min(1, 1 - (k - 28) / 60))) : 173;
        referencia.set([r, k > 0 ? m + Math.min(k, 12) : verde, b, alfa], i);
        i += 4;
      }
    }
  }
  recortarChroma(dados);
  assert.deepEqual(dados, referencia);
});

test('Nebulimperatriz: pré-carrega H1/H2/H3, Suprema, bolha e idle-escudo (normal e Brilhante)', () => {
  const kit = (clipSuprema) => [
    { id: 'polen_errante' }, { id: 'veu_da_rainha' }, { id: 'enxame_venenoso' },
    { id: 'mini_suprema_nebulimperatriz', arteSuprema: { clip: clipSuprema } },
  ];
  const base = '../../../assets/confusion/interface/vfx/nebulimperatriz';
  const normal = coletarClipesBatalha({
    aliados: [{ especie: 'Nebulimperatriz', hp: 100, kit: kit('assets/confusion/interface/vfx/nebulimperatriz/veu-estelar-arena.webm') }],
    inimigos: [], esperaI: [],
  });
  assert.deepEqual(normal, [
    `${base}/habilidades/original/h1-arena.webm`,
    `${base}/habilidades/original/h2-arena.webm`,
    `${base}/habilidades/original/h3-arena.webm`,
    `${base}/veu-estelar-arena.webm`,
    `${base}/habilidades/veu-da-rainha-bolha.webm`,
    // O idle com escudo da Suprema só é pedido quando o escudo entra no
    // pintar(): sem pré-carga ele carregava a frio no meio da batalha.
    `${base}/idle-escudo-arena.webm`,
  ]);
  // Visual escolhido: o idle-escudo pré-carregado é o do visual dela.
  const visual3 = coletarClipesBatalha({
    aliados: [{ especie: 'Nebulimperatriz', hp: 100, visualNebulimperatriz: 3, kit: kit('assets/confusion/interface/vfx/nebulimperatriz/veu-estelar-arena.webm') }],
    inimigos: [], esperaI: [],
  });
  assert.equal(visual3.at(-1), `${base}/visuais/visual-3/idle-escudo-arena.webm`);
  // Brilhante: clipes próprios dela, inclusive a Suprema (não a elemental).
  const brilhante = coletarClipesBatalha({
    aliados: [], esperaI: [],
    inimigos: [{ especie: 'Nebulimperatriz', hp: 100, brilhante: true, kit: kit('assets/elemental.webm') }],
  });
  assert.deepEqual(brilhante, [
    `${base}/habilidades/shiny/h1-arena.webm`,
    `${base}/habilidades/shiny/h2-arena.webm`,
    `${base}/habilidades/shiny/h3-arena.webm`,
    `${base}/habilidades/shiny/suprema-arena.webm`,
    `${base}/habilidades/veu-da-rainha-bolha.webm`,
  ]);
});

test('reforço/onda nova pré-carrega os clipes de quem entra (Nebulimperatriz não conjura a frio)', async () => {
  // precarregarVideosBatalha só rodava no montar(): inimigo de onda/endless
  // (ondasRestantes/gerar) ou reforço que entra no meio da luta conjurava a
  // frio — timeout de 2,5 s no carregarVideo marca o clipe como falho por
  // 60 s (ex.: H1/H2 da Nebulimperatriz caindo na reserva sem necessidade).
  const { readFileSync } = await import('node:fs');
  const fonte = readFileSync(new URL('./regiao1-batalha-tela.js', import.meta.url), 'utf8');
  const bloco = fonte.slice(fonte.indexOf('const reforcos = reforcosPendentes();'));
  const entradas = bloco.indexOf('const entradas = reforcos.map');
  const precarga = bloco.indexOf('precarregarVideosBatalha({ aliados: [], inimigos: reforcos');
  assert.ok(entradas >= 0 && precarga > entradas,
    'entrada de reforço/onda precisa disparar a pré-carga dos clipes de quem entra');
});
test('pré-carga do reforço não cancela a fila pendente: quem entra vai na frente e o resto fica', () => {
  // precarregarVideosBatalha cancelava o agendamento anterior: no celular
  // (lotes de 2 em idle) a fila do montar()/do reforço anterior ainda
  // pendente era descartada e os clipes de quem já estava em campo
  // conjuravam a frio (timeout de 2,5 s = clipe falho por 60 s).
  assert.deepEqual(
    mesclarFilaPrecarregamento(['neb-h1.webm', 'neb-h2.webm'], ['aliado-h1.mp4', 'neb-h1.webm', 'inimigo-h1.mp4'], 8),
    ['neb-h1.webm', 'neb-h2.webm', 'aliado-h1.mp4', 'inimigo-h1.mp4']);
  // Teto do pool continua valendo: o reforço ocupa a frente e o excedente cai.
  assert.deepEqual(
    mesclarFilaPrecarregamento(['a', 'b'], ['c', 'd', 'e'], 3),
    ['a', 'b', 'c']);
});
