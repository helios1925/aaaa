-- =====================================================================
-- 辰光 Agent 平台 · 初始化数据脚本（MySQL 8.0）
-- 文件：docs/design/db/init_data.sql
-- 前置：先执行 docs/design/db/script.sql 创建数据库与 15 张表
-- 内容：
--   1) RBAC 基础数据：46 个权限码、2 个内置角色（admin / operator）、
--      内置超级管理员 admin（密码 123456 的 bcrypt 哈希，与 init_data.py 一致）、
--      角色-权限与用户-角色授权（admin 46 项；operator 10 项只读）
--   2) 演示业务数据：5 个模型供应商、10 个模型、4 个 Prompt、4 个知识库、
--      4 篇文档、4 个分段、6 个工具、5 个 Agent 及 5 个版本快照
-- 说明：
--   * 生产上线若不需要演示数据，只执行「一、RBAC 基础数据」部分即可。
--   * 存量库升级使用 FR-RBAC-03 的只增不删幂等同步脚本；不要直接重跑本脚本覆盖生产数据。
--   * Redis（NoSQL）不在此脚本中初始化，键空间设计见 DATABASE_DESIGN_REPORT.md §8。
-- =====================================================================

SET NAMES utf8mb4;
USE `chenguang_agent`;

START TRANSACTION;

-- =====================================================================
-- 一、RBAC 基础数据
-- =====================================================================

-- 1.1 权限码目录（9 个模块，共 46 个权限码；id 固定以便角色授权映射）
INSERT INTO `permissions` (`id`, `code`, `name`, `description`) VALUES
(1,  'user:list',             '查看用户',     '用户列表与详情查询'),
(2,  'user:create',           '创建用户',     '新建平台账号'),
(3,  'user:delete',           '删除用户',     '删除平台账号'),
(4,  'user:assign-role',      '分配角色',     '为用户分配或调整角色'),
(5,  'role:list',             '查看角色',     '角色列表与详情查询'),
(6,  'role:create',           '创建角色',     '新建自定义角色'),
(7,  'role:update',           '修改角色',     '修改角色名称、描述与信息'),
(8,  'role:delete',           '删除角色',     '删除角色（内置角色受保护）'),
(9,  'role:assign-permission', '分配权限',    '为角色分配或调整权限码'),
(10, 'permission:list',       '查看权限',     '权限码列表与详情查询'),
(11, 'permission:create',     '创建权限',     '新建权限码'),
(12, 'permission:update',     '修改权限',     '修改权限名称与描述'),
(13, 'permission:delete',     '删除权限',     '删除权限码'),
(14, 'provider:list',         '查看供应商',   '模型供应商列表与详情查询'),
(15, 'provider:create',       '创建供应商',   '新增模型供应商'),
(16, 'provider:update',       '修改供应商',   '修改供应商配置'),
(17, 'provider:delete',       '删除供应商',   '删除模型供应商'),
(18, 'provider:test',         '测试连接',     '测试供应商 API 连接'),
(19, 'model:list',            '查看模型',     '模型列表与详情查询'),
(20, 'model:create',          '添加模型',     '接入新的语言模型'),
(21, 'model:update',          '修改模型',     '修改模型属性与计费'),
(22, 'model:delete',          '删除模型',     '删除模型'),
(23, 'prompt:list',           '查看 Prompt',  'Prompt 列表、详情与版本查询'),
(24, 'prompt:create',         '创建 Prompt',  '新建 Prompt 模板'),
(25, 'prompt:update',         '修改 Prompt',  '修改 Prompt 内容与变量'),
(26, 'prompt:delete',         '删除 Prompt',  '删除 Prompt 模板'),
(27, 'prompt:publish',        '发布版本',     '发布 Prompt 新版本'),
(28, 'prompt:rollback',       '回滚版本',     '回滚到 Prompt 历史版本'),
(29, 'knowledge:list',        '查看知识库',   '知识库、文档与分段查询'),
(30, 'knowledge:create',      '创建知识库',   '新建知识库'),
(31, 'knowledge:update',      '修改知识库',   '修改知识库配置与分段'),
(32, 'knowledge:delete',      '删除知识库',   '删除知识库、文档或分段'),
(33, 'knowledge:upload',      '上传文档',     '上传文档与重试失败文档'),
(34, 'knowledge:test',        '检索测试',     '执行知识库检索测试'),
(35, 'tool:list',             '查看工具',     '工具列表与详情查询'),
(36, 'tool:create',           '注册工具',     '注册新的工具'),
(37, 'tool:update',           '修改工具',     '修改工具配置与启停'),
(38, 'tool:delete',           '删除工具',     '删除工具'),
(39, 'tool:test',             '测试工具',     '执行工具调用测试'),
(40, 'agent:list',            '查看 Agent 列表', 'Agent 列表查询'),
(41, 'agent:read',            '查看 Agent 详情', 'Agent 详情与版本列表查询'),
(42, 'agent:create',          '创建 Agent',   '创建新的 Agent'),
(43, 'agent:update',          '修改 Agent',   '修改 Agent 配置'),
(44, 'agent:delete',          '删除 Agent',   '删除 Agent 及其版本'),
(45, 'agent:publish',         '发布与启停',   '发布 Agent 版本与启动/停止'),
(46, 'agent:rollback',        '回滚版本',     '回滚 Agent 到历史版本');

