# 全球矿业合规勘探图 · 全量地理场景验收

工作分支 `feat/geological-expedition-atlas`。抚阳于 2026-12-02 阶段性人工验收 `8ff8de3`，确认以紫金山与 Veliki Krivelj 为视觉参照。本批交付三个新场景，现网 API 仅作公开只读比对。

- [完整地理对象、有效坐标与未核验原因](geographic-object-register.md)
- [候选矿区、企业出处及资产状态](mining-atlas-candidates.md)
- [地理资产许可](../../frontend/reference/mining-atlas/GEOGRAPHY-NOTICES.md)
- [上一批馆藏、课程模型与股权关系核对](mining-atlas-coverage.md)

## 勘探入口

[全球总图](http://127.0.0.1:5211/reference/mining-atlas/)从国家轮廓或国别选择器进入踏勘目录，近邻矿区在同一国家目录展开。地景可退回区域测绘或世界总图。各场景共享可中断镜头、版画和水彩显影、三个独立观察点、地表读数和证据索引。来源点按地域索引或矿区入口查阅，地下矿仅呈现可观测地表。

| 区域测绘 | 地景直达 | 构图与地表 |
| --- | --- | --- |
| [紫金山](http://127.0.0.1:5211/reference/mining-atlas/?site=zijinshan) | [地景](http://127.0.0.1:5211/reference/mining-atlas/?site=zijinshan&view=field) | 保留已验收山脊、开挖参考图斑和谷地镜头 |
| [Veliki Krivelj](http://127.0.0.1:5211/reference/mining-atlas/?site=krivelj) | [地景](http://127.0.0.1:5211/reference/mining-atlas/?site=krivelj&view=field) | 保留现有露天矿、林谷与波尔北部三处取景 |
| [Čukaru Peki](http://127.0.0.1:5211/reference/mining-atlas/?site=cukaru-peki) | [地景](http://127.0.0.1:5211/reference/mining-atlas/?site=cukaru-peki&view=field) | 从南缘近地进入波尔南部高地，侧看农林斑块，转回北坡。黄绿草地与耕作带取自地表分类 |
| [Buriticá](http://127.0.0.1:5211/reference/mining-atlas/?site=buritica) | [地景](http://127.0.0.1:5211/reference/mining-atlas/?site=buritica&view=field) | 向安第斯深切峡谷取景，再沿东缘和山脊侧看。较冷的林坡与高差塑造多重坡面 |
| [Kamoa–Kakula](http://127.0.0.1:5211/reference/mining-atlas/?site=kamoa) | [地景](http://127.0.0.1:5211/reference/mining-atlas/?site=kamoa&view=field) | 从卢阿拉巴台地低角度前进，另看南段及高地浅谷。宽裁幅保留林地、灌草和土色过渡 |

[统一探索录屏](../../../../_references/geological-expedition-atlas/evidence/atlas-expansion/global-atlas-walkthrough.webm) · [截图目录](../../../../_references/geological-expedition-atlas/evidence/atlas-expansion/) · [Chrome 验证明细](../../../../_references/geological-expedition-atlas/evidence/atlas-expansion/browser-verification.json)

## 地理资产

| 场景 | 范围（km） | 栅格 | 高程范围（m） | OSM 道路 ways | 地形与道路 PNG 原始字节 |
| --- | ---: | ---: | ---: | ---: | ---: |
| 紫金山 | 10.867 × 10.786 | 320² | 190–1,042 | 67 | 112,480 |
| Veliki Krivelj | 8.301 × 8.340 | 320² | 78–979 | 465 | 117,738 |
| [Čukaru Peki](../../frontend/src/atlas/mining/assets/cukaru-peki-metadata.json) | 8.873 × 8.562 | 320² | 206–567 | 1,636 | 126,010 |
| [Buriticá](../../frontend/src/atlas/mining/assets/buritica-metadata.json) | 10.049 × 11.119 | 320² | 380–2,620 | 110 | 120,941 |
| [Kamoa–Kakula](../../frontend/src/atlas/mining/assets/kamoa-metadata.json) | 18.459 × 18.347 | 512² | 1,253–1,529 | 358 | 208,258 |

三处新增场景合计 455,209 字节，五处合计 685,427 字节。Copernicus 源 DEM 为 AWS 公开 2021 版 GLO-30（30 米级，TanDEM-X 主采集期 2011–2015），ESA WorldCover 2021 v200 源产品为 10 米分类；现有处理取其 4× 概览，再按指定边界取样。Natural Earth v5.1.2 为 1:110m。处理后栅格横向步长约 26–36 米，垂直方向约 26–36 米。版画线条、森林符号、水彩色阶及 1.65× 垂直夸张仍按展陈标记。

新场景记录官网报告、定位含义、数据 URL、裁幅、SHA-256 和许可证。未绘制未经核验的开挖图斑与矿权边界。旧图中两处 OSM 图斑仍仅作公开地图参考。OSM 的分片背景和输出来源逐项可回查，前端可下载归属说明。

### 批量生成和恢复

工作树根目录运行以下命令。使用 Python 的 NumPy、Pillow 和 requests。已完成的原始文件按瓦片和请求区缓存。下载有长度校验和原子提交，遇到节点限制分片，按节点和 way ID 合并。重跑会读取已完成文件，下载中断的单个文件重新获取。每处场景独立尝试，失败继续处理余下场景并在结束时报非零状态。

```powershell
python -B frontend/reference/mining-atlas/tools/build_expansion.py .local/atlas-expansion-cache .local/atlas-expansion-build cukaru-peki buritica kamoa
```

缓存和临时生成目录由调用方提供。核对输出后将选定 PNG 和 JSON 放入 `frontend/src/atlas/mining/assets`，在 `catalogue.ts` 登记 `AtlasSite`。目前每种栅格按单瓦片裁切，超瓦片范围会失败并指出范围。涉及多瓦片或低于海平面的新候选需先扩展地理编码步骤。

5/5 个场景复用同一 `AtlasSite` 契约、`loadGround`、`createAtlasScene`、测绘交互和调色着色器。每处新增数据与相机参数，新增渲染器为 0 个。总图初次进入时延后请求地景引擎和 PNG。只为选择的场景解码栅格，加载失败时证据入口仍可用。

## 业务一致性

[业务与数据库逐条件核对](../../../../_references/geological-expedition-atlas/evidence/atlas-expansion/data-verification.json)

- 对隔离 PG 真正执行只读事务，核实库名 `atlas_shared`、端口 `55461`、公开记录和地区、风险关联。地图和[研究文献库](http://127.0.0.1:5211/documents?mode=research)通过同一 Express `3051`。
- 与 Render 两页 `documents` 的 31 条公开记录逐字段相等，`analytics` 完整响应相等。31 条本地详情逐条等于列表，同一记录下钻核得 27 条课程标签。课程标签高 9、中 16、低 2，未评估 4。正式企业风险未评估。
- 28 组查询比对文献分页、统计与风险接口，覆盖 7 个地区、主题、来源类型、日期、组合条件、空查询和三个新场景所属地区。三个新场景都有两份独立来源，未产生新馆藏或企业评级。中国地区现有 5 条属于地区馆藏。
- 国家目录、项目原始出处、课程标签和真实馆藏使用不同入口语义，地理筛选共用原有 API 与研究页查询。地图只绘前批已核的 RTB Bor 股权投资线。旧运输路线缺承运与轨迹记录。

## 浏览器与性能

Node 24.22.3 类型检查、ESLint、正式应用与独立预览构建均通过。PostgreSQL 后端回归 4/4，既有 Playwright 用例 30/30。回归写入只在单独的 `atlas_expansion_qa` 测试库中进行。独立预览入口由本机 Chrome 执行 5 个场景的总图、国家选择、测绘、版画、水彩、观察点、原始来源、返回和引导接管。320/390 CSS 像素移动端检查目录、文字和横向溢出。自动 axe A/AA 扫描覆盖世界总图、移动目录和地景。另模拟阻断地形图片，证据仍可打开，恢复请求后可重试。

| 场景 | 点选至地景就绪（ms） | 水彩帧间隔 p50（ms） | 水彩帧间隔 p95（ms） |
| --- | ---: | ---: | ---: |
| 紫金山 | 1,881 | 16.7 | 50.1 |
| Veliki Krivelj | 632 | 16.7 | 16.8 |
| Čukaru Peki | 415 | 16.7 | 16.8 |
| Buriticá | 292 | 16.7 | 17.2 |
| Kamoa–Kakula | 394 | 16.7 | 16.8 |

本机 Intel Iris Xe，Chrome，桌面 CSS 1440×900，DPR 1，实际绘图区 1353×760，录屏期间以 2.4 秒 `requestAnimationFrame` 采样。带构建任务并行的上一轮采样，新场景 p95 曾到约 33 ms。以上时钟记录描述本机浏览器实测，真机和低性能 GPU 的帧率仍待验证。独立构建总图 JS 454 kB（gzip 157 kB），进入地景再加载场景与地形 JS 共约 551 kB（gzip 142 kB）和当前两张 PNG。

高清截图全部为 2880×1800，Canvas 分辨率为 2706×1520（CSS 1353×760，DPR 2），动态和静态过程均沿用全 DPR。文件均从真实地景截取，可在同一证据目录查看。

[分辨率与恢复验证](../../../../_references/geological-expedition-atlas/evidence/atlas-expansion/high-resolution-and-recovery.json) · [窄屏目录](../../../../_references/geological-expedition-atlas/evidence/atlas-expansion/responsive-directory.json)

## 正式 /map 接入准备

适合后续在 React Router 用懒加载挂接 `MiningAtlas`。独立预览已接真 API，部署构建已通过。正式 React App 尚未注册 `/map`。下一阶段需要将独立预览的查询参数管理接入 React Router 历史和 Atlas Shell，回归旧地址、无 WebGL 入口、缓存分发和实际设备，再按批准的数据范围启用课程标签迁移。保留 `site/view` 场景深链，以及 `q/region/topic/sourceType/dateFrom/dateTo` 文献筛选。现网发布与 Oculi Mundi 属于后续范围。
