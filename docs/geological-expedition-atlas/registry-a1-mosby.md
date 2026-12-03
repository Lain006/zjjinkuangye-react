# 第五站 A1 · Mosby's Files 公开客户端实测

打开同一类中的两份档案时，原站翻纸；跨分类时，它抽换整只卷夹；回到首页时，封皮合拢回到原层。第五站应继承这个区分。切换核验材料、切换业务卷、离开处理状态分别有自己的物理动作，而保存或归档是否成立取决于业务结果。

## 浏览器与证据

研究入口为 [Mosby's Files 首页](https://www.mosbyfiles.com/) 和 [Frank Lloyd Wright 卷](https://www.mosbyfiles.com/cases/frank-lloyd-wright)。隔离 Chrome 的 REA 操作经过首页加载、点击可见标签、等待卷内主纸张三个步骤；最终地址为 Frank 卷。REA Evidence 为 `ev_b6c88a25668f2c4a2d8ab246afcf0784001686c0dacb75c6d4272406e65ef500`。直接点击整张底层链接曾被覆盖而超时，定位可见标签才对应实际操作面。

本机证据目录为 [原站实测材料](../../../../_qa/registry-a1/source/)。[桌面首页](../../../../_qa/registry-a1/source/desktop-home.png)、[悬停展开](../../../../_qa/registry-a1/source/desktop-hover.png)、[实际卷内资料面](../../../../_qa/registry-a1/source/wright.png)、[REA 操作结果](../../../../_qa/registry-a1/source/rea-scenario.json)和[公开资源摘要](../../../../_qa/registry-a1/source/observed-build.json)均可独立查看。样本在 2026-12-03 取得。测试坐标以 CSS 像素记录。

| 交互录像 | 确认方式 |
| --- | --- |
| [桌面原站 · 1440 × 900，35.56 秒](../../../../_qa/registry-a1/source/desktop.mp4) | 首页悬停展开、Frank 卷打开、拖动便笺、右侧标签切至 Irving、浏览器返回 Frank、点页首标志归位。两卷的标题和所见正文、返回首页后的实际叠架和卷内 DOM 移除均已核对。 |
| [模拟手机原站 · 390 × 844，36 秒](../../../../_qa/registry-a1/source/mobile.mp4) | 直接点签开卷，触摸滚动得到 377px 的页面位移，右侧标签换卷，返回和归位。首页卷组铺满 390px；卷内长边签位于 x=343、宽约 28px。[手机首屏](../../../../_qa/registry-a1/source/mobile-home.png) |
| [取出一张照片 · 1440 × 900，7.76 秒](../../../../_qa/registry-a1/source/photo.mp4) | 卷内至少四个照片元素读得非零原图宽度后，滚动并点到真实照片区域。Fallingwater 放大，右侧卡出现照片说明和 Pixabay 来源。[展开照片](../../../../_qa/registry-a1/source/material-after.png) |

录屏从原站页面发起操作。为减少上游波动，内容哈希相符的已取本站 JS/CSS 使用本机响应缓存，导航、数据、字体和照片从公开原站或其指定 CDN 加载。录像只剪去等待，保留运动速度和原始视口。两份原始 WebM 和剪辑时间段存于本机。[桌面原片](../../../../_qa/registry-a1/source/desktop-raw.webm) · [手机原片](../../../../_qa/registry-a1/source/mobile-raw.webm) · [事件与剪辑区间](../../../../_qa/registry-a1/source/cdp-summary.json)

## 首页到卷内的几何

| 对象 | 浏览器和发布样式所得 | 业务转译 |
| --- | --- | --- |
| 桌面叠架 | 在 1440 × 900，四组叠架宽约 1233。第一组正文上沿 y=504；其他组依次为 564、624、684。标签上沿比相应正文高约 43，签高 44。公共容器透视 3000px，各组绝对定位到底边。 | 一眼看清多只卷宗的相对深度，并能直接点到指定标签。 |
| 厚度与方向 | 首页卷组、内层开启 preserve-3d。底边为倾斜轴，原站倾角 -3°、纵向偏移 1rem、顺序深度间隔 2px。折叠/展开同时更改组高。CSS 在 650ms 内插变换与高度，曲线为 cubic-bezier(.33,1,.68,1)。 | 伸手取卷时，标签前后的纸层作出不同响应。资料内容与键盘操作可早于视觉回位结束。 |
| 标签与阴影 | 背纸绝对铺满，层序 -1；标签行锚在正文顶边、层序 -2。实际签名只在本页可见，其余同组签保留占位。标签有印字中段和两片侧肩，一端镜像，边缘微叠消除接缝。封皮的 ::after 承接薄高光与阴影；页面右侧约三分之一充当展开热区。 | 标题与标签接在同一张纸上，纸肩、短搭接和投影可由项目自行绘制。 |
| 打开的卷夹 | 卷内右边的整行索引绕左下角旋转 90°。启用页签片的突出量用 325ms 过渡。硬封皮有正反面、前面叠光和独立投影，铰链在左侧；展开终点 rotateY(-180deg)。内页用独立装订边、孔位、纸张图层和纸夹。 | 工作表、来源摘录和旁证归在同一卷；选签即可进入相应资料。 |
| 材料 | 桌面 scrapbook 按内容登记展示笔记、照片、图组和视频。纸张 overlay、marks 使用 AVIF / 混合模式，便笺的边缘采用 AVIF 遮罩。小屏时材料从属纵向阅读；拖拽初始化以 1024px 划分桌面。 | 地质图版、来源卡和批注条需要各有用途和出处。本地自制纸纹与几何承担艺术替换。 |

制作团队说明 CSS 负责实体卷夹、纸签和纸面表达。公开页面证实 CSS 控制形状、装订和倾转，也显示部分质感来自外部图片。首页内容、路由转场和卷内物件依赖运行时脚本。[Tubik 制作说明](https://tubikstudio.com/works/mosbyfiles)

## 调用链与动画责任

| 行为 | 观察到的发布构建与机制 |
| --- | --- |
| 首页悬停 | `CVQ6qitU.js` 的 StackPage 鼠标进入处理函数 `d` 写入悬停布尔量、所在组和页索引；进入右部展开区额外设 unfolded。Vue 重新计算封皮、卷组和页的 class，最终 CSS 插值。鼠标离开将索引归 -1。 |
| 点击与路由 | 同一组件锁定 stack 的悬停状态，真实 NuxtLink 跳转。入口 `DwAQhwlc.js` 的 `hat` 挂路由守卫，按源、目标与分类序位选择 folder-open、folder-close、folder-next、folder-prev 或 page-turn；同组连续切换使用 page-turn。 |
| 转场与归位 | `xct` 以 Vue 的 out-in 生命周期派发离开/进入事件。FolderOpen / FolderClose 的发布实现先记录实体矩形，将同一卷夹移动到临时或目标容器，再由 GSAP Flip 按前后位置插值。开闭另推动硬封皮、阴影和剪贴页。归位使用相反的节点搬运和合盖；行内样式在适当阶段清理。 |
| 卷内定位与连续切换 | `DhJT0uft.js` 负责页签和下一卷工具。桌面滚过 300px 后可显示后者，继续在底部滚动会累计进度，进度到达 1 后等待 350ms 进入下一卷。直接点同组右侧标签、点下一卷和浏览器返回走相应路由逻辑。 |
| 纸件与照片 | `DuhkIXXy.js` 的拖拽挂接到正文边界，GSAP Draggable 的按压/释放改变类名；惯性、边阻和桌面边界约束独立。窄屏改用 ScrollTrigger 更新位移。照片组件 `Sz9w4L3V.js` 将开放的照片设为 Flip 的对应元素，再请求图像弹层；装饰图带条件保护。 |

首页在运行实例中读得 Vue **3.5.27**、GSAP **3.14.2**、Lenis **1.3.4**。Nuxt 注水标记、公开构建文件与实际路由行为相符。版本来自浏览器中正在工作的对象。31 个浏览器实际接收的本站 JS/CSS 样本均无 sourceMappingURL 声明，定位依据是已发布文件、CDP 的行列号及实测状态。未探测隐藏映射路径。JS/CSS 校验值见资源摘要，入口 JS 的 SHA-256 前缀为 `dcab434321a6`，首页块为 `48d784c7bb1b`。

CDP 在首页发布块的 1:3548 命中悬停处理函数 `d`，1:3914 命中点击函数 `b`。路由离开/进入分别停在入口块的 662:17669 与 662:17841。按下便笺命中 `DuhkIXXy.js` 的 1:1258，此次拖动的最终平移为 (83.3, 47.5)px。独立 Performance 短录经过悬停至打开卷内首纸，保留 7,283 个计时事件，含 145 个 DrawFrame、328 个 Layout、734 个 Paint。桌面另有两段逐帧几何采样，悬停 83 次、开卷 96 次。这里的事件计数仅描述采样窗口；带断点运行的采样不能用作原站帧率基准。压缩 Trace 可在 Chrome DevTools Performance 中加载，保留时间、线程和必要的公开调用位置，省略网络请求参数。[调用栈](../../../../_qa/registry-a1/source/cdp-summary.json) · [Performance Trace](../../../../_qa/registry-a1/source/open-performance.json.gz)

## 复用登记

| 输入 | 授权与使用方式 |
| --- | --- |
| Mosby's Files · Tubik | 首页标有版权，制作说明未提供整站、字体、摄影、遮罩或页面脚本的再发布许可。实录和解析仅作本机艺术比较。项目实现使用已有 Atlas 字体、素材与独立几何。 |
| GSAP 与 Flip、Draggable | 官网授予一般网站使用的 Standard No Charge 许可，并保留权利声明等条件。可以从正式包使用工具，原站的转场编排和资源另行处理。[官方许可](https://gsap.com/community/standard-license/) |
| David Khourshid · Flipping | 提供可键控元素的 FLIP 核心、原生 Web Animations adapter 和可运行示例。MIT 允许按条件改作，复制实质代码时随附权利和许可声明。列为独立候选，安装或复制情况应以 A1 工程清单为准。[源码](https://github.com/davidkpiano/flipping) · [MIT](https://raw.githubusercontent.com/davidkpiano/flipping/master/LICENSE) · [作者示例](https://codepen.io/davidkpiano/pen/xLKBpM) |

Awwwards 的作品页列有首屏导航、页面滚动、转场和手机片段，页面题头标记 2026-08-13 Site of the Day。浏览器播放器实读首屏、转场、手机三条 1600 × 1200 视频轨，时长分别为 9.536、16.042、22.933 秒。同视口对照采用上表本机实录。Behance 的指定链接本次经正常网络请求返回 HTTP 400，未将其作为技术证据。[Awwwards](https://www.awwwards.com/sites/mosbys-files) · [视频实测](../../../../_qa/registry-a1/source/award-clips.json) · [Behance](https://www.behance.net/gallery/257301831/Mosbys-Files)
