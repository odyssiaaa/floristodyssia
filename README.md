# Florist Odyssia — Maison de Sang HD 3D Botanical Atelier

Interactive **True Retina HD 3D Botanical Studio & Digital Gift Atelier** featuring high-density volumetric micro-typography 3D rendering, a **true 3D World-Space Sky Dome** with solid silhouette occlusion, a **single unified Z-buffer** merging flowers with zero-clipping vessels and translucent crystal glass, **Polaroid Memory Frames & Voice Note URLs**, **Secret PIN/Riddle Locks & Time-Capsule Countdowns**, **Long-Press Wish Shockwaves**, **instant 9:16 Story Moment Sharing**, and a **transparent 3-tier permanent package catalog (`Rp2.000` – `Rp10.000`)**.

Live Static Site: [floweee1.vercel.app](https://floweee1.vercel.app/) (`index.html` at root, zero build step) • Standalone desktop Python edition: [crimson_rose_3d.py](crimson_rose_3d.py).

---

## Key Features

- **True Retina HD on Mobile & Desktop (Anti-Burik):**
  - Full `devicePixelRatio` up to `2.5x` on both desktop and mobile with zero canvas downscaling.
  - Crisp `5×7` micro-typography cell grid (`7.5px` mobile, `8px` desktop), `2×` Retina sparks/glints, high-resolution Moon orb (`r = 84`), `imageSmoothingQuality = "high"` on glow/mist passes, and **Smart LOD** (`stride` adaptation only when mobile FPS drops below `34`, never reducing canvas DPR).
- **HD 3D Volumetric Geometry & Unified Z-Buffer (`flowers.js`, `app.js`):**
  - 12 unique 3D flowers, 4 zero-clipping arrangements (`single`, `bouquet`, two-layer translucent `Crystal Vase` `MAT_GLASS`, and 5-face hinged `Luxury Gift Box 3D` + 5 add-ons), 10 themes, 11 color palettes, and 5 one-click curated presets.
  - True 3D World-Space Sky Dome (Moon & `240` spherical stars) with solid silhouette occlusion and double-sided velvet lighting across `pitch ∈ [-1.45, +1.45]`.
- **Emotional Surprise Features:**
  - **Polaroid Velvet Maroon Memory Frame (`photoUrl`):** Displays an optional tilted Polaroid photo inside the recipient dedication card.
  - **Voice Note / External Audio URL (`voiceUrl`, [audio.js](audio.js)):** CORS-safe playback triggered when breaking the wax seal (with test button in Tab 3 & organic breathing visualizer).
  - **Secret PIN / Riddle Lock (`pinQuestion`, `pinAnswer`):** Locks the wax seal until the recipient guesses the right answer/PIN (with shake feedback).
  - **Time-Capsule (`unlockAt`):** Locks the wax seal with a live real-time countdown until the scheduled unlock date/time.
  - **Long-Press Wish (1.5s) / Triple-Tap Flower:** Charging ring around cursor/finger triggers a luminous bloom shockwave, `48` soaring petals/embers, and floating glowing wish phrases rising into the night sky.
- **Virality, HD Export & Carousels:**
  - Recipient actions: **`✨ Balas dengan Bunga Baru`** + **`📸 Simpan / Bagikan Momen`** (native `1080×1920` 9:16 Story snapshot using Web Share API file sharing with PNG download fallback).
  - 4 HD Export & 10s Video Recorder resolution presets: `9:16` (`1080×1920`), `1:1` (`1080×1080`), `4:5` (`1080×1350`), `16:9` (`1920×1080`).
  - Desktop click-drag / wheel / arrow horizontal carousels on all 6 template strips, **`Reset (0)`** confirmation modal, and offline maroon QR code (`qr.js`).
- **100% Free 7-Day Links + Transparent Permanent Package Catalog (`081211713200`):**
  - All studio features & temporary `#g=...` links are **100% free** (active 7 days). Full backwards compatibility with legacy `#g=...` payloads and `presets.json`.
  - **`👁 Lihat Contoh Link Permanen`** button previews `?to=demo`.
  - 3 clickable permanent package cards sending pre-filled WhatsApp orders:
    - **Rp2.000 — Permanen Basic:** Link aktif selamanya (`?to=nama`) + seluruh template studio.
    - **Rp5.000 — Permanen Melodi & Kenangan *(Populer)*:** Link selamanya + hosting MP3 pilihan sendiri + foto kenangan/pesan panjang.
    - **Rp10.000 — Full Custom Eksklusif:** Request bunga/tema/warna khusus + hosting MP3 + PIN rahasia + link selamanya.

---

## Controls

| Action | Web | Python (`crimson_rose_3d.py`) |
| --- | --- | --- |
| Rotate 360° (all angles) | Drag mouse / 1-finger touch | Left mouse drag |
| Zoom | Scroll wheel / 2-finger pinch | Scroll wheel |
| Send Wish Shockwave | Long-press `1.5s` / Triple-tap flower | — |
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

```bash
python -m http.server 8000
# Open http://localhost:8000
# Permanent presets: ?to=demo | ?to=sakura-night | ?to=proposal
```

Vercel auto-deploys from **`odyssiaaa/Floweee1`** (`main`) via `vercel.json` (`"framework": null`, `"outputDirectory": "."`):
[Deploy on Vercel](https://vercel.com/new/git/external?repository-url=https://github.com/odyssiaaa/Floweee1)
