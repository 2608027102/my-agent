import { useEffect, useState, useCallback } from 'react';

interface Notification {
  id: string;
  title: string;
  message: string;
  created_at: string;
}

const containerStyle: React.CSSProperties = {
  position: 'fixed',
  top: 16,
  right: 16,
  zIndex: 9999,
  display: 'flex',
  flexDirection: 'column',
  gap: 8,
  maxWidth: 360,
};

const toastStyle: React.CSSProperties = {
  background: '#1a1a2e',
  color: '#fff',
  padding: '12px 16px',
  borderRadius: 10,
  boxShadow: '0 4px 20px rgba(0,0,0,0.25)',
  display: 'flex',
  justifyContent: 'space-between',
  alignItems: 'flex-start',
  gap: 8,
  animation: 'slideIn 0.3s ease',
};

function getToastDuration(): number {
  try {
    return parseInt(localStorage.getItem('toast_duration') || '3', 10) * 1000;
  } catch { return 3000; }
}

export default function Toast() {
  const [notifications, setNotifications] = useState<Notification[]>([]);

  const dismiss = useCallback((id: string) => {
    setNotifications(prev => prev.filter(n => n.id !== id));
    fetch(`/api/notifications/${id}`, { method: 'DELETE' }).catch(() => {});
  }, []);

  // Auto-dismiss after configured duration
  useEffect(() => {
    if (notifications.length === 0) return;
    const duration = getToastDuration();
    if (duration <= 0) return;
    const newest = notifications[0];
    const timer = setTimeout(() => dismiss(newest.id), duration);
    return () => clearTimeout(timer);
  }, [notifications, dismiss]);

  useEffect(() => {
    let mounted = true;
    const poll = () => {
      fetch('/api/notifications')
        .then(r => r.json())
        .then((list: Notification[]) => {
          if (!mounted) return;
          setNotifications(prev => {
            const existing = new Set(prev.map(n => n.id));
            const newOnes = list.filter(n => !existing.has(n.id));
            return [...newOnes, ...prev].slice(0, 10);
          });
        })
        .catch(() => {});
    };
    poll();
    const interval = setInterval(poll, 3000);
    return () => { mounted = false; clearInterval(interval); };
  }, []);

  if (notifications.length === 0) return null;

  return (
    <>
      <style>{`
        @keyframes slideIn {
          from { transform: translateX(100%); opacity: 0; }
          to { transform: translateX(0); opacity: 1; }
        }
      `}</style>
      <div style={containerStyle}>
        {notifications.map(n => (
          <div key={n.id} style={toastStyle}>
            <div>
              <div style={{ fontWeight: 600, fontSize: 14, marginBottom: 2 }}>{n.title}</div>
              <div style={{ fontSize: 13, opacity: 0.85 }}>{n.message}</div>
            </div>
            <button
              onClick={() => dismiss(n.id)}
              style={{
                background: 'none', border: 'none', color: '#fff',
                cursor: 'pointer', opacity: 0.6, fontSize: 18, flexShrink: 0,
              }}
            >
              ×
            </button>
          </div>
        ))}
      </div>
    </>
  );
}
