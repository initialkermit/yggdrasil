'use client'

import { useState } from 'react'
import { useQuery, useMutation } from 'convex/react'
import { api } from '@/convex/_generated/api'
import { Id } from '@/convex/_generated/dataModel'
import Navigation from '@/components/Navigation'
import Link from 'next/link'
import { Plus, TreePine, Edit, Eye, Trash2 } from 'lucide-react'

export default function Dashboard() {
  const skilltrees = useQuery(api.skilltrees.getByUser)
  const deleteSkilltree = useMutation(api.skilltrees.remove)
  const [deletingId, setDeletingId] = useState<string | null>(null)

  const handleDelete = async (skilltreeId: string, title: string) => {
    if (!confirm(`Are you sure you want to delete "${title}"? This action cannot be undone.`)) {
      return
    }

    setDeletingId(skilltreeId)
    try {
      await deleteSkilltree({ id: skilltreeId as Id<"skilltrees"> })
    } catch (err) {
      console.error('Failed to delete skilltree:', err)
      alert('Failed to delete skill tree. Please try again.')
    } finally {
      setDeletingId(null)
    }
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Navigation />
      
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex justify-between items-center mb-8">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">My Skill Trees</h1>
            <p className="mt-2 text-gray-600">Manage and organize your skill trees</p>
          </div>
          <Link
            href="/create"
            className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-green-600 hover:bg-green-700"
          >
            <Plus className="h-4 w-4 mr-2" />
            Create New Tree
          </Link>
        </div>

        {skilltrees === undefined ? (
          <div className="flex justify-center py-12">
            <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-green-600"></div>
          </div>
        ) : skilltrees.length === 0 ? (
          <div className="text-center py-12">
            <TreePine className="mx-auto h-12 w-12 text-gray-400" />
            <h3 className="mt-2 text-sm font-medium text-gray-900">No skill trees</h3>
            <p className="mt-1 text-sm text-gray-500">Get started by creating your first skill tree.</p>
            <div className="mt-6">
              <Link
                href="/create"
                className="inline-flex items-center px-4 py-2 border border-transparent shadow-sm text-sm font-medium rounded-md text-white bg-green-600 hover:bg-green-700"
              >
                <Plus className="h-4 w-4 mr-2" />
                Create Your First Tree
              </Link>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {skilltrees.map((tree) => (
              <div
                key={tree._id}
                className="bg-white overflow-hidden shadow rounded-lg hover:shadow-md transition-shadow"
              >
                <div className="p-6">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center">
                      <TreePine className="h-8 w-8 text-green-600" />
                      <div className="ml-3">
                        <h3 className="text-lg font-medium text-gray-900 truncate">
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
                  
                  <div className="mt-4 flex items-center justify-between">
                    <div className="flex items-center text-sm text-gray-500">
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                        tree.isPublic 
                          ? 'bg-green-100 text-green-800' 
                          : 'bg-gray-100 text-gray-800'
                      }`}>
                        {tree.isPublic ? 'Public' : 'Private'}
                      </span>
                    </div>
                    
                    <div className="flex space-x-2">
                      <Link
                        href={`/edit/${tree._id}`}
                        className="text-gray-400 hover:text-gray-600"
                        title="Edit"
                      >
                        <Edit className="h-4 w-4" />
                      </Link>
                      {tree.isPublic && (
                        <Link
                          href={`/tree/${tree.slug}`}
                          className="text-gray-400 hover:text-gray-600"
                          title="View Public"
                        >
                          <Eye className="h-4 w-4" />
                        </Link>
                      )}
                      <button
                        onClick={() => handleDelete(tree._id, tree.title)}
                        disabled={deletingId === tree._id}
                        className="text-gray-400 hover:text-red-600 disabled:opacity-50"
                        title="Delete"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}