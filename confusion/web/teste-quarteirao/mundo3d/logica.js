// Coordenadas em tiles. +x é leste, +z é sul. A simulação não depende de Three ou do DOM.
export const DT = 1 / 60;
export const RAIO = 0.3;
const VELOCIDADE = 3.2;
const DEGRAU = 0.5;
const DURACAO_GIRO = 0.28;
const FORA = { solida: true };

function decodificar(codigo) {
  if (codigo === '#') return { tipo: 'parede', h: 1.5, solida: true };
  if (codigo === '~') return { tipo: 'agua', h: -0.25, solida: true };
  if (codigo === '.') return { tipo: 'terra', h: 0 };
  if (!/^[0-4]$/.test(codigo)) throw new Error('Tile desconhecido: ' + codigo);
  return { tipo: +codigo >= 2 ? 'pedra' : 'grama', h: +codigo * DEGRAU };
}

export function criarGrade(linhas) {
  const blocos = linhas.map(linha => Array.from(linha, decodificar));
  const celula = (x, z) => blocos[Math.floor(z)]?.[Math.floor(x)] ?? FORA;

  function bloqueia(x, z, altura) {
    for (let j = Math.floor(z - RAIO); j <= Math.floor(z + RAIO); j++) {
      for (let i = Math.floor(x - RAIO); i <= Math.floor(x + RAIO); i++) {
        const c = celula(i, j);
        if (!c.solida && Math.abs(c.h - altura) <= DEGRAU) continue;
        const dx = Math.max(i - x, 0, x - i - 1);
        const dz = Math.max(j - z, 0, z - j - 1);
        if (dx * dx + dz * dz < RAIO * RAIO) return true;
      }
    }
    return false;
  }
  return { blocos, celula, bloqueia };
}

export function criarEstado({ linhas, inicio }) {
  const grade = criarGrade(linhas);
  const [x, z] = inicio.map(n => n + 0.5);
  const jogador = { x, z, y: grade.celula(x, z).h, dx: 0, dz: 1, quadro: 0 };
  return { grade, jogador, vista: 0, giro: 0, tempo: 0, angulo: 45 };
}

export function girar(estado, sentido) {
  if (estado.giro) return;
  estado.giro = sentido;
  estado.tempo = 0;
}

function avancarGiro(e) {
  e.tempo += DT;
  const t = Math.min(1, e.tempo / DURACAO_GIRO);
  const suave = t * t * (3 - 2 * t);
  e.angulo = 45 + 90 * (e.vista + e.giro * suave);
  if (t === 1) {
    e.vista = (e.vista + e.giro + 4) % 4;
    e.angulo = 45 + 90 * e.vista;
    e.giro = 0;
  }
}

export function entrada(x, y) {
  const tamanho = Math.hypot(x, y);
  if (tamanho < 0.15) return null;
  const escala = Math.max(1, tamanho);
  return { x: x / escala, y: y / escala };
}

// Mesmo par de eixos para mover e reprojetar o olhar. Nos eixos puros,
// conserva o último lado para não piscar entre as diagonais da folha.
export function quadroProjetado(p, cos, sen) {
  const direita = p.dx * cos - p.dz * sen;
  const cima = -p.dx * sen - p.dz * cos;
  const lado = Math.abs(direita) > 0.2 ? Number(direita > 0) : p.quadro & 1;
  const costas = Math.abs(cima) > 0.2 ? (cima > 0 ? 2 : 0) : p.quadro & 2;
  return costas + lado;
}

export function passo(estado, controle) {
  if (estado.giro) avancarGiro(estado);
  const { grade, jogador: p, angulo } = estado;
  const rad = angulo * Math.PI / 180;
  const cos = Math.cos(rad), sen = Math.sin(rad);
  if (controle) {
    const dx = controle.x * cos - controle.y * sen;
    const dz = -controle.x * sen - controle.y * cos;
    const norma = Math.hypot(dx, dz);
    p.dx = dx / norma;
    p.dz = dz / norma;
    const x = p.x + dx * VELOCIDADE * DT;
    const z = p.z + dz * VELOCIDADE * DT;
    // Desliza por eixo. O chão sob o centro governa a colisão mesmo durante a subida.
    if (!grade.bloqueia(x, p.z, grade.celula(p.x, p.z).h)) p.x = x;
    if (!grade.bloqueia(p.x, z, grade.celula(p.x, p.z).h)) p.z = z;
  }
  const altura = grade.celula(p.x, p.z).h;
  p.y = Math.abs(altura - p.y) < 0.001 ? altura : p.y + (altura - p.y) * DT * 14;
  p.quadro = quadroProjetado(p, cos, sen);
}
