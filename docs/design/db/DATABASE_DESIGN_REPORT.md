# 辰光 Agent 平台 · 数据库设计报告

| 项目 | 内容 |
|---|---|
| 文档版本 | V1.0 |
| 编写日期 | 2026-12-21 |
| 设计依据 | `docs/prd/PROJECT_SPEC_V3.md`、`docs/design/plans/architecture-plan.md`、`database-design-plan.md`、`docs/design/ui/` |
| 代码基线 | `src/core/base_model.py`、`src/modules/*/model.py`（15 张表） |
| 关系型数据库 | 生产：MySQL 8.0+（docker compose 使用 8.4）；开发：SQLite |
| NoSQL 数据库 | Redis |
| 交付目录 | `docs/design/db/` |

## 1. 交付物清单

| 文件 | 说明 |
|---|---|
| `script.sql` | 数据库与 15 张表的建表脚本（MySQL 8.0，InnoDB / utf8mb4，含主键、外键、唯一约束、索引与级联语义） |
| `init_data.sql` | 初始化数据脚本：46 个权限码、内置角色（admin / operator）与授权、内置 admin 用户、演示业务数据 |
| `DATABASE_DESIGN_REPORT.md` | 本报告：选型、概念/物理模型、数据字典、Redis 设计、索引与安全策略 |
| `conceptual_er_model.html` | 概念数据模型（ER Diagram）HTML/SVG 源文件（`diagram-design` 生成） |
| `conceptual_er_model.png` | 概念 ER 图高清 PNG（2960×2600，居中显示） |
| `physical_er_model.html` | 物理数据模型（ER Diagram）HTML/SVG 源文件 |
| `physical_er_model.png` | 物理 ER 图高清 PNG（4000×3360，居中显示） |

> ER 图采用 `diagram-design` 技能的 ER / Database Schema 规范绘制，配合项目淡蓝科技视觉体系（paper `#F4F8FC`、ink `#0E2238`、accent `#1E6FE0`，系统字体离线渲染）。`self_check.py --offline` 与 `verify_geometry.py` 均通过（0 findings）。**说明**：图表配色采用与项目 UI 一致的淡蓝自定义皮肤（非 `diagram-design` 默认暖色）；如需完全沿用默认预设可再行导出。

---

## 2. 设计范围与目标

本期数据库设计覆盖辰光 Agent 平台全部 **15 张关系表**：

- **RBAC 权限域（5 张）**：`users`、`roles`、`permissions`、`user_roles`、`role_permissions`
- **模型与供应商域（2 张）**：`model_providers`、`models`
- **Prompt 域（2 张）**：`prompts`、`prompt_versions`
- **知识库域（3 张）**：`knowledge_bases`、`documents`、`segments`
- **工具与 Agent 域（3 张）**：`tools`、`agents`、`agent_versions`

设计目标：

1. 与现有 ORM（SQLAlchemy 2.0 async）字段、长度、可空、默认值、`ondelete` 语义保持一致，不发明表与字段。
2. 满足 RBAC 需求：9 个模块 46 个权限码、`admin` 46 项、`operator` 10 项只读、超管豁免、权限变更即时生效（无需权限缓存表）。
3. 生产使用 MySQL 8.0；当前开发阶段使用 SQLite（通过 SQLAlchemy/Alembic 自动生成同等结构），上线平滑切换。
4. Redis 仅承担缓存/临时状态（验证码等），不复制关系型业务数据；不新增 refresh token 表（无状态 JWT）。
5. 提供清晰的概念模型与物理模型 ER 图，以及可直接执行的建表、初始化 SQL 脚本。

**本期不变更声明**：V3 PRD 与数据库设计均确认本次不新增/修改业务表结构；仅新增 46 个具体权限码种子、角色授权与存量库幂等增量同步（只增不删，保留旧通配 `agent:*` 等与 `user:update`、`role:assign` 历史行）。

---

## 3. 数据库选型与总体架构

### 3.1 关系型数据库（MySQL 8.0+ · 生产）

- **产品**：MySQL 8.0+（本地 `docker/docker-compose.yaml` 使用 `mysql:8.4`，DDL 完全兼容）（InnoDB 引擎，`utf8mb4` 字符集，`utf8mb4_0900_ai_ci` 排序规则）。
- **主键策略**：代理主键 `BIGINT AUTO_INCREMENT`；关联表使用复合主键。
- **时间字段**：`DATETIME`，`created_at` 默认 `CURRENT_TIMESTAMP`，`updated_at` 默认 `CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP`。
- **布尔字段**：`TINYINT(1)`（0/1），对应 SQLAlchemy `Boolean`。
- **JSON 字段**：`prompts.tags`、`prompts.variables`、`tools.config`、`tools.function_definition`、`agents.config`、`agent_versions.config` 使用原生 `JSON` 类型；MySQL 8.0 支持 JSON 校验与函数索引。
- **外键约束**：全部启用并显式声明 `ON DELETE CASCADE` / `SET NULL`，与 ORM `ForeignKey(..., ondelete=...)` 一致。
- **连接串示例**：`mysql+asyncmy://user:password@host:3306/chenguang_agent?charset=utf8mb4`。
- **库名说明**：本设计统一使用库名 `chenguang_agent`；若部署沿用 `.env.example` 中的 `DB_NAME=chenguang`，上线前请将 `.env` 与脚本库名统一（二选一）。

