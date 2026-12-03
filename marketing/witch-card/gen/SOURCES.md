# Where the generated skit came from

Made on December 3, 2026 in ElevenLabs, in the flow "Witch Card video: Dave skit, generated (Dec 3)"
(flow id `qmA72uuVd8CKEUaYWOim`). The flow holds every still, every take and every prompt.

## Method

1. One still of the checkout line was made first and locked as the character reference
   (`stills/master.png`, generation `58VTl8JqSaOPltWJ5OzX`). Its style reference was the app icon.
2. Every other start frame was made by editing that still (GPT Image 2.5, model id
   `gpt-image-2.5-sunburst`, the master connected as the reference), so Dave is the same drawing in
   every scene.
3. Each clip was made from its start frame with Seedance 2.5 (`bytedance-seedance-v2.5-us`), 720p,
   24 frames a second. The clips carry generated sound; the film does not use it.
4. Every clip was pulled apart with `tools/check_clip.py` and looked at frame by frame before any of it
   was used. Faults were cut around where a cut could hide them.

The first frame of each clip is its start frame, so the start frames are not stored separately.

## The clips

| File | Flow node | Generation | Length | Used in the film | Fault, and what was done |
|---|---|---|---|---|---|
| `clips/k1.mp4` | `Tsa7x7xxkKYtus2U5oWt` | `iaC4GXgdu9k1DKyUj9kk` | 7 s | frames 0 to 163 | none found |
| `clips/k2.mp4` | `djmPwvf1kk8Oe4Wj4wFn` | `OQjG9A47spZAnn6Hqe2k` (take 2) | 5 s | frames 0 to 57 | the spoon flips end for end between frames 59 and 60; the film cuts to the booklet before that |
| `clips/k3.mp4` | `cNwnOxtGmeYWs4RPaolj` | `OyC1uKjkz5fWX7kmDkVi` | 10 s | frames 54 to 152 | from frame 157 his hand lifts and the card is left lying on the reader; the film cuts to the close-up before that. Frames 98 to 152 are a still hold |
| `clips/k3b.mp4` | `nPZh3BHJdlFn2XEbQ0fd` | `STa3QH4mouOyhXxaq4nD` | 5 s | frames 30 to 116 | none found. Made to replace the end of k3 |
| `clips/k45.mp4` | `KOShT23D3xwH0ozBb72h` | `Vlu2lOoZJJR77REwOpe4` | 10 s | frames 0 to 207 | none found. The man behind Dave shifts his stance near the end |

Kitchen take 1 (`P8mUm55ZnYx6ZhAHZVzq`) was refused by the provider's content filter after the full
render time, because the prompt described lips and how far the spoon went in. It was refunded. Describe
the action plainly.

Other stills: the booklet under the table leg (`stills/booklet.png`, generation `6ytlvglsMmp5E7G2TAXQ`),
the kitchen start frame (`FjwJQYSBhG6zHOaDSStQ`), the card reader start frame (`KUMEiDoaMggzYrbPlGFE`),
the close-up start frame (`M3ElEX3RRSlPEMyv2AO8`), the phone start frame (`9SCfAoIEj11GO5kHl6TE`).
A chime made for an earlier draft (sound effects v3, node `pZCO8HktfSqDncyK2R8R`, generation
`DpJr8QCbXTN2uRNpt99r`) is no longer used.

## The narration and the music

- **Narration:** `voice.mp3`, text to speech, model `eleven_v4`, voice Drew (`lCfIptVKzlPoj4vLmTLz`, a
  library voice: American, deadpan). Node `8azgMuYEhg27yx5y5cyu`, take A, generation
  `ABNto9xaux5SOkymkrNI` (take B is `uuJUb0Y0rc4XFA30gWo6`). The text began with the tag `[deadpan]`,
  wrote the numbers as digits (47-page, 1 percent, 5, 99 cents) and ended "Witch Card. On the Google
  Play Store." The runner-up voice was Axel, Deadpan Cynic (`RIxlkEgVTlW2XuYWyYjL`).
- **Word timings:** `words.json`, from a speech-to-text pass (Scribe) over a copy of the take attached as
  a file. It heard every word of the script, numbers included. Transcribing the speech node itself costs
  nothing but only returns the script with rough times.