-- 1.2 内置角色
INSERT INTO `roles` (`id`, `code`, `name`, `description`) VALUES
(1, 'admin',    '管理员',   '系统管理员，拥有全部权限'),
(2, 'operator', '运营人员', '业务模块只读，可查看用户、角色与权限');

-- 1.3 内置超级管理员（用户名 admin / 密码 123456；bcrypt 哈希与 init_data.py 一致）
INSERT INTO `users` (`id`, `username`, `email`, `hashed_password`, `is_active`, `is_superuser`, `last_login`) VALUES
(1, 'admin', 'admin@example.com', '$2b$12$LURigUBRojN7IiNOsDhWSOSn2rcNiYfgz3CW1eJA9O7H9SJmBn26G', 1, 1, NULL);

-- 1.4 用户-角色授权：admin -> 内置 admin 角色
INSERT INTO `user_roles` (`user_id`, `role_id`) VALUES (1, 1);

-- 1.5 角色-权限授权
-- admin 角色：全部 46 项权限
INSERT INTO `role_permissions` (`role_id`, `permission_id`) VALUES
(1, 1), (1, 2), (1, 3), (1, 4), (1, 5), (1, 6), (1, 7), (1, 8), (1, 9), (1, 10),
(1, 11), (1, 12), (1, 13), (1, 14), (1, 15), (1, 16), (1, 17), (1, 18), (1, 19), (1, 20),
(1, 21), (1, 22), (1, 23), (1, 24), (1, 25), (1, 26), (1, 27), (1, 28), (1, 29), (1, 30),
(1, 31), (1, 32), (1, 33), (1, 34), (1, 35), (1, 36), (1, 37), (1, 38), (1, 39), (1, 40),
(1, 41), (1, 42), (1, 43), (1, 44), (1, 45), (1, 46);

-- operator 角色：10 项只读权限
-- user:list(1), role:list(5), permission:list(10), provider:list(14), model:list(19),
-- prompt:list(23), knowledge:list(29), tool:list(35), agent:list(40), agent:read(41)
INSERT INTO `role_permissions` (`role_id`, `permission_id`) VALUES
(2, 1), (2, 5), (2, 10), (2, 14), (2, 19), (2, 23), (2, 29), (2, 35), (2, 40), (2, 41);

COMMIT;

-- =====================================================================
-- 二、演示业务数据（可选；生产上线可仅保留第一部分）
-- =====================================================================
START TRANSACTION;

-- 2.1 模型供应商（5 个）
INSERT INTO `model_providers` (`id`, `name`, `type`, `status`, `endpoint`, `api_key`, `description`) VALUES
(1, 'OpenAI',           'openai',    'connected', 'https://api.openai.com/v1', 'sk-demo-openai-key', 'OpenAI 官方 API，支持 GPT-4o 等模型'),
(2, 'Anthropic',        'anthropic', 'connected', 'https://api.anthropic.com', 'sk-ant-demo-key',   'Anthropic Claude 系列模型'),
(3, '阿里云通义千问',   'aliyun',    'connected', 'https://dashscope.aliyuncs.com/compatible-mode/v1', 'sk-demo-aliyun-key', '阿里云通义千问大模型服务'),
(4, '智谱AI',           'custom',    'connected', 'https://open.bigmodel.cn/api/paas/v4', 'sk-demo-zhipu-key', '智谱 AI GLM 系列模型'),
(5, 'DeepSeek',         'custom',    'connected', 'https://api.deepseek.com', 'sk-demo-deepseek-key', '深度求索 DeepSeek 大模型');

