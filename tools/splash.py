# Draws what shows while the app opens. Run `npx vite --port 5199` first, then this.
import base64, io, pathlib, re
from PIL import Image
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from playwright.sync_api import sync_playwright
root = pathlib.Path(__file__).parent.parent; pub = root / 'public'
# the word itself, as a drawing, so it never waits for a font
f = instantiateVariableFont(TTFont(root / 'node_modules/@fontsource-variable/gabarito/files/gabarito-latin-wght-normal.woff2'), {'wght': 800}); gs, cmap = f.getGlyphSet(), f.getBestCmap(); pen = SVGPathPen(gs, ntos=lambda v: str(round(v))); x = 0; up = f['OS/2'].sCapHeight * 1.07
for ch in 'Coach': g = cmap[ord(ch)]; gs[g].draw(TransformPen(pen, (1, 0, 0, -1, x, up))); x += gs[g].width - 12
word = f'<svg viewBox="0 -10 {round(x)} {round(up + 34)}" aria-hidden="true"><path fill="currentColor" d="{pen.getCommands()}"/></svg>'
page = root / 'index.html'; s = page.read_text(); s = re.sub(r'<svg viewBox[\s\S]*?</svg>', lambda m: word, s, count=1); page.write_text(s)
PHONES = [(375, 667, 2), (414, 896, 2), (375, 812, 3), (414, 896, 3), (390, 844, 3), (428, 926, 3), (393, 852, 3), (430, 932, 3), (402, 874, 3), (440, 956, 3), (420, 912, 3)]
with sync_playwright() as p:
    b = p.chromium.launch(args=['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']); g = b.new_page(viewport={'width': 800, 'height': 800}); g.goto('http://localhost:5199/tools/clay.html'); g.wait_for_function('window.ready')
    i = Image.open(io.BytesIO(base64.b64decode(g.evaluate("shot('coach','wave')").split(',')[1]))).convert('RGBA'); x0, y0, x1, y1 = i.getbbox(); print('drawn at', x1 - x0, y1 - y0); m = max(x1 - x0, y1 - y0) // 2 + 6; cx, cy = (x0 + x1) // 2, (y0 + y1) // 2; full = Image.new('RGBA', (m * 2, m * 2)); full.paste(i.crop((x0, y0, x1, y1)), (m - (cx - x0), m - (cy - y0)))
    full.resize((480, 480), Image.LANCZOS).save(pub / 'boot.webp', quality=88)
    a = Image.new('RGBA', (512, 512)); a.paste(full.resize((432, 432), Image.LANCZOS), (40, 40)); a.save(pub / 'icon-open-512.png', optimize=True) # Android puts this one in the middle of its own opening screen
    css = re.search(r'/\* opening \*/([\s\S]*?)/\* end opening \*/', (root / 'src/app.css').read_text())[1]; boot = re.search(r'<div id="boot"[\s\S]*?</div>', s)[0].replace('/boot.webp', 'data:image/webp;base64,' + base64.b64encode((pub / 'boot.webp').read_bytes()).decode())
    (pub / 'open').mkdir(exist_ok=True)
    for w, h, r in PHONES: # iPhones want a picture for each screen size
        c = b.new_context(viewport={'width': w, 'height': h}, device_scale_factor=r); q = c.new_page(); q.set_content(f'<style>:root{{--color-ink:#1b1732;--color-dusk-100:#f3f0fc}}body{{margin:0}}{css} #boot *{{animation:none!important}} #boot i{{display:none}}</style>{boot}'); q.wait_for_timeout(150); im = Image.open(io.BytesIO(q.screenshot())).convert('RGB').quantize(200, dither=Image.Dither.NONE); im.save(pub / f'open/{w}x{h}@{r}.png', optimize=True); c.close()
    b.close()
