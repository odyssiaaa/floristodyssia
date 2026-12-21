# Crimson Peony × Weeping Red Spider Lily 3D — Blood Moon

Interactive 3D generative **micro-typography / ASCII creative coding** animation combining a **6-layer ruffled drooping Peony (36 petals)** and **24 weeping Red Spider Lily (Higanbana) stamens**, set beneath a haunting **Blood Moon** with drifting mist, falling wilted petals & crimson embers, distant blood lightning, 3D dripping blood with pool ripple rings, and a live audio-reactive visualizer.

Available in both a **pure static Web version** (HTML5 Canvas + TypedArray Z-Buffer + Web Audio API, ready for Vercel) and a **desktop Python version** (`pygame-ce` + `numpy`).

---

## Features

- **3D Drooping Gothic Geometry:** 36 ruffled Peony petals (`sin(v * 10) * 0.08`) that curve outward and droop progressively downward, plus 24 weeping Spider Lily stamens with slope-aware characters (`/`, `-`, `\`, `|`, `:`) and sharp crimson tips.
- **Micro-Typography Shading:** Deep dark-blood folds (`#220005`), rich crimson bodies (`#850014`), and razor-thin `#FF1E3C` rim lighting mapped to `.,:;+*#%@` and woven `"CRIMSON"`, `"BLOOD"`, `"ROSE"` characters.
- **Full Intro Choreography & 360° Rotation:**
  - `0.0 – 2.2s`: Blood Moon & twinkling stars fade in smoothly (`smoothstep`)
  - `0.75 – 3.05s`: Slender curved 3D stem, thorns, and 3 sharp drooping leaves grow
  - `2.25 – 5.2s`: Petals bloom & droop outer-to-inner while stamens sweep outward
  - `5.0s+`: 3D blood droplets form on the lowest pointed petal tip, fall under gravity, splash into 3D particles, and trigger expanding concentric ripple rings in the blood pool
- **Horror / Gothic Atmosphere:** Blood Moon with audio-reactive crimson halo pulse, 2 drifting mist layers (moon face & floor), 46 depth-of-field falling embers & wilted petals, and periodic distant blood lightning.
- **Adaptive Refresh Rate:** Automatically scales with 60Hz, 90Hz, 120Hz, and 144Hz+ displays using precision delta time (`dt`).
- **Audio Player & Visualizer:**
  - **Web:** Load any local audio file via `[O] Load BGM` (Web Audio API `AnalyserNode` 28-bar crimson visualizer + bass-reactive Blood Moon halo).
  - **Python:** Automatically detects and loops `bgm.mp3` (or the first `.mp3`/`.wav`/`.ogg` in the project folder), with `[M]` Mute/Unmute and `[O]` Windows file dialog.

---

## Controls

| Action | Web | Python |
| --- | --- | --- |
| Rotate 360° (natural direction) | Drag mouse / 1-finger touch | Left mouse drag |
| Zoom in / out | Scroll wheel / 2-finger pinch | Scroll wheel |
| Pause / Resume | `SPACE` or `[Space]` button | `SPACE` |
| Replay intro from `0.0s` | `R` or `[R]` button | `R` |
| Save PNG snapshot | `S` or `[S]` button | `S` |
| Mute / Unmute audio | `M` or `[M] Mute` button | `M` or `[M] Mute` button |
| Load background music | `O` or `[O] Load BGM` button | `O` or `[O] Load BGM` button |
| Quit | Close tab | `ESC` |

---

## Run the Web Version (Static Site)

No build step required — just open [index.html](index.html) or serve locally:

```bash
python -m http.server 8000
# Open http://localhost:8000
```

### Deploy to Vercel

1. Push this repository to GitHub (`odyssiaaa/Floweee1`).
2. Import it on Vercel as a **Static Site** (no framework / build command needed — `index.html` sits at the root):
   [Import `odyssiaaa/Floweee1` in Vercel](https://vercel.com/new/git/external?repository-url=https://github.com/odyssiaaa/Floweee1)
3. Or deploy via CLI after signing in:

```bash
vercel login
vercel --prod
```

---

## Run the Python Version

```powershell
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\python.exe crimson_rose_3d.py
```

*(Note: `requirements.txt` uses `pygame-ce>=2.5.0`, a drop-in `import pygame` package with prebuilt wheels for Python 3.14+.)*
