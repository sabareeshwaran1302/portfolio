# Personal portfolio

Source for my personal website at [sabareeshwaran1302.github.io/portfolio](https://sabareeshwaran1302.github.io/portfolio/).

A single-page portfolio built with React, TypeScript, Vite, Three.js (React Three Fiber), GSAP and Framer Motion. GitHub Pages serves the repository root, so the production build is written next to the source.

## Repository layout

- `app/` — application source
  - `src/components/` — sections and shared UI components
  - `src/components/lab/` — the four interactive lab experiments
  - `src/three/` — WebGL hero scene, shaders and hotspot bridge
  - `src/data/content.ts` — verified profile, project, open-source and skill data
  - `src/styles/` — design tokens, base styles, section styles and lab styles
  - `src/hooks/`, `src/lib/` — small hooks and helpers
- `index.html`, `assets/` — production build output served by GitHub Pages (generated)
- `favicon.svg`, `robots.txt`, `sitemap.xml`, `404.html` — static site files

## Stack

- React 19 + TypeScript + Vite 8
- Three.js with React Three Fiber (custom shaders for the core, particles and glow)
- Framer Motion for reveals, dialogs and palette motion
- GSAP ScrollTrigger for statistic counters
- Lucide icons
- Hand-written CSS with custom properties for dark and light themes

## Run locally

    cd app
    npm install
    npm run dev

Vite serves the app at http://localhost:5173/portfolio/.

## Build

    cd app
    npm run build

The build runs `tsc --noEmit` first, then Vite writes the bundle to the repository root (`base: /portfolio/`). Commit the updated `index.html` and `assets/` to deploy.

## Notes

- The contact form does not use a backend. It opens the visitor's email app with a ready draft.
- Lab demos run fully in the browser. Query results use a small sample dataset, and webhook latency numbers are simulated. HMAC signatures are real values computed with the Web Crypto API.
- Project detail panels and hotspot cards show only information that is in the repositories. No screenshots or metrics are invented.
- The 3D scene falls back to a static gradient orb when WebGL is unavailable, and stops animation for `prefers-reduced-motion`.
