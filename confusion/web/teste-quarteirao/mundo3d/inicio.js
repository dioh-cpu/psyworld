import { MAPA } from './dados/mapa.js';
import { criarEstado, DT, girar, passo } from './logica.js';
import { controles } from './controles.js';
import { criarCena } from './cena.js';

const painel = document.createElement('main');
painel.id = 'mundo3d';
painel.setAttribute('aria-label', 'Mapa de teste do PSYWORLD');
const raiz = painel.attachShadow({ mode: 'open' });
const css = new URL('./mundo.css', import.meta.url);
raiz.innerHTML = `
  <link rel="stylesheet" href="${css}">
  <canvas aria-label="Mova com WASD, setas ou arrastando à esquerda. Gire com Q e E."></canvas>
  <div class="bussola">
    <svg viewBox="0 0 48 48" aria-hidden="true">
      <path d="M24 2v5m0 34v5M2 24h5m34 0h5" stroke="#fff" stroke-width="2"/>
      <g><path d="M24 6 17 26 24 23 31 26Z" fill="#ffcb66"/>
      <path d="M24 42 17 26 24 23 31 26Z" fill="#fbf5e5"/></g>
    </svg>
    <span>Mapa de teste<small></small></span>
  </div>
  <div class="teclado"><kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> Mover</div>
  <div class="base"><div></div></div>
  <div class="giros">
    ${[-1, 1].map(dir => `
      <button type="button" data-giro="${dir}" aria-label="Girar câmera para a ${dir < 0 ? 'esquerda' : 'direita'}">
        <svg viewBox="0 0 32 32" aria-hidden="true">
          <path d="M4 14a12 12 0 1 1 3 11M4 5v10h10" stroke="currentColor" fill="none"
            stroke-linecap="round" stroke-linejoin="round" stroke-width="3"/>
        </svg>
        <kbd>${dir < 0 ? 'Q' : 'E'}</kbd>
      </button>`).join('')}
  </div>
  <div role="status">Carregando mapa…</div>`;

// Mantém o aviso de orientação da Região 1. O mapa não usa a interface nem os saves dela.
document.querySelector('meta[name="viewport"]').content += ', maximum-scale=1, user-scalable=no';
document.title = 'PSYWORLD · Mapa de teste';
document.body.replaceChildren(document.getElementById('aviso-girar'), painel);

async function iniciar() {
  const estado = criarEstado(MAPA);
  const cena = await criarCena(raiz.querySelector('canvas'), estado.grade);
  const lerEntrada = controles(raiz, sentido => girar(estado, sentido));
  const agulha = raiz.querySelector('.bussola g');
  const vista = raiz.querySelector('small');
  let ultimoAngulo;
  const desenhar = () => {
    cena.desenhar(estado);
    if (ultimoAngulo === estado.angulo) return;
    ultimoAngulo = estado.angulo;
    agulha.style.transform = `rotate(${estado.angulo}deg)`;
    if (!estado.giro) vista.textContent = 'Vista ' + (estado.vista + 1) + ' de 4';
  };
  let economizar = false, reduzido = false;
  let atraso = 0, ultimoDesenho = -Infinity;
  function ajustar() {
    reduzido = false;
    economizar = false;
    atraso = 0;
    cena.ajustar(innerWidth, innerHeight);
    desenhar();
  }
  addEventListener('resize', ajustar);
  ajustar();
  raiz.querySelector('[role=status]').remove();

  let anterior = performance.now(), saldo = DT / 2;
  function quadro(agora) {
    const intervalo = agora - anterior;
    saldo += Math.max(0, Math.min(0.25, intervalo / 1000));
    anterior = agora;
    const controle = lerEntrada();
    let mudou = false;
    while (saldo >= DT) {
      const p = estado.jogador;
      if (controle || estado.giro || p.y !== estado.grade.celula(p.x, p.z).h) {
        passo(estado, controle);
        mudou = true;
      }
      saldo -= DT;
    }
    // Se a GPU não acompanha, reduz apenas o buffer durante o movimento.
    // A projeção e os controles continuam nas dimensões da tela.
    if (mudou) {
      // Acumula atraso também quando os quadros longos se alternam com curtos.
      atraso = agora - ultimoDesenho > 150 ? 0 : Math.max(0, atraso + intervalo - 20);
      if (atraso >= 90) economizar = true;
      if (economizar && !reduzido) {
        cena.ajustar(innerWidth, innerHeight, true);
        reduzido = true;
      }
      desenhar();
      ultimoDesenho = agora;
    } else if (reduzido && agora - ultimoDesenho > 180) {
      cena.ajustar(innerWidth, innerHeight);
      reduzido = false;
      desenhar();
    }
    requestAnimationFrame(quadro);
  }
  requestAnimationFrame(quadro);
}

iniciar().catch(erro => {
  console.error(erro);
  raiz.querySelector('[role=status]').textContent = 'Não foi possível abrir o mapa. Verifique a conexão e o suporte a WebGL 2.';
});
