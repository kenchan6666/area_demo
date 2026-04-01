type MaterialSpecSectionProps = {
  materialSpecs: Record<string, string>
  onChange: (next: Record<string, string>) => void
}

export function MaterialSpecSection({ materialSpecs, onChange }: MaterialSpecSectionProps) {
  const fields = [
    { key: 'brand', label: '品牌' },
    { key: 'model', label: '型號' },
    { key: 'grade', label: '等級' },
    { key: 'spec', label: '規格' },
  ]

  return (
    <section className="cm-card" aria-label="材料規格區">
      <h3>材料規格</h3>
      <div className="card-grid">
        {fields.map((field) => (
          <label key={field.key} className="cm-field">
            <span>{field.label}</span>
            <input
              value={materialSpecs[field.key] ?? ''}
              onChange={(event) => onChange({ ...materialSpecs, [field.key]: event.target.value })}
              aria-label={field.label}
            />
          </label>
        ))}
      </div>
    </section>
  )
}
