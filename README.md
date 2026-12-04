# Tompkins Software Systems website

Company website for Tompkins Software Systems LLC. Static HTML, CSS, and a few lines of JavaScript, assembled by a small build script and published to GitHub Pages.

Working draft. The site is complete except for the items under "Before going live" below.

## How it is put together

```
src/
  pages/          one file per page: a metadata comment, then the page body
  pages/products/ one page per product
  pages/upfront/, pages/pass-muster/  the product family pages (one folder per family)
  pages/products.html           Our products (the families, plus Witch Card)
  pages/customer-products.html  Customer products (IntelliSafe, Phantom Soldier) as case studies, and how a build works
  pages/services.html           What we build: the six kinds of systems (SYS-01 to SYS-06)
  pages/start.html              Start a build: the intake form
  pages/try/                    the eleven sample apps
  partials/       head.html (doctype, head, header, nav) and footer.html
  assets/         css, js, fonts, img (img/products holds the product screens,
                  img/families the family marks; css/family.css the family styles)
  static/         files copied to the site root as is (manifest, .nojekyll)
build.py          assembles src/ into dist/ and writes sitemap.xml and robots.txt
tools/refresh_screens.py      captures the product screens from the live products
tools/og/                     draws the link preview pictures (src/assets/img/og/)
tools/try/grab_apps.py        captures the eleven sample apps for the home page's wall (src/assets/img/try/)
tools/capability/             the capability statement source and the script that renders its PDF
.github/workflows/pages.yml   builds and deploys to GitHub Pages on every push to main
.github/workflows/screens.yml refreshes the product screens once a day
```

Each page starts with a comment block the build script reads:

```html
<!--
title: About
description: One sentence for search engines and link previews.
nav: about            which top-nav item is highlighted
priority: 0.8         sitemap priority (optional)
-->
```

