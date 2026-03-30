import { useEffect, useMemo, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import type { AnalyzeResponse, ProgressState, ProgressWorkItem, ProgressWorkType } from '../../types/domain'
import { fetchLatestProgressState, fetchProgressState, saveProgressState } from '../../services/progressService'
import './progressTracking.css'

type WorkOption = {
  id: ProgressWorkType
  label: string
  detail: string
}

type RoomProgressRow = {
  roomId: string
  roomName: string
  areaSqft: number
}

const WORK_OPTIONS: WorkOption[] = [
  { id: 'hacking', label: '清拆', detail: 'Hacking' },
  { id: 'mep', label: '水電', detail: '電掣、開線槽、改位' },
  { id: 'masonry', label: '泥水', detail: '批灰、地台、防水、地磚、牆磚' },
  { id: 'painting', label: '油漆', detail: '牆、天花板' },
  { id: 'carpentry', label: '木工／訂造傢俬', detail: '可只選部分房間' },
]

const DEFAULT_SELECTED_WORKS: ProgressWorkType[] = ['hacking', 'mep', 'masonry', 'painting']
const ACTIVE_ANALYSIS_KEY = 'active-budget-analysis'

function toDataUrl(base64?: string): string | null {
  if (!base64) {
    return null
  }
  return `data:image/png;base64,${base64}`
}

function buildRoomRows(analysis: AnalyzeResponse): RoomProgressRow[] {
  return analysis.rooms.map((room, index) => ({
    roomId: `${analysis.analysis_id}-${room.room_index ?? index}`,
    roomName: room.name,
    areaSqft: room.area_sqft ?? 0,
  }))
}

function buildProgressPayload(
  analysisId: string,
  analysisSnapshot: AnalyzeResponse,
  roomRows: RoomProgressRow[],
  roomWorkSelection: Record<string, ProgressWorkType[]>,
  workCompletion: Record<string, boolean>,
): ProgressState {
  const items: ProgressWorkItem[] = roomRows.flatMap((room) =>
    (roomWorkSelection[room.roomId] ?? []).map((workType) => ({
      room_id: room.roomId,
      room_name: room.roomName,
      work_type: workType,
      done: Boolean(workCompletion[`${room.roomId}::${workType}`]),
    })),
  )
  return {
    analysis_id: analysisId,
    items,
    analysis_snapshot: analysisSnapshot,
  }
}

export function ProgressTrackingPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const [analysis, setAnalysis] = useState<AnalyzeResponse | null>(null)
  const [roomWorkSelection, setRoomWorkSelection] = useState<Record<string, ProgressWorkType[]>>({})
  const [workCompletion, setWorkCompletion] = useState<Record<string, boolean>>({})
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [saveMessage, setSaveMessage] = useState<string | null>(null)
  const [readyToPersist, setReadyToPersist] = useState(false)

  useEffect(() => {
    const stateAnalysis = (location.state as { analysis?: AnalyzeResponse } | null)?.analysis
    if (stateAnalysis) {
      setAnalysis(stateAnalysis)
      localStorage.setItem(ACTIVE_ANALYSIS_KEY, JSON.stringify(stateAnalysis))
      return
    }
    const cached = localStorage.getItem(ACTIVE_ANALYSIS_KEY)
    if (!cached) {
      fetchLatestProgressState()
        .then((latest) => {
          if (!latest?.analysis_snapshot) {
            setAnalysis(null)
            return
          }
          setAnalysis(latest.analysis_snapshot)
          localStorage.setItem(ACTIVE_ANALYSIS_KEY, JSON.stringify(latest.analysis_snapshot))
        })
        .catch(() => {
          setAnalysis(null)
        })
      return
    }
    try {
      const parsed = JSON.parse(cached) as AnalyzeResponse
      setAnalysis(parsed)
    } catch {
      setAnalysis(null)
    }
  }, [location.state])

  const roomRows = useMemo(() => (analysis ? buildRoomRows(analysis) : []), [analysis])

  useEffect(() => {
    const analysisId = analysis?.analysis_id
    if (!analysisId) {
      setRoomWorkSelection({})
      setWorkCompletion({})
      setReadyToPersist(false)
      return
    }

    let active = true
    setLoading(true)
    setError(null)
    setSaveMessage(null)
    setReadyToPersist(false)

    fetchProgressState(analysisId)
      .then((persisted) => {
        if (!active) {
          return
        }
        const effectiveAnalysis = persisted.analysis_snapshot ?? analysis
        const effectiveRoomRows = effectiveAnalysis ? buildRoomRows(effectiveAnalysis) : []
        const selected: Record<string, ProgressWorkType[]> = {}
        const completed: Record<string, boolean> = {}
        if (persisted.analysis_snapshot && analysis?.analysis_id !== persisted.analysis_snapshot.analysis_id) {
          setAnalysis(persisted.analysis_snapshot)
          localStorage.setItem(ACTIVE_ANALYSIS_KEY, JSON.stringify(persisted.analysis_snapshot))
        }
        effectiveRoomRows.forEach((room) => {
          selected[room.roomId] = [...DEFAULT_SELECTED_WORKS]
        })
        persisted.items.forEach((item) => {
          selected[item.room_id] = [...(selected[item.room_id] ?? []), item.work_type]
          completed[`${item.room_id}::${item.work_type}`] = Boolean(item.done)
        })
        Object.keys(selected).forEach((roomId) => {
          selected[roomId] = Array.from(new Set(selected[roomId]))
        })
        setRoomWorkSelection(selected)
        setWorkCompletion(completed)
        setReadyToPersist(true)
      })
      .catch((loadError) => {
        if (!active) {
          return
        }
        const message = loadError instanceof Error ? loadError.message : '加载进度失败'
        setError(message)
        const selected: Record<string, ProgressWorkType[]> = {}
        buildRoomRows(analysis).forEach((room) => {
          selected[room.roomId] = [...DEFAULT_SELECTED_WORKS]
        })
        setRoomWorkSelection(selected)
        setWorkCompletion({})
        setReadyToPersist(true)
      })
      .finally(() => {
        if (active) {
          setLoading(false)
        }
      })

    return () => {
      active = false
    }
  }, [analysis?.analysis_id])

  useEffect(() => {
    if (!analysis || !readyToPersist) {
      return
    }
    const timeout = window.setTimeout(async () => {
      try {
        const payload = buildProgressPayload(
          analysis.analysis_id,
          analysis,
          roomRows,
          roomWorkSelection,
          workCompletion,
        )
        await saveProgressState(payload)
        setSaveMessage('已自动保存')
      } catch (saveError) {
        const message = saveError instanceof Error ? saveError.message : '保存失败'
        setSaveMessage(`保存失败：${message}`)
      }
    }, 400)
    return () => window.clearTimeout(timeout)
  }, [analysis, roomRows, roomWorkSelection, workCompletion, readyToPersist])

  const progressRows = useMemo(() => {
    return roomRows.flatMap((room) =>
      (roomWorkSelection[room.roomId] ?? []).map((workType) => {
        const option = WORK_OPTIONS.find((item) => item.id === workType)
        const key = `${room.roomId}::${workType}`
        return {
          key,
          roomId: room.roomId,
          roomName: room.roomName,
          areaSqft: room.areaSqft,
          workType,
          workLabel: option?.label ?? workType,
          done: Boolean(workCompletion[key]),
        }
      }),
    )
  }, [roomRows, roomWorkSelection, workCompletion])

  const progressSummary = useMemo(() => {
    const total = progressRows.length
    const done = progressRows.filter((item) => item.done).length
    return { total, done }
  }, [progressRows])

  const toggleRoomWork = (roomId: string, workType: ProgressWorkType) => {
    setRoomWorkSelection((previous) => {
      const current = previous[roomId] ?? []
      const exists = current.includes(workType)
      return {
        ...previous,
        [roomId]: exists ? current.filter((item) => item !== workType) : [...current, workType],
      }
    })
  }

  const toggleWorkDone = (roomId: string, workType: ProgressWorkType) => {
    const key = `${roomId}::${workType}`
    setWorkCompletion((previous) => ({
      ...previous,
      [key]: !previous[key],
    }))
  }

  if (!analysis) {
    return (
      <section className="portal-card progress-tracking-page">
        <h2>進度跟蹤</h2>
        <p>未找到分析結果，請先到面積計算頁完成分析。</p>
        <button type="button" className="budget-cta" onClick={() => navigate('/area-calculation')}>
          返回面積計算
        </button>
      </section>
    )
  }

  const originalImage = toDataUrl(analysis.original_image_base64)
  const overlay = toDataUrl(analysis.segmentation_mask_base64 ?? analysis.mask_base64)

  return (
    <section className="progress-tracking-page">
      <article className="portal-card">
        <div className="progress-track-header">
          <div>
            <h2>進度跟蹤</h2>
            <p>顯示最近一次「生成報價」所綁定的 analysis；重新計算後需再次生成報價才會更新。</p>
          </div>
          <div className="progress-track-meta">
            <span>Analysis ID: {analysis.analysis_id}</span>
            <span>{loading ? '載入中...' : saveMessage ?? '未保存'}</span>
          </div>
        </div>

        {error ? <p className="progress-track-error">{error}</p> : null}

        <div className="progress-track-image-stage">
          <img
            src={originalImage ?? toDataUrl(analysis.mask_base64) ?? ''}
            alt={originalImage ? '原圖底圖' : '處理後底圖'}
            className="progress-track-base"
          />
          {overlay ? <img src={overlay} alt="分割覆蓋" className="progress-track-overlay" /> : null}
        </div>

        <div className="progress-work-selector">
          <h3>房間施工項目（可多選）</h3>
          <div className="progress-work-grid">
            {roomRows.map((room) => (
              <section key={room.roomId} className="progress-work-room-card">
                <h4>
                  {room.roomName} <span>{room.areaSqft.toFixed(2)} sq ft</span>
                </h4>
                <div className="progress-work-options">
                  {WORK_OPTIONS.map((work) => {
                    const checked = (roomWorkSelection[room.roomId] ?? []).includes(work.id)
                    return (
                      <label key={`${room.roomId}-${work.id}`} className="progress-work-option">
                        <input type="checkbox" checked={checked} onChange={() => toggleRoomWork(room.roomId, work.id)} />
                        <span>
                          <strong>{work.label}</strong>
                          <em>{work.detail}</em>
                        </span>
                      </label>
                    )
                  })}
                </div>
              </section>
            ))}
          </div>
        </div>

        <div className="progress-table-wrap">
          <div className="progress-table-header">
            <h3>進度跟蹤表</h3>
            <span>
              已完成 {progressSummary.done} / {progressSummary.total}
            </span>
          </div>
          <div className="mobile-scroll-region">
            <table className="progress-table">
              <thead>
                <tr>
                  <th>房間</th>
                  <th>工作項目</th>
                  <th>完成</th>
                  <th>狀態</th>
                </tr>
              </thead>
              <tbody>
                {progressRows.length ? (
                  progressRows.map((item) => (
                    <tr key={item.key}>
                      <td>{item.roomName}</td>
                      <td>{item.workLabel}</td>
                      <td>
                        <input
                          type="checkbox"
                          checked={item.done}
                          onChange={() => toggleWorkDone(item.roomId, item.workType)}
                        />
                      </td>
                      <td>{item.done ? '已完成' : '進行中'}</td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={4}>請先為房間勾選施工項目。</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </article>
    </section>
  )
}
