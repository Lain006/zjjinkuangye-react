# E2 · Heron 图纸操作与来源登记

2026-12-03。在正常 Microsoft Edge 中操作 Heron 首页，在独立 Chromium 会话中对 Animorio 的公开重建做断点与触控复验。两者是不同作品。研究对象为公开视觉程序，E2 查询结果仍来自本项目馆藏。

## 原站实测

- 桌面 1440 × 900。初始两枚朱印的屏幕中心约为 (450, 496)、(913, 506)，两块文字的计算透明度均为 0。实拖从左上覆盖到右下，鼠标松开后，两条 `.home-hero-img-deco` 均出现 `active`，文字透明度均为 1。护栏和扶手批注分别显示 IBC 1015.2、IBC 1011.11，条号依本次网站显示抄录。这里只记录演示文案，建筑规范未作法律核验。
- 每枚色块原宽高约 12.45 px。两块选中背景分别展开到 199.55 × 95.72 和 199.55 × 80.44 px。单击第一条后，仅该条恢复小方印，第二条保持展开。指针坐标随画框移动，标尺、动态框与已确认标点有独立生命周期。本次追踪到本地的图形命中与状态更新；没有采集后台推理证据。
- 390 × 844 窄视口重新加载。图像保留，首屏标尺的计算样式为 `display:none`，两处桌面标记宽度为 0。窄屏使用滚动观察，E2 另保留可按的字母、图例与文献直读。移动证据来自桌面浏览器窄视口，另有第三方样例的触摸事件模拟。
- QA 目录为 `D:/benkeshengxiangmu/_qa/atlas-e2/heron/`。原站高清图为 `original-desktop-entry.jpg`、`original-desktop-marked.jpg`、`original-desktop-close.jpg`、`original-mobile-entry.jpg` 与 `original-mobile-scroll.jpg`。实测边界及透明度存于 `original-interaction.json`。桌面 `original-desktop.mp4` 与移动 `original-mobile.mp4` 是扩展取帧后按原始采集时刻封装的操作记录，桌面 13.11 秒取得 15 帧，移动 11.31 秒取得 12 帧。这批取帧不足以评测原站运动流畅度。
- 同视口对照使用连续原片。桌面 `original-desktop-native.mp4` 为 1440 × 900，29.77 秒、893 帧。画面记录首次命中、两条批注出现、单独关闭、进入下一段和反向滚动。原窗口内容为 2160 × 1349 物理像素，系统 DPR 1.5，约 1440 × 899.3 CSS 像素。移动 `original-mobile-native.mp4` 为 390 × 844，19.30 秒、579 帧。Edge 设备工具栏显示 390 × 844 CSS 像素，页面取样区域为 559 × 1212 物理像素。片中打开和关闭导航菜单、滚动至橘红建筑图并反向返回首屏。两片由 Windows Graphics Capture 直接捕获指定原站窗口内的页面区域，以 30 fps H.264 编码。窗口位置、尺寸与原站标题持续受检。核对用文件为 `desktop-native-film-check.jpg`、`mobile-native-film-check.jpg`、`native-mobile-device-viewport.png` 及两份 `native-*-geometry.json`。移动片来自桌面 Edge 设备模拟。

## 原站生产调用链

