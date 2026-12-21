"""
Gothic Crimson Peony x Weeping Red Spider Lily (Higanbana) 3D
Adaptive 60/90/120+ FPS • Pre-Cached Micro-Typography • Audio Player & Visualizer

Highlights:
- Heavy drooping / recurved 6-layer ruffled Peony (36 petals) + 24 weeping Spider Lily
  stamens curving outward and drooping downward with sharp crimson tips (no yellow blobs)
- Deep dark-blood palette (#220005 inner folds, #850014 petal body, razor-thin #FF1E3C rim)
- Fixed horizontal mouse drag direction (user_yaw -= dx * 0.008)
- Built-in audio player (pygame.mixer.music) auto-detecting bgm.mp3/.wav/.ogg, [M] mute,
  [O] file picker dialog (tkinter), clickable HUD buttons, & 28-bar crimson visualizer
  pulsing the Blood Moon halo
- Gothic horror atmosphere: Blood Moon, 2 drifting mist layers (moon & floor), 45 DoF
  falling petals / crimson embers, distant blood lightning, & expanding 3D blood ripples
- Adaptive refresh rate (auto-detects 60/90/120+ Hz), precision dt, pre-cached glyphs &
  trig LUTs, and single C-level screen.blits() batching
"""

from __future__ import annotations

import datetime
import math
import os
import random
import sys
import time
import wave
from dataclasses import dataclass, field
from typing import Optional

import numpy as np
import pygame

# ---------------------------------------------------------------------------
# Configuration & Constants
# ---------------------------------------------------------------------------
WIDTH = 1280
HEIGHT = 800
BG_COLOR = (7, 5, 13)  # #07050D

CELL_W = 7
CELL_H = 9
COLS = WIDTH // CELL_W   # 182
ROWS = HEIGHT // CELL_H  # 88
GRID_OX = (WIDTH - COLS * CELL_W) // 2
GRID_OY = (HEIGHT - ROWS * CELL_H) // 2
NUM_CELLS = COLS * ROWS

FOV = 860.0
DEFAULT_CAM_DIST = 6.9
MIN_CAM_DIST = 4.0
MAX_CAM_DIST = 12.0
DEFAULT_PITCH = 0.30     # ~17.2 deg looking down into the heavy drooping bloom
MIN_PITCH = -1.25
MAX_PITCH = 1.25
AUTO_YAW_SPEED = 0.48    # rad/s continuous 360° horizontal rotation

CAM_TARGET_Y = -0.20
POOL_Y = -2.35
STEM_TOP_Y = 0.58

GOLDEN_ANGLE = math.pi * (3.0 - math.sqrt(5.0))

# Precomputed trigonometric lookup tables (4096 entries)
LUT_SIZE = 4096
LUT_MASK = LUT_SIZE - 1
LUT_SCALE = LUT_SIZE / math.tau
_lut_angles = np.linspace(0.0, math.tau, LUT_SIZE, endpoint=False, dtype=np.float32)
SIN_LUT = np.sin(_lut_angles).tolist()
COS_LUT = np.cos(_lut_angles).tolist()


def fast_sin(rad: float) -> float:
    return SIN_LUT[int(rad * LUT_SCALE) & LUT_MASK]


def fast_cos(rad: float) -> float:
    return COS_LUT[int(rad * LUT_SCALE) & LUT_MASK]


# Micro-typography ramp & lowercase words
ASCII_RAMP = ".,:;+*#%@"
RAMP_LEN = len(ASCII_RAMP)
PETAL_WORDS = ("blood", "crimson", "lily", "petal")
WORD_MAX_LEN = max(len(w) for w in PETAL_WORDS)

_L = np.array([0.62, 0.58, -0.52], dtype=np.float32)
LIGHT_DIR = _L / np.linalg.norm(_L)

# Material IDs
MAT_PETAL = 0
MAT_FILAMENT = 1
MAT_TIP = 2
MAT_STEM = 3
MAT_THORN = 4
MAT_LEAF = 5
MAT_BLOOD = 6

# Character lookup table
WORD_BASE = RAMP_LEN
CHAR_LUT: list[str] = list(ASCII_RAMP)
WORD_LENS = np.array([len(w) for w in PETAL_WORDS], dtype=np.int32)
WORD_OFFSETS = np.array([WORD_BASE + i * WORD_MAX_LEN for i in range(len(PETAL_WORDS))], dtype=np.int32)
for _w in PETAL_WORDS:
    for _j in range(WORD_MAX_LEN):
        CHAR_LUT.append(_w[_j % len(_w)])

SPECIAL_BASE = len(CHAR_LUT)
SPECIAL_CHARS = ("o", "O", "v", "V", "|", "/", "\\", "-", "~", "=", "*", ".", "'", "!", ":")
CHAR_LUT.extend(SPECIAL_CHARS)
CHAR_SMALL_O = SPECIAL_BASE + 0
CHAR_BIG_O = SPECIAL_BASE + 1
CHAR_DROP_v = SPECIAL_BASE + 2
CHAR_DROP_V = SPECIAL_BASE + 3
CHAR_PIPE = SPECIAL_BASE + 4
CHAR_SLASH = SPECIAL_BASE + 5
CHAR_BACK = SPECIAL_BASE + 6
CHAR_DASH = SPECIAL_BASE + 7
CHAR_TILDE = SPECIAL_BASE + 8
CHAR_EQ = SPECIAL_BASE + 9
CHAR_STAR = SPECIAL_BASE + 10
CHAR_DOT = SPECIAL_BASE + 11
CHAR_TIP = SPECIAL_BASE + 12
CHAR_DROP_EX = SPECIAL_BASE + 13
CHAR_COLON = SPECIAL_BASE + 14


# ---------------------------------------------------------------------------
# Math & Fast Vectorized Helpers
# ---------------------------------------------------------------------------
def smoothstep(edge0: float, edge1: float, x: float) -> float:
    if edge1 == edge0:
        return 1.0 if x >= edge1 else 0.0
    t = max(0.0, min(1.0, (x - edge0) / (edge1 - edge0)))
    return t * t * (3.0 - 2.0 * t)


def smoothstep_np(edge0: np.ndarray | float, edge1: np.ndarray | float, x: np.ndarray | float) -> np.ndarray:
    t = np.clip((x - edge0) / np.maximum(edge1 - edge0, 1e-6), 0.0, 1.0)
    return t * t * (3.0 - 2.0 * t)


def rot_x(a: float) -> np.ndarray:
    c, s = fast_cos(a), fast_sin(a)
    return np.array([[1.0, 0.0, 0.0], [0.0, c, -s], [0.0, s, c]], dtype=np.float32)


def rot_y(a: float) -> np.ndarray:
    c, s = fast_cos(a), fast_sin(a)
    return np.array([[c, 0.0, s], [0.0, 1.0, 0.0], [-s, 0.0, c]], dtype=np.float32)


def rot_z(a: float) -> np.ndarray:
    c, s = fast_cos(a), fast_sin(a)
    return np.array([[c, -s, 0.0], [s, c, 0.0], [0.0, 0.0, 1.0]], dtype=np.float32)


def rotation_matrix(pitch: float, yaw: float, roll: float) -> np.ndarray:
    return rot_z(roll) @ rot_x(-pitch) @ rot_y(yaw)


def fast_grid_normals(pts: np.ndarray, axis_u: int, axis_v: int) -> np.ndarray:
    du = np.empty_like(pts)
    dv = np.empty_like(pts)
    if axis_u == 0:
        du[0] = pts[1] - pts[0]
        du[-1] = pts[-1] - pts[-2]
        du[1:-1] = pts[2:] - pts[:-2]
    else:
        du[:, 0] = pts[:, 1] - pts[:, 0]
        du[:, -1] = pts[:, -1] - pts[:, -2]
        du[:, 1:-1] = pts[:, 2:] - pts[:, :-2]

    if axis_v == 1:
        dv[:, 0] = pts[:, 1] - pts[:, 0]
        dv[:, -1] = pts[:, -1] - pts[:, -2]
        dv[:, 1:-1] = pts[:, 2:] - pts[:, :-2]
    else:
        dv[:, :, 0] = pts[:, :, 1] - pts[:, :, 0]
        dv[:, :, -1] = pts[:, :, -1] - pts[:, :, -2]
        dv[:, :, 1:-1] = pts[:, :, 2:] - pts[:, :, :-2]

    nrm = np.cross(du, dv)
    nlen = np.sqrt(np.sum(nrm * nrm, axis=-1, keepdims=True))
    return nrm / np.maximum(nlen, 1e-6)


def _build_gradient(stops: list[tuple[float, tuple[int, int, int]]], levels: int) -> list[tuple[int, int, int]]:
    t = np.linspace(0.0, 1.0, levels, dtype=np.float32)
    pos = np.array([s[0] for s in stops], dtype=np.float32)
    cols = np.array([s[1] for s in stops], dtype=np.float32)
    r = np.interp(t, pos, cols[:, 0]).astype(int)
    g = np.interp(t, pos, cols[:, 1]).astype(int)
    b = np.interp(t, pos, cols[:, 2]).astype(int)
    return [(int(rv), int(gv), int(bv)) for rv, gv, bv in zip(r, g, b)]


def detect_target_fps() -> int:
    """Auto-detect monitor refresh rate via pygame.display.get_desktop_refresh_rates()."""
    try:
        rates = pygame.display.get_desktop_refresh_rates()
        valid = [int(r) for r in rates if r and r > 0]
        if valid:
            best = max(valid)
            return best if best >= 60 else 60
    except Exception:
        pass
    return 60


