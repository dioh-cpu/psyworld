#!/usr/bin/env python3
"""Mede a caixa do alfa de cada loop de animação e gera regiao1-animacoes-caixas.js.

A arena recorta a arte parada pela silhueta (objectViewBox) e a encaixa na
altura de referência. Os vídeos vêm num quadro com folga (margem dos pés,
laterais vazias), então sem o mesmo recorte o Onírico animado fica menor e
acima da sombra. A caixa é a união de todos os quadros de idle e andar de cada
vista, com o mesmo limiar de alfa: troca de ação não muda escala nem pés.
Uso: python3 tools/medir_caixas_animacoes.py  (rodar após adicionar ou trocar vídeos)
"""
from __future__ import annotations

import json
import subprocess
from pathlib import Path

import numpy as np

REPO = Path(__file__).resolve().parent.parent
RAIZ = REPO / 'assets/confusion/animacoes'
SAIDA = REPO / 'confusion/web/teste-quarteirao/regiao1-animacoes-caixas.js'
LIMIAR = 60
ACOES = ('idle', 'andar')


def alfa_unido(caminho: Path) -> tuple[int, int, np.ndarray]:
    info = json.loads(subprocess.run(['ffprobe', '-v', 'error', '-select_streams', 'v:0', '-show_entries',
                                      'stream=width,height', '-of', 'json', str(caminho)],
                                     capture_output=True, text=True, check=True).stdout)['streams'][0]
    w, h = info['width'], info['height']
    bruto = subprocess.run(['ffmpeg', '-v', 'error', '-c:v', 'libvpx-vp9', '-i', str(caminho), '-f', 'rawvideo',
                            '-pix_fmt', 'rgba', '-'], capture_output=True, check=True).stdout
    alfa = np.frombuffer(bruto, np.uint8).reshape(-1, h, w, 4)[..., 3]
    return w, h, (alfa > LIMIAR).any(0)


def main() -> None:
    caixas: dict[str, list[int]] = {}
    caixas_idle: dict[str, list[int]] = {}
    for pasta in sorted(p for p in RAIZ.iterdir() if p.is_dir()):
        vistas: dict[str, list] = {}
        for arq in sorted(pasta.glob('*.webm')):
            acao, _, vista = arq.stem.partition('-')
            if acao not in ACOES or not vista:
                continue
            w, h, m = alfa_unido(arq)
            if acao == 'idle':
                ys, xs = np.where(m)
                if len(xs):
                    caixas_idle[f'{pasta.name}/{vista}'] = [w, h, int(xs.min()), int(ys.min()), int(xs.max()) + 1, int(ys.max()) + 1]
            atual = vistas.get(vista)
            if atual and (atual[0], atual[1]) != (w, h):
                raise SystemExit(f'{arq}: quadro {w}x{h} difere das outras ações da vista')
            vistas[vista] = [w, h, m if not atual else (atual[2] | m)]
        for vista, (w, h, m) in sorted(vistas.items()):
            ys, xs = np.where(m)
            if not len(xs):
                continue
            caixas[f'{pasta.name}/{vista}'] = [w, h, int(xs.min()), int(ys.min()), int(xs.max()) + 1, int(ys.max()) + 1]
    fmt = lambda d: ',\n'.join(f"  '{k}': {json.dumps(v).replace(' ', '')}" for k, v in d.items())
    linhas = fmt(caixas)
    SAIDA.write_text(
        '// Gerado por tools/medir_caixas_animacoes.py. Não editar à mão: rode o script após trocar vídeos.\n'
        '// Chave: <pasta>/<vista>. Valor: [larguraQuadro, alturaQuadro, x0, y0, x1, y1] do alfa (união idle+andar).\n'
        f'export const CAIXAS_ANIMACOES = {{\n{linhas},\n}};\n'
        '\n// Só o idle (Refúgio): envelope do repouso, sem o deslocamento do andar.\n'
        f'export const CAIXAS_IDLE = {{\n{fmt(caixas_idle)},\n}};\n', encoding='utf-8')
    print(f'{len(caixas)} caixas em {SAIDA.relative_to(REPO)}')


if __name__ == '__main__':
    main()
