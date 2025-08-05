'use client'

import { useState } from 'react'
import { useQuery } from 'convex/react'
import { api } from '@/convex/_generated/api'
import Navigation from '@/components/Navigation'
import Link from 'next/link'
import { TreePine, Eye, Calendar, Search, Filter, TrendingUp } from 'lucide-react'
import ReactStarsRating from 'react-rating-stars-component'

type SortOption = 'newest' | 'oldest' | 'highest-rated' | 'most-popular'

export default function Home() {
  const [searchQuery, setSearchQuery] = useState('')
  const [sortBy, setSortBy] = useState<SortOption>('newest')
  
  const skilltrees = useQuery(api.skilltrees.getPublicSkilltrees, { limit: 50 })
  
  // Filter and sort skilltrees
  const filteredAndSortedSkilltrees = skilltrees
    ?.filter(tree => 
      tree.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      tree.description?.toLowerCase().includes(searchQuery.toLowerCase())
    )
    .sort((a, b) => {
      switch (sortBy) {
        case 'newest':
          return b._creationTime - a._creationTime
        case 'oldest':
          return a._creationTime - b._creationTime
        case 'highest-rated':
          // TODO: Add rating sorting when ratings are integrated
          return b._creationTime - a._creationTime
        case 'most-popular':
          // TODO: Add popularity sorting
          return b._creationTime - a._creationTime
        default:
          return b._creationTime - a._creationTime
      }
    })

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
      
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {/* Search Header */}
        <div className="bg-white rounded-lg shadow-sm border p-6 mb-6">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
            <div className="flex-1">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-5 w-5" />
                <input
                  type="text"
                  placeholder="Search skill trees..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                />
              </div>
            </div>
            
            <div className="flex items-center space-x-4">
              <div className="flex items-center space-x-2">
                <Filter className="h-5 w-5 text-gray-500" />
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as SortOption)}
                  className="border border-gray-300 rounded-md px-3 py-2 text-sm focus:ring-2 focus:ring-green-500 focus:border-transparent"
                >
                  <option value="newest">Newest First</option>
                  <option value="oldest">Oldest First</option>
                  <option value="highest-rated">Highest Rated</option>
                  <option value="most-popular">Most Popular</option>
                </select>
              </div>
            </div>
          </div>
        </div>

        {/* Skilltree Feed */}
        {skilltrees === undefined ? (
          <div className="flex justify-center py-12">
            <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-green-600"></div>
          </div>
        ) : filteredAndSortedSkilltrees?.length === 0 ? (
          <div className="text-center py-12">
            <TreePine className="mx-auto h-16 w-16 text-gray-400 mb-4" />
            <h3 className="text-xl font-medium text-gray-900 mb-2">
              {searchQuery ? 'No matching skill trees found' : 'No public skill trees yet'}
            </h3>
            <p className="text-gray-500 mb-6">
              {searchQuery 
                ? 'Try adjusting your search terms or filters' 
                : 'Be the first to create and share a skill tree with the community!'}
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {filteredAndSortedSkilltrees?.map((tree) => (
              <div
                key={tree._id}
                className="bg-white border rounded-lg hover:shadow-md transition-shadow p-6"
              >
                <div className="flex items-start space-x-4">
                  <TreePine className="h-8 w-8 text-green-600 flex-shrink-0 mt-1" />
                  
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between mb-2">
                      <h2 className="text-xl font-semibold text-gray-900 hover:text-green-600">
                        <Link href={`/tree/${tree.slug}`}>
                          {tree.title}
                        </Link>
                      </h2>
                      
                      <div className="flex items-center space-x-2 ml-4">
                        <Link
                          href={`/tree/${tree.slug}`}
                          className="inline-flex items-center px-3 py-1.5 border border-gray-300 rounded-md text-sm font-medium text-gray-700 bg-white hover:bg-gray-50"
                        >
                          <Eye className="h-4 w-4 mr-1" />
                          View
                        </Link>
                      </div>
                    </div>
                    
                    {tree.description && (
                      <p className="text-gray-600 mb-3 line-clamp-2">
                        {tree.description}
                      </p>
                    )}
                    
                    <div className="flex items-center space-x-6 text-sm text-gray-500">
                      <div className="flex items-center space-x-1">
                        <Calendar className="h-4 w-4" />
                        <span>{formatDate(tree._creationTime)}</span>
                      </div>
                      
                      <div className="flex items-center space-x-1">
                        <ReactStarsRating
                          count={5}
                          value={0} // TODO: Add actual rating data
                          size={16}
                          edit={false}
                          color="#d1d5db"
                          activeColor="#fbbf24"
                        />
                        <span>(0 ratings)</span>
                      </div>
                      
                      <div className="flex items-center space-x-1">
                        <TrendingUp className="h-4 w-4" />
                        <span>0 learning</span> {/* TODO: Add learner count */}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  )
}