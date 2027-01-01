# The BetterPS5 background: light-<colour>.png are the dark pictures, beam.png one white ray of light. look.js colours the ray, shows it a few times and moves it.
import math, os, random, re
from PIL import Image

here = os.path.dirname(os.path.abspath(__file__))


def colours():
    """The colours are in look.js, once."""
    with open(os.path.join(here, 'look.js')) as f:
        found = re.findall(r'^    \["(\w+)", "[\w ]+", "#(\w{6})"\]', f.read(), re.M)
    return [(name, tuple(int(code[i:i + 2], 16) for i in (0, 2, 4))) for name, code in found]


def base(light, w=640, h=360):
    random.seed(5)
    deep = [(c / 255) ** 1.5 for c in light]
    full = math.sqrt(0.2126 * deep[0] ** 2.2 + 0.7152 * deep[1] ** 2.2 + 0.0722 * deep[2] ** 2.2)
    deep = [c * min(1, (0.36 / full) ** 0.5) for c in deep]  # green looks far brighter than blue: all about as dark, for the white text
    im, out = Image.new('RGB', (w, h)), []
    for j in range(h):
        for i in range(w):
            x, y = i * 1920 / w, j * 1080 / h
            top = math.exp(-(math.hypot((x - 230) / 760, (y + 120) / 620) ** 1.5))
            floor = math.exp(-(((x - 380) / 1050) ** 2 + ((y - 1010) / 190) ** 2))
            side = math.exp(-(((x - 1920) / 900) ** 2 + ((y - 300) / 700) ** 2))
            grain = random.random()  # or the soft gradients show as steps
            out.append(tuple(int(5 + c * (14 + 78 * top + 46 * floor + 14 * side) + grain) for c in deep))
    im.putdata(out)
    return im


def beam(n=640):
    random.seed(5)
    im, out, half = Image.new('RGBA', (n, n)), [], n / 2
    for j in range(n):
        for i in range(n):
            x, y = (i - half) / half, (j - half) / half
            far, turn = math.hypot(x, y), math.atan2(x, y)  # 0 is straight down
            light = math.exp(-(turn / 0.17) ** 2) * min(1, far / 0.1) * max(0, 1 - far) ** 1.4
            out.append((255, 255, 255, min(255, int(165 * light + random.random())) if light > 0.002 else 0))
    im.putdata(out)
    return im


if __name__ == '__main__':
    for name, light in colours():
        base(light).save(os.path.join(here, 'light-' + name + '.png'), optimize=True)
    beam().save(os.path.join(here, 'beam.png'), optimize=True)
