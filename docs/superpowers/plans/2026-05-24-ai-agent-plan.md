# AI Agent Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a personal AI assistant with Web UI that supports natural language task execution, MCP tool integration, pluggable skills, and cron-based scheduled tasks.

**Architecture:** Monorepo with Node.js/TypeScript Express backend and React/Vite frontend. Backend contains AgentCore orchestrator that routes user intent through NLU (LLM) → Action Router → MCP Client / Skill Engine / Cron Scheduler. SQLite for persistence. SSE for streaming responses.

**Tech Stack:** Node.js 20+, TypeScript 5, Express, better-sqlite3, @modelcontextprotocol/sdk, node-cron, React 18, Vite, React Router 6

---

### Task 1: Project scaffold & dev tooling

**Files:**
- Create: `package.json` (root)
- Create: `backend/package.json`
- Create: `backend/tsconfig.json`
- Create: `backend/src/index.ts`
- Create: `backend/src/server.ts`
- Create: `frontend/package.json`
- Create: `frontend/tsconfig.json`
- Create: `frontend/vite.config.ts`
- Create: `frontend/index.html`
- Create: `frontend/src/main.tsx`
- Create: `frontend/src/App.tsx`
- Create: `frontend/src/index.css`

- [ ] **Step 1: Create root package.json**

```json
{
  "name": "my-agent",
  "version": "0.1.0",
  "private": true,
  "scripts": {
    "dev": "concurrently \"npm run dev:backend\" \"npm run dev:frontend\"",
    "dev:backend": "cd backend && npm run dev",
    "dev:frontend": "cd frontend && npm run dev",
    "build": "cd backend && npm run build && cd ../frontend && npm run build"
  },
  "devDependencies": {
    "concurrently": "^8.2.2"
  }
}
```

- [ ] **Step 2: Create backend package.json**

```json
{
  "name": "my-agent-backend",
  "version": "0.1.0",
  "private": true,
  "scripts": {
    "dev": "tsx watch src/index.ts",
    "build": "tsc",
    "start": "node dist/index.js"
  },
  "dependencies": {
    "express": "^4.18.2",
    "cors": "^2.8.5",
    "better-sqlite3": "^11.0.0",
    "better-sqlite3-session": "^1.0.0",
    "@modelcontextprotocol/sdk": "^1.0.0",
    "node-cron": "^3.0.3",
    "uuid": "^9.0.0",
    "openai": "^4.60.0"
  },
  "devDependencies": {
    "@types/express": "^4.17.21",
    "@types/better-sqlite3": "^7.6.8",
    "@types/node-cron": "^3.0.11",
    "@types/uuid": "^9.0.7",
    "@types/cors": "^2.8.17",
    "tsx": "^4.7.0",
    "typescript": "^5.4.0"
  }
}
```

- [ ] **Step 3: Create backend tsconfig.json**

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "commonjs",
    "lib": ["ES2022"],
    "outDir": "./dist",
    "rootDir": "./src",
    "strict": true,
    "esModuleInterop": true,
    "skipLibCheck": true,
    "forceConsistentCasingInFileNames": true,
    "resolveJsonModule": true,
    "declaration": true,
    "declarationMap": true,
    "sourceMap": true
  },
  "include": ["src/**/*"],
  "exclude": ["node_modules", "dist"]
}
```

- [ ] **Step 4: Create backend Express server skeleton**

`backend/src/server.ts`:
```typescript
import express from 'express';
import cors from 'cors';

export function createApp() {
  const app = express();

  app.use(cors({ origin: 'http://localhost:5173' }));
  app.use(express.json());

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', timestamp: new Date().toISOString() });
  });

  return app;
}
```

`backend/src/index.ts`:
```typescript
import { createApp } from './server';

const PORT = process.env.PORT || 3001;
const app = createApp();

app.listen(PORT, () => {
  console.log(`[agent] Server running at http://localhost:${PORT}`);
});
```

- [ ] **Step 5: Create frontend scaffold**

`frontend/package.json`:
```json
{
  "name": "my-agent-frontend",
  "version": "0.1.0",
  "private": true,
  "scripts": {
    "dev": "vite",
    "build": "tsc && vite build",
    "preview": "vite preview"
  },
  "dependencies": {
    "react": "^18.3.1",
    "react-dom": "^18.3.1",
    "react-router-dom": "^6.23.0"
  },
  "devDependencies": {
    "@types/react": "^18.3.1",
    "@types/react-dom": "^18.3.0",
    "@vitejs/plugin-react": "^4.2.1",
    "typescript": "^5.4.0",
    "vite": "^5.2.0"
  }
}
```

`frontend/vite.config.ts`:
```typescript
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/api': 'http://localhost:3001',
    },
  },
});
```

`frontend/index.html`:
```html
<!DOCTYPE html>
<html lang="zh-CN">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>AI Agent</title>
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/main.tsx"></script>
  </body>
</html>
```

`frontend/src/main.tsx`:
```tsx
import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import './index.css';

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
```

`frontend/src/App.tsx`:
```tsx
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Navigate to="/chat" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
```

`frontend/src/index.css`:
```css
* { margin: 0; padding: 0; box-sizing: border-box; }
:root {
  --bg: #f5f5f5;
  --surface: #ffffff;
  --text: #1a1a1a;
  --text-secondary: #666;
  --primary: #4f46e5;
  --border: #e0e0e0;
  --success: #22c55e;
  --danger: #ef4444;
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
}
body { background: var(--bg); color: var(--text); }
```

- [ ] **Step 6: Initialize npm and verify scaffold works**

Run:
```bash
cd /d/IdeaProject/2026/my-agent
npm install
cd backend && npm install && cd ..
cd frontend && npm install && cd ..
```
Expected: All dependencies install without errors.

Check backend starts:
```bash
cd backend && npx tsx src/index.ts &
curl http://localhost:3001/api/health
kill %1
```
Expected: `{"status":"ok","timestamp":"..."}`

- [ ] **Step 7: Commit**

```bash
git init
git add .
git commit -m "chore: initial project scaffold"
```

---

### Task 2: Database layer

**Files:**
- Create: `backend/src/db/schema.ts`
- Create: `backend/src/db/index.ts`
- Create: `backend/src/db/migrations.ts`

- [ ] **Step 1: Define database schema types**

`backend/src/db/schema.ts`:
```typescript
export interface CronTaskRow {
  id: string;
  name: string;
  cron_expression: string;
  action_type: 'skill' | 'tool';
  action_name: string;
  action_params: string; // JSON string
  enabled: number; // 0 | 1
  last_run_at: string | null;
  last_result: string | null;
  created_at: string;
}

export interface ExecutionLogRow {
  id: string;
  type: 'chat' | 'cron' | 'skill' | 'tool';
  input: string;
  output: string;
  status: 'success' | 'error';
  created_at: string;
}

export interface SettingRow {
  key: string;
  value: string;
}

export interface SkillRow {
  id: string;
  name: string;
  path: string;
  enabled: number;
  created_at: string;
}
```

- [ ] **Step 2: Create database class**

`backend/src/db/index.ts`:
```typescript
import Database from 'better-sqlite3';
import path from 'path';
import { runMigrations } from './migrations';

const DB_PATH = path.resolve(__dirname, '../../data/agent.db');

let db: Database.Database;

export function getDb(): Database.Database {
  if (!db) {
    const fs = require('fs');
    const dir = path.dirname(DB_PATH);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });

    db = new Database(DB_PATH);
    db.pragma('journal_mode = WAL');
    db.pragma('foreign_keys = ON');
    runMigrations(db);
  }
  return db;
}
```

- [ ] **Step 3: Create migrations**

`backend/src/db/migrations.ts`:
```typescript
import Database from 'better-sqlite3';

