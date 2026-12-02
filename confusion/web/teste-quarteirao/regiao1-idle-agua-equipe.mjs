import { ARTE_DA_ESPECIE, ELEMENTO_DA_ESPECIE, linhaDaEspecie } from '../species.js';
import { arteDoIndividuo } from './regiao1-halloween-dados.js';
import { resolverAnimacaoOnirico } from './regiao1-poses.js';

const PASTA = '../../../';
const DOMADOR = PASTA+'assets/characters/idle-video-v1/gothic-boy-basic-4dir.webp';
// Área central de pedra conferida na montagem de Água (40 x 24). Não é a colisão do mapa inteiro.
export const CAIXA_PEDRA_PILOTO = Object.freeze({ minX:14, maxX:26, minZ:8, maxZ:16 });
const POSICOES_EQUIPE = Object.freeze([[-2.3,-1.05],[2.3,-1.05],[-2.3,1.1],[2.3,1.1]]);
const DIRECOES = Object.freeze({ ArrowLeft:[-.75,0,1], ArrowRight:[.75,0,2], ArrowUp:[0,-.75,3], ArrowDown:[0,.75,0] });
export const deslocarDomadorAguaQA = ({ x,z,quadro=0 }, tecla, limites=CAIXA_PEDRA_PILOTO) => {
  const mov = Object.hasOwn(DIRECOES,tecla) ? DIRECOES[tecla] : null;
  if (!mov) return { x,z,quadro };
  const b=limites;
  return { x:Math.max(b.minX,Math.min(b.maxX,x+mov[0])), z:Math.max(b.minZ,Math.min(b.maxZ,z+mov[1])), quadro:mov[2] };
};
export function membrosAguaQA(idle) {
  const porUid=new Map((idle?.equipe||[]).map(m=>[m.uid,m]));
  return [...new Set(idle?.formacao||[])].map(uid=>porUid.get(uid)).filter(Boolean).slice(0,4);
}
export function visualAguaQA(u, reduzir = false) {
  const especie=u?.especie;
  if (!especie) return {};
  const linha=linhaDaEspecie(especie);
  const fase=Number(u.formaFase)|| (linha ? (especie===linha.inicial?1:especie===linha.atual?2:3) : null);
  const caminho=u.arte||arteDoIndividuo(u)||ARTE_DA_ESPECIE[especie];
  const clip=!reduzir&&resolverAnimacaoOnirico(especie,'idle','direita',fase);
  return { nome:especie, elemento:u.elemento||ELEMENTO_DA_ESPECIE[especie], sprite:caminho ? PASTA+caminho : null, video:clip?.url||null };
}
export function prepararApresentacaoAguaQA(idle, inimigos) {
  const membros=membrosAguaQA(idle);
  const [minDx,maxDx,minDz,maxDz]=POSICOES_EQUIPE.slice(0,membros.length)
    .reduce(([a,b,c,d],[dx,dz])=>[Math.min(a,dx),Math.max(b,dx),Math.min(c,dz),Math.max(d,dz)],[0,0,0,0]);
  const b=CAIXA_PEDRA_PILOTO;
  // Reserve a pegada da Formação: encostar no limite não comprime os membros entre si.
  const limites={ minX:b.minX-minDx,maxX:b.maxX-maxDx,minZ:b.minZ-minDz,maxZ:b.maxZ-maxDz };
  const membrosPorUid=new Map([...membros,...inimigos].map(u=>[String(u.uid),u]));
  const reduzir=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  let pos={ x:20,z:12,quadro:0 };
  const nome=idle?.jogador?.nome||'Domador';
  const vista = (estado) => {
    const eq=estado.aliados.filter(u=>membrosPorUid.has(String(u.uid))).slice(0,4);
    return { ...estado, lider:{ x:pos.x,z:pos.z,nome },
      aliados:eq.map((u,i)=>({ ...u,x:pos.x+POSICOES_EQUIPE[i][0], z:pos.z+POSICOES_EQUIPE[i][1] })) };
  };
  return {
    obterApresentacao:(uid)=>visualAguaQA(membrosPorUid.get(String(uid)),reduzir),
    mostrar:(tela,estado)=>tela.atualizar(vista(estado),{ modoManual:true, apresentacaoLider:{ nome, sprite:DOMADOR, quadroFolha:pos.quadro } }),
    mover:(tecla)=>{
      const nova=deslocarDomadorAguaQA(pos,tecla,limites);
      if(nova.x===pos.x&&nova.z===pos.z&&nova.quadro===pos.quadro) return false;
      pos=nova;
      return true;
    },
  };
}

