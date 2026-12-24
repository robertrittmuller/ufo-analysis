---
name: UFO Dashboard
description: An illustrated guide to declassified US government UFO and UAP records.
colors:
  base: "#101419"
  surface: "#1c2229"
  surface-2: "#252d36"
  surface-3: "#303b47"
  ink: "#f5f5f2"
  ink-2: "#d4dbe1"
  muted: "#b5c1cb"
  dim: "#a2b0bf"
  line: "#515d68"
  hair: "#38434e"
  axis: "#758290"
  accent: "#ffa258"
  accent-soft: "#493326"
  link: "#9ecdef"
  night: "#0c1219"
  s1: "#89b8db"
  s2: "#ff8a4c"
  s3: "#86c7aa"
  s4: "#f0bd62"
  s5: "#d48eac"
  neutral: "#96a1b2"
  good: "#98deb2"
  warn: "#ffcb78"
  crit: "#ff9f99"
typography:
  display:
    fontFamily: 'Jost, "Avenir Next", sans-serif'
    fontSize: "clamp(4rem, 6.05vw, 6rem)"
    fontWeight: 640
    lineHeight: 0.96
    letterSpacing: "-0.023em"
  headline:
    fontFamily: 'Jost, "Avenir Next", sans-serif'
    fontSize: "2.625rem"
    fontWeight: 600
    lineHeight: 1.08
    letterSpacing: "-0.035em"
  title:
    fontFamily: 'Jost, "Avenir Next", sans-serif'
    fontSize: "1.625rem"
    fontWeight: 600
    lineHeight: 1.2
    letterSpacing: "-0.02em"
  body:
    fontFamily: 'Inter, "Helvetica Neue", sans-serif'
    fontSize: "15px"
    fontWeight: 400
    lineHeight: 1.55
  label:
    fontFamily: 'Inter, "Helvetica Neue", sans-serif'
    fontSize: "13px"
    fontWeight: 550
  button:
    fontFamily: 'Inter, "Helvetica Neue", sans-serif'
    fontSize: "14px"
    fontWeight: 560
    lineHeight: 1.45
  source:
    fontFamily: '"SF Mono", Menlo, Consolas, monospace'
    fontSize: "13.5px"
    lineHeight: 1.6
rounded:
  control: "5px"
  group: "6px"
  table: "8px"
  panel: "9px"
  card: "10px"
spacing:
  compact: "8px"
  controls: "12px"
  grid: "18px"
  card: "20px"
  gap: "clamp(16px, 1.6vw, 30px)"
  gutter: "clamp(20px, 5vw, 100px)"
components:
  button:
    backgroundColor: "{colors.surface-3}"
    textColor: "{colors.ink}"
    typography: "{typography.button}"
    rounded: "{rounded.control}"
    padding: "9px 15px"
  button-hover:
    backgroundColor: "#414b56"
  button-primary:
    backgroundColor: "{colors.accent}"
    textColor: "#21160f"
    typography: "{typography.button}"
    rounded: "{rounded.control}"
    padding: "9px 15px"
  button-primary-hover:
    backgroundColor: "#ffb473"
  button-icon:
    backgroundColor: "{colors.surface-3}"
    textColor: "{colors.ink}"
    rounded: "{rounded.control}"
    padding: "{spacing.compact}"
  filter:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.muted}"
    rounded: "{rounded.control}"
    height: "40px"
    padding: "6px 8px"
  navigation:
    textColor: "{colors.ink}"
    backgroundColor: "#191f26"
    height: "72px"
  chip:
    textColor: "{colors.ink-2}"
    rounded: "{rounded.control}"
    padding: "1px 8px"
  report-card:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.card}"
    padding: "{spacing.card}"
  interval:
    backgroundColor: "{colors.night}"
    rounded: "{rounded.group}"
    padding: "3px"
  interval-pressed:
    backgroundColor: "{colors.surface-3}"
    textColor: "{colors.accent}"
  metric:
    backgroundColor: "#2c343e"
    textColor: "#dde3e9"
