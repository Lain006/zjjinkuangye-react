# Geographic data notices

## Elevation

Produced using Copernicus WorldDEM-30 © DLR e.V. 2010-2014 and © Airbus Defence and Space GmbH 2014-2018 provided under COPERNICUS by the European Union and ESA; all rights reserved.

GLO-30 was accessed 2026-12-02 from the [AWS Open Data Registry](https://registry.opendata.aws/copernicus-dem/). This prototype crops and resamples one tile, rounds heights to whole metres and exaggerates its display vertically. See the [Copernicus licence and citation guidelines](https://dataspace.copernicus.eu/explore-data/data-collections/copernicus-contributing-missions/collections-description/COP-DEM).

## Land cover

© ESA WorldCover project 2021 / Contains modified Copernicus Sentinel data (2021) processed by ESA WorldCover consortium.

ESA WorldCover 10 m 2021 v200, [DOI 10.5281/zenodo.7254221](https://doi.org/10.5281/zenodo.7254221), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The map uses a cropped, resampled and recoloured derivative.

## Roads and mapped extraction footprint

© [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), under the [Open Database License 1.0](https://opendatacommons.org/licenses/odbl/1-0/). Paths and a mapped quarry polygon were rasterised as the separate `zijinshan-osm.png` derivative. It carries the same attribution. The quarry outline is incomplete and has no official boundary status. [Way 247068516](https://www.openstreetmap.org/way/247068516).

## World outlines

Made with [Natural Earth](https://www.naturalearthdata.com/about/terms-of-use/), v5.1.2, 1:110m physical land, public domain. The simplified graphic excludes the Antarctic area south of its viewport and draws coastlines without national boundary claims.

The selection layer uses the same release's 1:110m Admin 0 Countries reference outlines. The administrative outline layer is separate from the document catalogue.

## Veliki Krivelj

The second scene uses the same licenses and derivation as the Zijinshan scene. It crops Copernicus tile N44_00_E022_00 and WorldCover v200 tile N42E021. The separate `krivelj-osm.png` derivative contains roads and [OSM way 209984061](https://www.openstreetmap.org/way/209984061), © OpenStreetMap contributors, ODbL 1.0. The outline is a public map reference. See the [RESEERVE mineral register table](https://reseerve.eu/upload/content/87/d-6-1_reseerve-website-version_final_mr.pdf#page=136) for the representative site point.

## Expansion batch

Čukaru Peki, Buriticá and Kamoa–Kakula use the same Copernicus GLO-30, ESA WorldCover 2021 v200 and OpenStreetMap licenses described above. Source files and roads were retrieved or reused from the verified cache on 2026-12-02. The terrain package uses only source-derived relief, roads and land cover. No new extraction footprint or cadastral boundary is distributed.

| Scene | Copernicus GLO-30 tile | WorldCover 2021 v200 tile | Geographic extent (W, S, E, N) |
| --- | --- | --- | --- |
| Čukaru Peki | N44_00_E022_00 | N42E021 | 22.076, 44.001, 22.187, 44.078 |
| Buriticá | N06_00_W076_00 | N06W078 | −75.938, 6.663, −75.847, 6.763 |
| Kamoa–Kakula | S11_00_E025_00 | S12E024 | 25.151, −10.890, 25.320, −10.725 |

OSM road rasters are separate Produced Works, © OpenStreetMap contributors, ODbL 1.0. The per-scene metadata under `frontend/src/atlas/mining/assets` records input URLs, SHA-256 checksums, OSM request extents and the generated grid resolution. The worldwide base remains Natural Earth 1:110m v5.1.2, public domain. Copyright in the linked mining reports remains with their holders.

## R3 regional surveys · 2026-12-04

The same Copernicus GLO-30, ESA WorldCover 2021 v200 and OpenStreetMap terms above apply to the Qulong, Royal Hill and Enterprise crops. All three are sampled on 320 × 320 grids. See the [geographic source register](../../../docs/geological-expedition-atlas/r3-geographic-sources.md) for coordinate provenance, project reports and Sentinel-2 verification images.

| Scene | Copernicus GLO-30 tile | ESA WorldCover tile | Bounds (west, south, east, north) |
| --- | --- | --- | --- |
| Qulong, Julong Copper | N29_00_E091_00 | N27E090 | 91.551, 29.585, 91.647, 29.665 |
| Royal Hill, Rosebel | N05_00_W056_00 | N03W057 | −55.271, 5.045, −55.173, 5.137 |
| Enterprise Open Pit, Ora Banda | S31_00_E121_00 | S33E120 | 121.054, −30.402, 121.124, −30.342 |

In `*-surface.png`, red and green store a big-endian signed 16-bit elevation in whole metres, with the high byte in red. This preserves negative values sampled inside the Royal Hill pit. Blue stores the WorldCover class code used by the engine.

The separate `*-osm.png` rasters encode mapped roads in red, reviewed extraction outlines in green, and mapped surface river, stream and canal lines in blue. Ways tagged seasonal, intermittent, tunnelled or underground are excluded from the water layer. The source supplies centre lines. Displayed widths are cartographic symbols. Permanent water and wetland areas come from the WorldCover classes. The five earlier scenes use their original OSM extracts for this update.

R3 uses public OSM outlines for the [Enterprise](https://www.openstreetmap.org/way/1091390288), [Royal Hill](https://www.openstreetmap.org/way/229643673), [Pay Caro](https://www.openstreetmap.org/way/229643674), [Koolhoven](https://www.openstreetmap.org/way/228654028) and [Mayo](https://www.openstreetmap.org/way/167343654) open pits within the map extents. The [Qulong Mining Area polygon](https://www.openstreetmap.org/way/1349825962) identifies a mine-wide area and was excluded from the pit layer. Ownership and operating status are sourced separately from these map features.
