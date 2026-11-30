# SKILLS-LOG — React V2 实际 Skill 使用记录

> 只记录**本轮真实发生**的加载、调用与产出；不虚构调用。工具版本与命令路径均可复现。

## 1. 本轮实际加载/运行的 Skill

| Skill | 时间点 | 实际动作 | 产生的结果 |
|---|---|---|---|
| `impeccable` | 设计完成、待审查阶段 | ① 运行 `scripts/impeccable.cmd context --target .` 载入 PRODUCT.md 与项目上下文；② 按其要求运行 `detect --json frontend/src`；③ 加载 `reference/critique.md` 并按“两个隔离评审子代理”方法派出 review-a（设计）与 review-b（技术证据） | context 指出缺少 DESIGN.md（本轮已补）；detect 首轮报 3 条（管理端 side-tab 强调边、圆角元素粗强调边、回弹曲线），修复后复跑为 `[]`；critique 结论见 `docs/V2-VERIFICATION.md` 第 7 节 |

## 2. 按角色采用其方法、但本轮未重新整篇加载的 Skill

用户明确要求“不要重复安装、不要反复完整读取所有 Skills”，且上一轮已实际使用过下列 Skill。本轮按 `AGENTS.md` 第 7 节的角色分工直接采用其方法，未再次整篇读入；这是有意的上下文取舍，不宣称“重新加载”。

| Skill | 角色 | 在本轮的具体体现 |
|---|---|---|
| `awwwards` | 首席艺术总监 | 三个方向比较与选定 GLOBAL ASSAY；页面构图节奏（暗场英雄/亮纸档案/暗场仪器）；拒绝通用图表墙与模板化布局 |
| `design-taste-frontend` | 高级视觉设计师 | 字体栈与字号层级；矿物色谱的唯一来源与使用规则；去除 AI 模板痕迹（无渐变发光、无圆角卡片、无无信息英文标签）；真实素材策略（复用 NASA 地形纹理，不新增假素材） |
| `frontend-atlas` / GOATED UI | 创意技术总监 | 原生 WebGL 球面与法线贴图选型；SVG 岩芯/剖面/测绘刻度；拖拽惯性、rAF 生命周期与 IntersectionObserver 暂停；动效性能（只动合成属性） |
| `emil-design-eng` | 高级微交互工程师 | 悬停语义表；按压反馈（压印不复弹）；拖动中禁用过渡、松手吸附；动画中断与恢复；键盘/触屏替代；`prefers-reduced-motion` |
| `frontend-design`（Anthropic） | 原创原则 | 以“岩芯/化验/测绘”建立自有语汇，不借用常见 AI 站点字体与配色；每个视觉元素需能回答主题依据 |
| `web-design-guidelines` | 可访问性复核 | 焦点可见、跳转链接、tablist 方向键、触控 44px、对比度 token 调整（axe 0 违规） |
| `playwright-best-practices` | 浏览器验证方法 | 真实 Edge/Playwright 验证；生产构建下 LCP/CLS/FPS/DPR 测量；新的 V2 回归套件 `tests/v2-platform.spec.ts` |
| MengTo Skills | 创意技术储备 | 本轮未调用：现有交互（取芯/切开/测绘/断裂）已足以覆盖主题需求，不为凑数引入 Shader/Three.js 依赖 |

## 3. 未使用的 Skill 与原因

- `jury`：其“盲评 + 全站评分”流程与 impeccable critique 重复，且需要独立评审人；本轮以两个隔离子代理 + 机械检测器完成独立审查，避免重复消耗。
- Three.js / GSAP 系列：V2 的地球仪用手写 WebGL 保持对现有实现的保护与可控性，滚动叙事用 CSS/IntersectionObserver 已足够；没有为“看起来更炫”而引入重依赖。
- huashu-design 等原型类 Skill：本项目是真实全栈应用，不是原型/幻灯片交付。

## 4. 复现命令

```powershell
# Impeccable 上下文与机械检测（只读）
& "$env:USERPROFILE\.dsh\skills\impeccable\scripts\impeccable.cmd" context --target .
& "$env:USERPROFILE\.dsh\skills\impeccable\scripts\impeccable.cmd" detect --json frontend/src
```

检测器在修复前输出 3 条 warning/advisory（admin.css 668/714/134 行），修复后输出 `[]`。
