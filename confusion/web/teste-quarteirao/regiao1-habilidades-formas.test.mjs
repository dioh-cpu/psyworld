import test from 'node:test';
import assert from 'node:assert/strict';
import { melhorarKitPelaForma } from './regiao1-habilidades-formas.js';
import { criarUnidade, criarBatalha, atorAtual, executar } from './regiao1-estrategia-regras.js';
import { fichaOnirico } from './regiao1-criacao-regras.js';
import { detalhesHabilidadeEquipe } from './regiao1-equipe-habilidades-ui.js';

const montar = (especie, formaFase, lado = 'a', id = lado) => criarUnidade({ id, especie, lado, nivel:30, formaFase, tier:4, estrelas:1, curvaNivelMiniPiloto:true, baseClasseMini:true });
const rng = () => 0.75;

test('cada classe recebe progressão só da forma, sem trocar ID, nome, alvo, efeito exclusivo ou recarga', () => {
  const base = [
    { id:'x', nome:'Golpe', tipo:'dano', mult:1, cd:1, alvo:'um', efeitos:[{id:'atordoamento', chance:.75, turnos:1}] },
    { id:'y', nome:'Cura', tipo:'cura', mult:.2, cd:2, alvo:'aliado', efeitos:[{id:'regeneracao', turnos:2}] },
    { id:'z', nome:'Escudo', tipo:'apoio', escudo:.2, cd:3, alvo:'aliados', efeitos:[{id:'invencivel', turnos:1}, {id:'silencio',chance:.5,chanceFixa:true}] },
  ];
  const snapshot = structuredClone(base);
  const dados = {};
  for (const classe of ['guerreiro','mago','assassino','tanque','suporte']) {
    const f1 = melhorarKitPelaForma(base,{forma:1,classe});
    const f2 = melhorarKitPelaForma(base,{forma:2,classe});
    const f3 = melhorarKitPelaForma(base,{forma:3,classe});
    assert.equal(f1,base);
    assert.ok(f3[0].mult>f2[0].mult&&f2[0].mult>f1[0].mult);
    assert.ok(f3[1].mult>f2[1].mult&&f2[1].mult>f1[1].mult);
    assert.ok(f3[2].escudo>f2[2].escudo&&f2[2].escudo>f1[2].escudo);
    assert.ok(f3[1].efeitos[0].fatorForma>f2[1].efeitos[0].fatorForma);
    assert.ok(f3[0].efeitos[0].chance<=.85);
    assert.deepEqual(f3[2].efeitos,base[2].efeitos);
    assert.deepEqual(f3.map(h=>[h.id,h.nome,h.tipo,h.cd,h.alvo]),base.map(h=>[h.id,h.nome,h.tipo,h.cd,h.alvo]));
    dados[classe]=f3;
  }
  assert.deepEqual(base,snapshot);
  assert.ok(dados.suporte[1].mult>dados.tanque[1].mult);
  assert.ok(dados.assassino[0].mult>dados.suporte[0].mult);
  assert.ok(dados.tanque[2].escudo>dados.guerreiro[2].escudo);
});

test('a forma da Ficha e da Arena resolve os mesmos valores e inimigos não recebem os ganhos', () => {
  for (const especie of ['Ignavor','Geadante','Brotavel','Noctarion','Abyssar']) for (const formaFase of [1,2,3]) {
    const f = fichaOnirico({uid:'a',especie,nivel:30,formaFase,tier:4,estrelas:1});
    assert.deepEqual(f.kitCombate,montar(especie,formaFase).kit);
    assert.deepEqual(montar(especie,formaFase,'i').kit,montar(especie,1,'i').kit);
  }
  assert.equal(montar('Noctarion',3).kit[1].id,'chama_noturna');
  assert.equal(montar('Ignavor',3).kit[0].id,montar('Ignavor',1).kit[0].id);
});

