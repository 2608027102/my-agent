import { McpServerConfig, McpToolDefinition, McpToolCallResult } from './types';

// Preserve native ESM import() by wrapping it -- TypeScript CJS target would transpile
// import() expressions to require(), which cannot load ESM-only MCP SDK on Node 22.
const dynamicImport = new Function('url', 'return import(url)') as (url: string) => Promise<any>;

let mcpSdk: any = null;

async function getMcpSdk() {
  if (!mcpSdk) {
    mcpSdk = await dynamicImport('@modelcontextprotocol/sdk/client/index.js');
  }
  return mcpSdk;
}

async function getStdioTransport() {
  return await dynamicImport('@modelcontextprotocol/sdk/client/stdio.js');
}

async function getSseTransport() {
  return await dynamicImport('@modelcontextprotocol/sdk/client/sse.js');
}

export class McpClient {
  private client: any;
  private transport?: any;
  private toolsCache: McpToolDefinition[] = [];
  public connected = false;

  constructor(public config: McpServerConfig) {}

  async connect(): Promise<void> {
    if (this.transport) {
      await this.disconnect();
    }

    const { Client } = await getMcpSdk();
    this.client = new Client(
      { name: 'my-agent', version: '0.1.0' },
      { capabilities: {} }
    );

    if (this.config.transport === 'stdio' && this.config.command) {
      const { StdioClientTransport } = await getStdioTransport();
      this.transport = new StdioClientTransport({
        command: this.config.command,
        args: this.config.args,
      });
    } else if (this.config.transport === 'sse' && this.config.url) {
      const { SSEClientTransport } = await getSseTransport();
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
    this.toolsCache = result.tools.map((t: any) => ({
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
    if (this.connected && this.client) {
      await this.client.close();
      this.connected = false;
      this.toolsCache = [];
    }
  }
}
