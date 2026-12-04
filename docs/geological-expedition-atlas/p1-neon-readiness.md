# P1 正式应用、数据库演练与发布门槛

> 续验见 [P1-C 真实 Neon 验收](p1c-neon-acceptance.md)。以下内容保留此前本机演练、部署与回滚基线。

## 工程与本机入口

正式远端为 `Lain006/zjjinkuangye-react`。P1 分支 `feat/atlas-p1-neon` 从已验收的 `cbd9751` 起步，位于 `D:\benkeshengxiangmu\_worktrees\zjjinkuangye-atlas-r3`。R2 研究室、R3 八处矿区、五空间发布闭环、R6 证据透镜均已进入该基线。ASSAY ATLAS、Living Earth 等旧创意实验保留在历史分支。

日常联调与验收以 Node 24 和仓库根目录的 `npm start` 为正式入口。先执行 `npm run build`，向本机进程注入 `DATABASE_URL` 和 `ADMIN_PASSWORD`，按需设置 `PORT` 与 `PUBLIC_ORIGIN`。本机默认监听 `127.0.0.1:3001`。当前演示地址为 `http://127.0.0.1:5408/`，连接本机的 `atlas_p1_public_replay`；管理验收已在独立数据库执行。管理员需要交互验收时，在自己的终端用隐藏输入设置进程环境变量，再从该终端执行 `npm start`。

正式浏览器构建从同域读取 `/api/v1`。矿区企业档案、坐标和地景仍随发布包独立登记，文献统计以数据库已发布记录为准。数据库迁移与资料整合使用显式命令。Docker CMD 只启动编译后的 Express。运行期从 `PORT` 取端口，Render 环境默认监听所有接口，`PUBLIC_ORIGIN` 必须为 HTTPS。探活 `/api/v1/livez` 查进程，就绪 `/api/v1/health` 查 008 迁移及 PostgreSQL 账本。

## 数据实测

| 核对项 | 公网只读 | R6 本机源库 | P1 本机旧版升级演练 |
| --- | --- | --- | --- |
| 公开馆藏 | 31 | 31 | 31 |
| `legacy-31` 印尼路线图 | 已发布，引用定位指向另一份新闻稿 | 待核草稿 | 待核草稿，保留原行及撤回审计 |
| `esdm-press-418-2024` | 公网 404 | 独立发布 | 独立发布 |
| 归档与会话 | 公共 API 无权限 | 7 条历史 QA 归档、16 条历史会话 | 基线导入 0 条归档、0 条历史会话 |
| 词索引 | 私有库待验 | 30 篇、128 词、145 条关联、285 对同篇共现 | 与源库一致 |
| 旧课程风险标签 | 私有库待验 | 保留 27 条 | 保留 27 条，按已发布版本筛选 |
| 核验及模型授权 | 私有库待验 | 27 个当前来源版次有课程范围授权 | 28 条源核验、27 条课程授权。生产模式拦截课程授权 |
| 八处矿区 | 现网版本另行核对 | 紫金山、驱龙、Čukaru Peki、Veliki Krivelj、Buriticá、Kamoa–Kakula、Enterprise、Rosebel | 八项档案和地图关联通过浏览器回归 |

旧版升级演练使用公网 API 实际返回的 31 篇重建约定的 001–003 结构，在本机运行 004–008。演练执行了 30 项关联补齐、1 条已核新闻稿新增和 1 次可审计的路线图拆分。重跑时 32 项全部一致。用一条可识别的本机编辑差异模拟冲突，预演、实际应用和重跑均返回 2，目标分析原文及已有审计得到保留。目标已有记录即使不在迁移清单，也原样保留。公网 API 可核对公开文献和分析总数，数据库真实 schema、草稿、会话和审计需要 Neon 只读连接才能验证。

