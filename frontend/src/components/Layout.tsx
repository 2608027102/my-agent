import { NavLink } from 'react-router-dom';

const links = [
  { to: '/chat', label: 'Chat', icon: '\u{1F4AC}' },
  { to: '/tasks', label: 'Tasks', icon: '⏰' },
  { to: '/skills', label: 'Skills', icon: '🧩' },
  { to: '/settings', label: 'Settings', icon: '⚙️' },
];

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <div style={{ display: 'flex', height: '100vh' }}>
      <nav style={{ width: 200, background: 'var(--surface)', borderRight: '1px solid var(--border)', padding: 16 }}>
        <h1 style={{ fontSize: 18, marginBottom: 24, color: 'var(--primary)' }}>AI Agent</h1>
        {links.map(l => (
          <NavLink
            key={l.to}
            to={l.to}
            style={({ isActive }) => ({
              display: 'block',
              padding: '10px 12px',
              marginBottom: 4,
              borderRadius: 8,
              textDecoration: 'none',
              color: isActive ? 'var(--primary)' : 'var(--text)',
              background: isActive ? '#eef2ff' : 'transparent',
              fontWeight: isActive ? 600 : 400,
            })}
          >
            {l.icon} {l.label}
          </NavLink>
        ))}
      </nav>
      <main style={{ flex: 1, padding: 24, overflow: 'auto' }}>{children}</main>
    </div>
  );
}
