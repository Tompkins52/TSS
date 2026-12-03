"""Pull a generated clip apart for checking: every frame, whole-frame sheets, close-up sheets, and a stillness report.

    python3 check_clip.py clip.mp4 outdir [--close x0,y0,x1,y1] [--still name=x0,y0,x1,y1 ...]
"""
import glob, json, os, subprocess, sys
from PIL import Image, ImageChops, ImageDraw

clip, out = sys.argv[1], sys.argv[2]
close, stills = None, []
a = sys.argv[3:]
while a:
    k = a.pop(0)
    if k == '--close': close = tuple(int(v) for v in a.pop(0).split(','))
    elif k == '--still':
        while a and not a[0].startswith('--'):
            n, b = a.pop(0).split('='); stills.append((n, tuple(int(v) for v in b.split(','))))
os.makedirs(out + '/f', exist_ok=True)
for f in glob.glob(out + '/f/*.png'): os.remove(f)
info = json.loads(subprocess.check_output(['ffprobe', '-v', 'error', '-show_streams', '-show_format', '-of', 'json', clip]))
for s in info['streams']:
    print(s['codec_type'], s.get('codec_name'), s.get('width'), s.get('height'), s.get('r_frame_rate'), s.get('nb_frames'), s.get('sample_rate'), 'dur', s.get('duration'))
subprocess.check_call(['ffmpeg', '-hide_banner', '-loglevel', 'error', '-i', clip, '-vsync', '0', out + '/f/f_%04d.png'])
frames = sorted(glob.glob(out + '/f/f_*.png')); print(len(frames), 'frames')

def sheet(idx, name, cols, w, crop=None):
    ims = []
    for i in idx:
        im = Image.open(frames[i]).convert('RGB')
        if crop: im = im.crop(crop)
        im = im.resize((w, int(im.size[1] * w / im.size[0])), Image.LANCZOS)
        d = ImageDraw.Draw(im); d.rectangle((0, 0, 30, 12), fill=(0, 0, 0)); d.text((2, 1), '%d' % i, fill=(255, 255, 255)); ims.append(im)
    ww, hh = ims[0].size; rows = (len(ims) + cols - 1) // cols
    sh = Image.new('RGB', (ww * cols + (cols - 1) * 2, hh * rows + (rows - 1) * 2), 'white')
    for j, im in enumerate(ims): sh.paste(im, ((j % cols) * (ww + 2), (j // cols) * (hh + 2)))
    sh.save(os.path.join(out, name), quality=85); print(name, len(ims), sh.size)

n = len(frames)
sheet(list(range(0, n, 4)), 'whole.jpg', 6, 330)
if close:
    per = 40
    for k in range(0, n, per):
        sheet(list(range(k, min(n, k + per))), 'close_%d.jpg' % (k // per), 10, 198, close)
first = Image.open(frames[0]).convert('RGB')
for name, box in stills:
    worst = (0, 0)
    for i in range(n):
        d = ImageChops.difference(first.crop(box), Image.open(frames[i]).convert('RGB').crop(box)).convert('L')
        h = d.histogram(); changed = sum(h[40:]) / float(sum(h))
        if changed > worst[0]: worst = (changed, i)
    print('still check %-10s worst frame %3d: %.1f%% of the area changed' % (name, worst[1], 100 * worst[0]))
