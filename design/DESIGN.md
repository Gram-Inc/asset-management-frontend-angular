# Ownure — Design System

**Product:** Ownure, an IT asset and operations platform.
**Tagline:** Every asset. Every phase. One record.
**Look in one line:** clean, light enterprise UI. Near-white canvas, white cards with hairline borders and no shadows, deep-navy ink, and one moonlight-indigo accent. Dark navy is kept for "night" moments: the sign-in hero, AI assistant surfaces, toasts.

The source of truth is the Ownure brochure, whose screens were designed to be rebuilt in this app. Values in this file match `tokens/tokens.json` and `tokens/globals.css`. If they ever disagree, the token files win.

---

## 1. Files in this kit

| File | What it is |
|---|---|
| `tokens/globals.css` | Drop-in theme for **React + Tailwind v4 + shadcn/ui**: light and dark CSS variables, `@theme` mapping, base styles |
| `tokens/tokens.json` | The same tokens as plain JSON, for any other stack or for a Figma import |
| `components/OwnureLogo.tsx` | `OwnureMark`, `OwnureAppIcon`, `OwnureLogo` (mark + word) |
| `components/Status.tsx` | `PhaseGlyph`, `AssetStatusPill`, `PriorityPill`, `TicketStatusPill`, `Pill`, `formatINR`, `formatINRCompact` |
| `logo/*.svg` | Mark (light / on-dark / mono, normal and small-size weights), app icon, favicon, wordmarks |
| `logo/png/*` | favicon-16/32/48, apple-touch-icon-180, icon-192/512, mark-1024 |
| `logo-sheet.png` | One-page visual reference of the logo and palette |

---

## 2. Logo

### The mark: "Four phases"
Four moon phases in a 2×2 grid. Each phase is one asset lifecycle state, so the logo *is* the product's core model:

| Position | Phase | Lifecycle state | API value |
|---|---|---|---|
| top-left | New moon (ring) | **In pool** | `IN_POOL` |
| top-right | Full moon, **accent colour** | **Assigned** | `ASSIGNED` |
| bottom-left | Half moon | **In repair** | `DOWN` |
| bottom-right | Crescent | **Retired** | `SCRAP` |

Geometry (120 × 120 grid, never change it):
```
ring      cx=32 cy=32 r=20, stroke only
full      cx=88 cy=32 r=22, filled accent
half      ring cx=32 cy=88 r=20 + path "M32 66 A22 22 0 0 1 32 110 Z"
crescent  ring cx=88 cy=88 r=20 + path "M88 66 A22 22 0 0 1 88 110 A11 22 0 0 0 88 66 Z"
```

### Variants
| Use | File / component |
|---|---|
| On light backgrounds | `ownure-mark.svg` · `<OwnureMark tone="light" />` (ink `#0B1324`, accent `#4F5BD5`) |
| On dark backgrounds | `ownure-mark-on-dark.svg` · `tone="dark"` (ink `#E8ECF7`, accent `#959DE6`) |
| ≤ 32 px (favicons, collapsed sidebar) | `*-small.svg` (stroke 8 instead of 5). `OwnureMark` switches stroke automatically |
| App icon, favicon, PWA | `ownure-app-icon.svg` / `favicon.svg` (navy tile, rx 28, white phases, `#959DE6` full moon) |
| Single colour (print, embossing) | `ownure-mark-mono-black.svg` / `-mono-white.svg` · `tone="mono"` uses `currentColor` |
| Mark + name | `<OwnureLogo />`, or `ownure-wordmark.svg` / `-on-dark.svg` |

**Wordmark:** "Ownure" in **Space Grotesk 600**, letter-spacing −0.03em, the same ink colour as the mark. The gap between mark and word is 0.36 × the mark height. The word's cap height sits at about 0.78 × the mark height. The SVG wordmarks use live text, so outline the text in a vector tool before sending them outside the app (print, partners).

