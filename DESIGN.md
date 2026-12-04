---
version: alpha
name: KTV Studio Dark Stage
description: Intimate acoustic studio & live karaoke stage aesthetic for desktop solo singing.
colors:
  background: "#0B0B0E"
  surface: "#141419"
  surface-elevated: "#1C1C24"
  surface-hover: "#24242F"
  border: "#272734"
  border-strong: "#373748"
  primary: "#F43F5E"
  primary-hover: "#E11D48"
  primary-muted: "#4C1020"
  on-primary: "#FFFFFF"
  text-primary: "#F4F4F7"
  text-secondary: "#A1A1B5"
  text-muted: "#6B6B80"
  meter-safe: "#10B981"
  meter-warn: "#F59E0B"
  meter-clip: "#EF4444"
typography:
  lyric-active:
    fontFamily: "Plus Jakarta Sans"
    fontSize: 44px
    fontWeight: 700
    lineHeight: 1.25
    letterSpacing: -0.02em
  lyric-upcoming:
    fontFamily: "Plus Jakarta Sans"
    fontSize: 28px
    fontWeight: 500
    lineHeight: 1.35
  headline-lg:
    fontFamily: "Plus Jakarta Sans"
    fontSize: 24px
    fontWeight: 700
    lineHeight: 1.2
    letterSpacing: -0.02em
  headline-md:
    fontFamily: "Plus Jakarta Sans"
    fontSize: 16px
    fontWeight: 600
    lineHeight: 1.3
  body-md:
    fontFamily: "Plus Jakarta Sans"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 1.5
  label-sm:
    fontFamily: "Plus Jakarta Sans"
    fontSize: 12px
    fontWeight: 600
    lineHeight: 1.2
  mono-meter:
    fontFamily: "JetBrains Mono"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 1.2
rounded:
  none: 0px
  sm: 6px
  md: 10px
  lg: 16px
  full: 9999px
spacing:
  xs: 4px
  sm: 8px
  md: 16px
  lg: 24px
  xl: 32px
components:
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    rounded: "{rounded.md}"
    padding: 10px
  panel-studio:
    backgroundColor: "{colors.surface}"
    rounded: "{rounded.lg}"
    padding: 16px
---

# KTV Studio

## Overview
Desktop solo karaoke studio built for Vietnamese and international singers. Inspired by real hardware audio mixers and intimate live-stage lighting: deep obsidian backgrounds so lyrics and video stay effortlessly readable from across the room, paired with a single crisp crimson accent for active controls and recording states.

## Colors
- **Background (`#0B0B0E`)**: True dark obsidian stage canvas.
- **Surface (`#141419`) & Elevated (`#1C1C24`)**: Hardware console panels with crisp 1px borders (`#272734`).
- **Primary (`#F43F5E`)**: Stage Crimson — the single interactive accent for primary actions, active lyric highlight, and live recording pulse.
- **Meters (`#10B981`, `#F59E0B`, `#EF4444`)**: Semantic audio level indicators only (safe / warm / clip).

## Typography
- **Primary Sans**: `Plus Jakarta Sans` (with native system fallback) for crystal-clear Vietnamese diacritics on large stage lyrics.
- **Monospace**: `JetBrains Mono` for timecodes, BPM/delay ms readouts, and dB level meters.

## Layout
- **Three-zone desktop studio layout**:
  - Top sleek frameless-friendly header bar (48px) with app title, quick YouTube/LRC search bar, and Fullscreen TV Mode toggle.
  - Main central **Stage Viewport** (16:9 adaptive video/LRC canvas + stage visualizer + floating transport bar).
  - Collapsible right **Studio Dock** with 3 focused tabs: **Hàng chờ (Queue)**, **Kho nhạc (Catalog & Upload)**, and **Thu âm (Recordings)**.
  - Bottom **Vocal Console Strip** (Mic toggle, live VU meter, Echo, Reverb, Mic Vol, Music Vol, Record button) always within one click.

## Shapes
- Consistent `10px` radius on interactive buttons and inputs, `16px` on studio containers, `9999px` pill for status badges and sliders.

## Do's and Don'ts
- **Do** keep lyrics high-contrast (`#F4F4F7` / `#F43F5E` fill sweep) over dimmed stage visuals.
- **Do** auto-hide chrome in Fullscreen / TV Mode when idle so the screen looks like a real KTV monitor.
- **Don't** use generic purple/blue AI gradients or cluttered multi-accent palettes.
- **Don't** hide mic/recording controls behind nested dialogs — keep the vocal console immediately accessible.
