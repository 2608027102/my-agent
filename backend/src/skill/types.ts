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
  db: any;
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
