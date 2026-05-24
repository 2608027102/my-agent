import OpenAI from 'openai';
import { getDb } from '../db';

export interface ParsedIntent {
  type: 'chat' | 'call_tool' | 'call_skill' | 'schedule_task' | 'manage_skill';
  action: string;
  params: Record<string, any>;
  raw: string;
}

export class NLU {
  private client: OpenAI | null = null;
  private model: string = 'gpt-4o-mini';

  initialize(apiKey: string, baseURL?: string, model?: string): void {
    this.client = new OpenAI({
      apiKey,
      baseURL: baseURL || 'https://api.openai.com/v1',
    });
    if (model) this.model = model;
  }

  /** Auto-initialize from database if not already initialized */
  tryInitFromDb(): boolean {
    if (this.client) return true;
    try {
      const db = getDb();
      const apiKey = db.prepare('SELECT value FROM settings WHERE key = ?').get('llm_api_key') as { value: string } | undefined;
      if (apiKey) {
        const baseURL = db.prepare('SELECT value FROM settings WHERE key = ?').get('llm_base_url') as { value: string } | undefined;
        const model = db.prepare('SELECT value FROM settings WHERE key = ?').get('llm_model') as { value: string } | undefined;
        this.initialize(apiKey.value, baseURL?.value, model?.value);
        return true;
      }
    } catch { /* DB not available yet */ }
    return false;
  }

  isInitialized(): boolean {
    return this.client !== null;
  }

  async parseIntent(userInput: string, context: string[], availableActions?: string): Promise<ParsedIntent> {
    if (!this.client) {
      this.tryInitFromDb();
    }
    if (!this.client) {
      return this.keywordFallback(userInput);
    }

    let systemPrompt = `You are an AI agent task parser. Parse the user's request into one of these intent types:
- chat: general conversation, no specific tool/skill needed
- call_tool: call an MCP tool (only if the action matches an available tool)
- call_skill: execute a skill (only if the action matches an available skill)
- schedule_task: create a scheduled cron task
- manage_skill: enable/disable/list skills

Respond in JSON format only:
{"type":"...","action":"...","params":{}}`;

    if (availableActions) {
      systemPrompt += `\n\nAvailable actions:\n${availableActions}`;
    }

    const messages: OpenAI.Chat.Completions.ChatCompletionMessageParam[] = [
      { role: 'system', content: systemPrompt },
      ...context.slice(-10).map(msg => ({ role: 'user' as const, content: msg })),
      { role: 'user', content: userInput },
    ];

    try {
      const response = await this.client.chat.completions.create({
        model: this.model,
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
    if (!this.client && !this.tryInitFromDb()) {
      return 'LLM not configured. Please set up your API key in Settings.';
    }

    const response = await this.client!.chat.completions.create({
      model: this.model,
      messages: messages as any,
      stream: false,
    });
    return response.choices[0]?.message?.content || '';
  }

  async chatStream(
    messages: { role: 'user' | 'assistant' | 'system'; content: string }[],
    onChunk: (chunk: string) => void
  ): Promise<string> {
    if (!this.client && !this.tryInitFromDb()) {
      const fallback = 'LLM not configured. Please set up your API key in Settings.';
      onChunk(fallback);
      return fallback;
    }

    const stream = await this.client!.chat.completions.create({
      model: this.model,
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
