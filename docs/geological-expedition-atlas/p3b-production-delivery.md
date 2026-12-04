# Atlas P3-B 正式发布与数据库交付

2026-12-04（UTC+7），React V2 已在原正式域名上线。正式 Render 使用 GitHub `main` 的发布提交 `afe6cb8038cbab9a9171875bea6b05ff6e71802f`，部署 `dep-dc9bc0rrjlhs73brapp0`。发布标签 `v2.0.0` 指向该应用提交。交付文档另有 Git 检查点。

| 入口 | 用途 |
| --- | --- |
| [正式 Atlas V2](https://zjjinkuangye-react.onrender.com/) | 现有正式域名与同域 Express。 |
| [数据库健康](https://zjjinkuangye-react.onrender.com/api/v1/health) | 同时核对数据库迁移和用量表。 |
| [公开馆藏 API](https://zjjinkuangye-react.onrender.com/api/v1/documents) | 同步查询正式已发布记录。 |
| [独立预发布](https://zijin-atlas-v2-rc.onrender.com/) | 验收完成后暂停服务，保留 Render 服务、Git 分支与验收数据库。 |

## 写入保护、对账与可恢复备份

- 用 PostgreSQL SHARE 锁冻结 V1 的文献、审计、会话和迁移台账，既有公开读端继续工作。冻结后回读 31 篇正式馆藏、4 篇草稿和 62 条审计。生产快照与 P3-A 和本轮冻结前对账一致。保持锁到新版在线、公开接口通过、旧部署已停用与新版最小写权限回读之后。
- 正式应用连接原项目 `shy-block-87628868` 的 `atlas-v2-production` 分支（`br-twilight-moon-aovxqf44`），库 `zj_course`、业务 schema `public`。分叉时父分支为旧版 `main`，父水位 `0/21E65A8`。对账确认分叉时业务行与冻结旧库一致。正式分支到期时间为空。
- 独立执行 004–008，再完成 30 项关联补齐、1 项新闻稿插入和 1 次已审路线图拆分。重跑 32 项全部一致。V2 上线前为 31 篇正式馆藏、5 篇草稿、64 条历史及迁移审计、128 个研究词、145 条公开关联、28 条来源核验、27 条课程范围 AI 授权。保留旧版及 staging 各自的真实资料。候选只移除继承的 1 条已失效 V1 会话，上线时没有会话记录和用量。
- 冻结旧库与正式迁移后快照均以当前 Windows 用户 DPAPI 加密并在独立 PostgreSQL 恢复比对。旧库对应 28 个字段、1 个序列，新库对应 88 个字段、4 个序列。会话只保留统计，原值既未导出也未回填。两个备份、SHA-256 和恢复管理回执留在受控目录。
- 连接预检时给服务专用角色只读权限，公网确认后开放编目、会话、来源、授权和账本的必要权限。运行角色无文献删除、审计删除和创建 schema 权限。DDL 单独使用迁移身份。

## 真公网业务与恢复

- 正式公网以桌面和 Chromium 移动模拟各查 8 条路由。8 处矿区的区域测绘、版画、水彩及返回正常，保留真实画布分辨率。证据透镜可打开引文、进入原文并返回。未实测实体手机。
- 当前发布源码的本机构建、类型检查和 lint 通过。后端 13 项及本机 Playwright 50 项通过，使用隔离 PostgreSQL。
- 匿名访问管理列表、审计及模型入口返回 401，草稿、种子及环境文件返回 404，跨源会话请求返回 403。公开目录热态三次实测 271、325、903 毫秒，受访问线路影响。
- 公网编目室创建唯一标记为「生产连通性验收 · 非业务馆藏」的卷宗。编目记录真实公开示例页的原句及位置，经核验、研究词编目和单件授权后发布。收藏室、全球勘探图、证据矿脉图、证据研究室和证据透镜均观测到该件，真实 Groq 返回该件的版本绑定引文。
- 完成撤权、撤回及归档。复查公开详情 404，收藏室、地图、分析和研究查询均不含该件。DBeaver 在归档后用同一文献 ID 对账，文献版次为 7，来源版次为 2，保留七条验收操作审计。公开馆藏和真实草稿仍分别为 31 和 5，全部审计为 71 条，其中 7 条为标记验收件的生命周期审计。保留一条真实 Groq 验收调用及 753 个 token。画面中的网站操作与 DBeaver 归档回读按实际时间分别录制并合成，草稿及发布瞬间由公网和同源数据库驱动记录。
- 在正式服务触发重启。健康恢复后，同一管理员会话、归档状态、版次、授权失效、审计和真实用量一致。正式 Neon 在会话临时表验证 20 次准入和第 21 次拒绝，正式账本始终只有前述一条真实验收调用。P3-A 已记录的模型通俗化限制继续适用。

## DBeaver 与数据库材料

DBeaver Community 新增并实连 `Zijin V1 - Legacy`、`Zijin V2 - Staging` 和 `Zijin V2 - Production`，保留原有示例连接。三套连接使用不同的最小权限 PostgreSQL 登录和 DBeaver 安全存储。生产只读身份只能看管理员会话有效期，模型账本不提供客户端哈希。生产应用、迁移用户和日常浏览各有独立权限。

本机 JDBC 直连在现有代理线路遭遇握手中断。数据库交付使用仅监听 `127.0.0.1` 的 WebSocket 转发，外网段验证目标 Neon 主机身份及 TLS 证书，数据库仍对每个 JDBC 角色执行自身认证与授权。三个端口 `5438`、`5439`、`5440` 分别绑定 V1、Staging、Production，数据库名均为 `zj_course`。Render 继续直连同一个正式 Neon 分支，并使用 `sslmode=verify-full`。

- [生产数据字典](production-data-dictionary.md) 来自线上 PostgreSQL 系统目录的已验证快照，列出真实字段、主键、外键及关系。
- [只读核验 SQL](production-readonly-verification.sql) 核对资料、来源、研究词与关联、授权、会话计数、模型账本和权限。
- DBeaver 原生 ER 图为 `production-er-dbeaver.png`，显示 10 张真实业务表和 1 个派生视图。实际连接、业务表与归档记录截图为 `production-dbeaver-tables.png`。八处矿区的独立档案和静态资产出处见 [数据字典](production-data-dictionary.md)。
- 本机 `Open-Atlas-DBeaver.ps1` 负责启动或复用上述本地转发，再打开已配置的 DBeaver。守护脚本与入口无需存放数据库连接串。
- 验收视频为 `production-website-dbeaver.mp4`，包含正式公网编目、发布、公开读端和 DBeaver 同一 ID 的只读归档结论。

证据目录为 `D:/benkeshengxiangmu/_qa/atlas-p3b`。版本和数据源回读见 `render-production-deploy-state.json`、`render-db-binding.json` 和 `production-branch.json`。备份恢复回执为 `frozen-restore.json`、`candidate-after-restore.json`。公网、重启和限额回执为 `render-public-smoke.json`、`production-archived-restart.json`、`production-limit-proof.json`。

## 免费资源与回滚

Render 工作区无付款卡，切换前显示 5.07／750 免费实例小时、23 MB／5 GB 流量和 1／500 构建分钟。旧服务 ID 沿用，应用 V1 及原 Neon 数据保留，独立预发布已暂停。Neon Free 继续保留三分支。Groq 控制台显示当前为 Free，站点每 UTC 日最多 20 次。当前免费资格按 UTC 日期检查，免费资格过期时，模型发送前置检查失败并停止外发，既有文献与证据查阅可用。免费服务存在休眠和共享资源上限。 [Render Free](https://render.com/docs/free) · [Neon Free](https://neon.com/blog/neon-free-plan-1-gb-per-project)

先冻结 V2 写入，从 V2 产生新水位及可恢复备份，留存并评估切换后新增的真实资料和审计，再确认 V1 数据恢复口径。 [回滚命令与配套顺序](../DEPLOY.md#配套回滚)
