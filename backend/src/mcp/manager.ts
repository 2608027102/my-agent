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

  getAllTools(): (McpToolDefinition & { serverName: string })[] {
    const tools: (McpToolDefinition & { serverName: string })[] = [];
    for (const [, client] of this.clients) {
      tools.push(
        ...client.getTools().map(t => ({
          ...t,
          serverName: client.config.name,
        }))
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
