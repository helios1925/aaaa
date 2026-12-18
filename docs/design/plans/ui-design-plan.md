# UI 设计 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 为辰光 Agent 平台 RBAC V2 产出页面设计规格与一套静态 HTML/CSS/JS 原型（登录、无权限、管理员视角、运营人员只读视角），只产出设计文档与静态原型，不实现业务代码。

**Architecture:** 原型沿用现有 `docs/ui/v1_dashboard.html`–`v9_system.html` 的布局与视觉体系（以其中 `:root` CSS 变量为唯一设计 token 来源：深蓝侧栏 + 蓝色强调 + 浅灰背景），每个页面为**单文件自包含 HTML**（内联 CSS 与原生 JavaScript，零构建、零外链依赖，双击 `file://` 可打开），用前端模拟数据与 `hasPermission()` 演示 RBAC 可见性差异。原型交付形态为静态 HTML/CSS/JS（等价于原型设计工具导出的静态页面），不依赖特定商业工具。目标目录 `docs/design/ui/prototypes/`。

**Tech Stack:** HTML5 + CSS3（CSS 变量、Flex/Grid）+ 原生 JavaScript（ES2020，无框架、无打包）；图标使用内联 SVG 或 Unicode；不引用 CDN 资源。

**Spec:** `docs/prd/PROJECT_SPEC_V2.md`

## Global Constraints

- **只写文档与静态原型，不编写 React/后端业务代码**；原型只用于设计评审，不接入真实接口。
- 技术约束：前端仅面向 **PC 端**（桌面浏览器，最小内容宽度 1280px），不做移动端/小程序适配；不引入 npm 依赖、构建工具、外部字体或 CDN。
- 设计 token 固定（以 `docs/ui/v1_dashboard.html`–`v9_system.html` 的 `:root` 为准，旧文档 `docs/design/ui/ChenguangAgentDesign.md` 中的 `#2C3E50/#EFA47F/#1ABC9C/#D7393B` 色表已过时，**不得使用**）：侧边栏 `#0F172A`、侧栏文字 `#CBD5E1`、侧栏选中/强调 `#2563EB`、强调浅底 `#DBEAFE`、主背景 `#F1F5F9`、卡片 `#FFFFFF`、边框 `#E2E8F0`、正文 `#1E293B`、次要文字 `#64748B`、成功 `#10B981`、警告 `#F59E0B`、危险 `#EF4444`；字体 `-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif`；圆角 8px/6px/4px；侧边栏宽 240px；正文行高 1.6。
- 权限码严格按 PRD 4.2.2 的 46 个权限码（9 个模块）使用，不新增或改写权限码；`is_superuser` 与 `模块:*` 通配规则必须体现在演示用的 `hasPermission()` 中。
- 菜单/路由/按钮可见性严格按 PRD FR-RBAC-05 映射表：无权限时按钮**隐藏**而非置灰；无权限路由进入 `forbidden.html`；无后端模块的菜单（对话日志、数据统计、API 密钥、审计日志、告警规则、系统配置）登录用户保持可见。
- 所有文本使用中文；不写「TBD」等空洞占位。
- 各任务步骤不单独执行 `git commit`；全部产物完成后统一按项目规则触发 `rongchuang-review-commit-push`（双审查体并行审核 → 用户指定 commit 消息 → 仅提交本次产物 → push 到 `github` 远程）。

## Review Focus

- 运营人员视图误显示写操作按钮（新建/编辑/删除/发布/上传/分配）或被隐藏的菜单项：由 Task 4 的可见性校验步骤逐项断言。
- 管理员视图缺失任一受保护菜单或操作入口：由 Task 3 的菜单与按钮清单校验覆盖。
- 403 页面与退出/返回路径缺失，导致无权限用户卡死：由 Task 2 的交互验证覆盖。
- 登录页把 200+业务码错误（验证码错误/密码错误等）误当 401 触发刷新或跳转循环：由 Task 2 的错误提示状态演示与校验清单覆盖。
- 原型之间视觉不一致（颜色、字号、侧边栏宽度偏离设计 token 或依赖外链资源）：由 Task 5 的一致性扫描校验。

---

### Task 1: RBAC UI 设计规格文档

**Files:**
- Create: `docs/design/ui/rbac-ui-spec.md`

**Interfaces:**
- Consumes: `docs/prd/PROJECT_SPEC_V2.md` FR-AUTH-05、FR-RBAC-05；`docs/ui/v1_dashboard.html`–`v9_system.html` 的现有页面风格与 `:root` 设计 token（`docs/design/ui/ChenguangAgentDesign.md` 仅作设计原则/可访问性参考，其色值不采用）
- Produces: `docs/design/ui/rbac-ui-spec.md`（后续 Task 2–5 原型的唯一设计与权限可见性依据）

