# 五个研究空间 · 全站收尾验收

起点为抚阳阶段性通过的 `d7c42bf`。正式空间依次为图鉴收藏室、全球勘探图、证据矿脉图、证据研究室和档案编目室。首页第五件及旧管理书签现在打开同一卷宗。桌面与触屏模拟的原图按相同入口、视口并排，点击可看原始分辨率。[全站前后对照](../../../../_qa/atlas-five-final/comparison.html) · [逐页保留、合并、收纳与移除清单及课堂原件](final-space-inventory.md) · [参考实现与许可记录](reference-implementation-map.md)

## 录入到归档

前后对照含 12 组入口与状态，每组有桌面及触屏两种视口，共 48 张原图。取景时两版均为 31 篇公开馆藏。实体书柜、柜旁目录和同主题直接检索三组在两个视口逐像素一致，地图取景等待地理区块和馆藏标记就绪。

管理员在同一卷内收件、查对出处、登记核验依据和研究词，再决定发布及 AI 使用。发布需要当前来源版次的摘录核验、主题与课程分析。AI 授权另外记录依据和版次；新授权允许外发该版已核主摘录。在公开文献页可返回原卷。内容、出处或索引改动后，已发布材料退回草稿，须按新来源版次重新核验。撤回使资料从公开目录、地图、矿脉、研究词和透镜召回中消失，归档后保留操作历史。

同版冲突返回 409，遗漏版次返回 428。服务端对当前管理员会话、同源写入、文献锁、来源版次和事务审计执行检查。模型发送前核对允许的版本与原段，等待模型期间撤销的授权也会使回包失效。此前 27 份授权按已验内容指纹继承，重复回填增加 0 份；四份许可待核材料保留人工阅读，旧印尼路线图处于草稿，已核 ESDM 新闻稿为独立记录。[API 契约](../API.md) · [历史授权实测](../../../../_qa/atlas-five-final/legacy-authorizations.json)

## 浏览器与数据库证据

| 检查 | 实际结果 |
|---|---|
| 录入、来源核验、授权、发布、检索、带引文问答、撤回与归档 | Chrome 实际操作，连接 Express 和专用 PostgreSQL。隔离自撰样件由受控出处页提供。AI 提供方在进程内回包，真实检索、资格过滤、引用解析、限额和公开状态均在应用内执行。第二次生成受隔离账本的单次预算拦截，仍可继续读原句。一次录像包含五站及六项持久化审计动作。[完整录屏](../../../../_qa/atlas-five-final/flow/full-lifecycle.mp4) · [事件、HTTP 验证、模型包及基线指纹](../../../../_qa/atlas-five-final/flow/lifecycle.json) |
| 已打开的页面 | 发布与撤回时，同一浏览器内并列打开的目录、详情、地图、矿脉图、研究词索引和透镜都收到变更，无需手动刷新。旧追问链接、浏览器的历史状态和模型返回前的资格均重新核对，撤回的原句从当前视图消失。[六个读端与旧追问](../../../../_qa/atlas-five-final/live-readers/live-readers.json) |
| 自动回归 | 43/43 项标准 Playwright 回归通过，覆盖跨模块返回、三维资源失败下的十次往返、实体取阅、移动操作、批量导入和百条审计的分页。后端 10/10 项通过，含版本冲突、会话、授权撤销、模型限额及故障回退。[最终构建全套浏览器复跑](../../../../_qa/atlas-five-final/regression-release.log) · [后端](../../../../_qa/atlas-five-final/backend-registry-tests.txt) |
| 主题与视觉 | 1440、390、320 三个宽度，每宽 10 条入口通过 Atlas 色令、深色大面板与横向溢出断言。桌面卷宗与研究稿 4 次 axe 检查、手机编目室 8 个状态均无检出。桌面与 390 触屏公开读端另测 32 项。[全站主题](../../../../_qa/atlas-five-final/theme-final.log) · [手机结果与截图](../../../../_qa/atlas-five-final/mobile-registry/results.json) · [旧书签和课程读数](../../../../_qa/atlas-five-final/public-review/public-review.json) |
| 动画清晰度 | 证据透镜在桌面和 DPR 2 触屏浏览器以 1.85× 显示。对原字与放大字逐点配准，检查拖动、切页和回程。桌面与手机均通过误差及像素比对。实体卷夹和实地地景继承冻结美术。[桌面测量](../../../../_qa/atlas-five-final/clarity/lens-desktop.json) · [手机测量](../../../../_qa/atlas-five-final/clarity/lens-mobile.json) |
| 工程检查 | 工作区类型检查、前端 ESLint、标准生产构建通过。浏览器测试使用本机 Chrome / Edge。[构建](../../../../_qa/atlas-five-final/release-build.log) · [类型检查](../../../../_qa/atlas-five-final/release-typecheck.log) · [ESLint](../../../../_qa/atlas-five-final/release-lint.log) |

数据库写入限定在本机隔离测试库。种源 `atlas_shared` 通过只读事务复制，包含 31 件公开资料和 1 件草稿。闭环前后 32 条文献指纹均为 `8064493c14588d594a3b61d689ae714d`。正式录制使用 `atlas_five_final_acceptance_qa`；标准回归使用 `atlas_five_final_regression_qa`。共享数据与生产数据独立。

## 人工验收

本地分支 `feat/atlas-five-space-closeout`，检查点 `checkpoint/atlas-five-space-closeout`。原 A2 分支保留在 `d7c42bf`。录屏和高清截图在工作区外的 `_qa/atlas-five-final`，上面的链接可直接在本机打开。

[本机五站预览](http://127.0.0.1:5308/)使用隔离数据。要亲自执行维护操作，可在本工作树根目录打开 PowerShell，使用项目 Node 24。下列启动器提示输入本次本机验收口令，在本机 5305 端口提供五站和卷内登录，模型外网凭据在验收进程中关闭。

```powershell
./scripts/registry-a2/start-local.ps1 -Final -Node '../../zjjinkuangye-react/.local/node24/package/bin/node.exe'
```

[手记第五站](http://127.0.0.1:5305/?object=archive) · [直接打开档案编目室](http://127.0.0.1:5305/registry)

印尼 ESDM 新文献真实模型复测单列保留。2026-12-03 UTC 的既有真实 SQLite 账本只读核对为 22 笔，已达默认每日 20 次的上限。本轮真实模型请求为 0，原限额维持。后续可在原有免费资格与账本允许时，为新版新闻稿核对回答、来源和引文回程。实体手机的触感、低端设备帧率及整站最终艺术评价留给人工验收。生产数据库、main 和 Render 均未变更。
