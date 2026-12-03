"""Record the Google Play cut of the Witch Card video: the app from the first seconds, no price,
no web address, no "no app store".

The real app plays in the phone frame of tools/demo/stage.html (the same stage as the site video's
demo) and is taken through five short scenes with a caption beside each. No sound: the first 30
seconds of a listing video play muted, so the captions carry it.

    python3 tools/record_play_cut.py                 # writes marketing/witch-card/play-cut.mp4
"""
import argparse
import functools
import http.server
import json
import os
import shutil
import socketserver
import subprocess
import sys
import tempfile
import threading
import time

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, "tools"))
from refresh_screens import WC_SEED, WC_WALLET  # noqa: E402

APP = os.environ.get("DEMO_APP", os.path.join(os.path.dirname(ROOT), "which-card"))
HERE = {"latitude": 42.0372, "longitude": -88.2812, "accuracy": 12}
PLACES = {"elements": [{"type": "way", "center": {"lat": 42.0373, "lon": -88.2810}, "tags": {"name": "Jewel-Osco", "brand": "Jewel-Osco", "shop": "supermarket"}}]}
# The second stop, a gas station about a kilometer up the road.
GAS_HERE = {"latitude": 42.0461, "longitude": -88.2812, "accuracy": 10}
GAS_PLACES = {"elements": [{"type": "node", "lat": 42.0462, "lon": -88.2811, "tags": {"name": "Shell", "brand": "Shell", "amenity": "fuel"}}]}

# A soft ring where the finger lands, so a change on screen is seen to follow a tap.
TAP_CSS = """.demo-tap { position: fixed; z-index: 99999; width: 60px; height: 60px; margin: -30px 0 0 -30px; border-radius: 50%;
  background: rgba(92, 52, 150, .26); border: 2px solid rgba(92, 52, 150, .6); pointer-events: none; animation: demotap .6s ease-out forwards; }
@keyframes demotap { from { transform: scale(.45); opacity: 1; } 70% { opacity: .9; } to { transform: scale(1.2); opacity: 0; } }"""
TAP_JS = """([x, y]) => { const d = document.createElement('div'); d.className = 'demo-tap'; d.style.left = x + 'px'; d.style.top = y + 'px';
  document.body.appendChild(d); setTimeout(() => d.remove(), 700); }"""


class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


