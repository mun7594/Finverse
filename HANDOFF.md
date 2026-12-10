# Finverse Payment — Build Handoff

**For:** whoever (human or LLM) builds pages 02–05.
**Goal:** four more pages that look and feel like they were built in the same hour as the homepage.
**Status:** homepage (`index.html`) is built and deployed. Pages 02–05 are not started.

---

## 0. Read this first

**The homepage is the specification.** This document explains the *why* and the *rules*; `index.html` is the source of truth for the *values*. When they disagree, `index.html` wins.

**Do not rewrite the CSS or JS.** The design system already lives in two shared files — `styles.css` and `app.js`. Every new page links the same two files and adds only its own section-specific rules; re-deriving the system per page is how sites drift.

```html
<link rel="stylesheet" href="styles.css">   <!-- in <head>, after the Google Fonts link -->
<script src="app.js"></script>              <!-- last script at the end of <body> -->
```

Put page-specific CSS in its own file (`pricing.css`) loaded *after* `styles.css`, or append it to `styles.css` under a clearly commented section. Never fork `styles.css` into a per-page copy.

**Three hard rules that are easy to break by accident:**

1. **Aqua fill (`#19E3B1`) is reserved for the `Book a demo` button and nothing else, on every page.**
2. **One content width.** Every heading, paragraph, card and button on every page starts and ends on the same vertical lines. Verify by measurement, not by eye (§5).
3. **The homepage owns the only looping animation.** Nothing on pages 02–05 may loop perpetually.

---

## 1. The business

Finverse Payment is a **Payment Service Provider (PSP)** — B2B infrastructure sitting between a business and the world's money rails. One API replaces the half-dozen banking, card-network and local-method relationships a company would otherwise need to take money in and send money out.

It is **not** a consumer wallet, not a bank, not a crypto product. The customer is the merchant.

**Three operations:**
1. **Pay-in** — accepting cards, bank transfers, UPI and wallets, domestic and international
2. **Pay-out** — programmatic disbursement to vendors, marketplace sellers and bank accounts, settling under ten seconds
3. **Cross-border** — 135+ currencies, 40+ local methods, no local entity required

Risk and compliance (fraud scoring, 3DS2, KYC/AML, PCI-DSS, ISO 27001, SOC 2) is a layer through all three, not a fourth operation.

**The product removes three specific frictions.** Every page should ladder back to one:
- fragmented APIs → one integration
- T+2/T+3 settlement → instant
- opaque fees → a published table

### Two buyers, both must be convinced

| | Cares about | Convinced by |
|---|---|---|
| **Technical evaluators** (CTO, VP Eng, lead dev) | API cleanliness, webhooks, uptime SLA, SDKs, sandbox, PCI scope reduction | Interactive product previews, visible architecture |
| **Commercial decision-makers** (founder, CFO, head of ops) | Checkout conversion, settlement speed, MDR/fees, multi-currency, compliance | Fee comparison tables, uptime/volume metrics |

### The single conversion goal

**`Book a demo` is the only primary CTA on the entire site.** Not signup, not free trial. Every page ends with it. This comes from §9 of the client brief and is non-negotiable.

---

## 2. What already exists

`index.html` — the homepage, in this order:

| # | Section | id | What it is |
|---|---|---|---|
| — | Nav | — | Fixed, transparent → solid on scroll, mobile menu |
| 1 | Hero | `.hero` | Headline, subhead, CTA, 3D currency sphere, looping dual-panel |
| 2 | Trusted by & compliance | `#trust` | Two counter-scrolling marquee lanes |
| 3 | Core value pillars | `#features` | 5-tile bento, 3 with images |
| 4 | Performance & metrics | `#metrics` | Count-up stats + 90-day uptime strip |
| 5 | Security & compliance | `#security` | Sticky trust-centre dossier, 4 certifications |
| 6 | FAQ | `#faq` | Image collage + 6-item accordion |
| 7 | Platform / final CTA | `#platform` | Copy left, 3D payment cards right |
| 8 | Footer | `footer.ft` | Globe + 5 offices, 4 link columns, channels, legal, wordmark |

