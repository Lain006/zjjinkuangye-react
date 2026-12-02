"""Bake the frontispiece's two orthographic prints and Zijinshan relief from local sources.

Run with Python, Pillow, NumPy and OpenCV. See the adjacent ARTWORK.md for sources.
Nothing in this script runs in the browser or in the application build.
"""
import json
from pathlib import Path

import cv2
import numpy as np
from PIL import Image


FRONTEND = Path(__file__).resolve().parents[3]
OUTPUT = Path(__file__).resolve().parent / "plates"
SOURCE = FRONTEND / "src/atlas/mining/assets"
RNG = np.random.default_rng(1848)


def land_mask():
    width, height = 4320, 2160
    mask = np.zeros((height, width), np.uint8)
    rings = json.loads((FRONTEND / "public/atlas/land-50m.json").read_text())
    for ring in rings:
        points = np.array(ring, dtype=np.float32)
        points[:, 0] = (points[:, 0] + 180) / 360 * width
        points[:, 1] = (90 - points[:, 1]) / 180 * height
        # Chronoscape's source rings are unwrapped across the date line.
        for shift in (-width, 0, width):
            shifted = points + [shift, 0]
            if shifted[:, 0].max() >= 0 and shifted[:, 0].min() < width:
                cv2.fillPoly(mask, [shifted.astype(np.int32)], 255, lineType=cv2.LINE_AA)
    return mask


def blend(under, over, opacity):
    return under + (np.asarray(over) - under) * np.asarray(opacity)[..., None]


def print_hemisphere(name, central, mask, relief):
    side = 1056
    y, x = np.mgrid[:side, :side].astype(np.float32)
    u, v = (x + .5) / side * 2 - 1, 1 - (y + .5) / side * 2
    r2 = u * u + v * v
    z = np.sqrt(np.maximum(0, 1 - r2))
    # Both antipodal viewpoints lie on the equator, so the union covers the whole globe.
    lon = (np.rad2deg(np.arctan2(u, z)) + central + 180) % 360 - 180
    lat = np.rad2deg(np.arcsin(np.clip(v, -1, 1)))

    def sample(array):
        h, w = array.shape[:2]
        return cv2.remap(array, (lon + 180) / 360 * w, (90 - lat) / 180 * h,
                         cv2.INTER_LINEAR, borderMode=cv2.BORDER_WRAP)

    land = sample(mask).astype(float) / 255
    surface = sample(relief).astype(np.float32)
    brightness = surface[:, :, 0] * .34 + surface[:, :, 1] * .52 + surface[:, :, 2] * .14
    detail = brightness - cv2.GaussianBlur(brightness, (0, 0), 4)
    dry = np.clip((surface[:, :, 0] - surface[:, :, 2] - 28) / 70, 0, 1)
    cold = np.clip((brightness - 163) / 75, 0, 1)
    shade = np.clip((brightness - 73) / 120, 0, 1)
    # Wash, relief and water-lines are different engraved layers; ocean depth stays illustrative.
    sea = blend(np.array([157, 179, 170]), [218, 221, 199], np.clip(z * .57 + brightness / 340, 0, 1))
    land_color = blend(np.array([94, 111, 76]), [209, 162, 98], dry)
    land_color = blend(land_color, [235, 220, 180], shade * .56 + cold * .32)
    land_color += np.clip(detail, -22, 18)[:, :, None] * 1.1
    rgb = blend(sea, land_color, land)
    phase = (y * .88 + x * .24 + .00013 * (x - side * .4) ** 2 + detail * .14
             + np.sin(x / 36 + y / 43) * .8)
    line = np.clip((np.cos(phase * .92) - .62) * 2.6, 0, 1)
    cross = np.clip((np.cos((y * .75 - x * .36 + detail * .18) * 1.39) - .72) * 3.6, 0, 1)
    ink = line * (.08 + (1 - shade) * .16) + cross * land * (.035 + (1 - shade) * .12)
    water_distance = cv2.distanceTransform((land < .45).astype(np.uint8), cv2.DIST_L2, 3)
    echo = np.exp(-water_distance / 8) * (.10 + .17 * np.cos(water_distance * 1.48))
    edge = cv2.morphologyEx((land * 255).astype(np.uint8), cv2.MORPH_GRADIENT, np.ones((3, 3), np.uint8)) / 255
    rgb = blend(rgb, [48, 66, 53], np.clip(ink + edge * .61 + np.maximum(echo, 0) * (1 - land), 0, .85))
    rgb += RNG.normal(0, 2.2, (side, side))[:, :, None]
    alpha = np.clip((1 - np.sqrt(r2)) * side / 2 + .5, 0, 1) * 255
    image = Image.fromarray(np.dstack([rgb.clip(0, 255), alpha]).astype("uint8"))
    image.save(OUTPUT / f"{name}.webp", quality=89, method=6)