### 3.2 开发阶段 SQLite（当前本地默认）

- 当前代码 `src/core/config.py` 使用 `sqlite+aiosqlite:///./chenguang.db`；由 SQLAlchemy/Alembic 创建同等结构。
- SQLite 作为开发期数据库，**无需手工执行 `script.sql`**（`script.sql` 为 MySQL 生产 DDL）；如需在 SQLite 中等价建表，使用项目迁移流程 `alembic upgrade head` 或 `bootstrap_db.py`。
- 上线切换 MySQL 时：执行 `script.sql` 建库建表 → 执行 `init_data.sql` 初始化 RBAC 与可选演示数据 → 将 `.env` 中 `DATABASE_URL`/数据库配置切到 MySQL 并运行 Alembic 版本校验。

### 3.3 NoSQL 数据库（Redis）

- 用于**临时状态与高频缓存**：图形验证码（当前已使用）、后续可选用于权限/用户信息缓存与 API 限流计数。
- 不存储需强一致和事务保证的业务实体（用户、角色、权限、Agent 等以 MySQL/SQLite 为准）。
- 开发期使用 fakeredis（内存实现，接口与 Redis 一致），生产切换真实 Redis。缓存键空间设计见第 8 节。

### 3.4 MySQL ↔ SQLite 类型映射

| ORM（SQLAlchemy） | MySQL 物理类型 | SQLite 开发映射 | 说明 |
|---|---|---|---|
| `BigInteger` PK | `BIGINT AUTO_INCREMENT` | `INTEGER PRIMARY KEY AUTOINCREMENT` | `with_variant(Integer, "sqlite")` |
| `BigInteger` / 外键 | `BIGINT` | `INTEGER` | 外键列同主键 |
| `String(n)` | `VARCHAR(n)` | `VARCHAR(n)` | 长度一致 |
| `Text` | `TEXT` | `TEXT` | 长文本/JSON 说明字段 |
| `Boolean` | `TINYINT(1)` | `INTEGER`（0/1） | 应用层布尔转换 |
| `Integer` | `INT` | `INTEGER` | 计数、延迟等 |
| `Numeric(10,6)` / `Numeric(5,2)` | `DECIMAL(10,6)` / `DECIMAL(5,2)` | `NUMERIC`（亲和为 REAL） | 价格、成功率；Python `Decimal` 处理 |
| `Float` | `FLOAT` | `REAL` | `similarity_threshold` |
| `DateTime` | `DATETIME` | `DATETIME`（TEXT 存储，ISO8601） | 时间戳；`server_default=now()` |
| `JSON` | `JSON` | `JSON`（TEXT 亲和） | tags / variables / config / function_definition |

### 3.5 逻辑架构

```
                     ┌─────────────────────────────┐
   React PC 前端 ───▶│ FastAPI + SQLAlchemy Async   │
                     └──────────────┬──────────────┘
              ┌─────────────────────┼────────────────────────┐
              ▼                     ▼                        ▼
     ┌────────────────┐    ┌────────────────┐      ┌─────────────────┐
     │ MySQL 8.0      │    │ Redis          │      │ MinIO（可选）    │
     │ 15 张业务/权限表 │    │ 验证码/缓存/限流 │      │ 知识库文档对象存储 │
     │ 生产：持久化事实源│    │ 临时状态（TTL）  │      │ documents.minio_path │
     └────────────────┘    └────────────────┘      └─────────────────┘
              ▲
              │ 开发阶段：SQLite（SQLAlchemy 生成同等结构）+ fakeredis
```

---

## 4. 数据库设计规范

- **命名**：表名与列名使用小写蛇形（`snake_case`），主键统一 `id`；外键 `<实体>_id`；关联表 `a_b` 形式；索引前缀 `idx_`、唯一索引 `uq_`、外键约束 `fk_`。
- **主键**：实体表统一 `BIGINT` 自增；关联表采用复合主键天然防重。
- **审计字段**：13 个实体表统一 `created_at` / `updated_at`；两张关联表不设审计字段。`created_by` / `uploaded_by` / `published_by` 为**用户名快照（VARCHAR(100)）**而非外键，避免用户删除/改名导致历史记录失效（符合 PRD / ORM 现状）。
- **外键与级联**：
  - `ON DELETE CASCADE`：`user_roles(users, roles)`、`role_permissions(roles, permissions)`、`models -> model_providers`、`prompt_versions -> prompts`、`documents -> knowledge_bases`、`segments -> knowledge_bases`、`segments -> documents`、`agent_versions -> agents`。
  - `ON DELETE SET NULL`：`agents.model_id -> models.id`（模型删除后 Agent 保留，模型置空）。
