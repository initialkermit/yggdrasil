'use client'

import { useEffect, useState, useRef } from 'react'
import { useQuery, useMutation } from 'convex/react'
import { Authenticated, useConvexAuth } from 'convex/react'
import { api } from '@/convex/_generated/api'
import UserSetupModal from './UserSetupModal'
import { useRouter } from 'next/navigation'

interface UserSetupWrapperProps {
  children: React.ReactNode
}

export default function UserSetupWrapper({ children }: UserSetupWrapperProps) {
  const [showSetupModal, setShowSetupModal] = useState(false)
  const [hasInitialized, setHasInitialized] = useState(false)
  const { isAuthenticated, isLoading } = useConvexAuth()
  const wasAuthenticatedRef = useRef(false)
  const currentUser = useQuery(api.users.getCurrentUser)
  const getOrCreateUser = useMutation(api.users.getOrCreateUser)
  const router = useRouter()

  useEffect(() => {
    // Track authentication state changes
    const justAuthenticated = isAuthenticated && !wasAuthenticatedRef.current
    wasAuthenticatedRef.current = isAuthenticated
    
    if (!isAuthenticated || isLoading) {
      return
    }

    const initializeUser = async () => {
      try {
        console.log('UserSetupWrapper: Initializing user...')
        const user = await getOrCreateUser()
        console.log('UserSetupWrapper: User created/retrieved:', user)
        
        if (user && needsSetup(user)) {
          console.log('UserSetupWrapper: User needs setup, showing modal')
          setShowSetupModal(true)
        } else {
          console.log('UserSetupWrapper: User setup complete')
        }
        setHasInitialized(true)
      } catch (error) {
        console.error('UserSetupWrapper: Failed to initialize user:', error)
        setHasInitialized(true)
      }
    }

    const needsSetup = (user: { isSetupComplete?: boolean; username?: string }) => {
      // Check if setup is explicitly incomplete
      if (user.isSetupComplete === false) {
        return true
      }
      
      // For users created before the isSetupComplete field existed,
      // check if they're missing essential profile information
      if (user.isSetupComplete === undefined && !user.username) {
        return true
      }
      
      return false
    }

    // Initialize user immediately when authenticated, or when currentUser becomes available
    if (!hasInitialized && (justAuthenticated || currentUser === undefined)) {
      initializeUser()
    } else if (hasInitialized && currentUser && needsSetup(currentUser)) {
      console.log('UserSetupWrapper: Existing user needs setup, showing modal')
      setShowSetupModal(true)
    }
  }, [isAuthenticated, isLoading, currentUser, getOrCreateUser, hasInitialized])

  const handleSetupComplete = () => {
    setShowSetupModal(false)
    // Optionally refresh the page or refetch user data
    router.refresh()
  }

  return (
    <>
      <Authenticated>
        <UserSetupModal
          isOpen={showSetupModal}
          onComplete={handleSetupComplete}
        />
      </Authenticated>
      {children}
    </>
  )
}