# 第二站 · 五处矿区地景踏勘

2026-12-04。基线为 `f8cbf7b`，交付检查点为 `checkpoint/atlas-field-ecology`。[本机地景](http://127.0.0.1:5389/map?site=zijinshan&view=field&paint=1) · [五组截图与原图](../../../../_qa/atlas-field-ecology/index.html) · [同视角对照图](field-ecology-comparison.jpg)

## 图版

| 矿区 | 读图线索 |
| --- | --- |
| [紫金山](http://127.0.0.1:5389/map?site=zijinshan&view=field&paint=1) | 深绿山林围住红褐采场，顺着裸坡可以辨出道路和坡面刻线。低矮灰绿植被与山脊上的成片林冠分开设色。 |
| [Kamoa–Kakula](http://127.0.0.1:5389/map?site=kamoa&view=field&paint=1) | 橄榄色疏树露出分枝，树间留有大片黄绿草地，浅缓台地上点缀细草。浅绿湿地只落在原覆盖数据记录的小斑块。 |
| [Buriticá](http://127.0.0.1:5389/map?site=buritica&view=field&paint=1) | 墨绿林群沿陡沟和山脊聚集，草坡留出起伏的明面。雾灰逐层压低远山对比度，使峡谷前后坡分开。 |
| [Veliki Krivelj](http://127.0.0.1:5389/map?site=krivelj&view=field&paint=1) | 灰绿落叶林与灰褐采场形成清楚的边界，刻线沿高程折返，浅色道路穿过裸坡。 |
| [Čukaru Peki](http://127.0.0.1:5389/map?site=cukaru-peki&view=field&paint=1) | 黄褐耕地、林带和建成地铺在舒缓丘陵上。这个地下矿的地表保留当地农林格局。 |

踏勘沿用原 Copernicus 高程、1.65 倍垂直夸张、WorldCover 分类、OSM 道路和已有采掘参考图斑。树形是原创图鉴符号，远景以林地设色和阴影成片，近中景按覆盖类型放置枝叶、灌丛或草束。地表图例常态只列三项代表色，展开可查其余类别。区域测绘继续使用原制版，文献索引与下钻使用原 API。

紫金山的修复坡面采用艺术示意。企业公开材料记录了坡面修复与植被恢复，图上纹理取现有 OSM 采掘参考图斑内的草地、灌丛像元，不能据此确定实际修复项目的范围、成效或面积。采场刻线同属地貌表达。建成地与道路分别绘制，地下矿没有补画露天矿坑。[紫金山坡面修复披露](https://www.zijinmining.com/news/news-detail-119218.htm) · [地理数据说明](../../frontend/reference/mining-atlas/GEOGRAPHY-NOTICES.md)

## 性能实测

Windows、Chrome、Intel Iris Xe 硬件 WebGL，桌面 1440 × 900、DPR 1，画布 1353 × 710。两版轮流打开同矿区、同主测点的水彩深链，每次使用新浏览器上下文，第二轮倒转新旧顺序。每处每版两轮，每轮剔除前四次预热，记录 30 次左右旋转，从派发按键到下一次动画帧并调用 WebGL finish。每版合计 300 个样本。地景就绪从导航起算，到测点定位、画法资源到达并等待两帧。[成对采样原始记录](../../../../_qa/atlas-field-ecology/paired-benchmark.json)

| 桌面指标 | 改动前 | 改动后 |
| --- | ---: | ---: |
| 旋转响应中位数 | 17.3 ms | 17.3 ms |
| 旋转响应 P95 | 18.0 ms | 17.8 ms |
| 地景就绪中位数（各 10 次） | 1,110 ms | 1,095 ms |
| 静态水彩单次重绘调用数 | 3 | 3 |

| 单次重绘三角形 | 改动前 | 改动后 |
| --- | ---: | ---: |
| 紫金山 | 323,074 | 134,234 |
| Kamoa–Kakula | 468,194 | 296,754 |
| Buriticá | 323,074 | 134,914 |
| Veliki Krivelj | 323,074 | 132,594 |
| Čukaru Peki | 320,194 | 132,754 |

每处按需新增一张 11.5–20.1 KiB 的植被图版。地景就绪样本约为旧版 1.03–3.17 秒、新版 1.03–2.42 秒，次数有限。截图流程中，连续进出版画及总图后，新版部分地景的键盘样本约为 34 ms。两版截图流程的操作顺序不同，上表使用相同操作的成对复测。上述数据是本机交互观测，不能代表持续飞行帧率或低端实体手机性能。[基线绘制记录](../../../../_qa/atlas-field-ecology/before/metrics-desktop.json) · [新版绘制记录](../../../../_qa/atlas-field-ecology/after/metrics-desktop.json)

## 验收记录

- 前端 TypeScript、相关目录 ESLint、Vite 正式构建通过。本机 5389 的页面与最终构建的入口文件逐字节一致，使用本机只读 PostgreSQL 会话，公开目录为 31 件。
- 项目 Playwright + Chrome 完成地图专项 5/5，覆盖地区计数与组合筛选、馆藏与地景往返、旧场景加载竞态、无 WebGL 回退和共同主题下钻。本次环境未列出 Browser 技能。[回归日志](../../../../_qa/atlas-field-ecology/map-regression.log)
- 五处场景均检查了桌面和 390 × 844、DPR 2 触屏模拟的水彩、版画、区域测绘与返回。浏览器记录无页面异常、控制台错误或失败的 HTTP 响应。另以正常动态设置实跑紫金山飞入与显色，320 和 390 像素宽均验证图例可用键盘展开、收起，图例边界在视口内。[移动绘制记录](../../../../_qa/atlas-field-ecology/after/metrics-mobile.json) · [320 像素图例](../../../../_qa/atlas-field-ecology/after/legend-320.png) · [正常动态检查](../../../../_qa/atlas-field-ecology/extra.log)
- 全部主测点前后图均为真实浏览器截图，对照版使用相同区域裁切，原图保留整页。紫金山区域测绘的前后整页截图逐像素相同。地域辨识度由抚阳看图验收，实体手机仍待复核。
