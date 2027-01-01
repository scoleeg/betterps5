from PIL import Image, ImageDraw
im = Image.new('RGBA', (256, 256)); d = ImageDraw.Draw(im); w = (255, 255, 255, 255)
for x in (76, 180):  # two plus signs
    d.rounded_rectangle((x - 44, 116, x + 44, 140), 8, w); d.rounded_rectangle((x - 12, 84, x + 12, 172), 8, w)
im.resize((64, 64), Image.LANCZOS).save('icon.png')
