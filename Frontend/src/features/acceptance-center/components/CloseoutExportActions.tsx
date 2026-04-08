type Props = {
  closeoutPackageId?: string
  onExport: (format: 'pdf' | 'project_archive') => Promise<string>
}

export function CloseoutExportActions({ closeoutPackageId, onExport }: Props) {
  return (
    <section className="portal-card" data-testid="closeout-export-actions">
      <h3>Export Evidence Pack</h3>
      <button
        type="button"
        disabled={!closeoutPackageId}
        onClick={() => {
          if (closeoutPackageId) {
            void onExport('pdf')
          }
        }}
      >
        Export PDF
      </button>
      <button
        type="button"
        disabled={!closeoutPackageId}
        onClick={() => {
          if (closeoutPackageId) {
            void onExport('project_archive')
          }
        }}
      >
        Export Project Archive
      </button>
    </section>
  )
}