- [ ] **Step 1: 写文档骨架与设计系统**

章节：`## 1. 设计目标与范围`、`## 2. 设计系统（Token）`、`## 3. 信息架构与站点地图`、`## 4. 页面与状态清单`、`## 5. 权限可见性矩阵`、`## 6. 关键交互规范`、`## 7. 原型文件清单`。设计系统逐项列出 Global Constraints 中的全部颜色变量与字体栈、圆角 8px/6px/4px、侧边栏 240px、行高 1.6、表格（表头固定、斑马纹、选中蓝色边框）与可访问性要求（正文对比度 ≥ 4.5:1、语义化标签），并注明 token 取自 `docs/ui/v1_dashboard.html` 的 `:root`，不采用旧设计文档 `ChenguangAgentDesign.md` 的色值。

- [ ] **Step 2: 写权限可见性矩阵**

矩阵以「菜单 / 路由 / 按钮」为行，列出其在四种演示身份下的可见性：`admin`（全量）、`operator`（只读）、`custom-no-perm`（无权限用户：业务模块及用户/角色/权限管理菜单隐藏；工作台、`/profile`、`/settings` 与 6 个未绑定权限码的菜单——对话日志、数据统计、API 密钥、审计日志、告警规则、系统配置——保持可见）、`superuser-no-role`（`is_superuser=true` 全可见）。覆盖 PRD FR-RBAC-05 表全部条目并补齐 `app/src/App.tsx` 实际子路由：`/`、`/profile`、`/settings` 仅需登录；`/agents`（`agent:list`）、`/agents/create`（`agent:create`）、`/agents/:id/edit`（`agent:update`）、`/agents/:id`、`/agents/:id/versions`、`/agents/:id/test`、`/agents/:id/monitor`（`agent:read`）；`/models`（`model:list`）、`/models/create`（`model:create`）、`/models/:id/edit`（`model:update`）、`/models/:id/test`（`model:list`）、`/models/providers`（`provider:list`）；`/prompts`（`prompt:list`）、`/prompts/create`（`prompt:create`）、`/prompts/:id/edit`（`prompt:update`）、`/prompts/:id/versions`（`prompt:list`）；`/knowledge`（`knowledge:list`）、`/knowledge/create`（`knowledge:create`）、`/knowledge/:id`、`/knowledge/:id/documents`、`/knowledge/:id/segments`（`knowledge:list`）、`/knowledge/:id/test`（`knowledge:test`）；`/tools`（`tool:list`）、`/tools/create`（`tool:create`）、`/tools/:id`（`tool:list`）；`/system/users`（`user:list`）、`/system/roles`（`role:list`）、`/system/permissions`（`permission:list`）；无后端模块的 `/conversations`、`/conversations/:id`、`/analytics`（含 `/analytics/costs`、`/analytics/evaluation`）、`/system/api-keys`、`/system/audit`、`/system/alerts`、`/system/settings` 仅需登录保持可见。按钮动作：新建、编辑（含知识库配置与分段编辑 `knowledge:update`）、删除、分配角色（`user:assign-role`）、分配权限（`role:assign-permission`）、发布（`prompt:publish`/`agent:publish`）、回滚（`prompt:rollback`/`agent:rollback`）、上传/重试（`knowledge:upload`）、检索测试（`knowledge:test`）、测试连接（`provider:test`）、工具测试（`tool:test`）、工具启停（`tool:update`）、Agent 启停（`agent:publish`）。说明 operator 默认权限集合：业务模块 `:list`（agent 另含 `agent:read`）+ `user:list`、`role:list`、`permission:list`。

- [ ] **Step 3: 写页面/状态清单与交互规范**

页面/状态清单至少包含：`login.html`（验证码加载/刷新、前端校验、提交中 loading、登录失败提示——含验证码错误/密码错误/账号禁用，保持页面停留在登录页）、`forbidden.html`（403 无权限提示、返回工作台按钮）、`admin-console.html`（全量菜单；用户/角色/权限管理含分配角色弹窗、分配权限弹窗、删除二次确认弹窗）、`operator-console.html`（只读列表视图、无写操作按钮、系统菜单可见但只读）、`index.html`（原型导航）。交互规范覆盖：侧边栏悬停/选中态、面包屑 `>` 分隔、表格行悬停操作、搜索回车/500ms 防抖、删除确认弹窗（红色确认按钮）、表单 blur 校验、`prefers-reduced-motion` 降级；说明自动刷新 token 是静默行为，无可见 UI 状态；403 响应展示 toast/提示条「无权限执行此操作」，不跳登录页。

