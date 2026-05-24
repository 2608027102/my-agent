import { SkillResult, SkillContext } from '../../backend/src/skill/types';

export async function execute(params: Record<string, any>, _context: SkillContext): Promise<SkillResult> {
  const name = params.name || 'friend';
  return {
    success: true,
    output: `Hello, ${name}! I'm your AI agent. How can I help you today?`,
  };
}