-- 2.2 大语言模型（10 个）
INSERT INTO `models` (`id`, `name`, `model_id`, `provider_id`, `capabilities`, `context_length`, `status`, `input_price`, `output_price`, `currency`, `is_default`, `description`) VALUES
(1,  'GPT-4o',             'gpt-4o',                         1, 'function_call,vision,streaming', 128000, 'available', 5.000000, 15.000000, 'USD', 1, 'OpenAI 旗舰多模态模型，支持视觉与工具调用'),
(2,  'GPT-4o Mini',        'gpt-4o-mini',                    1, 'function_call,streaming',        128000, 'available', 0.150000,  0.600000, 'USD', 0, '轻量高效，适合日常对话与简单任务'),
(3,  'Claude 3.5 Sonnet',  'claude-3-5-sonnet-20241022',     2, 'function_call,streaming',        200000, 'available', 3.000000, 15.000000, 'USD', 0, 'Anthropic 新一代主力模型，长上下文表现优秀'),
(4,  'Claude 3.5 Haiku',   'claude-3-5-haiku-20241022',      2, 'streaming',                      200000, 'available', 0.800000,  4.000000, 'USD', 0, 'Anthropic 轻量快速模型'),
(5,  '通义千问 Qwen-Max',  'qwen-max',                       3, 'function_call,streaming',         32000, 'available', 0.800000,  2.000000, 'USD', 0, '阿里云旗舰推理模型'),
(6,  '通义千问 Qwen-Plus', 'qwen-plus',                      3, 'function_call,streaming',        128000, 'available', 0.280000,  0.920000, 'USD', 0, '通义千问高性价比模型'),
(7,  '智谱 GLM-4',         'glm-4',                          4, 'function_call,streaming',        128000, 'available', 1.000000,  1.000000, 'USD', 0, '智谱 AI 通用大模型'),
(8,  '智谱 GLM-4-Flash',   'glm-4-flash',                    4, 'streaming',                      128000, 'available', 0.050000,  0.050000, 'USD', 0, '智谱免费轻量模型'),
(9,  'DeepSeek Chat',      'deepseek-chat',                  5, 'function_call,streaming',         64000, 'available', 0.050000,  0.280000, 'USD', 0, 'DeepSeek 通用对话模型'),
(10, 'DeepSeek Coder',     'deepseek-coder',                 5, 'streaming',                      128000, 'available', 0.140000,  0.280000, 'USD', 0, 'DeepSeek 代码生成专用模型');

-- 2.3 Prompt 模板与版本（4 个模板；1 个版本快照示例）
INSERT INTO `prompts` (`id`, `name`, `description`, `category`, `tags`, `content`, `variables`, `version`, `status`, `created_by`) VALUES
(1, '智能客服助手', '通用智能客服系统提示词', 'customer_service', '["客服","问答","通用"]',
 '你是一位专业、耐心的智能客服助手。\n请遵循以下原则：\n1. 始终使用礼貌、友好的语气回复用户。\n2. 当不确定答案时，诚实告知并建议联系人工客服。\n3. 优先使用知识库中的信息回答，不要编造事实。\n4. 回复简洁明了，避免长篇大论。\n\n用户问题：{{question}}',
 '[{"name":"question","description":"用户提出的问题","type":"string"}]', 'v1.5', 'published', 'admin'),
(2, '代码审查专家', '对代码进行专业审查并给出改进建议', 'development', '["代码","审查","开发"]',
 '你是一位资深代码审查专家。请对以下代码进行审查：\n\n代码：\n```{{language}}\n{{code}}\n```\n\n请从以下维度分析：\n1. 正确性：是否存在逻辑错误或边界问题\n2. 性能：是否有可优化的空间\n3. 安全性：是否存在潜在安全隐患\n4. 可读性：命名、结构是否清晰\n5. 给出具体改进建议',
 '[{"name":"language","description":"编程语言","type":"string"},{"name":"code","description":"待审查代码","type":"text"}]', 'v2.1', 'published', 'admin'),
(3, '文案润色助手', '润色和优化中文文案', 'writing', '["文案","润色","中文"]',
 '你是一位资深中文文案编辑。请对以下文案进行润色优化：\n\n原文：\n{{text}}\n\n要求：\n- 保持原意不变\n- 语言更流畅、专业\n- 突出核心卖点\n- 控制在 {{max_length}} 字以内',
 '[{"name":"text","description":"原始文案","type":"text"},{"name":"max_length","description":"最大字数","type":"number"}]', 'v1.3', 'published', 'admin'),
(4, '多语言翻译', '将文本翻译为指定语言', 'translation', '["翻译","多语言"]',
 '你是一位专业翻译。请将以下文本翻译为 {{target_language}}。\n要求：\n- 准确传达原意\n- 符合目标语言表达习惯\n- 保留专业术语\n\n原文：\n{{text}}',
 '[{"name":"target_language","description":"目标语言","type":"string"},{"name":"text","description":"待翻译文本","type":"text"}]', 'v0.9', 'draft', 'admin');

