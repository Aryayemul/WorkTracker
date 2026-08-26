import { calculateSlaProgress } from '../../utils/sla'

export default function SLAProgress({ completed = 0, total = 0 }) {
  const progress = calculateSlaProgress(completed, total)

  return (
    <div className="rounded-lg border bg-white p-4">
      <div className="flex items-center justify-between">
        <h3 className="font-semibold text-slate-900">SLA progress</h3>
        <span className="text-sm text-slate-600">{progress}%</span>
      </div>
      <div className="mt-4 h-3 rounded bg-slate-100">
        <div className="h-3 rounded bg-emerald-500" style={{ width: `${progress}%` }} />
      </div>
      <p className="mt-2 text-sm text-slate-500">
        {completed} of {total} tasks completed within SLA
      </p>
    </div>
  )
}
