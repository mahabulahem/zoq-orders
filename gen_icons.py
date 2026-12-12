"""Builds the app icons from the logo of the live web app (so the repo holds no binary files)."""
import base64, io, re, sys, urllib.request
from PIL import Image, ImageDraw, ImageFilter

URL = "https://script.google.com/macros/s/AKfycbydXfSl3hsxg-YBm_cj26Gpdjn6G8YYBtYywFjObKnfOmJHEf0Qj42JPoqx6sA4mVHx/exec"
req = urllib.request.Request(URL, headers={"User-Agent": "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Version/17.0 Mobile Safari/604.1"})
html = urllib.request.urlopen(req, timeout=60).read().decode("utf-8", "replace")
m = re.search(r'data:image\\*/jpeg;base64,((?:[A-Za-z0-9+]|\\+/|/|\\+x3d|\\+u003d|=|\\+x26#43;|&#43;|\\+u002b|\\+x2b)+)', html)
if not m:
    sys.exit("Logo not found in page")
b = m.group(1)
b = re.sub(r'\\+/', '/', b)
b = re.sub(r'\\+(x3d|u003d)', '=', b)
b = re.sub(r'(\\+x26|&)#43;|\\+(u002b|x2b)', '+', b)
b += "=" * (-len(b) % 4)
logo = Image.open(io.BytesIO(base64.b64decode(b))).convert("RGB")
print("logo size:", logo.size)

# square icon: the logo at 84% on its own background colour, edges feathered (iOS rounds the corners itself)
S = 1024
w, h = logo.size
edge = [logo.getpixel((x, y)) for x in range(0, w, 8) for y in (0, h - 1)] + [logo.getpixel((x, y)) for y in range(0, h, 8) for x in (0, w - 1)]
bg = tuple(sorted(c[i] for c in edge)[len(edge) // 2] for i in range(3))
inner = int(S * 0.84)
base = Image.new("RGBA", (S, S), bg + (255,))
lg = logo.resize((inner, inner), Image.LANCZOS).convert("RGBA")
pad = int(inner * 0.06)
mask = Image.new("L", (inner, inner), 0)
ImageDraw.Draw(mask).rounded_rectangle([pad, pad, inner - pad, inner - pad], radius=int(inner * 0.18), fill=255)
lg.putalpha(mask.filter(ImageFilter.GaussianBlur(pad * 0.7)))
off = (S - inner) // 2
base.alpha_composite(lg, (off, off))
icon = base.convert("RGB")
for s in (180, 192, 512):
    icon.resize((s, s), Image.LANCZOS).save(f"site/icon-{s}.png")
print("icons written, background", bg)
