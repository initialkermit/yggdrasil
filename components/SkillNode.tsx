'use client'

import { Handle, Position } from '@xyflow/react'
import { Check, Clock, Circle, Trash2 } from 'lucide-react'
import { useState, useEffect } from 'react'

interface SkillNodeData {
  label: string
  description?: string
  contentUrl?: string
  status: 'not-started' | 'in-progress' | 'completed' | 'skipped'
  onClick?: () => void
  onDelete?: () => void
  readOnly?: boolean
}

export default function SkillNode({ data }: { data: SkillNodeData }) {
  const [isHovered, setIsHovered] = useState(false)
  const [isShiftPressed, setIsShiftPressed] = useState(false)

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Shift') {
        setIsShiftPressed(true)
      }
    }

    const handleKeyUp = (e: KeyboardEvent) => {
      if (e.key === 'Shift') {
        setIsShiftPressed(false)
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    window.addEventListener('keyup', handleKeyUp)
    
    return () => {
      window.removeEventListener('keydown', handleKeyDown)
      window.removeEventListener('keyup', handleKeyUp)
    }
  }, [])

  const getStatusIcon = () => {
    switch (data.status) {
      case 'completed':
        return <Check className="h-4 w-4 text-green-600" />
      case 'in-progress':
        return <Clock className="h-4 w-4 text-yellow-600" />
      case 'skipped':
        return <Circle className="h-4 w-4 text-gray-500 fill-gray-300" />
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
      case 'skipped':
        return 'border-gray-400 bg-gray-100'
      default:
        return 'border-gray-300 bg-white'
    }
  }

  const handleDelete = (e: React.MouseEvent) => {
    e.stopPropagation()
    if (data.onDelete) {
      data.onDelete()
    }
  }

  return (
    <>
      <Handle type="target" position={Position.Top} className="!bg-green-500" />
      <div
        className={`relative px-4 py-2 shadow-md rounded-lg border-2 ${getStatusColor()} min-w-[120px] cursor-pointer hover:shadow-lg transition-shadow`}
        onClick={data.onClick}
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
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
        
        {/* Trash can icon - shows on Shift+hover */}
        {!data.readOnly && isHovered && isShiftPressed && data.onDelete && (
          <button
            onClick={handleDelete}
            className="absolute -top-2 -right-2 w-6 h-6 bg-red-500 hover:bg-red-600 text-white rounded-full flex items-center justify-center shadow-md transition-colors z-10"
            title="Delete node"
          >
            <Trash2 className="h-3 w-3" />
          </button>
        )}
      </div>
      <Handle type="source" position={Position.Bottom} className="!bg-green-500" />
    </>
  )
}