**Still missing from the homepage IA:** *Interactive Product Showcase* and *Customer Success Stories*. See §8 before adding either.

**Supporting files:**
- `finverse-cards-3d.js` — 3D payment cards (supplied by the client, not written here)
- `finverse-currency-sphere.js` — 3D currency sphere with inner world globe
- `Logo.png` — the F mark, transparent background

---

## 3. Design system — copy these exactly

Palette name: **Night Rail**. Reference point is a network operations centre: deep neutral black, heavily restrained colour, one saturated signal hue meaning *live, moving, settled*.

**Governing principle: colour is scarce.** The site is near-monochrome. Saturation marks state; it does not decorate.

```css
:root{
  --void:#06080B; --surface:#0A0E14; --raised:#111722; --line:#1A2231; --line-strong:#2A3647;
  --text:#EDF2F8; --text-2:#9AA8BC; --text-3:#6B7C93;
  --aqua:#19E3B1; --aqua-lift:#6CF7D8; --sky:#54B8FF; --gold:#F0B860; --cobalt:#1B3FA0;
  --warn:#FF8A4C; --err:#FF5D6E;
  --f-d:'Space Grotesk',sans-serif; --f-b:'Inter',system-ui,sans-serif; --f-m:'JetBrains Mono',ui-monospace,monospace;
  --gut:24px; --wrap:1240px; --r:8px; --nav:74px;
}
```

### Contrast, measured against `#06080B`

| Token | Ratio | Rule |
|---|---|---|
| `--text` | 17.4:1 | Headings, primary copy |
| `--text-2` | 8.3:1 | Body, subheads |
| `--text-3` | **4.7:1** | At the AA floor. Never below 14px, never load-bearing |
| `--aqua` | 12.1:1 | **Reserved for the demo CTA** + live indicators + success |
| `--sky` | 9.2:1 | Links, active nav, focus rings |
| `--gold` | 11.2:1 | Recommended tier, metric numerals, value callouts only |
| `--cobalt` | **~1.6:1 — fails** | Atmosphere only: blurred glows ≤18% opacity. Never text, never a border |
| `--warn` | 8.6:1 | Orange, deliberately not amber, so it never reads as `--gold` |
| `--err` | 6.7:1 | |

**`--text-3` fails on any lifted surface.** On the `#131A28` trust rail it measures 4.1:1. Anything moved onto a lighter background must step up to `--text-2`. This is invisible by eye — it has already caused one bug.

### Usage rules

- Aqua on no more than ~5% of any viewport. Past that it stops signifying.
- Success deliberately **is** the brand aqua. In a payments product, "money moved successfully" is the brand.
- Gold appears in exactly three contexts: recommended pricing tier, key metric numerals, value callouts.
- The logo gradients `#001780 → #0077B6 → #00D4C3`. The palette sits brighter and greener on purpose, so the mark reads as the anchor and the UI as the signal.

---

## 4. Typography

```html
<link href="https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@500;700&family=Inter:wght@400;500&family=JetBrains+Mono:wght@400;500&display=swap" rel="stylesheet">
```

| Face | Weights | Job |
|---|---|---|
| **Space Grotesk** | 500, 700 | Display, headings, **all button labels**, metric numerals, footer wordmark |
| **Inter** | 400, 500 | Body, UI, nav, forms, answers |
| **JetBrains Mono** | 400, 500 | Fees, metrics, currency codes, transaction IDs, API event names, code, eyebrow labels, cursor label |

JetBrains Mono's tabular figures are why the fee matrix aligns. Do not substitute a proportional face in any numeric table.

### Scale

```css
.hero__h  { font-size: clamp(2.5rem, 7vw, 5.75rem); line-height:.98;  letter-spacing:-.035em }
.h2       { font-size: clamp(2rem, 4vw, 3.25rem);   line-height:1.06; letter-spacing:-.028em; max-width:17ch }
h3        { font-size: clamp(1.25rem, 2vw, 1.75rem);line-height:1.2 }
.sec__lead{ font-size: 17px; line-height:1.6; max-width:54ch; color:var(--text-2) }
body      { font-size: 16px; line-height:1.65 }
.eyebrow  { font-family:var(--f-m); font-size:11px; letter-spacing:.16em; text-transform:uppercase; color:var(--text-3) }
```

