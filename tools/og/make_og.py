# Draws the link preview picture for each main page (1200 x 630 JPEG) into
# src/assets/img/og/. Each page names its picture with og_image: in its metadata.
# usage: python3 tools/og/make_og.py . /tmp/og src/assets/img/og [name ...]
# STAGE_DIR holds the captures from grab_stage.py. Names limit the run to those pages.
import sys, asyncio, html, os
from playwright.async_api import async_playwright
from PIL import Image

REPO, STAGE, OUT = os.path.abspath(sys.argv[1]), os.path.abspath(sys.argv[2]), sys.argv[3]
ONLY = set(sys.argv[4:])
A = 'file://' + os.path.join(REPO, 'src/assets')
P = A + '/img/products/'
S = 'file://' + STAGE + '/'

PAGES = [
  # the picture for every page that does not name its own (build.py's default)
  dict(name='site', ey='Veteran-owned systems developer and integrator', h='We make our own systems.', em='We build yours too.', pic=('mark', [])),
  dict(name='home', ey='Veteran-owned systems developer and integrator', h='We make our own systems.', em='We build yours too.',
       pic=('stage', [S + 'stage-works.png'])),
  dict(name='start', ey='Start a build', h='Tell us what needs to work.', sub='Two minutes of questions. Nothing gets built until you approve a fixed price and a date.',
       pic=('list', [('01', 'We read it', 'A reply, usually within three business days'), ('02', 'One conversation', 'Thirty minutes about the problem'),
                     ('03', 'One page', 'A fixed price and a date. You approve it first.'), ('04', 'One update a week', 'Two minutes to read, until it ships')])),
  dict(name='services', ey='What we build', h='Systems that do the work,', em='not more paperwork.', sub='Six kinds of systems, each with a working sample.',
       pic=('list', [('SYS-01', 'Work orders and field apps', ''), ('SYS-02', 'Training and compliance', ''), ('SYS-03', 'Permits, requests, and public portals', ''),
                     ('SYS-04', 'Reservations, schedules, and memberships', ''), ('SYS-05', 'Small business tools', ''), ('SYS-06', 'Your idea, built and licensed', '')])),
  dict(name='customer-products', ey='Customer products', h='Systems we build for customers.', sub="Whole systems with the customer's name on them.",
       pic=('duo', [P + 'ps-home.webp', P + 'safe-training.webp'])),
  dict(name='products', ey='Our products', h='Apps we build, publish, and support ourselves.',
       pic=('phones', [P + 'p107-phone.webp', P + 'bh-phone.webp', P + 'wc-phone.webp'])),
  dict(name='try', ey='Try it', h='Pick who you are.', em='Use the tool.', sub='Eleven working sample apps. Nothing to sign up for.',
       pic=('stage2', [S + 'stage-sys-03.png', S + 'stage-sys-04.png'])),
  dict(name='about', ey='About', h='We design, build, and integrate systems.', sub='Our own brands of apps, and complete systems for government, business, and nonprofits.',
       pic=('mark', [])),
  dict(name='customers', ey='Customers', h='Who we work with', sub='If the work needs a system, we design it, build it, and connect it to what you already run.',
       pic=('list', [('01', 'Public sector', 'Public works, local, state, and federal'), ('02', 'Nonprofits', 'Including pro bono work'),
                     ('03', 'Small businesses', 'Community organizations and individuals'), ('04', 'Your idea', 'Built and licensed')])),
  dict(name='veteran-owned', ey='Veteran-owned', h='100 percent veteran-owned.', sub='What it means for how we work, and what we provide for your vendor file.',
       pic=('mark', [])),
  dict(name='intellisafe', ey='Built for IntelliSafe Systems LLC', h='IntelliSafe', em='Every crew trained. Every incident on record.',
       sub='Annual OSHA training, incident reports, and site inspections for public works crews.',
       pic=('pair', [P + 'safe-training.webp', P + 'safe-phone.webp'])),
  dict(name='phantom-soldier', ey='Built pro bono for Project Veteran Overwatch', h='Phantom Soldier', em='Veteran stories, told as songs.',
       sub='We built the system behind phantomsoldier.org. PVO owns it.',
       pic=('duo', [P + 'ps-music.webp', P + 'ps-home.webp'])),
  dict(name='part-107-prep', ey='Pass Muster Training', h='Part 107 Prep', em='Free study for the FAA drone pilot test.',
       pic=('pair', [P + 'p107-home.webp', P + 'p107-phone.webp'])),
  dict(name='billhead', ey='Upfront for Small Business', h='Billhead', em='Invoices from your phone.', sub='Set up your company once, answer a few questions, and send a locked PDF.',
       pic=('pair', [P + 'bh-invoice.webp', P + 'bh-phone.webp'])),
  dict(name='witch-card', ey='Our products', h='Witch Card', em='No magic, just math.', sub='Open it at the store and your best card there is on screen.',
       pic=('phones', [P + 'wc-phone-compare.webp', P + 'wc-phone.webp', P + 'wc-phone-wallet.webp'])),
  dict(name='upfront', ey='A family of apps from TSS', h='Upfront for Small Business', sub='Plain prices. No contracts. No ads. Never a cut of your money.',
       pic=('pair', [P + 'bh-edit.webp', P + 'bh-phone-project.webp'])),
  dict(name='pass-muster', ey='A family of apps from TSS', h='Pass Muster Training', sub='Study apps for licenses, certifications, and entrance exams.',
       pic=('pair', [P + 'p107-exam.webp', P + 'p107-phone-exam.webp'])),
]

