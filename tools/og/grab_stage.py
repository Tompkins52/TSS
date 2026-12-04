# Captures the home page stage, finished ("Live"), for each sample scene, at 2x.
# The link preview pictures use these captures (see make_og.py).
# usage: python3 tools/og/grab_stage.py /tmp/og http://localhost:8000/
# (build the site and serve dist/ first)
import sys, asyncio
from playwright.async_api import async_playwright
outdir, base = sys.argv[1], sys.argv[2]
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch()
        c = await b.new_context(viewport={'width': 1280, 'height': 860}, device_scale_factor=2)
        pg = await c.new_page()
        errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto(base + 'index.html', wait_until='networkidle')
        await pg.wait_for_timeout(6200)   # intro + first build
        tabs = await pg.query_selector_all('[data-tabs] button')
        print('tabs', len(tabs))
        # pause so the scene holds
        pause = await pg.query_selector('[data-pause]')
        if pause: await pause.click()
        await pg.mouse.move(5, 5)
        await pg.wait_for_timeout(400)
        frame = await pg.query_selector('.stage-frame')
        await frame.screenshot(path=f'{outdir}/stage-works.png')
        for i, t in enumerate(tabs):
            sc = await t.get_attribute('data-scene') or await t.inner_text()
            await t.click()
            await pg.mouse.move(5, 5)
            await pg.wait_for_timeout(4200)
            if pause and (await pause.get_attribute('aria-pressed')) != 'true':
                await pause.click(); await pg.mouse.move(5, 5); await pg.wait_for_timeout(300)
            code = sc.strip().split()[0].lower()
            await frame.screenshot(path=f'{outdir}/stage-{code}.png')
        print('errors', errs)
        await b.close()
asyncio.run(main())
