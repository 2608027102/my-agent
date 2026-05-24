import { useState, useEffect } from 'react';
import { fetchSkills, registerSkill } from '../lib/api';
import SkillCard from '../components/SkillCard';

export default function SkillsPage() {
  const [skills, setSkills] = useState<{ builtIn: any[]; external: any[] }>({ builtIn: [], external: [] });
  const [path, setPath] = useState('');

  const load = async () => {
    const data = await fetchSkills();
    setSkills(data);
  };

  useEffect(() => { load(); }, []);

  const handleRegister = async () => {
    if (!path.trim()) return;
    await registerSkill(path.trim());
    setPath('');
    load();
  };

  return (
    <div>
      <h2 style={{ marginBottom: 16 }}>Skills</h2>

      <div style={{ marginBottom: 24, display: 'flex', gap: 8 }}>
        <input
          value={path}
          onChange={e => setPath(e.target.value)}
          placeholder="Path to external skill directory..."
          style={{ flex: 1, padding: '8px 12px', borderRadius: 8, border: '1px solid var(--border)', fontSize: 14 }}
        />
        <button onClick={handleRegister} style={{ padding: '8px 16px', borderRadius: 8, border: 'none', background: 'var(--primary)', color: '#fff', cursor: 'pointer' }}>
          Register
        </button>
      </div>

      <h3 style={{ marginBottom: 8, fontSize: 14, color: 'var(--text-secondary)' }}>Built-in Skills</h3>
      {skills.builtIn.map(s => <SkillCard key={s.name} skill={s} />)}

      {skills.external.length > 0 && (
        <>
          <h3 style={{ margin: '16 0 8', fontSize: 14, color: 'var(--text-secondary)' }}>External Skills</h3>
          {skills.external.map((s: any) => <SkillCard key={s.id} skill={s} />)}
        </>
      )}
    </div>
  );
}
