# 后端 RBAC 授权实现文档

本目录记录辰光 Agent 平台后端 RBAC 授权功能的授权设计、权限码映射、接口参考、测试结论与实现运维说明，面向后端维护者、前端联调人员与测试人员。

---

## 文档索引

| 序号 | 文档 | 一句话摘要 |
| ---: | --- | --- |
| 1 | [01-authorization-design.md](01-authorization-design.md) | 说明 `User M:N Role M:N Permission` 权限模型、超管豁免/精确码/模块通配/即时生效的判定规则、请求时序、401/403 错误语义与新增接口的权限声明方式。 |
| 2 | [02-permission-map.md](02-permission-map.md) | 给出 10 个模块 47 个权限码与后端接口、前端菜单/路由的完整映射，标注 admin=47、operator=11，并解释特殊权限码。 |
| 3 | [03-api-reference.md](03-api-reference.md) | 详述 `GET /auth/me`、`POST /rbac/check` 的请求/响应字段与示例、401/403 响应格式、`require_permission` 用法及对既有接口的兼容性。 |
| 4 | [04-test-summary.md](04-test-summary.md) | 汇总 119 个测试用例全部通过的结果、测试文件清单、401/403/放行/超管/通配/`/auth/me` 的关键结论与未覆盖项。 |
| 5 | [05-implementation-notes.md](05-implementation-notes.md) | 记录改动文件、权限种子与存量同步脚本用法、安全清理、已知限制、演进建议与多智能体编排流程。 |
| 6 | [06-rbac-package.md](06-rbac-package.md) | `src/modules/rbac` 独立包的开发手册：五件套职责与边界、`require_permission` 与 `/rbac/check` 的调用链、权限码扩展步骤、排错指南与测试入口。 |
| 附 | [unit-test-report.md](unit-test-report.md) | 测试子智能体产出的完整单元测试报告（环境、用例清单、执行输出、遗留问题）。 |

> 测试交付物已按项目规范迁至 `docs/test/backend/`：[测试用例](../../test/backend/test-cases.md)、[测试报告](../../test/backend/test-report.md)。本目录的 `04-test-summary.md` 与 `unit-test-report.md` 保留为重构前的历史记录。

---

## 阅读顺序

建议按 1 → 5 阅读：

1. 先读 **01 授权设计**，理解权限模型与判定规则；
2. 再读 **02 权限映射**，查具体权限码与接口/菜单对应关系；
3. 联调时查阅 **03 接口参考**，确认 `/auth/me` 字段、401/403 格式与依赖写法；
4. 验收/回归时查阅 **04 测试摘要**，新模块相关用例与结果以 `docs/test/backend/` 为准；
5. 部署与运维时查阅 **05 实现说明**，重点看种子/存量同步与已知限制；
6. 修改 `src/modules/rbac/` 之前先读 **06 独立模块开发手册**。

不同角色的最短路径：

| 角色 | 建议阅读 |
| --- | --- |
| 后端维护者 | 01 → 02 → 05 → 06 |
| 前端联调人员 | 02 → 03 → 01 第 5、7 节 |
| 测试人员 | 04 → 02 → 03 |
| 运维/部署 | 05 第 4、6、9 节 |

---

## 文档约定

- 所有接口路径省略统一前缀 `/api/v1`（除非特别标注）。
- 权限码格式为 `<模块>:<动作>`，全小写。
- 文中结论以当前仓库代码与测试结果为准；未实现项在 01「范围与未包含项」与 05「已知限制」中明确列出。
- 本文档集不修改任何业务代码与测试文件；`unit-test-report.md` 由测试子智能体维护。
