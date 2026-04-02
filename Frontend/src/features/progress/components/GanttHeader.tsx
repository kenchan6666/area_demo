interface GanttHeaderProps {
  totalDays: number
}

export function GanttHeader({ totalDays }: GanttHeaderProps) {
  return (
    <div className="gantt-header" role="row">
      <div className="sticky-work-item">工序</div>
      {Array.from({ length: totalDays }).map((_, index) => (
        <div key={index + 1} className="gantt-day-header">
          {index + 1}
        </div>
      ))}
    </div>
  )
}
