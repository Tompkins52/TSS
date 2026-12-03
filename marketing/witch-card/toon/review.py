"""Render shots and lay their frames out on sheets for checking.

    python3 review.py <out dir> k1:6.8333 k3:8.5667     # shot:seconds; writes <shot>.mp4, frames and <shot>_sheet.jpg (every 6th frame)
"""
import glob
import os
import subprocess
import sys
from PIL import Image, ImageDraw

HERE = os.path.dirname(os.path.abspath(__file__))


def sheet(frames, idx, out, cols, w, crop=None):
    ims = []
    for i in idx:
        im = Image.open(frames[i]).convert('RGB')
        if crop:
            im = im.crop(crop)
        im = im.resize((w, int(im.size[1] * w / im.size[0])), Image.LANCZOS)
        d = ImageDraw.Draw(im)
        d.rectangle((0, 0, 44, 13), fill=(0, 0, 0))
        d.text((3, 1), '%.2f' % (i / 30), fill=(255, 255, 255))
        ims.append(im)
    ww, hh = ims[0].size
    rows = (len(ims) + cols - 1) // cols
    sh = Image.new('RGB', (ww * cols, hh * rows), 'white')
    for j, im in enumerate(ims):
        sh.paste(im, ((j % cols) * ww, (j // cols) * hh))
    sh.save(out, quality=82)
    print(out, len(ims), sh.size)


if __name__ == '__main__':
    out = sys.argv[1]
    os.makedirs(out, exist_ok=True)
    for spec in sys.argv[2:]:
        shot, secs = spec.split(':')
        fdir = os.path.join(out, shot + 'f')
        for f in glob.glob(fdir + '/*.png'):
            os.remove(f)
        subprocess.run([sys.executable, os.path.join(HERE, 'render_anim.py'), shot, secs, os.path.join(out, shot + '.mp4'), '--frames', fdir], check=True)
        frames = sorted(glob.glob(fdir + '/f_*.png'))
        sheet(frames, list(range(0, len(frames), 6)), os.path.join(out, shot + '_sheet.jpg'), 7, 440)
    # close looks asked for as  name=shot:first:last:step:x0,y0,x1,y1:cols:width
    for spec in os.environ.get('CLOSE', '').split():
        name, rest = spec.split('=')
        shot, a, b, st, box, cols, w = rest.split(':')
        frames = sorted(glob.glob(os.path.join(out, shot + 'f', 'f_*.png')))
        sheet(frames, list(range(int(a), min(int(b), len(frames)), int(st))), os.path.join(out, name + '.jpg'), int(cols), int(w), tuple(int(v) for v in box.split(',')))
