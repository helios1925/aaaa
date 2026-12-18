# 辰光 Agent 平台 · UI 原型（淡蓝科技风）

本目录是辰光 Agent 平台的全量静态 UI 原型，依据 `docs/prd/PROJECT_SPEC_V3.md`、`docs/design/plans/*.md` 与 `docs/design/ui/ChenguangAgentDesign.md` 设计原则生成。

## 目录结构

```
docs/design/ui/
├── index.html                  # 原型总览（35 个页面导航）
├── login.html                  # 登录页（验证码 / 表单错误 / 登录跳转）
├── dashboard.html              # 工作台
├── agents.html / agent-create.html / agent-detail.html / agent-test.html
├── models.html / model-providers.html / model-create.html
├── prompts.html / prompt-create.html / prompt-versions.html
├── knowledge.html / knowledge-create.html / knowledge-detail.html / knowledge-test.html
├── tools.html / tool-create.html / tool-detail.html
├── conversations.html / conversation-detail.html
├── analytics.html / analytics-costs.html / analytics-evaluation.html
├── system-users.html / system-roles.html / system-permissions.html
├── system-api-keys.html / system-audit.html / system-alerts.html / system-settings.html
├── profile.html / settings.html / forbidden.html
├── assets/
│   ├── css/theme.css           # 独立样式文件（设计 token + 全部组件样式）
│   └── js/data.js              # 模拟数据（用户、Agent、模型、知识库、46 个权限码等）
│   └── js/app.js               # 布局、页面渲染、图表、交互、RBAC 视角切换
├── screenshots/                # 每个页面的高清 PNG（3200×2200，2x 缩放）
├── README.md
└── ChenguangAgentDesign.md     # 既有设计说明（色值以本原型 theme.css 为准）
```

## 使用方式

1. 用 PC 桌面浏览器直接打开 `index.html`（推荐先打开 `login.html` 体验登录）。
2. 全部 HTML 仅引用 `assets/css/theme.css` 与 `assets/js/data.js`、`assets/js/app.js`，**没有内联 CSS 或 JS**，零构建、零外链依赖。
3. 页面之间通过侧边栏、按钮、表格行、标签页链接互通；按钮带演示 toast 反馈。
4. 顶栏「视角」下拉可在 **管理员 / 运营人员** 之间切换，实时演示 RBAC 菜单与按钮可见性差异（运营人员隐藏所有写操作按钮，保留业务只读与用户/角色/权限查看）。

## 设计系统

- 主题：商用科技 · 淡蓝（冰川蓝）；不使用红色、粉色。
- 颜色 token：侧栏 `#0B2440`、强调 `#1E6FE0`、亮蓝 `#66B6F5`、青 `#0E9DAE`、青绿 `#138A78`、警示琥珀 `#B97A16`、主背景 `#F2F7FC`、卡片 `#FFFFFF`、正文 `#0E2238`、次要文字 `#6A839D`、边框 `#D6E4F2`。
- 字体：标题 `Bahnschrift / Aptos Display / Microsoft YaHei`；正文 `Segoe UI / Microsoft YaHei`；代码 `Cascadia Code / Consolas`。
- 版式：PC 端优先（1600px 设计宽度），左侧 248px 深蓝导航、顶部毛玻璃工具条、内容卡片与数据可视化；支持窄屏降级与 `prefers-reduced-motion`。

## 页面清单（35 页）

| 模块 | 页面 |
|---|---|
| 入口 | `index.html`、`login.html`、`dashboard.html`、`profile.html`、`settings.html`、`forbidden.html` |
| Agent | `agents.html`、`agent-create.html`、`agent-detail.html`、`agent-test.html` |
| 模型 | `models.html`、`model-providers.html`、`model-create.html` |
| Prompt | `prompts.html`、`prompt-create.html`、`prompt-versions.html` |
| 知识库 | `knowledge.html`、`knowledge-create.html`、`knowledge-detail.html`、`knowledge-test.html` |
| 工具 | `tools.html`、`tool-create.html`、`tool-detail.html` |
| 对话 / 统计 | `conversations.html`、`conversation-detail.html`、`analytics.html`、`analytics-costs.html`、`analytics-evaluation.html` |
| 系统管理 | `system-users.html`、`system-roles.html`、`system-permissions.html`、`system-api-keys.html`、`system-audit.html`、`system-alerts.html`、`system-settings.html` |

## 截图

`screenshots/<page>.png` 与每个 HTML 页面一一对应，共 35 张，尺寸 3200×2200（1600×1100 视口 × 2 倍设备像素比）。生成方式：Microsoft Edge Headless 截图（`--headless=new --window-size=1600,1100 --force-device-scale-factor=2`）。

> 注：本原型仅用于设计评审与演示，不连接真实后端；页面中的操作以模拟反馈（toast / 弹窗）呈现。`ChenguangAgentDesign.md` 中的旧色表已被本原型采用的新淡蓝色板取代，以 `assets/css/theme.css` 为准。
