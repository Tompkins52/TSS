"""Build the Witch Card video from the generated skit clips, the phone demo and the end card.

    python3 tools/build_generated_video.py --out marketing/witch-card/witch-card.mp4
    python3 tools/build_generated_video.py --demo demo.mp4 --out out.mp4     # reuse a demo recording (24 fps)

Everything about the cut is in marketing/witch-card/gen/edit.json: which frames of which clip make each
shot, where the drawn numbers and the phone offer go, where the demo and the end card start, and what the
sound does. This script only carries that out:

  1. Each skit shot is cut from its clip (marketing/witch-card/gen/clips), scaled to 1920x1080, and the
     drawn overlays (gen/overlay.html) are laid on it one frame at a time.
  2. The phone demo is recorded from the real app by tools/record_demo.py with gen/beats.json.
  3. The end card is rendered one frame at a time by tools/render_end_card.py and dissolved in over the demo.
  4. The sound is the approved mix up to the narrator's last word, then the chime.

Writes the MP4 and, beside it, a poster frame with the same name ending in -poster.jpg.
"""
import argparse
import glob
import io
import json
import os
import shutil
import subprocess
import sys
import tempfile

import numpy as np
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
GEN = os.path.join(ROOT, "marketing", "witch-card", "gen")
W, H = 1920, 1080


def run(cmd):
    subprocess.run(cmd, check=True)


def frames_of(video, folder):
    """Every frame of a video as PNG files, in order."""
    os.makedirs(folder, exist_ok=True)
    run(["ffmpeg", "-y", "-hide_banner", "-loglevel", "error", "-i", video, "-vsync", "0", os.path.join(folder, "f_%05d.png")])
    return sorted(glob.glob(os.path.join(folder, "f_*.png")))


def source_frames(spec):
    """The frame numbers a part takes from its clip: ranges run forward or backward, a hold repeats one frame."""
    out = []
    for item in spec:
        if isinstance(item, dict):
            out += [item["hold"]] * item["n"]
        elif isinstance(item, list):
            a, b = item
            out += list(range(a, b + 1)) if b >= a else list(range(a, b - 1, -1))
        else:
            out.append(item)
    return out


def pushed(im, k, push):
    """A slow push in: k runs 0..1 through the part; push is (zoom at start, zoom at end, focus x, focus y)."""
    z0, z1, fx, fy = push
    z = z0 + (z1 - z0) * k
    w, h = im.size[0] / z, im.size[1] / z
    x, y = (im.size[0] - w) * fx, (im.size[1] - h) * fy
    return im.resize((W, H), Image.LANCZOS, box=(x, y, x + w, y + h))


def encoder(path, fps):
    return subprocess.Popen(["ffmpeg", "-y", "-hide_banner", "-loglevel", "error", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", "%dx%d" % (W, H),
                             "-framerate", str(fps), "-i", "-", "-c:v", "libx264", "-preset", "medium", "-crf", "15", "-pix_fmt", "yuv420p",
                             "-r", str(fps), "-an", path], stdin=subprocess.PIPE)


def build_shots(edit, work, fps):
    from playwright.sync_api import sync_playwright
    clips, files = {}, []
    with sync_playwright() as pw:
        browser = pw.chromium.launch()
        page = browser.new_page(viewport={"width": W, "height": H})
        page.goto("file://" + os.path.join(GEN, "overlay.html"))
        assert page.evaluate("window.lettering.then((f) => f.length)") == 1, "the lettering typeface did not load"
        for name in edit["order"]:
            out = os.path.join(work, "shot_%s.mp4" % name)
            enc = encoder(out, fps)
            total = 0
            for part in edit["shots"][name]["parts"]:
                if "still" in part:
                    still = Image.open(os.path.join(GEN, "stills", part["still"])).convert("RGB")
                    src, n = None, part["n"]
                else:
                    if part["clip"] not in clips:
                        clips[part["clip"]] = frames_of(os.path.join(GEN, "clips", part["clip"] + ".mp4"), os.path.join(work, "clip_" + part["clip"]))
                    frames = clips[part["clip"]]
                    src = source_frames(part["src"])
                    n = len(src)
                    assert max(src) < len(frames), "%s asks for frame %d of %d" % (part["clip"], max(src), len(frames))
                over = dict(edit["overlays"][part["overlay"]]) if part.get("overlay") else None
                for i in range(n):
                    im = still if src is None else Image.open(frames[src[i]]).convert("RGB")
                    k = i / max(1, n - 1)
                    im = pushed(im, k, part["push"]) if part.get("push") else im.resize((W, H), Image.LANCZOS)
                    if over:
                        page.evaluate("([s, t, P]) => drawOverlay(s, t, P)", [over["draw"], i / fps, over])
                        ov = Image.open(io.BytesIO(page.screenshot(type="png", omit_background=True))).convert("RGBA")
                        if part.get("push"):      # the overlay rides the same push as the picture under it
                            ov = pushed(ov.convert("RGBa"), k, part["push"]).convert("RGBA")
                        im = Image.alpha_composite(im.convert("RGBA"), ov).convert("RGB")
                    enc.stdin.write(im.tobytes())
                total += n
            enc.stdin.close()
            enc.wait()
            files.append((out, total))
            print("%s: %d frames" % (name, total))
        browser.close()
    return files


def ease(k):
    k = max(0.0, min(1.0, k))
    return k * k * (3 - 2 * k)


