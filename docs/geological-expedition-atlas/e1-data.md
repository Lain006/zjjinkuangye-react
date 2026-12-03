# 证据研究室 · 编目、出处与下钻核验

2026-12-03，在隔离 PostgreSQL `127.0.0.1:55461/atlas_shared` 与 Express 3051 核对。31 篇公开馆藏中，30 篇具备本轮收录依据，形成 128 个不同研究词、145 条唯一文献—词关系。词频表示收录该词的不同公开文献数。[逐词目录、文献原始链接、关系依据与核验记录](../../../../_qa/atlas-e1/data-verification.json)

## 固定 Vue 基线的业务对照

核对对象是 `Lain006/zjjinkuangye@06e241c051702d3d02b219ed16a640fe23a7c443`。其固定 JSON 有 31 条记录、160 次关键词编目、149 个不同词，每篇内部没有重复词。Vue 还会读取浏览器本地编目增量。此类个人增量没有进入隔离馆藏的统一出处链。[固定旧数据](https://github.com/Lain006/zjjinkuangye/blob/06e241c051702d3d02b219ed16a640fe23a7c443/src/data/complianceDocs.json)

| 固定文件 | 原有能力 | E1 承接 |
| --- | --- | --- |
| `src/views/Keywords.vue` | 按数组元素累计词频，初选频次最高词；以 `keywords.includes` 筛选文献 | 默认展示按文献数排序的首词，用唯一文献 ID 下钻 |
| `src/views/Graph.vue` | 图与旁栏共用选中节点 | 同一研究空间选择关键词、文献与关系，按需展开手记 |
| `src/components/graph/KnowledgeGraph.vue` | ECharts 文献—关键词二部图、邻接强调、拖拽与缩放；按课程风险着色 | 关系类型沿用二部图，风险语义放回文献编目，空间图保留邻接探索 |
| `src/components/graph/GraphDetail.vue` | 关键词反查文献，文献展示摘要、阶段、风险、合规要点、来源与搜索链接 | 给出真实馆藏字段、关联词、依据与来源定位，开放现有阅读入口。课程建议保留在已有馆藏课程分析内 |
| `src/components/keywords/KeywordDashboard.vue` | 汇总当前词的资料量、业务环节、政策类别和高中低课程风险 | 保留选中词的文献数，文献按需提供旧课程环节、旧课程标签与现行政策类别 |
| `src/components/keywords/KeywordRelatedList.vue` | 对相关文献逐篇展开 | 研究图版对象、完整关联目录与正文使用同一组文献 ID |
| `src/stores/compliance.js` | Pinia 加载 JSON 与本地缓存，`graphData` 按文献的关键词逐一连边，`docsByKeyword` 反查 | PostgreSQL 提供可复核的关系集合，React 正常入口通过同源 Express 取数 |

## 收录规则与来源清单

迁移前的隔离 PostgreSQL 已有 `documents.legacy_id/source_url/publish_date/category` 及 `atlas_course_risk`。关键词、业务环节和经过研究室核验的关系此前没有结构化存储。第 005 次增量迁移加入身份记录、关系及公开视图。视图要求馆藏为已发布，并逐项匹配当前旧标识、来源 URL 和发布日期。源身份变更或文献撤回即从图与精确查询中退出。[迁移](../../backend/migrations/005_research_index.sql)

| 类型 | 来源与闸门 | 本批公开情况 |
| --- | --- | --- |
| 已核实的旧编目关系 `legacy-index` | 读取固定 Git blob，核对 SHA-256、原记录 ID、来源和日期；每条链接指向固定提交中该记录的 `keywords` 字段行 | 26 篇，131 条以旧索引为主要依据的边。支持的命题为“这条课程记录收录了此词”。业务环节也是历史编目维度 |
| 有定位的原文词 `source-index` | 对照下表网页中的正文或小节标题，逐项登记明确出现的词、短句与位置；按馆藏 ID、来源 URL 和日期绑定 | 6 篇，14 条边。与旧编目重叠的“跨境资金／旧 5”优先显示可定位的原文，同一篇计一次 |
| 正文自动提取的候选、待证推断 | 当前没有发布候选的接口或导入路径 | 未纳入研究图或目录计数 |
| 完成人工审核的关系 | 须有实际人员和审核依据；E1 本轮由开发代理对照来源，未收到人工内容签核 | 公开接口不签发人工审核状态 |
| 同文献关键词共现 | 两个词的文献 ID 集合求交，每篇计一次 | 有 285 对非空交集，可由清册逐篇复算。共现不推断因果、企业关系或政策冲突 |
| 文献引用 | 需要指明引用方、被引文献身份、版本及引文位置 | 固定 Vue 图无此类边。当前馆藏没有独立核验完毕的定向引用记录，公开引用边为零 |

旧标识 1 的国务院原文网址经前期核定更正，本轮复核发布主体与 2020-06-01 日期。旧标识 5 的课程日期为 2025-03-01，实际来源为 2025-03-13，由发布机关同题文件校正。其他已收录旧记录来源与日期相合。固定 Vue 旧 2、14、15、18 没有对应本次公开馆藏。旧 31 虽有 ID 与编目网址，其原版本尚未核实，现有摘录来自另一篇同主题新闻稿，故保留馆藏阅读、暂缓全部旧词和环节进入研究室。四条无旧 ID 的新馆藏只有原文词，旧业务环节及课程风险保留空值。[前次身份对照记录](mining-atlas-coverage.md)

| 馆藏记录 | 逐项核对的原文依据 | 原文词 |
| --- | --- | --- |
| `legacy-1` 海南自由贸易港建设总体方案 | 第二部分“制度设计”第三小节标题。[国务院原文](https://app.www.gov.cn/govdata/gov/202006/01/459230/article.html) | 跨境资金 |
| `legacy-5` 本外币一体化资金池试点 | 国家外汇管理局同题发布页首段，说明便利企业跨境资金统筹使用。[发布机关原文](https://www.safe.gov.cn/safe/2025/0313/25847.html) | 跨境资金 |
| `00f2aa77…` 三亚 CTC 政企对接座谈会 | 首段会议名称、副市长致辞段所列产业体系。[三亚市投资促进局原页](https://syipb.sanya.gov.cn/tzcjjsite/zyswj/202607/a43b92ed87604b95ae48cc78864830fd.shtml) | 跨境资金、资金集中运营、跨境结算 |
| `d6fc57e6…` 伴企扬帆出海 | “跳出‘资金外流’误区”小节第 2 段紫金案例。[三亚市投资促进局原页](https://syipb.sanya.gov.cn/tzcjjsite/ywq/202610/a5a79e110983405783d2221f5a829e6a.shtml) | 紫金矿业、海外运营中心、跨境资金、资金集中运营 |
| `86607266…` 紫金海南国际大企业总部 | 正文第 2 段对平台归属和总部职能的表述。[三亚市投资促进局原页](https://syipb.sanya.gov.cn/tzcjjsite/zyswj/202608/a6cd984629d14f2db2d6eedf39e71475.shtml) | 紫金矿业、跨境矿产贸易、全球资金结算 |
| `7e57b9ce…` 海南省分局赴三亚市调研 | 正文第 2 段记录走访及政策调研事项。[国家外汇管理局海南省分局原文](https://www.safe.gov.cn/hainan/2026/0506/2372.html) | 跨境贸易、投融资便利化 |

这些登记仅指文献标引及原文用语。历史风险等级源于课程编目，缺乏企业级评估或发布机关评级所需的依据。正式阅读使用馆藏自身的 `summary`、`excerpt` 和 `evidenceLocator`；空摘要与真摘录保留原来各自的含义。[原文登记表](../../backend/data/research-passages.json)

## 查询与验收

- `GET /api/v1/research` 单次数据库读取产生研究文献及其具名关系。同一快照内按 `(document_id, term)` 唯一键计数。默认“跨境资金”5 篇，“紫金矿业”4 篇，“资金集中运营”3 篇。“跨境资金”与“资金集中运营”有 3 篇共同馆藏。
- 精确下钻 `GET /api/v1/documents?keyword=...` 与 `GET /api/v1/analytics?keyword=...` 共用已发布关系视图。地区、类别、日期、排序、分页可继续叠加。原来的 `q` 保留自由文本搜索含义。[Express 查询实现](../../backend/src/documents.ts)
- 对 128 个词分别比较固定 Vue 和原文章节得到的预期文献 ID、PostgreSQL 关系与 HTTP 的索引计数、完整目录、地区/类别分面、月度统计及日期＋地区组合。31 篇详情逐字段比较，公开词全部 8,128 个两两组合复算交集，空结果和跨页查询通过。总计 418 次 API 读取。[完整验收清册](../../../../_qa/atlas-e1/data-verification.json)
- 在另一个本地库 `atlas_five_spaces_qa` 的临时 schema 运行 API 与模型测试，共 4 项通过。E1 用例覆盖空索引、重复边主键拒绝、草稿隔离、发布日期漂移、归档撤回及重发布。隔离馆藏连续两次构建索引均为 145 边。[测试](../../backend/test/api.test.ts)

## 本地复验

在本工作树、已运行的本机隔离 PostgreSQL 上，以项目 Node 24 运行。重建命令核对固定 Git 对象及哈希，仅允许回环端口 55461 的 `atlas_shared`。导入只刷新 E1 派生索引表，整个事务成功后才替换旧索引。

```powershell
$nodeExe = '../../zjjinkuangye-react/.local/node24/package/bin/node.exe'
$env:DATABASE_URL = 'postgresql://postgres@127.0.0.1:55461/atlas_shared'
& $nodeExe backend/src/migrate.ts
& $nodeExe backend/src/indexResearch.ts ../../zjjinkuangye-github
& $nodeExe backend/test/verifyResearch.mjs ../../zjjinkuangye-github ../../_qa/atlas-e1/data-verification.json
```

服务沿用[本机一体启动脚本](../../frontend/reference/expedition-journal/start-local.ps1)与现有 3051 端口。验收脚本只读固定 Vue、隔离数据库和本地 HTTP，最后写出指定 JSON 文件。
