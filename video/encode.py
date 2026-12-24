"""python3 encode.py <layout> <out.mp4>: average motion-blur samples in linear
light, scale supersampled frames down, and encode with the sound."""
import os, subprocess, sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
import numpy as np
from PIL import Image

here = Path(__file__).parent
layout, out = sys.argv[1], sys.argv[2]
W, H = {"wide": (1920, 1080), "tall": (1080, 1350)}[layout]
src = here / "dist/frames" / layout
TO_LINEAR = np.where(np.arange(256) / 255 <= 0.04045, np.arange(256) / 255 / 12.92, ((np.arange(256) / 255 + 0.055) / 1.055) ** 2.4).astype(np.float32)

def load(i):
    parts = sorted(src.glob(f"{i:04d}*.png"))
    ims = [Image.open(p).convert("RGB") for p in parts]
    ims = [im if im.size == (W, H) else im.resize((W, H), Image.LANCZOS if len(ims) == 1 else Image.BOX) for im in ims]
    if len(ims) == 1:
        return ims[0].tobytes()
    x = sum(TO_LINEAR[np.asarray(im)] for im in ims) / len(ims)
    x = np.where(x <= 0.0031308, x * 12.92, 1.055 * x ** (1 / 2.4) - 0.055)
    return (x * 255 + 0.5).astype(np.uint8).tobytes()

count = len({p.name[:4] for p in src.glob("*.png")})
subprocess.run([sys.executable, here / "sound.py", here / "dist/sound.wav"], check=True)
ff = subprocess.Popen(
    ["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}", "-r", "60", "-i", "-",
     "-i", str(here / "dist/sound.wav"), "-map", "0:v", "-map", "1:a",
     "-vf", "scale=out_color_matrix=bt709:out_range=tv:flags=accurate_rnd+full_chroma_int,format=yuv420p",
     "-c:v", "libx264", "-preset", "medium", "-crf", "15", "-r", "60", "-g", "120",
     "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709", "-color_range", "tv",
     "-c:a", "aac", "-b:a", "256k", "-ar", "48000", "-t", "16", "-movflags", "+faststart", out], stdin=subprocess.PIPE)
with ThreadPoolExecutor(os.cpu_count()) as pool:
    for start in range(0, count, 24):
        for frame in pool.map(load, range(start, min(start + 24, count))):
            ff.stdin.write(frame)
ff.stdin.close()
sys.exit(ff.wait())