test('motor aplica maior impacto real de dano, cura e escudo, mantendo stats iguais na comparação', () => {
  function usar(especie, forma, idx) {
    const a=montar(especie,forma), i=montar('Fanalino',1,'i');
    Object.assign(a,{hp:100, hpMax:1000, atk:200,def:20,velocidadeNivel:200});
    Object.assign(i,{hp:4000,hpMax:4000,atk:3,def:20,velocidadeNivel:1});
    const b=criarBatalha([a],[i],{campanhaMini:true});
    assert.equal(atorAtual(b),a);
    executar(b,{tipo:'habilidade',idx,alvo:i.id},rng);
    return {dano:4000-i.hp,cura:a.hp-100,escudo:a.efeitos.escudo?.valor||0, a};
  }
  for(const [especie,idx,campo] of [['Ignavor',0,'dano'],['Geadante',0,'cura'],['Brotavel',1,'escudo']]){
    const v1=usar(especie,1,idx)[campo],v2=usar(especie,2,idx)[campo],v3=usar(especie,3,idx)[campo];
    assert.ok(v3>v2&&v2>v1,`${especie} ${campo}: ${[v1,v2,v3]}`);
  }
  const suporte=usar('Geadante',3,1).a;
  assert.equal(suporte.efeitos.regeneracao.valor,81);
  assert.match(JSON.stringify(detalhesHabilidadeEquipe(suporte.kit[1],suporte)),/8,12%/);
});

test('Suprema de classe evolui sem mudar ciclo; Suprema exclusiva do Abyssar permanece idêntica', () => {
  function sup(especie,forma){
    const a=montar(especie,forma),i=montar('Fanalino',1,'i');
    criarBatalha([a],[i],{campanhaMini:true});
    assert.deepEqual(a.supremaMini,{ataques:0,recarga:0});
    return a.kit[3];
  }
  assert.ok(sup('Geadante',3).mult>sup('Geadante',1).mult);
  assert.equal(sup('Geadante',3).cd,sup('Geadante',1).cd);
  assert.deepEqual(sup('Abyssar',3),sup('Abyssar',1));
});

test('oito exceções ganham uma técnica de classe só nas formas evoluídas aliadas T1–T4', () => {
  const suportes = ['Fanalino','Lavândria','Ventassol'];
  const tanques = ['Cervomusgo','Tatuveludo','Calquélon','Colmeiro','Bronzelo'];
  const ids = new Set();
  for (const [grupo,tipo,medida] of [[suportes,'cura','mult'],[tanques,'apoio','escudo']]) {
    for (const especie of grupo) {
      const [f1,f2,f3] = [1,2,3].map(forma => montar(especie,forma));
      assert.equal(f1.kit[1].tipo,'dano'); assert.equal(f2.kit[1].tipo,tipo);
      assert.notEqual(f2.kit[1].id,f1.kit[1].id);
      assert.notEqual(f2.kit[1].nome,f1.kit[1].nome);
      assert.equal(f2.kit[1].id,f3.kit[1].id);
      assert.equal(f3.kit[1].cd,f1.kit[1].cd);
      assert.ok(f3.kit[1][medida]>f2.kit[1][medida]);
      assert.deepEqual([0,2].map(i=>f3.kit[i].id),[0,2].map(i=>f1.kit[i].id));
      assert.equal(montar(especie,3,'i').kit[1].id,f1.kit[1].id);
      assert.equal(criarUnidade({id:'r',especie,lado:'a',nivel:30,formaFase:3,tier:5}).kit[1].id,f1.kit[1].id);
      assert.deepEqual(fichaOnirico({uid:'a',especie,nivel:30,formaFase:3,tier:4,estrelas:1}).kitCombate,f3.kit);
      ids.add(f3.kit[1].id);
      // Escudo/cura realmente executam com o mesmo alvo e recarga.
      Object.assign(f3,{hp:100,hpMax:1000,atk:50,velocidadeNivel:200});
      const inimigo=montar('Xistolim',1,'i');
      inimigo.velocidadeNivel=1;
      const b=criarBatalha([f3],[inimigo],{campanhaMini:true});
      assert.equal(atorAtual(b),f3);
      executar(b,{tipo:'habilidade',idx:1,alvo:f3.id},rng);
      assert.equal(b.evento.hab.id,f3.kit[1].id);
      assert.equal(f3.cd[1],3);
      if(tipo==='cura')assert.ok(f3.hp>100);else assert.ok(f3.efeitos.escudo.valor>=100);
    }
  }
  assert.equal(ids.size,8);
});