def main():
    ap = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    ap.add_argument("--out", default=os.path.join(ROOT, "marketing", "witch-card", "play-cut.mp4"))
    ap.add_argument("--scale", type=float, default=2.0, help="device scale factor while recording (2 keeps text crisp)")
    args = ap.parse_args()

    from playwright.sync_api import sync_playwright

    work = tempfile.mkdtemp(prefix="wc-play-")
    os.symlink(APP, os.path.join(work, "app"))
    shutil.copy(os.path.join(ROOT, "tools", "demo", "stage.html"), os.path.join(work, "stage.html"))
    socketserver.TCPServer.allow_reuse_address = True
    srv = socketserver.TCPServer(("127.0.0.1", 0), functools.partial(Quiet, directory=work))
    base = "http://127.0.0.1:%d/" % srv.server_address[1]
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    vids = tempfile.mkdtemp(prefix="wc-vid-")
    notes = []

    with sync_playwright() as pw:
        browser = pw.chromium.launch()
        ctx = browser.new_context(viewport={"width": 1920, "height": 1080}, device_scale_factor=args.scale,
                                  record_video_dir=vids, record_video_size={"width": 1920, "height": 1080},
                                  geolocation=HERE, permissions=["geolocation"], service_workers="block")
        ctx.set_default_timeout(5000)
        page = ctx.new_page()
        page.on("pageerror", lambda e: notes.append("page error: " + str(e)))

        stop = {"at": "grocery"}

        def places(route):
            time.sleep(0.9)   # long enough to read "finding your store"
            route.fulfill(status=200, content_type="application/json", body=json.dumps(GAS_PLACES if stop["at"] == "gas" else PLACES))
        page.route("**/api/interpreter", places)
        page.route("**/photon.komoot.io/**", lambda route: route.abort())

        page.goto(base + "app/icons/icon-192.png", wait_until="domcontentloaded")
        page.evaluate(WC_SEED, WC_WALLET)
        page.goto(base + "stage.html", wait_until="networkidle")
        page.evaluate("document.fonts.ready")
        # With no narration to pace them, the captions change quickly: the old one is gone before the new one is read.
        page.add_style_tag(content=".cap .block.out { transition: opacity .28s ease, transform .5s ease; }")
        page.wait_for_timeout(600)

        t0 = time.time()

        def at(t):
            wait = t - (time.time() - t0)
            if wait > 0:
                page.wait_for_timeout(int(wait * 1000))
            elif wait < -0.4:
                notes.append("late by %.1fs at %.1f" % (-wait, t))

        def say(*lines):
            # The caption on screen goes first, and the next one starts once it is out of the way.
            page.evaluate("document.querySelectorAll('#cap .block').forEach((o) => { o.classList.add('out'); setTimeout(() => o.remove(), 600); })")
            page.wait_for_timeout(260)
            page.evaluate("lines => stage.say(lines)", list(lines))

        app = page.frame_locator("#app")

        def frame():
            return next(f for f in page.frames if "app/index.html" in f.url)

        def tap(selector, nth=0):
            loc = app.locator(selector).nth(nth)
            x, y = loc.evaluate("el => { const r = el.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }")
            frame().evaluate(TAP_JS, [x, y])
            page.wait_for_timeout(260)
            loc.evaluate("el => el.click()")

        at(0.0)
        page.evaluate("stage.begin(); stage.title()")
        # 1. At the register: the app finds the store and brings out the card.
        at(1.5)
        page.evaluate("stage.phone('app/index.html')")
        at(1.9)
        say("Open it", "at the register.")
        frame().add_style_tag(content=TAP_CSS)
        at(5.2)
        say("It finds the store", "and pulls out the card", "that earns the most.")
        at(9.8)
        say("The rest of your wallet", "sits under it, ranked.")
        # 2. A different place, a different card: the phone is now at a gas station and the pin is tapped.
        at(13.2)
        stop["at"] = "gas"
        ctx.set_geolocation(GAS_HERE)
        tap("#btn-locate")
        at(14.4)
        say("At the pump,", "a different card wins.")
        # 3. Compare.
        at(18.4)
        tap('.tabs button[data-view="offers"]')
        at(18.8)
        say("See where your wallet", "is strong,", "and where it is weak.")
        # 4. A card's perks.
        at(22.8)
        tap('.tabs button[data-view="wallet"]')
        at(23.7)
        tap('#view-wallet .tile:has-text("Chase Sapphire Reserve")')
        at(24.2)
        say("Every credit and perk", "on one screen.")
        at(25.3)
        frame().evaluate("() => { const b = document.querySelector('.sheet .sheet-body'); if (b) b.scrollTo({ top: 620, behavior: 'smooth' }); }")
        # 5. What it does not do.
        at(28.0)
        tap(".sheet .close")
        at(28.6)
        tap('.tabs button[data-view="pay"]')
        at(28.9)
        say("No ads. No sponsors.", "No account.", "Your cards stay", "on your phone.")
        at(32.6)
        page.evaluate("stage.end('Witch Card', 'No magic. Just math.')")
        at(37.6)
        path = page.video.path()
        ctx.close()
        browser.close()
    srv.shutdown()
    for n in notes:
        print(n)

    os.makedirs(os.path.dirname(args.out), exist_ok=True)
    probe = subprocess.run(["ffmpeg", "-hide_banner", "-i", path, "-vf", "blackdetect=d=0.1:pix_th=0.02", "-an", "-f", "null", "-"],
                           capture_output=True, text=True).stderr
    start = 0.0
    for line in probe.splitlines():
        if "black_end:" in line:
            start = float(line.split("black_end:")[1].split()[0])
            break
    subprocess.run(["ffmpeg", "-y", "-hide_banner", "-loglevel", "error", "-ss", "%.3f" % start, "-i", path,
                    "-r", "30", "-c:v", "libx264", "-preset", "medium", "-crf", "17", "-pix_fmt", "yuv420p", "-movflags", "+faststart", "-an", args.out], check=True)
    print("wrote", args.out, "(lead-in %.2fs trimmed)" % start)
    shutil.rmtree(work, ignore_errors=True)
    return 0


if __name__ == "__main__":
    sys.exit(main())