- **唯一约束**：`users.username`、`users.email`、`roles.code`、`permissions.code`、`models.model_id`、`tools.name`。
- **无软删除字段**：现有模型未设计 `deleted_at`/`is_deleted`；业务删除即物理删除（或由业务层判断），与代码一致。若后续需要审计回收站，应另立变更单。
- **字符集**：MySQL 统一 `utf8mb4`（支持中文与 Emoji）；排序规则 `utf8mb4_0900_ai_ci`。
- **默认值说明**：`script.sql` 为多数列补充了数据库级 `DEFAULT`，而现有 ORM 主要用于 Python 侧 `default=`（`server_default` 仅用于 `created_at` / `updated_at`）。二者在业务语义上等价；后续若在 MySQL 上使用 Alembic autogenerate，可按需将 ORM 列改为 `server_default` 或在迁移中忽略默认值差异。

---

## 5. 概念数据模型（Conceptual Data Model）

概念模型从业务域抽取 13 个核心实体，重点描述实体与基数关系，不绑定物理类型细节。

![概念数据模型 ER Diagram](./conceptual_er_model.png)

### 5.1 实体与职责

| 实体 | 所属域 | 职责与核心属性 |
|---|---|---|
| User（用户） | RBAC | 平台账号；用户名、邮箱、密码哈希、启用状态、是否超管、最后登录 |
| Role（角色） | RBAC | 权限集合；角色编码、名称、描述 |
| Permission（权限） | RBAC | 操作级权限码 `<模块>:<动作>`（46 项）；编码、名称、描述 |
| ModelProvider（模型供应商） | 模型 | 供应商类型、连接状态、API 端点与密钥 |
| LLMModel（大语言模型） | 模型 | 模型标识、上下文窗口、能力标签、价格、是否默认 |
| Agent（Agent） | Agent | Agent 名称、类型、状态、关联模型、运行统计、当前版本与配置（JSON） |
| AgentVersion（Agent 版本） | Agent | 发布快照：版本号、配置快照、变更说明、发布人、发布时间 |
| Tool（工具） | 工具 | 工具名称、类型（builtin/http_api/custom_function）、配置与 Function Calling 定义 |
| Prompt（Prompt 模板） | Prompt | 名称、分类、标签、正文、变量定义、版本、状态 |
| PromptVersion（Prompt 版本） | Prompt | Prompt 版本快照：版本号、内容、变更说明、发布人 |
| KnowledgeBase（知识库） | 知识库 | 名称、状态、Embedding 模型、分段策略与检索策略 |
| Document（文档） | 知识库 | 所属知识库、文件名/类型/大小、MinIO 路径、处理状态与分段数 |
| Segment（文档分段） | 知识库 | 所属知识库与文档、位置序号、分段内容、字数/Token/命中次数 |

### 5.2 实体关系与基数

| 关系 | 基数 | 说明 / 实现 |
|---|---|---|
| User — Role | M : N | 通过 `user_roles` 关联，一个用户可拥有多个角色 |
| Role — Permission | M : N | 通过 `role_permissions` 关联；用户有效权限 = 角色权限并集 |
| ModelProvider — LLMModel | 1 : N | 一个供应商提供多个模型；模型删除不影响供应商，供应商删除级联删除模型 |
| LLMModel — Agent | 1 : N（Agent 可空） | 一个模型可被多个 Agent 引用；模型删除后 `agents.model_id` 置空（SET NULL） |
| Agent — AgentVersion | 1 : N | 一个 Agent 拥有多个版本快照；删除 Agent 级联删除其版本 |
| Prompt — PromptVersion | 1 : N | 一个 Prompt 拥有多个版本；删除 Prompt 级联删除版本 |
| KnowledgeBase — Document | 1 : N | 一个知识库包含多个文档；删除知识库级联删除文档 |
| KnowledgeBase — Segment | 1 : N | 一个知识库包含多个分段；删除知识库级联删除分段 |
| Document — Segment | 1 : N | 一篇文档切分为多个分段；删除文档级联删除分段 |
| Tool | 独立 | 当前无外键关联，供 Agent 配置以名称/定义引用 |

### 5.3 概念模型规则

- 权限码全小写 `<模块>:<动作>`，共 9 模块 46 码；支持 `模块:*` 通配匹配（存量的 `agent:*` 等）与 `is_superuser` 豁免。
- 用户权限通过每次请求读库计算（`users → user_roles → roles → role_permissions → permissions`），不写入 JWT、不落冗余权限字段，保证即时生效。
- `refresh_token` 为无状态 JWT，不建立实体/表；Redis 也不持久化 token（不做服务端登出/黑名单）。
- **智能助手**本期仅占位，无数据实体、无表、无迁移；后续预留 `assistant:*` 权限命名空间。

