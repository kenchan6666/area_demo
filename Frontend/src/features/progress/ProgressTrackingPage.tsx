import { useEffect, useMemo, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import type { AnalyzeResponse, ProgressState, ProgressWorkItem, ProgressWorkType } from '../../types/domain'
import { fetchLatestProgressState, fetchProgressState, saveProgressState } from '../../services/progressService'
import './progressTracking.css'

type GanttTask = {
  id: string
  workType: ProgressWorkType
  stageLabel: string
  subTaskLabel: string
  startWeek: number
  endWeek: number
}

type StageSummary = {
  workType: ProgressWorkType
  stageLabel: string
  startWeek: number
  endWeek: number
  tasks: GanttTask[]
}

const GANTT_TASKS: GanttTask[] = [
  { id: 'hacking-main', workType: 'hacking', stageLabel: '清拆', subTaskLabel: '清拆', startWeek: 1, endWeek: 2 },
  { id: 'mep-outlet', workType: 'mep', stageLabel: '水電', subTaskLabel: '電掣', startWeek: 2, endWeek: 4 },
  { id: 'mep-chasing', workType: 'mep', stageLabel: '水電', subTaskLabel: '開線槽', startWeek: 2, endWeek: 3 },
  { id: 'mep-relocation', workType: 'mep', stageLabel: '水電', subTaskLabel: '改位', startWeek: 3, endWeek: 4 },
  { id: 'masonry-plaster', workType: 'masonry', stageLabel: '泥水', subTaskLabel: '批灰', startWeek: 4, endWeek: 6 },
  { id: 'masonry-screed', workType: 'masonry', stageLabel: '泥水', subTaskLabel: '地台', startWeek: 4, endWeek: 6 },
  { id: 'masonry-waterproof', workType: 'masonry', stageLabel: '泥水', subTaskLabel: '防水', startWeek: 5, endWeek: 6 },
  { id: 'masonry-floor-tile', workType: 'masonry', stageLabel: '泥水', subTaskLabel: '地磚', startWeek: 6, endWeek: 8 },
  { id: 'masonry-wall-tile', workType: 'masonry', stageLabel: '泥水', subTaskLabel: '牆磚', startWeek: 6, endWeek: 8 },
  { id: 'painting-wall', workType: 'painting', stageLabel: '油漆', subTaskLabel: '牆', startWeek: 7, endWeek: 9 },
  { id: 'painting-ceiling', workType: 'painting', stageLabel: '油漆', subTaskLabel: '天花板', startWeek: 8, endWeek: 9 },
  { id: 'carpentry-custom', workType: 'carpentry', stageLabel: '木工／訂造傢俬', subTaskLabel: '木工／訂造傢俬', startWeek: 8, endWeek: 10 },
]

const ACTIVE_ANALYSIS_KEY = 'active-budget-analysis'
const GANTT_TOTAL_WEEKS = 10

function toDataUrl(base64?: string): string | null {
  if (!base64) {
    return null
  }
  return `data:image/png;base64,${base64}`
}

function buildProgressPayload(
  analysisId: string,
  analysisSnapshot: AnalyzeResponse,
  taskCompletion: Record<string, boolean>,
): ProgressState {
  const items: ProgressWorkItem[] = GANTT_TASKS.map((task) => ({
    room_id: task.id,
    room_name: `${task.stageLabel}｜${task.subTaskLabel}`,
    work_type: task.workType,
    done: Boolean(taskCompletion[task.id]),
  }))

  return {
    analysis_id: analysisId,
    items,
    analysis_snapshot: analysisSnapshot,
  }
}

function buildStageSummary(tasks: GanttTask[]): StageSummary[] {
  const grouped = tasks.reduce<Record<ProgressWorkType, GanttTask[]>>(
    (acc, task) => {
      acc[task.workType] = [...(acc[task.workType] ?? []), task]
      return acc
    },
    {
      hacking: [],
      mep: [],
      masonry: [],
      painting: [],
      carpentry: [],
    },
  )

  return (Object.keys(grouped) as ProgressWorkType[])
    .map((workType) => {
      const stageTasks = grouped[workType]
      if (!stageTasks.length) {
        return null
      }
      return {
        workType,
        stageLabel: stageTasks[0].stageLabel,
        startWeek: Math.min(...stageTasks.map((task) => task.startWeek)),
        endWeek: Math.max(...stageTasks.map((task) => task.endWeek)),
        tasks: stageTasks,
      }
    })
    .filter((stage): stage is StageSummary => Boolean(stage))
}

function calcBarStyle(startWeek: number, endWeek: number): { left: string; width: string } {
  const left = ((startWeek - 1) / GANTT_TOTAL_WEEKS) * 100
  const width = ((endWeek - startWeek + 1) / GANTT_TOTAL_WEEKS) * 100
  return {
    left: `${left}%`,
    width: `${width}%`,
  }
}

export function ProgressTrackingPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const [analysis, setAnalysis] = useState<AnalyzeResponse | null>(null)
  const [taskCompletion, setTaskCompletion] = useState<Record<string, boolean>>({})
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [saveMessage, setSaveMessage] = useState<string | null>(null)
  const [readyToPersist, setReadyToPersist] = useState(false)

  useEffect(() => {
    const stateAnalysis = (location.state as { analysis?: AnalyzeResponse } | null)?.analysis
    if (stateAnalysis) {
      localStorage.setItem(ACTIVE_ANALYSIS_KEY, JSON.stringify(stateAnalysis))
      const timerId = window.setTimeout(() => {
        setAnalysis(stateAnalysis)
      }, 0)
      return () => window.clearTimeout(timerId)
    }

    const cached = localStorage.getItem(ACTIVE_ANALYSIS_KEY)
    if (cached) {
      try {
        const parsed = JSON.parse(cached) as AnalyzeResponse
        const timerId = window.setTimeout(() => {
          setAnalysis(parsed)
        }, 0)
        return () => window.clearTimeout(timerId)
      } catch {
        localStorage.removeItem(ACTIVE_ANALYSIS_KEY)
      }
    }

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
  }, [location.state])

  useEffect(() => {
    const analysisId = analysis?.analysis_id
    if (!analysisId) {
      return
    }

    let active = true
    Promise.resolve().then(() => {
      if (!active) {
        return
      }
      setLoading(true)
      setError(null)
      setSaveMessage(null)
      setReadyToPersist(false)
    })

    fetchProgressState(analysisId)
      .then((persisted) => {
        if (!active) {
          return
        }
        if (persisted.analysis_snapshot && analysis?.analysis_id !== persisted.analysis_snapshot.analysis_id) {
          setAnalysis(persisted.analysis_snapshot)
          localStorage.setItem(ACTIVE_ANALYSIS_KEY, JSON.stringify(persisted.analysis_snapshot))
        }

        const completed: Record<string, boolean> = {}
        persisted.items.forEach((item) => {
          completed[item.room_id] = Boolean(item.done)
        })

        setTaskCompletion(completed)
        setReadyToPersist(true)
      })
      .catch((loadError) => {
        if (!active) {
          return
        }
        const message = loadError instanceof Error ? loadError.message : '加载进度失败'
        setError(message)
        setTaskCompletion({})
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
        const payload = buildProgressPayload(analysis.analysis_id, analysis, taskCompletion)
        await saveProgressState(payload)
        setSaveMessage('已自动保存')
      } catch (saveError) {
        const message = saveError instanceof Error ? saveError.message : '保存失败'
        setSaveMessage(`保存失败：${message}`)
      }
    }, 400)

    return () => window.clearTimeout(timeout)
  }, [analysis, taskCompletion, readyToPersist])

  const stageRows = useMemo(() => buildStageSummary(GANTT_TASKS), [])

  const progressSummary = useMemo(() => {
    const total = GANTT_TASKS.length
    const done = GANTT_TASKS.filter((task) => taskCompletion[task.id]).length
    return { total, done, percent: total ? Math.round((done / total) * 100) : 0 }
  }, [taskCompletion])

  const toggleTaskDone = (taskId: string) => {
    setTaskCompletion((previous) => ({
      ...previous,
      [taskId]: !previous[taskId],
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

        <div className="progress-gantt-wrap">
          <div className="progress-gantt-header">
            <h3>裝修工程基本工序總覽</h3>
            <span>
              已完成 {progressSummary.done} / {progressSummary.total} ({progressSummary.percent}%)
            </span>
          </div>

          <div className="progress-gantt-week-axis" aria-hidden="true">
            {Array.from({ length: GANTT_TOTAL_WEEKS }, (_, index) => (
              <span key={index + 1}>W{index + 1}</span>
            ))}
          </div>

          <div className="progress-gantt-grid">
            {stageRows.map((stage) => {
              const stageDone = stage.tasks.filter((task) => taskCompletion[task.id]).length
              const stagePercent = Math.round((stageDone / stage.tasks.length) * 100)

              return (
                <section key={stage.workType} className="progress-gantt-stage-card">
                  <div className="progress-gantt-stage-head">
                    <h4>{stage.stageLabel}</h4>
                    <span>{stagePercent}%</span>
                  </div>

                  <div className="progress-gantt-lane">
                    <div className="progress-gantt-bar" style={calcBarStyle(stage.startWeek, stage.endWeek)} />
                  </div>

                  <div className="progress-gantt-subtasks">
                    {stage.tasks.map((task) => (
                      <label key={task.id} className="progress-gantt-subtask">
                        <input
                          type="checkbox"
                          checked={Boolean(taskCompletion[task.id])}
                          onChange={() => toggleTaskDone(task.id)}
                        />
                        <span>{task.subTaskLabel}</span>
                        <small>
                          W{task.startWeek}-W{task.endWeek}
                        </small>
                      </label>
                    ))}
                  </div>
                </section>
              )
            })}
          </div>
        </div>
      </article>
    </section>
  )
}
