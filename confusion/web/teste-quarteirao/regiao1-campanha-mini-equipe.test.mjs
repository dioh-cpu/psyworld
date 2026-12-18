import test from 'node:test';
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { prepararAliadoDaArena } from './regiao1-batalha-tela.js';
import { bonusDoMembro } from './regiao1-halloween-regras.js';
import { CSS_EQUIPE_PREVIA_MINI, atributosPreviaMini, equipeDaPreviaMini, idsDaPreviaMini, renderEquipePreviaMini, vagasMudadasPreviaMini } from './regiao1-campanha-mini-equipe.js';
import { autoFormarParaFase } from './regiao1-exp-regras.js';
import { FASES_CAMPANHA_POR_ID } from './regiao1-campanha-mini-regras.js';

test('Prévia Mini conserva as vagas e sprite da forma real, inclusive formação incompleta', () => {
  const m={ uid:'z',especie:'Trovoresta',formaFase:1,nivel:15 };
  const equipe=equipeDaPreviaMini({ idle:{ equipe:[m],formacao:[null,null,'z',null] } });
  assert.deepEqual(idsDaPreviaMini(equipe),[null,null,'z',null]);
  const html=renderEquipePreviaMini(equipe);
  assert.equal((html.match(/Vazia/g)||[]).length,3);
  assert.match(html,/trovoresta\/01\.png/);
  assert.match(html,/aria-label="1 de 4 vagas ocupadas"/);
});

test('Auto Formar usa 1-5 e só destaca vagas que mudaram; idênticas sem aviso falso', () => {
  const eq=['Brasinha','Gotalume','Sementil','Trovoresta','Xistolim','Vaelirion'].map((especie,i)=>({ especie,uid:'f'+i,nivel:15,tier:1,estrelas:1 }));
  const save={ idle:{ equipe:eq,formacao:['f3','f4','f5','f0'] } };
  const antes=idsDaPreviaMini(equipeDaPreviaMini(save));
  const r=autoFormarParaFase(save,FASES_CAMPANHA_POR_ID['1-5']);
  assert.deepEqual(r.elementosFase,['terra','agua','fogo','planta']);
  assert.deepEqual(r.formacao,['f2','f1','f5','f4']);
  const depois=idsDaPreviaMini(equipeDaPreviaMini(save)), vagas=vagasMudadasPreviaMini(antes,depois);
  assert.deepEqual(vagas,[0,1,3]);
  assert.equal((renderEquipePreviaMini(equipeDaPreviaMini(save),{vagas}).match(/data-cm-vaga-alterada/g)||[]).length,3);
  autoFormarParaFase(save,FASES_CAMPANHA_POR_ID['1-5']);
  const igual=vagasMudadasPreviaMini(depois,idsDaPreviaMini(equipeDaPreviaMini(save)));
  assert.deepEqual(igual,[]);
  assert.match(renderEquipePreviaMini(equipeDaPreviaMini(save),{vagas:igual}),/Formação mantida/);
  assert.deepEqual(vagasMudadasPreviaMini(['copia-a','copia-b'],['copia-b','copia-a']),[0,1]);
});

