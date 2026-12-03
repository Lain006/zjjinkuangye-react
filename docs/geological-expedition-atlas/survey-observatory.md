# 第四站 D0–D1 · 地质测绘与证据观测

本文记录 `5247f0f` 当时的三图版与六空间。抚阳已基本通过此阶段，并取消 D2、D3。当前首页 III 和分析页采用[五空间方案](five-spaces.md)，历史截图和录屏保留供对照。

2026-12-03 · [标准构建 /analytics](http://127.0.0.1:3051/analytics) · [标准构建的手记首页](http://127.0.0.1:3051/)

## 基线与范围

阶段性人工验收过的手记、收藏室、风险地图和共享图鉴样式集中在 `59cc70f`。成熟 React V1 的可恢复基线为 `baseline/react-v1-paper@c45f338`。第四站只交付图版空间和证据矿脉剖面。

标准构建原先由 `VITE_JOURNAL_HOME` 决定是否显示已验收手记。现在 [App](../../frontend/src/App.tsx) 的 `/` 直接挂载同一个 Journal。折页、海岸线、矿区、输入、父子反旋、全幅图版和六空间由原组件管理。标准 Vite 配置沿用 5233 的原样式，直接在 HTML 头部配置浏览器翻页。5233 仍可单独预览。

| 图版 | 实际代码和保护点 |
| --- | --- |
| I · 证据矿脉剖面 | [AnalyticsPage](../../frontend/src/AnalyticsPage.tsx) 调用 [CategoryDistribution](../../frontend/src/CategoryDistribution.tsx)。沿用 V1 按条数分配带宽、同源分流、非重复空闲流光、悬停优先和同查询下钻。绘图采用 [VeinEngraving](../../frontend/src/atlas/survey/VeinEngraving.tsx) 和 [剖面几何](../../frontend/src/atlas/survey/veinGeometry.ts)。 |
| II · 文献年代测量仪 | 继续运行 [EvidenceCharts 的 MonthTimeline](../../frontend/src/EvidenceCharts.tsx)。年份、月份、回放与当月文献链接照常可用。 |
| III · 全球证据测绘仪 | 继续运行 [RegionGlobe](../../frontend/src/RegionGlobe.tsx) → [globeDrawing](../../frontend/src/globeDrawing.ts) / [globeRelief](../../frontend/src/globeRelief.ts) → [NASA 浮雕资产](../../frontend/src/assets/earth-relief.webp)，原光照、地形、拖动、键盘和地区下钻保留。 |

II、III 的核心源文件和底图可与 `c45f338` 逐文件比较。D0 只提供 Atlas Shell、图版索引、原展品周围的羊皮纸控件与待精修提示。收藏室、风险地图、手记绘制与轨道目录以及后端在 `59cc70f` 之后的源码差异为空。

## 制版依据与来源

- Berghaus 1845 年手工设色剖面把构造线与标注分列，图版采用同样的墨线先赋形、主题引线外置办法。馆方对公有领域数字图像给出复制条款。这一页用作阅读参考。 [Linda Hall 图鉴](https://www.lindahall.org/about/news/scientist-of-the-day/heinrich-berghaus/) · [馆方权利说明](https://www.lindahall.org/research/using-the-library/document-delivery-and-image-reproduction/)
- Aspen Mountain Sheet 给出沿层边界、异向排线填充及连续图例。主题矿脉的矿物颜料固定，岩层用不同排线方向补足区分，版面以精密细框收束。Rumsey 对馆方数字扫描规定了使用与署名条款。本次实现采用原创矢量剖面。 [Aspen Mountain Sheet](https://www.davidrumsey.com/luna/servlet/detail/RUMSEY~8~1~36235~1200289:Aspen-MountainSheet-) · [馆方权限](https://www.davidrumsey.com/about)
- Downieville 的 1897 年图鉴分别安排地形、历史地质、经济地质和剖面。原剖面图用窄白边切出剖面带，侧栏以色样读出岩层。D0 采用分版索引、图版分界与对齐测绘记录，读数是实际文献条数和占比。 [McCune 馆藏](https://www.mccunecollection.org/Atlas%20Downieville%20Folio%20California) · [馆藏剖面](https://www.mccunecollection.org/images/Atlas%20Downieville%20Folio%20California/%5B014%5D%20Structure%20Section.jpg) · [USGS Folio 37](https://pubs.usgs.gov/publication/gf37)
- Chartogne 的版画、范围内着色和测绘锚点沿用本站第二站的研究。剖面把 Terrain Engine 的笔触扰动转为轻量 SVG 采样，复用其原始刻线散列公式与分层绘制思路。入场用墨线行笔、颜料软边显影，选中沿读数引线加重墨色。纸纤维复用手记的原创 `rag-paper.webp`。 [Chartogne-Taillet](https://chartogne-taillet.com/en) · [制作方技术文章](https://medium.com/@hello_11138/chartogne-taillet-experience-site-case-study-53431d5f75f7) · [本站 Terrain 证据](station-02-chartogne.md) · [原创纸面来源](../../frontend/src/expeditionJournal/art/asset-sources.md)

D1 图版显示的是文献主题的分布和条数。断层、围岩和矿物颜色用于示意，真实矿床形状、测量和储量在此图版的数据范围之外。外部馆藏、参考照片和原站作为观察资料，运行版由项目原创矢量和既有项目材质组成。

## 状态与业务口径

- 图例使用后端同一份 `topicOptions`，动态合并 `/api/v1/analytics` 的 `topics` 和 `total`。占比以同一范围内的已发布总量为分母。API 省略的类别显示 0 条、0%，在剖面里没有对应带宽。稳定的主题顺序让重新计数时还是同一条矿脉。
- 图形和目录可互选。悬停或键盘聚焦更新右栏预览，点击锁定。进入同条件收藏目录保留关键词、地区、来源、旧分类和日期。已有主题过滤排除的条目仍显示 0，取消当前主题过滤后可查阅其他主题。
- `view` 继续承载三个展品，`vein` 是前端保留的选中主题。返回和前进由浏览器历史恢复，两者均不发送给 API。阅读来源详情所产生的历史记录依然由收藏室处理。
- 取数时标明上次读数并临时收起该读数的操作。新结果从当前带宽平滑过渡。暂停或减少动态时完整显示读数，按键、触碰、空结果和下钻仍可用。生产环境之外的验证使用本地隔离库。

## 验收文件

| 内容 | 证据 |
| --- | --- |
| V1 与 D1 相同视口 | [桌面对照 1440 × 900](../../../../_qa/atlas-survey-d0-d1/compare-1440.png) · [手机对照 390 × 844](../../../../_qa/atlas-survey-d0-d1/compare-390.png) |
| 高清静帧 | [完整桌面 2880 × 1800](../../../../_qa/atlas-survey-d0-d1/survey-1440.png) · [完整手机 780 × 1688](../../../../_qa/atlas-survey-d0-d1/survey-390.png) · [图版细节](../../../../_qa/atlas-survey-d0-d1/engraving-hd.png) |
| 触屏和窄屏 | [390 全页](../../../../_qa/atlas-survey-d0-d1/survey-390-full.png) · [320 首屏](../../../../_qa/atlas-survey-d0-d1/survey-320.png) · [768 转折](../../../../_qa/atlas-survey-d0-d1/survey-768.png) · [尺寸及触控检查](../../../../_qa/atlas-survey-d0-d1/review.json) |
| D0 保留展品 | [年代测量仪](../../../../_qa/atlas-survey-d0-d1/survey-time.png) · [NASA 浮雕地球仪](../../../../_qa/atlas-survey-d0-d1/survey-regions.png) |
| 实际连续操作 | [1440 × 900 MP4](../../../../_qa/atlas-survey-d0-d1/survey-walkthrough.mp4) · [关键操作时间及 SVG 投影](../../../../_qa/atlas-survey-d0-d1/recording-checks.json) |
| 数据口径 | [隔离库只读逐条件结果](../../../../_qa/atlas-survey-d0-d1/data-verification.json) |
| 浏览器回归 | [Playwright 全量日志](../../../../_qa/atlas-survey-d0-d1/playwright.log) · [收藏室墙图单项复测](../../../../_qa/atlas-survey-d0-d1/room-recheck.log) · [Impeccable 扫描](../../../../_qa/atlas-survey-d0-d1/impeccable.json) |

隔离 PostgreSQL 只读事务与公开 API 逐条核对 31 条文献，覆盖 39 组筛选及 207 个同条件主题下钻。用数据库副本 `atlas_survey_qa_20261203` 执行自动发布和归档回归。

## 实测记录

- 对照图左侧为冻结 V1，右侧为 D1。同一 Edge、CSS 视口及隔离库数据。新版图版采用 1440 × 900 横向布局和 390 × 844 紧凑剖面。320、768 和 1024 像素宽度也逐视图核过横向溢出。390 像素全馆首屏的下钻按钮完整位于底部索引上方。
- 46.32 秒连续录屏由标准手记的测绘仪器台进入。图版显影前、中、后和继续流光时，SVG 的投影宽高、缩放和路径数量相等。图形按矢量绘制，出入场和切换不调整绘制分辨率。选中、预览和静帧分别可见于[悬停画面](../../../../_qa/atlas-survey-d0-d1/survey-hover.png)与[显影画面](../../../../_qa/atlas-survey-d0-d1/survey-reveal.png)。
- 标准构建的 [首页](../../../../_qa/atlas-survey-d0-d1/formal-3051.png) 与 [5233](../../../../_qa/atlas-survey-d0-d1/accepted-5233.png) 对照了相同测绘仪器聚焦状态、六个展位与舆图层。Node 24 的类型检查、ESLint、构建与 PostgreSQL 集成测试 4 项通过。
- Playwright 全量运行 36 项，35 项首次通过。原收藏室墙图的点击用例首次等待超时，隔离复跑 2 次均通过。D0–D1 的图例、流光、触屏、零记录、宽度过渡与下钻返回用例均在全量运行中通过。
- Impeccable 源码扫描为 0 条。Edge 桌面与模拟触屏的图版 I、II 各通过两次 axe A/AA 扫描。图版 III 保留 V1 的既有问题，全球条目的可访问名称未包含可见的「无单点坐标」。[V1 回查](../../../../_qa/atlas-survey-d0-d1/v1-legacy-axe.json)
- 实体手机的操作与现场效果待人工验收。全部开发和验证工作在本地工作树及隔离数据库内。
