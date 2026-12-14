import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import test from 'node:test';
import assert from 'node:assert/strict';
const src = readFileSync(new URL('./regiao1-batalha-tela.js', import.meta.url), 'utf8');
function cenario() {
  const fitas = new Map();
  let proximo = 0;
  const marcar = runInNewContext(
    src.slice(src.indexOf('const pulsosConjurador'), src.indexOf('const injetar =')) + '\nmarcarConjurador',
    { setTimeout(fn, ms) { const id = ++proximo; fitas.set(id, { fn, ms }); return id; },
      clearTimeout(id) { fitas.delete(id); } }
  );
  const unidade = () => {
    const classes = new Set(), vars = new Map();
    return { isConnected: true, classes, vars, classList: { add: c => classes.add(c), remove: c => classes.delete(c) },
      style: { setProperty: (k, v) => vars.set(k, v), removeProperty: k => vars.delete(k) }, getBoundingClientRect() {} };
  };
  const a = unidade(), i = unidade(), no = id => ({ a, i })[id];
  return { marcar, fitas, a, i, no };
}
// Tipos reais do motor (executar): dano vira 'habilidade'; cura/apoio
// mantêm o tipo da carta. 'atacar' é só o golpe básico, sem hab — a
// fixture antiga usava 'atacar' com hab e escondia o anel morto no jogo.
const habilidade = (ator, idx=0, tipo='dano') => ({
  tipo: tipo === 'dano' ? 'habilidade' : tipo, ator, idx, hab:{ tipo },
  alvos:[{ id: ator==='a' ? 'i' : 'a' }] });
test('habilidade real assinala só o conjurador em ambos os lados; cura e apoio também', () => {
  const {marcar, a, i, no, fitas} = cenario();
  marcar(habilidade('a'), no);
  assert(a.classes.has('cw-caster-pulse')); assert(!i.classes.has('cw-caster-pulse'));
  assert.equal(fitas.get(1).ms,480); fitas.get(1).fn();
  assert.equal(a.classes.size,0); assert.equal(a.vars.size,0);
  for (const [idx,tipo] of [[1,'cura'],[2,'apoio'],[3,'dano']]) {
    marcar(habilidade('i',idx,tipo), no, true);
    assert(!a.classes.size); assert(i.classes.has('cw-caster-pulse'));
    const f = fitas.get(idx+1); assert.equal(f.ms,380); f.fn();
  }
});
test('ataque básico, ação sem habilidade, pré-evento e unidade removida não assinalam', () => {
  const {marcar, a, no, fitas} = cenario();
  for (const ev of [null,{antes:[{}]}, {tipo:'atacar',ator:'a',idx:-1,hab:null},
     {tipo:'atacar',ator:'a',idx:0,hab:null}, {tipo:'defender',ator:'a',idx:-1,hab:null},
     {tipo:'esperar',ator:'a',idx:-1,hab:null},
     {...habilidade('a'),tipo:'domador'}, habilidade('ausente')]) marcar(ev,no);
  a.isConnected=false; marcar(habilidade('a'),no);
  assert.equal(a.classes.size,0); assert.equal(fitas.size,0);
});
test('conjuração repetida invalida o timer anterior e limpa só quando termina a nova', () => {
  const {marcar,a,no,fitas}=cenario();
  marcar(habilidade('a'),no);
  const velho=fitas.get(1).fn;
  marcar(habilidade('a',1),no);
  assert.equal(fitas.size,1); velho(); assert(a.classes.has('cw-caster-pulse'));
  fitas.get(2).fn(); assert.equal(a.classes.size,0);
});
test('não cria a pose PNG; mantém caminhos dos vídeos locais e indicador sem movimento', () => {
  assert.doesNotMatch(src, /arteAtaque|criarPose|\._pose\b|img\.pose-ataque/);
  assert.match(src, /combinarIdleCap1\(\{ idle, legado \}\)/);
  assert.match(src, /await tocarEvento\(ctx, ev\)/);
  assert.match(src, /@media \(prefers-reduced-motion: reduce\) \{\s*\.arena \.un\.cw-caster-pulse .*animation: none/s);
});
