# Florist Odyssia — Maison de Sang HD 3D Botanical Atelier

Interactive **True Retina HD 3D Botanical Studio & Digital Gift Atelier** featuring high-density volumetric micro-typography 3D rendering, a **true 3D World-Space Sky Dome** with **3D Sky Constellation Name** & solid silhouette occlusion, a **single unified Z-buffer** merging flowers with zero-clipping vessels and translucent crystal glass, **Smart Mobile Export Pipeline**, **Open Graph WhatsApp preview (`og-preview.png`)**, **Polaroid Memory Frames & Voice Note URLs**, **Secret PIN/Riddle Locks & Time-Capsule Countdowns**, **Long-Press Wish Shockwaves**, and a **secret Admin Preset Generator (`?admin=odyssia`)**.

Live Static Site: [floweee1.vercel.app](https://floweee1.vercel.app/) (`index.html` at root, zero build step) • Standalone desktop Python edition: [crimson_rose_3d.py](crimson_rose_3d.py).

---

## Key Features

- **Smart Mobile Export Pipeline (`PNG HD` & `Video Recorder`):**
  - Aspect-aware 3D auto-framing (`computeExportCamera`) centers flowers, bouquets, crystal vases, and gift boxes cleanly across `9:16` (`1080×1920`), `1:1` (`1080×1080`), `4:5` (`1080×1350`), and `16:9` (`1920×1080`).
  - **Cinematic Velvet Maroon Render Progress Overlay** during PNG renders and 10s video capture (zero canvas flicker).
  - **Mobile Performance Guard:** Locks mobile recording to smooth **30 FPS** (`60 FPS` on desktop) at `6 Mbps`, prioritizes `.mp4` (`video/mp4`) with `.webm` fallback, and saves cleanly as `Florist-Odyssia-Gift.mp4`.
- **3D Sky Constellation Name:**
  - Any **Recipient Name** (`state.recipient`) is rendered as a glowing rose-gold 3D star constellation on the celestial sphere opposite the Blood Moon — orbits 360°, gets naturally occluded by the 3D flower, and appears in HD PNG & Reels exports.
- **Luxury Open Graph Preview (`og-preview.png`):**
  - Dedicated `1200×630` Velvet Maroon Luxury card configured via `og:title`, `og:description`, `og:image`, and `twitter:card` meta tags for rich previews in WhatsApp, Instagram DM, and TikTok.
- **Secret Admin Preset Generator (`?admin=odyssia`):**
  - Hidden panel (invisible to regular visitors) enabling the admin to enter a custom slug (e.g. `nadia-abadi`) and copy a ready-to-paste `"<slug>": { ..., "permanent": true }` block for `presets.json`.
- **True Retina HD & Mobile Polish (`< 480px`):**
  - Full `devicePixelRatio` up to `2.5x`, Smart LOD stride protection, `5×7` crisp grid, `2×` Retina sparks/glints, one-thumb swipeable bottom drawer handle, non-overlapping `< 480px` header/toolbar, and centered wax seal.
- **Botanical Library, Surprises & Packages:**
  - 12 unique 3D flowers (`flowers.js`), 4 vessels (`single`, `bouquet`, two-layer translucent `Crystal Vase`, 5-face hinged `Luxury Gift Box 3D` + 5 add-ons), 10 themes, 11 color palettes, 5 curated presets.
  - Polaroid Memory Frame, CORS-safe Voice Note URL (`audio.js`), Secret PIN/Riddle Lock, Time-Capsule countdown, Long-Press `1.5s` / Triple-Tap Wish Shockwave, 9:16 Story Share, and offline maroon QR code (`qr.js`).
  - **100% Free** studio & 7-day `#g=...` links + transparent permanent packages (`Rp2.000` Basic, `Rp5.000` Melodi & Kenangan, `Rp10.000` Full Custom Eksklusif) via WhatsApp **`081211713200`**.

---

## Run Locally & Deploy

```bash
python -m http.server 8000
# Studio: http://localhost:8000
# Permanent presets: ?to=demo | ?to=sakura-night | ?to=proposal
# Admin Quick-Publish: ?admin=odyssia
```

Vercel auto-deploys from **`odyssiaaa/Floweee1`** (`main`) via `vercel.json` (`"framework": null`, `"outputDirectory": "."`):
[Deploy on Vercel](https://vercel.com/new/git/external?repository-url=https://github.com/odyssiaaa/Floweee1)
