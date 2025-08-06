'use client'

import { useQuery } from 'convex/react'
import { api } from '@/convex/_generated/api'
import Navigation from '@/components/Navigation'
import Link from 'next/link'
import { TreePine, Eye, Calendar } from 'lucide-react'
import ReactStarsRating from 'react-rating-stars-component'

export default function Discover() {
  const skilltrees = useQuery(api.skilltrees.getPublicSkilltreesWithStats, { limit: 20 })

  const formatDate = (timestamp: number) => {
    return new Date(timestamp).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    })
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Navigation />
      
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">Discover Skill Trees</h1>
          <p className="mt-2 text-gray-600">Explore skill trees created by the community</p>
        </div>

        {skilltrees === undefined ? (
          <div className="flex justify-center py-12">
            <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-green-600"></div>
          </div>
        ) : skilltrees.length === 0 ? (
          <div className="text-center py-12">
            <TreePine className="mx-auto h-12 w-12 text-gray-400" />
            <h3 className="mt-2 text-sm font-medium text-gray-900">No public skill trees yet</h3>
            <p className="mt-1 text-sm text-gray-500">
              Be the first to create and share a skill tree with the community!
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {skilltrees.map((tree) => (
              <div
                key={tree._id}
                className="bg-white overflow-hidden shadow rounded-lg hover:shadow-md transition-shadow"
              >
                <div className="p-6">
                  <div className="flex items-start justify-between">
                    <div className="flex items-center">
                      <TreePine className="h-8 w-8 text-green-600 flex-shrink-0" />
                      <div className="ml-3 min-w-0 flex-1">
                        <h3 className="text-lg font-medium text-gray-900">
                          <Link 
                            href={`/tree/${tree.slug}`}
                            className="hover:text-green-600 transition-colors"
                          >
                            {tree.title}
                          </Link>
                        </h3>
                        {tree.description && (
                          <p className="text-sm text-gray-500 mt-1 line-clamp-3">
                            {tree.description}
                          </p>
                        )}
                      </div>
                    </div>
                  </div>
                  
                  <div className="mt-4 flex items-center justify-between text-sm text-gray-500">
                    <div className="flex items-center space-x-4">
                      <div className="flex items-center">
                        <Calendar className="h-4 w-4 mr-1" />
                        <span>{formatDate(tree._creationTime)}</span>
                      </div>
                      {tree.author && (
                        <div className="flex items-center">
                          <span>by</span>
                          <Link 
                            href={`/profile/${tree.author.slug || tree.author._id}`}
                            className="ml-1 text-green-600 hover:text-green-700 font-medium"
                          >
                            {tree.author.name}
                          </Link>
                        </div>
                      )}
                    </div>
                    
                    <Link
                      href={`/tree/${tree.slug}`}
                      className="inline-flex items-center px-3 py-1 border border-transparent text-sm font-medium rounded-md text-green-700 bg-green-100 hover:bg-green-200"
                    >
                      <Eye className="h-4 w-4 mr-1" />
                      View
                    </Link>
                  </div>

                  <div className="mt-3 pt-3 border-t border-gray-200">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center">
                        <ReactStarsRating
                          count={5}
                          value={tree.averageRating}
                          size={16}
                          edit={false}
                          color="#d1d5db"
                          activeColor="#fbbf24"
                        />
                        <span className="ml-2 text-sm text-gray-500">
                          ({tree.totalRatings} rating{tree.totalRatings !== 1 ? 's' : ''})
                        </span>
                      </div>
                      <div className="text-sm text-gray-500">
                        {tree.learnerCount} learning
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Search and filter section - can be added later */}
        <div className="mt-12 text-center">
          <p className="text-sm text-gray-500">
            More features like search, filtering, and sorting coming soon!
          </p>
        </div>
      </div>
    </div>
  )
}