---

## 6. 物理数据模型（Physical Data Model）

物理模型对应 `script.sql` 中 15 张 MySQL 表，展示列名、SQL 类型、主键/外键/唯一约束及表间引用动作。

![物理数据模型 ER Diagram](./physical_er_model.png)

### 6.1 物理表总览

| # | 表名 | 类型 | 主键 | 外键 / 约束 | 索引 |
|---|---|---|---|---|---|
| 1 | `permissions` | 实体表（RBAC） | `id` | `uq_permissions_code(code)` | 唯一索引 code |
| 2 | `roles` | 实体表（RBAC） | `id` | `uq_roles_code(code)` | 唯一索引 code |
| 3 | `users` | 实体表（RBAC） | `id` | `uq_users_username`、`uq_users_email` | `idx_users_username`、`idx_users_email` |
| 4 | `user_roles` | 关联表 | `(user_id, role_id)` | `user_id → users.id` CASCADE；`role_id → roles.id` CASCADE | `idx_user_roles_role_id` |
| 5 | `role_permissions` | 关联表 | `(role_id, permission_id)` | `role_id → roles.id` CASCADE；`permission_id → permissions.id` CASCADE | `idx_role_permissions_permission_id` |
| 6 | `model_providers` | 实体表（模型） | `id` | — | — |
| 7 | `models` | 实体表（模型） | `id` | `uq_models_model_id(model_id)`；`provider_id → model_providers.id` CASCADE | `idx_models_provider_id` |
| 8 | `prompts` | 实体表（Prompt） | `id` | — | `idx_prompts_category`、`idx_prompts_status` |
| 9 | `prompt_versions` | 实体表（Prompt） | `id` | `prompt_id → prompts.id` CASCADE | `idx_prompt_versions_prompt_id`、`idx_prompt_versions_current(prompt_id, is_current)` |
| 10 | `knowledge_bases` | 实体表（知识库） | `id` | — | `idx_knowledge_bases_status` |
| 11 | `documents` | 实体表（知识库） | `id` | `knowledge_base_id → knowledge_bases.id` CASCADE | `idx_documents_knowledge_base_id`、`idx_documents_status` |
| 12 | `segments` | 实体表（知识库） | `id` | `knowledge_base_id → knowledge_bases.id` CASCADE；`document_id → documents.id` CASCADE | `idx_segments_knowledge_base_id`、`idx_segments_document_position(document_id, position)` |
| 13 | `tools` | 实体表（工具） | `id` | `uq_tools_name(name)` | `idx_tools_status` |
| 14 | `agents` | 实体表（Agent） | `id` | `model_id → models.id` SET NULL | `idx_agents_model_id`、`idx_agents_status` |
| 15 | `agent_versions` | 实体表（Agent） | `id` | `agent_id → agents.id` CASCADE | `idx_agent_versions_agent_id`、`idx_agent_versions_current(agent_id, is_current)` |

> 15 张表 = 13 张实体表（继承 `BaseModel`，含 `id / created_at / updated_at`）+ 2 张关联表（复合主键，无审计字段）。

### 6.2 核心表字段字典（RBAC）

#### users

| 列名 | 类型 | 为空 | 默认 | 约束 | 说明 |
|---|---|---|---|---|---|
| id | BIGINT | N | AUTO_INCREMENT | PK | 主键 |
| username | VARCHAR(50) | N | — | UQ, INDEX | 用户名 |
| email | VARCHAR(100) | N | — | UQ, INDEX | 邮箱 |
| hashed_password | VARCHAR(255) | N | — | — | bcrypt 密码哈希 |
| is_active | TINYINT(1) | N | 1 | — | 是否启用 |
| is_superuser | TINYINT(1) | N | 0 | — | 超级管理员豁免标记 |
| last_login | DATETIME | Y | NULL | — | 最后登录时间 |
| created_at | DATETIME | N | CURRENT_TIMESTAMP | — | 创建时间 |
| updated_at | DATETIME | N | CURRENT_TIMESTAMP ON UPDATE | — | 更新时间 |

#### roles / permissions

| 表 | 列名 | 类型 | 为空 | 默认 | 约束 | 说明 |
|---|---|---|---|---|---|---|
| roles | id | BIGINT | N | AUTO_INCREMENT | PK | 主键 |
| roles | code | VARCHAR(100) | N | — | UQ | 角色编码（admin/operator/…） |
| roles | name | VARCHAR(100) | N | — | — | 角色名称 |
| roles | description | VARCHAR(200) | Y | NULL | — | 角色描述 |
| roles | created_at / updated_at | DATETIME | N | CURRENT_TIMESTAMP / ON UPDATE | — | 审计时间 |
| permissions | id | BIGINT | N | AUTO_INCREMENT | PK | 主键 |
| permissions | code | VARCHAR(100) | N | — | UQ | 权限码，如 `agent:create` |
| permissions | name | VARCHAR(100) | N | — | — | 权限名称 |
| permissions | description | VARCHAR(200) | Y | NULL | — | 权限描述 |
| permissions | created_at / updated_at | DATETIME | N | CURRENT_TIMESTAMP / ON UPDATE | — | 审计时间 |

