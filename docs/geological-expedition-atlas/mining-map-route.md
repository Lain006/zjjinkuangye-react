# 风险地图 · 正式路由验收

本轮以抚阳阶段性通过的 `882e41d` 为艺术基线，集成已验收的紫金山、Veliki Krivelj、Čukaru Peki、Buriticá、Kamoa–Kakula。验收环境在本机独立工作树。

- [正式 /map · Express 本地构建](http://127.0.0.1:3051/map)
- [独立实验入口 · Vite](http://127.0.0.1:5211/reference/mining-atlas/)
- [跨模块录屏](../../../../_references/geological-expedition-atlas/evidence/atlas-map-route/map-archive-walkthrough.webm)
- [五处艺术基线与地理来源](mining-atlas-expansion.md) · [保留的候选清单](mining-atlas-candidates.md)

## 路由与交互

现有顶部导航和 Expedition Atlas 图鉴总索引均可进入 `/map`。地图用原 Shell 的图鉴索引、全站动效开关和位置标识。地图自身视图使用已验收的版画、水彩、动态测绘、镜头和地理数据。Shell 集成新增 50px 索引条，地景按可用视口适配。可从任一地景回到测绘或全球总图。独立入口用于对照同一引擎，使用自己的浏览器路由上下文。

- 地图 URL 可表达 `site/view`、`paint/angle`、`desk/record/page/relation` 及共用过滤字段 `q/region/topic/category/sourceType/dateFrom/dateTo`。旧链接的 `year` 仍可解析。浏览器前进与后退恢复 URL 对应状态。关键词一次编辑先留历史点，后续输入合并至同一条。
- 地图可带同一查询去高效研究或文献详情。研究台可将当前地区、主题、来源、日期等带回地图，地图原来的场景、色彩、观察点、证据展开状态可从返回地址还原。同条件时保留地图分页和记录，筛选范围改变时重置分页和旧记录。两个列表各用各自分页大小。
- 全站暂停跨地图、收藏室和研究页复用。系统减少动效时保留地景操作和跳步引导，禁用连续相机动画。
- 三维加载失败时，全球总图、正式馆藏、矿区原始材料和图鉴总索引继续工作。画面重试会创建新上下文，场景切换中的晚到资源不会覆盖当前场景。

## 数据与证据口径

正式馆藏通过 `/api/v1/documents` 和 `/api/v1/analytics` 读取。矿区独立原始资料按当前矿区展示，馆藏筛选仅作用于馆藏与相应课程风险。即使馆藏为零，独立原始材料仍可逐条查阅。历史课程风险来自 `/api/v1/atlas/risk`，正式企业评估为未评估。图上的跨境连线呈现已核实的 RTB Bor 股权投资，实际运输航线另标为尚未核实。

Express 两个入口共用隔离 PostgreSQL `127.0.0.1:55461/atlas_shared`。只读复核确认公开文献 31 条，历史课程标签 27 条（高 9、中 16、低 2），无历史标签 4 条。28 组筛选、31 条详情和同日捕获的公开快照一致。回归测试的写入仅在 `atlas_expansion_qa` 测试库发生。 [逐条件验证](../../../../_references/geological-expedition-atlas/evidence/atlas-map-route/data-verification.json)

## 工程与验收

- Node 24 类型检查、Lint、正式应用及独立预览构建通过。后端测试 4/4，Playwright 回归 33/33，包含本轮 3 项地图专项。桌面总图与移动总图、地景共 5 次 axe A/AA 扫描无发现。
- 首页保持分包。地图总图首次打开时无需地形引擎和 PNG。首次踏勘才加载地形和当前矿区的两张 PNG。
- 去除同一尺寸的绘制缓冲区重复设置和无位移相机过渡。静态相机复用既有投影矩阵，世界总图期间停止场景动画回调。离开路由、切换矿区或重试时释放网格、纹理、RenderTarget、粒子模拟、监听器及 WebGL 上下文。
- 在本地正式构建检验首页 → 地图 → 原始出处文献详情 → 地景 → 研究台 → 地景，以及浏览器的前进／后退。最终录制中创建的 4 个地图 WebGL 上下文均已进入丢失状态。
- Chrome 1440 桌面与 320/390 CSS 像素触屏模拟通过。测试覆盖真实读数、材料计数、关闭和返回、暂不可绘制回退、连续切换和全站动效。DPR 2 仍按 Canvas CSS 尺寸分配 backing store。实体设备、生产环境流量下的帧耗和软件渲染性能待进一步验收。

[Chrome 路线与设备记录](../../../../_references/geological-expedition-atlas/evidence/atlas-map-route/browser-verification.json) · [正式版水彩图](../../../../_references/geological-expedition-atlas/evidence/atlas-map-route/formal-zijinshan-watercolor.png) · [馆藏为零时独立资料](../../../../_references/geological-expedition-atlas/evidence/atlas-map-route/zero-collection-with-primary-sources.png)

### 同条件性能与画质对照

在 Chrome / Intel Iris Xe 上，以 1440×900 独立预览视口、DPR 1 和 1353×760 绘制缓冲区，交替运行冻结版和本版各两次。初始化的 Canvas 宽高属性写入从 12 次降至 2 次，同尺寸返回区域测绘时从 4 次降至 0 次。水彩显影 2.4 秒的帧间隔中位数均为 16.7 ms，冻结版 p95 为 16.8 ms，本版为 16.9–17.0 ms。本版其中一次仍有约 25 ms 的尾部波动，本轮证实的是减少重复重置，短样本未显示持续帧率提升。

冻结版与本版的紫金山水彩中心裁幅逐像素比较，648,450 像素完全相同。图鉴 Shell 顺应视口空间，保持全 DPR 渲染。 [帧间隔原始记录](../../../../_references/geological-expedition-atlas/evidence/atlas-map-route/frame-timing.json) · [图像对照数据](../../../../_references/geological-expedition-atlas/evidence/atlas-map-route/terrain-pixel-comparison.json)

## 验收边界

阶段成果交由抚阳人工验收。3Q、Manono 东北部、Lakkor Tso 保留在候选清单。Oculi Mundi 与 Gallery Engine 属于后续批次。本轮验证仅使用本地分支、隔离运行环境及公开 API 快照。
