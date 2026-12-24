# G0995 Hospital Surge

A fictional 2D top-down hospital resource-management game built with Vite, HTML5 Canvas, and modular ES modules.

> **Note:** This is a purely fictional resource-management game. No real clinical triage or medical decision rules are used.

## Levels
- **Level 1: Emergency Basics** — Single intake & waiting area (6 beds, 4 staff). Learn patient-to-bed and staff-to-bed allocation.
- **Level 2: Critical Surge** — Dual incoming lanes (`Lane A` & `Lane B`), typed allocation zones (`Zone Alpha`, `Zone Beta`), 4 staff responders, 150s timer, target 12 completions, and 4 dynamic hazards (Lane Congestion, Resource Shortage, Surge Wave, Zone Closure).
- **Level 3: Surge Overload** — Dual lanes, 3 specialized zones (`Alpha`, `Beta`, `Gamma`), 5 staff responders, 180s timer, target 18 completions.

## Controls & Shortcuts
- **Drag & Drop** (or click-to-select + click bed): Assign patients to valid beds and staff to occupied beds.
- **Reassign Staff**: Drag staff between beds in Levels 2 & 3.
- **`Space`**: Pause / Resume
- **`1` / `2` / `3`**: Switch Levels
- **`R`**: Reset current level
- **`M`**: Mute / Unmute synthesized SFX

## Toolbar Features
- **Pause / Resume** & **Speed: 1x / 2x** simulation controls
- **Auto Spawn** toggle and manual **+ Spawn** trigger
- **SFX** mute toggle (synthesized Web Audio)
- **Patterns** colorblind-friendly mode
- **`?` Guide** modal and **High-Score** persistence via `localStorage`

## Development & Tests
```powershell
npm run dev
npm run build
npm test
npm run test:all
```
