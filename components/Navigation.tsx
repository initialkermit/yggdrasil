'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { UserButton, SignInButton } from '@clerk/nextjs'
import { Authenticated, Unauthenticated } from "convex/react"
import { useTheme } from 'next-themes'
import { TreePine, Plus, Search, User, Sun, Moon } from 'lucide-react'

interface NavigationProps {
  searchQuery?: string
  onSearchChange?: (query: string) => void
}

export default function Navigation({ searchQuery = '', onSearchChange }: NavigationProps) {
  const [localSearchQuery, setLocalSearchQuery] = useState(searchQuery)
  const router = useRouter()
  const { theme, setTheme } = useTheme()

  const handleSearchChange = (value: string) => {
    setLocalSearchQuery(value)
    if (onSearchChange) {
      onSearchChange(value)
    }
  }

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (localSearchQuery.trim()) {
      router.push(`/?search=${encodeURIComponent(localSearchQuery.trim())}`)
    } else {
      router.push('/')
    }
  }

  return (
    <nav className="border-b bg-background/95 backdrop-blur-sm sticky top-0 z-50 border-border">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-16">
          <div className="flex items-center space-x-8">
            <Link href="/" className="flex items-center space-x-2">
              <TreePine className="h-8 w-8 text-green-600" />
              <span className="text-xl font-bold text-foreground">Yggdrasil</span>
            </Link>
            
            {/* Search Bar */}
            <form onSubmit={handleSearchSubmit} className="hidden md:block">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
                <input
                  type="text"
                  placeholder="Search skill trees..."
                  value={localSearchQuery}
                  onChange={(e) => handleSearchChange(e.target.value)}
                  className="w-80 pl-10 pr-4 py-2 border border-input bg-background text-foreground rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent text-sm"
                />
              </div>
            </form>
          </div>

          <div className="flex items-center space-x-4">
            {/* Theme Toggle */}
            <button
              onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
              className="p-2 rounded-md text-muted-foreground hover:text-foreground hover:bg-accent"
              aria-label="Toggle theme"
            >
              {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
            
            <Authenticated>
              <Link 
                href="/dashboard" 
                className="flex items-center space-x-1 px-3 py-2 rounded-md text-sm font-medium text-muted-foreground hover:text-foreground hover:bg-accent"
              >
                <User className="h-4 w-4" />
                <span>Dashboard</span>
              </Link>
              <Link 
                href="/create" 
                className="flex items-center space-x-1 px-3 py-2 rounded-md text-sm font-medium text-white bg-green-600 hover:bg-green-700"
              >
                <Plus className="h-4 w-4" />
                <span>Create</span>
              </Link>
              <UserButton signInUrl="/sign-in" />
            </Authenticated>
            <Unauthenticated>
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