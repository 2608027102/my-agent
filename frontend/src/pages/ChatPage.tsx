import { useState, useRef, useCallback, useEffect } from 'react';
import MessageList from '../components/MessageList';
import MessageInput from '../components/MessageInput';
import { createChatStream } from '../lib/api';

interface Message {
  role: 'user' | 'assistant';
  content: string;
  thinking?: string;
}

interface SessionMeta {
  id: string;
  preview: string;
  updatedAt: string;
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
  try { localStorage.setItem('chat_sessions', JSON.stringify(sessions)); } catch {}
}

interface SessionMetaStore {
  [id: string]: { createdAt: string; updatedAt: string };
}

function loadMeta(): SessionMetaStore {
  try { return JSON.parse(localStorage.getItem('session_meta') || '{}'); } catch { return {}; }
}

function saveMeta(meta: SessionMetaStore) {
  try { localStorage.setItem('session_meta', JSON.stringify(meta)); } catch {}
}

function touchMeta(id: string) {
  const meta = loadMeta();
  const now = new Date().toISOString();
  if (!meta[id]) meta[id] = { createdAt: now, updatedAt: now };
  else meta[id].updatedAt = now;
  saveMeta(meta);
}

function buildSessionList(sessions: Record<string, Message[]>): SessionMeta[] {
  const meta = loadMeta();
  return Object.entries(sessions)
    .map(([id, msgs]) => {
      const userMsg = msgs.find(m => m.role === 'user');
      const preview = userMsg
        ? userMsg.content.slice(0, 50) + (userMsg.content.length > 50 ? '...' : '')
        : '(empty)';
      const t = meta[id]?.updatedAt || '';
      const dateStr = t ? new Date(t).toLocaleString('zh-CN', { month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' }) : '';
      return { id, preview, updatedAt: dateStr || t };
    })
    .sort((a, b) => {
      const ma = meta[a.id]?.updatedAt || '';
      const mb = meta[b.id]?.updatedAt || '';
      return mb.localeCompare(ma);
    });
}

const WELCOME: Message = { role: 'assistant', content: 'Hello! I\'m your AI agent. How can I help you today?' };

export default function ChatPage() {
  const [sessionId, setSessionId] = useState(() => {
    const id = localStorage.getItem('current_session') || generateId();
    localStorage.setItem('current_session', id);
    return id;
  });
  const [messages, setMessages] = useState<Message[]>(() => {
    const sessions = loadSessions();
    const saved = sessions[sessionId];
    return saved && saved.length > 0 ? saved : [WELCOME];
  });
  const [loading, setLoading] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const cancelRef = useRef<(() => void) | null>(null);

  // Persist messages on change
  useEffect(() => {
    const sessions = loadSessions();
    sessions[sessionId] = messages;
    saveSessions(sessions);
    touchMeta(sessionId);
  }, [messages, sessionId]);

  const switchSession = useCallback((id: string) => {
    setSessionId(id);
    localStorage.setItem('current_session', id);
    const sessions = loadSessions();
    const saved = sessions[id];
    setMessages(saved && saved.length > 0 ? saved : [WELCOME]);
    setShowHistory(false);
  }, []);

  const startNewSession = useCallback(() => {
    const id = generateId();
    switchSession(id);
  }, [switchSession]);

  const deleteSession = useCallback((id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const sessions = loadSessions();
    delete sessions[id];
    saveSessions(sessions);
    if (id === sessionId) startNewSession();
    else setShowHistory(false);
  }, [sessionId, startNewSession]);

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
          if (last?.role === 'assistant') {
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
          if (last?.role === 'assistant' && last.content === full) return prev;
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

  const sessions = loadSessions();
  const sessionList = buildSessionList(sessions);

  return (
    <div style={{ display: 'flex', height: '100%', gap: 0 }}>
      {/* Session history sidebar */}
      {showHistory && (
        <div style={{
          width: 280, flexShrink: 0, borderRight: '1px solid var(--border)',
          display: 'flex', flexDirection: 'column', background: 'var(--surface)',
          marginRight: 16, borderRadius: 8, overflow: 'hidden',
        }}>
          <div style={{
            padding: '12px 16px', fontWeight: 600, fontSize: 14,
            borderBottom: '1px solid var(--border)',
            display: 'flex', justifyContent: 'space-between', alignItems: 'center',
          }}>
            Sessions
            <span style={{ fontSize: 12, color: 'var(--text-secondary)' }}>{sessionList.length}</span>
          </div>
          <div style={{ flex: 1, overflow: 'auto', padding: 8 }}>
            {sessionList.map(s => {
              const active = s.id === sessionId;
              return (
                <div
                  key={s.id}
                  onClick={() => switchSession(s.id)}
                  style={{
                    padding: '10px 12px', borderRadius: 6, cursor: 'pointer',
                    marginBottom: 4, position: 'relative',
                    background: active ? '#eef2ff' : 'transparent',
                    border: active ? '1px solid var(--primary)' : '1px solid transparent',
                  }}
                  onMouseEnter={e => { if (!active) (e.currentTarget as HTMLElement).style.background = '#f5f5f5'; }}
                  onMouseLeave={e => { if (!active) (e.currentTarget as HTMLElement).style.background = 'transparent'; }}
                >
                  <div style={{ fontSize: 13, color: 'var(--text)', marginBottom: 4, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {s.preview}
                  </div>
                  <div style={{ fontSize: 11, color: 'var(--text-secondary)' }}>{s.updatedAt}</div>
                  <button
                    onClick={(e) => deleteSession(s.id, e)}
                    title="Delete session"
                    style={{
                      position: 'absolute', top: 6, right: 6,
                      width: 22, height: 22, borderRadius: 4, border: 'none',
                      background: 'transparent', cursor: 'pointer',
                      fontSize: 14, color: 'var(--text-secondary)',
                      display: 'none', lineHeight: '22px', textAlign: 'center',
                    }}
                    className="session-delete-btn"
                  >×</button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Chat area */}
      <div style={{ display: 'flex', flexDirection: 'column', flex: 1, minWidth: 0 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <h2 style={{ margin: 0 }}>Chat</h2>
            {sessionList.length > 0 && (
              <button
                onClick={() => setShowHistory(!showHistory)}
                title="Session history"
                style={{
                  padding: '4px 10px', borderRadius: 6, border: '1px solid var(--border)',
                  background: showHistory ? '#eef2ff' : 'var(--surface)',
                  cursor: 'pointer', fontSize: 12, color: 'var(--text-secondary)',
                }}
              >
                ☰ {sessionList.length}
              </button>
            )}
          </div>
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

      {/* Hover style for delete buttons */}
      <style>{`
        div:hover > .session-delete-btn { display: block !important; }
        .session-delete-btn:hover { background: #fee2e2 !important; color: #ef4444 !important; }
      `}</style>
    </div>
  );
}
