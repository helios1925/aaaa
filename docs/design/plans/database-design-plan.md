# 数据库设计 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 为辰光 Agent 平台 + RBAC V2 产出数据库设计文档：概念模型（类图）、物理模型（ER 图）、数据字典与 RBAC 种子/存量同步规格；只产出 Markdown 设计文档，不改 ORM、不写迁移代码。

**Architecture:** 以现有 ORM 模型（`src/modules/*/model.py` + `src/core/base_model.py`）为唯一事实来源：15 张表（5 张 RBAC 表 + 10 张业务表）；其中 **13 个 ORM 实体**继承 `BaseModel`（`id` 自增主键：MySQL `BIGINT`、SQLite `INTEGER` variant，含 `created_at`、`updated_at`），**2 张关联表**（`user_roles`、`role_permissions`）为复合主键、无审计字段；RBAC 为 `User M:N Role M:N Permission` 三实体 + 两张关联表；V2 不新增表/字段，仅补充 46 个权限码种子与存量幂等同步规格。图表使用 Mermaid `classDiagram` 与 `erDiagram`，输出目录 `docs/design/database/`。

**Tech Stack:** 设计文档 Markdown + Mermaid；目标数据库 SQLite（本地默认，`sqlite+aiosqlite:///./chenguang.db`）与 MySQL（可选，`mysql+asyncmy://...`）；ORM 为 SQLAlchemy 2.0 async；迁移工具 Alembic（本期无结构迁移）。

**Spec:** `docs/prd/PROJECT_SPEC_V2.md`

## Global Constraints