### Rules
- Clear space: ¼ of the mark's width on every side.
- Minimum size: mark 16 px (use the small variant below 32 px); full logo 20 px mark height.
- Only the full moon takes the accent. Never colour the other phases, add gradients, outlines or shadows, rotate the grid, or reorder the phases.
- Inside the product, the 4 phases double as **status glyphs** (see §5). That's deliberate: keep them consistent.

### Where it appears in the app
- Sidebar header: `<OwnureLogo size={22} />`. When collapsed: `<OwnureMark size={24} />`.
- Sign-in: `<OwnureLogo size={40} tone="dark" />` on the navy hero panel.
- Browser tab: `favicon.svg`, plus `favicon-32.png` as a fallback. Title: `Ownure`, or `Assets · Ownure`.
- PWA manifest: `icon-192.png`, `icon-512.png`, `theme_color #0B1324`, `background_color #F6F7FB`.

---

## 3. Colour

### Core palette
| Token | Hex | Use |
|---|---|---|
| Ink | `#0B1324` | Primary text, **primary buttons**, active nav item, dark surfaces |
| Ink 800 | `#1E2A44` | Raised surface on dark |
| Body strong | `#2E3750` | Long-form body text, list items |
| Body | `#3D4659` | Secondary text, descriptions |
| Muted | `#5B6478` | Labels, meta, table headers (passes 4.5:1 on white) |
| Silver | `#C9D1E4` | Avatar fills, axis lines, silver details |
| Border | `#E3E7F0` | Card borders |
| Border strong | `#DCE1EB` | Inputs, framed panels |
| Divider | `#EEF1F6` | Row separators inside cards |
| Canvas | `#F6F7FB` | App background, subtle tiles |
| Sunken | `#FAFBFD` | Chat or scroll areas inside a card |
| Surface | `#FFFFFF` | Cards, top bar, sidebar |
| **Indigo (brand)** | `#4F5BD5` | Links, focus rings, charts, checkmarks, "Assigned", selected states |
| Indigo hover | `#3B45B0` | Hover, and text on indigo tint |
| Indigo tint | `#EEF0FD` | Selected rows, info callouts, linked-entity strips |
| Indigo on dark | `#959DE6` | Accent on navy backgrounds |

**Button hierarchy:** primary = **ink** fill (`#0B1324`) with white text, e.g. *Create*, *Post*, *Complete audit*, *Assign*. Secondary = white with a `#DCE1EB` border. Brand indigo is for links, icon buttons that send (the chat send button), and data. Don't use it for every CTA.

### Lifecycle status (the four phases)
| State | Solid (dot, chart, glyph) | Pill bg | Pill text |
|---|---|---|---|
| In pool | `#0E9384` teal | `#E3F5F2` | `#0B6B60` |
| Assigned | `#4F5BD5` indigo | `#EEF0FD` | `#3B45B0` |
| In repair | `#D69E2E` amber | `#FBF1DE` | `#8A5A12` |
| Retired | `#9AA1AE` grey | `#F1F3F6` | `#4B5260` |

Always pair the colour with the phase glyph or a label. These four colours are reserved for lifecycle; don't reuse them for unrelated categories in the same view.

### Feedback, priority, ticket status
| Meaning | Bg | Text | Solid |
|---|---|---|---|
| Success / healthy / done / scanned | `#E3F5F2` | `#0B6B60` | `#0E9384` |
| Warning / due soon / pending | `#FBF1DE` | `#8A5A12` | `#D69E2E` |
| Warning callout (e.g. "Coverage ending") | `#FFFBF3` + border `#F0D9B5` | `#8A5A12` | |
| Danger / over-allocated / missing / overdue | `#FDEDE4` | `#9A3412` | `#C2410C` |
| Critical | `#FDE8E8` | `#B42318` | |
| Info | `#EEF0FD` | `#3B45B0` | `#4F5BD5` |

Priority: Low = success, Medium = warning, High = danger, Critical = critical.
Ticket status: Open/Assigned = info, In progress = warning, On hold/Vendor = neutral, Closed = success.