def print_terrain():
    raw = np.array(Image.open(SOURCE / "zijinshan-surface.png"))
    height = raw[:, :, 0].astype(np.float64) * 256 + raw[:, :, 1]
    # Oblique plate, north at the back. Window corners and height reference retain their meaning.
    side = 274
    height = cv2.resize(height, (side, side), interpolation=cv2.INTER_CUBIC)
    yy, xx = np.mgrid[:side, :side]
    u, v = xx / (side - 1), yy / (side - 1)
    px = (140 + u * 1220 + (1 - v) * 205).astype(np.int32)
    py = (78 + 103 * v - 13 * u - (height - 190) * .154).astype(np.int32)
    px = px * 2
    py = py * 2 + 75
    field = np.zeros((530, 3240, 4), np.uint8)
    dz, dx = np.gradient(height)
    illumination = np.clip(.54 - dx * .027 - dz * .030, 0, 1)
    quarry = np.array(Image.open(SOURCE / "zijinshan-osm.png"))[:, :, 1]
    quarry = cv2.resize(quarry, (side, side), interpolation=cv2.INTER_LINEAR) / 255
    grove = cv2.resize(raw[:, :, 2], (side, side), interpolation=cv2.INTER_NEAREST) == 1
    greens = blend(np.array([50, 74, 58]), [164, 175, 119], illumination)
    gold = blend(np.array([104, 80, 51]), [201, 170, 109], illumination)
    pigment = blend(gold, greens, grove * .86 * (1 - quarry * .8))
    pigment = blend(pigment, [226, 212, 173], (1 - v) * .22)
    bottom = ((165 + 80 * v - 13 * u) * 2 + 75).astype(np.int32)
    # A limestone-coloured print edge reads as a block of paper, not invented geological strata.
    for xs, ys in [(np.arange(side - 1, -1, -1), np.full(side, side - 1)),
                   (np.full(side, side - 1), np.arange(side))]:
        top = np.column_stack([px[ys, xs], py[ys, xs]])
        foot = np.column_stack([px[ys[::-1], xs[::-1]], bottom[ys[::-1], xs[::-1]]])
        cv2.fillPoly(field, [np.vstack([top, foot])], (198, 177, 130, 255), lineType=cv2.LINE_AA)
        for k in range(2, 45, 2):
            yyline = np.maximum(top[:, 1], bottom[ys, xs] - k * 2)
            cv2.polylines(field, [np.column_stack([top[:, 0], yyline])], False,
                          (146 + k // 3, 132 + k // 4, 94 + k // 4, 255), 1, cv2.LINE_AA)
    # Samples are drawn back to front for correct valley and ridge occlusion.
    for row in range(side - 1):
        for col in range(side - 1, 0, -1):
            corners = ((row, col - 1), (row, col), (row + 1, col), (row + 1, col - 1))
            points = np.array([(px[i, j], py[i, j]) for i, j in corners], dtype=np.int32)
            base = pigment[row, col]
            colour = tuple(int(item) for item in base) + (255,)
            cv2.fillConvexPoly(field, points, colour, cv2.LINE_8)
            if col % 2 == 0 and illumination[row, col] < .72:
                stroke = tuple(int(item * (.75 + illumination[row, col] * .20)) for item in base) + (255,)
                cv2.line(field, tuple(points[1]), tuple(points[2]), stroke, 1, cv2.LINE_AA)
            if int(height[row, col] / 31) != int(height[row + 1, col] / 31):
                stroke = tuple(int(item * .78) for item in base) + (255,)
                cv2.line(field, tuple(points[2]), tuple(points[3]), stroke, 1, cv2.LINE_AA)
    inked = field[:, :, :3]
    paper_edge = (inked[:, :, 0] == 198) & (inked[:, :, 1] == 177)
    ys, xs = np.indices(paper_edge.shape)
    strokes = np.clip((np.cos(xs * .86 + ys * .49) - .29) * .26, 0, .21) * paper_edge
    inked[:] = blend(inked.astype(float), [80, 71, 51], strokes)
    image = Image.fromarray(field)
    image = image.crop(image.getbbox())
    image.thumbnail((2220, 550), Image.Resampling.LANCZOS)
    image.save(OUTPUT / "zijinshan-print.webp", method=6, quality=93)


if __name__ == "__main__":
    OUTPUT.mkdir(exist_ok=True, parents=True)
    outline = land_mask()
    source = np.array(Image.open(FRONTEND / "src/assets/earth-relief.webp").convert("RGB"))
    print_hemisphere("western", -94, outline, source)
    print_hemisphere("eastern", 86, outline, source)
    print_terrain()
