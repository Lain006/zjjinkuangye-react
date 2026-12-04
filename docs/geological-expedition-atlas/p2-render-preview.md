# Atlas P2 独立预发布

## 已核实的发布基线

以 `9aaa12b` 为起点。艺术、页面结构和已验收交互冻结。预发布目标为仓库分支 `release/atlas-v2-rc`、Render 独立 Free Web Service 和 Neon `atlas-v2-staging`。生产 Neon 缺少独立只读身份，尚未通过直接核验。

### Neon 分支与恢复

官方 CLI 回读 staging 分支 `br-round-tooth-aocvc6n8` 的新到期时间为 **2026-12-12 14:02:23（UTC+7）**，父分支与分支 ID 保持原值。P2 的迁移后快照以 Windows 当前用户 DPAPI 加密，恢复验证覆盖 8 项迁移、10 个表、88 个字段与 4 个序列。记录包括 31 篇已发文献、5 篇真实草稿、1 篇已归档的既往验收件、历史审计及模型账本。原始权威证据位于 `D:\benkeshengxiangmu\_qa\atlas-p2` 的 `neon-expiration.json`、`backup-restore.json` 和 `backup-sha256.txt`。

### 证据与访问安全

- 涉及政策比较和关系时，Groq 只选编目系统授权的原段编号。服务器从已核原文构造答案，并明确关系证据不足。真实免费复验中，海南方案与资金池试点分别引用 `legacy-1:p1` 与 `legacy-5:p1`，且返回 `other-sources`。
- 预发布模式要求 HTTPS、固定 staging 主机、数据库证书验证及独立管理员会话密钥。公开检索只读取发布件。后台及模型外发需要验收管理员会话，按 UTC 日全站最多 20 次。已有课程范围模型授权依旧受生产模式的外发限制。
- 管理员权限由后端校验。写操作校验来源和版本，数据库查询参数化。来源采集使用固定官方列表。未发现进入 Git 的连接串、私钥或服务凭据。第三方依赖与地理资产遵循随包的 MIT/ISC/BSD、OFL、CC BY、ODbL 等适用署名。保留高分辨率地景和原界面。构建静态产物约 10.8 MB，未通过降低分辨率减少文件体积。
- 修复生产依赖树的 `cross-spawn` 告警，锁定 7.1.2，生产依赖复扫为 0。该版本变更只更新锁文件对应条目。
- Render 工作区没有付款方式且免费余额充足，由工作区所有者确认。实例级别固定选择 Free，关闭自动部署。按 [Render 免费服务](https://render.com/docs/free) 的同工作区资源限制安排预发布回归。

### 切换与回滚

独立预发布的失败处理只针对新服务。回滚优先在其固定分支或 Render 部署历史中选用已验证、兼容当前数据库结构的构建，并确认启动命令继续只运行 Express。需要回滚数据时，将加密备份恢复到新的隔离分支，检查迁移清册、文献、权限、模型账本和审计差异，再切换独立服务的连接。正式生产切换仍须在取得现有独立只读权限、完成生产专用备份和得到发布批准后执行。参见 [P1 部署及回滚清单](p1-neon-readiness.md#render-发布与回滚)。

## Render 公网发布与已验证事项

- 公网地址 [Atlas V2 预发布](https://zijin-atlas-v2-rc.onrender.com/)，Render 服务 `srv-dc9937vlk1mc73e6pcn0`，首次部署 `dep-dc9938flk1mc73e6pdog`。Render 回读分支 `release/atlas-v2-rc`、实际部署 Git `6150f1ac439e80198fdf2f55a4dcda03e73316ac`、Docker、新加坡、Free 层、独立 URL 和关闭自动部署。构建对应仓库根目录 Dockerfile。
- Render 使用 staging 专用 PostgreSQL 登录角色，保留证书校验与服务进程连接池。以 `/api/v1/health` 实测连接。管理员口令、会话密钥均独立。公开查询仍返回 31 篇发布文献。未登录访问管理文献、审计及模型外发均为 401，直接读取草稿、后端种子文件和环境文件路径均为 404，跨来源登录为 403。
- 公开 HTTPS 测试完成录入、核验、编目、授权和发布，收藏室、地图、矿脉图、研究室及透镜可见。Render 管理命令重启后，原登录会话、文献版本、授权、审计及 6 条模型用量记录一致。随后撤权、撤回、归档，五处公开读端均失效。本次公网模型成功引用隔离验收件的独立授权原段，正式馆藏的课程授权保持原边界。
- 首次发布到外部探针健康的观察窗口约 82.9 秒，包含等待构建上线。热态馆藏 API 六次采样为 261–509 毫秒，受测试机器网络影响。Render CLI 重启流程在接受命令后等待了 15 秒，再观测到约 7.1 秒后健康响应。16 分钟无探测后，首次健康请求约 16.6 秒恢复，原管理员会话有效并读回 31 篇正式馆藏。
- 50 项本机浏览器和 13 项后端测试通过，含预发布会话独立性、撤权和政策归因复现。部署与回归使用的均是原有界面结构。公网移动端采用 Chromium 移动模拟。

公网两种视口各检查 8 条深链接，证据透镜原句、正文与快捷返回通过。8 处矿区均进入测绘、版画及水彩模式，同设备切换前后未降低画布分辨率。最终 Neon 对账为 31 件发布、5 件草稿、2 件独立归档验收件、78 条审计、128 个研究词及 145 条公开关联。预发布数据库角色可录入文献，无权删除文献或审计、创建 schema 对象、创建数据库或角色。P2 在 staging 会话临时表验证第 21 次申请被拒绝，业务账本维持 6 条且未外发模型请求。

证据目录为 `D:\benkeshengxiangmu\_qa\atlas-p2`。

| 内容 | 文件 |
| --- | --- |
| 实际服务、部署 SHA 和旧服务最后一次部署 | `render-service.json`、`render-config-readback.json`、`render-deploy-readback.json` |
| Neon 到期、加密快照和恢复 | `neon-expiration.json`、`atlas-v2-staging-upgraded.backup.dpapi`、`backup-restore.json`、`backup-sha256.txt` |
| 公网业务录屏、重启和归档回读 | `p2-render-lifecycle.mp4`、`render-public-lifecycle.json` |
| 公网路由、矿区、权限、热态性能 | `render-public-smoke.json` |
| 首次上线健康和空闲恢复计时 | `render-readiness.json`、`render-idle-wake.json` |
| 云端数据对账、权限、上限和政策复验 | `p2-cloud-staging-proof.json`、`groq-policy-retest.json` |
| 静态检查与回归 | `git-secret-scan.json`、`frontend-dist-audit.json`、`npm-audit-fixed.json`、`p2-typecheck.log`、`p2-lint.log`、`p2-backend.log`、`p2-browser-release.log` |
