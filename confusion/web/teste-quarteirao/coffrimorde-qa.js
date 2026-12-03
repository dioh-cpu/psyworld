import { criarTelaBatalha } from './regiao1-batalha-tela.js';

const tela = criarTelaBatalha();
const nome = 'Coffrimorde';
const arte = 'assets/confusion/animacoes/coffrimorde-f3/perfil.webp';
const status = document.querySelector('#estado');
const iniciar = document.querySelector('#iniciar');
let marcha = false;
const inimigos = [['Xistolim', 8, 'terra'], ['Tatuveludo', 9, 'terra']];

iniciar.addEventListener('click', () => {
  marcha = false;
  status.textContent = '';
  tela.abrir({
    titulo: 'Arena de teste · Coffrimorde F3',
    sub: 'Halloween · Sem recompensas',
    aliados: [{ especie: nome, nivel: 22, formaFase: 3, arte }],
    inimigos,
    ondas: [[['Xistolim', 10, 'terra'], ['Tatuveludo', 11, 'terra']]],
    campanhaMini: true,
    previaHudMini302: true,
    auto: false,
    semente: 421,
    semShiny: true,
    resultadoDireto: true,
    autoContinuar: () => true,
    arena: 'assets/confusion/interface/estrategia/reinos/01/arena-chefe.webp',
    extraTopo: () => `<button type="button" data-ver-marcha="1" aria-pressed="${marcha}">${marcha ? 'Ver Idle' : 'Ver caminhada'}</button><button type="button" data-fugir="1">Sair</button>`,
    onBotao(ds, { render }) {
      if (!ds.verMarcha) return false;
      const unidade = document.querySelector('#tela-batalha [data-especie="Coffrimorde"]');
      if (!unidade) return true;
      marcha = !marcha;
      unidade._anim?.definirAcao(marcha ? 'andar' : 'idle');
      render();
      return true;
    },
    onFim(venceu, _hp, _min, resumo) {
      status.textContent = resumo?.motivoFim === 'fuga' ? 'Teste encerrado.' : (venceu ? 'Vitória de teste.' : 'Derrota de teste.');
      iniciar.focus();
    },
  });
});
