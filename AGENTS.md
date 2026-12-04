# 紫金矿业跨境合规证据工作台 · 项目总纲（AGENTS.md）

> 本文件是**唯一可信的项目工程状态载体**。任何 Agent 接手时只读本文件即可恢复上下文；`MEMORY.md`、`HANDOFF.md`、`PRODUCT.md`、`docs/*.md` 是补充材料，冲突时以本文件为准。
> 阅读顺序：先读「P0 全站强制艺术约束」「1 Identity」「5 Hard Constraints」「6 Protected Assets」，再读「9 Current Progress」与「10 Next Action」。
> **长期规则**（1–8、12）稳定，改动需用户明确同意；**动态进度**（9–11）每个实质阶段结束后增量更新。

---

## P0 全站强制艺术约束

- 首页的强制艺术表达是 **Geological Expedition Atlas × Explorer’s Journal**。同一部十九世纪航海勘探日志贯穿序章、空间、展品、图题、聚焦和手机构图。以暖色纤维纸、实物折页、历史海岸测绘版画、有出处的矿物设色与真实矿区坐标组织版面。方位线及测绘引线标示读图关系，实际运输航线须有证据。
- 首页沿校准过的父子反旋轨道巡览。纸张展开、刻线生成、地形显色和展品内部动作随镜头连续变化。默认自动播放，提供暂停、跳过、接管与减少动态。清晰度在拖动和近看时须保留。深灰绿底、普通渐变、通用等高线和静态透明物件轮播不符合首页规范。

**Geological Expedition Atlas（地质勘探图鉴）是唯一正式确认的全站艺术方向。** 核心是一部数字化的十九世纪地质勘探手稿，融合古典科学图鉴、博物馆展陈、动态测绘和空间探索。变更本条须经抚阳明确授权。

- 信息密度与视觉观感同等重要。优先展示有独立业务价值的交互艺术，同一查证任务集中在最适合的模块，避免重复功能、图表和展示模式。
- 业务能力的完整性以用户能否完成任务、旧链接能否找到原条件为准。已有更合适的承载模块时，原模块可以退出正式导航；保留历史资产与向公众展示是两项独立决定。
- 动画和新功能须服务实际业务。不得仅为展示技术增加动效、工具或页面。
- 直接业务查询（主题、日期、地区、搜索及跨模块下钻）进入可操作目录。目录首屏不依赖三维资源、取书或动画完成回调。主动点击实体展品才进入沉浸式取阅，场景失败时交给纸页目录。跨模块来源与筛选用可刷新、限站内路由的返回地址恢复。

- 规则适用于全部现有及未来页面和状态，包括首页、文献图鉴收藏室、文献详情、搜索、风险地图、知识图谱、数据分析、采集管理、后台管理、报告中心、弹窗、移动端、加载、空结果、错误、焦点和悬停。不同模块可调整密度、空间结构与沉浸程度，必须共享材质、字体、图鉴排版、装饰及运动语言。功能性与开发效率均不能成为退回通用 Dashboard、企业模板或旧版手剪纸的理由。
- [Atlas Design Tokens](frontend/src/atlas/tokens.css) 是界面配色、字体、字号、刻线、间距、控件、弹窗与交互反馈的唯一共享入口。新增页面、组件、弹窗、移动布局和业务工具应在 `data-design="atlas"` 范围内优先复用共享组件。不同的阅读密度与沉浸程度仍共用 Atlas 视觉身份。
- 已迁移页面禁止引入旧手剪纸、普通 Dashboard、深绿色通用 UI 或未经抚阳确认的设计语言。界面以羊皮纸、古图鉴纸、胡桃木和深褐古墨为基础，朱砂、氧化铜与黄铜用于操作反馈。自然地貌、矿物、书籍装帧、图表和科学图版保留具有真实语义的绿色。
- 固定参考体系为 Chartogne-Taillet 的古典测绘、地形与水彩，Chronoscape 的空间陈列、实体图鉴与交互工程，以及 Oculi Mundi 的博物馆信息组织、展陈和高效研究。
- 每个模块开始设计前必须查阅[参考实现映射](docs/geological-expedition-atlas/reference-implementation-map.md)，按对应场景、正式数据与逐项验收标准实施。P0 对后续所有批次持续生效。
- Terrain Engine 首先服务正式风险地图 `/map` 的真实地景与踏勘。独立采矿展厅及其教学地貌归档。地表设色、地理与风险评估各自标明来源和含义。
- 地图与文献库必须用同一发布口径。全球、跨区域及未定位标签保留独立索引。历史课程风险、正式评级、跨境业务关系和实际运输分别保留依据与显示语义，缺数据保留未评估或未核验状态。
- 已确认优秀且具备合法复用条件的机制优先从固定源码完整移植，覆盖几何、状态机、时序、相机及渲染。逐项核对代码、Blender 脚本、生成模型、地图、图像和第三方资源许可，随交付保留声明。无法直接移植时登记具体原因及对应实现。
- 保护真实业务、数据、路由、可访问性与成熟 React V1 动效机制。NASA 浮雕地球仪、年代测量仪的机制与资产继续保存。首页全球勘探展品和收藏室装饰地球仪各自维护。
- 每批新增或修改页面提交前，在实际浏览器逐项检查桌面、移动和主要交互状态，包括悬停、焦点、按下、选中、加载、错误、空结果和禁用；完成检查后方可提交人工验收。涉及移植时使用相同浏览器、视口和相似操作与原版对照。一致性或质量下限未通过时不得宣布完成，构建、功能与性能通过也不构成艺术验收。每批交付后等抚阳人工验收，再按明确授权展开下一批。

