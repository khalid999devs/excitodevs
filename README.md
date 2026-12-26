<p align="center">
  <img src="public/og.png" alt="ExcitoDevs. We turn ideas into real software." width="100%">
</p>

<h1 align="center">ExcitoDevs</h1>

<p align="center">
  <b>We turn ideas into real software.</b><br>
  The site of the ExcitoDevs software studio. One continuous 3D journey through our work.
</p>

<p align="center">
  <img alt="Next.js 16" src="https://img.shields.io/badge/Next.js-16-0e0f17?style=flat-square&logo=nextdotjs&logoColor=fff6e6&labelColor=191a27">
  <img alt="React 19" src="https://img.shields.io/badge/React-19-0e0f17?style=flat-square&logo=react&logoColor=fff6e6&labelColor=191a27">
  <img alt="three.js" src="https://img.shields.io/badge/three.js-r188-0e0f17?style=flat-square&logo=threedotjs&logoColor=fff6e6&labelColor=191a27">
  <img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-strict-0e0f17?style=flat-square&logo=typescript&logoColor=fff6e6&labelColor=191a27">
  <img alt="Static export" src="https://img.shields.io/badge/output-static-ea7a4d?style=flat-square&labelColor=191a27">
  <img alt="No tracking" src="https://img.shields.io/badge/tracking-none-ea7a4d?style=flat-square&labelColor=191a27">
</p>

---

## The idea

Our logo is a night, a moon and an orange dot with two eyes looking up at it. The site is built from the same three things.

The page opens on the logo. When you scroll, the dot lifts off and the camera flies into the night. At each stop the camera slows down, the words arrive, and a small world plays out for that product. The moon goes with you the whole way. It starts as a thin crescent at the idea and is full by the time the work is live.

Every product has its own colour of light, but they all share one lighting model, one motion language and one typeface, so the worlds differ and still belong together.

<p align="center">
  <img src="docs/hero.jpg" alt="The opening. The logo drawn large, with the headline We turn ideas into real software." width="100%">
</p>

## The journey

| | Stop | What happens |
|---|---|---|
| 01 | What we build | A phone and a browser are drawn in lines of light, then the real screens rise through the drawing |
| 02 | FocusBond | The phone shows each screen in turn and lifts the last one out into space |
| 03 | Piccove | A sea of real photo thumbnails drifts around the phone, then sorts itself into four topics |
| 04 | ScamOffer | The web app and the phone check one message together, and the phone steps forward with the verdict |
| 05 | Applied AI | A network of light where one region wakes up for each example |
| 06 | How we think | Three stars, one for each idea, joined by a line as you read |
| 07 | How we work | A path of light from idea to live, while the moon grows full |
| 08 | What comes next | Remme stays a drawing of light, because it is still in design |
| 09 | Who you work with | The founder card, lit warm |
| 10 | Your next step | The dot and the moon form the logo again, and the dot looks at the button |
| | Footer | The dot peeks over the wordmark and looks up at the moon |

<table>
  <tr>
    <td width="50%"><img src="docs/idea.jpg" alt="What we build. A phone and a browser drawn in light."></td>
    <td width="50%"><img src="docs/focusbond.jpg" alt="FocusBond. Screens lifted out of the phone into space."></td>
  </tr>
  <tr>
    <td><img src="docs/piccove.jpg" alt="Piccove. A sea of photos around the phone."></td>
    <td><img src="docs/scamoffer.jpg" alt="ScamOffer. The web app and the phone showing a result."></td>
  </tr>
  <tr>
    <td><img src="docs/applied-ai.jpg" alt="Applied AI. A network of light."></td>
    <td><img src="docs/how-we-think.jpg" alt="How we think. Three stars above three ideas."></td>
  </tr>
  <tr>
    <td><img src="docs/how-we-work.jpg" alt="How we work. A path of light toward the moon over a timeline of four steps."></td>
    <td><img src="docs/remme.jpg" alt="Remme. A phone drawn in light with memory cards around it."></td>
  </tr>
  <tr>
    <td><img src="docs/next-step.jpg" alt="Your next step. The dot peeks from the bottom with the moon above it."></td>
    <td><img src="docs/footer.jpg" alt="The footer. The dot peeks over the ExcitoDevs wordmark."></td>
  </tr>
</table>

On a phone the world sits above and the words below.

<p align="center">
  <img src="docs/phone.jpg" alt="Five phone screens of the journey." width="100%">
</p>

## How it is built

**Words first.** Every line of copy is real HTML and can be read before any 3D loads. The first frame is a still drawing made with CSS and SVG. The 3D measures it and takes over on the same pixels, so there is no jump.

**One scene, one camera.** The scroll position is mapped onto one flight path. Each stop pins its words while its scene plays, then the camera flies on. The scroll itself is never smoothed, slowed or blocked.

**A shifted lens.** In the opening the camera uses lens shift to keep the dot on its optical axis, so it is a perfect circle exactly like the icon. On the journey the dot leaves the axis and the lens stays put, so the dot can move freely while the world holds still.

**Springs, not timelines.** The dot's gaze, blinks, squash and spin run on damped springs. Poke it three times and it spins. Come close and it looks at you.

**Light per world.** Each stop adds its own colour to the night, to a glow behind its devices and to the light on the dot, all from one shared lighting model.

**A small budget.** It draws only when something moves and pauses in hidden tabs. Slower devices get a lower pixel ratio, and textures load only as you get close to a place. Places behind the camera are skipped.

**Fallbacks.** Without WebGL you get the still drawing and the real screenshots. With reduced motion the scene stays calm. Every link and button works from the keyboard, and the 3D is hidden from screen readers, which read the words alone.

## Measured on this build

| | |
|---|---|
| Output | Static files, no server |
| HTML, gzipped | 11 KB |
| 3D code, gzipped, loaded after the words | 161 KB |
| Whole journey on a 4x slowed CPU (headless Chromium) | 60 fps, no frame over 50 ms |
| First 3D frame against the still | 0.1% of pixels differ on desktop, all sub-pixel |
| Tracking, cookies, accounts | None |

## Project

```
app/            layout, page and styles
components/     the stage, the scroll tracker, the founder card, the clock and the logo
lib/track.ts    where the visitor is on the journey, in one number
scene/          renderer, camera, sky, moon and the dot
  journey.ts    turns scroll, pointer and time into one continuous shot
  stations/     the places on the way, their poses and their light
public/         images, icons and the sharing image
tools/          screenshots, behaviour checks, pixel match and image export
docs/           the pictures in this file
```

## Run it

```bash
npm install
npm run dev      # http://localhost:4321
npm run build    # static site in out/
```

The tools need the dev server running:

```bash
node tools/shoot.mjs page top 1440x900,390x844 5000 0,focusbond@0.8   # screenshots at any point of the journey
node tools/check.mjs                                                   # poke, reduced motion, no WebGL and a slow CPU
node tools/match.mjs                                                   # still drawing against the first 3D frame
node tools/errors.mjs                                                  # every console and shader error on the way
node tools/og.mjs                                                      # the sharing image and the favicon
```

## Get in touch

Have an app, a web platform or AI for your team in mind? Write to [khalidahammeduzzal@gmail.com](mailto:khalidahammeduzzal@gmail.com).

[LinkedIn](https://www.linkedin.com/company/excitodevs/) · [Google Play](https://play.google.com/store/apps/dev?id=4625013523130009618) · [Instagram](https://www.instagram.com/excitodevs/) · [khalidahammed.com](https://khalidahammed.com)

---

<sub>© 2026 ExcitoDevs. All rights reserved. The products shown keep their own names, logos and screens.</sub>
