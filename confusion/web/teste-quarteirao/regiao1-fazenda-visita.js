// Visita cenográfica da Mini Fazenda. Não grava save, não cria postos e não altera produção.
import { criarLoopAnimacao } from './regiao1-poses.js';
import { pref } from './regiao1-sfx.js';
import { ehBrilhante, marcarBrilhante, marcarPalcoBrilhante } from './regiao1-brilhante.js';

const POS_ONIRICOS = [[24,76],[40,88],[14,88],[41,66]];
const POS_POSTOS = { cur:[66,42], api:[70,60], gal:[84,83] };

const tag = (nome, classe, texto) => {
  const el = document.createElement(nome);
  if (classe) el.className = classe;
  if (texto) el.textContent = texto;
  return el;
};

const textoPosto = (nome, nivel, qtd, material) =>
  `${nome} · Nv.${nivel} · ${qtd} ${material.toLocaleLowerCase('pt-BR')} para coletar`;

const estadoPostosVisita = new WeakMap();
function textoAtualDoPosto(dialog, p) {
  const dados = estadoPostosVisita.get(dialog);
  const nivel = dados ? dados.estruturas[p.loc]?.nivel || 0 : p.nivel;
  const qtd = dados ? dados.pronto[p.loc]?.qtd || 0 : p.qtd;
  return textoPosto(p.nome, nivel, qtd, p.material);
}

export function atualizarPostoVisitaFazenda(dialog, pronto, estruturas) {
  if (!dialog?.open) return;
  estadoPostosVisita.set(dialog, { pronto, estruturas });
  const linha = dialog.querySelector('.cw-fv-posto-dado[data-posto]');
  if (!linha) return;
  const { posto, nome, material } = linha.dataset;
  if (!Object.hasOwn(POS_POSTOS, posto)) return;
  const texto = textoAtualDoPosto(dialog, { loc: posto, nome, material });
  if (linha.textContent !== texto) linha.textContent = texto;
}

export function abrirVisitaFazenda({ membros, postos }, origem) {
  if (document.getElementById('cw-fazenda-visita')) return;
  const dialog = tag('dialog','cw-fazenda-visita');
  dialog.id = 'cw-fazenda-visita';
  dialog.setAttribute('aria-labelledby','cw-fazenda-visita-titulo');

  const cab = tag('header','cw-fv-cab');
  const volta = tag('button','cw-fv-volta','← Mini Fazenda');
  volta.type = 'button'; volta.autofocus = true;
  const titulo = tag('h3',null,'Fazenda do Farol');
  titulo.id = 'cw-fazenda-visita-titulo';
  cab.append(volta,titulo);

  const cena = tag('div','cw-fv-cena');
  const detalhes = tag('div','cw-fv-detalhe');
  detalhes.setAttribute('role','status');
  const aviso = 'Seus Oníricos estão de visita. A produção não muda.';
  const textoAviso = tag('p','cw-fv-aviso',membros.length ? aviso : 'Selecione uma formação para ver seus Oníricos aqui.');
  detalhes.append(textoAviso);

  for (const p of postos) {
    const pos = POS_POSTOS[p.loc];
    if (!pos) continue;
    const b = tag('button','cw-fv-local',p.nome);
    b.type = 'button';
    b.style.setProperty('--x',pos[0]+'%');
    b.style.setProperty('--y',pos[1]+'%');
    b.setAttribute('aria-pressed','false');
    b.addEventListener('click', () => {
      const ativo = b.getAttribute('aria-pressed') === 'true';
      for (const outro of cena.querySelectorAll('.cw-fv-local')) outro.setAttribute('aria-pressed','false');
      detalhes.querySelector('.cw-fv-posto-dado')?.remove();
      if (!ativo) {
        b.setAttribute('aria-pressed','true');
        const linha = tag('p','cw-fv-posto-dado',textoAtualDoPosto(dialog, p));
        Object.assign(linha.dataset, { posto: p.loc, nome: p.nome, material: p.material });
        detalhes.prepend(linha);
      }
    });
    cena.append(b);
  }

  const atores = [];
  membros.slice(0,POS_ONIRICOS.length).forEach((m,i)=> {
    if (!m.arte) return;
    const fig = tag('figure','cw-fv-onirico');
    const [x,y]=POS_ONIRICOS[i];
    fig.style.setProperty('--x',x+'%');
    fig.style.setProperty('--y',y+'%');
    const sprite = tag('div','cw-fv-sprite');
    const img = tag('img','cw-fv-frame');
    let imagemFalhou = false;
    img.alt = ''; img.src = m.arte;
    // Shiny sem arte própria recebe o filtro brilhante (a cor não some na visita):
    // no <img> parado e no palco do sprite, para o idle em vídeo que entra
    // no lugar dele também nascer filtrado. Inicial F1 shiny já mostra a
    // arte shiny colorida, sem filtro por cima.
    if (ehBrilhante(m) && !m.artePropriaShiny) { marcarBrilhante(img, m.especie); marcarPalcoBrilhante(sprite, m.especie); }
    img.addEventListener('error',()=>{
      if (m.idleImagem && img.getAttribute('src') === m.idleImagem) {
        imagemFalhou = true; img.setAttribute('src',m.arte);
      } else img.hidden = true;
    });
    sprite.append(img);
    fig.append(sprite,tag('figcaption',null,m.especie));
    cena.append(fig);
    atores.push({
      anim: m.idleImagem ? null : criarLoopAnimacao({ fig:sprite, base:img, especie:m.especie, forma:m.forma }),
      imagem: (ativo) => {
        if (!m.idleImagem) return;
        const src = ativo && !imagemFalhou ? m.idleImagem : m.arte;
        if (img.getAttribute('src') !== src) img.setAttribute('src',src);
      },
    });
  });

  const movimento = matchMedia('(prefers-reduced-motion: reduce)');
  const sincronizar = () => {
    const ativo = dialog.open && !document.hidden && !movimento.matches && !pref.reduzir;
    for (const {anim,imagem} of atores) {
      imagem(ativo);
      if (ativo) anim?.definirAcao('idle','direita',{fallbackEstatico:true});
      else anim?.destruir();
    }
  };

  const ciclo = new AbortController();
  const op = {signal:ciclo.signal};
  let observador;
  function fechar() {
    ciclo.abort();
    observador?.disconnect();
    for (const {anim,imagem} of atores) { imagem(false); anim?.destruir(); }
    const avisoNascimento = dialog.querySelector('#nascimento-incubadora');
    if (avisoNascimento) document.body.append(avisoNascimento);
    dialog.remove();
    if (origem?.isConnected && origem.getClientRects().length) origem.focus({preventScroll:true});
  }
  volta.addEventListener('click',()=>dialog.close(),op);
  dialog.addEventListener('close',fechar,{once:true});
  document.addEventListener('visibilitychange',sincronizar,op);
  movimento.addEventListener('change',sincronizar,op);
  document.addEventListener('keydown',(e)=>{
    if (e.key === 'Escape' && dialog.open) {
      e.preventDefault(); e.stopImmediatePropagation();
      dialog.close();
    }
  },{...op,capture:true});
  const modalMochila = origem?.closest('#modal-mochila');
  if (modalMochila) {
    observador = new MutationObserver(() => {
      if (dialog.open && !modalMochila.classList.contains('aberto')) dialog.close();
    });
    observador.observe(modalMochila,{attributes:true,attributeFilter:['class']});
  }
  // O botão com foco inicial vem antes dos postos na ordem de Tab.
  dialog.append(cab,cena,detalhes);
  document.body.append(dialog);
  try { dialog.showModal(); } catch { fechar(); return; }
  sincronizar();
}