export function runMigrations(db: Database.Database): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS settings (
      key   TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS cron_tasks (
      id             TEXT PRIMARY KEY,
      name           TEXT NOT NULL,
      cron_expression TEXT NOT NULL,
      action_type    TEXT NOT NULL CHECK(action_type IN ('skill','tool')),
      action_name    TEXT NOT NULL,
      action_params  TEXT NOT NULL DEFAULT '{}',
      enabled        INTEGER NOT NULL DEFAULT 1,
      last_run_at    TEXT,
      last_result    TEXT,
      created_at     TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS execution_logs (
      id         TEXT PRIMARY KEY,
      type       TEXT NOT NULL CHECK(type IN ('chat','cron','skill','tool')),
      input      TEXT NOT NULL,
      output     TEXT NOT NULL DEFAULT '',
      status     TEXT NOT NULL CHECK(status IN ('success','error')),
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS skills (
      id         TEXT PRIMARY KEY,
      name       TEXT NOT NULL UNIQUE,
      path       TEXT NOT NULL,
      enabled    INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
  `);
}
```

- [ ] **Step 4: Test database initialization**

Create temp test or verify by running the backend:
```bash
cd backend && rm -rf data && npx tsx -e "
const { getDb } = require('./src/db');
const db = getDb();
const tables = db.prepare(\"SELECT name FROM sqlite_master WHERE type='table' ORDER BY name\").all();
console.log('Tables:', tables.map((t: any) => t.name));
db.close();
"
```
Expected: Tables: settings, cron_tasks, execution_logs, skills

- [ ] **Step 5: Commit**

```bash
git add backend/src/db/
git commit -m "feat: add SQLite database layer with schema and migrations"
```

---

### Task 3: MCP Client

**Files:**
- Create: `backend/src/mcp/client.ts`
- Create: `backend/src/mcp/types.ts`

- [ ] **Step 1: Define MCP types**

`backend/src/mcp/types.ts`:
```typescript
export interface McpServerConfig {
  name: string;
  transport: 'stdio' | 'sse';
  command?: string;       // for stdio
  args?: string[];        // for stdio
  url?: string;           // for sse
}

export interface McpToolDefinition {
  name: string;
  description?: string;
  inputSchema?: any;
}

export interface McpToolCallResult {
  content: Array<{
    type: 'text' | 'resource';
    text?: string;
    resource?: any;
  }>;
  isError?: boolean;
}
```

- [ ] **Step 2: Implement MCP Client**

`backend/src/mcp/client.ts`:
```typescript
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';
import { SSEClientTransport } from '@modelcontextprotocol/sdk/client/sse.js';
import { McpServerConfig, McpToolDefinition, McpToolCallResult } from './types';

export class McpClient {
  private client: Client;
  private transport?: StdioClientTransport | SSEClientTransport;
  private toolsCache: McpToolDefinition[] = [];
  public connected = false;

  constructor(public config: McpServerConfig) {
    this.client = new Client(
      { name: 'my-agent', version: '0.1.0' },
      { capabilities: {} }
    );
  }

  async connect(): Promise<void> {
    if (this.transport) {
      this.transport = undefined;
      this.client = new Client(
        { name: 'my-agent', version: '0.1.0' },
        { capabilities: {} }
      );
    }

    if (this.config.transport === 'stdio' && this.config.command) {
      this.transport = new StdioClientTransport({
        command: this.config.command,
        args: this.config.args,
      });
    } else if (this.config.transport === 'sse' && this.config.url) {
      this.transport = new SSEClientTransport(new URL(this.config.url));
    } else {
      throw new Error(`Invalid MCP transport config for ${this.config.name}`);
    }

    await this.client.connect(this.transport);
    this.connected = true;
    await this.refreshTools();
  }

  async refreshTools(): Promise<McpToolDefinition[]> {
    const result = await this.client.listTools();
    this.toolsCache = result.tools.map(t => ({
      name: t.name,
      description: t.description,
      inputSchema: t.inputSchema,
    }));
    return this.toolsCache;
  }

  async callTool(name: string, args: Record<string, any>): Promise<McpToolCallResult> {
    const result = await this.client.callTool({ name, arguments: args });
    return result as unknown as McpToolCallResult;
  }

  getTools(): McpToolDefinition[] {
    return this.toolsCache;
  }

  async disconnect(): Promise<void> {
    if (this.connected) {
      await this.client.close();
      this.connected = false;
      this.toolsCache = [];
    }
  }
}
```

- [ ] **Step 3: Create MCP Manager (manages multiple servers)**

`backend/src/mcp/manager.ts`:
```typescript
import { McpClient } from './client';
import { McpServerConfig, McpToolDefinition, McpToolCallResult } from './types';

export class McpManager {
  private clients: Map<string, McpClient> = new Map();

  async addServer(config: McpServerConfig): Promise<void> {
    if (this.clients.has(config.name)) {
      await this.removeServer(config.name);
    }
    const client = new McpClient(config);
    await client.connect();
    this.clients.set(config.name, client);
  }

  async removeServer(name: string): Promise<void> {
    const client = this.clients.get(name);
    if (client) {
      await client.disconnect();
      this.clients.delete(name);
    }
  }

  getAllTools(): McpToolDefinition[] {
    const tools: McpToolDefinition[] = [];
    for (const [, client] of this.clients) {
      tools.push(
        ...client.getTools().map(t => ({
          ...t,
          serverName: client.config.name,
        } as McpToolDefinition & { serverName: string }))
      );
    }
    return tools;
  }

  async callTool(serverName: string, toolName: string, args: Record<string, any>): Promise<McpToolCallResult> {
    const client = this.clients.get(serverName);
    if (!client) throw new Error(`MCP server "${serverName}" not connected`);
    return client.callTool(toolName, args);
  }

  async disconnectAll(): Promise<void> {
    for (const [, client] of this.clients) {
      await client.disconnect();
    }
    this.clients.clear();
  }
}
```

- [ ] **Step 4: Commit**

```bash
git add backend/src/mcp/
git commit -m "feat: add MCP client with support for stdio and SSE transport"
```

---

### Task 4: Skill Engine

**Files:**
- Create: `backend/src/skill/types.ts`
- Create: `backend/src/skill/loader.ts`
- Create: `backend/src/skill/engine.ts`
- Create: `skills/hello/skill.json`
- Create: `skills/hello/handler.ts`
- Create: `skills/echo/skill.json`
- Create: `skills/echo/handler.ts`

- [ ] **Step 1: Define Skill types**

`backend/src/skill/types.ts`:
```typescript
export interface SkillManifest {
  name: string;
  description: string;
  triggers: string[];
  handler: string; // relative path to handler module
}

export interface SkillContext {
  mcpManager: any;
  llm: any;
  logger: any;
}

export interface SkillResult {
  success: boolean;
  output: string;
  data?: any;
}

export interface Skill {
  name: string;
  description: string;
  triggers: string[];
  execute(params: Record<string, any>, context: SkillContext): Promise<SkillResult>;
}
```

- [ ] **Step 2: Implement Skill Loader**

`backend/src/skill/loader.ts`:
```typescript
import fs from 'fs';
import path from 'path';
import { SkillManifest, Skill } from './types';

export class SkillLoader {
  private cache: Map<string, Skill> = new Map();

  async loadFromDir(dirPath: string): Promise<Skill[]> {
    const skills: Skill[] = [];
    const absPath = path.resolve(dirPath);

    if (!fs.existsSync(absPath)) return skills;

    const entries = fs.readdirSync(absPath, { withFileTypes: true });
    for (const entry of entries) {
      if (entry.isDirectory()) {
        const skillDir = path.join(absPath, entry.name);
        const skill = await this.loadSingle(skillDir);
        if (skill) skills.push(skill);
      }
    }
    return skills;
  }

  async loadSingle(skillDir: string): Promise<Skill | null> {
    const manifestPath = path.join(skillDir, 'skill.json');
    if (!fs.existsSync(manifestPath)) return null;

    const manifest: SkillManifest = JSON.parse(fs.readFileSync(manifestPath, 'utf-8'));
    const handlerPath = path.resolve(skillDir, manifest.handler);
    const handlerModule = await import(handlerPath);

    const skill: Skill = {
      name: manifest.name,
      description: manifest.description,
      triggers: manifest.triggers,
      execute: handlerModule.execute,
    };

    this.cache.set(skill.name, skill);
    return skill;
  }

  get(name: string): Skill | undefined {
    return this.cache.get(name);
  }

  getAll(): Skill[] {
    return Array.from(this.cache.values());
  }

  clear(): void {
    this.cache.clear();
  }
}
```

- [ ] **Step 3: Implement Skill Engine**

`backend/src/skill/engine.ts`:
```typescript
import { SkillLoader } from './loader';
import { Skill, SkillContext, SkillResult } from './types';
import path from 'path';

export class SkillEngine {
  private loader: SkillLoader;
  private builtInSkillsDir: string;
  private externalDirs: string[] = [];

  constructor(builtInSkillsDir: string) {
    this.loader = new SkillLoader();
    this.builtInSkillsDir = builtInSkillsDir;
  }

  async initialize(): Promise<void> {
    this.loader.clear();
    const builtIn = await this.loader.loadFromDir(this.builtInSkillsDir);
    for (const dir of this.externalDirs) {
      await this.loader.loadFromDir(dir);
    }
  }

  async addExternalDir(dirPath: string): Promise<void> {
    this.externalDirs.push(dirPath);
    await this.loader.loadFromDir(dirPath);
  }

  getSkill(name: string): Skill | undefined {
    return this.loader.get(name);
  }

  getAllSkills(): Skill[] {
    return this.loader.getAll();
  }

  async execute(name: string, params: Record<string, any>, context: SkillContext): Promise<SkillResult> {
    const skill = this.loader.get(name);
    if (!skill) {
      return { success: false, output: `Skill "${name}" not found` };
    }
    try {
      return await skill.execute(params, context);
    } catch (err: any) {
      return { success: false, output: `Skill "${name}" error: ${err.message}` };
    }
  }

  findSkillByTrigger(text: string): { skill: Skill; confidence: number } | null {
    const lower = text.toLowerCase();
    let best: { skill: Skill; confidence: number } | null = null;

    for (const skill of this.loader.getAll()) {
      for (const trigger of skill.triggers) {
        if (lower.includes(trigger.toLowerCase())) {
          const confidence = trigger.length / text.length;
          if (!best || confidence > best.confidence) {
            best = { skill, confidence };
          }
        }
      }
    }
    return best;
  }
}
```

- [ ] **Step 4: Create example skills**

`skills/hello/skill.json`:
```json
{
  "name": "hello",
  "description": "A simple greeting skill",
  "triggers": ["hello", "hi", "你好", "嗨"],
  "handler": "handler.ts"
}
```

`skills/hello/handler.ts`:
```typescript
import { SkillResult, SkillContext } from '../../backend/src/skill/types';

export async function execute(params: Record<string, any>, _context: SkillContext): Promise<SkillResult> {
  const name = params.name || 'friend';
  return {
    success: true,
    output: `Hello, ${name}! I'm your AI agent. How can I help you today?`,
  };
}
```

`skills/echo/skill.json`:
```json
{
  "name": "echo",
  "description": "Echo back whatever you say",
  "triggers": ["echo", "repeat", "say"],
  "handler": "handler.ts"
}
```

`skills/echo/handler.ts`:
```typescript
import { SkillResult, SkillContext } from '../../backend/src/skill/types';

export async function execute(params: Record<string, any>, _context: SkillContext): Promise<SkillResult> {
  return {
    success: true,
    output: params.message || 'Nothing to echo.',
  };
}
```

- [ ] **Step 5: Commit**

```bash
git add backend/src/skill/ skills/
git commit -m "feat: add skill engine with loader, executor, and example skills"
```

---

### Task 5: Agent Core (NLU, Router, Context)

**Files:**
- Create: `backend/src/agent/context.ts`
- Create: `backend/src/agent/nlu.ts`
- Create: `backend/src/agent/router.ts`
- Create: `backend/src/agent/core.ts`

- [ ] **Step 1: Implement Context Manager**

`backend/src/agent/context.ts`:
```typescript
interface Message {
  role: 'user' | 'assistant' | 'system';
  content: string;
}

interface Session {
  id: string;
  messages: Message[];
  createdAt: Date;
  lastActive: Date;
}

export class ContextManager {
  private sessions: Map<string, Session> = new Map();
  private maxHistory = 50;

  getOrCreateSession(sessionId: string): Session {
    let session = this.sessions.get(sessionId);
    if (!session) {
      session = {
        id: sessionId,
        messages: [],
        createdAt: new Date(),
        lastActive: new Date(),
      };
      this.sessions.set(sessionId, session);
    }
    return session;
  }

  addMessage(sessionId: string, message: Message): void {
    const session = this.getOrCreateSession(sessionId);
    session.messages.push(message);
    session.lastActive = new Date();

    if (session.messages.length > this.maxHistory) {
      session.messages = session.messages.slice(-this.maxHistory);
    }
  }

  getHistory(sessionId: string, limit = 20): Message[] {
    const session = this.sessions.get(sessionId);
    if (!session) return [];
    return session.messages.slice(-limit);
  }

  clear(sessionId: string): void {
    this.sessions.delete(sessionId);
  }
}
```

- [ ] **Step 2: Implement NLU (LLM intent parser)**

`backend/src/agent/nlu.ts`:
```typescript
import OpenAI from 'openai';

export interface ParsedIntent {
  type: 'chat' | 'call_tool' | 'call_skill' | 'schedule_task' | 'manage_skill';
  action: string;
  params: Record<string, any>;
  raw: string;
}

export class NLU {
  private client: OpenAI | null = null;

  initialize(apiKey: string, baseURL?: string): void {
    this.client = new OpenAI({
      apiKey,
      baseURL: baseURL || 'https://api.openai.com/v1',
    });
  }

  isInitialized(): boolean {
    return this.client !== null;
  }

  async parseIntent(userInput: string, context: string[]): Promise<ParsedIntent> {
    if (!this.client) {
      // Fallback: basic keyword matching when no LLM configured
      return this.keywordFallback(userInput);
    }

    const systemPrompt = `You are an AI agent task parser. Parse the user's request into one of these intent types:
- chat: general conversation, no specific tool/skill needed
- call_tool: call an MCP tool
- call_skill: execute a skill
- schedule_task: create a scheduled cron task
- manage_skill: enable/disable/list skills

Respond in JSON format only:
{"type":"...","action":"...","params":{}}`;

    const messages: OpenAI.Chat.Completions.ChatCompletionMessageParam[] = [
      { role: 'system', content: systemPrompt },
      ...context.slice(-10).map(msg => ({ role: 'user' as const, content: msg })),
      { role: 'user', content: userInput },
    ];

    try {
      const response = await this.client.chat.completions.create({
        model: process.env.LLM_MODEL || 'gpt-4o-mini',
        messages,
        temperature: 0.1,
        response_format: { type: 'json_object' },
      });

      const text = response.choices[0]?.message?.content || '{}';
      const parsed = JSON.parse(text);
      return {
        type: parsed.type || 'chat',
        action: parsed.action || '',
        params: parsed.params || {},
        raw: userInput,
      };
    } catch {
      return this.keywordFallback(userInput);
    }
  }

  private keywordFallback(input: string): ParsedIntent {
    const lower = input.toLowerCase();
    if (lower.includes('schedule') || lower.includes('cron') || lower.includes('every') || lower.includes('每天')) {
      return { type: 'schedule_task', action: 'create', params: { description: input }, raw: input };
    }
    if (lower.includes('enable') || lower.includes('disable') || lower.includes('skill')) {
      return { type: 'manage_skill', action: 'list', params: {}, raw: input };
    }
    return { type: 'chat', action: '', params: {}, raw: input };
  }

  async chat(messages: { role: 'user' | 'assistant' | 'system'; content: string }[]): Promise<string> {
    if (!this.client) return 'LLM not configured. Please set up your API key in Settings.';

    const response = await this.client.chat.completions.create({
      model: process.env.LLM_MODEL || 'gpt-4o-mini',
      messages: messages as any,
      stream: false,
    });
    return response.choices[0]?.message?.content || '';
  }

  async chatStream(
    messages: { role: 'user' | 'assistant' | 'system'; content: string }[],
    onChunk: (chunk: string) => void
  ): Promise<string> {
    if (!this.client) {
      const fallback = 'LLM not configured. Please set up your API key in Settings.';
      onChunk(fallback);
      return fallback;
    }

    const stream = await this.client.chat.completions.create({
      model: process.env.LLM_MODEL || 'gpt-4o-mini',
      messages: messages as any,
      stream: true,
    });

    let full = '';
    for await (const chunk of stream) {
      const content = chunk.choices[0]?.delta?.content || '';
      if (content) {
        full += content;
        onChunk(content);
      }
    }
    return full;
  }
}
```

- [ ] **Step 3: Implement Action Router**

`backend/src/agent/router.ts`:
```typescript
import { ParsedIntent } from './nlu';
import { McpManager } from '../mcp/manager';
import { SkillEngine } from '../skill/engine';
import { CronScheduler } from '../cron/scheduler';

export class ActionRouter {
  constructor(
    private mcpManager: McpManager,
    private skillEngine: SkillEngine,
    private cronScheduler: CronScheduler
  ) {}

  async route(intent: ParsedIntent): Promise<{ output: string; data?: any }> {
    switch (intent.type) {
      case 'call_tool':
        return this.routeTool(intent);
      case 'call_skill':
        return this.routeSkill(intent);
      case 'schedule_task':
        return this.routeSchedule(intent);
      case 'manage_skill':
        return this.routeManageSkill(intent);
      case 'chat':
      default:
        return { output: '' }; // handled by LLM directly
    }
  }

  private async routeTool(intent: ParsedIntent): Promise<{ output: string; data?: any }> {
    const [serverName, toolName] = intent.action.includes('.') ? intent.action.split('.') : ['default', intent.action];
    try {
      const result = await this.mcpManager.callTool(serverName, toolName, intent.params);
      const text = result.content.map(c => c.text || '').filter(Boolean).join('\n');
      return { output: text, data: result };
    } catch (err: any) {
      return { output: `Tool call failed: ${err.message}` };
    }
  }

  private async routeSkill(intent: ParsedIntent): Promise<{ output: string; data?: any }> {
    const result = await this.skillEngine.execute(intent.action, intent.params, {
      mcpManager: this.mcpManager,
      llm: null,
      logger: console,
    });
    return { output: result.output, data: result };
  }

  private async routeSchedule(intent: ParsedIntent): Promise<{ output: string; data?: any }> {
    try {
      const task = await this.cronScheduler.createTask({
        name: intent.params.name || 'Scheduled task',
        cronExpression: intent.params.cron || intent.params.schedule || '0 9 * * *',
        actionType: intent.params.actionType || 'skill',
        actionName: intent.params.actionName || intent.action,
        actionParams: intent.params.actionParams || {},
      });
      return { output: `Task scheduled: "${task.name}" (${task.cronExpression})`, data: task };
    } catch (err: any) {
      return { output: `Failed to schedule: ${err.message}` };
    }
  }

  private async routeManageSkill(intent: ParsedIntent): Promise<{ output: string; data?: any }> {
    const action = intent.action || 'list';
    if (action === 'list') {
      const skills = this.skillEngine.getAllSkills();
      const names = skills.map(s => `- ${s.name}: ${s.description}`).join('\n');
      return { output: `Available skills:\n${names}`, data: skills };
    }
    return { output: `Unknown skill action: ${action}` };
  }
}
```

- [ ] **Step 4: Implement Agent Core**

`backend/src/agent/core.ts`:
```typescript
import { NLU } from './nlu';
import { ContextManager } from './context';
import { ActionRouter } from './router';
import { McpManager } from '../mcp/manager';
import { SkillEngine } from '../skill/engine';
import { CronScheduler } from '../cron/scheduler';

export class AgentCore {
  public nlu: NLU;
  public context: ContextManager;
  public router: ActionRouter;

  constructor(
    public mcpManager: McpManager,
    public skillEngine: SkillEngine,
    public cronScheduler: CronScheduler
  ) {
    this.nlu = new NLU();
    this.context = new ContextManager();
    this.router = new ActionRouter(mcpManager, skillEngine, cronScheduler);
  }

  async processMessage(
    sessionId: string,
    userMessage: string,
    onChunk?: (chunk: string) => void
  ): Promise<string> {
    // 1. Add user message to context
    this.context.addMessage(sessionId, { role: 'user', content: userMessage });

    // 2. Parse intent via NLU
    const history = this.context.getHistory(sessionId).map(m => m.content);
    const intent = await this.nlu.parseIntent(userMessage, history);

    // 3. Route action if not pure chat
    if (intent.type !== 'chat') {
      const result = await this.router.route(intent);
      const reply = result.output || 'Done.';
      this.context.addMessage(sessionId, { role: 'assistant', content: reply });
      if (onChunk) onChunk(reply);
      return reply;
    }

    // 4. Pure chat — use LLM with context
    const messages = this.context.getHistory(sessionId).map(m => ({
      role: m.role as 'user' | 'assistant' | 'system',
      content: m.content,
    }));

    toolsOverview: string = this.getToolsOverview();
    if (toolsOverview) {
      messages.unshift({
        role: 'system',
        content: `You are a helpful AI assistant. Available tools:\n${toolsOverview}\n\nIf the user asks to use a tool or skill, describe what you can do and ask them to confirm.`,
      });
    }

    const reply = onChunk
      ? await this.nlu.chatStream(messages, onChunk)
      : await this.nlu.chat(messages);

    this.context.addMessage(sessionId, { role: 'assistant', content: reply });
    return reply;
  }

  private getToolsOverview(): string {
    const parts: string[] = [];

    const skills = this.skillEngine.getAllSkills();
    if (skills.length > 0) {
      parts.push('Skills: ' + skills.map(s => `${s.name} (${s.description})`).join(', '));
    }

    const mcpTools = this.mcpManager.getAllTools();
    if (mcpTools.length > 0) {
      parts.push('MCP Tools: ' + mcpTools.map((t: any) => `${t.serverName}/${t.name}`).join(', '));
    }

    return parts.join('\n');
  }
}
```

There's a syntax error in step 4 - the `toolsOverview` line shouldn't have a colon after `const`. Let me fix it:

- [ ] **Step 4 (corrected): Implement Agent Core**

`backend/src/agent/core.ts`:
```typescript
import { NLU } from './nlu';
import { ContextManager } from './context';
import { ActionRouter } from './router';
import { McpManager } from '../mcp/manager';
import { SkillEngine } from '../skill/engine';
import { CronScheduler } from '../cron/scheduler';

export class AgentCore {
  public nlu: NLU;
  public context: ContextManager;
  public router: ActionRouter;

  constructor(
    public mcpManager: McpManager,
    public skillEngine: SkillEngine,
    public cronScheduler: CronScheduler
  ) {
    this.nlu = new NLU();
    this.context = new ContextManager();
    this.router = new ActionRouter(mcpManager, skillEngine, cronScheduler);
  }

  async processMessage(
    sessionId: string,
    userMessage: string,
    onChunk?: (chunk: string) => void
  ): Promise<string> {
    this.context.addMessage(sessionId, { role: 'user', content: userMessage });

    const history = this.context.getHistory(sessionId).map(m => m.content);
    const intent = await this.nlu.parseIntent(userMessage, history);

    if (intent.type !== 'chat') {
      const result = await this.router.route(intent);
      const reply = result.output || 'Done.';
      this.context.addMessage(sessionId, { role: 'assistant', content: reply });
      if (onChunk) onChunk(reply);
      return reply;
    }

    const messages = this.context.getHistory(sessionId).map(m => ({
      role: m.role as 'user' | 'assistant' | 'system',
      content: m.content,
    }));

    const toolOverview = this.getToolsOverview();
    if (toolOverview) {
      messages.unshift({
        role: 'system',
        content: `You are a helpful AI assistant. Available tools:\n${toolOverview}\n\nIf the user asks to use a tool or skill, describe what you can do.`,
      });
    }

    const reply = onChunk
      ? await this.nlu.chatStream(messages, onChunk)
      : await this.nlu.chat(messages);

    this.context.addMessage(sessionId, { role: 'assistant', content: reply });
    return reply;
  }

  private getToolsOverview(): string {
    const parts: string[] = [];
    const skills = this.skillEngine.getAllSkills();
    if (skills.length > 0) {
      parts.push('Skills: ' + skills.map(s => `${s.name} (${s.description})`).join(', '));
    }
    const mcpTools = this.mcpManager.getAllTools();
    if (mcpTools.length > 0) {
      parts.push('MCP Tools: ' + mcpTools.map((t: any) => `${t.serverName}/${t.name}`).join(', '));
    }
    return parts.join('\n');
  }
}
```

- [ ] **Step 5: Commit**

```bash
git add backend/src/agent/
git commit -m "feat: add agent core with NLU, context manager, and action router"
```

---

### Task 6: Cron Scheduler

**Files:**
- Create: `backend/src/cron/scheduler.ts`

- [ ] **Step 1: Implement Cron Scheduler**

`backend/src/cron/scheduler.ts`:
```typescript
import cron from 'node-cron';
import { v4 as uuid } from 'uuid';
import { getDb } from '../db';
import { CronTaskRow } from '../db/schema';
import { SkillEngine } from '../skill/engine';

interface CreateTaskInput {
  name: string;
  cronExpression: string;
  actionType: 'skill' | 'tool';
  actionName: string;
  actionParams: Record<string, any>;
}

export class CronScheduler {
  private jobs: Map<string, cron.ScheduledTask> = new Map();
  private skillEngine: SkillEngine;

  constructor(skillEngine: SkillEngine) {
    this.skillEngine = skillEngine;
  }

  async initialize(): Promise<void> {
    const db = getDb();
    const rows = db.prepare('SELECT * FROM cron_tasks WHERE enabled = 1').all() as CronTaskRow[];
    for (const row of rows) {
      this.scheduleFromRow(row);
    }
  }

  async createTask(input: CreateTaskInput): Promise<CronTaskRow> {
    const id = uuid();
    const db = getDb();
    const row: CronTaskRow = {
      id,
      name: input.name,
      cron_expression: input.cronExpression,
      action_type: input.actionType,
      action_name: input.actionName,
      action_params: JSON.stringify(input.actionParams),
      enabled: 1,
      last_run_at: null,
      last_result: null,
      created_at: new Date().toISOString(),
    };

    db.prepare(`
      INSERT INTO cron_tasks (id, name, cron_expression, action_type, action_name, action_params, enabled, created_at)
      VALUES (@id, @name, @cron_expression, @action_type, @action_name, @action_params, @enabled, @created_at)
    `).run(row);

    this.scheduleFromRow(row);
    return row;
  }

  private scheduleFromRow(row: CronTaskRow): void {
    if (!cron.validate(row.cron_expression)) {
      console.error(`[cron] Invalid expression: ${row.cron_expression}`);
      return;
    }

    const task = cron.schedule(row.cron_expression, async () => {
      console.log(`[cron] Running task: ${row.name}`);
      try {
        let output = '';
        if (row.action_type === 'skill') {
          const params = JSON.parse(row.action_params || '{}');
          const result = await this.skillEngine.execute(row.action_name, params, {
            mcpManager: null,
            llm: null,
            logger: console,
          });
          output = result.output;
        }

        const db = getDb();
        db.prepare('UPDATE cron_tasks SET last_run_at = datetime(\'now\'), last_result = ? WHERE id = ?')
          .run(output, row.id);
      } catch (err: any) {
        console.error(`[cron] Task failed: ${row.name}`, err.message);
        const db = getDb();
        db.prepare('UPDATE cron_tasks SET last_run_at = datetime(\'now\'), last_result = ? WHERE id = ?')
          .run(`Error: ${err.message}`, row.id);
      }
    });

    this.jobs.set(row.id, task);
  }

  async toggleTask(id: string, enabled: boolean): Promise<void> {
    const db = getDb();
    db.prepare('UPDATE cron_tasks SET enabled = ? WHERE id = ?').run(enabled ? 1 : 0, id);

    if (enabled) {
      const row = db.prepare('SELECT * FROM cron_tasks WHERE id = ?').get(id) as CronTaskRow | undefined;
      if (row) this.scheduleFromRow(row);
    } else {
      const job = this.jobs.get(id);
      if (job) {
        job.stop();
        this.jobs.delete(id);
      }
    }
  }

  async deleteTask(id: string): Promise<void> {
    const job = this.jobs.get(id);
    if (job) {
      job.stop();
      this.jobs.delete(id);
    }
    const db = getDb();
    db.prepare('DELETE FROM cron_tasks WHERE id = ?').run(id);
  }

  getAllTasks(): CronTaskRow[] {
    const db = getDb();
    return db.prepare('SELECT * FROM cron_tasks ORDER BY created_at DESC').all() as CronTaskRow[];
  }

  stopAll(): void {
    for (const [, job] of this.jobs) {
      job.stop();
    }
    this.jobs.clear();
  }
}
```

- [ ] **Step 2: Commit**

```bash
git add backend/src/cron/
git commit -m "feat: add cron scheduler with SQLite persistence"
```

---

### Task 7: API Layer

**Files:**
- Modify: `backend/src/server.ts`
- Create: `backend/src/api/chat.ts`
- Create: `backend/src/api/tasks.ts`
- Create: `backend/src/api/skills.ts`
- Create: `backend/src/api/settings.ts`

- [ ] **Step 1: Chat API with SSE streaming**

`backend/src/api/chat.ts`:
```typescript
import { Router, Request, Response } from 'express';
import { AgentCore } from '../agent/core';

export function createChatRouter(agent: AgentCore): Router {
  const router = Router();

  // POST /api/chat — send message, get SSE stream back
  router.post('/', async (req: Request, res: Response) => {
    const { message, sessionId = 'default' } = req.body;
    if (!message) {
      return res.status(400).json({ error: 'message is required' });
    }

    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders();

    try {
      const reply = await agent.processMessage(sessionId, message, (chunk) => {
        res.write(`data: ${JSON.stringify({ type: 'token', content: chunk })}\n\n`);
      });

      res.write(`data: ${JSON.stringify({ type: 'done', content: reply })}\n\n`);
    } catch (err: any) {
      res.write(`data: ${JSON.stringify({ type: 'error', content: err.message })}\n\n`);
    }

    res.end();
  });

  // POST /api/chat/sync — non-streaming variant
  router.post('/sync', async (req: Request, res: Response) => {
    const { message, sessionId = 'default' } = req.body;
    if (!message) {
      return res.status(400).json({ error: 'message is required' });
    }
    try {
      const reply = await agent.processMessage(sessionId, message);
      res.json({ reply, sessionId });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // POST /api/chat/clear — clear session context
  router.post('/clear', (req: Request, res: Response) => {
    const { sessionId = 'default' } = req.body;
    agent.context.clear(sessionId);
    res.json({ ok: true });
  });

  return router;
}
```

- [ ] **Step 2: Tasks CRUD API**

`backend/src/api/tasks.ts`:
```typescript
import { Router, Request, Response } from 'express';
import { CronScheduler } from '../cron/scheduler';
import { getDb } from '../db';

export function createTasksRouter(scheduler: CronScheduler): Router {
  const router = Router();

  router.get('/', (_req: Request, res: Response) => {
    const tasks = scheduler.getAllTasks();
    res.json(tasks);
  });

  router.post('/', async (req: Request, res: Response) => {
    try {
      const task = await scheduler.createTask(req.body);
      res.status(201).json(task);
    } catch (err: any) {
      res.status(400).json({ error: err.message });
    }
  });

  router.patch('/:id/toggle', async (req: Request, res: Response) => {
    const enabled = req.body.enabled === true;
    await scheduler.toggleTask(req.params.id, enabled);
    res.json({ ok: true });
  });

  router.delete('/:id', async (req: Request, res: Response) => {
    await scheduler.deleteTask(req.params.id);
    res.json({ ok: true });
  });

  router.get('/logs', (_req: Request, res: Response) => {
    const db = getDb();
    const logs = db.prepare('SELECT * FROM execution_logs ORDER BY created_at DESC LIMIT 100').all();
    res.json(logs);
  });

  return router;
}
```

- [ ] **Step 3: Skills API**

`backend/src/api/skills.ts`:
```typescript
import { Router, Request, Response } from 'express';
import { SkillEngine } from '../skill/engine';
import { getDb } from '../db';

export function createSkillsRouter(skillEngine: SkillEngine): Router {
  const router = Router();

  router.get('/', (_req: Request, res: Response) => {
    const skills = skillEngine.getAllSkills();
    const db = getDb();
    const registered = db.prepare('SELECT * FROM skills').all();
    // Merge with external skill records
    res.json({
      builtIn: skills.map(s => ({ name: s.name, description: s.description, type: 'builtin' })),
      external: registered,
    });
  });

  router.post('/register', async (req: Request, res: Response) => {
    const { path: skillPath } = req.body;
    if (!skillPath) return res.status(400).json({ error: 'path is required' });
    try {
      await skillEngine.addExternalDir(skillPath);
      const db = getDb();
      const name = skillPath.split('/').pop() || skillPath;
      db.prepare('INSERT OR REPLACE INTO skills (id, name, path, enabled) VALUES (?, ?, ?, 1)')
        .run(require('uuid').v4(), name, skillPath);
      res.status(201).json({ ok: true });
    } catch (err: any) {
      res.status(400).json({ error: err.message });
    }
  });

  return router;
}
```

- [ ] **Step 4: Settings API**

`backend/src/api/settings.ts`:
```typescript
import { Router, Request, Response } from 'express';
import { getDb } from '../db';

export function createSettingsRouter(): Router {
  const router = Router();

  router.get('/', (_req: Request, res: Response) => {
    const db = getDb();
    const rows = db.prepare('SELECT * FROM settings').all() as { key: string; value: string }[];
    const settings: Record<string, string> = {};
    for (const row of rows) {
      settings[row.key] = row.value;
    }
    res.json(settings);
  });

  router.put('/', (req: Request, res: Response) => {
    const db = getDb();
    const upsert = db.prepare('INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)');
    const transaction = db.transaction((entries: [string, string][]) => {
      for (const [key, value] of entries) {
        upsert.run(key, value);
      }
    });

    const entries = Object.entries(req.body) as [string, string][];
    transaction(entries);
    res.json({ ok: true });
  });

  return router;
}
```

- [ ] **Step 5: Wire APIs into server**

`backend/src/index.ts`:
```typescript
import { createApp } from './server';
import { AgentCore } from './agent/core';
import { McpManager } from './mcp/manager';
import { SkillEngine } from './skill/engine';
import { CronScheduler } from './cron/scheduler';
import { createChatRouter } from './api/chat';
import { createTasksRouter } from './api/tasks';
import { createSkillsRouter } from './api/skills';
import { createSettingsRouter } from './api/settings';
import { getDb } from './db';

const PORT = process.env.PORT || 3001;
const SKILLS_DIR = process.env.SKILLS_DIR || require('path').resolve(__dirname, '../../skills');

async function main() {
  // Initialize DB
  const db = getDb();

  // Initialize modules
  const mcpManager = new McpManager();
  const skillEngine = new SkillEngine(SKILLS_DIR);
  await skillEngine.initialize();

  const cronScheduler = new CronScheduler(skillEngine);
  await cronScheduler.initialize();

  // Initialize Agent Core
  const agent = new AgentCore(mcpManager, skillEngine, cronScheduler);

  // Read LLM config from DB
  const llmKey = db.prepare('SELECT value FROM settings WHERE key = ?').get('llm_api_key') as { value: string } | undefined;
  const llmBase = db.prepare('SELECT value FROM settings WHERE key = ?').get('llm_base_url') as { value: string } | undefined;
  if (llmKey) {
    agent.nlu.initialize(llmKey.value, llmBase?.value);
  }

  // Create Express app
  const app = createApp();

  // Mount API routes
  app.use('/api/chat', createChatRouter(agent));
  app.use('/api/tasks', createTasksRouter(cronScheduler));
  app.use('/api/skills', createSkillsRouter(skillEngine));
  app.use('/api/settings', createSettingsRouter());

  // Read MCP configs and connect
  const mcpConfigs = db.prepare('SELECT value FROM settings WHERE key = ?').get('mcp_servers') as { value: string } | undefined;
  if (mcpConfigs) {
    try {
      const servers = JSON.parse(mcpConfigs.value);
      for (const server of servers) {
        await mcpManager.addServer(server);
        console.log(`[mcp] Connected to ${server.name}`);
      }
    } catch (err) {
      console.error('[mcp] Failed to load server configs:', err);
    }
  }

  app.listen(PORT, () => {
    console.log(`[agent] Server running at http://localhost:${PORT}`);
    console.log(`[agent] Skills directory: ${SKILLS_DIR}`);
  });

  // Graceful shutdown
  process.on('SIGINT', async () => {
    console.log('\n[agent] Shutting down...');
    cronScheduler.stopAll();
    await mcpManager.disconnectAll();
    process.exit(0);
  });
}

main().catch(console.error);
```

- [ ] **Step 6: Commit**

```bash
git add backend/src/api/ backend/src/index.ts backend/src/server.ts
git commit -m "feat: add API layer with chat SSE, tasks, skills, and settings endpoints"
```

---

### Task 8: Web Frontend

**Files:**
- Modify: `frontend/src/App.tsx`
- Create: `frontend/src/lib/api.ts`
- Create: `frontend/src/hooks/useSSE.ts`
- Create: `frontend/src/components/Layout.tsx`
- Create: `frontend/src/components/MessageList.tsx`
- Create: `frontend/src/components/MessageInput.tsx`
- Create: `frontend/src/components/TaskCard.tsx`
- Create: `frontend/src/components/SkillCard.tsx`
- Create: `frontend/src/pages/ChatPage.tsx`
- Create: `frontend/src/pages/TasksPage.tsx`
- Create: `frontend/src/pages/SkillsPage.tsx`
- Create: `frontend/src/pages/SettingsPage.tsx`

- [ ] **Step 1: API client**

`frontend/src/lib/api.ts`:
```typescript
const BASE = '/api';

export async function fetchSettings(): Promise<Record<string, string>> {
  const res = await fetch(`${BASE}/settings`);
  return res.json();
}

export async function updateSettings(settings: Record<string, string>): Promise<void> {
  await fetch(`${BASE}/settings`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(settings),
  });
}

export async function fetchTasks(): Promise<any[]> {
  const res = await fetch(`${BASE}/tasks`);
  return res.json();
}

export async function createTask(task: any): Promise<any> {
  const res = await fetch(`${BASE}/tasks`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(task),
  });
  return res.json();
}

export async function toggleTask(id: string, enabled: boolean): Promise<void> {
  await fetch(`${BASE}/tasks/${id}/toggle`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ enabled }),
  });
}

