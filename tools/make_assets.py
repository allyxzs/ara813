#!/usr/bin/env python3
"""Gera assets/print.png e assets/demo.gif (820x460) do ARA 813.

Cena: a prancheta do desenhista — folha Bristol pautada de azul com a
página 1 da demo desenhada (quadros, balões, BOMM!), régua T, lápis e
potinho de nanquim. O GIF anima o lápis contornando o quadro de
destaque e a onomatopeia surgindo. Só PIL, determinístico.
"""
import os

from PIL import Image, ImageDraw, ImageFont

RAIZ = os.path.join(os.path.dirname(__file__), "..")
LARG, ALT = 820, 460

FONTES = ["/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf",
          "/usr/share/fonts/truetype/dejavu/DejaVuSerif-Bold.ttf"]
FONTES_REG = ["/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf",
              "/usr/share/fonts/truetype/dejavu/DejaVuSerif.ttf"]


def fonte(tamanho, negrito=True):
    for caminho in FONTES if negrito else FONTES_REG:
        if os.path.exists(caminho):
            return ImageFont.truetype(caminho, tamanho)
    return ImageFont.load_default()


def balao(d, cx, cy, rx, ry, linhas, tracejado=False):
    if tracejado:
        for passo in range(0, 360, 18):
            import math
            a1, a2 = math.radians(passo), math.radians(passo + 10)
            d.line([cx + rx * math.cos(a1), cy + ry * math.sin(a1),
                    cx + rx * math.cos(a2), cy + ry * math.sin(a2)],
                   fill=(26, 26, 26), width=2)
        d.ellipse([cx - rx, cy - ry, cx + rx, cy + ry], fill=(255, 255, 255))
        for passo in range(0, 360, 18):
            import math
            a1, a2 = math.radians(passo), math.radians(passo + 10)
            d.line([cx + rx * math.cos(a1), cy + ry * math.sin(a1),
                    cx + rx * math.cos(a2), cy + ry * math.sin(a2)],
                   fill=(26, 26, 26), width=2)
    else:
        d.ellipse([cx - rx, cy - ry, cx + rx, cy + ry],
                  fill=(255, 255, 255), outline=(26, 26, 26), width=2)
        d.polygon([(cx - 8, cy + ry - 3), (cx + 12, cy + ry - 6), (cx + 26, cy + ry + 26)],
                  fill=(255, 255, 255), outline=(26, 26, 26))
        d.ellipse([cx - rx, cy - ry, cx + rx, cy + ry], outline=(26, 26, 26), width=2)
    for i, linha in enumerate(linhas):
        d.text((cx, cy + (i - (len(linhas) - 1) / 2) * 15), linha,
               font=fonte(10, False), fill=(26, 26, 26), anchor="mm")


