#!/usr/bin/env python3
"""
OutroHome for YouTube™ — Programmatic Minimalist Icon Generator
Maintainer: OutroHome Contributors
License: MIT

Generates clean, metadata-free PNG icons (IHDR, IDAT, IEND only) using an
original Deep Teal (#0F766E) / Slate (#115E59) / Soft Mint (#F0FDFA, #99F6E4)
geometric house + curved left-pointing return arrow design.
"""

from __future__ import annotations

import math
import pathlib
import struct
import zlib

SIZES = (16, 32, 48, 128)
SUPERSAMPLE = 4

# Brand palette (explicitly avoids YouTube Red #FF0000 and play triangles)
BG_FILL = (15, 118, 110, 255)      # Deep Teal #0F766E
BG_BORDER = (17, 94, 89, 255)      # Darker Teal #115E59
HOUSE_COLOR = (240, 253, 250, 255) # Soft Mint / White #F0FDFA
ARROW_COLOR = (153, 246, 228, 255) # Bright Mint #99F6E4


def clamp01(val: float) -> float:
    return 0.0 if val < 0.0 else (1.0 if val > 1.0 else val)


def smoothstep(edge0: float, edge1: float, x: float) -> float:
    t = clamp01((x - edge0) / (edge1 - edge0))
    return t * t * (3.0 - 2.0 * t)


def sdf_rounded_box(px: float, py: float, cx: float, cy: float, half_w: float, half_h: float, radius: float) -> float:
    qx = abs(px - cx) - (half_w - radius)
    qy = abs(py - cy) - (half_h - radius)
    out_x = max(qx, 0.0)
    out_y = max(qy, 0.0)
    return math.hypot(out_x, out_y) + min(max(qx, qy), 0.0) - radius


def dist_segment(px: float, py: float, ax: float, ay: float, bx: float, by: float) -> float:
    vx = bx - ax
    vy = by - ay
    wx = px - ax
    wy = py - ay
    seg_len_sq = vx * vx + vy * vy
    if seg_len_sq <= 1e-12:
        return math.hypot(wx, wy)
    t = clamp01((wx * vx + wy * vy) / seg_len_sq)
    proj_x = ax + t * vx
    proj_y = ay + t * vy
    return math.hypot(px - proj_x, py - proj_y)


def blend_over(dst: tuple[float, float, float, float], src: tuple[int, int, int, int], alpha: float) -> tuple[float, float, float, float]:
    a = clamp01(alpha) * (src[3] / 255.0)
    if a <= 0.0:
        return dst
    inv_a = 1.0 - a
    sr, sg, sb = src[0] / 255.0, src[1] / 255.0, src[2] / 255.0
    dr, dg, db, da = dst
    out_a = a + da * inv_a
    if out_a <= 1e-9:
        return (0.0, 0.0, 0.0, 0.0)
    out_r = (sr * a + dr * da * inv_a) / out_a
    out_g = (sg * a + dg * da * inv_a) / out_a
    out_b = (sb * a + db * da * inv_a) / out_a
    return (out_r, out_g, out_b, out_a)


def dist_house(x: float, y: float) -> float:
    """Signed distance to minimalist geometric house frame (roof + walls + base)."""
    segs = (
        (0.16, 0.47, 0.50, 0.19), # Left roof slope
        (0.50, 0.19, 0.84, 0.47), # Right roof slope
        (0.24, 0.42, 0.24, 0.80), # Left wall
        (0.76, 0.42, 0.76, 0.80), # Right wall
        (0.24, 0.80, 0.76, 0.80), # Foundation base
    )
    return min(dist_segment(x, y, *seg) for seg in segs)


def dist_return_arrow(x: float, y: float) -> float:
    """Signed distance to left-pointing curved return arrow inside the house."""
    # Lower horizontal stem -> right semicircular bend -> upper stem -> left arrowhead
    arc_cx, arc_cy, arc_r = 0.56, 0.59, 0.085
    # Right-side semicircle (x >= arc_cx)
    if x >= arc_cx:
        d_arc = abs(math.hypot(x - arc_cx, y - arc_cy) - arc_r)
    else:
        d_top_end = math.hypot(x - arc_cx, y - (arc_cy - arc_r))
        d_bot_end = math.hypot(x - arc_cx, y - (arc_cy + arc_r))
        d_arc = min(d_top_end, d_bot_end)

    segs = (
        (0.41, 0.675, 0.56, 0.675), # Lower horizontal stem
        (0.39, 0.505, 0.56, 0.505), # Upper horizontal stem
        (0.455, 0.435, 0.375, 0.505), # Upper arrowhead wing (points left)
        (0.455, 0.575, 0.375, 0.505), # Lower arrowhead wing (points left)
    )
    return min(d_arc, *(dist_segment(x, y, *seg) for seg in segs))


