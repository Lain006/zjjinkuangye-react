# V2 验证记录（React V2 · ASSAY ATLAS）

> 本文只记录**实际执行过**的命令、真实数字与证据位置；没有执行的项目明确标注“未验证”。
> 验证日期：2026-12-01（Asia/Saigon）。基线：`feat/react-v2-art-direction`，V1 参考 `b315b75`。
> 视觉与动效契约：[DESIGN.md](../DESIGN.md)；对比截图：[screenshots/](screenshots/)。

## 1. 环境

| 项目 | 值 |
|---|---|
| 前端 | React 19.2 / Vite 7.3.8 / TypeScript 5.9 / Motion 12 |
| 后端 | Express 5 / Node.js 24.22.3 / pg |
| 本地数据库 | 嵌入式 PostgreSQL 18.7（`.local/pg-runtime`，端口 5433，独立数据目录），不接触 Neon 生产库 |
| 生产数据库 | Neon PostgreSQL（免费版，新加坡），本轮**只读参考，未写入** |
| 浏览器 | Microsoft Edge（Playwright `channel: 'msedge'`），DPR 1 / 2 均测 |
| 数据 | 课程种子 34 条，已发布 8 条；主题 3 个有数据 / 地区 2 个 |
| 生产构建 | `frontend/dist`，由本地 Express 在 `http://127.0.0.1:4330` 托管测 |

## 2. 质量门禁（真实命令与结果）

| 检查 | 命令 | 结果 |
|---|---|---|
| 类型检查 | `tsc --noEmit`（frontend + backend） | 通过，0 错误 |
| Lint | `eslint .` | 通过（0 error） |
| 生产构建 | `vite build` + `tsc -p backend` | 通过；前端入口 424.4 kB（gzip 138.8），分析页按需 104.6 kB（gzip 47.6），xlsx 按需 365.4 kB（gzip 123.6） |
| 后端测试（真实 PostgreSQL） | `node --test test/*.test.ts`（`TEST_DATABASE_URL` 指向本地库） | **4/4 通过**：发布/采集/可见性/审计/会话生命周期、输入边界、种子合法性、真实 HTML 抽取 |
| E2E | `playwright test tests/v2-platform.spec.ts`（Edge，生产构建，独立 e2e 库） | **8/8 通过**：首页真实计数与取芯、首页搜索、文献库检索/筛选/深链/越界页纠正、详情出处、分析三视图与键盘、管理端登录→归档→重发→审计→退出、axe 两档 |
| 无障碍 | axe-core WCAG 2/2.1 A+AA，7 路由 × 1440/390 共 14 次 | **0 violations**。修复过程：① 弱化文字对比度 4.28–4.43 → 上调 token；② 独立审查发现全站动效按钮 `label-content-name-mismatch`（aria-label 未包含可见文字），已改为与可见文字一致 |
| Impeccable detect | `impeccable.cmd detect --json frontend/src` | 首轮 3 条（side-tab 强调边、圆角+粗强调边、回弹曲线）→ 修复 → 复跑 **`[]`** |

E2E 覆盖的真实业务链：公开 API 与页面数字一致；归档后公开 API 立即不可见；重新发布后恢复可见；审计出现「发布资料」记录；错误口令被拒绝并显示服务端消息；退出后回到登录表单。

## 3. 性能与渲染清晰度（生产构建，Edge，本地）

测量脚本：`.local/v2/verify.mjs`（LCP/CLS 用 PerformanceObserver；地球仪 rAF 采样 2 秒；DPR 由 `devicePixelRatio` 与 canvas backing store 对照）。

