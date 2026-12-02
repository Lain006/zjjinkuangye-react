# 序章图版

`AtlasPrologue.tsx` 组合东西半球图版、紫金山地貌图、制图来源与入口。`Hemisphere.tsx` 使用同一个正射投影正算标注地名、经纬线与地点，反算鼠标坐标。窄屏选择单幅完整图，触摸或键盘可从赭色落点进入正式地图。项目动效状态控制扫描经线与滚动视差。首屏使用本地离线图版，`/map` 继续使用 Terrain Engine。

## 两半球底图

中央经线分别为 94° W、86° E，中心纬度为 0°。以上两幅是互补视图。赤色落点坐标来自 `../../atlas/mining/catalogue.ts`。底色、刻线和中文编排为本次创作，不表示矿业风险等级。地形明暗来自项目已经调色的 NASA Blue Marble 2004 年 7 月地形与海底浮雕合成图。海岸取项目的 `frontend/public/atlas/land-50m.json`，以 Chronoscape 既有的公开领域 Natural Earth 派生格式读取。程序按经线环绕处理跨越日期变更线的陆地。`plates/eastern.webp`、`plates/western.webp` 每幅 1056 × 1056，外圈刻度、地理标签和测针在浏览器中以矢量呈现。[NASA Blue Marble](https://science.nasa.gov/earth/earth-observatory/blue-marble-next-generation/base-topography-bathymetry/) · [Natural Earth](https://www.naturalearthdata.com/about/terms-of-use/) · [Chronoscape 项目许可](../../../public/atlas/CHRONOSCAPE-LICENSE.txt)

## 紫金山地貌图

`plates/zijinshan-print.webp` 从原有 `zijinshan-surface.png` 的高程与地表类别以及 `zijinshan-osm.png` 的采掘参考范围斜投影。使用既有采样范围与高程下限，不修改冻结的现场镜头和地表数据。高程范围 190–1,042 m，坡向刻纹、地表水彩与显示高度为图版表达。图底为装裱纸层。源数据的权利人与方式见 [GEOGRAPHY-NOTICES](../../../reference/mining-atlas/GEOGRAPHY-NOTICES.md)。

Produced using Copernicus WorldDEM-30 © DLR e.V. 2010–2014 and © Airbus Defence and Space GmbH 2014–2018 provided under COPERNICUS by the European Union and ESA. © ESA WorldCover project 2021 / Contains modified Copernicus Sentinel data (2021) processed by ESA WorldCover consortium. © OpenStreetMap contributors. [Copernicus DEM](https://registry.opendata.aws/copernicus-dem/) · [ESA WorldCover](https://doi.org/10.5281/zenodo.7254221) · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) · [OpenStreetMap](https://www.openstreetmap.org/copyright)

`engrave.py` 仅供复刻静态图版。从工作树执行 `python frontend/src/expeditionHome/prologue/engrave.py`，需本机 Pillow、NumPy 与 OpenCV。应用编译和运行直接读取三个已烘焙图版。后续 Terrain 接入点位于 `.frontispiece-relief`，可按用户验收后的方案在这里挂载既有紫金山场景，继续以该图作为静态回退。
