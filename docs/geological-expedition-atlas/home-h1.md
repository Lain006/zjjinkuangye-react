# 首页 H1 · 序章与六个研究空间

本阶段从已获阶段性人工验收的 `62be44f` 起步。正式首页继续使用原 `HomePage`。本地实验用独立的 HTML、React 入口和 Vite 输出目录，同时打包既有正式页面，因而可以在同一源内打开业务页并用浏览器返回。

[打开 H1 本地构建](http://127.0.0.1:5229/reference/expedition-home/) · [查看保留的本地正式首页](http://127.0.0.1:3051/) · [原站机制与测量](../h1-oculi-research.md)

## 运行与恢复

从仓库根目录运行以下命令。使用项目要求的 Node 24。既有本地 Express 在 `127.0.0.1:3051` 连接隔离库，验收只需读取公开资料。独立配置只把本机的 `/api` 请求转给该实例。

```powershell
npx --no-install vite --config frontend/reference/expedition-home/vite.config.ts
# 开发预览 http://127.0.0.1:5228/reference/expedition-home/
npx --no-install vite build --config frontend/reference/expedition-home/vite.config.ts
npx --no-install vite preview --config frontend/reference/expedition-home/vite.config.ts
# 静态构建预览 http://127.0.0.1:5229/reference/expedition-home/
```

项目的常规构建以原 `frontend/index.html` 为入口。实验构建写入 `.local/expedition-home/`。原正式地图及首页可在 `62be44f` 检出，Render 发布记录对应 `a1b716e`，本机冻结分支为 `baseline/react-v1-paper@c45f338`。

## 业务与后续接入位置

| 位置 | H1 已连接的业务 | 后续接入点 |
| --- | --- | --- |
| 序章双半球与紫金山近景 | [序章源目录](../../frontend/src/expeditionHome/prologue/)使用既有地形和地理资料制作印版 | 紫金山图版对应 `site=zijinshan`。后续获准后，可在聚焦此图版时延迟载入 `atlas/terrain/index.ts` 的 `loadGround` 与 `createAtlasScene`，沿用该站真实边界和相机。保留印版直至三维首帧就绪。 |
| 空间索引 | [六空间目录](../../frontend/src/expeditionHome/gallery/spaces.ts)集中定义物件、业务链接及开发状态 | [Gallery 引擎](../../frontend/src/expeditionHome/gallery/)供后续可聚焦研究物件共用；路由和权限继续由各业务页面管理。 |
| 图鉴收藏室、全球勘探图 | `/documents?mode=explore`、`/documents?mode=research`、`/map` | 沿用现有 Room、正式地图和五处地景。既有地图可通过原 URL 继续下钻至矿区或证据。 |
| 测绘仪器台 | `/analytics` | 主题在 `CategoryDistribution`，地层年轮在 `EvidenceCharts` 的 `MonthTimeline`，浮雕地球仪在 `RegionGlobe`。这些组件继续使用既有数据和交互；以后可分别链接 `view=topics/time/regions`。 |
| 证据研究室、档案编目室 | 编目室链接受保护的 `/admin`；知识图谱、合规智能体等按目录标记状态 | 管理登录和发布授权留在原维护台。新模块取得可验收路由后再在相应空间注册。 |
| 矿业探索 | 点击深链接打开既有独立展厅《地表之下》的中文入口 | 交付 HTML 与原离线展品 SHA-256 均为 `b8adf0066142783edb6b81a08b4a99fb7b2f94349715d377b9fa5b7d76452af8`。文件内含 Colorfigures MIT 和字体声明。 |
| 接续索引之后的研究内容 | 正式首页仍运行原七专题轮播、最新馆藏、搜索与统计 | 第三层获准后可在 `preview.tsx` 的 `GalleryIndex` 后接入 `FeaturedTopics`、`HomePage` 的真实 API 与查证链路。立体矿纹剖面 `MineralPlate` 可作专题标本；`GeologicBackdrop` 的细微流动可接其纸背，继续服从 `stageMotion`。 |

## 从原站观察到工程实现

Oculi Mundi 的空间总索引在固定视口中让物件沿圆弧依次接近相机，藏品簇提供另一种多方向平移与纵深探索。H1 的六个业务空间有明确顺序，因此采用圆弧和朝向读者的物件正面。用户能在同一处看见开本、折页地图、经纬仪、放大镜与晶簇、木质编目柜、采场剖面。选中一件后，该件保留在场，读签给出业务入口与待开发项。文物和题签的位置在窄屏改为上下排列。

桌面滚轮驱动原生页面滚动，索引段内视口吸附；移动端也可横拖物件。六个有名称的定位按钮和前后箭头提供等价操作。位置由项目自己的投影参数计算，聚焦和返回可用键盘、触摸与浏览器历史重放。直接分享 `?space=map#world-index` 会打开全球勘探图的读签。只分享 `#world-index` 会定位到目录起点。

[GalleryEngine.ts](../../frontend/src/expeditionHome/gallery/GalleryEngine.ts) 接收滚动段、投影视口和当前索引回调，按 DOM 顺序排列带 `data-gallery-plate` 的子元素。调用 `select(index)` 定位、`setFocus(index | null)` 聚焦或归位、`setMotion(allow)` 切换连续插值，卸载时调用 `dispose()`。引擎仅在几何或进度变化时请求动画帧。语义按钮、业务 URL、读签和焦点恢复位于 [GalleryIndex.tsx](../../frontend/src/expeditionHome/gallery/GalleryIndex.tsx)。

六幅透明物件插图由本轮 ImageGen 创作，分件裁剪为原生 WebP，题签和控件使用实时文字。东西半球各为 1056 × 1056，紫金山斜视印版为 2220 × 409，经纬线和坐标为实时矢量及文字。物件聚焦沿用同一份图像，高 DPR 上的细节上限受图版原生分辨率约束。[序章图版的作者、来源与数据许可](../../frontend/src/expeditionHome/prologue/ARTWORK.md)

空间平滑跟随复用项目已移植的 Chronoscape MIT 阻尼函数，收藏室深链直接打开受保护的已有实现。进入正式业务前，物件先向读者推进。实验构建两端使用浏览器原生跨文档过渡，浏览器可用时在两次绘制之间交接；普通链接始终承担导航。暂停与减少动态效果沿用项目偏好。[Chronoscape 许可](../../frontend/public/atlas/CHRONOSCAPE-LICENSE.txt) · [浏览器跨文档过渡](https://developer.chrome.com/docs/web-platform/view-transitions/cross-document)

## 人工验收与验证记录

[图像与录屏总览](../../../../_qa/atlas-h1/index.html) · [桌面索引对照](../../../../_qa/atlas-h1/desktop-gallery-comparison.jpg) · [移动索引对照](../../../../_qa/atlas-h1/mobile-gallery-comparison.jpg) · [桌面聚焦对照](../../../../_qa/atlas-h1/desktop-focus-comparison.jpg)

- **同视口构图。** 原站和样板均在 Edge 158.0.4370.45 采集，桌面 1440 × 900、手机 390 × 844、DPR 1。索引对照均在退出序章后截取。额外验证了 320px、768px 和矮屏布局。[桌面序章对照](../../../../_qa/atlas-h1/desktop-prologue-comparison.jpg) · [移动序章对照](../../../../_qa/atlas-h1/mobile-prologue-comparison.jpg)
- **真实联动。** 桌面实录涵盖滚轮、悬停、聚焦、Esc、目录切换、收藏室、正式地图和浏览器后退。两次进入业务页面均收到浏览器原生跨文档过渡事件；正式地图显示隔离 API 返回的 31 条馆藏。手机实录涵盖半球切换、横拖选中全球勘探图、进入地图和返回后纵向滚动。另逐一打开了高效研究、数据分析、后台登录与独立采矿展厅。[桌面录屏](../../../../_qa/atlas-h1/sample/atlas-walkthrough.mp4) · [触控录屏](../../../../_qa/atlas-h1/sample/atlas-touch.mp4) · [实际路线和矩阵](../../../../_qa/atlas-h1/sample/walkthrough.json)
- **Impeccable 后审。** 实拍检查后修正了地景遮住坐标、远件轮廓重叠、窄屏聚焦偏移、Esc 返回焦点和冷开索引锚点的定位。四档视口的序章、索引和聚焦均未出现文档横向溢出。桌面与手机模拟各三次 axe WCAG A/AA 扫描均无违规；键盘深链、历史恢复、全站暂停及系统减动效通过。双半球上的真实矿区落点另经 Chrome 键盘及触摸验证。[设备与可访问性记录](../../../../_qa/atlas-h1/sample/device-checks.json) · [矿区落点专项](../../../../_qa/atlas-h1/sample/prologue-checks.json)
- **加载与基线。** Node 24 前后端类型检查、前端 ESLint、常规前端构建和实验构建通过。将常规构建放入另一输出目录，41 个文件与本机原正式构建逐一比较，路径和 SHA-256 完全相同。关闭 WebGL 的新浏览器会话可打开首页和聚焦读签；首页首次加载未请求 Room、Terrain、采矿展厅或业务 API。生产数据库与部署均未操作。[构建比较](../../../../_qa/atlas-h1/standard-baseline.json) · [资源加载记录](../../../../_qa/atlas-h1/sample/load.json)

验收范围为本地独立样板。移动端证据来自浏览器触控模拟。真实设备上的画质、触感与本轮艺术取舍留待抚阳验收。