`atlas:reconcile` 只处理 R6 清单中的 32 个固定 ID。核对 ID、来源 URL 和旧编号以及文献与关联数据，显式记录冲突。目标已存在的审计和会话保留。源库的整表审计、临时会话、验收记录不会带入。导入动作在目标库产生新的审计；已核的来源记录及授权依据通过关联迁移保留。迁移 007 各库按同一指纹恢复的同内容决定允许登记时间不同，保留目标库时间。印尼拆分需要显式选项、目标旧版字段逐项匹配、未有更新核验/授权且新闻稿来源无冲突。变更后原主引文移至独立新闻稿，旧路线图保留旧值审计和原来源地址。

PostgreSQL 账本按 UTC 日最多 20 次，保留每客户端每分钟 6 次、全站并发 2 次的约束。迟滞锁释放后请求仍计入当日用量，外发期间撤权会阻止返回模型结论。老 SQLite 快照导入通过固定来源标签幂等重放。42 条旧调用及累计 52,298 token 已在本机验收库回读，二次导入新增 0。历史 SQLite 若已经删除调用元数据，仅剩 token 的行按无日期保存，不用于推断当日配额。切换时应先暂停旧进程的模型外发，冻结每个真实账本并在新库确认当日计数后才恢复模型外发。若找不到生产账本或不能确认当日旧用量，将生产 Groq 保持停用直到下一个 UTC 日及免费资格复核。

## Neon 操作顺序

本轮执行到本机与公开 HTTP 验证。当前会话没有生产只读连接、已验证的 Neon 验收连接或可用的 Neon 管理会话。下面的云端步骤均待执行。

1. 在现有 Neon 项目控制台核对实际套餐、分支用量、连接端点和生产父分支。向受控运行环境分别注入生产只读连接与独立验收分支连接。仅在账户免费配额允许时，从当前生产分支创建 `atlas-v2-staging`。记录非密钥的项目和分支标识、端点匹配结果、分支创建时刻和父快照时刻。生产与 staging 连接使用不同会话配置。禁止用生产写连接代替 staging。
2. 用生产只读连接执行 `npm run atlas:inventory -w backend`，在私有目录保存输出。使用该角色有权完整读取的数据库对象，通过 PostgreSQL 客户端 `pg_dump --format=custom --file=<私有备份路径>` 建立可恢复备份。用客户端进程的 `PGHOST/PGPORT/PGDATABASE/PGUSER/PGPASSWORD/PGSSLMODE` 或受控连接服务注入参数。补登记角色授权等不在逻辑备份内的运维配置。对备份计算 SHA-256，执行 `pg_restore --list`，在隔离数据库做恢复演练并对照清册。备份、连接、审计明细及会话数据均留在受控位置。备份确认后才升级 staging。
3. 将 `DATABASE_URL` 切为 staging 迁移角色的直接连接。以 Neon 控制台确认的 staging 主机名设置 `ATLAS_STAGING_HOST`，使用验证证书的 `sslmode=verify-full`。只有 staging 是本轮的写入目标。先采集 staging 初始清册，再显式 `npm run migrate`。本机 R6 源库只读连接由 `ATLAS_SOURCE_DATABASE_URL` 注入，执行 `npm run atlas:reconcile -w backend -- --split-reviewed-nickel` 生成对账报告。
4. 对照目标独有真实记录、冲突字段、授权范围及路线图旧版匹配结果。冲突态退出码为 2，写入模式会提交无冲突项。经逐项核对运行 `npm run atlas:reconcile -w backend -- --split-reviewed-nickel --apply`，再执行无写检查与清册回读。保留目标真实源文献、版次、审计及会话记录。仅对已明确审核的实际正文做单独变更。
5. 使用 `npm run lens:import-usage -w backend -- <SQLite只读快照> <固定来源标识>` 先对数，再加 `--apply`。重跑新增须为 0。按实际 Groq Free 项目核对 `GROQ_FREE_VERIFIED_ON` 对应 UTC 日期。课程范围的 27 条批准只能用于原先的本地课程范围。生产公网模型需单独由管理员按当前稿和实际外发许可登记，证据范围仅为获批摘录。
6. 从 P1 检查点构建，将 Express 指向 staging，使用单独的管理员口令。执行浏览器录入、核验、索引、授权、发布、五处读端对照、撤权、撤回与归档。重启后核对会话、审计、核验、文献版次及仍受限的模型账本。产出 Neon 接入凭证、可对账清单和录像，再交抚阳人工验收。

