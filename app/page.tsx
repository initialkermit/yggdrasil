'use client'

import { useState, useEffect, Suspense } from 'react'
import { useQuery } from 'convex/react'
import { useSearchParams } from 'next/navigation'
import { api } from '@/convex/_generated/api'
import Navigation from '@/components/Navigation'
import Link from 'next/link'
import { TreePine, Calendar, Filter, TrendingUp, BookOpen, Edit } from 'lucide-react'
import ReactStarsRating from 'react-rating-stars-component'


type SortOption = 'newest' | 'oldest' | 'highest-rated' | 'most-popular'

function HomeContent() {
  const searchParams = useSearchParams()
  const [searchQuery, setSearchQuery] = useState(searchParams.get('search') || '')
  const [sortBy, setSortBy] = useState<SortOption>('newest')
  
  const skilltrees = useQuery(api.skilltrees.getPublicSkilltreesWithStats, { limit: 50 })
  const currentUser = useQuery(api.users.getCurrentUser)
  const userLearningTrees = useQuery(api.skilltrees.getUserLearningSkilltrees, {})
  
  // Create a set of learning tree IDs for quick lookup
  const learningTreeIds = new Set(userLearningTrees?.map(tree => tree._id) || [])
  
  useEffect(() => {
    const searchParam = searchParams.get('search')
    if (searchParam) {
      setSearchQuery(searchParam)
    }
  }, [searchParams])
  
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
          // Sort by average rating (descending), then by number of ratings
          if (b.averageRating !== a.averageRating) {
            return b.averageRating - a.averageRating
          }
          return b.totalRatings - a.totalRatings
        case 'most-popular':
          // Sort by learner count (descending), then by ratings
          if (b.learnerCount !== a.learnerCount) {
            return b.learnerCount - a.learnerCount
          }
          return b.totalRatings - a.totalRatings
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
      <Navigation searchQuery={searchQuery} onSearchChange={setSearchQuery} />
      
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {/* Sort Controls */}
        <div className="bg-white rounded-lg shadow-sm border p-4 mb-6">
          <div className="flex items-center justify-between">
            <h1 className="text-2xl font-bold text-gray-900">
              {searchQuery ? `Search results for "${searchQuery}"` : 'Discover Skill Trees'}
            </h1>
            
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
              <Link 
                key={tree._id}
                href={`/tree/${tree.slug}`}
                className="block bg-white border rounded-lg hover:shadow-md transition-shadow p-6 cursor-pointer"
              >
                <div className="flex items-start space-x-4">
                  <TreePine className="h-8 w-8 text-green-600 flex-shrink-0 mt-1" />
                  
                  <div className="flex-1 min-w-0">
                    <div className="mb-2 flex items-start justify-between">
                      <div className="flex items-center space-x-2">
                        <h2 className="text-xl font-semibold text-gray-900 hover:text-green-600 transition-colors">
                          {tree.title}
                        </h2>
                        <div className="flex items-center space-x-1">
                          {/* Learning library icon */}
                          {currentUser && learningTreeIds.has(tree._id) && (
                            <div title="In your learning library">
                              <BookOpen className="h-4 w-4 text-blue-500" />
                            </div>
                          )}
                          {/* Edit icon for user's own trees */}
                          {currentUser && tree.author._id === currentUser._id && (
                            <Link
                              href={`/edit/${tree._id}`}
                              className="text-gray-400 hover:text-gray-600"
                              title="Edit this tree"
                              onClick={(e) => e.stopPropagation()}
                            >
                              <Edit className="h-4 w-4" />
                            </Link>
                          )}
                        </div>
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
                        <span className="text-gray-500">by</span>
                        <Link 
                          href={currentUser?._id === tree.author._id ? `/dashboard` : `/profile/${tree.author.slug || tree.author._id}`}
                          className="text-gray-600 hover:text-green-600 transition-colors"
                          onClick={(e) => e.stopPropagation()}
                        >
                          {tree.author.name}
                        </Link>
                      </div>
                      
                      <div className="flex items-center space-x-1">
                        <ReactStarsRating
                          count={5}
                          value={tree.averageRating}
                          size={16}
                          edit={false}
                          color="#d1d5db"
                          activeColor="#fbbf24"
                        />
                        <span>({tree.totalRatings} rating{tree.totalRatings !== 1 ? 's' : ''})</span>
                      </div>
                      
                      <div className="flex items-center space-x-1">
                        <TrendingUp className="h-4 w-4" />
                        <span>{tree.learnerCount} learning</span>
                      </div>
                    </div>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </main>
    </div>
  )
}

export default function Home() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-gray-50">
        <Navigation />
        <div className="flex justify-center items-center h-96">
          <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-green-600"></div>
        </div>
      </div>
    }>
      <HomeContent />
    </Suspense>
  )
}