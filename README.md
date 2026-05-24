# My Agent

A personal AI agent with Web UI, supporting MCP tools, pluggable skills, and cron-based scheduled tasks.

## 系统架构

### 整体架构图

```mermaid
graph TB
    subgraph Frontend["前端 React + Vite"]
        CP[ChatPage]
        TP[TasksPage]
        SKP[SkillsPage]
        STP[SettingsPage]
        API[API Client]
        CP --> API
        TP --> API
        SKP --> API
        STP --> API
    end

    subgraph Backend["后端 Express + TypeScript"]
        subgraph API_Layer["API 层"]
        CR[Chat Router]
        TR[Tasks Router]
        SR[Skills Router]
        STRR[Settings Router]
        end

        subgraph Core["Agent 核心"]
            AC[AgentCore]
            NLU[NLU 意图解析]
            CM[ContextManager<br/>对话上下文]
            AR[ActionRouter<br/>动作路由]
        end

        subgraph Execution["执行层"]
            SE[SkillEngine<br/>技能引擎]
            MCP[MCP Manager<br/>MCP 管理器]
            CRON[CronScheduler<br/>定时调度器]
        end

        subgraph Storage["数据层"]
            DB[(SQLite)]
        end

        API_Layer --> Core
        AC --> NLU
        AC --> CM
        AC --> AR
        AR --> SE
        AR --> MCP
        AR --> CRON
        CRON --> SE
        DB --> API_Layer
    end

    subgraph External["外部"]
        LLM[LLM<br/>OpenAI/DeepSeek]
        MCP_SRV[MCP 服务器<br/>stdio/SSE]
    end

    subgraph Skills["技能目录"]
        CT[current-time]
        E[echo]
        FA[file-append]
        H[hello]
    end

    NLU --> LLM
    MCP --> MCP_SRV
    SE --> Skills

    Frontend --> Backend
```

### 消息处理流程

```mermaid
sequenceDiagram
    participant U as 用户
    participant F as 前端
    participant AC as AgentCore
    participant N as NLU
    participant C as ContextManager
    participant R as ActionRouter
    participant LLM as LLM
    participant SK as SkillEngine
    participant M as MCP

    U->>F: 输入自然语言消息
    F->>AC: POST /api/chat
    AC->>C: 保存用户消息到历史
    AC->>AC: 获取可用技能/工具列表
    AC->>N: parseIntent(消息, 历史, 工具列表)
    N->>LLM: 请求意图解析
    LLM-->>N: 返回意图类型+参数
    N-->>AC: ParsedIntent

    alt intent = chat
        AC->>C: 获取完整对话历史
        AC->>LLM: 流式聊天请求
        LLM-->>F: SSE 流式返回
        AC->>C: 保存助手回复
    else intent = call_skill
        AC->>R: route(skill)
        R->>SK: execute(技能名, 参数)
        SK-->>R: 执行结果
        R-->>AC: 输出文本
        AC->>C: 保存回复
        AC-->>F: 返回结果
    else intent = call_tool
        AC->>R: route(tool)
        R->>M: callTool(服务名, 工具名, 参数)
        M-->>R: 工具结果
        R-->>AC: 输出文本
        AC->>C: 保存回复
        AC-->>F: 返回结果
    else intent = schedule_task
        AC->>R: route(schedule)
        R->>CRON: createTask(cron表达式, 动作, 参数)
        CRON-->>R: 任务已创建
        R-->>AC: 确认消息
        AC->>C: 保存回复
        AC-->>F: 返回结果
    end
```

### 定时任务执行流程

```mermaid
sequenceDiagram
    participant C as CronScheduler
    participant DB as SQLite
    participant SE as SkillEngine
    participant SK as 目标技能
    participant REF as 引用的技能(current-time)

    Note over C: 服务器启动
    C->>DB: 查询所有已启用任务
    DB-->>C: 任务列表
    C->>C: scheduleFromRow() 注册每个任务

    Note over C: cron 触发
    C->>C: cron.schedule 回调执行
    C->>DB: 读取 action_params JSON
    C->>C: resolveSkillRefs() 解析 $skill 引用

    alt param 包含 $skill
        C->>REF: execute(参数)
        REF-->>C: 返回动态值
        C->>C: 替换占位符为实际值
    end

    C->>SE: execute(action_name, 解析后的参数)
    SE->>SK: 调用 handler.execute(params, context)
    SK-->>SE: { success, output, data }
    SE-->>C: 执行结果

    C->>DB: 更新 last_run_at, last_result
```

