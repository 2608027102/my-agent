import { SkillResult, SkillContext } from '../../backend/src/skill/types';

export async function execute(params: Record<string, any>, _context: SkillContext): Promise<SkillResult> {
  return {
    success: true,
    output: params.message || 'Nothing to echo.',
  };
}
