---
name: UFO Dashboard
description: An illustrated guide to declassified US government UFO and UAP records.
colors:
  paper: "#f1efe7"
  surface: "#fbfaf5"
  surface-2: "#f0efe8"
  surface-3: "#e5e7df"
  ink: "#1e302f"
  ink-2: "#344440"
  muted: "#53615f"
  dim: "#606b67"
  line: "#c8c7ba"
  hair: "#d9d9cd"
  axis: "#a4aaa0"
  accent: "#b44320"
  accent-soft: "#fae2d2"
  link: "#17635f"
  night: "#1c3031"
  s1: "#457e81"
  s2: "#d96130"
  s3: "#899345"
  s4: "#d79528"
  s5: "#905568"
  neutral: "#52666b"
  good: "#306f4c"
  warn: "#865500"
  crit: "#a72d24"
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
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    typography: "{typography.button}"
    rounded: "{rounded.control}"
    padding: "9px 15px"
  button-hover:
    backgroundColor: "{colors.surface-3}"
  button-primary:
    backgroundColor: "{colors.accent}"
    textColor: "#fffaf3"
    typography: "{typography.button}"
    rounded: "{rounded.control}"
    padding: "9px 15px"
  button-primary-hover:
    backgroundColor: "#903114"
  button-icon:
    backgroundColor: "{colors.surface}"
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
    backgroundColor: "#f8f6ef"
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
    backgroundColor: "{colors.surface-3}"
    rounded: "{rounded.group}"
    padding: "3px"
  interval-pressed:
    backgroundColor: "{colors.night}"
    textColor: "{colors.surface}"
  metric:
    backgroundColor: "{colors.night}"
    textColor: "#e0e2d9"
---

# UFO Dashboard

## Overview

**Creative North Star** “The illustrated science museum guide”

Warm paper and geometric lettering recall a 1970s museum guide. The winter panorama sets the scale of the subject. Its slow movement ends where the archive begins.

The archive uses the same ink and lettering at a smaller scale. Short labels, aligned figures and fine rules help readers compare accounts and follow a claim to its source.

**Key Characteristics**

- Petrol ink on warm paper
- Orange controls and teal links
- Direct labels beside chart marks

## Colors

### Primary

Burnt orange marks actions, focus and the current section. Peach highlights selected rows and pages.

### Secondary

Teal leads to linked records. Deep petrol grounds the totals, network and tooltips.

### Tertiary

The five series use blue-green, orange, olive, ochre and plum. Each view names its categories. Green, amber and red distinguish verified, approximate and unverified quotations.

### Neutral

Ivory panels sit on warm paper. Use dark ink for titles, softer ink for summaries and muted grey-green for metadata. Hairlines divide rows. Stronger lines frame controls.

**The source rule.** Pair the record and the machine assessment with explicit headings and separate top borders, slate for the record and orange for the assessment.

## Typography

Jost sets the opening title, page headings, section titles and totals. Report titles narrow to 38ch at 2.25rem. Inter carries the prose, labels and controls. Set source transcripts in monospace and preserve line breaks.

**The figures rule.** Use tabular figures for totals, chart labels and numeric columns. Align table numbers to the right.

## Layout

Center the working area within 1580px. Let the illustration and totals span the viewport. Report cards fill columns as narrow as 360px and shrink to fit smaller screens. Keep report paragraphs within 80ch.

Stack the narrative and network layouts at 1000px, the map and timeline at 980px and the report contents and reader at 860px. At 700px, use the portrait illustration, arrange totals in rows of three and two, and show incidents as labelled rows.

## Elevation & Depth

**The overlay rule.** Keep cards and panels flat. Reserve soft shadows for the open menu and tooltips.

The landscape shifts down by 32% of scroll distance while visible. Reduced motion disables that shift, hover transforms, transitions and automatic network rotation.

## Shapes

Use small rounded corners for fields and buttons, wider curves for panels and cards. Draw icons with round stroke ends. Use square legend marks for categories and circles for places.

## Components

- **Navigation** pairs the publisher’s aperture with the dashboard name. A thin orange line marks the current section. At 1080px the sections move into a menu with peach selection.
- **Buttons** darken on primary hover. Secondary buttons gain a darker outline and pale grey-green fill. Keyboard focus uses an orange outline (3px) with a matching offset.
- **Filters** place a visible label above each field. Focus brings the outline closer (2px stroke, 1px offset). At 700px fields use 16px text.
- **Report cards** group metadata, title, excerpt and chips in a single link. Hover changes the border to orange. Outlined chips describe metadata. Tinted chips highlight research value.
- **Charts** keep controls beside their heading. The active time interval uses light type on petrol. The map uses hollow circles for coarse locations.

## Do's and Don'ts

- **Do** keep the publisher mark and dashboard name distinct.
- **Do** place page links beside the claims they support.
- **Don't** use the opening illustration as report evidence.
- **Don't** rely on color alone to identify a category or assessment.
