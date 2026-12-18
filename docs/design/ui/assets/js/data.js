/* 辰光 Agent · 原型模拟数据 */
window.CG_DATA = {
  currentUser: {
    id: 1,
    username: 'admin',
    name: '林知行',
    email: 'admin@chenguang.ai',
    title: '平台管理员',
    isSuperuser: true,
    roles: ['admin']
  },

  nav: [
    { group: '', items: [
      { id: 'dashboard', label: '工作台', href: 'dashboard.html', icon: 'grid' }
    ]},
    { group: '构建', items: [
      { id: 'agents', label: 'Agent 管理', href: 'agents.html', icon: 'bot' },
      { id: 'models', label: '模型管理', href: 'models.html', icon: 'cpu' },
      { id: 'prompts', label: 'Prompt 管理', href: 'prompts.html', icon: 'file' },
      { id: 'knowledge', label: '知识库', href: 'knowledge.html', icon: 'database' },
      { id: 'tools', label: '工具管理', href: 'tools.html', icon: 'wrench' }
    ]},
    { group: '洞察', items: [
      { id: 'conversations', label: '对话日志', href: 'conversations.html', icon: 'message' },
      { id: 'analytics', label: '数据统计', href: 'analytics.html', icon: 'chart' }
    ]},
    { group: '系统', items: [
      { id: 'system-users', label: '用户管理', href: 'system-users.html', icon: 'users', perm: 'user:list' },
      { id: 'system-roles', label: '角色管理', href: 'system-roles.html', icon: 'shield', perm: 'role:list' },
      { id: 'system-permissions', label: '权限管理', href: 'system-permissions.html', icon: 'key', perm: 'permission:list' },
      { id: 'system-api-keys', label: 'API 密钥', href: 'system-api-keys.html', icon: 'lock' },
      { id: 'system-audit', label: '审计日志', href: 'system-audit.html', icon: 'list' },
      { id: 'system-alerts', label: '告警规则', href: 'system-alerts.html', icon: 'bell' },
      { id: 'system-settings', label: '系统配置', href: 'system-settings.html', icon: 'settings' }
    ]}
  ],

  permissionCatalog: [
    { module: 'user', name: '用户', codes: [
      ['user:list', '查看用户'], ['user:create', '创建用户'], ['user:delete', '删除用户'], ['user:assign-role', '分配角色']
    ]},
    { module: 'role', name: '角色', codes: [
      ['role:list', '查看角色'], ['role:create', '创建角色'], ['role:update', '修改角色'], ['role:delete', '删除角色'], ['role:assign-permission', '分配权限']
    ]},
    { module: 'permission', name: '权限', codes: [
      ['permission:list', '查看权限'], ['permission:create', '创建权限'], ['permission:update', '修改权限'], ['permission:delete', '删除权限']
    ]},
    { module: 'provider', name: '供应商', codes: [
      ['provider:list', '查看供应商'], ['provider:create', '创建供应商'], ['provider:update', '修改供应商'], ['provider:delete', '删除供应商'], ['provider:test', '测试连接']
    ]},
    { module: 'model', name: '模型', codes: [
      ['model:list', '查看模型'], ['model:create', '添加模型'], ['model:update', '修改模型'], ['model:delete', '删除模型']
    ]},
    { module: 'prompt', name: 'Prompt', codes: [
      ['prompt:list', '查看 Prompt'], ['prompt:create', '创建 Prompt'], ['prompt:update', '修改 Prompt'], ['prompt:delete', '删除 Prompt'], ['prompt:publish', '发布版本'], ['prompt:rollback', '回滚版本']
    ]},
    { module: 'knowledge', name: '知识库', codes: [
      ['knowledge:list', '查看知识库'], ['knowledge:create', '创建知识库'], ['knowledge:update', '修改知识库'], ['knowledge:delete', '删除知识库'], ['knowledge:upload', '上传文档'], ['knowledge:test', '检索测试']
    ]},
    { module: 'tool', name: '工具', codes: [
      ['tool:list', '查看工具'], ['tool:create', '注册工具'], ['tool:update', '修改工具'], ['tool:delete', '删除工具'], ['tool:test', '测试工具']
    ]},
    { module: 'agent', name: 'Agent', codes: [
      ['agent:list', '查看 Agent 列表'], ['agent:read', '查看 Agent 详情'], ['agent:create', '创建 Agent'], ['agent:update', '修改 Agent'], ['agent:delete', '删除 Agent'], ['agent:publish', '发布与启停'], ['agent:rollback', '回滚版本']
    ]}
  ],

  providers: [
    { id: 1, name: 'OpenAI', type: 'openai', status: 'connected', endpoint: 'https://api.openai.com/v1', models: 4, latency: '312 ms', key: 'sk-demo-••••••••7f2a' },
    { id: 2, name: 'Anthropic', type: 'anthropic', status: 'connected', endpoint: 'https://api.anthropic.com', models: 3, latency: '268 ms', key: 'sk-ant-••••••••c91e' },
    { id: 3, name: '阿里云通义千问', type: 'aliyun', status: 'connected', endpoint: 'https://dashscope.aliyuncs.com/compatible-mode/v1', models: 2, latency: '184 ms', key: 'sk-ali-••••••••4b07' },
    { id: 4, name: '智谱 AI', type: 'custom', status: 'connected', endpoint: 'https://open.bigmodel.cn/api/paas/v4', models: 2, latency: '209 ms', key: 'sk-zp-••••••••a2d5' },
    { id: 5, name: 'DeepSeek', type: 'custom', status: 'degraded', endpoint: 'https://api.deepseek.com', models: 2, latency: '642 ms', key: 'sk-ds-••••••••9e31' }
  ],

  models: [
    { id: 1, name: 'GPT-4o', model_id: 'gpt-4o', provider: 'OpenAI', status: 'available', caps: ['function_call', 'vision', 'streaming'], context: 128000, input: 5.0, output: 15.0, isDefault: true, calls7d: 28410 },
    { id: 2, name: 'GPT-4o Mini', model_id: 'gpt-4o-mini', provider: 'OpenAI', status: 'available', caps: ['function_call', 'streaming'], context: 128000, input: 0.15, output: 0.6, calls7d: 41280 },
    { id: 3, name: 'Claude 3.5 Sonnet', model_id: 'claude-3-5-sonnet-20241022', provider: 'Anthropic', status: 'available', caps: ['function_call', 'streaming'], context: 200000, input: 3.0, output: 15.0, calls7d: 19320 },
    { id: 4, name: 'Claude 3.5 Haiku', model_id: 'claude-3-5-haiku-20241022', provider: 'Anthropic', status: 'available', caps: ['streaming'], context: 200000, input: 0.8, output: 4.0, calls7d: 9640 },
    { id: 5, name: '通义千问 Qwen-Max', model_id: 'qwen-max', provider: '阿里云通义千问', status: 'available', caps: ['function_call', 'streaming'], context: 32000, input: 0.8, output: 2.0, calls7d: 12860 },
    { id: 6, name: '通义千问 Qwen-Plus', model_id: 'qwen-plus', provider: '阿里云通义千问', status: 'available', caps: ['function_call', 'streaming'], context: 128000, input: 0.28, output: 0.92, calls7d: 15890 },
    { id: 7, name: '智谱 GLM-4', model_id: 'glm-4', provider: '智谱 AI', status: 'available', caps: ['function_call', 'streaming'], context: 128000, input: 1.0, output: 1.0, calls7d: 7340 },
    { id: 8, name: '智谱 GLM-4-Flash', model_id: 'glm-4-flash', provider: '智谱 AI', status: 'rate_limited', caps: ['streaming'], context: 128000, input: 0.05, output: 0.05, calls7d: 3620 },
    { id: 9, name: 'DeepSeek Chat', model_id: 'deepseek-chat', provider: 'DeepSeek', status: 'available', caps: ['function_call', 'streaming'], context: 64000, input: 0.05, output: 0.28, calls7d: 22150 },
    { id: 10, name: 'DeepSeek Coder', model_id: 'deepseek-coder', provider: 'DeepSeek', status: 'available', caps: ['streaming'], context: 128000, input: 0.14, output: 0.28, calls7d: 6320 }
  ],

  agents: [
    { id: 1, name: '智能客服助手', desc: '承接官网与 App 的售前售后咨询，自动检索产品帮助中心。', type: 'conversation', status: 'active', model: 'GPT-4o', success: 98.4, calls: 12840, version: 'v2.4', updated: '2026-12-17', icon: 'bot', tone: 'blue' },
    { id: 2, name: '代码审查专家', desc: '对提交的代码进行正确性、性能与安全审查并给出修改建议。', type: 'analysis', status: 'active', model: 'Claude 3.5 Sonnet', success: 96.2, calls: 6820, version: 'v1.8', updated: '2026-12-16', icon: 'code', tone: 'cyan' },
    { id: 3, name: '文案润色助手', desc: '营销与运营文案的润色、改写与多风格扩写。', type: 'creative', status: 'active', model: 'Qwen-Max', success: 97.8, calls: 4310, version: 'v3.1', updated: '2026-12-15', icon: 'pen', tone: 'teal' },
    { id: 4, name: '合同条款审阅', desc: '识别合同风险条款，抽取关键义务与违约责任并生成摘要。', type: 'analysis', status: 'inactive', model: 'Claude 3.5 Sonnet', success: 94.6, calls: 1860, version: 'v1.2', updated: '2026-12-12', icon: 'file', tone: 'blue' },
    { id: 5, name: '工单分派工作流', desc: '根据工单内容分类、匹配负责人并写入工单系统。', type: 'workflow', status: 'active', model: 'GPT-4o Mini', success: 99.1, calls: 8920, version: 'v2.0', updated: '2026-12-17', icon: 'workflow', tone: 'green' },
    { id: 6, name: '周报生成助手', desc: '汇总多源任务与对话记录，生成结构化团队周报。', type: 'conversation', status: 'draft', model: 'DeepSeek Chat', success: 0, calls: 0, version: 'v0.3', updated: '2026-12-18', icon: 'doc', tone: 'slate' },
    { id: 7, name: '数据分析问数', desc: '通过自然语言查询业务指标，并返回图表与口径说明。', type: 'tool', status: 'error', model: 'GPT-4o', success: 88.3, calls: 2140, version: 'v1.4', updated: '2026-12-14', icon: 'chart', tone: 'amber' },
    { id: 8, name: '多语言翻译', desc: '面向产品文档与客服话术的多语种翻译与术语统一。', type: 'tool', status: 'active', model: 'Qwen-Plus', success: 98.9, calls: 5640, version: 'v2.2', updated: '2026-12-13', icon: 'globe', tone: 'cyan' }
  ],

  prompts: [
    { id: 1, name: '智能客服助手', desc: '通用智能客服系统提示词，约束礼貌语气与知识库引用。', category: 'customer_service', tags: ['客服', '问答', '通用'], version: 'v1.5', status: 'published', usage: 12840, updated: '2026-12-17' },
    { id: 2, name: '代码审查专家', desc: '从正确性、性能、安全、可读性四个维度审查代码。', category: 'development', tags: ['代码', '审查', '开发'], version: 'v2.1', status: 'published', usage: 6820, updated: '2026-12-16' },
    { id: 3, name: '文案润色助手', desc: '保持原意不变，提升营销文案的流畅度与专业度。', category: 'writing', tags: ['文案', '润色', '中文'], version: 'v1.3', status: 'published', usage: 4310, updated: '2026-12-15' },
    { id: 4, name: '多语言翻译', desc: '指定目标语言翻译文本，保留专业术语与格式。', category: 'translation', tags: ['翻译', '多语言'], version: 'v0.9', status: 'draft', usage: 5640, updated: '2026-12-12' },
    { id: 5, name: '会议纪要提炼', desc: '将会议转写文本整理为决议、待办与风险项。', category: 'productivity', tags: ['会议', '摘要'], version: 'v1.1', status: 'published', usage: 2380, updated: '2026-12-11' },
    { id: 6, name: 'SQL 生成器', desc: '根据表结构说明与业务问题生成只读查询 SQL。', category: 'development', tags: ['SQL', '数据'], version: 'v0.4', status: 'draft', usage: 960, updated: '2026-12-10' }
  ],

  promptVersions: [
    { version: 'v2.1', status: 'published', current: true, author: '林知行', date: '2026-12-16 14:22', note: '补充安全性审查维度，增加输出格式约束' },
    { version: 'v2.0', status: 'published', current: false, author: '周若溪', date: '2026-12-08 10:05', note: '重构角色设定与评分标准' },
    { version: 'v1.2', status: 'published', current: false, author: '周若溪', date: '2026-11-21 16:40', note: '支持 language/code 双变量注入' },
    { version: 'v1.0', status: 'archived', current: false, author: '林知行', date: '2026-11-02 09:18', note: '初始版本' }
  ],

  kbs: [
    { id: 1, name: '产品帮助中心', desc: '产品使用文档、常见问题与操作指南', status: 'ready', docs: 42, segments: 1860, size: '86 MB', embedding: 'text-embedding-3-large', updated: '2026-12-17' },
    { id: 2, name: '内部制度知识库', desc: '人事、财务与行政制度文件及流程说明', status: 'ready', docs: 28, segments: 1124, size: '54 MB', embedding: 'text-embedding-ada-002', updated: '2026-12-15' },
    { id: 3, name: '技术架构文档', desc: '平台架构设计、接口规范与部署手册', status: 'indexing', docs: 16, segments: 640, size: '31 MB', embedding: 'bge-large-zh-v1.5', updated: '2026-12-18' },
    { id: 4, name: '客服话术库', desc: '标准应答话术、升级流程与敏感词说明', status: 'error', docs: 9, segments: 210, size: '12 MB', embedding: 'text-embedding-ada-002', updated: '2026-12-14' }
  ],

  documents: [
    { id: 101, kb: '产品帮助中心', name: '新用户上手指南_v3.2.pdf', type: 'pdf', size: '4.2 MB', status: 'completed', segments: 86, words: 18420, uploaded: '2026-12-16' },
    { id: 102, kb: '产品帮助中心', name: 'Agent 配置常见问题.md', type: 'md', size: '128 KB', status: 'completed', segments: 24, words: 5320, uploaded: '2026-12-16' },
    { id: 103, kb: '产品帮助中心', name: '知识库检索调优说明.docx', type: 'docx', size: '1.1 MB', status: 'processing', segments: 0, words: 0, uploaded: '2026-12-18' },
    { id: 104, kb: '产品帮助中心', name: '开放 API 接入示例.txt', type: 'txt', size: '46 KB', status: 'completed', segments: 12, words: 2410, uploaded: '2026-12-15' },
    { id: 105, kb: '产品帮助中心', name: '旧版迁移指引.pdf', type: 'pdf', size: '2.8 MB', status: 'failed', segments: 0, words: 0, uploaded: '2026-12-14' },
    { id: 106, kb: '产品帮助中心', name: '权限与角色说明.html', type: 'html', size: '88 KB', status: 'pending', segments: 0, words: 0, uploaded: '2026-12-18' }
  ],

  segments: [
    { id: 1, pos: 1, text: '首次进入平台后，可在左侧导航依次完成模型接入、Prompt 编写与 Agent 创建。推荐先在工作台确认默认模型与嵌入模型的可用性。', tokens: 78, hits: 246 },
    { id: 2, pos: 2, text: '创建 Agent 时核心配置包含基础信息、模型参数、系统提示词、知识库检索与工具列表五部分。保存草稿后可随时调试。', tokens: 82, hits: 198 },
    { id: 3, pos: 3, text: '知识库文档上传后会经历解析、分段与向量化三个阶段。可在文档列表中查看处理状态，失败文档支持重试。', tokens: 74, hits: 173 },
    { id: 4, pos: 4, text: '通过检索测试可以比较不同分段策略与 Top-K 的召回效果，建议使用真实业务问题作为测试集。', tokens: 66, hits: 142 }
  ],

  retrievalResults: [
    { rank: 1, score: 0.923, doc: 'Agent 配置常见问题.md', seg: '分段 #12', text: '配置 Agent 时，可在「知识库检索」中选择一个或多个知识库，并设置 Top-K 与相似度阈值。建议 Top-K 设为 3-5，阈值 0.7 以上可减少无关召回。' },
    { rank: 2, score: 0.874, doc: '新用户上手指南_v3.2.pdf', seg: '分段 #38', text: '知识库检索策略支持向量检索、全文检索与混合检索三种模式。默认的混合检索会融合语义相似度与关键词匹配得分。' },
    { rank: 3, score: 0.812, doc: '知识库检索调优说明.docx', seg: '分段 #07', text: '当召回结果偏少时，可适当降低相似度阈值或增大 Top-K；当结果噪声较多时，应先检查分段大小与重叠 Token 数。' },
    { rank: 4, score: 0.768, doc: '产品帮助中心 FAQ', seg: '分段 #21', text: '检索测试页面会展示每个分段的相似度分数、来源文档与命中次数，便于定位知识库内容缺口。' }
  ],

  tools: [
    { id: 1, name: 'get_weather', desc: '查询指定城市指定日期的天气预报与温度。', type: 'http_api', status: 'enabled', calls: 8640, success: 99.2, latency: 186, icon: 'cloud' },
    { id: 2, name: 'create_ticket', desc: '在工单系统中创建客户工单并返回工单编号。', type: 'http_api', status: 'enabled', calls: 5320, success: 97.6, latency: 214, icon: 'ticket' },
    { id: 3, name: 'knowledge_search', desc: '内置知识库检索工具，供 Agent 在推理中检索资料。', type: 'builtin', status: 'enabled', calls: 24210, success: 98.9, latency: 132, icon: 'database' },
    { id: 4, name: 'extract_invoice', desc: '从上传的发票图片中结构化抽取金额、税号与开票日期。', type: 'custom_function', status: 'enabled', calls: 3180, success: 94.1, latency: 462, icon: 'doc' },
    { id: 5, name: 'send_notification', desc: '通过企业通讯录发送站内消息或群通知。', type: 'http_api', status: 'disabled', calls: 1240, success: 99.0, latency: 98, icon: 'bell' },
    { id: 6, name: 'order_lookup', desc: '按订单号查询订单状态、物流与售后进度。', type: 'http_api', status: 'error', calls: 2760, success: 86.4, latency: 580, icon: 'search' }
  ],

  conversations: [
    { id: 'c-2401', agent: '智能客服助手', user: '用户-8842', turns: 8, tokens: 6420, cost: 0.084, satisfaction: 'satisfied', date: '2026-12-17 16:42', channel: 'Web' },
    { id: 'c-2400', agent: '代码审查专家', user: '周若溪', turns: 4, tokens: 11840, cost: 0.162, satisfaction: 'satisfied', date: '2026-12-17 15:18', channel: '控制台' },
    { id: 'c-2399', agent: '工单分派工作流', user: '系统触发', turns: 3, tokens: 1860, cost: 0.007, satisfaction: 'neutral', date: '2026-12-17 14:55', channel: 'API' },
    { id: 'c-2398', agent: '智能客服助手', user: '用户-5127', turns: 12, tokens: 9240, cost: 0.121, satisfaction: 'unsatisfied', date: '2026-12-17 13:06', channel: 'Web' },
    { id: 'c-2397', agent: '文案润色助手', user: '陈嘉禾', turns: 5, tokens: 3480, cost: 0.028, satisfaction: 'satisfied', date: '2026-12-17 11:32', channel: '控制台' },
    { id: 'c-2396', agent: '多语言翻译', user: '用户-3301', turns: 6, tokens: 4120, cost: 0.016, satisfaction: 'satisfied', date: '2026-12-17 10:14', channel: 'API' },
    { id: 'c-2395', agent: '数据分析问数', user: '王砚秋', turns: 4, tokens: 5260, cost: 0.058, satisfaction: 'neutral', date: '2026-12-16 17:48', channel: '控制台' },
    { id: 'c-2394', agent: '智能客服助手', user: '用户-9046', turns: 5, tokens: 3140, cost: 0.041, satisfaction: 'satisfied', date: '2026-12-16 16:21', channel: 'Web' }
  ],

  turns: [
    { role: 'user', content: '你好，我想了解一下企业版账单为什么比上个月多了将近一倍？', time: '16:40:12' },
    { role: 'assistant', content: '您好，我来帮您核对。企业版按实际 Token 消耗与知识库存储计费。我先查询您近两个月的用量变化与模型调用分布，请稍等。', time: '16:40:18', trace: [
      { step: '意图识别', desc: 'billing_question', ms: 38, tone: 'blue' },
      { step: '知识检索', desc: '命中 3 个分段 · 账单计费规则', ms: 186, tone: 'teal' },
      { step: '工具调用', desc: 'billing_usage_summary({ month: "2026-12" })', ms: 420, tone: 'amber' },
      { step: '模型生成', desc: 'GPT-4o · 输入 1,248 tokens · 输出 286 tokens', ms: 1240, tone: 'blue' }
    ]},
    { role: 'user', content: '主要多在哪里？我们人数没有变化。', time: '16:41:02' },
    { role: 'assistant', content: '从用量看，费用增长主要来自「数据分析问数」Agent：过去 30 天调用量环比增长 218%，其中 GPT-4o 长上下文请求占新增成本的 71%。建议为该 Agent 切换到 GPT-4o Mini 处理常规问数，仅复杂分析保留 GPT-4o。', time: '16:41:09', trace: [
      { step: '数据聚合', desc: '按 Agent 与模型拆分近 30 天用量', ms: 312, tone: 'teal' },
      { step: '模型生成', desc: 'GPT-4o · 输入 2,104 tokens · 输出 412 tokens', ms: 1610, tone: 'blue' }
    ]}
  ],

  users: [
    { id: 1, username: 'admin', name: '林知行', email: 'admin@chenguang.ai', roles: ['admin'], status: 'active', lastLogin: '2026-12-18 09:12' },
    { id: 2, username: 'zhangsan', name: '张三', email: 'zhangsan@chenguang.ai', roles: ['operator'], status: 'active', lastLogin: '2026-12-17 18:04' },
    { id: 3, username: 'zhouxi', name: '周若溪', email: 'zhouxi@chenguang.ai', roles: ['developer'], status: 'active', lastLogin: '2026-12-18 08:46' },
    { id: 4, username: 'chenjiahe', name: '陈嘉禾', email: 'chenjiahe@chenguang.ai', roles: ['operator'], status: 'active', lastLogin: '2026-12-17 15:22' },
    { id: 5, username: 'wangyanqiu', name: '王砚秋', email: 'wangyanqiu@chenguang.ai', roles: ['developer', 'operator'], status: 'active', lastLogin: '2026-12-16 17:40' },
    { id: 6, username: 'liyan', name: '李研', email: 'liyan@chenguang.ai', roles: ['operator'], status: 'disabled', lastLogin: '2026-12-10 11:05' },
    { id: 7, username: 'zhaoming', name: '赵明', email: 'zhaoming@chenguang.ai', roles: ['viewer'], status: 'active', lastLogin: '2026-12-15 09:31' },
    { id: 8, username: 'sunqi', name: '孙琪', email: 'sunqi@chenguang.ai', roles: ['viewer'], status: 'active', lastLogin: '2026-12-14 14:18' }
  ],

  roles: [
    { id: 1, code: 'admin', name: '管理员', desc: '系统管理员，拥有全部权限', builtin: true, users: 1, permissionCount: 46, tone: 'blue' },
    { id: 2, code: 'operator', name: '运营人员', desc: '业务模块只读，可查看用户、角色与权限', builtin: true, users: 3, permissionCount: 10, tone: 'cyan' },
    { id: 3, code: 'viewer', name: '只读访客', desc: '仅可查看工作台与个人设置', builtin: false, users: 2, permissionCount: 0, tone: 'slate' },
    { id: 4, code: 'developer', name: '开发者', desc: '可管理 Agent、Prompt、模型与工具', builtin: false, users: 2, permissionCount: 28, tone: 'teal' }
  ],

  apiKeys: [
    { id: 1, name: '生产环境 · 客服集成', key: 'cg_live_••••••••••••a93f', perms: '对话调用', rate: '600 req/min', status: 'active', calls: 184200, created: '2026-10-12' },
    { id: 2, name: '测试环境 · 回归脚本', key: 'cg_test_••••••••••••7c21', perms: '对话调用 · 模型列表', rate: '120 req/min', status: 'active', calls: 23860, created: '2026-11-03' },
    { id: 3, name: '数据平台 · 离线评测', key: 'cg_live_••••••••••••4e08', perms: '对话调用 · 数据分析', rate: '300 req/min', status: 'revoked', calls: 48210, created: '2026-09-21' }
  ],

  auditLogs: [
    { time: '2026-12-18 09:12', user: 'admin', action: '登录', module: '认证', target: '会话', ip: '10.12.4.18', result: 'success' },
    { time: '2026-12-18 08:56', user: 'admin', action: '修改角色权限', module: '角色管理', target: '开发者 / +4 项', ip: '10.12.4.18', result: 'success' },
    { time: '2026-12-18 08:46', user: 'zhouxi', action: '发布 Agent 版本', module: 'Agent 管理', target: '代码审查专家 v2.1', ip: '10.12.7.42', result: 'success' },
    { time: '2026-12-17 18:04', user: 'zhangsan', action: '查看知识库', module: '知识库', target: '产品帮助中心', ip: '10.12.9.61', result: 'success' },
    { time: '2026-12-17 17:31', user: 'zhangsan', action: '创建 Agent', module: 'Agent 管理', target: 'POST /api/v1/agents', ip: '10.12.9.61', result: 'denied' },
    { time: '2026-12-17 16:20', user: 'admin', action: '上传文档', module: '知识库', target: '权限与角色说明.html', ip: '10.12.4.18', result: 'success' },
    { time: '2026-12-17 14:03', user: 'liyan', action: '登录', module: '认证', target: '账号已禁用', ip: '10.12.11.27', result: 'failed' },
    { time: '2026-12-17 11:40', user: 'admin', action: '创建用户', module: '用户管理', target: 'sunqi', ip: '10.12.4.18', result: 'success' }
  ],

  alertRules: [
    { id: 1, name: '模型调用失败率过高', metric: 'Agent 错误率', condition: '5 分钟内 > 5%', severity: 'high', status: 'enabled', channels: ['站内信', '邮件'], updated: '2026-12-12' },
    { id: 2, name: 'Token 消耗异常增长', metric: '日 Token 用量', condition: '日环比 > 50%', severity: 'medium', status: 'enabled', channels: ['邮件'], updated: '2026-12-10' },
    { id: 3, name: '供应商连接超时', metric: '供应商延迟', condition: '连续 3 次 > 2000ms', severity: 'high', status: 'enabled', channels: ['站内信'], updated: '2026-12-08' },
    { id: 4, name: '知识库索引失败', metric: '文档处理失败数', condition: '30 分钟内 > 3 篇', severity: 'medium', status: 'disabled', channels: ['站内信', '邮件'], updated: '2026-11-28' },
    { id: 5, name: '月度费用接近预算', metric: '月度费用', condition: '达到预算 80%', severity: 'low', status: 'enabled', channels: ['邮件'], updated: '2026-11-20' }
  ],

  usageSeries: [42, 54, 48, 61, 58, 74, 69, 82, 78, 94, 88, 102, 96, 114, 108, 126, 118, 136, 129, 148, 141, 158, 152, 170],
  costSeries: [12, 15, 14, 18, 17, 22, 20, 25, 24, 29, 27, 32, 30, 36, 34, 40, 38, 44, 42, 48, 46, 52, 50, 56],
  labels: ['11-25', '11-27', '11-29', '12-01', '12-03', '12-05', '12-07', '12-09', '12-11', '12-13', '12-15', '12-17']
};
