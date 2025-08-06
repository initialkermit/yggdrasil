'use client'

import { useState } from 'react'
import { useQuery, useMutation } from 'convex/react'
import { useParams, useRouter } from 'next/navigation'
import { api } from '@/convex/_generated/api'
import { Id } from '@/convex/_generated/dataModel'
import Navigation from '@/components/Navigation'
import SkillTreeCanvas from '@/components/SkillTreeCanvas'
import { TreePine, Share2, Edit, Calendar, BookOpen, BookOpenCheck } from 'lucide-react'
import Link from 'next/link'
import ReactStarsRating from 'react-rating-stars-component'
import { Authenticated, Unauthenticated } from 'convex/react'
import { SignInButton } from '@clerk/nextjs'

export default function ViewSkillTree() {
  const params = useParams()
  const router = useRouter()
  const slug = params.slug as string
  
  const [selectedNode, setSelectedNode] = useState<string | null>(null)
  const [localRating, setLocalRating] = useState(0)

  // Queries
  const skilltree = useQuery(api.skilltrees.getBySlug, { slug })
  const currentUser = useQuery(api.users.getCurrentUser)
  const skilltreeId = skilltree?._id
  const nodes = useQuery(api.nodes.getBySkillTree, skilltreeId ? { skilltreeId } : "skip")
  const edges = useQuery(api.edges.getBySkillTree, skilltreeId ? { skilltreeId } : "skip")
  const ratingsData = useQuery(api.ratings.getSkillTreeRatings, skilltreeId ? { skilltreeId } : "skip")
  const userRating = useQuery(api.ratings.getUserRating, skilltreeId ? { skilltreeId } : "skip")
  const hasAddedToLearning = useQuery(api.user_progress.hasAddedToLearning, skilltreeId ? { skilltreeId } : "skip")
  const userProgress = useQuery(api.user_progress.getUserProgress, skilltreeId ? { skilltreeId } : "skip")

  // Mutations
  const addOrUpdateRating = useMutation(api.ratings.addOrUpdateRating)
  const addSkilltreeToLearning = useMutation(api.user_progress.addSkilltreeToLearning)
  const removeSkilltreeFromLearning = useMutation(api.user_progress.removeSkilltreeFromLearning)
  const updateNodeProgress = useMutation(api.user_progress.updateNodeProgress)
  const forkSkilltree = useMutation(api.skilltrees.fork)

  const handleNodeClick = (nodeId: string) => {
    setSelectedNode(nodeId)
  }

  const handleRatingChange = async (newRating: number) => {
    if (!skilltree) return
    
    try {
      await addOrUpdateRating({
        skilltreeId: skilltree._id,
        rating: newRating,
      })
      setLocalRating(newRating)
    } catch (err) {
      console.error('Failed to submit rating:', err)
    }
  }

  const handleShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: skilltree?.title || 'Skill Tree',
          text: skilltree?.description || 'Check out this skill tree!',
          url: window.location.href,
        })
      } catch {
        // Fall back to clipboard
        await navigator.clipboard.writeText(window.location.href)
      }
    } else {
      // Fallback to clipboard
      await navigator.clipboard.writeText(window.location.href)
    }
  }

  const handleAddToLearning = async () => {
    if (!skilltree) return
    try {
      await addSkilltreeToLearning({ skilltreeId: skilltree._id })
    } catch (err) {
      console.error('Failed to add to learning:', err)
    }
  }

  const handleRemoveFromLearning = async () => {
    if (!skilltree) return
    try {
      await removeSkilltreeFromLearning({ skilltreeId: skilltree._id })
    } catch (err) {
      console.error('Failed to remove from learning:', err)
    }
  }

  const handleNodeProgressUpdate = async (nodeId: string, status: string) => {
    try {
      await updateNodeProgress({ nodeId: nodeId as Id<"nodes">, status })
    } catch (err) {
      console.error('Failed to update node progress:', err)
    }
  }

  const handleFork = async () => {
    if (!skilltree) return
    try {
      const forkedSkilltreeId = await forkSkilltree({ skilltreeId: skilltree._id })
      router.push(`/edit/${forkedSkilltreeId}`)
    } catch (err) {
      console.error('Failed to fork skilltree:', err)
    }
  }

  if (skilltree === undefined) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-green-600"></div>
      </div>
    )
  }

  if (!skilltree || !skilltree.isPublic) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Navigation />
        <div className="max-w-2xl mx-auto px-4 py-16 text-center">
          <TreePine className="mx-auto h-16 w-16 text-gray-400 mb-4" />
          <h1 className="text-2xl font-bold text-gray-900 mb-4">
            {!skilltree ? 'Skill Tree Not Found' : 'This skill tree is private'}
          </h1>
          <p className="text-gray-600 mb-6">
            {!skilltree 
              ? 'The skill tree you\'re looking for doesn\'t exist or has been removed.' 
              : 'This skill tree is not publicly visible.'
            }
          </p>
          <Link 
            href="/discover" 
            className="inline-flex items-center px-4 py-2 border border-transparent text-base font-medium rounded-md text-white bg-green-600 hover:bg-green-700"
          >
            Explore Other Trees
          </Link>
        </div>
      </div>
    )
  }

  if (!nodes || !edges) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-green-600"></div>
      </div>
    )
  }

  const selectedNodeData = selectedNode ? nodes.find(n => n._id === selectedNode) : null
  const avgRating = ratingsData?.averageRating || 0
  const ratingCount = ratingsData?.totalRatings || 0
  const currentUserRating = userRating || localRating
  const isInLearningMode = hasAddedToLearning || false
  
  // Create a map of node progress for quick lookup
  const progressMap = new Map()
  userProgress?.forEach(p => {
    progressMap.set(p.nodeId, p.status)
  })
  
  // Get the selected node's progress status
  const selectedNodeProgress = selectedNode ? progressMap.get(selectedNode) || 'not-started' : 'not-started'

  const formatDate = (timestamp: number) => {
    return new Date(timestamp).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    })
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Navigation />
      
      {/* Header */}
      <div className="bg-white border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="flex items-start justify-between">
            <div className="flex-1">
              <div className="flex items-center space-x-3 mb-4">
                <TreePine className="h-8 w-8 text-green-600" />
                <div>
                  <h1 className="text-3xl font-bold text-gray-900">{skilltree.title}</h1>
                  <div className="flex items-center space-x-4 mt-2 text-sm text-gray-500">
                    <div className="flex items-center">
                      <Calendar className="h-4 w-4 mr-1" />
                      <span>Created {formatDate(skilltree._creationTime)}</span>
                    </div>
                    {skilltree.author && (
                      <div className="flex items-center">
                        <span>by</span>
                        <Link 
                          href={currentUser?._id === skilltree.author._id ? `/dashboard` : `/profile/${skilltree.author.slug || skilltree.author._id}`}
                          className="ml-1 text-green-600 hover:text-green-700 font-medium"
                        >
                          {skilltree.author.name}
                        </Link>
                        {skilltree.originalCreator && (
                          <span className="ml-2 text-xs text-gray-500">
                            (forked from{' '}
                            <Link 
                              href={`/profile/${skilltree.originalCreator.slug || skilltree.originalCreator._id}`}
                              className="text-green-600 hover:text-green-700"
                            >
                              {skilltree.originalCreator.name}
                            </Link>
                            )
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </div>
              
              {skilltree.description && (
                <p className="text-gray-600 text-lg max-w-3xl">{skilltree.description}</p>
              )}
              
              {/* Rating Section */}
              <div className="mt-6 flex items-center space-x-6">
                <div className="flex items-center space-x-2">
                  <ReactStarsRating
                    count={5}
                    value={avgRating}
                    size={24}
                    edit={false}
                    color="#d1d5db"
                    activeColor="#fbbf24"
                  />
                  <span className="text-sm text-gray-600">
                    {avgRating.toFixed(1)} ({ratingCount} rating{ratingCount !== 1 ? 's' : ''})
                  </span>
                </div>
                
                <Authenticated>
                  <div className="h-6 border-l border-gray-300" />
                  
                  <div className="flex items-center space-x-2">
                    <span className="text-sm text-gray-600">Rate this tree:</span>
                    <ReactStarsRating
                      count={5}
                      value={currentUserRating}
                      onChange={handleRatingChange}
                      size={20}
                      edit={true}
                      color="#d1d5db"
                      activeColor="#fbbf24"
                    />
                  </div>
                </Authenticated>
                <Unauthenticated>
                  <div className="h-6 border-l border-gray-300" />
                  <div className="flex items-center space-x-2">
                    <span className="text-sm text-gray-600">Sign in to rate this tree</span>
                  </div>
                </Unauthenticated>
              </div>
            </div>
            
            <div className="flex items-center space-x-3 ml-6">
              <button
                onClick={handleShare}
                className="inline-flex items-center px-4 py-2 border border-gray-300 rounded-md text-sm font-medium text-gray-700 bg-white hover:bg-gray-50"
              >
                <Share2 className="h-4 w-4 mr-2" />
                Share
              </button>
              
              <Authenticated>
                {isInLearningMode ? (
                  <button
                    onClick={handleRemoveFromLearning}
                    className="inline-flex items-center px-4 py-2 border border-gray-300 rounded-md text-sm font-medium text-gray-700 bg-white hover:bg-gray-50"
                  >
                    <BookOpenCheck className="h-4 w-4 mr-2" />
                    Remove from Learning
                  </button>
                ) : (
                  <button
                    onClick={handleAddToLearning}
                    className="inline-flex items-center px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-green-600 hover:bg-green-700"
                  >
                    <BookOpen className="h-4 w-4 mr-2" />
                    Add to My Learning
                  </button>
                )}
              </Authenticated>
              
              <Unauthenticated>
                <SignInButton>
                  <button className="inline-flex items-center px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-green-600 hover:bg-green-700">
                    <BookOpen className="h-4 w-4 mr-2" />
                    Sign in to Learn
                  </button>
                </SignInButton>
              </Unauthenticated>
              
              <Authenticated>
                <button
                  onClick={handleFork}
                  className="inline-flex items-center px-4 py-2 border border-gray-300 rounded-md text-sm font-medium text-gray-700 bg-white hover:bg-gray-50"
                >
                  <Edit className="h-4 w-4 mr-2" />
                  Fork & Edit
                </button>
              </Authenticated>
              
              <Unauthenticated>
                <SignInButton>
                  <button className="inline-flex items-center px-4 py-2 border border-gray-300 rounded-md text-sm font-medium text-gray-700 bg-white hover:bg-gray-50">
                    <Edit className="h-4 w-4 mr-2" />
                    Sign in to Fork
                  </button>
                </SignInButton>
              </Unauthenticated>
            </div>
          </div>
        </div>
      </div>

      <div className="flex h-[calc(100vh-12rem)]">
        {/* Main Canvas */}
        <div className="flex-1">
          <SkillTreeCanvas
            nodes={nodes.map(node => ({
              ...node,
              status: isInLearningMode ? (progressMap.get(node._id) || 'not-started') : node.status
            }))}
            edges={edges}
            onNodeClick={handleNodeClick}
            readOnly={true}
          />
        </div>

        {/* Node Details Sidebar */}
        {selectedNodeData && (
          <div className="w-80 bg-white border-l shadow-lg">
            <div className="p-6">
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-lg font-semibold text-gray-900">{selectedNodeData.label}</h3>
                <button
                  onClick={() => setSelectedNode(null)}
                  className="text-gray-400 hover:text-gray-600 text-xl"
                >
                  ×
                </button>
              </div>
              
              <div className="space-y-4">
                {selectedNodeData.description && (
                  <div>
                    <h4 className="text-sm font-medium text-gray-900 mb-2">Description</h4>
                    <p className="text-sm text-gray-600">{selectedNodeData.description}</p>
                  </div>
                )}
                
                {selectedNodeData.bodyText && (
                  <div>
                    <h4 className="text-sm font-medium text-gray-900 mb-2">Content</h4>
                    <div className="text-sm text-gray-600 whitespace-pre-wrap">{selectedNodeData.bodyText}</div>
                  </div>
                )}
                
                {selectedNodeData.images && selectedNodeData.images.length > 0 && (
                  <div>
                    <h4 className="text-sm font-medium text-gray-900 mb-2">Images</h4>
                    <div className="space-y-2">
                      {selectedNodeData.images.map((imageUrl, index) => (
                        imageUrl && (
                          <div key={index}>
                            <img 
                              src={imageUrl} 
                              alt={`Image ${index + 1}`}
                              className="w-full rounded-md border border-gray-200"
                              onError={(e) => {
                                e.currentTarget.style.display = 'none'
                              }}
                            />
                          </div>
                        )
                      ))}
                    </div>
                  </div>
                )}
                
                {selectedNodeData.videos && selectedNodeData.videos.length > 0 && (
                  <div>
                    <h4 className="text-sm font-medium text-gray-900 mb-2">Videos</h4>
                    <div className="space-y-2">
                      {selectedNodeData.videos.map((videoUrl, index) => (
                        videoUrl && (
                          <div key={index}>
                            <a
                              href={videoUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center text-sm text-green-600 hover:text-green-700"
                            >
                              Watch Video {selectedNodeData.videos!.length > 1 ? `${index + 1}` : ''} →
                            </a>
                          </div>
                        )
                      ))}
                    </div>
                  </div>
                )}
                
                {selectedNodeData.references && selectedNodeData.references.length > 0 && (
                  <div>
                    <h4 className="text-sm font-medium text-gray-900 mb-2">References</h4>
                    <div className="space-y-2">
                      {selectedNodeData.references.map((ref, index) => (
                        ref.url && (
                          <div key={index} className="flex items-start space-x-2">
                            <div className="flex-1">
                              <div className="text-sm font-medium text-gray-900">{ref.title || 'Reference'}</div>
                              {ref.type && (
                                <div className="text-xs text-gray-500 capitalize">{ref.type}</div>
                              )}
                              <a
                                href={ref.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-sm text-green-600 hover:text-green-700"
                              >
                                Open Reference →
                              </a>
                            </div>
                          </div>
                        )
                      ))}
                    </div>
                  </div>
                )}
                
                {selectedNodeData.contentUrl && (
                  <div>
                    <h4 className="text-sm font-medium text-gray-900 mb-2">Learning Resource</h4>
                    <a
                      href={selectedNodeData.contentUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center text-sm text-green-600 hover:text-green-700"
                    >
                      Open Resource →
                    </a>
                  </div>
                )}
                
                <div>
                  <h4 className="text-sm font-medium text-gray-900 mb-2">Status</h4>
                  {isInLearningMode ? (
                    <div className="space-y-2">
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          onClick={() => handleNodeProgressUpdate(selectedNode!, 'not-started')}
                          className={`px-3 py-1 rounded-md text-xs font-medium transition-colors ${
                            selectedNodeProgress === 'not-started'
                              ? 'bg-gray-200 text-gray-800'
                              : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                          }`}
                        >
                          Not Started
                        </button>
                        <button
                          onClick={() => handleNodeProgressUpdate(selectedNode!, 'in-progress')}
                          className={`px-3 py-1 rounded-md text-xs font-medium transition-colors ${
                            selectedNodeProgress === 'in-progress'
                              ? 'bg-yellow-200 text-yellow-800'
                              : 'bg-yellow-100 text-yellow-600 hover:bg-yellow-200'
                          }`}
                        >
                          In Progress
                        </button>
                        <button
                          onClick={() => handleNodeProgressUpdate(selectedNode!, 'completed')}
                          className={`px-3 py-1 rounded-md text-xs font-medium transition-colors ${
                            selectedNodeProgress === 'completed'
                              ? 'bg-green-200 text-green-800'
                              : 'bg-green-100 text-green-600 hover:bg-green-200'
                          }`}
                        >
                          Completed
                        </button>
                        <button
                          onClick={() => handleNodeProgressUpdate(selectedNode!, 'skipped')}
                          className={`px-3 py-1 rounded-md text-xs font-medium transition-colors ${
                            selectedNodeProgress === 'skipped'
                              ? 'bg-gray-300 text-gray-800'
                              : 'bg-gray-50 text-gray-600 hover:bg-gray-200'
                          }`}
                        >
                          Skipped
                        </button>
                      </div>
                      <p className="text-xs text-gray-500">
                        Click to update your progress on this skill
                      </p>
                    </div>
                  ) : (
                    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                      selectedNodeData.status === 'completed' 
                        ? 'bg-green-100 text-green-800' 
                        : selectedNodeData.status === 'in-progress'
                        ? 'bg-yellow-100 text-yellow-800'
                        : selectedNodeData.status === 'skipped'
                        ? 'bg-gray-200 text-gray-600'
                        : 'bg-gray-100 text-gray-800'
                    }`}>
                      {selectedNodeData.status === 'completed' 
                        ? 'Completed' 
                        : selectedNodeData.status === 'in-progress'
                        ? 'In Progress'
                        : selectedNodeData.status === 'skipped'
                        ? 'Skipped'
                        : 'Not Started'
                      }
                    </span>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}