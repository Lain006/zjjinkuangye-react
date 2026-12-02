# 第一站 · 文献图鉴收藏室

开发分支为 `feat/geological-expedition-atlas`，父提交为成熟 React 冻结提交 `c45f338ca07fe9f18d044a4af529eab0274a678f`。研究依据见 [研究首页](README.md)、[Chronoscape 源码](chronoscape-source.md) 和 [业务映射](library-and-business.md)。

## 构图和交互

- 图室以十九世纪地质研究室为构图依据。左侧是层岩示意和矿样，中央实木藏柜收纳七个一级主题，右侧测绘台用于打开分册和查读原始证据。书脊分别使用不同矿物色，封面及衬页共享原创刻线语言。墙图是标注为示意的原创岩层图式。书柜、岩样、仪器、台灯以及书本均为本项目绘制或建模。
- 鼠标光线命中不随书脊抽动的柜格碰撞盒，书本连续向观察者移出。取书的同一个网格从柜格移到相机反投影得到的位置，使用四元数插值转向。封面和背板有厚度，纸芯另有纸张截面。封面越过柜格后沿书脊开盖。关闭时先合盖再沿当前进度回架。快速换册时，前一册继续回架，后一册从自身当前位置接续。
- 页面顶部保留关键词、筛选及分析下钻。裸 `/documents` 默认打开收藏室，旧筛选链接仍直达研究页。显式 `mode=explore|research` 可覆盖呈现方式。两种模式共享 `topic`、既有筛选、`page` 与 `record`。正文可在阅读台打开，也可访问 `/documents/:id`。退回目录时恢复原记录按钮焦点。分册索引提供相同语义的键盘和触屏入口。
- 主题名称来自项目后端一级主题目录。各册计数来自 `GET /api/v1/analytics`，按除主题外的当前条件计算。悬停显示当前范围该主题首条公开记录的来源机构。目录和正文分别来自 `GET /api/v1/documents` 和 `GET /api/v1/documents/:id`。公开馆藏的缺失信息和零计数按 API 如实显示。

## 许可和图版来源

