"""Sintetiza os 19 loops originais do Idle, sem amostras externas.

Reprodução: python3 tools/gerar-ambientes-idle.py  (NumPy + FFmpeg).
As texturas são periódicas: o último frame precede o primeiro sem corte ou silêncio.
"""
from pathlib import Path
import subprocess

import numpy as np

TAXA = 24000
SEGUNDOS = 12
N = TAXA * SEGUNDOS
T = np.arange(N) / N

# Leito grave, textura, modulações e eventos curtos. Frequências em Hz.
PERFIS = {
    "fogo": ((65, 230), (930, 3800), 0.63, 0.47, (), (54, 0.035)),
    "agua": ((80, 410), (460, 3100), 0.52, 0.31, (), (33, 0.14)),
    "planta": ((160, 560), (850, 5100), 0.62, 0.34, (1560, 2180), (16, 0.22)),
    "terra": ((37, 135), (280, 1420), 0.58, 0.28, (), (13, 0.25)),
    "luz": ((105, 460), (1080, 3850), 0.45, 0.20, (392, 587, 784), (8, 0.62)),
    "trevas": ((34, 105), (210, 790), 0.47, 0.25, (52, 71), (7, 0.55)),
    "neutro": ((110, 330), (400, 2180), 0.48, 0.23, (), (8, 0.20)),
    "lutador": ((52, 165), (280, 2040), 0.52, 0.28, (), (18, 0.09)),
    "voador": ((125, 490), (550, 2470), 0.73, 0.42, (), (7, 0.43)),
    "veneno": ((54, 255), (500, 1920), 0.57, 0.31, (137,), (24, 0.17)),
    "psiquico": ((74, 320), (500, 1520), 0.53, 0.20, (164, 246, 370), (8, 0.48)),
    "inseto": ((145, 440), (1580, 5700), 0.60, 0.40, (2440, 3090), (35, 0.065)),
    "pedra": ((45, 145), (740, 2780), 0.52, 0.23, (), (19, 0.11)),
    "fantasma": ((61, 190), (430, 1300), 0.67, 0.24, (93, 146), (8, 0.47)),
    "eletrico": ((62, 185), (1840, 5500), 0.54, 0.28, (60, 120), (39, 0.028)),
    "gelo": ((170, 590), (1020, 4450), 0.53, 0.34, (1090, 1680), (14, 0.30)),
    "dragao": ((35, 137), (260, 950), 0.72, 0.35, (48, 97), (10, 0.38)),
    "aco": ((97, 280), (770, 3040), 0.53, 0.22, (214, 343, 574), (11, 0.19)),
    "fada": ((130, 480), (1250, 4180), 0.49, 0.21, (523, 659, 1047), (13, 0.36)),
}


def onda(ciclos, fase=0):
    return np.sin(2 * np.pi * (ciclos * T + fase))


def faixa(rng, limites):
    freq = np.fft.rfftfreq(N, 1 / TAXA)
    baixo, alto = limites
    centro = np.sqrt(baixo * alto)
    largura = np.log(alto / baixo) / 2
    pesos = np.exp(-0.5 * (np.log(np.maximum(freq, 1) / centro) / largura) ** 2)
    pesos[0] = 0
    sinal = np.fft.irfft(np.fft.rfft(rng.standard_normal(N)) * pesos, N)
    return sinal / sinal.std()


def criar_loop(perfil, semente):
    grave, agudo, leito, brilho, notas, (qtd, duracao) = perfil
    rng = np.random.default_rng(semente)
    baixo, alto = faixa(rng, grave), faixa(rng, agudo)
    brisa = 0.68 + 0.21 * onda(2, rng.random()) + 0.11 * onda(5, rng.random())
    pulso = 0.73 + 0.27 * onda(7, rng.random())
    eventos = np.zeros(N)
    for pos in rng.random(qtd):
        dist = ((T - pos + 0.5) % 1 - 0.5) * SEGUNDOS
        eventos += rng.uniform(0.12, 0.53) * np.exp(-0.5 * (dist / duracao) ** 2)
    som = leito * brisa * baixo + brilho * pulso * alto + eventos * (0.33 * baixo + 0.48 * alto)
    for n, nota in enumerate(notas, start=1):
        vibrato = 0.025 * onda(4 + n, rng.random())
        som += (0.13 + 0.19 * (0.5 + 0.5 * onda(n + 2, rng.random())) + 0.11 * eventos) * (
            np.sin(2 * np.pi * (round(nota * SEGUNDOS) * T + vibrato + rng.random()))
        )
    som -= som.mean()
    # RMS baixo e headroom para não competir com os efeitos de combate.
    som *= min(0.062 / som.std(), 0.36 / np.max(np.abs(som)))
    pcm = np.rint(som * 32767).astype("<i2")
    inteiros = pcm.astype(np.int32)
    saltos = np.abs(inteiros - np.roll(inteiros, 1))
    if saltos[0] > np.quantile(saltos, 0.98):
        # Muda apenas o ponto de início. O conteúdo periódico continua intacto.
        corte = int(np.argmin(np.abs(inteiros) + 4 * saltos))
        pcm = np.roll(pcm, -corte)
    return pcm


if __name__ == "__main__":
    pasta = Path(__file__).resolve().parents[1] / "assets/confusion/interface/idle-ambientes"
    pasta.mkdir(parents=True, exist_ok=True)
    for indice, (id_area, perfil) in enumerate(PERFIS.items()):
        pcm = criar_loop(perfil, 4120 + indice)
        subprocess.run(
            ["ffmpeg", "-nostdin", "-v", "error", "-y", "-f", "s16le", "-ar", str(TAXA),
             "-ac", "1", "-i", "pipe:0", "-c:a", "flac", "-map_metadata", "-1",
             "-compression_level", "8", str(pasta / f"{id_area}.flac")],
            input=pcm.tobytes(), check=True,
        )
