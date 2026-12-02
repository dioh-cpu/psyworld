// Pontos em % sobre cenário 16:9. Altura é a base do posto; largura pertence ao prop.
export const POSICOES_FAZENDA = Object.freeze({
  fornalha:   { x:23, y:35, w:20, h:27, nome:'Fornalha' },
  madeireira: { x:71, y:35, w:21, h:27, nome:'Madeireira' },
  mina:       { x:77, y:64, w:25, h:30, nome:'Mina' },
  incubadora: { x:24, y:65, w:24, h:30, nome:'Incubadora' },
});
const PASTA = '../../../assets/confusion/interface/fazenda-piloto/';
const DURACAO_OVO_QA = 6000;

export function montarVistaFazenda({ postos, agora = Date.now }) {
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
    btn.setAttribute('aria-controls','fazenda-painel');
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
  const painel = document.createElement('aside');
  painel.id = 'fazenda-painel';
  painel.setAttribute('aria-label', 'Detalhes da construção');
  painel.hidden = true;
  const btnFechar = document.createElement('button');
  btnFechar.type = 'button';
  btnFechar.className = 'cw-painel-fechar';
  btnFechar.setAttribute('aria-label', 'Fechar painel da construção');
  btnFechar.textContent = '×';
  painel.append(btnFechar, ...postos.querySelectorAll('article[data-posto]'), incubacao);
  let atual = null;

  function selecionar(id) {
    atual = id;
    for (const [k,botao] of seletores) botao.setAttribute('aria-pressed',String(k===id));
    for (const item of painel.querySelectorAll('article[data-posto]')) item.hidden=item.dataset.posto!==id;
    painel.dataset.lado = POSICOES_FAZENDA[id].x > 50 ? 'esquerda' : 'direita';
    painel.hidden = false;
    painel.scrollTop = 0;
    btnFechar.focus({ preventScroll:true });
  }
  function fechar(restaurarFoco = true) {
    if (!atual) return;
    const anterior = seletores.get(atual);
    atual = null;
    painel.hidden = true;
    anterior.setAttribute('aria-pressed','false');
    if (restaurarFoco) anterior.focus({ preventScroll:true });
  }
  btnFechar.addEventListener('click', () => fechar());
  postos.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape' || painel.hidden) return;
    e.preventDefault();
    fechar();
  });
  postos.prepend(palco);
  postos.append(painel);
  atualizarOvo();
  // Calcula o espaço ocupado pelo cabeçalho real, inclusive quando o texto quebra no celular.
  const ajustarPalco = () => {
    if (postos.hidden) return;
    const topo = postos.getBoundingClientRect().top + window.scrollY;
    const altura = Math.max(110, Math.floor(document.documentElement.clientHeight - topo - 8));
    postos.style.setProperty('--fazenda-altura-disponivel', altura+'px');
  };
  const obs = new ResizeObserver(ajustarPalco);
  for (const header of document.querySelectorAll('body > :is(h1,p,nav,#mensagem)')) obs.observe(header);
  window.addEventListener('resize', ajustarPalco);
  ajustarPalco();
  setInterval(atualizarOvo,250);
  return { cenas, fechar };
}
