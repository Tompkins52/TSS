# Witch Card video

How the 47-second video for Witch Card is made, so it can be remade when the app or the script changes.

## The parts

| Part | Where it comes from |
|---|---|
| Script and shot list | Google Doc "Witch Card video script and shot list" in the TSS Marketing folder |
| The skit (Dave, the checkout line, the kitchen, the card reader) | Generated in ElevenLabs: stills from one locked drawing of Dave, then a Seedance 2.5 clip from each still. The clips are in `gen/clips`. `gen/SOURCES.md` has the flow, the prompts, the faults found and the cost. |
| The numbers, the offer on his phone, the mascot's arrival | Drawn in code, `gen/overlay.html`, and laid over the clips one frame at a time. The mascot is the app's own art (`toon/witch-fly.webp`). |
| Phone demo | Recorded from the real app by `tools/record_demo.py` on `tools/demo/stage.html`, with the sample wallet standing in a grocery store. Its captions land on the narrator's words. |
| End card | The card in `tools/demo/stage.html`, rendered one frame at a time by `tools/render_end_card.py` so the mascot's flight is even. |
| Narration | `gen/voice.mp3`: one take, ElevenLabs text to speech, voice Drew, model eleven_v4. `gen/words.json` has the time of every spoken word, from a speech-to-text pass over the take (which also confirmed every word was said as written). |
| Music | `gen/music.mp3`: one instrumental from ElevenLabs Music, mixed low and pressed down further while he speaks. |

## Building it

With a checkout of the app next to this repository (or `DEMO_APP` pointing at one):

    python3 tools/build_generated_video.py --out marketing/witch-card/witch-card.mp4

It cuts the four skit shots, records the phone demo, renders the end card, joins them on the narrator's
sentences, mixes the sound and writes the MP4 with a poster frame and a caption file beside it. The skit
and the sound come out the same every time. The demo is a live recording and the stars on the end card
are scattered at random, so those differ a little from run to run.

The master (the default `--crf 17`) is about 20 MB. Since December 3, 2026 the product page plays the
video from YouTube (TS Systems channel, https://youtu.be/tnRHD2vBlYA). The page shows the poster with a play
button and loads YouTube's privacy-enhanced player only when it is pressed (`data-yt` in
`src/pages/products/witch-card.html`, the click handler in `src/assets/js/product.js`). The privacy page
says what pressing play means; keep it true if the player changes. To put up a new cut:

1. Upload the checked master to YouTube, the file itself and not a second build (the demo is a live
   recording, so a second build is not the same film), and add `witch-card.vtt` as its subtitles, with
   timing.
2. Put the new video id in `data-yt` and in the link's `href` on the product page.
3. `cp marketing/witch-card/witch-card-poster.jpg src/assets/video/witch-card-poster.jpg`

The caption file holds the spoken lines (`cues` in the edit), timed from the word timings.

## Changing the cut

Everything about the cut is in `gen/edit.json`:

- `shots`: which frames of which clip make each shot, in order. A range `[a, b]` runs forward or
  backward; `{"hold": 0, "n": 20}` repeats a frame. `push` is a slow push in (zoom at the start, zoom at
  the end, and where it heads).
- `overlays`: where the drawn things sit (in 1920x1080) and when they happen (seconds into the part).
- `timeline`: the frame the demo starts on, the frame the end card comes up, the length. The shots must
  add up to the demo's start frame; the build stops if they do not.
- `demo`: the caption words beside the phone and which word of the narration the first one is.
- `end_card`: its three lines, how far along her flight the mascot starts, and when the second line
  comes in.
- `sound`: how long before the first word, the levels, where the music is picked up from, and where it
  comes up at the end.
- `cues`: the spoken lines for the caption file, each with how many narration words it covers.

The cuts sit just ahead of the narrator's sentences: 6.88, 11.96, 20.79 and 29.92 seconds, at 24 frames a
second. Film time is the time in `gen/words.json` plus the lead in `sound`.

## A new narration

Make the take, then get its word timings from a speech-to-text pass over the audio file itself (attach
the file as a reference and transcribe that; transcribing the speech node directly only hands back the
script). Read the transcript: it is the check that every word was said. Replace `gen/voice.mp3` and
`gen/words.json`, then move the cuts and the overlay times in `gen/edit.json` to the new word times. The
old sound-only build, `tools/build_video.py`, and `soundtrack.m4a` belong to the November version.

## Making a new clip

1. Make the start frame by editing `gen/stills/master.png`, never from a blank prompt, so Dave stays the
   same drawing. Check the still before paying for motion: who is in it, how many cards, how he sits or
   stands, what is on the counter.
2. Ask the video model for one continuous action, a static camera, and the style paragraph in
   `gen/SOURCES.md`. Say what he keeps hold of. Describe actions plainly.
3. Pull the clip apart and look at it before using any of it:

       python3 tools/check_clip.py clip.mp4 outdir --close x0,y0,x1,y1 --still counter=x0,y0,x1,y1

   That writes every frame, sheets of the whole picture, close-up sheets of one region with every frame,
   and a report on regions that must not move. Look at every frame of every hand action, and at the whole
   body, not only the hands.
4. Use the frames that are right and cut around the rest. A cut can hide a fault at the end of an action;
   it cannot hide one in the middle.

After a build, check the finished film the same way: pull its frames out and lay them out with
`tools/film_sheet.py`. Look at every shot, both sides of every cut, the lettering at full size, and one
frame from every scene side by side.

## The rules the picture keeps

- One Dave, the same in every shot. Same clothes, same face.
- Nothing passes through anything, nothing moves by itself, nobody lets go of a thing and leaves it in
  the air or on a reader.
- People stand and sit the way people do. Seated means knees bent and feet on the floor.
- All lettering is drawn in code and stays inside its box: the 1% and 5%, the offer on his phone, the
  titles. The clips are asked for with no text.
- No picture says something the narration does not.

## What was tried before

- November 2026: start frames drawn in code, moved by Google Veo 3.1 Lite. The stills were right and the
  motion was not: a spoon through a mouth, an arm stretched to twice its length, a card through the
  reader, a face redrawn mid-shot.
- December 3, 2026: the whole skit drawn and moved in code (`toon/`, `tools/build_drawn_video.py`). The
  physics were right and it looked stiff and cheap, and Dave was drawn standing at the table.
- December 3, 2026: this version. Generated art and generated motion, from one locked still, checked
  frame by frame, with only the lettering and the mascot's path drawn in code.

`keyframes/` and `toon/` are from the first two attempts. The build still uses the mascot art in `toon/`.
