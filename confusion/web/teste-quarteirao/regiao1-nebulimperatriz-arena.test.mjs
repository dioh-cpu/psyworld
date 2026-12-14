import test from 'node:test';
import assert from 'node:assert/strict';
import { atorAtual, criarBatalha, criarUnidade, executar } from './regiao1-estrategia-regras.js';
import { coresNebulimperatriz, ID_VEU_DA_RAINHA, BOLHA_VEU_DA_RAINHA, temBolhaVeuDaRainha, podeCriarBolhaVeuDaRainha, MAX_TENTATIVAS_BOLHA_VEU_DA_RAINHA, PRAZO_BOLHA_VEU_DA_RAINHA_MS, PRAZO_TENTATIVAS_BOLHA_VEU_DA_RAINHA_MS, ID_VEU_ESTELAR, ARTE_VEU_ESTELAR, temEscudoVisualNebulimperatriz, VISUAIS_NEBULIMPERATRIZ, visualNebulimperatriz, podeMostrarEfeitoVideoNebulimperatriz, deveSincronizarIdleNebulimperatriz, arteHabilidadeNebulimperatriz } from './regiao1-nebulimperatriz-arena.js';
import { resolverAnimacaoArena, criarLoopAnimacao, PRAZO_LOOP_ANIMACAO_MS } from './regiao1-poses.js';
import { duracaoEstimada } from './regiao1-vfx.js';

const make = (id, especie, lado, tier) =>
  Object.assign(criarUnidade({ id, especie, lado, tier, nivel: 5 }), { hp: 10000, hpMax: 10000, atk: 1 });
const rng = () => .5;
const defesa = {tipo:'defender'};
function turno(b, id) {
  for (let i=0; i<20; i++) {
    if (atorAtual(b).id === id) return;
    executar(b, defesa, rng);
  }
  assert.fail('turno não encontrado');
}

test('Véu Estelar usa a cinemática própria e protege apenas a Imperatriz por três turnos próprios', () => {
  const a=make('a', 'Nebulimperatriz','a',6), p=make('parceiro','Gotalume','a',1), i=make('i','Brasinha','i',1);
  const kit = a.kit.slice();
  const b=criarBatalha([a,p],[i],{campanhaMini:true});
  const n=b.aliados[0];
  assert.deepEqual(n.kit.slice(0,3),kit);
  assert.equal(n.kit[3].id,ID_VEU_ESTELAR);
  assert.deepEqual(n.kit[3].arteSuprema,ARTE_VEU_ESTELAR);
  assert.equal(temEscudoVisualNebulimperatriz(n), false);
  for(let i=0;i<2;i++){turno(b,'a');executar(b,{tipo:'atacar'},rng);}
  turno(b,'a');
  const parceiro=b.aliados[1]; parceiro.hp-=2000;
  executar(b,{tipo:'habilidade',idx:3},rng);
  assert.ok(parceiro.hp>8000, 'cura padrão da Suprema de suporte continua');
  assert.equal(parceiro.efeitos.escudo,undefined);
  assert.equal(n.efeitos.escudo.turnos,3);
  assert.equal(n.efeitos.escudo.valor, Math.round(n.hpMax*0.10 + n.atk*0.60), '10% do HP máximo + 60% do ATQ efetivo');
  assert.equal(temEscudoVisualNebulimperatriz(n),true);
  assert.ok(Number.isFinite(duracaoEstimada(b.evento,false,3)));
  assert.ok(duracaoEstimada(b.evento,false,3)>2450);
  turno(b,'a'); executar(b,defesa,rng);
  assert.equal(n.efeitos.escudo.turnos,2);
  turno(b,'a'); executar(b,defesa,rng);
  assert.equal(n.efeitos.escudo.turnos,1);
  turno(b,'a'); executar(b,defesa,rng);
  assert.equal(n.efeitos.escudo,undefined);
  assert.equal(temEscudoVisualNebulimperatriz(n),false);
});

test('idle protegido acompanha o valor restante mesmo se a fonte do escudo mudar', () => {
  const u={especie:'Nebulimperatriz',hp:100,id:'a',efeitos:{escudo:{valor:30,fonte:'a',habilidade:ID_VEU_ESTELAR}}};
  assert.equal(temEscudoVisualNebulimperatriz(u),true);
  assert.equal(temEscudoVisualNebulimperatriz(u,0),false);
  assert.equal(temEscudoVisualNebulimperatriz({...u,hp:0}),false);
  assert.equal(temEscudoVisualNebulimperatriz({...u,brilhante:true}),false);
  for (const variante of [{}, {brilhante:true}, {shiny:true}]) {
    const unidade = {...u, ...variante};
    const shiny = Boolean(unidade.brilhante || unidade.shiny);
    for (const habilidade of [ID_VEU_DA_RAINHA, ID_VEU_ESTELAR, undefined]) {
      unidade.efeitos = {escudo:{fonte:'parceiro', valor:1, habilidade}};
      assert.equal(temEscudoVisualNebulimperatriz(unidade), !shiny);
      assert.equal(temBolhaVeuDaRainha(unidade), shiny);
      for (const fim of [{...unidade,hp:0}, {...unidade,efeitos:{}}, {...unidade,efeitos:{escudo:{valor:0}}}]) {
        assert.equal(temEscudoVisualNebulimperatriz(fim), false);
        assert.equal(temBolhaVeuDaRainha(fim), false);
      }
    }
  }
  const r=resolverAnimacaoArena('Nebulimperatriz','idle-escudo','direita',5);
  assert.equal(r.exigirAlfa,true);
  assert.match(r.url,/idle-escudo-arena\.webm$/);
  assert.equal(resolverAnimacaoArena('Nebulimperatriz','idle-escudo','esquerda',5).espelhar,true);
  assert.match(resolverAnimacaoArena('Nebulimperatriz','idle','direita',5).url,/visuais\/original\/idle-arena\.webm$/);
  const shiny = resolverAnimacaoArena('Nebulimperatriz','idle','direita',5,null);
  assert.match(shiny.url,/visuais\/shiny\/idle-arena\.webm$/);
  assert.equal(shiny.paletaShinyPropria,true);
});

