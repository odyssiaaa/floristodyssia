# Florist Odyssia — Maison de Sang HD 3D Botanical Atelier

Interactive **HD 3D Botanical Studio & Digital Gift Atelier** featuring high-density volumetric micro-typography 3D rendering, a **true 3D World-Space Sky Dome** with solid silhouette occlusion, a **single unified Z-buffer** merging flowers with zero-clipping vessels and translucent crystal glass, a **Deep Crimson & Velvet Maroon Luxury** editorial interface, **12 unique 3D flowers**, **4 arrangements + 5 luxury gift box add-ons**, **10 cinematic themes**, **11 color palettes**, **5 curated presets**, **4 HD export/video resolution presets**, **offline maroon QR codes**, **100% free 7-day temporary gift links (`#g=...`)**, and **permanent `?to=<slug>` gift links** powered by `presets.json`.

Live Static Site: [floweee1.vercel.app](https://floweee1.vercel.app/) (`index.html` at root, zero build step) • Standalone desktop Python edition: [crimson_rose_3d.py](crimson_rose_3d.py).

---

## Key Upgrades & Web Studio Features

- **HD 3D Volumetric Geometry (`flowers.js`):**
  - High-density parametric petal grids (`22×15` Peony/Rose, `28×11` Spider Lily, `34×38` Calla Lily, `22` hemisphere-normal Hydrangea florets, `3D` rotated Sakura clusters, `3D`-cupped Moonlight Orchids, `160`-stalk Wish Puff Dandelion) with continuous per-petal 3D normals and double-sided velvet lighting so flowers look solid and lush from **front, side 90°, top-down, and low-angle (`pitch ∈ [-1.45, +1.45]`)**.
  - Adaptive micro-typography grid (`5×7` `8px` desktop, `6×8` `9px` mobile) with bilinear 1-neighbor micro-splat for crack-free zoomed-in & side-on surfaces.
- **True 3D World-Space Sky Dome & Solid Occlusion (`app.js`):**
  - Blood Moon/Sun/Eclipse and `240` spherical stars live as true 3D unit vectors projected through the exact camera matrix (`skyRotM`), with dynamic moon-aligned directional lighting and a solid 3D silhouette occlusion pass so the Moon naturally disappears behind petals or swings off-screen when looking top-down.
- **Unified Z-Buffer & Zero-Clipping Vessels:**
  - Single unified Z-buffer combines flowers, stems, leaves, bouquet paper & silk bow, translucent **two-layer Z-tested crystal vase (`MAT_GLASS`)**, and velvet **Luxury Gift Box 3D** (complete 5-face hinged lid + separated non-overlapping flower & add-on zones): *Cincin Berlian, Kalung Hati, Boneka Beruang, Cokelat Truffle, Surat Gulungan*.
- **HD PNG & 10s Video Export Presets:**
  - Offscreen high-DPI renderer with 4 resolution presets: **9:16** (`1080×1920`), **1:1** (`1080×1080`), **4:5** (`1080×1350`), and **16:9** (`1920×1080`), complete with live audio capture (for video) and **`Florist Odyssia`** watermark.
- **Desktop Drag-Scroll Carousels & Reset (0):**
  - All 6 horizontal bars (*Inspirasi Cepat*, *Koleksi Bunga*, *Wadah*, *Add-On*, *Warna*, *Tema*) support **click-and-drag mouse scrolling**, **mouse wheel horizontal scroll**, and **left/right chevron arrows**.
  - Dedicated **`Reset (0)`** button with confirmation modal restores every setting, text, track, and camera to clean defaults.
- **Gift Viewer Flow, Free 7-Day Links & Custom/Permanent Option:**
  - Wax seal break opening curtain (`FO`), collapsible message card, and **`✨ Buat Bunga Hadiahmu Sendiri (Gratis)`** CTA (inside the card and in the corner) returning recipients directly to Studio Mode.
  - All studio features and `#g=...` links are **100% free** for **7 days**; permanent links (`?to=demo`, `?to=sakura-night`, `?to=proposal` via `presets.json`) and custom requests start from **Rp2.000 – Rp10.000** (*bisa dibicarakan sesuai request*) via WhatsApp **`081211713200`**.
- **Audio Engine (`audio.js`):** Default vocal track (`Faouzia - UNETHICAL (Lyrics).mp3`) + 3 procedural Web Audio synthesizers (*Velvet Music Box*, *Midnight Rain & Piano*, *Dark Cello Ambience*) + custom file upload.
- **Offline Maroon QR Code (`qr.js`):** Zero-dependency pure-JS ISO/IEC 18004 QR generator with instant PNG download.

---

## Controls

| Action | Web | Python (`crimson_rose_3d.py`) |
| --- | --- | --- |
| Rotate 360° (all angles) | Drag mouse / 1-finger touch | Left mouse drag |
| Zoom | Scroll wheel / 2-finger pinch | Scroll wheel |
| Camera mode (`Orbit` / `Spin`) | **Orbit 360°** button | — |
| HD Export (`PNG HD` / `Rekam 10s`) | **PNG HD** (`S`) / **Rekam 10s** | `S` |
| Scroll template strips (Desktop) | Click-drag / wheel / `‹` `›` arrows | — |
| Reset all settings to 0 | **Reset (0)** button | — |
| Hide / Show UI | `H` or **Hide UI** button | — |
| Pause / Resume | `SPACE` | `SPACE` |
| Replay intro (`0.0s`) | `R` | `R` |
| Mute / Unmute | `M` | `M` |
| Upload audio | `O` or **Upload Lagu Sendiri** | `O` |

---

## Run Locally & Deploy

### Web (Static Site — Vercel Ready)
```bash
python -m http.server 8000
# Open http://localhost:8000
# Permanent presets:
#   http://localhost:8000/?to=demo
#   http://localhost:8000/?to=sakura-night
#   http://localhost:8000/?to=proposal
```

Vercel auto-deploys from **`odyssiaaa/Floweee1`** (`main`) as a Static Site configured via `vercel.json` (`"framework": null`, `"buildCommand": ""`, `"outputDirectory": "."`):
[Deploy on Vercel](https://vercel.com/new/git/external?repository-url=https://github.com/odyssiaaa/Floweee1)

### Desktop Python Edition
```powershell
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\python.exe crimson_rose_3d.py
```
