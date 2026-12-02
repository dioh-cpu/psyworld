#!/usr/bin/env python3
"""Gera a arte da Loja de Halloween (fundo, moldura de card e ícones dos itens).

Compõe as artes já existentes do evento (ovos, doces, poções, ticket, moldura de card)
em um conjunto próprio da loja. Saída: assets/confusion/interface/eventos/halloween/loja/.
Uso: python3 tools/gerar_loja_halloween.py
"""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter, ImageEnhance, ImageChops

RAIZ = Path(__file__).resolve().parent.parent
UI = RAIZ / 'assets/confusion/interface'
EV = UI / 'feedback-rodada/eventos'
HW = UI / 'eventos/halloween'
SAIDA = HW / 'loja'
S = 256  # lado dos ícones


def abrir(p):
    return Image.open(p).convert('RGBA')


def recortar(im):
    bb = im.getchannel('A').point(lambda a: 255 if a > 12 else 0).getbbox()
    return im.crop(bb) if bb else im


def caber(im, lado):
    im = recortar(im)
    f = lado / max(im.size)
    return im.resize((max(1, round(im.width * f)), max(1, round(im.height * f))), Image.LANCZOS)


def brilho(cor, raio=0.34, forca=200):
    """Halo radial suave atrás do item."""
    g = Image.new('RGBA', (S, S), (0, 0, 0, 0))
    d = ImageDraw.Draw(g)
    r = int(S * raio)
    d.ellipse((S // 2 - r, S // 2 - r, S // 2 + r, S // 2 + r), fill=cor + (forca,))
    return g.filter(ImageFilter.GaussianBlur(S * 0.11))


def sombra(im, desloc=(0, 6), raio=6, alfa=150):
    a = im.getchannel('A').point(lambda v: v * alfa // 255)
    s = Image.new('RGBA', im.size, (8, 2, 14, 0)); s.putalpha(a)
    base = Image.new('RGBA', (im.width + 40, im.height + 40), (0, 0, 0, 0))
    base.alpha_composite(s, (20 + desloc[0], 20 + desloc[1]))
    return base.filter(ImageFilter.GaussianBlur(raio)), (-20, -20)


def colar(fundo, im, cx, cy, comSombra=True):
    x, y = int(cx - im.width / 2), int(cy - im.height / 2)
    if comSombra:
        s, (ox, oy) = sombra(im)
        fundo.alpha_composite(s, (x + ox, y + oy)) if x + ox >= 0 and y + oy >= 0 else fundo.paste(s, (x + ox, y + oy), s)
    fundo.alpha_composite(im, (max(0, x), max(0, y))) if x >= 0 and y >= 0 else fundo.paste(im, (x, y), im)


def icone(itens, cor=None, forca=190):
    """itens = [(imagem, lado, cx, cy)] desenhados em ordem."""
    c = Image.new('RGBA', (S, S), (0, 0, 0, 0))
    if cor:
        c.alpha_composite(brilho(cor, forca=forca))
    for im, lado, cx, cy in itens:
        colar(c, caber(im, lado), cx, cy)
    return c


def medalhao(conteudo):
    """Aro dourado redondo recortado da moldura do card, com o conteúdo dentro."""
    card = abrir(EV / 'card-moldura-transparente.png')
    cx, cy, r = 145, 160, 142  # aro redondo do canto superior esquerdo (em px da arte 1024×1536)
    aro = card.crop((cx - r, cy - r, cx + r, cy + r))
    m = Image.new('L', aro.size, 0)
    dm = ImageDraw.Draw(m)
    dm.ellipse((r - 120, r - 120, r + 120, r + 120), fill=255)  # aro sem os galhos ao redor
    dm.rectangle((r - 24, 0, r + 24, 2 * r), fill=255); dm.rectangle((0, r - 24, 2 * r, r + 24), fill=255)  # quatro gemas
    m = m.filter(ImageFilter.GaussianBlur(1.5))
    aro.putalpha(ImageChops.multiply(aro.getchannel('A'), m))
    lado = int(S * 0.94)
    aro = aro.resize((lado, lado), Image.LANCZOS)
    c = Image.new('RGBA', (S, S), (0, 0, 0, 0))
    disco = Image.new('RGBA', (S, S), (0, 0, 0, 0))
    ImageDraw.Draw(disco).ellipse((S * .2, S * .2, S * .8, S * .8), fill=(52, 20, 66, 255))
    c.alpha_composite(brilho((168, 85, 247), raio=.40, forca=140))
    c.alpha_composite(disco)
    colar(c, caber(conteudo, int(S * .5)), S // 2, S // 2 + 2)
    c.alpha_composite(aro, ((S - lado) // 2, (S - lado) // 2))
    return c


def selo(c, im, lado=92):
    """Selo pequeno no canto inferior direito (ex.: orbe de reforço, diamante)."""
    colar(c, caber(im, lado), S - lado // 2 - 8, S - lado // 2 - 8)
    return c


def fundo_loja():
    """Fundo do painel: a loja ilustrada escurecida, com vinheta roxa e brilho de vela embaixo."""
    base = abrir(HW / 'loja.webp').convert('RGB').resize((1600, 900), Image.LANCZOS)
    base = ImageEnhance.Brightness(base).enhance(.42)
    base = ImageEnhance.Color(base).enhance(.85).filter(ImageFilter.GaussianBlur(2.2)).convert('RGBA')
    roxo = Image.new('RGBA', base.size, (38, 12, 52, 120))
    base.alpha_composite(roxo)
    v = Image.new('L', base.size, 0)
    ImageDraw.Draw(v).ellipse((-260, -240, 1860, 1140), fill=255)
    v = v.filter(ImageFilter.GaussianBlur(170))
    escuro = Image.new('RGBA', base.size, (14, 6, 22, 255))
    base = Image.composite(base, escuro, v)
    luz = Image.new('RGBA', base.size, (0, 0, 0, 0))
    ImageDraw.Draw(luz).ellipse((300, 640, 1300, 1200), fill=(251, 146, 60, 70))
    base.alpha_composite(luz.filter(ImageFilter.GaussianBlur(120)))
    return base.convert('RGB')


def main():
    SAIDA.mkdir(parents=True, exist_ok=True)
    doces = {n: abrir(EV / f'doces-individuais/{n}.png') for n in ('abobora', 'pirulito', 'caramelo', 'chocolate')}
    ovos = {t: abrir(EV / f'ovos-individuais/halloween/t{t}.png') for t in (1, 2, 3, 4, 5)}
    ouro = abrir(UI / 'kit-v2/recursos/ouro.png')
    orbe = abrir(UI / 'kit-v2/recursos/energia.png')
    diamante = abrir(UI / 'kit-v2/recursos/diamante.png')
    ticket = abrir(HW / 'itens/ticket.webp')
    doce = abrir(HW / 'itens/doce.webp')
    pocoes = {k: abrir(HW / f'itens/pocao_xp_{k}.webp') for k in 'pmg'}
    card = abrir(EV / 'card-moldura-transparente.png')

    out = {
        'ouro': icone([(ouro, 150, 112, 140), (ouro, 118, 168, 112), (doce, 92, 74, 70)], (251, 191, 36)),
        'buff-xp': selo(icone([(pocoes['g'], 196, 120, 124)], (192, 132, 252)), orbe),
        'buff-drop': selo(icone([(doces['chocolate'], 128, 86, 158), (doces['pirulito'], 150, 160, 100), (doces['caramelo'], 120, 92, 74)], (74, 222, 128)), orbe),
        'buff-ouro': selo(icone([(ouro, 176, 116, 128)], (251, 191, 36), forca=230), orbe),
        'icone': medalhao(doces['abobora']),
        'moldura': icone([(card, 210, S // 2, S // 2 - 2), (doces['abobora'], 92, S // 2, S // 2 - 14)], (251, 146, 60)),
        'ticket-torre': selo(icone([(ticket, 214, 124, 124)], (251, 146, 60)), diamante, 82),
        'acelerador': icone([(abrir(UI / 'estrategia/acelerador-15.webp'), 214, S // 2, S // 2)], (250, 204, 21)),
        'materiais': icone([(abrir(UI / 'estrategia/martelo.webp'), 210, S // 2, S // 2)], (217, 119, 6)),
    }
    for t in (1, 2, 3, 4, 5):
        cor = {1: (180, 120, 70), 2: (74, 222, 128), 3: (96, 165, 250), 4: (192, 132, 252), 5: (251, 191, 36)}[t]
        out[f'ovo-t{t}'] = icone([(ovos[t], 222, S // 2, S // 2 + 4)], cor, forca=170 + t * 12)
    for k, nome in (('p', 'pequena'), ('m', 'media'), ('g', 'grande')):
        out[f'pocao-{nome}'] = icone([(pocoes[k], 200 + {'p': -24, 'm': 0, 'g': 16}[k], S // 2, S // 2 + 4)], (239, 68, 68), forca=150)
    for nome, im in out.items():
        im.save(SAIDA / f'{nome}.webp', 'WEBP', quality=88, method=6)
    # Moldura de card da loja (overlay) em resolução de tela
    recortar(card).resize((360, 540), Image.LANCZOS).save(SAIDA / 'card.webp', 'WEBP', quality=90, method=6)
    fundo_loja().save(SAIDA / 'fundo.webp', 'WEBP', quality=82, method=6)
    print(f'{len(out) + 2} arquivos em {SAIDA.relative_to(RAIZ)}')


if __name__ == '__main__':
    main()
