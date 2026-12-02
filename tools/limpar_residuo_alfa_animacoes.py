#!/usr/bin/env python3
"""Zera o resíduo de alfa (sobra do chroma) nos loops de animação dos Oníricos.

Alguns lotes saíram com um retângulo quase transparente (alfa 10–50) em volta
da criatura. O navegador mostra esse véu, e o recorte por alfa enxerga o
retângulo em vez do corpo, então o Onírico aparece pequeno e flutuando.
Uso: python3 tools/limpar_residuo_alfa_animacoes.py ignavor-f2 tatuveludo-f2 calquelon-f2:105
(o número após ':' troca o limiar quando o véu do lote é mais opaco)
Reescreve os .webm (VP9 com alfa) e os .webp animados da pasta, mesma geometria.
"""
from __future__ import annotations

import json
import subprocess
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageSequence

RAIZ = Path(__file__).resolve().parent.parent / 'assets/confusion/animacoes'
LIMIAR = 50  # padrão: alfa abaixo disso vira 0; o corpo das criaturas fica em 255


def limpar(rgba: np.ndarray, limiar: int) -> np.ndarray:
    rgba = rgba.copy()
    rgba[..., 3][rgba[..., 3] < limiar] = 0
    rgba[rgba[..., 3] == 0, :3] = 0
    return rgba


def webm(caminho: Path, limiar: int) -> None:
    info = json.loads(subprocess.run(['ffprobe', '-v', 'error', '-select_streams', 'v:0', '-show_entries',
                                      'stream=width,height,r_frame_rate', '-of', 'json', str(caminho)],
                                     capture_output=True, text=True, check=True).stdout)['streams'][0]
    w, h, fps = info['width'], info['height'], info['r_frame_rate']
    bruto = subprocess.run(['ffmpeg', '-v', 'error', '-c:v', 'libvpx-vp9', '-i', str(caminho), '-f', 'rawvideo',
                            '-pix_fmt', 'rgba', '-'], capture_output=True, check=True).stdout
    quadros = limpar(np.frombuffer(bruto, np.uint8).reshape(-1, h, w, 4), limiar)
    tmp = caminho.with_suffix('.tmp.webm')
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', f'{w}x{h}', '-r', fps,
                    '-i', '-', '-c:v', 'libvpx-vp9', '-pix_fmt', 'yuva420p', '-b:v', '0', '-crf', '32',
                    '-row-mt', '1', '-auto-alt-ref', '0', '-metadata:s:v:0', 'alpha_mode=1', '-an', str(tmp)],
                   input=quadros.tobytes(), check=True)
    tmp.replace(caminho)


def webp(caminho: Path, limiar: int) -> None:
    im = Image.open(caminho)
    quadros, duracoes = [], []
    for q in ImageSequence.Iterator(im):
        quadros.append(Image.fromarray(limpar(np.array(q.convert('RGBA')), limiar)))
        duracoes.append(q.info.get('duration', im.info.get('duration', 83)))
    quadros[0].save(caminho, save_all=True, append_images=quadros[1:], duration=duracoes,
                    loop=im.info.get('loop', 0), lossless=False, quality=88, method=4)


def main(slugs: list[str]) -> int:
    if not slugs:
        print(__doc__)
        return 2
    for arg in slugs:
        slug, _, lim = arg.partition(':')
        limiar = int(lim or LIMIAR)
        pasta = RAIZ / slug
        for arq in sorted(pasta.glob('*.webm')):
            webm(arq, limiar)
            print('webm', arq.relative_to(RAIZ))
        for arq in sorted(pasta.glob('*.webp')):
            webp(arq, limiar)
            print('webp', arq.relative_to(RAIZ))
    return 0


if __name__ == '__main__':
    sys.exit(main(sys.argv[1:]))
