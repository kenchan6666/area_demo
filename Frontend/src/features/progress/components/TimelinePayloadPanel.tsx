interface TimelinePayloadPanelProps {
  payload: unknown
}

export function TimelinePayloadPanel({ payload }: TimelinePayloadPanelProps) {
  return (
    <section className="portal-card payload-panel">
      <h3>時間軸匯入 Payload（Mock）</h3>
      <pre>{JSON.stringify(payload, null, 2)}</pre>
    </section>
  )
}
