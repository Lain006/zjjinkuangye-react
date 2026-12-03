# 第四站 E1 · 动态证据手稿的参照与实现

本轮研究的是藏品集合页的深度、输入与详情交接。首页沿用已验收的手记轨道。以前一轮的桌面、触屏录像和运行矩阵作基线，本次补查集合页自己的发布模块，并在独立 Edge 158.0.4370.45 会话中直接进入集合，复测拖动、滚轮和键盘激活。[Collection Cluster](https://oculi-mundi.com/collection) · [前次运行证据](../h1-oculi-research.md)

## 从集合到一件物品

源码位置为同一版本中实际由集合页引用的 Next.js chunk；行、列从 1 开始。定位符、URL、SHA-256 与资源字节数保留在独立研究目录。REA 于 2026-12-03 在 1440×900 浏览器被动观测到 2070 个 DOM 节点和 29 个脚本。该窗口只覆盖附着后的当前同源页面。[REA 证据摘要](../../../../_qa/atlas-e1/reference/rea-collection.json) · [发布资源指纹](../../../../_qa/atlas-e1/reference/public-index.json) · [行列索引](../../../../_qa/atlas-e1/reference/positions.json)

| 问题 | Collection 的实现与观察 | 第四站的对应操作 |
|---|---|---|
| 如何制造纵深 | `86c3513d0bfb6527.js:125:91451` 将二维格位映射到弧形深度层，根据横纵偏移设置藏品倾角。层深间距 4000；`7e2f73c06b8f3cb0.js:2:32388` 给收藏空间设置 2000px 透视。样本中能读到透视面、视图层、相机和各物件自己的矩阵。 | E1 的文献围绕研究词排布，在阅读平面内防碰撞，位置影响图版尺度。不同深度的文字仍用浏览器排版。入站不需要依次遍历前面所有物件。[图谱排布](../../frontend/src/evidenceChamber/model.ts) · [图版与镜头](../../frontend/src/evidenceChamber/Space.tsx) |
| 筛选后如何找回同一件 | `86c3513d0bfb6527.js:125:90416` 用藏品号匹配筛选集，重排可见藏品，其余进入更远的禁用层。`071a58ed5a91503a.js:2:55061` 以藏品号作为渲染标识。 | E1 的可见文献与边以正式文献 ID 为键。切换研究词时，共有文献能保有同一元素，退出与进入可分别过渡。词条的实际文献集来自发布索引。[图版组件](../../frontend/src/evidenceChamber/Space.tsx) |
| 如何拖动和缩放 | `7e2f73c06b8f3cb0.js:2:17647` 将屏幕位移按目标距离和透视换算为相机平移。滚轮的 Z 增量同时补偿指针相对视口中心的 XY；双指处理独立，阈值拖动后才启动平移。`86c3513d0bfb6527.js:125:87762` 对释放后的平移与缩放分别衰减，达到阈值后停下。 | E1 使用 D3 的指针定位缩放与双指操作，背景可平移，文献可以另行拖放；点击防抖沿用手记的 8px 手势分界。全局动效状态和键盘控制均保留。首页的单轴吸附、自动巡览并入此处会干扰选词，故图版采用独立平面控制。[输入](../../frontend/src/evidenceChamber/gestures.ts) · [手记输入](../../frontend/src/expeditionMotion/input.ts) · [全站动效](../../frontend/src/stageMotion.ts) |
| 怎么从物件进入详情 | `071a58ed5a91503a.js:2:54824` 判断藏品所处的深度层；选到远层先按藏品号移动相机，当前层的链接才能导航。键盘 keyup 以活动元素 ID 定位物件。`7e2f73c06b8f3cb0.js:2:30386` 依据该件实际 XYZ 设定前景相机目标。 | E1 首次选择把原位置的文献移入前景，手记展开标题、来源及摘要，读者再选择阅读原文。返回地址恢复正式文献 ID、研究词与图版状态。可读正文的加载沿用已验收的直达机制。[图版聚焦](../../frontend/src/evidenceChamber/Space.tsx) · [下钻返回](../../frontend/src/documentReturn.ts) |
| 可辨识的细节 | `071a58ed5a91503a.js:2:49628` 声明 20–512px 的几档簇图宽度，按投影选择资源；同一文件按活动层和悬停处理亮度与光标。Q42 解释了 CSS 透视与原生可达控件的选择。 | E1 的文献标题为 DOM 文本，墨线为 SVG，聚焦时保持可选、可读。科学地景作为手稿插图；来源、日期、摘要与边依据都从各自文献数据单独排印。[Q42 工程说明](https://engineering.q42.nl/oculi-mundi/) · [Fabrique 的 Collection 设计说明](https://www.fabrique.com/cases/museums-and-heritage/oculi-mundi-the-eyes-of-the-world/) |

本次直接进入集合，页面包含 210 个藏品链接。启动过渡期间首次采样的相机 Z 为 −1560.68。等启动完成，按住背景拖动 (56, 24) 并释放，相机停在 (231.22, 83.95, −1300)。滚轮 −240 后相机到达 (316.18, 42.68, −614.74)。同一件《The World of Greyhawk》的投影宽度在后两次采样中为 430.68 和 482.91px。聚焦当前层的原生链接、按 Enter，地址进入该件的 `/collection/books/EC-RPG-1980-TSR-Greyhawk`。这次采样记录到 URL 切换时浏览器仍持有集合标题，详情加载完成后的画面见前次录像。源码位置与输出矩阵是不同的证据；公开资源不能证明原站私有工程的完整结构。[逐次运行数据](../../../../_qa/atlas-e1/reference/interaction.json) · [复测脚本](../../../../_qa/atlas-e1/reference/cluster-probe.cjs) · [前次详情截图](../../../../_qa/atlas-h1/reference/desktop-artifact-detail.png)

## 图谱、业务含义与许可

第四站保留可读的浅纵深。其实现先让 D3 确定平面锚点，再按焦距 780 和每份图版的 Z 值作透视投影。桌面采用四个深度 −92、−59、26、52，手机采用 −45、24；拖动镜头更新视点，各深度的位移不同。文字仍由 HTML 绘制。前景手记沿原节点的当前位置放大并回正，当前墨线跟随。这里复用的是 Gallery 使用的 Chronoscape 时间阻尼函数，并重新编排 D3 的二维拖动、缩放和固定关系；与原站 4000 间距的深层漫游相比，此设计为阅读保留了更大的可见字号。前述焦距、深度、输入倍率来自源码，屏幕实测另列在[独立桌面与手机审查](e1-review.md)。[图版投影](../../frontend/src/evidenceChamber/Space.tsx) · [共用阻尼与 MIT 署名](../../frontend/src/atlas/easing.ts) · [Chronoscape 许可全文](../../frontend/public/atlas/CHRONOSCAPE-LICENSE.txt)

Palladio 的双维图由来源维度与目标维度组成，可用筛选缩小范围，再查看连通项。E1 的两个维度是关键词和已发布文献；每条边都可查看编目依据。另一词只有在同一份已归档文献中也有依据时，才计作两词共现。力导向布局处理视觉碰撞与位姿，文献是否相关由数据决定。[Palladio 双维图教程与 MIT 声明](https://hdlab.stanford.edu/palladio/tutorials/graph/) · [E1 数据核验](e1-data.md)

| 来源 | 本轮采用范围 | 许可与分发 |
|---|---|---|
| D3，Mike Bostock 及贡献者 | 直接导入 `d3-force` 的位置力与碰撞力；停止内部计时器后有限次求解，交互结束后没有持续的求解循环。用 `d3-drag`、`d3-zoom` 和 `d3-selection` 绑定图版操作。 | 四个直接依赖均锁定 3.0.0、ISC。间接依赖中 `d3-ease` 为 BSD-3-Clause。发布目录含 11 个运行包和 6 个 TypeScript 声明包的实际版本、上游仓库、版权及许可全文。[d3-force 源码](https://github.com/d3/d3-force/tree/v3.0.0) · [D3 模拟接口](https://d3js.org/d3-force/simulation) · [随站声明](../../frontend/public/atlas/evidence-chamber/THIRD-PARTY-NOTICES.txt) |
| Stanford Humanities + Design / Palladio | 参考双维关联、筛选与拖动的查询方法。 | 官方标注其软件使用 MIT。产品代码取自上列 D3 软件包。[Stanford 教程](https://hdlab.stanford.edu/palladio/tutorials/graph/) |
| Observable / D3，Mike Bostock | 参考可变的图形位置与原始数据分开、销毁时停止模拟的组件边界。 | 页面与该示例的说明作阅读参考；没有复制 notebook 的函数、示例数据或视觉资产。[Force-directed graph component](https://observablehq.com/@d3/force-directed-graph-component) |
| Q42、Fabrique、The Sunderland Collection | 观察空间布局、镜头控制和近层导航。站点资源未提供给本项目直接分发的许可。 | 项目中保留观察和实现映射。原站图片、部署源码和浏览器截图均留在外部研究目录。[工程说明](https://engineering.q42.nl/oculi-mundi/) · [设计案例](https://www.fabrique.com/cases/museums-and-heritage/oculi-mundi-the-eyes-of-the-world/) |

## 科学手稿构图

Humboldt 的图版把地形剖面、旁侧尺度和各自对齐的注记合为一页。用户所附第三、四张图给出了两种密度：一张以远山、完整地平线和紧密侧栏统摄全幅，另一张把切开的淡色地形留给手稿注记。本站借用图版的组织方法，将视线留给中心研究词，在近旁标示有依据的文献，在按需打开的手记里查看原句。第一、二张图辅助观察不同距离物件的尺度和留白。地形插图不承担矿区定位、风险等级或文献间关系，纸面中不移植历史植物名称、海拔数据或参考图像。Moret 等人还说明原图包含跨区域的资料，个别测量和后版有显著出入。这个例子也解释了为何每条合规关联需要保留可回查的出处。[Moret 等，2019，PNAS](https://pmc.ncbi.nlm.nih.gov/articles/PMC6601271/)
