# React V2 交接

## 仓库身份

- 唯一开发目标：`D:\benkeshengxiangmu\zjjinkuangye-react`
- 远端：`https://github.com/Lain006/zjjinkuangye-react.git`
- 接管时分支与提交：`main` / `b315b751078ab28194a3124529bcb3a52d0aeccd`
- 技术栈：React 19、Vite 7、React Router 7、Express 5、PostgreSQL、TypeScript；Node.js 要求 `>=24 <25`

`D:\benkeshengxiangmu\zjjinkuangye` 是旧 Vue 项目及 DSH/STRATA 参考，只读。判断目标仓库只使用远端、顶层路径和 `frontend/package.json`。

## 已确认成果

项目是“紫金矿业跨境合规证据工作台”。现有公开能力包括文献检索、详情、来源核验、分析、维护端、批量导入和审计。界面采用已确认的浅色流动地质背景与手剪纸视觉；分析页保持一个主展品，主题、时间、地区独立切换；地区视图保留原有浮雕地球仪。

浮雕地球仪的受保护实现包括 `frontend/src/RegionGlobe.tsx`、`frontend/src/globeDrawing.ts`、`frontend/src/globeRelief.ts`、`frontend/src/assets/earth-relief.webp` 和 `frontend/src/globeLand.json`。不得用普通点阵图、平面地图或第三方地图组件替换。

## 当前断点

仓库没有可恢复的未提交代码修改，也没有在项目文件中找到明确未完成项。历史文档声称本地测试、构建、Playwright 和 Render 发布已通过；这些在本次接管前属于历史记录，必须以当前仓库重新执行的检查为准。

下一步先执行当前仓库的 `npm run typecheck`、`npm run lint`、`npm run build` 和可行的后端测试。只有检查发现当前真实回归时才做最小修复，不借机重做 UI 或迁移技术栈。

## 无法恢复

无法确认 OpenAI 模型切换到 DeepSeek 前最后一条未持久化的要求、Git 和文档之外是否还有更晚决策，以及 `MEMORY.md` 未列出的待办是否仍有效。不得编造，也不得用旧 Vue 仓库的近期改动补全这些信息。