CSS = '''
@font-face { font-family: M; src: url(%(A)s/fonts/Montserrat-700.woff2); font-weight: 700; }
@font-face { font-family: M; src: url(%(A)s/fonts/Montserrat-800.woff2); font-weight: 800; }
@font-face { font-family: P; src: url(%(A)s/fonts/PublicSans-Variable.woff2); font-weight: 100 900; }
@font-face { font-family: J; src: url(%(A)s/fonts/picker/jetbrainsmono-600.woff2); font-weight: 600; }
@font-face { font-family: J; src: url(%(A)s/fonts/picker/jetbrainsmono-400.woff2); font-weight: 400; }
html, body { margin: 0; background: #10151b; }
.og { width: 1200px; height: 630px; position: relative; overflow: hidden; color: #f2f5f8;
  background: radial-gradient(60%% 85%% at 86%% 108%%, rgba(42,120,194,0.40), transparent 62%%), linear-gradient(180deg, #171e27, #10151b); }
.og::before { content: ""; position: absolute; inset: 0; background-image: linear-gradient(rgba(242,245,248,0.045) 1px, transparent 1px), linear-gradient(90deg, rgba(242,245,248,0.045) 1px, transparent 1px); background-size: 48px 48px; background-position: -1px -1px; }
.og::after { content: ""; position: absolute; left: 0; right: 0; bottom: 0; height: 10px; background: #00a8e6; z-index: 9; }
.lock { position: absolute; left: 72px; top: 58px; height: 44px; z-index: 3; }
.txt { position: absolute; left: 72px; top: 118px; bottom: 34px; width: 520px; display: flex; flex-direction: column; justify-content: center; z-index: 3; }
.ey { font: 600 16px/1.35 J, monospace; letter-spacing: 0.08em; text-transform: uppercase; color: #84d5f5; margin: 0 0 18px; }
h1 { margin: 0; font: 700 54px/1.08 M, sans-serif; letter-spacing: -0.015em; text-wrap: balance; }
h1 em { display: block; font-style: normal; color: #84d5f5; }
.sub { margin: 22px 0 0; font: 400 23px/1.42 P, sans-serif; color: #aab6c4; text-wrap: pretty; }
.pic { position: absolute; inset: 0; z-index: 2; }
.card { position: absolute; border-radius: 12px; overflow: hidden; box-shadow: 0 30px 70px rgba(0,0,0,0.55), 0 0 0 1px rgba(132,213,245,0.16); background: #0e141b; }
.card img { display: block; width: 100%%; height: auto; }
.phone { position: absolute; border-radius: 30px; padding: 9px; background: #05080c; box-shadow: 0 30px 70px rgba(0,0,0,0.6), 0 0 0 1px rgba(132,213,245,0.18); }
.phone img { display: block; width: 100%%; height: auto; border-radius: 22px; }
.rows { position: absolute; left: 650px; right: 72px; top: 0; bottom: 10px; display: flex; flex-direction: column; justify-content: center; gap: 12px; }
.row { display: grid; grid-template-columns: 92px 1fr; align-items: center; gap: 4px 16px; padding: 15px 18px; border-radius: 12px; background: rgba(23,32,43,0.92); box-shadow: 0 0 0 1px rgba(132,213,245,0.16), 0 16px 36px rgba(0,0,0,0.35); }
.row .c { font: 600 15px/1 J, monospace; letter-spacing: 0.06em; color: #84d5f5; grid-row: span 2; }
.row b { font: 700 21px/1.2 M, sans-serif; letter-spacing: -0.005em; color: #f2f5f8; }
.row span { font: 400 16px/1.35 P, sans-serif; color: #aab6c4; }
.rows.tight { gap: 9px; } .rows.tight .row { padding: 12px 18px; } .rows.tight .row b { font-size: 19px; }
.big { position: absolute; right: 120px; top: 120px; height: 380px; filter: drop-shadow(0 30px 60px rgba(0,0,0,0.5)); }
.glow { position: absolute; right: 60px; top: 70px; width: 480px; height: 480px; border-radius: 50%%; background: radial-gradient(closest-side, rgba(0,168,230,0.22), transparent); }
'''

