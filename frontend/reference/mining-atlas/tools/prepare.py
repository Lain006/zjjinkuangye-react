"""Build the published raster and land paths from the documented geographic inputs."""
import argparse
import hashlib
import json
import math
import xml.etree.ElementTree as ET
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw


def sample(image, longitude, latitude, resampling, reference=None, pixels=320):
    if reference is None:
        step_x, step_y, _ = image.tag_v2[33550]
        _, _, _, left, top, _ = image.tag_v2[33922]
    else:
        d_x, d_y, left, top, full_w, full_h = reference
        step_x, step_y = d_x*full_w/image.width, d_y*full_h/image.height
    coords = ((longitude[0]-left)/step_x, (top-latitude[1])/step_y,
              (longitude[1]-left)/step_x, (top-latitude[0])/step_y)
    x0, y0, x1, y1 = coords
    if not (0 <= x0 < x1 <= image.width and 0 <= y0 < y1 <= image.height):
        raise ValueError(f'Crop exceeds source tile: {coords} vs {image.size}')
    return np.asarray(image.transform((pixels, pixels), Image.Transform.EXTENT, coords, resampling))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('raw', type=Path)
    parser.add_argument('out', type=Path)
    parser.add_argument('--slug', default='zijinshan')
    parser.add_argument('--bounds', nargs=4, type=float, metavar=('W','S','E','N'),
                        default=[116.356,25.142,116.464,25.239])
    parser.add_argument('--quarry', action='append', help='Rasterise a reviewed OSM way (repeatable)')
    parser.add_argument('--roads-only', action='store_true', help='Do not render any unreviewed extraction footprint')
    parser.add_argument('--no-world', action='store_true', help='Keep existing global outlines')
    parser.add_argument('--pixels', type=int, choices=(320, 512), default=320)
    args = parser.parse_args()
    pixels = args.pixels
    drawing_pixels = pixels * 2
    args.out.mkdir(parents=True, exist_ok=True)
    west,south,east,north = args.bounds
    assert west<east and south<north
    sources = ['elevation-direct.tif', 'cover.tif', 'roads.osm', 'land.json']
    with Image.open(args.raw/sources[0]) as dem:
        heights = sample(dem, (west,east), (south,north), Image.Resampling.BILINEAR, pixels=pixels)
    # Verified local file and expected 36,000 Ă— 36,000 source. Use the 4Ă— overview for the cropped visualization.
    Image.MAX_IMAGE_PIXELS = 1_300_000_000
    with Image.open(args.raw/sources[1]) as cover:
        assert cover.size == (36000, 36000)
        step_x, step_y, _ = cover.tag_v2[33550]
        _, _, _, left, top, _ = cover.tag_v2[33922]
        reference = (step_x, step_y, left, top, cover.width, cover.height)
        cover.seek(2)
        cover_grid = sample(cover, (west,east), (south,north), Image.Resampling.NEAREST, reference, pixels)
    classes = {10:1,20:2,30:3,40:4,50:5,60:6,70:7,80:8,90:9,95:10,100:11}
    cat = np.zeros((pixels,pixels), dtype=np.uint8)
    for source, target in classes.items():
        cat[cover_grid == source] = target

    osm = ET.parse(args.raw/sources[2]).getroot()
    points = {n.attrib['id']: (float(n.attrib['lon']), float(n.attrib['lat'])) for n in osm.findall('node')}
    roads = Image.new('L',(drawing_pixels,drawing_pixels))
    draw = ImageDraw.Draw(roads)
    footprint = Image.new('L',(drawing_pixels,drawing_pixels))
    streams = Image.new('L', (drawing_pixels, drawing_pixels))
    stream_draw = ImageDraw.Draw(streams)
    waterway_count = 0
    quarry_ids = []
    road_count = 0
    for way in osm.findall('way'):
        tags = {tag.attrib['k']:tag.attrib['v'] for tag in way.findall('tag')}
        coordinates = [points.get(node.attrib['ref']) for node in way.findall('nd')]
        if len(coordinates)<2 or None in coordinates:
            continue
        line = [((lon-west)/(east-west)*drawing_pixels,(north-lat)/(north-south)*drawing_pixels) for lon,lat in coordinates]
        if (not args.roads_only and tags.get('landuse') == 'quarry' and coordinates[0] == coordinates[-1] and len(coordinates)>3
                and (args.quarry is None or way.attrib['id'] in args.quarry)):
            ImageDraw.Draw(footprint).polygon(line,fill=255)
            quarry_ids.append(way.attrib['id'])
        waterway = tags.get('waterway')
        if (waterway in {'river', 'stream', 'canal'}
                and tags.get('intermittent', 'no') == 'no' and tags.get('seasonal', 'no') == 'no'
                and tags.get('tunnel', 'no') == 'no' and tags.get('location') != 'underground'):
            stream_draw.line(line, fill=255, width=max(1, round((3 if waterway == 'river' else 1.5)*pixels/320)))
            waterway_count += 1
        highway = tags.get('highway')
        if not highway or highway in {'proposed','construction','steps','platform','raceway'}:
            continue
        main_road = highway in {'primary','primary_link','secondary','secondary_link','tertiary','trunk','motorway','motorway_link'}
        draw.line(line, fill=255 if main_road else 159, width=round((5 if main_road else 2)*pixels/320))
        road_count += 1

    z = np.rint(heights).astype(np.int32)
    if args.quarry and set(quarry_ids) != set(args.quarry):
        raise ValueError(f'Reviewed quarry ways missing from extract: {set(args.quarry) - set(quarry_ids)}')
    assert z.min() >= -32768 and z.max() <= 32767 and (cat>0).mean()>.99
    # A mine floor can fall below mean sea level. Preserve signed metre values.
    packed_z = z.astype(np.int16).view(np.uint16)
    rgba = np.zeros((pixels,pixels,3), dtype=np.uint8)
    rgba[:,:,0] = packed_z//256
    rgba[:,:,1] = packed_z%256
    rgba[:,:,2] = cat
    Image.fromarray(rgba).save(args.out/f'{args.slug}-surface.png',optimize=True)
    osm_grid = np.zeros((pixels,pixels,3), dtype=np.uint8)
    osm_grid[:,:,0] = np.asarray(roads.resize((pixels,pixels),Image.Resampling.LANCZOS))
    osm_grid[:,:,1] = np.asarray(footprint.resize((pixels,pixels),Image.Resampling.BOX))
    osm_grid[:,:,2] = np.asarray(streams.resize((pixels,pixels),Image.Resampling.LANCZOS))
    Image.fromarray(osm_grid).save(args.out/f'{args.slug}-osm.png',optimize=True)

    if not args.no_world:
        outline = json.loads((args.raw/sources[3]).read_text(encoding='utf-8'))
        rings = []
        for feature in outline['features']:
            shape = feature['geometry']
            polygons = [shape['coordinates']] if shape['type']=='Polygon' else shape['coordinates']
            for polygon in polygons:
                for ring in polygon:
                    if max(lat for _,lat in ring)<-60:
                        continue
                    xy = [(round((lon+180)*3.6,1),round((85-lat)*3.6,1)) for lon,lat in ring]
                    rings.append('M'+'L'.join('%g,%g'%v for v in xy)+'Z')
        (args.out/'world-path.json').write_text(json.dumps(''.join(rings)),encoding='utf-8')
    metadata = {
        'bounds':[west,south,east,north], 'pixels':pixels, 'heightMeters':[int(z.min()),int(z.max())],
        'coverPixelCounts':{str(code):int((cat==code).sum()) for code in sorted(set(cat.flat))},
        'horizontalKm':round((east-west)*111.195*math.cos(math.radians((north+south)/2)),3),
        'verticalKm':round((north-south)*111.195,3), 'roadWaysRead':road_count, 'quarryWayIds':quarry_ids,
        'waterwayWaysRead':waterway_count,
        'inputSha256':{src:hashlib.file_digest((args.raw/src).open('rb'),'sha256').hexdigest() for src in sources},
    }
    metadata_name='surface-metadata.json' if args.slug=='zijinshan' else f'{args.slug}-metadata.json'
    (args.out/metadata_name).write_text(json.dumps(metadata, indent=2)+'\n',encoding='utf-8')
    print(metadata)


if __name__ == '__main__':
    main()