def sample_pixel(nx: float, ny: float, px_unit: float) -> tuple[float, float, float, float]:
    # Rounded squircle background
    d_box = sdf_rounded_box(nx, ny, 0.5, 0.5, 0.46, 0.46, 0.21)
    aa = max(px_unit * 0.75, 0.002)

    bg_alpha = 1.0 - smoothstep(-aa, aa, d_box)
    if bg_alpha <= 0.0:
        return (0.0, 0.0, 0.0, 0.0)

    # Subtle outer border ring
    border_band = 1.0 - smoothstep(0.0, aa * 1.5, abs(d_box + 0.018) - 0.014)
    color = (
        BG_FILL[0] / 255.0,
        BG_FILL[1] / 255.0,
        BG_FILL[2] / 255.0,
        bg_alpha,
    )
    color = blend_over(color, BG_BORDER, border_band * bg_alpha * 0.85)

    # House stroke
    house_half_stroke = 0.041
    d_h = dist_house(nx, ny) - house_half_stroke
    house_alpha = (1.0 - smoothstep(-aa, aa, d_h)) * bg_alpha
    color = blend_over(color, HOUSE_COLOR, house_alpha)

    # Curved left-pointing return arrow stroke
    arrow_half_stroke = 0.033
    d_a = dist_return_arrow(nx, ny) - arrow_half_stroke
    arrow_alpha = (1.0 - smoothstep(-aa, aa, d_a)) * bg_alpha
    color = blend_over(color, ARROW_COLOR, arrow_alpha)

    return color


def render_png(size: int) -> bytes:
    raw_rows = bytearray()
    px_unit = 1.0 / size
    inv_samples = 1.0 / (SUPERSAMPLE * SUPERSAMPLE)

    for y in range(size):
        raw_rows.append(0)  # PNG filter type 0 (None)
        for x in range(size):
            acc_r = acc_g = acc_b = acc_a = 0.0
            for sy in range(SUPERSAMPLE):
                ny = (y + (sy + 0.5) / SUPERSAMPLE) / size
                for sx in range(SUPERSAMPLE):
                    nx = (x + (sx + 0.5) / SUPERSAMPLE) / size
                    pr, pg, pb, pa = sample_pixel(nx, ny, px_unit)
                    acc_r += pr * pa
                    acc_g += pg * pa
                    acc_b += pb * pa
                    acc_a += pa

            a = acc_a * inv_samples
            if a > 1e-6:
                r = clamp01((acc_r * inv_samples) / a)
                g = clamp01((acc_g * inv_samples) / a)
                b = clamp01((acc_b * inv_samples) / a)
            else:
                r = g = b = 0.0

            raw_rows.extend((
                int(round(r * 255)),
                int(round(g * 255)),
                int(round(b * 255)),
                int(round(clamp01(a) * 255)),
            ))

    def chunk(tag: bytes, payload: bytes) -> bytes:
        crc = zlib.crc32(tag + payload) & 0xFFFFFFFF
        return struct.pack(">I", len(payload)) + tag + payload + struct.pack(">I", crc)

    ihdr = struct.pack(">IIBBBBB", size, size, 8, 6, 0, 0, 0)  # 8-bit RGBA
    idat = zlib.compress(bytes(raw_rows), level=9)
    return b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", ihdr) + chunk(b"IDAT", idat) + chunk(b"IEND", b"")


def main() -> None:
    root = pathlib.Path(__file__).resolve().parent.parent
    icons_dir = root / "icons"
    icons_dir.mkdir(parents=True, exist_ok=True)
    for size in SIZES:
        out_path = icons_dir / f"icon{size}.png"
        out_path.write_bytes(render_png(size))
        print(f"Generated {out_path.name} ({out_path.stat().st_size} bytes)")


if __name__ == "__main__":
    main()
