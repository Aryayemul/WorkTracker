import { useEffect, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import Layout from '../../components/layout/Layout'
import { downloadSubmission } from '../../api/submissions.api'
import { reviewSubmission } from '../../api/reviews.api'
import { getTaskById } from '../../api/tasks.api'
import Spinner from '../../components/ui/Spinner'
import SLABadge from '../../components/tasks/SLABadge'
import { formatDateTime } from '../../utils/formatDate'
import { ArrowLeft, Download, FileSpreadsheet, CheckCircle, XCircle } from 'lucide-react'
import toast from 'react-hot-toast'

const ReviewTask = () => {
  const { submissionId } = useParams()
  const navigate = useNavigate()

  const [submission, setSubmission] = useState(null)
  const [task, setTask] = useState(null)
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [feedback, setFeedback] = useState('')
  const [approvedCount, setApprovedCount] = useState('')

  useEffect(() => {
    const fetchData = async () => {
      try {
        const subRes = await downloadSubmission(submissionId)

        // Get submission info from pending reviews
        const { getPendingReviews } = await import('../../api/reviews.api')
        const pendingRes = await getPendingReviews()

        const found = pendingRes.data.pending_reviews.find(
          (p) => String(p.submission_id) === String(submissionId)
        )

        if (found) {
          setSubmission({
            ...found,
            file_url: subRes.data.url
          })

          const taskRes = await getTaskById(found.task_id)
          setTask(taskRes.data)
        }
      } catch (err) {
        toast.error('Failed to load submission')
      } finally {
        setLoading(false)
      }
    }

    fetchData()
  }, [submissionId])

  const handleReview = async (result) => {
    if (result === 'rejected' && !feedback.trim()) {
      toast.error('Please provide feedback when requesting changes')
      return
    }

    setSubmitting(true)

    try {
      await reviewSubmission(submissionId, {
        result,
        feedback: feedback.trim() || null,
        approved_count: approvedCount ? parseInt(approvedCount, 10) : null
      })

      toast.success(
        result === 'approved'
          ? 'Task approved!'
          : 'Changes requested — member notified'
      )

      navigate('/admin/tasks')
    } catch (err) {
      toast.error(err.response?.data?.error || 'Review failed')
    } finally {
      setSubmitting(false)
    }
  }

  if (loading) {
    return (
      <Layout title="Review Submission">
        <Spinner />
      </Layout>
    )
  }

  if (!submission) {
    return (
      <Layout title="Review Submission">
        <div className="text-center py-12 text-gray-500">
          Submission not found or already reviewed
        </div>
      </Layout>
    )
  }

  return (
    <Layout title="Review Submission">
      <div className="max-w-3xl mx-auto">
        {/* Back */}
        <button
          type="button"
          onClick={() => navigate('/admin/tasks')}
          className="flex items-center gap-2 text-sm text-gray-500 hover:text-gray-700 mb-5 transition"
        >
          <ArrowLeft size={16} />
          Back to tasks
        </button>

        {/* Submission info */}
        <div className="bg-white rounded-xl border border-gray-100 p-6 mb-5">
          <div className="flex items-start justify-between mb-4">
            <div>
              <h2 className="text-lg font-semibold text-gray-900">
                {submission.task_name}
              </h2>
              <p className="text-sm text-gray-500 mt-1">
                {submission.member_name} · Round {submission.round_number} ·{' '}
                {submission.client_name}
              </p>
            </div>

            {task && (
              <SLABadge
                eta={task.eta}
                status={task.status}
                submittedAt={submission.submitted_at || task.latest_submission_at}
              />
            )}
          </div>

          <div className="grid grid-cols-3 gap-3 mb-4">
            <div className="bg-gray-50 rounded-lg p-3">
              <p className="text-xs text-gray-500 mb-1">Member</p>
              <p className="text-sm font-medium">{submission.member_name}</p>
            </div>

            <div className="bg-gray-50 rounded-lg p-3">
              <p className="text-xs text-gray-500 mb-1">Questions</p>
              <p className="text-sm font-medium">
                {submission.question_count}
              </p>
            </div>

            <div className="bg-gray-50 rounded-lg p-3">
              <p className="text-xs text-gray-500 mb-1">Submitted</p>
              <p className="text-sm font-medium">
                {formatDateTime(submission.submitted_at)}
              </p>
            </div>
          </div>

          {/* Submitted file */}
          <div className="flex items-center gap-3 p-4 bg-indigo-50 rounded-lg border border-indigo-100">
            <FileSpreadsheet size={20} className="text-indigo-600" />

            <div className="flex-1">
              <p className="text-sm font-medium text-gray-900">
                {submission.file_name}
              </p>
              <p className="text-xs text-gray-500">
                Round {submission.round_number} submission
              </p>
            </div>

            <a
              href={submission.file_url}
              target="_blank"
              rel="noreferrer"
              className="flex items-center gap-1.5 text-sm text-indigo-700 bg-indigo-100 px-4 py-2 rounded-lg hover:bg-indigo-200 transition font-medium"
            >
              <Download size={14} />
              Download & Review
            </a>
          </div>

          {submission.note && (
            <div className="mt-3 p-3 bg-gray-50 rounded-lg">
              <p className="text-xs text-gray-500 mb-1">Member&apos;s note:</p>
              <p className="text-sm text-gray-700">{submission.note}</p>
            </div>
          )}
        </div>

        {/* Review form */}
        <div className="bg-white rounded-xl border border-gray-100 p-6">
          <h3 className="text-sm font-semibold text-gray-900 mb-4">
            Your Review
          </h3>

          {/* Approved count */}
          <div className="mb-4">
            <label
              htmlFor="approvedCount"
              className="block text-sm font-medium text-gray-700 mb-1"
            >
              Questions approved optional — defaults to all{' '}
              {submission.question_count}
            </label>

            <input
              id="approvedCount"
              type="number"
              value={approvedCount}
              onChange={(e) => setApprovedCount(e.target.value)}
              placeholder={`e.g. ${submission.question_count}`}
              min="0"
              max={submission.question_count}
              className="w-full px-4 py-2.5 rounded-lg border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent"
            />
          </div>

          {/* Feedback */}
          <div className="mb-6">
            <label
              htmlFor="feedback"
              className="block text-sm font-medium text-gray-700 mb-1"
            >
              Feedback / Comments
              <span className="text-red-500 ml-1">
                * required if requesting changes
              </span>
            </label>

            <textarea
              id="feedback"
              value={feedback}
              onChange={(e) => setFeedback(e.target.value)}
              placeholder="e.g. Q3 and Q7 have word count violations. Please fix and resubmit..."
              rows={4}
              className="w-full px-4 py-2.5 rounded-lg border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent resize-none"
            />
          </div>

          {/* Action buttons */}
          <div className="flex gap-3">
            <button
              type="button"
              onClick={() => handleReview('rejected')}
              disabled={submitting}
              className="flex-1 flex items-center justify-center gap-2 py-3 bg-red-50 text-red-600 border border-red-200 rounded-lg hover:bg-red-100 transition font-medium text-sm disabled:opacity-60"
            >
              <XCircle size={18} />
              Request Changes
            </button>

            <button
              type="button"
              onClick={() => handleReview('approved')}
              disabled={submitting}
              className="flex-1 flex items-center justify-center gap-2 py-3 bg-primary text-white rounded-lg hover:bg-orange-600 transition font-medium text-sm disabled:opacity-60"
            >
              <CheckCircle size={18} />
              Approve Submission
            </button>
          </div>
        </div>
      </div>
    </Layout>
  )
}

export default ReviewTask
