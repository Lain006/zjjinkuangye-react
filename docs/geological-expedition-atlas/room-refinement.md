# 第一站 · 收藏室精修

## 艺术与交互要求

保留 `58cbfd6` 的全屏 Atlas Shell、真实文献路由、WebGL 书架和业务操作。收藏室使用羊皮纸、浅砂岩、胡桃木、黄铜和自然日光。矿物绿作为装帧与灯罩的局部颜色。空间题名为馆藏铭牌。拱列、上沿雕花、铭牌、蜡印和纸芯均属于三维对象。给七个一级主题分别绘制黄铁矿、萤石、自然铜、孔雀石、石英、方铅矿和菊石的示意图版，封面装帧沿用各卷矿物色。

除柜体，空间包含 Natural Earth 陆地点阵绘制的桌面地球仪、带缎带的卷轴、带方位刻度的罗盘、放大镜、标本、研究手稿及墙面藏品。左侧层理图和桌面手稿为原创绘制的示意。右侧展示 USGS MF-868-A 南美洲地质图的原版图版，墙面使用等比缩略，打开及折页使用已有高分辨率文件。

## 具体验收点

- 正面看见书册完整封皮。悬停抽出实体并更新来源读签。取书从柜格连续移入阅读区，合书反向回架。
- 选文献时右页沿书脊抬起、弯曲并翻到左边。返回目录时反向翻动。右页用于目录、正文及原始出处，左页提供分册手记或当前文献的来源、摘要和位置。手机保留专门的「手记」入口。
- 矿产卷左页的折纸从纸包实测坐标出发，分段打开八个纸面。以透明舞台承载起飞与折回，铺平后显示原图和机构链接。
- 年代索引从原有 `/api/v1/analytics` 的发布年月生成主题起讫年和年份选择。主题横条与书册共享悬停和选中状态。选择年份写入既有 `dateFrom/dateTo`，目录、计数与高效研究模式共享同一筛选。无发布日期的馆藏仍由常规筛选与目录承载。
- 右墙实地图版支持点击放大，键盘使用同名按钮。灯具可由场景点击或按钮操作，日光强度连续变化。桌面地球仪可点击转动，使用按需渲染停止余转。

## 复用许可与素材

[Chronoscape，固定源码提交 488c861](https://github.com/Thre4dripper/Chronoscape-ThreeJs/tree/488c861f9720a22b54f07192f7d936ce3759316b) · [本机原版](http://127.0.0.1:4182/atlases/)

- 原版 `Cabinet.tsx` 的曲线法向加厚、拱形挤出和旋制轮廓用于 `CabinetCarving.tsx`。旧版已登记的位姿与合批仍在。
- 原版 `Furnishings.tsx` 的卷轴形体、`AtlasLeaf` 的共用顶点与反面绕序分别适配到 `RoomObjects.tsx` 和 `PaperTurn.tsx`。参考 `Desk.tsx`、`Instruments.tsx` 和 `MapRoom.tsx` 的道具组合、镜头和光照关系。
- `AtlasCard.tsx` 与 `Flight.tsx` 的书页锚点及折返机制继续使用在本项目折页。 `EraRuler.tsx` 的日期横条与柜格共享悬停身份，过滤沿用本项目 URL 与 API。上述改作就近保留版权，完整 MIT 声明随 `frontend/public/atlas/CHRONOSCAPE-LICENSE.txt` 提供。原版私有地图和纹理均未移入项目。
- [USGS 原始图版与图例](https://pubs.usgs.gov/mf/0868a/plate-1.pdf) · [USGS 权利和署名说明](https://www.usgs.gov/information-policies-and-instructions/copyrights-and-credits) · [现有 Natural Earth v5.1.2 底图](https://github.com/nvkelso/natural-earth-vector/blob/v5.1.2/geojson/ne_110m_land.geojson)。
- [Chartogne-Taillet](https://chartogne-taillet.com/en) 的科学版画和图框、[Oculi Mundi 展陈工程记录](https://engineering.q42.nl/oculi-mundi/) 的探索和研究分工以 [前轮现场记录](scene-shell.md) 为参照。

## 交付证据

- [精修版](http://127.0.0.1:4681/documents)、[运行中的 58cbfd6](http://127.0.0.1:4692/documents)、[Chronoscape 原版](http://127.0.0.1:4182/atlases/)。
- [桌面三版同视口](../../../../_qa/zijin-atlas-refinement-20261202/comparison-desktop.png)、[移动三版同视口](../../../../_qa/zijin-atlas-refinement-20261202/comparison-mobile.png)。顺序为 Chronoscape、58cbfd6、精修版。
- [双页阅读](../../../../_qa/zijin-atlas-refinement-20261202/evidence-desktop.png)、[图版折页](../../../../_qa/zijin-atlas-refinement-20261202/foldout.png)、[实体台灯](../../../../_qa/zijin-atlas-refinement-20261202/lamplight.png)、[高效研究](../../../../_qa/zijin-atlas-refinement-20261202/research-desktop.png)。
- [完整交互录屏](../../../../_qa/zijin-atlas-refinement-20261202/interaction.mp4)、[浏览器审查](../../../../_qa/zijin-atlas-refinement-20261202/browser-check.json)、[Playwright](../../../../_qa/zijin-atlas-refinement-20261202/Playwright.txt)、[PostgreSQL](../../../../_qa/zijin-atlas-refinement-20261202/PostgreSQL.txt)。

## 浏览器复验

Edge Chromium 158 使用相同的 1440 × 960 桌面视口和 390 × 844 移动模拟视口实际打开三版。精修版截图保持 DPR 2，视口无横向溢出。录屏为 H.264，1440 × 960，22.64 秒。记录包含抽书、打开、翻页、证据阅读、折页、归架、墙图、台灯、真实年份筛选及高效研究。

Playwright 30/30，隔离 PostgreSQL 后端测试 4/4，类型检查、ESLint、生产构建通过。实际桌面及模拟移动端对图室、双页、研究模式、墙图、折页共进行 8 次 axe A/AA 检查，均为 0 条违规。移动端手记按钮经合成触屏操作，确认移动焦点并显示左页。Impeccable 源码扫描无命中。实体手机、异机 WebGL 性能与艺术审批保留给人工验收。