---

# UFO Dashboard

## Overview

**Creative North Star** “A field station at dusk”

Three investigators cross a mountain valley toward a grounded saucer in the last light of sunset. The brushed steel and amber lights on the hull reappear in the navigation, controls and archive totals.

The archive uses the same geometric lettering at a smaller scale. Short labels, aligned figures and fine rules help readers compare accounts and follow a claim to its source.

**Key Characteristics**

- Silver lettering on graphite panels
- Amber controls and cool blue links
- Direct labels beside chart marks

## Colors

### Primary

Amber marks actions, focus and the current section. Deep copper highlights selected rows and pages.

### Secondary

Cool blue leads to linked records. Midnight blue sets off the map, network and tooltips.

### Tertiary

The five series use steel blue, orange, mint, gold and rose. Each view names its categories. Green, amber and red distinguish verified, approximate and unverified quotations.

### Neutral

Gunmetal panels sit on graphite. Use off-white for titles, silver for summaries and blue-grey for metadata. Hairlines divide rows. Stronger lines frame controls.

**The source rule.** Pair the record and the machine assessment with explicit headings and separate top borders, slate for the record and orange for the assessment.

## Typography

Jost sets the opening title, page headings, section titles and totals. Report titles narrow to 38ch at 2.25rem. Inter carries the prose, labels and controls. Set source transcripts in monospace and preserve line breaks.

**The figures rule.** Use tabular figures for totals, chart labels and numeric columns. Align table numbers to the right.

## Layout

Center the working area within 1580px. Let the illustration and totals span the viewport. Report cards fill columns as narrow as 360px and shrink to fit smaller screens. Keep report paragraphs within 80ch.

Stack the narrative and network layouts at 1000px, the map and timeline at 980px and the report contents and reader at 860px. Switch from the wide panorama to the tablet illustration at 1100px. At 700px, use the portrait illustration, arrange totals in rows of three and two, and show incidents as labelled rows.

## Elevation & Depth

**The overlay rule.** Use brushed metal on navigation and totals. Keep reading surfaces smooth. Use shadows under the illustrated instruments, open menu and tooltips.

The landscape shifts down by 32% of scroll distance while visible. Keep the beacon and rim lights anchored to the craft in all three compositions. Let mist move faster than the clouds, and keep the radar bezel still while the beam sweeps.

The scene control pauses the lights, weather and both radar sweeps. Keep that choice when the reader leaves the overview and returns. Pause offscreen loops. Reduced motion shows the original still artwork and disables parallax, hover transforms, transitions and automatic network rotation.

## Shapes

Use small rounded corners for fields and buttons, wider curves for panels and cards. Illustrate archive totals with a metal folder, radar, clipboard, cassette and trays. Give small control icons square stroke ends, bevelled corners and amber details. Use square legend marks for categories and circles for places.

## Components

- **Navigation** pairs the publisher’s aperture with the dashboard name. A thin orange line marks the current section. At 1080px the sections move into a menu with a copper highlight.
- **Buttons** brighten on hover. Primary buttons have dark lettering on orange. Secondary buttons have light lettering on steel. Keyboard focus uses an orange outline (3px) with a matching offset.
- **Filters** place a visible label above each field. Focus brings the outline closer (2px stroke, 1px offset). At 700px fields use 16px text.
- **Report cards** group metadata, title, excerpt and chips in a single link. Hover changes the border to orange. Outlined chips describe metadata. Tinted chips highlight research value.
- **Charts** keep controls beside their heading. The active time interval uses amber type on steel. The map uses hollow circles for coarse locations.

## Do's and Don'ts

- **Do** keep the publisher mark and dashboard name distinct.
- **Do** place page links beside the claims they support.
- **Don't** use the opening illustration as report evidence.
- **Don't** rely on color alone to identify a category or assessment.
