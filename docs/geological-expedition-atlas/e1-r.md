# E1-R · 研究词分类与共同文献

抚阳阶段性验收了 `f3c316c` 的证据手稿艺术。本轮将研究词索引改为七个馆藏主题的目录，并在原研究空间补上共同文献的查阅入口。

## 编目与检索规则

- `GET /api/v1/research` 加入每篇公开文献的 `topic`，与收藏室使用同一套解析规则。一个词在某主题出现，当且仅当该主题至少有一篇正式关联的公开文献。主题浏览显示主题内去重数，跨主题检索显示全馆去重数。索引保留所有原编目词和依据。
- 编目词精确命中接受标准化的大小写、全半角和空格。编目词名称包含输入时单独标明。已核实的别名只用于定位原编目词，原关联边及计数不合并。另有入口按同一搜索词与选中主题进入馆藏全文检索。
- 共现按两词的公开文献 ID 取交集。完整关系单独列出同篇共现词，每组共同文献均可展开核查两个编目依据。相同主题来自馆藏分类，别名来自术语来源，引证仍需原始引用证据。
- 顶部推荐只取共同文献数最高的至多三个词。点词名在图版切换研究焦点，点篇数进入共同文献，文献手记还可沿该篇的其他编目词继续查。共同文献的单篇阅读保留原返回参数，URL 记录索引范围、查询词、词对、镜头与选中项。

## 别名出处

| 编目词 | 可检索表达 | 核对出处 |
| --- | --- | --- |
| CBAM | Carbon Border Adjustment Mechanism、碳边境调节机制 | 英文全称见[欧盟委员会](https://taxation-customs.ec.europa.eu/carbon-border-adjustment-mechanism_en)，中文名称见馆藏 `legacy-8` 标题 |
| EITI | Extractive Industries Transparency Initiative | [EITI 机构说明](https://eiti.org/our-mission) |
| UFLPA | Uyghur Forced Labor Prevention Act | [美国海关与边境保护局](https://www.help.cbp.gov/s/article/Article1842) |
| FATF | Financial Action Task Force | [FATF 机构说明](https://www.fatf-gafi.org/en/the-fatf.html) |

## 核对

查询案例为“跨境资金”5 篇、“资金集中运营”3 篇，共同文献 3 篇，均在「跨境资金与金融合规」主题下。共同文献 ID 为 `00f2aa77-0c4e-47cc-8663-96dc95917eb2`、`d6fc57e6-b1d8-42c2-9cd5-f2cd2e37c3a1` 和 `legacy-4`。具有跨主题入口的词为紫金矿业、海外运营中心、环境社会风险及 ESG。

本地 PostgreSQL `atlas_shared` 使用只读事务核查 31 篇公开馆藏、30 篇入图文献、128 个研究词与 145 条可追溯边。逐词核对全馆及主题目录的 ID 和计数，复算 8,128 对词的交集，其中 285 对有共同文献。累计 551 次 HTTP 请求通过。[数据库与 API 逐项清册](../../../../_qa/atlas-e1r/database.json)

实际 Edge 索引核对七个主题的 133 个条目、128 次全馆精确检索和 570 条双向共现读数。桌面和手机索引的 axe A/AA 自动扫描未报违规，320px 与 390px 视口无页面或对话框横向溢出。手机使用浏览器触屏模拟。[浏览器读数](../../../../_qa/atlas-e1r/browser.json)

Node 24 前后端类型检查、前端 ESLint、构建和六项浏览器专项均通过。专项覆盖旧入口、异常恢复、前进后退、全文检索与回程、词对阅读及从同篇文献继续探索。验收使用本地隔离数据库。项目停在 E1-R 人工验收。[专项日志](../../../../_qa/atlas-e1r/playwright.log)

[桌面分类索引](../../../../_qa/atlas-e1r/desktop-index.png) · [手机分类索引](../../../../_qa/atlas-e1r/mobile-index.png) · [主题内精确检索](../../../../_qa/atlas-e1r/topic-search.png) · [别名命中](../../../../_qa/atlas-e1r/alias.png) · [共同文献](../../../../_qa/atlas-e1r/shared-documents.png) · [完整 MP4 录屏](../../../../_qa/atlas-e1r/walkthrough.mp4)
