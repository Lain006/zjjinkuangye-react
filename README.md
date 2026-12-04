# 紫金矿业跨境合规证据工作台

动态网站开发技术课程小组项目。仓库从 [上学期 Vue 项目](https://github.com/Lain006/zjjinkuangye/tree/06e241c) 迁移资料和业务口径，用 React、Node.js 和 PostgreSQL 实现公开检索、数据联动，以及管理端的来源采集、审核、发布和归档。

## 提交地址

| 交付 | 地址 |
| --- | --- |
| GitHub | [Lain006/zjjinkuangye-react](https://github.com/Lain006/zjjinkuangye-react) |
| 公网前端 | [紫金矿业跨境合规文献库](https://zjjinkuangye-react.onrender.com/) |
| 公网后端 | [文献查询 API](https://zjjinkuangye-react.onrender.com/api/v1/documents) |

正式生产应用为 [v2.0.0](https://github.com/Lain006/zjjinkuangye-react/tree/v2.0.0)，原域名提供 Geological Expedition Atlas 五个研究空间。正式馆藏、编目、证据关系和模型账本使用同一 Neon PostgreSQL。旧答辩版本保存在 [v1.0.0](https://github.com/Lain006/zjjinkuangye-react/tree/v1.0.0)。

## 本地运行

需要 Node.js 24、npm 和一个 PostgreSQL 实例。安装 Docker 的机器可以用 `docker compose up -d db` 在本机启动独立数据库。

```powershell
npm ci
docker compose up -d db
$env:DATABASE_URL = 'postgresql://zj_course@127.0.0.1:55432/zj_course'
$env:ADMIN_PASSWORD = Read-Host '设置本地维护员口令（至少 12 字符）' -MaskInput
# 仅初始化新建的本机演示库
npm run migrate
npm run seed

npm run build
npm start
```

全站使用同一入口 [本机应用](http://127.0.0.1:3001/)，[档案编目室](http://127.0.0.1:3001/registry) 和 [JSON API](http://127.0.0.1:3001/api/v1/documents) 共享同一 Express 与 PostgreSQL。日常编辑可用 `npm run dev` 开启 Vite 热更新。正式验收和生产接入见 [P3-B 交付](docs/geological-expedition-atlas/p3b-production-delivery.md)。

```powershell
npm run typecheck
npm run lint
npm run build
# 首次用 Compose 验收时创建独立测试库
docker compose exec -T db createdb -U zj_course zj_course_test
$env:TEST_DATABASE_URL = 'postgresql://zj_course@127.0.0.1:55432/zj_course_test'
npm test
$env:DATABASE_URL = $env:TEST_DATABASE_URL
npm run migrate
npm run seed
npx playwright install chromium
npm run test:e2e
```

集成测试使用独立 PostgreSQL 库内的临时 schema。端到端测试使用本地演示实例，并归档自己创建的测试资料。DBeaver 的数据库角色和答辩查询见部署说明。

## 项目文档

- [实现规格与旧能力迁移](docs/SPEC.md)
- [API 与数据库关系图](docs/API.md)
- [来源核验与种子数据](docs/SEED-AUDIT.md)
- [免费部署与只读演示](docs/DEPLOY.md)
- [生产数据字典](docs/geological-expedition-atlas/production-data-dictionary.md) · [只读核验 SQL](docs/geological-expedition-atlas/production-readonly-verification.sql)
- [答辩与个人报告材料](docs/DEMO.md)
- [开源项目与引用](docs/SOURCES.md)
- [验证记录](docs/VERIFICATION.md)
