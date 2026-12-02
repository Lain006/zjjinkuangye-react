# H1-R1 · Gallery of Spaces 的输入、位姿与交接

2026-12-03，本轮从本地基线 `ad1e61f` 检查线上 Gallery。使用 Edge 158.0.4370.45，桌面 1440×900、触屏模拟 390×844，两组 DPR 均为 1。浏览器读到 8 个空间。原站先让连续输入改变目标位置，再由弹簧驱动投影。焦点选取、旧物件退出、题签亮度和实际导航在不同阶段发生。[原站](https://oculi-mundi.com/) · [前次空间布局与藏品簇实测](../h1-oculi-research.md)

## 可定位的证据

REA 在隔离浏览器取得首页元数据，证据 ID 为 `ev_f6c52dfd1af17c12e6bd499cdde4c14b61b54a883623235e319ec0d67a6c8dd5`。只读取该页已加载的同源渲染资源，并访问其中明确声明的 source map。5 个相关 JS 声明和 1 个 CSS 声明指向的 map 均返回 HTTP 404。下表的行、列均从 1 起算，指向发布的压缩文件。路径前缀均为 `https://oculi-mundi.com/_next/static/chunks/`。[REA 元数据](../../../../_qa/atlas-h1-r1/reference/rea-live.json) · [JS 声明及响应](../../../../_qa/atlas-h1-r1/reference/render-module-index.json) · [CSS 声明及响应](../../../../_qa/atlas-h1-r1/reference/css-sourcemap-status.json)

| 机制与依据 | 公开资源、函数或模块 | 断点、参数与行为 |
| --- | --- | --- |
| 布局与活动项，公开 JS + 实测 | `60ef60f0ce1217a6.js:2:22070`，70051。`50a4dafcac428938.js:125:18456`，45136 | 28 个圆周位置，初角从 X 轴量为 0.33π，8 件构成有限区间。将当前连续进度映射到 0–7 后四舍五入选取活动项。相邻角距约 14.694°。 |
| 滚轮，真实断点 | `50a4dafcac428938.js:125:77565`，7253 的 `onWheel` | `wheel → wheelChange → emit → onWheel`。单次纵向 +520，捕获的增量、夹紧后目标均为 520。仅横向 +520 不推进角度，已在收敛的残余运动会继续。 |
| 触摸拖动，真实断点 | `50a4dafcac428938.js:125:77359` 的 `onDrag`，`:125:77395` 的 `onDragEnd` | 连续将屏幕位移投影为 √2 × (−Δx + Δy)。实断 Δx=−17、Δy=0，目标增加 24.04163。任一轴移动超过 8px 会抑制点击。首项向上拖动被下界夹紧。释放时实测 tap=false，下一动画帧解除拖动态。 |
| 弹簧与归一化，真实断点 + 公开 JS | `50a4dafcac428938.js:125:75980`，7253。`:125:77983`，24132 | 屏幕跟随目标的弹簧参数 mass 0.2、stiffness 50、damping 20。栈为 `requestAnimationFrame → process → tick → updateAndNotify → notify → progress`。档距为容器高度的一半，桌面 450px、移动端 422px。桌面监听实际读到默认初始化分母 3500 及测量后的 3150，后者对应 7 × 450px。 |
| 释放与二级吸附，真实断点 | `50a4dafcac428938.js:125:77590`、`:125:76732`、`:125:76957` | 手势结束，距离最近档点小于 300px 时，等待 200ms。对 0→1 标量启动 Motion 动画。每帧从当下目标向档点补上剩余距离的进度份额，弹簧继续追踪。桌面实断 raw=520、档点=450、该帧份额=0.06086。移动端 raw=240.416、档点=422。新的输入可中止旧吸附。 |
| 父子投影，真实断点 | `50a4dafcac428938.js:2:161018`、`:2:159470`，705 | 同帧父层与子层收到 −0.02984°。父列表旋转，面朝前的子件取反向旋转。保持子件局部平移，通过 100px 透视产生近大远小。两条栈均有 RAF 的 process 回调。 |
| 自主漂浮与响应式，运行时 + CSS | `669ba76eea7977b1.css:9:26`，`:9:1248` 的 planetMove | 连续约 30s、31 次读取，父层矩阵唯一且首项相同。前景锚点由 CSS 在 X±4px、Y±8px 间漂浮，周期 6.5s 并循环。各件相位延时有 2、0.75、3.75、1s。场景在五种宽高比设置投影原点：桌面此次为 (930,−225) px，手机落在最窄 90% / −50vh 档。 |
| 退出、悬停、标题，公开 JS + 实测 | `60ef60f0ce1217a6.js:2:18798`、`:2:18838`、`:2:18955`，70051 | 图像暗度跨 4 档渐变，标题跨 2 档。选中索引前面的锚点执行 0.5s 透明度过渡，当前锚点可直接进入。由 Collections 转向 Stories，前者整体 alpha 1→0.80→0，后者标题 alpha 0.50→0.64→0.86→0.97→1，第三件标题 0→0.5。悬停移除图像变暗滤镜。 |
| 聚焦、点击、后退，真实断点 | `60ef60f0ce1217a6.js:2:19109` 的索引选择。`50a4dafcac428938.js:2:194395`、`:2:194575` 的 PageLink。`eb8005ebe068f459.js:5:53233` 的 Q.onPopState | 聚焦非当前物件触发平滑定位。点击当前项得到 `scale-in-intensly`、1000ms 出场参数。timeout 回调执行路由 push。网页转到 /collection 的墙钟时间受网络影响。另从约 14.694° 的 Stories 真实点击进入 /stories，浏览器后退后角度为 0°、前景回到 Collections。 |
| 加载清晰度，公开 JS + DOM | `60ef60f0ce1217a6.js:2:19561` | Gallery 的当前图件 eager，其他图件在本次 Edge 中为 lazy。媒体 sizes 声明窄视口 90vw、宽视口 660px，本轮的前台图件实测自然宽 660px。收藏簇的多档 IIIF 加载见前次报告。 |

[桌面断点与栈](../../../../_qa/atlas-h1-r1/reference/wheel-debugger.json) · [移动断点与栈](../../../../_qa/atlas-h1-r1/reference/touch-debugger.json) · [客户端位置索引](../../../../_qa/atlas-h1-r1/reference/public-positions.json) · [响应式 CSS](../../../../_qa/atlas-h1-r1/reference/responsive-css.json) · [漂浮关键帧](../../../../_qa/atlas-h1-r1/reference/css-placement.json) · [30 秒静置](../../../../_qa/atlas-h1-r1/reference/idle-30s.json) · [题签与非零位姿返回](../../../../_qa/atlas-h1-r1/reference/history-title.json)

## 桌面指针跨过物件时

在独立 1440×900 会话将鼠标由空白处移至前景，再移至后景和空白处。真实 pointermove 到达时调用 elementFromPoint，之后连续读取滤镜。这一轮记录了三种命中语义。[原始坐标、逐帧读数与同源资源状态](../../../../_qa/atlas-h1-r1/reference/hover-cursor.json)

| 指针位置 | 命中元素与 CSS 光标 | 画面反馈 |
| --- | --- | --- |
| 空白 (65,720) | GalleryPage 容器，scroll.svg 为 60×60px，热点 (30,15) | 当前物件基准亮度 0.68，下一件亮度 0.56、对比度 0.866。 |
| Collections 中央 (607,452) | /collection 链接内的 IMG，crosshair.svg 为 36×36px，热点 (18,9) | 第 81 / 165 / 331 / 481ms 的亮度约为 0.70 / 0.78 / 0.95 / 0.99。第 615ms 已读到无滤镜，可进入空间。 |
| Stories 中央 (978,200) | 后景物件的展示 DIV，pointer.svg 为 36×36px，热点 (18,9) | 后景逐渐恢复正常亮度与对比度，前景同时回落至 0.68。此处点击会选取后景物件。题签维持 1 与 0.5 的远近层次。 |

三种 SVG 光标资源均返回 HTTP 200。浏览器通过 CSS cursor 直接绘制光标。所测命中元素及物件包裹层的 ::before / ::after 都没有生成内容，在固定定位的小尺寸 DOM 中只观察到暂停按钮。滤镜过渡计算值为 600ms、cubic-bezier(0.4, 0, 0.2, 1)。发布 CSS 的 group-hover 规则位于 `669ba76eea7977b1.css:28:55610`，滤镜定义在 `:28:45811`。对应展示层属于公开模块 70051。Gallery 容器的 CDP 监听器清单包含拖动所用的 pointermove，未据此将 CSS 悬停效果归因为 JS 跟随光标。

## 同输入的运动曲线

以下均为没有断点暂停的一次独立桌面回放。每列取距约定时间最近的真实浏览器 RAF，角度以第一件为零点、沿探索方向为正。原始记录含每个实际毫秒值、每帧角度、前三件宽度和整体透明度。[逐帧 JSON](../../../../_qa/atlas-h1-r1/reference/clean-wheel-timing.json)

| 真实输入 | 0ms | 16ms | 80ms | 160ms | 320ms | 560ms | 900ms | 1200ms | 2200ms |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 单次 +520 | 0.00° | 0.00° | 2.26° | 5.08° | 8.90° | 12.60° | 13.83° | 14.29° | 14.66° |
| +180 三次，送达 0/83/168ms | 14.69° | 14.80° | 15.69° | 17.25° | 22.19° | 26.99° | 28.52° | 28.98° | 29.36° |
| 反向 −360 | 29.38° | 29.12° | 27.36° | 25.53° | 23.00° | 19.66° | 16.77° | 15.67° | 14.77° |

独立录像采用同一份记录脚本，桌面施加纵轮单脉冲、连发、反转和横轮，触屏施加纵向、横向和反向手势。两组都真实点击物件并后退。该录像运行时桌面连发实际送达为 0/108/313ms，受录制负载影响。上表采用另一轮可核实 80ms 间隔的独立测量。手机为触屏模拟，录像 390×844、39.92s，桌面 1440×900、37.44s。[输入程序](../../../../_qa/atlas-h1-r1/reference/record.cjs) · [桌面录像](../../../../_qa/atlas-h1-r1/reference/desktop-input.webm) · [移动录像](../../../../_qa/atlas-h1-r1/reference/mobile-input.webm) · [桌面事件日志](../../../../_qa/atlas-h1-r1/reference/desktop-timeline.json) · [触控事件日志](../../../../_qa/atlas-h1-r1/reference/mobile-timeline.json)

## 库身份、许可和未知项

公开客户端的 `50a4dafcac428938.js:125:45656` 将滚动使用的函数导出为 useSpring，`:125:44152` 将吸附使用的函数导出为 animate。同一模块包含 MotionConfigContext、MotionValue、JSAnimation 与 motion.dev 错误文档地址，运行栈也命中了帧循环。可据此将两层动画归属 Motion。项目已有 motion / framer-motion / motion-dom 12.43.0（MIT），已验证可导入 animate、motionValue、springValue 与 React useSpring。可直接使用本项目已安装的公开 API 表达相同的物理参数及吸附关系。[库识别记录](../../../../_qa/atlas-h1-r1/reference/library-markers.json) · [Motion 官方 spring 文档](https://motion.dev/docs/react-use-spring) · [Motion 许可](https://github.com/motiondivision/motion/blob/main/LICENSE.md)

线上 bundle 的准确包版本与构建前源文件名仍未知。JS 与 CSS 源码映射响应的 404 不提供更多作者源码。已知的是这次 Edge、这两种视口和对应输入的行为。浏览器调试暂停会改变墙钟时间，因此断点用于确定调用链，独立非暂停记录用于数值比较。所有原站影像只作验收对照，产品使用独立的地质图鉴素材。
