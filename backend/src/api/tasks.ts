import { Router, Request, Response } from 'express';
import { CronScheduler } from '../cron/scheduler';
import { getDb } from '../db';

export function createTasksRouter(scheduler: CronScheduler): Router {
  const router = Router();

  router.get('/', (_req: Request, res: Response) => {
    const tasks = scheduler.getAllTasks();
    res.json(tasks);
  });

  router.post('/', async (req: Request, res: Response) => {
    try {
      const task = await scheduler.createTask(req.body);
      res.status(201).json(task);
    } catch (err: any) {
      res.status(400).json({ error: err.message });
    }
  });

  router.patch('/:id/toggle', async (req: Request, res: Response) => {
    const enabled = req.body.enabled === true;
    await scheduler.toggleTask(req.params.id, enabled);
    res.json({ ok: true });
  });

  router.delete('/:id', async (req: Request, res: Response) => {
    await scheduler.deleteTask(req.params.id);
    res.json({ ok: true });
  });

  router.get('/logs', (_req: Request, res: Response) => {
    const db = getDb();
    const logs = db.prepare('SELECT * FROM execution_logs ORDER BY created_at DESC LIMIT 100').all();
    res.json(logs);
  });

  return router;
}