test('Prévia reutiliza atributos da batalha por UID, incluindo equipamento, forma, estrelas e tier, sem mutar save', () => {
  const a = { uid:'primeiro', especie:'Vaelirion', nivel:101, formaFase:3, tier:5, estrelas:4 };
  const b = { ...a, uid:'segundo<&"', nivel:75, formaFase:2, tier:3, estrelas:2 };
  const save = { idle:{ equipe:[a,b], formacao:[a.uid,b.uid,null,null],
    reliquias:{ bolsa:[{ id:'v', principal:{ attr:'vida_flat', valor:140 } }], equipadas:{ [b.uid]:{ coroa:'v' } } },
  } };
  const snapshot = structuredClone(save);
  const slots = equipeDaPreviaMini(save);
  const [x,y,...vazias] = atributosPreviaMini(save, slots);
  for (const [i, m] of [a,b].entries()) {
    const u = prepararAliadoDaArena({ uid:m.uid, especie:m.especie, nivel:m.nivel, bonus:bonusDoMembro(m) }, i, { campanhaMini:true, save:structuredClone(save) });
    assert.deepEqual([x,y][i],u);
  }
  assert.deepEqual(vazias,[null,null]);
  assert.equal(x.formaFase,3);
  assert.equal(y.formaFase,2);
  assert.equal(y.tier,3);
  assert.notEqual(x.hpMax,y.hpMax);
  const semArtefato = structuredClone(save);
  delete semArtefato.idle.reliquias.equipadas[b.uid];
  assert.ok(y.hpMax > atributosPreviaMini(semArtefato,slots)[1].hpMax);
  const html = renderEquipePreviaMini(slots,null,save);
  assert.match(html,/data-cm-ficha-uid="segundo&lt;&amp;&quot;"/);
  assert.equal((html.match(/data-cm-ficha-uid=/g)||[]).length,2);
  assert.match(html,/Atributos no início da batalha/);
  assert.match(html,/Água/);
  assert.deepEqual(save,snapshot);
});

test('Prévia oferece troca arriscada só depois do aviso explícito do Auto formar', () => {
  const vagas = [null, null, null, null];
  const estado = { fase: '1-5', vagas: [], erro: 'Grifinho Nv. 1 abaixo do nível sugerido.' };
  assert.doesNotMatch(renderEquipePreviaMini(vagas, estado), /data-cm-forcar-objetivo/);
  const html = renderEquipePreviaMini(vagas, { ...estado, risco: true });
  assert.match(html, /Grifinho Nv\. 1 abaixo do nível sugerido/);
  assert.match(html, /data-cm-auto-formar="1-5" data-cm-forcar-objetivo="1"/);
  assert.match(html, />Incluir mesmo assim<\/button>/);
});

