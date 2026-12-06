import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ANIMACOES_V2_ESPECIES, ANIMACOES_V2_META, resolverAnimacaoArena, resolverAnimacaoOnirico } from './regiao1-poses.js';
import { ARTE_ANIMACOES_V2 } from './regiao1-batalha-tela.js';
import { ARTE_DA_ESPECIE } from '../species.js';

const REPO_ROOT = fileURLToPath(new URL('../../../', import.meta.url));
const FORMAS_CONFIRMADAS = [
  ['Âmbarasa', 'ambarasa-f2', 2, 'verde', 'lateral-topo'],
  ['Brasinha', 'brasinha-f1', 1, 'magenta', 'lateral-topo'],
  ['Bronzelo', 'bronzelo-f2', 2, 'magenta', 'lado-a-lado'],
  ['Calquelon', 'calquelon-f2', 2, 'verde', 'lado-a-lado'],
  ['Cobrabúfalo', 'cobrabufalo-f2', 2, 'magenta', 'lado-a-lado'],
  ['Colmeiro', 'colmeiro-f2', 2, 'verde', 'lateral-topo'],
  ['Falesário', 'falesario-f2', 2, 'verde', 'lateral-topo'],
  ['Florivel', 'florivel-f3', 3, 'magenta', 'lado-a-lado'],
  ['Gotalume', 'gotalume-f1', 1, 'magenta', 'lateral-topo'],
  ['Ignaraz', 'ignaraz-f3', 3, 'magenta', 'lado-a-lado'],
  ['Ignavor', 'ignavor-f2', 2, 'verde', 'lado-a-lado'],
  ['Latonhorn', 'latonhorn-f2', 2, 'magenta', 'lateral-topo'],
  ['Lavândria', 'lavandria-f2', 2, 'magenta', 'lado-a-lado'],
  ['Melifalcão', 'melifalcao-f2', 2, 'magenta', 'lado-a-lado'],
  ['Sementil', 'sementil-f1', 1, 'magenta', 'lado-a-lado'],
  ['Tatuveludo', 'tatuveludo-f2', 2, 'verde', 'lado-a-lado'],
  ['Trovoresta', 'trovoresta-f2', 2, 'magenta', 'lateral-topo'],
  ['Vaelirion', 'vaelirion-f3', 3, 'magenta', 'lado-a-lado'],
  ['Ventassol', 'ventassol-f2', 2, 'magenta', 'lateral-topo'],
  ['Vesprata', 'vesprata-f2', 2, 'verde', 'lateral-topo'],
  ['Voltabelha', 'voltabelha-f2', 2, 'magenta', 'lado-a-lado'],
  ['Xistolim', 'xistolim-f1', 1, 'magenta', 'lateral-topo'],
  ['Zunifaisca', 'zunifaisca-f2', 2, 'verde', 'lado-a-lado'],
];
const DIRECOES = ['frente', 'direita', 'costas'];
const ARQUIVOS_VAELIRION = { direita: 'costas', costas: 'direita' };

test('as vistas de animação disponíveis são resolvidas; quadros vazios não ocultam a arte', () => {
  for (const [especie, slug, forma, chroma, layout] of FORMAS_CONFIRMADAS) {
    assert.ok(ANIMACOES_V2_ESPECIES.has(slug), `${slug} está na whitelist`);
    const arte = ARTE_DA_ESPECIE[especie] || ARTE_ANIMACOES_V2[especie];
    assert.ok(arte, `${especie} tem arte base para o ator de combate`);
    assert.ok(fs.existsSync(path.join(REPO_ROOT, arte)), `${especie}: arte ausente em ${arte}`);

    const dir = path.join(REPO_ROOT, 'assets/confusion/animacoes', slug);
    const meta = JSON.parse(fs.readFileSync(path.join(dir, 'meta.json'), 'utf8'));
    assert.equal(meta.especie, slug);
    assert.equal(meta.chroma, chroma, `${slug}: chroma da fonte`);
    assert.equal(meta.pipeline?.idle?.layout, layout, `${slug}: layout de origem`);
    assert.deepEqual(meta.direcoesDisponiveis, DIRECOES, `${slug}: vistas fornecidas`);
    assert.equal(meta.esquerdaMaterializada, false, `${slug}: sem duplicar a vista espelhada`);
    assert.equal(ANIMACOES_V2_META.get(slug)?.temEsquerda, false, `${slug}: sem arquivo exclusivo à esquerda`);
    assert.equal(ANIMACOES_V2_META.get(slug)?.simetrica, true, `${slug}: espelhamento aprovado para o lado oposto`);
    for (const acao of ['idle', 'andar']) {
      for (const direcao of DIRECOES) {
        const arquivo = path.join(dir, `${acao}-${direcao}.webm`);
        assert.ok(fs.existsSync(arquivo), `${slug}: falta ${acao}-${direcao}.webm`);
        const kb = fs.statSync(arquivo).size / 1024;
        assert.ok(kb > 1 && kb <= 600, `${slug}/${acao}-${direcao}.webm: ${kb.toFixed(1)} KB`);
        assert.ok(meta.acoes?.[acao]?.[direcao], `${slug}: metadata ${acao}-${direcao} ausente`);
        const result = resolverAnimacaoOnirico(especie, acao, direcao, forma);
        if (slug === 'trovoresta-f2' && acao === 'idle' && direcao !== 'direita') {
          assert.equal(result, null, 'Idle vazio não deve substituir a arte estática');
          continue;
        }
        const vista = especie === 'Vaelirion' ? ARQUIVOS_VAELIRION[direcao] || direcao : direcao;
        assert.equal(
          result?.url,
          `../../../assets/confusion/animacoes/${slug}/${acao}-${vista}.webm`,
          `${especie} F${forma} deve resolver ${acao}-${direcao}`,
        );
      }
      const esquerda = resolverAnimacaoOnirico(especie, acao, 'esquerda', forma);
      const lateral = especie === 'Vaelirion' ? 'costas' : 'direita';
      assert.equal(esquerda?.url, `../../../assets/confusion/animacoes/${slug}/${acao}-${lateral}.webm`, `${slug}: esquerda usa a vista direita verificada`);
      assert.equal(esquerda?.espelhar, true, `${slug}: esquerda é espelhada no runtime`);
      assert.equal(esquerda?.fallbackSimetrico, null, `${slug}: não precisa de uma segunda URL`);
      assert.ok(!fs.existsSync(path.join(dir, `${acao}-esquerda.webm`)), `${slug}: não deve gerar uma vista esquerda espelhada`);
    }
  }
});

