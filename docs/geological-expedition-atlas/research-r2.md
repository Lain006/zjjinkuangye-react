# R2 · 证据研究室知识图鉴

2026-12-04。抚阳通过 R1 检查点 `f8cbf7b` 后，本批在本机 `feat/atlas-research-r2` 工作树收敛第四站。打开 [R2 样板](http://127.0.0.1:5338/research)，从七主题全景进入「跨境资金与金融合规」，选择「跨境资金」，沿朱砂线打开与「资金集中运营」的共同文献。结论和艺术效果待抚阳人工验收。[R1 原版](http://127.0.0.1:5339/research) · [同视口对照与录屏](../../../../_qa/research-atlas-r2/index.html)

## 交互与构图

- 同一图版连续承载全景、主题、研究词和共同证据。全景用刻线轮廓与真实词目标记表达七个合规主题。下钻时镜头放大选中区域，图题保留范围，相关词以原生 HTML 控件和 SVG 墨线出现。
- 同一主题用馆藏里已有的 `category` 浏览。主题视图按当前范围去重计数，词聚焦恢复全馆编目数和跨主题共现。悬停或键盘进入时显出相关词与线。16 个共现词这样的完整结果可由「全部关系」翻阅，图面只铺开当前视口容纳的词和优先关系。
- 点击共现线，右页就地列出共同文献、共同主题与两词各自的原课程编目或已核原文。手机点线后滚动到证据区。正文和证据透镜继续使用已有路由。返回地址保留主题、研究词、关系、文献、类别及最多八步研究焦点。
- 使用共享 Atlas Tokens、旧棉纸纹理及原有展厅外壳。朱砂用于真实共现和定位，低对比雕版刻线承载主题区域。全景展现代表词，研究引文按需展开。地图通过选择主题或词自动取景，全站暂停和系统减少动态进入即时定位。

## 参考机制及源码复用登记

| 参考 | 实测证据 | 在 R2 的应用与授权 |
| --- | --- | --- |
| KOSMO / La Tempesta | 1440 × 900 Chrome 通过 Canvas 点击 El Anatsui，节点及直属连接显色，其他节点变淡。实际应用 Post-Painterly Abstraction 筛选。REA 捕获同源 `constelacion.complete.js`、`vis-network.min.js`，前者可定位 `getConnectedNodes`、`hoverNode`、`moveTo` 与按层展开代码。 [原站](https://kosmo.knowledgegraph-latempesta.com/en/home/) · [制作方](https://latempesta.cc/en/projecte/knowledge-graph/) · [聚焦实拍](../../../../_qa/research-atlas-r2/kosmo-focused.png) · [筛选实拍](../../../../_qa/research-atlas-r2/kosmo-filtered.png) | 独立实现相邻节点显影、分类留在同一图版、点关系查依据，使用本项目的编目关系。 |
| MoMA · Inventing Abstraction | 互动入口在本机自动化浏览器返回验证页。馆方的原始网络图版查证了纸色与着色连线，馆方记载说明选名后进入其局部网络，制作方档案说明交互图的空间组织。 [互动入口](https://www.moma.org/interactives/exhibitions/2012/inventingabstraction/?page=connections) · [馆方图版](https://www.moma.org/interactives/exhibitions/2012/inventingabstraction/MoMA_InventingAbstraction_Network_Diagram.pdf) · [馆方档案](https://mobile-api.moma.org/interactives/moma_through_time/2010/art-as-pre-internet-social-network/) · [制作档案](https://2s-archive.rzrfs.com/work/moma-inventing-abstraction/) | 独立设计朱砂墨线、节点题签和局部展开。动态环节依据馆方、制作方说明。 |
| Atlas of Emotions | 以 1440 × 900 Chrome 加载 `#continents`，点击 Anger 进入 `#states/anger`，图版由区域变为该类内的强度和状态。REA 记录 `main.js` 与 `vendors.js` 的载入。 [原站](https://atlasofemotions.org/) · [区域](../../../../_qa/research-atlas-r2/emotions-map.png) · [下钻](../../../../_qa/research-atlas-r2/emotions-anger-active.png) | 独立制作现有七个馆藏主题的抽象区域和连续取景。类别名称和词目来自真实索引。 |
| Open Knowledge Maps · Headstart | 实际运行 `196ce2b30dd819201a3aacf4cb2d865ef747c2d9` 的 BASE 示例。地图有 100 个文献符号，点击 Physical education 进入 `?area=14` 后得到 2 个，继续点文献得到 `paper` 参数，返回恢复 100 个。 [官方项目](https://openknowledgemaps.org/) · [本机示例](http://localhost:8080/) · [全景](../../../../_qa/research-atlas-r2/headstart-verified-overview.png) · [区域](../../../../_qa/research-atlas-r2/headstart-area-focus.png) · [文献](../../../../_qa/research-atlas-r2/headstart-document-focus.png) | 移植 [`getZoomScale` 的带边距坐标映射](https://github.com/OpenKnowledgeMaps/Headstart/blob/196ce2b30dd819201a3aacf4cb2d865ef747c2d9/vis/js/utils/scale.ts#L121-L148)，限制为等比取景，使用已有 Motion 渲染。聚类边界依据已有馆藏分类，词位以可读性排布。[移植源码](../../frontend/src/evidenceChamber/plateLayout.ts) · [分发许可](../../frontend/public/atlas/evidence-chamber/HEADSTART-LICENSE.txt) |

Headstart 已核对根目录 MIT [LICENSE](https://github.com/OpenKnowledgeMaps/Headstart/blob/196ce2b30dd819201a3aacf4cb2d865ef747c2d9/LICENSE)，本机示例使用其默认 8080 端口和 repo 内的 BASE 数据，R2 使用原有 React、Motion 和 PostgreSQL 技术栈。其他参考的站点资源只用于观察。原站与 R2 的截图均为相同桌面视口，手机比较另按 390 × 844 记录。[REA 证据与公共同源脚本指纹](../../../../_qa/research-atlas-r2/rea-runtime-evidence.json) · [Headstart 操作记录](../../../../_qa/research-atlas-r2/headstart-verified.json)

## 馆藏核对

在本机 `atlas_five_final_acceptance_qa` 用 PostgreSQL 只读会话独立取数。公开馆藏 31 篇，其中 30 篇有研究词编目，核对 128 个研究词、145 条词与文献的索引、285 组不同的同篇共现。逐条比较 API 和数据库中各词的文献 ID、分类和依据。共同文献由两词的文献 ID 求交集，共同主题由两词各自所属的馆藏主题取交集，引用须另有原文引证。现有索引暂无文献间引证登记。

| 合规主题 | 编目文献 | 研究词 |
| --- | ---: | ---: |
| 跨境资金与金融合规 | 9 | 33 |
| 贸易与海关合规 | 3 | 15 |
| 矿产政策与供应链尽调 | 5 | 25 |
| 环境、气候与矿山安全 | 7 | 35 |
| 数据跨境与隐私 | 2 | 9 |
| 企业运营与治理 | 4 | 16 |
| 其他 | 0 | 0 |

「紫金矿业」在三个主题有记录，各主题可各自找到该词。检索 `Carbon Border Adjustment Mechanism` 显示编目词 `CBAM` 及名称出处。两词「跨境资金」「资金集中运营」有 3 篇共同文献，R2 面板实际逐条和 SQL 结果一致。[机器可读核对记录](../../../../_qa/research-atlas-r2/data-check.json) · [核对脚本](../../../../_qa/research-atlas-r2/data-check.mjs)

## 验收与恢复

### 图版与功能

在 Chrome 核对 320、390、768、1024、1440px 的 17 个布局状态，标签、图框及视口均无测得的重叠或横向溢出。390 和 1440px 的全景、聚焦、共同文献，以及 390px 的别名索引，共 7 个 axe WCAG A/AA 场景无报告项。Impeccable 源码检测无报告项。窄屏修复了交叠的透明点按层阻挡主要共现线的问题，以真实模拟触控在 320 和 390px 复验点线。读证、两端原出处、正文刷新回程、证据透镜回程、上一焦点、返回全景、服务 503 重试均已验证。

桌面录屏 [1440 × 900，18 秒](../../../../_qa/research-atlas-r2/R2-桌面探索.mp4) · 触屏录屏 [390 × 844，11.52 秒](../../../../_qa/research-atlas-r2/R2-触屏探索.mp4) · [布局及无障碍](../../../../_qa/research-atlas-r2/visual-verification.json) · [触控命中](../../../../_qa/research-atlas-r2/touch-delivery.log) · [Impeccable](../../../../_qa/research-atlas-r2/impeccable-final.json)

使用 Node 24 完成前后端构建、类型检查和研究室 ESLint。修改期间跑完 45 项全站 Playwright 回归和 10 项后端测试，窄屏布局与可访问性修复后复跑 5 项研究室专项并通过。[构建](../../../../_qa/research-atlas-r2/build-final.log) · [全站回归](../../../../_qa/research-atlas-r2/full-tests.log) · [后端测试](../../../../_qa/research-atlas-r2/backend-tests.log) · [最终研究室复验](../../../../_qa/research-atlas-r2/research-tests-delivery.log)

### 性能对照

R1 由 `f8cbf7b` 的前端源码在本机重建。两版使用同一 Express 进程、同一只读馆藏和 Chrome 158，视口 1440 × 900、DPR 1，交替各跑 7 次。首屏时间从导航到各版第一个图谱按钮进入 DOM。共同文献用同一组研究词，从真实按下到三条文献可操作。帧间隔取按下后 650 ms 内的 P95，再取各次的中位数。资源量为冷启动时浏览器报告的同源子资源响应体，使用十进制 kB。

| 指标 | R1 | R2 |
| --- | ---: | ---: |
| 首个图谱控件出现中位数 | 775.3 ms | 631.9 ms |
| 同源子资源响应体中位数 | 978.1 kB | 350.5 kB |
| JavaScript 响应体中位数 | 198.5 kB | 175.5 kB |
| 打开 3 篇共同文献中位数 | 22.3 ms | 26.2 ms |
| 点开共同文献后的帧间隔 P95 中位数 | 16.8 ms | 16.8 ms |
| 7 次点开共同文献的主线程长任务合计 | 2 | 0 |

R2 首屏少加载约 64% 的同源子资源，首个控件在这组样本中提前 143.4 ms。共同文献面板打开的中位数增加 3.9 ms。该结果针对同机小样本，实体手机性能留待实测。[逐次采样](../../../../_qa/research-atlas-r2/performance.json) · [采样脚本](../../../../_qa/research-atlas-r2/measure.cjs) · [本机预览服务](../../../../_qa/research-atlas-r2/serve-qa.mjs)

原版 Git 检查点 `checkpoint/atlas-r1` 指向 `f8cbf7b`。R2 继续处理带 `cam`、`pins` 或原分组页码的旧书签，原研究室组件按原始 Git blob 保留，也可访问 [原版研究板页](http://127.0.0.1:5338/research?plate=classic)。R2 工作树内的其他空间和共用部署配置沿用 R1。预览服务只绑定回环地址并使用本机只读馆藏，生产数据库与 Render 维持原状态。手机数据来自 Chrome 触屏模拟，艺术和实机触感需人工验收。
