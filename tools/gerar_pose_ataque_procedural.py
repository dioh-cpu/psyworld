# Gera pose de ataque procedural a partir da arte de repouso (mesmo quadro, pés na mesma linha, virada para a direita).
import sys
from PIL import Image, ImageChops
def pose(src, dst, sx=1.07, sy=0.95, k=0.16, avanco=0.04):
    im = Image.open(src).convert('RGBA')
    W, H = im.size
    x0, y0, x1, y1 = im.getchannel('A').getbbox()
    w = x1 - x0
    px = x0 + 0.6 * w
    tx = avanco * w
    a, b, c = 1 / sx, k / sx, px + (-tx - k * y1 - px) / sx
    e, f = 1 / sy, y1 - y1 / sy
    corpo = im.transform((W, H), Image.AFFINE, (a, b, c, 0, e, f), resample=Image.BICUBIC)
    out = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    # rastro de movimento: cópias atrás do corpo, mais claras e transparentes
    for i, al in ((3, 0.10), (2, 0.18), (1, 0.30)):
        g = corpo.copy()
        g = ImageChops.offset(g, int(-0.055 * w * i), 0)
        r, gg, bb, aa = g.split()
        aa = aa.point(lambda v: int(v * al))
        lum = Image.merge('RGBA', (r.point(lambda v: v + (255 - v) // 3), gg.point(lambda v: v + (255 - v) // 3), bb.point(lambda v: v + (255 - v) // 3), aa))
        out = Image.alpha_composite(out, lum)
    out = Image.alpha_composite(out, corpo)
    # nada pode vazar abaixo da linha dos pés original
    out.paste((0, 0, 0, 0), (0, y1, W, H))
    out.save(dst, optimize=True)
    return out.getchannel('A').getbbox()
if __name__ == '__main__':
    print(pose(sys.argv[1], sys.argv[2]))
