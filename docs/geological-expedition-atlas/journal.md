# Explorer’s Journal · 航海勘探日志

当前正式手记采用[五空间索引](five-spaces.md)。下文保留 R2 与 D0–D1 六空间阶段的采样、截图和校准记录。

2026-12-03。人工验收对象为首页的动态舆图、折页序章与六空间联动。R1 校准保存在 `731f4f7`。R2 直接导入同一轨道和输入模块，以一个可选的绘制回调把同一帧的位置、焦距与漂浮时间交给图版。第四站开始时，已验收的这套手记接入 [标准构建的首页](http://127.0.0.1:3051/)。

[序章](http://127.0.0.1:5233/reference/expedition-journal/) · [无展品全幅图版](http://127.0.0.1:5233/reference/expedition-journal/?view=plate) · [当前空间索引](http://127.0.0.1:5233/reference/expedition-journal/?view=gallery) · [历史验收页](../../../../_qa/atlas-journal/index.html)

## 2026-12-03 首页精修与收藏室合并

5233 构建的首页以《紫金勘探手记》标识紫金矿业跨境合规与地质勘探研究。保留同一羊皮纸、罗经线网、六个展位和运动控制。折页和角落版图使用项目已有紫金山地貌制版。蓝铜矿和孔雀石作为矿物学比较图版，其来源继续见 [图版来源](../../frontend/src/expeditionJournal/art/asset-sources.md)。

文献入口统一到收藏室。三维书架打开实体分册，馆藏目录在同一空间提供全馆检索；旧的 `mode=research` 地址将其余参数带入统一目录。底部年代轴按 Chronoscape 的跨度排带、刻线和书架联动实现。真实书目来自隔离库 `atlas_shared`，31 条已发布记录均有发布日期，范围为 1989 至 2026 年。已有的历史图版记录如下。

本地启动同时提供 Express 和 Vite 预览。使用已有的隔离数据库目录，在当前 Atlas 工作树中执行以下命令。终端同时显示 API 和预览日志。

```powershell
pwsh -File frontend/reference/expedition-journal/start-local.ps1 -Node '../../zjjinkuangye-react/.local/node24/package/bin/node.exe' -PgCtl '../../zjjinkuangye-react/.local/pg-runtime/package/native/bin/pg_ctl.exe'
```

## 由海岸折页进入世界图

桌面序章从美国海岸测量局 1845 年纽约湾折页展开，世界海岸先以墨线定位，两处分区渗入地貌颜料，五个矿区测点随后落印。紫金山的经纬度读线连接刻度；十六节点的方位线网是读图构造。下缘的海岸侧影和 Kurr 1859 年含铜矿物图是独立印版。手机另行安排标题、矿物、欧亚大陆与测点。底图在序章结束时继续留在同一个 DOM 中。

默认序章用时约 11 秒。滚轮、滑动、方向键或「跳过序章」可接管。暂停冻结序章进度和巡览运动；系统减少动态时直接定位到索引。全幅图版上的操作会收起，在空白处轻触可唤回「返回日志」。巡览中点选实体进入聚焦，Esc 收起，可从已开放的链接到实际业务并后退。

## 六件展品的范围

六件展品使用阶段性验收时的版本。书页、书口、绸带和蜡封是可彼此运动的实体部件。球面使用既有 NASA 底图的固定半球，环架与测绘笺另行运动。测绘仪器的刻盘和照准尺可分别旋转。研究手稿上的镜片对同一标本进行局部放大。编目柜有可抽出的托盘与索引，矿块直接使用 React V1 的矿纹剖面和地层线。完整可交互的业务地球仪与 Terrain Engine 继续由原页面承载。各空间在聚焦状态列出待开发功能，证据研究室只开放样品查看。

- [图版来源、投影和原始文件校验](../../frontend/src/expeditionJournal/art/asset-sources.md)
- [六件展品逐项复用、许可、尺寸与局限](../../frontend/src/expeditionJournal/specimens/SOURCES.md)
- [Chartogne-Taillet、Oculi Mundi 同设备原站调查与 Chronoscape 许可](journal-references.md) · [R1 断点与调用关系](h1-r1-reference.md)

## 实际对照

两站的参考图只用于本地审阅。Oculi 与样板采用同一 Edge、同一 CSS 视口和同一组 CDP 滚轮／触控输入，以首个实际事件的角标对齐。Chartogne 用原站的地景、地籍图和水彩交接与序章并排观看，两套交互各保留自己的触发节奏。

| 内容 | 桌面 1440 × 900 | 触屏模拟 390 × 844 |
| --- | --- | --- |
| 完整序章 | [桌面](../../../../_qa/atlas-journal/prototype/desktop-opener.mp4) | [手机](../../../../_qa/atlas-journal/prototype/mobile-opener.mp4) |
| 六站与实际风险地图交接 | [桌面](../../../../_qa/atlas-journal/prototype/desktop-tour.mp4) | [手机](../../../../_qa/atlas-journal/prototype/mobile-tour.mp4) |
| Oculi 同输入对照 | [桌面](../../../../_qa/atlas-journal/oculi-desktop.mp4) | [手机](../../../../_qa/atlas-journal/oculi-mobile.mp4) |
| Chartogne 地景与序章 | [桌面](../../../../_qa/atlas-journal/chartogne-desktop.mp4) | [手机](../../../../_qa/atlas-journal/chartogne-mobile.mp4) |
| 无遮挡高清图版 | [2880 × 1800](../../../../_qa/atlas-journal/prototype/desktop-background.png) | [780 × 1688](../../../../_qa/atlas-journal/prototype/mobile-background.png) |

## 工程入口

[日志总入口](../../frontend/src/expeditionJournal/Journal.tsx) · [分层地图](../../frontend/src/expeditionJournal/art/JournalMap.tsx) · [六展品注册](../../frontend/src/expeditionJournal/specimens/JournalSpecimen.tsx) · [共享轨道](../../frontend/src/expeditionMotion/orbit.ts) · [业务路由注册](../../frontend/src/expeditionHome/gallery/spaces.ts)

在仓库根目录用项目 Node 24 运行下面的命令。实验构建写入 `.local/expedition-journal`。预览服务器只绑定本机，`/api` 读取既有隔离服务 3051。

```powershell
node node_modules/vite/bin/vite.js build --config frontend/reference/expedition-journal/vite.config.ts
node node_modules/vite/bin/vite.js preview --config frontend/reference/expedition-journal/vite.config.ts
```

同目录 [浏览器验收程序](../../frontend/reference/expedition-journal/capture.mjs) 支持 `opener`、`tour`、`stills`、`checks`、`perf`。例如 `node frontend/reference/expedition-journal/capture.mjs perf desktop .local/journal-verification`。实测使用同机 Edge。渲染结果、影片编码与资源尺寸可从验收页和 [清单](../../../../_qa/atlas-journal/media.json) 查阅。

## 本机测量

Edge 158.0.4370.45 使用 Intel Iris Xe 的 ANGLE/D3D11 合成。独立于录像，在各自约 3.8 秒的巡览、连发和反向输入窗内，桌面 1440×900 实测 58.7 帧/秒，390×844 触屏模拟为 59.2 帧/秒。两者的帧间隔中位数约 16.7ms，95 分位约 16.8ms，窗口内未出现超过 50ms 的帧。视频按录屏编码频率播放。高分辨率静帧另以 DPR 2 拍摄，运动时不切换低分辨率图版。[桌面原始数据](../../../../_qa/atlas-journal/prototype/desktop-perf.json) · [触屏原始数据](../../../../_qa/atlas-journal/prototype/mobile-perf.json)

初版曾出现转动时整张 SVG 反复栅格化，远处不可见的矿体仍在做内部动画。最终把印版拆为独立合成平面，视口以外才隐藏材质，远处展品保留完整几何和轨道漂浮，前景单独驱动内部结构。手机序章的标题与矿图已分置；全幅图版轻触能找回收起的返回按钮。

桌面与手机均通过六件物件中心点选、聚焦退出、暂停／继续、手动接管、减少动态、风险地图与文献收藏室进入和返回。聚焦和总览共四次 axe A/AA 扫描无违规。另查 320×568、844×390、768×1024 的底部六站及顶部操作，36 个聚焦／总览题签均在屏内。手机数据来自同一 PC 的浏览器模拟。低端实体手机、跨机表现和人工艺术验收尚待确认。[桌面验证](../../../../_qa/atlas-journal/prototype/desktop-checks.json) · [手机验证](../../../../_qa/atlas-journal/prototype/mobile-checks.json) · [边界视口](../../../../_qa/atlas-journal/audit/edge-layout.json)

单独记录完整序章时，从首个可测动帧到进入空间，桌面为 10.87 秒、触屏模拟为 10.95 秒。两端都保留同一底图；两次记录各有 2 帧超过 50ms。桌面与触屏还分别实测了第二次点选已聚焦的地球仪，均进入真实地图并能后退恢复。相同 +520 滚轮在 1200ms 时，原站为 0.975 站，R1 为 0.960 站，R2 为 0.936 站。以上各曲线均取自实际输入，录制负载和事件送达时刻留在原始记录中。[序章帧与实体二次点选](../../../../_qa/atlas-journal/prototype/opening-performance.json) · [三条运动轨迹](../../../../_qa/atlas-journal/motion/comparison.json)
