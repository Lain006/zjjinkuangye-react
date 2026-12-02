# 航海日志展品的图版、材质与动作

六件均为 **H1-R2 临时展品，待人工艺术验收**。工程入口为 `JournalSpecimen({ index })`，顺序与六个业务空间一致。交互外壳负责真实目的地、键盘焦点、位姿和镜头，展品不接受额外指针事件。首页以 CSS 立体书页、SVG 几何和独立表面贴图渲染，展品没有 WebGL 上下文。原版收藏室和业务页面继续使用各自的渲染器。

| 展品 | 可辨的实体部件与近看动作 | 直接复用及原创范围 |
| --- | --- | --- |
| 图鉴收藏室 | 左右硬封、压纹书背、两块页口、两幅印刷页、透明方格描图纸、布带和带绳蜡印。近看时描图纸从书脊扬起，厚页块轻轻展平。 | 从收藏室的 `bookTexture` 与 `folioPaper` 导出原生纹理。描图纸沿用 `atlas/PaperTurn.tsx` 的二十段共享端点与正弦挠度，改用 CSS 三角函数逐段投影，角度由 Gallery 的连续焦距控制。左页直接使用紫金山地形图，右页来自 Kurr 的蓝铜矿插图。蜡印、印记和纸上编排为本轮绘制。 |
| 全球勘探图 | 浮雕球面、赤道环、带轴头的子午环、三脚木座，以及标有地名的可动实测图笺。 | 球面读取既有正射东半球图，原始海陆、浮雕、实际紫金山地形与上轮图版共用。铜环、经纬刻度、木架、定位和纸笺的运动为本轮绘制。此处为陈列用固定半球，正式空间承接完整地形引擎。 |
| 测绘仪器台 | 挂环和王冠、黄铜底盘、等高度刻线、七支星指、偏心星盘、照准尺、指轴及木座。星盘与照准尺分别转动。 | 直接以 Chronoscape 的 `astrolabePlateTexture()` 绘制底盘，七支指针的径向位置和星盘几何取自已移植的 `Astrolabe`。盘心层理沿用 React V1 地层年轮的程序矿芯材质；刻度、外缘、螺帽和指针继续以矢量渲染。此处展示器具原理；月份统计保留在真实数据分析页。 |
| 证据研究室 | 页叠、目录题头、标注引线、Kurr 图版、框圈、镜面、黄铜连接管和木柄。镜头横移时，视野按 1.85 倍光学模型采样纸上的同一标本。 | 从 1859 年版图 XVI 第 12 图裁取致密孔雀石。其余证据图层和镜架为本轮绘制，木纹、纸纹来自既有收藏室。图件是矿物学图录的示例，未将其登记为业务文献。 |
| 档案编目室 | 榫接柜体、前框和侧板、六个带卷号的铜牌抽屉、内托和可抽出的索引签。前下方抽屉弹出时，两侧帮板与内签分别显露。 | 用收藏室已有木纹和纸纹构成各个面。柜脚、檐口和内托的构造参照 Chronoscape 已移植的 `Cabinet`，当前六屉布局、铜拉环、分档编号及剖开的托盘为独立实现。 |
| 矿业探索 | 有厚度的剖切岩块、五床动态层理、标本托座、表面晶簇与深度标尺。近看时顶层抬升，可观察剖面和上盘。 | 直接渲染 React V1 的 `MineralFaces`、`MineralSurface`，复用其联接矿脉及独立的地层周期。新增木托、刨面照明、测量规和顶层动作。岩块是层理示意，不对应单一实测矿区。 |

## 权利与原始尺寸

1. Chronoscape 代码的固定提交为 `488c861f9720a22b54f07192f7d936ce3759316b`。Copyright © 2026 Ijlal Ahmad，MIT。移植适用程序生成的书页曲面及星盘代码。专有参考站的交互研究只影响外层 Gallery。项目附有完整许可。[许可证](../../../public/atlas/CHRONOSCAPE-LICENSE.txt) · [原仓快照](https://github.com/Thre4dripper/Chronoscape-ThreeJs/tree/488c861f9720a22b54f07192f7d936ce3759316b) · [已移植星盘代码](../../atlas/chronoscape/Instruments.tsx) · [已移植曲面书页](../../atlas/PaperTurn.tsx)
2. `materials/book-cover.webp`（768×1024）、`book-spine.webp`（256×1024）、`paper-left.webp` 与 `paper-right.webp`（均 640×896）、`walnut.webp`（640×640）从项目收藏室 CanvasTexture 的原生画布导出，分别调用 `bookTexture(2, '矿产尽调', 'cover'/'spine')`、`folioPaper('left'/'right')` 和 `materialTexture('wood')`。`materials/astrolabe.webp` 从 Chronoscape 的 `astrolabePlateTexture()` 原生 256×256 导出。近距放大时底盘栅格的细节以该原生尺寸为限，叠置的 144 个独立刻度和七枚星指始终为矢量。[收藏室纹理代码](../../atlas/textures.ts) · [星盘制版代码](../../atlas/chronoscape/charts.ts)
3. J. G. Kurr，*The Mineral Kingdom*，Edinburgh，Edmonston and Douglas，1859，Plate XVI，*Copper, Malachite*。图 4 蓝铜矿裁幅为 517×557，图 12 致密孔雀石为 620×445。Courtesy of Science History Institute, Roy G. Neville Historical Chemical Library。馆藏标注 Public Domain Mark 1.0。两图是页上的历史石版图，与根页共用已制备的透明裁幅。[馆藏图录与权利](https://digital.sciencehistory.org/works/j0jcpeh) · [图版制备及记录](../art/asset-sources.md)
4. 球面使用本站 H1 的 1056×1056 正射东半球图。地貌明暗源于 NASA Blue Marble 2004 年 7 月地形与海底浮雕，海岸线源于公有领域 Natural Earth 1:50m。地球仪周围的环架是独立几何。[NASA 原始资料](https://science.nasa.gov/earth/earth-observatory/blue-marble-next-generation/base-topography-bathymetry/) · [Natural Earth 使用条款](https://www.naturalearthdata.com/about/terms-of-use/) · [上轮图版说明](../../expeditionHome/prologue/ARTWORK.md)
5. 紫金山图版为本站 2220×409 地形斜投影，直接使用上一阶段随构建提供的文件。Produced using Copernicus WorldDEM-30 © DLR e.V. 2010–2014 and © Airbus Defence and Space GmbH 2014–2018 provided under COPERNICUS by the European Union and ESA. © ESA WorldCover project 2021 / Contains modified Copernicus Sentinel data (2021) processed by ESA WorldCover consortium. © OpenStreetMap contributors。[原始地域数据与署名](../../../reference/mining-atlas/GEOGRAPHY-NOTICES.md) · [站内地形制版方法](../../expeditionHome/prologue/ARTWORK.md)
6. `assets/laminated-stone.webp` 为本站分析页 512×512 的程序岩芯纹理。矿脉、岩床与表面等值线的工程实现直接来自本站 React V1。[数据分析规格](../../../../docs/SPEC.md) · [矿体剖面](../../MineralFaces.tsx) · [地表线稿](../../MineralSurface.tsx)

焦距 `--focus` 采用 0–1；`--unfold` 表示纸面展开程度；`--object-distance` 是本展位到相机的有符号距离；`--float` 是父级场景时钟提供的 0–1 局部漂移相位。前两项控制能看见的部件结构，后两项提供轻微姿态变化。显式暂停冻结父时钟及 CSS 动画，减少动态时保留可直接检查的完整结构。
