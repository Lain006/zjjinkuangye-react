# Expedition Atlas Shell

## 构图规格

收藏室持续占据整个视口。桌面以留白墙面承载空间题名，柜体、测绘台与全局索引按空间深度分布。底端是一条可操作的分册刻度与工具栏。移动端以纵向布展，中央完整柜体，上方为地点标记，底端为单独的触屏工具与横向分册带。高效研究以同一色系的地质编目簿为主，强调关键词、结果与证据。

阅读时，Three.js 投影实体右页的内侧四角，DOM 目录、文献和操作移入该页。小屏幕改为靠近实体书下沿的可滚动纸页。靛蓝矿墨、铜绿、测绘纸与暖橙矿光形成同一艺术体系。西文使用 Newsreader，中文标题使用本项目宋体字库，正文优先系统易读字体。

## 参考与验证

- [Oculi Mundi 工程团队](https://engineering.q42.nl/oculi-mundi/) 说明两种模式共享馆藏、URL 可恢复，以及全局浮动控件与模态焦点的衔接。REA 入口观测 `ev_6d005fb73252b9f2c692744a3ecc2347ff9f579ada506f6e2c95c28c2f2f59c1` 与上一轮移动、网格、详情实操共同作为导航依据。本轮收藏入口的控件观测 `ev_24deb156bb7ef0602e826d65cba10bc0c2598501181ca0bece980a727f2f2573` 列出了同组的 Collections、Filter 和缩放控件，动作因定位匹配多个控件而结束。
- [Chartogne-Taillet](https://chartogne-taillet.com/en) 的地图索引、刻线与浮动工具参考上一轮实际地图切换、浮动索引及地块悬停记录。本轮 REA 到达提供方时限，观察没有完成。本项目独立编码刻线、排版与可操作索引。
- [Chronoscape 固定 MIT 源码](https://github.com/Thre4dripper/Chronoscape-ThreeJs/tree/488c861f9720a22b54f07192f7d936ce3759316b) 的 MapRoom / CameraRig 负责实体与视觉留白，AtlasCard 负责内容、焦点与纸页交接。原版的本机入口 REA 观测为 `ev_5d6ada98dc5ff0a5172758923e854b970aa6b3f64fdaba65858486f113864851`。本机原版 REA 实测从分册条进入具有独立 URL 的图鉴并等到 AtlasCard 显示，证据 `ev_f4cd1c7d7dffc1051e241a973b6935ab6dcc578216f609dd8cdc7d0484f93de6`。沿用既有 MIT 位姿算法的许可登记，并扩展页面投影用于真实目录。

## 交付和验证

- [本机收藏室](http://127.0.0.1:4681/documents) 与 [高效研究模式](http://127.0.0.1:4681/documents?mode=research) 继续使用隔离 PostgreSQL 预览库内 31 条公开文献。
- 入口通过 ExpeditionShell 的 `surface / position / modes / tools` 组合场景和 UI。打开总索引从工作区离开时走同一套退出动画与路由跳转，暂停和减少动态时直接跳转。成熟 React 的回跳证据线在路由切换时仍可从分析落点接入目录。
- 桌面册页将真实目录、出处与正文置入同一个受 Three.js 书页投影驱动的 DOM 位置。移动端维持单手易达的底部索引和操作区，阅读使用与实体册相接的可滚动纸页。地图折页、灯开关和原有 URL 参数维持在原业务入口。
- [桌面新旧全屏对照](../../../../_qa/zijin-expedition-shell-20261202/comparison-desktop.png) 与 [移动新旧全屏对照](../../../../_qa/zijin-expedition-shell-20261202/comparison-mobile.png) 左为 `6306b5c`，右为 Atlas Shell。本轮使用相同 CSS 视口和本地真实数据。新版原始截图在 [验收目录](../../../../_qa/zijin-expedition-shell-20261202/)。
- [完整交互录像](../../../../_qa/zijin-expedition-shell-20261202/interaction.mp4) 包含在柜前悬停、实际取册、目录进入证据、展开地图、合书归架和模式切换。
- [浏览器与无障碍检查](../../../../_qa/zijin-expedition-shell-20261202/browser-check.json)、[Playwright](../../../../_qa/zijin-expedition-shell-20261202/Playwright.txt) 和 [PostgreSQL](../../../../_qa/zijin-expedition-shell-20261202/PostgreSQL.txt) 为自动化复验证据。实际手机、低端设备和最终艺术验收仍需人工完成。

复验结果为 Playwright 29/29、PostgreSQL 4/4、构建及 ESLint 通过。Impeccable 源码检查无命中。桌面与模拟移动端各扫描收藏室、书页、研究台、总索引和筛选窗口，10 个 axe A/AA 扫描均为 0 条违规。录像为 1440 × 960，时长 21.24 秒。画布在 DPR 2 下保持 2880 × 1920 和 780 × 1688，两个记录视口无横向溢出。

Newsreader 自托管字库按 SIL OFL 1.1 分发。完整声明位于 `frontend/public/atlas/NEWSREADER-OFL.txt`。