## Render 发布与回滚

- 生产变更须另行人工批准。批准后先核对当前 Git SHA、Render 配置、域名、原部署记录、数据库目标和回退版本。现有 Render 服务为 Docker，生产镜像使用仓库根目录 Dockerfile，构建使用 `npm ci` 和 `npm run build`，运行使用 `node backend/dist/index.js`。Node 24、`PORT`、`PUBLIC_ORIGIN`、`DATABASE_URL`、`ADMIN_PASSWORD`、`GROQ_API_KEY`、`GROQ_MODEL=openai/gpt-oss-120b`、`GROQ_FREE_VERIFIED_ON` 通过适用的配置面板或密钥管理系统设置。站点限额默认 20，允许降低。模型当日免费资格未确认时停止模型外发。
- 管理员登录依赖 HTTPS、正确同域及受限的 PostgreSQL 会话读写权限。运行角色须能读业务、迁移版本和模型账本，写管理、会话、审计、模型账本所需对象和序列。DDL 与维护角色单列。代理跳数按 Render 入口核实，不能信任用户可直达的任意转发头。使用 URI 自带的证书验证配置。静态资源路径从应用目录解析，正式客户端 API 为同域。
- 发布窗口先备份并验证恢复，再按 staging 核验过的顺序显式迁移、处理真实资料差异和迁账；关闭所有自动种子与回填。部署后检查 `/api/v1/health`、馆藏总数、分析范围、深链、静态资源、授权样本和 401/403 权限边界。
- 发生应用故障先暂停管理写入及模型外发。优先以明确的启动命令回退已确认可读当前结构的应用版本。旧 Docker 版本的默认 CMD 会运行迁移、种子和回填，回滚前必须显式绕开该旧 CMD。若需数据库回退，先恢复备份到新隔离分支，对照切换后的新增资料和审计，再按批准窗口切换连接。数据库回滚期间避免双写，保留事故分支用于核对和补录。
- 依据 [Neon PostgreSQL 逻辑迁移](https://neon.com/docs/import/import-from-postgres)、[Render Docker](https://render.com/docs/docker) 与 [Render 健康检查](https://render.com/docs/health-checks)。

## 验收证据

证据目录为 `D:\benkeshengxiangmu\_qa\atlas-p1`。公开清册和本机结果文件未含连接凭据或会话值。

| 文件 | 证据 |
| --- | --- |
| `replay-before.json`、`replay-after.json` | 旧版公开快照演练前后结构、文献、地区主题、索引及授权计数 |
| `replay-plan.json`、`replay-apply.json`、`replay-rerun.json` | 印尼拆分、真实资料整合与幂等回读 |
| `conflict-*.json` | 模拟目标编辑差异、原行和已有审计保留 |
| `render-public-readonly.json`、`render-public-documents.json` | 现网公开读取的 31 篇文献和分析总数 |
| `p1-lifecycle.mp4`、`lifecycle.json` | 左侧为编目室，右侧为读端。本机卷宗工作流及进程重启回读 |
| `ledger-import.log`、`backend-tests.log` | SQLite 导入与幂等结果、11 项后端测试及跨连接防滥用 |
| `browser-final.log`、`build.log`、`lint.log`、`typecheck.log` | 50 项 Chromium 回归及构建与静态检查；`atlas-theme.log` 记录 3 个视口 × 10 条路由 |
| `production-mode-smoke.json` | 本机生产模式验证 9 个深链与构建 JS、PostgreSQL 就绪、Secure Cookie、权限和课程外发边界 |

两个真正的 Groq 待复测项保留。用当前版 `esdm-press-418-2024` 检查新独立新闻稿的回答及镜下定位，再对具有两个真实出处的答案发起通俗化追问，核对两个文献、段落和版次。仅在免费额度内执行。本轮没有模型真实出站请求、生产 Neon 变更、Render 配置变更或 main 推送。