- **只写文档，不编写代码**；不改动 `src/modules/*/model.py`、`alembic/`、`init_data.py` 等任何源码。
- 表与字段必须与现有 ORM 完全一致，不得发明新表、新字段；V2 明确「数据库表结构本期无需变更」。
- 统一约定：13 个继承 `BaseModel` 的实体表主键为 `id`（`BIGINT`，SQLite variant `INTEGER` 自增），并含审计字段 `created_at`、`updated_at`（`DATETIME`，`server_default=now()`，`updated_at` 随更新刷新）；`user_roles`、`role_permissions` 两张关联表只有复合主键 `(user_id, role_id)` / `(role_id, permission_id)`，无 `id`/`created_at`/`updated_at`；金额/比率用 `NUMERIC`；JSON 字段使用 `JSON` 类型。
- 各任务步骤不单独执行 `git commit`；全部产物完成后统一按项目规则触发 `rongchuang-review-commit-push`（双审查体并行审核 → 用户指定 commit 消息 → 仅提交本次产物 → push 到 `github` 远程）。
- RBAC 事实：9 个模块 46 个权限码（格式 `<模块>:<动作>`）；有效权限 = 用户全部角色权限并集；支持 `模块:*` 通配与 `users.is_superuser` 豁免；权限校验每次请求读库、即时生效。权限码全表以 PRD 4.2.2 为准，不在文档里增删改码。
- 种子规则：全新库种 46 个具体权限码；`admin` 角色全部 46 项；`operator` 角色 = 业务只读（provider/model/prompt/knowledge/tool/agent 的 `:list`，agent 另含 `:read`）+ `user:list`、`role:list`、`permission:list`（共 10 个）；内置 `admin` 用户 `is_superuser=true` 且绑定 `admin` 角色。存量库同步**只增不删、幂等**：保留旧通配（`agent:*` 等）与遗留权限行，只补 46 码；admin 补齐 46 码；operator 增量补默认只读；不动自定义角色与用户；全新种子不创建旧通配/遗留权限。
- 智能助手本期无表、无字段、无迁移。
- 所有文档使用中文；Mermaid 图必须用 ```mermaid 代码块包裹。

## Review Focus

- ORM 与设计文档字段漂移（字段名、长度、可空、默认值、外键 ondelete 写错）：由每个 ER 任务的逐表核对步骤对照 `src/modules/*/model.py` 校验。
- 关联表复合主键/级联删除语义写错（`user_roles`、`role_permissions` 为复合主键 + `ON DELETE CASCADE`）：由 Task 2 的关联表校验步骤覆盖。
- 权限种子数量或角色默认权限与 PRD 不一致（应 46 码、operator 10 码）：由 Task 5 的计数与集合校验覆盖。
- 存量升级规则被误写成「删除旧权限」或「重置 operator 权限」：由 Task 5 的规则核对步骤逐条检查。
- 误为智能助手/refresh token 设计新表或新字段：由 Task 4 的「非目标核对」与 Task 5 的全局核对步骤排除。

---

### Task 1: 概念模型（类图）

**Files:**
- Create: `docs/design/database/conceptual-model.md`

**Interfaces:**
- Consumes: `docs/prd/PROJECT_SPEC_V2.md` 第 3、4.2、6 节；`src/modules/*/model.py` 的类清单与关系
- Produces: `docs/design/database/conceptual-model.md`（实体清单、Mermaid classDiagram、实体关系与业务规则说明；Task 3/4 以实体关系为准）

- [ ] **Step 1: 写实体清单**

列出 13 个业务/权限实体及其职责：`User`、`Role`、`Permission`（RBAC）；`ModelProvider`、`LLMModel`、`Prompt`、`PromptVersion`、`KnowledgeBase`、`Document`、`Segment`、`Tool`、`Agent`、`AgentVersion`。每个实体列出核心属性（领域含义级别，不用写全字段类型）与所属模块。同时列出 2 个关联实体 `UserRole`、`RolePermission`（多对多关联表，概念上作为关联关系表达）。

- [ ] **Step 2: 绘制 Mermaid classDiagram**

在 ```mermaid 代码块中用 `classDiagram` 画全部 13 个类及关系：`User "0..*" -- "0..*" Role : 拥有(user_roles)`、`Role "0..*" -- "0..*" Permission : 拥有(role_permissions)`、`ModelProvider "1" -- "0..*" LLMModel : 提供`、`LLMModel "0..1" -- "0..*" Agent : 被引用`、`Prompt "1" *-- "0..*" PromptVersion : 版本`、`KnowledgeBase "1" *-- "0..*" Document : 包含`、`KnowledgeBase "1" *-- "0..*" Segment : 包含`、`Document "1" *-- "0..*" Segment : 切分`、`Agent "1" *-- "0..*" AgentVersion : 版本`、`Tool` 独立（无外键关系）。类内列出核心属性（含 `User.is_superuser`、`Permission.code`、`Agent.model_id` 等关键字段）。

- [ ] **Step 3: 写业务规则与 RBAC 说明**

说明：权限码 `<模块>:<动作>` 9 模块 46 码；有效权限为角色并集；`模块:*` 通配与 `is_superuser` 豁免；权限不落库到用户表（无冗余字段）；refresh token 无状态不落表；智能助手本期无实体；`created_by`/`uploaded_by`/`published_by` 为冗余用户名快照而非外键（`String(100)`）。列出概念模型图与 PRD 范围的对应关系（哪些实体服务 RBAC 本期，哪些是既有业务基线）。

- [ ] **Step 4: 验证**

```bash
grep -c '```mermaid' docs/design/database/conceptual-model.md
grep -n "class User\|class Role\|class Permission\|is_superuser\|user_roles\|role_permissions" docs/design/database/conceptual-model.md | head -20
grep -n "智能助手\|refresh token" docs/design/database/conceptual-model.md
```
Expected: 1 个 mermaid 代码块包含 13 个类；关键类与关联齐全；RBAC 规则与「无智能助手实体/无 token 表」说明存在。

---

### Task 2: RBAC 物理模型（ER 图）

**Files:**
- Create: `docs/design/database/er-rbac.md`

**Interfaces:**
- Consumes: `docs/design/database/conceptual-model.md`；`src/modules/user/model.py`、`src/modules/role/model.py`、`src/modules/permission/model.py`、`src/core/base_model.py`
- Produces: `docs/design/database/er-rbac.md`（5 张 RBAC 表的物理 ER 图、列定义、主外键/唯一/索引/级联）

- [ ] **Step 1: 绘制 RBAC ER 图**

在 ```mermaid 代码块中用 `erDiagram` 画出 `users`、`roles`、`permissions`、`user_roles`、`role_permissions`，关系：`users ||--o{ user_roles : ""`、`roles ||--o{ user_roles : ""`、`roles ||--o{ role_permissions : ""`、`permissions ||--o{ role_permissions : ""`。实体属性必须与 ORM 一致：

