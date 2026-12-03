# Witch Card video

How the 46-second video on the Witch Card product page is made, so it can be remade when
the app or the script changes.

## The parts

| Part | Where it comes from |
|---|---|
| Script and shot list | Google Doc "Witch Card video script and shot list" in the TSS Marketing folder |
| The skit (Dave, the checkout line, the kitchen, the card reader) | Drawn in code, `toon/anim.js`. Each shot is a function of time, and `toon/render_anim.py` renders it one frame at a time. Nothing in the picture is generated. |
| Phone demo and end card | Recorded from the real app by `tools/record_demo.py` on `tools/demo/stage.html`, with the sample wallet standing in a grocery store. `demo-beats.json` says when each word lands. |
| Sound | `soundtrack.m4a`: the finished mix of the narration (ElevenLabs text to speech, voice Monotone Mike, model eleven_v4) over one instrumental from ElevenLabs Music. `words.json` has the time of every spoken word. |
| Mascot | The flying witch card from the app (`img/witch-fly.webp`), first made in Gemini from the app icon. The skit uses the copy in `toon/`. |

## Building it

With a checkout of the app next to this repository (or `DEMO_APP` pointing at one):

    python3 tools/build_drawn_video.py --out marketing/witch-card/witch-card.mp4

It renders the five skit shots, records the phone demo, joins them on the narrator's sentences,
copies the soundtrack in untouched, and writes the MP4 with a poster frame beside it. The result is
small enough to be the copy on the site as it is:

    cp marketing/witch-card/witch-card.mp4 src/assets/video/witch-card.mp4
    cp marketing/witch-card/witch-card-poster.jpg src/assets/video/witch-card-poster.jpg

The captions on the page are `src/assets/video/witch-card.vtt`. They follow the narration, so they
only change when the narration does.

## Changing a shot

`python3 toon/review.py <folder> k2:5.0667` renders a shot and lays its frames out on a sheet.
Setting `CLOSE` (see the end of that script) also cuts close-up sheets of one action, which is how
hands, mouths and cards get checked: every frame of the spoonful, the card tap and the fan was
looked at before this went on the site.

The rules the drawing keeps, and a change has to keep:

- One drawing for each person, the same in every shot (`CAST`). Faces change only by the named
  controls: where the eyes look, a blink, the brows, the mouth.
- Arms are two bones of fixed length. A hand goes where the arm can reach and no farther.
- Nothing passes through anything. The spoon stops at the lips, the card stops at the face of
  the reader.
- Nothing moves by itself. Cards turn about the hand that holds them, and a falling drop falls.
- All lettering is drawn in code: the reader's screen, the offer on his phone, the titles.
- No picture says something the narration does not.

## If the narration changes

`tools/build_video.py` is the older build. It still does the sound: it places each sentence, ducks
the music under the voice and writes the caption file. Use it for a new mix, then save the mix as
`soundtrack.m4a`, move the cuts in `tools/build_drawn_video.py` to the new sentence times, and
write new demo beats.

## What was tried first (November 2026)

The skit was first made by handing a drawn start frame for each shot to a video model (Google
Veo 3.1 Lite through ElevenLabs). The stills looked right and the motion did not: a spoon went
through a mouth, an arm stretched to twice its length, a card passed through the reader, a face
was redrawn mid-shot, a child blinked out of the line. Those cannot be fixed one clip at a time,
because the model decides the motion. Do not go back to it for this cartoon.

The start frames from that attempt are still in `keyframes/` (drawn by `toon/scene.html`).
Nothing uses them now.
