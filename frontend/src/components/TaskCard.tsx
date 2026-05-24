interface Task {
  id: string;
  name: string;
  cron_expression: string;
  action_type: string;
  action_name: string;
  enabled: number;
  last_run_at: string | null;
  last_result: string | null;
}

export default function TaskCard({ task, onToggle, onDelete }: { task: Task; onToggle: () => void; onDelete: () => void }) {
  return (
    <div style={{ padding: 16, background: 'var(--surface)', borderRadius: 8, border: '1px solid var(--border)', marginBottom: 8 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <strong>{task.name}</strong>
          <span style={{ marginLeft: 8, color: 'var(--text-secondary)', fontSize: 13 }}>{task.cron_expression}</span>
          <span style={{ marginLeft: 8, fontSize: 13, color: 'var(--text-secondary)' }}>
            &rarr; {task.action_type}: {task.action_name}
          </span>
        </div>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          <span style={{ color: task.enabled ? 'var(--success)' : 'var(--text-secondary)', fontSize: 13 }}>
            {task.enabled ? 'Active' : 'Paused'}
          </span>
          <button onClick={onToggle} style={{ padding: '4px 12px', borderRadius: 4, border: '1px solid var(--border)', cursor: 'pointer' }}>
            {task.enabled ? 'Pause' : 'Activate'}
          </button>
          <button onClick={onDelete} style={{ padding: '4px 12px', borderRadius: 4, border: '1px solid var(--danger)', color: 'var(--danger)', cursor: 'pointer' }}>
            Delete
          </button>
        </div>
      </div>
      {task.last_run_at && (
        <div style={{ marginTop: 8, fontSize: 12, color: 'var(--text-secondary)' }}>
          Last run: {task.last_run_at} | Result: {task.last_result || 'N/A'}
        </div>
      )}
    </div>
  );
}
