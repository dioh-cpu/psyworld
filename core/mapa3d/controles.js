export function controles(canvas, rotate) {
  const keys = new Set();
  addEventListener('keydown', (e) => {
    keys.add(e.code);
    if (e.repeat) return;
    if (e.code === 'KeyQ') rotate(-1);
    if (e.code === 'KeyE') rotate(1);
  });
  addEventListener('keyup', (e) => keys.delete(e.code));
  addEventListener('wheel', (e) => e.preventDefault(), { passive: false }); // sem zoom
  document.getElementById('rotEsq').onclick = () => rotate(-1);
  document.getElementById('rotDir').onclick = () => rotate(1);
  const joy = { id: null, ox: 0, oy: 0, x: 0, y: 0 };
  const stick = document.getElementById('stick'), knob = document.getElementById('knob');
  canvas.addEventListener('pointerdown', (e) => {
    if (!e.isPrimary || joy.id !== null) {
      soltar({ pointerId: joy.id });
      return;
    }
    if (e.clientX > innerWidth * 0.6) return;
    joy.id = e.pointerId; joy.ox = e.clientX; joy.oy = e.clientY; joy.x = joy.y = 0;
    stick.style.display = 'block'; stick.style.left = e.clientX + 'px'; stick.style.top = e.clientY + 'px';
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener('pointermove', (e) => {
    if (e.pointerId !== joy.id) return;
    const R = 50; let dx = e.clientX - joy.ox, dy = e.clientY - joy.oy;
    const len = Math.hypot(dx, dy); if (len > R) { dx *= R / len; dy *= R / len; }
    joy.x = dx / R; joy.y = dy / R; knob.style.transform = `translate(${dx}px,${dy}px)`;
  });
  const soltar = (e) => { if (e.pointerId !== joy.id) return; joy.id = null; joy.x = joy.y = 0; stick.style.display = 'none'; knob.style.transform = ''; };
  canvas.addEventListener('pointerup', soltar);
  canvas.addEventListener('pointercancel', soltar);
  canvas.addEventListener('lostpointercapture', soltar);
  addEventListener('blur', () => { keys.clear(); soltar({ pointerId: joy.id }); });

  function inputTela() { // vetor na tela: x = direita, y = para cima
    let x = joy.x, y = -joy.y;
    if (keys.has('KeyD') || keys.has('ArrowRight')) x += 1;
    if (keys.has('KeyA') || keys.has('ArrowLeft')) x -= 1;
    if (keys.has('KeyW') || keys.has('ArrowUp')) y += 1;
    if (keys.has('KeyS') || keys.has('ArrowDown')) y -= 1;
    const len = Math.hypot(x, y); if (len < 0.15) return null;
    return len > 1 ? { x: x / len, y: y / len } : { x, y };
  }

  return inputTela;
}
