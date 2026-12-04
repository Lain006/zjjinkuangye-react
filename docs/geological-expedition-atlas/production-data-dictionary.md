# 正式 Neon 数据字典

由生产候选上线前加密快照中的 PostgreSQL 系统目录生成。图呈现实际外键。应用层的版次复核、公开视图过滤及独立静态档案另行说明。

## 数据层与静态资料

- 文献、编目、研究词、核验、授权、操作、会话和额度以 public schema 中的业务表为准。
- atlas_public_keyword_evidence 是已发布资料关系的查询视图。主题、地区和共现结果由文献、研究词关系和后端映射计算。
- 八处矿区的企业经营档案来自项目中带公开来源的 siteDossiers.ts。定位、地形、覆盖、道路、版画与水彩纹理由地图资源提供。详细来源见已有 Geography Notices。

## 关系字段与用途

### `documents`

正式馆藏及草稿、已撤回和归档卷宗。每份资料的当前文献和来源版次。

| 字段 | PostgreSQL 类型 | 非空 | 默认值 | 标识序列 |
| --- | --- | --- | --- | --- |
| `id` | text | 是 | — | — |
| `title` | text | 是 | — | — |
| `source_name` | text | 是 | — | — |
| `source_url` | text | 是 | — | — |
| `source_type` | text | 是 | — | — |
| `region` | text | 是 | — | — |
| `category` | text | 是 | — | — |
| `publish_date` | date | 否 | — | — |
| `collected_at` | timestamp with time zone | 是 | — | — |
| `summary` | text | 是 | — | — |
| `excerpt` | text | 是 | — | — |
| `analysis` | text | 是 | — | — |
| `status` | text | 是 | — | — |
| `legacy_id` | integer | 否 | — | — |
| `updated_at` | timestamp with time zone | 是 | now() | — |
| `topic` | text | 否 | — | — |
| `evidence_locator` | text | 是 | ''::text | — |
| `evidence_source_url` | text | 否 | — | — |
| `original_title` | text | 是 | ''::text | — |
| `revision` | integer | 是 | 1 | — |
| `source_revision` | integer | 是 | 1 | — |
| `ai_evidence_changed` | boolean | 是 | false | — |

- `documents_legacy_id_key`，UNIQUE (legacy_id)。
- `documents_pkey`，PRIMARY KEY (id)。
- `documents_source_url_key`，UNIQUE (source_url)。

### `document_audit`

按时间保存管理操作和前后文献快照。角色动作含核验后编目、授权、发布、撤回和归档。

| 字段 | PostgreSQL 类型 | 非空 | 默认值 | 标识序列 |
| --- | --- | --- | --- | --- |
| `id` | bigint | 是 | — | Always |
| `document_id` | text | 是 | — | — |
| `action` | text | 是 | — | — |
| `before_document` | jsonb | 否 | — | — |
| `after_document` | jsonb | 是 | — | — |
| `created_at` | timestamp with time zone | 是 | now() | — |

- `document_audit_document_id_fkey`，FOREIGN KEY (document_id) REFERENCES documents(id)。
- `document_audit_pkey`，PRIMARY KEY (id)。

### `document_source_checks`

按文献和来源版次保存核验状态、依据和时间。

| 字段 | PostgreSQL 类型 | 非空 | 默认值 | 标识序列 |
| --- | --- | --- | --- | --- |
| `id` | bigint | 是 | — | Always |
| `document_id` | text | 是 | — | — |
| `source_revision` | integer | 是 | — | — |
| `state` | text | 是 | — | — |
| `basis` | text | 是 | — | — |
| `checked_at` | timestamp with time zone | 是 | now() | — |

- `document_source_checks_document_id_fkey`，FOREIGN KEY (document_id) REFERENCES documents(id) ON DELETE CASCADE。
- `document_source_checks_pkey`，PRIMARY KEY (id)。

### `document_ai_authorizations`

按文献及来源指纹记录许可和撤销。includes_reviewed_index 表示历史课程范围。

| 字段 | PostgreSQL 类型 | 非空 | 默认值 | 标识序列 |
| --- | --- | --- | --- | --- |
| `id` | bigint | 是 | — | Always |
| `document_id` | text | 是 | — | — |
| `source_revision` | integer | 是 | — | — |
| `decision` | text | 是 | — | — |
| `basis` | text | 是 | — | — |
| `includes_reviewed_index` | boolean | 是 | false | — |
| `decided_at` | timestamp with time zone | 是 | now() | — |

- `document_ai_authorizations_document_id_fkey`，FOREIGN KEY (document_id) REFERENCES documents(id) ON DELETE CASCADE。
- `document_ai_authorizations_pkey`，PRIMARY KEY (id)。

### `atlas_research_records`

文献对应的人工编目与研究记录。