export async function deleteTask(id: string): Promise<void> {
  await fetch(`${BASE}/tasks/${id}`, { method: 'DELETE' });
}

export async function fetchSkills(): Promise<any> {
  const res = await fetch(`${BASE}/skills`);
  return res.json();
}

export async function registerSkill(path: string): Promise<void> {
  await fetch(`${BASE}/skills/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ path }),
  });
}

export async function sendChatSync(message: string, sessionId = 'default'): Promise<string> {
  const res = await fetch(`${BASE}/chat/sync`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ message, sessionId }),
  });
  const data = await res.json();
  return data.reply;
}

export function createChatStream(
  message: string,
  sessionId: string,
  onToken: (token: string) => void,
  onDone: (full: string) => void,
  onError: (err: string) => void
): () => void {
  const controller = new AbortController();

  fetch(`${BASE}/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ message, sessionId }),
    signal: controller.signal,
  }).then(async (response) => {
    const reader = response.body?.getReader();
    if (!reader) return;

    const decoder = new TextDecoder();
    let buffer = '';

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split('\n');
      buffer = lines.pop() || '';

      for (const line of lines) {
        if (line.startsWith('data: ')) {
          try {
            const data = JSON.parse(line.slice(6));
            if (data.type === 'token') onToken(data.content);
            else if (data.type === 'done') onDone(data.content);
            else if (data.type === 'error') onError(data.content);
          } catch {}
        }
      }
    }
  }).catch((err) => {
    if (err.name !== 'AbortError') onError(err.message);
  });

  return () => controller.abort();
}
```

- [ ] **Step 2: Layout component**

`frontend/src/components/Layout.tsx`:
```tsx
import { NavLink } from 'react-router-dom';

