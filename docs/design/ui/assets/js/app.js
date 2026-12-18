/* 辰光 Agent · 原型交互与页面渲染
   纯原生 JS · 无依赖 · 数据来自 data.js */
(function () {
  'use strict';

  var D = window.CG_DATA;
  var ROLE_KEY = 'cg_demo_role';
  var role = localStorage.getItem(ROLE_KEY) || 'admin';

  var OPERATOR_PERMS = [
    'user:list', 'role:list', 'permission:list',
    'provider:list', 'model:list', 'prompt:list', 'knowledge:list', 'tool:list', 'agent:list', 'agent:read'
  ];

  function hasPerm(code) {
    if (!code) return true;
    if (role === 'admin') return true;
    return OPERATOR_PERMS.indexOf(code) > -1;
  }

  /* ---------------- Icons ---------------- */
  var ICONS = {
    grid: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
    bot: '<rect x="4" y="8" width="16" height="12" rx="3"/><path d="M12 8V4"/><circle cx="12" cy="3" r="1"/><circle cx="9" cy="14" r="1"/><circle cx="15" cy="14" r="1"/><path d="M9 17h6"/>',
    cpu: '<rect x="6" y="6" width="12" height="12" rx="2"/><rect x="9.5" y="9.5" width="5" height="5" rx="1"/><path d="M9 2v4M15 2v4M9 18v4M15 18v4M2 9h4M2 15h4M18 9h4M18 15h4"/>',
    file: '<path d="M6 3h8l4 4v14H6z"/><path d="M14 3v4h4"/><path d="M9 12h6M9 16h6"/>',
    database: '<ellipse cx="12" cy="5" rx="8" ry="3"/><path d="M4 5v6c0 1.7 3.6 3 8 3s8-1.3 8-3V5"/><path d="M4 11v6c0 1.7 3.6 3 8 3s8-1.3 8-3v-6"/>',
    wrench: '<path d="M14.7 6.3a4 4 0 0 0-5.4 5.4L4 17l3 3 5.3-5.3a4 4 0 0 0 5.4-5.4l-2.5 2.5-2.5-2.5z"/>',
    message: '<path d="M4 5h16v11H9l-5 4z"/><path d="M8 9h8M8 12h5"/>',
    chart: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
    users: '<circle cx="9" cy="8" r="3"/><path d="M3 20c0-3 3-5 6-5s6 2 6 5"/><circle cx="17" cy="9" r="2.5"/><path d="M16 15c2.8 0 5 1.6 5 4"/>',
    shield: '<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/><path d="M9 12l2 2 4-4"/>',
    key: '<circle cx="8" cy="15" r="4"/><path d="M11 12l9-9 3 3-3 3 2 2-3 3-2-2-3 3"/>',
    list: '<path d="M8 6h13M8 12h13M8 18h13"/><circle cx="4" cy="6" r="1"/><circle cx="4" cy="12" r="1"/><circle cx="4" cy="18" r="1"/>',
    bell: '<path d="M6 16V11a6 6 0 1 1 12 0v5l2 2H4z"/><path d="M10 21h4"/>',
    settings: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M4.2 4.2l2.1 2.1M17.7 17.7l2.1 2.1M2 12h3M19 12h3M4.2 19.8l2.1-2.1M17.7 6.3l2.1-2.1"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="M21 21l-4.4-4.4"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    filter: '<path d="M4 5h16l-6 7v6l-4-2v-4z"/>',
    arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
    download: '<path d="M12 4v11M7 11l5 5 5-5M4 20h16"/>',
    upload: '<path d="M12 16V5M7 9l5-5 5 5M4 20h16"/>',
    play: '<path d="M7 4l12 8-12 8z"/>',
    pause: '<path d="M8 5v14M16 5v14"/>',
    check: '<path d="M5 12l5 5 9-10"/>',
    x: '<path d="M6 6l12 12M18 6L6 18"/>',
    chevron: '<path d="M6 9l6 6 6-6"/>',
    logout: '<path d="M10 4H5v16h5M15 8l4 4-4 4M19 12H9"/>',
    sliders: '<path d="M4 7h10M18 7h2M4 17h4M12 17h8"/><circle cx="16" cy="7" r="2"/><circle cx="10" cy="17" r="2"/>',
    layers: '<path d="M12 3l9 5-9 5-9-5z"/><path d="M3 13l9 5 9-5"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    zap: '<path d="M13 2L4 14h7l-1 8 9-12h-7z"/>',
    activity: '<path d="M3 12h4l3-8 4 16 3-8h4"/>',
    link: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
    lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
    code: '<path d="M8 7l-5 5 5 5M16 7l5 5-5 5M14 4l-4 16"/>',
    pen: '<path d="M4 20l4-1 11-11-3-3L5 16z"/><path d="M14 6l3 3"/>',
    workflow: '<rect x="3" y="4" width="6" height="5" rx="1"/><rect x="15" y="15" width="6" height="5" rx="1"/><rect x="9" y="15" width="4" height="5" rx="1"/><path d="M6 9v4h12v2M11 13v2"/>',
    doc: '<path d="M6 3h8l4 4v14H6z"/><path d="M14 3v4h4M9 13h6M9 17h4"/>',
    globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18"/>',
    cloud: '<path d="M7 18a4 4 0 0 1-.5-8 6 6 0 0 1 11.5 1.5A3.5 3.5 0 0 1 17 18z"/>',
    ticket: '<path d="M4 7h16v4a2 2 0 0 0 0 4v2H4v-2a2 2 0 0 0 0-4z"/><path d="M10 7v10"/>',
    eye: '<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
    refresh: '<path d="M20 11a8 8 0 1 0-2 6"/><path d="M20 4v7h-7"/>',
    send: '<path d="M3 11l18-8-8 18-2-8z"/>',
    trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>',
    edit: '<path d="M4 20h4l11-11-4-4L4 16z"/><path d="M13 6l4 4"/>',
    copy: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/>',
    external: '<path d="M14 4h6v6M20 4l-9 9"/><path d="M18 14v5H5V6h5"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 4-6 8-6s8 2 8 6"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7v.5"/>'
  };

  function icon(name, cls) {
    var p = ICONS[name] || ICONS.info;
    return '<svg class="' + (cls || '') + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + p + '</svg>';
  }

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c];
    });
  }

  function money(n) { return '¥' + Number(n).toFixed(2); }

  /* ---------------- Status ---------------- */
  var STATUS = {
    active: ['运行中', 'teal'], available: ['可用', 'teal'], connected: ['已连接', 'teal'],
    ready: ['就绪', 'teal'], completed: ['已完成', 'teal'], enabled: ['已启用', 'teal'],
    published: ['已发布', 'teal'], success: ['成功', 'teal'], satisfied: ['满意', 'teal'],
    inactive: ['已停用', 'slate'], draft: ['草稿', 'slate'], disabled: ['已禁用', 'slate'],
    pending: ['待处理', 'slate'], archived: ['已归档', 'slate'], neutral: ['一般', 'slate'],
    revoked: ['已撤销', 'amber'], error: ['异常', 'amber'], failed: ['失败', 'amber'],
    unsatisfied: ['不满意', 'amber'], degraded: ['延迟偏高', 'amber'], denied: ['已拒绝', 'amber'],
    processing: ['处理中', 'blue'], indexing: ['索引中', 'blue'], rate_limited: ['限流', 'blue'],
    enabled2: ['已启用', 'teal'], high: ['高', 'amber'], medium: ['中', 'blue'], low: ['低', 'slate']
  };
  function badge(status, label) {
    var m = STATUS[status] || [status, 'slate'];
    return '<span class="badge badge-' + m[1] + '"><i class="dot"></i>' + esc(label || m[0]) + '</span>';
  }

  /* ---------------- Charts (inline SVG) ---------------- */
  function linePoints(series, w, h, pad) {
    var max = Math.max.apply(null, series) * 1.15;
    var min = 0;
    var step = (w - pad * 2) / (series.length - 1);
    return series.map(function (v, i) {
      return [pad + i * step, h - pad - ((v - min) / (max - min)) * (h - pad * 2)];
    });
  }
  function smoothPath(pts) {
    if (!pts.length) return '';
    var d = 'M' + pts[0][0].toFixed(1) + ' ' + pts[0][1].toFixed(1);
    for (var i = 0; i < pts.length - 1; i++) {
      var p0 = pts[i], p1 = pts[i + 1];
      var cx = (p0[0] + p1[0]) / 2;
      d += ' C' + cx.toFixed(1) + ' ' + p0[1].toFixed(1) + ',' + cx.toFixed(1) + ' ' + p1[1].toFixed(1) + ',' + p1[0].toFixed(1) + ' ' + p1[1].toFixed(1);
    }
    return d;
  }
  function areaChart(series, opts) {
    opts = opts || {};
    var w = 560, h = 180, pad = 18;
    var pts = linePoints(series, w, h, pad);
    var line = smoothPath(pts);
    var area = line + ' L' + pts[pts.length - 1][0].toFixed(1) + ' ' + (h - pad) + ' L' + pts[0][0].toFixed(1) + ' ' + (h - pad) + ' Z';
    var id = 'g' + Math.random().toString(36).slice(2, 7);
    var grid = '';
    for (var i = 1; i < 4; i++) {
      var y = pad + (h - pad * 2) * i / 4;
      grid += '<line x1="' + pad + '" y1="' + y + '" x2="' + (w - pad) + '" y2="' + y + '" stroke="#DCE9F7" stroke-dasharray="3 5" stroke-width="1"/>';
    }
    var dots = pts.map(function (p, idx) {
      if (idx % 4 !== 0 && idx !== pts.length - 1) return '';
      return '<circle cx="' + p[0].toFixed(1) + '" cy="' + p[1].toFixed(1) + '" r="3" fill="#fff" stroke="#1E6FE0" stroke-width="2"/>';
    }).join('');
    return '<div class="chart-box"><svg viewBox="0 0 ' + w + ' ' + h + '" role="img" aria-label="' + esc(opts.label || '趋势图') + '">' +
      '<defs><linearGradient id="' + id + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#3B8CF0" stop-opacity=".30"/><stop offset="100%" stop-color="#66B6F5" stop-opacity=".02"/></linearGradient></defs>' +
      grid + '<path d="' + area + '" fill="url(#' + id + ')"/>' +
      '<path d="' + line + '" fill="none" stroke="#1E6FE0" stroke-width="2.4" stroke-linecap="round"/>' + dots + '</svg></div>';
  }
  function heroChart(series) {
    var w = 520, h = 168, pad = 14;
    var pts = linePoints(series, w, h, pad);
    var line = smoothPath(pts);
    var area = line + ' L' + pts[pts.length - 1][0].toFixed(1) + ' ' + (h - pad) + ' L' + pts[0][0].toFixed(1) + ' ' + (h - pad) + ' Z';
    var id = 'hg' + Math.random().toString(36).slice(2, 7);
    var grid = '';
    for (var i = 0; i < 4; i++) {
      var y = pad + (h - pad * 2) * i / 3;
      grid += '<line x1="' + pad + '" y1="' + y + '" x2="' + (w - pad) + '" y2="' + y + '" stroke="rgba(147,197,253,.16)" stroke-width="1"/>';
    }
    return '<div class="chart-box"><svg viewBox="0 0 ' + w + ' ' + h + '" role="img" aria-label="调用量趋势">' +
      '<defs><linearGradient id="' + id + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#7DD3FC" stop-opacity=".45"/><stop offset="100%" stop-color="#7DD3FC" stop-opacity="0"/></linearGradient></defs>' +
      grid + '<path d="' + area + '" fill="url(#' + id + ')"/>' +
      '<path d="' + line + '" fill="none" stroke="#8FD0FF" stroke-width="2.4" stroke-linecap="round"/>' +
      '<circle cx="' + pts[pts.length - 1][0].toFixed(1) + '" cy="' + pts[pts.length - 1][1].toFixed(1) + '" r="4" fill="#0B2440" stroke="#BFE7FF" stroke-width="2.5"/></svg></div>';
  }
  function sparkline(series, color) {
    var pts = linePoints(series, 120, 36, 4);
    return '<svg viewBox="0 0 120 36" width="120" height="36" aria-hidden="true"><path d="' + smoothPath(pts) + '" fill="none" stroke="' + (color || '#3B8CF0') + '" stroke-width="2" stroke-linecap="round"/></svg>';
  }
  function donut(pct, opts) {
    opts = opts || {};
    var r = 46, c = 2 * Math.PI * r;
    var dash = (pct / 100) * c;
    return '<div class="chart-box" style="max-width:210px;margin:0 auto"><svg viewBox="0 0 120 120" role="img" aria-label="' + esc(opts.label || '占比') + '">' +
      '<circle cx="60" cy="60" r="' + r + '" fill="none" stroke="#E1EEFB" stroke-width="12"/>' +
      '<circle cx="60" cy="60" r="' + r + '" fill="none" stroke="' + (opts.color || '#1E6FE0') + '" stroke-width="12" stroke-linecap="round" stroke-dasharray="' + dash.toFixed(1) + ' ' + c.toFixed(1) + '" transform="rotate(-90 60 60)"/>' +
      '<text x="60" y="56" text-anchor="middle" font-family="Bahnschrift, Segoe UI, sans-serif" font-size="22" font-weight="600" fill="#0E2238">' + pct + '%</text>' +
      '<text x="60" y="74" text-anchor="middle" font-size="10.5" fill="#6A839D">' + esc(opts.sub || '完成度') + '</text></svg></div>';
  }

  /* ---------------- Layout ---------------- */
  var URL_BY_ID = {};
  D.nav.forEach(function (g) { g.items.forEach(function (it) { URL_BY_ID[it.id] = it.href; }); });
  function currentNavId(page) {
    if (/^agent/.test(page)) return 'agents';
    if (/^model/.test(page)) return 'models';
    if (/^prompt/.test(page)) return 'prompts';
    if (/^knowledge/.test(page)) return 'knowledge';
    if (/^tool/.test(page)) return 'tools';
    if (page === 'conversation-detail') return 'conversations';
    if (page === 'analytics-costs' || page === 'analytics-evaluation') return 'analytics';
    return page;
  }
  var PARENT_LABEL = {
    agents: ['Agent 管理', 'agents.html'], 'agent-create': ['Agent 管理', 'agents.html'], 'agent-detail': ['Agent 管理', 'agents.html'], 'agent-test': ['Agent 管理', 'agents.html'],
    models: ['模型管理', 'models.html'], 'model-providers': ['模型管理', 'models.html'], 'model-create': ['模型管理', 'models.html'],
    prompts: ['Prompt 管理', 'prompts.html'], 'prompt-create': ['Prompt 管理', 'prompts.html'], 'prompt-versions': ['Prompt 管理', 'prompts.html'],
    knowledge: ['知识库', 'knowledge.html'], 'knowledge-create': ['知识库', 'knowledge.html'], 'knowledge-detail': ['知识库', 'knowledge.html'], 'knowledge-test': ['知识库', 'knowledge.html'],
    tools: ['工具管理', 'tools.html'], 'tool-create': ['工具管理', 'tools.html'], 'tool-detail': ['工具管理', 'tools.html'],
    conversations: ['对话日志', 'conversations.html'], 'conversation-detail': ['对话日志', 'conversations.html'],
    analytics: ['数据统计', 'analytics.html'], 'analytics-costs': ['数据统计', 'analytics.html'], 'analytics-evaluation': ['数据统计', 'analytics.html'],
    'system-users': ['系统管理', ''], 'system-roles': ['系统管理', ''], 'system-permissions': ['系统管理', ''], 'system-api-keys': ['系统管理', ''], 'system-audit': ['系统管理', ''], 'system-alerts': ['系统管理', ''], 'system-settings': ['系统管理', '']
  };
  function sidebar(active) {
    var groups = D.nav.map(function (g) {
      var items = g.items.filter(function (it) { return !it.perm || hasPerm(it.perm); }).map(function (it) {
        return '<a class="nav-item' + (it.id === active ? ' is-active' : '') + '" href="' + it.href + '">' + icon(it.icon) + '<span>' + it.label + '</span>' +
          (it.id === 'agents' ? '<span class="nav-badge">8</span>' : '') + '</a>';
      }).join('');
      if (!items) return '';
      return (g.group ? '<div class="nav-group-title">' + g.group + '</div>' : '') + items;
    }).join('');
    var u = D.currentUser;
    return '<aside class="sidebar">' +
      '<a class="brand" href="index.html" title="原型总览">' +
        '<span class="brand-mark"><svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2.5l8 4.6v9.8l-8 4.6-8-4.6V7.1z"/><circle cx="12" cy="12" r="2.6" fill="#fff" stroke="none"/><path d="M12 5.8v3.6M12 14.6v3.6M6.8 9v6M17.2 9v6" opacity=".7"/></svg></span>' +
        '<span><span class="brand-name">辰光 Agent</span><span class="brand-sub">CHENGUANG CLOUD</span></span>' +
      '</a>' +
      '<div class="nav-scroll">' + groups + '</div>' +
      '<div class="sidebar-foot">' +
        '<a class="user-card" href="profile.html"><span class="avatar">' + (role === 'admin' ? '林' : '张') + '</span><span class="user-meta"><span class="user-name">' + (role === 'admin' ? '林知行' : '张三') + '</span><span class="user-role">' + (role === 'admin' ? '超级管理员' : '运营人员 · 只读') + '</span></span><span style="margin-left:auto;display:flex;color:#86AACD">' + icon('chevron') + '</span></a>' +
        '<div class="sidebar-actions"><a href="settings.html">个人设置</a><a href="login.html">退出登录</a></div>' +
      '</div></aside>';
  }
  function topbar(page, meta) {
    var active = currentNavId(page);
    var rec = meta || {};
    var parent = PARENT_LABEL[page];
    var crumb = '<div class="crumb"><a href="dashboard.html">控制台</a><span class="sep">/</span>';
    if (parent && parent[0] !== rec.title && parent[1]) crumb += '<a href="' + parent[1] + '">' + parent[0] + '</a><span class="sep">/</span>';
    else if (parent && parent[0] !== rec.title) crumb += '<span>' + parent[0] + '</span><span class="sep">/</span>';
    crumb += '<span class="current">' + esc(rec.title || page) + '</span></div>';
    return '<header class="topbar">' + crumb +
      '<div class="topbar-right">' +
        '<label class="search-box">' + icon('search') + '<input type="search" placeholder="搜索 Agent、模型、知识库…" aria-label="全局搜索"></label>' +
        '<label class="role-switch" title="演示 RBAC 权限：切换身份查看菜单与按钮差异"><span>视角</span><select id="role-switch"><option value="admin"' + (role === 'admin' ? ' selected' : '') + '>管理员</option><option value="operator"' + (role === 'operator' ? ' selected' : '') + '>运营人员</option></select></label>' +
        '<a class="icon-btn" href="system-alerts.html" aria-label="告警">' + icon('bell') + '<i class="dot"></i></a>' +
        '<a class="icon-btn" href="profile.html" aria-label="个人中心">' + icon('user') + '</a>' +
      '</div></header>';
  }
  function pageHead(rec) {
    return '<section class="page-head"><div>' +
      (rec.kicker ? '<span class="page-kicker"><i class="pulse"></i>' + rec.kicker + '</span>' : '') +
      '<h1 class="page-title">' + rec.title + '</h1>' +
      (rec.desc ? '<p class="page-desc">' + rec.desc + '</p>' : '') +
      '</div>' + (rec.actions ? '<div class="page-actions">' + rec.actions + '</div>' : '') + '</section>';
  }
  function btn(label, href, opts) {
    opts = opts || {};
    var ic = opts.icon ? icon(opts.icon) : '';
    if (href) return '<a class="btn ' + (opts.primary ? 'btn-primary ' : '') + (opts.cls || '') + '" href="' + href + '"' + (opts.perm ? ' data-perm="' + opts.perm + '"' : '') + '>' + ic + label + '</a>';
    return '<button class="btn ' + (opts.primary ? 'btn-primary ' : '') + (opts.cls || '') + '" type="button"' + (opts.perm ? ' data-perm="' + opts.perm + '"' : '') + (opts.modal ? ' data-modal="' + opts.modal + '"' : '') + (opts.action ? ' data-action="' + opts.action + '"' : '') + '>' + ic + label + '</button>';
  }

  /* ---------------- Reusable blocks ---------------- */
  function kpi(label, value, unit, meta, iconName) {
    return '<div class="kpi"><div class="kpi-label">' + icon(iconName || 'activity') + label + '</div><div class="kpi-value">' + value + (unit ? '<small>' + unit + '</small>' : '') + '</div><div class="kpi-meta">' + meta + '</div></div>';
  }
  function table(headers, rows) {
    return '<div class="table-wrap"><table class="table"><thead><tr>' + headers.map(function (h) { return '<th>' + h + '</th>'; }).join('') + '</tr></thead><tbody>' + rows.join('') + '</tbody></table></div>';
  }
  function agentRow(a) {
    return '<tr><td><div class="cell-main"><span class="cell-icon ' + (a.tone === 'cyan' ? 'cyan' : a.tone === 'teal' || a.tone === 'green' ? 'teal' : a.tone === 'amber' ? 'amber' : '') + '">' + icon(a.icon) + '</span><div><a class="cell-title" href="agent-detail.html">' + a.name + '</a><div class="cell-sub">' + a.desc + '</div></div></div></td>' +
      '<td>' + badge(a.status) + '</td><td>' + a.model + '</td><td class="strong">' + a.success + '%</td><td>' + a.calls.toLocaleString() + '</td><td><span class="tag">' + a.version + '</span></td>' +
      '<td><div class="actions"><a class="btn btn-sm" href="agent-detail.html">详情</a><a class="btn btn-sm" href="agent-test.html">调试</a><button class="btn btn-sm btn-danger-quiet" data-perm="agent:delete" data-action="toast" data-msg="演示环境：已模拟删除操作">删除</button></div></td></tr>';
  }
  function docRow(d, kbName) {
    return '<tr><td><div class="cell-main"><span class="cell-icon">' + icon('file') + '</span><div><div class="cell-title">' + d.name + '</div><div class="cell-sub">' + d.size + ' · ' + esc(kbName || d.kb) + '</div></div></div></td><td>' + badge(d.status) + '</td><td>' + d.segments + '</td><td>' + d.words.toLocaleString() + '</td><td>' + d.uploaded + '</td>' +
      '<td><div class="actions"><a class="btn btn-sm" href="knowledge-detail.html">分段</a><button class="btn btn-sm btn-danger-quiet" data-perm="knowledge:delete" data-action="toast" data-msg="演示环境：已模拟删除文档">删除</button></div></td></tr>';
  }

  /* ---------------- Pages ---------------- */
  var PAGES = {};

  /* --- Dashboard --- */
  PAGES.dashboard = function () {
    var actions = btn('创建 Agent', 'agent-create.html', { primary: true, icon: 'plus', perm: 'agent:create' }) + btn('查看对话日志', 'conversations.html', { icon: 'message' });
    var html = pageHead({ kicker: '运行总览', title: '工作台', desc: '上午好，林知行。过去 24 小时平台共处理 28,410 次 Agent 调用，整体成功率 97.6%。', actions: actions }) +
    '<section class="hero-telemetry"><div>' +
      '<div class="hero-eyebrow"><i class="pulse"></i>平台遥测 · 实时采样</div>' +
      '<h2 class="hero-title">Agent 网络保持高负载稳定运行</h2>' +
      '<p class="hero-desc">8 个 Agent 中 6 个在线，1 个草稿待发布，1 个因供应商超时处于异常。近 24 小时调用量较昨日提升 12.4%。</p>' +
      '<div class="hero-metrics">' +
        '<div class="hero-metric"><b>28,410</b><span>今日调用量</span></div>' +
        '<div class="hero-metric"><b>97.6%</b><span>平均成功率</span></div>' +
        '<div class="hero-metric"><b>184ms</b><span>检索平均延迟</span></div>' +
        '<div class="hero-metric"><b>¥312.48</b><span>今日费用估算</span></div>' +
      '</div></div>' +
      '<div class="hero-chart"><div class="hero-chart-head"><span>近 24 小时调用量</span><b>24 个采样点</b></div>' + heroChart(D.usageSeries) + '</div>' +
    '</section>' +
    '<div class="grid grid-4 mt-24">' +
      kpi('今日调用量', '28,410', '次', '<span class="trend-up">↑ 12.4%</span> 较昨日', 'activity') +
      kpi('平均响应时间', '1.86', 's', '<span class="trend-up">↓ 0.32s</span> 较昨日', 'clock') +
      kpi('Token 消耗', '4.82', 'M', '<span class="trend-up">+8.1%</span> 较昨日', 'zap') +
      kpi('活跃 Agent', '6', '/ 8', '<span class="trend-flat">1 异常 · 1 草稿</span>', 'bot') +
    '</div>' +
    '<div class="grid grid-2 mt-24">' +
      '<section class="card"><div class="card-head"><div><div class="card-title">调用量与费用趋势</div><div class="card-sub">近 14 天 · 千次调用与费用（元）</div></div><div class="legend"><span><i style="background:#1E6FE0"></i>调用量（千次）</span><span><i style="background:#0E9DAE"></i>费用（元）</span></div></div><div class="card-body">' + areaChart(D.usageSeries) + '</div></section>' +
      '<section class="card"><div class="card-head"><div><div class="card-title">Agent 调用排行</div><div class="card-sub">近 7 天调用数</div></div><a class="link small" href="agents.html">全部 Agent</a></div><div class="card-body"><div class="rank-list">' +
        D.agents.filter(function (a) { return a.calls > 0; }).sort(function (a, b) { return b.calls - a.calls; }).slice(0, 5).map(function (a, i) {
          var pct = Math.round(a.calls / 12840 * 100);
          return '<div class="rank-row"><span class="rank-no">' + String(i + 1).padStart(2, '0') + '</span><div class="rank-main"><div class="rank-name">' + a.name + '<span>' + a.calls.toLocaleString() + '</span></div><div class="progress mt-8"><span style="width:' + pct + '%"></span></div></div></div>';
        }).join('') + '</div></div></section>' +
    '</div>' +
    '<div class="grid grid-2 mt-24">' +
      '<section class="card"><div class="card-head"><div><div class="card-title">最近告警</div><div class="card-sub">来自告警规则引擎</div></div><a class="link small" href="system-alerts.html">管理规则</a></div><div class="card-body"><div class="feed">' +
        '<div class="feed-item"><span class="feed-dot amber"></span><div><div class="feed-title">供应商 DeepSeek 连接延迟升高，平均 642ms（阈值 500ms）</div><div class="feed-time">10 分钟前 · 告警规则「供应商连接超时」</div></div></div>' +
        '<div class="feed-item"><span class="feed-dot amber"></span><div><div class="feed-title">Agent「数据分析问数」错误率 5.2%，超过阈值 5%</div><div class="feed-time">42 分钟前 · 告警规则「模型调用失败率过高」</div></div></div>' +
        '<div class="feed-item"><span class="feed-dot"></span><div><div class="feed-title">知识库「客服话术库」文档解析失败，待人工处理</div><div class="feed-time">2 小时前 · 知识库</div></div></div>' +
        '<div class="feed-item"><span class="feed-dot teal"></span><div><div class="feed-title">Agent「代码审查专家」发布 v2.1 并开始接收流量</div><div class="feed-time">4 小时前 · 周若溪</div></div></div>' +
      '</div></div></section>' +
      '<section class="card"><div class="card-head"><div><div class="card-title">最近活动</div><div class="card-sub">来自审计日志</div></div><a class="link small" href="system-audit.html">查看全部</a></div><div class="card-body"><div class="feed">' +
        '<div class="feed-item"><span class="feed-dot teal"></span><div><div class="feed-title">admin 修改「开发者」角色权限：新增 4 项</div><div class="feed-time">09:56 · 角色管理</div></div></div>' +
        '<div class="feed-item"><span class="feed-dot teal"></span><div><div class="feed-title">zhouxi 为「代码审查专家」创建版本快照 v2.1</div><div class="feed-time">08:46 · Agent 管理</div></div></div>' +
        '<div class="feed-item"><span class="feed-dot amber"></span><div><div class="feed-title">zhangsan 尝试创建 Agent，请求被拒绝（无 agent:create）</div><div class="feed-time">昨日 17:31 · 权限校验</div></div></div>' +
        '<div class="feed-item"><span class="feed-dot"></span><div><div class="feed-title">admin 上传文档「权限与角色说明.html」到产品帮助中心</div><div class="feed-time">昨日 16:20 · 知识库</div></div></div>' +
      '</div></div></section>' +
    '</div>';
    return { title: '工作台', html: html };
  };

  /* --- Agents --- */
  PAGES.agents = function () {
    var actions = btn('导出列表', null, { icon: 'download', action: 'toast', msg: '演示环境：已模拟导出 Agent 列表' }) + btn('创建 Agent', 'agent-create.html', { primary: true, icon: 'plus', perm: 'agent:create' });
    var rows = D.agents.map(agentRow);
    var html = pageHead({ kicker: '构建中心', title: 'Agent 管理', desc: '管理 Agent 的配置、版本与发布状态。所有接口受权限码保护，未授权用户仅可查看。', actions: actions }) +
    '<div class="toolbar"><div class="chip-tabs"><button class="is-active" data-filter="all">全部 8</button><button data-filter="active">运行中 6</button><button data-filter="draft">草稿 1</button><button data-filter="error">异常 1</button></div><span class="grow"></span><label class="search-box" style="width:220px">' + icon('search') + '<input type="search" id="table-search" data-search-target="#agents-table" placeholder="搜索 Agent 名称 / 模型"></label></div>' +
    '<section class="card" id="agents-table">' + table(['Agent', '状态', '模型', '成功率', '近 7 天调用', '版本', '操作'], rows) + '</section>';
    return { title: 'Agent 管理', html: html };
  };

  PAGES['agent-create'] = function () {
    var actions = btn('取消', 'agents.html') + btn('保存草稿', null, { action: 'toast', msg: '已保存草稿（原型演示）', perm: 'agent:create' }) + btn('发布 Agent', null, { primary: true, icon: 'check', action: 'toast', msg: '已发布 Agent（原型演示）', perm: 'agent:create' });
    var html = pageHead({ kicker: '新建 Agent', title: '创建 Agent', desc: '配置基础信息、模型参数、系统提示词与知识库检索，发布后可随时创建新版本或回滚。', actions: actions }) +
    '<div class="form-page">' +
      '<div class="stack">' +
        '<section class="card card-pad"><div class="form-section-title">基础信息</div><div class="form-grid">' +
          '<div class="field"><label>Agent 名称</label><input class="input" value="智能客服助手 Pro" placeholder="例如：智能客服助手"></div>' +
          '<div class="field"><label>Agent 类型</label><select class="select"><option>conversation · 对话型</option><option>analysis · 分析型</option><option>creative · 创作型</option><option>workflow · 工作流</option><option>tool · 工具型</option></select></div>' +
          '<div class="field full"><label>描述</label><textarea class="textarea" style="min-height:76px">承接官网与 App 的售前售后咨询，结合产品帮助中心知识库进行回答。</textarea></div>' +
        '</div></section>' +
        '<section class="card card-pad"><div class="form-section-title">模型与生成参数</div><div class="form-grid">' +
          '<div class="field"><label>推理模型</label><select class="select"><option>GPT-4o · OpenAI（默认）</option><option>Claude 3.5 Sonnet · Anthropic</option><option>Qwen-Max · 阿里云通义千问</option><option>DeepSeek Chat · DeepSeek</option></select></div>' +
          '<div class="field"><label>温度（temperature）</label><input class="input" value="0.3"></div>' +
          '<div class="field"><label>最大输出 Token</label><input class="input" value="2048"></div>' +
          '<div class="field"><label>超时时间（秒）</label><input class="input" value="30"></div>' +
        '</div></section>' +
        '<section class="card card-pad"><div class="form-section-title">系统提示词</div><div class="form-grid"><div class="field full"><label>System Prompt</label><textarea class="textarea" style="min-height:130px">你是一位专业、耐心的智能客服助手。请优先依据知识库中的内容回答，不要编造事实；当信息不足时，引导用户联系人工客服。</textarea><span class="hint">可使用 {{变量名}} 定义动态变量，例如 {{username}}。</span></div></div></section>' +
        '<section class="card card-pad"><div class="form-section-title">知识库与工具</div><div class="grid grid-2">' +
          '<div><div class="field"><label>绑定知识库</label><div class="stack" style="gap:8px"><label class="option-row"><input type="checkbox" checked><span class="grow">产品帮助中心<small>42 篇文档 · 1,860 分段</small></span></label><label class="option-row"><input type="checkbox"><span class="grow">内部制度知识库<small>28 篇文档 · 1,124 分段</small></span></label></div></div></div>' +
          '<div><div class="field"><label>可用工具</label><div class="stack" style="gap:8px"><label class="option-row"><input type="checkbox" checked><span class="grow">knowledge_search<small>内置知识库检索</small></span></label><label class="option-row"><input type="checkbox" checked><span class="grow">create_ticket<small>创建工单</small></span></label></div></div></div>' +
        '</div></section>' +
      '</div>' +
      '<aside class="card card-pad side-note"><div class="card-title" style="margin-bottom:12px">配置预览</div><div class="kv-list">' +
        '<div class="kv"><span>类型</span><b>对话型 Agent</b></div><div class="kv"><span>模型</span><b>GPT-4o</b></div><div class="kv"><span>知识库</span><b>1 个已选</b></div><div class="kv"><span>工具</span><b>2 个已选</b></div><div class="kv"><span>预计首响</span><b>1.6s</b></div>' +
        '</div><div class="divider"></div><div class="field"><label>欢迎语</label><input class="input" value="你好，我是辰光智能客服，请问有什么可以帮你？"></div><div class="field mt-16"><label>建议问题</label><textarea class="textarea" style="min-height:76px">如何配置知识库？\n企业版如何计费？</textarea></div><div class="login-hint" style="margin-top:16px">保存后可进入「调试」页面与 Agent 对话并查看链路追踪。</div></aside>' +
    '</div>';
    return { title: '创建 Agent', html: html };
  };

  PAGES['agent-detail'] = function () {
    var a = D.agents[0];
    var actions = btn('返回列表', 'agents.html') + btn('调试', 'agent-test.html', { icon: 'play', perm: 'agent:list' }) + btn('编辑配置', 'agent-create.html', { primary: true, icon: 'edit', perm: 'agent:update' });
    var html = pageHead({ kicker: 'Agent · ' + a.version, title: a.name, desc: a.desc, actions: actions }) +
    '<div class="grid grid-4">' +
      kpi('当前状态', '运行中', '', '<span class="trend-up">在线</span> · 最近更新 ' + a.updated, 'activity') +
      kpi('近 7 天调用', a.calls.toLocaleString(), '次', '<span class="trend-up">↑ 9.8%</span> 较上周', 'message') +
      kpi('成功率', a.success + '%', '', '<span class="trend-up">高于基线 1.2%</span>', 'check') +
      kpi('P95 响应时间', '2.4', 's', '<span class="trend-flat">稳定</span> · SLA 3s', 'clock') +
    '</div>' +
    '<div class="tabs mt-24"><button class="is-active" data-tab="overview">概览</button><button data-tab="config">配置</button><button data-tab="versions">版本历史</button><a href="agent-test.html">调试</a></div>' +
    '<div data-panel="overview"><div class="grid grid-2">' +
      '<section class="card"><div class="card-head"><div class="card-title">调用趋势</div><span class="badge badge-blue">最近 14 天</span></div><div class="card-body">' + areaChart(D.usageSeries.slice().reverse().slice(0, 14).reverse()) + '</div></section>' +
      '<section class="card"><div class="card-head"><div class="card-title">运行配置摘要</div><a class="link small" href="agent-create.html">编辑</a></div><div class="card-body"><div class="kv-list">' +
        '<div class="kv"><span>类型</span><b>conversation · 对话型</b></div><div class="kv"><span>推理模型</span><b>GPT-4o · 温度 0.3</b></div><div class="kv"><span>最大输出 Token</span><b>2,048</b></div><div class="kv"><span>知识库</span><b>产品帮助中心</b></div><div class="kv"><span>工具</span><b>knowledge_search、create_ticket</b></div><div class="kv"><span>创建者 / 更新</span><b>林知行 · 2026-12-17</b></div>' +
      '</div><div class="divider"></div><div class="tag-list"><span class="tag">function_call</span><span class="tag">streaming</span><span class="tag">rag</span><span class="tag">客服</span></div></div></section>' +
    '</div>' +
    '<section class="card mt-24"><div class="card-head"><div><div class="card-title">版本历史</div><div class="card-sub">发布时自动创建快照，可随时回滚</div></div>' + btn('查看全部版本', 'agent-test.html', { cls: 'btn-sm' }) + '</div>' +
      table(['版本号', '状态', '变更说明', '发布人', '发布时间', '操作'], [
        '<tr><td class="strong">v2.4</td><td>' + badge('published', '当前版本') + '</td><td>优化知识库召回阈值，新增工单创建工具</td><td>林知行</td><td>2026-12-17 14:20</td><td><button class="btn btn-sm" data-perm="agent:rollback" data-action="toast" data-msg="演示环境：已模拟回滚">回滚</button></td></tr>',
        '<tr><td class="strong">v2.3</td><td>' + badge('published') + '</td><td>更新欢迎语与建议问题</td><td>周若溪</td><td>2026-12-10 09:42</td><td><button class="btn btn-sm" data-perm="agent:rollback" data-action="toast" data-msg="演示环境：已模拟回滚">回滚</button></td></tr>',
        '<tr><td class="strong">v2.0</td><td>' + badge('published') + '</td><td>切换默认模型为 GPT-4o</td><td>林知行</td><td>2026-11-28 16:05</td><td><button class="btn btn-sm" data-perm="agent:rollback" data-action="toast" data-msg="演示环境：已模拟回滚">回滚</button></td></tr>'
      ]) + '</section></div>' +
    '<div data-panel="config" hidden><section class="card card-pad"><div class="empty-state"><b>配置详情</b>完整配置表单与创建页保持一致，可在编辑模式中查看与修改。</div></section></div>' +
    '<div data-panel="versions" hidden><section class="card card-pad"><div class="empty-state"><b>版本历史</b>版本列表已在概览页展示。</div></section></div>';
    return { title: 'Agent 详情', html: html };
  };

  PAGES['agent-test'] = function () {
    var actions = btn('返回详情', 'agent-detail.html') + btn('清空会话', null, { action: 'toast', msg: '已清空会话（原型演示）' });
    var html = pageHead({ kicker: '调试台', title: 'Agent 调试', desc: '与 Agent 实时对话，查看每次回复的检索与工具调用链路。', actions: actions }) +
    '<div class="chat-shell"><section class="card chat-window">' +
      '<div class="card-head"><div class="cell-main"><span class="cell-icon">' + icon('bot') + '</span><div><div class="cell-title">智能客服助手 <span class="tag" style="margin-left:6px">v2.4</span></div><div class="cell-sub">GPT-4o · 知识库：产品帮助中心</div></div></div><span class="badge badge-teal"><i class="dot"></i>在线</span></div>' +
      '<div class="chat-log">' +
        '<div class="msg"><span class="msg-avatar">AI</span><div class="msg-bubble">你好，我是辰光智能客服，请问有什么可以帮你？</div></div>' +
        '<div class="msg user"><span class="msg-avatar">我</span><div class="msg-bubble">知识库检索时 Top-K 和相似度阈值怎么设置比较合适？</div></div>' +
        '<div class="msg"><span class="msg-avatar">AI</span><div class="msg-bubble">建议从 Top-K = 3~5、相似度阈值 0.7 开始调优。如果回答缺少细节，可把 Top-K 提高到 5~8；如果召回结果噪声较多，可以先检查分段大小与重叠 Token 数，再适当提高阈值。</div></div>' +
      '</div>' +
      '<div class="chat-input"><input class="input" placeholder="输入消息，按 Enter 发送…"><button class="btn btn-primary" data-action="toast" data-msg="演示环境：已模拟发送">' + icon('send') + '发送</button></div>' +
    '</section><aside class="stack">' +
      '<section class="card"><div class="card-head"><div class="card-title">链路追踪</div><span class="badge badge-blue">4 步</span></div><div class="card-body"><div class="trace-list">' +
        '<div class="trace-step"><span class="trace-dot"></span><div><div class="trace-title">意图识别 <span class="muted mono">38ms</span></div><div class="trace-meta">user_intent = knowledge_usage</div></div></div>' +
        '<div class="trace-step"><span class="trace-dot teal"></span><div><div class="trace-title">知识检索 <span class="muted mono">186ms</span></div><div class="trace-meta">Top-K 5 · 阈值 0.7 · 命中 3 段</div><div class="trace-body">Agent 配置常见问题.md · 相似度 0.91</div></div></div>' +
        '<div class="trace-step"><span class="trace-dot amber"></span><div><div class="trace-title">工具调用 <span class="muted mono">12ms</span></div><div class="trace-meta">knowledge_search(query="Top-K 阈值")</div></div></div>' +
        '<div class="trace-step"><span class="trace-dot"></span><div><div class="trace-title">模型生成 <span class="muted mono">1,240ms</span></div><div class="trace-meta">输入 1,248 tokens · 输出 286 tokens</div></div></div>' +
      '</div></div></section>' +
      '<section class="card card-pad"><div class="card-title" style="margin-bottom:10px">本轮消耗</div><div class="kv-list"><div class="kv"><span>输入 Token</span><b>1,248</b></div><div class="kv"><span>输出 Token</span><b>286</b></div><div class="kv"><span>费用估算</span><b>¥0.012</b></div><div class="kv"><span>端到端耗时</span><b>1.48s</b></div></div></section>' +
    '</aside></div>';
    return { title: 'Agent 调试', html: html };
  };

  /* --- Models --- */
  PAGES.models = function () {
    var actions = btn('管理供应商', 'model-providers.html', { icon: 'layers' }) + btn('添加模型', 'model-create.html', { primary: true, icon: 'plus', perm: 'model:create' });
    var rows = D.models.map(function (m) {
      return '<tr><td><div class="cell-main"><span class="cell-icon">' + icon('cpu') + '</span><div><div class="cell-title">' + m.name + (m.isDefault ? ' <span class="badge badge-blue" style="margin-left:6px">默认</span>' : '') + '</div><div class="cell-sub mono">' + m.model_id + '</div></div></div></td>' +
        '<td>' + m.provider + '</td><td><div class="tag-list">' + m.caps.map(function (c) { return '<span class="tag">' + c + '</span>'; }).join('') + '</div></td>' +
        '<td>' + (m.context / 1000) + 'K</td><td>' + m.input.toFixed(2) + ' / ' + m.output.toFixed(2) + '</td><td>' + badge(m.status) + '</td><td>' + m.calls7d.toLocaleString() + '</td>' +
        '<td><div class="actions"><a class="btn btn-sm" href="model-create.html">编辑</a><button class="btn btn-sm btn-danger-quiet" data-perm="model:delete" data-action="toast" data-msg="演示环境：已模拟删除模型">删除</button></div></td></tr>';
    });
    var html = pageHead({ kicker: '模型接入', title: '模型管理', desc: '统一管理来自不同供应商的大语言模型、能力标签与计费单价。', actions: actions }) +
    '<div class="grid grid-4" style="margin-bottom:18px">' +
      kpi('已接入模型', '10', '个', '来自 5 家供应商', 'cpu') + kpi('默认模型', 'GPT-4o', '', '128K 上下文 · 支持视觉', 'zap') +
      kpi('近 7 天调用', '161,770', '次', '<span class="trend-up">↑ 8.6%</span> 较上周', 'activity') + kpi('可用率', '9', '/ 10', '<span class="trend-warn">1 个限流</span>', 'shield') +
    '</div>' +
    '<div class="toolbar"><div class="chip-tabs"><button class="is-active">全部供应商</button><button>OpenAI</button><button>Anthropic</button><button>阿里云</button><button>智谱 AI</button><button>DeepSeek</button></div><span class="grow"></span><label class="search-box" style="width:220px">' + icon('search') + '<input type="search" data-search-target="#models-table" placeholder="搜索模型名称 / 标识符"></label></div>' +
    '<section class="card" id="models-table">' + table(['模型', '供应商', '能力', '上下文', '单价 $/1K 输入/输出', '状态', '近 7 天调用', '操作'], rows) + '</section>';
    return { title: '模型管理', html: html };
  };

  PAGES['model-providers'] = function () {
    var actions = btn('返回模型列表', 'models.html') + btn('添加供应商', null, { primary: true, icon: 'plus', perm: 'provider:create', action: 'toast', msg: '演示环境：已模拟打开供应商表单' });
    var cards = D.providers.map(function (p) {
      return '<section class="card provider-card"><div class="provider-top"><span class="provider-logo">' + p.name.slice(0, 1) + '</span><div class="grow"><h3 style="font-size:15px;font-weight:600">' + p.name + '</h3><div class="cell-sub">' + p.type + ' · 平均延迟 ' + p.latency + '</div></div>' + badge(p.status) + '</div>' +
        '<div class="provider-endpoint">' + p.endpoint + '</div>' +
        '<div class="row-between small muted"><span>API Key：<span class="mono">' + p.key + '</span></span><span>' + p.models + ' 个模型</span></div>' +
        '<div class="row" style="margin-top:2px"><button class="btn btn-sm" data-perm="provider:test" data-action="toast" data-msg="演示环境：' + p.name + ' 连接测试通过（' + p.latency + '）">' + icon('activity') + '测试连接</button><button class="btn btn-sm" data-perm="provider:update" data-action="toast" data-msg="演示环境：已模拟编辑供应商">编辑</button><span class="grow"></span><button class="btn btn-sm btn-danger-quiet" data-perm="provider:delete" data-action="toast" data-msg="演示环境：已模拟删除供应商">删除</button></div></section>';
    }).join('');
    var html = pageHead({ kicker: '模型接入', title: '模型供应商', desc: '维护各模型供应商的 API 端点与连接状态，支持一键测试连接。', actions: actions }) +
    '<div class="grid grid-3">' + cards + '</div>';
    return { title: '模型供应商', html: html };
  };

  PAGES['model-create'] = function () {
    var actions = btn('取消', 'models.html') + btn('保存模型', null, { primary: true, icon: 'check', perm: 'model:create', action: 'toast', msg: '模型已保存（原型演示）' });
    var html = pageHead({ kicker: '添加模型', title: '添加模型', desc: '配置模型标识、所属供应商、能力标签与计费信息。', actions: actions }) +
    '<div class="form-page"><div class="stack"><section class="card card-pad"><div class="form-section-title">基本信息</div><div class="form-grid">' +
      '<div class="field"><label>显示名称</label><input class="input" value="Claude 3.7 Sonnet"></div>' +
      '<div class="field"><label>模型标识符（model_id）</label><input class="input" value="claude-3-7-sonnet-20260219"></div>' +
      '<div class="field"><label>所属供应商</label><select class="select"><option>Anthropic</option><option>OpenAI</option><option>阿里云通义千问</option><option>智谱 AI</option><option>DeepSeek</option></select></div>' +
      '<div class="field"><label>状态</label><select class="select"><option>available · 可用</option><option>unavailable · 不可用</option><option>rate_limited · 限流</option></select></div>' +
      '<div class="field"><label>上下文窗口（tokens）</label><input class="input" value="200000"></div>' +
      '<div class="field"><label>能力标签（逗号分隔）</label><input class="input" value="function_call,streaming"></div>' +
    '</div></section>' +
    '<section class="card card-pad"><div class="form-section-title">计费信息</div><div class="form-grid">' +
      '<div class="field"><label>输入单价（$/1K tokens）</label><input class="input" value="3.0"></div>' +
      '<div class="field"><label>输出单价（$/1K tokens）</label><input class="input" value="15.0"></div>' +
      '<div class="field"><label>货币单位</label><select class="select"><option>USD</option><option>CNY</option></select></div>' +
      '<div class="field"><label>设为默认模型</label><label class="option-row"><input type="checkbox"><span class="grow">设为新会话的默认模型</span></label></div>' +
    '</div></section></div>' +
    '<aside class="card card-pad side-note"><div class="card-title">接入提示</div><p class="small muted mt-8" style="line-height:1.8">模型保存后将出现在 Agent 配置的模型下拉列表中。若连接测试失败，请先到「模型供应商」检查 API Key 与端点地址。</p><div class="divider"></div><div class="kv-list"><div class="kv"><span>所属供应商状态</span><b>已连接 · 268ms</b></div><div class="kv"><span>模型标识唯一</span><b>校验通过</b></div><div class="kv"><span>权限码</span><b class="mono">model:create</b></div></div></aside></div>';
    return { title: '添加模型', html: html };
  };

  /* --- Prompts --- */
  PAGES.prompts = function () {
    var actions = btn('导入 Prompt', null, { icon: 'upload', action: 'toast', msg: '演示环境：已模拟导入' }) + btn('创建 Prompt', 'prompt-create.html', { primary: true, icon: 'plus', perm: 'prompt:create' });
    var rows = D.prompts.map(function (p) {
      return '<tr><td><div class="cell-main"><span class="cell-icon cyan">' + icon('file') + '</span><div><a class="cell-title link" href="prompt-create.html">' + p.name + '</a><div class="cell-sub">' + p.desc + '</div></div></div></td>' +
        '<td><span class="tag">' + p.category + '</span></td><td><div class="tag-list">' + p.tags.map(function (t) { return '<span class="tag">' + t + '</span>'; }).join('') + '</div></td>' +
        '<td><span class="tag">' + p.version + '</span></td><td>' + badge(p.status) + '</td><td>' + p.usage.toLocaleString() + '</td><td>' + p.updated + '</td>' +
        '<td><div class="actions"><a class="btn btn-sm" href="prompt-create.html">编辑</a><a class="btn btn-sm" href="prompt-versions.html">版本</a><button class="btn btn-sm btn-danger-quiet" data-perm="prompt:delete" data-action="toast" data-msg="演示环境：已模拟删除 Prompt">删除</button></div></td></tr>';
    });
    var html = pageHead({ kicker: 'Prompt 工程', title: 'Prompt 管理', desc: '集中管理提示词模板、变量定义与发布版本，便于在多个 Agent 间复用。', actions: actions }) +
    '<div class="grid grid-4" style="margin-bottom:18px">' +
      kpi('Prompt 总数', '6', '个', '4 个已发布 · 2 个草稿', 'file') + kpi('本月调用', '32,950', '次', '<span class="trend-up">↑ 6.2%</span> 较上月', 'activity') +
      kpi('复用 Agent', '4', '个', '平均每个 Prompt 被 1.3 个 Agent 引用', 'bot') + kpi('待发布草稿', '2', '个', '<span class="trend-warn">需要评审</span>', 'edit') +
    '</div>' +
    '<div class="toolbar"><div class="chip-tabs"><button class="is-active">全部</button><button>已发布</button><button>草稿</button></div><span class="grow"></span><label class="search-box" style="width:220px">' + icon('search') + '<input type="search" data-search-target="#prompts-table" placeholder="搜索 Prompt 名称 / 标签"></label></div>' +
    '<section class="card" id="prompts-table">' + table(['Prompt', '分类', '标签', '当前版本', '状态', '累计调用', '更新时间', '操作'], rows) + '</section>';
    return { title: 'Prompt 管理', html: html };
  };

  PAGES['prompt-create'] = function () {
    var actions = btn('返回列表', 'prompts.html') + btn('保存草稿', null, { action: 'toast', msg: '已保存草稿（原型演示）', perm: 'prompt:create' }) + btn('发布新版本', null, { primary: true, icon: 'upload', perm: 'prompt:publish', action: 'toast', msg: '已发布 v2.2（原型演示）' });
    var html = pageHead({ kicker: 'Prompt 编辑', title: '代码审查专家', desc: '编辑提示词正文、变量定义并进行实时预览。', actions: actions }) +
    '<div class="form-page"><div class="stack"><section class="card card-pad"><div class="form-section-title">基本信息</div><div class="form-grid">' +
      '<div class="field"><label>名称</label><input class="input" value="代码审查专家"></div><div class="field"><label>分类</label><select class="select"><option>development · 开发</option><option>customer_service · 客服</option><option>writing · 写作</option><option>translation · 翻译</option></select></div>' +
      '<div class="field full"><label>描述</label><input class="input" value="对代码进行正确性、性能、安全与可读性审查，并给出修改建议。"></div><div class="field full"><label>标签</label><input class="input" value="代码, 审查, 开发"></div>' +
    '</div></section>' +
    '<section class="card card-pad"><div class="form-section-title">提示词正文</div><div class="field"><textarea class="textarea mono" style="min-height:230px;font-size:12.5px">你是一位资深代码审查专家。请对以下 {{language}} 代码进行审查：\n\n{{code}}\n\n请从以下维度分析并给出具体改进建议：\n1. 正确性：是否存在逻辑错误或边界问题\n2. 性能：是否有可优化的空间\n3. 安全性：是否存在潜在安全隐患\n4. 可读性：命名、结构是否清晰</textarea><span class="hint">使用 {{变量名}} 插入动态变量；右侧可实时预览渲染效果。</span></div></section></div>' +
    '<aside class="stack side-note"><section class="card card-pad"><div class="card-title" style="margin-bottom:10px">变量定义</div><div class="stack" style="gap:10px">' +
      '<div class="option-row"><span class="grow"><b>language</b><small>string · 编程语言 · 必填</small></span><span class="tag">默认 python</span></div>' +
      '<div class="option-row"><span class="grow"><b>code</b><small>text · 待审查代码 · 必填</small></span><span class="tag">无默认值</span></div>' +
      '<div class="option-row"><span class="grow"><b>focus</b><small>string · 重点关注维度 · 可选</small></span><span class="tag">可选</span></div>' +
    '</div></section><section class="card card-pad"><div class="card-title" style="margin-bottom:10px">版本信息</div><div class="kv-list"><div class="kv"><span>当前发布版本</span><b>v2.1</b></div><div class="kv"><span>本次拟发布</span><b>v2.2</b></div><div class="kv"><span>最近更新</span><b>2026-12-16</b></div></div><div class="divider"></div><a class="link small" href="prompt-versions.html">查看版本历史 →</a></section></aside></div>';
    return { title: 'Prompt 编辑', html: html };
  };

  PAGES['prompt-versions'] = function () {
    var actions = btn('返回 Prompt', 'prompt-create.html') + btn('对比版本', null, { icon: 'sliders', action: 'toast', msg: '演示环境：已模拟打开版本对比' });
    var items = D.promptVersions.map(function (v) {
      return '<div class="timeline-item"><span class="timeline-node' + (v.current ? ' teal' : '') + '"></span><div class="timeline-content"><div class="timeline-head"><b>' + v.version + (v.current ? ' · 当前版本' : '') + '</b><span>' + v.date + ' · ' + v.author + '</span></div>' +
        '<div class="small" style="color:var(--ink-2)">' + v.note + '</div><div class="row mt-8">' + badge(v.current ? 'published' : (v.status === 'archived' ? 'archived' : 'published'), v.current ? '当前发布' : (v.status === 'archived' ? '已归档' : '历史版本')) +
        '<span class="tag mono small">' + v.version + '</span><span class="grow"></span>' + (v.current ? '' : '<button class="btn btn-sm" data-perm="prompt:rollback" data-action="toast" data-msg="演示环境：已模拟回滚到 ' + v.version + '">回滚到此版本</button>') + '</div></div></div>';
    }).join('');
    var html = pageHead({ kicker: '版本历史', title: '代码审查专家 · 版本', desc: '每次发布都会生成不可变快照；回滚将把当前指针切换到指定版本。', actions: actions }) +
    '<div class="grid grid-2"><section class="card card-pad"><div class="card-title" style="margin-bottom:18px">版本时间线</div><div class="timeline">' + items + '</div></section>' +
    '<section class="card card-pad"><div class="card-head" style="padding:0 0 12px;border-bottom:1px solid var(--line-soft);margin-bottom:14px"><div><div class="card-title">v2.1 内容快照</div><div class="card-sub">2026-12-16 14:22 发布</div></div><span class="badge badge-teal"><i class="dot"></i>当前版本</span></div>' +
    '<div class="code-block"><span class="c"># system prompt · v2.1</span>\n<span class="k">你是一位资深代码审查专家。</span>\n请对以下 <span class="s">{{language}}</span> 代码进行审查：\n\n<span class="s">{{code}}</span>\n\n请从以下维度分析并给出具体改进建议：\n1. 正确性：逻辑错误或边界问题\n2. 性能：可优化空间\n3. 安全性：潜在安全隐患\n4. 可读性：命名与结构是否清晰</div>' +
    '<div class="divider"></div><div class="kv-list"><div class="kv"><span>变量数</span><b>3 个</b></div><div class="kv"><span>关联 Agent</span><b>代码审查专家</b></div><div class="kv"><span>累计调用</span><b>6,820 次</b></div></div></section></div>';
    return { title: 'Prompt 版本历史', html: html };
  };

  /* --- Knowledge --- */
  PAGES.knowledge = function () {
    var actions = btn('检索测试', 'knowledge-test.html', { icon: 'search' }) + btn('创建知识库', 'knowledge-create.html', { primary: true, icon: 'plus', perm: 'knowledge:create' });
    var cards = D.kbs.map(function (k) {
      var tone = k.status === 'ready' ? 'teal' : k.status === 'error' ? 'amber' : 'blue';
      return '<section class="card entity-card"><div class="entity-card-head"><div class="cell-main"><span class="cell-icon ' + (tone === 'teal' ? 'teal' : tone === 'amber' ? 'amber' : '') + '">' + icon('database') + '</span><div><h3><a href="knowledge-detail.html">' + k.name + '</a></h3><div class="cell-sub">' + k.embedding + '</div></div></div>' + badge(k.status) + '</div>' +
        '<p class="desc">' + k.desc + '</p>' +
        '<div class="entity-meta"><div><b>' + k.docs + '</b>文档</div><div><b>' + k.segments.toLocaleString() + '</b>分段</div><div><b>' + k.size + '</b>存储</div><div style="margin-left:auto"><b>' + k.updated + '</b>更新</div></div>' +
        '<div class="row"><a class="btn btn-sm" href="knowledge-detail.html">进入知识库</a><a class="btn btn-sm" href="knowledge-test.html">检索测试</a><span class="grow"></span><button class="btn btn-sm btn-danger-quiet" data-perm="knowledge:delete" data-action="toast" data-msg="演示环境：已模拟删除知识库">删除</button></div></section>';
    }).join('');
    var html = pageHead({ kicker: 'RAG 知识库', title: '知识库', desc: '管理文档的解析、分段与向量化；为 Agent 提供可控的检索增强来源。', actions: actions }) +
    '<div class="grid grid-4" style="margin-bottom:18px">' +
      kpi('知识库', '4', '个', '2 个就绪 · 1 个索引中', 'database') + kpi('文档总数', '95', '篇', '含 6 篇处理中', 'file') + kpi('分段总数', '3,834', '段', '平均 40 段/文档', 'layers') + kpi('存储占用', '183', 'MB', 'MinIO 对象存储', 'cloud') +
    '</div><div class="grid grid-2">' + cards + '</div>';
    return { title: '知识库', html: html };
  };

  PAGES['knowledge-create'] = function () {
    var actions = btn('取消', 'knowledge.html') + btn('创建知识库', null, { primary: true, icon: 'check', perm: 'knowledge:create', action: 'toast', msg: '知识库已创建（原型演示）' });
    var html = pageHead({ kicker: '新建知识库', title: '创建知识库', desc: '设置基础信息、向量化模型、分段策略与检索策略。', actions: actions }) +
    '<div class="form-page"><div class="stack"><section class="card card-pad"><div class="form-section-title">基本信息</div><div class="form-grid">' +
      '<div class="field"><label>知识库名称</label><input class="input" value="产品帮助中心"></div><div class="field"><label>Embedding 模型</label><select class="select"><option>text-embedding-3-large</option><option>text-embedding-ada-002</option><option>bge-large-zh-v1.5</option></select></div>' +
      '<div class="field full"><label>描述</label><textarea class="textarea" style="min-height:70px">产品使用文档、常见问题与操作指南</textarea></div></div></section>' +
    '<section class="card card-pad"><div class="form-section-title">分段策略</div><div class="form-grid">' +
      '<div class="field"><label>分段方式</label><select class="select"><option>fixed · 固定长度</option><option>sentence · 按句子</option><option>paragraph · 按段落</option></select></div><div class="field"><label>分段大小（tokens）</label><input class="input" value="500"></div>' +
      '<div class="field"><label>重叠大小（tokens）</label><input class="input" value="50"></div><div class="field"><label>预计分段数</label><input class="input" value="约 40 段 / 万字" disabled></div></div></section>' +
    '<section class="card card-pad"><div class="form-section-title">检索策略</div><div class="form-grid">' +
      '<div class="field"><label>检索模式</label><select class="select"><option>hybrid · 混合检索</option><option>vector · 向量检索</option><option>fulltext · 全文检索</option></select></div><div class="field"><label>Top-K</label><input class="input" value="5"></div>' +
      '<div class="field"><label>相似度阈值</label><input class="input" value="0.7"></div><div class="field"><label>重排模型（可选）</label><select class="select"><option>不启用</option><option>bge-reranker-large</option></select></div></div></section></div>' +
    '<aside class="card card-pad side-note"><div class="card-title">创建后步骤</div><div class="timeline mt-16">' +
      '<div class="timeline-item"><span class="timeline-node"></span><div class="small"><b>上传文档</b><br><span class="muted">支持 PDF / DOCX / Markdown / TXT / HTML / CSV</span></div></div>' +
      '<div class="timeline-item"><span class="timeline-node"></span><div class="small"><b>解析与向量化</b><br><span class="muted">异步处理，可在文档列表查看进度</span></div></div>' +
      '<div class="timeline-item"><span class="timeline-node teal"></span><div class="small"><b>检索测试</b><br><span class="muted">使用真实问题验证召回效果</span></div></div></div></aside></div>';
    return { title: '创建知识库', html: html };
  };

  PAGES['knowledge-detail'] = function () {
    var kb = D.kbs[0];
    var actions = btn('检索测试', 'knowledge-test.html', { icon: 'search', perm: 'knowledge:test' }) + btn('上传文档', null, { primary: true, icon: 'upload', perm: 'knowledge:upload', action: 'toast', msg: '演示环境：已模拟打开上传对话框' });
    var docs = D.documents.map(function (d) { return docRow(d, kb.name); });
    var segments = D.segments.map(function (s) {
      return '<div class="result-item"><div class="result-head"><span class="tag">分段 #' + String(s.pos).padStart(2, '0') + '</span><span class="muted small">' + s.tokens + ' tokens · 命中 ' + s.hits + ' 次</span></div><div class="result-text">' + s.text + '</div></div>';
    }).join('');
    var html = pageHead({ kicker: '知识库', title: kb.name, desc: kb.desc + ' · Embedding：' + kb.embedding, actions: actions }) +
    '<div class="grid grid-4">' +
      kpi('文档数量', kb.docs, '篇', '6 篇在最近视图', 'file') + kpi('分段数量', kb.segments.toLocaleString(), '段', '固定长度 500 / 重叠 50', 'layers') +
      kpi('存储占用', kb.size, '', 'MinIO 对象存储', 'cloud') + kpi('检索模式', '混合', '检索', 'Top-K 5 · 阈值 0.7', 'sliders') +
    '</div>' +
    '<div class="tabs mt-24"><button class="is-active" data-tab="docs">文档管理</button><button data-tab="segments">分段预览</button><button data-tab="config">配置</button></div>' +
    '<div data-panel="docs"><section class="card"><div class="card-head"><div><div class="card-title">文档列表</div><div class="card-sub">上传后自动解析、分段与向量化</div></div><div class="row"><label class="search-box" style="width:220px;height:32px">' + icon('search') + '<input type="search" placeholder="搜索文档名称"></label></div></div>' + table(['文档', '状态', '分段数', '字数', '上传日期', '操作'], docs) + '</section></div>' +
    '<div data-panel="segments" hidden><section class="card card-pad"><div class="card-title" style="margin-bottom:12px">文档「Agent 配置常见问题.md」分段预览</div><div class="result-list">' + segments + '</div></section></div>' +
    '<div data-panel="config" hidden><section class="card card-pad"><div class="empty-state"><b>分段与检索配置</b>可在「编辑知识库」页面调整分段大小、重叠 Token、检索模式与相似度阈值。</div></section></div>';
    return { title: '知识库详情', html: html };
  };

  PAGES['knowledge-test'] = function () {
    var actions = btn('返回知识库', 'knowledge-detail.html') + btn('保存为测试用例', null, { action: 'toast', msg: '演示环境：已保存为测试用例' });
    var results = D.retrievalResults.map(function (r) {
      return '<div class="result-item"><div class="result-head"><div><span class="tag">Top ' + r.rank + '</span> <b style="margin-left:6px">' + r.doc + '</b> <span class="muted small">· ' + r.seg + '</span></div><span class="result-score">' + r.score.toFixed(3) + '</span></div><div class="result-text">' + r.text + '</div><div class="result-meta">向量相似度 0.86 · 关键词匹配 0.92 · 混合得分 ' + r.score.toFixed(3) + '</div><div class="progress mt-8"><span style="width:' + Math.round(r.score * 100) + '%"></span></div></div>';
    }).join('');
    var html = pageHead({ kicker: '检索测试', title: '知识库检索测试', desc: '输入真实业务问题，比较不同检索策略的召回内容与相似度得分。', actions: actions }) +
    '<div class="grid grid-2" style="align-items:start"><section class="card card-pad"><div class="card-title" style="margin-bottom:12px">查询条件</div><div class="field"><label>知识库</label><select class="select"><option>产品帮助中心</option><option>内部制度知识库</option><option>技术架构文档</option></select></div>' +
      '<div class="field mt-16"><label>检索问题</label><textarea class="textarea" style="min-height:86px">知识库检索时 Top-K 和相似度阈值应该怎么设置？</textarea></div>' +
      '<div class="form-grid mt-16"><div class="field"><label>检索模式</label><select class="select"><option>hybrid · 混合检索</option><option>vector · 向量检索</option><option>fulltext · 全文检索</option></select></div><div class="field"><label>Top-K</label><input class="input" value="4"></div>' +
      '<div class="field"><label>相似度阈值</label><input class="input" value="0.70"></div><div class="field"><label>分段大小 / 重叠</label><input class="input" value="500 / 50" disabled></div></div>' +
      '<button class="btn btn-primary btn-block mt-16" data-action="toast" data-msg="已重新检索：召回 4 个分段（原型演示）">' + icon('search') + '开始检索</button></section>' +
    '<section class="card card-pad"><div class="row-between" style="margin-bottom:12px"><div><div class="card-title">召回结果</div><div class="card-sub">4 个分段 · 平均得分 0.844 · 耗时 186ms</div></div><span class="badge badge-blue">hybrid</span></div><div class="result-list">' + results + '</div></section></div>';
    return { title: '检索测试', html: html };
  };

  /* --- Tools --- */
  PAGES.tools = function () {
    var actions = btn('调用日志', null, { icon: 'list', action: 'toast', msg: '演示环境：已模拟打开调用日志' }) + btn('注册工具', 'tool-create.html', { primary: true, icon: 'plus', perm: 'tool:create' });
    var rows = D.tools.map(function (t) {
      return '<tr><td><div class="cell-main"><span class="cell-icon ' + (t.status === 'enabled' ? 'teal' : t.status === 'error' ? 'amber' : '') + '">' + icon(t.icon) + '</span><div><a class="cell-title link" href="tool-detail.html">' + t.name + '</a><div class="cell-sub">' + t.desc + '</div></div></div></td>' +
        '<td><span class="tag mono">' + t.type + '</span></td><td>' + badge(t.status) + '</td><td>' + t.calls.toLocaleString() + '</td><td class="strong">' + t.success + '%</td><td>' + t.latency + ' ms</td>' +
        '<td><div class="actions"><a class="btn btn-sm" href="tool-detail.html">详情</a><button class="btn btn-sm" data-perm="tool:test" data-action="toast" data-msg="演示环境：' + t.name + ' 测试通过">测试</button><button class="btn btn-sm btn-danger-quiet" data-perm="tool:delete" data-action="toast" data-msg="演示环境：已模拟删除工具">删除</button></div></td></tr>';
    });
    var html = pageHead({ kicker: '工具与函数调用', title: '工具管理', desc: '注册内置、HTTP API 与自定义函数工具，供 Agent 在推理过程中调用。', actions: actions }) +
    '<div class="grid grid-4" style="margin-bottom:18px">' +
      kpi('工具总数', '6', '个', '4 个启用 · 1 个禁用 · 1 个异常', 'wrench') + kpi('近 7 天调用', '45,350', '次', '<span class="trend-up">↑ 11.2%</span> 较上周', 'activity') +
      kpi('平均成功率', '96.8%', '', '<span class="trend-up">高于基线 0.4%</span>', 'check') + kpi('平均延迟', '256', 'ms', '<span class="trend-warn">order_lookup 偏慢</span>', 'clock') +
    '</div>' +
    '<div class="toolbar"><div class="chip-tabs"><button class="is-active">全部 6</button><button>http_api</button><button>builtin</button><button>custom_function</button></div><span class="grow"></span><label class="search-box" style="width:220px">' + icon('search') + '<input type="search" data-search-target="#tools-table" placeholder="搜索工具名称"></label></div>' +
    '<section class="card" id="tools-table">' + table(['工具', '类型', '状态', '近 7 天调用', '成功率', '平均延迟', '操作'], rows) + '</section>';
    return { title: '工具管理', html: html };
  };

  PAGES['tool-create'] = function () {
    var actions = btn('取消', 'tools.html') + btn('测试并保存', null, { primary: true, icon: 'check', perm: 'tool:create', action: 'toast', msg: '工具已保存（原型演示）' });
    var html = pageHead({ kicker: '注册工具', title: '注册工具', desc: '定义工具调用方式及可供模型理解的 Function Calling 描述。', actions: actions }) +
    '<div class="form-page"><div class="stack"><section class="card card-pad"><div class="form-section-title">基本信息</div><div class="form-grid">' +
      '<div class="field"><label>工具名称（唯一）</label><input class="input" value="create_ticket"></div><div class="field"><label>工具类型</label><select class="select"><option>http_api · HTTP API</option><option>builtin · 内置工具</option><option>custom_function · 自定义函数</option></select></div>' +
      '<div class="field full"><label>描述（展示给模型）</label><textarea class="textarea" style="min-height:70px">在工单系统中创建客户工单并返回工单编号。</textarea></div></div></section>' +
    '<section class="card card-pad"><div class="form-section-title">HTTP API 配置</div><div class="form-grid">' +
      '<div class="field"><label>请求方法</label><select class="select"><option>POST</option><option>GET</option><option>PUT</option></select></div><div class="field"><label>请求地址</label><input class="input mono" value="https://api.chenguang.ai/v1/tickets"></div>' +
      '<div class="field"><label>超时时间（ms）</label><input class="input" value="5000"></div><div class="field"><label>认证方式</label><select class="select"><option>Bearer Token</option><option>API Key Header</option><option>无认证</option></select></div></div>' +
      '<div class="field mt-16"><label>请求头（JSON）</label><textarea class="textarea mono" style="min-height:84px">{ "Content-Type": "application/json", "Authorization": "Bearer {{token}}" }</textarea></div></section>' +
    '<section class="card card-pad"><div class="form-section-title">Function Calling 定义</div><div class="field"><textarea class="textarea mono" style="min-height:190px;font-size:12px">{\n  "name": "create_ticket",\n  "description": "在工单系统中创建客户工单",\n  "parameters": {\n    "type": "object",\n    "properties": {\n      "title": { "type": "string", "description": "工单标题" },\n      "priority": { "type": "string", "enum": ["low", "normal", "high"] }\n    },\n    "required": ["title"]\n  }\n}</textarea></div></section></div>' +
    '<aside class="card card-pad side-note"><div class="card-title">参数校验</div><div class="check-list mt-16"><div class="check-item">' + icon('check') + '<div><b>名称格式合法</b><small>小写字母与下划线，长度 3-64</small></div></div><div class="check-item">' + icon('check') + '<div><b>JSON Schema 有效</b><small>parameters.type = object</small></div></div><div class="check-item">' + icon('check') + '<div><b>描述完整</b><small>有助于模型正确选择调用时机</small></div></div></div><div class="login-hint" style="margin-top:16px">保存后可在工具详情页使用 JSON 参数进行测试调用。</div></aside></div>';
    return { title: '注册工具', html: html };
  };

  PAGES['tool-detail'] = function () {
    var t = D.tools[1];
    var actions = btn('返回列表', 'tools.html') + btn('禁用工具', null, { icon: 'pause', perm: 'tool:update', action: 'toast', msg: '演示环境：已模拟禁用工具' }) + btn('测试工具', null, { primary: true, icon: 'play', perm: 'tool:test', action: 'toast', msg: '演示环境：测试调用成功（214ms）' });
    var html = pageHead({ kicker: '工具 · http_api', title: t.name, desc: t.desc, actions: actions }) +
    '<div class="grid grid-4">' + kpi('状态', '已启用', '', '最近更新 2026-12-12', 'activity') + kpi('近 7 天调用', '5,320', '次', '<span class="trend-up">↑ 7.4%</span>', 'message') + kpi('成功率', '97.6%', '', '<span class="trend-up">稳定</span>', 'check') + kpi('平均延迟', '214', 'ms', '<span class="trend-flat">P95 480ms</span>', 'clock') + '</div>' +
    '<div class="grid grid-2 mt-24" style="align-items:start"><div class="stack">' +
      '<section class="card card-pad"><div class="card-title" style="margin-bottom:12px">调用配置</div><div class="kv-list"><div class="kv"><span>请求方法</span><b class="mono">POST</b></div><div class="kv"><span>请求地址</span><b class="mono">https://api.chenguang.ai/v1/tickets</b></div><div class="kv"><span>认证方式</span><b>Bearer Token</b></div><div class="kv"><span>超时时间</span><b>5000 ms</b></div><div class="kv"><span>创建者</span><b>周若溪</b></div></div></section>' +
      '<section class="card card-pad"><div class="card-title" style="margin-bottom:12px">Function Calling 定义</div><div class="code-block">{ <span class="k">"name"</span>: <span class="s">"create_ticket"</span>, <span class="k">"description"</span>: <span class="s">"在工单系统中创建客户工单"</span>, <span class="k">"parameters"</span>: { <span class="k">"type"</span>: <span class="s">"object"</span>, <span class="k">"properties"</span>: { <span class="k">"title"</span>: { <span class="k">"type"</span>: <span class="s">"string"</span> }, <span class="k">"priority"</span>: { <span class="k">"type"</span>: <span class="s">"string"</span>, <span class="k">"enum"</span>: [<span class="s">"low"</span>, <span class="s">"normal"</span>, <span class="s">"high"</span>] } }, <span class="k">"required"</span>: [<span class="s">"title"</span>] } }</div></section></div>' +
      '<section class="card"><div class="card-head"><div class="card-title">参数测试</div><span class="badge badge-blue">JSON 输入</span></div><div class="card-body"><div class="field"><label>调用参数</label><textarea class="textarea mono" style="min-height:120px">{\n  "title": "企业版账单金额异常",\n  "priority": "high"\n}</textarea></div><button class="btn btn-primary mt-16" data-perm="tool:test" data-action="toast" data-msg="调用成功：返回工单编号 TK-20261218-0042（原型演示）">' + icon('play') + '运行测试</button>' +
      '<div class="divider"></div><div class="small muted" style="margin-bottom:8px">模拟响应 · 200 OK · 214ms</div><div class="code-block">{ <span class="k">"ticket_id"</span>: <span class="s">"TK-20261218-0042"</span>, <span class="k">"status"</span>: <span class="s">"open"</span>, <span class="k">"assignee"</span>: <span class="s">"support-team"</span>, <span class="k">"created_at"</span>: <span class="s">"2026-12-18T10:24:00+08:00"</span> }</div></div></section></div>';
    return { title: '工具详情', html: html };
  };

  /* --- Conversations --- */
  PAGES.conversations = function () {
    var actions = btn('导出对话', null, { icon: 'download', action: 'toast', msg: '演示环境：已模拟导出对话' });
    var rows = D.conversations.map(function (c) {
      return '<tr><td><a class="link mono" href="conversation-detail.html">' + c.id + '</a></td><td><div class="cell-main"><span class="cell-icon cyan">' + icon('bot') + '</span><div class="cell-title">' + c.agent + '</div></div></td><td>' + c.user + '</td><td>' + c.channel + '</td><td>' + c.turns + ' 轮</td><td>' + c.tokens.toLocaleString() + '</td><td>' + money(c.cost) + '</td><td>' + badge(c.satisfaction) + '</td><td class="small">' + c.date + '</td></tr>';
    });
    var html = pageHead({ kicker: '对话洞察', title: '对话日志', desc: '追踪每一次 Agent 对话的轮次、Token 消耗、费用与用户满意度。', actions: actions }) +
    '<div class="grid grid-4" style="margin-bottom:18px">' +
      kpi('今日对话', '1,286', '次', '<span class="trend-up">↑ 6.8%</span> 较昨日', 'message') + kpi('平均轮次', '5.2', '轮', '<span class="trend-flat">与上周持平</span>', 'layers') +
      kpi('Token 消耗', '4.82', 'M', '<span class="trend-up">+8.1%</span>', 'zap') + kpi('满意度', '86%', '', '满意 62% · 一般 18% · 不满意 6%', 'check') +
    '</div>' +
    '<div class="toolbar"><div class="chip-tabs"><button class="is-active">全部渠道</button><button>Web</button><button>控制台</button><button>API</button></div><span class="grow"></span><label class="search-box" style="width:240px">' + icon('search') + '<input type="search" data-search-target="#conv-table" placeholder="搜索会话 ID / Agent / 用户"></label></div>' +
    '<section class="card" id="conv-table">' + table(['会话 ID', 'Agent', '用户', '渠道', '轮次', 'Token', '费用', '满意度', '时间'], rows) + '</section>';
    return { title: '对话日志', html: html };
  };

  PAGES['conversation-detail'] = function () {
    var c = D.conversations[0];
    var actions = btn('返回日志', 'conversations.html') + btn('导出记录', null, { icon: 'download', action: 'toast', msg: '演示环境：已模拟导出本次对话' });
    var msgs = D.turns.map(function (t) {
      if (t.role === 'user') return '<div class="msg user"><span class="msg-avatar">用</span><div class="msg-bubble">' + t.content + '</div></div>';
      return '<div class="msg"><span class="msg-avatar">AI</span><div class="msg-bubble">' + t.content + '</div></div>';
    }).join('');
    var trace = D.turns[1].trace.map(function (s) {
      return '<div class="trace-step"><span class="trace-dot ' + (s.tone === 'teal' ? 'teal' : s.tone === 'amber' ? 'amber' : '') + '"></span><div class="grow"><div class="row-between"><span class="trace-title">' + s.step + '</span><span class="trace-meta mono">' + s.ms + ' ms</span></div><div class="trace-meta">' + s.desc + '</div></div></div>';
    }).join('');
    var html = pageHead({ kicker: '会话 ' + c.id, title: '对话详情', desc: c.agent + ' · ' + c.user + ' · ' + c.date + ' · 渠道 ' + c.channel, actions: actions }) +
    '<div class="grid grid-4" style="margin-bottom:18px">' +
      kpi('轮次', c.turns, '轮', '用户 4 · 助手 4', 'message') + kpi('总 Token', c.tokens.toLocaleString(), '', '输入 78% · 输出 22%', 'zap') + kpi('费用', money(c.cost), '', '按 GPT-4o 计费', 'chart') + kpi('满意度', '满意', '', '用户评价', 'check') +
    '</div>' +
    '<div class="chat-shell"><section class="card chat-window"><div class="card-head"><div class="cell-main"><span class="cell-icon">' + icon('bot') + '</span><div><div class="cell-title">' + c.agent + '</div><div class="cell-sub">' + c.id + ' · 共 ' + c.turns + ' 轮</div></div></div>' + badge(c.satisfaction) + '</div><div class="chat-log">' + msgs + '</div></section>' +
    '<aside class="stack"><section class="card"><div class="card-head"><div class="card-title">第 2 轮链路追踪</div><span class="badge badge-blue">4 步</span></div><div class="card-body"><div class="trace-list">' + trace + '</div></div></section>' +
    '<section class="card card-pad"><div class="card-title" style="margin-bottom:10px">本轮 Token 明细</div><div class="kv-list"><div class="kv"><span>意图识别</span><b>38 ms</b></div><div class="kv"><span>知识检索</span><b>186 ms · 命中 3 段</b></div><div class="kv"><span>工具调用</span><b>420 ms · 1 次</b></div><div class="kv"><span>模型生成</span><b>1,240 ms</b></div><div class="kv"><span>总费用</span><b>¥0.084</b></div></div></section></aside></div>';
    return { title: '对话详情', html: html };
  };

  /* --- Analytics --- */
  PAGES.analytics = function () {
    var actions = btn('导出报表', null, { icon: 'download', action: 'toast', msg: '演示环境：已模拟导出用量报表' });
    var html = pageHead({ kicker: '数据统计', title: '用量统计', desc: '按时间、模型与 Agent 观察调用量、Token 消耗与响应质量。', actions: actions }) +
    '<div class="tabs"><a class="is-active" href="analytics.html">用量统计</a><a href="analytics-costs.html">费用分析</a><a href="analytics-evaluation.html">效果评估</a></div>' +
    '<div class="grid grid-4" style="margin-bottom:18px">' +
      kpi('累计调用量', '1.86', 'M', '<span class="trend-up">↑ 12.4%</span> 近 30 天', 'activity') + kpi('累计 Token', '286.4', 'M', '<span class="trend-up">↑ 9.6%</span> 近 30 天', 'zap') +
      kpi('活跃 Agent', '6', '个', '共 8 个已配置', 'bot') + kpi('平均响应', '1.86', 's', '<span class="trend-up">↓ 0.32s</span>', 'clock') +
    '</div>' +
    '<div class="grid grid-2"><section class="card"><div class="card-head"><div><div class="card-title">调用量趋势</div><div class="card-sub">近 14 天 · 千次调用</div></div><div class="legend"><span><i style="background:#1E6FE0"></i>调用量</span></div></div><div class="card-body">' + areaChart(D.usageSeries) + '</div></section>' +
    '<section class="card"><div class="card-head"><div><div class="card-title">模型调用占比</div><div class="card-sub">按 Token 消耗计算</div></div><span class="badge badge-blue">近 7 天</span></div><div class="card-body"><div class="row" style="gap:24px"><div style="width:200px;flex:none">' + donut(46, { sub: 'GPT-4o', color: '#1E6FE0' }) + '</div><div class="grow"><div class="stack" style="gap:12px">' +
      [['GPT-4o', 46, 'blue'], ['Claude 3.5 Sonnet', 24, 'teal'], ['Qwen-Plus', 15, 'cyan'], ['DeepSeek Chat', 9, 'slate'], ['其他', 6, 'slate']].map(function (x) {
        return '<div><div class="row-between small" style="margin-bottom:4px"><span>' + x[0] + '</span><b>' + x[1] + '%</b></div><div class="progress"><span style="width:' + x[1] + '%"></span></div></div>';
      }).join('') + '</div></div></div></div></section></div>' +
    '<section class="card mt-24"><div class="card-head"><div><div class="card-title">Agent 用量明细</div><div class="card-sub">近 7 天</div></div><a class="link small" href="agents.html">查看 Agent</a></div>' +
    table(['Agent', '调用次数', '成功率', '平均耗时', 'Token 消耗', '占比'], D.agents.filter(function (a) { return a.calls > 0; }).map(function (a) {
      var pct = Math.round(a.calls / 12840 * 100);
      return '<tr><td><div class="cell-main"><span class="cell-icon">' + icon(a.icon) + '</span><span class="cell-title">' + a.name + '</span></div></td><td class="strong">' + a.calls.toLocaleString() + '</td><td>' + a.success + '%</td><td>1.' + (5 + a.id % 4) + 's</td><td>' + (a.calls * 4.2 / 1000).toFixed(1) + 'K</td><td><div class="row"><div class="progress grow" style="max-width:120px"><span style="width:' + pct + '%"></span></div><span class="small">' + pct + '%</span></div></td></tr>';
    })) + '</section>';
    return { title: '数据统计', html: html };
  };

  PAGES['analytics-costs'] = function () {
    var actions = btn('导出账单', null, { icon: 'download', action: 'toast', msg: '演示环境：已模拟导出费用账单' }) + btn('设置预算提醒', 'system-alerts.html', { primary: true, icon: 'bell' });
    var html = pageHead({ kicker: '数据统计', title: '费用分析', desc: '掌握模型调用费用构成、预算消耗与异常增长来源。', actions: actions }) +
    '<div class="tabs"><a href="analytics.html">用量统计</a><a class="is-active" href="analytics-costs.html">费用分析</a><a href="analytics-evaluation.html">效果评估</a></div>' +
    '<div class="grid grid-4" style="margin-bottom:18px">' +
      kpi('本月累计费用', '¥4,286', '', '<span class="trend-up">↑ 8.1%</span> 较上月', 'chart') + kpi('本月预算', '¥6,000', '', '已使用 71.4%', 'shield') +
      kpi('预计月末费用', '¥5,640', '', '<span class="trend-flat">在预算内</span>', 'activity') + kpi('单次对话均价', '¥0.062', '', '<span class="trend-up">↓ 3.2%</span> 成本优化', 'zap') +
    '</div>' +
    '<div class="grid grid-2"><section class="card"><div class="card-head"><div><div class="card-title">费用趋势</div><div class="card-sub">近 14 天 · 元</div></div><span class="badge badge-blue">按日</span></div><div class="card-body">' + areaChart(D.costSeries) + '</div></section>' +
    '<section class="card"><div class="card-head"><div><div class="card-title">预算进度</div><div class="card-sub">2026 年 12 月</div></div><span class="badge badge-teal"><i class="dot"></i>正常</span></div><div class="card-body"><div class="row" style="gap:24px"><div style="width:190px;flex:none">' + donut(71, { sub: '预算使用', color: '#1E6FE0' }) + '</div><div class="grow"><div class="cost-split"><div class="cost-item"><span>已使用</span><b>¥4,286</b></div><div class="cost-item"><span>剩余预算</span><b>¥1,714</b></div><div class="cost-item"><span>日均消耗</span><b>¥238</b></div></div><p class="small muted mt-16">按当前速率，预计 12 月 29 日达到预算 100%，已设置「月度费用接近预算」告警规则。</p></div></div></div></section></div>' +
    '<div class="grid grid-2 mt-24"><section class="card"><div class="card-head"><div><div class="card-title">费用构成（按模型）</div><div class="card-sub">本月 · 合计 ¥4,286</div></div></div><div class="card-body"><div class="stack" style="gap:14px">' +
      [['GPT-4o', 58, '¥2,486'], ['Claude 3.5 Sonnet', 22, '¥943'], ['Qwen-Plus', 11, '¥471'], ['DeepSeek Chat', 5, '¥214'], ['其他', 4, '¥172']].map(function (x) {
        return '<div class="bar-row"><span>' + x[0] + '</span><div class="bar-track"><span class="bar-fill" style="display:block;width:' + x[1] + '%"></span></div><b>' + x[2] + '</b></div>';
      }).join('') + '</div></div></section>' +
    '<section class="card"><div class="card-head"><div><div class="card-title">费用最高的 Agent</div><div class="card-sub">本月 · 按费用排序</div></div><a class="link small" href="agents.html">全部 Agent</a></div><div class="card-body"><div class="feed">' +
      '<div class="feed-item"><span class="feed-dot amber"></span><div class="grow"><div class="row-between"><span class="feed-title">数据分析问数</span><b>¥1,486</b></div><div class="feed-time">GPT-4o · 费用环比增长 118%，建议优化模型选择</div></div></div>' +
      '<div class="feed-item"><span class="feed-dot"></span><div class="grow"><div class="row-between"><span class="feed-title">智能客服助手</span><b>¥1,284</b></div><div class="feed-time">GPT-4o · 调用量 12,840</div></div></div>' +
      '<div class="feed-item"><span class="feed-dot teal"></span><div class="grow"><div class="row-between"><span class="feed-title">代码审查专家</span><b>¥812</b></div><div class="feed-time">Claude 3.5 Sonnet · 单位成本稳定</div></div></div>' +
      '<div class="feed-item"><span class="feed-dot"></span><div class="grow"><div class="row-between"><span class="feed-title">文案润色助手</span><b>¥386</b></div><div class="feed-time">Qwen-Max · 调用量 4,310</div></div></div>' +
    '</div></div></section></div>';
    return { title: '费用分析', html: html };
  };

  PAGES['analytics-evaluation'] = function () {
    var actions = btn('导出评估报告', null, { icon: 'download', action: 'toast', msg: '演示环境：已模拟导出评估报告' }) + btn('新建评估任务', null, { primary: true, icon: 'plus', action: 'toast', msg: '演示环境：已模拟创建评估任务' });
    var html = pageHead({ kicker: '数据统计', title: '效果评估', desc: '基于人工评分与自动评测集，评估各 Agent 的回答质量与改进空间。', actions: actions }) +
    '<div class="tabs"><a href="analytics.html">用量统计</a><a href="analytics-costs.html">费用分析</a><a class="is-active" href="analytics-evaluation.html">效果评估</a></div>' +
    '<div class="grid grid-4" style="margin-bottom:18px">' +
      kpi('综合得分', '4.42', '/ 5', '<span class="trend-up">↑ 0.18</span> 较上次评估', 'check') + kpi('评估样本', '1,260', '条', '自动 1,000 · 人工 260', 'layers') +
      kpi('回答准确率', '92.4%', '', '<span class="trend-up">↑ 2.1%</span>', 'activity') + kpi('待改进样本', '34', '条', '<span class="trend-warn">主要集中于问数场景</span>', 'edit') +
    '</div>' +
    '<div class="grid grid-2"><section class="card"><div class="card-head"><div><div class="card-title">维度得分</div><div class="card-sub">满分 5 分 · 全部 Agent 平均</div></div></div><div class="card-body"><div class="stack" style="gap:16px">' +
      [['准确性', 4.6, 'blue'], ['相关性', 4.5, 'blue'], ['完整性', 4.2, 'blue'], ['安全性', 4.8, 'teal'], ['响应效率', 4.1, 'cyan'], ['语气友好度', 4.4, 'blue']].map(function (x) {
        return '<div><div class="row-between small" style="margin-bottom:5px"><span>' + x[0] + '</span><b>' + x[1].toFixed(1) + ' / 5.0</b></div><div class="progress' + (x[2] === 'teal' ? ' teal' : '') + '"><span style="width:' + (x[1] / 5 * 100) + '%"></span></div></div>';
      }).join('') + '</div></div></section>' +
    '<section class="card"><div class="card-head"><div><div class="card-title">Agent 评分排行</div><div class="card-sub">综合得分</div></div><a class="link small" href="agents.html">全部</a></div><div class="card-body"><div class="rank-list">' +
      [['工单分派工作流', 4.8], ['代码审查专家', 4.6], ['智能客服助手', 4.5], ['文案润色助手', 4.4], ['多语言翻译', 4.3]].map(function (x, i) {
        return '<div class="rank-row"><span class="rank-no">' + String(i + 1).padStart(2, '0') + '</span><div class="rank-main"><div class="rank-name">' + x[0] + '<span>' + x[1].toFixed(1) + '</span></div><div class="progress mt-8"><span style="width:' + (x[1] / 5 * 100) + '%"></span></div></div></div>';
      }).join('') + '</div></div></section></div>' +
    '<section class="card mt-24"><div class="card-head"><div><div class="card-title">最近评估任务</div><div class="card-sub">按完成时间排序</div></div></div>' +
    table(['评估任务', '评估对象', '样本数', '综合得分', '状态', '完成时间'], [
      '<tr><td class="strong">客服场景 12 月评优</td><td>智能客服助手</td><td>300</td><td><span class="badge badge-teal">4.52</span></td><td>' + badge('completed') + '</td><td>2026-12-17 18:20</td></tr>',
      '<tr><td class="strong">代码审查准确率回归</td><td>代码审查专家</td><td>200</td><td><span class="badge badge-teal">4.61</span></td><td>' + badge('completed') + '</td><td>2026-12-16 11:05</td></tr>',
      '<tr><td class="strong">问数场景错误分析</td><td>数据分析问数</td><td>160</td><td><span class="badge badge-amber">3.84</span></td><td>' + badge('completed') + '</td><td>2026-12-15 16:42</td></tr>',
      '<tr><td class="strong">工作流稳定性抽检</td><td>工单分派工作流</td><td>120</td><td><span class="badge badge-blue">评估中</span></td><td>' + badge('processing') + '</td><td>—</td></tr>'
    ]) + '</section>';
    return { title: '效果评估', html: html };
  };

  /* --- System --- */
  PAGES['system-users'] = function () {
    var actions = btn('导出用户', null, { icon: 'download', action: 'toast', msg: '演示环境：已模拟导出用户' }) + btn('新建用户', null, { primary: true, icon: 'plus', perm: 'user:create', action: 'toast', msg: '演示环境：已模拟打开新建用户表单' });
    var rows = D.users.map(function (u) {
      return '<tr><td><div class="cell-main"><span class="cell-icon">' + icon('user') + '</span><div><div class="cell-title">' + u.name + '</div><div class="cell-sub mono">' + u.username + '</div></div></div></td><td>' + u.email + '</td><td><div class="tag-list">' + u.roles.map(function (r) { return '<span class="tag">' + r + '</span>'; }).join('') + '</div></td><td>' + badge(u.status, u.status === 'active' ? '启用' : '已禁用') + '</td><td class="small">' + u.lastLogin + '</td>' +
        '<td><div class="actions"><button class="btn btn-sm" data-perm="user:assign-role" data-modal="assign-roles" data-user="' + u.name + '">分配角色</button><button class="btn btn-sm btn-danger-quiet" data-perm="user:delete" data-action="toast" data-msg="演示环境：已模拟删除用户 ' + u.name + '">删除</button></div></td></tr>';
    });
    var html = pageHead({ kicker: '系统管理 · RBAC', title: '用户管理', desc: '管理平台账号、启用状态与角色分配。当前无用户资料更新接口，角色通过「分配角色」配置。', actions: actions }) +
    '<div class="grid grid-4" style="margin-bottom:18px">' +
      kpi('用户总数', '8', '人', '7 个启用 · 1 个禁用', 'users') + kpi('管理员', '1', '人', 'admin 角色', 'shield') + kpi('运营人员', '3', '人', 'operator 角色', 'user') + kpi('自定义角色用户', '4', '人', 'developer / viewer', 'layers') +
    '</div>' +
    '<div class="toolbar"><label class="search-box" style="width:260px">' + icon('search') + '<input type="search" data-search-target="#users-table" placeholder="搜索用户名 / 姓名 / 邮箱"></label><span class="grow"></span><span class="badge badge-blue">当前身份：' + (role === 'admin' ? '管理员 · 可写' : '运营人员 · 只读') + '</span></div>' +
    '<section class="card" id="users-table">' + table(['用户', '邮箱', '角色', '状态', '最后登录', '操作'], rows) + '</section>';
    return { title: '用户管理', html: html };
  };

  PAGES['system-roles'] = function () {
    var actions = btn('查看权限目录', 'system-permissions.html', { icon: 'key' }) + btn('新建角色', null, { primary: true, icon: 'plus', perm: 'role:create', action: 'toast', msg: '演示环境：已模拟打开新建角色表单' });
    var rows = D.roles.map(function (r) {
      return '<tr><td><div class="cell-main"><span class="cell-icon ' + (r.tone === 'teal' ? 'teal' : r.tone === 'cyan' ? 'cyan' : '') + '">' + icon('shield') + '</span><div><div class="cell-title">' + r.name + (r.builtin ? ' <span class="badge badge-blue" style="margin-left:6px">内置</span>' : '') + '</div><div class="cell-sub mono">' + r.code + '</div></div></div></td><td>' + r.desc + '</td><td>' + r.users + ' 人</td><td><b>' + r.permissionCount + '</b> 项</td>' +
        '<td><div class="actions"><button class="btn btn-sm" data-perm="role:assign-permission" data-modal="assign-perms" data-role="' + r.name + '">分配权限</button><button class="btn btn-sm" data-perm="role:update" data-action="toast" data-msg="演示环境：已模拟编辑角色">编辑</button><button class="btn btn-sm btn-danger-quiet" data-perm="role:delete" data-action="toast" data-msg="演示环境：已模拟删除角色（内置角色受保护）">删除</button></div></td></tr>';
    });
    var html = pageHead({ kicker: '系统管理 · RBAC', title: '角色管理', desc: '角色是权限的集合；用户可拥有多个角色，有效权限为所有角色权限的并集。', actions: actions }) +
    '<div class="grid grid-4" style="margin-bottom:18px">' +
      kpi('角色总数', '4', '个', '2 个内置 · 2 个自定义', 'shield') + kpi('权限码目录', '46', '项', '9 个模块 · 操作级粒度', 'key') + kpi('admin 权限', '46', '项', '全部权限', 'check') + kpi('operator 权限', '10', '项', '业务只读 + 系统查看', 'eye') +
    '</div><section class="card">' + table(['角色', '描述', '用户数', '权限数', '操作'], rows) + '</section>';
    return { title: '角色管理', html: html };
  };

  PAGES['system-permissions'] = function () {
    var actions = btn('导出目录', null, { icon: 'download', action: 'toast', msg: '演示环境：已模拟导出权限目录' }) + btn('新建权限', null, { primary: true, icon: 'plus', perm: 'permission:create', action: 'toast', msg: '演示环境：已模拟打开新建权限表单' });
    var blocks = D.permissionCatalog.map(function (m) {
      return '<div class="perm-module"><div class="perm-module-name">' + m.module + '<small>' + m.name + ' · ' + m.codes.length + ' 项</small></div><div class="perm-codes">' +
        m.codes.map(function (c) { return '<div class="perm-code"><code>' + c[0] + '</code><small>' + c[1] + '</small></div>'; }).join('') + '</div></div>';
    }).join('');
    var html = pageHead({ kicker: '系统管理 · RBAC', title: '权限管理', desc: '权限码采用「模块:动作」格式，共 9 个模块 46 个权限码；支持模块:* 通配与超管豁免。', actions: actions }) +
    '<div class="grid grid-4" style="margin-bottom:18px">' +
      kpi('权限总数', '46', '项', '9 个模块', 'key') + kpi('模块数', '9', '个', 'user 至 agent', 'layers') + kpi('动作级权限', '46', '项', '操作级粒度（方案 B）', 'sliders') + kpi('通配能力', '模块:*', '', '兼容存量通配授权', 'zap') +
    '</div>' +
    '<div class="toolbar"><div class="chip-tabs"><button class="is-active">全部模块</button><button>系统管理</button><button>业务模块</button></div><span class="grow"></span><label class="search-box" style="width:240px">' + icon('search') + '<input type="search" id="perm-search" placeholder="搜索权限码 / 名称"></label></div>' +
    '<section class="card card-pad" id="perm-list">' + blocks + '</section>';
    return { title: '权限管理', html: html };
  };

  PAGES['system-api-keys'] = function () {
    var actions = btn('查看接口文档', null, { icon: 'external', action: 'toast', msg: '演示环境：API 文档为后续版本范围' }) + btn('创建 API 密钥', null, { primary: true, icon: 'plus', action: 'toast', msg: '演示环境：已模拟创建 API 密钥' });
    var rows = D.apiKeys.map(function (k) {
      return '<tr><td><div class="cell-main"><span class="cell-icon cyan">' + icon('lock') + '</span><div><div class="cell-title">' + k.name + '</div><div class="cell-sub mono">' + k.key + '</div></div></div></td><td>' + k.perms + '</td><td>' + k.rate + '</td><td>' + badge(k.status) + '</td><td>' + k.calls.toLocaleString() + '</td><td class="small">' + k.created + '</td>' +
        '<td><div class="actions"><button class="btn btn-sm" data-action="toast" data-msg="演示环境：已复制密钥前缀">复制</button><button class="btn btn-sm btn-danger-quiet" data-action="toast" data-msg="演示环境：已模拟撤销密钥">撤销</button></div></td></tr>';
    });
    var html = pageHead({ kicker: '系统管理', title: 'API 密钥', desc: '管理外部系统调用平台 API 的密钥与限流策略（页面与 Mock 已就绪，后端模块规划中）。', actions: actions }) +
    '<div class="grid grid-4" style="margin-bottom:18px">' +
      kpi('密钥总数', '3', '个', '2 个有效 · 1 个已撤销', 'key') + kpi('今日调用', '184,200', '次', '<span class="trend-up">↑ 5.4%</span>', 'activity') + kpi('平均限流', '340', 'req/min', '按密钥独立配置', 'sliders') + kpi('异常拦截', '12', '次', '全部为超限请求', 'shield') +
    '</div><section class="card">' + table(['密钥名称 / 值', '权限范围', '限流', '状态', '累计调用', '创建时间', '操作'], rows) + '</section>';
    return { title: 'API 密钥', html: html };
  };

  PAGES['system-audit'] = function () {
    var actions = btn('导出日志', null, { icon: 'download', action: 'toast', msg: '演示环境：已模拟导出审计日志' });
    var rows = D.auditLogs.map(function (l) {
      var tone = l.result === 'success' ? 'teal' : l.result === 'denied' ? 'amber' : 'amber';
      return '<tr><td class="small nowrap">' + l.time + '</td><td><span class="mono">' + l.user + '</span></td><td class="strong">' + l.action + '</td><td>' + l.module + '</td><td>' + l.target + '</td><td class="mono small">' + l.ip + '</td><td><span class="badge badge-' + tone + '"><i class="dot"></i>' + (l.result === 'success' ? '成功' : l.result === 'denied' ? '被拒绝' : '失败') + '</span></td></tr>';
    });
    var html = pageHead({ kicker: '系统管理', title: '审计日志', desc: '记录登录、权限变更与业务操作轨迹，便于安全追溯（页面与 Mock 已就绪，后端持久化规划中）。', actions: actions }) +
    '<div class="grid grid-4" style="margin-bottom:18px">' +
      kpi('今日操作', '326', '条', '成功 318 · 被拒绝 8', 'list') + kpi('权限拒绝', '8', '次', '<span class="trend-warn">集中在运营人员写操作</span>', 'shield') + kpi('登录失败', '3', '次', '1 个禁用账号尝试', 'lock') + kpi('管理员操作', '42', '条', 'admin 账号', 'user') +
    '</div>' +
    '<div class="toolbar"><div class="chip-tabs"><button class="is-active">全部</button><button>认证</button><button>权限</button><button>业务</button></div><span class="grow"></span><label class="search-box" style="width:240px">' + icon('search') + '<input type="search" data-search-target="#audit-table" placeholder="搜索用户 / 操作 / 目标"></label></div>' +
    '<section class="card" id="audit-table">' + table(['时间', '操作人', '操作', '模块', '目标', 'IP 地址', '结果'], rows) + '</section>';
    return { title: '审计日志', html: html };
  };

  PAGES['system-alerts'] = function () {
    var actions = btn('告警历史', 'system-audit.html', { icon: 'clock' }) + btn('新建告警规则', null, { primary: true, icon: 'plus', action: 'toast', msg: '演示环境：已模拟打开新建告警规则' });
    var rows = D.alertRules.map(function (a) {
      return '<tr><td><div class="cell-main"><span class="cell-icon ' + (a.severity === 'high' ? 'amber' : '') + '">' + icon('bell') + '</span><div><div class="cell-title">' + a.name + '</div><div class="cell-sub">更新于 ' + a.updated + '</div></div></div></td><td>' + a.metric + '</td><td class="mono small">' + a.condition + '</td><td>' + badge(a.severity, a.severity === 'high' ? '高' : a.severity === 'medium' ? '中' : '低') + '</td><td><div class="tag-list">' + a.channels.map(function (c) { return '<span class="tag">' + c + '</span>'; }).join('') + '</div></td><td>' + badge(a.status) + '</td>' +
        '<td><div class="actions"><button class="btn btn-sm" data-action="toast" data-msg="演示环境：已模拟编辑告警规则">编辑</button><button class="btn btn-sm btn-danger-quiet" data-action="toast" data-msg="演示环境：已模拟删除告警规则">删除</button></div></td></tr>';
    });
    var html = pageHead({ kicker: '系统管理', title: '告警规则', desc: '配置指标阈值与通知渠道，及时发现模型异常、成本增长与知识库处理失败（后端模块规划中）。', actions: actions }) +
    '<div class="grid grid-4" style="margin-bottom:18px">' +
      kpi('规则总数', '5', '条', '4 条启用 · 1 条停用', 'bell') + kpi('今日触发', '3', '次', '<span class="trend-warn">2 次高优先级</span>', 'activity') + kpi('通知渠道', '2', '种', '站内信 · 邮件', 'send') + kpi('平均响应', '4.2', 'min', '从触发到确认', 'clock') +
    '</div><section class="card">' + table(['规则', '监控指标', '触发条件', '级别', '通知渠道', '状态', '操作'], rows) + '</section>';
    return { title: '告警规则', html: html };
  };

  PAGES['system-settings'] = function () {
    var actions = btn('重置', null, { action: 'toast', msg: '演示环境：已恢复默认配置' }) + btn('保存配置', null, { primary: true, icon: 'check', action: 'toast', msg: '系统配置已保存（原型演示）' });
    var html = pageHead({ kicker: '系统管理', title: '系统配置', desc: '配置系统名称、默认模型、邮件服务与存储参数（页面与 Mock 已就绪，后端模块规划中）。', actions: actions }) +
    '<div class="grid grid-2" style="align-items:start"><div class="stack">' +
      '<section class="card card-pad"><div class="form-section-title">基础设置</div><div class="form-grid">' +
        '<div class="field"><label>系统名称</label><input class="input" value="辰光 Agent 平台"></div><div class="field"><label>系统简称</label><input class="input" value="辰光 Agent"></div>' +
        '<div class="field"><label>默认模型</label><select class="select"><option>GPT-4o</option><option>Claude 3.5 Sonnet</option><option>Qwen-Max</option></select></div><div class="field"><label>默认温度</label><input class="input" value="0.3"></div></div></section>' +
      '<section class="card card-pad"><div class="form-section-title">邮件服务（SMTP）</div><div class="form-grid">' +
        '<div class="field"><label>SMTP 服务器</label><input class="input" value="smtp.chenguang.ai"></div><div class="field"><label>端口</label><input class="input" value="465"></div>' +
        '<div class="field"><label>发件人地址</label><input class="input" value="noreply@chenguang.ai"></div><div class="field"><label>加密方式</label><select class="select"><option>SSL/TLS</option><option>STARTTLS</option></select></div></div></section>' +
      '<section class="card card-pad"><div class="form-section-title">安全与会话</div><div class="form-grid">' +
        '<div class="field"><label>Access Token 有效期（分钟）</label><input class="input" value="30"></div><div class="field"><label>Refresh Token 有效期（天）</label><input class="input" value="7"></div>' +
        '<div class="field full"><label class="option-row"><input type="checkbox" checked><span class="grow">登录失败返回 HTTP 200 + 业务码 10001–10004<small>保持现有登录页表单错误处理</small></span></label></div>' +
      '</div></section></div>' +
    '<aside class="stack side-note"><section class="card card-pad"><div class="card-title">存储与运行时</div><div class="kv-list mt-16"><div class="kv"><span>数据库</span><b>SQLite（本地）</b></div><div class="kv"><span>缓存</span><b>fakeredis（本地）</b></div><div class="kv"><span>对象存储</span><b>MinIO（可选）</b></div><div class="kv"><span>JWT 算法</span><b>HS256</b></div></div></section>' +
    '<section class="card card-pad"><div class="card-title">配置来源</div><p class="small muted mt-8" style="line-height:1.8">服务端配置通过 .env 与 pydantic-settings 加载；本页为原型展示，实际生效值以部署环境为准。</p></section></aside></div>';
    return { title: '系统配置', html: html };
  };

  /* --- Profile / Settings --- */
  PAGES.profile = function () {
    var actions = btn('个人设置', 'settings.html', { icon: 'settings' });
    var html = pageHead({ kicker: '账号', title: '个人中心', desc: '查看当前登录账号的角色、有效权限与最近活动。', actions: actions }) +
    '<div class="grid grid-2" style="align-items:start"><div class="stack">' +
      '<section class="card card-pad"><div class="profile-hero"><span class="avatar lg">' + (role === 'admin' ? '林' : '张') + '</span><div><div class="profile-name">' + (role === 'admin' ? '林知行' : '张三') + '</div><div class="muted small">' + (role === 'admin' ? 'admin@chenguang.ai · admin' : 'zhangsan@chenguang.ai · zhangsan') + '</div><div class="profile-tags"><span class="badge badge-blue">' + (role === 'admin' ? 'admin 角色' : 'operator 角色') + '</span><span class="badge badge-teal"><i class="dot"></i>已启用</span>' + (role === 'admin' ? '<span class="badge badge-amber">超级管理员</span>' : '') + '</div></div><span class="grow"></span>' + btn('编辑资料', null, { perm: null, action: 'toast', msg: '演示环境：当前版本无用户更新接口' }) + '</div></section>' +
      '<section class="card card-pad"><div class="card-title" style="margin-bottom:12px">账号信息</div><div class="kv-list"><div class="kv"><span>用户 ID</span><b>1</b></div><div class="kv"><span>用户名</span><b class="mono">admin</b></div><div class="kv"><span>邮箱</span><b>admin@chenguang.ai</b></div><div class="kv"><span>最后登录</span><b>2026-12-18 09:12</b></div><div class="kv"><span>登录 IP</span><b class="mono">10.12.4.18</b></div></div></section>' +
    '</div><div class="stack">' +
      '<section class="card card-pad"><div class="card-title" style="margin-bottom:12px">有效权限（' + (role === 'admin' ? '46' : '10') + ' 项）</div><div class="tag-list">' + (role === 'admin' ? D.permissionCatalog.map(function (m) { return '<span class="tag"><span class="mono">' + m.module + ':*</span></span>'; }).join('') : OPERATOR_PERMS.map(function (p) { return '<span class="tag mono">' + p + '</span>'; }).join('')) + '</div><p class="small muted mt-16">权限每次请求从数据库读取，管理员调整角色权限后即时生效，无需重新登录。</p></section>' +
      '<section class="card card-pad"><div class="card-title" style="margin-bottom:12px">最近活动</div><div class="feed"><div class="feed-item"><span class="feed-dot teal"></span><div><div class="feed-title">登录平台</div><div class="feed-time">今天 09:12 · 10.12.4.18</div></div></div><div class="feed-item"><span class="feed-dot"></span><div><div class="feed-title">修改「开发者」角色权限</div><div class="feed-time">今天 08:56 · 角色管理</div></div></div><div class="feed-item"><span class="feed-dot"></span><div><div class="feed-title">上传文档到「产品帮助中心」</div><div class="feed-time">昨天 16:20 · 知识库</div></div></div></div></section>' +
    '</div></div>';
    return { title: '个人中心', html: html };
  };

  PAGES.settings = function () {
    var actions = btn('返回个人中心', 'profile.html') + btn('保存设置', null, { primary: true, icon: 'check', action: 'toast', msg: '个人设置已保存（原型演示）' });
    var html = pageHead({ kicker: '账号', title: '个人设置', desc: '调整通知偏好与界面语言；账户与安全策略由管理员在系统配置中统一管理。', actions: actions }) +
    '<div class="grid grid-2" style="align-items:start"><section class="card card-pad"><div class="form-section-title">通知偏好</div><div class="stack" style="gap:12px">' +
      '<label class="option-row"><input type="checkbox" checked><span class="grow">告警站内信通知<small>高优先级告警触发时提醒</small></span></label>' +
      '<label class="option-row"><input type="checkbox" checked><span class="grow">Agent 发布结果邮件<small>版本发布成功或失败时发送</small></span></label>' +
      '<label class="option-row"><input type="checkbox"><span class="grow">周度用量报告<small>每周一发送 Token 与费用摘要</small></span></label>' +
    '</div><div class="divider"></div><div class="form-section-title">界面偏好</div><div class="form-grid">' +
      '<div class="field"><label>界面语言</label><select class="select"><option>简体中文</option><option>English</option></select></div><div class="field"><label>时区</label><select class="select"><option>Asia/Shanghai (UTC+8)</option></select></div>' +
      '<div class="field"><label>日期格式</label><select class="select"><option>YYYY-MM-DD</option><option>YYYY/MM/DD</option></select></div><div class="field"><label>每页条数</label><select class="select"><option>10 条</option><option>20 条</option><option>50 条</option></select></div>' +
    '</div></section>' +
    '<aside class="stack side-note"><section class="card card-pad"><div class="card-title">会话与安全</div><div class="kv-list mt-16"><div class="kv"><span>Access Token</span><b>30 分钟有效</b></div><div class="kv"><span>Refresh Token</span><b>7 天有效</b></div><div class="kv"><span>自动续期</span><b>已启用</b></div><div class="kv"><span>退出登录</span><b>清除本地令牌</b></div></div><div class="divider"></div><a class="btn btn-danger-quiet btn-block" href="login.html">退出登录</a></section>' +
    '<section class="card card-pad"><div class="card-title">设计令牌</div><p class="small muted mt-8" style="line-height:1.8">本原型采用淡蓝科技主题：深海军蓝侧栏 + 冰川蓝强调色，圆角层级 16/10/6px；不包含红色与粉色语义色。</p></section></aside></div>';
    return { title: '个人设置', html: html };
  };

  PAGES.forbidden = function () {
    return { title: '无权限访问', standalone: true, html:
      '<div class="forbidden-wrap"><section class="card forbidden-card">' +
      '<div class="forbidden-code">403</div><h1>无权限访问</h1>' +
      '<p>当前账号没有访问该页面的权限。如需开通，请联系管理员在「角色管理」中为你的角色分配对应权限码。</p>' +
      '<div class="forbidden-perm">所需权限：agent:create</div>' +
      '<div class="forbidden-actions mt-24"><a class="btn" href="login.html">切换账号</a><a class="btn btn-primary" href="dashboard.html">返回工作台</a></div>' +
      '</section></div>' };
  };

  /* --- Login --- */
  PAGES.login = function () {
    return { title: '登录', standalone: true, html:
      '<div class="login-page">' +
      '<section class="login-visual">' +
        '<a class="login-brand" href="index.html"><span class="brand-mark"><svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2.5l8 4.6v9.8l-8 4.6-8-4.6V7.1z"/><circle cx="12" cy="12" r="2.6" fill="#fff" stroke="none"/><path d="M12 5.8v3.6M12 14.6v3.6M6.8 9v6M17.2 9v6" opacity=".7"/></svg></span><strong>辰光 Agent</strong></a>' +
        '<div class="login-hero"><h1>让每一个 <em>Agent</em><br>都在可信边界内运行</h1><p>企业级 AI Agent 管理平台。统一接入模型、编排工具与知识库，用操作级 RBAC 权限让不同岗位各司其职。</p>' +
        '<div class="orbit-panel"><div class="orbit-stat"><b>1.86M</b><span>累计调用</span></div><div class="orbit-stat"><b>46</b><span>权限码</span></div><div class="orbit-stat"><b>99.9%</b><span>平台可用性</span></div></div></div>' +
        '<div class="login-foot"><span>辰光 Agent · UI Prototype 2026</span><span>商用淡蓝科技主题</span></div>' +
      '</section>' +
      '<section class="login-panel"><div class="login-card"><h2>欢迎回来</h2><p class="lead">登录后进入统一控制台。演示账号：admin / 123456</p>' +
        '<form class="login-form" id="login-form" novalidate>' +
          '<div class="field"><label for="login-username">用户名</label><input class="input" id="login-username" name="username" value="admin" autocomplete="username" placeholder="请输入用户名"></div>' +
          '<div class="field"><label for="login-password">密码</label><input class="input" id="login-password" name="password" type="password" value="123456" autocomplete="current-password" placeholder="请输入密码"></div>' +
          '<div class="field"><label for="login-captcha">图形验证码</label><div class="captcha-row"><input class="input" id="login-captcha" name="captcha" value="A3BX" placeholder="请输入验证码" autocomplete="off"><button type="button" class="captcha-img" id="captcha-refresh" title="点击刷新验证码">A3BX</button></div></div>' +
          '<div class="login-error" id="login-error"><span>' + icon('info') + '</span><span id="login-error-text">验证码错误，请重新输入</span></div>' +
          '<button class="btn btn-primary btn-block" type="submit" style="height:42px;border-radius:10px;font-size:14px">登录平台</button>' +
        '</form>' +
        '<div class="login-hint">本原型演示：验证码以右侧显示为准（点击可刷新）；用户名 admin / 密码 123456 进入管理员视角，其它密码会演示 HTTP 200 + 业务码 10003 的表单错误，其它用户名进入运营人员只读视角。</div>' +
        '<div class="login-links"><a href="index.html">查看原型总览</a><a href="forbidden.html">查看 403 页面</a><a href="dashboard.html">直接进入控制台</a></div>' +
      '</div></section></div>' };
  };

  /* --- Index (atlas) --- */
  var ATLAS = [
    { group: '入口与总览', items: [['login', '登录页', '验证码 · 表单错误 · 品牌视觉'], ['dashboard', '工作台', '遥测主视觉 · 趋势 · 告警与活动']] },
    { group: '构建中心', items: [['agents', 'Agent 管理', '列表 · 筛选 · 权限按钮'], ['agent-create', '创建 Agent', '双栏配置 · 预览侧栏'], ['agent-detail', 'Agent 详情', '指标 · Tab · 版本历史'], ['agent-test', 'Agent 调试', '对话 · 链路追踪'], ['models', '模型管理', '模型列表 · 计费 · 状态'], ['model-providers', '模型供应商', '供应商卡片 · 连接测试'], ['model-create', '添加模型', '模型表单与接入提示'], ['prompts', 'Prompt 管理', '模板列表 · 标签 · 版本'], ['prompt-create', 'Prompt 编辑', '编辑器 · 变量 · 预览'], ['prompt-versions', '版本历史', '时间线 · 快照'], ['knowledge', '知识库', '知识库卡片 · 状态'], ['knowledge-create', '创建知识库', '分段与检索策略'], ['knowledge-detail', '知识库详情', '文档 · 分段 · 配置'], ['knowledge-test', '检索测试', '召回结果与得分'], ['tools', '工具管理', '工具列表 · 状态与耗时'], ['tool-create', '注册工具', 'HTTP 配置 · Function 定义'], ['tool-detail', '工具详情', '配置 · JSON 测试']] },
    { group: '洞察与日志', items: [['conversations', '对话日志', '会话列表 · 满意度'], ['conversation-detail', '对话详情', '对话回放 · 链路追踪'], ['analytics', '数据统计', '用量趋势 · 模型占比'], ['analytics-costs', '费用分析', '预算进度 · 费用构成'], ['analytics-evaluation', '效果评估', '维度得分 · 评估任务']] },
    { group: '系统管理与 RBAC', items: [['system-users', '用户管理', '账号 · 分配角色'], ['system-roles', '角色管理', '角色 · 分配权限'], ['system-permissions', '权限管理', '46 个权限码目录'], ['system-api-keys', 'API 密钥', '密钥 · 限流 · 状态'], ['system-audit', '审计日志', '操作轨迹 · 拒绝记录'], ['system-alerts', '告警规则', '指标阈值 · 通知渠道'], ['system-settings', '系统配置', '基础 · SMTP · 会话'], ['profile', '个人中心', '角色 · 有效权限'], ['settings', '个人设置', '通知偏好 · 界面'], ['forbidden', '403 无权限', '整页无权限提示']] }
  ];
  PAGES.index = function () {
    var n = 0;
    var groups = ATLAS.map(function (g) {
      var cards = g.items.map(function (it) {
        n++;
        return '<a class="atlas-card" href="' + it[0] + '.html"><span class="num">' + String(n).padStart(2, '0') + '</span><span><b>' + it[1] + '</b><small>' + it[2] + '</small></span>' + icon('arrow') + '</a>';
      }).join('');
      return '<section class="atlas-module-group"><div class="atlas-group-head"><h2>' + g.group + '</h2><span>' + g.items.length + ' 个页面</span></div><div class="atlas-grid">' + cards + '</div></section>';
    }).join('');
    return { title: '原型总览', standalone: true, html:
      '<div class="atlas"><div class="atlas-inner">' +
      '<div class="atlas-top"><a class="atlas-brand" href="index.html"><span class="brand-mark"><svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2.5l8 4.6v9.8l-8 4.6-8-4.6V7.1z"/><circle cx="12" cy="12" r="2.6" fill="#fff" stroke="none"/><path d="M12 5.8v3.6M12 14.6v3.6M6.8 9v6M17.2 9v6" opacity=".7"/></svg></span><strong>辰光 Agent · UI Prototype</strong></a>' +
      '<div class="row"><a class="btn" href="forbidden.html">403 页面</a><a class="btn btn-primary" href="login.html">' + icon('arrow') + '进入原型</a></div></div>' +
      '<div class="atlas-hero"><div><h1>淡蓝科技，<br><span>可信的 Agent 控制台。</span></h1><p>基于全量 PRD 与设计文档生成的辰光 Agent 平台 HTML / CSS / JavaScript 原型。覆盖认证、Agent、模型、Prompt、知识库、工具、对话日志、数据统计与 RBAC 系统管理，共 35 个静态页面与对应高清截图。</p>' +
      '<div class="atlas-hero-meta"><div><b>35</b><span>静态页面</span></div><div><b>46</b><span>权限码演示</span></div><div><b>2</b><span>演示身份</span></div><div><b>100%</b><span>独立 CSS / JS</span></div></div></div>' +
      '<div class="atlas-blueprint"><svg viewBox="0 0 460 250" role="img" aria-label="平台架构示意"><defs><linearGradient id="al" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#7DD3FC"/><stop offset="100%" stop-color="#3B8CF0"/></linearGradient></defs>' +
        '<g fill="none" stroke="rgba(147,197,253,.35)" stroke-width="1"><rect x="16" y="16" width="428" height="218" rx="12"/><path d="M16 72h428M16 178h428M140 16v218M320 16v218"/></g>' +
        '<g fill="none" stroke="url(#al)" stroke-width="2"><rect x="42" y="92" width="74" height="56" rx="10"/><rect x="166" y="92" width="128" height="56" rx="10"/><rect x="344" y="40" width="78" height="48" rx="10"/><rect x="344" y="146" width="78" height="48" rx="10"/><path d="M116 120h50M294 120h26M320 110l24-42M320 130l24 40"/></g>' +
        '<g font-family="Segoe UI, Microsoft YaHei, sans-serif" font-size="11" fill="#BFE3FF" text-anchor="middle"><text x="79" y="124">React PC</text><text x="230" y="118">FastAPI + RBAC</text><text x="230" y="134">46 权限码</text><text x="383" y="68">模型</text><text x="383" y="174">知识库</text></g>' +
        '<g fill="#7DD3FC"><circle cx="116" cy="120" r="3"/><circle cx="294" cy="120" r="3"/><circle cx="344" cy="68" r="3"/><circle cx="344" cy="174" r="3"/></g></svg></div></div>' +
      groups + '<p class="small muted" style="margin-top:34px;text-align:center">静态原型 · 仅用于设计评审 · CSS/JS 独立文件 · 支持视角切换演示 RBAC 可见性</p>' +
      '</div></div>' };
  };

  /* ---------------- Render ---------------- */
  function applyPermissions(root) {
    root.querySelectorAll('[data-perm]').forEach(function (el) {
      if (!hasPerm(el.getAttribute('data-perm'))) el.remove();
    });
    root.querySelectorAll('[data-user-code]').forEach(function (el) { el.textContent = role === 'admin' ? 'admin' : 'zhangsan'; });
  }

  function render() {
    var page = document.body.getAttribute('data-page') || 'dashboard';
    var fn = PAGES[page] || PAGES.dashboard;
    var rec = fn();
    var app = document.getElementById('app');
    if (rec.standalone) {
      app.innerHTML = rec.html;
    } else {
      app.innerHTML = '<div class="app-shell">' + sidebar(currentNavId(page)) + '<div class="main">' + topbar(page, rec) + '<main class="page-content">' + (rec.html.indexOf('page-head') === 0 || rec.html.indexOf('<section class="page-head"') > -1 ? '' : '') + rec.html + '</main></div></div>';
    }
    applyPermissions(app);
    bindEvents(app);
  }

  function toast(msg) {
    var old = document.querySelector('.toast');
    if (old) old.remove();
    var t = document.createElement('div');
    t.className = 'toast';
    t.innerHTML = icon('check') + '<span>' + esc(msg) + '</span>';
    document.body.appendChild(t);
    clearTimeout(t._timer);
    t._timer = setTimeout(function () { t.remove(); }, 2600);
  }

  function openModal(kind, label) {
    var old = document.querySelector('.modal-backdrop');
    if (old) old.remove();
    var body = '';
    if (kind === 'assign-roles') {
      body = ['admin|管理员|系统管理员，拥有全部权限', 'operator|运营人员|业务只读 + 系统查看', 'developer|开发者|可管理 Agent、Prompt、模型与工具', 'viewer|只读访客|仅工作台与个人设置'].map(function (x) {
        var p = x.split('|'); var checked = (label && label.indexOf('张三') > -1 && p[0] === 'operator') || (label && label.indexOf('林') > -1 && p[0] === 'admin');
        return '<label class="option-row"><input type="checkbox"' + (checked ? ' checked' : '') + '><span class="grow"><b>' + p[1] + '</b><small>' + p[2] + '</small></span></label>';
      }).join('');
      body = '<div class="small muted">为 ' + esc(label || '用户') + ' 分配角色，保存后权限即时生效。</div>' + body;
    } else {
      var mods = D.permissionCatalog.slice(0, 5);
      body = '<div class="small muted">为角色「' + esc(label || '自定义角色') + '」配置权限码（展示前 5 个模块）。</div>' +
        mods.map(function (m) { return '<div class="small" style="font-weight:600">' + m.name + ' <span class="mono muted">' + m.module + ':*</span></div><div class="tag-list">' + m.codes.map(function (c) { return '<label class="tag" style="cursor:pointer"><input type="checkbox" checked style="margin-right:5px;accent-color:var(--brand)">' + c[0] + '</label>'; }).join('') + '</div>'; }).join('');
    }
    var wrap = document.createElement('div');
    wrap.className = 'modal-backdrop';
    wrap.innerHTML = '<div class="modal"><div class="modal-head"><span class="modal-title">' + (kind === 'assign-roles' ? '分配角色' : '分配权限') + '</span><button class="icon-btn" data-close-modal>' + icon('x') + '</button></div><div class="modal-body">' + body + '</div><div class="modal-foot"><button class="btn" data-close-modal>取消</button><button class="btn btn-primary" data-save-modal>保存</button></div></div>';
    document.body.appendChild(wrap);
    wrap.addEventListener('click', function (e) {
      if (e.target === wrap || e.target.closest('[data-close-modal]')) wrap.remove();
      if (e.target.closest('[data-save-modal]')) { wrap.remove(); toast('已保存（原型演示）'); }
    });
  }

  function bindEvents(root) {
    var rs = document.getElementById('role-switch');
    if (rs) rs.addEventListener('change', function () {
      role = rs.value;
      localStorage.setItem(ROLE_KEY, role);
      render();
      toast('已切换演示视角：' + (role === 'admin' ? '管理员（全量权限）' : '运营人员（只读业务 + 系统查看）'));
    });

    root.querySelectorAll('[data-action="toast"]').forEach(function (el) {
      el.addEventListener('click', function () { toast(el.getAttribute('data-msg') || '操作完成（原型演示）'); });
    });

    root.querySelectorAll('[data-modal]').forEach(function (el) {
      el.addEventListener('click', function () { openModal(el.getAttribute('data-modal'), el.getAttribute('data-user') || el.getAttribute('data-role') || el.textContent); });
    });

    root.querySelectorAll('[data-tab]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        root.querySelectorAll('[data-tab]').forEach(function (b) { b.classList.toggle('is-active', b === btn); });
        var name = btn.getAttribute('data-tab');
        root.querySelectorAll('[data-panel]').forEach(function (p) { p.hidden = p.getAttribute('data-panel') !== name; });
      });
    });

    root.querySelectorAll('[data-filter]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        root.querySelectorAll('[data-filter]').forEach(function (b) { b.classList.toggle('is-active', b === btn); });
        toast('已按「' + btn.textContent.trim() + '」筛选（原型演示）');
      });
    });

    root.querySelectorAll('input[data-search-target]').forEach(function (input) {
      input.addEventListener('input', function () {
        var target = root.querySelector(input.getAttribute('data-search-target'));
        if (!target) return;
        var q = input.value.trim().toLowerCase();
        target.querySelectorAll('tbody tr').forEach(function (tr) {
          tr.style.display = tr.textContent.toLowerCase().indexOf(q) > -1 ? '' : 'none';
        });
      });
    });

    var permSearch = document.getElementById('perm-search');
    if (permSearch) permSearch.addEventListener('input', function () {
      var q = permSearch.value.trim().toLowerCase();
      root.querySelectorAll('.perm-module').forEach(function (m) {
        var visible = m.textContent.toLowerCase().indexOf(q) > -1;
        m.style.display = visible ? '' : 'none';
        if (q) m.querySelectorAll('.perm-code').forEach(function (c) { c.style.display = c.textContent.toLowerCase().indexOf(q) > -1 ? '' : 'none'; });
        else m.querySelectorAll('.perm-code').forEach(function (c) { c.style.display = ''; });
      });
    });

    root.querySelectorAll('.switch').forEach(function (sw) {
      sw.addEventListener('click', function () { sw.classList.toggle('on'); });
    });

    /* login */
    var loginForm = document.getElementById('login-form');
    if (loginForm) {
      var captcha = document.getElementById('captcha-refresh');
      var codes = ['A3BX', '7K2M', 'P9QD', '4X8N', 'H6TW'];
      var ci = 0;
      if (captcha) captcha.addEventListener('click', function () { ci = (ci + 1) % codes.length; captcha.textContent = codes[ci]; var inp = document.getElementById('login-captcha'); if (inp) inp.value = codes[ci]; });
      loginForm.addEventListener('submit', function (e) {
        e.preventDefault();
        var u = document.getElementById('login-username').value.trim();
        var p = document.getElementById('login-password').value;
        var c = document.getElementById('login-captcha').value.trim();
        var err = document.getElementById('login-error');
        var errText = document.getElementById('login-error-text');
        function showErr(m) { errText.textContent = m; err.classList.add('show'); }
        err.classList.remove('show');
        if (!u) return showErr('请输入用户名');
        if (!p) return showErr('请输入密码');
        if (!c) return showErr('请输入图形验证码');
        if (c.toUpperCase() !== (codes[ci] || 'A3BX')) return showErr('验证码错误，请重新输入（业务码 10002）');
        if (p !== '123456') { showErr('密码错误（HTTP 200 · 业务码 10003）'); return; }
        if (u !== 'admin') { localStorage.setItem(ROLE_KEY, 'operator'); role = 'operator'; } else { localStorage.setItem(ROLE_KEY, 'admin'); role = 'admin'; }
        var btnEl = loginForm.querySelector('button[type="submit"]');
        btnEl.textContent = '登录中…';
        btnEl.disabled = true;
        setTimeout(function () { window.location.href = 'dashboard.html'; }, 500);
      });
    }
  }

  document.addEventListener('DOMContentLoaded', render);
})();
