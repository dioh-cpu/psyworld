import { entrada } from './logica.js';

export function controles(raiz, girar) {
  const canvas = raiz.querySelector('canvas');
  const base = raiz.querySelector('.base');
  const alavanca = base.firstElementChild;
  const teclas = new Set();
  const comandos = new Set(['KeyQ', 'KeyE', 'KeyW', 'KeyA', 'KeyS', 'KeyD',
    'ArrowUp', 'ArrowLeft', 'ArrowDown', 'ArrowRight']);
  addEventListener('keydown', e => {
    if (!comandos.has(e.code) || e.ctrlKey || e.metaKey || e.altKey) return;
    e.preventDefault();
    if (e.repeat) return;
    teclas.add(e.code);
    if (e.code === 'KeyQ') girar(-1);
    if (e.code === 'KeyE') girar(1);
  });
  addEventListener('keyup', e => teclas.delete(e.code));
  for (const botao of raiz.querySelectorAll('button')) {
    const acionar = () => girar(Number(botao.dataset.giro));
    botao.onclick = acionar;
    // Com o joystick pressionado, o segundo dedo pode soltar sem gerar click.
    botao.addEventListener('pointerup', e => {
      if (e.pointerType !== 'touch' || e.isPrimary) return;
      if (botao.contains(raiz.elementFromPoint(e.clientX, e.clientY))) acionar();
    });
  }
  addEventListener('wheel', e => e.preventDefault(), { passive: false });
  addEventListener('gesturestart', e => e.preventDefault(), { passive: false });

  let toque = null;
  function soltar() {
    toque = null;
    base.removeAttribute('style');
    alavanca.removeAttribute('style');
    base.classList.remove('ativa');
  }
  canvas.addEventListener('pointerdown', e => {
    // Um segundo toque sobre o mapa cancela o joystick. Os botões aceitam outro dedo.
    if (!e.isPrimary || toque) return soltar();
    if (e.button !== 0 || e.clientX > innerWidth * 0.6) return;
    toque = { id: e.pointerId, x: e.clientX, y: e.clientY, dx: 0, dy: 0 };
    canvas.setPointerCapture(e.pointerId);
    base.style.left = e.clientX + 'px';
    base.style.top = e.clientY + 'px';
    base.classList.add('ativa');
  });
  canvas.addEventListener('pointermove', e => {
    if (e.pointerId !== toque?.id) return;
    const dx = e.clientX - toque.x, dy = e.clientY - toque.y;
    const raio = 50;
    const divisor = Math.max(raio, Math.hypot(dx, dy));
    toque.dx = dx / divisor;
    toque.dy = -dy / divisor;
    alavanca.style.transform = `translate(${toque.dx * raio}px,${-toque.dy * raio}px)`;
  });
  for (const tipo of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    canvas.addEventListener(tipo, e => { if (e.pointerId === toque?.id) soltar(); });
  }
  function limpar() {
    teclas.clear();
    soltar();
  }
  addEventListener('blur', limpar);
  document.addEventListener('visibilitychange', limpar);
  addEventListener('resize', limpar);

  const ativa = (a, b) => Number(teclas.has(a) || teclas.has(b));
  return () => entrada(
    (toque?.dx ?? 0) + ativa('KeyD', 'ArrowRight') - ativa('KeyA', 'ArrowLeft'),
    (toque?.dy ?? 0) + ativa('KeyW', 'ArrowUp') - ativa('KeyS', 'ArrowDown')
  );
}
