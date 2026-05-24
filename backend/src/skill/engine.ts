import { SkillLoader } from './loader';
import { Skill, SkillContext, SkillResult } from './types';
import path from 'path';

export class SkillEngine {
  private loader: SkillLoader;
  private builtInSkillsDir: string;
  private externalDirs: string[] = [];

  constructor(builtInSkillsDir: string) {
    this.loader = new SkillLoader();
    this.builtInSkillsDir = builtInSkillsDir;
  }

  async initialize(): Promise<void> {
    this.loader.clear();
    await this.loader.loadFromDir(this.builtInSkillsDir);
    for (const dir of this.externalDirs) {
      await this.loader.loadFromDir(dir);
    }
  }

  async addExternalDir(dirPath: string): Promise<void> {
    this.externalDirs.push(dirPath);
    await this.loader.loadFromDir(dirPath);
  }

  getSkill(name: string): Skill | undefined {
    return this.loader.get(name);
  }

  getAllSkills(): Skill[] {
    return this.loader.getAll();
  }

  async execute(name: string, params: Record<string, any>, context: SkillContext): Promise<SkillResult> {
    const skill = this.loader.get(name);
    if (!skill) {
      return { success: false, output: `Skill "${name}" not found` };
    }
    try {
      return await skill.execute(params, context);
    } catch (err: any) {
      return { success: false, output: `Skill "${name}" error: ${err.message}` };
    }
  }

  findSkillByTrigger(text: string): { skill: Skill; confidence: number } | null {
    const lower = text.toLowerCase();
    let best: { skill: Skill; confidence: number } | null = null;

    for (const skill of this.loader.getAll()) {
      for (const trigger of skill.triggers) {
        if (lower.includes(trigger.toLowerCase())) {
          const confidence = trigger.length / text.length;
          if (!best || confidence > best.confidence) {
            best = { skill, confidence };
          }
        }
      }
    }
    return best;
  }
}
