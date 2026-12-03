# 第五站 A1 · THE FIELD REGISTRY

本机入口为[紫金矿业勘探档案编目室](http://127.0.0.1:5290/reference/field-registry/)。批准基线为 `a3bc44b`，工作分支为 `experiment/atlas-field-registry-a1`。艺术样板单独构建至 `.local/registry-a1-build`，正式首页第五站仍通向既有管理端。印尼新文献的真实模型复测继续列在[第四站收尾](e2f.md#来源一致性收尾)。

## 怎样看这件样板

先在案头停留于来源卷签，观察封皮和内笺的先后响应。抽出核验单，检查旧路线图的草稿标记、空缺日期和未确认原件；切至独立新闻稿，对读正式题名、日期与第 418 号新闻稿正文首段。授权卷按件列出四份仍供人工查阅的公开材料。键盘换件、直接索引和查询地址同样可进入材料。群岛附图用于地理定位；原件和引用地址在核验单上分别可查。

右上角的「归档试卷」对应独立测试库中的一条演练记录。可保存备注、盖归档回执、取回。人工验收可以反复操作。真实卷宗在 A1 只读，正式发布和授权变更都留给后续批次。

## 参考与复用登记

| 对象及核查入口 | 本次取用 | 许可与边界 |
|---|---|---|
| Mosby's Files 首页、Frank Lloyd Wright 卷，以及 Tubik 制作说明 | 从底铰叠夹、分片标签、同卷换页、跨卷切换及开合归位的运行证据中提取几何和状态关系。[实测、录屏与调用链](registry-a1-mosby.md) | 原站公开客户端仅用于本机研究。原站脚本、纸纹、剪贴照片、字体及品牌没有随原型分发。[制作团队案例](https://tubikstudio.com/works/mosbyfiles) |
| Codrops *Folder Preview Ideas*，固定至 `6af671c9d61dbfb4d554043852e32814adbd8efa` | 将 `FolderFx._initEvents` 的 75 ms 悬停意图及退出取消移入 React，直接适配 `DeviFx._in` 的半圆分布与倒序 40 ms 错峰，把半径缩至内笺露出距离。点击与键盘可立即越过悬停。实现位于 `FolderStack.tsx`。 | `js/main.js` 单独标注 MIT（© 2017 Codrops），README 许可集成到具体应用并限制原样再分发。未使用演示图片、第三方图标或打包原始 demo。独立构建根目录随附 `FOLDER-NOTICE.txt`。[固定源码](https://github.com/codrops/FolderPreviewIdeas/blob/6af671c9d61dbfb4d554043852e32814adbd8efa/js/main.js) · [运行示例](https://tympanus.net/Development/FolderPreviewIdeas/) |
| Letterform Archive | 采用“件目可直接找、工作桌上按研究目的并置”的组织方式。将来源卷、独立编目和使用授权按当前待办关系分组，夹内保留至原始出处的索引。 | 本次参考馆方写作与 Tables 的工作流。公开索引返回含维护提示的页面，未验证会员桌面交互。没有接入服务或复制馆藏资产。[在线档案设计](https://letterformarchive.org/news/designing-the-online-archive/) · [Tables](https://letterformarchive.org/news/new-in-the-online-archive-tables/) |
| Transkribus Document Editor | 参照原文、位置与人工校正并置的关系，制作核对单和摘录笺。原件未确认时保留缺口，后续 AI 候选需人工校正。 | 本次无 OCR、全篇转写、行坐标或第三方上传。[编辑器](https://www.transkribus.org/editor) · [人工编辑说明](https://help.transkribus.org/editor-overview) |
| Mirador | 已登记可用的 IIIF 多窗口阅读、缩放及注释能力。现有两件印尼材料是一条失效线索与一篇 HTML 新闻稿，没有可验证的原件扫描或 IIIF manifest，A1 使用带定位的文字核对。 | 核心 Apache-2.0。以后有真实 IIIF 清单再单独验收图像、插件与注释源的权利。[官方仓库及许可](https://github.com/ProjectMirador/mirador) |
| CollectiveAccess Providence | 参照阶段性工作集合、字段映射导入、组/角色与发布访问的分工，对应本项目既有草稿、批量导入、发布和审计。各能力的已有程度具体见[业务清册](registry-a1-data.md)。 | Providence 仓库 GPL-3.0，A1 参考公开流程，未引入 PHP、模板或源码依赖。[官方仓库](https://github.com/collectiveaccess/providence) · [工作集合](https://docs.collectiveaccess.org/providence/category/workflow) · [批量导入](https://docs.collectiveaccess.org/providence/category/import) |
| 既有 Geological Expedition Atlas | 沿用 `tokens.css`、`data-design="atlas"`、全站暂停/减动效、已有纸纤维及紫金山地貌图。复用全球铜版图中的群岛区域，按既有投影加经纬刻度。群岛及紫金山图只作地理附图。 | 沿用项目登记的 Natural Earth 海岸与 NASA 地貌来源及地图制版。核验单以真实来源字段、原句和定位为据。[图版来源](../../frontend/src/expeditionJournal/art/asset-sources.md) · [紫金山地理与权利说明](../../frontend/reference/mining-atlas/GEOGRAPHY-NOTICES.md) |

通过原站旁证核对了 Awwwards 作品页及其首页导航、滚动、转场和手机录屏索引。Behance 指定案例在本轮读取中返回 HTTP 400 或 403。实现结论以原站实际操作、运行对象和公开构建为据。[Awwwards](https://www.awwwards.com/sites/mosbys-files) · [Behance](https://www.behance.net/gallery/257301831/Mosbys-Files)

## 数据和复现

同一台 PostgreSQL 的 `atlas_shared` 提供真实只读选件；`atlas_registry_a1_qa` 仅容纳归档试卷。使用项目 Node 24，在仓库根目录构建并启动。需要已有的隔离数据库与本机非机密授权清单。浏览器以受信任的本机桌面会话访问实验服务。正式环境仍使用原管理员会话。[数据库实证、认证边界与命令](registry-a1-data.md)

```powershell
node node_modules/vite/bin/vite.js build --config frontend/reference/field-registry/vite.config.ts
node scripts/registry-a1/start.mjs
```

浏览器录屏与截图留在同级 `_qa/registry-a1` 下，仅供本机对照。测试脚本 `tests/registry-a1/frozen.cjs` 从冻结的正式页面取图，`tests/registry-a1/interaction.cjs` 驱动独立样板。两者都复用现有 `tests/atlas-theme.cjs` 中的主题、溢出和大片深绿色检查。

## 本轮验收

[同视口录像、核验状态与六个冻结页面的对照页](../../../../_qa/registry-a1/index.html)。桌面与触屏各自使用 Chrome、DPR 1。视频经解码探测确认 H.264，保留各自完整视口；两站的操作内容和时长有所不同。

| 实录 | 原站 | A1 |
|---|---|---|
| 桌面 1440 × 900 | [35.56 秒](../../../../_qa/registry-a1/source/desktop.mp4) | [22.96 秒](../../../../_qa/registry-a1/acceptance/desktop.mp4) |
| 触屏 390 × 844 | [36.00 秒](../../../../_qa/registry-a1/source/mobile.mp4) | [18.84 秒](../../../../_qa/registry-a1/acceptance/mobile.mp4) |

- 指针开卷可见 650 ms 封皮侧翻，同夹以 480 ms 沿装订边翻纸，跨夹以 540 ms 从对应方向抽入带封套的纸组。已验证中途方向键接管，键盘和减动效直接切件。换件的真实核验单先接管输入，运动的纸面副本不接点击和焦点。[同夹中间帧](../../../../_qa/registry-a1/art-1440-leaf-mid.png) · [跨夹中间帧](../../../../_qa/registry-a1/art-1440-packet-mid.png)
- 桌面和触屏均走通原件待核 → 独立新闻稿 → 四件授权索引，并完成直接查找、刷新、试卷备注写入、注入写失败、重读、成功归档、取回。两次完整流程均记录到零外部请求和零页面脚本错误。320px 另测系统减动效、键盘切换及焦点、空检索、Esc、浏览器后退与读库失败重试。七次指定状态的 axe WCAG A/AA 扫描均无自动检出的违规。[浏览器检查结果](../../../../_qa/registry-a1/acceptance/checks.json)
- 试卷双请求竞争实得 200、409，已归档记录改备注返回 409；同源边界及试图指定真实文献的写请求均被拒绝。验证前后比较真实馆藏指纹、审计行数及授权清单。桌面与触屏的冻结六页另行实开，12 组通过共享主题检查。[数据检查](../../../../_qa/registry-a1/data/check.json) · [冻结入口实测](../../../../_qa/registry-a1/frozen/frozen.json)
- 独立目检后已修复核验单被封皮遮挡、手机归位按钮被截获、手机封面末字落单和侧签触点过窄。Impeccable 对封套布脊的缝边、换卷时显现的纸组厚边各给出一项规则告警；对照中间帧后保留这两处实体厚度表达。正式和独立构建、项目类型检查与 ESLint 已通过。手机使用浏览器触屏模拟；最终艺术评价与真机手感留待抚阳验收。
