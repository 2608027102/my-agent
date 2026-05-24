import { useState, useRef, useCallback } from 'react';
import MessageList from '../components/MessageList';
import MessageInput from '../components/MessageInput';
import { createChatStream } from '../lib/api';

interface Message {
  role: 'user' | 'assistant';
  content: string;
}

export default function ChatPage() {
  const [messages, setMessages] = useState<Message[]>([
    { role: 'assistant', content: 'Hello! I\'m your AI agent. How can I help you today?' },
  ]);
  const [loading, setLoading] = useState(false);
  const cancelRef = useRef<(() => void) | null>(null);

  const handleSend = useCallback((text: string) => {
    setMessages(prev => [...prev, { role: 'user', content: text }]);
    setLoading(true);

    const cancel = createChatStream(
      text,
      'default',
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
          if (last?.role === 'assistant') return prev;
          return [...prev, { role: 'assistant', content: full }];
        });
        setLoading(false);
      },
      (err) => {
        setMessages(prev => [...prev, { role: 'assistant', content: `Error: ${err}` }]);
        setLoading(false);
      }
    );

    cancelRef.current = cancel;
  }, []);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      <h2 style={{ marginBottom: 16 }}>Chat</h2>
      <MessageList messages={messages} />
      <MessageInput onSend={handleSend} disabled={loading} />
    </div>
  );
}
