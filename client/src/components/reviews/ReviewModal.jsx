import { useState } from 'react'
import Modal from '../ui/Modal'

export default function ReviewModal({ isOpen, submission, onClose, onReview }) {
  const [decision, setDecision] = useState('approved')
  const [comments, setComments] = useState('')

  const handleSubmit = (event) => {
    event.preventDefault()
    onReview?.({
      submissionId: submission?.id ?? submission?._id,
      decision,
      comments,
    })
    setDecision('approved')
    setComments('')
  }

  return (
    <Modal isOpen={isOpen} title="Review submission" onClose={onClose}>
      <form className="space-y-4" onSubmit={handleSubmit}>
        <div>
          <label className="text-sm font-medium text-slate-700" htmlFor="decision">
            Decision
          </label>
          <select
            id="decision"
            className="mt-1 w-full rounded border px-3 py-2 text-sm"
            value={decision}
            onChange={(event) => setDecision(event.target.value)}
          >
            <option value="approved">Approve</option>
            <option value="changes_requested">Request changes</option>
            <option value="rejected">Reject</option>
          </select>
        </div>
        <div>
          <label className="text-sm font-medium text-slate-700" htmlFor="comments">
            Comments
          </label>
          <textarea
            id="comments"
            className="mt-1 min-h-28 w-full rounded border px-3 py-2 text-sm"
            value={comments}
            onChange={(event) => setComments(event.target.value)}
          />
        </div>
        <div className="flex justify-end gap-2">
          <button type="button" className="rounded border px-3 py-2 text-sm" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="rounded bg-slate-900 px-3 py-2 text-sm text-white">
            Submit review
          </button>
        </div>
      </form>
    </Modal>
  )
}