## 1. Project Identity

- 正式仓库的本机主工作树为 `D:\benkeshengxiangmu\zjjinkuangye-react`。第三方参考源码、预览运行文件和交互录屏位于独立目录 `D:\benkeshengxiangmu\_references\geological-expedition-atlas`。
- Git 远端：`https://github.com/Lain006/zjjinkuangye-react.git`（唯一）
- 独立预发布分支为 `release/atlas-v2-rc`，工作树 `D:/benkeshengxiangmu/_worktrees/zjjinkuangye-atlas-r3`。Render 独立预发布采用 `6150f1a`，P1-C 云端验收基线为 `9aaa12b`。早期图鉴与实验工作树仅供历史对照。
- 正式 V2 从 GitHub `main` 发布，应用版本为 `v2.0.0@afe6cb8`。生产使用独立的 Neon `atlas-v2-production/zj_course/public`。原 `main` 数据库仅供 V1 历史与回退。
- 技术栈（不可替换）：React 19.2 + TypeScript 5.9 + Vite 7 + React Router 7 + Motion 12 + Radix Dialog + TanStack Table / Express 5 + pg + Zod / Node.js 24（`>=24 <25`）+ npm workspaces / PostgreSQL 17（Neon，新加坡）
- 生产：前端与 API 同域 `https://zjjinkuangye-react.onrender.com/`（Render Free 新加坡）；公开只读接口 `/api/v1/documents`、`/api/v1/analytics`
- 目录：`frontend/` 前端；`backend/` Express、迁移、课程数据集；`tests/` Playwright；`docs/` 交付与验证文档
- 身份核验（禁止用修改时间/提交时间/`DESIGN.md` 是否存在来推断目标）：
  `git remote -v`、`git rev-parse --show-toplevel`、`frontend/package.json`

## 2. Project Background

- **V0 上学期 Vue 项目**：`Lain006/zjjinkuangye@06e241c` 的本机准确副本在 `D:\benkeshengxiangmu\zjjinkuangye-github`，用于核对历史业务与数据。 `D:\benkeshengxiangmu\zjjinkuangye` 是保留 STRATA 实验的本地副本。两个目录都只读。
- **V1 本学期 React**：已上线的手工纸艺工作台（地质纸偶剧场 + 单主展品分析页 + NASA Blue Marble 浮雕地球仪）。业务闭环、API、数据库、部署均已验收。
- **上一轮 DSH 的教训**：STRATA 重构做在了 V0 Vue 仓库上，项目身份错误；文档产出多、React 代码产出少。V2 必须纠正身份、直接产出代码。
- **继承原则**：按 V0 核对全部业务板块，按成熟 V1 和既有 Render 公网版本验收业务、创意交互、可访问性、清晰度和性能。呈现方式采用第 8 节确认的地质勘探图鉴。

## 3. Final Goal

把 React V1 重构为 **React V2**：保留真实业务与浮雕地球仪，重建一套具有独立艺术身份、原创主题交互与精细悬停体系的视觉系统，并满足期末考核的全部硬性要求（React 前端、Node 后端、真实数据库、真实前后端通信、公网前端与 API、DBeaver 可展示、项目文档与个人材料）。

## 4. User Preferences（抚阳）

- 审美：要国际矿业集团的宏大感 + 地质科学的空间/材质 + 跨境投资的专业感 + 合规证据的严谨；拒绝通用后台 Dashboard 感。
- 明确淘汰：可爱纸偶、手工纸张剧场、便利贴/手账/涂鸦、童趣剪纸、夸张弹跳摇摆。
- 明确避免：黑金科技风、蓝紫霓虹 HUD、廉价玻璃拟态、Bento Grid、同款圆角卡片堆叠、无意义粒子、机械式构图、无信息价值的英文编号、只靠黑底金边装高级。
- 不要求全站暗色，不要求全部直角；任何视觉元素必须能回答「主题/构图/业务依据是什么」。
- 交互：悬停必须有语义差异与原创性，不能只靠 translateY/scale/opacity/阴影/变色；至少一套有显著主题辨识度的标志性交互；动效必须服务真实信息。
- 清晰度：动画过程中地图、图形、文字**不得主动降清晰度**；性能不足时删装饰，不降核心图形质量。
- 工程：接受全面重构布局/组件树/样式/资产，但技术栈、API 契约、数据真实性、权限边界、可访问路由不可回退。
- 沟通：中文；结论先行；不要反复解释准备做什么，以真实文件变更、浏览器效果和测试结果作为进度依据；不要虚构评分或审查结果。

## 5. Hard Constraints

1. **技术栈**：React 前端 + Node.js 后端 + 真实 PostgreSQL；不得退化为纯前端/假数据项目。
2. **真实数据**：不得用 Mock 取代后端；不得伪造记录、出处、统计或交互结果。
3. **生产边界**：未经用户明确授权，不得修改 Neon 生产库、不得推送 `main`、不得触发 Render 部署；本地开发与自动化回归使用隔离本机 PostgreSQL。P1 允许按清单只读核对生产，并在独立 Neon `atlas-v2-staging` 执行验收。
4. **Vue 只读**：`D:\benkeshengxiangmu\zjjinkuangye-github` 与 `D:\benkeshengxiangmu\zjjinkuangye` 均为只读参考，禁止写入、提交、reset、clean。
5. **Git 安全**：禁止 `reset --hard`、`clean -fd`、force push；工作区若有无关改动必须保留。
6. **业务不可回退**：检索（关键词/地区/主题/来源类型/日期/分页）、深链接与 URL 参数、详情出处与证据定位、分析下钻、管理端登录、采集、批量导入、草稿、发布、归档、审计、会话鉴权都必须保留。
7. **路由保留**：`/`、`/documents`、`/documents/:id`、`/analytics`、`/map`、`/admin` 及既有查询参数语义（`q/region/topic/category/sourceType/dateFrom/dateTo/page/view`）。
8. **可访问性**：键盘可达、可见焦点、`prefers-reduced-motion` 降级、正文对比度达标、触控目标 ≥44px、无横向溢出（320–1440px）。
9. **渲染清晰度**：Canvas 按 DPR 设置 backing store；关键图形/文字不得为动画降采样；矢量优先。
10. **表达**：与旧版行为差异、公开 provenance 用简体中文说明；API 契约与代码标识符用英文。

