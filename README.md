# Florist Odyssia — Maison de Sang 3D Botanical Atelier

Interactive **3D Botanical Studio & Digital Gift Atelier** featuring micro-typography ASCII 3D rendering, a **Deep Crimson & Velvet Maroon Luxury** editorial interface, **12 unique 3D flowers**, **4 arrangements/vessels + 5 luxury gift box add-ons**, **10 cinematic themes**, **11 color palettes**, **5 curated presets**, **panoramic 360° camera orbit**, **built-in 9:16 Reels video recorder**, **offline maroon QR codes**, **100% free 7-day temporary gift links (`#g=...`)**, and **permanent `?to=<slug>` gift links** powered by `presets.json`.

Live Static Site: [floweee1.vercel.app](https://floweee1.vercel.app/) (`index.html` at root, zero build step) • Standalone desktop Python edition: [crimson_rose_3d.py](crimson_rose_3d.py).

---

## Web Studio Features

- **Official Branding & Watermark:** Minimalist editorial **`Florist Odyssia`** (*Maison de Sang · Botanical Atelier*) watermark present in normal studio mode, `Hide UI` mode, saved PNGs, and 9:16 recorded videos.
- **12 Unique 3D Flowers (`flowers.js`):**
  1. Crimson Peony × Higanbana *(36 drooping ruffled petals + 24 weeping stamens)*
  2. Velvet Heritage Rose *(32 golden-angle spiral petals)*
  3. Weeping Red Spider Lily *(6 recurved tepals + 30 sweeping stamens)*
  4. Royal Violet & Iris *(3 upright standards + 3 drooping falls with golden beard)*
  5. Sakura Blossoms *(arched cherry branch with 5 five-petal notched blooms)*
  6. Midnight Sacred Lotus *(32 symmetric petals + seed pod + floating lily pad)*
  7. Stargazer Lily *(6 wide fluted speckled star tepals + bold stamens)*
  8. Moonlight Orchid *(3 bilateral moth orchid blooms + detailed labellum lip)*
  9. Blue Dandelion / Wish Puff *(glowing seed sphere with interactive wish drift)*
  10. Hydrangea Cluster *(dome cluster of dense florets)*
  11. Calla Lily Noir *(single sculpted trumpet spathe + golden spadix)*
  12. Camellia Japonica *(layered symmetric petals + golden center)*
- **4 Arrangements & 5 Luxury Gift Box Add-Ons:**
  - **Single Botanical Stem**, **Velvet & Translucent Bouquet**, **Obsidian Crystal Vase**, and **Luxury Gift Box 3D** *(animated hinged maroon velvet lid)*.
  - Inside the Gift Box: **Cincin Berlian**, **Kalung Liontin Hati**, **Boneka Beruang**, **Cokelat Truffle**, or **Surat Gulungan Pita Emas**.
- **10 Cinematic Themes & 11 Color Palettes:**
  - Themes: *Gothic Blood Moon, Crimson Eclipse, Velvet Maroon Noir, Rose Gold Dawn, Midnight Starlight, Misty Pine Forest, Enchanted Violet Dusk, Sakura Night Breeze, Golden Hour Sanctuary, Cyber Neon Botanical*.
  - Palettes: *Default, Blood Maroon, Burgundy Wine, Midnight Violet, Twilight Blue, Emerald Velvet, Blush Pink, Champagne Pearl, Pure Ivory, Obsidian Black, Royal Gold*.
  - **5 One-Click Curated Presets:** *Vampire's Vow, Kyoto Midnight, Royal Proposal Box, Golden Solitude, Midnight Anniversary*.
- **Dual 360° Camera Modes & Touch Magic:**
  - Switch between **`Orbit 360°`** *(panoramic spherical sky dome orbits around the flower)* and **`Putar Bunga`** *(object spins in front of the sky)*.
  - Tap the **sky** for shooting stars / subtle crimson shimmer; move pointer/finger for star & mist parallax; tap the **flower** for a bloom pulse and detached 3D petals (or wish seeds on Dandelion).
- **Audio Engine (`audio.js`):** Default vocal track (`Faouzia - UNETHICAL (Lyrics).mp3`) + 3 procedural Web Audio synthesizers (*Velvet Music Box*, *Midnight Rain & Piano*, *Dark Cello Ambience*) + custom file upload (`.mp3`/`.wav`/`.ogg`), all driving a live maroon visualizer, bass pulse, and live audio capture for video recording.
- **Viral Tools & Gift Links:**
  - **9:16 Video Recorder (`MediaRecorder API`):** 10-second Reels/TikTok-ready recording with `Florist Odyssia` watermark and live audio.
  - **Maroon QR Code (`qr.js`):** Zero-dependency pure-JS ISO/IEC 18004 QR generator with instant PNG download.
  - **Wax Seal Gift Viewer:** Opening curtain with animated maroon `FO` wax seal break, collapsible message card, and live 7-day countdown badge.
- **100% Free 7-Day Links + Custom / Permanent Option:**
  - Every studio feature and generated `#g=...` gift link is **100% free** and active for **7 days (1 week)**.
  - For **custom requests** (new flower/theme, hosted song) or **permanent links (`?to=nama`)** powered by `presets.json`, users can chat via WhatsApp **`081211713200`** (*"Biaya sangat terjangkau & bisa dibicarakan, mulai dari di bawah Rp10.000"*) with their current configuration pre-filled.
- **Responsive Multi-Device Polish:** Optimized for `360px–430px` phones (portrait/landscape), tablets, and desktops with `viewport-fit=cover`, safe-area insets, touch-friendly controls, auto-fit framing, and adaptive 60Hz / 90Hz / 120Hz+ rendering.

---

## Controls

| Action | Web | Python (`crimson_rose_3d.py`) |
| --- | --- | --- |
| Rotate 360° (natural) | Drag mouse / 1-finger touch | Left mouse drag |
| Zoom | Scroll wheel / 2-finger pinch | Scroll wheel |
| Camera mode (`Orbit` / `Spin`) | **Orbit 360°** button | — |
| Record 9:16 Video (10s) | **Rekam 10s** button | — |
| Hide / Show UI | `H` or **Hide UI** button | — |
| Pause / Resume | `SPACE` | `SPACE` |
| Replay intro (`0.0s`) | `R` | `R` |
| Save PNG | `S` | `S` |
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
