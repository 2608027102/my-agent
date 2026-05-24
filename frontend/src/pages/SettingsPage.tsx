import { useState, useEffect } from 'react';
import { fetchSettings, updateSettings } from '../lib/api';

export default function SettingsPage() {
  const [settings, setSettings] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    fetchSettings().then(setSettings);
  }, []);

  const handleSave = async () => {
    setSaving(true);
    await updateSettings(settings);
    setSaved(true);
    setSaving(false);
    setTimeout(() => setSaved(false), 2000);
  };

  const set = (key: string, value: string) => setSettings(prev => ({ ...prev, [key]: value }));

  return (
    <div>
      <h2 style={{ marginBottom: 16 }}>Settings</h2>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 16, maxWidth: 500 }}>
        <div>
          <label style={{ display: 'block', marginBottom: 4, fontWeight: 600, fontSize: 14 }}>LLM API Key</label>
          <input
            type="password"
            value={settings.llm_api_key || ''}
            onChange={e => set('llm_api_key', e.target.value)}
            placeholder="sk-..."
            style={{ width: '100%', padding: '10px 12px', borderRadius: 8, border: '1px solid var(--border)', fontSize: 14 }}
          />
        </div>

        <div>
          <label style={{ display: 'block', marginBottom: 4, fontWeight: 600, fontSize: 14 }}>LLM Model</label>
          <input
            value={settings.llm_model || ''}
            onChange={e => set('llm_model', e.target.value)}
            placeholder="gpt-4o-mini"
            style={{ width: '100%', padding: '10px 12px', borderRadius: 8, border: '1px solid var(--border)', fontSize: 14 }}
          />
        </div>

        <div>
          <label style={{ display: 'block', marginBottom: 4, fontWeight: 600, fontSize: 14 }}>LLM Base URL</label>
          <input
            value={settings.llm_base_url || ''}
            onChange={e => set('llm_base_url', e.target.value)}
            placeholder="https://api.openai.com/v1 (or custom endpoint)"
            style={{ width: '100%', padding: '10px 12px', borderRadius: 8, border: '1px solid var(--border)', fontSize: 14 }}
          />
        </div>

        <div>
          <label style={{ display: 'block', marginBottom: 4, fontWeight: 600, fontSize: 14 }}>
            Toast Duration (seconds)
          </label>
          <input
            type="number" min="0" max="60" step="1"
            value={localStorage.getItem('toast_duration') || '3'}
            onChange={e => {
              localStorage.setItem('toast_duration', e.target.value);
              setSettings(prev => ({ ...prev }));
            }}
            placeholder="3"
            style={{ width: '100%', padding: '10px 12px', borderRadius: 8, border: '1px solid var(--border)', fontSize: 14 }}
          />
          <p style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 4 }}>
            Set to 0 to disable auto-close.
          </p>
        </div>

        <div>
          <label style={{ display: 'block', marginBottom: 4, fontWeight: 600, fontSize: 14 }}>
            MCP Servers (JSON array)
          </label>
          <textarea
            value={settings.mcp_servers || ''}
            onChange={e => set('mcp_servers', e.target.value)}
            placeholder='[{"name":"fs","transport":"stdio","command":"npx","args":["-y","@modelcontextprotocol/server-filesystem","."]}]'
            rows={6}
            style={{ width: '100%', padding: '10px 12px', borderRadius: 8, border: '1px solid var(--border)', fontSize: 14, fontFamily: 'monospace' }}
          />
        </div>

        <button
          onClick={handleSave}
          disabled={saving}
          style={{ padding: '12px 24px', borderRadius: 8, border: 'none', background: 'var(--primary)', color: '#fff', cursor: 'pointer', fontWeight: 600, alignSelf: 'flex-start' }}
        >
          {saving ? 'Saving...' : saved ? 'Saved!' : 'Save Settings'}
        </button>

        <p style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
          LLM key takes effect immediately. MCP server changes require a server restart.
        </p>
      </div>
    </div>
  );
}
