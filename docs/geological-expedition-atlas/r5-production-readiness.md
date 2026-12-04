# R5 生产数据库与全站接入清单

> 本文是历史 R5 盘点。实现与新验收结果见 [P1 正式应用和 Neon 清单](p1-neon-readiness.md)。

盘点范围为 2026-12-04 的 R5 构建及本机验收数据库。运行时由同域 Express 提供静态页面和 `/api/v1`，以一个 PostgreSQL 连接池读写业务库。下表使用该 API 前缀。生产实际连接、数据库权限和迁移级别待切换前核验。

| 正式入口 | API 与数据库 | 随构建发布的数据与资产 |
| --- | --- | --- |
| 手记 `/` | 页面巡览由本机构建提供，相关文献读数和展位链接接入现有馆藏能力。 | 展位和旧书签映射、海图版画、纸张、矿样、展品图像与动效 |
| 收藏室 `/documents`、详情 `/documents/:id` | GET `/documents`、`/documents/:id`，以 `documents` 的已发布版本为准。 | 三维柜格、版画、字体、纸页。文献详情的外部来源来自该记录 |
| 全球地图 `/map` | GET `/analytics`、`/documents`、`/atlas/geography`、`/atlas/risk`、`/atlas/risk/:id`，使用发布文献和 `atlas_course_risk`。 | 八处坐标、地块、矿区来源登记和资产清单为静态常量。Natural Earth 底图、OSM 参考图斑、GLO-30 地表栅格和 WorldCover 色层随包发布 |
| 证据矿脉 `/analytics` | GET `/analytics`，下钻复用 `/documents` 的主题和日期条件。 | 主题科学图版、课程说明和历史视图重定向 |
| R2 研究室 `/research` | GET `/research`、`/lens/status`。研究词依赖 `atlas_research_records`、`atlas_keyword_evidence` 和 `atlas_public_keyword_evidence`，再与发布版本对齐。 | 卷页版画、交互几何与别名匹配规则 |
| 证据透镜 `/copilot`、透镜 HTML 入口 | GET `/lens/status`、`/research`、`/documents`，POST `/lens/study`。同一检索规则分别用于浏览器降级查证和后端模型取证。 | 透镜与纸层、模型白名单、已审核旧索引原句清单 `backend/data/research-passages.json`。问答回程使用当前标签页的会话存储 |
| 档案编目室 `/registry`、兼容 `/admin`、`/intake` | `/admin/session` 登录和退出，GET `topics`、`sources`、`documents`、`documents/:id`、`audit`，POST `intake`、`documents`、`documents/import`、`documents/:id/{publish,withdraw,archive}`，PATCH `documents/:id`。读写 `documents`、`admin_sessions`、`document_audit`、`document_source_checks`、`document_ai_authorizations` 及研究词表。 | 展陈资产、官方采集来源白名单、一级主题选项和导入解析规则 |

旧 `/report`、`/search`、`/graph`、`/keywords`、`/analysis`、`/dashboard`、`/risk-model`、`/guide`、`/library`、`/about` 在现有正式入口恢复对应业务条件。服务探针为 GET `/livez` 和 `/health`。以 [路由](../../frontend/src/App.tsx)、[API](../../backend/src/app.ts)、[生产构建入口](../../frontend/vite.config.ts) 为准。

## 数据与本机依赖

- 本机馆藏基源为 `atlas_shared`。R3/R4/R5 只读浏览使用 `atlas_five_final_acceptance_qa`，本次读到 31 已发布、1 草稿、7 已归档，其中 30 篇有研究编目、128 个索引词。发布与管理回归用 `atlas_five_final_regression_qa`，API 集成测试用 `atlas_r5_test_qa` 中的临时 schema。A1/A2 编目实验数据库和 5290、5292/5293 等本机监听为隔离验收入口，R4 5405、R5 5406 和 R5 故障验收 5407 为本机 Express 封装。正式构建依赖同域 API。测试草稿、回执、审计与会话均保留在验收环境。
- `backend/data/seed.json`、回填脚本、历史 Vue ID/风险/编目快照以及本机镍资料拆分脚本是导入来源。业务读取以数据库当前状态、ID、版本和原文位置为准。内置 `research-passages.json` 与 PostgreSQL 原文索引有意重叠，目前要求网址、日期、原句、位置及登记授权均匹配才允许发送对应旧摘录。旧 `LENS_PUBLIC_IDS` 保留在验收启动器里，现行后端以 PostgreSQL 授权表为准。八处矿区地貌与来源登记是随包维护的地理资产，发布文献计数仍由 API 计算。
- 模型采用本机已核 Free 的 Groq `openai/gpt-oss-120b`，兼容原 Gemini 分支。本机 27 篇对当前来源修订版具备摘录授权，其中旧已审核索引还受逐段匹配约束。公开访问、出处核对、材料向模型外发许可及用户每页授权分别生效。授权依据按本地课程范围核对，正式公网使用必须逐项明确适用范围。
- 站点用量账本为 `LENS_USAGE_FILE` 指定的 SQLite。记录 UTC 日请求、去标识化客户端摘要、并发占用、模型和 token 计量。现行默认仅在运行目录保存，Render Free 的临时文件系统重启后会失去该账本。上线前须将限额、并发占用、跨重启继续记账放到共享持久存储，优先使用同一 PostgreSQL 的独立表并保持原有上限。核实运营方的 Free 项目当日资格检查和配置注入。[Render 文件系统说明](https://render.com/docs/disks)

## 接入顺序

1. 经明确授权后，在隔离环境用生产只读快照演练备份、恢复、迁移 001–007、幂等重跑及回滚。SQL 结构与课程资料导入分步执行。当前 Docker CMD 启动会执行 migrate、seed 和证据回填 `--apply`，应先从处置流程拆出自动数据写入，使用显式可审计的一次性迁移和受限运行身份。
2. 逐条对比已发布、草稿、归档、原始来源、发表日期、版次、研究词、课程风险、当前授权与真实数据来源。重点核对已拆分的印尼镍路线图草稿与官方新闻稿 ID、独立保留生产已有资料和审计。按确切 ID 和修订版核对批准的公开短摘录，以前的会话和 QA 数据无需导入。对公开模型许可不明的记录保持未授权。
3. 正式切换前核对部署变量、同域路由、代理与 Cookie、数据库连接、静态许可和全部八处资产。用相同筛选断言地图、分析、研究室和收藏室返回相同文献集合，检查深链、授权撤销、素材缺失、模型停用回退、额度跨重启及管理员完整发布流程。公开生产探针与真实设备另行验收。

本轮仅盘点。首次切换、导入、共享限额账本及部署需独立验收。