Every section opens with `.eyebrow` → `.h2` → optional `.sec__lead`. Keep that rhythm on new pages.

---

## 5. Layout

```css
--gut: 24px;        /* 20px below 600px */
--wrap: 1240px;
.wrap{ width:min(100% - var(--gut)*2, var(--wrap)); margin-inline:auto }
.sec { padding: clamp(72px,9vw,124px) 0 }
```

**One content width, no exceptions.** Headings, text, cards, buttons and rules align to the same column on every section of every page. Only backgrounds, images and decorative glows may bleed full-width.

**Verify numerically.** This is the single most common structural defect and it is invisible until someone notices the page looks "off":

```js
['.hero__h','#features .h2','#metrics .h2','.ft__legal']
  .map(s => Math.round(document.querySelector(s).getBoundingClientRect().left))
// → must all be identical, at 1440 / 1280 / 1100 / 375
```

A real bug caught this way: `.globe__in{width:100%}` silently beat `.wrap` because it had equal specificity and came later in the source, and the footer office cards bled edge-to-edge.

### Breakpoints in use

`980px` · `1000px` · `900px` · `600px` — plus `prefers-reduced-motion`.

> Known untidiness: there are two separate `@media (max-width:900px)` blocks. Harmless, but consolidate if you touch them.

---

## 6. Motion language

**One easing family across the whole site. Do not mix.**

- Entrances: `power3.out` / `power4.out`
- Morphs and state changes: `power3.inOut`
- Large transitions 0.8–1.2s · microinteractions 0.2–0.4s
- Stagger by word/line/row at 0.04–0.12s
- Text reveals **once** on entry and is never re-animated while being read
- No scroll hijacking anywhere

**Deliberate deviation already made:** the magnetic-button recipe normally returns with `elastic.out`. That mixes families, so magnets return on `power3.out` at 0.6s instead. Keep it.

**`prefers-reduced-motion` is respected everywhere** with a designed static alternative, never a broken or empty layout. There is a global CSS override plus per-component `REDUCED` guards in JS.

### Base-layer reveal

Add `data-reveal` to any element and it rises 30px and fades in once on scroll. This is the shared entrance language, exempt from the uniqueness rule, and available on every page.

---

## 7. Component contracts

Copy the markup patterns from `index.html`. These are the contracts:

| Class | What it is | Notes |
|---|---|---|
| `.cta` | **The demo button.** Aqua fill, two-arrow lock on hover | Add `data-magnet="0.25"` for the magnetic pull, `data-vf="BOOK"` for the cursor label. `.cta--sm` for nav |
| `.p2`-style filled slate | Other primary buttons | `#1A2231` fill. Never aqua |
| `.tlink` | Tertiary text link | Underline draws left-to-right |
| `.eyebrow` / `.h2` / `.sec__lead` | Section header stack | Use on every section |
| `.chip-c` | Mono pill, e.g. `PCI-DSS LEVEL 1` | |
| `.faq__it` | Accordion item | Vanilla JS, works without GSAP, one open at a time, `aria-expanded` tracked |
| `.dos__*` | Sticky scroll-spy dossier | Uses `onEnter`/`onEnterBack`, **not** `onToggle` — see §15 |
| `.vf` | Viewfinder cursor | Already global. Add `data-vf="LABEL"` to new interactive elements |

### The CTA mechanic

Two arrowheads separate, a line draws between them, they snap back — ~720ms. It is the same gesture as the logo and the hero's pay-in → pay-out story. **All CTA motion runs left to right.** Keep that grammar in anything new.

### Viewfinder cursor labels

`BOOK` (demo CTA) · `INSPECT` (data tables) · `COPY` (code blocks) · `OPEN` (links/nav) · `MENU` (burger). Pick from this set; don't invent new verbs casually.

