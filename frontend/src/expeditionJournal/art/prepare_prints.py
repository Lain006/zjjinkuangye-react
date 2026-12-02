"""Prepare the journal's print layers from the input files named in asset-sources.md.

Usage: python prepare_prints.py <source-cache>. Runtime and production builds only need the prints.
"""
import json
import sys
from pathlib import Path

import cv2
import numpy as np
from PIL import Image


ART = Path(__file__).resolve().parent
FRONTEND = ART.parents[2]
CACHE = Path(sys.argv[1])
PLATES = ART / "prints"
PLATES.mkdir(exist_ok=True)
RNG = np.random.default_rng(18451859)


def store(name, pixels, quality=88):
    Image.fromarray(np.uint8(np.clip(pixels, 0, 255))).save(PLATES / name, quality=quality, method=5)


def grain(shape, rows, cols):
    return cv2.resize(RNG.normal(0, 1, (rows, cols)).astype(np.float32), (shape[1], shape[0]),
                      interpolation=cv2.INTER_CUBIC)


def paper():
    h, w = 1000, 1666
    y, x = np.mgrid[:h, :w].astype(np.float32)
    u, v = x / w, y / h
    cloud = grain((h, w), 7, 11) * 1.8 + grain((h, w), 33, 50) * 1.2 + grain((h, w), 122, 208) * .7
    edge = np.minimum.reduce([u * 1.6, 1.6 - u * 1.6, v, 1 - v])
    tone = cloud + RNG.normal(0, 1.55, (h, w)) - 13 * np.exp(-edge * 21)
    rgb = np.array([239, 226, 199]) + tone[:, :, None] * [1, 1.15, 1.48]
    for _ in range(17800):
        i, j = int(RNG.uniform(0, w)), int(RNG.uniform(0, h))
        size = int(RNG.uniform(1, 7))
        color = tuple(np.clip(rgb[j, i] - RNG.uniform(1, 10), 0, 255))
        cv2.line(rgb, (i,j), (i + size, j + int(RNG.normal(0, 1.3))), color, 1)
    store("rag-paper.webp", rgb, 82)


def sheet_points(coords, factor, shift=0):
    points = np.asarray(coords, dtype=np.float32).copy()
    points[:, 0] = (64 + (points[:, 0] + 180 + shift) * 4.62) * factor
    points[:, 1] = (108 + (80 - points[:, 1]) * 5.1) * factor
    return np.rint(points).astype(np.int32)


def geography():
    factor = 1.5
    w, h = int(1800 * factor), int(1080 * factor)
    mask = np.zeros((h, w), dtype=np.uint8)
    for ring in json.loads((FRONTEND / "public/atlas/land-50m.json").read_text()):
        for shift in (-360, 0, 360):
            points = sheet_points(ring, factor, shift)
            if points[:, 0].max() >= 64 * factor and points[:, 0].min() <= 1727 * factor:
                cv2.fillPoly(mask, [points], 255, lineType=cv2.LINE_AA)
    # The historical chart has no national boundaries. Hydrology and illumination use actual inputs.
    hydro = np.zeros_like(mask)
    for feature in json.loads((CACHE / "ne_50m_lakes.geojson").read_text(encoding="utf-8"))["features"]:
        geom = feature["geometry"]
        for polygon in geom["coordinates"] if geom["type"] == "MultiPolygon" else [geom["coordinates"]]:
            rings = [sheet_points(ring, factor) for ring in polygon]
            cv2.fillPoly(mask, rings, 0, lineType=cv2.LINE_AA)
    for feature in json.loads((CACHE / "ne_50m_rivers_lake_centerlines.geojson").read_text(encoding="utf-8"))["features"]:
        geom = feature["geometry"]
        rivers = geom["coordinates"] if geom["type"] == "MultiLineString" else [geom["coordinates"]]
        for river in rivers:
            cv2.polylines(hydro, [sheet_points(river, factor)], False, 210, 1, cv2.LINE_AA)
    y, x = np.mgrid[:h, :w].astype(np.float32)
    lon = (x / factor - 64) / 4.62 - 180
    lat = 80 - (y / factor - 108) / 5.1
    silhouette = np.array(Image.open(FRONTEND / "src/assets/earth-relief.webp").convert("RGB"))
    relief = cv2.remap(silhouette, (lon + 180) / 360 * silhouette.shape[1], (90 - lat) / 180 * silhouette.shape[0],
                       cv2.INTER_LINEAR, borderMode=cv2.BORDER_WRAP).astype(np.float32)
    lum = relief @ np.float32([.34, .50, .16])
    hachure = lum - cv2.GaussianBlur(lum, (0, 0), 4)
    dry = np.clip((relief[:, :, 0] - relief[:, :, 2] - 13) / 72, 0, 1)
    wet = grain((h, w), 45, 76) * 3.4 + grain((h, w), 240, 400) * 1.1
    land = mask.astype(np.float32) / 255
    dist = cv2.distanceTransform((mask < 128).astype(np.uint8), cv2.DIST_L2, 3)
    rim = cv2.morphologyEx(mask, cv2.MORPH_GRADIENT, np.ones((3, 3), np.uint8)).astype(np.float32) / 255
    colour = np.float32([118, 133, 103]) + dry[:, :, None] * [62, 18, -6]
    colour += (np.clip(lum - 82, -35, 80) * .58 + wet + np.clip(hachure, -23, 23) * 1.34)[:, :, None]
    strokes = np.maximum(0, np.cos(x * .62 + y * .23 + hachure * .16) - .40)
    colour -= strokes[:, :, None] * np.clip(17 - hachure, 4, 29)[:, :, None]
    shore_wash = np.exp(-dist / 15) * .19
    water_line = (np.cos(dist * .99) > .76) * np.exp(-dist / 8) * .43
    ink_rim = np.maximum(rim * .75, hydro / 255 * .64)
    colour = colour * land[:, :, None] + np.float32([99, 126, 113]) * (1 - land[:, :, None])
    colour = colour * (1 - ink_rim[:, :, None]) + np.float32([61, 58, 43]) * ink_rim[:, :, None]
    alpha = np.clip(land * .66 + (1-land) * (shore_wash + water_line) + ink_rim, 0, .95)
    crop = (lon >= -180) & (lon <= 180) & (lat >= -84) & (lat <= 85)
    store("world-copperplate.webp", np.dstack([colour, alpha * crop * 255]), 87)
    # A handful of actual major coastlines form a light first impression before the wash arrives.
    traces = []
    rings = sorted(json.loads((FRONTEND / "public/atlas/land-50m.json").read_text()), key=len, reverse=True)
    for ring in [rings[i] for i in [0, 1, 3, 5, 7]]:
        line = np.asarray(ring, dtype=np.float32)
        while np.median(line[:, 0]) < -180:
            line[:, 0] += 360
        outline = cv2.approxPolyDP(line, .15, True).reshape(-1, 2)
        xy = sheet_points(outline, 1)
        traces.append("M" + "L".join(f"{x},{y}" for x, y in xy) + "Z")
    (PLATES / "coastlines.json").write_text(json.dumps(traces, separators=(",", ":")))