- **Music:** `music.mp3`, ElevenLabs Music v2.5, instrumental, 52 seconds, node `ZKAGVzUfx3HW58obbfr3`,
  generation `BDFtSMlpFoZFMVEduI6Q`. About 99 beats a minute, a steady level, and its own ending at 47.4
  to 48.0 seconds. The film picks it up 2.25 seconds in so that ending lands just after the last word.

> Light, playful sneaky-comedy underscore. Plucked pizzicato strings and soft marimba over a gentle
> upright bass, with a few celesta sparkles, a little mischievous and magical. Steady mid tempo around
> 100 BPM, quiet and sparse the whole way through so it sits under a narrator, no drums, no big build,
> ending on a soft resolved chord.

## The prompts for the clips

Every prompt ends with the same style paragraph:

> Style: hand-drawn 2D cartoon animation, thick black outlines, flat colors. Keep the exact look of the
> first frame. Consistent character, no deformation, no morphing, no stretching, no extra fingers, no
> extra cards, no new people or objects, no camera movement, no text.

**k1, the checkout line**

> Static camera, wide shot, no camera movement. The man in the blue T-shirt at the front of the line
> stares at the five cards fanned in his hand. His eyes move from card to card, then he glances
> nervously toward the cashier and back to the cards, and gulps. A drop of sweat rolls down the side of
> his head. He keeps holding the same five cards the whole time. Behind him, the woman with folded arms
> taps her foot impatiently, the tall man lowers his wrist and sighs, the boy looks around. The cashier
> waits, bored, and blinks slowly. Everyone stays in their place. Sound: quiet grocery store ambience,
> no speech, no music.

**k2, the kitchen**

> Static camera, side view. The cartoon man eats breakfast: he raises one spoonful of cereal from the
> bowl, takes a bite from the spoon, puts the spoon back in the bowl and chews with a happy smile. He
> stays seated on the chair the whole time. The table, the bowl, the mug, the chair and the blue book
> under the table leg stay perfectly still. A little steam rises from the mug. Sound: quiet kitchen
> ambience and a soft spoon clink, no speech, no music.

**k3, the card tap**

> Static camera, no camera movement. The man looks at the green card in one hand, then at the blue card
> in his other hand, and decides on the blue one. He reaches forward and holds the blue card flat
> against the top of the card reader for a moment, then pulls his hand back and lowers the green card to
> his side. Then he gives a small pleased nod and smiles, proud of himself, and stays like that. He
> holds exactly two cards the whole time, one blue and one green. The card reader and the counter do not
> move. Sound: quiet store ambience and one soft beep from the card reader, no speech, no music.

"Pulls his hand back" is what made him let go of the card. A new take should say he keeps hold of it.

**k3b, the close-up**

> Static camera, no camera movement. The man admires the blue card in his raised hand with a proud
> smile. He nods twice, pleased with himself, and gives a small happy chuckle. He does not look at the
> green card in his other hand, which stays low and still. He keeps holding both cards the whole time.
> Sound: quiet store ambience, no speech, no music.

**k45, the phone offer and the look up**

> Static camera, wide shot, no camera movement. The phone in the hand of the man in the blue T-shirt
> buzzes. He looks at his phone, frowns and sighs. He swipes his thumb once across the phone, lowers the
> phone to his side and shrugs. Then he looks up toward the upper right, surprised, and breaks into a
> happy smile, still looking up. Behind him, the woman with folded arms rolls her eyes, the tall man
> sighs and shifts his weight, the boy looks around. The cashier waits, bored. Everyone stays in their
> place. Sound: quiet store ambience and one phone buzz, no speech, no music.

## What it cost

ElevenLabs credits at $0.000165 each: a Seedance 2.5 clip at 720p is 3,361 credits a second (5 seconds
$2.77, 7 seconds $3.88, 10 seconds $5.55), a still made from a reference is 433 credits ($0.07), a sound
effect is 8 credits. The proof (look, master frame, kitchen) was 20,268 credits ($3.34). The rest of the
skit was 110,162 credits ($18.18). The new narration and music were 2,325 credits ($0.38): two narration
takes 1,298, one music take 780, the speech-to-text check 247. Total 132,755 credits, about $21.90.

## Known gaps

- The card tap (k3) is a close angle on a plain wall. The cashier and the shelves of the wide shots are
  not behind the counter.
- The November narration was voiced by Monotone Mike, a voice that is not in the ElevenLabs workspace
  this was built in. The narration here is a new take in a different voice.
- Nobody has listened to the voice or the music on the way to this build: they were checked by
  transcript and by measurement only.
