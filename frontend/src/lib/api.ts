const BASE = '/api';

export async function fetchSettings(): Promise<Record<string, string>> {
  const res = await fetch(`${BASE}/settings`);
  return res.json();
}

export async function updateSettings(settings: Record<string, string>): Promise<void> {
  await fetch(`${BASE}/settings`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(settings),
  });
}

export async function fetchTasks(): Promise<any[]> {
  const res = await fetch(`${BASE}/tasks`);
  return res.json();
}

export async function createTask(task: any): Promise<any> {
  const res = await fetch(`${BASE}/tasks`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(task),
  });
  return res.json();
}

export async function toggleTask(id: string, enabled: boolean): Promise<void> {
  await fetch(`${BASE}/tasks/${id}/toggle`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ enabled }),
  });
}

export async function deleteTask(id: string): Promise<void> {
  await fetch(`${BASE}/tasks/${id}`, { method: 'DELETE' });
}

export async function fetchSkills(): Promise<any> {
  const res = await fetch(`${BASE}/skills`);
  return res.json();
}

export async function registerSkill(path: string): Promise<void> {
  await fetch(`${BASE}/skills/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ path }),
  });
}

export async function sendChatSync(message: string, sessionId = 'default'): Promise<string> {
  const res = await fetch(`${BASE}/chat/sync`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ message, sessionId }),
  });
  const data = await res.json();
  return data.reply;
}

export function createChatStream(
  message: string,
  sessionId: string,
  onToken: (token: string) => void,
  onDone: (full: string) => void,
  onError: (err: string) => void,
  onThinking?: (token: string) => void
): () => void {
  const controller = new AbortController();

  fetch(`${BASE}/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ message, sessionId }),
    signal: controller.signal,
  }).then(async (response) => {
    const reader = response.body?.getReader();
    if (!reader) return;

    const decoder = new TextDecoder();
    let buffer = '';

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split('\n');
      buffer = lines.pop() || '';

      for (const line of lines) {
        if (line.startsWith('data: ')) {
          try {
            const data = JSON.parse(line.slice(6));
            if (data.type === 'token') onToken(data.content);
            else if (data.type === 'thinking' && onThinking) onThinking(data.content);
            else if (data.type === 'done') onDone(data.content);
            else if (data.type === 'error') onError(data.content);
          } catch {}
        }
      }
    }
  }).catch((err) => {
    if (err.name !== 'AbortError') onError(err.message);
  });

  return () => controller.abort();
}
