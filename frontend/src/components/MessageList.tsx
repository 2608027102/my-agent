interface Message {
  role: 'user' | 'assistant';
  content: string;
}

export default function MessageList({ messages }: { messages: Message[] }) {
  return (
    <div style={{ flex: 1, overflow: 'auto', padding: 16 }}>
      {messages.map((m, i) => (
        <div key={i} style={{ marginBottom: 16, display: 'flex', justifyContent: m.role === 'user' ? 'flex-end' : 'flex-start' }}>
          <div style={{
            maxWidth: '70%',
            padding: '10px 16px',
            borderRadius: 12,
            background: m.role === 'user' ? 'var(--primary)' : 'var(--surface)',
            color: m.role === 'user' ? '#fff' : 'var(--text)',
            border: m.role === 'user' ? 'none' : '1px solid var(--border)',
            whiteSpace: 'pre-wrap',
          }}>
            {m.content}
          </div>
        </div>
      ))}
    </div>
  );
}
