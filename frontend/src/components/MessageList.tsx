import { useState } from 'react';

interface Message {
  role: 'user' | 'assistant';
  content: string;
  thinking?: string;
}

export default function MessageList({ messages }: { messages: Message[] }) {
  return (
    <div style={{ flex: 1, overflow: 'auto', padding: 16 }}>
      {messages.map((m, i) => (
        <MessageBubble key={i} message={m} />
      ))}
    </div>
  );
}

function MessageBubble({ message }: { message: Message }) {
  const [showThinking, setShowThinking] = useState(false);
  const hasThinking = message.role === 'assistant' && message.thinking;

  return (
    <div style={{ marginBottom: 16, display: 'flex', justifyContent: message.role === 'user' ? 'flex-end' : 'flex-start' }}>
      <div style={{ maxWidth: '75%' }}>
        {hasThinking && (
          <div style={{ marginBottom: 6 }}>
            <button
              onClick={() => setShowThinking(!showThinking)}
              style={{
                background: 'none', border: '1px solid #d4d4d8', borderRadius: 6,
                padding: '3px 10px', fontSize: 12, cursor: 'pointer',
                color: '#71717a', display: 'inline-flex', alignItems: 'center', gap: 4,
              }}
            >
              <span style={{ transform: showThinking ? 'rotate(90deg)' : 'none', transition: 'transform 0.15s' }}>▶</span>
              Thinking{showThinking ? '' : ` (${message.thinking?.length} chars)`}
            </button>
            {showThinking && (
              <div style={{
                marginTop: 6, padding: 10, borderRadius: 8,
                background: '#f4f4f5', border: '1px solid #e4e4e7',
                fontSize: 13, color: '#52525b', lineHeight: 1.6,
                fontStyle: 'italic', whiteSpace: 'pre-wrap',
              }}>
                {message.thinking}
              </div>
            )}
          </div>
        )}
        <div style={{
          padding: '10px 16px',
          borderRadius: 12,
          background: message.role === 'user' ? 'var(--primary)' : 'var(--surface)',
          color: message.role === 'user' ? '#fff' : 'var(--text)',
          border: message.role === 'user' ? 'none' : '1px solid var(--border)',
          whiteSpace: 'pre-wrap',
        }}>
          {message.content || (message.role === 'assistant' && !message.thinking ? '...' : '')}
        </div>
      </div>
    </div>
  );
}
