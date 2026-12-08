# Traffic Run 3D

A 3D highway motorcycle traffic runner built with **Three.js**, **Web Audio API**, and **Tailwind CSS** (bundled with **Vite**).

## Project Structure

```
Traffic-Run/
├── .github/workflows/
│   └── deploy.yml             # GitHub Pages auto-deploy workflow
├── index.html                 # App shell, HUD, minimal menu, and result overlays
├── package.json               # Vite, Three.js, and Tailwind CSS dependencies
├── vite.config.js             # Vite + Tailwind CSS v4 plugin configuration
└── src/
    ├── main.js                # Entry point, fixed-timestep loop, input & UI bindings
    ├── style.css              # Custom HUD/animation styles + Tailwind import
    ├── config/
    │   └── constants.js       # Route GPS waypoints, segments, modes, bike physics constants
    ├── engine/
    │   ├── audio.js           # Procedural Web Audio engine (exhaust thump, horn, potholes, crashes)
    │   ├── math.js            # Math helpers & deterministic PRNG
    │   └── spline.js          # 3D elevated spline & flyover geometry builder
    ├── world/
    │   ├── bike.js            # 3rd-person bike & 1st-person chrome handlebar rig
    │   ├── entities.js        # Traffic vehicles, potholes, wandering cows, spark particles
    │   ├── environment.js     # Road ribbons, flyover decks, signboards, buildings, lake
    │   ├── scene.js           # Three.js scene, camera, lighting, sky dome, speed streaks
    │   └── textures.js        # Procedural canvas textures & irregular pothole meshes
    └── game/
        ├── hud.js             # HUD updates, GPS minimap canvas, and finish screen
        ├── physics.js         # 60Hz bike physics, nitro boost, traffic AI, camera controller
        └── state.js           # Shared mutable game state & global error banner
```

## Getting Started

```bash
npm install
npm run dev
```

To create a production build:

```bash
npm run build
npm run preview
```

## GitHub Pages Deployment

This repo includes `.github/workflows/deploy.yml` and `base: './'` in `vite.config.js`.
Push to `main` and enable **Settings → Pages → Build and deployment → GitHub Actions** in your repository.

## Controls

- **W / ↑**: Gas
- **S / ↓**: Brake / Reverse
- **A / D** or **← / →**: Steer
- **Shift**: Nitro Boost (refills over time & on near misses)
- **Space**: Horn (scares cows & nudges autos)
- **C**: Toggle 3rd-person / 1st-person camera
- **M**: Mute / unmute audio
- **R**: Quick restart
- **Esc**: Back to Main Menu