- [ ] **Step 4: 写原型文件清单**

列出 Task 2–5 将创建的全部文件与职责：`prototypes/index.html`、`prototypes/login.html`、`prototypes/forbidden.html`、`prototypes/admin-console.html`、`prototypes/operator-console.html`、`prototypes/README.md`。

- [ ] **Step 5: 验证**

```bash
grep -n "0F172A\|2563EB\|F1F5F9\|240px\|agent:read\|operator\|superuser" docs/design/ui/rbac-ui-spec.md | head -20
grep -c "login.html\|forbidden.html\|admin-console.html\|operator-console.html" docs/design/ui/rbac-ui-spec.md
```
Expected: 设计 token 与身份/权限关键词命中；原型文件清单齐全；矩阵覆盖 PRD FR-RBAC-05 全部路由。

---

### Task 2: 登录页、403 页与原型导航页

**Files:**
- Create: `docs/design/ui/prototypes/login.html`
- Create: `docs/design/ui/prototypes/forbidden.html`
- Create: `docs/design/ui/prototypes/index.html`

**Interfaces:**
- Consumes: `docs/design/ui/rbac-ui-spec.md` 第 2、4、6 节；`docs/prd/PROJECT_SPEC_V2.md` FR-AUTH-01/04/05
- Produces: 三个可独立在浏览器打开的静态 HTML 原型；`index.html` 作为后续任务新增页面的导航入口

- [ ] **Step 1: 编写 `login.html`**

单文件自包含（`<style>` 内设计 token CSS 变量，`<script>` 内原生 JS，无外部请求）。内容要求：居中登录卡片（品牌名「辰光 Agent」、用户名、密码、图形验证码输入框 + 验证码图片区、登录按钮）；验证码图片区点击可刷新（用内联 canvas 或 SVG 生成 4 位随机码模拟）；空值校验与 blur 即时提示；提交后按钮进入加载态约 600ms；模拟失败场景返回「验证码错误」「密码错误」或「账号已禁用」文案并停留在登录页（不得跳转，模拟登录失败 HTTP 200 + 业务错误码不触发 401 刷新）；模拟成功（用户名 `admin` 密码 `123456`）后以前端 `location.href='admin-console.html'` 演示跳转；页面底部提供「查看运营人员视图」「查看无权限页」两条原型快捷链接，便于评审。视觉与设计系统一致：使用 `#0F172A` 深色背景/侧栏基调、`#2563EB` 强调、`#EF4444` 错误色与 `#F1F5F9` 页面背景，字体采用系统字体栈。

- [ ] **Step 2: 编写 `forbidden.html`**

单文件自包含；展示 403 图形/插图（内联 SVG）、标题「无权限访问」、说明「您没有访问该页面的权限，如需开通请联系管理员」、权限码占位展示（示例 `agent:create`）、按钮「返回工作台」（指向 `admin-console.html` 或 `operator-console.html` 由链接参数切换）与「重新登录」（指向 `login.html`）；不显示可用菜单，背景/配色与设计系统一致；语义化标签 `main`/`h1`。

- [ ] **Step 3: 编写 `index.html` 原型导航页**

卡片式列出全部原型页面（登录页、管理员控制台、运营人员控制台、403 无权限页），每张卡片写明适用身份、验证要点与右侧/下方「打开」链接；页面脚注注明「静态原型，仅用于设计评审，无真实接口」。风格与设计系统一致。

- [ ] **Step 4: 验证**

在桌面浏览器打开 `docs/design/ui/prototypes/login.html`、`forbidden.html`、`index.html`（可用浏览器截图或人工查看），并运行：
```bash
grep -n "@import\|https\?://\|cdn" docs/design/ui/prototypes/login.html docs/design/ui/prototypes/forbidden.html docs/design/ui/prototypes/index.html
grep -n "用户名\|密码\|验证码\|管理员\|返回工作台\|无权限" docs/design/ui/prototypes/*.html | head -20
```
Expected: 无外链/CDN 引用；页面元素与中文文案齐全；`login.html` 失败场景停留本页、成功跳转 `admin-console.html`；`index.html` 三页链接均可跳转。

---

### Task 3: 管理员控制台原型（全权限视角）

**Files:**
- Create: `docs/design/ui/prototypes/admin-console.html`