const links = [
  { to: '/chat', label: 'Chat', icon: '💬' },
  { to: '/tasks', label: 'Tasks', icon: '⏰' },
  { to: '/skills', label: 'Skills', icon: '🧩' },
  { to: '/settings', label: 'Settings', icon: '⚙️' },
];

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <div style={{ display: 'flex', height: '100vh' }}>
      <nav style={{ width: 200, background: 'var(--surface)', borderRight: '1px solid var(--border)', padding: 16 }}>
        <h1 style={{ fontSize: 18, marginBottom: 24, color: 'var(--primary)' }}>AI Agent</h1>
        {links.map(l => (
          <NavLink
            key={l.to}
            to={l.to}
            style={({ isActive }) => ({
              display: 'block',
              padding: '10px 12px',
              marginBottom: 4,
              borderRadius: 8,
              textDecoration: 'none',
              color: isActive ? 'var(--primary)' : 'var(--text)',
              background: isActive ? '#eef2ff' : 'transparent',
              fontWeight: isActive ? 600 : 400,
            })}
          >
            {l.icon} {l.label}
          </NavLink>
        ))}
      </nav>
      <main style={{ flex: 1, padding: 24, overflow: 'auto' }}>{children}</main>
    </div>
  );
}
```

- [ ] **Step 3: Chat page with SSE**

`frontend/src/components/MessageList.tsx`:
```tsx
interface Message {
  role: 'user' | 'assistant';
  content: string;
}

