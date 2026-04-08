import { useState } from 'react'

type Props = {
  onRequest: (reason: string) => Promise<string>
  onOwnerApprove: (overrideRequestId: string) => Promise<void>
  onAdminApprove: (overrideRequestId: string) => Promise<void>
}

export function ManualOverridePanel({ onRequest, onOwnerApprove, onAdminApprove }: Props) {
  const [reason, setReason] = useState('Urgent settlement with contractual exception')
  const [overrideRequestId, setOverrideRequestId] = useState<string | null>(null)

  async function handleRequest() {
    const next = await onRequest(reason)
    setOverrideRequestId(next)
  }

  return (
    <section className="portal-card" data-testid="manual-override-panel">
      <h3>Manual Override</h3>
      <label>
        Reason
        <input value={reason} onChange={(event) => setReason(event.target.value)} />
      </label>
      <button type="button" onClick={() => void handleRequest()}>
        Request override
      </button>
      <button
        type="button"
        onClick={() => {
          if (overrideRequestId) {
            void onOwnerApprove(overrideRequestId)
          }
        }}
      >
        Owner approve
      </button>
      <button
        type="button"
        onClick={() => {
          if (overrideRequestId) {
            void onAdminApprove(overrideRequestId)
          }
        }}
      >
        Admin finance approve
      </button>
      <p>Request ID: {overrideRequestId ?? 'not requested'}</p>
    </section>
  )
}