def ink_bloom():
    h, w = 458, 636
    y, x = np.mgrid[:h, :w].astype(np.float32)
    u, v = (x - w/2)/(w*.485), (y-h/2)/(h*.475)
    angle = np.arctan2(v, u)
    edge = np.hypot(u, v) + .065*np.sin(3*angle) + .034*np.sin(9*angle+1.2) + .057*grain((h,w), 9, 15) + .019*grain((h,w), 34, 49)
    strength = np.clip((.92-edge)*7.3, 0, 1)
    alpha = strength * strength * (3-2*strength)*255
    white = np.full((h,w,3), 255, np.uint8)
    store("pigment-wick.webp", np.dstack([white,alpha]), 93)


def local_contours():
    raw = np.array(Image.open(FRONTEND / "src/atlas/mining/assets/zijinshan-surface.png"))
    heights = raw[:,:,0].astype(np.int32)*256 + raw[:,:,1]
    contour_layers = []
    for level in [300,450,600,750,900]:
        curves,_ = cv2.findContours(np.uint8(heights >= level), cv2.RETR_LIST, cv2.CHAIN_APPROX_SIMPLE)
        lines = []
        for curve in curves:
            if cv2.arcLength(curve, True)<38: continue
            points = cv2.approxPolyDP(curve, 1.15, True).reshape(-1,2)
            lines.append("M"+"L".join(f"{x},{y}" for x,y in points)+"Z")
        contour_layers.append("".join(lines))
    (PLATES/"zijinshan-contours.json").write_text(json.dumps(contour_layers,separators=(",",":")))


def ink_print(source, output, size, halo):
    rgb = np.array(Image.open(CACHE / source).convert("RGB"))
    gray = np.asarray(Image.fromarray(rgb).convert("L"), np.float32)
    # Remove tinted scanner paper while preserving the actual engraved source marks.
    ref = np.percentile(gray, 92)
    alpha = np.clip((ref - gray - 5) * 1.68, 0, 227)
    y, x = np.mgrid[:rgb.shape[0], :rgb.shape[1]].astype(np.float32)
    u, v = x / rgb.shape[1], y / rgb.shape[0]
    border = np.maximum(np.abs(u*2-1), np.abs(v*2-1))
    feather = np.clip((1-border)/halo, 0, 1)
    alpha *= feather * feather * (3 - 2*feather)
    colour = np.full_like(rgb, [77,70,53])
    image = Image.fromarray(np.dstack([colour, np.uint8(alpha)]))
    image.thumbnail(size, Image.Resampling.LANCZOS)
    image.save(PLATES / output, method=5, quality=91)


def mineral(name, bounds):
    src = Image.open(CACHE / "minerals-1859.jpg").convert("RGB")
    sx, sy = src.width / 597, src.height / 840
    im = np.array(src.crop(tuple(round(v * (sx if i % 2 == 0 else sy)) for i, v in enumerate(bounds))))
    gray = np.asarray(Image.fromarray(im).convert("L"))
    contours, _ = cv2.findContours(np.uint8(gray < 177)*255, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
    alpha = np.zeros(gray.shape, np.uint8)
    cv2.drawContours(alpha, [max(contours, key=cv2.contourArea)], 0, 255, cv2.FILLED, cv2.LINE_AA)
    alpha = cv2.GaussianBlur(alpha, (3,3), .6)
    img = Image.fromarray(np.dstack([im, alpha]))
    img = img.crop(img.getbbox())
    img.thumbnail((620, 610), Image.Resampling.LANCZOS)
    img.save(PLATES / (name + ".webp"), quality=92, method=5)


if __name__ == "__main__":
    paper()
    geography()
    ink_bloom()
    local_contours()
    ink_print("harbour-detail-1845.jpg", "harbour-etching.webp", (1250, 800), .19)
    ink_print("sandy-hook-1845.jpg", "sandy-hook.webp", (1530,350), .07)
    mineral("azurite", (275,120,397,247))
    mineral("malachite", (200,398,346,512))
