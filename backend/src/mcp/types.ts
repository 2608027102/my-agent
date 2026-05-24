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
