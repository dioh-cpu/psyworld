#!/usr/bin/env python3
"""Prepara as artes de suprema por elemento (lote 10 do Flow) a partir dos zips do usuário já extraídos.

Para cada par de tools/supremas_elementais_mapa.json:
- recodifica o vídeo (H.264 640x360, CRF 26, faststart, AAC 96k) em assets/confusion/interface/vfx/flow-lote-10/<slug>.mp4;
- gera o ícone quadrado (192x192 WebP) a partir da imagem gêmea, recortado no miolo aceso;
- mede a caixa do efeito (pixels acesos em >= 20% dos quadros, percentis 2-98) e o pico de brilho (impacto).
Escreve as medidas em tools/supremas_elementais_medidas.json (lidas à mão para regiao1-supremas-elementais.js
e regiao1-vfx-caixas.js).
Uso: python3 tools/processar_supremas_elementais.py <pasta com os zips extraídos>
"""
from __future__ import annotations

import json
import subprocess
import sys
from pathlib import Path

import numpy as np
from PIL import Image

REPO = Path(__file__).resolve().parent.parent
MAPA = REPO / 'tools/supremas_elementais_mapa.json'
SAIDA = REPO / 'assets/confusion/interface/vfx/flow-lote-10'
MEDIDAS = REPO / 'tools/supremas_elementais_medidas.json'
W, H = 320, 180  # resolução da medição


def achar(raiz: Path, sufixo: str, ext: str) -> Path:
    achados = sorted(raiz.rglob(f'*_{sufixo}.{ext}'))
    if len(achados) != 1:
        raise SystemExit(f'esperado 1 arquivo *_{sufixo}.{ext}, achei {len(achados)}')
    return achados[0]


def caixa(video: Path) -> list[float]:
    bruto = subprocess.run(['ffmpeg', '-v', 'error', '-i', str(video), '-vf', f'scale={W}:{H}', '-f', 'rawvideo', '-pix_fmt', 'gray', '-'],
                           capture_output=True, check=True).stdout
    q = np.frombuffer(bruto, np.uint8).reshape(-1, H, W)
    aceso = (q > 40).mean(0) >= 0.2
    ys, xs = np.nonzero(aceso)
    if not len(xs):
        return [0.2, 0.1, 0.8, 0.9]
    x0, x1 = np.percentile(xs, [2, 98]); y0, y1 = np.percentile(ys, [2, 98])
    return [round(float(x0) / W, 3), round(float(y0) / H, 3), round(float(x1 + 1) / W, 3), round(float(y1 + 1) / H, 3)]


def impacto(video: Path) -> int:
    """Os clipes já começam acesos (loops de 3 s): o impacto é o pico de brilho entre 0,8 e 1,8 s; sem pico claro, 1,0 s."""
    bruto = subprocess.run(['ffmpeg', '-v', 'error', '-i', str(video), '-vf', 'scale=160:90,fps=10', '-f', 'rawvideo', '-pix_fmt', 'gray', '-'],
                           capture_output=True, check=True).stdout
    q = np.frombuffer(bruto, np.uint8).reshape(-1, 90, 160).mean((1, 2))
    janela = q[8:19]
    if len(janela) and janela.max() - janela.min() > 6:
        return int((8 + int(np.argmax(janela))) * 100)
    return 1000


def duracao(video: Path) -> int:
    s = subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', str(video)], capture_output=True, text=True, check=True).stdout
    return int(float(s) * 1000)


def icone(img: Path, destino: Path) -> None:
    im = Image.open(img).convert('RGB')
    g = np.asarray(im.convert('L'), np.float32)
    ys, xs = np.nonzero(g > 60)
    cx, cy = (np.percentile(xs, [5, 95]).mean(), np.percentile(ys, [5, 95]).mean()) if len(xs) else (im.width / 2, im.height / 2)
    lado = min(im.height, int(max(np.percentile(xs, 95) - np.percentile(xs, 5), np.percentile(ys, 95) - np.percentile(ys, 5)) * 1.08) if len(xs) else im.height)
    x0 = int(min(max(cx - lado / 2, 0), im.width - lado)); y0 = int(min(max(cy - lado / 2, 0), im.height - lado))
    im.crop((x0, y0, x0 + lado, y0 + lado)).resize((192, 192), Image.LANCZOS).save(destino, 'WEBP', quality=86, method=6)


def main() -> None:
    if len(sys.argv) != 2:
        raise SystemExit(__doc__)
    raiz = Path(sys.argv[1])
    SAIDA.mkdir(parents=True, exist_ok=True)
    artes = json.loads(MAPA.read_text())['artes']
    medidas = {}
    for slug, (vid, img) in artes.items():
        origem = achar(raiz, vid, 'mp4')
        mp4 = SAIDA / f'{slug}.mp4'
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', str(origem), '-c:v', 'libx264', '-preset', 'slow', '-crf', '26', '-pix_fmt', 'yuv420p',
                        '-vf', 'scale=640:360', '-movflags', '+faststart', '-c:a', 'aac', '-b:a', '96k', str(mp4)], check=True)
        icone(achar(raiz, img, 'jpg'), SAIDA / f'{slug}.webp')
        medidas[slug] = {'caixa': caixa(mp4), 'impactoMs': impacto(mp4), 'duracaoMs': duracao(mp4)}
        print(slug, medidas[slug])
    MEDIDAS.write_text(json.dumps(medidas, indent=1, ensure_ascii=False) + '\n')


if __name__ == '__main__':
    main()
