import { useState } from 'react'
import Modal from '../ui/Modal'

export default function AssignTaskModal({
  isOpen,
  members = [],
  task,
  onClose,
  onAssign,
}) {
  const [memberId, setMemberId] = useState('')

  const handleSubmit = (event) => {
    event.preventDefault()

    if (!memberId) {
      return
    }

    onAssign?.({
      taskId: task?.id ?? task?._id,
      memberId,
    })
    setMemberId('')
  }

  return (
    <Modal isOpen={isOpen} title="Assign task" onClose={onClose}>
      <form className="space-y-4" onSubmit={handleSubmit}>
        <div>
          <label className="text-sm font-medium text-slate-700" htmlFor="memberId">
            Member
          </label>
          <select
            id="memberId"
            className="mt-1 w-full rounded border px-3 py-2 text-sm"
            value={memberId}
            onChange={(event) => setMemberId(event.target.value)}
          >
            <option value="">Select member</option>
            {members.map((member) => (
              <option key={member.id ?? member._id} value={member.id ?? member._id}>
                {member.name}
              </option>
            ))}
          </select>
        </div>
        <div className="flex justify-end gap-2">
          <button type="button" className="rounded border px-3 py-2 text-sm" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="rounded bg-slate-900 px-3 py-2 text-sm text-white">
            Assign
          </button>
        </div>
      </form>
    </Modal>
  )
}
