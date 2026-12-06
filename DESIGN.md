---
name: Ali Haydar Sucu Portfolio
description: A printed circuit board seen from both sides; sections are circuit blocks, work items are placed components, actions are gold pads.
colors:
  mask-light: "#eceff1"
  mask-raised-light: "#f7f9fa"
  copper-light: "#d9dfe3"
  ink-light: "#15181c"
  ink-2-light: "#474e57"
  line-light: "#c2c9cf"
  gold-light: "#c99a3c"
  gold-hi-light: "#dcb25a"
  gold-text-light: "#865f12"
  mask-dark: "#0f2a44"
  mask-raised-dark: "#12304d"
  copper-dark: "#18395a"
  ink-dark: "#eef0ea"
  ink-2-dark: "#a9b8c8"
  line-dark: "#2b4b6c"
  gold-dark: "#d6ad55"
  gold-hi-dark: "#e6c477"
  gold-text-dark: "#e2bd6b"
  gold-ink: "#241a06"
  led: "#ff6b35"
  plate: "#ffffff"
typography:
  display:
    fontFamily: "Barlow Condensed, Arial Narrow, sans-serif"
    fontSize: "clamp(3rem, 1.6rem + 6vw, 6rem)"
    fontWeight: 700
    lineHeight: 0.92
    letterSpacing: "-0.01em"
  heading:
    fontFamily: "Barlow Condensed, Arial Narrow, sans-serif"
    fontSize: "clamp(1.75rem, 1.2rem + 1.8vw, 2.5rem)"
    fontWeight: 700
    lineHeight: 1.05
    letterSpacing: "0.02em"
  body:
    fontFamily: "Barlow, Segoe UI, system-ui, sans-serif"
    fontSize: "1.0625rem"
    fontWeight: 400
    lineHeight: 1.6
  data:
    fontFamily: "JetBrains Mono, ui-monospace, monospace"
    fontSize: "0.75rem"
    fontWeight: 400
rounded:
  courtyard: "2px"
  pad: "3px"
spacing:
  pitch: "0.6rem"
  section: "8.4rem"
components:
  pad-primary:
    backgroundColor: "{colors.gold-light}"
    textColor: "{colors.gold-ink}"
    rounded: "{rounded.pad}"
    height: "4.2rem"
  pad-primary-hover:
    backgroundColor: "{colors.gold-hi-light}"
  pad-ring:
    textColor: "{colors.ink-light}"
    rounded: "{rounded.pad}"
    height: "4.2rem"
  courtyard:
    backgroundColor: "{colors.mask-raised-light}"
    rounded: "{rounded.courtyard}"
---

## Overview

The site is a circuit board Ali could have laid out himself. Light theme is the white-mask back side, dark theme the navy-mask top side; the theme toggle is drawn as an SMD slide switch. Four inks only: mask, silkscreen (ink), ENIG gold, and the Λ logo's pulse orange used solely as a status LED. Built for hiring engineers who decide in a minute and for Teknofest peers who browse.

## Colors

All colours live as CSS custom properties in `style.css` (`--mask`, `--mask-raised`, `--copper`, `--ink`, `--ink-2`, `--line`, `--gold`, `--gold-hi`, `--gold-text`, `--gold-ink`, `--led`, `--plate`), redefined under `body.dark-mode`. Gold fills actions; `--gold-text` is the readable gold for text on the mask. `--copper` is a trace under the mask: present but quiet. `--led` never carries text. Third-party logos sit on a white `--plate` so dark marks stay legible on navy.

## Typography

Barlow Condensed, uppercase, for names, headings, nav and pad labels: the silkscreen voice. Barlow for running text. JetBrains Mono only for real data: dates, reference designators, counts, repo meta; never for labels, badges, column heads or the footer. The hero name is an inline SVG wordmark drawn from the Λ logo (lambda A, 45° chamfers, the İ dot is the orange LED); its <title> carries the accessible name. Fonts are self-hosted in `Assets/fonts` (latin + latin-ext for Turkish).

## Layout

Everything is sized in whole multiples of `--p` (0.6rem, about 2.54 mm). Content width 72rem. Section headings run a 1px separator line to the board edge. Breakpoints: 1080px (hamburger), 900px (single column), 720px (BOM table becomes stacked rows), 420px.

## Elevation & Depth

Flat. No card shadows, no glows. Depth comes from the raised mask tone inside courtyards and the copper trace under the mask. The only drop shadow is on the photo cutouts.

## Shapes

Square courtyards (1px silkscreen outline, 2px radius) with a pin-1 dot outside the top-left corner. Reference designators (`data-ref`) sit on the courtyard's top edge. Pads are 3px-radius rectangles. State marks are circles: filled = current or active, half = experience, ring = other or learning. Pin 1 of the contact header is square, like a real header.

## Components

- `.pad` / `.resume-btn` / `.project-link`: gold filled primary action. `.pad-ring` / `.website`: ring secondary action.
- Courtyards: `.project-card`, `.experience-card`, `.timeline-card`, `.skills-category-card`, `.presentation-card`, `.github-project-card`.
- `.board-hero` with `.u1` photo footprint and `.hero-trace` copper trace that draws on load and turns gold when the CV pad is hovered.
- `.bom` table on the home page: Ref, project, what was done, proof link.
- `.pin-header` contact list.
- Nav links, language toggle and filter buttons use the filled/ring state marks.

## Do's and Don'ts

- Do link every claim to evidence (repo, video, certificate).
- Do keep reference designators informative, never decorative eyebrows above headings.
- Do keep the LED static unless it reports something genuinely live.
- Don't add side stripes, icon tiles above headings, gradient text, glows or bouncy easing.
- Don't introduce a fifth ink; status is a mark, not a new colour.
