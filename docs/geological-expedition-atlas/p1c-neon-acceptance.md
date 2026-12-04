# P1-C Neon 云端验收

## 项目、隔离范围与连接

- Git 输入基线为 `1b4028b`，工作树 `D:\benkeshengxiangmu\_worktrees\zjjinkuangye-atlas-r3`。本轮只处理数据库接入与验收。
- Neon 项目 `zjjinkuangye-react`，项目 ID `shy-block-87628868`，AWS 新加坡。控制台核实为 Free Plan，每项目 10 个分支、1 GB 存储，创建前只有默认分支 `main`。
- 以 `main`（`br-fancy-bar-aote4if9`）为父分支创建 `atlas-v2-staging`（`br-round-tooth-aocvc6n8`）。控制台显示创建时间 2026-12-04 14:02:22、到期 2026-12-05 14:02:23，均为 UTC+7。该时间是本次云端预览的保留边界。
- 已分叉数据库为 `zj_course`，PostgreSQL 17.12。其 31 篇发布记录与 Render 公网清单相符。Render 控制台的私密连接配置未读取。分叉快照只发现 `cloud_admin`、`zj_course_owner` 两个业务登录角色，当前会话没有可用的生产独立只读身份。生产端检查限控制台元数据与公开 API，真实私有数据核查从刚创建且尚未迁移的分支快照完成。
- 连接信息由 Neon 控制台经加密本机移交通道注入进程环境。Neon 原生 PostgreSQL 端口在本机握手中断，同一主机的官方 Neon Serverless 驱动 HTTPS 和 WSS 均连接成功。本机验收使用 WSS 连接适配器，适配器不进入项目应用和 Render 配置。
- [Neon 项目分支](https://console.neon.tech/app/projects/shy-block-87628868/branches) · [Neon 官方驱动](https://neon.com/docs/serverless/serverless-driver)

## 可恢复的分叉快照

备份取自尚未运行迁移的真实 Neon 验收分支，使用可重复读的只读事务读取 4 个业务表和审计序列。Windows 当前用户 DPAPI 加密存盘。已在本机独立 PostgreSQL 重建 001–003 的结构，恢复后逐表比较记录和 28 个字段的结构信息。

| 内容 | 恢复回读 |
| --- | ---: |
| 迁移记录 | 3 |
| 文献 | 35（31 已发布、4 草稿） |
| 审计 | 62 |
| 管理会话 | 1 |

备份与恢复用于证明分叉时的业务数据可恢复。独立生产只读连接、生产角色权限导出、`pg_dump` 全库备份和切换后的增量留账尚待正式发布前核对。备份仅保存在本机私有 QA 目录。解密需要创建备份的 Windows 用户。

## 真实结构差异

初次 dry run 发现 30 篇的主题字段与 P1 本机公开 API 快照不同。逐字段比对原始数据库和已验收资料后确认，30 篇仅存储层的主题为空，旧 API 通过原分类推导出的主题全部与当前主题一致。独立新闻稿的旧合并条目另有已知的正文和来源差异。

对账现在复用 Express 的旧分类映射，只在目标主题为空、原分类一致且能精确推导出源主题时认可等价。目标主题、资料版次及编辑内容保留。显式主题冲突与其他字段差异仍记录为冲突。原生产草稿 `legacy-2`、`legacy-14`、`legacy-15`、`legacy-18` 保留。

## Staging 实际迁移

迁移执行 004–008。资料对账补齐关联 30 项，将路线图原行撤回为待核草稿，并独立发布 `esdm-press-418-2024`。重跑结果为 32 项一致，保留 30 条原库推导主题。以下统计取自云端迁移后、业务验收试卷录入前。

| 记录 | 迁移前 | 迁移后 |
| --- | ---: | ---: |
| 正式发布 | 31 | 31 |
| 待核或未发布草稿 | 4 | 5 |
| 审计 | 62 | 64 |
| 管理会话 | 1 | 1 |
| 公开研究索引 | 无对应表 | 30 篇、128 词、145 条关联、285 对同篇共现 |
| 课程风险标签 | 无对应表 | 27 |
| 来源核验 | 无对应表 | 28 |
| 已核课程范围的 AI 授权 | 无对应表 | 27 |

与同日 Render 公网结果交叉复核，分叉前的 31 篇已发文献的 ID、题名、原始来源、地区和分类完全一致，分析接口同为 31 篇。八处矿区档案仍通过原有独立清单与全站同域数据服务呈现。课程许可供当前本机隔离接入查证，正式公网外发仍按 P1 要求单独授权。

## 云端业务验证和发布边界

- 本机 Express 在 [Neon 验收入口](http://127.0.0.1:5418/) 提供前端和同域 API，后台数据来自真实 staging。云端浏览器通过正式首页、收藏室、地图、矿脉、研究室、透镜、编目室和独立新闻稿 8 个深链，逐个打开 8 处带来源的矿区档案。
- 浏览器录入一篇独立验收件，完成来源核验、索引、授权和发布。五个读端可见后重启 Express，前后管理会话有效，资料版次 4、来源版次 2、授权及 4 条操作审计一致。真实请求账本前后都是 3 次、2,786 token。随后撤权、撤回、归档，最终 7 条生命周期审计完整，详情返回 404，收藏室、分析、地图和研究词索引都查无此件，镜下引据消失。验收件仅留在 staging 的归档和审计链。
- 撤回后首轮浏览器自动检查遇到一次响应缺少 `total` 的故障。同一件文献经独立回读已确认归档状态、撤权、五处失效和 404。WSS 验收代理期间另有间歇请求失败。发布前仍需用 Render 环境的原生 PostgreSQL 连接进行网络和稳定性验收。
- 限额在同一真实 staging 的会话临时表中验证。20 次申请通过，第 21 次被 `site-quota` 拒绝。临时计数未进入业务账本，也未调用 Groq。现有使用账本仍只有 3 条真实测试记录。
- Groq Free 计划已在控制台核实。3 次真实问答均使用 `openai/gpt-oss-120b`，独立印尼新闻稿定位到 `esdm-press-418-2024:p1` 并在镜下打开。两篇中文材料的通俗追问引用了 `legacy-1:p1` 和 `legacy-5:p1`。双文献首答有一条将海南电子围网表述为资金池试点，通俗追问纠正了适用范围。该现象保留在证据中，待正式公网验收处理。交付预览保留账本及历史证据，默认关闭真实模型出站。
- 完整 50 项 Chromium 回归、11 项后端、正式构建及类型检查通过。全量回归使用本机独立测试库，云端专测使用上述实际 staging 分支。
- 生产 Neon 的直接只读连接、Render 私密连接配置验证与公网发布仍为人工验收边界。未写生产、改动 Render、推送 main 或升级套餐。[正式部署与回滚](p1-neon-readiness.md#render-发布与回滚)

## 证据索引

文件位于 `D:\benkeshengxiangmu\_qa\atlas-p1c`，包含：

| 证据 | 文件 |
| --- | --- |
| 连接标识和公网交叉比对 | `neon-connect.json`、`render-fork-crosscheck.json` |
| 加密备份及恢复回读 | `neon-parent-at-fork.backup.dpapi`、`neon-backup-sha256.txt`、`neon-restore.json` |
| 云端资料对账和迁移回读 | `neon-before-private.json`、`neon-after-private.json`、`neon-apply-accepted.json`、`neon-rerun-accepted.json` |
| 业务录屏和重启 | `p1c-neon-lifecycle.mp4`、`cloud-video/lifecycle.json` |
| 最终归档及旧数据保全 | `cloud-archive-verification.json`、`cloud-browser-and-preservation.json` |
| 模型与限额 | `cloud-video/groq-real.json`、`cloud-quota.json` |
| 回归日志 | `browser.local.log`、`backend.local.log`、`typecheck.log`、`build.log` |