**Interfaces:**
- Consumes: `docs/design/ui/rbac-ui-spec.md` 第 2–6 节
- Produces: 管理员全权限视角静态原型（含侧边栏、顶栏面包屑、用户/角色/权限管理页面与分配弹窗）

- [ ] **Step 1: 搭页面框架与设计系统**

实现与现有 `docs/ui/v1_dashboard.html` 一致的布局：左侧 240px 固定侧边栏（品牌区 + 菜单列表 + 系统管理分组）、顶栏面包屑与用户头像下拉（个人信息/设置/退出登录 → `login.html`）、右侧主内容区。全量菜单项：工作台、Agent 管理、模型管理（含「模型供应商」子项）、Prompt 管理、知识库、工具管理、对话日志、数据统计，以及系统管理分组：用户管理、角色管理、权限管理、API 密钥、审计日志、告警规则、系统配置。

- [ ] **Step 2: 实现权限演示脚本（mock 数据）**

在 `<script>` 中定义 `CURRENT_USER = { id:1, username:'admin', is_superuser:true, roles:['admin'], permissions:[全部 46 个权限码] }` 与 `hasPermission(code)`（超管恒真；精确匹配；`模块:*` 通配）；菜单与按钮渲染统一走 `hasPermission`。定义页面内切换器（顶栏下拉或演示浮条）：切换到 `operator`、`custom-no-perm`、`superuser-no-role` 视图时以同一套渲染逻辑体现差异；但对于本文件默认进入身份为 `admin`，所有菜单与按钮可见可点。权限数据必须包含 PRD 4.2.2 的 9 模块 46 码完整列表。

- [ ] **Step 3: 实现主要页面视图（前端模拟数据）**

同一文件通过左侧菜单切换显示（无刷新、原生 JS 切换 section）：
- 工作台：统计卡片（今日调用量、Token 消耗、费用估算、活跃 Agent）+ 简化趋势占位 + 最近告警列表。
- 用户管理：表格（ID、用户名、邮箱、角色、状态、操作），顶部「新建用户」按钮、搜索框、分页；行操作「分配角色」「删除」（PRD 无 `user:update` 权限码、后端无更新用户接口，不设「编辑」）。
- 角色管理：表格（角色名、编码、描述、权限数、操作）+「新建角色」；行操作「编辑」「分配权限」「删除」。
- 权限管理：按模块分组的权限列表（9 模块 46 个权限码，带模块标签与中文名）+「新建权限」「编辑」「删除」。
- 其他业务菜单（Agent/模型/Prompt/知识库/工具/对话日志/数据统计/API 密钥/审计日志/告警规则/系统配置）：展示标题、说明与占位卡片/表格，保证菜单可点击、无死链。
- 弹窗：「分配角色」多选角色 + 保存；「分配权限」按模块分组的权限多选框 + 保存；「删除确认」红色确认按钮 + 取消。全部为静态交互，保存后给出 toast「已保存（原型演示）」，不写真实数据。

- [ ] **Step 4: 验证**

浏览器打开并逐项检查，然后运行：
```bash
grep -o "user:list\|user:create\|user:delete\|user:assign-role\|role:assign-permission\|agent:publish\|prompt:rollback\|knowledge:upload\|knowledge:test\|provider:test\|tool:test\|tool:update\|model:list\|agent:read" docs/design/ui/prototypes/admin-console.html | sort -u | wc -l
grep -n "分配角色\|分配权限\|删除确认\|新建用户\|新建角色\|新建权限" docs/design/ui/prototypes/admin-console.html | head -12
```
Expected: 关键权限码均出现；全部管理按钮与弹窗齐全；所有菜单点击有对应内容区，无空白死链；无外链/CDN 资源。

---

### Task 4: 运营人员只读控制台原型（权限受限视角）

**Files:**
- Create: `docs/design/ui/prototypes/operator-console.html`

**Interfaces:**
- Consumes: `docs/design/ui/rbac-ui-spec.md` 权限可见性矩阵、`admin-console.html` 的设计 token 与组件结构
- Produces: 运营人员只读视角静态原型，演示菜单过滤、按钮隐藏与无权限跳转

- [ ] **Step 1: 复用框架与演示身份**

结构、样式与 `admin-console.html` 保持一致，但 `CURRENT_USER = { id:2, username:'zhangsan', is_superuser:false, roles:['operator'], permissions:[<operator 默认只读权限集合>] }`；`permissions` 必须为：`user:list`、`role:list`、`permission:list`、`provider:list`、`model:list`、`prompt:list`、`knowledge:list`、`tool:list`、`agent:list`、`agent:read`（共 10 个，符合 PRD FR-RBAC-04）。

