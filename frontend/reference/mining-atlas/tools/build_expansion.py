"""Download reviewed atlas inputs and build any selected sites.

Completed source files are reused across runs. Interrupted downloads are
discarded and only missing files are fetched on the next run.
"""
import argparse
from concurrent.futures import ThreadPoolExecutor
import json
import os
from pathlib import Path
import subprocess
import sys
import time
import xml.etree.ElementTree as ET

import requests


TOOLS = Path(__file__).resolve().parent
SITES = json.loads((TOOLS / 'expansion.json').read_text(encoding='utf-8'))
LAND = 'https://raw.githubusercontent.com/nvkelso/natural-earth-vector/v5.1.2/geojson/ne_110m_land.geojson'


def download(target, url):
    if target.is_file() and target.stat().st_size:
        return
    partial = target.with_suffix(target.suffix + '.part')
    for attempt in range(4):
        try:
            with requests.Session() as session:
                session.trust_env = attempt % 2 == 1
                with session.get(url, stream=True, timeout=(10, 45),
                                 headers={'User-Agent': 'University Mining Atlas geography/1.0'}) as response:
                    if response.status_code == 400:
                        _ = response.content
                    response.raise_for_status()
                    size = 0
                    with partial.open('wb') as output:
                        for chunk in response.iter_content(256 * 1024):
                            size += output.write(chunk)
                    expected = response.headers.get('Content-Length')
                    if not size or (expected and not response.headers.get('Content-Encoding') and size != int(expected)):
                        raise OSError(f'Incomplete source response: {size} bytes')
                partial.replace(target)
                return
        except (requests.RequestException, OSError) as error:
            partial.unlink(missing_ok=True)
            print(f'{target.name}: attempt {attempt + 1}: {error}', file=sys.stderr, flush=True)
            if isinstance(error, requests.HTTPError) and error.response.status_code == 400:
                raise
            if attempt == 3:
                raise
            time.sleep(2 ** attempt)


def download_roads(cache, bounds, depth=0):
    query = ','.join(f'{value:.7f}' for value in bounds)
    target = cache / ('osm-' + query + '.xml')
    endpoint = 'https://api.openstreetmap.org/api/0.6/map?bbox='
    try:
        download(target, endpoint + query)
    except requests.HTTPError as error:
        if error.response.status_code != 400 or depth == 4 or 'too many nodes' not in error.response.text:
            raise
        west, south, east, north = bounds
        x, y = (west + east) / 2, (south + north) / 2
        combined = ET.Element('osm', version='0.6')
        seen = set()
        for split in [(west, south, x, y), (x, south, east, y), (west, y, x, north), (x, y, east, north)]:
            for item in ET.parse(download_roads(cache, split, depth + 1)).getroot():
                if item.tag not in {'node', 'way'}:
                    continue
                key = (item.tag, item.attrib['id'])
                if key not in seen:
                    seen.add(key)
                    combined.append(item)
        partial = target.with_suffix('.part')
        ET.ElementTree(combined).write(partial, encoding='utf-8', xml_declaration=True)
        partial.replace(target)
    return target


def is_subcrop(query, bounds):
    west, south, east, north = map(float, query.split(','))
    return west >= bounds[0] and south >= bounds[1] and east <= bounds[2] and north <= bounds[3]


def build(slug, cache, out):
    site = SITES[slug]
    raw = cache / slug
    raw.mkdir(parents=True, exist_ok=True)
    tile = 'Copernicus_DSM_COG_10_' + site['dem'] + '_DEM'
    cover = f"ESA_WorldCover_10m_2021_v200_{site['cover']}_Map.tif"
    inputs = {
        'elevation-direct.tif': (tile + '.tif', f'https://copernicus-dem-30m.s3.eu-central-1.amazonaws.com/{tile}/{tile}.tif'),
        'cover.tif': (cover, f'https://esa-worldcover.s3.eu-central-1.amazonaws.com/v200/2021/map/{cover}'),
        'land.json': ('ne_110m_land.geojson', LAND),
    }
    with ThreadPoolExecutor(max_workers=4) as pool:
        futures = [pool.submit(download, cache / name, url) for name, url in inputs.values()]
        road_source = pool.submit(download_roads, cache, site['bounds'])
        for future in futures:
            future.result()
    road_name = road_source.result().name
    inputs['roads.osm'] = (road_name, 'https://api.openstreetmap.org/api/0.6/map?bbox=' + road_name[4:-4])
    for alias, (name, _) in inputs.items():
        target = raw / alias
        if target.exists() and not target.samefile(cache / name):
            target.unlink()
        if not target.exists():
            os.link(cache / name, target)
    quarry_args = [arg for way in site.get('quarries', []) for arg in ('--quarry', str(way))]
    subprocess.run([sys.executable, str(TOOLS / 'prepare.py'), str(raw), str(out), '--slug', slug,
                    '--bounds', *map(str, site['bounds']), *(quarry_args or ['--roads-only']), '--no-world',
                    '--pixels', str(site.get('pixels', 320))], check=True)
    metadata = out / f'{slug}-metadata.json'
    payload = json.loads(metadata.read_text(encoding='utf-8'))
    payload['roadRequestExtents'] = [file.name[4:-4].split(',') for file in sorted(cache.glob('osm-*.xml'))
                                     if file != cache / road_name and is_subcrop(file.name[4:-4], site['bounds'])]
    payload['inputSources'] = {alias: url for alias, (_, url) in inputs.items()}
    metadata.write_text(json.dumps(payload, indent=2) + '\n', encoding='utf-8')


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('cache', type=Path)
    parser.add_argument('out', type=Path)
    parser.add_argument('sites', nargs='+', choices=sorted(SITES))
    args = parser.parse_args()
    args.cache.mkdir(parents=True, exist_ok=True)
    failed = []
    for slug in args.sites:
        try:
            build(slug, args.cache, args.out)
        except (requests.RequestException, OSError, subprocess.CalledProcessError) as error:
            print(f'{slug}: {error}', file=sys.stderr)
            failed.append(slug)
    if failed:
        sys.exit('Failed: ' + ', '.join(failed))


if __name__ == '__main__':
    main()