INSERT INTO `prompt_versions` (`id`, `prompt_id`, `version`, `content`, `changelog`, `is_current`, `published_by`, `published_at`) VALUES
(1, 2, 'v2.1', '你是一位资深代码审查专家。请对以下 {{language}} 代码进行审查：\n\n{{code}}\n\n请从正确性、性能、安全性、可读性四个维度分析并给出具体改进建议。', '补充安全性审查维度，增加输出格式约束', 1, 'admin', '2026-12-16 14:22:00');

-- 2.4 知识库、文档与分段示例
INSERT INTO `knowledge_bases` (`id`, `name`, `description`, `status`, `document_count`, `segment_count`, `embedding_model`, `chunk_method`, `chunk_size`, `chunk_overlap`, `retrieval_strategy`, `top_k`, `similarity_threshold`, `created_by`) VALUES
(1, '产品帮助中心',   '产品使用文档、常见问题与操作指南', 'ready',    4, 4, 'text-embedding-3-large', 'fixed', 500, 50, 'hybrid', 5, 0.70, 'admin'),
(2, '内部制度知识库', '人事、财务与行政制度文件及流程说明', 'empty',    0, 0, 'text-embedding-ada-002', 'fixed', 500, 50, 'hybrid', 5, 0.70, 'admin'),
(3, '技术架构文档',   '平台架构设计、接口规范与部署手册',   'indexing', 0, 0, 'bge-large-zh-v1.5',      'sentence', 600, 80, 'hybrid', 5, 0.72, 'admin'),
(4, '客服话术库',     '标准应答话术、升级流程与敏感词说明', 'error',    0, 0, 'text-embedding-ada-002', 'paragraph', 400, 40, 'vector', 4, 0.75, 'admin');

INSERT INTO `documents` (`id`, `knowledge_base_id`, `file_name`, `file_type`, `file_size`, `minio_path`, `status`, `segment_count`, `word_count`, `error_message`, `uploaded_by`, `processed_at`) VALUES
(1, 1, 'Agent 配置常见问题.md', 'md', '128 KB', '1/agent-faq.md', 'completed', 4, 5320, NULL, 'admin', '2026-12-16 10:12:00'),
(2, 1, '新用户上手指南_v3.2.pdf', 'pdf', '4.2 MB', '1/onboarding-v3.2.pdf', 'processing', 0, 0, NULL, 'admin', NULL),
(3, 1, '知识库检索调优说明.docx', 'docx', '1.1 MB', '1/kb-tuning.docx', 'processing', 0, 0, NULL, 'admin', NULL),
(4, 1, '旧版迁移指引.pdf', 'pdf', '2.8 MB', '1/migration-guide.pdf', 'failed', 0, 0, 'PDF 解析超时，请重试', 'admin', NULL);

INSERT INTO `segments` (`id`, `knowledge_base_id`, `document_id`, `position`, `content`, `word_count`, `token_count`, `hit_count`) VALUES
(1, 1, 1, 1, '首次进入平台后，可在左侧导航依次完成模型接入、Prompt 编写与 Agent 创建。', 42, 78, 246),
(2, 1, 1, 2, '创建 Agent 时核心配置包含基础信息、模型参数、系统提示词、知识库检索与工具列表五部分。', 46, 82, 198),
(3, 1, 1, 3, '知识库文档上传后会经历解析、分段与向量化三个阶段，失败文档支持重试。', 38, 74, 173),
(4, 1, 1, 4, '通过检索测试可以比较不同分段策略与 Top-K 的召回效果，建议使用真实业务问题作为测试集。', 40, 66, 142);

-- 2.5 工具（6 个）
INSERT INTO `tools` (`id`, `name`, `description`, `type`, `status`, `config`, `function_definition`, `call_count_7d`, `success_rate`, `avg_latency`, `created_by`) VALUES
(1, 'get_weather',         '查询指定城市指定日期的天气预报与温度。', 'http_api',        'enabled',  '{"method":"GET","url":"https://api.weather.example/v1/forecast"}', NULL, 8640, 99.20, 186, 'admin'),
(2, 'create_ticket',       '在工单系统中创建客户工单并返回工单编号。', 'http_api',        'enabled',  '{"method":"POST","url":"https://api.chenguang.ai/v1/tickets","timeout_ms":5000}', '{"name":"create_ticket","parameters":{"type":"object","properties":{"title":{"type":"string"},"priority":{"type":"string","enum":["low","normal","high"]}},"required":["title"]}}', 5320, 97.60, 214, 'admin'),
(3, 'knowledge_search',    '内置知识库检索工具，供 Agent 在推理中检索资料。', 'builtin',        'enabled',  '{"top_k":5,"threshold":0.7}', NULL, 24210, 98.90, 132, 'admin'),
(4, 'extract_invoice',     '从上传的发票图片中结构化抽取金额、税号与开票日期。', 'custom_function', 'enabled', '{"entry":"invoice.extract"}', NULL, 3180, 94.10, 462, 'admin'),
(5, 'send_notification',   '通过企业通讯录发送站内消息或群通知。', 'http_api',        'disabled', '{"method":"POST","url":"https://api.chenguang.ai/v1/notify"}', NULL, 1240, 99.00, 98, 'admin'),
(6, 'order_lookup',        '按订单号查询订单状态、物流与售后进度。', 'http_api',        'error',    '{"method":"GET","url":"https://api.chenguang.ai/v1/orders/{id}"}', NULL, 2760, 86.40, 580, 'admin');

