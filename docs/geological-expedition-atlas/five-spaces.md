# 五个研究空间与证据查询入口

抚阳于 2026-12-03 基本通过 `5247f0f` 的 D0–D1。本轮保留证据矿脉图的绘制和数据映射，把时间与地区查询归到已有研究空间，取消 D2、D3 及独立采矿展厅集成。验收入口为[本地标准构建](http://127.0.0.1:3051/)。

## 正式研究空间

| 手记展位 | 实际可做的事 |
| --- | --- |
| I 图鉴收藏室 | 取阅专题、查出处。年代轴按发布年份定位，检索支持整月、单日和起止日期。 |
| II 全球勘探图 | 查看地区文献索引，带同一地区和日期进收藏室并返回；进入五处真实矿区地景。首页球仪沿用原有展品。 |
| III 证据矿脉图 | 首页岩层剖切标本通往证据矿脉剖面。正式分析页只保留一个页题、图上读数、当前主题和文献下钻，完整主题图例按需展开。 |
| IV 证据研究室 | 保留原研究手稿和鉴定镜的聚焦展位。业务开发待另行授权。 |
| V 档案编目室 | 从编目柜进入既有维护台。受保护的采集、草稿、发布、归档和审计仍走原接口。 |

正式清单与 H1 历史六站样板各自维护。首页根据实际展位数决定轨道端点、前后按钮与键盘终点。矿脉仍按当前查询下各主题已发布条数分配宽度；显影、可见时流光、悬停优先、键盘和触屏选择共用原图版。[正式空间](../../frontend/src/expeditionJournal/spaces.ts) · [矿脉几何](../../frontend/src/atlas/survey/veinGeometry.ts)

## 历史链接

| 原有入口或状态 | 现在打开的位置 |
| --- | --- |
| `/analytics`、`view=topics`、`vein` | 主题矿脉。返回恢复选中主题及业务筛选。 |
| `/analytics?view=time` | 裸链接到收藏室年代轴。有范围则在目录恢复原 `dateFrom/dateTo` 与关键词、地区、主题、旧分类、来源类型。 |
| 年或月书签 | 支持 `year=2025`、`month=2024-02`、`year=2024&month=2`。有交集时收窄到原日期和所选期间；期间冲突时保留原明确日期。旧测量仪仅存在于当时组件内、未写入书签的选择无法从 URL 还原。 |
| `/analytics?view=regions` | 打开 `/map?desk=1` 与原筛选。数据中的“全球”是独立地区标签；空地区表示全部地区。无单点坐标或零命中的地区仍可查。旧拼写 `/analysis` 下的时间和地区视图也支持同样的跳转。 |
| `/?object=instruments` 或 `space=instruments` | 聚焦 III 证据矿脉图。 |
| `/?object=mining` 或 `space=mining` | 聚焦 II 全球勘探图；打开地图时带上原地区等筛选。 |
| 历史下载地址 `/assets/beneath-the-surface-VWPBa_bU.html?lang=zh` | 进入原展位所描绘的紫金山区域测绘。正式构建仅保留此书签的跳转页。[独立教学原件](../../frontend/reference/expedition-home/exhibits/beneath-the-surface.html)可单独打开。 |

时间和地区视图采用替换当前历史记录的跳转，返回键可直接回到访问来源。归档的 [EvidenceCharts](../../frontend/src/EvidenceCharts.tsx)、[RegionGlobe](../../frontend/src/RegionGlobe.tsx)、[NASA 纹理](../../frontend/src/assets/earth-relief.webp) 及原渲染源码保留在仓库中。

## 课程对照与后续计划

上学期老师下发的五页基础模板包含首页、文献库、关键词、数据分析和项目介绍，并要求把课堂数据从 10 条扩到 30 条。其分析组件包含类别占比、业务环节、风险雷达、低风险比例等读数。扩展 Vue 交付 `06e241c` 另有地图、知识图谱、出海向导、报告等业务。已查的课程原件没有把年代测量仪、NASA 浮雕球或采矿工序动画列为独立要求。[老师目录截图](../../../../老师新要求2.png) · [课堂路由包](../../../../router.zip) · [课堂分析源码](../../../../_temp_extract/views_extract/views/Analysis.vue) · [上学期项目技术报告](../../../../紫金矿业跨境合规平台-项目技术报告.docx)

本轮继续验收真实文献检索、主题分布、时间与地区查询、地图踏勘和后台读写闭环。关键词、环节统计、风险分析和项目介绍仍在[上学期业务映射](library-and-business.md)中逐项跟踪；项目介绍后续可进入手记序章或图鉴序言。本学期 React、Node、真实数据库及前后端通信、公网地址、DBeaver 演示与个人报告的交付要求维持原规格。[实现规格](../SPEC.md) · [答辩与提交材料](../DEMO.md)

## 本地验收记录

| 检查 | 结果与证据 |
| --- | --- |
| 首页自动巡览 | Edge，1280 × 800，从序章开始无操作录制，I → II → III → IV → V，终点自动停稳。全片 41.52 秒，通过解码和浏览器播放、片尾定位检查。[巡览 MP4](../../../../_qa/atlas-five-spaces/home-five-spaces.mp4) · [逐站时间](../../../../_qa/atlas-five-spaces/home-tour-timing.json) · [首页全幅图](../../../../_qa/atlas-five-spaces/home-full-plate-1440.png) |
| 手记输入 | 逐站聚焦与收起、键盘 Home/End、触屏滑动、历史返回及旧入口保留查询。320px 下五个索引均为 44 × 44px。[交互记录](../../../../_qa/atlas-five-spaces/home-interactions.json) · [模拟手机检查](../../../../_qa/atlas-five-spaces/prototype/mobile-checks.json) · [第三站手机截图](../../../../_qa/atlas-five-spaces/home-third-mobile.png) |
| 证据矿脉 | 真实数据库下 31 条、7 个主题。显影、流光与悬停、动效暂停、零结果、下钻和返回由浏览器实测。320、390、1440px 无横向溢出。[桌面](../../../../_qa/atlas-five-spaces/vein-1440.png) · [390px](../../../../_qa/atlas-five-spaces/vein-390.png) · [320px](../../../../_qa/atlas-five-spaces/vein-320.png) |
| 收藏室与时间 | 年代轴连接 14 个实际发布年份，实测年份筛选、单日、日期交集和 2024 闰年 2 月。查询 2 月 1–29 日返回 0 条，与 API 相符。[年代轴](../../../../_qa/atlas-five-spaces/library-chronology.png) · [月份筛选](../../../../_qa/atlas-five-spaces/library-month-filter.png) · [浏览器读数](../../../../_qa/atlas-five-spaces/survey-library-browser.json) |
| 全球勘探图 | 31 条馆藏中“全球”标签有 12 条，“欧洲”有 3 条。地区查询往返收藏室可恢复范围。五处地景均进入踏勘并切换水彩；桌面和模拟触屏的地图证据索引可用。[地区索引](../../../../_qa/atlas-five-spaces/map-region-desktop.png) · [模拟手机](../../../../_qa/atlas-five-spaces/map-region-mobile.png) · [矿区踏勘](../../../../_qa/atlas-five-spaces/map-buritica-field.png) · [五处踏勘与书签](../../../../_qa/atlas-five-spaces/formal-bookmarks-terrain.json) |
| API 与数据库 | 在本地 `127.0.0.1:55461/atlas_shared` 使用只读事务，核对 81 组查询的记录 ID、分组、总数和 501 次主题下钻。[数据库与 API 对照](../../../../_qa/atlas-five-spaces/data-verification.json) |
| 工程与业务回归 | Node 24 类型检查、ESLint、标准构建通过。在隔离副本 `atlas_five_spaces_qa` 运行后端测试 4/4、Edge 端到端测试 37/37，覆盖发布、归档与权限。测试后核对 31 个已发布 ID。[端到端日志](../../../../_qa/atlas-five-spaces/e2e-full.log) · [后端日志](../../../../_qa/atlas-five-spaces/backend-tests.log) · [回归后记录集](../../../../_qa/atlas-five-spaces/post-regression-corpus.json) |

本轮检查使用本机 Edge 及模拟触屏。实体手机触感、其他浏览器及现场艺术观感待人工验收。停止在本地 Git 检查点，生产数据库和 Render 发布维持原状。

## 文献直达与快捷返回修复

`c5ef150` 把 URL 的 `topic` 同时用作业务筛选和实体图鉴的活动状态。跨页进入时会自动解封，目录却要等三维画面报告书页已投影。若场景始终不报告完成，页面留在羊皮纸背景和「取消取册」。在 Edge 用故障注入停止场景交付书页投影，旧构建实际停在该状态 6.5 秒以上。注入复现的是代码中的阻塞条件，无法据此确定现场是何种资源或渲染故障。

- 主题直链和带来源的下钻直接显示纸页目录，目录加载由真实文献请求决定，三维场景无需挂载。实体选册才发起原完整取阅；加载异常、WebGL 上下文丢失或解封后迟迟未投影时，把主动取阅交给纸页继续。[收藏室路由](../../frontend/src/Documents.tsx) · [实体取阅状态](../../frontend/src/atlas/AtlasRoom.tsx)
- 目录、内页和独立详情共用返回链接，刷新仍从网址恢复。矿脉回到原筛选和选中主题，地图回到原矿区、图版及证据查询，不覆盖来源时的查询。继续使用标签页内全站动效设置。[矿脉来源](../../frontend/src/AnalyticsPage.tsx) · [返回地址验证](../../frontend/src/documentReturn.ts)
- [修复前录屏](../../../../_qa/atlas-drill-repair/before.mp4) · [修复后录屏](../../../../_qa/atlas-drill-repair/after.mp4) · [320px 地图下钻](../../../../_qa/atlas-drill-repair/map-directory-320.png) · [浏览器回归日志](../../../../_qa/atlas-drill-repair/regression.log)
- 全量首跑 38 项通过，1 项仍断言直接书签会加载三维场景的故障提示。更新断言为直达目录且无三维场景，独立复跑通过。另实测正常主动取书的投影、合书，及 WebGL 上下文强制丢失后的纸页回退。[更新后复跑](../../../../_qa/atlas-drill-repair/webgl-targeted.log) · [主动取阅](../../../../_qa/atlas-drill-repair/manual-book.png) · [上下文丢失记录](../../../../_qa/atlas-drill-repair/manual-context-loss.json)
