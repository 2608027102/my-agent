import Database from 'better-sqlite3';

export function runMigrations(db: Database.Database): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS settings (
      key   TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS cron_tasks (
      id             TEXT PRIMARY KEY,
      name           TEXT NOT NULL,
      cron_expression TEXT NOT NULL,
      action_type    TEXT NOT NULL CHECK(action_type IN ('skill','tool')),
      action_name    TEXT NOT NULL,
      action_params  TEXT NOT NULL DEFAULT '{}',
      enabled        INTEGER NOT NULL DEFAULT 1,
      last_run_at    TEXT,
      last_result    TEXT,
      created_at     TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS execution_logs (
      id         TEXT PRIMARY KEY,
      type       TEXT NOT NULL CHECK(type IN ('chat','cron','skill','tool')),
      input      TEXT NOT NULL,
      output     TEXT NOT NULL DEFAULT '',
      status     TEXT NOT NULL CHECK(status IN ('success','error')),
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS skills (
      id         TEXT PRIMARY KEY,
      name       TEXT NOT NULL UNIQUE,
      path       TEXT NOT NULL,
      enabled    INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS notifications (
      id         TEXT PRIMARY KEY,
      title      TEXT NOT NULL,
      message    TEXT NOT NULL,
      read       INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
  `);
}
