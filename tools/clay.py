# Redraws the coach, icons and medals. Run `npx vite --port 5199` first, then this.
import base64, io, pathlib
from PIL import Image
from playwright.sync_api import sync_playwright
root = pathlib.Path(__file__).parent.parent; out = root / 'src/clay'; out.mkdir(exist_ok=True)
def grab(g, s, n): return Image.open(io.BytesIO(base64.b64decode(g.evaluate('([s,n]) => shot(s,n)', [s, n]).split(',')[1]))).convert('RGBA')
with sync_playwright() as p:
    b = p.chromium.launch(args=['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']); g = b.new_page(viewport={'width': 800, 'height': 800})
    g.on('pageerror', lambda e: print(e)); g.on('console', lambda m: print(m.text) if m.type == 'error' else None); g.goto('http://localhost:5199/tools/clay.html'); g.wait_for_function('window.ready')
    for s, names in g.evaluate('sets').items():
        ims = {n: grab(g, s, n) for n in names}
        if s == 'coach':  # one shared crop, so moods line up when they swap
            bb = [i.getbbox() for i in ims.values()]; box = (min(x[0] for x in bb), min(x[1] for x in bb), max(x[2] for x in bb), max(x[3] for x in bb)); side = max(box[2] - box[0], box[3] - box[1]) + 12; cx = 360; y1 = box[3] + 6
            for n, i in ims.items(): i.crop((cx - side // 2, y1 - side, cx + side // 2, y1)).resize((320, 320), Image.LANCZOS).save(out / f'coach-{n}.webp', quality=86)
            i = ims['idle']; x0, y0, x1, y1 = i.getbbox(); face = i.crop((360 - 236, y0 - 12, 360 + 236, y0 + 460)); face.resize((160, 160), Image.LANCZOS).save(out / 'coach-face.webp', quality=88); face.save('/tmp/face.png')
        else:
            for n, i in ims.items(): x0, y0, x1, y1 = i.getbbox(); m = max(x1 - x0, y1 - y0) / 2 + 6; cx, cy = (x0 + x1) / 2, (y0 + y1) / 2; i.crop((int(cx - m), int(cy - m), int(cx + m), int(cy + m))).resize((128, 128) if s == 'icon' else (224, 224), Image.LANCZOS).save(out / f'{s}-{n}.webp', quality=86)
    b.close()
