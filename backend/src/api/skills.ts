import { Router, Request, Response } from 'express';
import { SkillEngine } from '../skill/engine';
import { getDb } from '../db';
import { v4 as uuid } from 'uuid';

export function createSkillsRouter(skillEngine: SkillEngine): Router {
  const router = Router();

  router.get('/', (_req: Request, res: Response) => {
    const skills = skillEngine.getAllSkills();
    const db = getDb();
    const registered = db.prepare('SELECT * FROM skills').all();
    res.json({
      builtIn: skills.map(s => ({ name: s.name, description: s.description, type: 'builtin' })),
      external: registered,
    });
  });

  router.post('/register', async (req: Request, res: Response) => {
    const { path: skillPath } = req.body;
    if (!skillPath) return res.status(400).json({ error: 'path is required' });
    try {
      await skillEngine.addExternalDir(skillPath);
      const db = getDb();
      const name = skillPath.split('/').pop() || skillPath;
      db.prepare('INSERT OR REPLACE INTO skills (id, name, path, enabled) VALUES (?, ?, ?, 1)')
        .run(uuid(), name, skillPath);
      res.status(201).json({ ok: true });
    } catch (err: any) {
      res.status(400).json({ error: err.message });
    }
  });

  return router;
}
