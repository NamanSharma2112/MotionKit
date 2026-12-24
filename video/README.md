# MotionKit launch film

Sixteen seconds, 60 fps, rendered frame by frame from the real components in `../app`. A keycap is pressed, joins the library, the camera visits eight components, the code is copied into a page, and lands as the top layer of the MotionKit mark.

```bash
npm install --legacy-peer-deps
node build.mjs
node render.mjs --layout wide --scale 2 && python3 encode.py wide wide.mp4
node render.mjs --layout tall --scale 2 && python3 encode.py tall tall.mp4
python3 audit.py wide.mp4 1920x1080
```

Needs the repo's own `npm install`, Playwright with Chromium, FFmpeg, and Python 3 with NumPy and Pillow.

- `src/main.tsx`: the picture. All beats are in `T`, in seconds. Real input events are sent to the components from `events`.
- `src/layouts.ts`: anchors per format. Timing is shared.
- `src/clock.js`: the virtual clock, so a frame is the same in every render.
- `sound.py`: the contact sounds, synthesised in code. No samples or music.

Quick stills: `node render.mjs --stills 0,1.8,5.2 --scale 0.5 --out dist/stills`

Geist is loaded from the `geist` package (SIL Open Font License).
