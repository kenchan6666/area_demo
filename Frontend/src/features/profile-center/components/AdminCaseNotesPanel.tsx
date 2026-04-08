import { useState } from 'react'

import type { AdminCaseRecord } from '../types/profileCenter.types'

type AdminCaseNotesPanelProps = {
  cases: AdminCaseRecord[]
  onAddNote: (caseId: string, note: string) => Promise<void>
}

export function AdminCaseNotesPanel({ cases, onAddNote }: AdminCaseNotesPanelProps) {
  const [draftNote, setDraftNote] = useState('')
  const activeCase = cases[0]

  return (
    <section className="portal-card" aria-label="Admin case notes panel">
      <h3>Admin Case Notes</h3>
      {activeCase ? (
        <>
          <p style={{ margin: '0 0 10px', fontSize: '0.72rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--t-500)' }}>
            {activeCase.caseType}
          </p>
          {activeCase.notes.length > 0 ? (
            <div style={{ display: 'grid', gap: '6px', marginBottom: '14px' }}>
              {activeCase.notes.map((note) => (
                <div
                  key={note.noteId}
                  style={{
                    padding: '8px 10px',
                    border: '1px solid var(--b-default)',
                    borderRadius: '6px',
                    background: 'var(--s-subtle)',
                    fontSize: '0.82rem',
                    color: 'var(--t-700)',
                  }}
                >
                  {note.content}
                </div>
              ))}
            </div>
          ) : (
            <p style={{ margin: '0 0 14px', fontSize: '0.82rem', color: 'var(--t-500)' }}>No notes yet.</p>
          )}
          <label style={{ marginBottom: '12px' }}>
            <span>Admin Note</span>
            <input aria-label="Admin Note" value={draftNote} onChange={(event) => setDraftNote(event.target.value)} />
          </label>
          <button
            type="button"
            className="export-cta"
            onClick={() => {
              if (draftNote.trim().length === 0) {
                return
              }
              void onAddNote(activeCase.id, draftNote)
              setDraftNote('')
            }}
          >
            Add Case Note
          </button>
        </>
      ) : (
        <p style={{ margin: 0, color: 'var(--t-500)', fontSize: '0.82rem' }}>No admin cases available.</p>
      )}
    </section>
  )
}