const palette = ['#0f172a', '#0284c7', '#f59e0b', '#f97316', '#e11d48']

export default function TaskStatusPie({ data = [] }) {
  const total = data.reduce((sum, item) => sum + item.value, 0)
  let current = 0

  const segments = data.map((item, index) => {
    const start = current
    const size = total === 0 ? 0 : (item.value / total) * 100
    current += size
    return `${palette[index % palette.length]} ${start}% ${current}%`
  })

  return (
    <div className="rounded-lg border bg-white p-4">
      <h3 className="font-semibold text-slate-900">Task status</h3>
      <div className="mt-4 flex items-center gap-6">
        <div
          className="h-36 w-36 rounded-full bg-slate-100"
          style={{
            background:
              segments.length > 0 ? `conic-gradient(${segments.join(', ')})` : undefined,
          }}
          aria-hidden="true"
        />
        <div className="space-y-2">
          {data.map((item, index) => (
            <div key={item.label} className="flex items-center gap-2 text-sm">
              <span
                className="h-3 w-3 rounded-full"
                style={{ backgroundColor: palette[index % palette.length] }}
                aria-hidden="true"
              />
              <span className="text-slate-700">
                {item.label}: {item.value}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