#### user_roles / role_permissions

| 表 | 列名 | 类型 | 为空 | 约束 | 说明 |
|---|---|---|---|---|---|
| user_roles | user_id | BIGINT | N | PK, FK → users.id ON DELETE CASCADE | 用户 ID |
| user_roles | role_id | BIGINT | N | PK, FK → roles.id ON DELETE CASCADE | 角色 ID |
| role_permissions | role_id | BIGINT | N | PK, FK → roles.id ON DELETE CASCADE | 角色 ID |
| role_permissions | permission_id | BIGINT | N | PK, FK → permissions.id ON DELETE CASCADE | 权限 ID |

### 6.3 业务表字段字典（摘要）

> 完整 DDL（含注释、默认值、约束名）以 `script.sql` 为准，ER 图展示全部列与类型。

| 表 | 核心列（类型） | 关键约束与关系 |
|---|---|---|
| `model_providers` | `id` BIGINT, `name` VARCHAR(100), `type` VARCHAR(50), `status` VARCHAR(50) DEFAULT 'disconnected', `endpoint` VARCHAR(500), `api_key` TEXT NULL, `description` VARCHAR(500) NULL, 审计字段 | 1:N `models` |
| `models` | `id`, `name` VARCHAR(100), `model_id` VARCHAR(100), `provider_id` BIGINT, `capabilities` VARCHAR(500) NULL, `context_length` INT DEFAULT 4096, `status` VARCHAR(50) DEFAULT 'available', `input_price` DECIMAL(10,6), `output_price` DECIMAL(10,6), `currency` VARCHAR(10) DEFAULT 'USD', `is_default` TINYINT(1), `description` TEXT NULL, 审计字段 | `model_id` UQ；`provider_id` FK → `model_providers.id` CASCADE；1:N `agents`（SET NULL） |
| `prompts` | `id`, `name` VARCHAR(200), `description` VARCHAR(500) NULL, `category` VARCHAR(50) DEFAULT 'general', `tags` JSON NULL, `content` TEXT, `variables` JSON NULL, `version` VARCHAR(50) DEFAULT 'v0.1', `status` VARCHAR(50) DEFAULT 'draft', `created_by` VARCHAR(100) NULL, 审计字段 | 1:N `prompt_versions` CASCADE |
| `prompt_versions` | `id`, `prompt_id` BIGINT, `version` VARCHAR(50), `content` TEXT, `changelog` VARCHAR(500) NULL, `is_current` TINYINT(1) DEFAULT 0, `published_by` VARCHAR(100) NULL, `published_at` DATETIME NULL, 审计字段 | `prompt_id` FK → `prompts.id` CASCADE |
| `knowledge_bases` | `id`, `name` VARCHAR(200), `description` VARCHAR(500) NULL, `status` VARCHAR(50) DEFAULT 'empty', `document_count` INT DEFAULT 0, `segment_count` INT DEFAULT 0, `embedding_model` VARCHAR(100) DEFAULT 'text-embedding-ada-002', `chunk_method` VARCHAR(20) DEFAULT 'fixed', `chunk_size` INT DEFAULT 500, `chunk_overlap` INT DEFAULT 50, `retrieval_strategy` VARCHAR(20) DEFAULT 'hybrid', `top_k` INT DEFAULT 5, `similarity_threshold` FLOAT DEFAULT 0.7, `created_by` VARCHAR(100) NULL, 审计字段 | 1:N `documents`、1:N `segments`（均 CASCADE） |
| `documents` | `id`, `knowledge_base_id` BIGINT, `file_name` VARCHAR(500), `file_type` VARCHAR(50), `file_size` VARCHAR(50) NULL, `minio_path` VARCHAR(1000) NULL, `status` VARCHAR(50) DEFAULT 'pending', `segment_count` INT DEFAULT 0, `word_count` INT DEFAULT 0, `error_message` TEXT NULL, `uploaded_by` VARCHAR(100) NULL, `processed_at` DATETIME NULL, 审计字段 | `knowledge_base_id` FK → `knowledge_bases.id` CASCADE；1:N `segments` CASCADE |
| `segments` | `id`, `knowledge_base_id` BIGINT, `document_id` BIGINT, `position` INT, `content` TEXT, `word_count` INT DEFAULT 0, `token_count` INT DEFAULT 0, `hit_count` INT DEFAULT 0, 审计字段 | 两个 FK（`knowledge_bases.id`、`documents.id`）均 CASCADE |
| `tools` | `id`, `name` VARCHAR(200), `description` TEXT NULL, `type` VARCHAR(50), `status` VARCHAR(50) DEFAULT 'disabled', `config` JSON NULL, `function_definition` JSON NULL, `call_count_7d` INT DEFAULT 0, `success_rate` DECIMAL(5,2) DEFAULT 0, `avg_latency` INT DEFAULT 0, `created_by` VARCHAR(100) NULL, 审计字段 | `name` UQ；独立表 |
| `agents` | `id`, `name` VARCHAR(200), `description` TEXT NULL, `type` VARCHAR(50), `status` VARCHAR(50) DEFAULT 'draft', `model_id` BIGINT NULL, `config` JSON NULL, `success_rate` DECIMAL(5,2) DEFAULT 0, `call_count_7d` INT DEFAULT 0, `version` VARCHAR(50) DEFAULT 'v0.1', `created_by` VARCHAR(100) NULL, 审计字段 | `model_id` FK → `models.id` ON DELETE SET NULL；1:N `agent_versions` CASCADE |
| `agent_versions` | `id`, `agent_id` BIGINT, `version` VARCHAR(50), `config` JSON NULL, `changelog` VARCHAR(500) NULL, `is_current` TINYINT(1) DEFAULT 0, `published_by` VARCHAR(100) NULL, `published_at` DATETIME NULL, 审计字段 | `agent_id` FK → `agents.id` CASCADE |

