"""Render the end card of a product video one frame at a time.

    python3 tools/render_end_card.py --out DIR --seconds 3.6 --fps 24 --head "Witch Card" \
        --tag "On the Google Play Store" --brand "No magic. Just math." --look store --head-start 1.9

Writes DIR/e_0000.png, e_0001.png ... at 1920x1080. The card is the one in tools/demo/stage.html. Its
animations (the mascot's flight, the stars) are paused and set to each frame's time before the frame is
taken, so the flight is even from frame to frame however fast this machine draws. A screen recording of
the same card drops frames.
"""
import argparse
import functools
import http.server
import io
import os
import shutil
import socketserver
import sys
import tempfile
import threading

from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
APP = os.environ.get("DEMO_APP", os.path.join(os.path.dirname(ROOT), "which-card"))


class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


def main():
    ap = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    ap.add_argument("--out", required=True, help="folder for the frames")
    ap.add_argument("--seconds", type=float, required=True)
    ap.add_argument("--fps", type=int, default=24)
    ap.add_argument("--head", help="the big line (the web address if left out)")
    ap.add_argument("--tag", help="the line under it")
    ap.add_argument("--brand", help="the small line at the bottom")
    ap.add_argument("--look", help='"store" sets two short lines large')
    ap.add_argument("--head-start", type=float, default=0, help="seconds of the mascot's flight already behind her on the first frame")
    ap.add_argument("--tag-at", type=float, default=0, help="seconds after the first frame that the second line comes in (0: there from the start)")
    args = ap.parse_args()

    from playwright.sync_api import sync_playwright

    work = tempfile.mkdtemp(prefix="wc-end-")
    os.symlink(APP, os.path.join(work, "app"))
    shutil.copy(os.path.join(ROOT, "tools", "demo", "stage.html"), os.path.join(work, "stage.html"))
    socketserver.TCPServer.allow_reuse_address = True
    srv = socketserver.TCPServer(("127.0.0.1", 0), functools.partial(Quiet, directory=work))
    base = "http://127.0.0.1:%d/" % srv.server_address[1]
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    os.makedirs(args.out, exist_ok=True)

    with sync_playwright() as pw:
        browser = pw.chromium.launch()
        page = browser.new_page(viewport={"width": 1920, "height": 1080}, device_scale_factor=2)
        page.goto(base + "stage.html", wait_until="networkidle")
        page.evaluate("document.fonts.ready")
        page.wait_for_timeout(400)
        page.evaluate("([head, tag, start, brand, look, tagAt]) => { stage.begin(); stage.end(head || undefined, tag === null ? undefined : tag, start, brand === null ? undefined : brand, look || undefined, tagAt || undefined); }",
                      [args.head, args.tag, args.head_start, args.brand, args.look, args.tag_at])
        page.wait_for_timeout(100)
        # Take the clock away from the page: fades are finished at once, everything else is paused and
        # will be set by hand.
        held = page.evaluate("""() => {
            window.__held = [];
            for (const a of document.getAnimations()) {
                if (a instanceof CSSTransition) { a.finish(); continue; }
                a.pause();
                const name = a.animationName || '';
                // the flight and the second line count from the card's first frame; the stars carry on from wherever they were
                window.__held.push([a, (name.indexOf('fly') === 0 || name.indexOf('end') === 0) ? 0 : a.currentTime]);
            }
            return window.__held.length;
        }""")
        n = int(round(args.seconds * args.fps))
        for i in range(n):
            page.evaluate("(t) => { for (const [a, base] of window.__held) a.currentTime = base + t * 1000; }", i / args.fps)
            shot = Image.open(io.BytesIO(page.screenshot(type="png"))).convert("RGB")
            shot.resize((1920, 1080), Image.LANCZOS).save(os.path.join(args.out, "e_%04d.png" % i))
        browser.close()
    srv.shutdown()
    shutil.rmtree(work, ignore_errors=True)
    print("wrote %d frames to %s (%d animations held)" % (n, args.out, held))
    return 0


if __name__ == "__main__":
    sys.exit(main())
