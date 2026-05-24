import { Router, Request, Response } from 'express';
import { getDb } from '../db';

export function createSettingsRouter(): Router {
  const router = Router();

  router.get('/', (_req: Request, res: Response) => {
    const db = getDb();
    const rows = db.prepare('SELECT * FROM settings').all() as { key: string; value: string }[];
    const settings: Record<string, string> = {};
    for (const row of rows) {
      settings[row.key] = row.value;
    }
    res.json(settings);
  });

  router.put('/', (req: Request, res: Response) => {
    const db = getDb();
    const upsert = db.prepare('INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)');
    const transaction = db.transaction((entries: [string, string][]) => {
      for (const [key, value] of entries) {
        upsert.run(key, value);
      }
    });

    const entries = Object.entries(req.body) as [string, string][];
    transaction(entries);
    res.json({ ok: true });
  });

  return router;
}
