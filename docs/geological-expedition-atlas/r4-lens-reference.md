# R4 证据透镜 · 从画中细节回到原句

沿用 `445572e` 的纸面、黄铜镜、馆藏段落和对读稿。这次研究从三个具体动作取法——收起闲置控件，把注释放回命中处，以及核查完一段后接着读。

## 主参考

| 原作与证据 | 对透镜的取舍 |
| --- | --- |
| **Closer to Johannes Vermeer**。设计方 Fabrique 说明，同一主题中的脸部、衣物或地图会通过局部取景并置，让观者直接观察异同。可见细节依靠高分辨率原图，界面在观察过程中退到背景。[原作](https://www.rijksmuseum.nl/en/johannes-vermeer) · [Fabrique 案例与局部并列图](https://www.fabrique.com/cases/museums-and-heritage/rijksmuseum-vermeer/) | 打开透镜即读当前文献，页外只保留明确的件目和研究入口。跨件对读继续比较两篇实际材料的对应段落，保留原有滑尺、共同词和段首配准。弱化标题和导航可以腾出纸面宽度，无须改变镜片采样。 |
| **The Garden of Earthly Delights**。开发方 Q42 介绍，观者可以随时离开导览，在同一幅画上自由观察。设计方描述 Micrio 如何支持在画中平移和深入同一细节。[NTR 原作](https://archief.ntr.nl/tuinderlusten/en.html) · [Q42 开发说明](https://www.q42.nl/en/work/garden-of-earthly-delights) · [Fabrique 设计说明](https://www.fabrique.com/cases/museums-and-heritage/garden-earthly-delights-jheronimus-bosch/) | 让段落附近的引据入口承担热点职能。展开时，题名、摘录、原件/编目链接服务当前段。收回后，同一张纸、同一来源和圈选仍可继续校读。窄屏需同时看到段落与可收起的注释。 |

## 阅读与引文的辅助依据

- **Readwise Reader** 的导航文档列出分别开关左右面板以及默认隐藏的设置。批注文档说明侧栏收起、空间足够时，笔记可在正文右边距显示。透镜可把卷宗列表收起，但应留下能看懂的件目入口，给局部引据留出独立开关。[Reader](https://readwise.io/read) · [导航](https://docs.readwise.io/reader/docs/faqs/navigation) · [页边注](https://docs.readwise.io/reader/docs/faqs/highlights-tags-notes)
- **NotebookLM** 的官方帮助说明，选择答案中的引用可直接跳到来源中的引文，连同上下文复核。透镜的落点应绑定文献与实际片段，完成核查后能从同一处返回对读稿。此项依据公开帮助，未登录个人笔记本。[产品入口](https://notebooklm.google.com/) · [引文核对说明](https://support.google.com/gemininotebook/answer/16179559)

## 浏览器实查记录

2026-12-04 用 REA `capture_browser_scenario` 启动独立 Edge 临时配置，在 1280 × 720 视口记录原作 DOM 与无障碍树。下列指纹与节点摘要留存在本页，便于区分作者描述与本次观测。

| 对象 | 实际观测与证据 |
| --- | --- |
| NTR | 入口同时列出自由探索、导览、返回与故事文字控件。画内有带独立可读名称的 `button.marker`，包括 Key、Strange Architecture 与 The Bosch bird。这给出了将业务名称直接放在热点上的依据。REA 证据 `ev_1686520063f37216aa94d1193ef8b94f53f6f1ce14d00be09b85fa7dc6f4b9b1`，DOM SHA-256 `f83c1d969d596f031ea4221a33e9562eab37c103bca991688a01703b837f8e21`。 |
| Rijksmuseum | 实际选择拒绝可选 cookie。查看器加载后，入口同时列出旁白导览和自主发现。点击 With Stephen Fry，原标题与入口按钮退出无障碍树，3 秒时只出现馆名、开场呈示和 Skip intro 按钮，网址维持不变。入口细节证据 `ev_644f004308a34cbd7d20980b87e4e789b1402e7a1050ed95bd4fdceca6fdcc43`，导览前后证据 `ev_029ea65c370c28b2cc85b7553335430ee4ad3aece960c408d8b59aaccd7ddcb0`。 |

NTR 的第二次操作从入口关闭提示，选择自由探索，再点画上的 Key。浏览器留在同一地址，无障碍树出现该细节的同名一级标题。另一次采集也覆盖了回程。打开 Key 后播放器出现 Show text，点击 Go back 后播放器文字消退，原画上的 Key 和其他命名热点仍可操作。没有测量返回前后画面坐标是否逐像素一致。打开证据 `ev_2e4b79759bb57932ff3fd217de6f1052e6b192a780723656427132ca3aa7f965`，回程证据 `ev_8052925ce27b799014c846f779500aae619cb23b58a3efe87a37cc82b65e7f4b`。

Rijksmuseum 的自主发现入口也实际打开。帮助页从总览缩放开始，列出可收起的 4 步说明，旁边另有缩放和主题按钮。采样中已关闭帮助，但通过总览中第一个作品按钮选择单幅画的尝试在 15 秒后超时。跨画并置取材于 Fabrique 的作者示例；本轮实查确认了导览进入、界面隐退和工具的按需发现。自由探索证据 `ev_edf35a38718f73569e7f3dd21da1a57deee37c07e65636dd244391fe92421e66`，作品按钮尝试 `ev_eb91086b7854eeb236173d270b2c278935ab92a611754ea1916ff92711e6f9fd`。

上述原站操作使用 Chromium 158.0.4370.45。此记录未测量参考作品的渲染帧率或比较动画时长。

## 可复用的工程与许可

直接使用仓库现有的 [1.85 倍镜片](../../frontend/src/evidenceLens/Optic.tsx)、[原句排印与圈选](../../frontend/src/evidenceLens/SourcePlate.tsx)、[选区几何](../../frontend/src/agentE2/selection.ts) 和[跨件配准](../../frontend/src/evidenceLens/Collation.tsx)。[Heron AI](e2-heron.md) 的拖框命中及局部批注、[Illoca](e2-illoca.md) 的可逆揭示已有运行记录。E2-R 曾适配 Animorio 的拖框代码，E2-F 已改为项目自己实现的矩形交集与方向向量。本轮使用后者，保留原有清晰度与回程机制。[项目复用与许可登记](reference-implementation-map.md) · [Animorio 许可](https://animorio.com/en/license/)

两项博物馆作品的作者案例公开了交互和媒体示例，所引页面没有给出复制整站代码、交互编排或作品媒体的许可。本轮从公开行为推导布局，产品采用 Atlas 自有纸面、铜镜和已安装组件，没有新增原站资源或查看器依赖。
