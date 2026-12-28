# MotionKit

**Motion components for React. Tune them live, copy the file, ship it.**

[motionlib.me](https://www.motionlib.me/)

![MotionKit homepage](docs/images/hero.jpg)


MotionKit is a free collection of 43 hand-tuned React components, 2D and 3D, and 7 browser playgrounds. It isn't a package you depend on: each component is copied into your project, by hand or with the shadcn CLI, and is yours to edit.

[![Next.js](https://img.shields.io/badge/Next.js-16-black)](https://nextjs.org/)
[![React](https://img.shields.io/badge/React-19-149eca)](https://react.dev/)
[![Motion](https://img.shields.io/badge/Motion-12-ff0088)](https://motion.dev/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind-4-38bdf8)](https://tailwindcss.com/)

## Tune every spring live

![Tweaking a component live](docs/images/tweak.jpg)

Every component card has three actions:

- **Tweak:** opens a live panel (built on [DialKit](https://github.com/joshpuckett/dialkit)) with the component's real props: springs, timings, text and sizes. The preview updates as you drag, and a ready-to-paste usage line shows your tuned values.
- **Copy AI prompt:** copies a prompt for your AI assistant with the install command, file path, usage with your tuned values, and the full source.
- **Copy code:** copies the component file exactly as it is in this repo.

## Components

Browse them all at [motionlib.me/components](https://www.motionlib.me/components). Each has its own page with a live preview, the source, an install command and a props table.

### 3D

| Component | What it does |
| --- | --- |
| Chrome blob | Liquid metal that melts, turns and follows the cursor, drawn in one WebGL shader |
| Dot globe | A draggable dotted Earth with live arcs between cities. No textures, no three.js |
| Ring gallery | Cards on a turning ring. Throw it and it lands square on a card |
| Coin flip | A thick coin with a real edge that tosses, spins and bounces to a fair result |
| Keycaps | Chunky 3D keys that sink when you press them, or the real ones on your keyboard |
| Credit card | Leans toward the pointer with a foil sheen and flips to show the back |
| Dice roll | Solid dice that tumble on both axes and settle on a random face |
| Split-flap board | A departures board whose letters flap through the alphabet to the next message |
| Cover flow | Angled covers that swing to face you as you drag, click or use the arrow keys |
| Wheel picker | Curved drums with momentum and snapping. Works with touch, wheel and keyboard |
| Layer stack | Isometric layers that lift apart to show what sits underneath |
| Parallax tilt card | 3D perspective and glare that track the pointer |

### Actions

| Component | What it does |
| --- | --- |
| Hold to confirm | Destructive actions fill as you hold and rewind when you let go |
| Slide to confirm | Drag the knob across to commit. It springs back if you change your mind |
| Like button | The heart pops, sparks fly and the count rolls over |
| Smooth button | Idle, loading and success states that blur into each other |
| Magnetic button | A button that leans toward your cursor |
| Play / pause morph | Icon paths morph between states on a spring |

### Inputs

| Component | What it does |
| --- | --- |
| One-time code | Digits rise into place under a travelling focus ring. Paste and autofill work |
| Elastic slider | Pull past either end and the track stretches, then snaps back |
| Reorder list | Drag rows into order and tick them off. Arrow keys work too |
| Character counter | A limit ring whose spring velocity grows as you near the end |
| Gooey search | A search button that stretches into an input |

### Navigation

| Component | What it does |
| --- | --- |
| Magnifying dock | Icons swell under the pointer with a smooth falloff to their neighbours |
| Morph menu | A button that becomes its own menu, with full keyboard support |
| Travelling tooltip | One tooltip that glides between buttons and resizes to fit each label |
| Gooey dropdown | A menu that melts out of its trigger with an SVG goo filter |

### Text

| Component | What it does |
| --- | --- |
| Rolling price | Each digit rolls on its own drum when the billing period changes |
| Thinking text | A shimmering status line for AI and other slow work, one step at a time |
| Animated counter | Digits roll into place with blur and stagger |
| Letter swap | Shared letters glide between words |
| Text scramble | Characters resolve out of noise with a soft blur |
| Typewriter | Multi-phrase typing with a blinking caret |
| Squiggly text | A hand-drawn wobble from an SVG turbulence filter |

### Display

| Component | What it does |
| --- | --- |
| Dynamic island | One pill that springs between calls, music, timers and recordings |
| Toast stack | Toasts pile up, fan out on hover and swipe away. Call toast() from anywhere |
| Avatar group | Faces rise in a wave under the pointer, with names above |
| Stacked cards | A draggable deck of 3D cards you can flick away |
| Staggered list | Rows cascade in one after another |
| Presence modes | sync, wait and popLayout exits, side by side |
| Scroll reveal | Fade and rise as content enters the viewport |
| SVG gradient trace | A radial gradient stroke that follows the cursor across SVG paths |
| Bunny mascot | An SVG character whose eyes follow you around |

Every component exposes its springs and timings as props, with defaults that match the demo. They support light and dark mode, and the ones with continuous motion respect `prefers-reduced-motion`.

## Playgrounds

![The playgrounds](docs/images/playgrounds.jpg)

| Playground | What you can do |
| --- | --- |
| [Shaders](https://www.motionlib.me/shaders) | Tune 12 GPU shader backgrounds, write GLSL or paste from Shadertoy; export React, HTML, PNG or video |
| [ASCII animator](https://www.motionlib.me/ascii) | Turn examples, images, videos or your camera into animated text art; export React, HTML, SVG, PNG or video |
| [Isometric maker](https://www.motionlib.me/isometric) | Build block scenes from six examples; export SVG, PNG, React or JSON |
| [Shadow studio](https://www.motionlib.me/shadow) | Layer realistic shadows with a light source and copy CSS or Tailwind |
| [SVG studio](https://www.motionlib.me/svg) | Draw or import SVGs, trace images into clean paths; export SVG, React, PNG or an SVG that draws itself |
| [Backgrounds](https://www.motionlib.me/background) | Gradient, mesh and grid presets with grain; copy CSS or Tailwind |
| [CSS playground](https://www.motionlib.me/css) | Shape, transform and filter an element and preview its transition |

Every playground has undo, saves your work in the browser and gives you a link to share it.

Press <kbd>⌘K</kbd> anywhere on the site to jump to any component or playground.

## Use a component

The quickest way is the shadcn CLI, which adds the file and installs what it needs:

```bash
npx shadcn@latest add https://www.motionlib.me/r/dock.json
```

Or by hand:

1. Install Motion if your project doesn't have it. Most components import from `framer-motion`, a few from `motion/react`:

   ```bash
   npm install framer-motion motion
   ```

2. On [motionlib.me](https://www.motionlib.me/), open a component, tune it if you like, and press **Copy code** (or **Copy AI prompt** to let your assistant set it up).
3. Paste it into a file such as `components/motion/magnetic-button.tsx` and render it:

   ```tsx
   import MagneticButton from "@/components/motion/magnetic-button";

   <MagneticButton strength={0.4} />
   ```

Components are styled with Tailwind CSS classes. Without Tailwind, convert the classes to your own CSS.

## Run the site locally

```bash
git clone https://github.com/NamanSharma2112/MotionKit.git
cd MotionKit
npm install
npm run dev
```

Then open http://localhost:3000.

### Checks

```bash
npm run lint
npm run typecheck
npm test          # unit tests
npm run build
npm run e2e       # browser tests against the production build
```

The browser tests cover every page on desktop and phone, in light and dark: console errors, layout, accessibility (axe), and undo, saving and share links in each playground. GitHub Actions runs all of this on every pull request.

### Project layout

```
app/
├── page.tsx                  # Homepage: hero, featured components, spotlight, FAQ
├── components/               # Library index and one page per component
├── r/[name]/route.ts         # shadcn registry, built from the component files
├── templates/                # Section templates
├── <playground>/page.tsx     # shaders, ascii, isometric, shadow, svg, background, css
├── lib/                      # Registry, props table and syntax highlighting (build time)
└── compoents/
    ├── *.tsx, kit/*.tsx      # The copy-paste components
    ├── site.tsx              # Titles, descriptions and categories
    ├── home/                 # Homepage sections, demo catalog and tweak panel
    ├── library/              # Library pages
    ├── shell/                # Header, footer, ⌘K palette
    └── ui/                   # Shared page primitives
```

Copyable source, install files and props tables are read from the component files at build time, so there is nothing to regenerate. To add a component, create the file, then add an entry to `site.tsx` and `home/catalog.tsx`.

## Credits

Made by [Naman Sharma](https://namansharma.com). Inspired by [transitions.dev](https://transitions.dev/). Live tuning powered by [DialKit](https://github.com/joshpuckett/dialkit).