### Dark theme
Dark uses the same structure: canvas `#0B1324`, cards `#121C31`, raised `#1E2A44`, borders `#1F2A45` / `#2A3654`, text `#E8ECF7` / `#B8C0D6` / `#A9B2C8`, accent `#959DE6`. Status colours are lifted for contrast; the exact values are in `globals.css` under `.dark`. Light is the default. Offer dark as a user setting and follow `prefers-color-scheme` on first visit.

---

## 4. Typography

- **Display: Space Grotesk** (500/600/700). Page titles, entity names, KPI numbers, sign-in headlines. Always letter-spacing **−0.02em**.
- **UI: Inter** (400/500/600/700). Everything else.
- **Mono: JetBrains Mono / ui-monospace.** API calls, tool-call chips, keys, hostnames.
- Load: `https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Space+Grotesk:wght@500;600;700&display=swap`

| Style | Font | Size / line | Weight | Use |
|---|---|---|---|---|
| display-lg | Space Grotesk | 34 / 38 | 600 | Sign-in, onboarding |
| page-title | Space Grotesk | 22 / 28 | 600 | Top-bar title ("Overview", "Assets") |
| entity-title | Space Grotesk | 20 / 26 | 600 | "Latitude 7450", ticket subject |
| kpi | Space Grotesk | 28 / 32 | 600 | Stat tiles (tabular numbers) |
| section | Inter | 15 / 22 | 600 | Card headings ("Assets by office") |
| body | Inter | 14 / 21 | 400 | Default |
| body-sm | Inter | 13 / 19 | 400 | Table cells, chat, dense lists |
| caption | Inter | 12 / 16 | 400 | Meta: "12 Mar 2025 · by Arjun Rao" |
| overline | Inter | 11 / 14 | 600, UPPERCASE, +0.08em | Field labels, table headers, eyebrows |
| pill | Inter | 11 / 18 | 600 | Status pills |

Use tabular numbers (`font-variant-numeric: tabular-nums`) in tables, KPIs and money. Use sentence case everywhere ("Book value today", not "Book Value Today"). Show labels in uppercase only through the overline style.

---

## 5. Shape, space, elevation