在真实文档的 `script[src]` 中定位 [生产加载器](https://heronai-bp.netlify.app/config.js)。其常规路径动态导入 [main.js](https://heronai-bp.netlify.app/main.js)。本次响应为 289,590 字节，SHA-256 为 `73106dbd4ef174c65614d5cdb93c9780aa3c2d06323da51f657dab1061b4fe7e`。对公开生产包进行静态语法树分析，仅解出目标图形代码的字符串与方法名。以下数字为未格式化脚本的零起始字符偏移，按上列摘要可复查。没有通过猜测 URL 取 Source Map。

| 入口与字符偏移 | 已核实的职责 |
| --- | --- |
| 首页图版控制器 `setup` 133197、`initRuler` 138538 | 匹配具有悬停的精细指针且窗口宽度大于 767 px 时，依次初始化标尺、框选和图纸定位。标尺实例为 `ox`，传入容器、两条标尺、十字、读数选择器及 `pauseOutside`。 |
| `drawImageContainer` 142228 | 比较父容器宽高比和图片自然宽高比，将长边贴合，扣除另一轴的居中留白。代码在 1648 × 829 的制图参照中定位标尺与分划。真实 DOM 的主图 `object-fit` 为 `contain`。这解释了原图坐标与屏幕像素的差别。 |
| `drawBox` 138900 → 内部按下回调 `o` → 移动回调 `f` 140484 → 标点遍历 141542 | 在 `rulerWrap` 绑定鼠标及触摸事件。按下时手势坐标减去容器屏幕左、上边界并记录起点，排除右键。移动超过 2 px 后，按正负方向计算尺寸、左上角与渐变角度。将选区和标点外包矩形都转换到屏幕坐标，含边界接触时添加 `active` 并隐藏操作提示。真实运行时观察到了相应类名和尺寸变化。 |
| `drawBox` 中的结束回调 `l`，以及 `interact` 138244 | 松手移除框并结束拖动，保留已命中批注。点击单项的处理程序仅从该项移除 `active`。因此第二次圈选或关闭一项均不要求重置整张图。 |
| `ox.animateRuler` 84019、`renderLoop` 86598、`pause` 87312 | 标尺趋近目标的系数为 0.3，靠边时刻线透明度从 0.16 朝 0 趋近，十字目标放大到 1.2。单独计算标尺、坐标文字及操作提示的翻侧。鼠标离开会暂停标尺并取消其帧请求，鼠标静止在标尺内时不可推断它已休眠。 |
| `$x.onMouseMove` 73181 → `wake` 71567 → `render` 75516 | Canvas 指针独立绘制。位置趋近系数 0.18，速度收敛系数 0.2；位移阈值 0.05 px、尾迹阈值 1.5、静点边长 9 px。隐藏文档、已销毁实例和缺少绘图上下文均在帧入口返回。Canvas DPR 上限 2，另以宽度约束 3072 像素。 |
| `Jx.updateMetrics` 116522、`setPointer` 117276、`requestRender` 118542、`render` 118633 | 页尾指针坐标投进 SVG viewBox 并夹到边界。主、辅圆位置插值各 0.09 和 0.15。主圆进入与退出各 0.55、0.8 秒，辅圆各 0.45、1 秒；每次先取消旧 tween，再向新半径过渡。主圆接近目标且误差不足 0.1 时停止请求后续帧。 |
| `gsap.ticker.add` 62190、`lagSmoothing` 62274 | 生产代码用 ticker 秒数乘以 1000 喂给 Lenis 并关闭 GSAP 的 lag smoothing。首页标尺、Canvas 指针和页尾圆各保有自己的 rAF 路径。制作文章的「共享时钟」图是设计说明，不能据此断言实际构建没有独立循环。 |
| `home-map.animationScrub` 156272 与 `home-why.setup` 162109、`stickerCard` 163018 | 图纸阶段将墙线、设施、尺寸和问题图层接入滚动时间轴，源码出现 scrub 和总量 0.02 的 stagger。Observe / Advise / Act / Learn 所在页面提供不同批注、图像及说明 DOM。文章强调同一对象的连续性；公开营销站中的建筑图、软体画面和状态文字并不能证明存在跨状态的真实 AI 工作记录。 |
| Hero `destroy` 145910、页尾 `destroy` 119537 | 图版离场停止标尺，清理本地 rAF、timeline、入场 ScrollTrigger 并还原 SplitText。页尾清理鼠标事件、过渡和生成的遮罩。页面换场的制作说明给出 Barba sync 和 0.8 秒的进入、退出遮罩；本轮没有逐路由做堆快照验证。 |

随后在正常访问原站的同一 Edge 标签打开原生 DevTools Sources，按公开 `main.js` 的精确列定位断点。下列列号为 DevTools 显示的一起始列号，均位于第 1 行。这里的生产栈直接来自实际拖动和关闭操作。

| 原站操作 | 运行中直接看到的暂停点与调用关系 | QA 佐证 |
| --- | --- | --- |
| 从图纸拖入朱印区域 | `<computed>.onmousemove` 第 142190 列调用 `f`。第 140512 列暂停时作用域显示 `this: Hero` 与 `MouseEvent {isTrusted: true}`。 | `original-production-move-stack.png`、`original-production-move-caller.png` |
| 选框覆盖标点 | 第 141857 列停在为选中元素添加 `active` 的表达式。由外而内为 `<computed>.onmousemove → f → jQuery.each → jQuery.each → 匿名元素回调`。暂停时图纸中已有半透明选框，局部作用域有测点 `DOMRect` 与 `.home-hero-img-deco` DOM 元素。运行中的 jQuery 源文件显示 3.5.1。 | `original-production-hit-stack.png` |
| 单击已展开批注的关闭方块 | 第 138513 列停在该元素的 `removeClass` 调用，调用者为 jQuery 的 `dispatch` 和事件回调。暂停时 `this` 绑定到 `.home-hero-img-deco`；恢复执行后只有所点批注关闭。 | `original-production-dismiss-stack.png`、`original-desktop-close.jpg` |

关闭本轮三个断点后，在同一原站前台使用 Edge 原生 Performance 录制一次短操作，包含框选、点击关闭、正向与反向滚动。录制时 DevTools 停靠在右侧，页面按约 976 CSS 像素宽度呈现，性能面板的截图采集已关闭。选中的完整区间为 5,248 ms。浏览器摘要记录脚本执行 1,909 ms、渲染 1,220 ms、绘制 328 ms、系统 437 ms；摘要包括站点同时运行的第三方脚本。区间总时长也包含没有计入这些分类的时间。本次是带 DevTools 的暖页操作采样，不能由这些分类换算出平均帧率或单独圈选函数的耗时。证据为 `original-production-performance.png` 与 `original-production-performance-summary.png`。

原站文档现场存在 `sharedDisplacementFilter`，子节点顺序为噪声、位移、模糊、透明度转换。作者示例的双图对位后，以白色路径控制彩稿暴露范围，分形噪声频率 0.045 / 0.055、4 个 octave、seed 5，位移 100、模糊 1.8、alpha 斜率 2.2、截距 −0.6。这组数值是作者示例参数。E2 按已验收的 Terrain 图版来源保留原有墨线与矿物设色，避免为演示动画重复引入一套建筑插画或滤镜。[制作方完整文章](https://tympanus.net/codrops/2026/10/12/heron-ai/)

## 可复用源码与交付条件

| 资源、版本及实际入口 | 条件、适配与去向 |
| --- | --- |
| Bearplus / Kenny Ho，生产构建摘要见上；主站 `config.js → main.js`，`Hero.drawBox` 等 | 页面明确标示 2026 Heron AI 版权所有。没有查到原站完整源码、插画、字体和专用滤镜的再分发许可。仅记录可复查的机制和运行结果。没有把原站生产脚本、建筑图或字体带进 E2。 |
| Bearplus 的 Codrops 技术文章，2026-10-12 | 该站默认 MIT 指明适用于可下载 demos。本篇为署名案例，未给出本项目代码包的 MIT 许可。文章示意代码用于交叉核对；E2 不按 MIT 声称使用专有包。[Codrops 授权范围](https://tympanus.net/codrops/licensing/) |
| Animorio，2026-10-27 研究中的第三方 Drawing error finder。2026-12-03 读取的 [script.js](https://animorio.com/demo/riquadro-che-trova-gli-errori-sul-disegno/script.js) 为 16,481 字节，SHA-256 `8c0535d5b3e9cbbe385ebbd25626a6f07d0aa201c67c1d318d4b402b140f8813` | 网站许可允许在自己或客户网站修改、使用，包括商业项目。禁止单独再分发原动画、作为模板/代码合集发布、制作竞争库或免代码动画生成工具。只将 `drag()` 的阈值、四象限填墨与含边命中改作 E2 图版内部几何。完整第三方演示、建筑图、示范条款、自动表演均不进应用。若将来单独发布组件包、模板或作为许可页列出的订阅平台供给，需重新核查授权。[动画条目](https://animorio.com/en/animations/selection-box-that-finds-the-errors-in-the-drawing/) · [许可](https://animorio.com/en/license/) |
| [selection.ts](../../frontend/src/agentE2/selection.ts) → [SurveyPlate.tsx](../../frontend/src/agentE2/SurveyPlate.tsx) | `selectionBox`、`intersects`、`selectionGradient` 直接服务取样。测点由现有数据经相机投影得到，固定示例建筑的 ±4 px 命中范围改为 E2 的图版标记范围，朱砂色、筛选、来源锚点、可恢复查询均由本项目提供。 |
| 原站运行时装载的 Lenis 1.1.5、GSAP/ScrollTrigger 3.12.5、SplitText/TextPlugin 3.13.0、Barba、Swiper 11 | 版本来自真实 DOM 的脚本 URL。Barba 入口本身没有固定 semver。E2 继续使用现有 React、图版和交互生命周期；此登记不主张上列库已移植至 E2。 |

## 独立重建的断点与性能记录

第三方展示页清楚标示其作品 Egret 由 Animorio 独立重写。其折角引线、补画笔迹和滚动计数由 Animorio 新增。不要把它们记作 Bearplus 原版的首屏功能。[第三方完整拆解](https://animorio.com/en/journal/heron-ai-how-its-made/)

在公开演示实际执行鼠标及模拟触摸输入。两种输入都取得 `pointermove → drag (314/267) → find (278/177)` 及 `lift → release (317/285)` 的 CDP 断点栈，数字为各调用点与函数内部的 1 起始源码行。框选前计数为 0，拖动中为 1 且有框，松手后为 1 且框消失，关闭后为 0。标签和引线的启动分别比标记延后 300、80 ms，该时序来自第三方源码。桌面和模拟触屏的监听栈、输入命中、加载指标存于 `animorio-{desktop,mobile}-trace.json`，连续录屏为同名前缀的 WebM。ffprobe 核得桌面为 25 fps、36.52 秒、913 帧，移动为 25 fps、9.80 秒、245 帧。

在有录制、关闭断点后的 62 个有效 rAF 间隔中，第三方演示桌面中位 16.7 ms、P95 为 17.1 ms，模拟触屏中位 16.7 ms、P95 为 18.6 ms。该数值是第三方演示的浏览器帧回调间隔。原站独立 REA Edge 实例的图版等待 15 秒未命中，另一个隔离浏览器收到 Cloudflare 验证。上述原站暂停栈、连续录屏和 DOM 观察来自正常公开访问的 Edge 会话。二者的性能口径分别记录。
