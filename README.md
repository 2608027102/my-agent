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

技能组合是 `my-agent` 的核心能力之一。它允许一个技能的输出作为另一个技能的输入，在定时任务场景下实现动态参数传递。组合发生在 **任务执行时**（而非创建时），确保每次 cron 触发都能获取最新值。

#### 为什么需要技能组合？

定时任务的参数在创建时就确定了，是静态 JSON。对于固定值（如文件名 "data.log"），静态参数足够。但对于动态值（如"当前时间"），如果直接存储为字符串文本，每次写入的都是同样的固定文本——这显然不是用户想要的。

```json
// 没有组合：content 是静态文本
{"filePath": "data.log", "content": "当前日期和时间"}  // ❌ 总是写入固定文本
```

技能组合通过在参数中嵌入 `$skill` 引用，让系统在执行时先调用另一个技能获取动态值，再替换到参数中：

```json
// 有组合：content 来自 current-time 技能
{"filePath": "data.log", "content": {"$skill": "current-time", "params": {}}}  // ✅ 每次写入真实时间
```

#### $skill 引用语法

`$skill` 引用可以出现在 `actionParams` 的任意字段值中，格式为：

```json
{"$skill": "<技能名称>", "params": {<传给该技能的参数>}}
```

| 字段 | 类型 | 说明 |
|------|------|------|
| `$skill` | string | 要调用的技能名称，必须是已加载的技能 |
| `params` | object | 传递给该技能的参数（可选，默认 `{}`） |

系统执行主技能前会递归扫描整个 `actionParams`，找到所有这样的引用并逐一执行替换。

#### 执行流程详解

```mermaid
graph TD
    START["cron 触发定时任务"] --> READ["读取 action_params JSON"]
    READ --> SCAN["递归扫描所有参数值"]

    SCAN --> CHECK{"值是对象且<br/>包含 $skill 字段?"}
    CHECK -->|"是"| EXEC["调用 skillEngine.execute()<br/>执行引用的技能"]
    EXEC --> OUTPUT["获取技能输出 result.output"]
    OUTPUT --> REPLACE["用输出值替换原 $skill 对象"]
    REPLACE --> SCAN

    CHECK -->|"否"| KEEP["保持原值不变"]
    KEEP --> SCAN

    SCAN --> DONE["所有引用已解析完毕"]
    DONE --> MAIN["执行主技能（file-append）"]
    MAIN --> RESULT["写入完成"]

    style START fill:#e3f2fd
    style DONE fill:#e8f5e9
    style RESULT fill:#fce4ec
```

#### 数据流示例

以下是从 NLU 解析到最终文件写入的完整数据流：

**第 1 步：NLU 解析**
```
用户输入: "每隔3s调用file-append向data.log写入当前日期和时间"
                    ↓
NLU 生成 actionParams: {
  "filePath": "data.log",
  "content": {"$skill": "current-time", "params": {"format": "YYYY-MM-DD HH:mm:ss"}}
}
```

**第 2 步：SQLite 存储**
```
cron_tasks 表 action_params 字段:
{"filePath":"data.log","content":{"$skill":"current-time","params":{"format":"YYYY-MM-DD HH:mm:ss"}}}
```

**第 3 步：cron 触发 → 解析引用**
```
resolveSkillRefs() 扫描到 content 字段包含 $skill 引用
  → 调用 current-time.execute({format: "YYYY-MM-DD HH:mm:ss"}, context)
  → 返回 {success: true, output: "2026-05-24 19:32:42"}
  → 替换 content = "2026-05-24 19:32:42"
```

**第 4 步：执行主技能**
```
解析后的 params: {"filePath": "data.log", "content": "2026-05-24 19:32:42"}
  → 调用 file-append.execute(解析后的 params, context)
  → data.log 追加写入 "2026-05-24 19:32:42"
```

#### 多个组合示例

| 用户意图 | NLU 生成的 actionParams | 效果 |
|---------|------------------------|------|
| 每隔3s写入当前时间到文件 | `{"content": {"$skill":"current-time","params":{}}}` | 每次写入实时时间 |
| 每天9点把日期追加到日志 | `{"content": {"$skill":"current-time","params":{"format":"YYYY-MM-DD"}}}` | 只写入日期部分 |
| 每分钟收集系统信息并保存 | `{"content": {"$skill":"sys-info","params":{}}}` | 动态获取系统状态 |

#### 嵌套引用

`$skill` 引用支持嵌套。如果一个技能的输出需要作为另一个技能参数的组成部分，可以多层嵌套：

```json
{
  "filePath": "logs/{{date}}.log",
  "content": {"$skill": "current-time", "params": {"format": "YYYY-MM-DD HH:mm:ss"}}
}
```

`resolveSkillRefs()` 会递归遍历整个参数树，处理所有层级上的 `$skill` 引用。

#### 注意事项

- **仅限定时任务**：技能组合目前只在 cron 调度器的 `resolveSkillRefs()` 中生效，不支持实时聊天场景下的链式调用
- **参数传递**：引用的技能接收 `params` 中定义的参数，`context` 中的 `mcpManager`、`llm` 设为 null
- **循环引用**：不允许 `$skill` 引用自身（如 current-time 引用 current-time），会导致调用栈溢出
- **性能**：每个 `$skill` 引用都会产生一次技能执行调用，复杂的参数树可能有轻微延迟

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
