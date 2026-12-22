# Florist Odyssia — Maison de Sang HD 3D Botanical Atelier

Grand Production Release of our **True Retina HD 3D Botanical Studio & Digital Gift Atelier**, featuring high-density volumetric micro-typography 3D rendering, a **true 3D World-Space Sky Dome** with **3D Sky Constellation Name** & silhouette occlusion, **unified Z-buffer crystal glass**, **Hall of Fame ("Terlaris") showcase presets**, **Handwritten Digital Signature Pad**, **Digital Botanical Authenticity Certificate**, **Beat-Reactive pulse & Shake meteor shower**, **10s/15s/30s video recorder with baked dedication card & signature**, **Native Share API**, **Open Graph WhatsApp preview (`Logo floristodyssia.png`) & stamp (`stemp floristodyssia.png`)**, and a **secret Admin Preset Generator (`?admin=odyssia`)**.

Live Static Site: [floristodyssia.vercel.app](https://floristodyssia.vercel.app/) (`index.html` at root, zero build step) • Standalone desktop Python edition: [crimson_rose_3d.py](crimson_rose_3d.py).

---

## Grand Production Features

- **Hall of Fame ("Terlaris") & Social Proof:**
  - 8 one-click showcase editions (5 *Terlaris*: *Edisi Malam Gerhana*, *Kotak Cincin Mawar Hitam*, *Sakura Kenangan*, *Sumpah Vampir*, *Anggrek Senja* + 3 *Baru*: *Lentera Black Dahlia*, *Surat Tulip Aurora*, *Mahkota Senja*) paired with matching music tracks and subtle activity proof (`✦ 1.400+ bunga 3D telah diracik & dikirim`).
- **Handwritten Digital Signature Pad:**
  - Draw a personal signature or heart directly in Tab 3 using **Gold** (`#f3c98b`) or **Crimson** (`#ff4d6d`) ink. Serialized as compact vector paths (`sg`), animated stroke-by-stroke when the recipient breaks the wax seal, and baked into 9:16 Story & video exports.
- **Digital Botanical Authenticity Certificate (`📜 Detail Rangkaian`):**
  - Displays species name, Latin binomial, deterministic serial (`#FO-YYYY-XXX`), philosophical flower meaning, crafted date, and link validity inside the recipient's card.
- **3D Sky Constellation Name & Beat-Reactive Pulse:**
  - Recipient names form a glowing rose-gold 3D constellation on the celestial sphere next to the Blood Moon. Audio bass energy subtly pulses the camera zoom, Blood Moon glow, and petal rim lights.
- **Surprises, Long-Press Wish & Shake Meteor Shower:**
  - Polaroid Memory Frame, CORS-safe Voice Note URL (`audio.js`), Secret PIN/Riddle Lock, and Time-Capsule countdown organized in clean default-closed accordions.
  - Long-Press `1.5s`, Triple-Tap on the flower, or shaking the phone (`DeviceMotion`) unleashes a bloom shockwave, floating wishes, and a 4-meteor shower.
- **10s / 15s / 30s HD Video Recorder & Native Share:**
  - Choose `9:16`, `1:1`, `4:5`, or `16:9` and `10s`, `15s`, or `30s` duration. Optional overlay bakes the Velvet Maroon dedication card (recipient name, wrapped message, animated signature) and `Florist Odyssia` watermark cleanly without overlapping the flower.
  - Mobile Performance Guard locks capture to smooth **30 FPS** (`60 FPS` desktop) at `6 Mbps` (`.mp4` / `.webm`), plus `navigator.share()` Native Share (`📤 Bagikan Hadiah Sekarang`) and offline maroon QR code (`qr.js`).
- **Mobile Floating Glass Bottom Navbar & Zero-Lag Touch Controls (`< 768px`):**
  - One-thumb ergonomic floating dock (`Bunga` | `Tema` | `Pesan` | `Rekam` | `Kirim`) + mini quick-action pill (`Orbit/Spin` & `Musik`), while keeping the top area ultra-clean (`Florist Odyssia` + `Hide UI`).
  - Unified Pointer Events with smooth inertial damping, 2-finger pinch-to-zoom, strict `touch-action` scoping (`none` only on `<canvas>` & signature pad, `pan-y` on sheets, `pan-x` on carousels), and `1.85x` mobile DPR cap for instant response.
- **Expanded 3D Botanical Catalog (`flowers.js`):**
  - **18 unique 3D flowers** (added *Midnight Tulip*, *Golden Sunflower*, *Baby's Breath Cloud*, *Lavender Sprigs*, *Hibiscus Crimson*, and *Black Dahlia*).
  - **6 zero-clipping vessels** (added *Envelope Bouquet* & *Lantern Dome*), **8 gift box add-ons** (added *Mahkota Tiara*, *Jam Saku Antik*, and *Kupu-Kupu Cahaya*), **14 cinematic themes** (added *Aurora Borealis Night*, *Candlelight Cathedral*, *Rainy Window Noir*, and *Celestial Nebula*), **16 color tints**, and **8 curated showcase presets**.
- **Fixed Custom Song Upload (`audio.js`):**
  - Single-connect `MediaElementAudioSourceNode` guard, `audioEl.load()`, `playsInline`, immediate user-gesture `AudioContext.resume()` & `play()`, `input.value = ""` reset for re-upload, and active uploaded filename badge.
- **100% Free Studio & 4-Tier Permanent Packages (`Rp2.000 – Rp50.000`):**
  - All 18 flowers, 6 vessels, 8 add-ons, 14 themes, 16 color palettes, and 7-day `#g=...` links remain **100% free**.
  - Optional packages via WhatsApp **`081211713200`**:
    1. **Rp2.000 — Custom Bunga (`Hemat`)**
    2. **Rp5.000 — Link Permanen Basic**
    3. **Rp15.000 — Permanen Melodi & Kenangan (`Populer`)**
    4. **Rp25.000 – Rp50.000 — Full Custom Eksklusif (`VIP Custom`)**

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
