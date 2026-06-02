# BioLaunch — Prosthetic Arm Engineering Studio

BioLaunch is a self-contained, offline-friendly educational web app for a Year 6
gifted-education STEM enrichment day. It is the **digital design phase** that comes
before students build a physical model prosthetic launching arm (cardboard, PVC pipe,
dowel, string). Students experiment with a virtual arm, learn the biology and physics
(musculoskeletal system, levers, projectile motion, material science), and lock in a
design to build for real.

Driving question: **"How can we harness technology to improve health and quality of life?"**

It is a **pure static site** — no backend, no build step, all asset paths relative — so it
runs by opening `index.html` or from a GitHub Pages URL, and works fully offline on
student laptops.

---

## The three modes

1. **Design & Simulation Lab** (`js/designLab.js`) — a free-play sandbox. Adjust forearm
   length, muscle power, release angle and materials; watch the bending-stress gauge;
   press *Simulate Launch* to see the trajectory and distance; save designs as printable
   blueprints.
2. **Bionic Athletics Challenge** (`js/challenge.js`) — a gamified quest of four staged
   trials with a credit budget, weight limits, **knowledge gates** (you must answer an
   anatomy/physics question correctly to unlock the next stage), badges and a local
   leaderboard.
3. **3D Bionic Sandbox** (`js/sandbox3d.js`) — a wacky 3D workshop built on Three.js.
   Build a bionic arm, test its range of motion / reach / flexibility, bolt on silly
   attachments (laser, scissors, mega-claw, rocket boxing fist, magnet, propeller,
   confetti cannon), play a 30-second balloon-pop **dexterity challenge**, and customise
   the finish (chrome/gold/neon/candy), disco mode, turntable and googly eyes. Take a
   PNG snapshot of your creation.

## Accessibility (UDL)

A toolbar in the header (`js/accessibility.js`) lets students:
- increase / decrease text size (the whole UI scales),
- switch font (default / easy-read / serif),
- change line spacing,
- toggle high-contrast mode,
- reset to defaults.

All preferences are saved in `localStorage` and applied instantly, offline.

---

## How the physics works (Lab & Challenge)

Both 2D modes use one deterministic model in `js/physics.js`:

1. **Weight / inertia** — forearm mass = length × material density. Heavier or longer
   arms have more rotational inertia, so they accelerate more slowly.
2. **Launch speed** — the actuator stores energy `E`; tip speed
   `v = sqrt(2E / M_eff) × (length/30) × jointFriction × efficiency`. A longer lever
   raises tip speed but also raises effective mass — the core engineering trade-off.
3. **Range** — projectile motion from a 1 m launch height; distance peaks near a **45°**
   release angle.
4. **Structural snap** — bending load
   `= actuatorForce × (1 + length/30 × 0.5) × pivotOffset × STRESS_FACTOR`. If it exceeds
   the weakest material limit (cardboard 38 N, dowel 85 N, PVC 180 N) the arm snaps.

The model is tuned (`STRESS_FACTOR = 0.6`) so the **default design is a stable ~8 m
launch**, while high power or long levers still snap weak materials and ~45° always
throws farthest — preserving the teaching moments.

### Constants a teacher can safely change

- `js/physics.js → CONSTANTS`: `EFFICIENCY_SCALE` (overall distances), `STRESS_FACTOR`
  (how easily arms snap), `LAUNCH_HEIGHT`, `G`.
- `js/challenge.js → levels[]`: each stage's `targetMin/targetMax`, `budget`, `weightLimit`.
- `js/quiz.js → questions[]`: the knowledge-gate question bank.
- `js/parts.js`: material/actuator/joint/base costs, weights and strengths.

---

## File structure

```
index.html          home screen + all three views + modals + SVG icon sprite
styles.css          light "engineering studio" theme + utility layer
js/
  app.js            view routing, team name, modals
  storage.js        localStorage helpers
  parts.js          materials / actuators / joints / bases data
  physics.js        deterministic launch + projectile model
  quiz.js           knowledge-gate question bank
  accessibility.js  UDL toolbar (text size, font, spacing, contrast)
  designLab.js      Mode A — free-play simulator
  challenge.js      Mode B — gamified trials
  sandbox3d.js      Mode C — 3D Three.js sandbox
  vendor/
    three.min.js    Three.js r137 (vendored locally for offline use)
assets/screenshots/ reference screenshots of each view
```

---

## Deploy to GitHub Pages

1. Push this folder to a GitHub repository (root must contain `index.html`).
2. Repo **Settings → Pages → Build and deployment**: Source = *Deploy from a branch*,
   Branch = `main`, folder = `/ (root)`.
3. Wait ~1 minute; the site is served at `https://<user>.github.io/<repo>/`.

No build step is required. All paths are relative, so it works from a project subpath.

---

## Notes

- **The leaderboard is per-device** (it uses `localStorage`; there is no server). For a
  shared class leaderboard, run it on one "results" laptop, or add a small free backend.
- **Teacher reset**: the home screen has a *Clear Local Progress* button that wipes team
  names, saved designs, badges, the leaderboard, best distance and unlocked stages on the
  current device.
- Built for modern laptop browsers (Chrome, Edge, Safari). The 3D Sandbox needs WebGL and
  shows a friendly message if it is unavailable.
