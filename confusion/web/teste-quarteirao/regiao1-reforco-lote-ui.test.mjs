import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { VIDEO_UPGRADE_FORJA, interpolarContagem } from './regiao1-reforco-lote-ui.js';

const aqui = dirname(fileURLToPath(import.meta.url));

test('contagem do popup da Forja interpola do valor antigo ao novo, com travas nos extremos', () => {
  assert.equal(interpolarContagem(100, 200, 0), 100);
  assert.equal(interpolarContagem(100, 200, 0.5), 150);
  assert.equal(interpolarContagem(100, 200, 1), 200);
  assert.equal(interpolarContagem(100, 200, 2), 200);
  assert.equal(interpolarContagem(100, 200, -1), 100);
  assert.equal(interpolarContagem(0.05, 0.075, 0.5), 0.0625);
});

test('popup da Forja: vídeo de upgrade referenciado no caminho do repo, com fallback sem o binário', () => {
  assert.match(VIDEO_UPGRADE_FORJA, /assets\/confusion\/interface\/forja\/upgrade-animacao\.mp4$/);
  const src = readFileSync(resolve(aqui, 'regiao1-reforco-lote-ui.js'), 'utf8');
  // Vídeo à esquerda (autoplay mudo em loop) + números à direita.
  assert.match(src, /class="rf-upgrade-video"/);
  assert.match(src, /<video src="\$\{VIDEO_UPGRADE_FORJA\}" autoplay muted loop playsinline/);
  assert.match(src, /rf-upgrade-numeros/);
  // Fallback: se o vídeo falhar (binário ainda por upload), some o vídeo e ficam só os números.
  assert.match(src, /video\.addEventListener\('error', \(\) => \{/);
  assert.match(src, /videoBox\.remove\(\)/);
  // A contagem usa interpolarContagem a cada frame, com reduzido respeitado.
  assert.match(src, /animarValor\(li, indice, a\.attr, de, a\.valor\)/);
  assert.match(src, /prefers-reduced-motion/);
  // O binário final vem por upload via navegador, fora do git — o teste NÃO exige
  // o arquivo (e não deve falhar quando ele chegar): só o caminho e o fallback.
  assert.match(src, /o BINÁRIO entra por upload via navegador, fora do git/);
});

test('contagem usa o valor anterior do mesmo slot mesmo com atributo repetido', async (t) => {
  const {exibirReforcoReliquia}=await import('./regiao1-reforco-lote-ui.js');
  const orig = Object.fromEntries(['document','matchMedia','requestAnimationFrame','setTimeout','performance'].map(k=>[k,Object.getOwnPropertyDescriptor(globalThis,k)]));
  t.after(()=>{for(const [k,d] of Object.entries(orig)) { if(d) Object.defineProperty(globalThis,k,d); else delete globalThis[k]; }});
  const frames=[], timers=[];
  let now=0;
  const box={remove(){},querySelector(){return video}}, video={addEventListener(){}}, status={}, bar={}, btn={focus(){}};
  const lista={children:[],replaceChildren(...nodes){
    this.children.forEach(x=>x.isConnected=false); nodes.forEach(x=>x.isConnected=true); this.children=nodes;
  }};
  const dlg={dataset:{},style:{},open:false,setAttribute(){},addEventListener(){},showModal(){this.open=true},
    querySelector(k){return {'video':video,'.rf-upgrade-video':box,'[role=status]':status,progress:bar,ul:lista,button:btn}[k];}};
  globalThis.document={body:{append(){}},createElement:k=>k==='dialog' ? dlg : {textContent:''}};
  globalThis.matchMedia=()=>({matches:false});
  globalThis.setTimeout=(fn,ms)=>timers.push(fn);
  globalThis.requestAnimationFrame=fn=>frames.push(fn);
  Object.defineProperty(globalThis,'performance',{configurable:true,value:{now:()=>now}});
  const frame=t=>{now=t;frames.splice(0).forEach(fn=>fn(t));};
  const item=(nivel,primeiro,segundo)=>({nivel,principal:{attr:'vida_flat',valor:80+nivel},
    secundarios:[{attr:'critico',valor:primeiro},{attr:'critico',valor:segundo}]});
  const antes=item(0,.08,.02), passo1=item(1,.0816,.0204), passo2=item(2,.0832,.0208);
  exibirReforcoReliquia({ok:true,antes,passos:[passo1,passo2],depois:passo2,ouro:1050},(_,n)=>n);
  frame(150);
  assert.deepEqual(lista.children.map(x=>x.textContent),[81,.0816,.0204]);
  now=170;timers.shift()();frame(170);
  assert.deepEqual(lista.children.map(x=>x.textContent),[81,.0816,.0204]);
  frame(320);
  assert.deepEqual(lista.children.map(x=>x.textContent),[82,.0832,.0208]);
});