Optional keys: `body_class` (a class on `<body>`, the home page uses `home`), `styles` and `scripts` (comma-separated files under the site root, loaded on that page only), `og_image` (the page's own link preview picture, under the site root; pages without one use `assets/img/og/site.jpg`), `theme: light` (the page keeps its own light look; see "One dark world"), `redirect` (the page has moved; sends visitors on and stays out of the sitemap), and `noindex`.

Inside a page, write `{{root}}` in front of any link to another page or asset (`{{root}}about.html`, `{{root}}assets/img/mark.svg`). The build replaces it with the right relative prefix, so pages in subfolders work and the site runs from a subpath or a root domain without changes.

## One dark world

The company's pages are drawn dark: steel, a faint drafting grid, and a sky glow behind everything (one fixed layer, `body.dark::before` in `site.css`). It is done with the design tokens, not a second stylesheet: the build puts `dark` on `<body>`, and `body.dark` points `--paper`, `--surface`, `--ink`, the blues, the status colors, and the button tokens (`--btn-bg`, `--btn-ink`) at dark values. The header takes the same values on every page. A light piece inside a dark page takes the light values back: the class `t-light`, or one of the pieces listed with it in `site.css` (the sample apps' screens, the sheets of paper in How a build goes, Upfront's own cards, the logo tiles on the brand page, the closing Start a build band). Pages with a look of their own say `theme: light` in their metadata and keep it under the dark header: the two family pages, Billhead, Part 107 Prep, and IntelliSafe. A new company page needs nothing; a new light island needs `t-light`.

## The home page

The home page opens with the stage: a sample system that builds itself. The TSS shield flies in and lands in the window's title bar, the app is drawn as a blueprint on a dark grid, its parts arrive in order, the counters count up, and the window goes Live. Four scenes take turns every 6.4 seconds (work orders for public works, a permit desk, park district reservations, and an estimate for a small business), each in one of the Try page's palettes, with tabs to pick one, a pause button, and a "Use this one" link to the same app on the Try page. It pauses when it is off screen or the tab is hidden, and tilts toward a mouse pointer. Under it is **Put your name on it**: the visitor types their organization's name and the system builds again under that name ("Elgin Parks work orders"). The name is written with `textContent`, never as markup, and is kept in `sessionStorage` (`tss-org`) for that browser tab only, so the Start a build form can fill in the organization; the privacy policy says so.

Then 01 What we build (six tiles, each with a mark that draws itself), 02 How a build goes, 03 Our products and Also from TSS, 04 Customer products, 05 Try it (the eleven sample apps drift past in two rows; pictures in `src/assets/img/try/`, made by `tools/try/grab_apps.py`), the veteran-owned band with the capability statement, and a light Start a build band before the footer.

How a build goes is one story read three ways (`stage.js`, part 4). On wide screens the section pins and the page's own scrolling moves it along: the four steps, the papers, and a week counter. On phones and narrow screens it plays once when it arrives, and a slider drags it from the first call to the live system. With reduced motion every paper shows finished.

Phones get one section per screen. On a phone the stage's canvas is 340 wide and as tall as the first screen has room for (`--ch`, set by `fit()` in `stage.js`), so the opening fills a short phone and a tall one alike; the lists inside run past the bottom edge the way a real app's would (`data-clip`). Each section's pieces arrive once as it lands (`html.js-arrive`, `section.arrived`); desktop keeps the site-wide fade-ins.

It lives in `src/pages/index.html` (markup; the work orders scene is written in the page so it shows without script), `src/assets/css/home.css` (styles), and `src/assets/js/stage.js` (the stage and the How a build goes story). The other scenes are HTML strings in `SCENES` at the top of `stage.js`. The apps are drawn at a fixed 560 by 350 pixels (340 wide below 470 pixels of screen width) and scaled to the window with `--k`; parts marked `data-b` are measured and drawn as the blueprint. Nothing is sent anywhere.

## The sample apps (try/)

The Try page (`src/pages/try/index.html`, with `home.js` and `sfx.js`) holds the eleven working sample apps. Everything runs in the visitor's browser and is gone when the tab closes.

- **Eleven sample apps** (`#try`). The visitor picks who they are and gets a working sample app in a device frame: work orders (public works), a permit desk (local government), reservations with a conflict check (park district), an estimate builder (small business), pre-trip inspections (fleet and trucking), resident requests, dues, and notices (property and HOAs), volunteer shifts (nonprofit), members, renewals, and events (membership organization), a season scheduler with standings (sports league), a course player with a quiz and a certificate (learning platform), and a licensing console (my own idea). Each app is an object in `home.js` with `views`, `init` (the sample data), `render`, `act` (clicks and form submits), and optionally `live` (inputs that update numbers without redrawing). The shell at the bottom of the file draws the top bar, the side navigation or phone tabs, and the main area, and wires events by delegation. Exports are real CSV and SVG downloads built in the browser.
- **Each app has its own look.** Every audience in `AUD` carries a `look` (palette, font, layout, icon) that the app starts in, so switching apps changes the whole feel. The four layouts in `LAYOUTS` change where the navigation lives and the density and corner radius through CSS variables on `.screen[data-layout]`. On the desktop they are a sidebar (Classic), tabs across the top (Tabs), an icon rail (Compact), and pills (Friendly); on the phone the same four become bottom tabs, a scrolling strip under the title, a menu button with a slide-in drawer, and pills, so the phone has four looks of its own (`data-shell` on `.screen` names the shell actually drawn). Eleven palettes, one per app, in `PALETTES`.
- **Desktop and phone, palette and font.** The desktop screen is drawn at 720 by 450 pixels and scaled to fit its column; the phone frame is 320 wide. Narrow viewports start on the phone layout. The swatches show each palette's two main colors; the last swatch opens the device's own color picker and `derivePalette()` builds a whole palette from that one color. The font menu shows every typeface in itself. Both set CSS variables on the screen (`--ui-top`, `--ui-accent`, `--ui-font`, and so on; the defaults are at the top of the `.screen` rule in `home.css`); the choices are in `PALETTES` and `FONTS` in `home.js`, and each app keeps its own choice for the visit. A non-default look is mentioned in the drafted contact message. Reset restores the sample data for the current app and keeps the look.
- **The pickable typefaces** live in `src/assets/fonts/picker/` (Inter, IBM Plex Sans, Atkinson Hyperlegible, Nunito, Barlow, Space Grotesk, Lora, Merriweather, JetBrains Mono; all SIL Open Font License, licenses alongside), subset to Latin at two weights with fontTools. Barlow Semi Condensed (500, 600 and 700) sits beside them for the IntelliSafe page only; it is part of the Barlow project and covered by `OFL-barlow.txt`. They are declared in `home.css` and a font is only downloaded when it is shown. To add one, drop in the two WOFF2 files and the license, add the `@font-face` rules, and add an entry to `FONTS`.
- **Sound and motion.** `assets/js/sfx.js` makes a handful of small sounds with the Web Audio API (a tick for a view change, a page turn for a new app, a pop for an added item, a stamp for an approval, a chime for an export, a paint splat for a palette) with no audio files. Sound is on in the sample apps until the visitor turns it off with the speaker button, and the choice is kept in that browser; the audio context starts on the first tap. The sample apps are the only place on the site with sound. A palette choice lands on the screen as an animated paint splash (an SVG blob and droplets drawn on the spot). Apps set `st.flash` (a new card), `st.stamp`, `st.chime`, or `st.err` and the shell plays the matching cue and animates the card. Stat tiles count up when a view opens, and a palette choice spreads across the screen from the swatch.
- **The reveal.** On load and on every switch, the app is drawn twice: the built one, and a blueprint copy (`.plan`) on top that is wiped away left to right with a brass scan line. The blueprint is the same markup with the colors stripped by CSS, so it never needs its own drawing. The headline arrives a word at a time, the contour map (`assets/img/contours.svg`, generated once with marching squares over smooth noise) drifts with the scroll, and section labels and product cards draw in as they enter the viewport. All of it is off for visitors who prefer reduced motion.
- **Start from this.** The box under the device opens the Start a build page with the visitor's kind of organization picked and a message prefilled through URL parameters (`?for=<audience>&topic=build|idea&draft=...`); `site.js` reads them.
- To add an audience, add an entry to `AUD` (label, kind, title, why, ask, hint, topic, app) and a matching radio in `index.html`. To change sample data, edit the `init` function of the app.

## Start a build and the forms

`start.html` asks who the system is for (thirteen chips), what needs to work, who will use it, the size, when it is needed, what it has to work with, and how to reach the visitor. The site has no server, so the contact form and the Start a build form (`data-compose` on the form) write the message out and open it in the visitor's own email app with `mailto:`, addressed to admin@tompkinssoftwaresystems.com. If the email app does not open, the message appears under the form with Copy it and Open my email app again. If a form-to-email service is ever added, its URL goes in `CONTACT_ENDPOINT` in `site.js` and the forms post there instead. The privacy policy says how the forms work.

## Motion on every page

`site.js` marks cards, list items, section heads, figures, and form groups with `.rv` and toggles `.in` as they enter and leave the viewport, so things fade in as they arrive and out as they go, with a small stagger among siblings. A brass reading line under the header shows how far down the page the visitor is, and the contour map behind every dark band drifts with the scroll (`--py`). Buttons lift, cards lift, nav links underline, and page heads arrive with a short rise. All of it is off for visitors who prefer reduced motion. Product cards and section labels on the home and products pages also get `.seen` once, the first time they come into view, which is what draws them in.

The Reduce motion switch in the header turns motion off on any device, whatever its settings. It sets `data-calm` on `<html>` and keeps the choice in the browser (`localStorage`, key `tss-calm`); a line in the head sets it before the page paints. `window.TSS.motionOff()` is true when either the switch or the system setting asks for less motion, and pressing the switch fires a `tss:calm` event that the stage listens for.

## The retired Invoice Creator

The free TSS Invoice Creator that lived at `invoice-creator.html` was replaced on November 3, 2026 by Billhead, its own app at invoice.tompkinssoftwaresystems.com (repo Tompkins52/Invoice). The page is kept, out of the sitemap, for old links: a visitor with nothing saved from the old tool goes straight to `products/billhead.html?from=invoice-creator`, which shows a one-line "now Billhead" note. A visitor whose browser still holds an invoice from the old tool (`localStorage`, key `tss-invoice-creator`) sees it named, with a **Move it to Billhead** button and a **Forget it on this device** button. The move opens Billhead with the invoice inside the link after `#import=` (base64url JSON; browsers never send the part after `#` to a server), and Billhead fills in the company profile and the invoice from it. A logo too large for a link is left behind with a note. The old tool's `invoice.js` and `invoice.css` are gone.

## Product pages

Each product page starts with the real screens (`src/assets/img/products/`, WebP, 1100 pixels wide for desktop and 390 for phone), then a piece of the product to try, then a six-item feature grid with the long details in a disclosure, three more screens, a facts strip, and the release history. The interactive pieces live in `src/assets/js/product.js` and `src/assets/css/product.css`:

- **IntelliSafe** (`#demo-safe`). A drag-to-compare between a paper sign-in sheet (inline SVG) and a compliance matrix. The handle is a native range input, so it works with a keyboard. Above it, the two-minute product video (`assets/video/intellisafe.mp4`, poster `intellisafe-poster.jpg`, captions `intellisafe.vtt`) in the same `.watch` section the Witch Card page uses; captions show by themselves while the sound is off. The page is drawn in IntelliSafe's own look, the same as the app and its front door, not the TSS forest and brass: night navy with a moving green gradient and a faint site grid, caution tape with the module names, signal green and mint, Barlow and Barlow Semi Condensed. Those styles are in `src/assets/css/intellisafe.css`, scoped to `body.safe-page` (set with `body_class`), so the site header and footer stay the same as on every other page. The app opens on a front door; the screens are captured from its training list at `#/dashboard`.
- **Part 107 Prep** (`#demo-107`). The question of the day rotates by day of year through the `QUESTIONS` list. Add questions there; each has a category, the choices, the correct index, an explanation, and the regulation it comes from.
- **Billhead** (`#demo-bh`). What a year of invoicing costs once paid downloads start: two sliders (invoices a month, the share that are advanced) and the three ways to pay, singles, packs topped up with singles, or the year pass, with the cheapest marked. The prices are `BH` at the top of the Billhead section in `product.js` and must match `M.PRICING` in the app's `js/model.js`. Billhead is shown with a desktop frame and a phone in its hero and as three phones in its cards; every button uses the short address builtbytss.com/billhead/ (`src/pages/billhead/index.html`, `go:`).
- **Which Card** (`#demo-wc`). The app's answer screen in a phone frame, with six cards and ten stores. The app opens with "You're at" and the store your location finds; in the demo, tapping a store stands you in it. `WC_CARDS` and `WC_STORES` are copied from the app's card data and dated on the page; `wcRank` ranks them the way the app does (cards the store takes, then the most money, then purchase protections and the lower fee). If the app's rates for those six cards change, update `WC_CARDS` and the date. Which Card is an app for phones, so it is shown only in phone screens: the hero (`.phero-phones`), the product cards on the home and products pages (`.prod-app`, `.phones`), and the screens grid (`.screens-grid.phones`). The QR code in its hero opens the app and shows only on computers. Every Witch Card button and the QR code use the short address builtbytss.com/witch-card/ (the older /which-card/ forwards too) (`src/pages/which-card/index.html`), which forwards at once to wherever the app lives, set with `go:` in that page's metadata. When the app's own domain answers, change `go:` there and every link and printed QR code follows.

## Product families

The apps are published in families, and more families will be added, so site copy never gives a count of them ("in families", "our families"). Each family is its own brand, with its own name, mark, colors, and typeface; TSS is the maker of all of them. Every app keeps its own name, and its logo is drawn from its family's mark: the family's tile, colors, and drawing style, with the app's own symbol.

- **Upfront for Small Business** ("Upfront" after the first mention): apps that help a small business run and sell its own work: plain prices (no hidden fees, no contract, cancel anytime), no ads, never a cut of the customer's money, records that belong to the business. No subscription is Billhead's own promise, not the family's, since fleet tracking will have running costs. Navy (`#172e4e`) and paper with the awning red (`#f34d38`), IBM Plex Sans. Mark: a striped shop awning over a white arrow; each app's mark is drawn the same way, a navy tile, a white object, and one red accent with a navy keyline around it (Billhead's bill and stamp, Fleet tracking's truck and pin, Timesheets' time card and clock), and each app opens with the family's launch animation: its mark and name, then "by Upfront for Small Business". Page: `src/pages/upfront/index.html` (builtbytss.com/upfront/). In it: Billhead. Planned: fleet tracking, timesheets.
- **Pass Muster Training** ("Pass Muster" after the first mention): study apps for licenses, certifications, and entrance exams on one study engine. Part 107 Prep's night, cream, and amber, Barlow. Named Squared Away Training until November 7, 2026; `src/pages/squared-away/index.html` forwards the old address. Its own logo is still to come; until then the mark is the framing square and check it started with. Page: `src/pages/pass-muster/index.html` (builtbytss.com/pass-muster/). In it: Part 107 Prep. Planned: PMP exam prep, CDL knowledge test prep, ASVAB prep.
- Witch Card is our own app outside the families ("Also from TSS" on the Our products page). IntelliSafe (licensed by Tompkins Software Systems LLC, built for IntelliSafe Systems LLC) and Phantom Soldier (Project Veteran Overwatch, pro bono) are customer products, on `customer-products.html`; their product pages carry a "Customer product, built for ..." tag and `nav: customer`.

The family colors and type are CSS variables on `.fam-up` and `.fam-sq` (Pass Muster's class, kept from its first name) at the top of `src/assets/css/family.css` (`--f-main`, `--f-deep`, `--f-accent`, `--f-font`, and so on); a family page puts the class on `<body>` through `body_class`, and the cards and blocks carry it themselves. The marks are `src/assets/img/families/upfront-mark.svg` and `pass-muster-mark.svg`, also offered for download on the brand page. IBM Plex Sans and Barlow come from `assets/fonts/picker/`.

To add an app to a family: its card goes in the family's block on `products.html` (`.fam-block`), in the family card on the home page (`.fam-card`, the `.fam-apps` list and the phones), and under "In the family" on the family page; its product page gets the `.fam-tag` link in the hero (in place of the "Product" eyebrow), a Family row in the facts strip, and `nav: products`; and the footer lists it under the family. A planned app is a dashed card (`.planned-card` in a `.planned-row` under a "Planned" heading) with a Planned badge until it is in testing; each family block ends with one newsletter sign-up (`.fam-signup`). The home page's Pass Muster card also shows the next planned app as a drawn phone (`.phone-planned`). Store listings for a family's apps end with the family line, for example "Billhead is part of Upfront for Small Business, small business apps from Tompkins Software Systems: builtbytss.com/upfront". A family page's hero shows its first app on two phones with the next planned one drawn beside them (`.fam-stage`, colored by the family's tokens).

To add a family: give it a class with its own tokens at the top of `src/assets/css/family.css` (copy `.fam-up` and change the values), its mark in `src/assets/img/families/`, and a page in its own folder (`src/pages/<name>/index.html`, with `nav: products`, `styles: home.css, family.css`, and its class in `body_class`). Then add a block on `products.html` (a `.fam-block` with its own `.fam-signup`) and a link in the jump row at the top (`.fam-jump`), a card on the home page (`.fam-card` inside `.fam-duo`; the cards wrap to as many columns as fit), a sheet on the brand page (`.fam-sheet`), and a heading with its apps in the footer's Our products column. Then add its apps as above.

The top navigation is What we build (`nav: services`), Our products (`nav: products`), Customer products (`nav: customer`, also used by the Who we work with page), About, the Reduce motion switch, and the Start a build button (`nav: start`); the two products pages share a pair of tabs at the top (`.ptabs`). Contact, Updates, and the newsletter are in the footer. The full navigation shows from 880 pixels up; narrower screens use the menu button. The sample apps are at `try/`.

### The screens keep themselves current

`.github/workflows/screens.yml` runs `tools/refresh_screens.py` once a day (and on demand from the Actions tab). The script opens each live product in a headless browser, captures the same screens the site shows, and compares each one with the file in the repository. The comparison is visual: both images are shrunk and blurred, and the result is the percent of the picture that moved, so a changed date or a timer does not count, while a new layout, a new color, or a missing section does (the threshold is 2 percent; the practice exams are captured with a fixed random sequence so they show the same questions every day). When a screen has changed, the workflow commits the new file as `github-actions[bot]` and starts the deploy workflow, so the site follows the products without anyone touching it. A product that is down, or that answers with something other than its own page, is skipped and listed in the run summary rather than replaced. "Force" on a manual run recaptures everything.

To add a screen: capture it in `SCREENS` in `tools/refresh_screens.py` (a file name, a product, desktop or phone, and a recipe) and reference the file from a page. To run it locally: `pip install playwright pillow`, `playwright install chromium`, then `python3 tools/refresh_screens.py --dry-run`. The `SCREENS_SAFE`, `SCREENS_PM`, `SCREENS_P107`, `SCREENS_PS`, `SCREENS_WC`, and `SCREENS_BH` environment variables point it at local copies. Billhead keeps invoices on the device too, so its recipes write a sample company into the app's storage first (`BH_SEED`: Hart Electric, two projects billed in stages, and invoices in every state, with dates counted from today so the sample never ages). Which Card keeps everything on the phone, so its recipes first write a sample wallet into the app's storage (`WC_SEED`), with location on. The phone's position and the OpenStreetMap lookup are faked (`WC_HERE`, `WC_PLACES`), so the app opens at the same gas station every day and shows "You're at Shell" the way it does at a real pump.

Text on the site (status labels, feature lists, release notes) is still written by hand; the workflow only keeps the pictures honest.

## Build and preview locally

Python 3.8 or newer, nothing to install.

```
python3 build.py
python3 -m http.server -d dist 8000
```

Open http://localhost:8000. The build also prints the revision date that appears in the footer.

## Deploying

Pushing to `main` runs the workflow, which builds the site and deploys it to GitHub Pages. One-time setup in the repository settings:

1. Settings, Pages, "Build and deployment", Source: **GitHub Actions**.
2. Push any commit (or run the workflow from the Actions tab). The site appears at https://tompkins52.github.io/TSS/ within a couple of minutes.

The repository must be public for Pages on a free personal account; it is.

### The domain

The site lives at **builtbytss.com** (since December 4, 2026). Both domains are registered at Cloudflare in the same account.

- **builtbytss.com:** four `A` records for the apex pointing at GitHub Pages (185.199.108.153 to 185.199.111.153) and a `CNAME` for `www` pointing at `tompkins52.github.io`, all DNS only (grey cloud) so GitHub can issue the certificate. Settings, Pages, Custom domain is `builtbytss.com`, with Enforce HTTPS on. The base address the build uses is `DEFAULT_BASE_URL` in `build.py` and the fallback in `.github/workflows/pages.yml`; a repository variable `SITE_BASE_URL` would override both (none is set).
- **tompkinssoftwaresystems.com** stays registered for good and forwards: its apex and `www` records are proxied (orange cloud), and the redirect rule "Forward to builtbytss.com" (Rules, Redirect Rules) sends every request for those two hostnames to the same path on https://builtbytss.com with a 301, keeping the query string. Old links, printed QR codes, and the privacy links in the store listings keep working.
- **The app subdomains stay on the old domain** and are DNS only, untouched by the redirect: `invoice.`, `witch-card.`, `intellisafe.`, `part107.`, and `fitness.` (each a `CNAME` to `tompkins52.github.io`, served by its own repository). The Witch Card Android app reads its card list from `witch-card.tompkinssoftwaresystems.com/data/`, so that address must keep serving those files, never redirect.
- **Email** stays admin@tompkinssoftwaresystems.com (Cloudflare Email Routing on the old domain). The Google Play developer account and other services sign in with it, which is the other reason the old domain must never lapse.

## Before going live

Everything below is a placeholder or a decision that is still open. Nothing here is a bug.

- [ ] **Contact details.** The email address, admin@tompkinssoftwaresystems.com, is published on `src/pages/contact.html`. Add a phone number there when there is one, and add a `.well-known/security.txt` (RFC 9116) with the email address; government buyers look for it.
- [ ] **Newsletter provider.** Pick a mailing list service that accepts a plain form POST (Buttondown, Mailchimp, and similar all do) and put the form URL in `NEWSLETTER_ENDPOINT` at the top of `src/assets/js/site.js`. Until then the form explains that the list is not open yet.
- [ ] **Contact form provider (optional).** The contact and Start a build forms open the visitor's own email app, so nothing is needed. To receive them without the email app, put a form-to-email service URL in `CONTACT_ENDPOINT` in `site.js`. The forms include a honeypot field named `website`; configure the service to drop submissions where it is filled in.
- [ ] **Confirm every claim on the About, Customers, Veteran-owned, Support, Accessibility, and Phantom Soldier pages** reads the way you want it to. In particular: the response-time commitments on the Support page, the "we plan to apply for state certification" line on the Veteran-owned page, the NAICS codes, and the description of what Tompkins Software Systems does for Project Veteran Overwatch.
- [ ] **Dates on the Updates page** are month-level for the product releases. Tighten them if you want exact dates.
- [ ] **App store links.** When Part 107 Prep is live on the App Store and Google Play, add the store badges and links to `src/pages/products/part-107-prep.html` and change its status labels. The privacy policy URL for the store listings is `privacy.html#part-107-prep` and the support URL is `support.html#part-107-prep`. The same goes for Which Card when its store versions are approved: `src/pages/products/which-card.html`, the product cards on `index.html` and `products.html`, `privacy.html#which-card`, and `support.html#which-card`.
- [ ] **Billhead prices.** Billhead is free during launch; the site states the prices (any invoice under $100 free, first invoice free, 99 cents and $1.99, packs, $99 a year). When payments switch on in the app, change "Free during launch" on `products/billhead.html`, the cards on `index.html` and `products.html`, the Upfront page (`upfront/index.html`, including the price tag in its hero), section 04 of the home page, and the Billhead sections of `privacy.html` and `terms.html`. The store versions, when they exist, get the same badges and links treatment as Part 107 Prep.
- [x] **Link preview pictures.** The main pages have their own (`src/assets/img/og/`, set with `og_image:`); the rest use `src/assets/img/og-image.png`. To redraw them after a headline or a screen changes: build and serve the site, run `python3 tools/og/grab_stage.py /tmp/og http://localhost:8000/`, then `python3 tools/og/make_og.py . /tmp/og src/assets/img/og` (the wording for each picture is in `PAGES` at the top of `make_og.py`).
- [ ] **Capability statement.** `src/assets/docs/tss-capability-statement.pdf`, one page, rendered from `tools/capability/statement.html` with `python3 tools/capability/render.py`. When the SAM.gov registration is active and the CAGE code is assigned, change that line in `statement.html` (and on the Customers page), render again, and commit the PDF.

## Brand

Colors, typefaces, and logo usage are documented on the site itself at `brand.html`. The design tokens are the CSS custom properties at the top of `src/assets/css/site.css`; changing a color there changes it everywhere. The logo files in `src/assets/img/` have the type outlined, so they do not depend on the fonts.

The typefaces (Montserrat and Public Sans, with Source Serif 4 kept for the sample apps) are self-hosted under the SIL Open Font License; the license texts are in `src/assets/fonts/`. JetBrains Mono, from `src/assets/fonts/picker/`, sets the small labels across the site (`.eyebrow`, `.mlabel`, the system codes); the other typefaces in that folder are for the sample apps. The contour map behind every dark band is `src/assets/img/contours.svg`.

## Writing rules

Plain, specific, short. No exclamation points, no em dashes. Status labels are literal. See the Voice section of `brand.html`.

## License

Site content and design: copyright Tompkins Software Systems LLC. The fonts are under the SIL Open Font License (see `src/assets/fonts/`). Product licenses are listed on each product page.