### 6.4 状态枚举取值

| 表.字段 | 取值 |
|---|---|
| `model_providers.type` | `openai` / `anthropic` / `aliyun` / `azure` / `local` / `custom` |
| `model_providers.status` | `connected` / `disconnected` / `error` |
| `models.status` | `available` / `unavailable` / `rate_limited` |
| `prompts.status` | `draft` / `published` |
| `knowledge_bases.status` | `ready` / `indexing` / `error` / `empty` |
| `knowledge_bases.chunk_method` | `fixed` / `sentence` / `paragraph` |
| `knowledge_bases.retrieval_strategy` | `vector` / `fulltext` / `hybrid` |
| `documents.file_type` | `pdf` / `docx` / `md` / `txt` / `html` / `csv` |
| `documents.status` | `pending` / `processing` / `completed` / `failed` |
| `tools.type` | `builtin` / `http_api` / `custom_function` |
| `tools.status` | `enabled` / `disabled` / `error` |
| `agents.type` | `conversation` / `tool` / `analysis` / `creative` / `workflow` |
| `agents.status` | `active` / `inactive` / `error` / `draft` |

> 枚举当前以 `VARCHAR` 存储而非 MySQL `ENUM`（与 ORM 一致，便于扩展）；应用层/Pydantic 校验取值。

---

## 7. 索引、约束与性能设计

### 7.1 索引策略

| 索引 | 用途 |
|---|---|
| `users` 的 `username` / `email` 唯一索引 | 登录查询、唯一性校验 |
| `models.provider_id`、`prompt_versions.prompt_id`、`documents.knowledge_base_id`、`segments.document_id`、`agents.model_id`、`agent_versions.agent_id` | 外键关联查询（同时避免 InnoDB 外键无索引导致的锁表/全表扫描） |
| `prompt_versions(prompt_id, is_current)`、`agent_versions(agent_id, is_current)` | 快速定位当前版本 |
| `segments(document_id, position)` | 按文档顺序读取分段、分段预览 |
| `prompts.category` / `status`、`knowledge_bases.status`、`documents.status`、`tools.status`、`agents.status` | 列表筛选与状态过滤 |
| `role_permissions.permission_id`、`user_roles.role_id` | 关联表反向查询（按角色查用户、按权限查角色） |

> 说明：以上额外索引是在不改变 ORM 表结构前提下的物理性能优化，不影响业务语义；若后续需要严格与 Alembic 自动生成一致，可将索引同步进迁移脚本。

### 7.2 查询与访问模式建议

- 权限校验：`users` → `user_roles` → `roles` → `role_permissions` → `permissions`，角色与权限使用 `selectin` 预加载；权限量级小（46 项），每次请求读库可接受。
- 列表页统一采用 `LIMIT/OFFSET` 分页 + 关键字模糊查询（`LIKE '%keyword%'`）；数据量增长后可评估前缀索引/全文索引（MySQL `FULLTEXT` 或外部向量库）。
- JSON 字段（`config`、`variables`、`tags`、`function_definition`）避免作为高频过滤条件；若需按 JSON 内部字段筛选，使用 MySQL 8 生成列 + 索引。
- 级联删除：删除知识库将级联删除文档与分段（数据量可能较大），应用层建议异步/分批清理或先软标记；当前设计遵循 ORM 的 `ondelete="CASCADE"` 语义。
- 不使用 `SELECT *`；查询列表按需选择列，避免 `content` / `config` 大字段拖慢列表查询。
- 冗余索引说明：`prompt_versions` / `agent_versions` 的复合索引 `(…, is_current)` 已包含前导外键列，单列外键索引可按需删除以降低写开销（当前为与 ORM 外键索引习惯保持一致而保留）。

