# R2 航海勘探日志图版来源

`JournalMap.tsx` 将本项目的全球图、几何方位线网、海岸测绘原图和矿物原图分开投影。桌面左中为序章题名保留纸面，窄屏把欧亚大陆与测点移到上部。背景可由日志的「全幅图版」单独查看。

本轮运行版的展开折页、图鉴和边缘印图采用已有的[紫金山地貌图](../../expeditionHome/prologue/ARTWORK.md)。纽约港与 Sandy Hook 图版的来源保留作历史版本记录。含铜矿物图版作为地质比较资料，出处见下文。

## 海岸、河湖与矿区

- 全球海岸线沿用项目的 `frontend/public/atlas/land-50m.json`，是 Chronoscape 生成的 Natural Earth 公有领域物理海岸线格式。大陆跨日期变更线的环在渲染时展开并裁切。河流与湖泊使用 Natural Earth 1:50m v5.1.2 的公开领域矢量。全球图以等矩形投影编排，采用经纬 4.62:5.10 的图上比例，整体轻微旋转。绘制与注记使用同一投影。纬网、海岸、河流和地貌颜色各有独立含义。[Natural Earth 使用条款](https://www.naturalearthdata.com/about/terms-of-use/) · [河流](https://raw.githubusercontent.com/nvkelso/natural-earth-vector/v5.1.2/geojson/ne_50m_rivers_lake_centerlines.geojson) · [湖泊](https://raw.githubusercontent.com/nvkelso/natural-earth-vector/v5.1.2/geojson/ne_50m_lakes.geojson)
- 地表明暗采自既有 NASA Blue Marble 2004 年 7 月合成影像 `frontend/src/assets/earth-relief.webp`。根据陆地、湖泊、起伏、海岸距离与河网，在离线制版时添加刻线和水彩，颜色用于观图。[NASA 原始资料](https://science.nasa.gov/earth/earth-observatory/blue-marble-next-generation/base-topography-bathymetry/)
- 赭红色测点直接读取五个已验收矿区的 `site.point`。两座波尔矿区在全球尺度十分接近，图上共用“两处踏勘点”题注。各点可由正式风险地图分别定位。方位线由十六个罗经节点的弦线生成，它们表示读图方向。图中未编列运输航线。[矿区注册表](../../atlas/mining/catalogue.ts) · [地理对象依据](../../../../docs/geological-expedition-atlas/geographic-object-register.md)

## 测绘读线与局部等高线

序章先按等矩形投影描出五段真实大陆岸线，再从东西两处显出地表、水系及地名。紫金山代表点的红褐经线向赤道延伸，纬线向西延伸，分别示范纬度与经度的读法。线段没有运输含义。矿业展位的小图使用项目留存的紫金山 320 × 320 高程网格，标绘 300、450、600、750、900 米五组等高线。Produced using Copernicus WorldDEM-30 © DLR e.V. 2010–2014 and © Airbus Defence and Space GmbH 2014–2018 provided under COPERNICUS by the European Union and ESA, all rights reserved. [项目高程数据说明](../../../reference/mining-atlas/GEOGRAPHY-NOTICES.md)

## 1845 年纽约港湾海岸图

F. R. Hassler、A. D. Bache，美国海岸测量局，*Map of New-York Bay and Harbor and the environs*，1845。Courtesy of Library of Congress, Geography and Map Division，LCCN 2004629241。馆藏页 Rights & Access 对该馆藏的官方地图说明可自由使用和再用，个别条目另有标注时从其标注。R2 使用该图的原始岸线、农田排线、测深数字，以及 Sandy Hook 灯塔的两幅沿岸眺望图。署名日期指历史素材本身。[馆藏及权利说明](https://www.loc.gov/item/2004629241/) · [原图与放大查看](https://www.loc.gov/resource/g3804n.ct001258/) · [IIIF 图像元数据](https://tile.loc.gov/image-services/iiif/service:gmd:gmd380:g3804:g3804n:ct001258/info.json)

IIIF 原页为 10,583 × 7,546 像素。港湾局部取原图 `2480,310,4950,3050` 区域，灯塔图取 `300,6420,2830,485` 区域。两图经灰度分离、亚麻色印墨映射和边缘渐化，印在全球底图边缘，以「纽约湾岸线测绘」和「Sandy Hook Light」标明它们各自的地点。[港湾局部下载](https://tile.loc.gov/image-services/iiif/service:gmd:gmd380:g3804:g3804n:ct001258/2480,310,4950,3050/2300,/0/default.jpg) · [灯塔图下载](https://tile.loc.gov/image-services/iiif/service:gmd:gmd380:g3804:g3804n:ct001258/300,6420,2830,485/1900,/0/default.jpg)

## 1859 年含铜矿物图

J. G. Kurr，*The Mineral Kingdom*，Edinburgh，Edmonston and Douglas，1859，Plate XVI *Copper, Malachite*。Courtesy of Science History Institute，Roy G. Neville Historical Chemical Library。馆方标注 Public Domain Mark 1.0，原版为手工设色石版。图中选取原版第 4 图蓝铜矿（Azurite）和第 12 图致密孔雀石（Compact Malachite），保留原版色彩与编号。处理仅裁取标本并分离纸色。它们是矿物学插图，未指定采自本项目五处矿区。[馆藏、编号、介质及许可](https://digital.sciencehistory.org/works/j0jcpeh) · [源扫描](https://digital.sciencehistory.org/downloads/deriv/9w032417v/download_large) · [Public Domain Mark 1.0](https://creativecommons.org/publicdomain/mark/1.0/)

## 本项目制版与复现

纸纤维、旧纸边缘、湿压折痕、三色方位线网、罗经花和登记线为本轮原创。用户参考照片用于观察方位线中心、海岸题记与画面疏密，未嵌入程序。纸面底层、方位线、全球海岸、仪器刻度、历史图版和设色标本按不同速度位移。图鉴状态的 `--unfold` 控制展开，`--position` 控制展位，`--focus` 控制近看，`--drift` 和 `--float` 负责细微位移；动画时序与暂停由页面统一提供。

运行 `python prepare_prints.py <source-cache>`，需 Pillow、NumPy 与 OpenCV。缓存中的输入名和 SHA-256 如下。网页直接加载随构建的本地图版，不向藏品服务器请求资源。

| 输入 | SHA-256 |
| --- | --- |
| harbour-detail-1845.jpg | c963d118a15ad0f28da924d98345b2e17048d0184a17982081ab64bd721ef618 |
| sandy-hook-1845.jpg | 17fc2d0a0a8429a9ad7e8ac42870c9a3dd549a79106f9386f648990f54b03d1a |
| minerals-1859.jpg | bb8c153be0c3df2a72e41ade7b1e20d33fafa5d324762878bbeb0ef77023d373 |
| ne_50m_rivers_lake_centerlines.geojson | f286e0ce978fde999ca2d7a78c764be08542e19b63cded52b05c12d5173ccc51 |
| ne_50m_lakes.geojson | d350b75978b26fe839b797c2c529b2fb8f47fb3983c03f4964e36d5df9378a52 |
