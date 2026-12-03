# E2 馆藏查询与免费模型条件

## 实验使用的馆藏

2026 年 12 月 3 日，直接向本机 Express 的 `127.0.0.1:3051/api/v1` 发起只读 GET。它服务既有本地 PostgreSQL 馆藏 `atlas_shared`（端口 55461）。实验离线演示需要这两个本地服务，无需外部网络或模型密钥；原始出版机构链接需联网查阅。

| 入口 | 数据含义 | 样板如何使用 |
| --- | --- | --- |
| `GET /research`，`backend/src/research.ts# getResearchIndex` | 30 篇带词表的公开文献，128 个词，145 条有依据、位置和来源的编目关联。其中 14 条为核过原文的索引，131 条为历史课程编目。 | 解析研究词、已核别名；按同一文献 ID 取证据；精确匹配边时保留 `kind/basis/locator/sourceUrl`。同篇共现只能说明两词标记了同一篇。 |
| `GET /documents`，`backend/src/documents.ts# listDocuments` | 31 篇公开馆藏。精确词走发布边；主题走收藏室分类；全文条件按空格分词，所有片段都须命中标题、摘要、摘录、分析、来源、地区、类别或主题的组合字段。 | 统一使用服务端命中的文献及总数。无词表的第 31 篇也能通过全文或主题找到。`q` 检索的是入库字段，未收录的整部原著正文不在搜索范围内。 |
| `GET /documents/:id`，`frontend/src/Documents.tsx# DeskRecord` | 文献正文摘录、原出处、证据位置和馆藏分析。 | 经 `/documents?catalog=1&record=<id>` 直接展开正文。页内保留图鉴目录与独立文献页。既有 `researchReturn` 验证只接受本站 `/research` 与其查询串。 |
| `frontend/src/api.ts# useApi`、`evidenceChamber/termIndex.ts` | 原请求取消、错误、重试及词语标准化、别名核对。 | 实验沿用原接口和馆藏范围。`agentE2/research.ts` 只将输入解析为精确词、精确主题或全文参数，另生成直接阅读地址。部分别名只按输入做全文查询，避免把截断的名称当作准确关联。 |

逐词查询比对了 128 个词在目录和研究索引两侧的全部文献 ID，并检查每条命中边的依据、位置、出处及回程参数。“跨境资金”有 5 篇，与“资金集中运营”共同命中 3 篇。另核对全角 `ＣＢＡＭ`、中文别名、各主题、无命中词及来源机构查询。“三亚市投资促进局”按馆藏全文命中 3 篇。非法分页返回 HTTP 400，切换请求时取消原请求返回 `AbortError`。[实测清册](../../../../_qa/atlas-e2/research/api.json)

本机 Edge 的业务专项覆盖直接查询、以键盘展开文献、刷新恢复定位、阅读冻结馆藏正文、退回原证据条及从同篇编目继续检索。临时拦截两类读取并返回 HTTP 503，点击重试后重新取到真实数据。另在 320px 和 390px 触屏模拟中从矿区图例触发查询；减少动态时可使用同一入口。直接进入 `?q=跨境资金` 时结果页没有创建画布。[可复跑检查](../../tests/agent-e2/check.cjs) · [浏览器记录](../../../../_qa/atlas-e2/research/browser.json)

以 Node 24 在工作树根目录执行 `node tests/agent-e2/check.cjs`。运行时需要本机 5262 的预览、3051 的现有馆藏服务和 Edge。可用 `PLAYWRIGHT_CHANNEL=chrome` 选择已安装的 Chrome。第一个位置参数可指定输出 JSON 路径。

## Gemini 免费服务核验

核验日期为 2026 年 12 月 3 日。业务样板仅查询已发布馆藏，网络请求固定发往本机馆藏服务。没有生成推断、自动合规判断或付费模型回退。

| 问题 | Google 官方所列条件 | 对本实验的影响 |
| --- | --- | --- |
| 有哪些文本候选？ | Stable 型号 `gemini-3.1-flash-lite`、`gemini-3.5-flash-lite` 均支持文本输出，其 Standard 价目表列出免费层输入与输出免费。[3.1 型号](https://aistudio.google.com/docs/models/gemini-3.1-flash-lite) · [3.5 型号](https://aistudio.google.com/docs/models/gemini-3.5-flash-lite) · [官方价目](https://aistudio.google.com/docs/pricing#gemini-3.5-flash-lite) | 后续可选一个明确的稳定模型。免费文本资格不覆盖这两个型号的 API Google Search Grounding。引证来源继续由本地 PostgreSQL 提供。 |
| 谁能使用？ | 要求符合 18 岁及以上、地区和服务条款；Free 需要有效项目或相应试用，部分项目需手机验证。教育或组织账号还可能受管理员策略限制。[服务条款](https://aistudio.google.com/docs/terms#age-requirements) · [计费层资格](https://aistudio.google.com/docs/billing#about-billing) · [访问排障](https://aistudio.google.com/docs/troubleshoot-ai-studio) | 本次未访问用户账号、账单、密钥或验证流程。个人与项目资格未知。 |
| 哪些地区？ | 官方名单列出新加坡和越南，未列中国大陆。API 客户端只可向可用地区提供服务；向欧洲经济区、瑞士、英国用户提供客户端时，附加条款要求使用付费服务。[可用地区](https://aistudio.google.com/docs/available-regions) · [使用限制](https://aistudio.google.com/docs/terms#use-restrictions) | 机器时区、代理位置或未来服务器选区均不足以证明用户和使用场景符合资格。 |
| 免费额度是多少？ | 标准请求按项目计算，每分钟请求数与输入 token 数、每日请求数任一达到上限都会受限。每日请求额度按太平洋时间午夜重置。Google 指定在 AI Studio 查看对应项目和模型的现行额度，且实际容量可能变化。[速率限制](https://aistudio.google.com/docs/rate-limits#current-rate-limits) · [项目额度页](https://aistudio.google.com/rate-limit) | 两款文本模型均未做该账户下的实调，三项额度没有实测数值。上下文长度、付费层额度或 Batch 排队 token 上限均不能替代免费实时调用配额。 |
| 能提交什么材料？ | 免费服务条款说明 Google 可能使用输入和输出来改进产品，可能涉及人工审阅，另有指定地区的条款差异。[免费服务数据条款](https://aistudio.google.com/docs/terms#data-use-unpaid) | 后续若开通，只提交适合该服务的公开材料。密钥保持后端环境变量，遇到未授权、无额度或超限时继续提供本地检索。 |

本轮没有启用模型或外部适配器。实际接入前仍需以目标项目的 Free 状态、具体模型额度及允许服务的地区为准。
