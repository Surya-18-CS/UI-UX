# TERRAVERSE // Autonomous Expedition & Adventure SaaS

Interactive 3D Adventure & Travel SaaS prototype built for **Round 1 – UI/UX Design**.

## Features
- **Interactive 3D WebGL Expedition Globe** (`src/components/GlobeHeroCanvas.jsx`): Procedural Fibonacci landmass cloud, custom GLSL atmospheric Fresnel rim shader, dual gyroscope telemetry rings, 6 clickable real-coordinate destination beacons, curved Bezier flight arcs with animated plasma packets, and scroll-reactive depth warp.
- **Real-Time 3D LiDAR Terrain & Route Studio** (`src/components/TerrainStudio3D.jsx`): Procedural multi-octave alpine ridge mesh with live shader switching (`Glacier Relief`, `Topographic Wire`, `Thermal LiDAR`), ridge amplitude slider, 3D glowing trail ribbon, and autonomous drone chase flyover camera.
- **SaaS Telemetry & Elevation Profiler** (`src/components/ElevationChart.jsx`): Interactive SVG elevation profile with hover waypoint inspection and basecamp telemetry.
- **3D Tilt Expedition Matrix & Command Palette (`⌘K`)**: Mouse-reactive 3D perspective tilt cards (`src/components/TiltCard.jsx`) and instant keyboard navigation (`src/components/CommandPalette.jsx`).
- **Autonomous Trip Builder & 3D Holographic Pass** (`src/components/ExpeditionPass3D.jsx`): Live cost/gear telemetry configurator paired with a mouse-reactive 3D holographic metallic expedition pass.

## Tech Stack
- React 19 + Vite 6 + Tailwind CSS v4
- Three.js (WebGL + custom GLSL shaders)
- GSAP + ScrollTrigger
- Lucide Icons

## Run Locally
```bash
npm install
npm run dev
```
