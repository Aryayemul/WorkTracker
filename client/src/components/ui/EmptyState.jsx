import { Inbox } from 'lucide-react'

const EmptyState = ({ title = 'No data found', description = '' }) => {
  return (
    <div className="flex flex-col items-center justify-center py-12 text-center">
      <Inbox className="text-gray-300 mb-3" size={40} />
      <p className="text-gray-500 font-medium">{title}</p>
      {description && <p className="text-gray-400 text-sm mt-1">{description}</p>}
    </div>
  )
}

export default EmptyState