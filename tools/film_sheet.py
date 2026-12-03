"""Lay frames of the finished film out on a sheet.

    ffmpeg -i film.mp4 -vsync 0 -q:v 3 -start_number 0 frames/f_%04d.jpg
    python3 tools/film_sheet.py out.jpg --dir frames --frames 0:164:4 [--crop x0,y0,x1,y1] [--cols 7] [--w 480]
Frame numbers are the film's own (24 a second). Each tile carries its frame number and its time.
"""
import argparse, glob, os
from PIL import Image, ImageDraw, ImageFont

ap = argparse.ArgumentParser()
ap.add_argument('out'); ap.add_argument('--frames', required=True, help='a:b:step or a list a,b,c')
ap.add_argument('--crop'); ap.add_argument('--cols', type=int, default=7); ap.add_argument('--w', type=int, default=480)
ap.add_argument('--dir', required=True, help='folder of frames pulled from the film'); ap.add_argument('--pat', default='f_%04d.jpg')
a = ap.parse_args()
if ':' in a.frames:
    p = [int(x) for x in a.frames.split(':')]; fr = list(range(p[0], p[1], p[2] if len(p) > 2 else 1))
else:
    fr = [int(x) for x in a.frames.split(',')]
box = tuple(int(x) for x in a.crop.split(',')) if a.crop else None
try:
    font = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', 16)
except Exception:
    font = ImageFont.load_default()
tiles = []
for f in fr:
    im = Image.open(os.path.join(a.dir, a.pat % f)).convert('RGB')
    if box: im = im.crop(box)
    h = round(a.w * im.size[1] / im.size[0]); im = im.resize((a.w, h), Image.LANCZOS)
    d = ImageDraw.Draw(im); lab = '%d  %.2fs' % (f, f / 24)
    d.rectangle((0, 0, 8 + d.textlength(lab, font=font), 22), fill=(255, 255, 255)); d.text((4, 2), lab, fill=(200, 0, 0), font=font)
    tiles.append(im)
cols = min(a.cols, len(tiles)); rows = (len(tiles) + cols - 1) // cols
tw, th = tiles[0].size
sheet = Image.new('RGB', (cols * tw, rows * th), 'black')
for n, im in enumerate(tiles): sheet.paste(im, ((n % cols) * tw, (n // cols) * th))
sheet.save(a.out, quality=86)
print(a.out, sheet.size, len(tiles), 'frames')
