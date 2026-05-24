import { ParsedIntent } from './nlu';
import { McpManager } from '../mcp/manager';
import { SkillEngine } from '../skill/engine';
import { CronScheduler } from '../cron/scheduler';
import { getDb } from '../db';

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
      db: getDb(),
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
      return { output: `Task scheduled: "${task.name}" (${task.cron_expression})`, data: task };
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