### 技能组合原理

```mermaid
graph LR
    subgraph NLUP["NLU 解析"]
        INPUT["用户: 每隔3s写入当前时间到data.log"]
        JSON["{actionParams: {<br/>  filePath: 'data.log',<br/>  content: {$skill: 'current-time', params: {}}<br/>}}"]
        INPUT --> JSON
    end

    subgraph CRONP["Cron 触发"]
        RESOLVE["resolveSkillRefs()<br/>检测到 $skill 引用"]
        EXEC_REF["执行 current-time 技能"]
        TIME["返回 '2026-05-24 19:32:42'"]
        SUB["替换 content = '2026-05-24 19:32:42'"]
        RESOLVE --> EXEC_REF --> TIME --> SUB
    end

    subgraph FINAL["执行主技能"]
        MAIN["执行 file-append"]
        FILE["data.log<br/>追加写入真实时间"]
        MAIN --> FILE
    end

    JSON --> RESOLVE
    SUB --> MAIN

    style INPUT fill:#e1f5fe
    style TIME fill:#e8f5e9
    style FILE fill:#fce4ec
```

## 快速开始

```bash
# Install dependencies
npm install
cd backend && npm install && cd ../frontend && npm install && cd ..

# Configure LLM (required for chat)
# Open http://localhost:5173/settings after starting, or insert into DB directly

# Start dev servers (backend :3001 + frontend :5173)
npm run dev
```

## 配置说明

在 Settings 页面 (`/settings`) 配置 LLM：

- **API Key** — OpenAI 兼容的 API 密钥
- **Base URL** — 自定义接口地址（默认 `https://api.openai.com/v1`）
- **Model** — 模型名称（默认 `gpt-4o-mini`）

支持 OpenAI、DeepSeek、以及任何 OpenAI 兼容接口的 LLM 提供商。

## 功能特性

### 智能聊天

自然语言交互，自动解析意图并路由到对应的处理器：

- 普通对话（调用 LLM）
- 执行技能和 MCP 工具
- 创建定时任务
- 管理技能开关

### 技能系统

`skills/` 目录下的可插拔模块，每个技能包含：

- `skill.json` — 名称、描述、触发词、处理器路径
- `handler.js` — ESM 模块，导出 `async function execute(params, context)`

技能放在 `skills/` 目录后重启服务端即可自动加载。

### 技能组合

定时任务参数中支持 `$skill` 引用，实现技能链式调用。例如写入当前时间到文件：

```
每隔3s调用file-append向data.log写入当前日期和时间
```

调度器在运行时解析 `{"$skill": "current-time", "params": {}}`，将 current-time 的输出作为 file-append 的入参。

### 定时任务

基于 cron 表达式（node-cron v3 支持秒级精度），SQLite 持久化存储，重启后自动恢复。

### MCP 工具

支持通过 stdio 和 SSE 传输协议连接 MCP 兼容服务器。

## API 接口

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/chat` | POST | Chat with streaming SSE response |
| `/api/chat/sync` | POST | Chat with synchronous response |
| `/api/tasks` | GET | List scheduled tasks |
| `/api/tasks` | POST | Create a task |
| `/api/tasks/:id` | DELETE | Delete a task |
| `/api/tasks/:id/toggle` | POST | Enable/disable a task |
| `/api/skills` | GET | List available skills |
| `/api/skills` | POST | Register an external skill |
| `/api/settings` | GET | List settings |
| `/api/settings` | PUT | Update settings (hot-reloads LLM config) |

## Creating a Skill

```bash
mkdir skills/my-skill
```

**skills/my-skill/skill.json:**
```json
{
  "name": "my-skill",
  "description": "What my skill does",
  "triggers": ["trigger word", "command"],
  "handler": "handler.js"
}
```

**skills/my-skill/handler.js:**
```js
export async function execute(params, context) {
  // params: user-provided parameters
  // context: { mcpManager, llm, logger }
  return {
    success: true,
    output: 'Result text',
    data: { ... },
  };
}
```

The skill is auto-detected on server restart.
