import { setaTutorial } from './regiao1-tutoriais-modos.js';

export const ATRIBUTOS_LICAO_DOMADOR_MINI = [
  ['Força Onírica (FOR)', '+3 de Ataque base por ponto para seus Oníricos. Também soma +3 ao Ataque usado nas habilidades de dano do Domador.'],
  ['Vitalidade (VIT)', '+15 de Vida máxima base e +1 de Defesa base por ponto para seus Oníricos. O Domador não recebe esses bônus.'],
  ['Mente (MEN)', '+2 de Ataque Elemental base por ponto para seus Oníricos. Entra no cálculo das habilidades de dano com elemento, não no ataque simples.'],
  ['Vínculo (VIN)', '+3% de XP por ponto para seus Oníricos e para o Domador nas vitórias da Campanha Mini.'],
  ['Sorte (SOR)', '+3% de Ouro por ponto nas vitórias. Não aumenta o dano nem a chance de um golpe.'],
];

export function licaoDomadorMiniPendente(save) {
  const cm = save?.idle?.campanhaMini;
  return cm?.dicaPrimeiraDerrotaVista === true && cm?.licaoDomadorMiniPendente === true;
}

export function abrirFichaDomadorMini(save, salvar) {
  if (!licaoDomadorMiniPendente(save)) return false;
  const mochila = document.getElementById('modal-mochila');
  const abrir = globalThis.window?.regiao1?.idleUI?.abrirMochila;
  if (!mochila || typeof abrir !== 'function') return false;
  abrir('domador');
  if (!mochila.classList.contains('aberto')) return false;
  document.querySelector('#cm-licao-domador')?.close();

  // Ao fechar a ficha (X, Esc ou Voltar), retome a lição já na lista
  // de atributos. Nenhuma flag é concluída só por visitar a ficha.
  const aoFechar = new MutationObserver(() => {
    if (mochila.classList.contains('aberto')) return;
    aoFechar.disconnect();
    if ((globalThis.window?.regiao1?.save?.() || save) !== save) return;
    // Espera o Esc que fechou a mochila terminar; senão o navegador fecha
    // também a lição recém-aberta e ela some até a próxima visita à Mini.
    setTimeout(() => mostrarLicaoDomadorMini(save, salvar, { jaVisitou: true }), 80);
  });
  aoFechar.observe(mochila, { attributes: true, attributeFilter: ['class'] });
  return true;
}

export function mostrarLicaoDomadorMini(save, salvar, { jaVisitou = false } = {}) {
  if (!licaoDomadorMiniPendente(save)) return false;
  const existente = document.querySelector('#cm-licao-domador');
  if (existente?.open) return true;
  existente?.remove();
  const dlg = document.createElement('dialog');
  if (typeof dlg.showModal !== 'function') return false;
  dlg.id = 'cm-licao-domador';
  dlg.setAttribute('aria-labelledby', 'cm-licao-domador-titulo');
  dlg.style.cssText = 'width:min(550px,calc(100vw - 36px));max-height:calc(100dvh - 28px);box-sizing:border-box;overflow:auto;background:#131e35;color:#fff3e7;border:1px solid #64748b;border-radius:14px;padding:14px 18px;font:14px/1.42 system-ui';
  dlg.innerHTML = `<style>#cm-licao-domador::backdrop{background:#020617dc}
    #cm-licao-domador button{background:#253856;border:1px solid #8fa9ce;border-radius:8px;color:#fff;cursor:pointer;min-height:44px;padding:6px 10px;font:inherit}
    #cm-licao-domador [data-cm-avatar-domador]{display:inline-flex;align-items:center;gap:8px}
    #cm-licao-domador [data-cm-avatar-domador] img{width:40px;height:40px;object-fit:contain}
    #cm-licao-domador dd{margin:0 0 7px}
    #cm-licao-domador dt{font-weight:700;color:#fde68a}
    #cm-licao-domador h2{margin:0;font-size:18px}
    #cm-licao-domador [data-cm-licao-acoes]{position:sticky;bottom:-14px;margin:10px -18px -14px;padding:10px 18px 14px;background:#131e35;border-top:1px solid #334155;display:flex;flex-wrap:wrap;gap:8px;align-items:center}
    #cm-licao-domador [data-cm-pular-licao-domador]{background:transparent;border-color:#64748b;color:#cbd5e1}</style>
    <h2 id="cm-licao-domador-titulo">Seu Domador ajuda na batalha</h2>
    <p>Abra a ficha do Domador para ver seus pontos e como eles ajudam sua equipe.</p>
    <div data-cm-licao-acoes><button type="button" data-cm-avatar-domador ${setaTutorial()} autofocus><span aria-hidden="true">👤</span> Ir ao Domador</button>
    <button type="button" data-cm-pular-licao-domador>Pular lição</button></div>`;
  const avatar = document.querySelector('[data-refugio] .ref-perfil img') || document.querySelector('#jog-avatar');
  if (avatar?.getAttribute('src')) {
    const img = document.createElement('img');
    img.src = avatar.currentSrc || avatar.src;
    img.alt = '';
    const botao = dlg.querySelector('[data-cm-avatar-domador]');
    const icone = botao.querySelector('span');
    img.onload = () => icone.remove();
    img.onerror = () => img.remove();
    botao.prepend(img);
  }
  dlg.addEventListener('close', () => dlg.remove(), { once: true });
  // Conclui a lição (pelo fim ou pelo Pular): no celular não há Esc, então
  // sempre existe uma saída visível que libera o mapa.
  const concluir = () => {
    save.idle.campanhaMini.licaoDomadorMiniPendente = false;
    save.idle.campanhaMini.tutorialSecundariasPendente = true;
    salvar?.();
    dlg.close();
    document.dispatchEvent(new Event('cw-tutorial-secundarias-pronto'));
  };
  dlg.querySelector('[data-cm-pular-licao-domador]').addEventListener('click', concluir, { once: true });
  const mostrarAtributos = () => {
    dlg.querySelector('p').outerHTML = '<p>Estes bônus valem na Campanha Mini. Ataque, Vida, Defesa e Ataque Elemental dos Oníricos crescem com o nível e a classe.</p>';
    dlg.querySelector('[data-cm-licao-acoes]').outerHTML = `<dl data-cm-atributos-domador>${ATRIBUTOS_LICAO_DOMADOR_MINI.map(([nome, desc]) => `<dt>${nome}</dt><dd>${desc}</dd>`).join('')}</dl>
      <div data-cm-licao-acoes><button type="button" data-cm-fim-licao-domador>Entendi, voltar ao mapa</button></div>`;
    dlg.querySelector('[data-cm-fim-licao-domador]').addEventListener('click', concluir, { once: true });
    // Leitura começa pelo título, sem pular os primeiros itens em telas baixas.
    const titulo = dlg.querySelector('h2');
    titulo.tabIndex = -1;
    titulo.focus({ preventScroll: true });
    dlg.scrollTop = 0;
  };
  dlg.querySelector('[data-cm-avatar-domador]').addEventListener('click', () => {
    if (!abrirFichaDomadorMini(save, salvar)) mostrarAtributos();
  }, { once: true });
  document.body.append(dlg);
  dlg.showModal();
  if (jaVisitou) mostrarAtributos();
  return true;
}
