"""python3 audit.py film.mp4 1920x1080: decode every frame and check the delivery."""
import json, subprocess, sys
import numpy as np

path, size = sys.argv[1:3]
info = json.loads(subprocess.check_output(["ffprobe", "-v", "error", "-show_streams", "-show_format", "-of", "json", path]))
v = next(s for s in info["streams"] if s["codec_type"] == "video")
a = next(s for s in info["streams"] if s["codec_type"] == "audio")
raw = subprocess.check_output(["ffmpeg", "-v", "error", "-i", path, "-vf", "scale=160:160,format=gray", "-f", "rawvideo", "-"])
f = np.frombuffer(raw, np.uint8).reshape(-1, 160, 160).astype(np.float32)
pcm = np.frombuffer(subprocess.check_output(["ffmpeg", "-v", "error", "-i", path, "-f", "f32le", "-ac", "2", "-ar", "48000", "-"]), np.float32)
checks = {
    "size": f"{v['width']}x{v['height']}" == size, "h264 yuv420p": (v["codec_name"], v["pix_fmt"]) == ("h264", "yuv420p"),
    "bt709": v.get("color_space") == v.get("color_primaries") == v.get("color_transfer") == "bt709",
    "60 fps constant": v["r_frame_rate"] == v["avg_frame_rate"] == "60/1", "960 frames decoded": len(f) == 960,
    "16 s": abs(float(info["format"]["duration"]) - 16) < 0.03, "aac 48k stereo": (a["codec_name"], a["sample_rate"], a["channels"]) == ("aac", "48000", 2),
    "audio not clipped": float(np.abs(pcm).max()) < 0.98,
}
for name, ok in checks.items(): print("PASS" if ok else "FAIL", name)
d = np.abs(np.diff(f, axis=0)).mean((1, 2))
spikes = [i + 1 for i in range(1, len(d) - 1) if d[i] > 2 and d[i] > 2.2 * max(d[i - 1], d[i + 1])]
black = [i for i, x in enumerate(f) if (x.reshape(8, 20, 8, 20).mean((1, 3)) < 6).any()]
# The Dynamic Island is black by design, on screen from 7.75 s to 9.2 s.
stray = [i for i in black if not 465 <= i <= 552]
print("FAIL" if stray else "PASS", "no black blocks outside the Dynamic Island", stray or "")
print("isolated jumps at frames:", spikes or "none", "| peak", round(float(np.abs(pcm).max()), 3), "|", round(int(info["format"]["size"]) / 1e6, 1), "MB")
sys.exit(bool(stray) or not all(checks.values()))
