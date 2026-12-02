# 地质勘探图鉴 · 参考作品研究

2026-12-02 抚阳确认 Geological Expedition Atlas（地质勘探图鉴）。本轮交付三站实操、Chronoscape 原项目运行与源码授权追踪、收藏室路线，以及上学期业务映射。Chartogne-Taillet 提供艺术依据，Chronoscape 提供空间转换工程依据，Oculi Mundi 提供探索与研究并行的信息组织。

## 第二站前置专项

- [全球矿业合规勘探图 · /map 纵向原型](global-mining-atlas.md)
- [风险地图业务完整性 · 统一馆藏、风险、跨境关系与第二矿区](mining-atlas-coverage.md)
- [Chartogne-Taillet REA、原站录屏与 A／B／C 机制样板](station-02-chartogne.md)
- [共享能力入口、15 条历史路由及采矿展厅的参考实现映射](reference-implementation-map.md)

## 本地预览与录屏

- [打开原版 Chronoscape 本地预览](http://127.0.0.1:4183/)。[本地图室深链](http://127.0.0.1:4183/atlases/classical-mediterranean/) · [本地罗马深链](http://127.0.0.1:4183/rome/empire-100ce/)
- [01 Chronoscape 录屏](../../../_references/geological-expedition-atlas/evidence/videos/01-Chronoscape.mp4)。约 00:12–00:28 书架、取书、翻盖与纸包，00:29–00:39 折页、俯视交接与镜头降下，00:40–00:48 建筑抬起并进入资料，00:54–01:01 缩放与旋转。
- [02 Chartogne-Taillet 录屏](../../../_references/geological-expedition-atlas/evidence/videos/02-Chartogne-Taillet.mp4)。约 00:09–00:21 地景悬停与地块索引选取，00:23–00:35 地籍总图、范围探查与局部显色，约 00:36–00:41 选区回到低角度地形。
- [03 Oculi Mundi 录屏](../../../_references/geological-expedition-atlas/evidence/videos/03-Oculi-Mundi.mp4)。约 00:09–00:19 空间陈列入口，00:19–00:26 藏品随滚动前进、悬停和选取，00:27–00:31 同一藏品切换研究详情，00:34–00:38 研究目录网格。
- [Chronoscape 源码、依赖与授权](chronoscape-source.md)覆盖指定的 15 个源码入口和关联调用。[收藏室路线与业务映射](library-and-business.md)覆盖上学期 15 个路由入口和独立采矿展品。

录屏用 Playwright 操作 Edge 桌面浏览器，视口 1440×900，Intel Iris Xe 硬件 WebGL 可用。MP4 无音轨，橙圈用于标示本次鼠标位置。时间为便于回看的约数。Chartogne-Taillet 有一次加载画面停滞，片段截取随后成功的同一站点操作。完整浏览记录和首轮错误在参考目录的 `evidence/inspection` 下。录屏与图像供本地研究，归属原网站创作者和作品权利人。

### 在本机重启原项目

参考仓与正式 React 仓库并列，提交为 `488c861f9720a22b54f07192f7d936ce3759316b`。本机使用 Node 26.13.0、仓库锁定的 pnpm 11.22.0。保留构建产物时只需运行预览命令。

```powershell
Set-Location -LiteralPath 'D:\benkeshengxiangmu\_references\geological-expedition-atlas\Chronoscape-ThreeJs'
pnpm.cmd preview --host 127.0.0.1 --port 4183 --strictPort
```

首次复建需要给 Windows 提供 Chrome 路径和烘焙开发服务器地址。启动两个 PowerShell 窗口，同在参考仓目录。第一窗口运行下列开发服务。

```powershell
pnpm.cmd install --frozen-lockfile
pnpm.cmd dev --host 127.0.0.1 --port 5197 --strictPort
```

第二窗口运行原仓库的测试和完整构建后，启动预览。

```powershell
$env:CHROME = 'C:\Program Files\Google\Chrome\Application\chrome.exe'
$env:APP_URL = 'http://127.0.0.1:5197'
$env:SITE_URL = 'http://127.0.0.1:4183'
$env:PLATE_JOBS = '3'
$env:PORT = '19493'
pnpm.cmd test
pnpm.cmd build
pnpm.cmd preview --host 127.0.0.1 --port 4183 --strictPort
```

原仓库通过 5 个测试文件的 63 项测试，内容验证报告 0 错误、0 警告。完整构建退出码为 0，本机烘焙 171 张图版、12 张图鉴分享卡，生成 918 个静态页面。预览核验的 8 个入口或资源都返回 HTTP 200，含罗马全貌、Roman Forum 深链及图版文件。Edge 从预览地址实操书架、取书、翻盖、折页、建筑抬起和旋转，记录到交接事件且未收到页面错误。参考仓的跟踪工作树为干净状态。 [测试日志](../../../_references/geological-expedition-atlas/evidence/chronoscape-tests.log) · [完整构建日志](../../../_references/geological-expedition-atlas/evidence/chronoscape-build-ipv4.log) · [预览与视频校验](../../../_references/geological-expedition-atlas/evidence/runtime-checks.json) · [本地实操](../../../_references/geological-expedition-atlas/evidence/inspection/local-pilot.json)

首次烘焙时间较长，保留 `.plate-cache` 可复用相同输入。Vite 提示原配置的 `advancedChunks` 已弃用，同时提示 Three 共享块较大。Windows 上原脚本的 Chrome 自动发现缺少本机路径，内部开发端口在本机只监听 IPv6，故通过 `CHROME` 和 IPv4 `APP_URL` 使用原命令继续。

## Chartogne-Taillet｜艺术表现

**地图能在总图、选区和现场之间来回读。** 地籍总图用图框、外围字母与数字网格、方向符号、刻线地块和副图定位。街村与葡萄行彼此接续。指针移到 Les Brets 后，地块内部出现淡红颜料，底部索引同名项变红，纸纹和远处刻线仍可见。点选 Les Barres 时，地图回到低角度，把田垄、树列与建筑带入前景。 [实操记录](../../../_references/geological-expedition-atlas/evidence/inspection/chartogne-record.json) · [区域显色画面](../../../_references/geological-expedition-atlas/evidence/inspection/chartogne-record-parcel-overview-hover.png)

**客户端**。实测 `/en` 的主要交互在全屏 Canvas 中，1440×900 CSS 对应 2880×1800 backing store。公开构建的 `app.257ecce9.js` 和 `chunk-vendors.717b7cd1.js` 含 Vue、Three/WebGL、GSAP、着色器、拾取和渲染目标等信号，网络实际返回多件 GLB。总图和低角度地景都由全屏 Canvas 呈现，切换时地址可保持 `/en`。这些证据能确认实时渲染与资源形式，水彩各层的混合顺序与离线绘制流程未获证实。Immersive Garden 说明使用手绘地图、低多边形建模、水彩启发的粒子效果与区域悬停揭示。[官网制作案例](https://immersive-g.com/projects/chartogne-taillet-1)

**项目转译**。地图大部分保留单色刻线，把少量矿物色留给选区和已有风险语义。一处选区共用来源已登记的多边形、坐标、证据读数、悬停遮罩和低角度地形。可独立用约束在多边形内的噪声遮罩做湿边与颜料累积，刻线与标签作为清晰叠层。开发顺序以同一地图先能检索、选区与读证据为准，再丰富颜料、地表和镜头。UI、地形模型、纹理、客户端和原图均由项目按自身来源另行创作。

## Chronoscape｜交互工程与空间转换

**实际操作**。进入 Map Room 后悬停《The Classical Mediterranean》，柜格中的图鉴向外送出，左侧展签立即更新。点击让图鉴靠近，右侧 DOM 目录可直接操作，点击书上的封印还能打开实体封面。选 Rome 纸包后，纸包的起点来自按钮，横折和纵折先后打开，图版铺平覆盖切换，城市首帧与纸页对齐，再下降到斜视。Roman Forum 悬停时从投影图案升起，单击把镜头带到建筑并展示 Codex、时代、文献和来源。视频最后的滚轮缩放、右键拖拽与桌面切换都在原项目运行中完成。[实操记录与交接事件](../../../_references/geological-expedition-atlas/evidence/inspection/chronoscape-record.json)

**客户端**。图室与城市都用 React Three Fiber 和 Three，实体封面及地图折页分别采用 3D 对象和 DOM。录屏中收到 `covered → plate → handoff`，城市纹理与纸面过渡都有就绪条件。图室桌、柜体抽屉与城市 Study 是不同分支。原项目本地实测柜体抽屉滑出后抬起工具板，展示分规、指南针与阅读镜。作者把建筑轮廓与接触阴影、街区实例、面要素抬升拆成几何层，图版主要由 WebP 和 Worker 负责。[源码与 MIT 迁移清单](chronoscape-source.md) · [柜内测绘仪器](../../../_references/geological-expedition-atlas/evidence/inspection/local-desk-pilot-drawer-open.png)

**项目转译**。书架选择先让位姿和目录响应，封面从书脊打开。短促悬停在退出时可收回，第一次进入收藏室允许有完整构图，频繁查证使用稳定研究目录。相机或装饰过渡随时可以被下一次选取、返回和 Escape 接管。对照项目基线，保留当前焦点、深链、真实出处、触屏与减动效。

**快速操作实测**。原图室打开册子时，时间尺的指针事件被关闭。Escape 能收回图鉴，随后可迅速选择另一册。但在罗马折页起始后按 Escape，图鉴虽收回，折页仍完成并跳入城市。后续移植时由收藏室状态控制取消与路由提交，按用户最后操作复核。 [本地按键和路由记录](../../../_references/geological-expedition-atlas/evidence/inspection/local-fast-pilot.json)

## Oculi Mundi｜博物馆级组织

**实际操作**。选择 The Sunderland Collection 后进入 Gallery of Spaces。Collections 等空间以近大远小的球形封面排序，主项和次项提示不同。进入 Collections 后滚动推动图版由深处向前景，最近的藏品可悬停并打开。实测《The Mercator-Hondius World Map》从空间藏品进入详情，切换 Research 时保留同一个藏品路径并写入 `viewingMode=research`。该详情中研究资料、作者、年代和书目入口集中到面板。带相同参数打开 `/collection` 直接得到带日期、藏品名的网格。另实点 Search & Filter，出现年代、作者排序与时代、地图区域等过滤控件。[实操记录](../../../_references/geological-expedition-atlas/evidence/inspection/oculi-record.json) · [实际筛选面板](../../../_references/geological-expedition-atlas/evidence/inspection/oculi-research-pilot-controls.png)

**客户端**。首页与藏品簇均观察到真实 DOM 链接，藏品外层使用 `matrix3d`、`preserve-3d` 和视角层级。该簇在浏览器快照里是零 Canvas，进入单件地图研究详情后另外出现图像查看器 Canvas。线上路径的 `/_next/static` 与 Sanity CDN 请求能印证 Q42 当年公开的 Next.js、TypeScript、Tailwind 与 Sanity 栈。Q42 说明模式由状态与 URL 共存，空间动画利用 CSS transform、透视和 rAF，研究网格包含密集信息和筛选排序。当前空间浏览和详情放大由不同渲染层承担。[Q42 技术文章](https://engineering.q42.nl/oculi-mundi/) · [Q42 项目](https://www.q42.nl/en/work/oculimundi) · [Fabrique 案例](https://www.fabrique.nl/cases/musea-erfgoed/oculi-mundi-the-eyes-of-the-world/)

**项目转译**。分册和文献保留可聚焦的原生操作件、稳定 ID 与地址。沉浸模式和研究模式同查 Postgres 里的已发布语料，切换为同一份数据的不同浏览方式。勘探状态可传播到当前文献或选区，用户可直接从研究索引打开任何可见资料。地图、文献原文和数据读取保持清晰的层级与足够的字号。Q42 的实现和馆藏图像作为研究参考，实际交付按本项目的规范实现。

## 艺术与交互结论

| 关注点 | 落到 Geological Expedition Atlas 的设计判断 |
| --- | --- |
| awwwards｜空间叙事 | 从研究桌、图鉴到一条证据，每一个视点前移都对应更具体的资料。总览用测绘留白和对齐，进入单件才改变距离，固定入口始终可返回。 |
| frontend-atlas｜渲染分配 | 收藏室书架、书籍实体和照明采用 Three/Fiber。文献阅读与地图折页用 DOM。共享锚点和可中断的目标位姿见 [第一站交付](station-01.md)。 |
| design-taste-frontend｜古图鉴、版画与排版 | 大面积纸灰、密度有变化的细刻线、有限的矿物色、水平方位尺、真实标题与比例。近看应看清刻线，远看能辨出分区，中文正文和关键读数对比度按成熟版维持。 |
| emil-design-eng｜连续性与快操作 | 轻悬停、明确选态、取书或合页从当前进度接续。连续点击只提交最后目标。研究模式的筛选和证据阅读无须等待长镜头。触屏提供显式选择，系统减动效直接呈现内容。 |
| Meng To｜按需旁证 | ThreeUI 可作程序几何与三维场景的查找入口。书脊铰链、折页、双位置接管已有更贴近本案的 Chronoscape 源码证据。 [ThreeUI 原仓库](https://github.com/MengTo/threeui) |

本轮正式仓库的改动限于研究文档和 `AGENTS.md`。A/B 样板、THE LIVING EARTH、《蚀脉》《错层》《晶界》以及 ASSAY ATLAS 均可从已登记分支回看。已比对成熟 React V1 冻结工作树与部署记录的应用源码，Render 公网首页和公开统计这次均可读。后续以成熟 React V1 与 Render 的公开业务和交互表现为质量下限。研究交付后暂停，待抚阳确认后优先开始文献图鉴收藏室。[原发布记录](../DEPLOY.md) · [Render 公网](https://zjjinkuangye-react.onrender.com/)
