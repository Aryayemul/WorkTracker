import EmptyState from '../ui/EmptyState'
import { formatDate } from '../../utils/formatDate'

export default function SubmissionHistory({ submissions = [] }) {
  if (submissions.length === 0) {
    return (
      <EmptyState
        title="No submissions"
        description="Submitted files and review results will appear here."
      />
    )
  }

  return (
    <div className="space-y-3">
      {submissions.map((submission) => (
        <article
          key={submission.id ?? submission._id}
          className="rounded-lg border bg-white p-4"
        >
          <div className="flex items-center justify-between gap-3">
            <h3 className="font-medium text-slate-900">
              {submission.fileName ?? 'Submission'}
            </h3>
            <span className="text-sm text-slate-500">
              {formatDate(submission.createdAt)}
            </span>
          </div>
          <p className="mt-2 text-sm text-slate-600">
            Status: {submission.status ?? 'Pending review'}
          </p>
        </article>
      ))}
    </div>
  )
}
