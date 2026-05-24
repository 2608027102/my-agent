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
    onChunk?: (chunk: string) => void,
    onThinking?: (chunk: string) => void
  ): Promise<string> {
    this.context.addMessage(sessionId, { role: 'user', content: userMessage });

    const history = this.context.getHistory(sessionId).map(m => m.content);
    const toolOverview = this.getToolsOverview();
    const intent = await this.nlu.parseIntent(userMessage, history, toolOverview || undefined);

    if (intent.type !== 'chat') {
      if (onThinking && intent.rawLlmResponse) {
        onThinking(intent.rawLlmResponse);
      }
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

    if (toolOverview) {
      messages.unshift({
        role: 'system',
        content: `You are a helpful AI assistant. Available tools:\n${toolOverview}\n\nIf the user asks to use a tool or skill, describe what you can do.`,
      });
    }

    const reply = onChunk
      ? await this.nlu.chatStream(messages, onChunk, onThinking)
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