test('cada visual da Nebulimperatriz tem idle próprio sem escudo e idle com escudo', async () => {
  const { existsSync } = await import('node:fs');
  const { fileURLToPath } = await import('node:url');
  const raiz = fileURLToPath(new URL('../../../', import.meta.url));
  assert.equal(VISUAIS_NEBULIMPERATRIZ.length, 7);
  const urls = new Set();
  for (const v of VISUAIS_NEBULIMPERATRIZ) {
    const idle = resolverAnimacaoArena('Nebulimperatriz','idle','direita',5,v.id);
    const esc = resolverAnimacaoArena('Nebulimperatriz','idle-escudo','esquerda',5,v.id);
    assert.equal(idle.url, `../../../${v.idle}`); assert.equal(esc.url, `../../../${v.idleEscudo}`);
    assert.equal(esc.espelhar, true); assert.match(idle.caixaAlfa, /^inset\(/);
    assert.ok(existsSync(raiz + v.idle), v.idle); assert.ok(existsSync(raiz + v.idleEscudo), v.idleEscudo);
    urls.add(v.idle);
  }
  assert.equal(urls.size, 7, 'idles diferentes entre os visuais');
  assert.equal(visualNebulimperatriz({ visualNebulimperatriz: 3 }), 3);
  assert.equal(visualNebulimperatriz({ visualNebulimperatriz: 99 }), 0);
  assert.equal(visualNebulimperatriz({}), 0);
});

test('H2 cura e dá escudo de 10% por 3 turnos; H3 acerta todos com 100% da vida máxima dela', async () => {
  const { arteHabilidadeNebulimperatriz, HABILIDADES_NEBULIMPERATRIZ } = await import('./regiao1-nebulimperatriz-arena.js');
  const a=make('a','Nebulimperatriz','a',6), p=make('p','Gotalume','a',1);
  const i1=make('i1','Brasinha','i',1), i2=make('i2','Brasinha','i',1);
  assert.deepEqual(a.kit.map((h)=>h.id), Object.keys(HABILIDADES_NEBULIMPERATRIZ));
  const b=criarBatalha([a,p],[i1,i2],{});
  const n=b.aliados[0], par=b.aliados[1];
  turno(b,'a'); par.hp-=3000;
  executar(b,{tipo:'habilidade',idx:1},rng);
  assert.ok(par.hp>7000,'curou a equipe');
  assert.equal(par.efeitos.escudo.valor, Math.round(par.hpMax*0.10*(1+(n.equip?.bonusCura||0)+(n.curaMutacao||0))));
  assert.equal(par.efeitos.escudo.turnos,3);
  assert.equal(b.evento.visualAtor,0);
  assert.match(arteHabilidadeNebulimperatriz('Nebulimperatriz','veu_da_rainha',0).clip,/habilidades\/original\/h2-arena\.webm$/);
  turno(b,'a'); n.cd=[0,0,0];
  const hp=[b.inimigos[0].hp,b.inimigos[1].hp];
  executar(b,{tipo:'habilidade',idx:2},rng);
  assert.equal(b.evento.alvos.length,16,'multi-hit: 8 frações em todos');
  for (const id of ['i1','i2']) {
    const total=b.evento.alvos.filter((r)=>r.id===id).reduce((soma,r)=>soma+r.valor,0);
    assert.ok(total>=Math.min(n.hpMax, 10000)*0.9, `dano total pela vida máxima dela em ${id} (${total})`);
  }
  assert.ok(hp[0]>b.inimigos[0].hp && hp[1]>b.inimigos[1].hp);
});

test('clipes das habilidades: visual sem clipe próprio usa o original; Brilhante usa os próprios', async () => {
  const { arteHabilidadeNebulimperatriz } = await import('./regiao1-nebulimperatriz-arena.js');
  for (const v of [0,1,2,3,4,5,6]) {
    const c=arteHabilidadeNebulimperatriz('Nebulimperatriz','enxame_venenoso',v);
    assert.equal(c.cinema,true); assert.equal(c.transparente,true);
    assert.match(c.clip,/habilidades\/original\/h3-arena\.webm$/);
  }
  const ids = ['polen_errante', ID_VEU_DA_RAINHA, 'enxame_venenoso', ID_VEU_ESTELAR];
  const clips = ['h1', 'h2', 'h3', 'suprema'];
  const { existsSync } = await import('node:fs');
  for (const [i,id] of ids.entries()) {
    const cfg = arteHabilidadeNebulimperatriz('Nebulimperatriz',id,null);
    assert.ok(cfg.clip.endsWith(`/shiny/${clips[i]}-arena.webm`));
    assert.ok(existsSync(new URL('../../../' + cfg.clip,import.meta.url)));
  }
  assert.ok(existsSync(new URL('../../../' + BOLHA_VEU_DA_RAINHA,import.meta.url)));
  assert.equal(arteHabilidadeNebulimperatriz('Gotalume','enxame_venenoso',0),null);
  assert.equal(arteHabilidadeNebulimperatriz('Nebulimperatriz','mini_suprema_nebulimperatriz',0),null);
});

for (const brilhante of [false, true]) test(`H2 de ${brilhante ? 'Shiny' : 'Normal'} marca escudo individual nos quatro vivos`, () => {
  const n = Object.assign(make('a','Nebulimperatriz','a',6), { brilhante });
  const p = [1,2,3].map(i => make('p'+i,'Gotalume','a',1));
  const b = criarBatalha([n,...p],[make('i','Brasinha','i',1)],{ campanhaMini:true });
  turno(b,'a');
  executar(b,{ tipo:'habilidade', idx:1 },rng);
  assert.equal(b.evento.visualAtor, brilhante ? null : 0);
  assert.equal(b.evento.alvos.length,4);
  for (const a of b.aliados) {
    assert.equal(a.efeitos.escudo.habilidade, ID_VEU_DA_RAINHA);
    const idleProtegido = a.especie === 'Nebulimperatriz' && !brilhante;
    assert.equal(temBolhaVeuDaRainha(a), !idleProtegido);
    assert.equal(temEscudoVisualNebulimperatriz(a), idleProtegido);
    assert.equal(temBolhaVeuDaRainha(a,0), false);
    assert.equal(temBolhaVeuDaRainha({...a,hp:0}), false);
    assert.equal(temBolhaVeuDaRainha({...a,efeitos:{escudo:{...a.efeitos.escudo,habilidade:ID_VEU_ESTELAR}}}), a.especie === 'Nebulimperatriz' && brilhante);
  }
  assert.equal(temBolhaVeuDaRainha(b.inimigos[0]), false);
});

test('bolha do Véu da Rainha tenta de novo após falha, com teto por escudo', () => {
  // Falha transitória (error/play/sem alfa) limpa n.bolhaH2: pintar recria a
  // bolha enquanto o escudo dura, sem insistir para sempre sem alfa.
  assert.equal(podeCriarBolhaVeuDaRainha({}), true);
  assert.equal(podeCriarBolhaVeuDaRainha({ bolhaH2: {} }), false);
  assert.equal(podeCriarBolhaVeuDaRainha({ bolhaH2: null, bolhaH2Tentativas: 1 }), true);
  assert.equal(podeCriarBolhaVeuDaRainha(
    { bolhaH2: null, bolhaH2Tentativas: MAX_TENTATIVAS_BOLHA_VEU_DA_RAINHA }), false);
});

test('teto de tentativas da bolha expira: falha transitória não mata a bolha pelo resto do escudo', async () => {
  // Três timeouts de 2,5 s no começo (rede lenta/troca de aba) esgotavam o
  // teto e a bolha nunca mais voltava enquanto o escudo durasse, mesmo com
  // a rede de volta minutos depois. Expirado o prazo da última falha,
  // pintar tenta de novo (mesmo prazo do idle e dos clipes do VFX).
  assert.equal(PRAZO_TENTATIVAS_BOLHA_VEU_DA_RAINHA_MS, 60000);
  const base = { bolhaH2: null, bolhaH2Tentativas: MAX_TENTATIVAS_BOLHA_VEU_DA_RAINHA, bolhaH2UltimaFalhaEm: 1000 };
  assert.equal(podeCriarBolhaVeuDaRainha(base, 1000 + PRAZO_TENTATIVAS_BOLHA_VEU_DA_RAINHA_MS - 1), false);
  assert.equal(podeCriarBolhaVeuDaRainha(base, 1000 + PRAZO_TENTATIVAS_BOLHA_VEU_DA_RAINHA_MS), true);
  assert.equal(podeCriarBolhaVeuDaRainha({ ...base, bolhaH2: {} }, 1000 + PRAZO_TENTATIVAS_BOLHA_VEU_DA_RAINHA_MS), false);
  const { readFileSync } = await import('node:fs');
  const fonte = readFileSync(new URL('./regiao1-batalha-tela.js', import.meta.url), 'utf8');
  assert.match(fonte, /bolhaH2UltimaFalhaEm = Date\.now\(\)/);
});

test('bolha do Véu da Rainha que trava carregando expira e tenta de novo', async () => {
  // Sem prazo, um carregamento travado (sem error, sem loadeddata e com o
  // play() pendente) deixava n.bolhaH2 ocupado e a bolha invisível pelo
  // resto do escudo: pintar nunca recriava. O prazo cai no mesmo falhar()
  // das outras falhas, respeitando o teto por escudo.
  assert.equal(PRAZO_BOLHA_VEU_DA_RAINHA_MS, 2500);
  const { readFileSync } = await import('node:fs');
  const fonte = readFileSync(new URL('./regiao1-batalha-tela.js', import.meta.url), 'utf8');
  const inicio = fonte.indexOf('if (bolha && podeCriarBolhaVeuDaRainha(n))');
  const fim = fonte.indexOf('} else if (!bolha', inicio);
  assert.ok(inicio >= 0 && fim > inicio);
  const trecho = fonte.slice(inicio, fim);
  assert.match(trecho, /setTimeout\(\(\) => \{ if \(!tocou\) falhar\(\); \}, PRAZO_BOLHA_VEU_DA_RAINHA_MS\)/);
  assert.match(trecho, /addEventListener\('playing'/);
});

function suprema(brilhante, extra = {}) {
  const a = Object.assign(make('a','Nebulimperatriz','a',6), { brilhante, atk: 500 }, extra);
  const i = Object.assign(make('i','Brasinha','i',1), { atk: 50 });
  const b = criarBatalha([a, make('p','Gotalume','a',1)], [i], { campanhaMini: true });
  const n = b.aliados[0];
  for (let k=0;k<2;k++){turno(b,'a');executar(b,{tipo:'atacar'},rng);}
  turno(b,'a');
  executar(b,{tipo:'habilidade',idx:3},rng);
  return { b, n, i: b.inimigos[0] };
}

for (const brilhante of [false, true]) {
  const nome = brilhante ? 'Shiny' : 'Normal';
  test(`Véu Estelar (${nome}): escudo de 10% HP + 60% ATQ efetivo, só nela, sem mexer na H2 nem na cura`, () => {
    const { b, n } = suprema(brilhante, { efeitos: { ataque_alto: { turnos: 9, valor: .3 } } });
    const atkEfetivo = n.atk * 1.3;
    assert.equal(n.efeitos.escudo.valor, Math.round(n.hpMax*0.10 + atkEfetivo*0.60));
    assert.equal(n.efeitos.escudo.turnos, 3);
    assert.equal(n.efeitos.escudo.habilidade, ID_VEU_ESTELAR);
    assert.equal(b.aliados[1].efeitos?.escudo, undefined, 'parceiro não ganha escudo');
    assert.equal(b.evento.visualAtor, brilhante ? null : 0);
    const h2 = n.kit[1];
    assert.equal(h2.id, ID_VEU_DA_RAINHA); assert.equal(h2.escudo, 0.10); assert.equal(h2.escudoAtk, undefined); assert.equal(h2.venenoAoAbsorver, undefined);
    assert.equal(n.kit[3].mult, 0.10, 'cura do grupo da Suprema preservada');
  });

  test(`Véu Estelar (${nome}): golpe direto absorvido envenena o atacante com 50%`, () => {
    for (const [sorteio, envenena] of [[.4, true], [.9, false]]) {
      const { b, n, i } = suprema(brilhante);
      const antes = n.efeitos.escudo.valor;
      turno(b,'i');
      executar(b,{tipo:'atacar',alvo:'a'},() => sorteio);
      assert.ok(n.efeitos.escudo.valor < antes, 'o escudo absorveu');
      assert.equal(Boolean(i.efeitos?.veneno), envenena, `sorteio ${sorteio}`);
      if (envenena) {
        assert.equal(i.efeitos.veneno.turnos, 3, 'veneno por 3 turnos do atacante');
        assert.deepEqual(b.evento.venenoEscudo, [{ de: 'a', em: 'i', efeito: 'veneno' }]);
      }
    }
  });
}

test('Véu Estelar: sem escudo, com escudo de outro Onírico ou com o escudo da H2 não envenena', () => {
  const { b, n, i } = suprema(false);
  delete n.efeitos.escudo;
  turno(b,'i'); executar(b,{tipo:'atacar',alvo:'a'},() => .1);
  assert.equal(i.efeitos?.veneno, undefined, 'sem escudo, sem veneno');
  const r2 = suprema(false);
  r2.n.efeitos.escudo = { ...r2.n.efeitos.escudo, fonte: 'p' };
  turno(r2.b,'i'); executar(r2.b,{tipo:'atacar',alvo:'a'},() => .1);
  assert.equal(r2.i.efeitos?.veneno, undefined, 'escudo vindo de outro Onírico não envenena');
  const h2 = criarBatalha([make('x','Nebulimperatriz','a',6)],[make('y','Brasinha','i',1)],{campanhaMini:true});
  turno(h2,'x'); executar(h2,{tipo:'habilidade',idx:1},rng);
  turno(h2,'y'); executar(h2,{tipo:'atacar',alvo:'x'},() => .1);
  assert.equal(h2.inimigos[0].efeitos?.veneno, undefined, 'escudo da H2 não envenena');
});

test('Enxame preserva verde e lilás no original e as quatro cores pastel da Shiny', () => {
  assert.deepEqual(coresNebulimperatriz('enxame_venenoso', 0), ['#65c877', '#ceafff', '#d3ffdf']);
  assert.deepEqual(coresNebulimperatriz('enxame_venenoso', null), ['#ffbcca', '#a1efdb', '#d7bfff', '#ffe5ad']);
});

test('Normal e Shiny: H1/H3 mantêm o idle; H2 e Suprema tocam o vídeo dela', async () => {
  const { arteHabilidadeNebulimperatriz } = await import('./regiao1-nebulimperatriz-arena.js');
  for (const visual of [0, null]) {
    const cfg = id => arteHabilidadeNebulimperatriz('Nebulimperatriz', id, visual);
    for (const id of ['polen_errante', 'enxame_venenoso']) {
      const c = cfg(id);
      assert.equal(c.efeitoNoCampo, true);
      assert.equal(c.noLugar, undefined);
      assert.ok(c.impactoMs < c.duracaoMs);
    }
    const h2 = cfg(ID_VEU_DA_RAINHA);
    assert.equal(h2.efeitoNoCampo, undefined, 'H2 toca o vídeo dela, sem efeito Canvas por cima');
    assert.equal(h2.cinema, true);
    assert.equal(h2.transparente, true);
    assert.ok(h2.clip.endsWith(visual === null ? 'shiny/h2-arena.webm' : 'original/h2-arena.webm'));
    assert.ok(h2.impactoMs < h2.duracaoMs);
    const suprema = cfg(ID_VEU_ESTELAR) || ARTE_VEU_ESTELAR;
    assert.equal(suprema.efeitoNoCampo, undefined, 'Suprema toca o vídeo, sem efeito Canvas por cima');
    assert.equal(suprema.cinema, true);
    assert.equal(suprema.transparente, true);
    assert.equal(suprema.ult, true);
    assert.ok(suprema.clip.endsWith(visual === null ? 'shiny/suprema-arena.webm' : 'veu-estelar-arena.webm'));
    assert.ok(suprema.impactoMs <= suprema.duracaoMs);
    assert.equal(cfg('polen_errante').efeitoVideo, true, 'H1 normal e shiny usam o vídeo do efeito');
    assert.equal(cfg('enxame_venenoso').efeitoVideo, true, 'H3 normal e shiny usam o vídeo do efeito');
    assert.equal(cfg('enxame_venenoso').escalaEfeito, 1.12, 'furacão ampliado na arena');
    assert.deepEqual(cfg('polen_errante').impactosMs, visual === null ? [3500, 4000, 4500, 5000, 5500, 6200] : [3200, 3900, 4600, 5300, 6000, 6700]);
    assert.deepEqual(cfg('enxame_venenoso').impactosMs, visual === null ? [3500, 4500, 5500, 6000, 6300, 6600, 6900, 7200] : [3800, 4800, 5800, 6300, 6550, 6800, 7050, 7300]);
  }
});

test('Pólen Errante multi-hit redireciona os hits restantes após KO e explode em área', () => {
  const b = criarBatalha([make('a','Nebulimperatriz','a',6)],
    [make('i','Brasinha','i',1), make('j','Gotalume','i',1)], { campanhaMini: true });
  turno(b, 'a');
  b.inimigos[0].hp = 1;
  executar(b, { tipo: 'habilidade', idx: 0, alvo: 'i' }, rng);
  assert.deepEqual(b.evento.alvos.map(r => r.id), ['i', 'j', 'j', 'j', 'j', 'j']);
  assert.equal(b.evento.alvos[0].morreu, true);
});

test('quadroDoIdle mapeia o quadro inteiro do clipe sobre o idle recortado (mesma base e escala)', async () => {
  globalThis.document ??= { createElement: () => ({ style: {} }), head: { append() {} } };
  const { quadroDoIdle } = await import('./regiao1-vfx.js');
  const W = 432, H = 244;
  // Idle 100×80 na tela, sem view-box (CSS.supports ausente no Node): conteúdo = quadro inteiro.
  const idle = { videoWidth: W, videoHeight: H, style: { transform: 'translateX(-50%)' },
    getBoundingClientRect: () => ({ left: 10, top: 20, right: 110, bottom: 100, width: 100, height: 80 }) };
  const q = quadroDoIdle(idle, { left: 0, top: 0 });
  assert.ok(Math.abs(q.w / q.h - W / H) < 1e-9);
  assert.ok(Math.abs(q.y + q.h - 100) < 1e-9, 'base do clipe na base do idle');
  assert.ok(Math.abs(q.x + q.w / 2 - 60) < 1e-9, 'centrado no idle');
  idle.style.transform = 'translateX(-50%) scaleX(-1)';
  const e = quadroDoIdle(idle, { left: 0, top: 0 });
  assert.equal(e.espelhado, true); assert.ok(Math.abs(e.x - q.x) < 1e-9);
  // Com o recorte do alfa (object-view-box), o quadro inteiro do clipe fica maior que a caixa do idle.
  const css0 = globalThis.CSS, gcs0 = globalThis.getComputedStyle;
  globalThis.CSS = { supports: () => true };
  globalThis.getComputedStyle = () => ({ getPropertyValue: () => 'inset(5% 18% 7% 15%)' });
  try {
    idle.style.transform = 'translateX(-50%)';
    const c = quadroDoIdle(idle, { left: 0, top: 0 });
    const s = Math.min(100 / (W * (1 - .18 - .15)), 80 / (H * (1 - .05 - .07)));
    assert.ok(Math.abs(c.w - W * s) < 1e-9 && c.w > 100);
    assert.ok(Math.abs(c.y + c.h * (1 - .07) - 100) < 1e-9, 'pé do recorte na base do idle');
  } finally { globalThis.CSS = css0; globalThis.getComputedStyle = gcs0; }
});

test('Pólen Errante multi-hit: 5 hits, restantes ao próximo vivo após o KO e explosão em área', () => {
  const a = make('a', 'Nebulimperatriz', 'a', 6);
  const i = make('i', 'Brasinha', 'i', 1), j = make('j', 'Gotalume', 'i', 1);
  const b = criarBatalha([a], [i, j], { campanhaMini: true });
  const n = b.aliados[0];
  Object.assign(n, { atk: 1000 });
  const alvo = b.inimigos[0], proximo = b.inimigos[1];
  Object.assign(alvo, { hp: 10, hpMax: 10, def: 0 });
  Object.assign(proximo, { hp: 100000, hpMax: 100000, def: 0 });
  turno(b, 'a');
  executar(b, { tipo: 'habilidade', idx: 0, alvo: 'i' }, rng);
  const alvos = b.evento.alvos;
  // 1 hit mata 'i'; 4 hits restantes em 'j'; explosão em área só alcança 'j' vivo.
  assert.equal(alvos.length, 6, '5 hits + explosão registrados');
  assert.equal(alvos[0].id, 'i');
  assert.equal(alvos[0].morreu, true);
  assert.deepEqual(alvos.slice(1).map((x) => x.id), ['j', 'j', 'j', 'j', 'j'], 'hits restantes e explosão no próximo vivo');
  assert.deepEqual(alvos.map((x) => x.acerto), [0, 1, 2, 3, 4, 5], 'índice de acerto p/ tempos do VFX');
  assert.ok(proximo.hp < 100000, 'próximo vivo perdeu HP de verdade');
});

test('Enxame Venenoso multi-hit em área: 3 hits do furacão + 5 da dispersão em todos, dano total inalterado', () => {
  const a = make('a', 'Nebulimperatriz', 'a', 6);
  const i = make('i', 'Brasinha', 'i', 1), j = make('j', 'Gotalume', 'i', 1);
  const b = criarBatalha([a], [i, j], { campanhaMini: true });
  const n = b.aliados[0];
  Object.assign(n, { hp: 10000, hpMax: 10000 });
  for (const alvo of b.inimigos) Object.assign(alvo, { hp: 1000000, hpMax: 1000000, def: 0 });
  turno(b, 'a');
  executar(b, { tipo: 'habilidade', idx: 2 }, rng);
  const alvos = b.evento.alvos;
  assert.equal(alvos.length, 16, '8 frações x 2 inimigos');
  assert.deepEqual([...new Set(alvos.map((x) => x.acerto))], [0, 1, 2, 3, 4, 5, 6, 7]);
  for (const id of ['i', 'j']) {
    const total = alvos.filter((x) => x.id === id).reduce((soma, x) => soma + x.valor, 0);
    // 100% da vida máxima dela por alvo (sem crítico com rng fixo), como antes do multi-hit.
    assert.ok(Math.abs(total - 10000) <= 8, `dano total em ${id} ~10000, veio ${total}`);
  }
});

test('caixaEfeitoVideo: escala do idle, origem nela e impacto exatamente no alvo', async () => {
  globalThis.document ??= { createElement: () => ({ style: {} }), head: { append() {} } };
  const { caixaEfeitoVideo } = await import('./regiao1-vfx.js');
  // Arena 914×411: ela à esquerda, inimigo à direita, idle de 110px.
  const origem = { x: 240, y: 200 }, alvo = { x: 700, y: 190 };
  const c = caixaEfeitoVideo({ origem, alvo, idleH: 110, campoW: 914, campoH: 411 });
  assert.ok(Math.abs(c.inicio.left + 0.30 * c.inicio.width - origem.x) < 1e-9, 'origem sobre ela');
  assert.ok(Math.abs(c.inicio.top + 0.50 * c.inicio.height - origem.y) < 1e-9);
  assert.ok(Math.abs(c.fim.left + 0.82 * c.fim.width - alvo.x) < 1e-9, 'impacto exatamente no inimigo');
  assert.ok(Math.abs(c.fim.top + 0.50 * c.fim.height - alvo.y) < 1e-9);
  assert.ok(c.fim.width < 914 * 0.8 && c.fim.height < 411 * 0.92, 'sem zoom fullscreen da arena');
  assert.ok(Math.abs(c.fim.width / c.fim.height - 16 / 9) < 1e-9, 'proporção do clipe preservada');
  // Espelhado (ela no lado inimigo): âncoras invertidas.
  const e = caixaEfeitoVideo({ origem: alvo, alvo: origem, idleH: 110, campoW: 914, campoH: 411, espelhado: true });
  assert.ok(Math.abs(e.inicio.left + 0.70 * e.inicio.width - alvo.x) < 1e-9);
  assert.ok(Math.abs(e.fim.left + 0.18 * e.fim.width - origem.x) < 1e-9);
});

test('H1 corteFeixe e H3 percorreInimigos (normal e shiny)', async () => {
  const { arteHabilidadeNebulimperatriz, ID_VEU_ESTELAR } = await import('./regiao1-nebulimperatriz-arena.js');
  for (const visual of [0, null]) {
    assert.equal(arteHabilidadeNebulimperatriz('Nebulimperatriz', 'polen_errante', visual).corteFeixe, true);
    assert.equal(arteHabilidadeNebulimperatriz('Nebulimperatriz', 'enxame_venenoso', visual).percorreInimigos, true);
  }
});

test('H1 interpola o fim da máscara nos dois sentidos e preserva o brilho no centro do alvo', async () => {
  const { quadroFeixe } = await import('./regiao1-vfx.js');
  const caixa = { left: 400, top: 100, width: 400, height: 225 };
  for (const espelho of [false, true]) {
    const inicio = quadroFeixe(caixa, { x: espelho ? 300 : 900 }, espelho);
    assert.equal(inicio.maskSize, '100% 100%, 100% 100%');
    const impacto = quadroFeixe(caixa, { x: espelho ? 500 : 700 }, espelho);
    assert.equal(impacto.maskSize, '85% 100%, 100% 100%');
    assert.ok(!('clipPath' in inicio) && !('clipPath' in impacto));
  }
});

test('paradas do furacão, retarget do feixe e caixa fixa do idle', async () => {
  const { paradasFuracao, paradasFeixe, caixaNoIdle, chegadaEfeitoVideo } = await import('./regiao1-vfx.js');
  const inimigos = [{ x: 800, y: 150 }, { x: 620, y: 210 }, { x: 710, y: 120 }, { x: 660, y: 260 }];
  const paradas = paradasFuracao(inimigos, [3800, 4800, 5800], 7600);
  assert.deepEqual(paradas.map(p => p.alvo.x), [620, 660, 710, 800]);
  assert.ok(paradas.every((p, i, arr) => i === 0 || p.offset >= arr[i - 1].offset));
  // Multi-hit em área: evento.alvos repete cada inimigo por acerto (8x) e a
  // lista de corpos chega duplicada — o furacão para uma vez em cada inimigo,
  // em sequência, com offsets estritamente crescentes.
  const duplicados = Array.from({ length: 8 }, () => inimigos).flat();
  const passagem = paradasFuracao(duplicados, [3800, 4800, 5800, 6300, 6550, 6800, 7050, 7300], 7600);
  assert.deepEqual(passagem.map(p => p.alvo.x), [620, 660, 710, 800]);
  assert.ok(passagem.every((p, i, arr) => i === 0 || p.offset > arr[i - 1].offset));
  // H1: se o alvo cair no meio dos acertos, o feixe retargeta pro próximo
  // vivo (motor: acertos sequenciais) — parada por alvo na ordem dos hits,
  // segurando até o último hit nele; a explosão final em área (mesmo acerto
  // em vários) não vira parada.
  const hits = [
    { x: 640, y: 150, acerto: 0 }, { x: 640, y: 150, acerto: 1 },
    { x: 786, y: 180, acerto: 2 }, { x: 786, y: 180, acerto: 3 }, { x: 786, y: 180, acerto: 4 },
    { x: 786, y: 180, acerto: 5 }, { x: 713, y: 120, acerto: 5 }, { x: 567, y: 210, acerto: 5 },
  ];
  const feixe = paradasFeixe(hits, [3200, 3900, 4600, 5300, 6000, 6700], 8000);
  assert.deepEqual(feixe.map(p => [p.alvo.x, p.offset, p.ate]), [[640, 0.4, 0.4875], [786, 0.575, 0.75]]);

  // H3 com um alvo só no evento (o único inimigo cai na 1ª fração): a
  // chegada da caixa é linear, senão o ease-in-out do efeito inteiro deixa
  // a âncora de impacto aquém do alvo no hit (shiny: 3500/8000).
  const chegada = chegadaEfeitoVideo(
    { inicio: { left: 100, top: 50, width: 400, height: 225 },
      fim: { left: 300, top: 60, width: 440, height: 248 } }, 3500 / 8000);
  assert.equal(chegada.easing, 'linear');
  assert.deepEqual(chegada.quadros.map(q => q.offset), [undefined, 3500 / 8000, undefined]);
  assert.equal(chegada.quadros[1].left, '300px');

  assert.deepEqual(caixaNoIdle({ x: 10, y: 20, w: 118, h: 67, espelhado: true }),
    { left: 10, top: 20, width: 118, height: 67, espelhado: true });
  assert.equal(caixaNoIdle(null), null);
});

test('idle/idle-escudo que falha ao carregar tenta de novo na mesma ação, com teto', () => {
  class El {
    constructor() {
      this.dataset = {}; this.attrs = {}; this.listeners = {}; this.loads = 0;
      this.style = { setProperty() {}, removeProperty() {} };
      this.classList = { add() {}, remove() {} };
    }
    addEventListener(t, f) { (this.listeners[t] ??= []).push(f); }
    emit(t) { (this.listeners[t] || []).forEach((f) => f()); }
    setAttribute(k, v) { this.attrs[k] = v; }
    getAttribute(k) { return this.attrs[k] ?? null; }
    removeAttribute(k) { delete this.attrs[k]; }
    toggleAttribute() {}
    load() { this.loads++; }
    pause() {}
    play() { return Promise.resolve(); }
    append(c) { this.child = c; }
    querySelectorAll() { return []; }
    remove() {}
  }
  const anterior = globalThis.document;
  globalThis.document = { createElement: () => new El() };
  try {
    const fig = new El();
    const anim = criarLoopAnimacao({ fig, base: new El(), especie: 'Nebulimperatriz', lado: 'a', forma: 5, visual: 0 });
    anim.definirAcao('idle-escudo', undefined, { fallbackEstatico: true });
    const vid = fig.child;
    assert.match(vid.getAttribute('src'), /idle-escudo-arena\.webm$/);
    assert.equal(vid.loads, 1);
    // Falha de rede: a próxima chamada da mesma ação (pintar) recarrega.
    vid.emit('error');
    assert.equal(anim.ativo(), false);
    anim.definirAcao('idle-escudo', undefined, { fallbackEstatico: true });
    assert.equal(vid.loads, 2, 'retry da mesma ação recarrega o clipe');
    // Teto de 3 falhas por arquivo: depois disso fica a arte parada.
    vid.emit('error');
    anim.definirAcao('idle-escudo', undefined, { fallbackEstatico: true });
    assert.equal(vid.loads, 3);
    vid.emit('error');
    assert.equal(anim.definirAcao('idle-escudo', undefined, { fallbackEstatico: true }), false);
    assert.equal(vid.loads, 3, 'sem insistir no arquivo quebrado');
    // Outro arquivo (idle sem escudo) continua tentando normalmente.
    anim.definirAcao('idle');
    assert.match(vid.getAttribute('src'), /idle-arena\.webm$/);
    assert.equal(vid.loads, 4);
  } finally {
    if (anterior === undefined) delete globalThis.document;
    else globalThis.document = anterior;
  }
});

test('idle travado carregando (sem error nem canplay) expira no prazo e tenta de novo', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  class El {
    constructor() {
      this.dataset = {}; this.attrs = {}; this.listeners = {}; this.loads = 0;
      this.style = { setProperty() {}, removeProperty() {} };
      this.classList = { add() {}, remove() {} };
    }
    addEventListener(tipo, f) { (this.listeners[tipo] ??= []).push(f); }
    emit(tipo) { (this.listeners[tipo] || []).forEach((f) => f()); }
    setAttribute(k, v) { this.attrs[k] = v; }
    getAttribute(k) { return this.attrs[k] ?? null; }
    removeAttribute(k) { delete this.attrs[k]; }
    toggleAttribute() {}
    load() { this.loads++; }
    pause() {}
    play() { return Promise.resolve(); }
    append(c) { this.child = c; }
    querySelectorAll() { return []; }
    remove() {}
  }
  const anterior = globalThis.document;
  globalThis.document = { createElement: () => new El() };
  try {
    const fig = new El();
    const anim = criarLoopAnimacao({ fig, base: new El(), especie: 'Nebulimperatriz', lado: 'a', forma: 5, visual: 0 });
    anim.definirAcao('idle', undefined, { fallbackEstatico: true });
    const vid = fig.child;
    assert.equal(vid.loads, 1);
    // Antes do prazo, o retry do pintar() não recarrega (src igual).
    t.mock.timers.tick(PRAZO_LOOP_ANIMACAO_MS - 1);
    anim.definirAcao('idle', undefined, { fallbackEstatico: true });
    assert.equal(vid.loads, 1);
    // Travado: sem error e sem canplay, o prazo limpa o src e o próximo
    // pintar() recarrega, em vez de arte parada pelo resto da batalha.
    t.mock.timers.tick(1);
    assert.equal(vid.getAttribute('src'), null);
    assert.equal(anim.ativo(), false);
    anim.definirAcao('idle', undefined, { fallbackEstatico: true });
    assert.equal(vid.loads, 2, 'retry após o prazo recarrega o idle');
    // canplay antes do prazo cancela a expiração (sem alfa confirmado aqui,
    // o vídeo fica oculto, mas não conta como falha de carregamento).
    vid.readyState = 4;
    vid.emit('canplay');
    t.mock.timers.tick(PRAZO_LOOP_ANIMACAO_MS * 2);
    assert.match(vid.getAttribute('src'), /idle-arena\.webm$/);
    assert.equal(vid.loads, 2);
  } finally {
    if (anterior === undefined) delete globalThis.document;
    else globalThis.document = anterior;
  }
});

test('H1/H3: sem alfa confirmado o vídeo do efeito não entra (Canvas assume, sem retângulo preto)', () => {
  const base = { efeitoVideo: true, reduzido: false, tocando: true, fundoTransparente: true };
  assert.equal(podeMostrarEfeitoVideoNebulimperatriz(base), true);
  // Decodificador sem alfa (false) ou quadro ainda não conferível (null).
  assert.equal(podeMostrarEfeitoVideoNebulimperatriz({ ...base, fundoTransparente: false }), false);
  assert.equal(podeMostrarEfeitoVideoNebulimperatriz({ ...base, fundoTransparente: null }), false);
  assert.equal(podeMostrarEfeitoVideoNebulimperatriz({ ...base, reduzido: true }), false);
  assert.equal(podeMostrarEfeitoVideoNebulimperatriz({ ...base, tocando: false }), false);
  assert.equal(podeMostrarEfeitoVideoNebulimperatriz({ ...base, efeitoVideo: false }), false);
});

test('idle da Nebulimperatriz shiny também tenta de novo quando o loop cai', () => {
  // Normal: troca idle/idle-escudo ou loop caído sincroniza no pintar().
  assert.equal(deveSincronizarIdleNebulimperatriz({ especie: 'Nebulimperatriz', original: true,
    escudoAtivo: true, escudoAnterior: false, loopAtivo: true }), true);
  assert.equal(deveSincronizarIdleNebulimperatriz({ especie: 'Nebulimperatriz', original: true,
    escudoAtivo: false, escudoAnterior: false, loopAtivo: true }), false);
  // Shiny não tem idle-escudo próprio, mas o idle dela também não pode
  // ficar na arte parada o resto da batalha após uma falha transitória:
  // loop caído sincroniza (retry), loop tocando não mexe.
  assert.equal(deveSincronizarIdleNebulimperatriz({ especie: 'Nebulimperatriz', original: false,
    escudoAtivo: false, escudoAnterior: false, loopAtivo: false }), true);
  assert.equal(deveSincronizarIdleNebulimperatriz({ especie: 'Nebulimperatriz', original: false,
    escudoAtivo: false, escudoAnterior: false, loopAtivo: true }), false);
  assert.equal(deveSincronizarIdleNebulimperatriz({ especie: 'Brasinha', original: false,
    escudoAtivo: false, escudoAnterior: false, loopAtivo: false }), false);
});

test('H2/Suprema com clipe bloqueado: estimativa é a da coreografia reserva, sem esperar o cinema', () => {
  // Clipe que falhou fica bloqueado por 60 s (clipesFalhos) e a apresentação
  // cai no genApoio (~1,2 s + 90 ms/alvo). A estimativa que agenda o próximo
  // turno do automático não pode continuar cobrando os 7–10 s do cinema:
  // a batalha ficava parada olhando para nada a cada conjuração no bloqueio.
  const alvos = [{ id: 'a' }, { id: 'b' }, { id: 'c' }, { id: 'd' }];
  for (const [hab, visualAtor] of [
    [{ id: ID_VEU_DA_RAINHA, tipo: 'cura' }, 0],
    [{ id: ID_VEU_DA_RAINHA, tipo: 'cura' }, null],
    [{ id: ID_VEU_ESTELAR, tipo: 'cura', arteSuprema: ARTE_VEU_ESTELAR }, 0],
    [{ id: ID_VEU_ESTELAR, tipo: 'cura' }, null],
  ]) {
    const ev = { especieAtor: 'Nebulimperatriz', visualAtor, hab, alvos, tipo: 'cura' };
    const clip = (arteHabilidadeNebulimperatriz('Nebulimperatriz', hab.id, visualAtor) || hab.arteSuprema).clip;
    assert.ok(duracaoEstimada(ev, false, 1) > 7000, `${hab.id} visual ${visualAtor}: cinema`);
    const bloqueados = new Set([clip]);
    assert.equal(duracaoEstimada(ev, false, 1, bloqueados), 1250 + alvos.length * 90,
      `${hab.id} visual ${visualAtor}: reserva`);
    assert.equal(duracaoEstimada(ev, false, 2, bloqueados), (1250 + alvos.length * 90) / 2);
  }
});

test('H2/Suprema com movimento reduzido: estimativa é a da reserva, sem idle para o cinema', () => {
  // Com prefers-reduced-motion o pintar() destrói o idle dela e
  // tocarSupremaCinematica devolve false sem idle (o vídeo da H2/Suprema
  // toca no quadro do idle): a apresentação cai no genApoio (~1,2 s +
  // 90 ms/alvo). A estimativa não pode cobrar os 7–10 s do cinema que
  // nunca toca, senão o automático fica parado a cada conjuração.
  const alvos = [{ id: 'a' }, { id: 'b' }, { id: 'c' }, { id: 'd' }];
  for (const [hab, visualAtor] of [
    [{ id: ID_VEU_DA_RAINHA, tipo: 'cura' }, 0],
    [{ id: ID_VEU_DA_RAINHA, tipo: 'cura' }, null],
    [{ id: ID_VEU_ESTELAR, tipo: 'cura', arteSuprema: ARTE_VEU_ESTELAR }, 0],
    [{ id: ID_VEU_ESTELAR, tipo: 'cura' }, null],
  ]) {
    const ev = { especieAtor: 'Nebulimperatriz', visualAtor, hab, alvos, tipo: 'cura' };
    assert.ok(duracaoEstimada(ev, false, 1, new Set(), false) > 7000,
      `${hab.id} visual ${visualAtor}: cinema sem redução`);
    assert.equal(duracaoEstimada(ev, false, 1, new Set(), true), 1250 + alvos.length * 90,
      `${hab.id} visual ${visualAtor}: reserva com redução`);
    assert.equal(duracaoEstimada(ev, false, 2, new Set(), true), (1250 + alvos.length * 90) / 2);
  }
  // H1/H3 com redução rodam a coreografia inteira (Canvas nos tempos do
  // cfg): a estimativa delas não encurta.
  for (const [habId, visualAtor] of [['polen_errante', 0], ['enxame_venenoso', null]]) {
    const cfg = arteHabilidadeNebulimperatriz('Nebulimperatriz', habId, visualAtor);
    const ev = { especieAtor: 'Nebulimperatriz', visualAtor,
      hab: { id: habId, tipo: 'dano' }, alvos, tipo: 'habilidade' };
    assert.equal(duracaoEstimada(ev, false, 1, new Set(), true), cfg.duracaoMs + 240,
      `${habId} visual ${visualAtor}: inteira com redução`);
  }
});

test('H1/H3 com clipe bloqueado: estimativa segue a coreografia inteira, sem atropelar os hits', () => {
  // Diferente da H2/Suprema, H1/H3 (efeitoNoCampo) não caem numa reserva
  // curta quando o clipe está bloqueado: tocarNebulimperatriz roda os
  // impactos nos tempos do cfg e só termina em duracaoMs + 240, com Canvas
  // no lugar do vídeo. A estimativa do automático não pode encurtar para
  // ~1,3 s, senão o próximo turno começa no meio dos hits.
  const alvos = [{ id: 'a' }, { id: 'b' }, { id: 'c' }, { id: 'd' }];
  for (const [habId, visualAtor] of [
    ['polen_errante', 0], ['polen_errante', null],
    ['enxame_venenoso', 0], ['enxame_venenoso', null],
  ]) {
    const cfg = arteHabilidadeNebulimperatriz('Nebulimperatriz', habId, visualAtor);
    const ev = { especieAtor: 'Nebulimperatriz', visualAtor,
      hab: { id: habId, tipo: 'dano', area: habId === 'enxame_venenoso' },
      alvos, tipo: 'habilidade', area: habId === 'enxame_venenoso' };
    const esperado = cfg.duracaoMs + 240;
    assert.equal(duracaoEstimada(ev, false, 1), esperado, `${habId} visual ${visualAtor}: livre`);
    assert.equal(duracaoEstimada(ev, false, 1, new Set([cfg.clip])), esperado,
      `${habId} visual ${visualAtor}: bloqueado`);
    assert.equal(duracaoEstimada(ev, false, 2, new Set([cfg.clip])), esperado / 2);
  }
});

test('cinema da Nebulimperatriz: estimativa cobre fase e derrota do chefe depois do golpe', () => {
  // tocarEvento roda, depois da habilidade, furiaChefe por fase (620 ms) e
  // derrotaChefe por chefe morto (DURACAO_DERROTA_CHEFE). O ramo base da
  // estimativa já soma os dois, mas os retornos antecipados de cinema não:
  // o automático começava o próximo turno por cima da derrota do chefe.
  for (const [hab, visualAtor] of [
    [{ id: 'polen_errante', tipo: 'dano' }, 0],
    [{ id: 'polen_errante', tipo: 'dano' }, null],
    [{ id: ID_VEU_DA_RAINHA, tipo: 'cura' }, 0],
    [{ id: ID_VEU_DA_RAINHA, tipo: 'cura' }, null],
    [{ id: 'enxame_venenoso', tipo: 'dano', area: true }, 0],
    [{ id: 'enxame_venenoso', tipo: 'dano', area: true }, null],
    [{ id: ID_VEU_ESTELAR, tipo: 'cura', arteSuprema: ARTE_VEU_ESTELAR }, 0],
    [{ id: ID_VEU_ESTELAR, tipo: 'cura' }, null],
  ]) {
    const ev = { especieAtor: 'Nebulimperatriz', visualAtor, hab, tipo: 'habilidade',
      alvos: [{ id: 'chefe', morreu: true, chefe: true }], fases: [{ id: 'chefe' }] };
    const semDepois = { ...ev, alvos: [{ id: 'chefe' }], fases: [] };
    assert.equal(duracaoEstimada(ev, false, 1) - duracaoEstimada(semDepois, false, 1), 620 + 1700,
      `${hab.id} visual ${visualAtor}`);
    assert.equal(duracaoEstimada(ev, false, 2) - duracaoEstimada(semDepois, false, 2), (620 + 1700) / 2,
      `${hab.id} visual ${visualAtor} velocidade 2`);
  }
});

test('H2/Suprema sem idle pronto/visível: estimativa é a da reserva, sem esperar o cinema', () => {
  // O cinema da H2/Suprema toca no quadro do idle: idle oculto (falhou e
  // está no teto de tentativas) ou ainda carregando faz
  // tocarSupremaCinematica devolver false e a apresentação cair no
  // genApoio (~1,2 s + 90 ms/alvo), como no movimento reduzido. A tela
  // passa semIdleAtor e a estimativa não pode cobrar os 7–10 s do cinema
  // a cada conjuração enquanto o idle não volta.
  const alvos = [{ id: 'a' }, { id: 'b' }, { id: 'c' }, { id: 'd' }];
  for (const [hab, visualAtor] of [
    [{ id: ID_VEU_DA_RAINHA, tipo: 'cura' }, 0],
    [{ id: ID_VEU_DA_RAINHA, tipo: 'cura' }, null],
    [{ id: ID_VEU_ESTELAR, tipo: 'cura', arteSuprema: ARTE_VEU_ESTELAR }, 0],
    [{ id: ID_VEU_ESTELAR, tipo: 'cura' }, null],
  ]) {
    const ev = { especieAtor: 'Nebulimperatriz', visualAtor, hab, alvos, tipo: 'cura' };
    assert.ok(duracaoEstimada(ev, false, 1, new Set(), false, false) > 7000,
      `${hab.id} visual ${visualAtor}: cinema com idle`);
    assert.equal(duracaoEstimada(ev, false, 1, new Set(), false, true), 1250 + alvos.length * 90,
      `${hab.id} visual ${visualAtor}: reserva sem idle`);
    assert.equal(duracaoEstimada(ev, false, 2, new Set(), false, true), (1250 + alvos.length * 90) / 2);
  }
  // H1/H3 não dependem do idle (efeito no campo): semIdleAtor não encurta.
  for (const [habId, visualAtor] of [['polen_errante', 0], ['enxame_venenoso', null]]) {
    const cfg = arteHabilidadeNebulimperatriz('Nebulimperatriz', habId, visualAtor);
    const ev = { especieAtor: 'Nebulimperatriz', visualAtor,
      hab: { id: habId, tipo: 'dano' }, alvos, tipo: 'habilidade' };
    assert.equal(duracaoEstimada(ev, false, 1, new Set(), false, true), cfg.duracaoMs + 240,
      `${habId} visual ${visualAtor}: inteira sem idle`);
  }
});
