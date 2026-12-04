import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import test from 'node:test';
import assert from 'node:assert/strict';
import { criarEstadoInicial, serializarEstado, desserializarEstado } from './regiao1-estado.js';
import { criarBatalha, criarUnidade, atorAtual, executar, resumoBatalha } from './regiao1-estrategia-regras.js';
import {
  CAPITULOS_CAMPANHA_MINI,
  campanhaMiniDe,
  gerarOndaEndlessMini,
  registrarOndaEndlessMini,
  progressoEndlessMini,
  statusCapitulo,
  batalhaRapidaCampanhaMini,
  poolOniricosCapituloMini,
  elementosDoCapituloMini,
  formasDoCapituloMini,
  caminhoPanoramaCapitulo,
  PANORAMAS_CAPITULO_DISPONIVEIS,
} from './regiao1-campanha-mini-regras.js';
const RAIZ_REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const sec = '1-escondida';

test('checkpoint só a cada dez ondas vencidas; recorde no fim e retomada sobrevivem ao reload', () => {
  const save = criarEstadoInicial();
  assert.equal(statusCapitulo(save,1).escondidaAberta,false);
  for (const { fases } of CAPITULOS_CAMPANHA_MINI) for (const f of fases) campanhaMiniDe(save).fases[f.id] = { vencida:true, estrelas:3 };
  assert.equal(batalhaRapidaCampanhaMini(save, sec).ok,false);
  const ultimo = CAPITULOS_CAMPANHA_MINI.at(-1).faseEscondida.id;
  assert.equal(registrarOndaEndlessMini(save,ultimo,9),false);
  assert.equal(progressoEndlessMini(save,ultimo).inicio,1);
  assert.equal(registrarOndaEndlessMini(save,ultimo,10),true);
  assert.equal(registrarOndaEndlessMini(save,ultimo,14),false);
  assert.equal(registrarOndaEndlessMini(save,ultimo,14,{fim:true}),true);
  let voltou = desserializarEstado(serializarEstado(save));
  assert.equal(statusCapitulo(voltou,12).escondidaAberta,true);
  assert.deepEqual(progressoEndlessMini(voltou,ultimo),{ checkpoint:10, inicio:11, recorde:14 });
  assert.equal(registrarOndaEndlessMini(voltou,ultimo,20),true);
  assert.equal(registrarOndaEndlessMini(voltou,ultimo,10),false);
  voltou = desserializarEstado(serializarEstado(voltou));
  assert.deepEqual(progressoEndlessMini(voltou,ultimo),{ checkpoint:20, inicio:21, recorde:20 });
  assert.equal(progressoEndlessMini(voltou,sec).inicio,1);
});

test('fluxo contínuo gera só a próxima onda, mantém aliados, supera 60 rodadas e acaba na derrota', () => {
  const fase = CAPITULOS_CAMPANHA_MINI[0].faseEscondida;
  const a = criarUnidade({ id:'a', especie:'Sementil', nivel:50, lado:'a' });
  a.hp = 21; a.atk = 999999;
  const criar = (onda) => gerarOndaEndlessMini(fase,onda).map(([especie,nivel,elemento,opts],i) => ({
    ...criarUnidade({ id:`w${onda}_${i}`,especie,nivel,elemento,bonus:opts.bonus,lado:'i' }), hp:1,
  }));
  const vencidas = [], geradas = [], b = criarBatalha([a],criar(11),{maxRodadas:1,endless:{inicio:11,aoVencer:n=>vencidas.push(n),gerar:n=>{geradas.push(n);return criar(n);}}});
  for (let i=0;i<450 && b.onda<23;i++) {
    const u=atorAtual(b); assert.ok(u); const prox = b.inimigos.find(x=>x.hp>0);
    if(u.lado==='a') executar(b,{tipo:'atacar',alvo:prox?.id},()=>0);
    else executar(b,{tipo:'defender'},()=>0);
  }
  assert.equal(b.onda,23);
  assert.equal(b.fim,null);
  assert.equal(b.aliados[0],a);
  assert.equal(a.hp,21);
  assert.deepEqual(vencidas,Array.from({length:12},(_,i)=>11+i));
  assert.deepEqual(geradas,Array.from({length:12},(_,i)=>12+i));
  assert.equal(b.ondasRestantes.length,0);
  assert.equal(resumoBatalha(b).ondasVencidas,12);
  a.hp=0;
  executar(b,{tipo:'defender'},()=>0);
  assert.equal(b.fim,'derrota');
});

