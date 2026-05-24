import { createApp } from './server';
import { AgentCore } from './agent/core';
import { McpManager } from './mcp/manager';
import { SkillEngine } from './skill/engine';
import { CronScheduler } from './cron/scheduler';
import { createChatRouter } from './api/chat';
import { createTasksRouter } from './api/tasks';
import { createSkillsRouter } from './api/skills';
import { createSettingsRouter } from './api/settings';
import { createNotificationsRouter } from './api/notifications';
import { getDb } from './db';
import path from 'path';

const PORT = process.env.PORT || 3001;
const SKILLS_DIR = process.env.SKILLS_DIR || path.resolve(__dirname, '../../skills');

async function main() {
  const db = getDb();

  const mcpManager = new McpManager();
  const skillEngine = new SkillEngine(SKILLS_DIR);
  await skillEngine.initialize();

  const cronScheduler = new CronScheduler(skillEngine);
  await cronScheduler.initialize();

  const agent = new AgentCore(mcpManager, skillEngine, cronScheduler);

  const llmKey = db.prepare('SELECT value FROM settings WHERE key = ?').get('llm_api_key') as { value: string } | undefined;
  const llmBase = db.prepare('SELECT value FROM settings WHERE key = ?').get('llm_base_url') as { value: string } | undefined;
  const llmModel = db.prepare('SELECT value FROM settings WHERE key = ?').get('llm_model') as { value: string } | undefined;
  if (llmKey) {
    agent.nlu.initialize(llmKey.value, llmBase?.value, llmModel?.value);
  }

  const app = createApp();

  app.use('/api/chat', createChatRouter(agent));
  app.use('/api/tasks', createTasksRouter(cronScheduler));
  app.use('/api/skills', createSkillsRouter(skillEngine));
  app.use('/api/settings', createSettingsRouter(agent.nlu));
  app.use('/api/notifications', createNotificationsRouter());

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

  process.on('SIGINT', async () => {
    console.log('\n[agent] Shutting down...');
    cronScheduler.stopAll();
    await mcpManager.disconnectAll();
    process.exit(0);
  });
}

main().catch(console.error);