## 6. Protected Assets（不得删除或降级，只允许升级）

本节约束资产保存和复用质量。正式导航遵循第 8 节的五空间架构。年代测量仪、独立 NASA 浮雕球和采矿展厅保留源码、素材及历史成果，可从各自基线复原。

- **浮雕地球仪**：`frontend/src/RegionGlobe.tsx`、`globeDrawing.ts`、`globeRelief.ts`、`globeLand.json`、`assets/earth-relief.webp`。必须保留：NASA Blue Marble 地形/海底浮雕材质、固定斜射光、球体阴影、拖动惯性、键盘方向键、真实地区计数与下钻、Natural Earth 点阵回退。允许提升内部分辨率、增加真实 bump 光影、增加测绘式标尺/图钉引线，但**禁止**替换为普通 Three.js 球体、蓝色发光地球、点阵科技球或平面地图。
- **全站动效控制**：`stageMotion.ts` 的暂停/继续、会话内记忆、`prefers-reduced-motion` 降级，以及各展品的可暂停行为。
- **真实业务闭环**：公开检索与详情、管理端采集/导入/草稿/发布/归档/审计、Cookie 会话与同源写保护、来源去重。
- **公开 provenance**：来源机构、来源链接、发布/采集日期、正文摘录与出处位置。
- **数据口径**：公开统计必须来自 `/api/v1/analytics` 与 `/api/v1/documents`，与列表下钻数量一致。
- **成熟 React V1 与 Render 质量下限**：冻结工作树 `baseline/react-v1-paper@c45f338` 的应用代码与部署记录中的 `a1b716e` 对应。按成熟版的首页矿纹剖面、专题轮播、跨页连续性、主题矿脉、地层年轮、证据读数、触控与键盘操作逐项回归。独立《地表之下》采矿展品的自动播放、手动接管、工序和画质也在保护范围内。

## 7. Skill Routing

| Skill | 角色 | 调用阶段 | 产出约束 |
|---|---|---|---|
| `awwwards` | 首席艺术总监 | 方向确定、页面构图、标志性交互构思 | 艺术冲突以 P0 与抚阳确认的要求为准 |
| `design-taste-frontend` | 高级视觉设计师 | 字体、色彩、材质、层级、去 AI 痕 | 不得强加其固定审美偏好 |
| `frontend-atlas` / GOATED UI | 创意技术总监 | 地球仪升级、滚动叙事、SVG/Canvas/WebGL 选型、空间交接、性能 | 依 P0 优先完整移植合法源码与成熟机制并随附声明。接入本项目业务，逐项核实或替换内容资产 |
| `emil-design-eng` | 高级微交互工程师 | 悬停、按压、导航、展开、筛选、缓动与打断恢复、触屏替代 | 本轮最高优先级之一 |
| `impeccable` | 独立质量审查 | Phase 9 审查、修复、复验 | 不作为前置流程阻塞开发；CLI 不完整时用其文档支持的替代方式并如实记录 |
| `frontend-design`（Anthropic） | 贯穿全程的原创原则参考 | 全程 | 不模仿其常见字体/配色 |
| MengTo Skills | 按需创意技术储备 | 仅在具体设计确需时 | 不为凑数引入依赖 |
| `web-design-guidelines` | 可访问性/界面规范复核 | Phase 8–9 | 只取可执行条目 |
| `playwright-best-practices` | 浏览器验证方法 | Phase 8–9 | 真实浏览器证据，不虚构 |

## 8. Design Direction（抚阳确认，2026-12-02）

**Geological Expedition Atlas（地质勘探图鉴）** 的全站硬性规则见 P0。古图鉴、科学版画、实地测绘与矿物色是视觉依据。地图条目和物件首先承担证据导航、尺度、分类与读数任务。沉浸勘探和高效研究两种模式共享真实 React、Node.js、PostgreSQL 的文献、筛选、来源与业务链路。