- `users`: `BIGINT id PK`（SQLite `INTEGER` variant，自增）、`VARCHAR(50) username UK`（有索引）、`VARCHAR(100) email UK`（有索引）、`VARCHAR(255) hashed_password`、`BOOLEAN is_active`（默认 true）、`BOOLEAN is_superuser`（默认 false）、`DATETIME last_login`（可空）、`DATETIME created_at`、`DATETIME updated_at`。
- `roles`: `BIGINT id PK`、`VARCHAR(100) code UK`、`VARCHAR(100) name`、`VARCHAR(200) description`（可空）、`created_at`、`updated_at`。
- `permissions`: `BIGINT id PK`、`VARCHAR(100) code UK`、`VARCHAR(100) name`、`VARCHAR(200) description`（可空）、`created_at`、`updated_at`。
- `user_roles`: `BIGINT user_id PK,FK→users.id (ON DELETE CASCADE)`、`BIGINT role_id PK,FK→roles.id (ON DELETE CASCADE)`，复合主键。
- `role_permissions`: `BIGINT role_id PK,FK→roles.id (ON DELETE CASCADE)`、`BIGINT permission_id PK,FK→permissions.id (ON DELETE CASCADE)`，复合主键。

- [ ] **Step 2: 写列级说明与约束**

按表列字段表（列名 / 类型 / 可空 / 默认 / 唯一 / 索引 / 外键 / 说明），注明：关联关系在 ORM 中使用 `lazy="selectin"` 立即加载；权限校验每次请求经 `users → user_roles → roles → role_permissions → permissions` 读取有效权限；`is_superuser` 为布尔豁免标记；`permissions.code` 存权限码字符串（含 `模块:*` 通配码在存量库中可能存在）；`users.last_login` 登录成功时更新；不含 token 表/字段。注明 SQLite 与 MySQL 类型差异（`id` 的 `BigInteger().with_variant(Integer, "sqlite")`）。

- [ ] **Step 3: 验证**

```bash
grep -c '```mermaid' docs/design/database/er-rbac.md
grep -n "user_roles\|role_permissions\|ondelete\|CASCADE\|复合主键\|with_variant" docs/design/database/er-rbac.md | head -20
grep -n "hashed_password\|is_superuser\|last_login\|VARCHAR(100)" docs/design/database/er-rbac.md | head -20
```
Expected: 5 张表全部出现在 ER 图与列说明中；外键级联与复合主键写法正确；无新增字段（如 refresh_token）出现。

---

### Task 3: 业务模块物理模型（ER 图）

**Files:**
- Create: `docs/design/database/er-business.md`

**Interfaces:**
- Consumes: `docs/design/database/conceptual-model.md`；`src/modules/provider/model.py`、`src/modules/model/model.py`、`src/modules/prompt/model.py`、`src/modules/knowledge/model.py`、`src/modules/tool/model.py`、`src/modules/agent/model.py`
- Produces: `docs/design/database/er-business.md`（10 张业务表 ER 图与列说明）

- [ ] **Step 1: 绘制业务表 ER 图**

在 ```mermaid 代码块中用 `erDiagram` 包含 10 张表及关系：`model_providers ||--o{ models : "provider_id (CASCADE)"`、`models |o--o{ agents : "model_id (SET NULL)"`、`prompts ||--o{ prompt_versions : "prompt_id (CASCADE)"`、`knowledge_bases ||--o{ documents : "knowledge_base_id (CASCADE)"`、`knowledge_bases ||--o{ segments : "knowledge_base_id (CASCADE)"`、`documents ||--o{ segments : "document_id (CASCADE)"`、`agents ||--o{ agent_versions : "agent_id (CASCADE)"`；`tools` 独立。每张表包含公共字段 `id`、`created_at`、`updated_at` 及各自业务字段（与 ORM 一致，列全）：

