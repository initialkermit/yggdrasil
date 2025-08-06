'use client'

import { useState } from 'react'
import { useQuery } from 'convex/react'
import { useParams } from 'next/navigation'
import { api } from '@/convex/_generated/api'
import { Id } from '@/convex/_generated/dataModel'
import Navigation from '@/components/Navigation'
import Link from 'next/link'
import { TreePine, Calendar, User, TrendingUp, Star } from 'lucide-react'

export default function ProfilePage() {
  const params = useParams()
  const slug = params.slug as string
  const [activeTab, setActiveTab] = useState<'published' | 'learning'>('published')
  
  const userProfile = useQuery(api.users.getUserBySlug, { slug })
  const publishedTrees = useQuery(api.skilltrees.getUserPublicSkilltrees, userProfile?._id ? { userId: userProfile._id } : "skip")
  const learningTrees = useQuery(api.skilltrees.getUserLearningSkilltrees, userProfile?._id ? { userId: userProfile._id } : "skip")

  const formatDate = (timestamp: number) => {
    return new Date(timestamp).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    })
  }

  if (userProfile === undefined) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-green-600"></div>
      </div>
    )
  }

  if (!userProfile) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Navigation />
        <div className="max-w-2xl mx-auto px-4 py-16 text-center">
          <User className="mx-auto h-16 w-16 text-gray-400 mb-4" />
          <h1 className="text-2xl font-bold text-gray-900 mb-4">User Not Found</h1>
          <p className="text-gray-600 mb-6">
            The user profile you&apos;re looking for doesn&apos;t exist.
          </p>
          <Link 
            href="/" 
            className="inline-flex items-center px-4 py-2 border border-transparent text-base font-medium rounded-md text-white bg-green-600 hover:bg-green-700"
          >
            Back to Home
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Navigation />
      
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Profile Header */}
        <div className="bg-white shadow rounded-lg mb-8">
          <div className="px-6 py-8">
            <div className="flex items-start space-x-6">
              <div className="flex-shrink-0">
                <div className="h-24 w-24 bg-green-600 rounded-full flex items-center justify-center overflow-hidden">
                  {userProfile.profilePicture ? (
                    <img 
                      src={userProfile.profilePicture} 
                      alt={userProfile.name} 
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <User className="h-12 w-12 text-white" />
                  )}
                </div>
              </div>
              
              <div className="flex-1">
                <div className="flex items-center space-x-3">
                  <h1 className="text-3xl font-bold text-gray-900">{userProfile.name}</h1>
                  {userProfile.username && (
                    <span className="text-xl text-gray-500">@{userProfile.username}</span>
                  )}
                </div>
                {userProfile.bio && (
                  <p className="mt-2 text-lg text-gray-600">{userProfile.bio}</p>
                )}
                
                {/* Statistics */}
                <div className="mt-6 grid grid-cols-1 sm:grid-cols-3 gap-6">
                  <div className="text-center">
                    <div className="text-2xl font-bold text-gray-900">
                      {userProfile.stats.publicTreesCount}
                    </div>
                    <div className="text-sm text-gray-500">Trees Published</div>
                  </div>
                  
                  <div className="text-center">
                    <div className="flex items-center justify-center space-x-1">
                      <span className="text-2xl font-bold text-gray-900">
                        {userProfile.stats.averageRating.toFixed(1)}
                      </span>
                      <Star className="h-5 w-5 text-yellow-400" />
                    </div>
                    <div className="text-sm text-gray-500">Average Rating</div>
                  </div>
                  
                  <div className="text-center">
                    <div className="text-2xl font-bold text-gray-900">
                      {userProfile.stats.learningLibraryCount}
                    </div>
                    <div className="text-sm text-gray-500">Trees Learning</div>
                  </div>
                </div>
              </div>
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
                Published Trees ({publishedTrees?.length || 0})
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
            {activeTab === 'published' && (
              <div>
                {publishedTrees === undefined ? (
                  <div className="flex justify-center py-8">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-green-600"></div>
                  </div>
                ) : publishedTrees.length === 0 ? (
                  <div className="text-center py-12">
                    <TreePine className="mx-auto h-12 w-12 text-gray-400" />
                    <h3 className="mt-2 text-sm font-medium text-gray-900">No published trees</h3>
                    <p className="mt-1 text-sm text-gray-500">
                      This user hasn&apos;t published any public skill trees yet.
                    </p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
                    {publishedTrees.map((tree) => (
                      <Link
                        key={tree._id}
                        href={`/tree/${tree.slug}`}
                        className="bg-white border rounded-lg hover:shadow-md transition-shadow p-4"
                      >
                        <div className="flex items-center space-x-3 mb-3">
                          <TreePine className="h-6 w-6 text-green-600" />
                          <h3 className="text-lg font-medium text-gray-900 truncate">
                            {tree.title}
                          </h3>
                        </div>
                        
                        {tree.description && (
                          <p className="text-sm text-gray-500 mb-3 line-clamp-2">
                            {tree.description}
                          </p>
                        )}
                        
                        <div className="flex items-center text-sm text-gray-500">
                          <Calendar className="h-4 w-4 mr-1" />
                          <span>{formatDate(tree._creationTime)}</span>
                        </div>
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            )}

            {activeTab === 'learning' && (
              <div>
                {learningTrees === undefined ? (
                  <div className="flex justify-center py-8">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-green-600"></div>
                  </div>
                ) : learningTrees.length === 0 ? (
                  <div className="text-center py-12">
                    <TrendingUp className="mx-auto h-12 w-12 text-gray-400" />
                    <h3 className="mt-2 text-sm font-medium text-gray-900">No learning trees</h3>
                    <p className="mt-1 text-sm text-gray-500">
                      This user hasn&apos;t added any skill trees to their learning library yet.
                    </p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
                    {learningTrees.map((tree) => (
                      <Link
                        key={tree._id}
                        href={`/tree/${tree.slug}`}
                        className="bg-white border rounded-lg hover:shadow-md transition-shadow p-4"
                      >
                        <div className="flex items-center space-x-3 mb-3">
                          <TreePine className="h-6 w-6 text-green-600" />
                          <h3 className="text-lg font-medium text-gray-900 truncate">
                            {tree.title}
                          </h3>
                        </div>
                        
                        {tree.description && (
                          <p className="text-sm text-gray-500 mb-3 line-clamp-2">
                            {tree.description}
                          </p>
                        )}
                        
                        <div className="flex items-center text-sm text-gray-500">
                          <span>Added {formatDate(tree.addedAt)}</span>
                        </div>
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}