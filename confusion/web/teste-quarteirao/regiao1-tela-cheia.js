const botao = document.getElementById('btn-tela-cheia-global');
const estado = document.getElementById('estado-tela-cheia');
const raiz = document.documentElement;
const telaCheia = () => document.fullscreenElement || document.webkitFullscreenElement;

function atualizar() {
  const ativa = Boolean(telaCheia());
  const rotulo = ativa ? 'Sair da tela cheia' : 'Entrar em tela cheia';
  botao.setAttribute('aria-pressed', String(ativa));
  botao.setAttribute('aria-label', rotulo);
  botao.title = rotulo;
}

let esconderAviso;
function avisar(mensagem) {
  clearTimeout(esconderAviso);
  estado.textContent = mensagem;
  estado.hidden = false;
  esconderAviso = setTimeout(() => { estado.hidden = true; }, 2800);
}

botao.addEventListener('click', async () => {
  const ativa = telaCheia();
  const operacao = ativa
    ? document.exitFullscreen || document.webkitExitFullscreen
    : raiz.requestFullscreen || raiz.webkitRequestFullscreen;
  if (!operacao) { avisar('Tela cheia indisponível neste navegador.'); return; }
  try { await operacao.call(ativa ? document : raiz); }
  catch { avisar('O navegador não conseguiu mudar a tela cheia.'); }
  atualizar();
});
document.addEventListener('fullscreenchange', atualizar);
document.addEventListener('webkitfullscreenchange', atualizar);
atualizar();
