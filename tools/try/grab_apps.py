# Captures each of the eleven sample apps (phone layout) from the Try page as a small picture
# for the home page's wall of sample apps.
# usage: python3 tools/try/grab_apps.py http://localhost:8000/ src/assets/img/try
# (build the site and serve dist/ first; needs playwright with chromium, and pillow)
import sys, asyncio, io, os
from playwright.async_api import async_playwright
from PIL import Image
base, out = sys.argv[1], sys.argv[2]
IDS = ["works", "gov", "park", "biz", "fleet", "hoa", "np", "club", "league", "learn", "idea"]
W = 300   # stored width; shown at about half that
async def main():
    os.makedirs(out, exist_ok=True)
    async with async_playwright() as p:
        b = await p.chromium.launch()
        c = await b.new_context(viewport={"width": 412, "height": 900}, device_scale_factor=2, is_mobile=True, has_touch=True, reduced_motion="reduce")
        pg = await c.new_page()
        for i in IDS:
            await pg.goto(base + "try/#try-" + i, wait_until="networkidle")
            await pg.reload(wait_until="networkidle")      # the page reads the #try- link at load
            await pg.wait_for_timeout(700)
            el = await pg.query_selector(".screen")
            box = await el.bounding_box()
            im = Image.open(io.BytesIO(await el.screenshot())).convert("RGB")
            h = round(im.size[1] * W / im.size[0])
            im = im.resize((W, h), Image.LANCZOS)
            f = os.path.join(out, i + ".webp"); im.save(f, "WEBP", quality=74, method=6)
            print(i, im.size, round(box["width"]), "x", round(box["height"]), os.path.getsize(f) // 1024, "KB")
        await b.close()
asyncio.run(main())
