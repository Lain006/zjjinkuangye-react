# 免费部署与数据库演示

> 当前正式网站是 P3-B 发布的 Atlas V2。生产数据、证据和验收结果见 [正式发布报告](geological-expedition-atlas/p3b-production-delivery.md)。

## 当前生产服务

| 项目 | 当前值 |
| --- | --- |
| React 网站 | [公网首页](https://zjjinkuangye-react.onrender.com/) |
| Express API | [公开文献 JSON](https://zjjinkuangye-react.onrender.com/api/v1/documents) |
| Render 健康检查 | [Health](https://zjjinkuangye-react.onrender.com/api/v1/health) |
| 应用托管 | Render Free，新加坡 |
| 真实数据库 | Neon Free，PostgreSQL 17，新加坡。正式分支 `atlas-v2-production`，数据库 `zj_course`，schema `public`。 |
| 应用提交 | [v2.0.0 · afe6cb8](https://github.com/Lain006/zjjinkuangye-react/tree/v2.0.0) |
| 部署记录 | [2026-12-04 正式 Render 部署](https://dashboard.render.com/web/srv-dc1veqp42hec738ii7j0/deploys/dep-dc9bc0rrjlhs73brapp0) |

现有 Render 服务跟踪 GitHub `main`，自动部署关闭。以仓库根目录 Dockerfile 构建，执行 `npm ci` 与 `npm run build`。Docker Command 显式设置为 `node backend/dist/index.js`，职责为 Express API 和同域静态分发。连接生产数据库后，启动过程无迁移、种子及证据回填。正式服务使用手动部署，避免示例 `render.yaml` 重新创建或覆盖已有服务。

Render 注入 `PORT`，绑定 `HOST=0.0.0.0`，入口设 `PUBLIC_ORIGIN=https://zjjinkuangye-react.onrender.com` 与 `TRUST_PROXY=1`。生产专用 `DATABASE_URL` 使用 `sslmode=verify-full`。原有管理员门禁以 `ATLAS_PREVIEW=1` 生效，`ATLAS_STAGING_HOST` 绑定正式 Neon 端点，使用独立 `ADMIN_PASSWORD` 和 `ADMIN_SESSION_SECRET`。Groq 后端变量为 `GROQ_API_KEY`、`GROQ_FREE_VERIFIED_ON`、`LENS_PROVIDER=groq`、`GROQ_MODEL=openai/gpt-oss-120b`、`LENS_DAILY_LIMIT=20`。提供商免费资格按 UTC 日期检查。模型发送保持授权、会话、限额和提供商状态的原有门禁。

部署检查使用 `/api/v1/health`，实际核对迁移台账和模型账本。构建完成后回读固定 Git 提交、站点健康、馆藏口径、权限、深链接及静态资源。

## 旧版发布记录

2026-11-25 手动部署全站手剪纸版。公网首页、文献库、三个分析视图和维护入口返回与本地生产构建一致的前端资源。浏览器验证了首页自动换题和轻摆、刷新轻摆、三个分析视图、三亚·海南下钻和维护登录页。数据库健康检查通过。发布前后的公开统计总数均为 23 条文献、6 个有记录的主题、20 个发布月份和 7 个地区。[包含浏览器断言修正的 GitHub Actions 检查](https://github.com/Lain006/zjjinkuangye-react/actions/runs/45571022136)

2026-11-24 手动部署地质纸偶剧场版。公网首页、文献库、分析页和维护入口返回与本地生产构建相同的前端入口资源。公网分析资源包含主题分布、文献发布时间轨和地区标本点阵。数据库健康检查通过，发布前后公开聚合结果一致，含 8 条公开文献、3 个主题、8 个发布月份、2 个地区。[GitHub Actions 检查](https://github.com/Lain006/zjjinkuangye-react/actions/runs/45260193312)

Render Free 空闲 15 分钟会休眠，答辩前从校园网和手机流量分别打开首页与真实文献 API，使服务和数据库恢复，再做冷启动和真实设备记录。 [Render 免费服务说明](https://render.com/docs/free)

## DBeaver Community

三个已配置的只读连接及本机安全转发见 [交付报告](geological-expedition-atlas/p3b-production-delivery.md#dbeaver-与数据库材料)。使用 [只读 SQL](geological-expedition-atlas/production-readonly-verification.sql) 核查版本、关系、权限和业务口径。应用和 DBeaver 只读身份分别使用服务环境与应用安全存储。

## 配套回滚

1. 暂停 V2 写入和模型外发。固定最新水位，取得可恢复备份，并核对切换后形成的业务写入与审计。保留 V2 分支。需要回到 V1 时，先核对哪些变更应回放到 V1，哪些须在 V2 分支保留并补录。
2. P3-B 已在本机保留冻结旧库与正式迁移后的加密备份，以及回滚使用的原 Render 环境配置。回滚采用 V1 `a1b716e` 和原 Neon `main/zj_course` 的配对。旧 Dockerfile 默认会迁移、种子、回填，务必保留 Docker Command `node backend/dist/index.js`。Render 历史回滚会恢复旧启动与环境设置，应使用固定旧 SHA 的手动部署。[Render 回滚行为](https://render.com/docs/rollbacks)
3. 从有权限的原工作站使用 [回滚脚本](../scripts/rollback-atlas-production.ps1)。默认只核对服务身份、Free、旧版目标与纯 Express 启动命令。受控工作目录保留经过验证的旧环境和 Render 运维工具。执行需要真实冻结与对账凭证，并提供 `-Execute`。现场检查数据库健康、预定馆藏数和权限后再开放写入。

```powershell
./scripts/rollback-atlas-production.ps1 -OperationsDirectory <受控工作目录>
./scripts/rollback-atlas-production.ps1 -OperationsDirectory <受控工作目录> -ReconciliationProof <冻结与对账凭证.json> -Execute
```

对账凭证需记录 `writesFrozen`、`v2BackupRestored`、`legacyTargetChecked`、`deltaRetainedOrReplayed` 和 `legacyExpectedPublished`。受控备份由原 Windows 使用者解密，另保留可直接切换的原 Neon 分支。
