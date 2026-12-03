"""Build the Witch Card video: the drawn skit, the recorded phone demo and the finished soundtrack.

    python3 tools/build_drawn_video.py --out marketing/witch-card/witch-card.mp4
    python3 tools/build_drawn_video.py --demo demo.mp4 --out out.mp4     # reuse a demo recording

The five skit shots are drawn in code (marketing/witch-card/toon/anim.js) and rendered one frame at a
time, so every arm, card and face is the same drawing in every frame and nothing moves unless the code
moves it. The phone demo is recorded from the real app by tools/record_demo.py. The sound is the finished
mix (narration over music), copied in untouched, so the picture is cut to the narrator's words.

Writes the MP4 and, beside it, a poster frame with the same name ending in -poster.jpg.
"""
import argparse
import os
import subprocess
import sys
import tempfile

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
TOON = os.path.join(ROOT, "marketing", "witch-card", "toon")
FPS = 30
# Where each shot ends, in seconds of the finished video. The cuts sit on the narrator's sentences
# (marketing/witch-card/words.json, plus the 0.2 seconds of quiet before the first word).
SHOTS = [("k1", 6.8333), ("k2", 11.9), ("k3", 20.4667), ("k4", 24.1667), ("k5", 29.1333)]
END = 45.845          # the length of the soundtrack
FADE = 0.45           # the fade to black at the very end
POSTER_AT = 6.77      # Dave and his five cards, close, on the last frame of the first shot (his eyes are open there)


def run(cmd):
    subprocess.run(cmd, check=True)


def main():
    ap = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    ap.add_argument("--out", required=True)
    ap.add_argument("--sound", default=os.path.join(ROOT, "marketing", "witch-card", "soundtrack.m4a"))
    ap.add_argument("--beats", default=os.path.join(ROOT, "marketing", "witch-card", "demo-beats.json"))
    ap.add_argument("--demo", help="a phone demo already recorded with those beats, instead of recording a new one")
    args = ap.parse_args()

    work = tempfile.mkdtemp(prefix="wc-video-")
    clips, start = [], 0
    for name, end in SHOTS:
        last = int(round(end * FPS))
        clip = os.path.join(work, name + ".mp4")
        run([sys.executable, os.path.join(TOON, "render_anim.py"), name, "%.4f" % ((last - start) / FPS), clip])
        clips.append(clip)
        start = last
    demo = args.demo
    if not demo:
        demo = os.path.join(work, "demo.mp4")
        run([sys.executable, os.path.join(ROOT, "tools", "record_demo.py"), "--beats", args.beats, "--out", demo])
    demo_frames = int(round(END * FPS)) - start

    cmd = ["ffmpeg", "-y", "-hide_banner", "-loglevel", "error"]
    for c in clips + [demo, args.sound]:
        cmd += ["-i", c]
    n = len(clips)
    graph = "[%d:v]fps=%d,trim=end_frame=%d,setpts=PTS-STARTPTS[d];" % (n, FPS, demo_frames)
    graph += "".join("[%d:v]" % i for i in range(n)) + "[d]concat=n=%d:v=1:a=0," % (n + 1)
    graph += "fade=t=out:st=%.3f:d=%.2f,format=yuv420p[v]" % (END - FADE - 0.012, FADE)
    cmd += ["-filter_complex", graph, "-map", "[v]", "-map", "%d:a" % (n + 1), "-c:v", "libx264", "-preset", "slow", "-crf", "17",
            "-r", str(FPS), "-c:a", "copy", "-movflags", "+faststart", args.out]
    os.makedirs(os.path.dirname(os.path.abspath(args.out)), exist_ok=True)
    run(cmd)
    poster = os.path.splitext(args.out)[0] + "-poster.jpg"
    run(["ffmpeg", "-y", "-hide_banner", "-loglevel", "error", "-ss", str(POSTER_AT), "-i", args.out, "-frames:v", "1", "-q:v", "3", poster])
    print("wrote", args.out, "and", poster)


if __name__ == "__main__":
    main()
