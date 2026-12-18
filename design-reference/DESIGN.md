---
name: "TaskMate AI — Geist Monochrome"
description: "Strictly monochrome black-and-white design system inspired by Vercel's Geist, built for precision, clarity, and zero visual noise."
---

## Overview

TaskMate AI is a mobile AI productivity and task-planning assistant designed with surgical minimalism. Inspired by Vercel's Geist design system, the interface strips away every decorative distraction—no accent hues, no gradients, no drop shadows, and no ambient glow—leaving only crisp typographic hierarchy, pure blacks, calibrated dark grays, and razor-thin 1px borders.

## Colors

Strictly monochrome black and white. Pure black (`#000000`) anchors the canvas, while `#0A0A0A` and `#111111` distinguish input surfaces and user message containers. Structural separation relies exclusively on `1px` borders (`#1F1F1F` default, `#333333` interactive/strong). Primary actions are solid white (`#FFFFFF`) with black text (`#000000`); secondary actions are pure black (`#000000`) with a `1px solid #333333` border.

```yaml
colors:
  background: "#000000"
  surface: "#0A0A0A"
  surface-elevated: "#111111"
  border: "#1F1F1F"
  border-strong: "#333333"
  primary: "#FFFFFF"
  on-primary: "#000000"
  secondary: "#000000"
  on-secondary: "#EDEDED"
  on-surface: "#EDEDED"
  on-surface-pure: "#FFFFFF"
  text-secondary: "#A1A1A1"
  text-tertiary: "#666666"
```

## Typography

**Geist** handles all conversational UI, headers, and action labels with clean geometric precision. **Geist Mono** is reserved for small technical metadata, timestamps, numbered list indices, and mode tags.

Icons: Inline SVG (Lucide style, `stroke-width="1.5"`, `stroke-linecap="round"`, `stroke-linejoin="round"`). Do not load Material Symbols or emoji icons.

```yaml
typography:
  headline-md:
    fontFamily: "Geist"
    fontSize: 20px
    fontWeight: 600
    lineHeight: 28px
    letterSpacing: -0.02em
  title-sm:
    fontFamily: "Geist"
    fontSize: 15px
    fontWeight: 500
    lineHeight: 20px
    letterSpacing: -0.01em
  body-md:
    fontFamily: "Geist"
    fontSize: 15px
    fontWeight: 400
    lineHeight: 23px
    letterSpacing: -0.005em
  body-sm:
    fontFamily: "Geist"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 21px
    letterSpacing: 0px
  label-md:
    fontFamily: "Geist"
    fontSize: 13px
    fontWeight: 500
    lineHeight: 18px
    letterSpacing: 0px
  mono-sm:
    fontFamily: "Geist Mono"
    fontSize: 12px
    fontWeight: 400
    lineHeight: 16px
    letterSpacing: 0.02em
  mono-xs:
    fontFamily: "Geist Mono"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 16px
    letterSpacing: 0.04em
```

## Layout & Spacing

Mobile-first single-column conversational layout (`390px` viewport) with generous breathing room and a strict `4px` / `8px` spatial grid. Horizontal page padding is `16px`, vertical message rhythm uses `20px`–`24px` gaps between turns, and interactive touch targets maintain a minimum `36px`–`44px` hit area.

```yaml
spacing:
  gutter-xs: 4px
  gutter-sm: 8px
  gutter-md: 12px
  gutter-lg: 16px
  gutter-xl: 20px
  section: 24px
  page-margin: 16px
```

## Elevation & Depth

Flat, zero-shadow architecture. Hierarchy is established strictly through tonal steps (`#000000` -> `#0A0A0A` -> `#111111`) and crisp `1px` solid borders (`#1F1F1F` for dividers and passive containers, `#333333` for interactive controls and input fields). Shadows, glows, gradients, and backdrop blurs are strictly prohibited.

## Shapes

Sharp, precise, modern geometry with controlled corner radii between `8px` and `12px` for cards, buttons, and message bubbles, and `9999px` (`full`) for circular icon buttons and brand marks.

```yaml
rounded:
  sm: 8px
  DEFAULT: 10px
  md: 12px
  full: 9999px
```

## Motion & Micro-interaction

Instantaneous, mechanical feedback. Interactive states (hover, active press, focus border shift from `#1F1F1F` to `#333333`) respond within `100ms` using `ease-out`. Nothing bounces, pulses, or loops decoratively.

```yaml
motion:
  state-change:
    duration: 100ms
    delay: 0ms
    timingFunction: ease-out
  surface-enter:
    duration: 150ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
```

## Voice & Content Strategy

Concise, calm, and structured. System labels are short and literal (`Todo Planner`, `Ketik pesan...`). AI responses open with a brief, direct sentence followed by scannable numbered priorities—never verbose filler or exclamation-heavy cheerleading.

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Button** → `@components/button.html` — `button-primary`, `button-icon`, `button-with-icon`
- **Card** → `@components/card.html` — `card-elevated`, `card-action`, `card-interactive`, `card-interactive-2`
- **Input Field** → `@components/input-field.html` — `input-field-text`, `input-field-icon`
- **Typography** → `@components/typography.html` — `typography-display`, `typography-body`, `typography-label`

## Do's and Don'ts

- **Do:** Keep the entire UI strictly monochrome (`#000000`, `#0A0A0A`, `#111111`, `#1F1F1F`, `#333333`, `#666666`, `#A1A1A1`, `#EDEDED`, `#FFFFFF`).
- **Do:** Use inline `<svg>` Lucide-style icons with `stroke-width="1.5"`.
- **Do:** Use `Geist` for UI copy and `Geist Mono` for small labels, timestamps, and numbered indices.
- **Don't:** Use any accent colors, semantic colors, gradients, box-shadows, text-shadows, glow effects, or `backdrop-blur`.
- **Don't:** Wrap AI responses in a bubble—keep AI responses as clean left-aligned plain text under the circular brand mark.
