# 全球矿业合规勘探图 · 业务完整性

验收基准为 `e1d1857` 的紫金山与 `c2ec2e4` 的收藏室。此次验收入口同时提供[勘探图](http://127.0.0.1:5211/reference/mining-atlas/)和[文献库](http://127.0.0.1:5211/documents?mode=research)。两者复用同一 Express 服务与同一隔离 PostgreSQL，正式 React 路由暂按现行工程运行。

## 数据环境与完整性

| 用途 | HTTP 与数据库 | 公开范围 |
| --- | --- | --- |
| 收藏室历史验收 | `4703`，隔离 PG `55432/zijin_atlas_preview`，公开 API 快照 | 31 |
| 紫金山样板历史入口 | Vite 原 `5211` → Express `3049`，隔离 PG `55461/postgres`，默认迁移和 34 条种子 | 8；另有 26 条草稿 |
| 本轮统一验收 | 两路同源 `5211` → Express `3051` → PG `55461/atlas_shared` | 31；从已核快照恢复，四项迁移均执行 |

核对本地 `.local/render-public-documents.json` 的完整 SHA-256 为 `478379542cbceccdb134d37fe59817f1d68b0e70793965d076408ddb2b2766b5`。31 份完整公开 API JSON 与历史 (4703) API 逐字段一致。默认种子库、旧收藏室验收库及生产库分别保留。

- 地图读数取同条件 `analytics` 分组或总量。证据索引使用同条件 `documents`，分页为 6 条。打开文献库会带上相同的查询参数，文献库保留自身的标准分页。
- 26 种真实查询核对 `analytics`、`documents` 与新增 `atlas/risk` 的结果数，覆盖所有地区、现有主题、来源类型、日期、关键词组合、分页、无数据及非法日期。31 条详情与列表逐字段一致，来源机构、公开链接与出处定位均保存在清册里。本轮数据核对针对快照与接口一致性，未逐一重做原先的源文献编辑审核。
- 导入工具 `backend/src/restoreAtlasSnapshot.ts` 专用于回环地址上的 `atlas_shared`。输入为本地已核快照与固定旧仓 JSON。各数据库独立保留，恢复与风险匹配可重复运行，不需要连接 Neon。

[逐条件验证报告](../../../../_references/geological-expedition-atlas/evidence/atlas-coverage/data-verification.json) · [31 条馆藏及来源清册](../../../../_references/geological-expedition-atlas/evidence/atlas-coverage/coverage-ledger.json) · [恢复匹配记录](../../../../_references/geological-expedition-atlas/evidence/atlas-coverage/restore-report.json)

## 地区完整性

公开标签从 API 动态读取，下面是本次 31 条的覆盖清单。东南亚中有单篇以印尼为对象的资料，目录仍保留其现行编目语义。塞尔维亚是有独立原始材料的实地踏勘入口，本次馆藏快照没有塞尔维亚编目文献。

| 馆藏地区 | 已发布 | 课程标签 | 地图入口 |
| --- | ---: | ---: | --- |
| 全球 | 12 | 12 | 全球法规与跨区域目录 |
| 三亚·海南 | 6 | 3 | 三亚代表点及原编目过滤 |
| 中国 | 5 | 5 | 中国代表点、地图国别选择及目录 |
| 欧洲 | 3 | 3 | 跨区域目录 |
| 北美 | 2 | 2 | 跨区域目录 |
| 海南自贸港 | 2 | 1 | 海南代表点及独立编目 |
| 东南亚 | 1 | 1 | 跨区域目录 |

全球总图增加 Natural Earth 1:110m 行政参考轮廓，支持滚轮与按钮缩放、拖拽、复位、悬停、图上选中及可键盘访问的选择框。行政参考层只负责地图探索。只有明确绑定的同名中国编目响应国家选择。其他国家选择后提供独立编目状态，无坐标的 API 新标签自动进入地区索引。地区选择不会把中国、三亚·海南和海南自贸港合并，也不会把欧洲等压缩为单个国家。[Natural Earth 数据条款](https://www.naturalearthdata.com/about/terms-of-use/)

## 风险字段、依据与迁移

- 以旧 Vue 固定提交 `06e241c051702d3d02b219ed16a640fe23a7c443` 的 `complianceDocs.json`、只读 SQLite `docs`、`useMapData.js` 与 `useRiskScoring.js` 为基线。31 条旧资料的风险等级、理由、适用区、日期、来源和评分输入在 JSON 与 SQLite 中一致。
- 用 `legacyId` 和来源 URL 匹配 26 条。旧 ID 1 另核对题名、发布主体与 2020-06-01 日期，使用国务院原文的已更正地址，对应 1 条。来源、地区或日期经编辑调整时分别保留旧值与现行编目值。4 条没有旧稿对应，显示未评估。旧稿中未进入当前发布快照的条目保留在迁移报告。
- 27 条历史课堂标签分布为高 9、中 16、低 2。理由来自旧 `analysisResult.riskReason`，标准、政策或公告是解读对象。旧资料没有企业风险审批人、信息置信度、暴露量、评级有效期，也没有证据表明原发布主体给出了该评级。
- 地图指数按有标签记录计算 `round(33 × (3×高 + 2×中 + 低)/有标签条数)`。无匹配记录返回空值，图例显示未评估。四维模型沿用法律 30%、财务 25%、运营 25%、声誉 20%。维度分别受旧风险标签、来源类型、分类词、业务环节及声誉关键词影响。可在证据详情检查维度值和旧理由。31 条冻结输入的计算输出逐项与原模型一致。
- `004_atlas_course_risk.sql` 新增历史标签表。`GET /api/v1/atlas/risk` 与现有馆藏 API 使用相同发布状态及筛选基础。`GET /api/v1/atlas/risk/:id` 只读已发布文献的有效关联。来源 URL 或发布日发生变更时，该旧标签自动退出查询及统计，等待重新核对。正式企业评级仍显示未评估。

[四维模型结果对照](../../../../_references/geological-expedition-atlas/evidence/atlas-coverage/course-model-parity.json) · [旧评分代码](https://github.com/Lain006/zjjinkuangye/blob/06e241c051702d3d02b219ed16a640fe23a7c443/src/composables/useRiskScoring.js) · [海南原文](https://app.www.gov.cn/govdata/gov/202006/01/459230/article.html)

## 跨境关系证据登记

| 图层类型 | 证据审核 | 当前实现 |
| --- | --- | --- |
| 实际运输航线 | 旧地图中国至巴西、南非、印尼、法国、澳大利亚五条线和关键地点采用常量及代表位置，未提供港口、运输记录、承运方、日期或轨迹 | 运输图层待真实证据 |
| 已核验跨境业务 | 紫金矿业在 2018-12-18 完成以 3.5 亿美元增资取得 RTB Bor 63% 股权。2018 年年报第 44 页“关键股权投资”及公司公告相符 | 中国代表位置至塞尔维亚波尔的股权投资线，按图例打开出处。箭头表达投资关系，端点为代表位置 |
| 教学示意 | 旧路线中的贸易主题可用于教材。CBAM 合规关系本身不能证明运输轨迹，其他旧坐标亦未作矿区确认 | 保留旧代码供复核。本批实际图层仅显示经核验的关联 |

[2018 年年报第 44 页](https://www.zijinmining.com/upload/file/2019/05/15/f4f97a694fb7431984ee2f562183ae16.pdf#page=45) · [投资完成公告](https://www.zijinmining.com/sustainable/esg-message-detail-118999.htm)

## 第二矿区与地形复用

塞尔维亚波尔的 **Veliki Krivelj 铜矿**复用 `AtlasSite`、现有 `loadGround`、`createAtlasScene`、色彩和定位。没有复制第二套渲染或镜头实现。新增的是场景目录、地理资产、三个取景位姿及证据。紫金山的资产和已验构图均保留。

- RESEERVE 矿产表给出代表点北纬 44.1236°、东经 22.1139°。区域裁切约 8.30 × 8.34 km。使用 Copernicus GLO-30 `N44_00_E022_00`、ESA WorldCover `N42E021`、OSM 道路及参考轮廓 `209984061`。展示用 320² 栅格、海拔 78–979 m，空间放大与紫金山同口径。
- 新场景同时提供塞尔维亚环境保护部 2026-09-08 供水项目环评范围公告与 2018 年投资公告。它们属于矿区原始来源，馆藏计数仍为 0。OSM 图斑是地图参考轮廓，无权属表达。
- [公开坐标原表](https://reseerve.eu/upload/content/87/d-6-1_reseerve-website-version_final_mr.pdf#page=136) · [主管部门公告](https://www.ekologija.gov.rs/oglasna-tabla/%D1%80%D0%B5%D1%88%D0%B5%D1%9A%D0%B5-%D0%BE-%D0%BF%D0%BE%D1%82%D1%80%D0%B5%D0%B1%D0%B8-%D0%BF%D1%80%D0%BE%D1%86%D0%B5%D0%BD%D0%B5-%D1%83%D1%82%D0%B8%D1%86%D0%B0%D1%98%D0%B0-zijin-copper-serbia/?pismo=lat) · [图斑记录](https://www.openstreetmap.org/way/209984061) · [栅格元数据](../../frontend/src/atlas/mining/assets/krivelj-metadata.json)

## 正式 `/map` 接入方案

1. 在发布决定前以本轮双入口验收统一数据库和授权。正式场景通过现有 React Router 懒加载 `MiningAtlas`，保留独立入口供回归。通过路由的搜索参数管理馆藏条件。沿用 `q/region/topic/sourceType/dateFrom/dateTo`，应用现有研究路由做文献与出处下钻。
2. 按应用现有迁移流程先部署只增表的迁移和兼容 API，再切 UI。风险导入需另行审批数据来源与匹配规则。历史课程源、正式风险评估、地图来源与运营边界各自存证，并沿用目前独立标识。课程快照恢复脚本有回环和库名防护，不能作为生产迁移器。
3. 以同一份正式批准的发布数据核对统计范围、筛选、页码、URL 深链和档案出处。检查行政区底图来源、可访问性、移动与无 WebGL 的回退。旧收藏室与紫金山按冻结提交分别做图像及流程回归。
4. 路由接入、生产数据库操作、确认的正式边界和线路、发布都按后续授权推进，未核实的企业风险与无运营证据的航线保持无值。

仍缺实际运输、经正式审定的风险评级及有效期、矿权与行政边界的正式权威层、更多实地地景、完整旧评分看板的地区雷达／环节热力页面。旧 `/map` 的资料筛选和地区读数此次补齐，完整旧 `/risk-model` 页面属于另一业务入口。

## 运行与验收记录

新建独立 `atlas_shared` 后，按 Node 24 运行 `backend/src/migrate.ts` 及 `backend/src/restoreAtlasSnapshot.ts <已核本地公开快照> <固定旧仓 complianceDocs.json>`。Express 使用隔离库。地图与文献库均从 `5211` 进入，Vite 代理指向 `http://127.0.0.1:3051`。已有的 4703 只作为历史对照，3049 辅助复核旧地图数据来源。

- 全项类型检查、ESLint、正式构建与独立预览构建通过。PostgreSQL 集成、输入模型等 4 个后端测试通过，覆盖无标签、标签查询、未发布隐藏、来源漂移回退，另有原发布与鉴权回归。
- Chrome 桌面 1440×900 与 390 CSS 像素触屏减动效模拟验证。桌面演练包括拖动缩放、国家选择、七个地区入口、国内三种编目的独立计数、组合筛选传给文献库、详情与权威出处、投资关系、第二矿区版画/水彩和未评估回退。桌面及移动 axe A/AA 均无发现。
- 本轮没有重新评定正式风险、修改正式 `/map`、启动 Oculi Mundi 或操作生产数据库。实体触屏和生产验收仍需后续阶段确认。

[地区选择、筛选及证据下钻录屏](../../../../_references/geological-expedition-atlas/evidence/atlas-coverage/coverage-walkthrough.mp4) · [桌面与移动交互记录](../../../../_references/geological-expedition-atlas/evidence/atlas-coverage/browser-verification.json) · [同条件文献库](../../../../_references/geological-expedition-atlas/evidence/atlas-coverage/library-same-filter.png) · [第二矿区实拍](../../../../_references/geological-expedition-atlas/evidence/atlas-coverage/krivelj-color.png)
