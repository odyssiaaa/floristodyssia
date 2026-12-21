# Maison de Sang — 3D Botanical Studio & Digital Flower Gift Platform

Interactive **3D Botanical Studio & Digital Flower Gift Platform** featuring micro-typography ASCII 3D rendering, a **Deep Crimson & Velvet Maroon Luxury** editorial interface, **8 unique 3D flower geometries**, **7 cinematic themes**, **4 built-in audio tracks + custom upload**, **temporary `#g=...` gift links**, and **permanent `?to=<slug>` gift links** powered by `presets.json`.

Live Static Site target: Vercel (`index.html` at root, zero build step) • Also includes the standalone desktop Python edition ([crimson_rose_3d.py](crimson_rose_3d.py)).

---

## Web Studio Features

- **Velvet Maroon Editorial UI:** Obsidian Maroon `#080305`, frosted glass panels (`backdrop-filter: blur(24px) saturate(140%)`), **Cormorant Garamond** + **Plus Jakarta Sans** + **JetBrains Mono**, floating desktop drawer / smooth mobile bottom sheet, and **`Hide UI [H]`** clean full-screen mode.
- **8 Unique 3D Flowers (`flowers.js`):**
  1. Crimson Peony × Higanbana *(36 drooping ruffled petals + 24 weeping stamens)*
  2. Velvet Heritage Rose *(32 golden-angle spiral petals)*
  3. Weeping Red Spider Lily *(6 recurved tepals + 30 sweeping stamens)*
  4. Royal Violet & Iris *(3 upright standards + 3 drooping falls with golden beard)*
  5. Sakura Blossoms *(arched cherry branch with 5 five-petal notched blooms)*
  6. Midnight Sacred Lotus *(32 symmetric petals + seed pod + floating lily pad)*
  7. Stargazer Lily *(6 wide fluted speckled star tepals + bold stamens)*
  8. Moonlight Orchid *(3 bilateral moth orchid blooms + detailed labellum lip)*
- **7 Cinematic Themes:** Gothic Blood Moon, Velvet Maroon Noir, Midnight Starlight, Enchanted Violet Dusk, Sakura Night Breeze, Golden Hour Sanctuary, and Cyber Neon Botanical.
- **Customization:** 6 color tint overrides (*Blood Maroon, Midnight Violet, Blush Pink, Pure Ivory, Obsidian Black, Royal Gold*), 4 effects (*Tetesan Darah, Embun Bening, Kelopak Gugur, Tanpa Efek*), personal **Recipient Name**, **Message Card**, and custom **3D Petal Micro-Typography Text**.
- **Audio Engine (`audio.js`):** Default vocal track (`Faouzia - UNETHICAL (Lyrics).mp3`) + 3 procedural Web Audio synthesizers (*Velvet Music Box*, *Midnight Rain & Piano*, *Dark Cello Ambience*) + custom file upload (`.mp3`/`.wav`/`.ogg`), all driving a live maroon visualizer and moon bass pulse.
- **Gift Links & Permanent Links (`presets.json`):**
  - Temporary `#g=...` hash links with expiry (`5 Menit`, `1 Jam`, `24 Jam`, `3 Hari`, `7 Hari`), gift-opening curtain, live countdown badge, and expired screen.
  - Permanent links via `presets.json` (e.g., `?to=demo`, `?to=sakura-night`). Simply add a new entry in `presets.json` to activate a permanent link forever.
  - Direct WhatsApp share and VIP permanent-link ordering (`081211713200`).

---

## Controls

| Action | Web | Python (`crimson_rose_3d.py`) |
| --- | --- | --- |
| Rotate 360° (natural) | Drag mouse / 1-finger touch | Left mouse drag |
| Zoom | Scroll wheel / 2-finger pinch | Scroll wheel |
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
# Permanent demo gift: http://localhost:8000/?to=demo
```

Import **`odyssiaaa/Floweee1`** on Vercel (configured via `vercel.json` as Static Site with `"framework": null` and `"outputDirectory": "."`):
[Deploy on Vercel](https://vercel.com/new/git/external?repository-url=https://github.com/odyssiaaa/Floweee1)

### Desktop Python Edition
```powershell
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\python.exe crimson_rose_3d.py
```