def pic_html(kind, items):
    if kind == 'stage':
        return f'<div class="card" style="left:642px;top:128px;width:530px;transform:perspective(1800px) rotateY(-11deg) rotateX(3deg);transform-origin:left center"><img src="{items[0]}"></div>'
    if kind == 'stage2':
        return (f'<div class="card" style="left:760px;top:58px;width:500px;opacity:.9;transform:perspective(1800px) rotateY(-11deg);transform-origin:left center"><img src="{items[0]}"></div>'
                f'<div class="card" style="left:640px;top:212px;width:560px;transform:perspective(1800px) rotateY(-11deg) rotateX(3deg);transform-origin:left center"><img src="{items[1]}"></div>')
    if kind == 'duo':
        return (f'<div class="card" style="left:770px;top:66px;width:520px;opacity:.92"><img src="{items[0]}"></div>'
                f'<div class="card" style="left:650px;top:214px;width:580px"><img src="{items[1]}"></div>')
    if kind == 'pair':
        return (f'<div class="card" style="left:690px;top:110px;width:600px"><img src="{items[0]}"></div>'
                f'<div class="phone" style="left:634px;top:236px;width:168px"><img src="{items[1]}"></div>')
    if kind == 'phones':
        a, b, c = items
        return (f'<div class="phone" style="left:672px;top:150px;width:176px;transform:rotate(-7deg)"><img src="{a}"></div>'
                f'<div class="phone" style="left:964px;top:150px;width:176px;transform:rotate(7deg)"><img src="{c}"></div>'
                f'<div class="phone" style="left:810px;top:96px;width:196px"><img src="{b}"></div>')
    if kind == 'list':
        tight = ' tight' if len(items) > 4 else ''
        rows = ''.join(f'<div class="row"><span class="c">{html.escape(c)}</span><b>{html.escape(t)}</b>' + (f'<span>{html.escape(d)}</span>' if d else '') + '</div>' for c, t, d in items)
        return f'<div class="rows{tight}">{rows}</div>'
    if kind == 'mark':
        return f'<div class="glow"></div><img class="big" src="{A}/img/mark-reversed.svg">'
    return ''

def page_html(d):
    h1 = html.escape(d['h']) + (f'<em>{html.escape(d["em"])}</em>' if d.get('em') else '')
    sub = f'<p class="sub">{html.escape(d["sub"])}</p>' if d.get('sub') else ''
    return (f'<!doctype html><html><head><meta charset="utf-8"><style>{CSS % {"A": A}}</style></head><body>'
            f'<div class="og"><img class="lock" src="{A}/img/logo-reversed.svg" alt="">'
            f'<div class="txt"><p class="ey">{html.escape(d["ey"])}</p><h1>{h1}</h1>{sub}</div>'
            f'<div class="pic">{pic_html(*d["pic"])}</div></div></body></html>')

async def main():
    os.makedirs(OUT, exist_ok=True)
    async with async_playwright() as p:
        b = await p.chromium.launch(args=['--allow-file-access-from-files'])
        c = await b.new_context(viewport={'width': 1200, 'height': 630}, device_scale_factor=2)
        pg = await c.new_page()
        for d in PAGES:
            if ONLY and d['name'] not in ONLY: continue
            src = f'/tmp/og-src-{d["name"]}.html'
            open(src, 'w', encoding='utf-8').write(page_html(d))
            await pg.goto('file://' + src)
            await pg.evaluate('document.fonts.ready')
            await pg.wait_for_timeout(250)
            ok = await pg.evaluate('''() => { const t = document.querySelector('.txt'); const r = t.getBoundingClientRect();
                 const kids = [...t.children].map(k => k.getBoundingClientRect()); return {top: kids[0].top, bottom: kids[kids.length-1].bottom,
                 imgs: [...document.images].every(i => i.complete && i.naturalWidth > 0)}; }''')
            tmp = f'/tmp/og-{d["name"]}@2x.png'
            await pg.screenshot(path=tmp, clip={'x': 0, 'y': 0, 'width': 1200, 'height': 630})
            im = Image.open(tmp).convert('RGB').resize((1200, 630), Image.LANCZOS)
            out = os.path.join(OUT, d['name'] + '.jpg')
            im.save(out, 'JPEG', quality=88, subsampling=0, optimize=True, progressive=True)
            print(d['name'], 'text', round(ok['top']), '-', round(ok['bottom']), 'imgs', ok['imgs'], os.path.getsize(out) // 1024, 'KB')
        await b.close()

asyncio.run(main())
