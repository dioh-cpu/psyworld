// Pontos em % sobre cenário 16:9. Altura é a base do posto; largura pertence ao prop.
export const POSICOES_FAZENDA = Object.freeze({
  fornalha:   { x:23, y:35, w:20, h:27, nome:'Fornalha' },
  madeireira: { x:71, y:35, w:21, h:27, nome:'Madeireira' },
  mina:       { x:77, y:64, w:25, h:30, nome:'Mina' },
  incubadora: { x:24, y:65, w:24, h:30, nome:'Incubadora' },
});
const PASTA = '../../../assets/confusion/interface/fazenda-piloto/';
const DURACAO_OVO_QA = 6000;

export function montarVistaFazenda({ postos, onPosto, agora = Date.now }) {
  const palco = document.createElement('section');
  palco.id = 'fazenda-cenario';
  palco.setAttribute('aria-label', 'Cenário interativo da Fazenda');
  palco.style.setProperty('--cenario-fazenda', `url("${PASTA}cenario.webp")`);
  const seletores = new Map();
  const cenas = new Map();
  for (const [id, p] of Object.entries(POSICOES_FAZENDA)) {
    const btn = document.createElement('button');
    const img = document.createElement('img');
    const palcoLocal = document.createElement('span');
    const titulo = document.createElement('span');
    btn.className='cw-posto-cena';
    btn.dataset.construcao=id;
    btn.style.setProperty('--x',p.x+'%');
    btn.style.setProperty('--y',p.y+'%');
    btn.style.setProperty('--w',p.w+'%');
    btn.style.setProperty('--h',p.h+'%');
    btn.setAttribute('aria-pressed','false');
    img.alt='';
    img.src = PASTA+id+'.webp';
    img.addEventListener('error', () => { img.hidden=true; });
    palcoLocal.className='patrulha';
    palcoLocal.setAttribute('aria-hidden','true');
    titulo.className='cw-posto-titulo';
    titulo.textContent=p.nome;
    btn.append(img,palcoLocal,titulo);
    btn.addEventListener('click',()=>selecionar(id));
    palco.append(btn);
    seletores.set(id,btn);
    cenas.set(id,palcoLocal);
  }

  const incubacao = document.createElement('article');
  incubacao.className='posto';
  incubacao.dataset.posto='incubadora';
  incubacao.innerHTML='<h2>Incubadora · teste</h2><p>Demonstração descartável com 1 ovo. Não usa sua Mochila nem entrega Oníricos de verdade.</p><p data-estado-ovo></p><button type="button" data-acao-ovo>Incubar ovo de teste</button>';
  const estadoTexto=incubacao.querySelector('[data-estado-ovo]');
  const acao=incubacao.querySelector('[data-acao-ovo]');
  let ovo='disponivel', prontoEm=0;
  acao.addEventListener('click',()=>{
    if (ovo==='disponivel') { ovo='incubando'; prontoEm=agora()+DURACAO_OVO_QA; }
    else if (ovo==='incubando' && agora()>=prontoEm) ovo='recolhido';
    atualizarOvo();
  });
  function atualizarOvo() {
    const s=Math.max(0,Math.ceil((prontoEm-agora())/1000));
    estadoTexto.textContent=ovo==='disponivel'?'Vaga livre · 1 ovo de teste':ovo==='recolhido'?'Eclosão de teste concluída. ✨':s?`Pronto em ${s} s`:'Pronto para recolher';
    acao.textContent=ovo==='recolhido'?'Ovo recolhido':ovo==='incubando'?'Recolher eclosão de teste':'Incubar ovo de teste';
    acao.disabled=ovo==='recolhido'||(ovo==='incubando'&&s>0);
    seletores.get('incubadora').dataset.ovo=ovo==='incubando'&&s===0?'pronto':ovo;
  }
  function selecionar(id) {
    for(const [k,botao] of seletores) botao.setAttribute('aria-pressed',String(k===id));
    for(const item of postos.querySelectorAll('article[data-posto]')) item.hidden=item.dataset.posto!==id;
    onPosto?.(id);
  }
  postos.prepend(palco);
  postos.append(incubacao);
  selecionar('fornalha');
  atualizarOvo();
  setInterval(atualizarOvo,250);
  return { cenas };
}
