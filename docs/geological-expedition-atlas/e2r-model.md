# E2-R · 免费模型与馆藏证据

核验日期为 2026-12-03。本轮可用能力是本机 PostgreSQL 已发布馆藏的查证。后端进程检查 `GEMINI_API_KEY` 是否存在，结果为否。目标 Google Cloud 项目的地区资格、Free 状态、验证要求及剩余额度均未取得账户级证据。模型请求数为零，前端以“馆藏证据模式”呈现结果。

## 候选模型与资格

| 核实项 | 可查事实 | 对这次实验的影响 |
|---|---|---|
| 模型与计费 | `gemini-3.1-flash-lite` 支持文本输出。其 Standard 价目表在 Free Tier 列把输入与输出均标为免费，在 Paid Tier 列另行按 token 计费。[具体模型](https://aistudio.google.com/docs/models/gemini-3.1-flash-lite) · [官方价目](https://aistudio.google.com/docs/pricing#gemini-3.1-flash-lite) | 可作为后续固定候选型号。仅凭型号或 API key 无法保证实际消费为零。 |
| 账户与项目 | Free 层需要有效项目，部分免费账户或项目还需要完成设备验证；绑定有效计费账户会改变计费层级。[账户与计费](https://aistudio.google.com/docs/billing#about-billing) · [免费项目验证](https://aistudio.google.com/docs/verification) | 本次只对后端变量检查布尔值。实际项目 Free 标识和验证状态未知。 |
| 地区 | 公开地区表列有 Vietnam、Singapore 与 Taiwan，未列中国大陆。电脑设置的时区不能说明调用地或目标账户符合要求。[官方地区](https://aistudio.google.com/docs/available-regions) | 目标调用地点、年龄及账户准入资格尚未核验。 |
| 配额 | RPM、输入 TPM、RPD 均可能限制一次请求。速率限制按项目计算，受模型、层级及账户状态影响。实际值由 AI Studio 的项目限额页显示，容量也可能变化。[计算口径](https://aistudio.google.com/docs/rate-limits#current-rate-limits) · [项目限额](https://aistudio.google.com/rate-limit) | 没有该项目的有效额度读数。“可免费使用”无法换算成该账户的每日请求数。 |
| 材料范围 | 未付费服务通常可能将提交内容用于产品改进，条款说明可能由人工审阅，并列出欧洲经济区、瑞士和英国的差异。[免费服务数据条款](https://aistudio.google.com/docs/terms#data-use-unpaid) | 本轮查询、问题和文献摘录均留在本机。在资格已核验且具备授权的未来接入中，只向服务提交获准的公开字段。 |

## 920eb41 历史程序入口

当前 Express 入口、资格和用量边界见 [E2-F](e2f.md)。

920eb41 中的实验 Vite 插件 只在服务器注册，开发与构建预览共用同一路径。它接受回环连接和本机 Host；浏览器带 Origin 时还需与请求的 Host 同源。状态读取无需发送问题、文献正文或密钥，响应禁用缓存。

```http
GET /reference/evidence-lens/api/model-status
```

```json
{
  "mode": "evidence-only",
  "model": "gemini-3.1-flash-lite",
  "reason": "missing-key",
  "generated": false
}
```

`model` 表示已在官方价目确认的候选型号。`missing-key` 表示当前后端没有对应变量；若后端存在对应变量，返回 `unverified-free-project`，继续使用馆藏。服务器没有生成或计费回退路径。客户端按照 `mode` 和 `generated` 说明证据来源；网络中断时可报告状态获取失败，同时继续原有馆藏查询。

## 当前可用的查证路径

一次可重复的实测为本机 `GET /api/v1/documents?keyword=CBAM`，正式馆藏精确命中一篇，记录 ID 为 `legacy-8`。再对同一文献详情接口作只读 GET，ID 相同，详情含 58 个 UTF-16 代码单元的馆藏摘录，来源位置为“欧盟委员会专题页导言，欧盟排放交易体系段”。摘录出处以库内该记录为准。它能帮助研究者定位正式原文；单凭馆藏摘要不能判断某一笔贸易的合规性。

后续若另行启用外部生成，需要先确认同一个项目的地区、Free 层和有效额度。服务端应自己重做带约束的馆藏检索，只向模型提供本次允许的文献 ID 与公开摘录；返回前应逐条核对 ID 属于命中集合、引句是对应原字段中的连续原句，并保留出处定位。引用原句存在只能证明文本对齐，政策适用性和从原句推出的解释仍需核查。此段是后续验收条件，当前页面的文字来自馆藏或可核对的检索规则。

## 已执行的检查

Node 24.22.3 分别启动实际 Vite dev 与 preview 中间件，并读取同一路由。两者 GET 均为 200、`missing-key`、`generated:false`，HEAD 为 200 且无正文，POST 为 405，异源 Origin 与外部 Host 均为 403。同源读取正常。测试同时比对本机馆藏列表和详情的文献 ID。检查仅访问回环地址，无真实模型调用、试算费用或付费套餐改动。[机器记录](../../../../_qa/atlas-e2r/model-status.json)