def build_tail(edit, demo, card, path, fps):
    """The phone demo, the end card dissolved in over it, and the fade to black."""
    T = edit["timeline"]
    n = T["total"] - T["demo_at"]
    assert len(demo) >= T["card_at"] - T["demo_at"] + T["dissolve"], "the demo recording is too short: %d frames" % len(demo)
    assert len(card) >= T["total"] - T["card_at"], "the end card is too short: %d frames" % len(card)
    enc = encoder(path, fps)
    for i in range(n):
        f = T["demo_at"] + i
        if f < T["card_at"]:
            im = np.asarray(Image.open(demo[i]).convert("RGB"), dtype=np.float32)
        else:
            j = f - T["card_at"]
            im = np.asarray(Image.open(card[j]).convert("RGB"), dtype=np.float32)
            if j < T["dissolve"]:
                a = ease((j + 1) / (T["dissolve"] + 1))
                im = im * a + np.asarray(Image.open(demo[i]).convert("RGB"), dtype=np.float32) * (1 - a)
        left = T["total"] - 1 - f
        if left < T["fade"]:
            im = im * (1 - ease((T["fade"] - left) / T["fade"]))
        enc.stdin.write(np.clip(im + .5, 0, 255).astype(np.uint8).tobytes())
    enc.stdin.close()
    enc.wait()


def build_sound(edit, mix, path, fps):
    S, dur = edit["sound"], edit["timeline"]["total"] / fps
    at = int(S["chime_at"] * 1000)
    graph = ("[0:a]atrim=0:%.3f,afade=t=out:st=%.3f:d=0.2,apad[a0];" % (S["voice_ends"], S["voice_ends"] - .2) +
             "[1:a]aresample=48000,volume=%.1fdB,adelay=%d|%d[c];" % (S["chime_db"], at, at) +
             "[a0][c]amix=inputs=2:normalize=0:duration=first,volume=%.1fdB,atrim=0:%.3f,afade=t=out:st=%.3f:d=0.3[a]" % (S["gain_db"], dur, dur - .3))
    run(["ffmpeg", "-y", "-hide_banner", "-loglevel", "error", "-i", mix, "-i", os.path.join(GEN, S["chime"]), "-filter_complex", graph,
         "-map", "[a]", "-t", "%.3f" % dur, "-c:a", "aac", "-b:a", "192k", "-ar", "48000", path])


def main():
    ap = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    ap.add_argument("--out", required=True)
    ap.add_argument("--sound", default=os.path.join(ROOT, "marketing", "witch-card", "soundtrack.m4a"), help="the approved mix")
    ap.add_argument("--demo", help="a phone demo already recorded with gen/beats.json at this frame rate, instead of recording a new one")
    ap.add_argument("--crf", type=int, default=17, help="17 for a master; about 22 for the copy on the site")
    ap.add_argument("--keep", action="store_true", help="keep the working folder and print where it is")
    args = ap.parse_args()

    edit = json.load(open(os.path.join(GEN, "edit.json")))
    fps, T = edit["fps"], edit["timeline"]
    work = tempfile.mkdtemp(prefix="wc-gen-")

    shots = build_shots(edit, work, fps)
    assert sum(n for _, n in shots) == T["demo_at"], "the skit is %d frames; the demo is set to start on frame %d" % (sum(n for _, n in shots), T["demo_at"])

    demo = args.demo
    if not demo:
        demo = os.path.join(work, "demo.mp4")
        run([sys.executable, os.path.join(ROOT, "tools", "record_demo.py"), "--beats", os.path.join(GEN, "beats.json"), "--fps", str(fps), "--out", demo])
    demo_frames = frames_of(demo, os.path.join(work, "demo"))

    C = edit["end_card"]
    card_dir = os.path.join(work, "card")
    run([sys.executable, os.path.join(ROOT, "tools", "render_end_card.py"), "--out", card_dir, "--fps", str(fps),
         "--seconds", "%.3f" % ((T["total"] - T["card_at"] + 2) / fps), "--head", C["head"], "--tag", C["tag"], "--brand", C["brand"],
         "--look", C["look"], "--head-start", str(C["head_start"])])
    card_frames = sorted(glob.glob(os.path.join(card_dir, "e_*.png")))

    tail = os.path.join(work, "tail.mp4")
    build_tail(edit, demo_frames, card_frames, tail, fps)
    sound = os.path.join(work, "sound.m4a")
    build_sound(edit, args.sound, sound, fps)

    cmd = ["ffmpeg", "-y", "-hide_banner", "-loglevel", "error"]
    for path, _ in shots:
        cmd += ["-i", path]
    cmd += ["-i", tail, "-i", sound]
    k = len(shots) + 1
    graph = "".join("[%d:v]" % i for i in range(k)) + "concat=n=%d:v=1:a=0,format=yuv420p[v]" % k
    cmd += ["-filter_complex", graph, "-map", "[v]", "-map", "%d:a" % k, "-c:v", "libx264", "-preset", "slow", "-crf", str(args.crf),
            "-r", str(fps), "-c:a", "copy", "-movflags", "+faststart", args.out]
    os.makedirs(os.path.dirname(os.path.abspath(args.out)), exist_ok=True)
    run(cmd)
    poster = os.path.splitext(args.out)[0] + "-poster.jpg"
    run(["ffmpeg", "-y", "-hide_banner", "-loglevel", "error", "-ss", str(edit["poster_at"]), "-i", args.out, "-frames:v", "1", "-q:v", "3", poster])
    print("wrote", args.out, "and", poster)
    if args.keep:
        print("working folder:", work)
    else:
        shutil.rmtree(work, ignore_errors=True)


if __name__ == "__main__":
    main()