| 字段 | PostgreSQL 类型 | 非空 | 默认值 | 标识序列 |
| --- | --- | --- | --- | --- |
| `document_id` | text | 是 | — | — |
| `matched_legacy_id` | integer | 否 | — | — |
| `matched_source_url` | text | 是 | — | — |
| `matched_publish_date` | date | 否 | — | — |
| `business_stage` | text | 否 | — | — |

- `atlas_research_records_document_id_fkey`，FOREIGN KEY (document_id) REFERENCES documents(id) ON DELETE CASCADE。
- `atlas_research_records_pkey`，PRIMARY KEY (document_id)。

### `atlas_keyword_evidence`

文献与研究词的关联及其原句、定位和可追溯来源。

| 字段 | PostgreSQL 类型 | 非空 | 默认值 | 标识序列 |
| --- | --- | --- | --- | --- |
| `document_id` | text | 是 | — | — |
| `term` | text | 是 | — | — |
| `kind` | text | 是 | — | — |
| `basis` | text | 是 | — | — |
| `source_url` | text | 是 | — | — |
| `locator` | text | 是 | — | — |

- `atlas_keyword_evidence_document_id_fkey`，FOREIGN KEY (document_id) REFERENCES atlas_research_records(document_id) ON DELETE CASCADE。
- `atlas_keyword_evidence_pkey`，PRIMARY KEY (document_id, term)。

### `atlas_public_keyword_evidence`

查询公开已发布有效研究词的派生视图。

| 字段 | PostgreSQL 类型 | 非空 | 默认值 | 标识序列 |
| --- | --- | --- | --- | --- |
| `document_id` | text | 否 | — | — |
| `term` | text | 否 | — | — |
| `kind` | text | 否 | — | — |
| `basis` | text | 否 | — | — |
| `source_url` | text | 否 | — | — |
| `locator` | text | 否 | — | — |
| `business_stage` | text | 否 | — | — |

### `atlas_course_risk`

既有课程风险摘要。字段含证据范围，作为研究标签展示。

| 字段 | PostgreSQL 类型 | 非空 | 默认值 | 标识序列 |
| --- | --- | --- | --- | --- |
| `document_id` | text | 是 | — | — |
| `legacy_id` | integer | 是 | — | — |
| `source_revision` | text | 是 | — | — |
| `matched_source_url` | text | 是 | — | — |
| `matched_publish_date` | date | 否 | — | — |
| `original_region` | text | 是 | — | — |
| `original_country` | text | 是 | — | — |
| `original_source_url` | text | 是 | — | — |
| `original_publish_date` | date | 否 | — | — |
| `level` | text | 是 | — | — |
| `rationale` | text | 是 | — | — |
| `legal` | integer | 是 | — | — |
| `financial` | integer | 是 | — | — |
| `operational` | integer | 是 | — | — |
| `reputation` | integer | 是 | — | — |
| `score` | integer | 是 | — | — |

- `atlas_course_risk_document_id_fkey`，FOREIGN KEY (document_id) REFERENCES documents(id) ON DELETE CASCADE。
- `atlas_course_risk_legacy_id_key`，UNIQUE (legacy_id)。
- `atlas_course_risk_pkey`，PRIMARY KEY (document_id)。

### `admin_sessions`

有效期和后端会话哈希。只读交付角色仅可查询 expires_at。

| 字段 | PostgreSQL 类型 | 非空 | 默认值 | 标识序列 |
| --- | --- | --- | --- | --- |
| `token_hash` | text | 是 | — | — |
| `expires_at` | timestamp with time zone | 是 | — | — |

- `admin_sessions_pkey`，PRIMARY KEY (token_hash)。

### `lens_calls`

UTC 用量账本，记录活动、模型和 token 计数。只读角色不能取客户端哈希。

| 字段 | PostgreSQL 类型 | 非空 | 默认值 | 标识序列 |
| --- | --- | --- | --- | --- |
| `id` | bigint | 是 | — | Always |
| `started_at` | timestamp with time zone | 否 | clock_timestamp() | — |
| `client_hash` | text | 否 | — | — |
| `active` | boolean | 是 | true | — |
| `model` | text | 否 | — | — |
| `input_tokens` | bigint | 否 | — | — |
| `output_tokens` | bigint | 否 | — | — |
| `total_tokens` | bigint | 否 | — | — |
| `legacy_key` | text | 否 | — | — |

- `lens_calls_legacy_key_key`，UNIQUE (legacy_key)。
- `lens_calls_pkey`，PRIMARY KEY (id)。

### `schema_migrations`

已应用迁移文件及时间。

| 字段 | PostgreSQL 类型 | 非空 | 默认值 | 标识序列 |
| --- | --- | --- | --- | --- |
| `filename` | text | 是 | — | — |
| `applied_at` | timestamp with time zone | 是 | now() | — |

- `schema_migrations_pkey`，PRIMARY KEY (filename)。
