import { useState } from 'react'

interface CheckInFormProps {
  onSubmit: (data: {
    itemCode: string
    progressPercent: number
    mediaUrl: string
    updatedAt: string
    comment: string
  }) => Promise<void>
}

export function CheckInForm({ onSubmit }: CheckInFormProps) {
  const [itemCode, setItemCode] = useState('masonry')
  const [progressPercent, setProgressPercent] = useState(35)
  const [mediaUrl, setMediaUrl] = useState('mock://photo/latest')
  const [updatedAt, setUpdatedAt] = useState(new Date().toISOString().slice(0, 16))
  const [comment, setComment] = useState('')

  return (
    <section className="portal-card checkin-form">
      <h3>每日打卡</h3>
      <div className="checkin-grid">
        <label>
          工序代碼
          <input value={itemCode} onChange={(event) => setItemCode(event.target.value)} />
        </label>
        <label>
          完成百分比
          <input
            type="number"
            value={progressPercent}
            min={0}
            max={100}
            onChange={(event) => setProgressPercent(Number(event.target.value))}
          />
        </label>
        <label>
          影像連結
          <input value={mediaUrl} onChange={(event) => setMediaUrl(event.target.value)} />
        </label>
        <label>
          更新時間
          <input
            type="datetime-local"
            value={updatedAt}
            onChange={(event) => setUpdatedAt(event.target.value)}
          />
        </label>
        <label>
          備註
          <input value={comment} onChange={(event) => setComment(event.target.value)} />
        </label>
      </div>
      <button
        type="button"
        className="budget-cta"
        onClick={() =>
          onSubmit({
            itemCode,
            progressPercent,
            mediaUrl,
            updatedAt,
            comment,
          })
        }
      >
        提交打卡
      </button>
    </section>
  )
}