| 来源 | 实际使用 |
| --- | --- |
| Chronoscape © 2026 Ijlal Ahmad，MIT | [固定上游提交](https://github.com/Thre4dripper/Chronoscape-ThreeJs/tree/488c861f9720a22b54f07192f7d936ce3759316b)。从 `Cabinet.tsx` 改作柜体几何合批、固定拾取盒、相机反投影及开盖的连续位姿规则，从 `motion.ts` 取指数阻尼，从 `Flight.tsx` 改作 4×2 折页和分段铰链。 `MapRoom`、`AtlasCard`、`Desk`、`Furnishings`、`Instruments`、`FoldedMap`、`roomState` 用于验证场景分工、灯光状态、辅助索引及纸页交接。完整上游许可随前端公开资产 `frontend/public/atlas/CHRONOSCAPE-LICENSE.txt` 分发。 |
| U.S. Geological Survey，*Geologic map of South America* | [MF-868-A 馆藏登记](https://pubs.usgs.gov/publication/mf868A)、[原始图版 PDF](https://pubs.usgs.gov/mf/0868a/plate-1.pdf)、[USGS 公有领域与署名条款](https://www.usgs.gov/information-policies-and-instructions/copyrights-and-credits)。本地将整张图版栅格化为 3600 × 4383 WebP，保留原图、原比例和图例。前端折叠期间八张面片引用同一张纹理，展开后切换到同一张完整图，同时提供原版 PDF。图版是第三卷的地质参考材料。 |
| 紫金矿业主题原创建模与绘制 | `RoomScene.tsx` 中的柜、桌、灯、窗框、矿样与仪器，`textures.ts` 中的封面、书脊、纸张、木材和刻线，以及页面样式，均为本项目创作。 |

## 本地预览及复验

- 收藏室 [4681](http://127.0.0.1:4681/documents)，成熟 React 冻结版 [4682](http://127.0.0.1:4682/documents)，Chronoscape 原版 [4182](http://127.0.0.1:4182/atlases/)，[Render 公网](https://zjjinkuangye-react.onrender.com/documents)。
- 本地两个 React 预览共用隔离 PostgreSQL 库 `zijin_atlas_preview`。库内的 31 条已发布文献来自 2026-12-02 对 Render 公开文献 API 的只读快照。独立测试库 `zijin_atlas_test` 从现有本地课程测试库复制，测试向其写入临时验证资料。
- 服务结束后，在本 worktree 使用 Node 24 运行 `npm ci`、`npm run build` 和 `npm start`。本机验收启动脚本 `.local/preview-acceptance.mjs` 使用上述两个工作区与同一数据库。关注前后端就绪可访问 `/api/v1/health`。测试将 `DATABASE_URL`、`TEST_DATABASE_URL` 指向隔离测试库，`PLAYWRIGHT_CHANNEL=msedge` 选本机 Edge，执行 `npm test` 和 `npm run test:e2e`。
- Chromium 手势使用真实 Canvas 拾取坐标，移动端使用 Playwright 合成触屏。窗口无 WebGL 时由分册索引开启同一目录。三维场景仅在沉浸模式异步加载，采用按需帧循环、合批静态几何、一次性静态阴影、按开册加载衬页和完整设备像素比。减少动态效果和全站暂停时直接给出同一最终状态。


## 验收记录（2026-12-02）

### 业务与交互

类型检查、ESLint、构建通过。Node 24 运行的 Playwright 为 28/28，其中 24 项为成熟版回归，4 项为收藏室专项。隔离 PostgreSQL 的后端测试为 4/4。

- 以相同的 31 条公开文献运行新收藏室和成熟 React V1。共有七册，计数为 9、3、6、7、2、4、0。数字来自当前本地 API。矿产卷的 6 条文献打开后逐条呈现标题、来源机构和日期。
- Playwright 用鼠标命中实际 WebGL 书脊，核对抽出、读签来源、取书、开盖、正文出处、快速换册、Escape 合书及原触发器焦点。另覆盖键盘、触屏手势、减动效、原文深链、刷新、历史回退、无 WebGL 回退和分页。
- 用跨境资金卷 9 条实际文献复核第二页，研究模式、刷新和回到沉浸模式均恢复第 2 页与同一条文献。将集成测试与现场人工验收独立记录。
- Windows Edge Chromium 中，桌面 1440 × 960 与模拟移动端 390 × 844 的 axe A/AA 检查均为 0 条违规。本次录制页面未捕获页面脚本错误。低端实体设备性能、真实触屏与跨浏览器验收仍待确认。

### 原版与成熟版对照

- Chronoscape 本地原版另行运行于固定提交，录下图室与取出原版图鉴两个状态。新收藏室在独立模型和贴图中使用原版已验证的取书和折页部件，桌面高清截图为 2880 × 1920，移动端为 780 × 1688。
- 成熟 React V1 冻结版与 Render 均在同一 Edge 版本拍摄。本地渲染起点到目标元素可见的一次测量中，收藏室 WebGL 约 1.54 秒，V1 检索列表约 0.21 秒，Chronoscape 原版画布约 1.97 秒，Render 公网检索列表约 2.55 秒。不同页面的就绪条件与联网耗时有差别。这组数据记录本机采样，设备验收仍待进行。
- DPR 2 时收藏室 Canvas 的 1278 × 582 CSS 像素对应 2556 × 1164 backing store。录制中取书至开盖达到目录进入阈值约 0.52 秒。R3F 场景构建约 951 kB，gzip 约 257 kB，进入沉浸模式时才加载。Vite 保留了该异步块的尺寸提示。

### 证据

- [截图与录屏目录](../../../../_qa/zijin-geological-expedition-atlas-20261202/)，包括桌面、移动、正文、折页、高效研究和三方对照。
- [完整交互录屏](../../../../_qa/zijin-geological-expedition-atlas-20261202/完整交互录屏.mp4)，1440 × 960，约 23 秒。
- [Playwright](../../../../_qa/zijin-geological-expedition-atlas-20261202/Playwright.txt)、[PostgreSQL](../../../../_qa/zijin-geological-expedition-atlas-20261202/PostgreSQL.txt)、[浏览器与可访问性](../../../../_qa/zijin-geological-expedition-atlas-20261202/浏览器检查.json)、[真实分页](../../../../_qa/zijin-geological-expedition-atlas-20261202/真实数据分页检查.json)。