-- 2.6 Agent 与 Agent 版本快照（5 个 Agent）
INSERT INTO `agents` (`id`, `name`, `description`, `type`, `status`, `model_id`, `config`, `success_rate`, `call_count_7d`, `version`, `created_by`) VALUES
(1, '智能客服助手',   '承接官网与 App 的售前售后咨询，自动检索产品帮助中心。', 'conversation', 'active',   1, '{"model":{"temperature":0.3,"max_tokens":2048},"rag":{"knowledge_base_ids":[1],"top_k":5,"threshold":0.7},"tools":["knowledge_search","create_ticket"]}', 98.40, 12840, 'v2.4', 'admin'),
(2, '代码审查专家',   '对提交的代码进行正确性、性能与安全审查并给出修改建议。', 'analysis',     'active',   3, '{"model":{"temperature":0.2,"max_tokens":4096}}', 96.20, 6820, 'v2.1', 'admin'),
(3, '文案润色助手',   '营销与运营文案的润色、改写与多风格扩写。', 'creative',   'active',   5, '{"model":{"temperature":0.7,"max_tokens":2048}}', 97.80, 4310, 'v3.1', 'admin'),
(4, '合同条款审阅',   '识别合同风险条款，抽取关键义务与违约责任并生成摘要。', 'analysis', 'inactive', 3, '{"model":{"temperature":0.1,"max_tokens":4096}}', 94.60, 1860, 'v1.2', 'admin'),
(5, '工单分派工作流', '根据工单内容分类、匹配负责人并写入工单系统。', 'workflow', 'active', 2, '{"model":{"temperature":0.0,"max_tokens":1024},"tools":["create_ticket","send_notification"]}', 99.10, 8920, 'v2.0', 'admin');

INSERT INTO `agent_versions` (`id`, `agent_id`, `version`, `config`, `changelog`, `is_current`, `published_by`, `published_at`) VALUES
(1, 1, 'v2.4', '{"model":{"temperature":0.3,"max_tokens":2048},"rag":{"knowledge_base_ids":[1],"top_k":5,"threshold":0.7},"tools":["knowledge_search","create_ticket"]}', '优化知识库召回阈值，新增工单创建工具', 1, 'admin', '2026-12-17 14:20:00'),
(2, 2, 'v2.1', '{"model":{"temperature":0.2,"max_tokens":4096}}', '补充安全性审查维度，增加输出格式约束', 1, 'admin', '2026-12-16 14:22:00'),
(3, 3, 'v3.1', '{"model":{"temperature":0.7,"max_tokens":2048}}', '优化营销文案风格模板', 1, 'admin', '2026-12-15 09:10:00'),
(4, 4, 'v1.2', '{"model":{"temperature":0.1,"max_tokens":4096}}', '增加违约金条款抽取规则', 1, 'admin', '2026-12-12 16:40:00'),
(5, 5, 'v2.0', '{"model":{"temperature":0.0,"max_tokens":1024},"tools":["create_ticket","send_notification"]}', '接入工单创建与通知工具', 1, 'admin', '2026-12-17 11:05:00');

COMMIT;

-- =====================================================================
-- 三、初始化结果自检（可选）
-- =====================================================================
-- SELECT COUNT(*) AS permission_count FROM permissions;                          -- 期望 46
-- SELECT r.code, COUNT(rp.permission_id) FROM roles r
--   LEFT JOIN role_permissions rp ON rp.role_id = r.id GROUP BY r.code;           -- admin=46, operator=10
-- SELECT u.username, u.is_superuser, r.code FROM users u
--   JOIN user_roles ur ON ur.user_id = u.id JOIN roles r ON r.id = ur.role_id;    -- admin / 1 / admin
