# 全球矿业合规勘探图 · /map 纵向原型

本页保留 `e1d1857` 阶段的证据和历史试运行口径。当前统一预览、31 条馆藏及两处矿区见[业务完整性验收](mining-atlas-coverage.md)。

`4037332` 保留为 Terrain Engine 第一版检查点。正式地图路由与第一站收藏室保持其现有实现。此原型从全球证据分布进入一个可查来源的实地地景。

## 验收范围

- 一张地质图版贯穿全球、区域、近地三个尺度。墨线统领舆图，矿物颜料用于地景，风险证据有自己的文字标记。
- 全球从已发布文献的地区读取计数。局部有独立的具名来源。点、线和事件均有对应数据可查。
- 镜头先建立方位，再转入谷地。运动允许中途接管、反向、重试及返回。
- 地景用同一地形承载版画、设色稿及 GPU 湿边粒子。优先保留主画幅分辨率。
- 桌面、移动、键盘、减动效、证据筛选、错误和空态分别验证。同视口录屏按交互阶段配对。

## 旧地图功能与数据口径

已读 Vue 固定提交 `06e241c` 的 `MapView.vue`、`RiskWorldMap.vue`、`MapDetailPanel.vue`、`MapTimeline.vue`、`useMapData.js`。表中“已实现”均指本轮的独立纵向原型。

| 上学期功能 | 本轮覆盖和数据边界 |
| --- | --- |
| 世界图漫游、缩放、悬停提示和选国家 | 全球图按已发布馆藏显示地区索引，其下进有资料的区域测绘；实地地景可拖拽、滚轮和键盘观察。旧全球底图任意国家漫游未迁移。 |
| 年份选择与地区统计 | `dateFrom/dateTo` 使用发布时间且两端包含。API 按 `region` 精确筛选，中国和三亚·海南保持独立。关键词使用现有服务的检索行为，空结果与请求失败分别显示。 |
| 着色风险指数、五级图例、高中低数量 | 旧版按高＝3、中＝2、低及其他＝1 后乘 33。React 已发布文献没有 `riskLevel`、`country`、风险判定依据或有效期，原型不出风险分。地表色只对应覆盖类型。 |
| 关键地点、贸易路线及动态箭头 | 旧点和线路由视图常量声明，且存在大区转挂其他国家的逻辑。原型使用 USGS 紫金山站点坐标，国家／城市索引使用代表位置。航线未恢复，缺实际来源、起终点和有效期。 |
| 文献清单、关键词及证据详情 | 旧面板至多 8 条文献、10 个词条。原型使用发布 API 分页，按需读取详情、摘录、`evidenceLocator`、`evidenceSourceUrl` 及正式详情入口。结构化关键词缺口保留。 |
| 数据稀疏提醒与地区回查 | 地区点显示同条件真实馆藏数，保留无位置映射地区可用的下拉索引。空态明确；无评分和缺记录不解释为低风险。 |
| 紫金山矿区实际凭证 | 独立核验 2010 环境事件进展公告与 2024 环评公示。试运行库当前 8 条已发布且 `q=紫金山` 返回 0。两份矿区凭证有独立来源和筛选，明确不计入馆藏与风险统计。 |

