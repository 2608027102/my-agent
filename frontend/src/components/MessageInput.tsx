import { useState } from 'react';

interface Props {
  onSend: (text: string) => void;
  disabled?: boolean;
}

export default function MessageInput({ onSend, disabled }: Props) {
  const [text, setText] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim() || disabled) return;
    onSend(text.trim());
    setText('');
  };

  return (
    <form onSubmit={handleSubmit} style={{ display: 'flex', gap: 8, padding: 16, borderTop: '1px solid var(--border)', background: 'var(--surface)' }}>
      <input
        value={text}
        onChange={e => setText(e.target.value)}
        disabled={disabled}
        placeholder="Type a message..."
        style={{ flex: 1, padding: '10px 16px', borderRadius: 8, border: '1px solid var(--border)', fontSize: 14 }}
      />
      <button
        type="submit"
        disabled={disabled || !text.trim()}
        style={{ padding: '10px 20px', borderRadius: 8, border: 'none', background: 'var(--primary)', color: '#fff', cursor: 'pointer', fontWeight: 600 }}
      >
        Send
      </button>
    </form>
  );
}
