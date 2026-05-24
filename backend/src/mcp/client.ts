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
      await this.disconnect();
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