export default function MessageList({ messages }: { messages: Message[] }) {
  return (
    <div style={{ flex: 1, overflow: 'auto', padding: 16 }}>
      {messages.map((m, i) => (
        <div key={i} style={{ marginBottom: 16, display: 'flex', justifyContent: m.role === 'user' ? 'flex-end' : 'flex-start' }}>
          <div style={{
            maxWidth: '70%',
            padding: '10px 16px',
            borderRadius: 12,
            background: m.role === 'user' ? 'var(--primary)' : 'var(--surface)',
            color: m.role === 'user' ? '#fff' : 'var(--text)',
            border: m.role === 'user' ? 'none' : '1px solid var(--border)',
            whiteSpace: 'pre-wrap',
          }}>
            {m.content}
          </div>
        </div>
      ))}
    </div>
  );
}
```

`frontend/src/components/MessageInput.tsx`:
```tsx
import { useState } from 'react';

interface Props {
  onSend: (text: string) => void;
  disabled?: boolean;
}

export default function MessageInput({ onSend, disabled }: Props) {
  const [text, setText] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim() || disabled) return;
    onSend(text.trim());
    setText('');
  };

  return (
    <form onSubmit={handleSubmit} style={{ display: 'flex', gap: 8, padding: 16, borderTop: '1px solid var(--border)', background: 'var(--surface)' }}>
      <input
        value={text}
        onChange={e => setText(e.target.value)}
        disabled={disabled}
        placeholder="Type a message..."
        style={{ flex: 1, padding: '10px 16px', borderRadius: 8, border: '1px solid var(--border)', fontSize: 14 }}
      />
      <button
        type="submit"
        disabled={disabled || !text.trim()}
        style={{ padding: '10px 20px', borderRadius: 8, border: 'none', background: 'var(--primary)', color: '#fff', cursor: 'pointer', fontWeight: 600 }}
      >
        Send
      </button>
    </form>
  );
}
```

`frontend/src/pages/ChatPage.tsx`:
```tsx
import { useState, useRef, useCallback } from 'react';
import MessageList from '../components/MessageList';
import MessageInput from '../components/MessageInput';
import { createChatStream } from '../lib/api';