- `model_providers`: name VARCHAR(100), type VARCHAR(50)（openai/anthropic/aliyun/azure/local/custom）, status VARCHAR(50) 默认 disconnected, endpoint VARCHAR(500), api_key TEXT 可空, description VARCHAR(500) 可空。
- `models`: name VARCHAR(100), model_id VARCHAR(100) 唯一, provider_id BIGINT FK→model_providers.id ON DELETE CASCADE, capabilities VARCHAR(500) 可空, context_length INT 默认 4096, status VARCHAR(50) 默认 available, input_price NUMERIC(10,6) 默认 0, output_price NUMERIC(10,6) 默认 0, currency VARCHAR(10) 默认 USD, is_default BOOLEAN 默认 false, description TEXT 可空。
- `prompts`: name VARCHAR(200), description VARCHAR(500) 可空, category VARCHAR(50) 默认 general, tags JSON 可空, content TEXT, variables JSON 可空, version VARCHAR(50) 默认 v0.1, status VARCHAR(50) 默认 draft, created_by VARCHAR(100) 可空。
- `prompt_versions`: prompt_id BIGINT FK→prompts.id ON DELETE CASCADE, version VARCHAR(50), content TEXT, changelog VARCHAR(500) 可空, is_current BOOLEAN 默认 false, published_by VARCHAR(100) 可空, published_at DATETIME 可空。
- `knowledge_bases`: name VARCHAR(200), description VARCHAR(500) 可空, status VARCHAR(50) 默认 empty（ready/indexing/error/empty）, document_count INT 默认 0, segment_count INT 默认 0, embedding_model VARCHAR(100) 默认 text-embedding-ada-002, chunk_method VARCHAR(20) 默认 fixed, chunk_size INT 默认 500, chunk_overlap INT 默认 50, retrieval_strategy VARCHAR(20) 默认 hybrid, top_k INT 默认 5, similarity_threshold FLOAT 默认 0.7, created_by VARCHAR(100) 可空。
- `documents`: knowledge_base_id BIGINT FK→knowledge_bases.id ON DELETE CASCADE, file_name VARCHAR(500), file_type VARCHAR(50), file_size VARCHAR(50) 可空, minio_path VARCHAR(1000) 可空, status VARCHAR(50) 默认 pending, segment_count INT 默认 0, word_count INT 默认 0, error_message TEXT 可空, uploaded_by VARCHAR(100) 可空, processed_at DATETIME 可空。
- `segments`: knowledge_base_id BIGINT FK→knowledge_bases.id ON DELETE CASCADE, document_id BIGINT FK→documents.id ON DELETE CASCADE, position INT, content TEXT, word_count INT 默认 0, token_count INT 默认 0, hit_count INT 默认 0。
- `tools`: name VARCHAR(200) 唯一, description TEXT 可空, type VARCHAR(50)（builtin/http_api/custom_function）, status VARCHAR(50) 默认 disabled, config JSON 可空, function_definition JSON 可空, call_count_7d INT 默认 0, success_rate NUMERIC(5,2) 默认 0, avg_latency INT 默认 0, created_by VARCHAR(100) 可空。
- `agents`: name VARCHAR(200), description TEXT 可空, type VARCHAR(50)（conversation/tool/analysis/creative/workflow）, status VARCHAR(50) 默认 draft, model_id BIGINT 可空 FK→models.id ON DELETE SET NULL, config JSON 可空, success_rate NUMERIC(5,2) 默认 0, call_count_7d INT 默认 0, version VARCHAR(50) 默认 v0.1, created_by VARCHAR(100) 可空。
- `agent_versions`: agent_id BIGINT FK→agents.id ON DELETE CASCADE, version VARCHAR(50), config JSON 可空, changelog VARCHAR(500) 可空, is_current BOOLEAN 默认 false, published_by VARCHAR(100) 可空, published_at DATETIME 可空。

