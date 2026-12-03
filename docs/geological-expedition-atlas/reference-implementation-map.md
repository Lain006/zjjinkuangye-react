# Geological Expedition Atlas · 参考实现映射

经核对，旧仓 `06e241c051702d3d02b219ed16a640fe23a7c443` 的 `src/router/index.js` 声明 15 条路由，包含重定向 `/dashboard`。下表另外列出独立采矿展厅。业务实现的旧交互与字段详见[业务迁移核对](library-and-business.md)。此表规定每个模块的后续设计和验收，正式页面按批授权。

| 业务入口 | 主参考与具体场景 | 对应可复用能力 | 本站独立创作 | 真实业务源 | 艺术与交互验收 |
|---|---|---|---|---|---|
| 正式首页 `/` 及独立实验入口 | Explorer’s Journal，继承 Oculi Mundi 的空间轨道、Chartogne 的刻线显色与 Chronoscape 的实体取阅 | [连续轨道与输入](h1-r1.md)、[手记图版与六空间](journal.md) | 已验收手记原样进入正式构建，折页、全球海岸、五矿测点及六空间共用同一组件 | [真实业务注册表](../../frontend/src/expeditionHome/gallery/spaces.ts)。七主题由收藏室承接 | 抚阳阶段性人工验收手记，正式构建与 5233 对照见[第四站](survey-observatory.md) |
| `/library` 文献库 | Chronoscape 柜格、翻书、折页与 Oculi 研究入口 | Room 藏书柜、曲纸与折页。已有 Atlas 模式 | 延续冻结站点的七册、出处和馆藏生态 | React `/documents`、`/documents/:id` 与公开文献 API | 对照 `c2ec2e4` 的取册、翻页、归合、直链与键盘链路 |
| `/keywords` 关键词 | Oculi 研究模式的索引与可筛选表单 | Gallery 模式、筛选和状态（待验） | 中文词条、词频口径和原文标注 | 旧 `Keywords.vue` 和 compliance 数据。React 结构化词条待恢复 | 可按词复核计数与出处，空结果可回到有效索引 |
| `/about` 项目介绍 | Oculi 制作过程与措辞层级 | Gallery 图文详情（待验） | 图鉴序言、项目方法、版本和数据边界 | 项目文档、实际数据覆盖、公开 API | 署名、局限及计算口径可读可回查 |
| `/analytics` 数据分析 | Berghaus 科学图鉴、Aspen 剖面、USGS Downieville 与 Chartogne 设色 | Atlas Shell、Terrain 刻线、V1 矿脉比例和流光状态 | D0 测绘图版与底部索引，D1 证据矿脉剖面。年代与浮雕地球仪沿用原展品 | `/api/v1/analytics` 与同条件文献目录 | 键盘、触屏、暂停、返回及 SVG 全分辨率。证据见 [第四站 D0–D1](survey-observatory.md) |
| `/dashboard` 风险大屏 | Chartogne 的俯视测绘总图 | Terrain 数据层及读数 | 广角风险分布、时间和环节读数 | 旧 `/analysis?view=screen` 和 `Dashboard.vue`。React 等价风险字段待恢复 | 旧地址到正确视图，断言 KPI 与同条件列表一致 |
| `/guide` 出海向导 | Chartogne 地图及标记。Chronoscape 折叠资料辅助 | Terrain 测绘投影、Room 折页 | 八个真实环节、核查单与出海路径 | 旧 `Guide.vue` 与 compliance 数据，正式环节关系待对齐 | 各站可从地图与列表到达，证据不足如实显示 |
| `/search` 智能检索 | Oculi Research 筛选及详情 | Gallery URL、筛选、焦点返回（待验） | 中文查询语义、出处摘录、相关性提示 | 发布文献 API 与现有筛选。旧 `useComplianceSearch` 作行为对照 | 深链与历史恢复筛选，键盘可查至原文 |
| `/graph` 知识图谱 | Oculi 空间聚焦与稳定研究目录 | Gallery 空间聚焦、详情（待验） | 节点关系、来源证据、边的解释与列表 | 旧 `Graph.vue`。正式关系从稳定 ID、核验分类和业务关联派生 | 选中边能解释来源，同一关系可在列表查到 |
| `/map` 风险地图 | Chartogne 总图、地块显影、区域落地与完整设色 | 已通过 React Router 懒载接入 Expedition Atlas Shell。五处冻结地景共用 Terrain、测绘和镜头 | 历史课程风险、来源图版和股权关系分区显示，运输航线与正式企业评估分别报告未知状态 | [正式路由验收](mining-map-route.md)。地图和文献库读同一已发布馆藏。矿区原始材料独立登记 | 相同筛选计数同步，风险与原始资料分开，地图／文献双向下钻。深链、历史、移动、无 WebGL 和资源释放实测 |
| `/risk-model` 风险评分 | Chronoscape 仪器读数与 Oculi 研究台 | Room 仪器位姿。Gallery 表格及读数筛选（待验） | 四维刻度、权重、热矩阵、缺项与因子说明 | 旧 `useRiskScoring.js` 四维课程模型。正式输入来自核证资料 | 分值可复算，说明缺值，保留可见的模型定义 |
| `/intake` AI 录入 | Oculi 研究详情的图文并置 | Gallery 详情与筛选（待验） | 原文定位、草稿校验、人工核验和来源状态 | `/api/v1/admin/intake`，受保护草稿及发布流程。旧 `useLocalExtract` 供行为核对 | 错误可就地恢复，草稿、发布与出处状态明确 |
| `/admin` 维护台 | Oculi Research 的目录密度和可追踪选择 | Gallery 表格、URL 与筛选（待验） | 登录、编目队列、导入、发布、归档、审计 | 现有 admin API、PostgreSQL 和会话鉴权 | 真实维护闭环、批次失败处理、移动端列和长文本可用 |
| `/report` 报告中心 | Chronoscape 成册阅读与 Oculi 学术目录 | Room 翻阅。Gallery 筛选（待验） | 调查报告、范围、计算时间与导出模板 | 旧 `Report.vue` / `useReportExport`。正式基于同条件文献和统计 | 报告正文、导出与列表在同范围下口径一致 |
| `/copilot` 合规智能体 | Oculi 研究详情与来源导航 | Gallery 稳定详情、历史状态（待验） | 调查记录、查证链、引文、撤销和错误 | 旧 `useComplianceReasoning`、`useSemanticSearch`。正式检索走发布证据 | 每条结论可回出处，证据不足与取消状态可读 |
| 独立采矿展厅 | Chartogne 图纸到地景。《地表之下》工序交互 | Terrain 相机、地表锚点。Room 视角接管可借鉴 | 矿场地貌、开挖、装载、运输、颚破、带运、标本 | 既有展品工序状态机和教学数据，矿区 DEM 另登记来源 | 同视口连续交接，单步、手动接管、复位、键盘与画质达到既有展品下限 |