interface Message {
  role: 'user' | 'assistant';
  content: string;
}

export default function ChatPage() {
  const [messages, setMessages] = useState<Message[]>([
    { role: 'assistant', content: 'Hello! I\'m your AI agent. How can I help you today?' },
  ]);
  const [loading, setLoading] = useState(false);
  const cancelRef = useRef<(() => void) | null>(null);

  const handleSend = useCallback((text: string) => {
    setMessages(prev => [...prev, { role: 'user', content: text }]);
    setLoading(true);

    const cancel = createChatStream(
      text,
      'default',
      (token) => {
        setMessages(prev => {
          const last = prev[prev.length - 1];
          if (last?.role === 'assistant') {
            const updated = [...prev];
            updated[updated.length - 1] = { ...last, content: last.content + token };
            return updated;
          }
          return [...prev, { role: 'assistant', content: token }];
        });
      },
      (full) => {
        setMessages(prev => {
          const last = prev[prev.length - 1];
          if (last?.role === 'assistant') return prev;
          return [...prev, { role: 'assistant', content: full }];
        });
        setLoading(false);
      },
      (err) => {
        setMessages(prev => [...prev, { role: 'assistant', content: `Error: ${err}` }]);
        setLoading(false);
      }
    );

    cancelRef.current = cancel;
  }, []);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      <h2 style={{ marginBottom: 16 }}>Chat</h2>
      <MessageList messages={messages} />
      <MessageInput onSend={handleSend} disabled={loading} />
    </div>
  );
}
```

- [ ] **Step 4: Tasks page**

`frontend/src/components/TaskCard.tsx`:
```tsx
interface Task {
  id: string;
  name: string;
  cron_expression: string;
  action_type: string;
  action_name: string;
  enabled: number;
  last_run_at: string | null;
  last_result: string | null;
}

