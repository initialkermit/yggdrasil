'use client'

import { useState, useEffect, useCallback, useMemo } from 'react'
import { useQuery, useMutation } from 'convex/react'
import { useRouter, useParams } from 'next/navigation'
import { api } from '@/convex/_generated/api'
import Navigation from '@/components/Navigation'
import SkillTreeCanvas from '@/components/SkillTreeCanvas'
import { ArrowLeft, Save, Plus } from 'lucide-react'
import Link from 'next/link'
import { Id } from '@/convex/_generated/dataModel'

interface NodeDetails {
  _id: string
  label: string
  description?: string
  contentUrl?: string
  x: number
  y: number
  status?: string
  skilltreeId: string
}


export default function EditSkillTree() {
  const router = useRouter()
  const params = useParams()
  const skilltreeId = params.id as Id<"skilltrees">
  
  const [selectedNode, setSelectedNode] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState('')
  
  // Local state for form inputs to prevent lag
  const [localNodeData, setLocalNodeData] = useState<{
    label: string
    description: string
    contentUrl: string
    status: string
  } | null>(null)

  // Queries
  const skilltree = useQuery(api.skilltrees.getById, { id: skilltreeId })
  const nodes = useQuery(api.nodes.getBySkillTree, { skilltreeId })
  const edges = useQuery(api.edges.getBySkillTree, { skilltreeId })

  // Mutations
  const createNode = useMutation(api.nodes.create)
  const updateNode = useMutation(api.nodes.update)
  const deleteNode = useMutation(api.nodes.remove)
  const createEdge = useMutation(api.edges.create)
  const deleteEdge = useMutation(api.edges.remove)

  // Debounced update function
  const debouncedUpdate = useMemo(() => {
    let timeoutId: NodeJS.Timeout
    return (nodeId: string, updates: Record<string, unknown>) => {
      clearTimeout(timeoutId)
      timeoutId = setTimeout(() => {
        updateNode({
          id: nodeId as Id<"nodes">,
          ...updates,
        })
      }, 500)
    }
  }, [updateNode])

  // Update local state when selected node changes
  useEffect(() => {
    if (selectedNode && nodes) {
      const nodeData = nodes.find(n => n._id === selectedNode)
      if (nodeData) {
        setLocalNodeData({
          label: nodeData.label,
          description: nodeData.description || '',
          contentUrl: nodeData.contentUrl || '',
          status: nodeData.status || 'not-started'
        })
      }
    } else {
      setLocalNodeData(null)
    }
  }, [selectedNode, nodes])

  const handleAddNode = async () => {
    if (!skilltreeId) return
    
    try {
      const newNodeId = await createNode({
        skilltreeId,
        label: 'New Skill',
        description: 'Add a description for this skill',
        x: Math.random() * 400 + 100,
        y: Math.random() * 300 + 100,
        status: 'not-started'
      })
      setSelectedNode(newNodeId)
    } catch {
      setError('Failed to create node')
    }
  }

  const handleNodesChange = async (updatedNodes: NodeDetails[]) => {
    for (const node of updatedNodes) {
      try {
        await updateNode({
          id: node._id as Id<"nodes">,
          x: node.x,
          y: node.y,
        })
      } catch (err) {
        console.error('Failed to update node position:', err)
      }
    }
  }

  const handleEdgeCreate = async (source: string, target: string) => {
    if (!skilltreeId) return
    
    try {
      await createEdge({
        skilltreeId,
        source: source as Id<"nodes">,
        target: target as Id<"nodes">,
      })
    } catch (err) {
      console.error('Failed to create edge:', err)
      setError('Failed to create connection')
    }
  }

  const handleEdgeDelete = async (edgeId: string) => {
    try {
      await deleteEdge({ id: edgeId as Id<"edges"> })
    } catch (err) {
      console.error('Failed to delete edge:', err)
      setError('Failed to delete connection')
    }
  }

  const handleNodeClick = (nodeId: string) => {
    setSelectedNode(nodeId)
  }

  const handleSave = async () => {
    setIsLoading(true)
    try {
      // Any final save operations can go here
      router.push('/dashboard')
    } catch (err) {
      setError('Failed to save changes')
    } finally {
      setIsLoading(false)
    }
  }

  if (skilltree === undefined || nodes === undefined || edges === undefined) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-green-600"></div>
      </div>
    )
  }

  if (!skilltree) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Navigation />
        <div className="max-w-2xl mx-auto px-4 py-16 text-center">
          <h1 className="text-2xl font-bold text-gray-900 mb-4">Skill Tree Not Found</h1>
          <Link href="/dashboard" className="text-green-600 hover:text-green-700">
            Return to Dashboard
          </Link>
        </div>
      </div>
    )
  }

  const selectedNodeData = selectedNode ? nodes.find(n => n._id === selectedNode) : null
  const displayData = localNodeData || selectedNodeData

  return (
    <div className="min-h-screen bg-gray-50">
      <Navigation />
      
      {/* Header */}
      <div className="bg-white border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center space-x-4">
              <Link
                href="/dashboard"
                className="inline-flex items-center text-sm text-gray-500 hover:text-gray-700"
              >
                <ArrowLeft className="h-4 w-4 mr-1" />
                Dashboard
              </Link>
              <div className="h-6 border-l border-gray-300" />
              <h1 className="text-lg font-semibold text-gray-900">{skilltree.title}</h1>
            </div>
            
            <div className="flex items-center space-x-3">
              <button
                onClick={handleAddNode}
                className="inline-flex items-center px-3 py-2 border border-gray-300 rounded-md text-sm font-medium text-gray-700 bg-white hover:bg-gray-50"
              >
                <Plus className="h-4 w-4 mr-2" />
                Add Node
              </button>
              <button
                onClick={handleSave}
                disabled={isLoading}
                className="inline-flex items-center px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-green-600 hover:bg-green-700 disabled:opacity-50"
              >
                <Save className="h-4 w-4 mr-2" />
                {isLoading ? 'Saving...' : 'Save & Exit'}
              </button>
            </div>
          </div>
        </div>
      </div>

      {error && (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="p-4 bg-red-50 border border-red-200 rounded-md">
            <p className="text-sm text-red-600">{error}</p>
          </div>
        </div>
      )}

      <div className="flex h-[calc(100vh-8rem)]">
        {/* Main Canvas */}
        <div className="flex-1">
          <SkillTreeCanvas
            nodes={nodes}
            edges={edges}
            onNodesChange={handleNodesChange}
            onEdgeCreate={handleEdgeCreate}
            onEdgeDelete={handleEdgeDelete}
            onNodeClick={handleNodeClick}
            readOnly={false}
          />
        </div>

        {/* Sidebar */}
        {displayData && selectedNode && (
          <div className="w-80 bg-white border-l shadow-lg">
            <div className="p-6">
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-lg font-semibold text-gray-900">Node Details</h3>
                <button
                  onClick={() => setSelectedNode(null)}
                  className="text-gray-400 hover:text-gray-600"
                >
                  ×
                </button>
              </div>
              
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Label
                  </label>
                  <input
                    type="text"
                    value={displayData.label}
                    onChange={(e) => {
                      setLocalNodeData(prev => prev ? { ...prev, label: e.target.value } : null)
                      debouncedUpdate(selectedNode, { label: e.target.value })
                    }}
                    className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-green-500 focus:border-green-500"
                  />
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Description
                  </label>
                  <textarea
                    rows={3}
                    value={displayData.description || ''}
                    onChange={(e) => {
                      setLocalNodeData(prev => prev ? { ...prev, description: e.target.value } : null)
                      debouncedUpdate(selectedNode, { description: e.target.value })
                    }}
                    className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-green-500 focus:border-green-500"
                  />
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Content URL
                  </label>
                  <input
                    type="url"
                    value={displayData.contentUrl || ''}
                    onChange={(e) => {
                      setLocalNodeData(prev => prev ? { ...prev, contentUrl: e.target.value } : null)
                      debouncedUpdate(selectedNode, { contentUrl: e.target.value })
                    }}
                    placeholder="https://..."
                    className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-green-500 focus:border-green-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Status
                  </label>
                  <select
                    value={displayData.status || 'not-started'}
                    onChange={(e) => {
                      setLocalNodeData(prev => prev ? { ...prev, status: e.target.value } : null)
                      updateNode({
                        id: selectedNode as Id<"nodes">,
                        status: e.target.value,
                      })
                    }}
                    className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-green-500 focus:border-green-500"
                  >
                    <option value="not-started">Not Started</option>
                    <option value="in-progress">In Progress</option>
                    <option value="completed">Completed</option>
                  </select>
                </div>

                <div className="pt-4 border-t border-gray-200">
                  <button
                    onClick={() => {
                      if (confirm('Are you sure you want to delete this node?')) {
                        deleteNode({ id: selectedNode as Id<"nodes"> })
                        setSelectedNode(null)
                      }
                    }}
                    className="w-full px-4 py-2 border border-red-300 rounded-md text-sm font-medium text-red-700 bg-red-50 hover:bg-red-100"
                  >
                    Delete Node
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}