| 页面 | 宽度 | LCP | CLS | 横向溢出 |
|---|---|---|---|---|
| 首页 | 1440 | 460 ms | 0.0017 | 无 |
| 文献库 | 1440 | 276 ms | 0 | 无 |
| 详情 | 1440 | 152 ms | 0 | 无 |
| 分析·主题 | 1440 | 464 ms | 0 | 无 |
| 分析·时间 | 1440 | 420 ms | 0 | 无 |
| 分析·地区 | 1440 | 672 ms | 0 | 无 |
| 管理端登录 | 1440 | 460 ms | 0.0108 | 无 |
| 首页 | 390 | 340 ms | 0.0007 | 无 |
| 文献库 | 390 | 140 ms | 0 | 无 |
| 详情 | 390 | 176 ms | 0 | 无 |
| 分析·三视图 | 390 | 368–452 ms | 0 | 无 |
| 管理端登录 | 390 | 444 ms | 0.0145 | 无 |

\* 分析页首次加载含按需 chunk，CLS 在多次采样中为 0–0.0286（均 < 0.1 的“良好”阈值），为 Suspense 占位到内容的高度变化，非布局错乱。

**地球仪（关键清晰度）**

| 指标 | 实测 |
|---|---|
| 渲染路径 | `data-mode=webgl`，`contextLost=false` |
| Canvas backing store | CSS 720×430 → backing **1440×860**（DPR 2，1:1 设备像素） |
| 标注层 Canvas | CSS 720 → backing 1440（同样 DPR） |
| 自转帧间隔（2s，1440） | 121 帧；中位 **16.7 ms**，p95 **17.2 ms**（约 60fps） |
| 减动效 | `html[data-motion="paused"]`，前后 1.2s 截图字节一致（静止），内容仍可操作 |
| 回退 | WebGL 创建失败/上下文丢失 → 自动切 Canvas 2D 浮雕（同一纹理、光照、交互、真实计数） |

**清晰度策略**：动画中不降分辨率；地球仪用原生 WebGL + 法线贴图 + mipmap + 各向异性；标注与文字按 DPR 绘制；岩芯/剖面/刻度全部矢量。性能不足时删除底纹漂移等装饰，不降低核心图形质量。

## 4. 响应式与无障碍

- 320 / 390 / 768 / 1024 / 1440 五档：`documentElement.scrollWidth == innerWidth`，无横向溢出。
- 键盘：跳转链接 → 主导航 → 页脚；分析页 tablist 支持 ←/→/Home/End 且自动激活；地球 canvas 可聚焦并用方向键旋转；岩芯编录为 7 个真实按钮；管理端表单 Enter 可提交；`:focus-visible` 全局可见。
- 触控：分页/取样控制/地球索引/编目行 ≥ 44px；移动端悬停信息不丢失（切开层常驻）。
- 对比度：暗场弱化文字 #8b988e（≥4.5:1）、纸面弱化文字 #5f6a60（≥4.5:1），axe 0 违规。

## 5. 真实数据链路

- 页面数字来自 Express + PostgreSQL：`/api/v1/analytics` total=8、regions=2、topics=3，与首页统计、分析页总数、地区索引、主题图例逐一对照一致。
- 后端集成测试在真实 PostgreSQL 上覆盖：发布、采集预览、未发布隔离、审计、Cookie 会话、密码轮换后旧会话失效、链接去重、事务回滚。
- 数据库迁移 3 个（`001_initial`、`002_document_editorial`、`003_evidence_source_url`）在本地 18.7 上执行成功；生产 Neon 为 PostgreSQL 17，本轮未访问写操作。
- DBeaver 展示能力沿用 V1 已验收流程（只读角色查询、截图证据在旧验收记录中）；本轮使用本地库验证，未连接生产。

## 6. V1 / V2 对比截图

| 对比 | 文件 |
|---|---|
| 首页 | [compare-home.jpg](screenshots/compare-home.jpg) |
| 文献库 | [compare-library.jpg](screenshots/compare-library.jpg) |
| 地区分析（浮雕地球） | [compare-analytics-regions.jpg](screenshots/compare-analytics-regions.jpg) |
| 主题分析 | [compare-analytics-topics.jpg](screenshots/compare-analytics-topics.jpg) |
| 时间分析 | [compare-analytics-time.jpg](screenshots/compare-analytics-time.jpg) |
| 文献详情 | [compare-detail.jpg](screenshots/compare-detail.jpg) |
| 管理端登录 | [compare-admin.jpg](screenshots/compare-admin.jpg) |
| 移动端首页 | [compare-mobile-home.jpg](screenshots/compare-mobile-home.jpg) |