---

## 8. Interaction budget — read before designing anything

The site follows a three-tier interaction model. **The budget is effectively full.**

| Tier | Allowance | Spent |
|---|---|---|
| **1 — Signature** | 1, max 2 | Hero dual-panel loop; 3D platform cards |
| **2 — Section level** | 2–4 | Metrics count-up; trust dossier scroll-spy; FAQ accordion |
| **3 — Micro** | Everywhere | Viewfinder cursor, CTA mechanic, link underlines, focus states, `data-reveal` |

### Types already consumed — cannot be reused

- **Marquee.** All marquee variants count as one type. The trust rail spent it. **Customer Success Stories cannot be a scrolling testimonial strip** — use a draggable stack or portrait selector.
- **Ambient cursor.** The viewfinder spent it. No spotlight, no trail, anywhere.
- **Perpetual loop.** The hero owns the only one. The metrics board plays **once** on scroll-in and rests. Keep that discipline.
- **WebGL.** Two contexts already (hero sphere, platform cards). **Do not add a third.** Both pause when scrolled out of view.
- **`●●●` heavy items.** Three.js is the one permitted. No Matter.js, no second WebGL feature.

### What this means for pages 02–05

Build them **quiet**. Section headers, `data-reveal` entrances, the CTA mechanic, the cursor, hover states on links. One Tier-2 interaction per page at most, and only where content genuinely earns it (the pricing toggle is the obvious one).

Quiet pages are not a compromise — they are what make the homepage land.

---

## 9. Background ladder

Backgrounds vary on a planned sequence so scrolling has rhythm. **Do not randomise.**

| Section | Background |
|---|---|
| Hero | `#06080B` + cobalt/aqua glows |
| Trusted by | `#131A28` — deliberately lifted, the brightest band |
| Pillars | `#06080B` — contrast from the tiles |
| Metrics | `#081026` — cobalt wash, a change of *temperature* |
| Security | `#0A0E14` — each panel carries its own tint + glow |
| FAQ | `#06080B` |
| Platform / CTA | gradient into `#07151B`, teal-tinted |
| Footer | `#06080B` |

**For new pages:** alternate `#06080B` and `#0A0E14` as the default rhythm, and use `#081026` or `#131A28` once per page at most as a deliberate jolt. Never two lifted sections adjacent.

---

## 10. Copy voice

- **Short, declarative, concrete. Numbers beat adjectives.**
- Headings state a claim, not a category. `Measured, not claimed.` not `Our Performance`. `Five problems, solved in one integration.` not `Core Value Pillars`. The IA names are structural labels — never display copy.
- Explain the *mechanism*, not just the benefit. "Type II tests whether controls actually operated across a window, not whether they existed on one day" beats "we are SOC 2 certified".
- Never repeat the same CTA sentence verbatim down a page.
- British/International spelling is **not** used — the copy is US-neutral (`tokenize`, `authorize`).

**Never fabricate** statistics, testimonials or named customers presented as real. See §12.

---

## 11. Canonical data — use these, do not invent

### Pricing

| | Starter | Growth | Enterprise |
|---|---|---|---|
| Monthly | $0 | $99 (waived above $50k/mo volume) | Custom |
| For | Startups, freelancers, early SaaS | Scaling e-commerce, marketplaces, mid-market | $250k+/mo |

### Fee matrix (the Pricing page needs this verbatim)

| Rail / service | Starter | Growth | Enterprise |
|---|---|---|---|
| Domestic credit & debit cards | 2.4% + $0.25 | 1.9% + $0.20 | Custom IC++ |
| UPI / instant bank transfers | 0.50% (cap $2) | 0.35% (cap $1.50) | Custom flat rate |
| Digital wallets (Apple Pay, Google Pay) | 2.4% + $0.25 | 1.9% + $0.20 | Custom |
| International cards | 3.4% + $0.25 | 2.9% + $0.20 | Custom |
| Multi-currency FX conversion | +1.2% mid-market | +0.8% mid-market | +0.4% mid-market |
| Recurring billing / subscriptions | +0.4% per charge | Included | Included |
| Standard payouts (T+1) | Free | Free | Free |
| Instant payouts (<10s, 24/7) | 1.0% ($0.50 min) | 0.25% ($0.25 min) | Negotiated |
| Chargeback / dispute fee | $15.00 (won: $0) | $10.00 (won: $0) | Custom |

