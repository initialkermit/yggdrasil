'use client'

import { useState, useEffect } from 'react'
import { useSearchParams, usePathname, useRouter } from 'next/navigation'
import { useQuery, useMutation } from 'convex/react'
import { api } from '@/convex/_generated/api'
import { Id } from '@/convex/_generated/dataModel'
import Navigation from '@/components/Navigation'
import DeleteConfirmModal from '@/components/DeleteConfirmModal'
import Link from 'next/link'
import { Plus, TreePine, Edit, Eye, Trash2, User, Star, TrendingUp, Settings } from 'lucide-react'

type TabType = 'published' | 'private' | 'learning'

export default function Dashboard() {
  const [activeTab, setActiveTab] = useState<TabType>('published')
  const searchParams = useSearchParams()
  const pathname = usePathname()
  const router = useRouter()
  const successMessage = searchParams.get('success')
  const [showSuccessAlert, setShowSuccessAlert] = useState(false)
  const [currentAlertMessage, setCurrentAlertMessage] = useState('')
  const [deletingId, setDeletingId] = useState<string | null>(null)
  const [deleteModal, setDeleteModal] = useState<{ isOpen: boolean; tree: { _id: string; title: string } | null }>({
    isOpen: false,
    tree: null
  })

  // Queries
  const currentUser = useQuery(api.users.getCurrentUser)
  const userStats = useQuery(api.users.getUserProfileStats, currentUser?._id ? { userId: currentUser._id } : "skip")
  const allTrees = useQuery(api.skilltrees.getByUser)
  const privateTrees = useQuery(api.skilltrees.getUserPrivateSkilltrees)
  const learningTrees = useQuery(api.skilltrees.getUserLearningSkilltrees, {})
  
  // Mutations
  const deleteSkilltree = useMutation(api.skilltrees.remove)
  const removeSkilltreeFromLearning = useMutation(api.user_progress.removeSkilltreeFromLearning)

  const publicTrees = allTrees?.filter(tree => tree.isPublic) || []

  useEffect(() => {
    if (currentAlertMessage) {
      setShowSuccessAlert(true)

      const timerId = setTimeout(() => {
        setShowSuccessAlert(false) // Hide the message after 3 seconds
      }, 3000);

      return () => { // Cleanup function
        clearTimeout(timerId); // Clear the timer if component unmounts or dependencies change
      };
    }
  }, [currentAlertMessage, setShowSuccessAlert, router, pathname]);

  // New useEffect for reading URL and cleaning it
  useEffect(() => {
    if (successMessage) {
      setCurrentAlertMessage(successMessage) // Store the message in local state
      router.replace(pathname) // Clear the URL parameter immediately
    }
  }, [successMessage, setCurrentAlertMessage, router, pathname]);

  const handleDeleteClick = (skilltreeId: string, title: string) => {
    setDeleteModal({
      isOpen: true,
      tree: { _id: skilltreeId, title }
    })
  }

  const handleDeleteConfirm = async () => {
    if (!deleteModal.tree) return
    
    setDeletingId(deleteModal.tree._id)
    try {
      await deleteSkilltree({ id: deleteModal.tree._id as Id<"skilltrees"> })
      setDeleteModal({ isOpen: false, tree: null })
    } catch (err) {
      console.error('Failed to delete skilltree:', err)
    } finally {
      setDeletingId(null)
    }
  }

  const handleDeleteCancel = () => {
    setDeleteModal({ isOpen: false, tree: null })
  }

  const handleRemoveFromLearning = async (skilltreeId: string, title: string) => {
    if (!confirm(`Remove "${title}" from your learning library?`)) {
      return
    }

    try {
      await removeSkilltreeFromLearning({ skilltreeId: skilltreeId as Id<"skilltrees"> })
    } catch (err) {
      console.error('Failed to remove from learning:', err)
      alert('Failed to remove from learning. Please try again.')
    }
  }

  const formatDate = (timestamp: number) => {
    return new Date(timestamp).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    })
  }

  const renderTreeGrid = (trees: Array<{
    _id: string;
    title: string;
    description?: string;
    isPublic: boolean;
    _creationTime: number;
    slug: string;
    addedAt?: number;
  }> | undefined, isLearning = false) => {
    if (!trees) {
      return (
        <div className="flex justify-center py-8">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-green-600"></div>
        </div>
      )
    }

    if (trees.length === 0) {
      const emptyState = {
        published: {
          icon: TreePine,
          title: "No published trees",
          description: "Create your first public skill tree to share with the community!"
        },
        private: {
          icon: TreePine,
          title: "No private trees",
          description: "Create a private skill tree for personal use or draft work."
        },
        learning: {
          icon: TrendingUp,
          title: "No learning trees",
          description: "Add skill trees to your learning library to track your progress."
        }
      }

      const current = emptyState[activeTab as keyof typeof emptyState]
      const Icon = current.icon

      return (
        <div className="text-center py-12">
          <Icon className="mx-auto h-12 w-12 text-gray-400" />
          <h3 className="mt-2 text-sm font-medium text-gray-900">{current.title}</h3>
          <p className="mt-1 text-sm text-gray-500">{current.description}</p>
          {activeTab !== 'learning' && (
            <div className="mt-6">
              <Link
                href="/create"
                className="inline-flex items-center px-4 py-2 border border-transparent shadow-sm text-sm font-medium rounded-md text-white bg-green-600 hover:bg-green-700"
              >
                <Plus className="h-4 w-4 mr-2" />
                Create New Tree
              </Link>
            </div>
          )}
        </div>
      )
    }

    return (
      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {trees.map((tree) => (
          <div key={tree._id} className="relative">
            <Link 
              href={isLearning ? `/tree/${tree.slug}` : (tree.isPublic ? `/tree/${tree.slug}` : `/edit/${tree._id}`)}
              className="block bg-white overflow-hidden shadow rounded-lg hover:shadow-md transition-shadow cursor-pointer"
            >
              <div className="p-6">
                <div className="flex items-start justify-between mb-4">
                  <div className="flex items-start space-x-3 min-w-0 flex-1">
                    <TreePine className="h-8 w-8 text-green-600 flex-shrink-0" />
                    <div className="min-w-0 flex-1">
                      <h3 className="text-lg font-medium text-gray-900 truncate hover:text-green-600 transition-colors">
                        {tree.title}
                      </h3>
                      {tree.description && (
                        <p className="text-sm text-gray-500 mt-1 line-clamp-2">
                          {tree.description}
                        </p>
                      )}
                    </div>
                  </div>
                </div>
                
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2 text-sm text-gray-500">
                    {!isLearning && (
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                        tree.isPublic 
                          ? 'bg-green-100 text-green-800' 
                          : 'bg-gray-100 text-gray-800'
                      }`}>
                        {tree.isPublic ? 'Public' : 'Private'}
                      </span>
                    )}
                    <span>{formatDate(isLearning && tree.addedAt ? tree.addedAt : tree._creationTime)}</span>
                  </div>
                </div>
              </div>
            </Link>
            
            {/* Action buttons overlay */}
            <div className="absolute top-4 right-4 flex space-x-1 opacity-0 hover:opacity-100 transition-opacity">
              {isLearning ? (
                <>
                  <button
                    onClick={(e) => {
                      e.preventDefault()
                      e.stopPropagation()
                      handleRemoveFromLearning(tree._id, tree.title)
                    }}
                    className="p-2 bg-white shadow-lg rounded-md text-gray-400 hover:text-red-600 border"
                    title="Remove from Learning"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </>
              ) : (
                <>
                  <Link
                    href={`/edit/${tree._id}`}
                    className="p-2 bg-white shadow-lg rounded-md text-gray-400 hover:text-gray-600 border"
                    title="Edit"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <Edit className="h-4 w-4" />
                  </Link>
                  {tree.isPublic && (
                    <Link
                      href={`/tree/${tree.slug}`}
                      className="p-2 bg-white shadow-lg rounded-md text-gray-400 hover:text-gray-600 border"
                      title="View Public"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <Eye className="h-4 w-4" />
                    </Link>
                  )}
                  <button
                    onClick={(e) => {
                      e.preventDefault()
                      e.stopPropagation()
                      handleDeleteClick(tree._id, tree.title)
                    }}
                    disabled={deletingId === tree._id}
                    className="p-2 bg-white shadow-lg rounded-md text-gray-400 hover:text-red-600 disabled:opacity-50 border"
                    title="Delete"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </>
              )}
            </div>
          </div>
        ))}
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Navigation />
      
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">

        {currentAlertMessage && showSuccessAlert && (
        <div className="p-4 bg-green-50 border border-green-200 rounded-md text-green-600 mb-4">
          <p>{currentAlertMessage}</p>
        </div>
        )}

        {/* Profile Header */}
        <div className="bg-white shadow rounded-lg mb-8">
          <div className="px-6 py-8">
            <div className="flex items-start justify-between">
              <div className="flex items-start space-x-6">
                <div className="flex-shrink-0">
                  <div className="h-20 w-20 bg-green-600 rounded-full flex items-center justify-center overflow-hidden">
                    {currentUser?.profilePicture ? (
                      <img 
                        src={currentUser.profilePicture} 
                        alt={currentUser.name} 
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <User className="h-10 w-10 text-white" />
                    )}
                  </div>
                </div>
                
                <div className="flex-1">
                  <div className="flex items-center space-x-3">
                    <div>
                      <h1 className="text-3xl font-bold text-gray-900">
                        {currentUser?.name || 'My Dashboard'}
                      </h1>
                      {currentUser?.username && (
                        <span className="text-lg text-gray-500">@{currentUser.username}</span>
                      )}
                    </div>
                    <Link
                      href="/profile/settings"
                      className="p-2 text-gray-400 hover:text-gray-600 rounded-md hover:bg-gray-100"
                      title="Profile Settings"
                    >
                      <Settings className="h-5 w-5" />
                    </Link>
                  </div>
                  <div className="mt-2">
                    {currentUser?.bio ? (
                      <p className="text-gray-600">{currentUser.bio}</p>
                    ) : (
                      <p className="text-gray-600">Manage your skill trees and learning progress</p>
                    )}
                  </div>
                  
                  {/* Statistics */}
                  {userStats && (
                    <div className="mt-6 grid grid-cols-1 sm:grid-cols-3 gap-6">
                      <div className="text-center">
                        <div className="text-2xl font-bold text-gray-900">
                          {userStats.publicTreesCount}
                        </div>
                        <div className="text-sm text-gray-500">Trees Published</div>
                      </div>
                      
                      <div className="text-center">
                        <div className="flex items-center justify-center space-x-1">
                          <span className="text-2xl font-bold text-gray-900">
                            {userStats.averageRating.toFixed(1)}
                          </span>
                          <Star className="h-5 w-5 text-yellow-400" />
                        </div>
                        <div className="text-sm text-gray-500">Average Rating</div>
                      </div>
                      
                      <div className="text-center">
                        <div className="text-2xl font-bold text-gray-900">
                          {userStats.learningLibraryCount}
                        </div>
                        <div className="text-sm text-gray-500">Trees Learning</div>
                      </div>
                    </div>
                  )}
                </div>
              </div>
              
              <Link
                href="/create"
                className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-green-600 hover:bg-green-700"
              >
                <Plus className="h-4 w-4 mr-2" />
                Create New Tree
              </Link>
            </div>
          </div>
        </div>

        {/* Tabs */}
        <div className="bg-white shadow rounded-lg">
          <div className="border-b border-gray-200">
            <nav className="px-6 flex space-x-8">
              <button
                onClick={() => setActiveTab('published')}
                className={`py-4 px-1 border-b-2 font-medium text-sm ${
                  activeTab === 'published'
                    ? 'border-green-500 text-green-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
              >
                Published Trees ({publicTrees?.length || 0})
              </button>
              <button
                onClick={() => setActiveTab('private')}
                className={`py-4 px-1 border-b-2 font-medium text-sm ${
                  activeTab === 'private'
                    ? 'border-green-500 text-green-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
              >
                Private Trees ({privateTrees?.length || 0})
              </button>
              <button
                onClick={() => setActiveTab('learning')}
                className={`py-4 px-1 border-b-2 font-medium text-sm ${
                  activeTab === 'learning'
                    ? 'border-green-500 text-green-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
              >
                Currently Learning ({learningTrees?.length || 0})
              </button>
            </nav>
          </div>

          {/* Tab Content */}
          <div className="p-6">
            {activeTab === 'published' && renderTreeGrid(publicTrees)}
            {activeTab === 'private' && renderTreeGrid(privateTrees)}
            {activeTab === 'learning' && renderTreeGrid(learningTrees, true)}
          </div>
        </div>
      </div>
      
      <DeleteConfirmModal
        isOpen={deleteModal.isOpen}
        onClose={handleDeleteCancel}
        onConfirm={handleDeleteConfirm}
        title={deleteModal.tree?.title || ''}
        isLoading={deletingId === deleteModal.tree?._id}
      />
    </div>
  )
}