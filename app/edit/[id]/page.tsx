'use client'

import { useState, useEffect, useMemo } from 'react'
import { useQuery, useMutation } from 'convex/react'
import { useRouter, useParams } from 'next/navigation'
import { api } from '@/convex/_generated/api'
import Navigation from '@/components/Navigation'
import SkillTreeCanvas from '@/components/SkillTreeCanvas'
import { ArrowLeft, Save, Plus, Edit } from 'lucide-react'
import Link from 'next/link'
import { Id } from '@/convex/_generated/dataModel'

interface NodeDetails {
  _id: string
  label: string
  description?: string
  bodyText?: string
  images?: string[]
  videos?: string[]
  references?: Array<{
    title: string
    url: string
    type?: string
  }>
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
  const [isEditingHeader, setIsEditingHeader] = useState(false)
  const [headerData, setHeaderData] = useState({
    title: '',
    description: '',
    isPublic: true
  })
  
  // Local state for form inputs to prevent lag
  const [localNodeData, setLocalNodeData] = useState<{
    label: string
    description: string
    bodyText: string
    images: string[]
    videos: string[]
    references: Array<{
      title: string
      url: string
      type?: string
    }>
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
  const updateSkilltree = useMutation(api.skilltrees.update)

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

  // Initialize header data when skilltree loads
  useEffect(() => {
    if (skilltree) {
      setHeaderData({
        title: skilltree.title,
        description: skilltree.description || '',
        isPublic: skilltree.isPublic
      })
    }
  }, [skilltree])

  // Update local state when selected node changes
  useEffect(() => {
    if (selectedNode && nodes) {
      const nodeData = nodes.find(n => n._id === selectedNode)
      if (nodeData) {
        setLocalNodeData({
          label: nodeData.label,
          description: nodeData.description || '',
          bodyText: nodeData.bodyText || '',
          images: nodeData.images || [],
          videos: nodeData.videos || [],
          references: nodeData.references || [],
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

  const handleSaveHeader = async () => {
    if (!skilltreeId) return
    try {
      await updateSkilltree({
        id: skilltreeId,
        title: headerData.title.trim(),
        description: headerData.description.trim() || undefined,
        isPublic: headerData.isPublic
      })
      setIsEditingHeader(false)
    } catch (err) {
      console.error('Failed to update skilltree:', err)
      setError('Failed to update skill tree details')
    }
  }

  const handleSave = async () => {
    setIsLoading(true)
    try {
      // Any final save operations can go here
      router.push('/dashboard')
    } catch {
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
            <div className="flex items-center space-x-4 flex-1">
              <Link
                href="/dashboard"
                className="inline-flex items-center text-sm text-gray-500 hover:text-gray-700"
              >
                <ArrowLeft className="h-4 w-4 mr-1" />
                Dashboard
              </Link>
              <div className="h-6 border-l border-gray-300" />
              {isEditingHeader ? (
                <div className="flex-1 flex items-center space-x-3">
                  <div className="flex-1 space-y-2">
                    <input
                      type="text"
                      value={headerData.title}
                      onChange={(e) => setHeaderData(prev => ({ ...prev, title: e.target.value }))}
                      className="w-full text-lg font-semibold border border-gray-300 rounded-md px-3 py-1 focus:outline-none focus:ring-green-500 focus:border-green-500"
                      placeholder="Tree title"
                    />
                    <input
                      type="text"
                      value={headerData.description}
                      onChange={(e) => setHeaderData(prev => ({ ...prev, description: e.target.value }))}
                      className="w-full text-sm border border-gray-300 rounded-md px-3 py-1 focus:outline-none focus:ring-green-500 focus:border-green-500"
                      placeholder="Tree description (optional)"
                    />
                    <label className="flex items-center text-sm">
                      <input
                        type="checkbox"
                        checked={headerData.isPublic}
                        onChange={(e) => setHeaderData(prev => ({ ...prev, isPublic: e.target.checked }))}
                        className="mr-2 h-4 w-4 text-green-600 focus:ring-green-500 border-gray-300 rounded"
                      />
                      Make this tree public
                    </label>
                  </div>
                  <div className="flex space-x-2">
                    <button
                      onClick={handleSaveHeader}
                      className="px-3 py-1 bg-green-600 text-white rounded-md text-sm hover:bg-green-700"
                    >
                      Save
                    </button>
                    <button
                      onClick={() => {
                        setIsEditingHeader(false)
                        // Reset to original values
                        if (skilltree) {
                          setHeaderData({
                            title: skilltree.title,
                            description: skilltree.description || '',
                            isPublic: skilltree.isPublic
                          })
                        }
                      }}
                      className="px-3 py-1 border border-gray-300 rounded-md text-sm hover:bg-gray-50"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              ) : (
                <div className="flex-1 flex items-center justify-between">
                  <div>
                    <h1 className="text-lg font-semibold text-gray-900">{skilltree.title}</h1>
                    {skilltree.description && (
                      <p className="text-sm text-gray-600">{skilltree.description}</p>
                    )}
                    <div className="flex items-center text-xs text-gray-500 mt-1">
                      <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${
                        skilltree.isPublic 
                          ? 'bg-green-100 text-green-800' 
                          : 'bg-gray-100 text-gray-800'
                      }`}>
                        {skilltree.isPublic ? 'Public' : 'Private'}
                      </span>
                    </div>
                  </div>
                  <button
                    onClick={() => setIsEditingHeader(true)}
                    className="p-2 text-gray-400 hover:text-gray-600 rounded-md hover:bg-gray-100"
                    title="Edit tree details"
                  >
                    <Edit className="h-4 w-4" />
                  </button>
                </div>
              )}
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
            onNodeDelete={(nodeId) => {
              if (confirm('Are you sure you want to delete this node?')) {
                deleteNode({ id: nodeId as Id<"nodes"> })
                if (selectedNode === nodeId) {
                  setSelectedNode(null)
                }
              }
            }}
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
                    Body Text
                  </label>
                  <textarea
                    rows={4}
                    value={displayData.bodyText || ''}
                    onChange={(e) => {
                      setLocalNodeData(prev => prev ? { ...prev, bodyText: e.target.value } : null)
                      debouncedUpdate(selectedNode, { bodyText: e.target.value })
                    }}
                    placeholder="Detailed explanation, learning content, etc."
                    className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-green-500 focus:border-green-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Images (URLs)
                  </label>
                  {displayData.images && displayData.images.map((imageUrl, index) => (
                    <div key={index} className="flex space-x-2 mb-2">
                      <input
                        type="url"
                        value={imageUrl}
                        onChange={(e) => {
                          const newImages = [...(displayData.images || [])]
                          newImages[index] = e.target.value
                          setLocalNodeData(prev => prev ? { ...prev, images: newImages } : null)
                          debouncedUpdate(selectedNode, { images: newImages })
                        }}
                        placeholder="https://example.com/image.jpg"
                        className="flex-1 border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-green-500 focus:border-green-500"
                      />
                      <button
                        onClick={() => {
                          const newImages = displayData.images?.filter((_, i) => i !== index) || []
                          setLocalNodeData(prev => prev ? { ...prev, images: newImages } : null)
                          debouncedUpdate(selectedNode, { images: newImages })
                        }}
                        className="px-3 py-2 text-red-600 hover:text-red-800"
                      >
                        ×
                      </button>
                    </div>
                  ))}
                  <button
                    onClick={() => {
                      const newImages = [...(displayData.images || []), '']
                      setLocalNodeData(prev => prev ? { ...prev, images: newImages } : null)
                    }}
                    className="text-sm text-green-600 hover:text-green-700"
                  >
                    + Add Image
                  </button>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Videos (URLs)
                  </label>
                  {displayData.videos && displayData.videos.map((videoUrl, index) => (
                    <div key={index} className="flex space-x-2 mb-2">
                      <input
                        type="url"
                        value={videoUrl}
                        onChange={(e) => {
                          const newVideos = [...(displayData.videos || [])]
                          newVideos[index] = e.target.value
                          setLocalNodeData(prev => prev ? { ...prev, videos: newVideos } : null)
                          debouncedUpdate(selectedNode, { videos: newVideos })
                        }}
                        placeholder="https://youtube.com/watch?v=..."
                        className="flex-1 border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-green-500 focus:border-green-500"
                      />
                      <button
                        onClick={() => {
                          const newVideos = displayData.videos?.filter((_, i) => i !== index) || []
                          setLocalNodeData(prev => prev ? { ...prev, videos: newVideos } : null)
                          debouncedUpdate(selectedNode, { videos: newVideos })
                        }}
                        className="px-3 py-2 text-red-600 hover:text-red-800"
                      >
                        ×
                      </button>
                    </div>
                  ))}
                  <button
                    onClick={() => {
                      const newVideos = [...(displayData.videos || []), '']
                      setLocalNodeData(prev => prev ? { ...prev, videos: newVideos } : null)
                    }}
                    className="text-sm text-green-600 hover:text-green-700"
                  >
                    + Add Video
                  </button>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    References
                  </label>
                  {displayData.references && displayData.references.map((ref, index) => (
                    <div key={index} className="border border-gray-200 rounded-md p-3 mb-2 space-y-2">
                      <input
                        type="text"
                        value={ref.title}
                        onChange={(e) => {
                          const newRefs = [...(displayData.references || [])]
                          newRefs[index] = { ...newRefs[index], title: e.target.value }
                          setLocalNodeData(prev => prev ? { ...prev, references: newRefs } : null)
                          debouncedUpdate(selectedNode, { references: newRefs })
                        }}
                        placeholder="Reference title"
                        className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-green-500 focus:border-green-500"
                      />
                      <div className="flex space-x-2">
                        <input
                          type="url"
                          value={ref.url}
                          onChange={(e) => {
                            const newRefs = [...(displayData.references || [])]
                            newRefs[index] = { ...newRefs[index], url: e.target.value }
                            setLocalNodeData(prev => prev ? { ...prev, references: newRefs } : null)
                            debouncedUpdate(selectedNode, { references: newRefs })
                          }}
                          placeholder="https://..."
                          className="flex-1 border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-green-500 focus:border-green-500"
                        />
                        <select
                          value={ref.type || ''}
                          onChange={(e) => {
                            const newRefs = [...(displayData.references || [])]
                            newRefs[index] = { ...newRefs[index], type: e.target.value || undefined }
                            setLocalNodeData(prev => prev ? { ...prev, references: newRefs } : null)
                            debouncedUpdate(selectedNode, { references: newRefs })
                          }}
                          className="border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-green-500 focus:border-green-500"
                        >
                          <option value="">Type</option>
                          <option value="article">Article</option>
                          <option value="video">Video</option>
                          <option value="book">Book</option>
                          <option value="course">Course</option>
                          <option value="documentation">Documentation</option>
                        </select>
                        <button
                          onClick={() => {
                            const newRefs = displayData.references?.filter((_, i) => i !== index) || []
                            setLocalNodeData(prev => prev ? { ...prev, references: newRefs } : null)
                            debouncedUpdate(selectedNode, { references: newRefs })
                          }}
                          className="px-3 py-2 text-red-600 hover:text-red-800"
                        >
                          ×
                        </button>
                      </div>
                    </div>
                  ))}
                  <button
                    onClick={() => {
                      const newRefs = [...(displayData.references || []), { title: '', url: '' }]
                      setLocalNodeData(prev => prev ? { ...prev, references: newRefs } : null)
                    }}
                    className="text-sm text-green-600 hover:text-green-700"
                  >
                    + Add Reference
                  </button>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Content URL (Legacy)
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
                  <p className="text-xs text-gray-500 mt-1">For backward compatibility. Use the sections above instead.</p>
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
                    <option value="skipped">Skipped</option>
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