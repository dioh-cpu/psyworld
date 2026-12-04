import test from 'node:test';
import assert from 'node:assert/strict';
import { ESPECIES, ELEMENTO_DA_ESPECIE } from '../species.js';
import { criarEstadoInicial, serializarEstado, desserializarEstado } from './regiao1-estado.js';
import { garantirEstadoIdle, chocarPrimeiroOvo } from './regiao1-idle.js';
import { ganharXpPasse, resgatarPasse } from './regiao1-passe-regras.js';
import { dinossauroDoPasse } from './regiao1-dinossauros-dados.js';
import { fichaOnirico } from './regiao1-criacao-regras.js';
import { criarBatalha, criarUnidade, atorAtual, executar, EFEITOS } from './regiao1-estrategia-regras.js';
import { prepararAliadoDaArena } from './regiao1-batalha-tela.js';
import { poolBanner, poolBannerSombra } from './regiao1-exp-regras.js';

const esperado = [
  ['Tiranox', 'fogo', 'guerreiro'],
  ['Tricerax', 'terra', 'tanque'],
  ['Veloxar', 'eletrico', 'assassino'],
  ['Pteronox', 'voador', 'mago'],
];

for (const [i, [especie, elemento, classe]] of esperado.entries()) {
  test(`Passe Dino: ovo de ${especie}, save recarregado, ficha e turno da Mini`, () => {
    const novo = criarEstadoInicial();
    const agora = new Date(2026, 10, 28, 12);
    garantirEstadoIdle(novo, agora.getTime());
    ganharXpPasse(novo, 'manual', 100_000, agora);
    assert.equal(resgatarPasse(novo, agora).pagos.filter(p => p.tipo === 'ovoT5').length, 1);
    assert.equal(resgatarPasse(novo, agora).pagos.filter(p => p.tipo === 'ovoT5').length, 0);
    novo.idle.mochila.ovos = novo.idle.mochila.ovos.filter(o => o.tier === 5);
    assert.equal(novo.idle.mochila.ovos.length, 1);
    assert.deepEqual(novo.idle.mochila.ovos[0].elenco, esperado.map(([s]) => s));
    const chocado = chocarPrimeiroOvo(novo, () => (i + .5) / esperado.length);
    assert.equal(chocado.ok, true);
    assert.equal(chocado.onirico.especie, especie);
    assert.equal(chocado.onirico.tier, 5);
    assert.equal(chocado.onirico.nivel, 1);

    // Um save de antes da integração guarda o nome e o tier, mas não a nova tipagem.
    const existente = desserializarEstado(serializarEstado(novo));
    const legado = existente.idle.equipe.find((o) => o.especie === especie);
    assert.ok(legado);
    delete legado.tema;
    delete legado.temporada;
    delete legado.elemento;
    delete legado.classe;
    for (const [r, save] of [[chocado.onirico, novo], [legado, existente]]) {
      const f = fichaOnirico(r, save);
      const u = prepararAliadoDaArena(r, 0, { campanhaMini: true, save });
      assert.equal(f.elemento, elemento);
      assert.equal(f.classeInfo.id, classe);
      assert.equal(f.tier, 5);
      assert.equal(u.elemento, elemento);
      assert.equal(u.classe, classe);
      assert.equal(u.papel, classe === 'tanque' ? 'defesa' : 'ataque');
      assert.deepEqual([u.hpMax, u.atk, u.def], [f.hp, f.ataque, f.defesa]);
      const catalogo = dinossauroDoPasse(especie).kit;
      assert.deepEqual(u.kit.map(h => h.id), catalogo.map(h => h.id));
      assert.deepEqual(f.habilidades.map(h => h.id), catalogo.map(h => h.id));
      assert.deepEqual(u.kit.map(h => h.alvo), catalogo.map(h => h.alvo));
      assert.ok(u.kit.every(h => h.elemento === elemento && h.icone
        && [...h.efeitos, ...(h.efeitosSi || [])].every(e => EFEITOS[e.id])));
      const inimigo = criarUnidade({ id: 'i', especie: 'Gotalume', nivel: 12, lado: 'i' });
      const b = criarBatalha([u], [inimigo], { campanhaMini: true });
      b.fila = [u.id];
      b.jaIniciou = true;
      b.iniciado = '';
      assert.equal(atorAtual(b).id, u.id);
      executar(b, { tipo: 'habilidade', idx: 0, alvo: inimigo.id }, () => 0.1);
      assert.ok(inimigo.hp < inimigo.hpMax);
      for (const efeito of catalogo[0].efeitos) {
        if (EFEITOS[efeito.id].debuff) assert.ok(inimigo.efeitos[efeito.id]);
        else {
          assert.ok(u.efeitos[efeito.id]);
          assert.equal(inimigo.efeitos[efeito.id], undefined);
        }
      }
      assert.ok(b.log.some(l => l.includes(catalogo[0].nome)));
    }
  });
}

test('metadados do Passe não alargam os catálogos usados nos sorteios e encontros', () => {
  const fixos = esperado.map(([especie]) => especie);
  for (const especie of fixos) {
    assert.equal(Object.hasOwn(ESPECIES, especie), false);
    assert.equal(Object.hasOwn(ELEMENTO_DA_ESPECIE, especie), false);
  }
  for (const pool of [poolBanner(), poolBannerSombra()]) {
    assert.ok(pool.length);
    assert.ok(pool.every(e => !fixos.includes(e.especie || e.nome || e)));
  }
  assert.equal(dinossauroDoPasse('Criossauro'), undefined);
});