test('prévia da Mini preserva o idle real do Sementil F1 em uma miniatura legível', () => {
  const sementil = { uid:'mini-s', especie:'Sementil', nivel:6, formaFase:1 };
  const slots = [sementil, { uid:'mini-b', especie:'Brotavel', nivel:20, formaFase:2 }, null, null];
  const anterior = globalThis.matchMedia;
  try {
    globalThis.matchMedia = () => ({ matches:false });
    const normal = renderEquipePreviaMini(slots);
    // Idle novo é vídeo WebM da variante, sem capa (poster): só aparece com o primeiro quadro.
    assert.match(normal, /<video src="[^"]*animacoes\/sementil-f1\/idle-normal-lateral\.webm" data-espera-idle autoplay muted loop playsinline preload="auto" data-cm-idle-sementil/);
    assert.doesNotMatch(normal, /poster=/);
    assert.equal((normal.match(/data-cm-idle-sementil/g) || []).length, 1);
    // Variante grátis e shiny respeitam o visual do indivíduo.
    const gratis = renderEquipePreviaMini([{ ...sementil, visualInicial:'gratis' }, null, null, null]);
    assert.match(gratis, /idle-gratis-lateral\.webm" data-espera-idle /);
    const shiny = renderEquipePreviaMini([{ ...sementil, shiny:true }, null, null, null]);
    assert.match(shiny, /idle-shiny-lateral\.webm" data-espera-idle /);
    globalThis.matchMedia = () => ({ matches:true });
    const semMovimento = renderEquipePreviaMini(slots);
    // Movimento reduzido: arte parada nova, ainda legível.
    assert.match(semMovimento, /<img src="[^"]*iniciais-novos\/sementil-normal\.webp" alt="" data-cm-idle-sementil/);
    assert.doesNotMatch(semMovimento, /<video/);
    assert.match(CSS_EQUIPE_PREVIA_MINI, /li:has\(\[data-cm-idle-sementil\]\)\{grid-template-columns:clamp\(46px/);
    assert.match(CSS_EQUIPE_PREVIA_MINI, /cm-eq-retrato:has\(\[data-cm-idle-sementil\]\)\{width:min\(46px,100%\);height:auto\}/);
  } finally {
    if (anterior) globalThis.matchMedia = anterior;
    else delete globalThis.matchMedia;
  }
});

test('prévia da Mini: Brasinha shiny toca o próprio idle azul do R2, sem filtro por cima', () => {
  const anterior = globalThis.matchMedia;
  try {
    globalThis.matchMedia = () => ({ matches:false });
    // Shiny azul do Brasinha tem idle próprio no R2: sem o filtro brilhante.
    const brasinha = renderEquipePreviaMini([
      { uid:'mini-bs', especie:'Brasinha', nivel:6, formaFase:1, shiny:true }, null, null, null]);
    assert.match(brasinha, /<video src="https:\/\/pub-98e0dfdeca0f44d699d9d565b0ee85c2\.r2\.dev\/brasinha-shiny-idle-20261216\.webm"/);
    assert.doesNotMatch(brasinha, /data-brilhante/);
    // Sementil shiny tem idle próprio: sem filtro por cima.
    const sementil = renderEquipePreviaMini([
      { uid:'mini-ss', especie:'Sementil', nivel:6, formaFase:1, shiny:true }, null, null, null]);
    assert.match(sementil, /idle-shiny-lateral\.webm/);
    assert.doesNotMatch(sementil, /data-brilhante/);
    // Brasinha normal: sem filtro.
    const normal = renderEquipePreviaMini([
      { uid:'mini-bn', especie:'Brasinha', nivel:6, formaFase:1 }, null, null, null]);
    assert.doesNotMatch(normal, /data-brilhante/);
  } finally {
    if (anterior) globalThis.matchMedia = anterior;
    else delete globalThis.matchMedia;
  }
});

test('prévia da Mini: shiny sem arte própria (Nebulimperatriz) recebe o filtro na arte parada', () => {
  const neb = { uid:'mini-neb', especie:'Nebulimperatriz', nivel:50, formaFase:1, shiny:true, brilhante:true };
  // Caminho normal (img) e painel (img estática): os dois com o filtro.
  assert.match(renderEquipePreviaMini([neb, null, null, null]), /<img[^>]*data-brilhante=/);
  assert.match(renderEquipePreviaMini([neb, null, null, null], null, null, true), /<img[^>]*data-brilhante=/);
  // Normal: sem filtro.
  const normal = renderEquipePreviaMini([{ ...neb, shiny:false, brilhante:false }, null, null, null]);
  assert.doesNotMatch(normal, /data-brilhante/);
});

test('Equipe atual da Campanha Mini: retrato corta só o transparente da arte, senão o Onírico vira um ponto', () => {
  // Em 800×360 o retrato tem 24px e fendaz/02.png (1536×864, bicho no meio) virava um pontinho.
  const m = { uid:'f', especie:'Fendaz', formaFase:2, nivel:30 };
  const equipe = equipeDaPreviaMini({ idle:{ equipe:[m], formacao:['f',null,null,null] } });
  for (const painel of [false, true]) {
    const html = renderEquipePreviaMini(equipe, null, null, painel);
    assert.match(html, /<img [^>]*fendaz\/02\.png"[^>]*data-arte-banner/, `painel=${painel}`);
  }
  const src = readFileSync(new URL('./regiao1-campanha-mini-equipe.js', import.meta.url), 'utf8');
  assert.match(src, /import \{ prepararArteBanner \} from '\.\/regiao1-banner-enquadramento\.js'/);
  const corpo = src.slice(src.indexOf('export function renderEquipePreviaMini'));
  assert.match(corpo.slice(0, 200), /prepararArteBanner\(\)/);
});
