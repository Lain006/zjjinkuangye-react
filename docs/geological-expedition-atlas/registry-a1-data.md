# 第五站 A1 · 编目数据与权限边界

## 本机实测范围

2026-12-03，以 `a3bc44b` 为起点。连接 `127.0.0.1:55461/atlas_shared`，实际会话的 `transaction_read_only` 为 `on`。该库有 31 篇已发布、1 篇草稿。第五站每次打开从数据库取出指定六件资料，同时读取第四站已核对的本机 `publicIds` 审批清单（当前 27 个 ID）。真实数据只随本机运行时请求返回，前端构建仅含界面、卷宗分组与字段定义。

| 卷宗 | 实际出版与证据状态 | 外发资格的依据 |
|---|---|---|
| `legacy-31` 旧镍矿路线图 | 草稿。第四站复核时旧链接返回 404，原件未确认。库内发布日期为空，摘录、引用定位已清空。 | 非公开草稿，在编目室可核对原始线索。 |
| `esdm-press-418-2024` | 独立发布的 ESDM 新闻稿，2024-08-05。来源与定位指向第 418 号新闻稿正文首段，入卷前核对库内题名、日期、来源、原句与该条目的首次发布审计快照。 | 本机审批清单包含这篇新闻稿的 ID；既有评阅范围为公开摘录。新条目真实模型复测仍待额度。 |
| `legacy-29` IFRS | 已发布；IFRS S2 标准说明，About 的适用范围段。 | 本机清单未纳入，第三方模型用途待确认。 |
| `legacy-28` IFC | 已发布；IFC 绩效标准 1 专题页，2012 年版概述首段。 | 同上。 |
| `legacy-27` EITI | 已发布；2023 标准 2.5(c)，印刷第 20 页。 | 同上。 |
| `legacy-20` 世界黄金协会 | 已发布；责任黄金开采原则专题页的 Assurance 段。 | 同上。 |

