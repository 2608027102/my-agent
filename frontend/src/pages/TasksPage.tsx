import { useState, useEffect } from 'react';
import { fetchTasks, toggleTask, deleteTask } from '../lib/api';
import TaskCard from '../components/TaskCard';

export default function TasksPage() {
  const [tasks, setTasks] = useState<any[]>([]);

  const load = async () => {
    const data = await fetchTasks();
    setTasks(data);
  };

  useEffect(() => { load(); }, []);

  const handleToggle = async (id: string, enabled: boolean) => {
    await toggleTask(id, !enabled);
    load();
  };

  const handleDelete = async (id: string) => {
    await deleteTask(id);
    load();
  };

  return (
    <div>
      <h2 style={{ marginBottom: 16 }}>Scheduled Tasks</h2>
      {tasks.length === 0 ? (
        <p style={{ color: 'var(--text-secondary)' }}>No tasks yet. Ask the agent to schedule one!</p>
      ) : (
        tasks.map(t => (
          <TaskCard
            key={t.id}
            task={t}
            onToggle={() => handleToggle(t.id, t.enabled)}
            onDelete={() => handleDelete(t.id)}
          />
        ))
      )}
    </div>
  );
}