test('forma sem arte publicada não herda o loop de outra forma; espécie sem asset confirmado fica sem mapa', () => {
  assert.equal(resolverAnimacaoOnirico('Ignavor', 'idle', 'direita', 1), null);
  assert.equal(resolverAnimacaoOnirico('Florivel', 'idle', 'direita', 2), null);
  for (const fase of [2, 3]) {
    for (const acao of ['idle', 'andar']) {
      assert.equal(resolverAnimacaoOnirico('Xistolim', acao, 'direita', fase), null);
      assert.equal(resolverAnimacaoOnirico('Xistolim', acao, 'esquerda', fase), null);
    }
  }
  assert.equal(resolverAnimacaoOnirico('Penumbrio', 'idle', 'direita', 1), null, 'Penumbrio não tem par de animações nos sources pesquisados');
});


test('idle 3/4 do Abyssar usa a vista aprovada, espelhada só em inimigos da arena', () => {
  const direita = resolverAnimacaoArena('Abyssar', 'idle', 'direita', 3);
  assert.equal(direita?.url, '../../../assets/confusion/animacoes/abyssar-f3/idle-direita.webm');
  assert.equal(direita.espelhar, false);
  assert.equal(direita.fallbackSimetrico, null);
  assert.equal(direita.exigirAlfa, true);
  assert.deepEqual(resolverAnimacaoArena('Abyssar', 'idle', 'esquerda', 3), { ...direita, espelhar: true });
  const bytes = fs.readFileSync(new URL(direita.url, import.meta.url));
  assert.equal(bytes.subarray(0, 4).toString('hex'), '1a45dfa3', 'arquivo WebM');
  assert.ok(bytes.length <= 600 * 1024, 'dentro do orçamento do clipe');
  assert.ok(!fs.existsSync(new URL(direita.url.replace('idle-direita', 'idle-esquerda'), import.meta.url)));
  for (const lado of ['direita', 'esquerda', 'frente']) {
    assert.equal(resolverAnimacaoOnirico('Abyssar', 'idle', lado, 3), null);
    assert.equal(resolverAnimacaoArena('Abyssar', 'andar', lado, 3), null);
    assert.equal(resolverAnimacaoArena('Abyssar', 'idle', lado, 2), null);
  }
  assert.equal(resolverAnimacaoArena('Abyssar', 'idle', 'frente', 3), null);
  assert.deepEqual(resolverAnimacaoArena('Vaelirion', 'idle', 'esquerda', 3),
    resolverAnimacaoOnirico('Vaelirion', 'idle', 'esquerda', 3));
});

// Toda espécie com arte nos reinos precisa da pose de ataque ao lado (ataque-0N.png), salvo as desligadas no regiao1-poses.js
test('espécies dos reinos com arte têm pose de ataque no disco', async () => {
  const { ESPECIES } = await import('../species.js');
  const { arteAtaque } = await import('./regiao1-poses.js');
  const { existsSync } = await import('node:fs');
  const raiz = new URL('../../../', import.meta.url);
  const faltando = Object.entries(ESPECIES)
    .filter(([, e]) => e.arte?.includes('/estrategia/reinos/') && existsSync(new URL(e.arte, raiz)))
    .map(([k, e]) => [k, arteAtaque(k, e.arte)])
    .filter(([, p]) => p && !existsSync(new URL(p, raiz)))
    .map(([k]) => k);
  assert.deepEqual(faltando, []);
});
