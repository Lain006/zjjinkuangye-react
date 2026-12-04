# Geological Expedition Atlas · 参考实现映射

## 五站冻结映射

| 现行空间 | 已核验机制与收尾落点 |
|---|---|
| I 图鉴收藏室 | Chronoscape 的可操作书脊、折页与目录继续共用馆藏。Oculi Mundi 的连续查阅路径保留地区、矿脉、研究词和管理卷宗的返回现场。 |
| II 全球勘探图 | 八处地景复用 Chartogne-Taillet 式地形显影、版画留白及有限图例。各矿区在同一场地完成区域测绘、近地版画和水彩显色。[R3 图版与测绘依据](map-r3.md) |
| III 证据矿脉图 | 沿用科学剖面和冻结的矿纹动画。主题图例与课程分类、业务环节的明细在需要时展开，日期和地区下钻分别回收藏室和地图。 |
| IV 证据研究室 | Oculi Mundi 式手稿聚焦与词表、Heron AI 的局部标注、Illoca 的可逆显影继续服务同一篇、同一段证据。`/copilot` 与旧报告入口进入透镜原有工作台。 |
| V 档案编目室 | [Mosby's Files 的叠夹、底铰链与同卷换页](registry-a1-mosby.md)和既有后台会话、导入、审计继续使用。来源笺核验，发布与 AI 授权折页按当前版次操作。首页第五件直达；`/admin` 恢复原件。 |

复用许可沿用原记录。最终交付的[功能清单与课堂对照](final-space-inventory.md)及[浏览器验收](final-closeout.md)优先于下方历史分期设想。历史源码和依据保留备查。

## 分期研究原表

经核对，旧仓 `06e241c051702d3d02b219ed16a640fe23a7c443` 的 `src/router/index.js` 声明 15 条路由，包含重定向 `/dashboard`。下表另外列出独立采矿展厅。业务实现的旧交互与字段详见[业务迁移核对](library-and-business.md)。此表规定每个模块的后续设计和验收，正式页面按批授权。

| 业务入口 | 主参考与具体场景 | 对应可复用能力 | 本站独立创作 | 真实业务源 | 艺术与交互验收 |
|---|---|---|---|---|---|
| 正式首页 `/` | Explorer’s Journal 的折页、海岸版画和实体物件 | [连续轨道与输入](h1-r1.md)、[手记图版](journal.md) | 五空间 I–V，第三件用既有岩层剖切标本进入证据矿脉剖面 | [正式五空间注册表](../../frontend/src/expeditionJournal/spaces.ts) | [连续巡览、端点、输入与旧链接](five-spaces.md) |
| `/library` 文献库 | Chronoscape 柜格、翻书、折页与 Oculi 研究入口 | Room 藏书柜、曲纸与折页。已有 Atlas 模式 | 延续冻结站点的七册、出处和馆藏生态 | React `/documents`、`/documents/:id` 与公开文献 API | 对照 `c2ec2e4` 的取册、翻页、归合、直链与键盘链路 |
| 第四站 `/research` · 兼容 `/keywords` | [Collection Cluster 的独立位姿与近层聚焦](e1-references.md)、Humboldt 科学图版 | D3 布局、碰撞、节点拖动和镜头缩放，手记全站动效与直接取阅 | 同一幅动态证据手稿内选词、查看原始编目依据并阅读原文 | [旧 Vue 与正式文献、关键词来源及独立文献计数](e1-data.md) | 实际关键词→文献证据→直达正文与返回，可重开原有筛选和选中条目 |
| `/about` 项目介绍 | Oculi 制作过程与措辞层级 | Gallery 图文详情（待验） | 图鉴序言、项目方法、版本和数据边界 | 项目文档、实际数据覆盖、公开 API | 署名、局限及计算口径可读可回查 |
| `/analytics` 数据分析 | Berghaus、Aspen 与 USGS 的科学剖面图版 | Atlas Shell、Terrain 刻线、V1 矿脉比例、显影与流光 | 单一证据矿脉剖面，折叠完整图例，保留所选主题下钻 | `/api/v1/analytics` 与同条件文献目录 | [D1 图版来源](survey-observatory.md)；[旧时间入口归收藏室、地区入口归风险地图](five-spaces.md) |
| `/dashboard` 风险大屏 | Chartogne 的俯视测绘总图 | Terrain 数据层及读数 | 广角风险分布、时间和环节读数 | 旧 `/analysis?view=screen` 和 `Dashboard.vue`。React 等价风险字段待恢复 | 旧地址到正确视图，断言 KPI 与同条件列表一致 |
| `/guide` 出海向导 | Chartogne 地图及标记。Chronoscape 折叠资料辅助 | Terrain 测绘投影、Room 折页 | 八个真实环节、核查单与出海路径 | 旧 `Guide.vue` 与 compliance 数据，正式环节关系待对齐 | 各站可从地图与列表到达，证据不足如实显示 |
| `/search` 智能检索 | Oculi Research 筛选及详情 | Gallery URL、筛选、焦点返回（待验） | 中文查询语义、出处摘录、相关性提示 | 发布文献 API 与现有筛选。旧 `useComplianceSearch` 作行为对照 | 深链与历史恢复筛选，键盘可查至原文 |
| `/graph` 旧知识图谱 | [Palladio 双维关联、D3 与 Collection Cluster](e1-references.md) | 与第四站 `/research` 共享同一空间与状态 | 共现按同一已发布文献去重，按需浏览关系或选中墨线看依据 | [文献—关键词关系与验证口径](e1-data.md) | 历史入口可用，图版节点、完整关系与同条件目录逐项核对 |
| `/map` 风险地图 | Chartogne 总图、地块显影、区域落地与完整设色 | 已通过 React Router 懒载接入 Expedition Atlas Shell。八处矿区共用 Terrain、测绘和镜头 | 历史课程风险、来源图版和股权关系分区显示，运输航线与正式企业评估分别报告未知状态 | [正式路由验收](mining-map-route.md)。地图和文献库读同一已发布馆藏。矿区原始材料独立登记 | 相同筛选计数同步，风险与原始资料分开，地图／文献双向下钻。深链、历史、移动、无 WebGL 和资源释放实测 |
| `/risk-model` 风险评分 | Chronoscape 仪器读数与 Oculi 研究台 | Room 仪器位姿。Gallery 表格及读数筛选（待验） | 四维刻度、权重、热矩阵、缺项与因子说明 | 旧 `useRiskScoring.js` 四维课程模型。正式输入来自核证资料 | 分值可复算，说明缺值，保留可见的模型定义 |
| `/intake` AI 录入 | Oculi 研究详情的图文并置 | Gallery 详情与筛选（待验） | 原文定位、草稿校验、人工核验和来源状态 | `/api/v1/admin/intake`，受保护草稿及发布流程。旧 `useLocalExtract` 供行为核对 | 错误可就地恢复，草稿、发布与出处状态明确 |
| 第五站 A1 独立编目室 `/reference/field-registry/` | [Mosby's Files 底铰叠夹、纸签、跨卷与归位](registry-a1-mosby.md)，Letterform 工作桌及 Transkribus 核对单 | 固定版本 Codrops 悬停识别及内笺展开几何、既有 Atlas 色令、图版和暂停偏好 | 群岛附图、独立来源笺、卷内授权状态及测试卷回执 | [真实隔离库六件、只读字段与独立测试库](registry-a1-data.md)。正式管理仍走既有权限、导入、发布与审计 | [可操作样板、许可和验收材料](registry-a1.md)。桌面和手机核对开合、连续换卷、直接操作及写失败反馈 |
| 第五站 A2 管理编目室 `/registry` | 已验 A1 卷宗和 Transkribus 式同页出处核对 | 原管理会话、管理 API、导入解析、事务审计及研究词证据 | 保持封面、卷签、内外卷切换；核验表按来源版本登记 | 已授权管理文献；独立测试库运行，AI 原授权只读 | [A2 业务验收](registry-a2.md) |
| `/admin` 维护台 | Oculi Research 的目录密度和可追踪选择 | Gallery 表格、URL 与筛选（待验） | 登录、编目队列、导入、发布、归档、审计 | 现有 admin API、PostgreSQL 和会话鉴权 | 真实维护闭环、批次失败处理、移动端列和长文本可用 |
| `/report` 报告中心 | Chronoscape 成册阅读与 Oculi 学术目录 | Room 翻阅。Gallery 筛选（待验） | 调查报告、范围、计算时间与导出模板 | 旧 `Report.vue` / `useReportExport`。正式基于同条件文献和统计 | 报告正文、导出与列表在同范围下口径一致 |
| 合规智能体 · 独立实验 `/reference/evidence-lens/` | [Heron 专业对象批注](e2-heron.md)、[Illoca 可逆描图层](e2-illoca.md) | 直接导入站点授权的拖框几何，沿用手记 1.85× 取样与收藏室纸张，接共享 Atlas 色令 | 同一原句在玻璃、朱批、跨件配准和对读稿间流转，区分同段多出处 | PostgreSQL 馆藏编目、带定位的原段、实际命中与材料缺口 | [E2-R 复用登记与验收](e2r.md)。模型未启用，等待人工验收 |
| 归档 · `b8b7c0e` `/reference/agent-e2/`（矿地考证台人工否决） | [Heron 图纸圈选及批注](e2-heron.md)、[Illoca 可逆镜头与描图纸](e2-illoca.md) | Animorio 站点授权的 `drag` 几何、Three Raycaster/AnimationMixer、冻结 Terrain 双遍制版与 E1 的直接阅读 | 紫金山真实图幅、三类测点、按研究动作显影并在查询中保留取样起点 | [真实馆藏查询](e2-research.md)，沿用 `/research` 和 `/documents` API 的编目词、文献、出处及共现 | [E2 同视口对照、源码复用与业务复验](e2.md)。保留检查点和诊断，新的人工验收入口见上一行 |
| 独立采矿展厅（归档） | 《地表之下》教学工序交互 | 既有独立展厅、单文件及源码留存 | 正式首页撤下第六站，原展位书签接到全球勘探图 | 正式地图的真实矿区与独立教学展厅各有来源 | 集成与优化任务取消；保留[原展厅](../../frontend/reference/expedition-home/exhibits/beneath-the-surface.html) |

## 共享能力入口

| 能力 | 当前入口 | 接入边界 |
|---|---|---|
| Room Engine | `frontend/src/atlas/AtlasRoom.tsx`、`RoomScene.tsx`、`PaperTurn.tsx`、`Foldout.tsx`、`chronoscape/` | 继承 `c2ec2e4` 的受保护实现及其许可。使用[第一站对照与声明](station-01-final.md)验收。 |
| Terrain Engine | `frontend/src/atlas/terrain/index.ts`、[地理地景原型](global-mining-atlas.md)、[第一版机制](station-02-chartogne.md) | 正式 `/map` 沿用 Atlas Shell、共用查询与全站动效状态。地形、测绘和镜头按场景描述符组合。 |
| Gallery Engine | [手记轨道](../../frontend/src/expeditionMotion/orbit.ts)、[正式五空间](../../frontend/src/expeditionJournal/spaces.ts)、[历史 H1](../../frontend/src/expeditionHome/gallery/GalleryEngine.ts) | 正式手记沿用 R1 校准的轨道与输入。H1 的六空间注册表仅供独立原型对照。[Oculi 运行证据](../h1-oculi-research.md) |

原路线与组件可迁移性均须服从[项目总纲的 P0 约束](../../AGENTS.md#p0-全站强制艺术约束)。

## E2-F 证据透镜

920eb41 为排字、光学和图版基线。Animorio 许可允许站点使用，对原动画、代码合集和模板再分发设限，未取得公开组件源码的单独授权。本轮 selection.ts 使用矩形投影区间交集和方向向量独立实现；此前适配的来源记录归入历史版本。公开仓库若连同历史提交分发，仍需另行复核历史对象。回归共享 atlas-theme、E1-R 编目索引与 PostgreSQL 查询；Google REST 接入和验收状态见 [E2-F](e2f.md) 与 [Animorio 官方许可](https://animorio.com/en/license/)。

### E2-Final

复用 eb5ada3 的 Groq 对读稿、黄铜透镜、纸张排字、朱砂引线和 Atlas Tokens。第四站入口默认全馆，也承接显式研究词、词对及文献范围，限域时可回到全馆检索。/copilot 兼容旧入口。检索增加公开 PostgreSQL 目录全量扫描和中文短语召回，E1-R 的真实关系继续保留，模型引用只绑定已定位、获准发送的摘录。[最终验收](e2f.md#e2-final-验收)