---

## 8. Redis（NoSQL）数据设计

Redis 在平台中承担**临时状态与缓存**，不承载业务事实数据。开发环境用 fakeredis 模拟；生产配置真实 Redis（默认 DB 0）。

### 8.1 键空间与数据结构

| Key 模式 | 数据类型 | TTL | 写入时机 | 读取/删除时机 | 说明 |
|---|---|---|---|---|---|
| `captcha:{uuid}` | String | 300 秒（5 分钟） | `GET /api/v1/captcha` 生成 4 位验证码后 `SET key code EX 300` | 登录/验证码校验时读取；校验成功后立即 `DEL`（一次性使用）；不存在/过期返回业务码 10001，不匹配返回 10002 | 当前已实现；key 为 `captcha:` + UUID |
| `cache:auth:user:{user_id}` | Hash 或 JSON String（可选扩展） | 60–300 秒 | 登录后或 `/auth/me` 查询用户/角色/权限结果时（可选缓存） | 角色/权限/用户发生变更时主动删除；未命中回源数据库 | 规划扩展；**注意**：权限变更需即时生效（PRD FR-RBAC-01），若启用缓存必须在角色/权限/用户变更接口中同步失效对应 key |
| `rate:api_key:{key_id}:{window}` | String（INCR）或滑动窗口 ZSET | 窗口长度（如 60 秒） | API Key 调用鉴权时计数 | 达到限流阈值拒绝请求 | 规划扩展（对应系统管理 API 密钥页面；本期后端未实现，先占位设计） |
| `lock:kb:reindex:{kb_id}` | String（SET NX EX） | 与任务超时相当 | 触发知识库重建索引/文档处理任务时 | 任务结束释放 | 规划扩展，防止同一知识库并发重建 |

### 8.2 设计说明

- **验证码**：现存代码 `CaptchaService` 使用 `captcha:{uuid}` 存 4 位随机码（将 0/1/5 替换为 O/I/S），`EX 300`，校验成功 `DEL`；Redis 不可用时登录验证码功能降级（应用仍可基于数据库运行）。
- **不使用 Redis 保存 refresh token**：PRD 选择方案 2（无状态 JWT + 无服务端登出/黑名单），因此不设 token 黑名单键；退出登录由前端清除本地令牌完成。
- **淘汰策略**：建议生产 Redis 使用 `volatile-lru` 或 `allkeys-lru`（验证码等键均有 TTL）；关闭 `FLUSHALL` 类危险命令或在 ACL 中限制；启用密码认证（`REDIS_PASSWORD`）与内网访问。
- **持久化**：缓存/验证码可容忍丢失，可仅开启 RDB 快照或关闭持久化；若未来将限流/锁状态用于关键路径，再评估 AOF。
- **一致性边界**：所有需要事务与强一致的业务数据以 MySQL/SQLite 为准；Redis 仅做缓存加速，缓存失效时回源数据库，不允许出现"只在 Redis 存在"的业务实体。

---

## 9. 初始化数据与存量升级

### 9.1 全新数据库初始化（`init_data.sql`）

1. 执行 `script.sql` 创建 `chenguang_agent` 数据库与 15 张表。
2. 执行 `init_data.sql`：
   - 46 个权限码（9 模块，id 1–46，与 PRD V3 §5.2（V2 编号 4.2.2）逐字一致）；
   - 角色：`admin`（管理员，id=1）、`operator`（运营人员，id=2）；
   - 内置用户：`admin` / 密码 `123456`（bcrypt 哈希），`is_superuser=1`；
   - 授权：`admin` 角色 46 项全部权限；`operator` 角色 10 项只读权限（`user:list`、`role:list`、`permission:list`、`provider:list`、`model:list`、`prompt:list`、`knowledge:list`、`tool:list`、`agent:list`、`agent:read`）；`admin` 用户绑定 `admin` 角色；
   - 可选演示业务数据（供应商/模型/Prompt/知识库/文档/分段/工具/Agent 与版本）。

### 9.2 存量数据库同步规则（只增不删、幂等）

开发期的 `init_data.py` 仅在用户表为空时执行；已有数据库（如 SQLite `chenguang.db` 中已有 12 条旧权限，包括 5 个通配权限与 `user:update`、`role:assign`）需要增量同步：

