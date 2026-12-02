// Ensaio visual: mesmo chão, duas posições da câmera, sem nova região no jogo.
export const MEDIA_FAZENDA_CONTINUA = '(min-aspect-ratio: 3/2) and (max-aspect-ratio: 9/4)';
export function querFazendaContinua(url) {
  const p = new URL(url).searchParams;
  return p.get('vista') === 'espacial' && p.get('camera') === 'imersiva' && p.get('expansao') === 'continua';
}
export function montarCameraContinua({ postos, fechar }) {
  const mundo = postos.querySelector('#fazenda-cenario');
  const media = matchMedia(MEDIA_FAZENDA_CONTINUA);
  const nav = document.createElement('nav');
  nav.className = 'cw-camera-controles';
  nav.setAttribute('aria-label','Mover câmera pelo terreno');
  nav.innerHTML = '<button type="button" data-camera="oeste" aria-label="Mostrar postos, à esquerda">← Postos</button><button type="button" data-camera="leste" aria-label="Ver terreno vizinho, à direita">Terreno vizinho →</button>';
  const status = document.createElement('span');
  status.className = 'cw-camera-status';
  status.setAttribute('role','status');
  nav.append(status);
  const area = document.createElement('div');
  area.className='cw-camera-terreno';
  area.innerHTML='<strong>Terreno reservado</strong><span>Área contígua · visual de teste</span>';
  mundo.append(area);
  postos.append(nav);
  let atual = null, inicio = null;
  function mover(lado) {
    const destino = media.matches && lado === 'leste' ? 'leste' : 'oeste';
    if (destino === atual) return;
    const focoNosPostos = mundo.contains(document.activeElement);
    fechar(false);
    atual = destino;
    postos.dataset.cameraSetor = atual;
    for (const btn of nav.querySelectorAll('[data-camera]')) btn.setAttribute('aria-pressed',String(btn.dataset.camera===atual));
    for (const btn of mundo.querySelectorAll('.cw-posto-cena')) btn.inert = atual === 'leste';
    status.textContent = atual === 'leste' ? 'Câmera no terreno vizinho' : 'Câmera nos postos de produção';
    if (focoNosPostos && atual === 'leste') nav.querySelector('[data-camera=leste]').focus({preventScroll:true});
  }
  nav.addEventListener('click',e=>{
    const lado=e.target.closest('[data-camera]')?.dataset.camera;
    if (lado) mover(lado);
  });
  nav.addEventListener('keydown',e=>{
    if (!media.matches || !['ArrowLeft','ArrowRight'].includes(e.key)) return;
    e.preventDefault();
    const lado=e.key==='ArrowRight'?'leste':'oeste';
    mover(lado);
    nav.querySelector(`[data-camera=${lado}]`).focus({preventScroll:true});
  });
  // A extensão CSS fica fora da caixa de hit-test do cenário deslocado; escute a janela fixa.
  postos.addEventListener('pointerdown',e=>{
    if (!media.matches || !e.isPrimary || e.button !== 0 || e.target.closest('button, #fazenda-painel')) return;
    inicio={id:e.pointerId,x:e.clientX,y:e.clientY};
    postos.setPointerCapture(e.pointerId);
  });
  postos.addEventListener('pointercancel',()=>{inicio=null;});
  postos.addEventListener('pointerup',e=>{
    if (inicio?.id!==e.pointerId) return;
    const dx=e.clientX-inicio.x, dy=e.clientY-inicio.y;
    inicio=null;
    if(Math.abs(dx)>=55 && Math.abs(dx)>Math.abs(dy)*1.5) mover(dx<0?'leste':'oeste');
  });
  media.addEventListener('change',()=>{ if(!media.matches) mover('oeste'); });
  mover('oeste');
}
