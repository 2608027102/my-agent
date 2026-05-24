export default function SkillCard({ skill }: { skill: { name: string; description: string; type: string } }) {
  return (
    <div style={{ padding: 16, background: 'var(--surface)', borderRadius: 8, border: '1px solid var(--border)', marginBottom: 8 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <strong>{skill.name}</strong>
          <span style={{ marginLeft: 8, fontSize: 12, color: 'var(--text-secondary)' }}>{skill.type}</span>
        </div>
      </div>
      <p style={{ marginTop: 4, fontSize: 13, color: 'var(--text-secondary)' }}>{skill.description}</p>
    </div>
  );
}