V1 截图来自 `b315b75` 本地 worktree 的真实运行（同一份数据库种子、同一 API），V2 截图来自生产构建；两侧均为真实浏览器渲染。

单独大图：`screenshots/v2-*.jpg`（1440 桌面 7 页 + 390 移动端首页/地区分析）。

## 7. 独立审查（Impeccable 流程）

- **上下文**：`impeccable context --target .` 正常加载 PRODUCT.md；指出缺少 DESIGN.md（本轮已补）、detector 需手动运行。
- **机械检测**：首轮 3 条告警（见第 2 节），修复后 `[]`。
- **评审方式**：按 `reference/critique.md` 的硬性要求，派出两个互相隔离的子代理：A 仅看截图/源码做设计评审，B 独立跑检测器、axe、键盘、性能、清晰度与数据一致性；两者不共享结论。用户已明确授权并行子智能体，因此未降级为单上下文。
- **评审结论**：两个隔离子代理均已完成（见 7.1 / 7.2）。设计评审给加权 77.5/100，主要问题集中在「伪切开、键盘承诺、库页通用表单、地球仪首屏、金色风险、移动端管理端」；技术审查见 7.2。
- **实际修复（评审后）**：首页岩芯卡切开改为 clip-path 自上而下显露（不再上滑压字）；编录补 ↑↓/Home/End 键盘导航并修正提示文案；标题强调色由黄铜改为赤铁色、导航选中线改孔雀石绿（黄铜只留读数）；地球仪舞台收紧到 720×430（首屏可见更多）、方位环刻度增强；主题图例/地区索引加“取样刻线”反馈；按钮/标签/分页补压印式 active；分类标签由药丸改为 2px 切角；管理端登录区在 390 宽改为单列流程（修复旧插画槽残留导致的错排）；微字与弱化色上调到 ≥11px / ≥4.5:1。修复后重跑：构建通过、axe 8 次扫描 0 违规、E2E 8/8、Impeccable detect `[]`。
- **未采纳/保留**：文献库仍使用原生 select/date（可靠性与可访问性优先，已加切角样式，不改业务控件）；7 层中 5 层为空是真实数据，保留“无样段”表达而不是隐藏；“岩芯断裂”是断裂线扫过视口，不是内容切成两半（DESIGN.md 措辞已按实际实现描述）。

### 7.2 技术证据审查（独立子代理 B）

结论：**有条件通过 → 修复后通过**。B 独立跑检测器、axe、键盘、DPR、帧率、减动效、数据一致性与控制台，主要数字：

| 项目 | 结果 |
|---|---|
| Impeccable detect | `[]` |
| axe（6 路由 × 2 宽度，共 12 次） | 修复前 1440 每页 1 条 `label-content-name-mismatch`；修复后复扫 **0** |
| 横向溢出（7 路由 × 5 档 = 35 次） | 0 |
| Console error / pageerror | 0 / 0 |
| 地球仪 surface / annotations DPR | 1.000 / 2.000（两 canvas 同比例），mode=webgl，ctxLost=false |
| 自转 rAF（2s） | 121 帧，median 16.7ms，p95 16.8ms，无 >33ms 帧 |
| 首页滚动 / hover 长任务 | 0 长任务；hover 期 1 帧 66.8ms（可接受） |
| 减动效 | `data-motion=paused`、暂停按钮 disabled、地球两次截图字节相同 |
| 数据一致性 | total 8 / regions 2 / topics 5-2-1 / 月份 4 条与 API 全部一致；q、region 下钻数量一致 |
| 键盘抽检 | skip link、导航、tablist 方向键、canvas 方向键旋转且不滚动页面、登录 Enter 提交与错误提示均通过 |
| 触控目标 | 修复前 20 个 <40px；修复后 390 宽仅剩 1 个正文标题链接（已用 padding 扩大命中区），交互控件均 ≥40–44px |

