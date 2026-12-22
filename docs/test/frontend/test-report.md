# 前端 RBAC 授权与智能助手 · Mock 测试报告

| 项目 | 内容 |
|---|---|
| 模块 | 辰光 Agent 平台前端 RBAC 授权 + 智能助手页面 |
| 报告日期 | 2026-12-22 |
| 测试类型 | 单元测试 + 组件测试 + Mock 服务测试 |
| 测试框架 | Vitest 5.1.2 + jsdom 31 + @testing-library/react 16 |
| 运行模式 | Mock（`VITE_USE_MOCK=true`） |
| 测试代码 | `app/src/**/__tests__/`（12 个测试文件） |
| 用例总数 | 61 |
| 结果 | **61 passed，0 failed，通过率 100%** |
| 执行命令 | `cd app && npm test` |

---

## 1. 测试环境

| 项目 | 版本 / 配置 |
|---|---|
| Node.js | 26.x |
| React | 19.2 |
| React Router | 7.13 |
| Vite | 7.3.1 |
| Vitest | 5.1.2 |
| jsdom | 31.3.0 |
| @testing-library/react | 16.3.3 |
| 配置文件 | `app/vitest.config.ts`（jsdom 环境、`@` 别名、`VITE_USE_MOCK=true`、setup 文件） |
| 全局清理 | `app/src/test/setup.ts`（每个用例清理 DOM 与 localStorage，并补齐 matchMedia / ResizeObserver） |

> 说明：Vitest 会读取 `.env.local` 中的 `VITE_USE_MOCK=false`，因此在 `vitest.config.ts` 中通过 `test.env` 强制注入 `VITE_USE_MOCK=true`，确保所有测试运行在 Mock 服务上，不访问真实后端。

## 2. 测试范围与结果

| 测试文件 | 用例数 | 覆盖内容 | 结果 |
|---|---:|---|---|
| `src/auth/__tests__/permissions.test.ts` | 10 | 权限判定（超管、精确码、通配）、任意权限、47 权限目录、Mock 用户权限 | 通过 |
| `src/auth/__tests__/routePermissions.test.ts` | 6 | 全部前端路由 → 权限码映射（含智能助手与仅登录页面） | 通过 |
| `src/components/__tests__/Can.test.tsx` | 5 | 按钮级权限显隐、通配、超管、fallback | 通过 |
| `src/components/__tests__/RoutePermissionGuard.test.tsx` | 9 | 路由守卫放行/403、通配、仅登录页、加载态、`/assistant` 直达守卫 | 通过 |
| `src/components/__tests__/ForbiddenToast.test.tsx` | 2 | 403 事件 toast、默认文案 | 通过 |
| `src/services/__tests__/mockAuth.test.ts` | 5 | Mock 登录用户解析、admin/operator/guest、登出 | 通过 |
| `src/services/__tests__/apiClientForbidden.test.ts` | 1 | HTTP 403 事件派发、错误抛出、登录态保留 | 通过 |
| `src/services/__tests__/apiAuthMe.test.ts` | 2 | `/auth/me` Bearer 头、403 事件 | 通过 |
| `src/layouts/__tests__/DashboardLayout.test.tsx` | 4 | 菜单按权限过滤、系统分组、用户信息 | 通过 |
| `src/auth/__tests__/AuthProvider.test.tsx` | 4 | Mock 登录 → `/auth/me` → 上下文、退出、未登录重定向 | 通过 |
| `src/pages/assistant/__tests__/Chat.test.tsx` | 10 | 模型加载与空态、发送、失败、重试、清空、无模型、空回答、发送中禁用、裁剪提示、Markdown | 通过 |
| `src/pages/assistant/__tests__/messageWindow.test.ts` | 3 | 请求窗口限制（最近 50 条）与首条 assistant 处理 | 通过 |
| **合计** | **61** | | **100% 通过** |

## 3. 执行结果摘要

```text
 RUN  v5.1.2 D:/zip解压/app

 Test Files  12 passed (12)
      Tests  61 passed (61)
   Duration  4.12s
```

另外执行：

```bash
cd app && ./node_modules/.bin/vite build
# built successfully in 3.28s（1940 modules transformed）
```

Vite 生产构建成功，说明新增模块的导入关系与语法正确。

## 4. 关键验证结论

1. **权限模型**：超管豁免、精确权限码、`模块:*` 通配三条规则均按预期工作；无权限码时放行。
2. **Mock 用户**：`admin` 拥有 47 项权限且为超管；`zhangsan` 等为 operator，拥有 11 项默认权限；`guest` 无角色无权限。
3. **路由守卫**：operator 访问 `/agents/create` 重定向 `/403`；拥有 `agent:create` 或 `agent:*` 可进入；仅登录页面不受拦截。
4. **菜单**：operator 可见业务菜单与用户/角色/权限管理；guest 仅见工作台、对话日志、数据统计及系统管理（仅登录子项）；超管全量可见。
5. **按钮**：`Can` 组件在无权限时不渲染按钮，支持 fallback；已接入用户/角色/权限、Agent、模型、供应商、Prompt、知识库、工具等页面。
6. **403 反馈**：API 层收到 HTTP 403 时派发事件，页面 toast 提示且保留登录态；401 仍清除 token 跳转登录。
7. **登录链路**：Mock 登录后自动加载 `/auth/me`，侧边栏展示真实用户名与角色；退出清除 token 与上下文。

## 5. 已知限制与说明

1. **`npm run build` 的 tsc 阶段存在既有类型错误（185 个）**，集中在未改动的 Mock 数据与系统页面（如 `mock/data/system.ts`、`system/ApiKeys.tsx` 等），与本次 RBAC 改动无关；本次新增/修改文件未引入新的类型错误。Vite 生产打包（`vite build`）成功。
2. 本次测试为单元/组件/Mock 服务测试，未引入浏览器 E2E（Playwright）测试；真实后端联调需在 `VITE_USE_MOCK=false` 下人工验证。
3. 后端 `refresh token` 未实现，前端未做自动续期；access token 过期时 401 跳转登录，符合当前后端范围。
4. 前端菜单与按钮的权限码以后端 47 个权限码为准。

## 6. 产物清单

| 产物 | 路径 |
|---|---|
| 测试用例说明 | `docs/test/frontend/test-cases.md` |
| 测试报告 | `docs/test/frontend/test-report.md` |
| 测试代码 | `app/src/auth/__tests__/`、`app/src/components/__tests__/`、`app/src/layouts/__tests__/`、`app/src/services/__tests__/` |
| 测试配置 | `app/vitest.config.ts`、`app/src/test/setup.ts`、`app/src/test/authTestUtils.ts` |
