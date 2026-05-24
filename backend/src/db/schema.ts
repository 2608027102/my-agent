export interface CronTaskRow {
  id: string;
  name: string;
  cron_expression: string;
  action_type: 'skill' | 'tool';
  action_name: string;
  action_params: string; // JSON string
  enabled: number; // 0 | 1
  last_run_at: string | null;
  last_result: string | null;
  created_at: string;
}

export interface ExecutionLogRow {
  id: string;
  type: 'chat' | 'cron' | 'skill' | 'tool';
  input: string;
  output: string;
  status: 'success' | 'error';
  created_at: string;
}

export interface SettingRow {
  key: string;
  value: string;
}

export interface SkillRow {
  id: string;
  name: string;
  path: string;
  enabled: number;
  created_at: string;
}
