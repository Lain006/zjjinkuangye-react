# R2 海图序章 · 参考画面与权利依据

2026-12-03，本次对照采用同一台 Windows 机器、Edge 158.0.4370.45、设备像素比 1。桌面使用 1440×900，移动使用 390×844 并启用真实浏览器触控模拟。十张主对照 PNG 已逐张读取尺寸及 SHA-256，录像用 ffprobe 核验编码、分辨率与时长。[文件核验](../../../../_qa/atlas-journal/references/reference-verification.json)

## Chartogne-Taillet · 同一地点的三种画面

| 场景 | 桌面 | 手机 | 可观察的画面语言 |
| --- | --- | --- | --- |
| 斜视地景 | [1440×900](../../../../_qa/atlas-journal/references/chart-desktop-engraved-land.png) | [390×844](../../../../_qa/atlas-journal/references/chart-mobile-engraved-land.png) | 前景成组的刻线标出田垄走向，远景纹理随透视变细。屋舍和地形按透视渐缩，纸张纹理延续到留白处。 |
| 地籍总图 | [1440×900](../../../../_qa/atlas-journal/references/chart-desktop-cadastral-map.png) | [390×844](../../../../_qa/atlas-journal/references/chart-mobile-cadastral-map.png) | 道路与地块在主图承担定位，图框、铭题和副图承担测绘信息。竖屏将副图安排在下方，桌面则放在右侧。 |
| Les Oriseaux 水彩地景 | [1440×900](../../../../_qa/atlas-journal/references/chart-desktop-watercolor.png) | [390×844](../../../../_qa/atlas-journal/references/chart-mobile-watercolor.png) | 色料集中于树丛与土壤，外围渐淡为底纸，地点标题保持可读。 |

本轮从原站入口正常进入。桌面录到斜视村落、Les Oriseaux 线刻近景、滚动显现水彩，以及点击右上控件回到地籍总图。手机录到纵向划动、点按切回总图，再点按图中位置进到地点页面。两组节选用原始浏览器视频直接截取，保留原速与视口。验收用的截图和录像仅为参考画面。[桌面操作 25.88s](../../../../_qa/atlas-journal/references/chart-desktop-scenes.mp4) · [手机操作 26.08s](../../../../_qa/atlas-journal/references/chart-mobile-scenes.mp4) · [桌面事件日志](../../../../_qa/atlas-journal/references/chart-desktop.json) · [触屏事件日志](../../../../_qa/atlas-journal/references/chart-mobile.json)

首次直接连接在部分纹理加载时出现 minFilter 异常，画面停在文字阶段。改用本机既有代理后重新采集，以上桌面和手机均实际画出了地景、地籍图与水彩。完整录制中桌面 Canvas 绘图缓冲曾从 2880×1800 变到 1440×900，手机采样均为 780×1688，浏览器截图一直保留约定的视口尺寸。[完整桌面录像](../../../../_qa/atlas-journal/references/chart-desktop-live.webm) · [完整手机录像](../../../../_qa/atlas-journal/references/chart-mobile-live.webm)

制作团队将原站描述为手绘地图、水彩与葡萄园动画的结合。上述版面与画层判断来自本次实际画面。渲染通道、地形和选区的先前技术调查另有记录。[Chartogne-Taillet](https://chartogne-taillet.com/en) · [Immersive Garden 团队案例](https://immersive-g.com/projects/chartogne-taillet-1) · [项目实测记录](station-02-chartogne.md)

## Oculi Mundi · 序页与空间索引

| 对照阶段 | 桌面 | 手机 |
| --- | --- | --- |
| 欢迎序页 | [桌面序页](../../../../_qa/atlas-journal/references/oculi-desktop-welcome.png) | [手机序页](../../../../_qa/atlas-journal/references/oculi-mobile-welcome.png) |
| 已进入 Gallery | [桌面空间索引](../../../../_qa/atlas-journal/references/oculi-desktop-gallery.png) | [手机空间索引](../../../../_qa/atlas-journal/references/oculi-mobile-gallery.png) |

复用本轮已经实录的同版 Edge、同视口原站文件，保留来源与哈希。入口在前、次项在后、远端淡出。索引标题与物件在同一空间投影。R1 记录含鼠标跨越空白、前景和后景时的原生 SVG 光标、600ms 滤镜过渡，以及输入、投影、聚焦和路由断点。原站桌面录屏含滚动、指针悬停、进入藏品簇和藏品详情，手机录屏含横向切换与触摸进入。[桌面原录屏 38.88s](../../../../_qa/atlas-journal/references/oculi-desktop-reference.webm) · [移动原录屏 36s](../../../../_qa/atlas-journal/references/oculi-mobile-reference.webm) · [来源与哈希](../../../../_qa/atlas-journal/references/oculi-provenance.json) · [R1 定向研究](h1-r1-reference.md) · [Oculi Mundi](https://oculi-mundi.com/)

## Chronoscape · 程序与内容的许可

复核固定提交 `488c861f9720a22b54f07192f7d936ce3759316b` 的 LICENSE 与 LICENSE-CONTENT。Ijlal Ahmad 的程序、着色器及 Blender 生成工具采用 MIT，复用须保留作者与许可声明。图册文本、城市图版、第三方以外的成品城市模型及生成地图属于 CC BY-NC 4.0。历史绘画、字体、地图轮廓、解码器依各自许可。本项目已有的图鉴取阅、展开与归架移植和署名可供 R2 接续。旧对照的桌面视口为 1440×960，手机为 390×844，作为动作参考单列。[固定版 MIT 与第三方清单](https://github.com/Thre4dripper/Chronoscape-ThreeJs/blob/488c861f9720a22b54f07192f7d936ce3759316b/LICENSE) · [内容许可](https://github.com/Thre4dripper/Chronoscape-ThreeJs/blob/488c861f9720a22b54f07192f7d936ce3759316b/LICENSE-CONTENT) · [既有移植与许可清单](station-01-final.md) · [原版操作](../../../../_qa/zijin-atlas-final-20261202/chronoscape-original.mp4)

## 1845 年历史海图依据

F. R. Hassler、A. D. Bache，《Map of New-York Bay and Harbor and the environs》，美国海岸测量局，华盛顿，1845。美国国会图书馆控制号 2004629241。馆藏记录注明以排线表示地势，以测深数值表示水深，并收录海流表和四幅沿岸全景。这些要素为总图内同时组织地形、测量读数和海岸侧视提供了可核查的十九世纪范例。[LoC 馆藏记录](https://www.loc.gov/item/2004629241/) · [Copy 1 原图与元数据](https://www.loc.gov/resource/g3804n.ct001258/)

馆方 Rights & Access 允许自由使用和再使用，个别条目的单独权利提示优先。本条记录没有列出额外限制，馆方署名为 “Library of Congress, Geography and Map Division.”。参考研究通过馆藏元数据核验题名、作者和技法。本机直接请求馆藏网页及其 `fo=json` 接口时收到 HTTP 403。R2 制图作者已通过 LoC 的 IIIF 影像服务取得同件 10,583 × 7,546 像素原图的指定区域，制成样板中的纽约湾海岸和 Sandy Hook 灯塔裁片。图版来源记录给出了原图坐标、下载地址和来源文件校验值。[LoC 权利与署名说明](https://www.loc.gov/item/2004629241/#rights-and-access) · [R2 图版来源与裁片记录](../../frontend/src/expeditionJournal/art/asset-sources.md)
