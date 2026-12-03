"""Render an animated shot of the skit to a video, one drawn frame at a time.

    python3 render_anim.py k2 5.0667 out.mp4          # shot, seconds, file (30 frames a second)
    python3 render_anim.py k2 5.0667 out.mp4 --frames dir   # also keep the frames as PNG files
"""
import os
import subprocess
import sys
from playwright.sync_api import sync_playwright

HERE = os.path.dirname(os.path.abspath(__file__))
FPS = 30


def main():
    shot, seconds, out = sys.argv[1], float(sys.argv[2]), sys.argv[3]
    keep = sys.argv[5] if len(sys.argv) > 5 and sys.argv[4] == '--frames' else None
    if keep:
        os.makedirs(keep, exist_ok=True)
    n = int(round(seconds * FPS))
    enc = subprocess.Popen(['ffmpeg', '-y', '-hide_banner', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', str(FPS), '-c:v', 'png', '-i', '-',
                            '-c:v', 'libx264', '-preset', 'medium', '-crf', '16', '-pix_fmt', 'yuv420p', '-r', str(FPS), '-an', out], stdin=subprocess.PIPE)
    with sync_playwright() as p:
        b = p.chromium.launch()
        pg = b.new_page(viewport={'width': 1920, 'height': 1080})
        errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.goto('file://' + os.path.join(HERE, 'anim.html'))
        for i in range(n):
            pg.evaluate('([s, t]) => drawShot(s, t)', [shot, i / FPS])
            png = pg.screenshot(type='png')
            enc.stdin.write(png)
            if keep:
                with open(os.path.join(keep, 'f_%04d.png' % i), 'wb') as f:
                    f.write(png)
        b.close()
    enc.stdin.close()
    enc.wait()
    if errs:
        print('page errors:', errs[:3])
        return 1
    print('wrote', out, n, 'frames')
    return 0


if __name__ == '__main__':
    sys.exit(main())
