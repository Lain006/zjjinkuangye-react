# 证据透镜 · E2-R

抚阳拒绝了 `b8b7c0e` 矿地考证台的艺术及业务构想。该提交是研究记录和缺陷复现基准。本轮独立入口为 `/reference/evidence-lens/`。正式五空间和生产数据维持原基线。

## 创作与验收约定

以同一段真实馆藏文字作为持续的研究对象。研究者提出问题，调阅相关卷宗，用透镜校读出处，将选中的字句钉入对读稿，再核对不同文献能支持到哪一步。在文章定位、镜片、摘引和成果之间传递同一文献与片段标识。首屏查询、阅读原句和直接打开来源始终可用。

验收包括原始服务故障、旧图版返回时布局与绘制缓冲的独立诊断、五个实际词及负例、原句与出处逐字核对、重复和相反的用户操作、返回后的清晰度、窄屏、无模型及服务中断状态。原站既有运行证据只按实际用到的机制取样。

## 实际入口和材料

- [暖纸版证据透镜](http://127.0.0.1:5273/reference/evidence-lens/)提供研究问题、校读原件、跨件对读及对读稿。本次浏览器实查“跨境资金与资金集中运营有哪些可以相互核对的出处？”，返回 10 件去重候选。在原文圈出一段，再摘入两篇对读原句，得到 3 条可跳回原件的引文。
- [同视口交互对照](http://127.0.0.1:5274/)收录 Heron AI、Illoca 和暖纸版的浏览器操作。[桌面 1440×900 完整录像](../../../../_qa/atlas-e2r/prototype/desktop-complete.webm)为 47.40 秒，[竖屏 390×844 完整录像](../../../../_qa/atlas-e2r/prototype/mobile-complete.webm)为 34.08 秒。每端 11 张双倍分辨率截图，附操作事件、媒体摘要及解码抽帧。手机为 Edge 设备模拟。
- [正式五空间并排实拍](../../../../_qa/atlas-e2r/atlas/comparison.jpg)与[五个正式路由的实测记录](../../../../_qa/atlas-e2r/atlas/five-spaces.json)用于比对艺术身份。所有视图均来自本机既有五空间。

## 全站艺术约束及纠正原因

`main.tsx` 已载入 `tokens.css` 并包含 `data-design="atlas"`；被否决的初稿另以局部规则指定深绿背景和控件色，导致这些元素脱离共享主题。暖纸版去除了这套局部色值，保留镜柄的胡桃木、镜圈的黄铜和蓝铜矿标本自身的颜色。纸面以馆藏纸纹和海岸测绘版画分层。页上朱砂引线，从当前原段落连到出处。窄屏旁注在纸面下方，段号保持一致。同段有两个来源位置时，共用一个段号，逐个标示出处。

主要操作正常、悬停和按下实际计算为 `#473124`、`#753e2f`、`#34251c`。校读、对读、成稿、空结果、HTTP 503 均继承根部暖纸 `#ede4cd` 和古墨 `#34281f`。错误区使用共享淡朱砂底 `#f4ded2` 并有原因和重试入口。回归另核对研究室快捷入口、追问回到起始引文和零结果时的页签。三个宽度共 15 个状态的 axe A/AA 自动扫描未检出违规。艺术判断保留给抚阳。[共享约束](style-consistency.md) · [可复跑脚本](../../tests/evidence-lens/atlas-theme.cjs) · [各状态计算样式和检查结果](../../../../_qa/atlas-e2r/atlas/theme-states.json)

## 交互与复用登记

| 原始资源、版本与模块入口 | 直接复用及条件 | 新实验的适配或独立实现 |
| --- | --- | --- |
| [Heron 真实运行研究](e2-heron.md)与 Animorio 的 *Drawing error finder*，2026-12-03 记录公开 `script.js`，SHA-256 `8c0535d5b3e9cbbe385ebbd25626a6f07d0aa201c67c1d318d4b402b140f8813` | 实际从 [E2 selection.ts](../../frontend/src/agentE2/selection.ts) 导入 `selectionBox`、`selectionGradient`、`intersects`。Animorio 允许在自己或客户网站使用、修改该动画，保留其模板、组件库和单独再分发限制。[许可](https://animorio.com/en/license/) | [SourcePlate.tsx](../../frontend/src/evidenceLens/SourcePlate.tsx) 把四方向拖框和相交判定移到真实中文排印的 DOM 行框，任一方向圈句均须落入同一来源段。Heron 的建筑图、专有 JS 与滤镜未分发。 |
| [Illoca 公共运行时与断点](e2-illoca.md)，已观察 Raycaster 命中纸面、世界点驱动揭示，纸层、相机与窗口连续变化 | 本站没有取得原站 GLB、轨道、着色器、贴图、字体或批注帧的再分发许可。Three MIT 与 Theatre Core Apache 2.0 的条件分别登记在原研究中。 | [Collation.tsx](../../frontend/src/evidenceLens/Collation.tsx) 和 [描图样式](../../frontend/src/evidenceLens/collation-optics.css) 独立实现可逆纸层。滑尺两侧对应两份真实材料，按段首或双方相同研究词作字位配准。放手停止，取消回滚，也可键盘或按钮直接展开。 |
| [手记 Evidence.tsx](../../frontend/src/expeditionJournal/specimens/Evidence.tsx) 与[项目展品来源](../../frontend/src/expeditionJournal/specimens/SOURCES.md)，`7ae9487` | 沿用证据研究室展品的圆形光学采样及 1.85× 比例。收藏室 `folioPaper('right')` 导出的纸纹和手记棉纸纹实际从原目录打包。 | [Optic.tsx](../../frontend/src/evidenceLens/Optic.tsx) 对齐透明镜口。镜内是原文的实时放大排字，指针落点在纸面与镜内共享。摄影式镜壳单独生成。 |
| [全站 Atlas Tokens](../../frontend/src/atlas/tokens.css)、[历史地图和标本来源](../../frontend/src/expeditionJournal/art/asset-sources.md) | 美国海岸测量局 1845 年纽约湾与 Sandy Hook 海图印版依据美国国会图书馆该条目权利说明使用。Kurr 1859 年图版 XVI 的蓝铜矿为 Public Domain Mark 1.0。 | 直接载入 `harbour-etching.webp`、`sandy-hook.webp`、`azurite.webp`，用作印迹与卷宗脚注。真实政策文献全部来自馆藏接口。 |
| React 19.3.1、Lucide React 0.468.0、Zod 4.6.7、Newsreader Variable 5.3.0、既有 Archive Song / Noto Serif SC | 使用项目已安装包。React 和 Zod 为 MIT，Lucide 遵循 ISC 并携带上游图标归属，两个字体为 SIL OFL 1.1。构建随附[第三方清单](http://127.0.0.1:5273/THIRD-PARTY-LICENSES.md)、[宋体许可](http://127.0.0.1:5273/fonts/OFL-NotoSerifSC.txt)及[Newsreader 许可](http://127.0.0.1:5273/atlas/NEWSREADER-OFL.txt)。 | 艺术机制未引入新的第三方程序依赖。图形与中文正文按显示设备原生排印。 |
| E1 研究词、来源别名、分类、文献关系、发布视图及 Express `/api/v1/research`、`/api/v1/documents` | 项目已有馆藏和 PostgreSQL 查询按原业务权限复用。[实验取证入口](../../frontend/src/evidenceLens/retrieval.ts) | 按自然语言中的对象选择编目精查和已发布字段全文查找。并集按文献去重，原句只取带来源 URL 和位置的馆藏摘录、原文索引项。旧课程编目用作发现线索。 |

研究过程以用户实操驱动。拖动镜柄核对文字，圈出单一来源中的原句，直接追问或摘入稿件。追问记住起始引文，返回时按原件及其位置核对。每条稿件引文携带文献、来源段和真实选文，再次展示时用馆藏逐字验证。对读稿区分“本段含词”“同件其他段含词”“编目关联”，并提示同一署名机构和可能的转载。暂无生成式模型，成稿只说明所选文本支持什么及哪些问题仍待核实。

## 馆藏与接口

旧 5263 的 HTML 能返回 200，但浏览器 `GET /api/v1/research` 返回 HTTP 500、空正文、`text/plain`。同一时段直连 3051 被拒，55461 的本地 PostgreSQL 可读。恢复 3051 的只读 Express 后，直连及 5263 代理均恢复。新入口对网络故障、HTTP 错误、数据契约不符及成功零命中分别处理。[故障前的 Network](../../../../_qa/atlas-e2r/data/before-browser.json) · [恢复后的 Network](../../../../_qa/atlas-e2r/data/after-browser.json)

| 研究对象 | 原编目文献 | 发现文献并集 | 具备匹配原句的文献 |
| --- | ---: | ---: | ---: |
| 跨境资金 | 5 | 9 | 4 |
| 资金集中运营 | 3 | 6 | 2 |
| 海外运营中心 | 2 | 2 | 2 |
| CBAM | 1 | 1 | 1 |
| 紫金矿业 | 4 | 4 | 2 |

本机 `atlas_shared` 此次包含 31 篇发布文献。前两个对象有 3 篇共同编目文献，数值取自 API 的文献 ID 集合。录屏中的 10 件是两个对象的发现并集。实查未收录的问题得到零件，HTTP 503 故障注入后保留错误与重试。仅在摘引中出现词语，仍不足以判定具体合规义务、时限或交易适用性。[逐项查证与负例](../../../../_qa/atlas-e2r/data/retrieval.json) · [引用核验脚本](../../tests/evidence-lens/data.mjs) · [免费层资格与调用状态](e2r-model.md)

## 本机复现

在此实验工作树根目录，使用项目 Node 24 和现有依赖。PostgreSQL 为本地 `127.0.0.1:55461/atlas_shared`。若 3051 未启动，在第一个 PowerShell 窗口执行以下脚本。它先检查只读连接和文献可读性，持续在该窗口提供既有 Express。它不运行迁移或导入。

```powershell
& ./frontend/reference/evidence-lens/start-local.ps1
```

另开窗口构建并预览。独立 Vite 配置仅代理本机 3051。开发端口 5272，构建预览端口 5273。

```powershell
$nodeAtlas = 'D:/benkeshengxiangmu/zjjinkuangye-react/.local/node24/package/bin/node.exe'
& $nodeAtlas node_modules/vite/bin/vite.js build --config frontend/reference/evidence-lens/vite.config.ts
& $nodeAtlas node_modules/vite/bin/vite.js preview --config frontend/reference/evidence-lens/vite.config.ts
```

[旧版画质根因和新版回归](e2r-diagnostics.md)记录父层 FLIP 首帧误取视觉尺寸造成的持续模糊，以及新入口快切、返回和取消操作的逐像素结果。模型状态仅检测后端环境变量是否存在，本轮调用零次。艺术验收及实体手机表现仍待人工判断。

<details><summary>镜壳生成记录</summary>

使用 ImageGen 生成一次镜壳，源图为透明 PNG，应用内为[压缩后的镜壳](../../frontend/src/evidenceLens/loupe.webp)。以下为生成时的完整提示，玻璃内的文字独立取自实时组件。

```text
Create ONE museum collection object photograph as a transparent PNG cutout for a functional archival document reading instrument. Looking EXACTLY straight down, orthographic top view, all parts parallel to the image, no perspective. A late 19th-century French mineralogist's high-quality antique brass reading loupe, with slim, precisely turned brass grooved bezel, very subtle old calibration marks, rich burnished ochre glints, slight verdigris in recesses, short elegant turned dark walnut handle at 38 degrees down-right. Restrained, genuinely photographic patina, fine bevels, transparent empty air through the entire circular opening; the central opening is genuinely transparent alpha with no white, grey, glass, art or reflection pixels. Independent isolated instrument, outside transparent as well. No cast shadow, no page, no paper, no text, no illustration, no logo. Long rounded handle end with beautiful bright brass cap, a distinct ferrule adjoining bezel, lit from upper left, reproduction from a scientific cabinet. The ring should remain very circular, full geometry in frame with minimal margin. Canvas landscape ~3:2; circle left of center and near top, handle goes diagonally to lower right, all visible. Hardware only; optical content will be provided by live application code.
```

</details>
## 性能观测

在本机回环网络、相同 Edge 与图形硬件、禁用缓存的三个独立上下文中，桌面 1440×900 的最大内容绘制中位数为 596 ms，390×844 设备模拟为 584 ms。两端首载均约 2.02 MB，提交 CBAM 查询至出现真实摘录的中位数分别为 89.8 ms、75.5 ms。以上为本地样本。实际网络、低端设备和实体手机会有不同表现。[运行环境](../../../../_qa/atlas-e2r/performance/environment.json) · [桌面帧间隔、长任务与空闲窗口](../../../../_qa/atlas-e2r/performance/desktop.json) · [模拟触屏实测](../../../../_qa/atlas-e2r/performance/mobile.json) · [复验脚本](../../tests/evidence-lens/performance.cjs)
