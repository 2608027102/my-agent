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
