# Illoca · 在同一张图纸上移动、显影与回看

2026-12-03 在 Chrome 158.0.8127.89 直接操作 Unseen Studio 发布的 Illoca，实验入口基线为 `7ae9487`。镜头、批注和图纸被同一段时间轴协调，最值得带入地质研究的是让人能返回刚才调查的纸面位置。动画片中的建筑、着色器和相机编排只用于研究。[原站](https://illoca.unseen.co/)

## 资料与核验范围

在指定 Behance 原页，主审用 Edge 读取了 Project Module 0–14。模块 1 的三段作者说明从叠放图纸的重量、描图纸和铅笔笔触解释品牌形象，也交代了保留建筑师手工分层设计的策略。模块 2 的工作室 Vimeo 播放器成功加载并播放，模块 14 链接 illoca.com。项目署名 Unseen Studio®、Nathan Riley，发布日期为 2026-07-23，项目标注 © All Rights Reserved。此次 Chrome 访问曾返回 HTTP 错误，Edge 成功核对原始案例。Rick 原始中文文章六章及图说均已读取。下列数值来自本轮公开程序、模型元数据和浏览器，文章中的“约 27.5 秒”和“光标落点”已用实际轨道值及坐标空间细化。[工作室案例](https://www.behance.net/gallery/252077017/Illoca) · [六章工程拆解](https://rickcreates.com/zh/design/r/2026-09-04-illoca)

REA `capture_browser_scenario` 在独立浏览器实例完成导航、等待 canvas 挂载及 PageDown，证据 `ev_3a993760f50af5db2d815f99d135d08f56e9ca6a51b4227eada03cbce9d71175`。后续以 Playwright 操作普通页面，CDP 对射线分支作无暂停条件断点，对相机和渲染采 CPU 调用栈。只读取公开视觉模块、元素样式、匹配到的三维位置、模型 JSON 元数据及资源计时。桌面使用滚轮、指针、按钮和 Esc，移动模拟使用 Android UA、触控和竖屏镜头，跨越长章节时在真实滚动容器定位后再触摸调节。没有手机真机测量。

| 当前公共构建 | 可核查入口 | SHA-256 |
|---|---|---|
| 场景、组件、材质及逐段控制器 | [DCGk3jTd.js](https://illoca.unseen.co/_nuxt/DCGk3jTd.js) | `b290943d0f505ed31b9b1a50da3e987dfead7823fbcbb918fdd7308e879a8b75` |
| 运行循环、资源加载、窗口与场景切换 | [DGk6hhCZ.js](https://illoca.unseen.co/_nuxt/DGk6hhCZ.js) | `dfdf0ec6ea54be148227dc1357a9223475636cfb2b6dc4d64a23c0f8df91f918` |

以下位置按该构建未格式化文本的一基行、列记录。它们是发布物中的定位点，未将站点专有实现或其 source map 纳入项目。源包变更后按符号和事件重新定位。

## 渲染与纸面

- **场景组织。** 运行时场景键为 `main-scene`、`open-letter-scene`、`footer-scene`。Home 样本含 44 个组件；台面资源的公开 glTF JSON 显示 61 个 mesh、12 段动画。Blender glTF 导出器为 v5.0.21。运行时人物、主纸、第二张纸使用 ShaderMaterial。两盏 DirectionalLight 的阴影贴图实测均为 2048 × 2048。阴影边缘以颗粒纹理调制，亮暗色、描边、表面纹理共同提供印刷质感；轮廓取几何边，通用对象与建筑的边角阈值分别可见 35° 和 55°。同一张空间图版可以让近景读字、远景读体块。
- **指针坐标。** `DCGk3jTd.js` 行 645 列 7852 的纸面更新把标准化指针与活动相机交给 Raycaster，再对纸面 mesh 做不递归求交。断点取得世界点及 UV。片元以世界点与 `vWorldPosition` 的距离决定圆形揭示，用 UV 采三张纸面纹理及边缘噪声。基础半径 0.1，软边 0.01，噪声采样频率 15，边缘扰动量 0.05。纸面追随每次更新插值 0.15。
- **可中断显影。** 首次命中以 `power2.out` 在 0.5 秒内把扩展量补间至 0；持续命中再更新目标点。移出后以同一缓动在 0.75 秒内把扩展量补间至 1。新动作覆盖在途补间。桌面最终一轮有 70 个求交样本，24 次命中。进入与退出截图附近的扩展量分别为 0 与 1。手机和平板分支跳过鼠标求交，保留进度驱动。实现本地纸面时，平面坐标直接反算到图版本身即可。
- **空间窗口。** `DGk6hhCZ.js` 行 10808 列 30276 附近的 GSAP 时间线同时改变四块网格纸面板的 `inset()`。移到纸面时 DOM 分别报告左、右、上、下四个固定面板的裁切，渲染缓冲区仍为 2160 × 1350。390 × 844 视口的缓冲区为 585 × 1266；内容移到画面下方。原站以视口内常驻场景承接文字与物件切换。E2 中应让选中的研究对象保持身份和位置，用其证据展开量改变图版，首屏查询可直接操作。

## 时间轴、实体变化及逆向回看

1. **滚动到镜头。** 场景包行 660 列 16447 附近准备相机；同段列 16977 附近为每两个相邻 Theatre 关键帧创建暂停的 GSAP 补间。页面各段 ScrollTrigger 发布 `scrollProgress:n`，补间接收归一化进度，改写 sequence.position。Theatre 的镜头轨道再写 Three AnimationAction 的 time，镜头取 GLB 中预制的位移和旋转；指针产生的额外透视位移叠在主轨之上。CPU 栈采到 `onRaf → updateCameras → updateCameraPivotMovement`。Lenis 的实际配置含 `autoRaf:false`、`lerp:0.06`，入口包行 10807 列 26520。当前 GSAP 为 3.15.0，Theatre core 为 0.7.2。
2. **真实停留。** 主序列实际长 27.47 秒，桌面和窄屏轨道各有 12 个关键帧；两段 GLB 相机动作各长约 45.8333 秒。桌面在 Theatre 时间 11.733→13.967 秒间保持 0.41，16.1→18.167 秒间保持 0.5，20.167→21.533 秒间保持 0.71。滚动 11100→11400 px 后，Theatre 时间从 11.981222 到 12.335825，活动相机 action 均停在 18.791666 秒。曲线控制柄的全部数值保存在采样 JSON。
3. **窄屏独立取景。** 在桌面第二次平台停留前的关键值是 9.467 秒、0.177，移动则是 8.367 秒、0.2。竖屏的 0.41 平台从 11.033 秒开始，0.5 平台在 17.4 秒结束。两个动作用相反的有效权重选择，桌面为 1/0，移动为 0/1。由此可以在同一物件上为手机另设读取位置与留白。
4. **建筑升起。** `building.glb` 实测有 30 个 mesh，一个 `building_animation` 包含 84 条位移、旋转、缩放和权重通道。运行时构建独立的 AnimationMixer，Theatre 将各段归一化进度换算为 action.time。原站叙事中的提示词和楼层变化由预制动画对齐，未观察到指令实时生成建筑。研究工具应将物件的展开绑定真实检索命中、当前文献或真实证据路径。
5. **红笔回放。** 场景包行 660 列 12072 的第 2 张纸装载 49 张 JPEG。行 660 列 13731 附近从归一化进度映射到最接近的帧索引，帧变化才 `drawImage` 并标记 CanvasTexture 更新。滚动 18400、18800、20924、回退到 17000 px 时实测依次显示索引 5、27、48、0。项目内批注也可按同一位置函数计算，让返回原文后的图版能恢复。

## 资源与性能

当前场景取得 4 个 Draco GLB、7 个 KTX2 和 49 个批注帧。台面和建筑本体分别为 1,313,236 和 3,798,436 字节。KTX2 Loader 调用本域 Basis 转码器，GLTFLoader 绑定本域 Draco 解码器。行 10754 的两个路径分别可定位到列 11745、11930。建筑和批注在首段即准备，移动视口也下载同套资产。视频在打开说明纸后才有请求。台面本体和第二组楼层很重，直接查证入口应允许只加载研究所需的图版。

转场的实际渲染顺序是把目标场景画入 render target、切回屏幕、将纹理交给前景过渡平面、再画当前场景，见入口包行 10782 列 1523。结尾滚动到 30500、34295 px，活动场景分别为 Openletter、Footer，Home.enabled 都为 false，阴影关闭，样本的单次渲染调用数分别为 9 和 3。退回 18100 px 时 Home 重新启用并恢复阴影。过渡前后已分配纹理从 19 变为 20、几何从 125 变为 129，切换场景时确有停止渲染，显存仍保留用于反向操作。入口包行 10807 列 4434 的销毁路径遍历场景；本次没有跨页面重复挂载后的显存回收曲线。不能据此声称所有纹理或缓冲已释放。

实测机器报告 ANGLE / Intel Iris Xe / Direct3D 11。以下为开启录像时浏览器 rAF 间隔，同机移动模拟只改变输入、UA 和视口。桌面还挂有射线分支观测点。结果用于观察工作量，并行负载和调试都会影响数值。

| 阶段 | 桌面间隔中位数 / P95（ms） | 移动模拟中位数 / P95（ms） |
|---|---:|---:|
| 进入描图纸 | 50.0 / 83.4 | 16.8 / 49.3 |
| 展开建筑 | 66.8 / 133.8 | 33.3 / 83.7 |
| 研究批注 | 83.3 / 133.1 | 33.4 / 66.8 |
| 到达页脚 | 16.7 / 133.4 | 17.7 / 100.3 |

本域 Resource Timing 的 transferSize 总和为桌面 8,849,887 字节与移动 8,849,986 字节，包括观看说明纸时发出的媒体请求，受响应头、缓存和流式传输影响。关闭说明纸后的媒体取消单独保留。完整相机、硬件、资源路径、分段时间和长任务见本机验收文件。

## 复用登记

| 原始模块与入口 | 许可与使用边界 | 本轮处理 |
|---|---|---|
| Three r183 的 Raycaster、AnimationMixer、EdgesGeometry、CanvasTexture；官方源码分别在 `src/core`、`src/animation`、`src/geometries`、`src/textures` | MIT，分发保留版权和许可声明。[Three 许可证](https://github.com/mrdoob/three.js/blob/r183/LICENSE) | 可以从官方库直接调用。具体移植以 E2 项目内的 import 与复用表为准。 |
| Theatre core 0.7.2 的 Sheet / Sequence，`@theatre/core`；desktop/mobile 镜头数据属于网站 | Core 为 Apache 2.0，保留相应声明。Studio 独立为 AGPL-3.0。[库与分包许可](https://github.com/theatre-js/theatre) | 可用 Core 播放自主编写的轨道。原站轨道数据、摄影与关键帧编排不作为运行时资产。 |
| GSAP 3.15.0 的 `gsap`、`ScrollTrigger`；Lenis 1.3.23 的 `lenis` | GSAP Standard License 允许在网站或应用中使用，包括商业用途，须保留版权标识；与 Webflow 竞争的可视化动画搭建用途另有书面许可条件。Lenis 为 MIT，随分发保留声明。[GSAP 条款](https://gsap.com/community/standard-license/) · [Lenis 许可](https://github.com/darkroomengineering/lenis/blob/main/LICENSE) | 可直接使用合法安装的库。长篇滚动对检索无必要，窗口、点选及逆向状态应围绕研究动作独立编排。 |
| 原站着色器、GLB、材质图、批注帧、网格 UI、字体及两份公开构建 | Behance 项目标注 © All Rights Reserved。公开案例与发布程序未提供该站完整工程或上述资产的另行复用授权 | 参考拾取、图层、定帧、分场景等行为。主题美术、坐标、物件、镜头与纹理使用 Atlas 既有资产或独立制作。未从站点代码提取可执行模块进入产品。 |

## 本机验收材料

`D:/benkeshengxiangmu/_qa/atlas-e2/illoca/` 中的 `desktop-complete.webm`、`mobile-complete.webm` 是未剪辑的完整浏览器操作视频，分别为 1440 × 900 / 67.88 秒和 390 × 844 / 62.24 秒，均经 ffprobe 校验。截图 01、02、05、06、07、08、09 对应开场、描图、说明纸、建筑、批注、回看及页脚；桌面另有 03 局部命中。`desktop-performance.json`、`mobile-performance.json`、`camera-and-render.json`、`glb-inventory.json` 分别保留两端操作样本、独立滚动采样与 DevTools CPU 栈，以及四个模型的结构摘要。网站专有媒体仅出现在研究录屏和截图中。
