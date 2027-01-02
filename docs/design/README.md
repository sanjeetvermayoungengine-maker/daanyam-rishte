# Rishte design language

Rishte is where a family makes a marriage biodata and shares it with another family. Most people meet it as a link in a family WhatsApp group. The pictures should make them smile because they know these people: the mother who picks the wrong photo, the Dadi who tells the whole terrace, the neighbour who has to know.

## What we paint

Paint the funny, true moments around a match. Never the wedding.

- **Catch people mid-action.** Someone is reaching, digging, running or laughing. Nobody poses and nobody looks at us.
- **One small joke in each picture.** The dog in a baby bonnet. The samosas nobody offers him.
- **Ordinary homes.** Plastic chair, steel trunk, water tank, washing line, rubber slippers. No palace arches.
- **Laugh with the family, never at them.** No nagging mothers, no shy brides, no fear about Manglik or age.
- **The young people have a say.** They argue, tease and choose.

## How it is painted

- **Shape:** simple, confident shapes with soft edges. No outlines.
- **Grain:** coarse airbrush speckle does all the shading, and you can see it on a phone.
- **Edge:** the picture breaks into grain and melts into the page. No boxes, no rounded frames. The WhatsApp card is the one exception.
- **Light:** clean daylight with true whites. Shadows are `paint-lilac`. No amber or brown wash over the picture.
- **Colour:** big plain areas of `paint-pink`, `paint-turquoise` or `paint-sky`, with coral, sunflower and leaf in the clothes.
- **People:** real bodies and ages, deep and varied brown skin, strong noses, blush, faces that differ from each other.
- **Layout:** big figures in front, a second small story behind, uneven spacing, a third of the picture left plain.

## The cast

| Who | Always | Wears |
|---|---|---|
| The daughter, late 20s | Curly hair in a messy bun | Turquoise top or kurta |
| Her mother, 50s | Sturdy, long black plait, grey at the temples | Coral saree with small white flowers, yellow blouse |
| Her father, about 60 | Round belly, bald on top, thick grey moustache | White shirt, or vest and blue checked lungi |
| Dadi, 70s | Tiny, white plait, gold bangles | Leaf-green saree |
| Her grandson, about 30 | Stocky, curly hair, stubble | Sunflower yellow |
| The dog | Brown and white indie | Whatever is put on him |

## Which screens get a picture

A picture has to do a job: make someone tap, explain something, or help at a hard step. If it only decorates, leave it out. One picture per screen.

Files are in `frontend/public/illustrations/`. Wide pictures are 3:2 and come as `name-960.webp` and `name-480.webp`. The grain edge is part of the file, so put them straight on `cream` or white with no box, border, radius or shadow.

| Screen | Job | File | Alt text |
|---|---|---|---|
| Homepage, top | Say who this is for | `photo` (4:5, 960x1200) | A mother holds a phone out of her daughter's reach as old photos slide off the sofa |
| Homepage, launch video | Show how it works in a minute | `frontend/public/video/`: `rishte-launch-en.mp4` and `rishte-launch-hi.mp4`, each with a `.webp` still | Rishte in one minute, with English (or Hindi) captions |
| Homepage, second section | Show that this is for families everywhere | `kerala-breakfast` | A family in Kerala passes a phone around at breakfast while the son hides behind a plate |
| Who is the biodata for? "For myself" | Make the choice obvious | `for-myself` (square, 640 and 320) | Empty, the button text says it |
| Who is the biodata for? "For my child" | Make the choice obvious | `for-my-child` (square, 640 and 320) | Empty, the button text says it |
| Birth details | Say where to find the birth time | `birth-time` | A mother searches a steel trunk of baby clothes and old papers while her daughter finds her baby socks |
| Link ready to send | Celebrate, then share | `finished` | A mother hugs her daughter while the father dances with a plate of jalebis |
| Your shared links | Explain private links | `privacy` | A mother hands an envelope through her front door while a curious neighbour tries to see it |
| No links yet, link ended | Give one next step | `chairs` | Two empty cane chairs and two glasses of tea on a verandah |
| Under a shared biodata | Start the match check | `match` | A mother and a grandmother laugh over a phone while the young pair share samosas on the balcony |
| Kundli milan pages | Break up a long page | `kundli-milan` | Two fathers on a park bench try to read a long horoscope scroll |
| Biodata format pages | Break up a long page | `height` | A grandmother on a stool measures her grandson, who is standing on tiptoe |
| Wedding checklist pages | Break up a long page | `wedding-list` | A mother ticks a list that runs across the room as the father carries in boxes |
| Link preview, homepage | Earn the tap | `card-home.jpg` (1200x630) | |
| Link preview, shared biodata | Earn the tap | `card-share-en.jpg`, `card-share-hi.jpg` (1200x630) | |