export default function TaskCard({ task, onToggle, onDelete }: { task: Task; onToggle: () => void; onDelete: () => void }) {
  return (
    <div style={{ padding: 16, background: 'var(--surface)', borderRadius: 8, border: '1px solid var(--border)', marginBottom: 8 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <strong>{task.name}</strong>
          <span style={{ marginLeft: 8, color: 'var(--text-secondary)', fontSize: 13 }}>{task.cron_expression}</span>
          <span style={{ marginLeft: 8, fontSize: 13, color: 'var(--text-secondary)' }}>
            → {task.action_type}: {task.action_name}
          </span>
        </div>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          <span style={{ color: task.enabled ? 'var(--success)' : 'var(--text-secondary)', fontSize: 13 }}>
            {task.enabled ? 'Active' : 'Paused'}
          </span>
          <button onClick={onToggle} style={{ padding: '4px 12px', borderRadius: 4, border: '1px solid var(--border)', cursor: 'pointer' }}>
            {task.enabled ? 'Pause' : 'Activate'}
          </button>
          <button onClick={onDelete} style={{ padding: '4px 12px', borderRadius: 4, border: '1px solid var(--danger)', color: 'var(--danger)', cursor: 'pointer' }}>
            Delete
          </button>
        </div>
      </div>
      {task.last_run_at && (
        <div style={{ marginTop: 8, fontSize: 12, color: 'var(--text-secondary)' }}>
          Last run: {task.last_run_at} | Result: {task.last_result || 'N/A'}
        </div>
      )}
    </div>
  );
}
```

`frontend/src/pages/TasksPage.tsx`:
```tsx
import { useState, useEffect } from 'react';
import { fetchTasks, toggleTask, deleteTask } from '../lib/api';
import TaskCard from '../components/TaskCard';

export default function TasksPage() {
  const [tasks, setTasks] = useState<any[]>([]);

  const load = async () => {
    const data = await fetchTasks();
    setTasks(data);
  };

  useEffect(() => { load(); }, []);

  const handleToggle = async (id: string, enabled: boolean) => {
    await toggleTask(id, !enabled);
    load();
  };

  const handleDelete = async (id: string) => {
    await deleteTask(id);
    load();
  };

  return (
    <div>
      <h2 style={{ marginBottom: 16 }}>Scheduled Tasks</h2>
      {tasks.length === 0 ? (
        <p style={{ color: 'var(--text-secondary)' }}>No tasks yet. Ask the agent to schedule one!</p>
      ) : (
        tasks.map(t => (
          <TaskCard
            key={t.id}
            task={t}
            onToggle={() => handleToggle(t.id, t.enabled)}
            onDelete={() => handleDelete(t.id)}
          />
        ))
      )}
    </div>
  );
}
```

- [ ] **Step 5: Skills page**

`frontend/src/components/SkillCard.tsx`:
```tsx
export default function SkillCard({ skill }: { skill: { name: string; description: string; type: string } }) {
  return (
    <div style={{ padding: 16, background: 'var(--surface)', borderRadius: 8, border: '1px solid var(--border)', marginBottom: 8 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <strong>{skill.name}</strong>
          <span style={{ marginLeft: 8, fontSize: 12, color: 'var(--text-secondary)' }}>{skill.type}</span>
        </div>
      </div>
      <p style={{ marginTop: 4, fontSize: 13, color: 'var(--text-secondary)' }}>{skill.description}</p>
    </div>
  );
}
```

`frontend/src/pages/SkillsPage.tsx`:
```tsx
import { useState, useEffect } from 'react';
import { fetchSkills, registerSkill } from '../lib/api';
import SkillCard from '../components/SkillCard';

export default function SkillsPage() {
  const [skills, setSkills] = useState<{ builtIn: any[]; external: any[] }>({ builtIn: [], external: [] });
  const [path, setPath] = useState('');

  const load = async () => {
    const data = await fetchSkills();
    setSkills(data);
  };

  useEffect(() => { load(); }, []);

  const handleRegister = async () => {
    if (!path.trim()) return;
    await registerSkill(path.trim());
    setPath('');
    load();
  };

  return (
    <div>
      <h2 style={{ marginBottom: 16 }}>Skills</h2>

      <div style={{ marginBottom: 24, display: 'flex', gap: 8 }}>
        <input
          value={path}
          onChange={e => setPath(e.target.value)}
          placeholder="Path to external skill directory..."
          style={{ flex: 1, padding: '8px 12px', borderRadius: 8, border: '1px solid var(--border)', fontSize: 14 }}
        />
        <button onClick={handleRegister} style={{ padding: '8px 16px', borderRadius: 8, border: 'none', background: 'var(--primary)', color: '#fff', cursor: 'pointer' }}>
          Register
        </button>
      </div>

      <h3 style={{ marginBottom: 8, fontSize: 14, color: 'var(--text-secondary)' }}>Built-in Skills</h3>
      {skills.builtIn.map(s => <SkillCard key={s.name} skill={s} />)}

      {skills.external.length > 0 && (
        <>
          <h3 style={{ margin: '16 0 8', fontSize: 14, color: 'var(--text-secondary)' }}>External Skills</h3>
          {skills.external.map((s: any) => <SkillCard key={s.id} skill={s} />)}
        </>
      )}
    </div>
  );
}
```

- [ ] **Step 6: Settings page**

`frontend/src/pages/SettingsPage.tsx`:
```tsx
import { useState, useEffect } from 'react';
import { fetchSettings, updateSettings } from '../lib/api';

export default function SettingsPage() {
  const [settings, setSettings] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    fetchSettings().then(setSettings);
  }, []);

  const handleSave = async () => {
    setSaving(true);
    await updateSettings(settings);
    setSaved(true);
    setSaving(false);
    setTimeout(() => setSaved(false), 2000);
  };

  const set = (key: string, value: string) => setSettings(prev => ({ ...prev, [key]: value }));

  return (
    <div>
      <h2 style={{ marginBottom: 16 }}>Settings</h2>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 16, maxWidth: 500 }}>
        <div>
          <label style={{ display: 'block', marginBottom: 4, fontWeight: 600, fontSize: 14 }}>LLM API Key</label>
          <input
            type="password"
            value={settings.llm_api_key || ''}
            onChange={e => set('llm_api_key', e.target.value)}
            placeholder="sk-..."
            style={{ width: '100%', padding: '10px 12px', borderRadius: 8, border: '1px solid var(--border)', fontSize: 14 }}
          />
        </div>

        <div>
          <label style={{ display: 'block', marginBottom: 4, fontWeight: 600, fontSize: 14 }}>LLM Base URL</label>
          <input
            value={settings.llm_base_url || ''}
            onChange={e => set('llm_base_url', e.target.value)}
            placeholder="https://api.openai.com/v1 (or custom endpoint)"
            style={{ width: '100%', padding: '10px 12px', borderRadius: 8, border: '1px solid var(--border)', fontSize: 14 }}
          />
        </div>

        <div>
          <label style={{ display: 'block', marginBottom: 4, fontWeight: 600, fontSize: 14 }}>
            MCP Servers (JSON array)
          </label>
          <textarea
            value={settings.mcp_servers || ''}
            onChange={e => set('mcp_servers', e.target.value)}
            placeholder='[{"name":"fs","transport":"stdio","command":"npx","args":["-y","@modelcontextprotocol/server-filesystem","."]}]'
            rows={6}
            style={{ width: '100%', padding: '10px 12px', borderRadius: 8, border: '1px solid var(--border)', fontSize: 14, fontFamily: 'monospace' }}
          />
        </div>

        <button
          onClick={handleSave}
          disabled={saving}
          style={{ padding: '12px 24px', borderRadius: 8, border: 'none', background: 'var(--primary)', color: '#fff', cursor: 'pointer', fontWeight: 600, alignSelf: 'flex-start' }}
        >
          {saving ? 'Saving...' : saved ? 'Saved!' : 'Save Settings'}
        </button>

        <p style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
          Note: Changes to MCP servers and LLM key require a server restart to take effect.
        </p>
      </div>
    </div>
  );
}
```

- [ ] **Step 7: Wire pages into App.tsx**

`frontend/src/App.tsx`:
```tsx
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import ChatPage from './pages/ChatPage';
import TasksPage from './pages/TasksPage';
import SkillsPage from './pages/SkillsPage';
import SettingsPage from './pages/SettingsPage';