B 未验证项（如实保留）：分页键盘顺序（本地仅 8 条数据 = 1 页，分页组件未渲染）、管理端登录成功后的表格键盘（避免副作用）、移动筛选弹层内的 axe/键盘循环、WebGL 不可用回退、真机触控手感。

**由 B 发现并已修复的问题**
1. 全站动效按钮可见文字与 aria-label 不一致（WCAG 2.5.3）→ aria-label 改为「暂停动效 / 播放动效 / 动效已减弱」，长解释移入 title。
2. 触控目标不足：12 个月份按钮在 390 下宽度 28.7px → 移动端改为 6×2 两行；地球「暂停自转」38px、全站动效按钮宽 39px → 补到 44；页脚/内联文字链接 34–36px → 40（移动 44）；正文标题链接用 padding 扩大命中区。
3. 地球 canvas 焦点环弱于全局 → 统一 2px accent 焦点环。
4. 搜索框仅父容器边框变色 → 增加 1px accent 外环，焦点更明确。

**评审未采纳/需说明**
- 页脚文字链接与正文内联链接不强制 44px 方块（会破坏排版），已提升到 40px 并为正文链接扩大命中区；这是有记录的、有理由的偏离。
- 分页在本地数据量下无法实测，保留 V1 既有分页逻辑并在数据量 ≥9 时可用。

## 8. 期末考核要求核对

| 要求 | 状态 | 证据 |
|---|---|---|
| React 前端 | 满足 | `frontend/`，React 19 + Vite；本轮进一步重构 |
| Node.js 后端 | 满足 | `backend/`，Express 5 + Node 24 |
| 实际接入数据库 | 满足 | PostgreSQL + pg，迁移/种子/集成测试真实执行 |
| 真实前后端通信 | 满足 | 所有页面数字来自 API；E2E 验证归档/重发后公开 API 变化 |
| GitHub 项目地址 | 满足 | 仓库地址在 README |
| 公网前端 URL | V1 在线；V2 待授权发布 | `https://zjjinkuangye-react.onrender.com/`（当前为 V1 构建） |
| 后端 API 地址 | 满足 | `/api/v1/documents`、`/api/v1/analytics` |
| 答辩展示数据库工具 | 满足（沿用 V1 只读角色流程） | 本地库已用于本轮验证；生产只读连接沿用旧验收记录 |
| 项目文档与个人报告材料 | 部分 | README / DESIGN / VERIFICATION / SKILLS-LOG / 对比截图已更新；个人报告按老师模板由本人填写 |

## 9. 未完成与限制

1. **生产发布未授权**：未推送 `main`、未触发 Render。公网仍是 V1。发布需用户确认后执行，步骤见 `docs/DEPLOY.md`（以本轮构建为准重新构建镜像）。
2. **物理手机未测**：本轮为 Edge 桌面 + 390/320 视口模拟；真机触感需现场复核。
3. **Safari/Firefox 未测**：WebGL2 路径在 Chromium 内核浏览器实测；其他内核走 WebGL1/Canvas2D 回退，未实测。
4. **管理端只做视觉层**：业务 DOM 与逻辑保留，类名仍部分依赖旧结构。
5. **独立审查的个别建议可能因时间/授权不执行**：会在第 7 节逐条如实记录。

## 10. 生产发布方案（待授权）

1. 在本地确认 `npm run typecheck && npm run lint && npm run build`、后端测试、E2E 全绿（本轮已达成）。
2. 用户授权后：将 `feat/react-v2-art-direction` 合并/快进到 `main` 并推送；Render 使用仓库现有 `render.yaml` 自动构建（Dockerfile → Express 托管 `frontend/dist`），环境变量沿用现有 Neon `DATABASE_URL` / `ADMIN_PASSWORD` / `PUBLIC_ORIGIN`，不需要改数据库结构。
3. 部署后验证：`/api/v1/health`、`/api/v1/documents`、首页/文献库/分析/管理端四页、移动端 390 截图、控制台无错误；与本地构建截图对照。
4. 若需回滚：Render 选择上一部署版本即可；数据库无迁移变更（V2 未改表结构）。