- [ ] **Step 2: 写列级说明、枚举与索引**

每张表给出列级字段表，注明 `id` 使用 `with_variant` 兼容 SQLite；`model_id`/`unique` 约束；JSON 字段（`config`、`function_definition`、`tags`、`variables`）。ORM 关系级联按代码实际写明：`Agent.versions`、`KnowledgeBase.documents`、`Document.segments` 配置了 `cascade="all, delete-orphan"`；`Prompt.versions` 仅配置 `back_populates`、`order_by`、`lazy="selectin"`（无 ORM cascade，删除由数据库外键 `ondelete="CASCADE"` 保证）；`KnowledgeBase` 没有 `segments` 关系（`segments.knowledge_base_id` 外键 `ondelete="CASCADE"` 由数据库保证）。`order_by`：`AgentVersion`/`PromptVersion` 按 `id desc`。`created_by`/`uploaded_by`/`published_by` 为用户名冗余快照，不建外键；状态枚举取值列全。

- [ ] **Step 3: 验证**

```bash
grep -c '```mermaid' docs/design/database/er-business.md
for t in model_providers models prompts prompt_versions knowledge_bases documents segments tools agents agent_versions; do grep -q "$t" docs/design/database/er-business.md || echo "MISSING $t"; done
grep -n "SET NULL\|CASCADE\|NUMERIC(10,6)\|NUMERIC(5,2)\|JSON" docs/design/database/er-business.md | head -20
```
Expected: 10 张表全部出现（无 MISSING 输出）；外键级联语义与 ORM 一致（`model_id` SET NULL，其余 CASCADE）；JSON 与 NUMERIC 列类型正确。

---

### Task 4: 数据字典与全局约束核对

**Files:**
- Create: `docs/design/database/data-dictionary.md`

**Interfaces:**
- Consumes: Task 2–3 的 ER 文档；全部 `src/modules/*/model.py`
- Produces: `docs/design/database/data-dictionary.md`（15 表汇总字典、枚举表、统一约定、非目标核对）

- [ ] **Step 1: 写通用约定**

写明：主键 `id`（`BIGINT`，SQLite `INTEGER` 自增 variant）、`created_at`/`updated_at`（`DATETIME`，`server_default=now()`，`updated_at` onupdate now）、表名/字段蛇形命名、唯一约束清单（`users.username`、`users.email`、`roles.code`、`permissions.code`、`models.model_id`、`tools.name`）、索引清单（`users.username`、`users.email` 索引）、外键与级联总表（按 Task 2/3 汇总）。

- [ ] **Step 2: 写 15 表汇总数据字典**

每表一行（表名 / 所属模块 / 主键 / 外键 / 唯一约束 / 核心字段 / 说明），共 15 张表：RBAC 5 张 + 业务 10 张。另附状态枚举汇总表：用户无状态枚举（`is_active`、`is_superuser` 布尔）；模型供应商 type/status；模型 status；Prompt status；知识库 status/chunk_method/retrieval_strategy；文档 file_type/status；工具 type/status；Agent type/status。

- [ ] **Step 3: 写非目标与本期不变更声明**

明确写出：本期无 DDL 变更、无新表、无新字段、无结构迁移；`refresh_token` 无状态不入库；智能助手无表；存量库仅数据层同步（权限种子与角色授权），不改变表结构。核对所有 15 张表与 `src/modules/*/model.py` 一致性并在文末「ORM 核对记录」列出核对结果（15/15 一致）。

- [ ] **Step 4: 验证**

```bash
for t in users roles permissions user_roles role_permissions model_providers models prompts prompt_versions knowledge_bases documents segments tools agents agent_versions; do grep -q "$t" docs/design/database/data-dictionary.md || echo "MISSING $t"; done
grep -n "无 DDL\|refresh\|智能助手\|15/15" docs/design/database/data-dictionary.md
```
Expected: 无 MISSING 输出（15 张表名均出现）；非目标声明与核对记录存在。

---

### Task 5: RBAC 权限种子与存量同步数据规格

**Files:**
- Create: `docs/design/database/rbac-seed-and-upgrade.md`

**Interfaces:**
- Consumes: `docs/prd/PROJECT_SPEC_V2.md` FR-RBAC-01/04 与 4.2.2 权限码目录；Task 2 的 RBAC 表结构
- Produces: `docs/design/database/rbac-seed-and-upgrade.md`（46 权限码种子清单、角色默认授权、admin 用户、存量同步规则与幂等/验证方案）

- [ ] **Step 1: 写全新库种子数据规格**

§1 权限种子：按 9 个模块（user 4、role 5、permission 4、provider 5、model 4、prompt 6、knowledge 6、tool 5、agent 7，合计 46）逐条列出 `code`、中文名称、描述与所属模块，**逐字对应 PRD 4.2.2**（`user:assign-role`、`role:assign-permission`、`agent:read` 等特殊码不得改写）。§2 角色定义：`admin`（管理员）绑定全部 46 码；`operator`（运营人员）绑定 10 码：`user:list`、`role:list`、`permission:list`、`provider:list`、`model:list`、`prompt:list`、`knowledge:list`、`tool:list`、`agent:list`、`agent:read`。§3 初始用户：`admin` 绑定 `admin` 角色且 `is_superuser=true`。§4 明确全新种子**只**创建上述 46 个具体权限码，不创建旧通配/遗留权限（`agent:*`、`model:*`、`prompt:*`、`knowledge:*`、`tool:*`、`user:update`、`role:assign`）。

- [ ] **Step 2: 写存量库同步规则（只增不删、幂等）**

§1 同步步骤（按顺序，供后续实现计划落地）：(1) 读取全部 46 个规范权限码，缺失的 `INSERT permissions`；(2) 为 `admin` 角色补齐 46 码的 `role_permissions` 关联（`INSERT` 前判重）；(3) 为 `operator` 角色补齐上述 10 码关联（只加缺失，不移除已有）；(4) 不删除任何既有 `permissions`/`role_permissions`/`user_roles` 行，保留旧通配与遗留权限行；(5) 不修改自定义角色、不改动用户角色绑定。§2 幂等性要求：重复执行不产生重复行、不改变最终结果；按 `(role_id, permission_id)` 与 `permissions.code` 判重。§3 数据一致性约束：不违反主键/唯一约束；不触发对已有行的级联删除。§4 验证清单：同步前后计数断言、重跑结果一致断言、旧通配仍可被匹配（属于授权判定规则，非数据库约束）。

- [ ] **Step 3: 写与授权规则的衔接说明**

说明权限码存储在 `permissions.code`，通配码（存量的 `模块:*`）参与精确/通配匹配；不新增通配表或字段；权限校验每次请求从 `users → roles → permissions` 读取；角色变更即时生效无需数据迁移。

- [ ] **Step 4: 验证**

```bash
grep -oE "(user|role|permission|provider|model|prompt|knowledge|tool|agent):(list|read|create|update|delete|publish|rollback|test|upload|assign-role|assign-permission)" docs/design/database/rbac-seed-and-upgrade.md | grep -v '^user:update$' | sort -u | wc -l
grep -n "只增不删\|幂等\|46 个\|10 个\|用户自定义\|保留" docs/design/database/rbac-seed-and-upgrade.md | head -20
```
Expected: 第一条命令输出 46（排除遗留 `user:update` 后规范权限码去重为 46 个）；9 个模块计数 4/5/4/5/4/6/6/5/7；operator 默认 10 码列出；只增不删/幂等/保留旧行规则明确。

- [ ] **Step 5: 与 PRD 终检并记录**

对照 `docs/prd/PROJECT_SPEC_V2.md` FR-RBAC-04 与 4.2.2 逐条核对，在文档末尾写「PRD 对照记录」，确认：46 码一致、admin/operator 分配一致、存量升级 5 条规则一致、与 ER 文档无冲突。若有差异先修正文档。