Sign-in, the personal, family and photo forms, template choice, loading and error messages get no picture. Neither does the biodata itself. If someone has no photo, use initials, never a character.

## The ten biodata designs

Six were added in January 2027: Toran, Block print, Big photo, Register, Jaali and Zari border. Their borders are drawn in code, not painted, and sit in `frontend/src/components/designs/ornaments/`.

- A design has a web view (`components/designs/`) and a PDF twin (`src/pdf/`). Change both.
- The photo is a 3:4 portrait, at least 124px wide on a phone.
- The family picks the first line (Shri Ganesh, Bismillah, Ik Onkar, Jai Jinendra or none). Never guess it from religion.
- Daanyam's API refuses a design id it does not know. Add a new id to `lib/rishte/types.ts` in daanyam-webapp, and deploy that first.

The mother wears a bindi in most pictures. On the Muslim and Sikh biodata format pages, use `chairs`.

## One product, one look

The app has three looks today: maroon rounded buttons on the site, black square capital-letter buttons in sign-up, and a third set of colours in the templates. Use one.

- Headlines: Cormorant Garamond. Everything else: DM Sans. Hindi: Noto Serif Devanagari.
- Buttons: `maroon`, `radius-md`, sentence case.
- Small secondary text is `ink-soft`. Small gold text is `gold-text`. The current grey (`#8a7b6f`) and gold (`#b8860b`) are too pale for small text on cream.
- Colours starting with `paint-` stay inside pictures.

## The prompt that keeps it consistent

Copy the cast descriptions word for word from the table.

```
STYLE: Contemporary Indian editorial illustration by a human illustrator with a strong personal hand. Simplified, confident shapes with soft painted edges. Shading is done with coarse airbrush grain and stippled speckle, clearly visible, over clean areas of bright local colour. High-key daylight. Clear saturated colours: candy pink, turquoise, sunflower yellow, leaf green, coral, lilac shadows. Opaque, fills the whole canvas.

SCENE: Candid moment, caught mid-action, nobody looks at the viewer: [who, from the cast table] [doing what] [the second small story behind them] [the dog]. Big foreground figures cropped by the frame, asymmetrical, plenty of plain wall.

AVOID: golden-hour amber tint, oil-painting realism, glossy perfect faces, matching polite smiles, palace arches, ornate clutter, 3D, anime, flat vector, outlines, vignette. No text, no logo.
```

## Check before using a picture

1. Cover the faces. Can you still tell what is happening?
2. Is everyone doing something different, with a different face?
3. Same hair, clothes and glasses as the last picture of this person?
4. Count fingers. Look at hands holding things.
5. Shrink it to 300px. Does the joke survive?

## Adding a picture

Paint it with the prompt above at 1536x1024, check it against the list, then cut the edge:

```
python3 docs/design/cut_edge.py painting.png frontend/public/illustrations/name
```

Add a row to the table above in the same change. Full-size originals are kept in the Rishte project files, under `rishte-design/library/originals`.

## Colours and type

| Token | Value | Use |
|---|---|---|
| `maroon` | `#7a1418` | Main buttons, links |
| `maroon-deep` | `#5e0f12` | Button hover |
| `teal` | `#2a6b60` | Second accent |
| `gold` | `#b8860b` | Rules and large ornaments only |
| `gold-text` | `#8a6408` | Small gold text |
| `cream` | `#faf8f2` | Page |
| `parchment` | `#f0e8d5` | Panels |
| `ink` | `#1c1916` | Text |
| `ink-soft` | `#6b5e52` | Secondary text |
| `paint-` pink, turquoise, sky, sunflower, leaf, coral, lilac | `#fd8da1`, `#60b5ad`, `#6debfa`, `#f2ae2a`, `#4c7d3c`, `#f2937c`, `#b19cd2` | Inside pictures only |
| `radius-md`, `radius-lg` | 10px, 16px | Buttons and inputs, cards |

`frontend/src/styles.css` already holds most of these under its own names, such as `--color-primary` and `--gold-800`. Use those names in code rather than adding a second set.
