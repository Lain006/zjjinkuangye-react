# Project instructions

- Preserve the Vue baseline at commit `06e241c` in the separate legacy repository.
- Use Node.js 24 and npm workspaces. Run `npm ci`, `npm run typecheck`, `npm run lint`, `npm run build`, and the PostgreSQL-backed tests before release.
- React code lives in `frontend/`. Express, migrations and the curated course dataset live in `backend/`. Put submission notes and deployment verification in `docs/`.
- Keep application and database configuration in environment variables. Never commit credentials, database dumps, or individual submissions with personal information.
- Explain legacy-to-new behavior and retain public provenance in Simplified Chinese. Use English for API contracts and names in code.

## 当前阶段｜第一批：恢复并冻结成熟 React 基线

- 本轮基线为 `Lain006/zjjinkuangye-react@b315b751078ab28194a3124529bcb3a52d0aeccd`，使用独立本地分支 `baseline/react-v1-paper` 和 worktree `D:/benkeshengxiangmu/_worktrees/zjjinkuangye-react-v1-baseline`。部署记录为 `a1b716e`，两者应用代码相同，差异为 Playwright 聚光灯断言容差和文档。版本选择以实际提交和运行证据为准。
- DSH/ASSAY ATLAS 工作保存在原工作区和 `feat/react-v2-art-direction`（现有提交 `586b1c9`），两个已有工作区及其未跟踪成果均须保护。禁止破坏性重置、清理或强制推送。
- 第一批只恢复、登记、运行和验证原版。视觉组件、样式、业务 API 和生产数据库均处于冻结范围。仅使用隔离的本地 PostgreSQL 和原有课程种子数据，线上核对限公开只读请求。本轮禁止推送、变更 Render 服务或触发部署。
- 使用原有构建和 Playwright 回归，并在真实浏览器核对保护清单。本地预览为 `http://127.0.0.1:3112/`，截图和运行证据在 `D:/benkeshengxiangmu/_qa/zijin-react-v1-baseline-20261202`。每批开发均由抚阳人工验收。完成当前批次后停止，收到下一阶段明确指令才开展后续工作。

## 受保护设计资产

下列位置均为本仓库路径。行为细节以 `docs/SPEC.md` 和成熟基线的实际运行结果为准。后续获准调整材质、色彩、构图和局部动画细节时，保留核心机制与交互质量。删除、替换或降级须有行为对照证据并经人工验收。

| 资产 | 必须保留的行为 | 实现位置 |
| --- | --- | --- |
| 首页立体矿纹剖面 | 顶面等高线与枝纹分四批逐线生长和退去，正面与右侧共享连续波形并跨棱角迁移，中央三段矿脉八秒接合与分离，离屏停住并接续，减少动态显示完整静帧 | `frontend/src/HomePage.tsx`、`frontend/src/MineralPlate.tsx`、`frontend/src/MineralSurface.tsx`、`frontend/src/MineralFaces.tsx`、`frontend/src/home.css`、`frontend/src/mineralFaces.css` |
| 分析页主题分布矿脉 | 七类目录与公开 API 同口径，矿脉宽度按占比，自动流光、悬停优先与点选铜光，键盘操作及按当前条件下钻，选中状态独立于流光 | `frontend/src/CategoryDistribution.tsx`、`frontend/src/AnalyticsPage.tsx`、`frontend/src/analytics.css`、`frontend/src/paper-exhibits.css` |
| 地层年轮及时间回放 | 十二个月保留真实间隔和空月刻度，铜色扫光和局部反光，年份切换、选月、方向键、逐月回放和按日期交集下钻，退场或暂停可停止回放 | `frontend/src/EvidenceCharts.tsx`、`frontend/src/AnalyticsPage.tsx`、`frontend/src/analytics.css`、`frontend/src/paper-exhibits.css` |
| NASA 地形浮雕地球仪 | NASA Blue Marble 地形与海底浮雕、固定侧光与球影、空闲自转、鼠标和触屏拖动、松手惯性、方向键、选区聚焦、真实计数及文献下钻、地区索引与 Natural Earth 回退 | `frontend/src/RegionGlobe.tsx`、`frontend/src/globeDrawing.ts`、`frontend/src/globeRelief.ts`、`frontend/src/globeLand.json`、`frontend/src/assets/earth-relief.webp` |
| 全站地层背景 | 固定浅斜层界与深部错层，沿层轻微流动的纹理、错时伸展和淡出的沉积夹层，跨页同一背景实例与动画时间轴，隐藏或暂停时停住 | `frontend/src/GeologicBackdrop.tsx`、`frontend/src/stage.css`、`frontend/src/App.tsx` |
| 专题轮播 | 七个真实专题，同标签页刷新换题、可见时五秒自动换题、手动切换及单独暂停，指针、焦点、离屏、隐藏及全站暂停联动，空专题保留入口 | `frontend/src/FeaturedTopics.tsx`、`frontend/src/HomePage.tsx`、`frontend/src/home.css`、`frontend/src/paper-ui.css` |
| 跨页连续性与动效控制 | 铜线连接来源入口与结果标题、斜向聚光跟随最后点击或键盘激活、共享暂停状态与标签页内记忆、系统减少动态、保留静态操作能力 | `frontend/src/RouteCarry.tsx`、`frontend/src/Stage.tsx`、`frontend/src/stageMotion.ts`、`frontend/src/stage.css`、`frontend/src/App.tsx` |
| 读数与证据操作 | 分析展品切换保留筛选和选中状态，历史及深链接可恢复，列表随所选记录显示来源预览，详情可返回原检索，保留分页与原文入口 | `frontend/src/AnalyticsPage.tsx`、`frontend/src/Documents.tsx`、`frontend/src/Pagination.tsx`、`frontend/src/filters.ts` |

工程底线继续适用。保持 React、Node.js、真实 PostgreSQL、公开/维护路由（`/`、`/documents`、`/documents/:id`、`/analytics`、`/admin`）和现有查询参数语义（`q/region/topic/category/sourceType/dateFrom/dateTo/page/view`）。保留采集、导入、草稿、发布、归档、审计、Cookie 会话鉴权、同源写保护、来源去重与证据追溯。保留键盘焦点、触控、文字对比、窄屏可读性和 Canvas 像素密度。公开统计须与 API 和筛选后文献数量一致。

## 已登记的独立展品

- 《BENEATH THE SURFACE.｜地表之下 · 紫金矿业》位于 `D:/benkeshengxiangmu/zijin-beneath-the-surface`。独立交付为 `dist/beneath-the-surface.html`，源码在 `src/`，项目记忆为 `MEMORY.md`，嵌入与父页暂停协议见 `docs/INTEGRATION.md`，渲染记录见 `docs/RENDER-QUALITY.md`。
- 画质专项修复前留档在 `D:/benkeshengxiangmu/zijin-beneath-the-surface-quality-20261126/before`。本轮仅登记，展品保持独立。

## 长期目标｜待后续批次授权

- 成熟 React 第一版的原创动效与交互质量是继承基础。改造动因是童趣、手剪纸和纸偶剧场氛围与矿业主题的适配度。后续在保护原版资产的基础上建立成熟的地质、工业艺术与全球矿业视觉语言。
- 参考《一个点的旅程》HTML 的流动轨迹机制，升级贯穿全站的矿脉大地层背景。实际接入前核实参考原件与适用机制。
- 优化独立采矿动画，取消不必要的机械内部精密透视，保留自动播放和随时手动接管。
- 从上学期 Vue 仓库 `Lain006/zjjinkuangye` 梳理并恢复全部业务板块，按板块建立业务和数据验收对照。历史仓库维持只读。
