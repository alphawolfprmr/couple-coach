# Re-draws the little exercise pictures. Run `npx vite --port 5199` first, then this.
import base64, io, pathlib
from PIL import Image
from playwright.sync_api import sync_playwright
out = pathlib.Path(__file__).parent.parent / 'src/thumbs'
with sync_playwright() as p:
    b = p.chromium.launch(args=['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']); g = b.new_page(viewport={'width': 400, 'height': 400}, device_scale_factor=2)
    g.on('pageerror', lambda e: print(e)); g.goto('http://localhost:5199/tools/thumbs.html'); g.wait_for_function('window.ready')
    for a in g.evaluate('list'):
        im = Image.open(io.BytesIO(base64.b64decode(g.evaluate('a => shot(a)', a).split(',')[1])))
        x0, y0, x1, y1 = im.split()[3].point(lambda v: 255 if v > 150 else 0).getbbox(); side = max(x1 - x0, y1 - y0) * 1.1; cx, cy = (x0 + x1) / 2, (y0 + y1) / 2  # fill the tile
        im = im.crop((int(cx - side / 2), int(cy - side / 2), int(cx + side / 2), int(cy + side / 2)))
        im.resize((192, 192), Image.LANCZOS).save(out / f'{a}.webp', quality=82)
    b.close()
