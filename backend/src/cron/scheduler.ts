import cron from 'node-cron';
import { v4 as uuid } from 'uuid';
import { getDb } from '../db';
import { CronTaskRow } from '../db/schema';
import { SkillEngine } from '../skill/engine';

interface CreateTaskInput {
  name: string;
  cronExpression: string;
  actionType: 'skill' | 'tool';
  actionName: string;
  actionParams: Record<string, any>;
}

export class CronScheduler {
  private jobs: Map<string, cron.ScheduledTask> = new Map();
  private skillEngine: SkillEngine;

  constructor(skillEngine: SkillEngine) {
    this.skillEngine = skillEngine;
  }

  async initialize(): Promise<void> {
    const db = getDb();
    const rows = db.prepare('SELECT * FROM cron_tasks WHERE enabled = 1').all() as CronTaskRow[];
    for (const row of rows) {
      this.scheduleFromRow(row);
    }
  }

  async createTask(input: CreateTaskInput): Promise<CronTaskRow> {
    const id = uuid();
    const db = getDb();
    const row: CronTaskRow = {
      id,
      name: input.name,
      cron_expression: input.cronExpression,
      action_type: input.actionType,
      action_name: input.actionName,
      action_params: JSON.stringify(input.actionParams),
      enabled: 1,
      last_run_at: null,
      last_result: null,
      created_at: new Date().toISOString(),
    };

    db.prepare(`
      INSERT INTO cron_tasks (id, name, cron_expression, action_type, action_name, action_params, enabled, created_at)
      VALUES (@id, @name, @cron_expression, @action_type, @action_name, @action_params, @enabled, @created_at)
    `).run(row);

    this.scheduleFromRow(row);
    return row;
  }

  private scheduleFromRow(row: CronTaskRow): void {
    if (!cron.validate(row.cron_expression)) {
      console.error(`[cron] Invalid expression: ${row.cron_expression}`);
      return;
    }

    const task = cron.schedule(row.cron_expression, async () => {
      console.log(`[cron] Running task: ${row.name}`);
      try {
        let output = '';
        if (row.action_type === 'skill') {
          const rawParams = JSON.parse(row.action_params || '{}');
          const params = await this.resolveSkillRefs(rawParams);
          const result = await this.skillEngine.execute(row.action_name, params, {
            mcpManager: null,
            llm: null,
            logger: console,
          });
          output = result.output;
        }

        const db = getDb();
        db.prepare("UPDATE cron_tasks SET last_run_at = datetime('now'), last_result = ? WHERE id = ?")
          .run(output, row.id);
      } catch (err: any) {
        console.error(`[cron] Task failed: ${row.name}`, err.message);
        const db = getDb();
        db.prepare("UPDATE cron_tasks SET last_run_at = datetime('now'), last_result = ? WHERE id = ?")
          .run(`Error: ${err.message}`, row.id);
      }
    });

    this.jobs.set(row.id, task);
  }

  async toggleTask(id: string, enabled: boolean): Promise<void> {
    const db = getDb();
    db.prepare('UPDATE cron_tasks SET enabled = ? WHERE id = ?').run(enabled ? 1 : 0, id);

    if (enabled) {
      const row = db.prepare('SELECT * FROM cron_tasks WHERE id = ?').get(id) as CronTaskRow | undefined;
      if (row) this.scheduleFromRow(row);
    } else {
      const job = this.jobs.get(id);
      if (job) {
        job.stop();
        this.jobs.delete(id);
      }
    }
  }

  async deleteTask(id: string): Promise<void> {
    const job = this.jobs.get(id);
    if (job) {
      job.stop();
      this.jobs.delete(id);
    }
    const db = getDb();
    db.prepare('DELETE FROM cron_tasks WHERE id = ?').run(id);
  }

  getAllTasks(): CronTaskRow[] {
    const db = getDb();
    return db.prepare('SELECT * FROM cron_tasks ORDER BY created_at DESC').all() as CronTaskRow[];
  }

  /** Resolve {"$skill":"name","params":{}} references in params by executing those skills */
  private async resolveSkillRefs(params: Record<string, any>): Promise<Record<string, any>> {
    const resolved: Record<string, any> = {};
    for (const [key, value] of Object.entries(params)) {
      if (value && typeof value === 'object' && !Array.isArray(value) && value.$skill) {
        const result = await this.skillEngine.execute(value.$skill, value.params || {}, {
          mcpManager: null,
          llm: null,
          logger: console,
        });
        resolved[key] = result.output;
      } else if (value && typeof value === 'object' && !Array.isArray(value)) {
        resolved[key] = await this.resolveSkillRefs(value);
      } else {
        resolved[key] = value;
      }
    }
    return resolved;
  }

  stopAll(): void {
    for (const [, job] of this.jobs) {
      job.stop();
    }
    this.jobs.clear();
  }
}
