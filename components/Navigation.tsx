'use client'

import Link from 'next/link'
import { UserButton, SignInButton } from '@clerk/nextjs'
import { Authenticated, Unauthenticated } from "convex/react"
import { TreePine, Plus, Search, User } from 'lucide-react'

export default function Navigation() {
  return (
    <nav className="border-b bg-white/95 backdrop-blur-sm sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-16">
          <div className="flex items-center">
            <Link href="/" className="flex items-center space-x-2">
              <TreePine className="h-8 w-8 text-green-600" />
              <span className="text-xl font-bold text-gray-900">Yggdrasil</span>
            </Link>
          </div>

          <div className="flex items-center space-x-4">
            <Authenticated>
              <Link 
                href="/dashboard" 
                className="flex items-center space-x-1 px-3 py-2 rounded-md text-sm font-medium text-gray-700 hover:text-gray-900 hover:bg-gray-100"
              >
                <User className="h-4 w-4" />
                <span>Dashboard</span>
              </Link>
              <Link 
                href="/discover" 
                className="flex items-center space-x-1 px-3 py-2 rounded-md text-sm font-medium text-gray-700 hover:text-gray-900 hover:bg-gray-100"
              >
                <Search className="h-4 w-4" />
                <span>Discover</span>
              </Link>
              <Link 
                href="/create" 
                className="flex items-center space-x-1 px-3 py-2 rounded-md text-sm font-medium text-white bg-green-600 hover:bg-green-700"
              >
                <Plus className="h-4 w-4" />
                <span>Create</span>
              </Link>
              <UserButton />
            </Authenticated>
            <Unauthenticated>
              <Link 
                href="/discover" 
                className="flex items-center space-x-1 px-3 py-2 rounded-md text-sm font-medium text-gray-700 hover:text-gray-900 hover:bg-gray-100"
              >
                <Search className="h-4 w-4" />
                <span>Discover</span>
              </Link>
              <SignInButton>
                <button className="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-md text-sm font-medium">
                  Sign In
                </button>
              </SignInButton>
            </Unauthenticated>
          </div>
        </div>
      </div>
    </nav>
  )
}