export default function App() {
  return (
    <BrowserRouter>
      <Layout>
        <Routes>
          <Route path="/chat" element={<ChatPage />} />
          <Route path="/tasks" element={<TasksPage />} />
          <Route path="/skills" element={<SkillsPage />} />
          <Route path="/settings" element={<SettingsPage />} />
          <Route path="*" element={<Navigate to="/chat" replace />} />
        </Routes>
      </Layout>
    </BrowserRouter>
  );
}
```

- [ ] **Step 8: Commit**

```bash
git add frontend/src/
git commit -m "feat: add web frontend with chat, tasks, skills, and settings pages"
```

---

### Task 9: Integration & polish

**Files:**
- Create: `frontend/tsconfig.json`

- [ ] **Step 1: Frontend tsconfig**

`frontend/tsconfig.json`:
```json
{
  "compilerOptions": {
    "target": "ES2020",
    "useDefineForClassFields": true,
    "lib": ["ES2020", "DOM", "DOM.Iterable"],
    "module": "ESNext",
    "skipLibCheck": true,
    "moduleResolution": "bundler",
    "allowImportingTsExtensions": true,
    "resolveJsonModule": true,
    "isolatedModules": true,
    "noEmit": true,
    "jsx": "react-jsx",
    "strict": true,
    "noUnusedLocals": false,
    "noUnusedParameters": false
  },
  "include": ["src"]
}
```

- [ ] **Step 2: Add .gitignore**

`.gitignore`:
```
node_modules/
dist/
backend/data/
*.db
.env
```

- [ ] **Step 3: Verify full dev experience**

Run both backend and frontend:
```bash
cd backend && npx tsx src/index.ts &
cd frontend && npx vite --host &
```
Expected: Backend on :3001, Frontend on :5173

Visit http://localhost:5173 — should see layout with navigation, chat page loads.

Test health check: `curl http://localhost:3001/api/health` → `{"status":"ok"}`

- [ ] **Step 4: Final commit**

```bash
git add .gitignore frontend/tsconfig.json
git commit -m "chore: add gitignore and frontend tsconfig, integration complete"
```

---

## Self-Review

### Spec Coverage
- Project scaffold → Task 1
- Database layer (settings, cron_tasks, execution_logs, skills tables) → Task 2
- MCP Client (connect, list tools, call tool, stdio + SSE) → Task 3
- Skill Engine (loader, executor, built-in + external) → Task 4
- Agent Core (NLU with LLM, Context Manager, Action Router) → Task 5
- Cron Scheduler (node-cron, SQLite persistence, auto-restore) → Task 6
- API Layer (chat SSE, tasks CRUD, skills mgmt, settings) → Task 7
- Web Frontend (4 pages: chat, tasks, skills, settings) → Task 8
- Integration & dev experience → Task 9

### No Placeholders
All tasks contain complete code, exact file paths, and runnable commands.

### Type Consistency
Types used across tasks (CronTaskRow, Skill, ParsedIntent, McpServerConfig) are defined in their respective modules and reference each other consistently.
