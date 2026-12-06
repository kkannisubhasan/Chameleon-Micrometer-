# Pigment Shift – The Chromatic Jungle

An interactive 2D mechanical puzzle adventure built with HTML5 Canvas, CSS3, and modular ES6 JavaScript.

Calibrate **Pigment-Shift Micrometer** dials entangled in bioluminescent jungle vines to align narrow mechanical bridges, route rolling energy marbles to their chromatic ports, prevent identically charged energy nodes from sharing the same rail, and complete each network before camouflaged predator eyes reach full alert.

---

## Key Features

- **Pigment-Shift Micrometers**: Interactive brass-and-emerald rotating dials with vernier tick readouts, optional alignment guide arcs, smooth mouse/touch drag, and keyboard controls.
- **Sub-Stepped 2D Marble Physics**: Gravity, rolling angular velocity, restitution, friction, surface-motion impulses, and multi-substep collision detection.
- **Energy Node & Rail Validation**: Four distinct charge types (`Volt +`, `Solar ▲`, `Plasma ◆`, `Void ★`). Identically charged nodes touching the same rail trigger real-time electric short-circuits and destabilize affected bridges.
- **Camouflage Predator Eyes**: Hidden foliage eyes that dilate as danger rises, cycle between dormant/warning/watching phases, and project sweeping gaze cones in later stages.
- **Four Distinct Playable Levels**:
  1. **Level 1 – The Jungle Introduction** (*Easy*): Guided starter stage introducing micrometer calibration, energy rails, and marble physics.
  2. **Level 2 – The Dual-Target Challenge** (*Medium*): Split-lane S-ramps, dual destinations, oscillating bridges, and opposite-coupled bridge calibration.
  3. **Level 3 – The Camouflage Trap** (*Medium-Hard*): Dual micrometers (`Dial A` & `Dial B`), 4 interconnected bridges, moving thorny vine obstacles, cyclic predator gaze cones, and a 10-shift safe calibration limit.
  4. **Level 4 – The Chromatic Jungle Master** (*Hard*): 3 micrometers, 6 interconnected bridges, 4 pigment charges, 3 simultaneous marble tiers, patrolling obstacles, and fast sweeping predator eyes.
- **Procedural Web Audio Synthesizer**: Ambient jungle pad, dynamic rolling sound, dial ratchet ticks, short-circuit warnings, bounce effects, and victory/defeat cues with a mute toggle.
- **Local Progress Persistence**: Automatic `localStorage` saving for unlocked stages, best scores, completion times, and user settings.

---

## Controls

| Input | Action |
|---|---|
| **Mouse / Touch Drag** | Rotate any micrometer dial directly |
| **A / D** | Rotate active micrometer left / right |
| **Arrow Left / Right** or **Tab** | Switch active micrometer (or rotate on single-dial levels) |
| **Space** | Release marbles / Trigger calibration pulse |
| **P** or **Escape** | Pause / Resume |
| **R** | Restart current stage |
| **M** | Mute / Unmute audio |

---

## Project Structure

```text
pigment-shift/
├── index.html
├── style.css
├── README.md
├── vercel.json
├── .gitignore
├── assets/
│   ├── images/
│   ├── audio/
│   └── fonts/
└── js/
    ├── main.js
    ├── game.js
    ├── levels.js
    ├── physics.js
    ├── player.js
    ├── micrometer.js
    ├── marble.js
    ├── bridges.js
    ├── nodes.js
    ├── predator.js
    ├── ui.js
    └── audio.js
```

---

## Running Locally

Because the game uses ES6 modules (`type="module"`), serve the folder over a local static HTTP server rather than opening `index.html` via `file://`:

### Using Python
```bash
cd pigment-shift
python -m http.server 8080
```
Then open `http://localhost:8080` in Chrome or any modern browser.

### Using Node.js
```bash
npx serve .
```

---

## Deployment (Vercel / Netlify)

No build step or backend is required—this is a pure static HTML5/CSS3/JS application.

### Deploy to Netlify
1. Drag and drop the `pigment-shift` folder into [Netlify Drop](https://app.netlify.com/drop), **or** connect your GitHub repository (`pigment-shift-chromatic-jungle`) with empty build command and publish directory `.`.

### Deploy to Vercel
1. Install Vercel CLI (`npm i -g vercel`) or import the GitHub repository in the Vercel dashboard.
2. Run `vercel --prod` from the `pigment-shift` directory (uses `vercel.json`).
