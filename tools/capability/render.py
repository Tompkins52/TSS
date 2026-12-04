# Renders the capability statement (statement.html) to the one-page PDF the site links to.
# usage: python3 tools/capability/render.py
# Needs playwright (with chromium) and pypdf. Writes src/assets/docs/tss-capability-statement.pdf
# and a preview picture at /tmp/capability-preview.png, and stops if the page runs past one sheet.
import asyncio, os, sys, tempfile
from playwright.async_api import async_playwright
from pypdf import PdfReader, PdfWriter

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
SRC = os.path.join(ROOT, 'tools', 'capability', 'statement.html')
ASSETS = os.path.join(ROOT, 'src', 'assets')
OUT = os.path.join(ROOT, 'src', 'assets', 'docs', 'tss-capability-statement.pdf')
PREVIEW = '/tmp/capability-preview.png'

async def main():
    html = open(SRC, encoding='utf-8').read().replace('ASSETS/', 'file://' + ASSETS + '/')
    tmp = os.path.join(tempfile.gettempdir(), 'capability-render.html')
    open(tmp, 'w', encoding='utf-8').write(html)
    raw = os.path.join(tempfile.gettempdir(), 'capability-raw.pdf')
    async with async_playwright() as p:
        b = await p.chromium.launch(args=['--allow-file-access-from-files'])
        pg = await b.new_page(viewport={'width': 816, 'height': 1056})
        await pg.goto('file://' + tmp)
        await pg.evaluate('document.fonts.ready')
        fit = await pg.evaluate('''() => { const f = document.querySelector('.foot').getBoundingClientRect().top;
            const els = [...document.querySelectorAll('.body > div > .sec, .side')];
            return { footTop: Math.round(f), contentBottom: Math.round(Math.max(...els.map(e => e.getBoundingClientRect().bottom))) }; }''')
        await pg.pdf(path=raw, format='Letter', print_background=True, prefer_css_page_size=True)
        await pg.screenshot(path=PREVIEW)
        await b.close()
    if fit['contentBottom'] > fit['footTop'] - 8:
        sys.exit(f"Too long: the content ends at {fit['contentBottom']}px and the footer starts at {fit['footTop']}px. Cut words.")
    w = PdfWriter(clone_from=PdfReader(raw))
    if len(w.pages) != 1:
        sys.exit(f'Expected one page, got {len(w.pages)}.')
    w.add_metadata({'/Title': 'TSS capability statement', '/Author': 'Tompkins Software Systems LLC',
                    '/Subject': 'Capability statement', '/Creator': 'TSS', '/Producer': 'TSS'})
    with open(OUT, 'wb') as f:
        w.write(f)
    print('wrote', os.path.relpath(OUT, ROOT), os.path.getsize(OUT) // 1024, 'KB; preview at', PREVIEW, fit)

asyncio.run(main())