**Enterprise also includes:** Interchange-Plus (IC++), dedicated Technical Account Manager, 99.995% uptime SLA, custom risk-rules engine, multi-entity routing, volume-tiered MDR.

### Metrics

`99.99%` historical API uptime · `<1.2s` average authorization · `135+` currencies · `40+` local methods · `$4.2B+` annualized volume

> ⚠️ The client brief labels these **"demo figures"**. Nobody has confirmed whether they ship as-is. Flag it; don't quietly present them as audited.

### Compliance

PCI-DSS Level 1 (service provider) · ISO/IEC 27001:2022 · SOC 2 Type II · 3DS2 / PSD2 SCA · GDPR · KYC/AML · tier-1 sponsor banks

### Contacts

| Purpose | Address | SLA |
|---|---|---|
| Enterprise sales | `sales@finversepay.com` | within 2 business hours |
| Developer support | `developers@finversepay.com` | `docs.finversepay.com`, `status.finversepay.com` |
| Partnerships | `partners@finversepay.com` | |
| Security disclosure | `security@finversepay.com` | |
| NOC | `noc@finversepay.com` | 24/7/365 |

Sales & onboarding hours: Mon–Fri, 8:00 AM – 8:00 PM local.

### Offices (5 — two real from the brief, three invented for this build)

| Country | Address | Source |
|---|---|---|
| United States | 548 Market Street, Suite 41200, San Francisco, CA 94104 — +1 (415) 890-4320 | brief |
| India | Level 14, FinTech Innovation Tower, Outer Ring Road, Bellandur, Bengaluru 560103 — +91 80 4568 9100 | brief |
| United Kingdom | 6th Floor, 120 Moorgate, London EC2M 6UR | invented |
| Singapore | 9 Battery Road, #15-01, Singapore 049910 | invented |
| Brazil | Av. Brigadeiro Faria Lima 3477, Itaim Bibi, São Paulo 04538-133 | invented |

### Footer / legal

Socials: `linkedin.com/company/finversepay` · `github.com/finverse-payments` · `x.com/finversepay`
Legal links: Privacy Policy, Terms of Service, Acceptable Use Policy, Cookie Preferences
Copyright: `© 2026 Finverse Payments Inc. All rights reserved.`

---

## 12. Placeholders and stubs — conventions

Finverse is a **fictional company**; this is an assessment build, so invented data is acceptable. But it must be *findable*:

- `data-placeholder` — invented content (company names, offices, people). Currently: Atlas Goods, Rivera Textiles, Koda Logistics, Vantage Labs, and the three invented offices.
- `data-todo="<what it should point to>"` — every link and CTA that doesn't resolve yet. Currently every nav link and both CTAs.
- Form stubs: `<form data-todo="wire to endpoint" onsubmit="event.preventDefault(); ...">`

**Keep both conventions on new pages.** Never present fabricated endorsements as genuine, and never leave a dead button with no marker.

---

## 13. Technical setup

```
index.html                      ← homepage markup only
features.html                   ← 02 Features
pricing.html                    ← 03 Pricing
about.html                      ← 04 About
styles.css                      ← the whole design system — shared by every page
app.js                          ← nav, cursor, reveals, accordion, hero loop — shared by every page
finverse-cards-3d.js            ← 3D payment cards
finverse-currency-sphere.js     ← 3D currency sphere + world globe
Logo.png                        ← F mark, transparent
```

Scripts, in this order, at the end of `<body>`:

