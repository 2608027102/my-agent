import { Router } from 'express';
import { getDb } from '../db';

export function createNotificationsRouter(): Router {
  const router = Router();

  // Get unread notifications
  router.get('/', (_req, res) => {
    const db = getDb();
    const rows = db.prepare(
      'SELECT * FROM notifications WHERE read = 0 ORDER BY created_at DESC LIMIT 50'
    ).all();
    res.json(rows);
  });

  // Mark notification as read
  router.delete('/:id', (req, res) => {
    const db = getDb();
    db.prepare('UPDATE notifications SET read = 1 WHERE id = ?').run(req.params.id);
    res.json({ ok: true });
  });

  // Mark all as read
  router.post('/read-all', (_req, res) => {
    const db = getDb();
    db.prepare('UPDATE notifications SET read = 1 WHERE read = 0').run();
    res.json({ ok: true });
  });

  return router;
}
