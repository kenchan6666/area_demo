import { useState } from 'react'
import type { FormEvent } from 'react'

type Props = {
  onCreate: (payload: {
    room: string
    category: string
    description: string
    severity: 'minor' | 'major'
    repairDeadline: string
    assigneeId: string
    media: Array<{ mediaType: 'photo' | 'video'; uri: string; capturedAt: string }>
  }) => Promise<void>
}

export function DefectCreateForm({ onCreate }: Props) {
  const [room, setRoom] = useState('Living Room')
  const [category, setCategory] = useState('painting')
  const [description, setDescription] = useState('')
  const [severity, setSeverity] = useState<'minor' | 'major'>('minor')
  const [repairDeadline, setRepairDeadline] = useState('2026-04-10')
  const [error, setError] = useState<string | null>(null)

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setError(null)
    try {
      await onCreate({
        room,
        category,
        description,
        severity,
        repairDeadline,
        assigneeId: 'contractor-001',
        media: [{ mediaType: 'photo', uri: 'mock://new-defect-photo.jpg', capturedAt: new Date().toISOString() }],
      })
      setDescription('')
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : 'Unable to create defect')
    }
  }

  return (
    <section className="portal-card" data-testid="defect-create-form">
      <h3>Create Defect</h3>
      <form onSubmit={handleSubmit}>
        <label>
          Room
          <input value={room} onChange={(event) => setRoom(event.target.value)} />
        </label>
        <label>
          Category
          <input value={category} onChange={(event) => setCategory(event.target.value)} />
        </label>
        <label>
          Description
          <input value={description} onChange={(event) => setDescription(event.target.value)} required />
        </label>
        <label>
          Severity
          <select value={severity} onChange={(event) => setSeverity(event.target.value as 'minor' | 'major')}>
            <option value="minor">minor</option>
            <option value="major">major</option>
          </select>
        </label>
        <label>
          Repair deadline
          <input value={repairDeadline} onChange={(event) => setRepairDeadline(event.target.value)} />
        </label>
        <button type="submit">Create defect</button>
        {error ? <p className="cm-error">{error}</p> : null}
      </form>
    </section>
  )
}