1. 补充缺失的 46 个规范权限码（按 `permissions.code` 判重，缺失才插入）。
2. 为内置 `admin` 角色补齐 46 个规范权限的关联（`INSERT IGNORE` / `NOT EXISTS`，不删除已有授权）。
3. 为内置 `operator` 角色补齐 10 个只读权限关联（只增不删，保留管理员额外授予的权限）。
4. 不删除任何既有权限行、角色授权或用户角色绑定：旧通配 `agent:*`、`model:*`、`prompt:*`、`knowledge:*`、`tool:*` 与 `user:update`、`role:assign` 保留；通配权限在授权判定中继续有效。
5. 不修改自定义角色与用户；重复执行结果一致（幂等），不产生重复行。
6. 全新种子不创建旧通配/遗留权限；管理员可在权限管理中手动清理历史未使用权限。

> 存量升级若用 SQL 实现（MySQL 示例）：
> `INSERT INTO permissions (code, name, description) SELECT * FROM (VALUES ...) AS v ... WHERE NOT EXISTS (SELECT 1 FROM permissions p WHERE p.code = v.code);`
> 再用 `INSERT IGNORE INTO role_permissions (role_id, permission_id) SELECT r.id, p.id FROM roles r JOIN permissions p ON p.code IN (...) WHERE r.code = 'admin'`（operator 同理）。具体迁移脚本由实现阶段落地，须遵循只增不删原则。

### 9.3 演示账号与安全提示

- 演示账号 `admin / 123456` 仅用于本地演示，生产部署必须修改密码/替换初始化数据。
- `init_data.sql` 中 `api_key` 为演示占位符（`sk-demo-*`），真实密钥应在部署后通过管理后台配置并加密存储。

---

## 10. 安全、备份与迁移

- **权限最小化**：应用连接 MySQL 使用业务账号（仅授予 `SELECT/INSERT/UPDATE/DELETE/REFERENCES` 等必要权限），避免使用 root；变更 DDL 由 DBA/迁移账号执行。
- **敏感字段**：`users.hashed_password` 仅存 bcrypt 哈希；`model_providers.api_key` 字段注释要求加密存储（当前原型为明文占位，生产应在应用层加密后再入库）；日志中不得打印密码、JWT 与验证码。
- **备份策略**：生产 MySQL 每日全量逻辑/物理备份 + binlog 增量；上线前执行恢复演练；备份文件加密存储。
- **迁移流程**：开发/SQLite 使用 Alembic 生成与执行迁移；上线切换 MySQL 时以 `script.sql` 基准建表并核对 Alembic 版本表；后续字段变更全部通过 Alembic 迁移脚本提交，禁止手工改生产表结构。
- **字符与排序**：统一 `utf8mb4`，避免 emoji/生僻字插入失败。
- **事务边界**：RBAC 授权变更（角色权限、用户角色）在单事务内完成；知识库文档处理等长任务避免长事务占用连接。

---

## 11. 验收与核对

| 检查项 | 结果 |
|---|---|
| 表数量 | 15 张（13 张实体表 + 2 张关联表），与 ORM 模块一致 |
| 权限种子 | 46 个权限码，9 个模块分布 4/5/4/5/4/6/6/5/7 |
| 角色默认授权 | `admin` = 46 项；`operator` = 10 项（6 个业务 `:list` + `agent:read` + 3 个系统 `:list`） |
| 外键级联 | 全部 CASCADE 除 `agents.model_id → models.id` 为 SET NULL |
| 数据库选型 | 生产 MySQL 8.0；开发 SQLite（类型映射见 §3.4）；NoSQL Redis（键空间见 §8） |
| 概念 ER 图 | `conceptual_er_model.png`（2960×2600，13 实体），居中显示 |
| 物理 ER 图 | `physical_er_model.png`（4000×3360，15 表、列级类型与 PK/FK/UQ，含 NULL 标注），居中显示 |
| 图表校验 | `diagram-design` 的 `self_check.py --offline` 与 `verify_geometry.py` 均通过（0 findings） |
| 初始化脚本 | `init_data.sql` 包含 RBAC 必需数据与演示数据；可只执行 RBAC 部分 |

---

## 12. 后续演进建议

1. **权限缓存**：若后续 `/auth/me` 与权限校验压力增大，引入 Redis 缓存用户有效权限，须在角色/用户/权限变更处同步失效，保持"即时生效"。
2. **审计与软删除**：当前无审计日志表与软删除字段；后续审计日志模块上线时新增 `audit_logs` 表（不可变追加），并按需为关键业务表评估 `deleted_at`。
3. **向量检索**：当前知识库分段仅存储文本与统计字段，向量数据由外部向量库/嵌入服务承载；后续若在 MySQL 侧实现检索，需新增向量表或扩展字段并单独评审。
4. **API Key 与限流**：系统管理 API 密钥模块后端落地时，设计 `api_keys` 表与 Redis 限流键空间（见 §8.1 规划项）。
5. **只增不删的存量同步脚本**：建议在实现阶段作为可重复执行的运维脚本/迁移任务入库，并在启动流程中可安全重复调用。
