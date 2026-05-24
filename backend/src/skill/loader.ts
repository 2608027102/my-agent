import fs from 'fs';
import path from 'path';
import { pathToFileURL } from 'url';
import { SkillManifest, Skill } from './types';

// Preserve native ESM import() -- TypeScript CJS target transpiles import() to require()
const dynamicImport = new Function('url', 'return import(url)') as (url: string) => Promise<any>;

export class SkillLoader {
  private cache: Map<string, Skill> = new Map();

  async loadFromDir(dirPath: string): Promise<Skill[]> {
    const skills: Skill[] = [];
    const absPath = path.resolve(dirPath);

    if (!fs.existsSync(absPath)) return skills;

    const entries = fs.readdirSync(absPath, { withFileTypes: true });
    for (const entry of entries) {
      if (entry.isDirectory()) {
        const skillDir = path.join(absPath, entry.name);
        const skill = await this.loadSingle(skillDir);
        if (skill) skills.push(skill);
      }
    }
    return skills;
  }

  async loadSingle(skillDir: string): Promise<Skill | null> {
    const manifestPath = path.join(skillDir, 'skill.json');
    if (!fs.existsSync(manifestPath)) return null;

    const manifest: SkillManifest = JSON.parse(fs.readFileSync(manifestPath, 'utf-8'));
    const handlerPath = path.resolve(skillDir, manifest.handler);
    const handlerModule = await dynamicImport(pathToFileURL(handlerPath).href);

    const skill: Skill = {
      name: manifest.name,
      description: manifest.description,
      triggers: manifest.triggers,
      execute: handlerModule.execute,
    };

    this.cache.set(skill.name, skill);
    return skill;
  }

  get(name: string): Skill | undefined {
    return this.cache.get(name);
  }

  getAll(): Skill[] {
    return Array.from(this.cache.values());
  }

  clear(): void {
    this.cache.clear();
  }
}