# ---------------------------------------------------------------------------
# Pre-Cached Micro-Glyph Atlas (All Surfaces Warmed Up Outside Main Loop)
# ---------------------------------------------------------------------------
class MicroGlyphCache:
    """Pre-renders all colored micro-glyph Surfaces at startup (zero runtime font.render)."""

    def __init__(self, font_size: int = 8) -> None:
        self.font = pygame.font.SysFont("consolas,cascadiamono,couriernew,monospace", font_size)
        self.palettes: list[list[tuple[int, int, int]]] = [
            # MAT_PETAL (24 levels): #220005 -> #850014 -> #C80824 -> #FF1E3C (razor-thin rim)
            _build_gradient(
                [
                    (0.00, (34, 0, 5)),     # #220005
                    (0.45, (133, 0, 20)),   # #850014
                    (0.78, (200, 8, 36)),   # #C80824
                    (1.00, (255, 30, 60)),  # #FF1E3C
                ],
                24,
            ),
            # MAT_FILAMENT (10 levels): #4A000A -> #B8041C -> #FF1E3C
            _build_gradient([(0.0, (74, 0, 10)), (0.55, (184, 4, 28)), (1.0, (255, 30, 60))], 10),
            # MAT_TIP (10 levels): #990018 -> #FF1E3C -> #FF6E80 (sharp crimson blood tips)
            _build_gradient([(0.0, (153, 0, 24)), (0.58, (255, 30, 60)), (1.0, (255, 110, 128))], 10),
            # MAT_STEM (10 levels)
            _build_gradient([(0.0, (10, 24, 16)), (0.60, (32, 82, 46)), (1.0, (88, 148, 98))], 10),
            # MAT_THORN (8 levels)
            _build_gradient([(0.0, (44, 10, 14)), (1.0, (165, 32, 44))], 8),
            # MAT_LEAF (10 levels)
            _build_gradient([(0.0, (12, 28, 18)), (0.58, (36, 94, 52)), (1.0, (98, 162, 108))], 10),
            # MAT_BLOOD (12 levels)
            _build_gradient([(0.0, (58, 0, 8)), (0.55, (198, 10, 26)), (0.86, (255, 30, 60)), (1.0, (255, 142, 158))], 12),
        ]
        self.max_shade = np.array([len(p) - 1 for p in self.palettes], dtype=np.float32)

        # Flat lookup table indexed by (mat_id, char_code, shade_idx) -> list of Surfaces
        self._tables: list[list[list[pygame.Surface]]] = []
        self._cell_pos: list[tuple[int, int]] = [
            (GRID_OX + (idx % COLS) * CELL_W, GRID_OY + (idx // COLS) * CELL_H)
            for idx in range(NUM_CELLS)
        ]

        # Crisp tiny 18x18 crimson spark sprite for sharp stamen tips & blood glint (no yellow blob)
        self.spark_sprite = self._build_crimson_spark(18, (255, 30, 60), 175)
        self.drop_glint_sprite = self._build_crimson_spark(20, (255, 52, 82), 195)

        self.warmup()

    def _build_crimson_spark(self, size: int, color: tuple[int, int, int], peak_a: int) -> pygame.Surface:
        surf = pygame.Surface((size, size), pygame.SRCALPHA)
        half = (size - 1) * 0.5
        yy, xx = np.mgrid[0:size, 0:size].astype(np.float32)
        d = np.hypot(xx - half, yy - half) / max(half, 1.0)
        alpha = np.clip(1.0 - d, 0.0, 1.0) ** 2.6 * peak_a
        rgb = np.empty((size, size, 3), dtype=np.uint8)
        rgb[:, :, 0] = color[0]
        rgb[:, :, 1] = color[1]
        rgb[:, :, 2] = color[2]
        pygame.surfarray.blit_array(surf, rgb)
        sa = pygame.surfarray.pixels_alpha(surf)
        sa[:] = alpha.astype(np.uint8)
        del sa
        return surf.convert_alpha()

    def warmup(self) -> None:
        """Pre-render only the characters actually used by each material (fast startup, 0 runtime miss)."""
        petal_chars = set(range(RAMP_LEN)) | set(range(WORD_BASE, SPECIAL_BASE))
        fil_chars = {CHAR_SLASH, CHAR_BACK, CHAR_PIPE, CHAR_DASH, CHAR_COLON}
        tip_chars = {CHAR_TIP, CHAR_STAR, CHAR_DOT}
        fol_chars = set(range(RAMP_LEN))
        bld_chars = {CHAR_SMALL_O, CHAR_BIG_O, CHAR_DROP_v, CHAR_DROP_V, CHAR_PIPE,
                     CHAR_TILDE, CHAR_EQ, CHAR_STAR, CHAR_DOT, CHAR_DROP_EX}
        mat_char_sets = [petal_chars, fil_chars, tip_chars, fol_chars, fol_chars, fol_chars, bld_chars]

        for mat_id, palette in enumerate(self.palettes):
            allowed = mat_char_sets[mat_id]
            mat_rows: list[list[pygame.Surface]] = []
            for ch_idx, ch in enumerate(CHAR_LUT):
                if ch_idx in allowed:
                    row = [self.font.render(ch, True, col).convert_alpha() for col in palette]
                else:
                    row = []
                mat_rows.append(row)
            self._tables.append(mat_rows)

        # Fallback blank micro-surface if ever queried out of set
        self._blank = pygame.Surface((CELL_W, CELL_H), pygame.SRCALPHA).convert_alpha()

    def get(self, mat_id: int, char_code: int, shade_idx: int) -> pygame.Surface:
        row = self._tables[mat_id][char_code]
        return row[shade_idx] if row else self._blank


# ---------------------------------------------------------------------------
# Audio Manager (pygame.mixer.music) + File Dialog + Lightweight Visualizer
# ---------------------------------------------------------------------------
AUDIO_EXTS = (".mp3", ".wav", ".ogg")


class AudioManager:
    """Auto-detects and plays project audio with Mute [M], File Picker [O], & Visualizer."""

    def __init__(self, project_dir: str, num_bars: int = 28) -> None:
        self.project_dir = project_dir
        self.num_bars = num_bars
        self.mixer_ok = False
        self.track_path: Optional[str] = None
        self.track_name: str = "No Audio"
        self.muted = False
        self.playing = False
        self.status_note = ""
        self.status_timer = 0.0

        # Precomputed WAV envelope (if a .wav track is loaded)
        self._wav_env: Optional[np.ndarray] = None
        self._wav_fps = 30.0
        self.bars = np.zeros(num_bars, dtype=np.float32)
        self.beat_pulse = 0.0

        try:
            if not pygame.mixer.get_init():
                pygame.mixer.init()
            self.mixer_ok = True
            pygame.mixer.music.set_volume(0.65)
        except Exception:
            self.mixer_ok = False
            self.status_note = "Audio device unavailable"

        if self.mixer_ok:
            found = self._find_default_track()
            if found:
                self.load_and_play(found)

    def _find_default_track(self) -> Optional[str]:
        bgm = os.path.join(self.project_dir, "bgm.mp3")
        if os.path.isfile(bgm):
            return bgm
        try:
            for entry in sorted(os.listdir(self.project_dir)):
                if entry.lower().endswith(AUDIO_EXTS):
                    full = os.path.join(self.project_dir, entry)
                    if os.path.isfile(full):
                        return full
        except OSError:
            pass
        return None

    def _extract_wav_envelope(self, path: str) -> None:
        self._wav_env = None
        if not path.lower().endswith(".wav"):
            return
        try:
            with wave.open(path, "rb") as wf:
                sr = wf.getframerate()
                n_ch = wf.getnchannels()
                sw = wf.getsampwidth()
                n_frames = wf.getnframes()
                if sw != 2 or sr <= 0 or n_frames <= 0:
                    return
                raw = wf.readframes(min(n_frames, sr * 240))
            data = np.frombuffer(raw, dtype=np.int16).astype(np.float32) / 32768.0
            if n_ch > 1:
                data = data.reshape(-1, n_ch).mean(axis=1)
            hop = max(1, int(sr / self._wav_fps))
            trimmed = data[: (len(data) // hop) * hop]
            if len(trimmed) == 0:
                return
            rms = np.sqrt(np.mean(trimmed.reshape(-1, hop) ** 2, axis=1))
            peak = float(np.max(rms)) if np.max(rms) > 1e-5 else 1.0
            self._wav_env = np.clip(rms / peak, 0.0, 1.0).astype(np.float32)
        except Exception:
            self._wav_env = None

    def load_and_play(self, path: str) -> bool:
        if not self.mixer_ok or not path or not os.path.isfile(path):
            return False
        try:
            pygame.mixer.music.load(path)
            pygame.mixer.music.set_volume(0.0 if self.muted else 0.65)
            pygame.mixer.music.play(-1)
            self.track_path = path
            self.track_name = os.path.basename(path)
            self.playing = True
            self._extract_wav_envelope(path)
            self.status_note = f"Playing: {self.track_name}"
            self.status_timer = 2.6
            return True
        except Exception as exc:
            self.status_note = f"Audio error: {str(exc)[:32]}"
            self.status_timer = 2.8
            self.playing = False
            return False

    def toggle_mute(self) -> None:
        self.muted = not self.muted
        if self.mixer_ok:
            pygame.mixer.music.set_volume(0.0 if self.muted else 0.65)
        self.status_note = "Audio Muted" if self.muted else "Audio Unmuted"
        self.status_timer = 1.6

    def open_file_dialog(self) -> Optional[str]:
        """Open native Windows file picker for .mp3 / .wav / .ogg using tkinter."""
        try:
            import tkinter as tk
            from tkinter import filedialog

            root = tk.Tk()
            root.withdraw()
            root.attributes("-topmost", True)
            chosen = filedialog.askopenfilename(
                title="Select Background Music (.mp3, .wav, .ogg)",
                initialdir=self.project_dir,
                filetypes=[("Audio Files", "*.mp3 *.wav *.ogg"), ("All Files", "*.*")],
            )
            root.destroy()
            if chosen:
                self.load_and_play(chosen)
                return chosen
        except Exception as exc:
            self.status_note = f"Dialog error: {str(exc)[:28]}"
            self.status_timer = 2.5
        return None

    def update(self, dt: float, sim_time: float, app_paused: bool) -> None:
        if self.status_timer > 0.0:
            self.status_timer = max(0.0, self.status_timer - dt)

        active = self.mixer_ok and self.playing and (not self.muted) and (not app_paused)
        if not active:
            self.bars *= max(0.0, 1.0 - dt * 6.5)
            self.beat_pulse *= max(0.0, 1.0 - dt * 5.0)
            return

        # Compute live amplitude / beat signal
        pos_ms = pygame.mixer.music.get_pos()
        t_aud = (pos_ms * 0.001) if pos_ms >= 0 else sim_time
        if self._wav_env is not None and len(self._wav_env) > 0:
            idx = int(t_aud * self._wav_fps) % len(self._wav_env)
            energy = float(self._wav_env[idx])
        else:
            # Smooth rhythmic harmonic envelope synced to playback position for mp3/ogg
            b1 = 0.5 + 0.5 * fast_sin(t_aud * 5.2)
            b2 = 0.5 + 0.5 * fast_sin(t_aud * 2.6 + 0.8)
            b3 = 0.5 + 0.5 * fast_sin(t_aud * 10.4 + 1.9)
            energy = 0.25 + 0.75 * (0.50 * (b1 ** 2.2) + 0.32 * b2 + 0.18 * b3)

        self.beat_pulse += (energy - self.beat_pulse) * min(1.0, dt * 10.0)
        for i in range(self.num_bars):
            frac = i / max(self.num_bars - 1, 1)
            wave_mod = 0.45 + 0.55 * abs(fast_sin(t_aud * (3.6 + frac * 6.2) + i * 0.65))
            bell = math.sin(frac * math.pi)
            target = energy * (0.28 + 0.72 * bell) * wave_mod
            self.bars[i] += (target - self.bars[i]) * min(1.0, dt * 14.0)


# ---------------------------------------------------------------------------
# Gothic Atmosphere: Blood Moon, Drifting Mist, DoF Embers/Petals, Lightning
# ---------------------------------------------------------------------------
@dataclass
class AmbientParticle:
    x: float
    y: float
    vx: float
    vy: float
    sway_phase: float
    sway_amp: float
    foreground: bool
    sprite_idx: int


class GothicSky:
    """Blood Moon + audio-reactive halo + 2 drifting mist layers + DoF embers + blood lightning."""

    def __init__(self, width: int, height: int) -> None:
        self.width = width
        self.height = height
        self.moon_x = int(width * 0.80)
        self.moon_y = int(height * 0.21)
        self.moon_r = 56.0

        self.dark_bg = self._build_dark_bg()
        self.blood_moon, self.moon_rect = self._build_blood_moon()
        self.full_sky_bg = self.dark_bg.copy()
        self.full_sky_bg.blit(self.blood_moon, self.moon_rect.topleft)
        self.full_sky_bg = self.full_sky_bg.convert()

        # Audio-reactive crimson halo pulse sprite centered over the Blood Moon
        self.moon_pulse_surf, self.moon_pulse_rect = self._build_moon_pulse_halo()

        # 2 drifting mist/cloud layers (cropped moon mist & sleeker floor mist)
        self.mist_moon_surf = self._build_mist_strip(420, 180, alpha_max=96, tint=(44, 10, 22), seed=1.1, fade_x=True)
        self.mist_floor_surf = self._build_mist_strip(width, 130, alpha_max=98, tint=(42, 8, 18), seed=2.7, fade_x=False)
        self.mist_moon_x = 0.0
        self.mist_floor_x = 0.0

        # Distant blood lightning state
        self.lightning_timer = random.uniform(5.5, 9.5)
        self.lightning_flash = 0.0
        self.lightning_sub_flash = 0.0
        self.lightning_overlay = pygame.Surface((width, height), pygame.SRCALPHA)
        self.lightning_overlay.fill((165, 16, 34, 255))

        # Twinkling eerie stars
        rng = random.Random(2026)
        self.stars: list[tuple[int, int, float, float, tuple[int, int, int], str]] = []
        while len(self.stars) < 130:
            sx = rng.randint(10, width - 10)
            sy = rng.randint(10, int(height * 0.85))
            if math.hypot(sx - self.moon_x, sy - self.moon_y) < self.moon_r + 22.0:
                continue
            phase = rng.uniform(0.0, math.tau)
            speed = rng.uniform(0.9, 2.8)
            tr = rng.random()
            if tr < 0.30:
                tint = (230, 120, 134)  # eerie crimson starlight
            elif tr < 0.62:
                tint = (196, 198, 228)
            else:
                tint = (224, 212, 228)
            ch = "*" if rng.random() > 0.88 else ("+" if rng.random() > 0.62 else ".")
            self.stars.append((sx, sy, phase, speed, tint, ch))
        self.star_font = pygame.font.SysFont("consolas,cascadiamono,couriernew,monospace", 10, bold=True)
        self._star_cache: dict[tuple[str, int, int], pygame.Surface] = {}

        # Pre-cached ambient falling wilted petals / crimson embers (DoF bg + fg)
        self.particle_sprites = self._build_particle_sprites()
        self.particles: list[AmbientParticle] = []
        for i in range(46):
            fg = i >= 28
            self.particles.append(AmbientParticle(
                x=rng.uniform(0.0, width),
                y=rng.uniform(0.0, height),
                vx=rng.uniform(-22.0, -6.0) if fg else rng.uniform(-12.0, -3.0),
                vy=rng.uniform(28.0, 56.0) if fg else rng.uniform(14.0, 28.0),
                sway_phase=rng.uniform(0.0, math.tau),
                sway_amp=rng.uniform(14.0, 32.0) if fg else rng.uniform(6.0, 16.0),
                foreground=fg,
                sprite_idx=(i % 2) + (2 if fg else 0),
            ))

    def _build_dark_bg(self) -> pygame.Surface:
        yy, xx = np.mgrid[0:self.height, 0:self.width].astype(np.float32)
        nx = (xx / self.width - 0.5) * 2.0
        ny = (yy / self.height - 0.5) * 2.0
        r = np.hypot(nx * 0.88, ny * 0.92)
        vig = 1.0 - np.clip((r - 0.55) / 0.95, 0.0, 1.0) ** 1.65 * 0.52
        # Faint gothic crimson gloom near bottom horizon
        gloom = np.clip((yy / self.height - 0.62) / 0.38, 0.0, 1.0) ** 2.0
        rgb = np.empty((self.width, self.height, 3), dtype=np.uint8)
        vt = np.transpose(vig, (1, 0))
        gt = np.transpose(gloom, (1, 0))
        rgb[:, :, 0] = np.clip(BG_COLOR[0] * vt + gt * 22.0, 0, 255).astype(np.uint8)
        rgb[:, :, 1] = np.clip(BG_COLOR[1] * vt + gt * 2.0, 0, 255).astype(np.uint8)
        rgb[:, :, 2] = np.clip(BG_COLOR[2] * vt + gt * 7.0, 0, 255).astype(np.uint8)
        return pygame.surfarray.make_surface(rgb).convert()

    def _build_blood_moon(self) -> tuple[pygame.Surface, pygame.Rect]:
        halo_max_r = int(self.moon_r * 4.8)
        x0 = max(0, self.moon_x - halo_max_r)
        y0 = max(0, self.moon_y - halo_max_r)
        x1 = min(self.width, self.moon_x + halo_max_r)
        y1 = min(self.height, self.moon_y + halo_max_r)
        bw, bh = x1 - x0, y1 - y0
        rect = pygame.Rect(x0, y0, bw, bh)

        yy, xx = np.mgrid[y0:y1, x0:x1].astype(np.float32)
        dx = xx - float(self.moon_x)
        dy = yy - float(self.moon_y)
        dist = np.hypot(dx, dy)
        nd = dist / self.moon_r

        # Faint haunting crimson-red halo layers
        halo_specs = [
            (4.75, (58, 6, 16), 34),
            (3.60, (108, 12, 26), 46),
            (2.55, (158, 22, 38), 64),
            (1.78, (198, 38, 52), 92),
            (1.28, (226, 62, 70), 128),
        ]
        acc_r = np.zeros_like(dist)
        acc_g = np.zeros_like(dist)
        acc_b = np.zeros_like(dist)
        acc_a = np.zeros_like(dist)
        for mult, col, alpha_peak in halo_specs:
            falloff = np.clip(1.0 - nd / mult, 0.0, 1.0) ** 2.3
            w = falloff * (alpha_peak / 255.0)
            acc_r += col[0] * w
            acc_g += col[1] * w
            acc_b += col[2] * w
            acc_a = 1.0 - (1.0 - acc_a) * (1.0 - w)

        # Blood Moon disc: pale blood-crimson with dark eclipsed maria & craters
        in_moon = dist <= self.moon_r
        nx = dx / self.moon_r
        ny = dy / self.moon_r
        nz = np.sqrt(np.clip(1.0 - nx * nx - ny * ny, 0.0, 1.0))
        maria = (
            0.58 * np.sin(nx * 2.8 + 0.3) * np.cos(ny * 2.4 - 0.6)
            + 0.32 * np.sin((nx * 1.5 - ny * 1.7) * 3.0 + 1.1)
            + 0.20 * np.cos(nx * 8.1 + np.sin(ny * 5.0)) * np.sin(ny * 6.5)
        )
        crater = (
            0.16 * np.exp(-((nx + 0.26) ** 2 + (ny - 0.16) ** 2) / 0.036)
            + 0.14 * np.exp(-((nx - 0.22) ** 2 + (ny + 0.24) ** 2) / 0.052)
            + 0.10 * np.exp(-((nx + 0.06) ** 2 + (ny + 0.30) ** 2) / 0.024)
        )
        limb = 0.66 + 0.34 * (nz ** 0.58)
        shade = np.clip((0.88 + 0.12 * maria - crater) * limb, 0.42, 1.0)
        edge_aa = np.clip(self.moon_r + 0.9 - dist, 0.0, 1.8) / 1.8

        # Pale blood-red moon surface
        m_r = 214.0 * shade + 12.0
        m_g = 56.0 * (shade ** 1.25) + 4.0
        m_b = 64.0 * (shade ** 1.15) + 6.0

        safe_a = np.maximum(acc_a, 1e-5)
        out_r = np.where(in_moon, m_r, np.clip(acc_r / safe_a, 0.0, 255.0))
        out_g = np.where(in_moon, m_g, np.clip(acc_g / safe_a, 0.0, 255.0))
        out_b = np.where(in_moon, m_b, np.clip(acc_b / safe_a, 0.0, 255.0))
        out_a = np.maximum(acc_a * 255.0, edge_aa * 255.0)

        surf = pygame.Surface((bw, bh), pygame.SRCALPHA)
        rgb_arr = np.transpose(np.stack([out_r, out_g, out_b], axis=-1).clip(0, 255).astype(np.uint8), (1, 0, 2))
        alpha_arr = np.transpose(out_a.clip(0, 255).astype(np.uint8), (1, 0))
        pygame.surfarray.blit_array(surf, rgb_arr)
        sa = pygame.surfarray.pixels_alpha(surf)
        sa[:] = alpha_arr
        del sa
        return surf.convert_alpha(), rect

    def _build_moon_pulse_halo(self) -> tuple[pygame.Surface, pygame.Rect]:
        rad = int(self.moon_r * 3.1)
        size = rad * 2
        yy, xx = np.mgrid[0:size, 0:size].astype(np.float32)
        d = np.hypot(xx - rad, yy - rad) / rad
        fall = np.clip(1.0 - d, 0.0, 1.0) ** 2.1
        surf = pygame.Surface((size, size), pygame.SRCALPHA)
        rgb = np.empty((size, size, 3), dtype=np.uint8)
        rgb[:, :, 0] = 225
        rgb[:, :, 1] = 22
        rgb[:, :, 2] = 44
        pygame.surfarray.blit_array(surf, rgb)
        sa = pygame.surfarray.pixels_alpha(surf)
        sa[:] = (fall * 105.0).astype(np.uint8)
        del sa
        return surf.convert_alpha(), pygame.Rect(self.moon_x - rad, self.moon_y - rad, size, size)

    def _build_mist_strip(self, w: int, h: int, alpha_max: int, tint: tuple[int, int, int], seed: float, fade_x: bool = False) -> pygame.Surface:
        """Procedural sinusoidal drifting mist layer (optionally feathered on X)."""
        yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
        u = xx / w * math.tau
        v = yy / h
        fog = (
            0.42 * (0.5 + 0.5 * np.sin(u * 2.0 + seed + np.sin(v * 5.0) * 1.4))
            + 0.33 * (0.5 + 0.5 * np.sin(u * 3.0 - seed * 1.6 + v * 6.0))
            + 0.25 * (0.5 + 0.5 * np.cos(u * 5.0 + seed * 0.7 - np.cos(v * 4.0) * 1.8))
        )
        env = np.sin(v * math.pi) ** 1.35
        if fade_x:
            env = env * (np.sin((xx / w) * math.pi) ** 1.15)
        alpha = np.clip((fog - 0.28) / 0.72, 0.0, 1.0) ** 1.3 * env * alpha_max

        surf = pygame.Surface((w, h), pygame.SRCALPHA)
        rgb = np.empty((w, h, 3), dtype=np.uint8)
        rgb[:, :, 0] = tint[0]
        rgb[:, :, 1] = tint[1]
        rgb[:, :, 2] = tint[2]
        pygame.surfarray.blit_array(surf, rgb)
        sa = pygame.surfarray.pixels_alpha(surf)
        sa[:] = np.transpose(alpha.astype(np.uint8), (1, 0))
        del sa
        return surf.convert_alpha()

    def _build_particle_sprites(self) -> list[pygame.Surface]:
        sprites: list[pygame.Surface] = []
        specs = [
            (4, (132, 16, 32), 130, False),  # bg ember
            (6, (112, 8, 22), 115, True),    # bg wilted petal
            (6, (255, 36, 62), 215, False),  # fg ember
            (10, (192, 14, 34), 205, True),  # fg wilted petal
        ]
        for sz, col, a_peak, is_petal in specs:
            surf = pygame.Surface((sz, sz), pygame.SRCALPHA)
            half = (sz - 1) * 0.5
            yy, xx = np.mgrid[0:sz, 0:sz].astype(np.float32)
            dx = (xx - half) / max(half, 1.0)
            dy = (yy - half) / max(half, 1.0)
            if is_petal:
                # Diagonal oval wilted petal
                rx = dx * 0.78 - dy * 0.62
                ry = dx * 0.62 + dy * 0.78
                d = np.hypot(rx * 0.85, ry * 1.65)
            else:
                d = np.hypot(dx, dy)
            alpha = np.clip(1.0 - d, 0.0, 1.0) ** 1.9 * a_peak
            rgb = np.empty((sz, sz, 3), dtype=np.uint8)
            rgb[:, :, 0], rgb[:, :, 1], rgb[:, :, 2] = col
            pygame.surfarray.blit_array(surf, rgb)
            sa = pygame.surfarray.pixels_alpha(surf)
            sa[:] = np.transpose(alpha.astype(np.uint8), (1, 0))
            del sa
            sprites.append(surf.convert_alpha())
        return sprites

    def trigger_lightning(self) -> None:
        self.lightning_flash = 0.85
        self.lightning_sub_flash = 0.24

    def update(self, dt: float) -> None:
        self.mist_moon_x = (self.mist_moon_x + dt * 20.0) % 240.0
        self.mist_floor_x = (self.mist_floor_x - dt * 16.0) % self.width

        # Distant blood lightning timer (periodic eerie double-flicker)
        self.lightning_timer -= dt
        if self.lightning_timer <= 0.0:
            self.trigger_lightning()
            self.lightning_timer = random.uniform(6.5, 11.5)
        if self.lightning_flash > 0.0:
            self.lightning_flash = max(0.0, self.lightning_flash - dt * 2.4)
        if self.lightning_sub_flash > 0.0:
            self.lightning_sub_flash = max(0.0, self.lightning_sub_flash - dt)
            if self.lightning_sub_flash <= 0.0:
                self.lightning_flash = max(self.lightning_flash, 0.48)

        # Update falling wilted petals & crimson embers
        for p in self.particles:
            p.sway_phase += dt * (1.8 if p.foreground else 1.2)
            p.x += (p.vx + fast_sin(p.sway_phase) * p.sway_amp) * dt
            p.y += p.vy * dt
            if p.y > self.height + 12:
                p.y = -12.0
                p.x = random.uniform(0.0, self.width + 80.0)
            if p.x < -16:
                p.x = self.width + 12.0
            elif p.x > self.width + 16:
                p.x = -12.0

    def draw_backdrop(self, screen: pygame.Surface, t: float, beat_pulse: float) -> None:
        moon_ease = smoothstep(0.0, 2.2, t)
        if moon_ease >= 0.999:
            screen.blit(self.full_sky_bg, (0, 0))
        else:
            screen.blit(self.dark_bg, (0, 0))
            if moon_ease > 0.004:
                self.blood_moon.set_alpha(int(255 * moon_ease))
                screen.blit(self.blood_moon, self.moon_rect.topleft)

        if moon_ease <= 0.004:
            return

        # Audio-reactive crimson halo pulsing around the Blood Moon
        pulse_a = int(moon_ease * (18 + beat_pulse * 115))
        if pulse_a > 4:
            self.moon_pulse_surf.set_alpha(pulse_a)
            screen.blit(self.moon_pulse_surf, self.moon_pulse_rect.topleft)

        # Eerie distant blood lightning glow behind mist silhouettes
        if self.lightning_flash > 0.01:
            self.lightning_overlay.set_alpha(int(self.lightning_flash * 48))
            screen.blit(self.lightning_overlay, (0, 0))

        # Batched stars
        star_blits: list[tuple[pygame.Surface, tuple[int, int]]] = []
        for sx, sy, phase, speed, tint, ch in self.stars:
            twinkle = 0.25 + 0.75 * (0.5 + 0.5 * fast_sin(t * speed + phase))
            bright = moon_ease * twinkle
            if bright < 0.16:
                continue
            q = int(round(bright * 6))
            key = (ch, tint[0], q)
            gs = self._star_cache.get(key)
            if gs is None:
                sc = q / 6.0
                col = (
                    int(BG_COLOR[0] + (tint[0] - BG_COLOR[0]) * sc),
                    int(BG_COLOR[1] + (tint[1] - BG_COLOR[1]) * sc),
                    int(BG_COLOR[2] + (tint[2] - BG_COLOR[2]) * sc),
                )
                gs = self.star_font.render(ch, True, col).convert_alpha()
                self._star_cache[key] = gs
            star_blits.append((gs, (sx, sy)))
        if star_blits:
            screen.blits(star_blits, doreturn=False)

        # Cropped drifting mist across the Blood Moon face (single fast blit)
        mx = self.moon_x - 330 + int(self.mist_moon_x)
        screen.blit(self.mist_moon_surf, (mx, self.moon_y - 90))

        # Background falling embers/petals (DoF layer behind flower)
        bg_blits = [
            (self.particle_sprites[p.sprite_idx], (int(p.x), int(p.y)))
            for p in self.particles if not p.foreground
        ]
        if bg_blits:
            screen.blits(bg_blits, doreturn=False)

    def draw_foreground(self, screen: pygame.Surface) -> None:
        # Subtle drifting floor mist over the dark horizon/base
        fx = int(self.mist_floor_x)
        screen.blit(self.mist_floor_surf, (fx - self.width, self.height - 135))
        screen.blit(self.mist_floor_surf, (fx, self.height - 135))

        # Foreground drifting wilted petals & crimson embers (DoF layer in front)
        fg_blits = [
            (self.particle_sprites[p.sprite_idx], (int(p.x), int(p.y)))
            for p in self.particles if p.foreground
        ]
        if fg_blits:
            screen.blits(fg_blits, doreturn=False)


# ---------------------------------------------------------------------------
# 3D Geometry: Heavy Drooping / Recurved 6-Layer Peony + 24 Weeping Stamens
# ---------------------------------------------------------------------------
def drooping_petal_surface(
    u: np.ndarray,
    v: np.ndarray,
    layer_frac: np.ndarray,
    phase: np.ndarray,
    bloom: np.ndarray,
) -> tuple[np.ndarray, np.ndarray, np.ndarray, np.ndarray]:
    """
    Ruffled heavy Peony x Red Spider Lily petal that arches out and droops downward (-Y)
    progressively for u > 0.45.
    """
    width_env = np.maximum(np.sin(np.pi * (u ** 0.62)), 0.0) ** 0.56
    scallop = 1.0 + 0.055 * np.sin(v * 10.0 + phase) * (u ** 2.0) * bloom
    width_scale = width_env * (0.90 + 0.10 * np.cos(v * math.pi * 0.5)) * scallop

    sin_u = np.sin(u * math.pi)
    cup_r = (
        -0.18 * (v * v) * sin_u * (0.55 + 0.45 * (1.0 - 0.35 * layer_frac))
        + 0.12 * sin_u
    ) * (0.48 + 0.52 * bloom)

    # High-frequency peony edge ruffle
    ruffle_wave = (
        np.sin(v * 10.0 + phase) * 0.08
        + np.sin(v * 17.0 - phase * 1.3) * 0.03
    ) * (u ** 1.60) * (0.45 + 0.55 * v * v) * bloom

    # Progressive graceful outward sweep & downward droop (-y) for u > 0.45
    droop_t = np.clip((u - 0.45) / 0.55, 0.0, 1.0)
    droop_y = -(droop_t ** 1.80) * (0.18 + 0.54 * layer_frac) * bloom
    return width_scale, cup_r, ruffle_wave, droop_y


class GothicFlowerGeometry:
    """
    36-petal 6-layer drooping ruffled Peony, 24 weeping Red Spider Lily stamens curving
    outward and drooping downward, and rest-pose slender stem, thorns, calyx, & 3 leaves.
    """

    def __init__(self) -> None:
        self._init_foliage_buffers()
        self._init_peony_grids()
        self._init_weeping_stamens()

        self._full_peony_pts_local: Optional[np.ndarray] = None
        self._full_peony_nrm: Optional[np.ndarray] = None
        self._full_drip_local: Optional[np.ndarray] = None
        self._peony_breath_w: Optional[np.ndarray] = None

    def _stem_rest_center(self, s: np.ndarray) -> tuple[np.ndarray, np.ndarray, np.ndarray]:
        x = (np.sin(s * math.pi * 1.08) * 0.22 - 0.08 * s).astype(np.float32)
        z = (np.sin(s * math.pi * 0.85 + 0.5) * 0.10 - 0.03 * s).astype(np.float32)
        y = (POOL_Y + (STEM_TOP_Y - POOL_Y) * s).astype(np.float32)
        return x, y, z

    def _init_foliage_buffers(self) -> None:
        pts_list, nrm_list, mat_list, rim_list, ao_list, wrd_list = [], [], [], [], [], []
        s_node_list, pivot_list, g0_list, g1_list = [], [], [], []

        s_steps, s_circ = 52, 8
        s_1d = np.linspace(0.0, 1.0, s_steps, dtype=np.float32)
        cx, cy, cz = self._stem_rest_center(s_1d)
        center = np.stack([cx, cy, cz], axis=-1)
        self.stem_rest_tip = center[-1].copy()

        tang = np.empty_like(center)
        tang[0] = center[1] - center[0]
        tang[-1] = center[-1] - center[-2]
        tang[1:-1] = center[2:] - center[:-2]
        tang /= np.maximum(np.sqrt(np.sum(tang * tang, axis=-1, keepdims=True)), 1e-6)

        ref = np.array([0.0, 0.0, 1.0], dtype=np.float32)
        side = np.cross(tang, ref)
        side /= np.maximum(np.sqrt(np.sum(side * side, axis=-1, keepdims=True)), 1e-6)
        fwd = np.cross(side, tang)
        fwd /= np.maximum(np.sqrt(np.sum(fwd * fwd, axis=-1, keepdims=True)), 1e-6)

        theta = np.linspace(0.0, math.tau, s_circ, endpoint=False, dtype=np.float32)
        calyx_swell = np.exp(-((s_1d - 0.985) / 0.055) ** 2) * 0.10
        radius = (0.060 - 0.011 * s_1d + calyx_swell).astype(np.float32)[:, None, None]
        radial = side[:, None, :] * np.cos(theta)[None, :, None] + fwd[:, None, :] * np.sin(theta)[None, :, None]
        stem_pts = (center[:, None, :] + radial * radius).reshape(-1, 3)
        n_s = len(stem_pts)
        stem_s = np.repeat(s_1d, s_circ)

        pts_list.append(stem_pts)
        nrm_list.append(radial.reshape(-1, 3))
        mat_list.append(np.full(n_s, MAT_STEM, dtype=np.int32))
        rim_list.append(np.full(n_s, 0.22, dtype=np.float32))
        ao_list.append(np.full(n_s, 1.0, dtype=np.float32))
        wrd_list.append(np.zeros(n_s, dtype=np.int32))
        s_node_list.append(stem_s)
        pivot_list.append(np.repeat(center, s_circ, axis=0))
        g0_list.append(0.75 + stem_s * 2.2)
        g1_list.append(0.75 + stem_s * 2.2 + 0.09)

        def sample_frame(s_val: float) -> tuple[np.ndarray, np.ndarray, np.ndarray, np.ndarray, float]:
            idx_f = s_val * (s_steps - 1)
            i0 = min(int(idx_f), s_steps - 2)
            a = idx_f - i0
            pos = center[i0] * (1.0 - a) + center[i0 + 1] * a
            tv = center[i0 + 1] - center[i0]
            tv /= max(float(np.linalg.norm(tv)), 1e-6)
            sd = np.cross(tv, ref)
            sd /= max(float(np.linalg.norm(sd)), 1e-6)
            fw = np.cross(sd, tv)
            fw /= max(float(np.linalg.norm(fw)), 1e-6)
            return pos, tv, sd, fw, 0.060 - 0.011 * s_val

        # 5 sharp delicate thorns
        tu, tv = np.meshgrid(np.linspace(0.0, 1.0, 5, dtype=np.float32),
                             np.linspace(0.0, math.tau, 5, endpoint=False, dtype=np.float32), indexing="ij")
        for s_node, ang in ((0.20, 0.25), (0.35, 2.25), (0.50, 4.15), (0.65, 1.15), (0.80, 3.25)):
            pos, t_vec, sd, fw, rad = sample_frame(s_node)
            out_dir = sd * math.cos(ang) + fw * math.sin(ang)
            ortho_dir = -sd * math.sin(ang) + fw * math.cos(ang)
            base = pos + out_dir * (rad * 0.85)
            cone_r = 0.036 * ((1.0 - tu) ** 1.35)
            hook = -0.075 * (tu ** 2.0)
            spine = base[None, None, :] + out_dir[None, None, :] * (tu[:, :, None] * 0.20) + t_vec[None, None, :] * hook[:, :, None]
            ring = ortho_dir[None, None, :] * np.cos(tv)[:, :, None] + t_vec[None, None, :] * np.sin(tv)[:, :, None]
            t_pts = (spine + ring * cone_r[:, :, None]).reshape(-1, 3)
            t_nrm = ring * 0.85 + out_dir[None, None, :] * 0.52
            t_nrm = (t_nrm / np.maximum(np.sqrt(np.sum(t_nrm * t_nrm, axis=-1, keepdims=True)), 1e-6)).reshape(-1, 3)
            n_t = len(t_pts)
            g0 = 0.75 + s_node * 2.2
            pts_list.append(t_pts)
            nrm_list.append(t_nrm)
            mat_list.append(np.full(n_t, MAT_THORN, dtype=np.int32))
            rim_list.append(np.linspace(0.20, 0.85, n_t, dtype=np.float32))
            ao_list.append(np.full(n_t, 1.0, dtype=np.float32))
            wrd_list.append(np.zeros(n_t, dtype=np.int32))
            s_node_list.append(np.full(n_t, s_node, dtype=np.float32))
            pivot_list.append(np.broadcast_to(pos, (n_t, 3)).copy())
            g0_list.append(np.full(n_t, g0, dtype=np.float32))
            g1_list.append(np.full(n_t, g0 + 0.28, dtype=np.float32))

        # 3 sharp drooping lanceolate leaves
        lu, lv = np.meshgrid(np.linspace(0.0, 1.0, 18, dtype=np.float32),
                             np.linspace(-1.0, 1.0, 7, dtype=np.float32), indexing="ij")
        lance_env = (np.maximum(np.sin(np.pi * (lu ** 0.58)), 0.0) ** 0.72) * (1.0 - 0.35 * (lu ** 2.4))
        for s_node, ang, l_len, l_wid in ((0.24, -0.35, 1.50, 0.24), (0.43, 2.00, 1.44, 0.23), (0.62, 4.05, 1.30, 0.21)):
            pos, t_vec, sd, fw, rad = sample_frame(s_node)
            out_dir = sd * math.cos(ang) + fw * math.sin(ang)
            side_dir = -sd * math.sin(ang) + fw * math.cos(ang)
            arch_y = 0.24 * np.sin(lu * math.pi * 0.65) - 0.72 * (lu ** 2.0)
            v_fold = np.abs(lv) * 0.06 * np.sin(lu * math.pi)
            l_grid = (
                (pos + out_dir * (rad * 0.8))[None, None, :]
                + out_dir[None, None, :] * (0.08 + lu * l_len)[:, :, None]
                + t_vec[None, None, :] * (arch_y + v_fold)[:, :, None]
                + side_dir[None, None, :] * (lv * l_wid * lance_env)[:, :, None]
            )
            l_nrm = fast_grid_normals(l_grid, axis_u=0, axis_v=1)
            flip = np.sum(l_nrm * t_vec[None, None, :], axis=-1, keepdims=True) < 0.0
            l_nrm = np.where(flip, -l_nrm, l_nrm).reshape(-1, 3)
            l_pts = l_grid.reshape(-1, 3)
            n_l = len(l_pts)
            g0 = 0.75 + s_node * 2.2
            pts_list.append(l_pts)
            nrm_list.append(l_nrm)
            mat_list.append(np.full(n_l, MAT_LEAF, dtype=np.int32))
            rim_list.append(np.clip((np.abs(lv) ** 2.0) * 0.62 + (lu ** 2.2) * 0.35, 0.0, 0.90).astype(np.float32).ravel())
            ao_list.append(np.clip(0.45 + 0.55 * lu, 0.0, 1.0).astype(np.float32).ravel())
            wrd_list.append(np.zeros(n_l, dtype=np.int32))
            s_node_list.append(np.full(n_l, s_node, dtype=np.float32))
            pivot_list.append(np.broadcast_to(pos, (n_l, 3)).copy())
            g0_list.append(np.full(n_l, g0, dtype=np.float32))
            g1_list.append(np.full(n_l, min(3.15, g0 + 0.65), dtype=np.float32))

        # Compact 5-sepal calyx beneath flower base
        spu, spv = np.meshgrid(np.linspace(0.0, 1.0, 8, dtype=np.float32),
                               np.linspace(-1.0, 1.0, 5, dtype=np.float32), indexing="ij")
        for k in range(5):
            ang = k * (math.tau / 5.0) + 0.32
            out_dir = np.array([math.cos(ang), 0.0, math.sin(ang)], dtype=np.float32)
            side_dir = np.array([-math.sin(ang), 0.0, math.cos(ang)], dtype=np.float32)
            up_dir = np.array([0.0, 1.0, 0.0], dtype=np.float32)
            s_wid = 0.15 * ((1.0 - spu) ** 0.72) * np.sin(np.clip(spu, 0.05, 1.0) * math.pi * 0.78)
            tilt = 1.72 + (spu ** 1.8) * 0.40
            sp_grid = (
                self.stem_rest_tip[None, None, :]
                + out_dir[None, None, :] * (0.12 + spu * 0.58 * np.sin(tilt))[:, :, None]
                + up_dir[None, None, :] * (-0.06 + spu * 0.58 * np.cos(tilt))[:, :, None]
                + side_dir[None, None, :] * (spv * s_wid)[:, :, None]
            )
            sp_nrm = fast_grid_normals(sp_grid, axis_u=0, axis_v=1).reshape(-1, 3)
            sp_pts = sp_grid.reshape(-1, 3)
            n_sp = len(sp_pts)
            pts_list.append(sp_pts)
            nrm_list.append(sp_nrm)
            mat_list.append(np.full(n_sp, MAT_LEAF, dtype=np.int32))
            rim_list.append(np.full(n_sp, 0.32, dtype=np.float32))
            ao_list.append(np.full(n_sp, 0.85, dtype=np.float32))
            wrd_list.append(np.zeros(n_sp, dtype=np.int32))
            s_node_list.append(np.ones(n_sp, dtype=np.float32))
            pivot_list.append(np.broadcast_to(self.stem_rest_tip, (n_sp, 3)).copy())
            g0_list.append(np.full(n_sp, 2.05, dtype=np.float32))
            g1_list.append(np.full(n_sp, 3.05, dtype=np.float32))

        self.fol_pts = np.ascontiguousarray(np.concatenate(pts_list, axis=0), dtype=np.float32)
        self.fol_nrm = np.ascontiguousarray(np.concatenate(nrm_list, axis=0), dtype=np.float32)
        self.fol_mat = np.ascontiguousarray(np.concatenate(mat_list, axis=0), dtype=np.int32)
        self.fol_rim = np.ascontiguousarray(np.concatenate(rim_list, axis=0), dtype=np.float32)
        self.fol_ao = np.ascontiguousarray(np.concatenate(ao_list, axis=0), dtype=np.float32)
        self.fol_wrd = np.ascontiguousarray(np.concatenate(wrd_list, axis=0), dtype=np.int32)
        self.fol_ov = np.full(len(self.fol_pts), -1, dtype=np.int32)
        self.fol_s_pow = np.ascontiguousarray(np.concatenate(s_node_list, axis=0) ** 1.6, dtype=np.float32)
        self.fol_pivot = np.ascontiguousarray(np.concatenate(pivot_list, axis=0), dtype=np.float32)
        self.fol_offset = np.ascontiguousarray(self.fol_pts - self.fol_pivot, dtype=np.float32)
        self.fol_g0 = np.ascontiguousarray(np.concatenate(g0_list, axis=0), dtype=np.float32)
        self.fol_g1 = np.ascontiguousarray(np.concatenate(g1_list, axis=0), dtype=np.float32)

    def _init_peony_grids(self) -> None:
        """6 concentric drooping layers, 36 individual petals (U=16, V=11 = 6,336 vertices)."""
        self.U = 16
        self.V = 11
        u_1d = np.linspace(0.0, 1.0, self.U, dtype=np.float32)
        v_1d = np.linspace(-1.0, 1.0, self.V, dtype=np.float32)
        self.u_grid, self.v_grid = np.meshgrid(u_1d, v_1d, indexing="ij")

        # (count, tilt_open, length, width, base_r, base_y, phase_offset)
        layer_specs = (
            (5, 0.38, 0.62, 0.36, 0.08, 0.24, 0.15),
            (6, 0.60, 0.78, 0.46, 0.14, 0.19, 0.58),
            (6, 0.80, 0.96, 0.56, 0.20, 0.13, 1.02),
            (6, 0.98, 1.12, 0.66, 0.26, 0.07, 1.48),
            (6, 1.12, 1.26, 0.74, 0.32, 0.01, 1.94),
            (7, 1.24, 1.38, 0.82, 0.38, -0.05, 2.40),
        )
        angs, l_fracs, tilts, lens, wids, brs, bys, phases, w_ids = [], [], [], [], [], [], [], [], []
        n_layers = len(layer_specs)
        for l_idx, (cnt, tilt, plen, pwid, br, by, ph) in enumerate(layer_specs):
            frac = l_idx / float(n_layers - 1)
            for k in range(cnt):
                ang = (math.tau * k / cnt) + l_idx * GOLDEN_ANGLE * 0.62
                angs.append(ang)
                l_fracs.append(frac)
                tilts.append(tilt + 0.04 * math.sin(k * 2.1 + l_idx))
                lens.append(plen * (0.96 + 0.08 * math.cos(k * 1.7)))
                wids.append(pwid)
                brs.append(br)
                bys.append(by)
                phases.append(ph + k * 0.85)
                w_ids.append((l_idx + k) % len(PETAL_WORDS))

        self.num_petals = len(angs)  # 36
        self.base_ang = np.array(angs, dtype=np.float32)[:, None, None]
        self.layer_frac = np.array(l_fracs, dtype=np.float32)[:, None, None]
        self.outer_order = 1.0 - self.layer_frac
        self.p_max_tilt = np.array(tilts, dtype=np.float32)[:, None, None]
        self.p_min_tilt = (0.10 + 0.20 * (self.layer_frac ** 1.15)).astype(np.float32)
        self.p_len = np.array(lens, dtype=np.float32)[:, None, None]
        self.p_wid = np.array(wids, dtype=np.float32)[:, None, None]
        self.p_base_r = np.array(brs, dtype=np.float32)[:, None, None]
        self.p_base_y = np.array(bys, dtype=np.float32)[:, None, None]
        self.p_phase = np.array(phases, dtype=np.float32)[:, None, None]

        self.drip_petal_i = self.num_petals - 1
        self.drip_u_i = self.U - 1
        self.drip_v_i = self.V // 2

        n_pts = self.num_petals * self.U * self.V
        self.petal_mat = np.full(n_pts, MAT_PETAL, dtype=np.int32)
        self.petal_ov = np.full(n_pts, -1, dtype=np.int32)

        u_b = np.broadcast_to(self.u_grid[None, :, :], (self.num_petals, self.U, self.V))
        v_b = np.broadcast_to(self.v_grid[None, :, :], (self.num_petals, self.U, self.V))
        lf_b = np.broadcast_to(self.layer_frac, (self.num_petals, self.U, self.V))

        # Razor-thin bright #FF1E3C rim along outer ruffled edge (u > 0.74 or |v| > 0.76)
        tip_rim = np.clip((u_b - 0.74) / 0.26, 0.0, 1.0) ** 1.55
        side_rim = np.clip((np.abs(v_b) - 0.76) / 0.24, 0.0, 1.0) ** 1.65 * (0.30 + 0.70 * u_b)
        self.petal_rim = np.ascontiguousarray(
            np.clip(np.maximum(tip_rim, side_rim), 0.0, 1.0).astype(np.float32).ravel()
        )
        # Deep dark-blood inner fold AO (#220005 -> #850014)
        self.petal_ao = np.ascontiguousarray(
            (0.22 + 0.78 * (u_b ** 1.15) * (0.45 + 0.55 * lf_b)).astype(np.float32).ravel()
        )
        w_arr = np.array(w_ids, dtype=np.int32)[:, None, None]
        self.petal_word = np.ascontiguousarray(
            np.broadcast_to(w_arr, (self.num_petals, self.U, self.V)).copy().ravel()
        )

    def _init_weeping_stamens(self) -> None:
        """24 weeping Red Spider Lily stamens curving outward to the sides and drooping down."""
        rng = random.Random(99)
        self.num_stamens = 24
        self.fil_samples = 28
        self.tip_pts_per = 3

        fil_s = np.linspace(0.0, 1.0, self.fil_samples, dtype=np.float32)
        fil_pts_list, fil_nrm_list, fil_rim_list = [], [], []
        tip_pts_list, tip_nrm_list = [], []

        for i in range(self.num_stamens):
            ang = (math.tau * i / self.num_stamens) + rng.uniform(-0.08, 0.08)
            reach = rng.uniform(1.65, 2.35)
            arch_up = rng.uniform(0.48, 0.82)
            droop_down = rng.uniform(0.95, 1.55)
            base_r = 0.08 + (i % 3) * 0.05
            base_y = 0.24 - (i % 3) * 0.04
            swirl = rng.uniform(-0.24, 0.24)

            # Arc outward gracefully, peak early (s ~ 0.28), then droop weeping downward
            r_curve = base_r + reach * (fil_s ** 0.78)
            y_curve = base_y + arch_up * np.sin(fil_s * math.pi * 0.55) - droop_down * (fil_s ** 2.15)
            a_curve = ang + swirl * (fil_s ** 1.3)

            fx = np.cos(a_curve) * r_curve
            fz = np.sin(a_curve) * r_curve
            f_pts = np.stack([fx, y_curve, fz], axis=-1).astype(np.float32)

            # Tangent vector in 3D so Pass 2 selects slope-accurate '/', '-', '\', '|' chars
            f_tan = np.empty_like(f_pts)
            f_tan[0] = f_pts[1] - f_pts[0]
            f_tan[-1] = f_pts[-1] - f_pts[-2]
            f_tan[1:-1] = f_pts[2:] - f_pts[:-2]
            f_tan /= np.maximum(np.sqrt(np.sum(f_tan * f_tan, axis=-1, keepdims=True)), 1e-6)
            fil_pts_list.append(f_pts)
            fil_nrm_list.append(f_tan)
            fil_rim_list.append((0.20 + 0.80 * (fil_s ** 1.3)).astype(np.float32))

            # Sharp pointed crimson blood tip (3 micro-points along final tangent)
            tip = f_pts[-1]
            tdir = f_tan[-1]
            t_pts = np.stack([tip, tip + tdir * 0.045, tip + tdir * 0.090], axis=0).astype(np.float32)
            t_nrm = np.broadcast_to(tdir, t_pts.shape).copy()
            tip_pts_list.append(t_pts)
            tip_nrm_list.append(t_nrm)

        self.fil_rest_pts = np.ascontiguousarray(np.concatenate(fil_pts_list, axis=0), dtype=np.float32)
        self.fil_rest_nrm = np.ascontiguousarray(np.concatenate(fil_nrm_list, axis=0), dtype=np.float32)
        self.fil_rim = np.ascontiguousarray(np.concatenate(fil_rim_list, axis=0), dtype=np.float32)
        self.fil_s = np.tile(fil_s, self.num_stamens)
        self.fil_mat = np.full(len(self.fil_rest_pts), MAT_FILAMENT, dtype=np.int32)
        self.fil_ao = np.full(len(self.fil_rest_pts), 1.0, dtype=np.float32)
        self.fil_wrd = np.zeros(len(self.fil_rest_pts), dtype=np.int32)
        self.fil_ov = np.full(len(self.fil_rest_pts), -1, dtype=np.int32)

        self.tip_rest_pts = np.ascontiguousarray(np.concatenate(tip_pts_list, axis=0), dtype=np.float32)
        self.tip_rest_nrm = np.ascontiguousarray(np.concatenate(tip_nrm_list, axis=0), dtype=np.float32)
        self.tip_mat = np.full(len(self.tip_rest_pts), MAT_TIP, dtype=np.int32)
        self.tip_rim = np.full(len(self.tip_rest_pts), 1.0, dtype=np.float32)
        self.tip_ao = np.full(len(self.tip_rest_pts), 1.0, dtype=np.float32)
        self.tip_wrd = np.zeros(len(self.tip_rest_pts), dtype=np.int32)
        self.tip_ov = np.full(len(self.tip_rest_pts), CHAR_TIP, dtype=np.int32)

    def build_stem_and_foliage(self, t: float) -> tuple[
        np.ndarray, np.ndarray, np.ndarray, np.ndarray, np.ndarray, np.ndarray, np.ndarray, np.ndarray
    ]:
        stem_ease = smoothstep(0.75, 3.05, t)
        if stem_ease <= 0.005:
            ep = np.zeros((0, 3), dtype=np.float32)
            ei = np.zeros((0,), dtype=np.int32)
            ef = np.zeros((0,), dtype=np.float32)
            return ep, ep, ei, ef, ef, ei, ei, np.array([0.0, POOL_Y, 0.0], dtype=np.float32)

        sway_x = fast_sin(t * 1.2) * 0.14 * stem_ease
        sway_z = fast_cos(t * 0.85) * 0.09 * stem_ease

        if t >= 3.15:
            pts = self.fol_pts.copy()
            pts[:, 0] += sway_x * self.fol_s_pow
            pts[:, 2] += sway_z * self.fol_s_pow
            tip = self.stem_rest_tip.copy()
            tip[0] += sway_x
            tip[2] += sway_z
            return pts, self.fol_nrm, self.fol_mat, self.fol_rim, self.fol_ao, self.fol_wrd, self.fol_ov, tip

        g = smoothstep_np(self.fol_g0, self.fol_g1, t).astype(np.float32)
        mask = g > 0.02
        pts = self.fol_pivot[mask] + self.fol_offset[mask] * g[mask, None]
        pts[:, 0] += sway_x * self.fol_s_pow[mask]
        pts[:, 2] += sway_z * self.fol_s_pow[mask]
        cur_y = POOL_Y + (STEM_TOP_Y - POOL_Y) * stem_ease
        tip = np.array([
            float(fast_sin(stem_ease * math.pi * 1.08) * 0.22 - 0.08 * stem_ease + sway_x * (stem_ease ** 1.6)),
            cur_y,
            float(fast_sin(stem_ease * math.pi * 0.85 + 0.5) * 0.10 - 0.03 * stem_ease + sway_z * (stem_ease ** 1.6)),
        ], dtype=np.float32)
        return (
            pts,
            self.fol_nrm[mask],
            self.fol_mat[mask],
            self.fol_rim[mask],
            self.fol_ao[mask],
            self.fol_wrd[mask],
            self.fol_ov[mask],
            tip,
        )

    def _compute_peony_local(self, t: float) -> tuple[np.ndarray, np.ndarray, np.ndarray]:
        bud_appear = smoothstep(1.95, 2.55, t)
        start_t = 2.25 + self.outer_order * 1.15
        end_t = 3.95 + self.outer_order * 1.15
        bloom = smoothstep_np(start_t, end_t, t).astype(np.float32)

        u = self.u_grid[None, :, :]
        v = self.v_grid[None, :, :]
        width_scale, cup_r, ruffle_wave, droop_y = drooping_petal_surface(
            u, v, self.layer_frac, self.p_phase, bloom
        )
        open_tilt = self.p_min_tilt + (self.p_max_tilt - self.p_min_tilt) * bloom

        len_s = (0.38 + 0.62 * bloom) * (0.28 + 0.72 * bud_appear)
        wid_s = (0.38 + 0.62 * bloom) * (0.28 + 0.72 * bud_appear)
        cur_len = self.p_len * len_s
        cur_wid = self.p_wid * wid_s

        droop_t = np.clip((u - 0.45) / 0.55, 0.0, 1.0)
        local_r = (
            self.p_base_r * (0.45 + 0.55 * bloom) * bud_appear
            + u * cur_len * np.sin(open_tilt)
            + droop_t * 0.26 * bloom
            + (cup_r + ruffle_wave) * 0.55
        )
        local_y = (
            self.p_base_y * bud_appear
            + u * cur_len * np.cos(open_tilt)
            + ruffle_wave * 0.48
            + droop_y
        )

        # Designated lowest outer petal forms a sharp drooping drip tip
        drip_mask = np.zeros((self.num_petals, 1, 1), dtype=np.float32)
        drip_mask[self.drip_petal_i, 0, 0] = 1.0
        pt_t = np.clip((u - 0.60) / 0.40, 0.0, 1.0)
        local_y -= drip_mask * (pt_t ** 1.7) * (1.0 - np.abs(v)) * 0.24 * bloom
        local_w = v * cur_wid * width_scale * (1.0 - 0.40 * drip_mask * (pt_t ** 1.6))

        wrap_ang = (1.0 - 0.50 * bloom) * (0.48 * (1.0 - self.layer_frac) + 0.16) * v * (0.45 + 0.55 * u)
        ang = self.base_ang + wrap_ang
        ca, sa = np.cos(ang), np.sin(ang)
        pts_grid = np.stack([ca * local_r - sa * local_w, local_y, sa * local_r + ca * local_w], axis=-1).astype(np.float32)

        nrms_grid = fast_grid_normals(pts_grid, axis_u=1, axis_v=2)
        to_out = pts_grid - np.array([0.0, 0.22, 0.0], dtype=np.float32)[None, None, None, :]
        dot_out = np.sum(nrms_grid * to_out, axis=-1, keepdims=True)
        nrms_grid = np.where(dot_out < 0.0, -nrms_grid, nrms_grid)

        drip_local = pts_grid[self.drip_petal_i, self.drip_u_i, self.drip_v_i].copy()
        return (
            np.ascontiguousarray(pts_grid.reshape(-1, 3), dtype=np.float32),
            np.ascontiguousarray(nrms_grid.reshape(-1, 3), dtype=np.float32),
            drip_local,
        )

    def build_flower(self, t: float, crown_pos: np.ndarray) -> tuple[list[tuple[np.ndarray, ...]], np.ndarray]:
        if t < 1.95:
            return [], crown_pos.copy()

        if t >= 5.25:
            if self._full_peony_pts_local is None:
                pl, nl, dl = self._compute_peony_local(5.25)
                self._full_peony_pts_local = pl
                self._full_peony_nrm = nl
                self._full_drip_local = dl
                u_b = np.broadcast_to(self.u_grid[None, :, :], (self.num_petals, self.U, self.V))
                lf_b = np.broadcast_to(self.layer_frac, (self.num_petals, self.U, self.V))
                self._peony_breath_w = np.ascontiguousarray((lf_b * u_b).astype(np.float32).ravel())
            breath = fast_sin(t * 1.9) * 0.025
            p_pts = self._full_peony_pts_local + crown_pos[None, :]
            p_pts[:, 1] += self._peony_breath_w * breath
            p_nrm = self._full_peony_nrm
            drip_anchor = self._full_drip_local + crown_pos
            drip_anchor[1] += breath
        else:
            pl, nl, dl = self._compute_peony_local(t)
            p_pts = pl + crown_pos[None, :]
            p_nrm = nl
            drip_anchor = dl + crown_pos

        parts = [(p_pts, p_nrm, self.petal_mat, self.petal_rim, self.petal_ao, self.petal_word, self.petal_ov)]

        stamen_ease = smoothstep(2.8, 5.2, t)
        if stamen_ease > 0.02:
            sway_s = fast_sin(t * 1.8) * 0.036 * stamen_ease
            scale_s = np.float32(stamen_ease)
            f_pts = self.fil_rest_pts * scale_s + crown_pos[None, :]
            f_pts[:, 0] += sway_s * self.fil_s
            parts.append((f_pts, self.fil_rest_nrm, self.fil_mat, self.fil_rim, self.fil_ao, self.fil_wrd, self.fil_ov))

            if stamen_ease > 0.35:
                t_pts = self.tip_rest_pts * scale_s + crown_pos[None, :]
                t_pts[:, 0] += sway_s
                parts.append((t_pts, self.tip_rest_nrm, self.tip_mat, self.tip_rim, self.tip_ao, self.tip_wrd, self.tip_ov))

        return parts, drip_anchor


# ---------------------------------------------------------------------------
# 3D Blood Drips, Splashes, & Expanding Concentric Ripple Rings
# ---------------------------------------------------------------------------
@dataclass
class BloodDrip3D:
    pos: np.ndarray
    state: str = "forming"
    charge: float = 0.0
    vy: float = 0.0
    particles: list[list[float]] = field(default_factory=list)


class BloodSystem3D:
    def __init__(self, pool_y: float) -> None:
        self.pool_y = pool_y
        self.drips: list[BloodDrip3D] = []
        self.ripples: list[list[float]] = []  # [x, z, age, strength]
        self.drip_cooldown = 0.0
        self.pool_radius_bonus = 0.0

        rings = 16
        rng = np.random.default_rng(17)
        pts = []
        for ri in range(rings):
            rn = (ri + 0.5) / rings
            count = max(12, int(round(12 + 54 * rn)))
            angs = np.linspace(0.0, math.tau, count, endpoint=False) + rng.uniform(-0.07, 0.07, size=count)
            r_wave = 1.0 + 0.14 * np.sin(angs * 3.0 + 0.6) + 0.08 * np.cos(angs * 5.0 - 0.8)
            for a, rv in zip(angs, rn * r_wave):
                pts.append((math.cos(a) * rv, math.sin(a) * rv, rn))
        arr = np.array(pts, dtype=np.float32)
        self.pool_ux = arr[:, 0]
        self.pool_uz = arr[:, 1]
        self.pool_rn = arr[:, 2]
        self.pool_chr = np.where((np.arange(len(arr)) % 2) == 0, CHAR_TILDE, CHAR_EQ).astype(np.int32)
        self._ring_angs = np.linspace(0.0, math.tau, 40, endpoint=False, dtype=np.float32)
        self._ring_cos = np.cos(self._ring_angs)
        self._ring_sin = np.sin(self._ring_angs)

    def reset(self) -> None:
        self.drips.clear()
        self.ripples.clear()
        self.drip_cooldown = 0.0
        self.pool_radius_bonus = 0.0

    def update(self, t: float, dt: float, anchor_3d: np.ndarray) -> None:
        for rip in self.ripples:
            rip[2] += dt
        self.ripples = [r for r in self.ripples if r[2] < 2.4]

        if t >= 5.0:
            self.drip_cooldown -= dt
            if self.drip_cooldown <= 0.0:
                self.drips.append(BloodDrip3D(pos=anchor_3d.copy()))
                self.drip_cooldown = 1.75

        alive: list[BloodDrip3D] = []
        for d in self.drips:
            if d.state == "forming":
                d.pos = anchor_3d.copy()
                d.charge += dt / 1.25
                if d.charge >= 1.0:
                    d.charge = 1.0
                    d.state = "falling"
                    d.pos[1] -= 0.10
                    d.vy = -0.18
                alive.append(d)
            elif d.state == "falling":
                d.vy -= 5.8 * dt
                d.pos[1] += d.vy * dt
                if d.pos[1] <= self.pool_y:
                    d.pos[1] = self.pool_y
                    d.state = "splash"
                    # Trigger expanding concentric ripple ring in 3D blood pool
                    self.ripples.append([float(d.pos[0]), float(d.pos[2]), 0.0, 1.0])
                    self.pool_radius_bonus = min(0.45, self.pool_radius_bonus + 0.04)
                    for _ in range(16):
                        ang = random.uniform(0.0, math.tau)
                        spd = random.uniform(0.46, 1.38)
                        d.particles.append([
                            float(d.pos[0]),
                            self.pool_y + 0.02,
                            float(d.pos[2]),
                            math.cos(ang) * spd,
                            random.uniform(1.05, 2.25),
                            math.sin(ang) * spd,
                            1.0,
                        ])
                alive.append(d)
            elif d.state == "splash":
                new_parts = []
                for p in d.particles:
                    p[0] += p[3] * dt
                    p[1] += p[4] * dt
                    p[2] += p[5] * dt
                    p[4] -= 6.4 * dt
                    p[6] -= dt * 1.45
                    if p[1] < self.pool_y:
                        p[1] = self.pool_y
                        p[4] *= -0.18
                        p[3] *= 0.65
                        p[5] *= 0.65
                    if p[6] > 0.0:
                        new_parts.append(p)
                d.particles = new_parts
                if d.particles:
                    alive.append(d)
        self.drips = alive

    def build_geometry(self, t: float) -> Optional[tuple[np.ndarray, ...]]:
        pts, nrms, rims, chars = [], [], [], []
        pool_ease = smoothstep(2.6, 4.8, t)
        if pool_ease > 0.01:
            base_r = (1.05 + 0.25 * smoothstep(5.0, 12.0, t) + self.pool_radius_bonus) * pool_ease
            px = self.pool_ux * base_r
            pz = self.pool_uz * base_r
            py = np.full_like(px, self.pool_y)
            nx = np.zeros_like(px)
            ny = np.ones_like(px)
            nz = np.zeros_like(px)

            ring_pts_list, ring_nrm_list, ring_rim_list, ring_chr_list = [], [], [], []
            for rx, rz, age, strength in self.ripples:
                dx = px - rx
                dz = pz - rz
                dist = np.hypot(dx, dz) + 1e-4
                wr = age * 0.92
                fade = max(0.0, 1.0 - age / 2.4) * strength
                env = np.exp(-((dist - wr) / 0.14) ** 2) * fade
                slope = np.cos((dist - wr) * 28.0) * env
                py += np.sin((dist - wr) * 28.0) * env * 0.055
                nx -= (dx / dist) * slope * 0.90
                nz -= (dz / dist) * slope * 0.90

                # Vectorized expanding bright crimson ripple ring crest on pool surface
                if wr > 0.04 and fade > 0.08:
                    rn_pts = len(self._ring_cos)
                    rp = np.empty((rn_pts, 3), dtype=np.float32)
                    rp[:, 0] = rx + self._ring_cos * wr
                    rp[:, 1] = self.pool_y + 0.03 * fade
                    rp[:, 2] = rz + self._ring_sin * wr
                    ring_pts_list.append(rp)
                    ring_nrm_list.append(np.broadcast_to(np.array([0.0, 0.92, -0.38], dtype=np.float32), (rn_pts, 3)))
                    ring_rim_list.append(np.full(rn_pts, 0.45 + 0.55 * fade, dtype=np.float32))
                    ring_chr_list.append(np.full(rn_pts, CHAR_EQ if fade > 0.45 else CHAR_TILDE, dtype=np.int32))

            amb = np.sin(px * 4.2 + t * 1.4) * np.cos(pz * 3.9 - t * 1.1)
            nx += amb * 0.08
            nz += np.cos(px * 3.6 - t * 1.2) * 0.08
            p_arr = np.stack([px, py, pz], axis=-1)
            n_arr = np.stack([nx, ny, nz], axis=-1)
            n_arr /= np.maximum(np.sqrt(np.sum(n_arr * n_arr, axis=-1, keepdims=True)), 1e-6)
            p_rim = np.clip((1.0 - self.pool_rn) * 0.25 + np.abs(amb) * 0.35, 0.0, 0.85).astype(np.float32)
            p_chr = self.pool_chr
            if ring_pts_list:
                p_arr = np.concatenate([p_arr] + ring_pts_list, axis=0)
                n_arr = np.concatenate([n_arr] + ring_nrm_list, axis=0)
                p_rim = np.concatenate([p_rim] + ring_rim_list, axis=0)
                p_chr = np.concatenate([p_chr] + ring_chr_list, axis=0)
        else:
            p_arr = np.zeros((0, 3), dtype=np.float32)
            n_arr = np.zeros((0, 3), dtype=np.float32)
            p_rim = np.zeros((0,), dtype=np.float32)
            p_chr = np.zeros((0,), dtype=np.int32)

        for d in self.drips:
            if d.state == "forming":
                sag = 0.12 * (d.charge ** 1.6)
                x, y, z = float(d.pos[0]), float(d.pos[1]) - sag, float(d.pos[2])
                ch = CHAR_SMALL_O if d.charge < 0.45 else (CHAR_BIG_O if d.charge < 0.82 else CHAR_DROP_EX)
                pts.append([x, y, z])
                nrms.append([0.2, 0.4, -0.88])
                rims.append(0.65 + 0.35 * d.charge)
                chars.append(ch)
                if d.charge > 0.50:
                    pts.append([x, y + 0.06, z])
                    nrms.append([0.1, 0.2, -0.95])
                    rims.append(0.45)
                    chars.append(CHAR_PIPE)
            elif d.state == "falling":
                x, y, z = float(d.pos[0]), float(d.pos[1]), float(d.pos[2])
                pts.append([x, y, z])
                nrms.append([0.25, 0.35, -0.90])
                rims.append(1.0)
                chars.append(CHAR_DROP_V)
                for k in (1, 2, 3, 4):
                    pts.append([x, y + 0.075 * k, z])
                    nrms.append([0.15, 0.2, -0.96])
                    rims.append(max(0.20, 0.78 - 0.16 * k))
                    chars.append(CHAR_DROP_v if k == 1 else CHAR_PIPE)
            elif d.state == "splash":
                for p in d.particles:
                    life = max(0.0, min(1.0, p[6]))
                    pts.append([p[0], p[1], p[2]])
                    nrms.append([0.3, 0.6, -0.74])
                    rims.append(0.42 + 0.58 * life)
                    chars.append(CHAR_STAR if life > 0.45 else CHAR_DOT)

        if pts:
            d_arr = np.array(pts, dtype=np.float32)
            dn_arr = np.array(nrms, dtype=np.float32)
            dn_arr /= np.maximum(np.sqrt(np.sum(dn_arr * dn_arr, axis=-1, keepdims=True)), 1e-6)
            all_p = np.concatenate([p_arr, d_arr], axis=0)
            all_n = np.concatenate([n_arr, dn_arr], axis=0)
            all_r = np.concatenate([p_rim, np.array(rims, dtype=np.float32)], axis=0)
            all_c = np.concatenate([p_chr, np.array(chars, dtype=np.int32)], axis=0)
        else:
            all_p, all_n, all_r, all_c = p_arr, n_arr, p_rim, p_chr

        n_tot = len(all_p)
        if n_tot == 0:
            return None
        return (
            all_p,
            all_n,
            np.full(n_tot, MAT_BLOOD, dtype=np.int32),
            all_r,
            np.ones(n_tot, dtype=np.float32),
            np.zeros(n_tot, dtype=np.int32),
            all_c,
        )


# ---------------------------------------------------------------------------
# Ultra-Fast Deferred Z-Buffer Renderer (Zero Bloom Blur Overhead)
# ---------------------------------------------------------------------------
class GothicSceneRenderer:
    """Two-pass Z-buffer renderer batching all pre-cached micro-glyphs via screen.blits()."""

    def __init__(self, glyph_cache: MicroGlyphCache) -> None:
        self.glyphs = glyph_cache
        self.cell_pt_idx = np.empty(NUM_CELLS, dtype=np.int32)
        self.cell_inv_z = np.empty(NUM_CELLS, dtype=np.float32)
        self.cell_occupied = np.zeros(NUM_CELLS, dtype=bool)
        self._cam_offset = np.array([0.0, CAM_TARGET_Y, 0.0], dtype=np.float32)

    def render_scene_3d(
        self,
        screen: pygame.Surface,
        points: np.ndarray,
        normals: np.ndarray,
        mat_ids: np.ndarray,
        rim_boosts: np.ndarray,
        ao_vals: np.ndarray,
        word_ids: np.ndarray,
        char_overrides: np.ndarray,
        pitch: float,
        yaw: float,
        roll: float,
        cam_dist: float,
        fov: float = FOV,
    ) -> int:
        if len(points) == 0:
            return 0

        rot = rotation_matrix(pitch, yaw, roll)

        # ---- Pass 1: Vectorized projection & Z-buffer winning vertex index ----
        p_rot = (points - self._cam_offset) @ rot.T
        z_cam = cam_dist + p_rot[:, 2]
        valid_mask = z_cam > 0.55
        if not np.any(valid_mask):
            return 0

        valid_idx = np.flatnonzero(valid_mask)
        p_rot = p_rot[valid_idx]
        inv_z = 1.0 / z_cam[valid_idx]
        scale = fov * inv_z

        cx = WIDTH * 0.43
        cy = HEIGHT * 0.52
        px = cx + p_rot[:, 0] * scale
        py = cy - p_rot[:, 1] * scale

        gx = np.rint((px - GRID_OX - CELL_W * 0.5) / CELL_W).astype(np.int32)
        gy = np.rint((py - GRID_OY - CELL_H * 0.5) / CELL_H).astype(np.int32)

        in_bounds = (gx >= 0) & (gx < COLS) & (gy >= 0) & (gy < ROWS)
        if not np.any(in_bounds):
            return 0

        gx = gx[in_bounds]
        gy = gy[in_bounds]
        inv_z = inv_z[in_bounds]
        win_cand = valid_idx[in_bounds]

        cell_idx = gy * COLS + gx
        order = np.argsort(inv_z, kind="quicksort")
        cell_idx = cell_idx[order]
        win_cand = win_cand[order]
        inv_z_s = inv_z[order]

        self.cell_occupied.fill(False)
        self.cell_occupied[cell_idx] = True
        self.cell_pt_idx[cell_idx] = win_cand
        self.cell_inv_z[cell_idx] = inv_z_s

        occ = np.flatnonzero(self.cell_occupied)
        if len(occ) == 0:
            return 0

        # ---- Pass 2: Shade ONLY winning visible micro-cells ----
        win = self.cell_pt_idx[occ]
        n_rot = normals[win] @ rot.T
        mat_v = mat_ids[win]
        rim_v = rim_boosts[win]
        ao_v = ao_vals[win]
        word_v = word_ids[win]
        ov_v = char_overrides[win]
        occ_inv_z = self.cell_inv_z[occ]
        occ_gx = occ % COLS
        occ_gy = occ // COLS

        ndotl = n_rot @ LIGHT_DIR
        ndotv = np.abs(n_rot[:, 2])
        fresnel = np.power(np.clip(1.0 - ndotv, 0.0, 1.0), 2.3)
        moon_side = 0.42 + 0.58 * np.clip(ndotl * 0.5 + 0.5, 0.0, 1.0)
        moon_rim = fresnel * moon_side

        is_petal = mat_v == MAT_PETAL
        diff = np.where(is_petal, np.maximum(ndotl, -ndotl * 0.28), np.maximum(ndotl, 0.12))
        depth_cue = np.clip((occ_inv_z * cam_dist - 0.65) * 0.52 + 0.88, 0.72, 1.15)

        # Rich #850014 petal body with bright razor-sharp #FF1E3C ruffled rim edges
        petal_lum = np.clip(
            ((0.18 + 0.54 * diff + 0.24 * moon_rim) * ao_v + 0.78 * rim_v * (0.65 + 0.35 * moon_side)) * depth_cue,
            0.0,
            1.0,
        )
        gen_lum = np.clip((0.18 + 0.56 * diff + 0.26 * moon_rim + 0.28 * rim_v) * ao_v * depth_cue, 0.0, 1.0)
        lum = np.where(is_petal, petal_lum, gen_lum)

        max_s = self.glyphs.max_shade[mat_v]
        shade_idx = np.clip(np.rint(lum * max_s).astype(np.int32), 0, max_s.astype(np.int32))

        ramp_idx = np.clip((lum * (RAMP_LEN - 1)).astype(np.int32), 0, RAMP_LEN - 1)
        w_lens = WORD_LENS[word_v]
        w_offs = WORD_OFFSETS[word_v]
        w_pos = (occ_gx + occ_gy) % (w_lens + 2)
        word_mask = is_petal & (petal_lum >= 0.42) & (w_pos < w_lens)
        char_code = np.where(word_mask, w_offs + np.minimum(w_pos, WORD_MAX_LEN - 1), ramp_idx)

        # Slope-accurate weeping filament chars from projected 3D tangent vector
        is_fil = mat_v == MAT_FILAMENT
        if np.any(is_fil):
            tx = n_rot[:, 0]
            ty = n_rot[:, 1]
            slope_pos = tx * ty  # screen Y is inverted, so same sign -> '/' ; opposite -> '\'
            fil_ch = np.where(
                rim_v > 0.90,
                CHAR_COLON,
                np.where(
                    np.abs(tx) > 0.85,
                    CHAR_DASH,
                    np.where(
                        np.abs(tx) < 0.22,
                        CHAR_PIPE,
                        np.where(slope_pos > 0.0, CHAR_SLASH, CHAR_BACK),
                    ),
                ),
            )
            char_code = np.where(is_fil, fil_ch, char_code)

        char_code = np.where(ov_v >= 0, ov_v, char_code)

        # Build single batch blit list (pre-cached micro-glyphs + crisp crimson tip sparks)
        get_surf = self.glyphs.get
        pos_lut = self.glyphs._cell_pos
        blits: list[tuple[pygame.Surface, tuple[int, int]]] = [
            (get_surf(m, c, s), pos_lut[i])
            for i, m, c, s in zip(occ.tolist(), mat_v.tolist(), char_code.tolist(), shade_idx.tolist())
        ]

        # Crisp tiny crimson spark sprites ONLY on sharp stamen tips & falling blood droplets
        spark_mask = (mat_v == MAT_TIP) | ((mat_v == MAT_BLOOD) & (ov_v == CHAR_DROP_V))
        if np.any(spark_mask):
            sp_i = np.flatnonzero(spark_mask)
            spark = self.glyphs.spark_sprite
            glint = self.glyphs.drop_glint_sprite
            for idx_k in sp_i.tolist():
                cx_p, cy_p = pos_lut[int(occ[idx_k])]
                if mat_v[idx_k] == MAT_BLOOD:
                    blits.append((glint, (cx_p - 7, cy_p - 6)))
                else:
                    blits.append((spark, (cx_p - 6, cy_p - 5)))

        screen.blits(blits, doreturn=False)
        return len(occ)


# ---------------------------------------------------------------------------
# HUD, Clickable Audio Buttons, & 28-Bar Crimson Audio Visualizer
# ---------------------------------------------------------------------------
BTN_MUTE_RECT = pygame.Rect(WIDTH - 236, 14, 102, 26)
BTN_LOAD_RECT = pygame.Rect(WIDTH - 126, 14, 108, 26)


def _phase_label(t: float) -> str:
    if t < 0.75:
        return "Blood Moonrise"
    if t < 2.25:
        return "Stem & Leaves Growth"
    if t < 5.2:
        return "Weeping Peony Bloom"
    return "360° Rotation & Blood Drips"


class StaticHUDCache:
    """Pre-renders static HUD text & button surfaces once outside the main loop."""

    def __init__(self, hud_font: pygame.font.Font) -> None:
        self.title = hud_font.render(
            "WEEPING PEONY x HIGANBANA 3D  •  36 Drooping Petals • 24 Stamens • Blood Moon",
            True,
            (238, 42, 68),
        ).convert_alpha()
        self.controls = hud_font.render(
            "Drag: Rotate  |  Scroll: Zoom  |  SPACE: Pause  |  R: Replay  |  S: PNG  |  M: Mute  |  O: Music",
            True,
            (158, 136, 146),
        ).convert_alpha()
        self.btn_mute_on = self._make_btn("[M] Unmute", BTN_MUTE_RECT.size, (68, 12, 22), hud_font)
        self.btn_mute_off = self._make_btn("[M] Mute", BTN_MUTE_RECT.size, (36, 10, 18), hud_font)
        self.btn_load = self._make_btn("[O] Load BGM", BTN_LOAD_RECT.size, (36, 10, 18), hud_font)
        self._last_track = ""
        self._track_surf: Optional[pygame.Surface] = None

    @staticmethod
    def _make_btn(label: str, size: tuple[int, int], bg: tuple[int, int, int], font: pygame.font.Font) -> pygame.Surface:
        surf = pygame.Surface(size, pygame.SRCALPHA)
        rect = pygame.Rect(0, 0, size[0], size[1])
        pygame.draw.rect(surf, bg, rect, border_radius=4)
        pygame.draw.rect(surf, (186, 26, 48), rect, width=1, border_radius=4)
        txt = font.render(label, True, (255, 206, 214))
        surf.blit(txt, (rect.centerx - txt.get_width() // 2, rect.centery - txt.get_height() // 2))
        return surf.convert_alpha()

    def get_track_surf(self, name: str, font: pygame.font.Font) -> pygame.Surface:
        if name != self._last_track or self._track_surf is None:
            self._last_track = name
            trk = name if len(name) <= 26 else name[:23] + "..."
            self._track_surf = font.render(f"♪ {trk}", True, (188, 122, 134)).convert_alpha()
        return self._track_surf


def draw_hud(
    screen: pygame.Surface,
    hud_font: pygame.font.Font,
    hud_cache: StaticHUDCache,
    fps_val: float,
    target_fps: int,
    t: float,
    paused: bool,
    audio: AudioManager,
    toast_msg: Optional[str],
    toast_timer: float,
) -> None:
    phase = _phase_label(t)
    status = f"FPS {fps_val:5.1f} / {target_fps} Hz  |  t = {t:5.2f}s  |  {phase}"
    if paused:
        status += "  |  [PAUSED]"
    screen.blit(hud_font.render(status, True, (224, 204, 212)), (18, 14))
    screen.blit(hud_cache.title, (18, 34))

    screen.blit(hud_cache.btn_mute_on if audio.muted else hud_cache.btn_mute_off, BTN_MUTE_RECT.topleft)
    screen.blit(hud_cache.btn_load, BTN_LOAD_RECT.topleft)

    tsurf = hud_cache.get_track_surf(audio.track_name, hud_font)
    screen.blit(tsurf, (WIDTH - tsurf.get_width() - 20, 46))

    # Sleek 28-bar gothic crimson audio visualizer (bottom-right)
    vx0 = WIDTH - 18 - audio.num_bars * 6
    vy_base = HEIGHT - 34
    for i in range(audio.num_bars):
        amp = float(audio.bars[i])
        bh = int(2 + amp * 26)
        col = (140 + int(amp * 115), 14 + int(amp * 22), 30 + int(amp * 32))
        pygame.draw.rect(screen, col, (vx0 + i * 6, vy_base - bh, 4, bh))

    screen.blit(hud_cache.controls, (18, HEIGHT - 26))

    msg = toast_msg if (toast_msg and toast_timer > 0.0) else (audio.status_note if audio.status_timer > 0.0 else None)
    tmr = toast_timer if (toast_msg and toast_timer > 0.0) else audio.status_timer
    if msg:
        smsg = hud_font.render(msg, True, (255, 192, 204))
        smsg.set_alpha(int(min(1.0, tmr / 0.5) * 255))
        screen.blit(smsg, (WIDTH - smsg.get_width() - 18, HEIGHT - 26))


# ---------------------------------------------------------------------------
# Application Wrapper
# ---------------------------------------------------------------------------
class CrimsonRoseApp:
    def __init__(self, screen: pygame.Surface, target_fps: int = 60, init_audio: bool = True) -> None:
        self.screen = screen
        self.target_fps = target_fps
        self.glyphs = MicroGlyphCache(font_size=9)
        self.hud_font = pygame.font.SysFont("consolas,cascadiamono,couriernew,monospace", 12)
        self.hud_cache = StaticHUDCache(self.hud_font)
        self.sky = GothicSky(WIDTH, HEIGHT)
        self.flower = GothicFlowerGeometry()
        self.blood = BloodSystem3D(POOL_Y)
        self.renderer = GothicSceneRenderer(self.glyphs)
        project_dir = os.path.dirname(os.path.abspath(__file__))
        self.audio = AudioManager(project_dir) if init_audio else AudioManager(project_dir)

        self.sim_time = 0.0
        self.auto_yaw = 0.0
        self.user_yaw = 0.0
        self.pitch = DEFAULT_PITCH
        self.cam_dist = DEFAULT_CAM_DIST
        self.paused = False
        self.dragging = False
        self.last_mouse = (0, 0)
        self.toast_msg: Optional[str] = None
        self.toast_timer = 0.0
        self.last_occupied_cells = 0
        self.last_dialog_opened = False
        self._frame_parts: list[tuple[np.ndarray, ...]] = []

    def reset(self) -> None:
        self.sim_time = 0.0
        self.auto_yaw = 0.0
        self.user_yaw = 0.0
        self.pitch = DEFAULT_PITCH
        self.cam_dist = DEFAULT_CAM_DIST
        self.paused = False
        self.blood.reset()
        self.toast_msg = "Replaying intro from 0.0s"
        self.toast_timer = 2.0

    def save_png(self, path: Optional[str] = None) -> str:
        if path is None:
            stamp = datetime.datetime.now().strftime("%Y%m%d_%H%M%S")
            out_dir = os.path.dirname(os.path.abspath(__file__))
            path = os.path.join(out_dir, f"crimson_weeping_lily_{stamp}.png")
        pygame.image.save(self.screen, path)
        self.toast_msg = f"Saved: {os.path.basename(path)}"
        self.toast_timer = 2.5
        return path

    def handle_event(self, event: pygame.event.Event) -> bool:
        self.last_dialog_opened = False
        if event.type == pygame.QUIT:
            return False
        if event.type == pygame.KEYDOWN:
            if event.key == pygame.K_ESCAPE:
                return False
            if event.key == pygame.K_SPACE:
                self.paused = not self.paused
                self.toast_msg = "Paused" if self.paused else "Resumed"
                self.toast_timer = 1.4
            elif event.key == pygame.K_r:
                self.reset()
            elif event.key == pygame.K_s:
                self.save_png()
            elif event.key == pygame.K_m:
                self.audio.toggle_mute()
            elif event.key == pygame.K_o:
                self.audio.open_file_dialog()
                self.last_dialog_opened = True
        elif event.type == pygame.MOUSEBUTTONDOWN:
            if event.button == 1:
                if BTN_MUTE_RECT.collidepoint(event.pos):
                    self.audio.toggle_mute()
                elif BTN_LOAD_RECT.collidepoint(event.pos):
                    self.audio.open_file_dialog()
                    self.last_dialog_opened = True
                else:
                    self.dragging = True
                    self.last_mouse = event.pos
            elif event.button == 4:
                self.cam_dist = max(MIN_CAM_DIST, self.cam_dist - 0.35)
            elif event.button == 5:
                self.cam_dist = min(MAX_CAM_DIST, self.cam_dist + 0.35)
        elif event.type == pygame.MOUSEBUTTONUP:
            if event.button == 1:
                self.dragging = False
        elif event.type == pygame.MOUSEMOTION:
            if self.dragging:
                dx = event.pos[0] - self.last_mouse[0]
                dy = event.pos[1] - self.last_mouse[1]
                self.last_mouse = event.pos
                # Fixed natural drag direction: drag right -> rotate right, drag left -> rotate left
                self.user_yaw -= dx * 0.008
                self.pitch = max(MIN_PITCH, min(MAX_PITCH, self.pitch + dy * 0.007))
        elif event.type == pygame.MOUSEWHEEL:
            self.cam_dist = max(MIN_CAM_DIST, min(MAX_CAM_DIST, self.cam_dist - event.y * 0.42))
        return True

    def step(self, dt: float) -> np.ndarray:
        if not self.paused:
            self.sim_time += dt
            if not self.dragging:
                self.auto_yaw += AUTO_YAW_SPEED * dt
            self.sky.update(dt)

        self.audio.update(dt, self.sim_time, self.paused)

        if self.toast_timer > 0.0:
            self.toast_timer = max(0.0, self.toast_timer - dt)

        t = self.sim_time
        fol = self.flower.build_stem_and_foliage(t)
        flower_parts, drip_anchor = self.flower.build_flower(t, fol[7])

        if not self.paused:
            self.blood.update(t, dt, drip_anchor)

        parts: list[tuple[np.ndarray, ...]] = []
        if len(fol[0]) > 0:
            parts.append(fol[:7])
        parts.extend(flower_parts)
        self._frame_parts = parts
        return drip_anchor

    def render(self, fps_val: float = 60.0) -> None:
        t = self.sim_time
        self.sky.draw_backdrop(self.screen, t, self.audio.beat_pulse)

        parts = list(self._frame_parts)
        b_part = self.blood.build_geometry(t)
        if b_part is not None:
            parts.append(b_part)

        if parts:
            all_pts = np.concatenate([p[0] for p in parts], axis=0)
            all_nrm = np.concatenate([p[1] for p in parts], axis=0)
            all_mat = np.concatenate([p[2] for p in parts], axis=0)
            all_rim = np.concatenate([p[3] for p in parts], axis=0)
            all_ao = np.concatenate([p[4] for p in parts], axis=0)
            all_wrd = np.concatenate([p[5] for p in parts], axis=0)
            all_ov = np.concatenate([p[6] for p in parts], axis=0)
        else:
            all_pts = np.zeros((0, 3), dtype=np.float32)
            all_nrm = all_pts
            all_mat = np.zeros((0,), dtype=np.int32)
            all_rim = np.zeros((0,), dtype=np.float32)
            all_ao = all_rim
            all_wrd = all_mat
            all_ov = all_mat

        roll = fast_sin(t * 1.1) * 0.036 * smoothstep(1.1, 3.0, t)
        yaw = self.auto_yaw + self.user_yaw

        self.last_occupied_cells = self.renderer.render_scene_3d(
            self.screen,
            all_pts,
            all_nrm,
            all_mat,
            all_rim,
            all_ao,
            all_wrd,
            all_ov,
            self.pitch,
            yaw,
            roll,
            self.cam_dist,
        )
        self.sky.draw_foreground(self.screen)
        draw_hud(
            self.screen,
            self.hud_font,
            self.hud_cache,
            fps_val,
            self.target_fps,
            t,
            self.paused,
            self.audio,
            self.toast_msg,
            self.toast_timer,
        )


def main() -> None:
    pygame.init()
    target_fps = detect_target_fps()
    pygame.display.set_caption(f"Weeping Peony x Higanbana 3D - Gothic ({target_fps} Hz)")
    screen = pygame.display.set_mode((WIDTH, HEIGHT))
    clock = pygame.time.Clock()
    app = CrimsonRoseApp(screen, target_fps=target_fps)

    last_time = time.perf_counter()
    running = True
    while running:
        now = time.perf_counter()
        dt = min(0.05, max(0.0, now - last_time))
        last_time = now

        for event in pygame.event.get():
            if not app.handle_event(event):
                running = False
                break
            if app.last_dialog_opened:
                last_time = time.perf_counter()
        if not running:
            break

        app.step(dt)
        app.render(clock.get_fps())
        pygame.display.flip()
        clock.tick(target_fps)

    pygame.quit()
    sys.exit(0)


if __name__ == "__main__":
    main()
