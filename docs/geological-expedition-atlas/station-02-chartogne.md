# 第二站前置 · Chartogne-Taillet

## 范围与验收

以 `c2ec2e4` 冻结第一站。此批只新增独立参考入口与 Terrain Engine。程序以合成地形验证机制，正式业务仍走真实数据。人工验收 Chartogne-Taillet 后再启动 Oculi Mundi。

- 方向为地质勘探图鉴的测绘图版。浅色棉纸、石墨排线、赤铁与铜矿颜料。
- 动作由测绘意图驱动。指针改变取样范围，镜头保持地表和锚点连续。
- 署名、读数和尺度作为独立可访问图层。高程与路线在画面内说明地貌。
- 主角为贯通地表的笔触、边缘、道路与现场标记。地图近景保持细线。
- 静态与减动效允许直接切换测绘状态。移动端提供列表、触屏与镜头端点。

A 验收重点为三通道、浮雕轮廓、地表分区排线与独立纸面。B 要求地块命中、颜料留在正确地块、引线与固定锚点一致。C 要求同一地表在俯视、途中、斜视皆可核对，快速反向与拖动中断不跳帧。对照以同为 1440×900 的原站自录和本地样板为准。

## 原站观察与技术证据

下表的「实测」来自正常访问的现行客户端、Chrome DevTools Protocol 与渲染调用统计。「官方」指制作团队公开的 2022 技术文章。两者均保留差异。原站公开页面、团队案例和逐节技术说明见 [原站](https://chartogne-taillet.com/en)、[Immersive Garden](https://immersive-g.com/projects/chartogne-taillet-1)、[技术文章](https://medium.com/@hello_11138/chartogne-taillet-experience-site-case-study-53431d5f75f7)。

| 机制 | 实测 | 官方说明 | 仍待确认 |
|---|---|---|---|
| Three.js 与场景 | 两个核心包含 WebGLRenderer、ShaderMaterial、WebGLRenderTarget、相机、Raycaster 和实例化信号。应用包出现 8 个切换渲染目标、3 个相交检测、31 个片元输出和 1 个点精灵坐标信号。7 个浏览器请求的 GLB 均为 v2，Blender glTF 导出。较大的两件分别有 3,506 / 4,933 个节点及 16 / 20 个 mesh 记录。 | 地形、街村、道路和地块按卫星图建模，树及房舍用少量低面模型重复布置。 | 包内符号是静态信号。完整对象树、具体实例批次和每件模型的业务用途尚未建立一一对应。 |
| Data → Highlight → Composite → Overlay | 1440×900 CSS、测试配置 DPR 1 时，原站 Canvas 仍为 2880×1800。WebGL 视口调用记录出现 2880×1800 为主的全尺寸目标、288×180 的低尺寸离屏目标，以及少量 4096×4096 和 512×455。 | Data 的 R 为不透明度、G 为表面排线、B 为深度。Highlight 专供悬停，降分辨率。Composite 根据深度与覆盖／排线边缘生成笔迹，用 Perlin 扰动，加边缘辉光与纸质叠层。Overlay 画 UI 和部分可见物件。 | 尺寸统计佐证独立目标和比例。低尺寸目标与 Highlight 相符，其精确绑定身份仍属推断。未保存 Spector 逐 draw 帧，未确认附件格式、采样器、混合常量或 pass 的完整调用图。 |
| Height、Normal、道路、阴影 | 画面里的坡形、不同朝向的田垄、街道以及房舍投影可见。 | 三套纹理按所需精度分开。高分辨率 Basis 存法线方向、道路和预计算阴影。低分辨率高质量存高程与透明度。中分辨率低质量存卫星颜色供踏入地块时的色料取色。 | 高程纹理量化、通道顺序和实际请求文件的映射尚未确认。 |
| 拾取、显影及测绘 UI | 移到 Les Barres 和 Les Oriseaux 时，地块范围内的排线染红，名称及底部索引呼应。点击 Les Oriseaux 进入该地块，地址仍为 `/en`。总图有测绘框、编号、方向和副图。应用包存在几何求交调用。 | 悬停写入专用 Highlight。WebGL 界面用 Canvas 文字贴图和投影定位，鼠标位置参与界面命中。 | 几何求交调用的具体对象、每个地块的选区网格和测绘标记缓动尚未绑定到源码。 |
| 相机与连续空间 | 滚动从斜视村落进入地籍总图，点选 Les Oriseaux 又从地图落向低角度田垄。道路与树列的连续变化支持共享场景的判断。 | 团队说明用三维建模和同一体验承载地图与地块。 | 相机路径函数、角度、视场、投影类型与镜头控制器未独立确认。 |
| 水彩和 GPU 粒子 | 地块详情继续滚动，从版画过渡到多色颗粒场。应用包出现点精灵坐标和着色器。该阶段与总图悬停着色是两个触发点。 | 低模葡萄藤顶点给粒子提供位置与颜色。RGBA 浮点状态对应 XYZ 和寿命。GPU 随噪声流动，寿命归零时复位，滚动调节扰动强度。 | 线上浮点格式、状态纹理尺寸、更新通道顺序和粒子实际数目未独立捕获。 |
| 分阶段加载、压缩与清晰度 | 先显示年龄入口，基础画布由 300×150 变成 2880×1800，随后显示背景。Chrome 捕获中 7 个 GLB 响应为 Brotli，同一批 GLB 的 JSON 头均无 `KHR_draco_mesh_compression` 声明。 | 文章说明入口等待时先加载背景，再检查剩余资源。曾使用 GLB + Draco 与服务器 gzip。画质依据帧率分级，浏览器复访复用上次档位。 | 文章所述 Draco／gzip 无法由本次 7 个线上样本复核。未做设备分级干预，降级阈值、具体关闭项和状态持久化行为未测。 |

## 取证复核与限制

- 用隔离 Chrome 158、SakuraCat 7897 和正常交互进入，DPR 1，1440×900。此次通过了历史停滞点。等待阶段的静态页面曾显示完整入口但 Canvas 仍为 300×150；等到离屏目标创建后再点 Enter。网络旁录记录公开 URL 路径、响应状态和 MIME。静态检查只保留 SHA-256、计数和 GLB JSON 头摘要。
- REA 先枚举 loopback CDP 目标，再做 1 秒的限定源观察，确认可接入公开页面。它从附加时开始采集，首次请求和先前控制台由 Playwright 补录。上次大范围 REA 分析曾超时，本次用这两个定向观察完成恢复，未重跑同样的大范围分析。证据 IDs 为 `ev_4f59478655aeff709894e11bfcc8ce2f9d7eed87baf2ccd45ea2344c2ba1f5d7`、`ev_2aa4b2740c136cc4034058c36774ac0e04ca8270e0483e94b8caf8361d2c13e9`。
- 运行时帧统计对 WebGL 的 viewport、bindFramebuffer 与 draw 等 API 做计数，适合确认调用和尺寸。它不提供单帧逐指令还原，也没有改动网络响应、替换 Shader 或提取原站实现。加载期空画布与后来完整交互分别保留截图。原站详情与粒子截图仍含其 cookie 提示。
- 证据文件见 [REA 目标](../../../../_references/geological-expedition-atlas/evidence/station-02-chartogne/rea-target.json)、[REA 页面摘要](../../../../_references/geological-expedition-atlas/evidence/station-02-chartogne/rea-inspection.json)、[原站网络和调用计数](../../../../_references/geological-expedition-atlas/evidence/station-02-chartogne/original-network.json)、[公开资源结构](../../../../_references/geological-expedition-atlas/evidence/station-02-chartogne/public-asset-metadata.json)。

## 复现样板与同视口对照

下列对照的左右两张均为同一 Chrome 的 1440×900 截图。左侧为 Chartogne-Taillet，右侧为玄岭试验场。原站角色、品牌和地理测量数据均归原权利人。玄岭的高程和三地块为原创合成场景。

| 样板 | 原站对照与验收操作 | 仍可见的差异 |
|---|---|---|
| A 地形版画 | [斜视版画对照](../../../../_references/geological-expedition-atlas/evidence/station-02-chartogne/compare-A-print.png)。用 R / G / B 切换查看原始目标，确认房屋、树林、道路和地表排线叠合。 | 玄岭的山谷、地块规模和树形独立创作，原站村落的细密人工建模层次更高。样板使用程序纸纤维和分区印痕。 |
| B 矿物显影 | [地块悬停](../../../../_references/geological-expedition-atlas/evidence/station-02-chartogne/compare-B-hover.png) · [水彩阶段](../../../../_references/geological-expedition-atlas/evidence/station-02-chartogne/compare-B-pigment.png)。指针移到赤铁坡或铜脉谷，或按索引选中。观察矿色扩散、笔线与锚点引线，Escape 清除。 | 原站先悬停染铅笔线，再在地块详情滚动进入全屏水彩。本样板将两步放在同一张图上，扩散被各地块边界裁切，粒子从矿色取样。 |
| C 图纸到现场 | [俯视](../../../../_references/geological-expedition-atlas/evidence/station-02-chartogne/compare-C-map.png) · [途中](../../../../_references/geological-expedition-atlas/evidence/station-02-chartogne/compare-C-mid.png) · [落地](../../../../_references/geological-expedition-atlas/evidence/station-02-chartogne/compare-C-approach.png)。按「进入地景」，中途按「俯视地图」或拖进度条。观察 C-07 与道路持续对齐。 | 原站点击不同地块进入各自地点，样板以铜脉谷作为固定踏勘目标。采用连续透视与进度控制，未推定原站镜头曲线。 |

[原站录屏 · 斜视到总图](../../../../_references/geological-expedition-atlas/evidence/station-02-chartogne/original-relief-to-map.mp4) · [原站录屏 · 悬停、落地、水彩](../../../../_references/geological-expedition-atlas/evidence/station-02-chartogne/original-hover-flight-pigment.mp4)

[样板 A 录屏](../../../../_references/geological-expedition-atlas/evidence/station-02-chartogne/print-desktop.webm) · [样板 B 录屏](../../../../_references/geological-expedition-atlas/evidence/station-02-chartogne/pigment-desktop.webm) · [样板 C 录屏](../../../../_references/geological-expedition-atlas/evidence/station-02-chartogne/flight-desktop.webm)

## Terrain Engine 接口与实现

共享入口为 [terrain/index.ts](../../frontend/src/atlas/terrain/index.ts)。React 独立入口为 [TerrainPlate.tsx](../../frontend/src/atlas/terrain/TerrainPlate.tsx)。引擎可单独接收 Canvas，订阅投影后的测绘锚点和镜头进度，调用 `setView`、`findPlot`、`select`、`setLayer`、`setReduced` 与 `dispose`。样板部件挂在独立 HTML。后续正式 Atlas Shell 可由现有路由提供地块选择，由站点动效状态调用 `setReduced`，再把业务证据与 DOM 放入现有布局。

- [survey.ts](../../frontend/src/atlas/terrain/survey.ts) 定义原创高程、区域、道路、模型和阴影。地图纹理分别存高程与地表透明度，法线 XZ / 道路 / 烘焙式阴影，以及地块 ID / 到相邻分区的距离 / 刻线角度。地块 ID 使用 1–255 的整数，0 为背景，纹理用最近邻避免混色。坐标为以场景中心为原点的 x/z 平面，单位约定为 100 m 的合成测量值。
- [ink.ts](../../frontend/src/atlas/terrain/ink.ts) 的 Data 用全 DPR 的 RGBA，RGB 分别为覆盖、排线、线性视深，A 为面向合成的几何信息。独立 1/4 边长低分辨率 Highlight。Composite 用五点采样检测轮廓和深度，在程序纸面中加入梯度噪声、墨线和颜料积聚。Overlay 合成 Three.js 点粒子，可核查的标记与键盘控件留在 DOM。
- [engine.ts](../../frontend/src/atlas/terrain/engine.ts) 处理拾取、相机、生命周期和帧调度。粒子的两个浮点目标交替更新 2,704 个状态单元，存 XYZ 加寿命，支持地块裁切与寿命复位。静止时停帧。镜头不变时缓存 Data，Highlight 完成扩散后缓存边界，保留全 DPR 主画面。浮点 GPU 路径不支持时保留地块着色。
- `TerrainDataset` 接受纹理、网格、地块和高度函数。提交者负责产出相同坐标、纹理范围和通道。当前三种样板相机按玄岭局部坐标布置，正式地理场景仍需提供匹配构图、真实 DEM 及坐标／出处校验。
- [参考实现映射](reference-implementation-map.md) 登记 Room、Terrain、Gallery 与全部 15 个旧业务入口及采矿展厅。

### 本地运行与打包

从项目根目录使用 Node 24 运行。三个入口均可单独刷新。

```powershell
npm run dev -w frontend -- --host 127.0.0.1 --port 5199
```

- [A 地形版画](http://127.0.0.1:5199/reference/terrain/print.html)
- [B 矿物显影](http://127.0.0.1:5199/reference/terrain/pigment.html)
- [C 图纸到现场](http://127.0.0.1:5199/reference/terrain/flight.html)

独立构建命令，在 `frontend/` 执行。

```powershell
npx --no-install vite build --config reference/terrain/vite.config.ts
```

产物在 `.local/station-02-terrain`，可用任意本地 HTTP 静态服务器。三个入口分别位于 `reference/terrain/print.html`、`pigment.html`、`flight.html`。目录同附 JavaScript 依赖声明及 Newsreader 字体许可。

## 授权登记

| 内容 | 授权核对 | 本次处理 |
|---|---|---|
| Chartogne-Taillet 的网站代码、Shader、模型、底图、图像、字体及音乐 | 核对原站与制作方两份资料，并查询公开源码候选。未找到由原权利人明确授权整体复用的仓库或许可。公开可下载与明确授权是两种状态。 | 取证只保留公开行为和摘要。源码仓使用原创数据、场景和 GLSL，录屏及同视口截图只留在本机研究目录。 |
| 可辨识的原站依赖 Three.js，以及文章提及的 Draco | Three.js 的上游为 MIT。Draco 的上游为 Apache 2.0。许可只覆盖相应上游代码，加载器存在也不证明具体资产包含该压缩。 | 样板使用项目既有 Three.js 依赖及其 GPU 计算模块，保留上游许可。样板无原站 GLB 或 Draco 资源。 |
| Atlas 样板字体与内容 | 项目已使用 Newsreader（SIL OFL 1.1），中文使用系统字体。 | 保留现有字体依赖。合成地貌、名称和图案均明确标为演示。 |
| Chronoscape | Room Engine 的代码和资源核对已在第一站登记。 | 继续依照 [Chronoscape 授权页](chronoscape-source.md) 和冻结提交。 |
| Oculi Mundi | 本批只登记正式能力映射。 | 授权、公开资源和四件样板在下一人工关口后单独复核。 |

[Three.js 许可证](https://github.com/mrdoob/three.js/blob/dev/LICENSE) · [Draco 许可证](https://github.com/google/draco/blob/main/LICENSE) · [Newsreader 许可证](https://github.com/productiontype/Newsreader/blob/master/OFL.txt)

## 工程与浏览器验证

- Node 24.22.3 前端类型检查、全前端 ESLint、独立三入口构建通过。三入口共用约 223 kB gzip JavaScript。Vite 提醒压缩前共享 bundle 超过 500 kB，正式接入时可按需加载并在目标机器测量启动与交互。
- Chrome 158 六组测试覆盖 1440×900 桌面及 390×844、DPR 2、减动效的触屏模拟。六组均无浏览器错误、横向溢出及 axe A/AA 扫描违规。验证三通道切换、真实指针命中 H-04、点击锁定、键盘改选与 Escape 清除、镜头中断和 slider 键盘控制。主 Canvas backing 与实际 CSS 尺寸乘 DPR 后向下取整一致。
- 独立构建产物经 HTTP 在 320×720、DPR 2 验证可在三个样板间导航。禁用 WebGL 时可读取地块索引，镜头控件禁用且有可见提示。
- Impeccable 在样板落地后执行机械检测，返回零条。实拍审查将技术机制、画面密度和材料层次分开核对，差异见同视口表。另核对了可见焦点、移动布局与钢笔式引线对比度。本次尚无实体手机、硬件档位、长时帧率和人工艺术验收。
- [桌面及移动浏览器报告](../../../../_references/geological-expedition-atlas/evidence/station-02-chartogne/demo-qa.json) · [独立构建烟测](../../../../_references/geological-expedition-atlas/evidence/station-02-chartogne/build-smoke.json)

**验收关口。** 本批停在三件样板人工验收。人工确认后才进入 Oculi Mundi 的空间导航、悬浮陈列、聚焦转场以及研究双模式，随后用新证据复核 Gallery 的业务映射。