来源：[旧版 `/map` 入口](https://github.com/Lain006/zjjinkuangye/blob/06e241c051702d3d02b219ed16a640fe23a7c443/src/views/MapView.vue) · [React API](../API.md) · [2010 进展公告](https://www.zijinmining.com/Portals/1/LTN20100719005-E.pdf#page=1) · [2024 环评公开材料](https://es.zijinmining.com/global/emission-news-detail-121574.htm)

## Chartogne 镜头专项 REA

重新读取了 [实际网站](https://chartogne-taillet.com/en) 的公开应用包，并以第一批真实操作的 1440×900 原始录屏复核。复用已录制的交互证据，本轮没有重新提交年龄声明。原包 SHA-256 与首批一致。字节界定的相机描述符片段做 REA 静态语法和局部关系分析，结果为 1 个成功解析文件、3,644 AST 节点、无语法失败。全包分别在 8.5 秒和 26 秒命中 REA 单文件分析截止；保留局部证据并改为这次切片。静态分析没有执行该片段。

| 证据 | 专项结论 | 本站独立适配 |
| --- | --- | --- |
| 发布包的基准镜头构造及 resize | 构造第一参数 65，另传视口宽高比和两个裁剪面参数，符合透视相机用法。实例从基准镜头克隆，以 YXZ 旋转次序接收动画或控制状态。 | 区域 48°、地景构图 43°–47°。窄屏按横向构图加宽 FOV。穿行时独立调视场，并保持同一地形。 |
| 发布包按村庄的 `cameraOptions` 与 `goFocus` | Avize 和 Merfy 各有起终位姿、离场方向和不同边界点。地块聚焦读取每块的位置和旋转数据。常规聚焦可见位置和旋转各有 2 秒 `power2.inOut` 缓动，另有直接同步分支。 | 局部视点存独立目标、方位、俯仰、距离、FOV。缓动采用分段 S 曲线、回转弧、对数距离与分阶段落俯。附地表净空检查。 |
| 发布包 `goFree`、动画 tick 与地形采样 | 自由模式逐步恢复浮动幅度和动画追踪速度。运行实例有动画与调试控制分支。不能把调试 MapControls 当成发布界面的正式交互。 | 运镜可以在任一画面停住，拖拽从实时时刻接手。保留三个现场观察点、键盘、返回总图和独立的引导状态。 |
| 录屏同帧观察 | 原站总图先换地块标题并着色，随后地图框退出、视线推进并压低，选中标题留在场中。底部区划索引和右上返回入口存在不同节奏。后续滚动中间先退版画，再显示粒子，最后出现完整彩色景观。 | 从全球舆图向选点聚合，区域格网与比例尺按俯仰淡出。坐标从测绘点投影，彩色湿边在连续实际地表铺开，同一画面仍能辨认山脊、道路和图斑。 |

原站录屏主路径为 Merfy / Les Oriseaux。Avize 的配置来自发布包。实拍未独立测得每帧的精确矩阵、默认 65° 是否在所有设备生效、跨村落全过程耗时或彩色粒子采样格式。参考与实现都保留原来的浏览器视口，并按交互阶段对齐。对照中部分较早结束的片段在末帧停留。

[相机帧序列](../../../../_references/geological-expedition-atlas/evidence/global-mining-atlas/original-camera-contact.jpg) · [REA 证据](../../../../_references/geological-expedition-atlas/evidence/global-mining-atlas/camera-rea-summary.json) · [切片范围](../../../../_references/geological-expedition-atlas/evidence/global-mining-atlas/camera-slice-boundary.json) · [客户端信号摘要](../../../../_references/geological-expedition-atlas/evidence/global-mining-atlas/camera-bundle-metadata.json)

## 地理叠层、场景结构与复现

- 矿区入口为紫金山金铜矿。USGS 图表列出的代表坐标是北纬 25.19°、东经 116.41°。区域裁切是东经 116.356°–116.464°、北纬 25.142°–25.239°，约 10.87 × 10.79 km。范围与矿界无关。画面高程约 190–1042 m，地形渲染垂直夸张 1.65×，标记读数使用未夸张的栅格海拔。[USGS 站点原表](https://pubs.usgs.gov/of/2026/1018/ofr20261018_pamphlet.pdf#page=18)
- **高程与分类**。Copernicus GLO-30 Public 的 `N25_00_E116_00` 表面模型，与 ESA WorldCover 2021 v200 的 `N24E114` 分类以同一 WGS84 方框取样。浏览器读入的 320² 栅格是约 34 m 的展示数据。RGB 前两通道编码整米高程，第三通道是覆盖类别。DSM 可能含植被及地物，非现场裸地测绘。[GLO-30](https://registry.opendata.aws/copernicus-dem/) · [WorldCover 产品手册](https://esa-worldcover.s3.eu-central-1.amazonaws.com/v200/2021/docs/WorldCover_PUM_V2.0.pdf#page=19)
- **道路和采掘图斑**。OSM 来源单独存 R 道路强度与 G 图斑覆盖度。制图脚本纳入 67 条常规道路及步道记录。图斑为 OSM way 247068516，原数据标有 `fixme=extend`，页面以“待补绘”展示。选择该图斑，覆盖范围显影，点击其他地表点读取坐标与海拔。现场设施的精细模型、行政与权属边界均待获得可核验数据。[OSM 要素](https://www.openstreetmap.org/way/247068516) · [OSM 许可](https://www.openstreetmap.org/copyright)
- **全球索引**。使用 Natural Earth 1:110m v5.1.2 物理海岸线，全球为经纬度等距图版。向区域放大时以同一站点坐标聚焦，然后交接到局部真实地表。图上地区点对应发布馆藏索引，属于代表位置。重复的大区映射、航线及没有来源的矿区未经迁移。[Natural Earth](https://www.naturalearthdata.com/about/terms-of-use/)
- **可拓展接口**。Terrain Engine 的 [公开入口](../../frontend/src/atlas/terrain/index.ts) 保留起初的 A/B/C 接口并提供 `loadGround`、`createAtlasScene`。[`AtlasSite`](../../frontend/src/atlas/terrain/geographic/types.ts) 存地区键、WGS84 目标、栅格边界、真实范围、独立图层、相机位姿和证据。新站点必须提供经过核查的资产、合法派生数据和适当构图。本轮只交付紫金山一处可踏勘区域。
- **色彩与可读性**。GPU 目标分开记录覆盖、排线、视深、湿度及色彩，合成使用邻像素边缘、纸张和透视雾。覆盖类别决定基础色，颜料湿边在世界坐标中扩散。浮点粒子状态交替更新，按地表深度遮挡。林地实例是分类限定的绘画符号，裸地色表示裸地覆盖，均不作真实树木、矿物分布、设施或风险事实解读。
- **来源复现**。[制图脚本](../../frontend/reference/mining-atlas/tools/prepare.py) 接收公开的 GLO-30、WorldCover、OSM 和 Natural Earth 文件。[裁切与校验元数据](../../frontend/src/atlas/mining/assets/surface-metadata.json) 记录边界、哈希、覆盖像素和图斑 ID。[地理许可附件](../../frontend/reference/mining-atlas/GEOGRAPHY-NOTICES.md) 同样可在原型内下载。

## 本地入口

[打开全球矿业合规勘探图](http://127.0.0.1:5211/reference/mining-atlas/)。

开发入口复用正式前端的 Vite 代理。指定 `VITE_API_PROXY_TARGET=http://127.0.0.1:3049` 运行前端，后端为隔离 PostgreSQL 上的现有 Express 服务。首次运行可用项目迁移与种子命令初始化独立的本地数据库。

```powershell
npm run dev -w frontend -- --host 127.0.0.1 --port 5211
```

也可在 `frontend/` 使用 `npx --no-install vite build --config reference/mining-atlas/vite.config.ts` 生成独立评审版。产物在项目 `.local/global-mining-atlas`，应用入口为 `reference/mining-atlas/index.html`，文献查询需要同源 `/api` 或 Vite 审阅代理。完整文献详情交给正式 React 应用的 `/documents/:id`，独立构建可在索引内展开正文、摘录和来源。

## 同视口证据

同一段合成视频左侧为原站、右侧为矿区原型。两边均各自为 1440×900。配对阶段依次为地块测绘、近地镜头和完整彩色显影。

- [三阶段对照录屏](../../../../_references/geological-expedition-atlas/evidence/global-mining-atlas/comparison-full.mp4)
- [区域测绘](../../../../_references/geological-expedition-atlas/evidence/global-mining-atlas/comparison-survey.mp4) · [运镜推进](../../../../_references/geological-expedition-atlas/evidence/global-mining-atlas/comparison-approach.mp4) · [完整彩色景观](../../../../_references/geological-expedition-atlas/evidence/global-mining-atlas/comparison-watercolor.mp4)
- [纵向原型全操作录屏](../../../../_references/geological-expedition-atlas/evidence/global-mining-atlas/atlas-desktop.webm)
- [矿区图斑](../../../../_references/geological-expedition-atlas/evidence/global-mining-atlas/atlas-survey-selection.png) · [全彩地景](../../../../_references/geological-expedition-atlas/evidence/global-mining-atlas/atlas-watercolor.png) · [390 像素触屏](../../../../_references/geological-expedition-atlas/evidence/global-mining-atlas/atlas-color-mobile.png)

## 验证与交付边界

- Node 24.22.3 前端类型检查、全前端 ESLint、独立构建及普通正式前端构建通过。独立评审版的共享 JS 约 242 kB gzip，Vite 报告压缩前共享 bundle 超过 500 kB。
- 以 Chrome 真浏览器执行 1440×900 桌面及 390、320 像素触屏与减动效模拟。覆盖全球到区域、真实图斑选择、飞行、全彩图层、拖拽接管、返回、按年和关键词过滤、展开证据和 Escape 后焦点返回。三组 axe A/AA 均为 0 项，浏览器无运行错误。
- 独立构建完整跑过自动引导及切换山岭侧视。另测 API 503 状态和禁用 WebGL 后的全球图与证据索引。桌面截图与幕间录屏均以原始画面尺寸存档。
- 小型地理索引和单个 10.8 km 现场已经贯通。下一处真实地景仍需校验地理与证据。大范围地表拼接、多级地形资源、正式风险值、正式航线、许可边界与设施几何尚未补齐。地图面向课程原型，不能作为生产运行、风险结论或正式测绘依据。
- 尚未在实体手机及各 GPU 档位测得持续帧率。艺术差异保留在原站对照中，原作的田垄空间、彩色景观手绘密度和完整跨村落漫游仍有明显差异。裁切区真实山地与绘画符号服务同一紫金山业务线。
- [浏览器交互记录](../../../../_references/geological-expedition-atlas/evidence/global-mining-atlas/atlas-qa.json) · [独立构建引导与故障回退](../../../../_references/geological-expedition-atlas/evidence/global-mining-atlas/atlas-edge-qa.json)

本批停在紫金山纵向原型人工验收。正式页面接入、风险数据迁移与 Oculi Mundi 属于后续工作。
