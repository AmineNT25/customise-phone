<div align="center">

# Glass Studio

**Design custom phone back glass in 3D — preview before you print**

[![Three.js](https://img.shields.io/badge/Three.js-r184-000000?logo=threedotjs&logoColor=white)](https://threejs.org)
[![Next.js](https://img.shields.io/badge/Next.js-16-000000?logo=nextdotjs&logoColor=white)](https://nextjs.org)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-v4-14b8a6?logo=tailwindcss&logoColor=white)](https://tailwindcss.com)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org)
[![License](https://img.shields.io/badge/License-MIT-14b8a6)](LICENSE)

![Glass Studio landing page — floating 3D phones](screenshots/landing-hero.png)

</div>

---

## Overview

Glass Studio lets customers of phone back-glass printing services design their
glass on an **accurate 3D model** of their phone — and see exactly what it will
look like before ordering. Built for small printing shops, phone repair stores
and resellers who want to offer customization without guesswork.

Two surfaces:

- **Landing page** (`/`) — interactive Three.js hero with floating phones,
  mouse parallax and scroll fade
- **Studio** (`/studio`) — the full 3D customizer

---

## Features

- 🏠 **Landing page** with an interactive Three.js hero — floating phones, mouse parallax, scroll fade, full `prefers-reduced-motion` support
- 📱 **3 accurate phone models** — iPhone 16 (camera pill), Galaxy S25 (triple lens column), Pixel 9 (camera visor bar)
- 🎨 **Color tab** — 12 presets + custom color picker that saves your swatches, linear/radial gradients with 6 direction options + custom gradient colors, gloss finish control
- 🌀 **Pattern tab** — 8 procedural patterns (marble, carbon, geometric, floral, holographic, dots, lines, gradient) with scale & opacity
- ✍️ **Text tab** — Google Fonts dropdown (top 50 by popularity, offline fallback), custom font upload (`.ttf` `.otf` `.woff` `.woff2`), size, X/Y position and rotation
- 🖼️ **Image tab** — upload artwork with scale, position and rotation; image and text layers always render together
- 🔢 **Numeric inputs** paired with every slider for pixel-exact values
- 💾 **Export** — high-res 1200×2400 PNG download of your design
- 🖱️ **Drag to rotate, scroll to zoom** — judge the design like the real thing

---

## Screenshots

| | |
| :---: | :---: |
| ![Studio with a holographic design](screenshots/studio-design.png) | ![Color tab with custom swatches and radial gradient](screenshots/color-tab.png) |
| *Studio — holographic pattern over a gradient* | *Color tab — custom swatches, radial gradient* |
| ![Text tab with a custom font and rotated text](screenshots/text-tab.png) | ![Image tab with artwork and text layered](screenshots/image-tab.png) |
| *Text tab — Google Font, rotated* | *Image tab — artwork + text layered together* |

---

## How to Use

0. Visit the landing page and hit **Start Designing**
1. Pick your phone model — iPhone 16, Galaxy S25 or Pixel 9
2. Choose a base color and gradient overlay
3. Add patterns, text, or your own image
4. Fine-tune with sliders or exact numeric values, adjust the gloss finish
5. Hit **⬇ Save Design** for a print-ready PNG

```bash
# Run locally
npm install
npm run dev        # http://localhost:3000
```

---

## Tech Stack

| Technology | Purpose |
| --- | --- |
| Three.js r184 | 3D rendering & phone models |
| Next.js 16 (App Router) | Landing page, studio & routing |
| Tailwind CSS v4 | Landing page styling |
| TypeScript + React 19 | Application code |
| Canvas 2D API | Live design texture & PNG export |
| Google Fonts API + FontFace API | Font library & custom font upload |
| Playwright | Screenshot automation (`scripts/screenshots.mjs`) |

---

## Project Structure

```
nextapp/
├── app/
│   ├── (landing)/
│   │   ├── layout.tsx        # Landing root layout — Space Grotesk + Tailwind v4
│   │   ├── landing.css       # Tailwind theme tokens (paper / ink / teal)
│   │   └── page.tsx          # Landing page: hero, how-it-works, features, footer
│   ├── (studio)/
│   │   ├── layout.tsx        # Studio root layout — JetBrains Mono + globals.css
│   │   └── studio/
│   │       └── page.tsx      # /studio route
│   ├── globals.css           # Studio styles
│   └── favicon.ico
├── components/
│   ├── PhoneCustomizer.tsx   # The full 3D customizer (Three.js + canvas texture)
│   ├── HeroScene.tsx         # Landing hero scene (phones, parallax, scroll fade)
│   └── HeroSceneLoader.tsx   # Client-only dynamic loader for the hero
├── scripts/
│   └── screenshots.mjs       # Playwright captures for this README
├── screenshots/              # README images
└── postcss.config.mjs        # Tailwind v4 PostCSS setup
```

---

## Roadmap

- [ ] **Scan Yours** — photograph your phone's back to generate a custom 3D model
- [ ] Print guide export for shops
- [ ] More phone presets (iPhone 15/14, S24, Pixel 8…)
- [ ] AI phone model detection from photo
- [ ] Shareable design links
- [ ] Design gallery / templates
- [ ] Order/checkout flow for shops
- [ ] Multi-language (FR/AR/EN)

---

<div align="center">

Built by **Ahmed Amine Nammat** — [nammat.dev](https://nammat.dev)

Licensed under the [MIT License](LICENSE)

</div>
