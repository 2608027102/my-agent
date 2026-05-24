import { useState, useRef, useCallback, useEffect } from 'react';
import MessageList from '../components/MessageList';
import MessageInput from '../components/MessageInput';
import { createChatStream } from '../lib/api';

interface Message {
  role: 'user' | 'assistant';
  content: string;
  thinking?: string;
}

function generateId(): string {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
}

function loadSessions(): Record<string, Message[]> {
  try {
    return JSON.parse(localStorage.getItem('chat_sessions') || '{}');
  } catch { return {}; }
}

function saveSessions(sessions: Record<string, Message[]>) {
  try {
    localStorage.setItem('chat_sessions', JSON.stringify(sessions));
  } catch { /* quota exceeded */ }
}

export default function ChatPage() {
  const [sessionId, setSessionId] = useState(() => {
    const id = localStorage.getItem('current_session') || generateId();
    localStorage.setItem('current_session', id);
    return id;
  });
  const [messages, setMessages] = useState<Message[]>(() => {
    const sessions = loadSessions();
    const saved = sessions[sessionId];
    if (saved && saved.length > 0) return saved;
    return [{ role: 'assistant', content: 'Hello! I\'m your AI agent. How can I help you today?' }];
  });
  const [loading, setLoading] = useState(false);
  const cancelRef = useRef<(() => void) | null>(null);

  // Persist messages to localStorage on change
  useEffect(() => {
    const sessions = loadSessions();
    sessions[sessionId] = messages;
    saveSessions(sessions);
  }, [messages, sessionId]);

  const startNewSession = useCallback(() => {
    const id = generateId();
    setSessionId(id);
    localStorage.setItem('current_session', id);
    setMessages([{ role: 'assistant', content: 'Hello! I\'m your AI agent. How can I help you today?' }]);
  }, []);

  const handleSend = useCallback((text: string) => {
    setMessages(prev => [...prev, { role: 'user', content: text }]);
    setLoading(true);

    let thinkingBuf = '';

    const cancel = createChatStream(
      text,
      sessionId,
      (token) => {
        setMessages(prev => {
          const last = prev[prev.length - 1];
          if (last?.role === 'assistant' && !last.thinking) {
            const updated = [...prev];
            updated[updated.length - 1] = { ...last, content: last.content + token };
            return updated;
          }
          return [...prev, { role: 'assistant', content: token }];
        });
      },
      (full) => {
        setMessages(prev => {
          const last = prev[prev.length - 1];
          if (last?.role === 'assistant' && !last.thinking) return prev;
          return [...prev, { role: 'assistant', content: full }];
        });
        setLoading(false);
      },
      (err) => {
        setMessages(prev => [...prev, { role: 'assistant', content: `Error: ${err}` }]);
        setLoading(false);
      },
      (token) => {
        thinkingBuf += token;
        setMessages(prev => {
          const last = prev[prev.length - 1];
          if (last?.role === 'assistant') {
            const updated = [...prev];
            updated[updated.length - 1] = { ...last, thinking: thinkingBuf };
            return updated;
          }
          return [...prev, { role: 'assistant', content: '', thinking: thinkingBuf }];
        });
      }
    );

    cancelRef.current = cancel;
  }, [sessionId]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
        <h2 style={{ margin: 0 }}>Chat</h2>
        <button
          onClick={startNewSession}
          title="New session"
          style={{
            width: 36, height: 36, borderRadius: 8, border: '1px solid var(--border)',
            background: 'var(--surface)', cursor: 'pointer', fontSize: 22,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            color: 'var(--primary)', fontWeight: 700,
          }}
        >
          +
        </button>
      </div>
      <MessageList messages={messages} />
      <MessageInput onSend={handleSend} disabled={loading} />
    </div>
  );
}