def cena(quadro=11, total=12):
    img = Image.new("RGB", (LARG, ALT), (125, 87, 48))
    d = ImageDraw.Draw(img)
    # tábuas da prancheta
    for x in range(0, LARG, 110):
        d.rectangle([x, 0, x + 108, ALT], fill=(138, 98, 56) if (x // 110) % 2 else (128, 90, 50))
        d.line([x + 109, 0, x + 109, ALT], fill=(100, 68, 36), width=2)
    # régua T
    d.rectangle([18, 60, 46, 430], fill=(196, 172, 124), outline=(138, 118, 72), width=2)
    d.rectangle([8, 34, 102, 64], fill=(217, 201, 163), outline=(138, 118, 72), width=2)
    for y in range(84, 424, 24):
        d.line([32, y, 44, y], fill=(138, 118, 72), width=1)
    # folha Bristol pautada de azul
    d.rectangle([70, 22, 560, 438], fill=(253, 250, 242), outline=(180, 168, 140), width=2)
    for x in range(70, 561, 26):
        d.line([x, 22, x, 438], fill=(214, 228, 246))
    for y in range(22, 439, 26):
        d.line([70, y, 560, y], fill=(214, 228, 246))
    d.text((92, 36), "ARA 813 · QUADRINHOS", font=fonte(19), fill=(28, 61, 110))
    d.text((92, 60), "página 1 da demo · 4 quadros · 8 balões · 5,9 palavras/balão",
           font=fonte(11, False), fill=(92, 85, 70))

    # página desenhada (layout real: destaque, par, largura total)
    px, py, pw = 96, 84, 438
    paineis = [(px, py, pw, 128), (px, py + 138, 214, 96),
               (px + 224, py + 138, 214, 96), (px, py + 244, pw, 88)]
    progresso = quadro / (total - 1) if total > 1 else 1
    for i, (x, y, l, a) in enumerate(paineis):
        d.rectangle([x, y, x + l, y + a], fill=(255, 255, 255),
                    outline=(26, 26, 26), width=3)
        d.ellipse([x + 6, y + 6, x + 26, y + 26], fill=(26, 26, 26))
        d.text((x + 16, y + 16), str(i + 1), font=fonte(12),
               fill=(255, 255, 255), anchor="mm")
    # quadro 1: narração + BOMM! (surge no fim do GIF)
    d.rectangle([px + 34, py + 10, px + 300, py + 38], fill=(253, 243, 200),
                outline=(26, 26, 26), width=2)
    d.text((px + 44, py + 24), "Naquela manhã, a neblina guardava um segredo.",
           font=fonte(11, False), fill=(26, 26, 26), anchor="lm")
    if quadro >= 7:
        escala = min(1.0, (quadro - 6) / 3)
        tamanho = int(20 + 26 * escala)
        d.text((px + pw - 96, py + 82), "BOMM!", font=fonte(tamanho),
               fill=(176, 58, 46), anchor="mm", stroke_width=1, stroke_fill=(26, 26, 26))
    d.text((px + 12, py + 112), "a cidade acorda sob neblina, sino ao fundo",
           font=fonte(10, False), fill=(122, 114, 100))
    # quadro 2: fala + pensamento
    balao(d, px + 92, py + 168, 78, 24, ["Você ouviu isso também?"])
    balao(d, px + 128, py + 214, 70, 20, ["Não era só o sino..."], tracejado=True)
    # quadro 3: fala + SKREEE
    balao(d, px + 224 + 92, py + 168, 80, 24, ["Ouvi. E não veio da torre."])
    d.text((px + 224 + 150, py + 216), "SKREEE", font=fonte(19),
           fill=(176, 58, 46), anchor="mm", stroke_width=1, stroke_fill=(26, 26, 26))
    # quadro 4: duas falas
    balao(d, px + 108, py + 276, 96, 24, ["Então a gente segue as pegadas."])
    balao(d, px + pw - 118, py + 276, 104, 24,
          ["Eu levo a lanterna.", "Você leva a coragem."])

    # lápis animado contornando o quadro de destaque
    perimetro = 2 * (pw + 128)
    dist = progresso * perimetro
    if dist < pw:
        lx, ly = px + dist, py
    elif dist < pw + 128:
        lx, ly = px + pw, py + (dist - pw)
    elif dist < 2 * pw + 128:
        lx, ly = px + pw - (dist - pw - 128), py + 128
    else:
        lx, ly = px, py + 128 - (dist - 2 * pw - 128)
    if quadro < total - 1:
        d.line([lx, ly, lx + 52, ly - 44], fill=(232, 177, 58), width=9)
        d.polygon([(lx, ly), (lx + 14, ly - 12), (lx + 4, ly + 4)], fill=(51, 51, 51))
    # lápis e nanquim parados à direita
    d.line([600, 430, 760, 372], fill=(232, 177, 58), width=11)
    d.polygon([(600, 430), (622, 418), (612, 438)], fill=(51, 51, 51))
    d.rectangle([712, 96, 772, 168], fill=(22, 22, 22), outline=(0, 0, 0), width=2)
    d.rectangle([724, 78, 760, 96], fill=(43, 43, 43))
    d.text((742, 132), "NANQUIM", font=fonte(11), fill=(243, 233, 210), anchor="mm")
    # ficha de estatísticas ao lado
    d.rectangle([588, 196, 796, 308], fill=(253, 246, 224), outline=(179, 155, 98), width=2)
    d.text((602, 208), "LETTERING DA DEMO", font=fonte(13), fill=(59, 42, 24))
    for i, linha in enumerate(["2 páginas · 6 quadros", "8 balões · 47 palavras",
                               "5,9 palavras por balão", "balões lotados: nenhum"]):
        d.text((602, 234 + i * 19), linha, font=fonte(12, False), fill=(90, 70, 45))
    d.text((588, 330), "Do roteiro ao balão,", font=fonte(15), fill=(253, 250, 242))
    d.text((588, 352), "sem sair da máquina.", font=fonte(15), fill=(253, 250, 242))
    return img


def main():
    assets = os.path.join(RAIZ, "assets")
    os.makedirs(assets, exist_ok=True)
    cena(11, 12).save(os.path.join(assets, "print.png"))
    quadros = [cena(i, 12) for i in range(12)]
    quadros[0].save(os.path.join(assets, "demo.gif"), save_all=True,
                    append_images=quadros[1:], duration=150, loop=0)
    print("assets/print.png e assets/demo.gif gerados (820x460, 12 quadros)")


if __name__ == "__main__":
    main()