## 共享能力入口

| 能力 | 当前入口 | 接入边界 |
|---|---|---|
| Room Engine | `frontend/src/atlas/AtlasRoom.tsx`、`RoomScene.tsx`、`PaperTurn.tsx`、`Foldout.tsx`、`chronoscape/` | 继承 `c2ec2e4` 的受保护实现及其许可。使用[第一站对照与声明](station-01-final.md)验收。 |
| Terrain Engine | `frontend/src/atlas/terrain/index.ts`、[地理地景原型](global-mining-atlas.md)、[第一版机制](station-02-chartogne.md) | 首先服务 `/map`。地形、测绘和镜头按场景描述符组合。首页、出海向导、风险大屏与采矿展厅按各自业务复用。正式 `/map` 已沿用 Atlas Shell、共用查询与全站动效状态。独立实验入口保留对照。 |
| Gallery Engine | [引擎](../../frontend/src/expeditionHome/gallery/GalleryEngine.ts) · [六空间注册表](../../frontend/src/expeditionHome/gallery/spaces.ts) | H1 已用于物件投影、巡览、聚焦及路由交接。其他模块的空间排布、研究模式和内容口径须在对应业务批次验证。[Oculi 运行证据](../h1-oculi-research.md) |

原路线与组件可迁移性均须服从[项目总纲的 P0 约束](../../AGENTS.md#p0-全站强制艺术约束)。