- [ ] **Step 2: 按权限渲染菜单与按钮**

必须体现：业务模块菜单（Agent 管理、模型管理、模型供应商、Prompt 管理、知识库、工具管理）可见；系统管理 › 用户管理、角色管理、权限管理可见（因有 `:list`），但**无**新建/编辑/删除/分配角色/分配权限按钮，列表只读展示；系统管理 › API 密钥、审计日志、告警规则、系统配置仍然可见（PRD 规定仅需登录）；对话日志、数据统计、工作台可见；Agent 列表页**不显示**「新建 Agent」按钮（无 `agent:create`）；行内编辑/删除/发布/回滚/启停等按钮一律不渲染；知识库无新建/上传/检索测试按钮；工具、模型、Prompt、供应商页面所有写按钮不渲染。Agent 详情入口作为"查看"保留（有 `agent:read`）；列表页提供演示用「模拟直接访问 /agents/create」按钮，点击跳转 `forbidden.html?code=agent:create&from=operator-console.html`，演示路由守卫行为。

- [ ] **Step 3: 实现 403 提示与跳转演示**

在只读列表中附带一个「模拟无权限接口返回 403」按钮，点击后页面右上角出现 toast/提示条「无权限执行此操作」（3 秒自动消失），**不跳转登录页、不退出登录**；与 `forbidden.html` 的整页跳转区分开。

- [ ] **Step 4: 验证**

浏览器打开逐项检查，并运行：
```bash
grep -nE "<button[^>]*>.*(新建|删除|分配角色|分配权限|上传|编辑|发布|回滚)" docs/design/ui/prototypes/operator-console.html | wc -l
grep -n "agent:list\|agent:read\|user:list\|role:list\|permission:list\|forbidden.html" docs/design/ui/prototypes/operator-console.html | head -20
```
Expected: 第一条命令输出 0（无任何写操作按钮元素渲染）；operator 10 个权限码在脚本中齐全；跳转 403 与 403 toast 两条演示路径可用；菜单不包含无权分组（系统管理分组因 3 个列表权限仍显示，子项只显示有权项）。

---

### Task 5: 原型说明、一致性与可访问性校验

**Files:**
- Create: `docs/design/ui/prototypes/README.md`
- Modify: `docs/design/ui/prototypes/index.html`（如需补充链接/说明）

**Interfaces:**
- Consumes: Task 2–4 的全部原型文件与 `docs/design/ui/rbac-ui-spec.md`
- Produces: 原型评审说明与最终校验记录

- [ ] **Step 1: 编写 `prototypes/README.md`**

内容：原型用途与边界（仅设计评审，无真实接口）；如何打开（直接用 PC 桌面浏览器打开各 HTML 文件）；各文件对应身份与可演示场景清单（登录成功/失败、403 整页、403 toast、管理员分配角色/权限、运营只读视角、路由守卫跳转）；与 React 实现的关系（设计参考，非运行时代码）；设计 token 来源。

- [ ] **Step 2: 一致性与可访问性扫描**

逐页检查并记录到 README 的「校验记录」小节：
- 无外链资源：`grep -rn "@import\|https\?://\|cdn" docs/design/ui/prototypes/`
- 关键 token 均定义：`grep -l "#0F172A" docs/design/ui/prototypes/*.html | wc -l`
- 语义化标签：每页至少包含 `header`/`nav`/`main`（登录页可有 `main`/`header`）
- 对比度：正文文字对背景达到 4.5:1（按 token 自查）
- `prefers-reduced-motion` 媒体查询存在于含动效的页面
- `index.html` 中所有原型链接可打开对应文件，且新增的 `admin-console.html`、`operator-console.html` 均有入口。

发现问题直接修正原型文件后再扫描，直至全部通过。

- [ ] **Step 3: 权限可见性终检**

对照 `docs/design/ui/rbac-ui-spec.md` 第 5 节矩阵，逐行核对 `admin-console.html` 与 `operator-console.html` 的菜单/按钮可见性；在 README 的「需求追溯」表列出 PRD 条款 → 原型文件/交互的对应关系（FR-AUTH-01/04/05、FR-RBAC-01/05 等）。发现不一致先修正原型或规格文档。

- [ ] **Step 4: 验证**

```bash
ls docs/design/ui/prototypes/
grep -n "校验记录\|需求追溯\|仅设计评审" docs/design/ui/prototypes/README.md
```
Expected: 6 个文件（index/login/forbidden/admin-console/operator-console/README）；README 包含校验记录与需求追溯；一致性扫描无外链引用。
