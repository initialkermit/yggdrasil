'use client'

import { Handle, Position } from '@xyflow/react'
import { Check, Clock, Circle } from 'lucide-react'

interface SkillNodeData {
  label: string
  description?: string
  contentUrl?: string
  status: 'not-started' | 'in-progress' | 'completed'
  onClick?: () => void
}

export default function SkillNode({ data }: { data: SkillNodeData }) {
  const getStatusIcon = () => {
    switch (data.status) {
      case 'completed':
        return <Check className="h-4 w-4 text-green-600" />
      case 'in-progress':
        return <Clock className="h-4 w-4 text-yellow-600" />
      default:
        return <Circle className="h-4 w-4 text-gray-400" />
    }
  }

  const getStatusColor = () => {
    switch (data.status) {
      case 'completed':
        return 'border-green-500 bg-green-50'
      case 'in-progress':
        return 'border-yellow-500 bg-yellow-50'
      default:
        return 'border-gray-300 bg-white'
    }
  }

  return (
    <>
      <Handle type="target" position={Position.Top} className="!bg-green-500" />
      <div
        className={`px-4 py-2 shadow-md rounded-lg border-2 ${getStatusColor()} min-w-[120px] cursor-pointer hover:shadow-lg transition-shadow`}
        onClick={data.onClick}
      >
        <div className="flex items-center space-x-2">
          {getStatusIcon()}
          <div className="flex-1">
            <div className="text-sm font-medium text-gray-900 truncate">
              {data.label}
            </div>
            {data.description && (
              <div className="text-xs text-gray-500 mt-1 line-clamp-2">
                {data.description}
              </div>
            )}
          </div>
        </div>
      </div>
      <Handle type="source" position={Position.Bottom} className="!bg-green-500" />
    </>
  )
}