- **Spacing:** 4 px base. Common: 8, 12, 16, 20, 24. Card padding 16–20; page gutter 24; gap between cards 16 (12 when dense).
- **Radius:** xs 4 (checkbox) · **sm 8** (inputs, buttons, nav items) · **md 10** (inner tiles) · **lg 12** (callouts, chat bubbles, toasts) · **xl 16** (cards) · **2xl 20** (modals, hero panels) · **full** (pills, avatars, dots).
- **Elevation:** flat. Cards are `bg-card` with a `1px #E3E7F0` border and **no shadow**. Only popovers, menus, modals and toasts float (shadows in tokens).
- **Icons:** [Lucide](https://lucide.dev) (`lucide-react`), stroke 1.75–1.8, 16 px in tables, 18–20 px in nav, 20–24 px in tiles. Feature-tile icons sit in a 38–46 px square with radius 10–12 and an indigo-tint background, with the icon in indigo. Inline check-mark bullets are indigo, stroke 2.4. No emoji.
- **Avatars:** circles with initials, 24–28 px, `#C9D1E4` background with ink text. The current user or IT staff use an indigo or teal fill with white text. In a stacked group, overlap by −7 px with a 2 px white ring.
- **Motion:** 120–180 ms, `cubic-bezier(0.2,0,0,1)`. Fade and 4 px slide for popovers; no bouncy springs. Respect `prefers-reduced-motion`.

---

## 6. App shell

```
┌────────────┬──────────────────────────────────────────────────────┐
│ ◐ Ownure   │ Page title          [Search assets, people, tickets…] (◔ AR) │ ← top bar 64px, white, bottom border
│            ├──────────────────────────────────────────────────────┤
│ ▣ Overview │                                                      │
│ ○ Assets   │   content on #F6F7FB, max-width 1440, padding 24     │
│ ○ Licenses │   white cards, 1px border, radius 16, gap 16         │
│ ○ Tickets  │                                                      │
│ ○ Tasks  3 │                                                      │
│ ○ Access   │                                                      │
│ ○ Audits   │                                                      │
│ ────────── │                                                      │
│ ○ People   │                                                      │
│ ○ Offices  │                                                      │
│ ○ Vendors  │                                                      │
│ ○ Reports  │                                                      │
│ ○ Integr.  │                                                      │
└────────────┴──────────────────────────────────────────────────────┘
  232px white sidebar (72px collapsed), right border
```

- **Sidebar:** white, `border-r`. Items are 36–40 px tall with radius 8 and 14 px Inter 500 `#3D4659`. **Active** = ink fill `#0B1324` + white text + weight 600. Hover = `#F6F7FB`. Use group dividers (1 px, 8 px inset) between *work modules* (Overview → Audits) and *directory/admin* (People → Integrations). Count badges are small ink or indigo pills on the right (e.g. unread Tasks).
- **Top bar:** page title in Space Grotesk 22/600. Global search is an input 32 px high, radius 8, border `#DCE1EB`. Then the notification bell (with a dot when unread), then the avatar menu.
- **Responsive:** below 1024 px the sidebar becomes a sheet behind a menu button. Tables scroll horizontally inside their card. Stat-tile rows wrap to 2 columns, then 1.
- **Mobile audit scanner** is phone-first (390 px): full-width cards, a 44 px minimum touch target, and a sticky ink "Complete audit" button.

---

## 7. Components (recipes)

| Component | Spec |
|---|---|
| **Card** | `bg-card border rounded-xl p-5`. Header row: section title (15/600) on the left; caption or action on the right ("Live", "View all →"). |
| **Stat tile (KPI)** | Card with radius 12 and padding 12–14. Overline label → KPI number (Space Grotesk 28) → caption delta ("+18 this month"). A warning variant uses callout bg `#FFFBF3`, border `#F0D9B5` and amber text. |
| **Lifecycle bar** | 10 px tall, radius 6, segments separated by 2 px gaps, in the 4 status colours in order (pool, assigned, repair, retired). Legend below: 8 px dots + "In pool 282". |
| **Table** | Header row in overline style, `#5B6478`. Rows 40–44 px with a `#EEF1F6` divider and no zebra stripes. Numbers right-aligned and tabular. Row hover `#F6F7FB`. The first column is bold or linked. Status is shown as a pill. |
| **Pills** | Fully rounded, 11/600, padding 2×10, tinted bg + dark text (see §3). Asset status pills include the phase glyph. |
| **Buttons** | 36 px (sm 32, lg 40), radius 8–9, 13/600. Primary: ink. Secondary: white + border. Ghost: text only. Destructive: `#C2410C` text on white with a `#F6D0BE` border, filled only in confirm dialogs. |
| **Inputs** | 36 px, radius 9, border `#DCE1EB`, placeholder `#5B6478`, focus = 2 px indigo ring. Labels use the overline style above the field. |
| **Field grid (detail pages)** | 4 columns of *overline label → 13/500 value*, between `#EEF1F6` rules. |
| **Spec tiles** | `#F6F7FB` tiles with radius 10: overline → Space Grotesk 16/600 value → caption (e.g. PROCESSOR / Core Ultra 7 / 165U). |
| **Timeline** | 2 px `#E3E7F0` vertical rail, with 12 px markers coloured by event: ring = created/in pool (teal), filled = assigned (indigo), amber = repair, ink square = ticket. Title 12.5/600 with a caption below. Durations are shown in the caption ("In pool · 6 days, 2 hours"). |
| **Stepper** (access requests, ticket status) | 30 px circles joined by 2 px lines. Done = teal + ✓. Current = indigo + number. Future = `#F6F7FB` with a `#C9D1E4` border. Each step has the actor and time below it. The compact version uses status chips joined by short lines. |
| **Linked-entity strip** | Indigo-tint bar with radius 12: icon + "Latitude 7450 · AUS-LT-0142" + caption, with "View timeline →" on the right. Use it for a ticket→asset, task→request or asset→PO link. |
| **Comment thread** | Avatar 26–28 px. Bubble: `#F6F7FB` background, radius `4 12 12 12`, 12.5/1.5 text. Meta line above it: "Name · IT · 09:40". The composer is an input plus an ink **Post** button. |
| **Checklist** | 14 px boxes with radius 4. Done = teal fill with struck-through muted text. Header: "Checklist · 2 of 4". |
| **Attachments** | Rows with a 1 px border and radius 9: file-type icon (PDF orange, sheet teal), name, and a size caption on the right. |
| **Notification toast** | Navy `#0B1324` card with radius 16: bell icon in a `#1E2A44` square, title 12.5/600 in white, body `#C9D0E2`, "now" on the right. Plays the notification sound on arrival (§8). |
| **Progress** | 6–8 px track `#E3E7F0`, fill indigo; "6 of 9 scanned · 67%" above it. Depreciation uses the same bar for book value. |
| **Empty state** | Centered 48 px Lucide icon in `#C9D1E4`, a 15/600 line, one caption, one primary action. |
| **AI assistant panel** | White chat on a `#FAFBFD` body. User bubble = ink with radius `14 14 4 14`. Tool-call chip = mono 11/600 on indigo tint. Answers can embed a mini table. Header: "● Connected to Ownure via MCP" with a teal dot. |
| **Charts** | Gridlines `#EEF1F6`, axis `#C9D1E4`, labels 11 px `#5B6478`. Lines are 2–3 px indigo with an `#EEF0FD` area fill; projections are dashed. Mark "Today" with a dashed ink rule and a labelled point. Lifecycle charts use status colours; others use `--chart-1…5`. |

---

## 8. Product-specific conventions

- **Currency:** INR. Full amounts use `formatINR(118000)` → `₹1,18,000` (Indian grouping). KPIs and charts use `formatINRCompact` → `₹1.42 Cr`, `₹62.9 L`.
- **Dates:** `12 Mar 2025`, and `12 Mar 2025, 09:12` with a time. Relative dates ("13 days ago", "Due in 2 days") go in captions, with the absolute date shown on hover.
- **Codes:** asset codes like `AUS-LT-0142` (office–type–number), tickets `#2041`, access requests `UAM-0318`, tasks `TASK-0117`. Show them in caption style next to names.
- **Tasks notifications:** when a task is assigned to the current user, show the navy toast, increment the sidebar badge, add the task to the dashboard "My to-dos" card, and play a short, soft chime (≤ 400 ms, about −14 LUFS). Include a per-user mute toggle, and respect browser autoplay rules: arm the audio after the first user interaction.
- **Copyright footer** (sign-in page, About): `© {year} Ownure. All rights reserved.`
- **Sample data** in empty or demo states: fictional company "Halden & Co.", with offices Austin, London, Pune and Singapore.

---

## 9. Voice

Short, plain and confident. Say what happened and who did it. Use a verb for every action ("Assign", "Return to pool", "Complete audit"), not "Submit". Show counts instead of adjectives ("3 missing", not "Some items missing"). Write error messages that say what to do next.

---

## 10. Accessibility

- Text contrast ≥ 4.5:1. All text tokens above pass on their intended surfaces. Don't use grey lighter than `#5B6478` on white for text.
- Never rely on colour alone: status = glyph + label; priority = label.
- Focus is visible everywhere (2 px indigo ring, 2 px offset).
- Use real `<button>`/`<a>`/`<label>` elements; icon-only buttons get an `aria-label`.
- Touch targets are ≥ 44 px on the mobile scanner and any touch layout.
