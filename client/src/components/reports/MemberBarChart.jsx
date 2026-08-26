export default function MemberBarChart({ members = [] }) {
  const maxValue = Math.max(...members.map((member) => member.count), 1)

  return (
    <div className="rounded-lg border bg-white p-4">
      <h3 className="font-semibold text-slate-900">Member workload</h3>
      <div className="mt-4 space-y-3">
        {members.map((member) => (
          <div key={member.id ?? member.name}>
            <div className="mb-1 flex items-center justify-between text-sm">
              <span className="font-medium text-slate-700">{member.name}</span>
              <span className="text-slate-500">{member.count}</span>
            </div>
            <div className="h-2 rounded bg-slate-100">
              <div
                className="h-2 rounded bg-slate-900"
                style={{ width: `${(member.count / maxValue) * 100}%` }}
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
