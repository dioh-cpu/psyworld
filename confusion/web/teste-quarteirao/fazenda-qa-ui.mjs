import { POSTOS_QA, CICLO_QA_MS, novaFazendaQA, designarQA, retirarQA, rendimentoQA, vagasOcupadas, produzirQA, pilotoDisponivelQA } from './fazenda-qa-modelo.mjs';
import { resolverAnimacaoOnirico } from './regiao1-poses.js';
import { ARTE_DA_ESPECIE } from '../species.js';
import { montarVistaFazenda } from './fazenda-qa-espacial.mjs';
import { montarCameraContinua, querFazendaContinua } from './fazenda-qa-camera.mjs';

const porId = id => document.getElementById(id);
if (!pilotoDisponivelQA(new URL(location.href))) porId('mensagem').textContent = 'Abra o link de teste da Lab ou o endereço local com ?piloto=1.';
else iniciar();

function iniciar() {
  const s=novaFazendaQA(), reduzir=matchMedia('(prefers-reduced-motion: reduce)');
  let passo=0;
  const espacial=new URLSearchParams(location.search).get('vista')==='espacial';
  document.body.classList.toggle('fazenda-espacial',espacial);
  document.body.classList.toggle('fazenda-imersiva',espacial && new URLSearchParams(location.search).get('camera')==='imersiva');
  for (const [k,d] of Object.entries(POSTOS_QA)) {
    porId('postos').insertAdjacentHTML('beforeend',`<article class="posto" data-posto="${k}"><h2>${d.nome} · ${d.elemento}</h2><small data-rendimento></small><div class="patrulha" aria-hidden="true"></div><form><select aria-label="Onírico para ${d.nome}"><option value="">Escolher Onírico</option></select><button type="submit">Designar</button></form><ul class="atribuicoes"></ul></article>`);
  }
  const espacialUI=espacial?montarVistaFazenda({postos:porId('postos')}):null;
  if (espacialUI && querFazendaContinua(location.href)) {
    document.body.classList.add('fazenda-continua');
    montarCameraContinua({ postos:porId('postos'), fechar:espacialUI.fechar });
  }
  const nav=porId('qa-nav'); nav.hidden=false;
  if (espacial) {
    const titulo = document.createElement('strong');
    titulo.className = 'fazenda-titulo-barra';
    titulo.textContent = 'Fazenda · teste';
    nav.prepend(titulo);
    const nota = document.createElement('small');
    nota.className = 'fazenda-nota-barra';
    nota.textContent = 'Sem save real';
    nav.append(nota);
  }
  nav.addEventListener('click', e => {
    const tela=e.target.dataset.tela; if (!tela) return;
    if (tela!=='postos') espacialUI?.fechar(false);
    for (const b of nav.querySelectorAll('button[data-tela]')) b.setAttribute('aria-pressed',String(b.dataset.tela===tela));
    for (const id of ['postos','mochila']) porId(id).hidden=id!==tela;
  });
  porId('postos').addEventListener('submit', e => {
    e.preventDefault(); const posto=e.target.closest('[data-posto]').dataset.posto, i=e.target.querySelector('select');
    porId('mensagem').textContent=designarQA(s,posto,i.value) || 'Onírico designado.';
    atualizarPostos();
  });
  porId('postos').addEventListener('click', e => {
    if (!e.target.dataset.retirar) return;
    retirarQA(s,e.target.closest('[data-posto]').dataset.posto,e.target.dataset.retirar);
    porId('mensagem').textContent='Onírico retirado; a produção do posto continua.';
    atualizarPostos();
  });
  function atualizarPostos() {
    const ocupadas=vagasOcupadas(s);
    porId('vagas').textContent=`${ocupadas.length}/${s.maxVagas} vagas no total`;
    for (const [k,p] of Object.entries(POSTOS_QA)) {
      const card=document.querySelector(`[data-posto="${k}"]`);
      const select=card.querySelector('select'), anterior=select.value;
      const livres=s.elenco.filter(u=>u.elemento===p.chave&&!ocupadas.includes(u.uid));
      select.replaceChildren(new Option('Escolher Onírico',''),...livres.map(u=>new Option(`${u.especie} · T${u.tier} (${u.uid})`,u.uid)));
      if (livres.some(u=>u.uid===anterior)) select.value=anterior;
      card.querySelector('form button').disabled=!livres.length||ocupadas.length>=s.maxVagas;
      card.querySelector('[data-rendimento]').textContent=`+${rendimentoQA(s,k)} ${p.material.toLowerCase()} por ciclo de teste${espacial?' · base 1, mesmo vazio':''}`;
      card.querySelector('.atribuicoes').innerHTML=s.postos[k].map(uid=>{
        const u=s.elenco.find(x=>x.uid===uid);
        return `<li>${u.especie} · T${u.tier}${espacial?` · +${1+u.tier} por ciclo`:''} <button type="button" data-retirar="${uid}" aria-label="Retirar ${u.especie} ${uid}">Retirar</button></li>`;
      }).join('');
      const cena=espacialUI?.cenas.get(k)||card.querySelector('.patrulha');
      for (const no of [...cena.children]) if (!s.postos[k].includes(no.dataset.uid)) no.remove();
      for (const uid of s.postos[k]) if (!cena.querySelector(`[data-uid="${uid}"]`)) {
        const u=s.elenco.find(x=>x.uid===uid), no=document.createElement('div');
        no.className='trabalhador';no.dataset.uid=uid;
        const video=document.createElement('video'), img=document.createElement('img');
        video.hidden=true;video.loop=true;video.muted=true;video.playsInline=true;
        img.alt='';
        const arte = { Sementil:'assets/confusion/interface/descanso-v1/iniciais/sementil.webp',
          Calquelon:'assets/confusion/interface/estrategia/reinos/02/oniricos/calquelon/02.png' }[u.especie] || ARTE_DA_ESPECIE[u.especie];
        if (arte) img.src='../../../'+arte;
        video.addEventListener('playing',()=>{video.hidden=false;img.hidden=true});
        video.addEventListener('error',()=>{video.hidden=true;img.hidden=false});
        no.append(img,video);cena.append(no);pose(no,u);
      }
    }
    mochila();
  }
  function pose(no,u) {
    const v=no.querySelector('video'), img=no.querySelector('img');
    if (reduzir.matches) {v.pause();v.hidden=true;img.hidden=false;return;}
    const andando=passo%4===1||passo%4===3, esquerda=passo%4===3, acao=andando?'andar':'idle';
    if (andando) no.dataset.pos=esquerda?'esquerda':'direita';
    const clip=resolverAnimacaoOnirico(u.especie,acao,esquerda?'esquerda':'direita',u.forma);
    if (!clip) {v.hidden=true;img.hidden=false;return;}
    v.dataset.acao=acao;v.style.transform=clip.espelhar?'scaleX(-1)':'';
    if (v.getAttribute('src')!==clip.url) v.src=clip.url;
    v.play().catch(()=>{v.hidden=true;img.hidden=false});
  }
  function mochila() {
    porId('ciclo').textContent=`Ciclos concluídos: ${s.ciclos}`;
    porId('mochila').innerHTML=`<h2>Materiais na Mochila de teste</h2><p>A produção entra automaticamente aqui.</p><ul>${Object.entries(POSTOS_QA).map(([k,p])=>`<li data-material="${k}">${p.material}: <b>${s.mochila[k]}</b></li>`).join('')}</ul>`;
  }
  atualizarPostos();
  setInterval(()=>{
    passo++;
    for (const no of document.querySelectorAll('.trabalhador')) pose(no,s.elenco.find(u=>u.uid===no.dataset.uid));
  },1350);
  setInterval(()=>{if (!document.hidden) {produzirQA(s);mochila();}},CICLO_QA_MS);
}
