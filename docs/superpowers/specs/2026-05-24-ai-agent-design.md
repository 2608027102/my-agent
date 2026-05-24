# AI Agent — 个人助手设计文档

## 概述

一个自然语言驱动的个人 AI Agent，支持 MCP 工具集成和可插拔 Skill 能力模块，具备定时任务调度能力和 Web 管理界面。单人本地运行。

## 技术栈

| 层 | 选型 |
|---|------|
| 后端 | Node.js + TypeScript + Express/Fastify |
| 前端 | React + Vite + React Router |
| 存储 | SQLite (better-sqlite3) |
| LLM | Claude API / OpenAI API (可切换) |
| 定时调度 | node-cron |
| 实时通信 | SSE (Server-Sent Events) |

## 整体架构

```
┌─────────────────────┐      HTTP/SSE      ┌──────────────────────────────┐
│   React SPA (前端)    │ ◄────────────────► │   Node.js Backend            │
│                      │                    │                              │
│  - 聊天界面            │                    │  - REST API                 │
│  - 任务管理            │                    │  - SSE 流式响应              │
│  - Skill 管理         │                    │  - Agent Core               │
│  - 设置               │                    │    ├─ NLU (LLM 意图解析)      │
└──────────────────────┘                    │    ├─ Action Router          │
                                             │    ├─ Context Manager       │
                                             │    ├─ MCP Client            │
                                             │    ├─ Skill Engine          │
                                             │    └─ Cron Scheduler        │
                                             │                              │
                                             │  - SQLite 存储              │
                                             └──────────────────────────────┘
                                                        │
                                              ┌─────────┴──────────┐
                                              │  MCP Server(s)      │
                                              │  (文件/网络/系统等)    │
                                              └────────────────────┘
```

## 核心模块

### 1. Agent Core

Agent Core 是后端中枢，协调所有子模块。用户输入的完整处理链路：

1. 用户通过 Web 前端发送消息
2. 后端通过 SSE 建立双向流式连接
3. Agent Core 的 NLU 模块调用 LLM 解析意图
4. Action Router 根据解析结果路由到对应处理器
5. 处理器执行并流式返回结果
6. Context Manager 维护对话上下文

#### NLU 模块

调用 LLM API (Claude / OpenAI) 将自然语言解析为结构化指令：

```typescript
interface ParsedIntent {
  type: 'chat' | 'call_tool' | 'call_skill' | 'schedule_task' | 'manage_skill';
  action: string;          // 具体的 skill/tool 名称
  params: Record<string, any>;
  raw: string;             // 原始用户输入
}
```

#### Context Manager

- 维护最近 N 轮对话历史
- 每个对话 session 有独立上下文
- 支持多轮追问和澄清

### 2. MCP Client

