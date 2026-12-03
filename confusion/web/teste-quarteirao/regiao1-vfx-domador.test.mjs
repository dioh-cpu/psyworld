import test from 'node:test';
import assert from 'node:assert/strict';
import { planoVfxDomador } from './regiao1-vfx.js';
import { DOMADORES_POR_ID } from './regiao1-domadores-regras.js';

test('os seis golpes dos dois auxiliares têm desenho distinto e usam o valor/efeito do evento real', () => {
  const desenhos = new Set();
  for(const k of ['azazel','manipulador']){
    const d = DOMADORES_POR_ID[k];
    for (const h of d.habilidades) {
      const dano = h.tipo === 'dano';
      const ronda = dano
        ? [{ id:'i0', valor:166, efeitos:['sangramento'] },{ id:'i1', valor:0, efeitos:[] }]
        : [{ id:'a0', valor:0, efeitos:['ataque_alto'] },{ id:'a1', valor:0, efeitos:[] }];
      const plano = planoVfxDomador({ tipo:'domador', domador:k, nome:d.nome, hab:h, alvos:ronda });
      desenhos.add(plano.desenho);
      assert.equal(plano.dano,dano);
      assert.deepEqual(plano.alvos.map(r=>[r.id,r.texto]),dano ? [['i0','−166'],['i1','0']] : [['a0','Ataque elevado']]);
    }
  }
  assert.equal(desenhos.size,6);
  assert.equal(planoVfxDomador({tipo:'habilidade',hab:{id:'x'}}),null);
  assert.equal(planoVfxDomador({tipo:'domador'}),null);
});

test('efeito de cura apresenta o ganho real e não inventa benefício para os outros', () => {
  const plano = planoVfxDomador({ tipo:'domador', hab:{tipo:'apoio'}, alvos:[{id:'a0',valor:14},{id:'a1',valor:0}]});
  assert.deepEqual(plano.alvos.map(r=>[r.id,r.texto]),[['a0','+14']]);
});