test('todos os capítulos geram ondas aleatórias válidas somente com elementos e formas do capítulo além da onda dez mil', () => {
  for (const cap of CAPITULOS_CAMPANHA_MINI) {
    const pool = poolOniricosCapituloMini(cap.capitulo);
    const chavesPool = new Set(pool.map((p) => `${p.especie}#${p.forma}#${p.elemento}`));
    const elsCap = new Set(elementosDoCapituloMini(cap.capitulo));
    const formasCap = new Set(formasDoCapituloMini(cap.capitulo));
    assert.ok(pool.length > 0, `Cap ${cap.capitulo} deve ter pool`);

    const rngA = (() => { let i = 0; const v = [0.05, 0.35, 0.75, 0.15]; return () => v[i++ % v.length]; })();
    const rngB = (() => { let i = 0; const v = [0.85, 0.55, 0.15, 0.95]; return () => v[i++ % v.length]; })();
    const ondaA = gerarOndaEndlessMini(cap.faseEscondida, 1, { rng: rngA });
    const ondaB = gerarOndaEndlessMini(cap.faseEscondida, 1, { rng: rngB });
    assert.notDeepEqual(
      ondaA.map((e) => `${e[0]}#${e[3].forma}`),
      ondaB.map((e) => `${e[0]}#${e[3].forma}`),
      `Cap ${cap.capitulo} deve variar aleatoriamente com rng diferente`,
    );

    for (const m of [1, 2, 3]) {
      const base = gerarOndaEndlessMini(cap.faseEscondida, m, { rng: () => 0.25 });
      const alta = gerarOndaEndlessMini(cap.faseEscondida, m + 10002, { rng: () => 0.25 });
      assert.equal(base.length, alta.length);
      for (let i = 0; i < alta.length; i++) {
        const [esp, nv, el, op] = alta[i];
        assert.ok(chavesPool.has(`${esp}#${op.forma}#${el}`), `Cap ${cap.capitulo}: ${esp} F${op.forma} (${el}) fora do pool do capítulo`);
        assert.ok(elsCap.has(el));
        assert.ok(formasCap.has(op.forma));
        assert.ok(nv > base[i][1]);
        assert.ok(op.bonus.atk > base[i][3].bonus.atk);
      }
    }
    const pan = caminhoPanoramaCapitulo(cap.capitulo);
    if (PANORAMAS_CAPITULO_DISPONIVEIS.includes(cap.capitulo)) {
      assert.equal(pan, `assets/confusion/interface/batalha-v2/cap-${String(cap.capitulo).padStart(2, '0')}-panorama.webp`);
      assert.ok(fs.existsSync(path.join(RAIZ_REPO, pan)), `Panorama ausente no disco: ${pan}`);
    } else {
      assert.equal(pan, null);
    }
  }
});

test('HP, ataque e defesa totais sobem mesmo quando o próximo grupo tem menos inimigos', async () => {
  const { escalarOndaEndless } = await import('./regiao1-estrategia-regras.js');
  const base = { hpMax:180, atk:63, def:32 };
  let anterior = base;
  for(let n=2;n<=24;n++) {
    const onda = escalarOndaEndless(Array.from({length:n%2?2:4},(_,i)=>({hpMax:20+i,atk:5+i,def:5+i})),base,n);
    const total = Object.fromEntries(Object.keys(base).map(k=>[k,onda.reduce((s,u)=>s+u[k],0)]));
    assert.ok(Object.keys(base).every(k=>total[k]>anterior[k]));
    assert.ok(onda.every(u=>u.hp===u.hpMax));
    anterior=total;
  }
});
