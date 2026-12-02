# 第一站终修 · Chronoscape 移植与人工验收

本轮以 `b75a25a` 为产品基准，以 Chronoscape 固定提交 `488c861f9720a22b54f07192f7d936ce3759316b` 为直接质量对照。维持现有 Atlas Shell、七个一级主题、文献路由、真实 API 与 PostgreSQL。研究版采用纸本馆藏目录的分册栏、连续编号索引和来源对页。首页、风险地图、数据分析、后台及生产发布在本轮实现范围外。

[本地产品预览](http://127.0.0.1:4703/documents) · [高效研究](http://127.0.0.1:4703/documents?mode=research) · [本地 Chronoscape](http://127.0.0.1:4182/atlases/) · [Oculi Mundi 实际研究模式](https://oculi-mundi.com/collection?viewingMode=research)

## 装饰与交互覆盖矩阵

| 原版入口 | 可见对象与行为 | 本项目实现及差异 |
| --- | --- | --- |
| `MapRoom.tsx` | 空间构图、日间与暮光、窗光、相机、提示、目录与年代索引 | **适配后移植**。保留 Atlas Shell、真实 URL 与发布年份。复用窗光着色器、日暮关系及书册相机反投影。空间按三处视点取景，换取窄屏也能检查桌面和测绘台。原版首进镜头跟随与漂浮尘埃没有接入，当前阅读视角要与纸上 DOM 保持稳定。 |
| `Cabinet.tsx` 静态部分 | 拱格、木雕、卷首饰、铭牌、铜嵌件和浑仪 | **适配后移植**。几何构建、按材质合批、曲线饰边、旋制和旋转浑仪使用原源码。柜格调为四列两行，七个主题和一格矿样，尺寸由实际装帧与柜格共同确定。 |
| `Cabinet.tsx` `Bundle` | 悬停抽出，四元数插值，浮动与指针倾斜，裂蜡、滑落绸带、开合归架 | **适配后移植**。沿用原版取书逻辑、原速率、断蜡几何、运动公式和绸带时序。保留等待解封状态。最终开合角度和两页相机目标按双页阅读调整。柜格标签和纸面换为项目真实专题与文献。 |
| `Furnishings.tsx` | 卷轴桶抽取与归位、图版柜抽屉、讲台图鉴翻页、钉挂舆图摆动、卷轴架、地面书堆、海箱与书柜 | **适配后移植**。使用原版卷轴和书堆几何、抽屉和翻页动画及舆图悬挂。按窗框、柜体和书案重新布局。卷轴架、海箱和书堆保持装饰性。 |
| `Instruments.tsx` | 星盘、四分仪、分规、沙漏、十字测高仪、天球仪 | **直接移植机制**。保留原几何、合批和演示动作。放到对应图版柜或书案视角。 |
| `DrawerTools.tsx` | 抬起仪器托板，移动分规、拨动罗盘、放大读图；鹅毛笔、封蜡、点烛 | **直接移植机制**。保留工具对象、原时序与命中。笔墨与仪器抽屉有独立键盘和触屏入口，小工具沿用原版场景命中。 |
| `Desk.tsx` 与 `Globe.tsx` | 旋制桌腿、散落书籍、油灯、登记簿、黄铜子午环地球仪、拖动和惯性、标记下钻 | **适配后移植**。保留几何、球面、暂停、光照与原拖动算法。已知地理锚点用实际馆藏地域筛选，专题本身没有可证明的单一地理重心。原版旅途和谜题记录入口改为当前分册索引。 |
| `Portraits.tsx` | 双层斜面框、画芯、钉、绳、铭牌、受扰摆动，点击进入对应图鉴 | **适配后移植**。原版雕框及摆动保留。南美洲地质图打开图版及出处，矿物示意图进入对应专题。 |
| `AtlasCard.tsx`、`pages.ts` | 右侧图鉴资料卡、地图袖包，实体索引和选中条目联动 | **按业务独立实现**。以本项目左右印刷页、真实来源、可选目录及正文替代城市地图卡。采用原 Atlas Shell 的语义和焦点路径。合法深链直达正文。 |
| `Flight.tsx`、`FoldedMap.tsx` | 从封包锚点起飞，多折页连续展开、折回 | **适配后移植**。承接已有封包锚点、折分和反向路径；改用 USGS 图版并留在当前研究上下文。城市街区加载、纪念建筑和城市年代导航不适用。 |
| `EraRuler.tsx` | 时间条、年代覆盖、分册与柜格联动 | **适配后移植**。绑定真实发布年份、专题和现有日期参数。无发布日期仍可通过常规目录找到。 |
| `tools/blender` | Blender 生成城市、城市书桌变体和环境模型，烘焙顶点 AO，导出 Draco GLB | **本轮不适用**。地图收藏室的上述对象由 Three.js 即时构建。对照了 `models/study/study_desk.py`、`bake_study.py` 和 `bake_all.py`，它们服务地图进入城市后的研究台及城市模型。 |

## 源码、模型与图像许可

| 项 | 许可及落点 |
| --- | --- |
| Chronoscape 程序、着色器和 Blender 工具源码 | Ijlal Ahmad，MIT。本轮改作位于 `frontend/src/atlas/chronoscape/`、`RoomScene.tsx` 和 `motion.ts`，文件头及随包 MIT 声明保留。Blender 工具仅核查。原始文本见固定提交的 [LICENSE](https://github.com/Thre4dripper/Chronoscape-ThreeJs/blob/488c861f9720a22b54f07192f7d936ce3759316b/LICENSE)。 |
| 原城市数据、生成的城市图版和 GLB、俯视渲染、阴影、标题画面 | 原表达和输出为 CC BY-NC 4.0。本项目配套内容采用自有业务数据与图版，原版内容只在本机独立参考工程和对照录屏中展示。见 [LICENSE-CONTENT](https://github.com/Thre4dripper/Chronoscape-ThreeJs/blob/488c861f9720a22b54f07192f7d936ce3759316b/LICENSE-CONTENT)。 |
| 原历史挂画与第三方照片 | 固定提交的 [房间挂画清单](https://github.com/Thre4dripper/Chronoscape-ThreeJs/blob/488c861f9720a22b54f07192f7d936ce3759316b/assets/room/portraits/manifest.json) 登记作者、原页和权利。原版罗马、君士坦丁堡、德里、江户各画均按相应清单项核对，成品改用地质图版。 |
| 地球仪及程序舆图 | 搬入公开领域的 Natural Earth `land-110m/50m.json` 派生矢量，绘制器按 MIT 引用。见 [Natural Earth 使用条款](https://www.naturalearthdata.com/about/terms-of-use/)。 |
| 主题替换图版 | 南美洲地质图和墙上缩略是已有 USGS MF-868-A 资产，保留[原图](https://pubs.usgs.gov/mf/0868a/plate-1.pdf)和[机构署名与权利说明](https://www.usgs.gov/information-policies-and-instructions/copyrights-and-credits)。矿物图和新纸纹由项目程序绘制，图注明确标注示意。 |
| 字体与渲染依赖 | 继续随包使用已有 Newsreader OFL 1.1。Chronoscape 专用字体和 Draco 解码文件没有复制。新增依赖为 Drei（轮廓）和 Zustand（图室状态），由 npm 锁文件管理。 |

## 场景与遮挡检查

- 以正视、测绘台与书桌三处取景检查，窗框、窗台及西侧舆图各自有独立墙面范围。西侧舆图右边到窗台左边的水平间距约为 0.35 场景单位。东侧挂画与柜体之间有间距，挂框通过钉和绳固定。
- 桌面高度与地球仪、油灯、墨水瓶和散落手稿的基准高度一致。地球仪外环、斜轴、轴钉和旋制底座用原版构造。书籍与柜格按同一列宽和层距计算。
- 取书先脱离柜格，打开后封面、书芯和阅读位置跟随同一相机。裂蜡、滑带、翻页和归架用录屏检查。已打开双页的纸张、弯曲和平面文字层经实际截图检查。
- 本轮使用 Edge Chromium 软件 WebGL 和移动视口模拟，实体手机、低端 GPU 及人工艺术验收尚待验证。


## 对照、录屏、截图

- [桌面场景对照](../../../../_qa/zijin-atlas-final-20261202/comparison-desktop.png)、[移动场景对照](../../../../_qa/zijin-atlas-final-20261202/comparison-mobile.png)、[封缄近景对照](../../../../_qa/zijin-atlas-final-20261202/comparison-sealed.png)。左为固定提交的 Chronoscape，右为紫金矿业主题。双方使用 Edge Chromium，桌面 1440 × 960，移动端 390 × 844。
- [Chronoscape 原版操作](../../../../_qa/zijin-atlas-final-20261202/chronoscape-original.mp4)、[项目地球仪与物件](../../../../_qa/zijin-atlas-final-20261202/room-objects.mp4)、[项目图鉴全过程](../../../../_qa/zijin-atlas-final-20261202/atlas-chain.mp4)。图鉴操作包括悬停、取册、封缄悬浮、裂蜡滑带、开盖、目录翻至文献、返回目录、USGS 折页、合书归架。
- [目录铺开](../../../../_qa/zijin-atlas-final-20261202/folio-desktop.png)、[双页正文与来源](../../../../_qa/zijin-atlas-final-20261202/reading-desktop.png)、[移动阅读](../../../../_qa/zijin-atlas-final-20261202/reading-mobile.png)、[折页](../../../../_qa/zijin-atlas-final-20261202/foldout-desktop.png)。
- [测绘台](../../../../_qa/zijin-atlas-final-20261202/geometry-survey.png)、[书桌与挂框](../../../../_qa/zijin-atlas-final-20261202/geometry-desk.png)、[仪器抽屉](../../../../_qa/zijin-atlas-final-20261202/geometry-instruments.png)、[笔墨抽屉](../../../../_qa/zijin-atlas-final-20261202/geometry-writing.png)。
- [Oculi Mundi 研究筛选实拍](../../../../_qa/zijin-atlas-final-20261202/oculi-filters.png)、[项目桌面研究模式](../../../../_qa/zijin-atlas-final-20261202/research-desktop-dpr2.png)、[项目移动研究模式](../../../../_qa/zijin-atlas-final-20261202/research-mobile-dpr2.png)。参考站的研究态以年代和物件元数据组织全部馆藏，将筛选单独收纳。项目以分册索引、条目次序、发布或采集来源和选中证据组织合规文献。

## 回归与独立视觉复核

- [Playwright](../../../../_qa/zijin-atlas-final-20261202/Playwright.txt) 30/30 通过。覆盖取书、快速切册、解封、翻页、合书、触屏、键盘、减少动态、WebGL 回退、搜索、筛选、跳页、来源、深链接、原版分析浮雕地球仪、采集与管理闭环。
- [PostgreSQL](../../../../_qa/zijin-atlas-final-20261202/PostgreSQL.txt) 4/4 通过，对本地隔离库执行发布、可见性、采集、鉴权和审计回归。预览读到 31 条公开馆藏记录。
- [浏览器实拍检查](../../../../_qa/zijin-atlas-final-20261202/browser-check.json) 和 [320–1440 响应检查](../../../../_qa/zijin-atlas-final-20261202/responsive-check.json) 包含桌面、移动、可访问性、溢出与遮挡结果。研究页在 320、390、768、1024、1440 像素均无横向溢出，模式开关与文献区域有独立间距。
- 独立视觉复核发现移动阅读与实体书分离、研究模式切换覆盖正文，以及桌面截图处于翻页过渡态。已调整移动书体交接和切换位置，桌面实拍改为等待翻页起止与文字恢复完整不透明后采集。[Impeccable 检测结果](../../../../_qa/zijin-atlas-final-20261202/Impeccable.json)。
- 最终构建使用 Node.js 24.22.3。类型检查、ESLint、生产构建通过。Vite 对懒加载的收藏室 3D 资源发出体积提示，该分包约 287 kB gzip。
- 人工艺术验收以实际演示和操作为准。浏览器软件 WebGL 的截图及测试结果可供对照，实体设备帧率和触控体验需要实机确认。