| 参考 | 已确认的职责 |
| --- | --- |
| [Chartogne-Taillet](https://chartogne-taillet.com/en) | 主导艺术表现。研究手绘舆图、铜版蚀刻、水彩着色、地形建模、区域显色和动态测绘。 |
| [Chronoscape](https://chronoscape.ijlalahmad.dev/) | 主导交互工程与空间转换。研究图鉴书架、取书、翻盖、折页、仪器和相机。MIT 代码复用须保留许可声明，内容及第三方素材按各自许可处理。 |
| [Oculi Mundi](https://oculi-mundi.com/) | 主导信息组织。研究空间陈列、文献发现和探索与研究模式；本项目沿用原有可访问的读写入口和数据语义。 |

- 羊皮卷手记依次导览 I 图鉴收藏室、II 全球勘探图、III 证据矿脉图、IV 证据研究室、V 档案编目室。证据矿脉剖面承担主题分析，收藏室年代轴与检索承载日期查询，正式风险地图承载地区查询与八处实地踏勘。项目介绍保留序章或图鉴序言的后续位置。见[课程业务映射](docs/geological-expedition-atlas/library-and-business.md)。
- A/B 样板保存在 `experiment/react-art-directions@e70c02a`，THE LIVING EARTH 保存在 `experiment/living-earth@dcd8890`，《蚀脉》《错层》《晶界》保存在 `experiment/geological-genesis@8240105`。这些存档及下列 ASSAY ATLAS 实验均供回看，现行全站基线为地质勘探图鉴。
- 第一站文献收藏室和高效研究冻结于 `c2ec2e4`。Room Engine 继续从该实现继承。其他共享能力与实测入口见 [参考实现映射](docs/geological-expedition-atlas/reference-implementation-map.md) 和 [参考作品技术拆解](docs/geological-expedition-atlas/README.md)。

### 历史实验记录｜ASSAY ATLAS（2026-12-01，已归档）

**ASSAY ATLAS · 矿测图谱**：以斑岩铜矿的矿物色谱 + 地质测绘图纸 + 化验证书为语汇的全球矿测与证据档案系统。

- **双层材质逻辑**：深沉玄武岩场（全球/空间/仪器）中嵌入**浅色化验纸面**（文档/证据/阅读）。暗区承担空间与氛围，亮纸承担证据与可读性——不是全站暗色，也不是纸艺剪贴。
- **矿物色谱**（该实验取自紫金山斑岩-浅成低温矿床）：孔雀石绿 `#2F7D63`、斑铜矿紫 `#6F5C8C`、黄铜矿 `#C09A4E`（仅用于「读数/价值」，不做装饰金边）、赤铁锈 `#A2553B`、石英白 `#EFE9DC`、玄武岩墨 `#0B1112 / #131B1C / #1D2728`。
- **字体**：拉丁显示 Archivo（自托管子集，工业 Grotesque）+ 中文标题系统衬线（Noto Serif SC / 思源宋体 / Songti SC / SimSun）；正文 system UI 无衬线（Noto Sans SC / Microsoft YaHei UI / PingFang SC）；数据与坐标 JetBrains Mono（自托管子集，tabular-nums）。该实验退役了字符覆盖不完整的 `archive-song.woff` 标题方案。
- **图形语汇**：测绘图纸细线、注册角标、钻孔岩芯柱、地层剖面、化验格值表、样品券切角（45° 单角切，代替圆角卡片）。禁止发光、玻璃拟态、无意义粒子。
- **动效性格**：仪器级的精确与克制——快进慢收，除地球仪物理惯性外不使用弹跳；关键读数用 tabular 数字滚动而非闪光。
- **标志性交互**：①**取芯（Core Extraction）**：首页以可拖动钻头沿岩芯柱推进，深度读数与七专题真实计数联动，松手吸附地层，点击/键盘下钻文献库；②**岩芯切开（Core Cut）**：文献悬停时沿水平层理切开，露出内部 provenance 薄层；③**测绘规（Survey Reticle）**：地球仪外置方位环与图钉引线，悬停图钉拉起坐标读数；④**岩芯断裂（Core Break）**：路由转场沿一条断裂线分断面进入。
- **悬停语义表**（详见 `DESIGN.md`）：文献=切开露层；导航=地层沉积定位；地球图钉=垂线落点+读数；图表=扫描游标+格值；按钮=压印/推进；标签=吸附对齐。

## 9. Current Progress（动态，只写已发生且有证据的事）

- 2026-12-04 P3-B 已在原正式域名切换 V2。冻结旧写入后完成对账、双加密备份及恢复，生产迁移重跑一致。正式上线时 31 篇正式、5 篇真实草稿及 64 条历史审计。临时连通性验收件已撤权、撤回并归档，正式馆藏口径保持。DBeaver 三套只读连接实连、正式 ER 图和归档回读通过，独立 Render 预发布服务暂停。[正式发布与数据库交付](docs/geological-expedition-atlas/p3b-production-delivery.md)
- 2026-12-04 P3-A 取消 Neon staging 自动删除。使用获批的七日最小权限角色直接读取原生产，35 篇文献及 62 条审计与 P1-C 分叉快照一致。生产快照及隔离迁移后快照分别加密、恢复并比对；同一入口通过 V1 至 V2 再回滚演练。[P3-A 放行报告](docs/geological-expedition-atlas/p3a-production-release.md)
- 2026-12-04 P2 独立 Render 预发布上线于 `6150f1a`，域名 `zijin-atlas-v2-rc.onrender.com`。保留五空间、八处矿区与既有界面。Staging 延至 2026-12-12 14:02:23（UTC+7），迁移后加密备份恢复验证完成。政策关系回答使用逐文原段并标明缺证，预发布外发需要独立管理员会话。[P2 公网验收](docs/geological-expedition-atlas/p2-render-preview.md)

- 2026-12-04 P1-C 在真实 Neon Free 分支完成 004–008、原资料对账和独立业务闭环。以 `1b4028b` 为基线，保留五空间、八处矿区及证据透镜。旧主题回退的等价记录保留原字段，生产 Render 与数据库未写入。云端验收入口和备份、迁移、模型、限额证据见 [P1-C 验收](docs/geological-expedition-atlas/p1c-neon-acceptance.md)。

- 2026-12-04 抚阳阶段性通过 `cbd9751`，冻结五个研究空间、八处矿区、证据透镜和已验收交互。P1 独立分支只做数据库统一、生产准备和真实业务验收。正式应用从仓库根目录 `npm start` 运行，编译产物同域提供页面与 API，数据库迁移、资料整合及 SQLite 账本导入各有显式入口。见 [P1 验收清单](docs/geological-expedition-atlas/p1-neon-readiness.md)。
- 本机以现网只读发布快照演练升级，31 篇发布与 1 篇待核草稿通过对账，重跑 32 项一致。Neon 私有结构、备份与 staging 真实验收仍等隔离访问。正式外发仅允许本版登记授权，不沿用 27 篇课程范围授权。

- 2026-12-04 R6 沿 `checkpoint/atlas-r5-lens-scope@ca1c00a` 修复镜口完整半径限位与纸页重排。证据透镜接受口语检索和文献上下文，矿区档案共用已核地图资料并独立于正式馆藏。模型只读取当前版本已授权原段，有证据先答、缺项单独提示。见 [R6 实测与复现](docs/geological-expedition-atlas/r6-lens-reliability.md)。
- 2026-12-04 R5 沿 `checkpoint/atlas-r4-lens@dfff62d` 收敛证据透镜。入口直接提问，先给有引用的研究结论，点引文才打开黄铜透镜。追问按 published 文献、段号和版次校验，模型不可用时返回真实相关馆藏。全球总图去掉两处叠加大标题，保留八处矿区与已验收研究空间。见 [R5 验收](docs/geological-expedition-atlas/r5-lens-scope.md)。
- 2026-12-04 抚阳阶段性通过 R3 整合版 `445572e`。原分支 `feat/atlas-r3-integrated` 和标签 `checkpoint/atlas-map-r3` 均保留。R4 在 `feat/atlas-r4-lens-focus` 精简证据透镜。件目默认收起，引据随原段展开，校读、对读和问答共用既有馆藏与授权。见 [R4 验收记录](docs/geological-expedition-atlas/r4-lens.md)。

- 2026-12-04 抚阳通过 R1 的 `f8cbf7b` 并冻结其余模块。[R2 证据研究室知识图鉴](docs/geological-expedition-atlas/research-r2.md) 从该检查点独立交付于 `feat/atlas-research-r2`，预览为 [本机 5338](http://127.0.0.1:5338/research)。同一图版承载七主题、词聚焦、同篇共现、依据和文献／透镜回程。只读 PostgreSQL 核对 128 词、145 条文献标引及 285 组共现。原研究室及坐标书签保留，人工验收等待抚阳。

- 2026-12-04 第二站地景终修将近中景贴片替换为有树干、分枝和分层冠叶的三维植被。每处沿用原地形、覆盖和镜头，树形按区域作图鉴化表达。[三版对照、旋转录屏与帧时间](docs/geological-expedition-atlas/field-watercolor.md)

- 2026-12-04 第二站的五处地景踏勘采用四类地域生态，塞尔维亚两处独立构图。五处共用原 DEM、覆盖栅格和相机，区域测绘沿用原制版。修复坡面仅作艺术示意。[前后图版与验收](docs/geological-expedition-atlas/field-ecology.md)

- 2026-12-03 [全站精修 R1](docs/geological-expedition-atlas/refinement-r1.md) 在 `86f26fd` 的五空间收尾工作树实施收藏室减法及 `/map` 文献地理关系。目录直入使用纸面，实体取阅沿用原书柜。地区和一级主题关系以已发布馆藏为依据，地图本地化显示「中国台湾」。五处实地踏勘供继续探索。

- 全站收尾以抚阳已阶段性验收的 `d7c42bf` 为基线，交付工作树为 `_worktrees/zjjinkuangye-evidence-lens`。正式导航只保留 I 图鉴收藏室、II 全球勘探图、III 证据矿脉图、IV 证据研究室（含透镜）和 V 档案编目室。管理入口为 `/registry`，`/admin` 带原查询进入同一卷宗。当前功能边界、旧入口归属和 QA 证据以[全站收尾](docs/geological-expedition-atlas/final-closeout.md)为准。

- [E2-R 证据透镜](docs/geological-expedition-atlas/e2r.md) 从冻结的 `b8b7c0e` 分出。矿地考证台已被人工否决。新实验让研究者直接校读真实引文、配准不同文献并形成带出处的对读稿。
- 2026-12-03 抚阳阶段性验收 `f3c316c` 的证据手稿艺术。[E1-R](docs/geological-expedition-atlas/e1-r.md) 将研究词按七个馆藏主题组织，可按来源核对别名和共同文献，保留原图版及阅读回程。
- 2026-12-03 抚阳验收跨模块直接查询 `4734a45`。第四站 [E1 证据研究室](docs/geological-expedition-atlas/e1.md) 已接入原五空间和图鉴总索引，正式入口 `/research`，旧 `/keywords`、`/graph` 同址兼容。
- 第四站的二部图从隔离馆藏发布视图取数。精确研究词 `keyword` 与全文查询 `q` 各自保留语义，目录与正文通过限本站的 `researchReturn` 恢复研究现场。[数据核验](docs/geological-expedition-atlas/e1-data.md)
- 2026-12-03 抚阳阶段性验收手记、收藏室、风险地图与全局一致性，冻结 `59cc70f`。标准构建 `/` 已直接运行同一个 Explorer’s Journal，与 5233 保留同一展开、轨道与背景。
- 抚阳基本通过 `5247f0f` 的 [D0–D1](docs/geological-expedition-atlas/survey-observatory.md)。随后完成[五空间收敛](docs/geological-expedition-atlas/five-spaces.md)。正式分析页只展出矿脉剖面，原时间与地区入口各转至对应查询工具。D2、D3 与独立采矿展厅集成已取消。

- 全局艺术一致性清理完成本地浏览器核查。共享 Tokens 接入手记、收藏室、文献详情和风险地图。全馆 31 条，五处地景可进入并切换水彩。旧模块范围和证据见 [一致性验收](docs/geological-expedition-atlas/style-consistency.md)。

- 2026-12-03 首页完成主题精修。5233 接入《紫金勘探手记》，同源 Vite 经 Express 3051 接通 55461 的 `atlas_shared`。31 条正式馆藏与 PostgreSQL 逐条核对，14 个发布年份为 1989 至 2026 年。
- 收藏室移除研究模式入口与底部主题按钮，保留旧研究链接参数并继续用实体书架分册。发布跨度由 API 汇总，Chronoscape 年代轴可联动取册。无 WebGL、减动效和窄屏共用图鉴目录与正文。

- 2026-12-03 [Explorer’s Journal 实验样板](docs/geological-expedition-atlas/journal.md)已接入 R1 同一轨道。1845 年海图折页、海岸起线、1859 年矿物设色、五个矿印与六空间联动已实测；六件空间展品均为临时美术校样。桌面／模拟手机录屏、全幅图版与原站对照供抚阳验收。

- `ad1e61f` 的 H1 空间与真实业务联动保留为检查点。抚阳未通过美术验收，原因涉及展品精度、运动手感、切换、背景与艺术氛围。已用公开构建、CDP 断点与同输入录像校准独立 [H1-R1 四件轨道](docs/geological-expedition-atlas/h1-r1.md)。

- 抚阳阶段性人工验收正式地图 `62be44f`。第三站 H1 完成 [Oculi Mundi 实测](docs/h1-oculi-research.md)和[首页独立样板](docs/geological-expedition-atlas/home-h1.md)，可从双半球序章进入六空间，或从物件打开实际收藏室、风险地图、分析、编目和采矿展厅。

- 2026-12-02 抚阳阶段性人工艺术验收 `882e41d` 的五处实地地景，冻结本批所用资产、艺术设色和镜头配置。3Q、Manono 东北部、Lakkor Tso 留待主要业务模块推进后再核。
- 正式 `/map` 接入 React Router 懒加载、Expedition Atlas Shell 与图鉴总索引，支持馆藏双向下钻和浏览器历史。保留独立预览。真实业务、浏览器录屏及回归见[正式地图验收](docs/geological-expedition-atlas/mining-map-route.md)。


- 2026-12-02 抚阳阶段性人工验收 `8ff8de3`，本轮地景批次可连续执行。新增 Čukaru Peki、Buriticá、Kamoa–Kakula，与紫金山、Veliki Krivelj 一起形成 5 处实地踏勘。独立入口完成国别目录、场景深链、按需加载和失败回退。覆盖率、许可证、高清截图和录屏见[本轮验收](docs/geological-expedition-atlas/mining-atlas-expansion.md)。
- 核得既有 20 个去重坐标对，其中 2 处可踏勘、13 个代表位置和 5 个未核历史矿区点。新增 3 处依据登记在[地理清册](docs/geological-expedition-atlas/geographic-object-register.md)。对 `atlas_shared` 执行只读核对，31 条公开文献与 Render 相等，28 组筛选及 31 条详情核对通过，27 条课程标签、4 条未评估。


- 2026-12-02 抚阳暂时通过第一站人工验收，冻结 `c2ec2e4`，保留 Chronoscape 移植成果。
- 第二站前置 Chartogne-Taillet 已完成定向 REA、原站实录、三张独立机制样板和同视口对照，入口及证据见 [Chartogne-Taillet 批次](docs/geological-expedition-atlas/station-02-chartogne.md)。
- 抚阳初步通过 Terrain Engine 第一版 `4037332` 的技术验收。Chartogne 第二阶段落到 `/map`，在独立入口完成紫金山真实地表、三尺度探索、色彩设色与证据索引。数据与验收见 [全球矿业合规勘探图](docs/geological-expedition-atlas/global-mining-atlas.md)。
- 抚阳阶段性验收 `e1d1857` 的紫金山。业务专项统一 31 条馆藏及 7 个目录地区，增加 27 条历史课程标签和经核验的中国—塞尔维亚投资关系，复用引擎接入 Veliki Krivelj。对照入口、清册及正式路由方案见[业务完整性验收](docs/geological-expedition-atlas/mining-atlas-coverage.md)。

- 2026-12-02 第一站终修将固定版 Chronoscape 的藏书柜、桌案、仪器、抽屉、地球仪及悬挂装裱接入 Atlas Shell。图鉴支持先浮出、再解封、双页取阅、折页与归架。高效研究使用分册索引、编目正文及来源核对。
- 本地 Node 24 生产构建、类型检查与 ESLint 通过。Playwright 30/30、隔离 PostgreSQL 4/4。对照、录屏、许可和待人工确认事项见 [第一站终修](docs/geological-expedition-atlas/station-01-final.md)。

- 2026-12-02 第一站精修保持 `58cbfd6` 的空间壳和文献链路。收藏室用羊皮纸、浅砂岩、胡桃木、黄铜和自然日光，矿物绿作为局部点缀。题名缩为馆藏铭牌。收藏柜采用拱格、雕花和铭牌，七册正面陈列并使用不同的矿物图版、装帧与蜡印。
- 已接通实体双面曲纸翻页、左页核查手记、纸包锚点折页、真实发布年份筛选、墙图放大、实体台灯与桌面地球仪交互。Chronoscape MIT 适配、三版同视口证据和验收记录见 [收藏室精修](docs/geological-expedition-atlas/room-refinement.md)。
- 精修复验：Playwright 30/30、PostgreSQL 4/4、类型检查与构建通过，8 个浏览器 axe A/AA 扫描为 0 条违规。

- 2026-12-02 抚阳阶段确认 `6306b5c` 的三维书架、取书、开书、折页与真实文献联动，要求收藏室脱离旧模板。修订版已独立搭建 Expedition Atlas Shell，采用全视口场景、浮动图鉴总索引、研究工具和实体书页接管目录。详见 [新壳与本轮对照](docs/geological-expedition-atlas/scene-shell.md)。
- 新壳验收记录：Playwright 29/29，PostgreSQL 4/4，桌面和模拟移动端共 10 个 axe A/AA 扫描为 0 条违规。

- 2026-12-02 从冻结的 `baseline/react-v1-paper@c45f338` 建立 `feat/geological-expedition-atlas` 独立工作树，同步本总纲与三份研究文档。第 1 节的 `feat/react-v2-art-direction` 标记上一阶段工作区。
- 第一站已实现实体三维收藏室、七册真实主题、取书开合、证据阅读、USGS 折页和双模式 URL。发布版代码未操作。独立本地预览、源码许可及实测证据见 [第一站交付](docs/geological-expedition-atlas/station-01.md)。
- 第一站验收记录：类型检查、lint、构建通过，Playwright 28/28（含既有 24 项），PostgreSQL 4/4，桌面和模拟移动端 axe A/AA 各 0 条违规。

- 2026-12-02 抚阳确认地质勘探图鉴为唯一现行艺术方向。已将上学期业务入口、参考实现、源码复用与许可核对汇总至 [本轮研究](docs/geological-expedition-atlas/README.md)。
- 下列完成项属于 2026-12-01 的 ASSAY ATLAS 阶段。
- 2026-12-01 **Phase 0–1 完成**：核验唯一目标仓库与远端、顶层路径、`frontend/package.json`；确认分支 `feat/react-v2-art-direction` 与 `main` 同基线 `b315b75`（此前 Codex 声称的 V2 改动实际不存在，只有 4 个文档改动），未提交文档已提交为 `482c21f` 保护现场；本文件重写为项目总纲。
- 2026-12-01 **Phase 2 完成**：从 Vue 仓库（只读）整理 STRATA 继承简报；用 `b315b75` 本地 worktree 真实运行 V1 并采集 14 张基线截图（`.local/v1-baseline/shots/`），V1/V2 对比图已入库 `docs/screenshots/compare-*.jpg`。
- 2026-12-01 **Phase 3–7 完成（React V2 主体）**：
  - 设计系统：新 `styles.css`（token/外壳/组件）、`field.css` 测绘底纹、自托管 Archivo + JetBrains Mono、退役残缺字库。
  - 首页：英雄区 + **取芯**标志性交互（七层真实计数、空层=无样段、拖拽吸附、键盘、自动取样停止）+ 亮纸档案台 + 岩芯切开悬停。
  - 文献库/详情：岩芯切开 provenance 薄层、来源核对联动、化验证书式详情与证据链。
  - 分析：主题岩芯编录、发布地层剖面、**浮雕地球仪升级为原生 WebGL**（全 DPR 球面 + 法线光照 + 测绘方位环 + 图钉垂线，Canvas 2D 回退保留）。
  - 管理端：视觉层重做为编目工作台 + 暗色登录标本板（业务逻辑未改）；全站岩芯断裂转场、悬停/微交互体系。
- 2026-12-01 **验证结果（真实执行）**：`typecheck`、`lint`、`build` 通过；后端 PostgreSQL 测试 4/4；新 E2E `tests/v2-platform.spec.ts` 8/8；axe WCAG A/AA 7 路由 × 1440/390 共 14 次扫描 0 违规；生产构建 LCP ≤ 0.68s、CLS ≤ 0.015；地球仪 Canvas backing = CSS×DPR（720×430 CSS → 1440×860@DPR2）、自转 rAF 中位 16.7ms / p95 17.2ms；减动效下地球仪静止。证据见 `docs/V2-VERIFICATION.md`。

- E2-F 沿用暖纸版 920eb41。研究室正式入口以真实模型及核心业务验收为开放条件。只使用经核验免费项目与明确授权的公开摘录；引用、故障注入、真实账户和录屏分别登记。[本机启动、用量与验收](docs/geological-expedition-atlas/e2f.md)

- E2-Final 将证据透镜定为第四站馆藏问答入口。检索覆盖全部已发布记录，证据限于已授权且带定位的公开摘录。Groq GPT-OSS 沿用原稿和透镜，额度告警区分本站与上游。[最终验收](docs/geological-expedition-atlas/e2f.md#e2-final-验收)

- 第四站完成来源一致性收尾。独立编目 ESDM 第 418 号新闻稿，路线图原件转待核，发布与 AI 证据分别为 31 和 27 篇。[来源清册及模型复测状态](docs/geological-expedition-atlas/e2f.md#来源一致性收尾)
- 第五站 A1 从抚阳阶段性通过的 `a3bc44b` 建立独立实验。Mosby's Files 的叠夹、同卷翻页及跨卷切换用于本地编目案台，六件真实资料只读，演练签单独落库。[样板与来源](docs/geological-expedition-atlas/registry-a1.md)

## 10. Next Action（动态）

P3-B 已完成发布并交付，等待抚阳最终人工验收。保持艺术和功能冻结。按正式版 `v2.0.0` 与报告核对公网、DBeaver 和证据；需要回退时先冻结新版写入并对账，再配套回到 V1 和保留的原数据库。旧版 Docker 启动必须显式覆盖为纯 Express。[正式部署与回滚](docs/DEPLOY.md)

## 11. Known Issues（动态）

- 本机数据库直连存在代理线路握手中断。三套 DBeaver 连接用本机回环转发及 Neon TLS，数据库角色均为只读。Render 使用生产专用角色直接连接正式 Neon。
- Groq 双文献政策盲测归属正确，通俗化追问仍以原段复述为主。移动 Chromium 模拟已验收，实体移动设备仍待核。
- P1-C 双文献首答的政策归因差异经 P2 修复。政策对照复验返回两份文件各自的原段，并明确无法证明两项政策的关系。

- A1 移动证据来自浏览器触屏模拟。

- E2-R 当前为本机真实馆藏取证，Gemini 密钥与账户免费资格未落实。移动交互采用 Edge 触屏模拟。[模型边界](docs/geological-expedition-atlas/e2r-model.md) · [旧入口返回模糊的复现](docs/geological-expedition-atlas/e2r-diagnostics.md)。
- E1 使用 Edge 桌面与模拟触屏验证。实体手机上的触感、字体和帧率仍待复核。[E1 实测](docs/geological-expedition-atlas/e1.md)。此前五空间验收中原收藏室墙图曾超时，单项复跑两次通过。
- 收藏室和 5 处地图地景均已通过浏览器触屏模拟，低端实体手机的 WebGL 性能和跨设备验收待人工复核。
- 旧示意矿点、未经证实的矿企归属及实际运输记录按[清册](docs/geological-expedition-atlas/geographic-object-register.md)保留待核。
- 下列事项保留为 ASSAY ATLAS 历史记录。

- WebGL 不可用或 GPU 上下文丢失时，地球仪回退 Canvas 2D：材质与交互保留，分辨率/帧率低于 GPU 路径（自动检测，不出现空白球）。
- 管理端只改视觉层，旧 `AdminPage.tsx` / `admin.css` 内部控件仍依赖别名 token；后续可做组件级整理，不影响业务。
- V1 旧 E2E 用例断言已退役的手作纸艺 DOM，已归档到 `tests/legacy/`（config `testIgnore`），新套件为 `tests/v2-platform.spec.ts`。
- 本机 Windows 存在端口排除区间（55452 不可绑定），本地 PostgreSQL 使用 5433。
- 本地无 `.env`；本地开发必须用隔离的本地 PostgreSQL（见第 13 节）。

## 12. Definition of Done

### ASSAY ATLAS 历史验收（2026-12-01）

地质勘探图鉴的本批验收见 [研究交付](docs/geological-expedition-atlas/README.md)，下一批验收见 [收藏室路线](docs/geological-expedition-atlas/library-and-business.md)。

- [x] React V2 全部公开页面与管理端完成新视觉系统，无残留纸偶/纸艺剧场元素（纸艺组件与 spotlight 已删除）。
- [x] 浮雕地球仪升级后仍保留材质、光影、惯性、键盘、真实计数与回退；清晰度不下降（WebGL 全 DPR，实测 backing = CSS×DPR）。
- [x] 至少一套标志性主题交互（取芯）与语义化悬停体系在全站一致落地。
- [x] `npm run typecheck`、`npm run lint`、`npm run build` 通过。
- [x] 后端真实 PostgreSQL 测试通过；Playwright E2E 8/8（检索、筛选、详情、分析三视图、管理端归档/重发/审计、axe）。
- [x] 真实浏览器 320–1440 检查：无横向溢出、无控制台错误；axe WCAG A/AA 14 次扫描 0 违规（7 路由 × 1440/390）。
- [x] 证据齐备：V1/V2 对比截图、`DESIGN.md`、Motion System 说明、Skill 使用记录、功能回归结果、数据库链路验证、期末要求核对表、生产发布方案。
- [x] 独立审查发现的问题已修复并复验：Impeccable detect 3 条 → `[]`；设计评审（隔离子代理 A，加权 77.5/100）与技术审查（隔离子代理 B）的修复项已落地（aria 名称、触控目标、伪切开、键盘提示、金色风险、地球首屏、管理端移动布局），并复跑 axe（14 次扫描 0 违规）、E2E 8/8、构建。未采纳项与限制见 `docs/V2-VERIFICATION.md` 7.1/7.2。

## 13. 常用命令与本地环境

```powershell
npm ci
npm run typecheck        # 前后端类型检查
npm run lint             # 前端 ESLint
npm run build            # backend tsc + frontend vite build
npm run test             # 后端 node --test（需 TEST_DATABASE_URL）
npm run test:e2e         # Playwright（自带 webServer，端口 3101）
```

- 本机 Node 默认 v26，项目要求 24：用 `.local/node24/package/bin/node.exe`。
- 本地 PostgreSQL 17 二进制：`.local/pg-runtime/package/native/bin`（`initdb/pg_ctl`）。
- 本地预览配方（隔离库，不碰 Neon）：`initdb` → `pg_ctl start` → `backend/src/migrate.ts` + `seed.ts` → `backend/dist/index.js`（`DATABASE_URL/ADMIN_PASSWORD/PORT`）→ Vite（`VITE_API_PROXY_TARGET`）。
- 浏览器验证用 Playwright Chromium（`%LOCALAPPDATA%\ms-playwright`）或 Edge。

## 14. 维护规则

- 每完成一个实质阶段，只增量更新第 9/10/11 节（3–8 行以内）。
- 不把计划写成已完成；不虚构评分、审查或测试结果。
- 不新建重复记忆文件；新增长期规则写入本文件对应章节。