四篇材料的来源链接、引用地址、原句位置各自从馆藏记录读取。`evidenceSourceUrl` 缺省时，以本记录 `sourceUrl` 和 `evidenceLocator` 共同定位。研究词从现有 `atlas_public_keyword_evidence` 读取。新闻稿和旧草稿目前没有研究词边。完整的上次来源复核及授权说明见[第四站收尾](e2f.md#来源一致性收尾)与[授权清册](e2f-evidence-authorization.md)。本轮没有再次对外采集原文。

同日交叉读取冻结站 `127.0.0.1:5284/api/v1`。匿名访问 `admin/documents/legacy-31` 返回 401，公开 `documents/legacy-31` 返回 404，`documents/esdm-press-418-2024` 返回 200；四篇待核权限的材料均出现在公开目录和 `/research` 已建索引中。

## 原项目可复用的业务

| 业务 | 已有实现 | 后续接入点 |
|---|---|---|
| 管理员身份 | `backend/src/auth.ts` 与 `app.ts` 提供密码登录、8 小时 HttpOnly/Strict Cookie、限速、数据库会话、注销。`requireAdmin` 置于全部管理资源之前，修改请求检查来源。 | 正式编目室沿用同一会话；现状是单管理员模型，没有个人审核签名或多角色分权。 |
| 收件和导入 | `frontend/src/admin/DocumentImport.tsx` 解析 Excel（含 xls/xlsx）、UTF-8 CSV、JSON；显式字段映射及预览。后台 `POST /api/v1/admin/documents/import` 校验最多 100 条和 2 MB；事务写草稿、去重、记录审计。 | 复用现有导入组件、端点、错误处理。 |
| 创建、修改、发布、归档 | `POST/PATCH /api/v1/admin/documents` 相应的集合/单件端点、`/:id/publish`、`/:id/archive`。`documents.ts` 内锁定记录、在一次事务中修改并留前后快照；发布要求一级主题、课程分析、定位及原句或核实摘要。 | A2 接正式操作时仍须独立检查来源是否已核实。目前的必填检查不能单独证明归档员查过原件。 |
| 出处和分类 | `documentInput` 区分编目链接、引用链接、位置、摘录、摘要与课程分析。`topics.ts` 管一级主题，研究词表记录词、来源类型、依据及位置。 | A1 用已存在的目录映射和公开研究词视图；A2 可从同一记录进入编辑。数据库没有全篇原文、原件版本链或独立审稿人列。 |
| AI 录入与授权 | 固定来源采集 `/api/v1/admin/intake` 是 HTML 解析及候选草稿。第四站问答从 published 文献召回，再按运行时 `LENS_PUBLIC_IDS` 筛选。当前可核对本机批准清单，正式应用没有在线授权编辑、逐段批准或授权审计端点。 | A2/A3 若接模型提取，候选字段由管理员复核，外发须先核权限、用途和证据范围，再用既有免费模型与额度；后续授权应绑定内容版本，避免条目修改后沿用旧资格。A1 的服务不加载模型模块。 |
| 审计和发布联动 | 管理端 `/api/v1/admin/audit` 提供动作、时间、文献和分页，数据库保留前后快照。公开文献、分析和智能体过滤 `published`；公开研究词视图还要求来源 URL、日期和旧标识匹配。现有 React 管理页发出 `zijin-publication` 广播。 | 正式接入发布时，核对收藏室、主题矿脉、研究词与智能体的刷新、撤回和再检索。新闻稿可被全馆召回，未建词边时保留无词状态。 |
| 采集网络范围 | `intake.ts` 仅取服务端固定 HTTPS 来源 ID，拒绝跳转，检查 MIME、流大小（512 KiB）、8 秒超时；采集结果供管理员编辑。 | A1 只打开已有来源链接。若日后开放任意 URL，再补协议、地址解析、跳转目标和私网范围校验。 |

## 本机预览及演练签

`scripts/registry-a1/start.mjs` 在 `127.0.0.1:5290` 服务独立 Vite 构建，后端固定绑定 `127.0.0.1:5291`。启动时生成每进程的代理凭证，只在服务端内存传递。API 检查它、Host、同源请求标识、浏览器请求来源，写操作还须匹配准确 Origin。响应 `no-store`。本机用户在自己受信任的 Windows 会话进入预览，其他本地原生进程属于同一信任边界；正式多用户身份仍须走上述管理员会话。

`GET /api/registry-a1/dossiers` 返回读库卷宗与独立测试签。`POST /api/registry-a1/exercise` 仅支持对固定测试签保存备注、归档或取回，拒绝调用者指定文献 ID。创建的测试库为同一台 PostgreSQL 的 `atlas_registry_a1_qa`，只含专用 `registry_a1_proof` 表。一个条件更新验证旧修订号和当前状态，并返回提交后的状态。版本过期、重复归档、归档后改备注都会收到 409。正式馆藏不合并这条演练记录。

在项目根目录用既有 Node 24 环境运行，前两条用于构建与启动，另开终端执行第三条验证。当前 Windows 本机的 Node 24 在 `D:\benkeshengxiangmu\zjjinkuangye-react\.local\node24\package\bin\node.exe`。

```powershell
node node_modules/vite/bin/vite.js build --config frontend/reference/field-registry/vite.config.ts
node scripts/registry-a1/start.mjs
node scripts/registry-a1/check.mjs
```

入口为[本机档案编目室](http://127.0.0.1:5290/reference/field-registry/)。缺少隔离库或既有本机审批清单时，启动器停止并提示检查依赖。没有发布库、网络模型及静态草稿回退路径。

### 联调结果

`check.mjs` 已通过。缺少界面请求头、跨来源访问、直接访问内部 API、缺少准确 Origin 的写入均返回 403；在归档请求指定真实文献 ID 返回 400。两个标签页按同一版次并发归档，分别收到 200 和 409；再读库仅出现一次修订，封存后改备注收到 409。演练结束恢复原备注与初始工作状态。真实 `documents` 全表指纹、`document_audit` 行数和本机批准清单文件指纹在检查前后相同。运行结果保存在工作区外层 `_qa/registry-a1/data/check.json`。
