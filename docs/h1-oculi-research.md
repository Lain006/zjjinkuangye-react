# 第三站 H1 · Oculi Mundi 空间导航实测

2026-12-02 使用 Edge 158.0.4370.45 的独立临时会话。桌面视口为 1440 × 900，移动视口为 390 × 844，截图均为 DPR 1。原站录屏与截图使用相同的 Edge 通道，REA 的浏览器版本和本地 Edge 可执行文件版本均核为 158.0.4370.45。四张欢迎页与 Gallery 主对照 PNG 的像素尺寸已逐张读取核实。移动测试启用了 Chromium 触摸与移动布局模拟。正式首页的画面对照应使用同一视口、同一场景阶段。

桌面从欢迎序页选择 The Sunderland Collection，经过 Gallery of Spaces 进入 Collection Cluster，再点击前景地图进入真实藏品详情。手机通过欢迎页底部的 Enter now 进入空间索引，横向切换后返回首项，触摸命中该物件并进入 /collection。浏览器录屏、计算样式、命中元素、键盘焦点、时序和资源元数据在本地 QA 目录。[原站首页](https://oculi-mundi.com/) · [Collection Cluster](https://oculi-mundi.com/collection) · [Q42 工程说明](https://engineering.q42.nl/oculi-mundi/)

## 两个空间的运行时证据

| 观察 | Gallery of Spaces | Collection Cluster |
| --- | --- | --- |
| 构图与入口 | 固定视口内有八个原生锚点。当前物件占据画面左中部，物件名称悬在其侧。远处的物件同时预告后续入口。 | 本次未筛选的运行实例有 210 个列表链接。藏品以平面图像散布在纵深中，中心外的藏品可以裁出视口。图像正面、倾角、尺寸和所在深度都不同。 |
| 投影 | 容器的 CSS perspective 为 100px。父列表与子项都保留 3D，桌面投影原点为 930px −225px。首三项在 XZ 平面的局部位置分别为 (305.4, 516.6)、(426.6, 421.8)、(519.6, 300) px，Y 都是 0。父层初始平移 (−305.4, 0, −516.6)，将第一项带至基准面。 | 外层 perspective 为 2000px，另有 Z=2001 的视图层。第一次采样中，内层相机 Z 为 −1300。样例地图自己的矩阵平移为 (−1640.26, −709.06, −3771.98)，旋转矩阵也含非零的倾角项。 |
| 尺度与遮挡 | 首项物件宽 536px、次项 275px、第三项 169px。初始位置约为 (336,174)、(838,55)、(1022,7)。视点上移、透视缩短，形成向右上消失的物件序列。前后件彼此相邻或遮叠，远端图件有裁切。 | 同一批藏品在多个屏幕尺度呈现。用浏览器 elementFromPoint 验证真实命中的锚点后才点击，避免按 DOM 顺序误选被遮挡的藏品。 |
| 输入 | 一次 +520 的垂直滚轮事件使列表绕 Y 轴旋转。页面 scrollY 全程为 0。静止移鼠时场景角度保持，物件仍有数像素的自主漂浮。 | 空白区移动指针，采样相机维持原位。按下后拖动 75 × 30px，松手稳定后相机 X/Y 从 (0,0) 至 (266.28,90.61)。在这一位置滚轮 −470，约 220ms 时相机 Z 已到 −48.01，稳定后为 42.35。相机 X/Y 也有补偿。 |
| 悬停与键盘 | 光标由提示滚动的 SVG 切到带十字准星的可点击光标。物件的子层从 brightness(0.68) 恢复正常亮度，文字继续随物件排印。将第二个锚点聚焦，会使 Stories 到达前景，首项透明度降至 0。 | 原生锚点带藏品名称和聚焦描边。独立操作记录里，键盘 Enter 打开 The World of Greyhawk，鼠标点击打开 Stent 藏图。采集中只确认了两种激活路径，未测得二者相同的逐帧过渡曲线。 |
| 标题与导航 | 滚动后 Stories 的物件及标题接替 Collections 的前景位置。Gallery of Spaces 语义标题仍保留。桌面物件标题的屏幕宽度随透视改变。 | 进入藏品后，页面标题转为具体馆藏标题，固定操作区从藏品集、筛选、缩放切换为藏品的 Research、Information 等入口。该次点击约 0.79s 已读到 Stent 藏图的详情标题。 |

## 滚动与路由的连续性

对同一次滚轮输入的采样，在约 17 / 144 / 456 / 1139ms 读到父列表绕 Y 轴约 0.31° / 5.08° / 11.69° / 14.25°。同一时刻子项的旋转分量符号相反，因此物件在轨道上移动时，展示面仍朝向读者。第一项的原始局部平移保持不变。接近眼前的旧物件投影扩至约 1316px，横向越过视口，透明度从 1 经过 0.32 到 0。第二项成为约 527px 宽的主体。依据为 desktop-input-timeline.json 的 CSS matrix3d 和实测矩形。

点击已聚焦的 Collections 后，约 163ms 时其宽 551px，490ms 时 624px，1.27s 时 804px。该次 2.44s 的采样依然在首页，4.35s 的采样已是 /collection。另一次录屏有一段深色过场，然后新空间出现。点击 Cluster 中的地图发生文档切换，短暂出现浏览器执行上下文重建。录屏与下一页标题可证明交接完成，无法由这段记录证明新旧页面共用一台连续相机。

## 移动构图与触控

390 × 844 实测投影原点约为 (315.89, −422) px。进入 Gallery 后首三项矩形分别为 (48,272,287,293)、(250,54,147,150)、(314,−30,91,93)。第三项有一部分越过顶边。标题贴近前景物件。垂直拖动 200px 后父层角度保持，横向向左拖动 150px 后绕 Y 转约 14°，Stories 接替首项。移动 Cluster 使用底部紧凑工具区，并显示双指缩放提示。记录验证了提示可见，未采样双指缩放量。

## 公开资源、解析度与工程解释

- **运行时实测。** 首批 Gallery 展品的图像固有宽度为 660px，桌面前景显示约 536px。Cluster 用 HTML img 和 IIIF 图像服务。一次稳定采样的已解码图像自然宽度含 20、64、128、256、512px，视图变化后各档计数也变化。所选藏品使用的自然宽度、URL 路径和投影矩形已记录。采样未覆盖所有设备、网络条件或细节查看器的最大分辨率。
- **公开客户端。** 对浏览器实际加载的同源 JS 与 CSS 按展示机制定位，保存了资源路径、长度和命中类别。含本页列表标识符的 JS 展示了在 XZ 或 YZ 平面用三角函数定位、父子层反向旋转的机制，和采样矩阵一致。CSS 命中 3D 与过渡规则。产品实现使用自己的物件、布局参数和代码。原站画面仅作为研究对照素材。
- **技术团队公开说明。** Q42 说明选择 HTML/CSS 展陈能保留原生语义，动画按帧更新，藏品缩略占位随后由高清图替换，减少动态效果模式会使用较轻的淡变。文章提到的后续优化计划只能说明当时的计划。[Q42 原文](https://engineering.q42.nl/oculi-mundi/)
- **从证据得到的推断。** 初始坐标落在半径约 600px 的圆弧。透视原点位于视口上方，使同一 Y 平面上的远件也在屏幕上抬高。滚轮或触控先改变目标角度，后续多帧接近目标。观测到的是屏幕运动轨迹。弹簧常数、阻尼、所有断点和各类设备的上限仍未知。

## 对 H1 的设计约束

优先沿用原版可验证的关系。每个空间用自己的研究物件担当链接，当前物件在前景占主要尺度，下一件在纵深中可预见。题签与物件共同定位，并与键盘和触屏选择保持同步。由一项进入下一场景时，先给出同一物件的运动反馈，再交给已有路由。首页只有六个空间，直接采用轻量、清晰的独立投影即可。全球勘探空间仍由已验收地图接手，收藏室仍由既有 Room Engine 接手。

## 复核入口

本机证据目录为 D:/benkeshengxiangmu/_qa/atlas-h1/reference。截图是线上站点的实际浏览器输出。两份 REA 记录通过隔离会话的本机 CDP 端口被动采集。首页记录 244 个 DOM 节点、33 个脚本。该次 Cluster 记录 2092 个 DOM 节点、25 个脚本。被动附着只能覆盖附着之后的网络事件。原始脚本与站点图像不作为项目分发资源。

| 文件 | 使用方式 |
| --- | --- |
| [desktop-welcome.png](../../../_qa/atlas-h1/reference/desktop-welcome.png)、[mobile-welcome.png](../../../_qa/atlas-h1/reference/mobile-welcome.png) | 首页欢迎序章，对照样板序章，两者的内容与配色由各自项目决定。 |
| [desktop-gallery.png](../../../_qa/atlas-h1/reference/desktop-gallery.png)、[mobile-gallery.png](../../../_qa/atlas-h1/reference/mobile-gallery.png) | 已退出欢迎幕的真实空间总索引，与样板空间索引对照。 |
| [desktop-gallery-wheel.png](../../../_qa/atlas-h1/reference/desktop-gallery-wheel.png)、[desktop-second-keyboard.png](../../../_qa/atlas-h1/reference/desktop-second-keyboard.png)、[mobile-swipe-horizontal.png](../../../_qa/atlas-h1/reference/mobile-swipe-horizontal.png) | 滚轮、键盘聚焦和触摸切换后的构图。 |
| [desktop-gallery-enter.png](../../../_qa/atlas-h1/reference/desktop-gallery-enter.png)、[desktop-cluster.png](../../../_qa/atlas-h1/reference/desktop-cluster.png)、[desktop-artifact-detail.png](../../../_qa/atlas-h1/reference/desktop-artifact-detail.png) | 入口运动、藏品簇与具体藏品详情。 |
| [desktop-reference.webm](../../../_qa/atlas-h1/reference/desktop-reference.webm)、[mobile-reference.webm](../../../_qa/atlas-h1/reference/mobile-reference.webm) | 桌面与移动录屏。桌面包含欢迎页、移鼠、滚轮、聚焦、进入藏品簇、真实藏品详情。 |
| [rea-evidence.json](../../../_qa/atlas-h1/reference/rea-evidence.json)、[public-render-assets.json](../../../_qa/atlas-h1/reference/public-render-assets.json) | 证据标识符、浏览器版本、资源路径、数量和记录局限。 |
| [desktop-input-timeline.json](../../../_qa/atlas-h1/reference/desktop-input-timeline.json)、[gallery-pointer.json](../../../_qa/atlas-h1/reference/gallery-pointer.json)、[cluster-input-and-entry.json](../../../_qa/atlas-h1/reference/cluster-input-and-entry.json)、[desktop-journey.json](../../../_qa/atlas-h1/reference/desktop-journey.json)、[mobile-journey.json](../../../_qa/atlas-h1/reference/mobile-journey.json) | 矩阵、透视原点、屏幕坐标、清晰度档位、交互时间与路由。 |
