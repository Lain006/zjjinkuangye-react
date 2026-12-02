# Chronoscape 源码、依赖与复用许可

本页记录固定提交的早期调研。第一站终修的实际移植、主题适配、许可与验收以[终修交付](station-01-final.md)为准。

研究对象为未修改的 Chronoscape 原仓库 `488c861f9720a22b54f07192f7d936ce3759316b`。本地参考仓在 `D:/benkeshengxiangmu/_references/geological-expedition-atlas/Chronoscape-ThreeJs`。下列源码链接固定在同一提交。[仓库快照](https://github.com/Thre4dripper/Chronoscape-ThreeJs/tree/488c861f9720a22b54f07192f7d936ce3759316b)

## 入口、构建与数据

| 入口 | 实际职责 |
| --- | --- |
| [src/main.tsx](https://github.com/Thre4dripper/Chronoscape-ThreeJs/blob/488c861f9720a22b54f07192f7d936ce3759316b/src/main.tsx) · [App.tsx](https://github.com/Thre4dripper/Chronoscape-ThreeJs/blob/488c861f9720a22b54f07192f7d936ce3759316b/src/App.tsx#L8-L43) | React 启动，标题页 `TitlePage → WorldDrift` 用 Canvas 2D。图室 `MapRoom` 和城市 `CityView` 分开懒加载。纸页过渡 `Flight` 在页面层上方独立存在。 |
| [src/nav.ts](https://github.com/Thre4dripper/Chronoscape-ThreeJs/blob/488c861f9720a22b54f07192f7d936ce3759316b/src/nav.ts#L49-L106) · [meta.ts](https://github.com/Thre4dripper/Chronoscape-ThreeJs/blob/488c861f9720a22b54f07192f7d936ce3759316b/src/meta.ts) · [engine/store.ts](https://github.com/Thre4dripper/Chronoscape-ThreeJs/blob/488c861f9720a22b54f07192f7d936ce3759316b/src/engine/store.ts) | Zustand 分管路径、地图与图室状态。打开图鉴使用 `replaceState`，离开/进入城市使用 `pushState`，返回或重载由 `popstate → syncFromUrl → parsePath` 恢复。图室提示/抽屉/台灯是另一份 `roomState`。 |
| [src/content/registry.ts](https://github.com/Thre4dripper/Chronoscape-ThreeJs/blob/488c861f9720a22b54f07192f7d936ce3759316b/src/content/registry.ts) · [content/schema.ts](https://github.com/Thre4dripper/Chronoscape-ThreeJs/blob/488c861f9720a22b54f07192f7d936ce3759316b/src/content/schema.ts) | `atlasCatalog` 引用目录，城市包用 Vite `import.meta.glob` 按需读入，Zod 解析内容。原站静态部署。36 座城市对应 12 册图鉴、38 个可展开条目，多个条目可指向同城不同时代。 |
| [package.json](https://github.com/Thre4dripper/Chronoscape-ThreeJs/blob/488c861f9720a22b54f07192f7d936ce3759316b/package.json) · [vite.config.ts](https://github.com/Thre4dripper/Chronoscape-ThreeJs/blob/488c861f9720a22b54f07192f7d936ce3759316b/vite.config.ts) · [scripts](https://github.com/Thre4dripper/Chronoscape-ThreeJs/tree/488c861f9720a22b54f07192f7d936ce3759316b/scripts) | 构建依次验证内容、做 TypeScript 检查、Vite 打包、Chrome 烘焙地图与分享卡、生成深链 HTML 和站点地图。Vite 把 `assets/` 作为站点根静态目录，开发环境从 `.plate-cache/` 服务 `/plates`。`tools/content` 生成史料包，`tools/blender` 生成模型、俯视图和阴影，原仓库已有导出物，本机构建无需重新跑 Blender。 |

## 图室、取书、翻盖与工具

| 入口 | 已追踪到的调用与表现 | 迁移判断 |
| --- | --- | --- |
| [MapRoom.tsx](https://github.com/Thre4dripper/Chronoscape-ThreeJs/blob/488c861f9720a22b54f07192f7d936ce3759316b/src/ui/room/MapRoom.tsx#L25-L109) | 字体就绪后挂载图室。R3F 画柜、桌、球、挂画、灯光，DOM 同时挂年代尺、悬停讲解、目录卡、辅助图鉴列表。年代尺和柜格共享 `hoverId` 与 `openAtlas`。桌面 4 列，竖屏 3 列并省掉桌等，室内镜头以屏幕工具层留白计算构图。 | 保留空间模型与可达入口共用选中 ID 的结构。项目导航、首屏、目录、空间比例独立实现。 |
| [Cabinet.tsx](https://github.com/Thre4dripper/Chronoscape-ThreeJs/blob/488c861f9720a22b54f07192f7d936ce3759316b/src/ui/room/Cabinet.tsx#L349-L687) | `Cabinet → Bundle` 给每册固定柜格和不可见宽命中区。悬停向外滑 0.34 场景单位。选中后 `heldPose` 将屏幕留白反投影到相机空间，目标位姿由 `lerp` 和四元数 `slerp` 连续追随。点击蜡封分裂、落带，约 320 毫秒后打开以书脊为轴的封面。封面图钉和目录页以 UV 映射到条目。柜体静态几何按颜色/轮廓合批。 | 可摘取位姿算法和静态几何合批。项目重做柜形、印记、封面和书架选中视觉。以真实 DOM 按钮提供同等入口。 |
| [AtlasCard.tsx](https://github.com/Thre4dripper/Chronoscape-ThreeJs/blob/488c861f9720a22b54f07192f7d936ce3759316b/src/ui/room/AtlasCard.tsx#L8-L68) | 地图条目实时供给 `FoldedMap`。卡片以事件配合 3D 封面/目录，按条目定位滚动。纸页按钮把 `getBoundingClientRect()` 送给 `openMap`。点击空域或 Escape 可收回图鉴。 | React DOM 外壳重新接现有文献检索、证据详情和返回焦点。原 `Atlas/AtlasMap` 与全局事件只作参考。 |
| [Desk.tsx](https://github.com/Thre4dripper/Chronoscape-ThreeJs/blob/488c861f9720a22b54f07192f7d936ce3759316b/src/ui/room/Desk.tsx#L21-L150) | `MapRoom → Desk → Register/Lamp/BookStack`。悬停使登记簿页摆动，点击进入 DOM 登记界面。灯经 `useRoom.evening → MapRoom.Lights` 改天空、雾和各灯强度。城市中另有 `Hud → useStore.toggleDesk → Scene → Study`，把纸地图放回周边桌面与物件，使用 `studyAssets` 加载对应道具。 | 桌、仪器与业务动作对应。例如登记簿打开检索历史，测量工具改变可见读数。城市书桌和图室桌属于不同组件。 |
| [Instruments.tsx](https://github.com/Thre4dripper/Chronoscape-ThreeJs/blob/488c861f9720a22b54f07192f7d936ce3759316b/src/ui/room/Instruments.tsx) · [Furnishings.tsx](https://github.com/Thre4dripper/Chronoscape-ThreeJs/blob/488c861f9720a22b54f07192f7d936ce3759316b/src/ui/room/Furnishings.tsx) | 房间低柜与周边的星盘、象限仪、分规、沙漏、十字测杆、天球由过程几何和每物件 `useFrame` 驱动。共享 `Parts/useParts` 合批，`tipHandlers` 管理提示和指针，点击开启短的机械演示。 | 工具几何、角度与时间函数可见、可提取。紫金的仪器读数应来自数据，本轮图鉴只需展开与阅读。 |
| [DrawerTools.tsx](https://github.com/Thre4dripper/Chronoscape-ThreeJs/blob/488c861f9720a22b54f07192f7d936ce3759316b/src/ui/room/DrawerTools.tsx) | `Cabinet.Drawer → useRoom.drawer → DrawerBoard` 沿柜轨拉出，板向外再抬起。测量盘含分规逐步跨距、指南针回摆、阅读镜，写作盘有羽笔、封印蜡和蜡烛。布置层截停指针事件，避免道具点击穿透到柜体。 | 可复用插值和局部命中方式。用项目真实标尺、矿样标签和证据来源替代原道具造型与内容。 |

## 从折纸到可交互地图

1. **入口**。 [FoldedMap.tsx](https://github.com/Thre4dripper/Chronoscape-ThreeJs/blob/488c861f9720a22b54f07192f7d936ce3759316b/src/ui/FoldedMap.tsx#L13-L94) 用 DOM 堆纸边、内页、纸瓣、带子。悬停或键盘焦点使纸瓣沿左缘旋转约 38°，CSS 时长 550 毫秒。可用条目取烘焙图版，待绘条目用 `world/world.ts → Natural Earth` 截取周边版图。图室柜格、封面图钉、DOM 条目与 `MapCase` 最终汇入 `nav.openMap`。
2. **交接**。 [Flight.tsx](https://github.com/Thre4dripper/Chronoscape-ThreeJs/blob/488c861f9720a22b54f07192f7d936ce3759316b/src/ui/Flight.tsx#L35-L188) 用 4×2 张 DOM 面片，各面采同图的不同区域。时间轴从纸包屏幕矩形出发，约 0.6 秒飞到中心，至 1.1 秒开横折，至 1.95 秒错相打开三道纵折，至 2.6 秒铺满。背景加深后 `covered` 通知 `nav` 可挂载城市。城市包加载与展开并行，`ParchmentMap` 就绪后发 `plate`，纸页用约 260 毫秒淡出，`handoff` 再启动镜头。折回复用逆序时间轴并查找原条目锚点。源码包含等待上限与减少动态效果分支。
3. **纸图与镜头对齐**。 [CameraRig.tsx](https://github.com/Thre4dripper/Chronoscape-ThreeJs/blob/488c861f9720a22b54f07192f7d936ce3759316b/src/engine/camera/CameraRig.tsx#L17-L137) 与 `Flight` 共用 `nav.introFit`，按视口、地图长宽比和视场角定位。首帧是 89.5° 俯视，由 `handoff` 开始约 2.2 秒下降至默认机位。随后用户和业务只更新目标位姿 `tx/tz/distance/tilt/heading`，每帧指数趋近。鼠标开始拖动或滚轮可接管下降镜头，地点聚焦保存返回姿态。鼠标平移、右键/修饰键旋转、指针锚点缩放、键盘、双指缩放/扭转/俯仰分别汇入同一目标。
4. **图版与近景**。 [ParchmentMap.tsx](https://github.com/Thre4dripper/Chronoscape-ThreeJs/blob/488c861f9720a22b54f07192f7d936ce3759316b/src/engine/map/ParchmentMap.tsx#L25-L215) 依赖 `plateService → plate.worker → plate/canvas/parchment/plans`。先按图版版本和当期几何哈希选 `/plates/{city}/manifest.json`，可先出预览再出 4096 边长整版。没有有效烘焙图时重绘，浏览器缺 Worker 或 OffscreenCanvas 时服务保留主线程路径。相机接近且停稳后异步绘 2048px 局部块，再用双缓冲过渡。基本材质同时持有前后期图版，`polygonOffset` 避免与贴地几何闪烁，切走时回收纹理、位图、Worker。紫金的重点图形须维持现有 DPR 和可读性，原站的图版预览分辨率与 DPR 上限不作为移植参数。
5. **地标模型**。 [Landmark.tsx](https://github.com/Thre4dripper/Chronoscape-ThreeJs/blob/488c861f9720a22b54f07192f7d936ce3759316b/src/engine/landmarks/Landmark.tsx#L21-L135) 用不可见的地标脚印拾取，投影后的 `MapOverlay` 标签也能触发同一状态。状态 `exploring → previewing → focused → immersed` 关联相机、地标阶段和详情。GLB 加载就绪后，`GlbModel → models/baked → inkLines` 依照子节点分段出现，并共享烘焙阴影和日色。默认纸上有平面投影，悬停先抬起，点击再推进镜头并显示资料。普通桌面鼠标移开时有 220 毫秒缓冲，部分展品的鼠标和触屏采取不同选中路径。
6. **成片的建筑量体**。 [HoverMassing.tsx](https://github.com/Thre4dripper/Chronoscape-ThreeJs/blob/488c861f9720a22b54f07192f7d936ce3759316b/src/engine/map/HoverMassing.tsx#L138-L296) 用光线投到纸面 `y=0`，把地面交点转回图坐标，再查 `fabric.InsulaIndex`。主街区升至 1，相邻目标为 0.55，盒子、屋顶、线脚、影子分别实例化，按高度进度写矩阵。窗纹与墨线来自共享 shader，退场缩回后释放实例。它依赖 `City/fabric/massingKit` 的古城生成规则，合适的紫金对应物是合规证据命中区和矿区设施轮廓。
7. **面要素抬起**。 [AreaPopout.tsx](https://github.com/Thre4dripper/Chronoscape-ThreeJs/blob/488c861f9720a22b54f07192f7d936ce3759316b/src/engine/map/AreaPopout.tsx#L37-L149) 读取上一层写入的 `groundPointer`，街区、地标和优先要素存在时让出。用点在多边形内测试找田地/园地/湿地，由真实轮廓挤出面片，再对地标脚印挖孔。地表纹理由 Canvas 生成，实例植物与 GLB 演员独立。当前面抬起，旧面退场后清除。适合借鉴边界挤出和遮挡顺序，地质真实高程仍要从有来源的 DEM 采样。
8. **触屏镜与标签**。 [LensRing.tsx](https://github.com/Thre4dripper/Chronoscape-ThreeJs/blob/488c861f9720a22b54f07192f7d936ce3759316b/src/engine/map/LensRing.tsx#L14-L73) 的组件叫 `TouchLens`。相机处理轻触放下、约 380 毫秒长按拖镜及双指手势，`touchLens.ts` 持有位置，镜圈按相机距离缩放。镜位改变时向下拾取 `MapFeatures`，同一结果交给量体、面和线要素。 `MapOverlay → overlay/Projector` 把世界坐标投成可读的 DOM 标签并按优先级避碰。图鉴收藏室可以先提供普通按钮筛选，地图的镜圈在后续模块才有用途。
9. **轮廓与文献**。 [ink.ts](https://github.com/Thre4dripper/Chronoscape-ThreeJs/blob/488c861f9720a22b54f07192f7d936ce3759316b/src/engine/render/ink.ts) 把顶点和索引副本交给 [ink.worker.ts](https://github.com/Thre4dripper/Chronoscape-ThreeJs/blob/488c861f9720a22b54f07192f7d936ce3759316b/src/engine/render/ink.worker.ts)。Worker 量化焊接同位置的顶点，以相邻面法线点积和角阈值保留折痕及开放边，规则与 `EdgesGeometry` 相近，但计算是独立实现。`GlbModel` 把结果绘成线段。 [Codex.tsx](https://github.com/Thre4dripper/Chronoscape-ThreeJs/blob/488c861f9720a22b54f07192f7d936ce3759316b/src/ui/Codex.tsx#L40-L215) 依 `Landmark/Period` 显示 Pictures、Drawings、Ages、Quiz。配套 `engine/codex.ts` 按需读媒体与模型图索引，年代页能改变 `store.setPeriod` 并重聚焦。右侧 `LandmarkPanel` 承担正文与来源链接。紫金页面改接已有详情与出处，后续若需图像放大复用项目 Radix Dialog 的焦点管理。

## 可迁移清单

| 可直接取用的 MIT 单元 | 依赖、接入和验收 |
| --- | --- |
| [motion.ts](https://github.com/Thre4dripper/Chronoscape-ThreeJs/blob/488c861f9720a22b54f07192f7d936ce3759316b/src/engine/motion.ts#L1-L28) 的 `damp`、`clamp`、`easeOutCubic`、`stageProgress` | 纯数学，无 npm 依赖。采用时保持秒制 `dt`，用当前项目全站动效状态。原文件的 `prefersReducedMotion` 首次读取后缓存，项目现有动态订阅更适合交互中的系统设置变化。 |
| [nav.ts 的 introFit](https://github.com/Thre4dripper/Chronoscape-ThreeJs/blob/488c861f9720a22b54f07192f7d936ce3759316b/src/nav.ts#L209-L217)、[coords.ts](https://github.com/Thre4dripper/Chronoscape-ThreeJs/blob/488c861f9720a22b54f07192f7d936ce3759316b/src/engine/coords.ts) 的局部平面/世界坐标变换 | 摘出纯函数与 `Frame`，原 `frameOf` 依赖 `City`。比例与镜头校核可共用。地理经纬度需先投影，跨日界线与多环多边形有独立测试。 |
| [geom.ts](https://github.com/Thre4dripper/Chronoscape-ThreeJs/blob/488c861f9720a22b54f07192f7d936ce3759316b/src/engine/map/geom.ts) 的 `pointInPolygon`、`bbox`、`pathLength`、`pointAlong` | 只依赖普通二维坐标类型，适合项目内矿区平面或路线。单环点测代码须按项目规定补洞、多多边形与边界判定。 |
| [ink.ts 与 ink.worker.ts](https://github.com/Thre4dripper/Chronoscape-ThreeJs/tree/488c861f9720a22b54f07192f7d936ce3759316b/src/engine/render) | 整体小模块。一起带入，需 Three、Vite Worker 构建和自有几何。按需要再加取消、错误和退场回收，着色参数独立。图鉴第一批没有 GLB 线框需求。 |
| [Cabinet 的 merge](https://github.com/Thre4dripper/Chronoscape-ThreeJs/blob/488c861f9720a22b54f07192f7d936ce3759316b/src/ui/room/Cabinet.tsx#L26-L54) | Three 及 `BufferGeometryUtils`。函数消耗传入几何，调用方须明确所有权并在卸载释放合并后的几何。仅在确定采用 WebGL 柜体时使用。 |

**代码可摘取，业务外壳需要适配。** `Flight.Sheet` 的折页面片、错相函数及匹配构图可以从 MIT 源码迁移，外部资源、React Router 提交和竞态处理需要接项目。 `Cabinet.heldPose` 可摘取相机反投影与姿态插值，原卡片固定宽度、视口边距和 3D 形体一起重做。 `CameraRig` 的目标镜头/返回姿态、`AreaPopout` 的边界挤出和 `PlateService` 的双缓冲是后续场景候选。保留 React 的公开路由、项目现有 `stageMotion`、API 和数据库契约。原 `useNav`、`useStore`、`Atlas/City` 数据、`RoomLabel`、`Codex` 内部内容组织、`Furnishings` 的场景造型与历史道具均以项目自己的实现接入。

原锁文件确认运行依赖为 React/React DOM 19.3.1、Three 0.187.0、React Three Fiber 9.8.2、Drei 10.7.9、Zustand 5.1.0、Zod 4.6.7。构建使用 Vite 8.3.8、TypeScript 7.0.2、Vitest 5.1.1 和 pnpm 11.22.0。已安装包声明 Fiber 支持 `react/react-dom >=19 <19.4` 及 `three >=0.156`，Drei 支持 Fiber 9、React 19 和 Three ≥0.159。React 项目的 19.2 符合这些范围，集成版本和打包体积须等实际原型验证。经抚阳确认，第一站直接采用惰性加载的 Three/Fiber 实体收藏室，DOM 用于证据目录及折页图版。实际结果见 [第一站交付](station-01.md)。原构建的 Three 共享块约 1,016 kB，gzip 后约 272 kB，独立作为研究页不代表适合放到文献首屏。[锁文件](https://github.com/Thre4dripper/Chronoscape-ThreeJs/blob/488c861f9720a22b54f07192f7d936ce3759316b/pnpm-lock.yaml#L272-L323)

## 视觉资产的授权边界

| 类别 | 已核对的授权与使用范围 |
| --- | --- |
| 原创代码 | 上游明确把 `src/`、`scripts/`、`tests/`、构建/配置和 Blender 脚本及 kits 等纳入 MIT。复制、改写或分发实质代码时随代码保留 Ijlal Ahmad 2026 的版权行和完整 MIT 声明，登记原提交、路径和改动。 [上游 LICENSE](https://github.com/Thre4dripper/Chronoscape-ThreeJs/blob/488c861f9720a22b54f07192f7d936ce3759316b/LICENSE) · [OSI MIT](https://opensource.org/license/mit) |
| 原创内容 | 史料包、图鉴目录、逐城地理和文本脚本、GLB、俯视图、阴影图、烘焙地图、分享图、截图和 `assets/title/` 为 CC BY-NC 4.0。归属、许可链接及改动说明是内容许可条件，商业使用另寻授权。本项目使用自己的文献、底图与模型。 [LICENSE-CONTENT](https://github.com/Thre4dripper/Chronoscape-ThreeJs/blob/488c861f9720a22b54f07192f7d936ce3759316b/LICENSE-CONTENT) · [Creative Commons](https://creativecommons.org/licenses/by-nc/4.0/) |
| 第三方藏品和字体 | `assets/media/<city>/index.json`、`assets/room/portraits/manifest.json` 按图片记载许可与归属。本轮浏览器中的 Roman Forum Codex 首张重建图标有 CC BY-SA 3.0，馆藏图片不能整目录按 MIT 用。Cinzel、Cormorant Garamond、IM Fell English 各用 SIL OFL 1.1，若选用应随字库处理许可与保留字体名。首轮中文正文用项目现有可读字库。 [上游第三方登记](https://github.com/Thre4dripper/Chronoscape-ThreeJs/blob/488c861f9720a22b54f07192f7d936ce3759316b/LICENSE#L39-L51) |
| 底图、解码器与依赖 | `assets/world/` 海岸线来自 Natural Earth 公有领域数据。 `assets/draco/` 为 Google Draco Apache-2.0。 npm 包各看自身许可。无额外元数据说明的图标与品牌标记按原作识别内容处理。 [Natural Earth](https://www.naturalearthdata.com/about/terms-of-use/) · [Draco](https://github.com/google/draco/blob/main/LICENSE) |
| 项目需自建素材 | 地质图鉴的书脊、封面、卷签、柜体、纸纹、矿物刻线，紫金文献示意缩略图、可核来源的地图与高程、矿区模型与示意图。沿用成熟 React 的 NASA Blue Marble 地形与海底浮雕及来源登记。每份新素材记录位置、出处、作者、许可、改作和用途。 |

回到 [参考研究首页](README.md) 或 [收藏室路线与业务映射](library-and-business.md)。