```html
<script src="https://cdnjs.cloudflare.com/ajax/libs/gsap/3.12.5/gsap.min.js"></script>
<script src="https://cdnjs.cloudflare.com/ajax/libs/gsap/3.12.5/ScrollTrigger.min.js"></script>
<script src="https://unpkg.com/lenis@1.1.13/dist/lenis.min.js"></script>
<script src="https://unpkg.com/three@0.160.1/build/three.min.js"></script>   <!-- only if the page uses 3D -->
<script src="finverse-cards-3d.js"></script>                                 <!-- only if used -->
<script src="finverse-currency-sphere.js"></script>                          <!-- only if used -->
<script src="app.js"></script>                                               <!-- always last -->
```

`app.js` must come last: it reads `gsap`, `ScrollTrigger`, `Lenis` and the 3D mounters at parse time and degrades gracefully if any are missing — but only if they have already been defined.

**Pages 02–05 should almost certainly load only GSAP + ScrollTrigger + Lenis.** Three.js is 167KB gzipped — don't ship it on a page that doesn't render 3D.

### Page status

| Page | File | State |
|---|---|---|
| 01 Home | `index.html` | built |
| 02 Features | `features.html` | built — static, hover-only |
| 03 Pricing | `pricing.html` | built — static, hover-only |
| 04 About | `about.html` | built — static, hover-only |
| 05 Book a Demo | — | no separate page. Every `Book a demo` button opens the booking **modal** instead |

**The booking modal** is injected once by `app.js` (search `book-a-demo modal`) so all four pages share one definition — do not paste it into the HTML. It collects full name, organization, work email, phone and a preferred date + time, then shows a confirmation panel. Written in vanilla JS on purpose: it is the only conversion path on the site and must survive a dead CDN. It traps focus, closes on Escape / backdrop / ✕, returns focus to the button that opened it, and stops Lenis while open.

> ⚠️ **Submit is not wired to a backend.** It renders the confirmation locally and sends nothing. Point the form at a real endpoint before launch.

Pages 02–04 deliberately carry **no scroll reveals and no entrance animation** — only hover transitions. The homepage keeps all the motion; the inner pages stay quiet so the hero still reads as the loud moment. Nav/footer chrome is byte-identical across all four.

### Deployment

GitHub → Vercel, auto-deploys on push. `index.html` must stay named `index.html` or the root route 404s. Filenames are lowercase — Windows is case-insensitive and Linux is not, so `About.html` would 404 after deploy even though it works locally.

### Current payload (gzipped)

| Asset | Size |
|---|---|
| three.min.js | 167 KB |
| GSAP + ScrollTrigger + Lenis | 95 KB |
| earth-dark.jpg (sphere) | 93 KB |
| **Logo.png** | **208 KB** ← a 974×951 PNG shown at 28px. Resize or convert to SVG; biggest easy win on the site |
| index.html | 32 KB raw / ~7 KB gz |
| styles.css | 29 KB raw / ~6 KB gz — cached across all five pages |
| app.js | 16 KB raw / ~5 KB gz — cached across all five pages |

### The shared-file refactor is already done

The CSS and JS were extracted out of `index.html` into `styles.css` and `app.js`. Changing the nav is now **one** edit, not five, and pages 02–05 get both files from cache after the first page load. No build step; Vercel serves them as-is.

**Do not convert to React.** This site has almost no state; its interactivity is imperative DOM animation. React would add a build step and ~45KB of runtime to arrive at identical behaviour. If component reuse becomes essential, **Astro** is the right tool — component syntax, zero JS shipped by default, same static output.

---

## 14. The four pages

Every page: same nav, same footer, ends with a demo CTA, opens with `.eyebrow` → `.h2` → `.sec__lead`.

### 02 — Features
Sections per IA: How Finverse Works · Online Payment Processing · Recurring Billing & Subscriptions · Global Payments & Multi-Currency · Instant Payouts & Transfers · Fraud Detection & Risk · Developer Tools & Integrations · Analytics & Reporting · Demo CTA

Nine sections is a lot of scroll. Vary structure deliberately — alternate image-led and text-led, alternate two-column direction, use the background ladder. **Do not use nine identical card grids.** The bento already covers the "five pillars" at a high level; Features goes one level deeper on each.

