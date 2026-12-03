# E2-F · 证据透镜接入与验收

2026-12-03。艺术基线为 `920eb41`。本机联合预览位于 [证据透镜](http://127.0.0.1:5284/reference/evidence-lens/)；同源的馆藏正文可快捷返回。第四站正式入口待真实模型及业务验收后开放。当前可直接验收公开馆藏检索、透镜、对读、稿件和返回。

## E2-Final 验收

- 本机只读 PostgreSQL 馆藏 31 篇。按各篇标题构造自然语言问题逐一验收，31/31 命中。无研究词索引的印尼镍矿路线图用口语问题另验。题词、别名和共现继续使用原索引，标题、摘要、摘录、来源、地区、主题和分类从全量公开目录参与召回。当前数据库没有完整原文正文列。
- 最初本机授权清单含 14 篇公开记录，经逐项复核后更新为 27 篇。[补充授权清册与镍矿路线图验收](e2f-evidence-authorization.md)全馆召回与外发证据是两个环节。馆藏只在模型上下文中使用获准、带出处的摘录与原文索引。同义词扩展用于发现材料，引用仍需要直接证据。
- 用 GPT-OSS 实测资金政策事实问答、同一文献两轮追问、海外运营中心公开资料总结，以及 CBAM 过渡期和海南自贸港资金安排的跨主题对比。对比稿依次定位欧盟和海南两类原段。两用物项广义政策题得到资料不足，无关问题在本地无证据时退回。对比初次回复触发引用拒绝，使用 GPT-OSS 严格 JSON 输出及逐条去重后复测通过。
- 旧“提问频率已达上限”由本站每分钟 2 次生成计数触发，上游 HTTP 429 使用独立状态。本站每来源每分钟上限改为 6 次，入口每分钟 20 次，生成并发 2 次，持久化日上限默认 20 次（UTC），保留经核验免费组织及固定模型的约束。沿用当天同一个 SQLite 账本，用 17 次验收限额实测达到上限，降级后继续检索、打开正文并返回。验收后预览恢复默认 20 次。无结果和未到生成步骤的检索不占用模型调用额度。
- 第四站正式入口随标准构建开放，默认全馆，显式词、词对和文献深链接保留原范围。录屏与机器记录在本机 _qa/atlas-e2f/e2-final-*。

## 来源一致性收尾

2026-12-03，原编目 ESDM 英文路径直连返回 HTTP 404。复核 ESDM 新闻档案、矿产与煤炭总局、政策法规库，以及 Bappenas、印尼工业部门公开资料，未确认与旧题名和年份范围对应的官方原件。Bappenas 的镍工业脱碳路线图及工业部门的 2015—2035 全国工业总体计划属于不同文献。[Bappenas 出版目录](https://www.bappenas.go.id/datapublikasishow?page=3&q=Policy+Paper) · [印尼工业部门公开材料](https://bbspjppi.kemenperin.go.id/unduh/27194#page=66)

- `esdm-press-418-2024` 单独发布至本机馆藏，正式题名为 *Hilirisasi Nikel Hasilkan Nilai Tambah Industri Baterai Kendaraan Listrik*，发布日期 2024-08-05，定位为 418.Pers/04/SJI/2024 正文首段。模型本机白名单用该 ID 替换 legacy-31，仍为 27 篇。[ESDM 官网新闻稿](https://www.esdm.go.id/id/media-center/arsip-berita/hilirisasi-nikel-hasilkan-nilai-tambah-industri-baterai-kendaraan-listrik)
- `legacy-31` 保存于编目后台的待核验草稿，旧 URL 仅为查找线索；清空未经核实的发布日期及新闻稿摘录、引文地址、位置。公开目录仍为 31 篇，4 篇授权待核的公开资料继续可人工阅读。种子已同步。已有隔离库通过 `node backend/src/splitLocalNickelSource.ts` 执行一次性有审计拆分，脚本仅连接本机 55461 的 atlas_shared。复跑未重复写入。
- 轻量复查其余 30 篇的馆藏题名、来源链接、摘录及定位。十篇记录使用不同的编目链接和证据链接，界面已分别标示。简表登记值得修订的范围或定位问题。此次没有重新逐条确认原站仍维持相同版本。

| 条目 | 待复核事项 |
|---|---|
| legacy-3 海南加工增值 | 题名写“超过30%”，征管公告第二条为“达到或超过30%”，另有适用主体、料件与流向条件。[官方公告](https://cws.mofcom.gov.cn/swcjzc/art/2025/art_aed05e0d9ef34930ad1ccfaffb7baac5.html) |
| legacy-17 UFLPA | 议题题名、CBP 概览和 DHS 执行策略分别标注。原句可在 DHS PDF 标印第 5 页的 Enforcement of the UFLPA Rebuttable Presumption 核对，现存定位写 Executive Summary，需要改精。 [DHS 原件](https://www.dhs.gov/sites/default/files/2023-08/23_0728_plcy_uflpa-strategy-2023-update-508.pdf#page=10) |
| legacy-21 AEO 与 WCO SAFE | 摘录仅支持欧盟 AEO 概览；题名中的 WCO SAFE 内容需要单独的原文支持。[欧盟 AEO 专题](https://taxation-customs.ec.europa.eu/customs/authorised-economic-operator_en) |
| legacy-22 矿山安全 | 摘录来自中国《矿山安全法》第三条，“海外运营风险管理”属课程解读范围。[最高法院英文来源](https://english.court.gov.cn/2015-08/17/c_761486.htm) |
| legacy-25 OFAC | 摘录来自美国财政部发布合规框架的新闻稿；题名中的矿产品交易对手筛查是馆藏研究主题，正文核查应回到框架原件。[财政部新闻稿](https://home.treasury.gov/news/press-releases/sm680) |

第四站及 /copilot 在本机 1440 和 390 像素视口复核。手动摘引、透镜原句定位、正文及快捷返回使用新条目。31 篇逐一召回、后端构建和 8 项测试通过。校读记录在本机 _qa/atlas-e2f/final-source-audit.json。此前真实模型验收见[证据授权记录](e2f-evidence-authorization.md)。拆分后仍需以新 ID 复测真实回答、实际引用及路线图原件的证据不足提示。当前模型额度已用尽，收尾阶段没有调用模型或提高限额。保持待进入第五站状态。

## GroqCloud 当前接入

用户在 Google AI Studio 确认当前项目无法使用 Gemini 免费层。Gemini 验收暂停。默认服务商为 GroqCloud；只有明确设置 LENS_PROVIDER=gemini 才会选择原适配器。模型请求失败时结束该次生成并保留手动研究。

本机配置入口为 Windows「编辑账户的环境变量 → 用户变量 → 新建」，名称为 GROQ_API_KEY。启动脚本优先使用当前 PowerShell 进程环境，缺失时读取同名用户环境变量，将其传给 Express。已运行的后端需要重启。密钥仅用于后端请求头。

真实生成沿用原有的两项门槛：核对密钥所属组织为 Free 后，在启动进程登记 GROQ_FREE_VERIFIED_ON（UTC 日期）；LENS_PUBLIC_IDS 沿用获准外发的公开文献 ID。GROQ_MODEL 可明确指定候选之一。使用启动脚本时会先查询账户的 /openai/v1/models，在账户列出的候选中优先选择 qwen/qwen3.8-27b，其次为 openai/gpt-oss-120b。显式指定的型号不可用时停止启动核验。一旦选定，单题只调用该模型。下方 Gemini 表格与调用记录属于此前批次。

OpenAI 兼容接口使用 /openai/v1/chat/completions，启用 JSON 对象输出。Express 对两个候选执行相同的逐段引用检查，并将返回的 token 数写入原用量账本。真实验收使用 tests/evidence-lens/live-acceptance.cjs，分模型保存结果和录屏；无密钥时登记阻塞。[Groq 官方模型目录](https://console.groq.com/docs/models) · [官方限额](https://console.groq.com/docs/rate-limits)

### 对读稿直接回答

Groq 返回从馆藏归纳的逐条结论和对应证据段编号。后端验证编号及回复结构，并从本次授权证据包附上原文、文件和位置。现有对读稿显示每项结论及其来源，点击结论直接定位镜下原句。编号有效与原文精确对齐可以自动检查，结论是否得到原句支持仍需结合正文判断。没有直接依据时仍返回证据不足。

### 2026-12-03 真实 Groq 验收

在已登录的 Personal / Default Project 的 Billing → Plans 看到 Free 标为 Current Plan，价格 $0；用已配置的后端密钥读取模型目录，两款候选均在列。首轮 Qwen 逐字转录失败，校验器拒绝整稿。Groq 适配器随后改用段落编号，模型选择当前证据包内的原段，服务端验证范围、取回原文并复用原有引用校验；页面展示获选原段。初次成功答复中一条座谈会报道对政策依据问题仅有背景价值，已收紧选材提示。

| 实测 | 资金政策 | 海外运营中心 | CBAM 具体要求 | 未核实的企业风险与无馆藏问题 |
|---|---|---|---|---|
| Qwen | 5 条引文 | 4 条引文 | 证据不足 | 两题均由本地证据门槛拦截 |
| GPT-OSS | 2 条引文 | 3 条引文 | 证据不足 | 两题均由本地证据门槛拦截 |

本机第四站选择 openai/gpt-oss-120b。该次资金政策回答引用总体方案及资金池试点材料，排除了座谈会报道。分别录制两轮五题测试，包括点击引文、打开正文和返回稿件。账本记录 Qwen 4 个提供方响应、3728 tokens（含首次被拒回答），GPT-OSS 3 个响应、3396 tokens。验收材料在本机 _qa/atlas-e2f/groq/{qwen-final,gpt-oss}，用量在 usage.json。两轮运行使用的选材提示有调整，结果适用于本次现场验收。

启动器从当前用户环境变量读取密钥。本机 .local/lens/verified-groq.json 单独保存固定模型、当日核验日期、获准的公开文献 ID 与正式入口状态。UTC 日期变化后，真实生成需要重新核实套餐。Git 中不含该本机配置文件。

## 此前 Gemini 账户与用量

| 项目 | 本次可证明的结果 |
|---|---|
| 候选模型 | Standard 文本请求默认固定为 `gemini-3.8-flash`，也可显式指定 `gemini-3.1-flash-lite`。两个型号的输入和输出均有免费层价格，付费项目另行计价。 |
| 本机 Express | 状态接口返回 `missing-key`，第四站标记 `integrated:false`。 |
| 实际项目 | 免费资格、是否启用计费、模型访问权、实际调用地资格及项目剩余额度待核。 |
| 真实生成 | 本轮向 Google 发起 0 次模型请求。账户用量读数、真实引用质量和真实 AI 问答录屏待核。 |
| 真实馆藏 | 只读本机 PostgreSQL 55461 的 atlas_shared，复核 31 篇公开材料。 |

Google 按项目管理配额。实际层级和限额须在同一项目核对，系统时区不能证明调用地区。[官方价目](https://ai.google.dev/gemini-api/docs/pricing) · [计费](https://ai.google.dev/gemini-api/docs/billing) · [可用地区](https://ai.google.dev/gemini-api/docs/available-regions) · [项目用量与限额](https://aistudio.google.com/rate-limit)

## 接入与来源边界

Express 接收研究问题、同意标识与可选研究范围，通过 E1-R 的索引、别名、已发布文献查询和段落排序重建证据包。浏览器和后端共用检索实现。词对精确范围按文献 ID 求交，普通自然语言查询保留全文发现候选。文献标题、机构、日期、原始链接、引文链接与位置来自公开馆藏。

模型从授权证据段中选择支持问题的材料，按研究价值排序，输出完整引段及其中的完整结论句。一次最多提供 12 段，每段最多 1200 字符，一次最多返回 5 条。后端依次验证文献 ID、片段 ID、完整引段和结论句；任一非法引用使整稿失效。文字对齐不能证明解释适用于某笔贸易。证据不足时单列缺口；课程风险字段不进入模型。人工可以随时切换材料或取消。已核对的引用可直接进入朱砂批注、对读稿和馆藏正文。

调用采用 Node 原生 fetch 访问 Google 固定 REST 端点，使用请求头传递密钥，禁止重定向。每题至多一次生成，无自动重试或换模。模型只收到问题及明确许可的公开文献字段。界面在首次发送前提供免费服务数据处理说明并要求勾选。外部材料作为数据传入。服务器不提供可调用的模型工具。[官方快速开始](https://ai.google.dev/gemini-api/docs/quickstart) · [结构化输出](https://ai.google.dev/gemini-api/docs/structured-output) · [数据条款](https://ai.google.dev/gemini-api/terms)

## 本地运行与恢复真实验收

安装项目已有依赖后用 Node 24 执行 `npm run build` 和 `./frontend/reference/evidence-lens/start-local.ps1`。启动器连接现有本地只读库，默认端口 5284。独立实验页是单独的 HTML 入口，并与正文共享原点和会话存储。保留单独的 Vite 实验构建配置。正式研究室保留词分类与知识图谱。

| Express 环境配置 | 作用 |
|---|---|
| GEMINI_API_KEY | 后端运行环境提供。勿发送到聊天或前端。 |
| GEMINI_MODEL | 固定候选型号。无效值关闭生成。 |
| GEMINI_FREE_VERIFIED_ON | 管理者在 AI Studio 确认同一密钥所属项目未开通计费、符合地区要求、该型号有免费权限和额度后，登记当天 UTC 日期。此值是人工核验标记，不是 Google 的计费证明。切换项目、密钥或计费状态时必须撤销标记。 |
| LENS_PUBLIC_IDS | 获准发送给 Google 的公开文献 ID，逗号分隔。空清单关闭生成。运营者需在材料或授权变更时复核清单。 |
| LENS_DAILY_LIMIT | 本站 UTC 自然日上限，默认 15 次。按已发尝试计，故障及取消保守占用。 |
| LENS_USAGE_FILE | Node SQLite 本机持久文件，默认工作目录内 .local/lens/usage.sqlite。跨进程共享同一文件；启动目录变化时指定固定绝对路径。临时云磁盘不承担长期计数。 |
| LENS_RESEARCH_ACCEPTED | 最终版默认启用第四站入口与 /copilot。设为 0 时可暂时关闭。 |

`GET /api/v1/lens/status` 提供状态。`POST /api/v1/lens/study` 只接收 question、consent 和可选 scope（term、pair、doc）。输入最多 360 个字符，模型输出最多 3000 tokens。单来源 IP 每分钟最多两次生成，另有检索入口频控。全站最多两次同时生成；SQLite 写事务原子预留，租约可在进程异常退出后到期。模型超时 25 秒，请求总预算 30 秒。账本只记计数所需信息和提供方返回的 token 数，不记录问题、模型正文或密钥。

## 五题真实馆藏核查

| 问题 | 联合候选 | 共同编目 | 证据范围 |
|---|---:|---:|---|
| 跨境资金集中运营有哪些政策依据？ | 10 | 3 | 跨境资金精确编目 5、原句含词 4；资金集中运营精确编目 3、原句含词 2。候选件数不能作为政策依据条数。 |
| 紫金矿业海外运营中心有哪些公开资料？ | 4 | 2 | 两个研究词各有含词原句。仍需核对署名及转载关系。 |
| CBAM 对矿产贸易有哪些涉及本馆藏的要求？ | 3 | 0 | CBAM 原句命中 1 件。涉及具体货品、企业和日期的适用性待核。 |
| 现有资料能否证明某个未经核实的企业风险结论？ | 0 | 0 | 当前问题缺少支持性材料。 |
| 斯瓦尔巴群岛冰川融水同位素许可 | 0 | 0 | 馆藏无命中。 |

`node tests/evidence-lens/account-check.mjs` 在只读库执行上述五题并核实计数，可附加 JSON 输出路径。这是馆藏回归。真实模型验收脚本为 `node tests/evidence-lens/live-acceptance.cjs <输出目录>`。当服务端缺少资格或密钥时，它只写入阻塞记录。条件满足时，它从浏览器提交五题，保留结构化结果和视频，点验引文并走通正文返回。随后须人工逐条判断原句能否回答该问题、条件是否完整、证据不足是否恰当，再录制真实服务的完整过程。

## 故障注入与浏览器验收

- 后端测试使用注入的传输函数。覆盖未授权文献、越界片段、伪造引文、无依据结论、上游配额、地区、权限、服务故障、超时、取消、重问、并发、频率和跨进程额度。命令为 `node --test backend/test/lens-agent.test.ts`。
- 浏览器注入用例只拦截状态和生成接口，馆藏来自本机 PostgreSQL。覆盖首次同意前零提交、取消后旧响应丢弃、重新提问、限额及故障后手动阅读，以及用真实 CBAM 引文构造的成功响应回归。此响应仅作测试。命令为 `node tests/evidence-lens/study-states.cjs`。
- 实际未配置模式中，桌面和模拟触屏均完成调阅、放大、圈选、对读、成稿、引文核查、打开正文、快捷返回与空查询。共享主题检查覆盖七条正式或实验路由的两种宽度。实验页另测 1440、390、320 三种宽度的五种状态及 axe。
- 使用全站暂停与系统减少动态偏好复验。手动拖镜后保留用户定位。清晰度回归通过桌面与模拟触屏的 1.85× 文字对位。实体手机与真实提供方链路待验。
- 交付证据在项目同级 QA 目录 `_qa/atlas-e2f`，其中 manual 为真实馆藏人工操作录屏，clarity 为镜内对位，theme 为颜色和无障碍状态，account.json 为五题逐条来源。