const ATRASO_CONTINUO_MS = 220;
const PASSO_CONTINUO_MS = 95;
export function ligarControleAguaQA(overlay,mover,{ signal }={}) {
  const doc=overlay.ownerDocument,win=doc.defaultView;
  const hud=doc.createElement('div');
  hud.className='cw-rt-manual-agua';
  hud.setAttribute('aria-label','Mover Domador no teste de Água');
  hud.innerHTML='<small>Sem recompensas · segure uma seta para andar</small><div class="cw-rt-manual-setas">'+
    [['ArrowLeft','←','Mover à esquerda'],['ArrowUp','↑','Mover para cima'],['ArrowDown','↓','Mover para baixo'],['ArrowRight','→','Mover à direita']].map(([key,txt,l])=>`<button type="button" data-direcao="${key}" aria-label="${l}">${txt}</button>`).join('')+'</div>';
  const botoes=new Map([...hud.querySelectorAll('button')].map(b=>[b.dataset.direcao,b]));
  let ativo=null, timer;
  const parar=()=>{
    win.clearTimeout(timer);
    if(ativo) delete botoes.get(ativo.tecla).dataset.pressionado;
    ativo=null;
  };
  const iniciar=(tecla,pointerId=null)=>{
    if(ativo?.tecla===tecla&&ativo.pointerId===pointerId) return;
    parar();
    const passo=()=>{ if(!overlay.isConnected||signal?.aborted){parar();return false;} mover(tecla);return true; };
    ativo={tecla,pointerId};
    botoes.get(tecla).dataset.pressionado='1';
    if(!passo()) return;
    const repetir=()=>{if(passo()) timer=win.setTimeout(repetir,PASSO_CONTINUO_MS);};
    timer=win.setTimeout(repetir,ATRASO_CONTINUO_MS);
  };
  for(const [tecla,botao] of botoes){
    botao.addEventListener('pointerdown',e=>{
      if(!e.isPrimary||e.button!==0) return;
      botao.setPointerCapture?.(e.pointerId);
      iniciar(tecla,e.pointerId);
    },{signal});
    const soltar=e=>{if(ativo?.pointerId===e.pointerId) parar();};
    for(const evento of ['pointerup','pointercancel','lostpointercapture'])
      botao.addEventListener(evento,soltar,{signal});
    // Pointer já executa no pointerdown. Teclado/tecnologia assistiva
    // continua acionando o botão por click sem dispositivo apontador.
    botao.addEventListener('click',e=>{if(e.detail===0) mover(tecla);},{signal});
  }
  overlay.addEventListener('keydown',e=>{
    if(e.altKey||e.ctrlKey||e.metaKey||!botoes.has(e.key)) return;
    e.preventDefault();
    if(!e.repeat) iniciar(e.key);
  },{signal});
  win.addEventListener('keyup',e=>{if(ativo?.pointerId===null&&ativo.tecla===e.key) parar();},{signal});
  win.addEventListener('blur',parar,{signal});
  doc.addEventListener('visibilitychange',()=>{if(doc.hidden) parar();},{signal});
  overlay.addEventListener('focusout',e=>{if(!overlay.contains(e.relatedTarget)) parar();},{signal});
  signal?.addEventListener('abort',parar,{once:true});
  overlay.append(hud);
  hud.querySelector('button').focus({preventScroll:true});
}