基于 [MCP (Model Context Protocol)](https://modelcontextprotocol.io) 标准实现客户端：

- 启动时连接配置的 MCP Server(s)
- 获取 server 暴露的工具列表 (tools/list)
- 调用工具 (tools/call)，传递参数并获取结果
- 支持本地 stdio 和远程 SSE 两种传输方式
- 支持多个 MCP Server 同时连接

MCP Server 示例（由用户按需配置）：
- 文件操作 MCP Server
- 网络请求 MCP Server
- 系统命令 MCP Server

### 3. Skill Engine

Skill = 可复用的能力模块，分为内置和外部两种。

#### Skill 接口

```typescript
interface Skill {
  name: string;
  description: string;
  triggers: string[];          // 触发关键词/正则
  execute(params: SkillParams, context: AgentContext): Promise<SkillResult>;
}
```

#### 内置 Skills（预装示例）

- 定时任务管理 skill（创建/查看/删除定时任务）
- Skill 管理 skill（查看/启用/禁用外部 skill）

#### 外部 Skills

- 目录结构：每个 skill 一个目录，包含 `skill.json` 和 `handler.ts`
- 用户通过 Web 前端或配置文件注册外部 skill 路径
- 支持热加载（文件变化时自动刷新）

#### Skill 与 MCP 的关系

```
Skill (能力层) ── 可调用 ──► MCP Tool (资源层)
                     
  比如 "写周报" skill:
    1. 调用文件 MCP 读取本周日志
    2. 调用 LLM 总结
    3. 调用文件 MCP 写入周报文档
```

### 4. Cron Scheduler

基于 node-cron 的定时任务调度系统。

#### 流程

1. 用户自然语言描述定时任务 → NLU 解析为 cron 表达式 + action
2. 注册到 SQLite 持久化
3. node-cron 在进程中按表达式调度执行
4. 执行结果写入运行日志
5. 进程重启后从 SQLite 重新注册所有活跃任务

#### 存储模型

```typescript
interface CronTask {
  id: string;
  name: string;
  cronExpression: string;
  actionType: 'skill' | 'tool';
  actionName: string;
  actionParams: Record<string, any>;
  enabled: boolean;
  lastRunAt?: string;
  lastResult?: string;
  createdAt: string;
}
```

### 5. SQLite 存储

| 表 | 用途 |
|---|------|
| cron_tasks | 定时任务注册表 |
| execution_logs | 任务/对话执行日志 |
| skills | 已注册的 external skill 记录 |
| settings | 应用配置 (LLM key, MCP 地址等) |
| conversations | 对话历史摘要 |

### 6. Web 前端

#### 页面

| 页面 | 功能 |
|------|------|
| 聊天 (/chat) | 对话界面，流式 SSE 回复 |
| 任务管理 (/tasks) | 查看/管理定时任务 |
| Skill 管理 (/skills) | 查看/开关 skills，添加外部 skill |
| 设置 (/settings) | LLM API Key、MCP Server 连接配置 |

#### 技术

- React + Vite
- React Router v6
- SSE (EventSource) 接收流式回复
- 浅色/深色主题切换

## 目录结构

```
my-agent/
├── backend/
│   ├── src/
│   │   ├── index.ts              # 入口
│   │   ├── server.ts             # HTTP/SSE 服务器
│   │   ├── agent/
│   │   │   ├── core.ts           # Agent Core 中枢
│   │   │   ├── nlu.ts            # LLM 意图解析
│   │   │   ├── router.ts         # Action Router
│   │   │   └── context.ts        # 上下文管理
│   │   ├── mcp/
│   │   │   └── client.ts         # MCP Client
│   │   ├── skill/
│   │   │   ├── engine.ts         # Skill 引擎
│   │   │   ├── loader.ts         # Skill 加载器 (热加载)
│   │   │   └── types.ts          # Skill 类型定义
│   │   ├── cron/
│   │   │   └── scheduler.ts      # Cron 调度器
│   │   ├── db/
│   │   │   ├── schema.ts         # 数据库 schema
│   │   │   └── migrations.ts     # 迁移
│   │   └── api/
│   │       ├── chat.ts           # 聊天 API + SSE
│   │       ├── tasks.ts          # 定时任务 CRUD
│   │       ├── skills.ts         # Skill 管理 API
│   │       └── settings.ts       # 设置 API
│   ├── package.json
│   └── tsconfig.json
├── frontend/
│   ├── src/
│   │   ├── App.tsx
│   │   ├── pages/
│   │   │   ├── ChatPage.tsx
│   │   │   ├── TasksPage.tsx
│   │   │   ├── SkillsPage.tsx
│   │   │   └── SettingsPage.tsx
│   │   ├── components/
│   │   │   ├── MessageList.tsx
│   │   │   ├── MessageInput.tsx
│   │   │   ├── TaskCard.tsx
│   │   │   └── SkillCard.tsx
│   │   ├── hooks/
│   │   │   └── useSSE.ts
│   │   └── lib/
│   │       └── api.ts
│   ├── package.json
│   └── vite.config.ts
├── skills/                       # 内置/外部 skills 目录
│   └── example-skill/
│       ├── skill.json
│       └── handler.ts
├── package.json                  # 根 monorepo script
└── docs/
    └── superpowers/specs/
        └── 2026-05-24-ai-agent-design.md
```

## 非功能性设计

- **安全：** API Key 存储在本地 SQLite，不暴露给前端
- **错误处理：** MCP 调用超时、LLM 调用失败、skill 执行异常均有 fallback 回复
- **日志：** 执行日志记录到 SQLite，支持按时间/类型检索
- **配置：** 所有可配项在 Settings 页面管理，持久化到 SQLite