### 03 — Pricing
Header · Starter/Growth/Enterprise · Transaction fee comparison · Custom enterprise · Pricing FAQ · Demo CTA

The fee matrix is the heart of this page and the whole reason JetBrains Mono is in the system — set it in mono with tabular figures so columns align. `--gold` marks the recommended tier (Growth). This page may justify **one Tier-2 interaction** — a monthly/annual or volume toggle. Reuse the `.faq__it` accordion pattern for the Pricing FAQ rather than inventing a new one.

### 04 — About
Mission · Our story · Security architecture · Regulatory compliance · Leadership & advisory · Banking & technology partners · Demo CTA

⚠️ **Leadership needs invented people.** Mark every one `data-placeholder`. Do not attach invented quotes to real-sounding names without that marker. Security architecture and regulatory compliance overlap heavily with the homepage's trust dossier — go deeper (architecture diagrams, data residency, incident response) rather than repeating the four certifications.

### 05 — Book a Demo
Hero · Demo request form · What happens next · Department contact cards · Office locations & support hours · Demo FAQ

This is where the whole site has been pointing, so it should feel like an arrival, not a form dump. The form is the one place real input components appear — give them proper focus states using `--sky`, real labels, and `aria-describedby` on errors. Stub the endpoint with `data-todo`. Department cards and offices both have real data in §11.

---

## 15. Gotchas — every one of these was a real bug

Learned the hard way during the homepage build. You will hit some of them.

1. **CSS keyframes beat inline styles.** GSAP's `opacity:0` silently loses to a CSS blink animation. Use `autoAlpha` (which sets `visibility`) when animating something that also has a CSS animation.
2. **`gsap.set(el,{textContent:'09 / 29'})` interpolates the numbers** and renders `0 / 0`. Use `.call()` for any text assignment.
3. **ScrollTrigger caches start/end at load.** Lazy images below the fold shift the layout afterwards and every downstream trigger is wrong. Debounced `ScrollTrigger.refresh()` on image load — already wired as `stRefresh()`.
4. **Scroll-spies must use `onEnter`/`onEnterBack`, not `onToggle`.** With `start:'top X%' / end:'bottom X%'`, the gaps between panels are dead zones where no trigger is active and the highlight gets stranded.
5. **Equal-specificity CSS: later wins.** `.globe__in{width:100%}` beat `.wrap` and broke the content edge. Don't set widths on anything that also carries `.wrap`.
6. **`offsetTop` is relative to the positioned ancestor**, not the document. Use `getBoundingClientRect().top + scrollY`.
7. **Declare every token you reference.** `--warn` was specified in the design doc but never added to `:root`, so a chart bar rendered transparent.
8. **Headless browsers throttle rAF.** GSAP's lag smoothing then clamps frames to 33ms, so a 1.7s tween appears to take 25s. If an animation looks broken in automated testing, check the frame rate before changing the code.
9. **Element-targeted screenshots of WebGL canvases intermittently come back blank.** Capture the viewport instead.
10. **Windows is case-insensitive; Vercel is not.** `logo.png` vs `Logo.png` works locally and 404s in production.

---

## 16. Before you call a page done

- [ ] Content edges measured — all sections identical at 1440 / 1280 / 1100 / 375
- [ ] Zero console errors
- [ ] No horizontal overflow at 375px (`document.documentElement.scrollWidth <= innerWidth`)
- [ ] `Book a demo` is the only aqua-filled element
- [ ] Every interactive element works — no dead buttons; unresolved links carry `data-todo`
- [ ] Keyboard: tab through, visible focus everywhere, accordion operable, mobile menu closable with Escape
- [ ] `prefers-reduced-motion` renders a composed static state, not an empty one
- [ ] Page still renders if the CDN fails (never set `opacity:0` in CSS on a reveal target)
- [ ] Nothing loops perpetually
- [ ] Invented content marked `data-placeholder`
- [ ] Nav links updated across **all** pages, not just the new one
