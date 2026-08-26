const defaultCards = [
  { label: 'Total tasks', value: 0 },
  { label: 'Completed', value: 0 },
  { label: 'Pending review', value: 0 },
  { label: 'Overdue', value: 0 },
]

export default function OverviewCards({ cards = defaultCards }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {cards.map((card) => (
        <article key={card.label} className="rounded-lg border bg-white p-4">
          <p className="text-sm text-slate-500">{card.label}</p>
          <strong className="mt-2 block text-2xl text-slate-900">{card.value}</strong>
        </article>
      ))}
    </div>
  )
}
