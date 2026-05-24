import { Router, Request, Response } from 'express';
import { getDb } from '../db';
import { NLU } from '../agent/nlu';

export function createSettingsRouter(nlu?: NLU): Router {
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

    // Hot-reload LLM config if API key was updated
    if (nlu && entries.some(([k]) => k === 'llm_api_key' || k === 'llm_base_url' || k === 'llm_model')) {
      const apiKey = db.prepare('SELECT value FROM settings WHERE key = ?').get('llm_api_key') as { value: string } | undefined;
      const baseUrl = db.prepare('SELECT value FROM settings WHERE key = ?').get('llm_base_url') as { value: string } | undefined;
      const model = db.prepare('SELECT value FROM settings WHERE key = ?').get('llm_model') as { value: string } | undefined;
      if (apiKey) {
        nlu.initialize(apiKey.value, baseUrl?.value, model?.value);
        console.log('[settings] LLM re-initialized from saved settings');
      }
    }

    res.json({ ok: true });
  });

  return router;
}
