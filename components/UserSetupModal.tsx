'use client'

import { useState, useEffect } from 'react'
import { useMutation, useQuery } from 'convex/react'
import { api } from '@/convex/_generated/api'
import { TreePine, User, Check, X, Upload } from 'lucide-react'

interface UserSetupModalProps {
  isOpen: boolean
  onComplete: () => void
}

export default function UserSetupModal({ isOpen, onComplete }: UserSetupModalProps) {
  const [username, setUsername] = useState('')
  const [displayName, setDisplayName] = useState('')
  const [bio, setBio] = useState('')
  const [profilePicture, setProfilePicture] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState('')
  const [usernameCheckTimeout, setUsernameCheckTimeout] = useState<NodeJS.Timeout | null>(null)
  const [usernameStatus, setUsernameStatus] = useState<{
    checking: boolean
    available?: boolean
    message?: string
  }>({ checking: false })

  const completeUserSetup = useMutation(api.users.completeUserSetup)
  const checkUsernameAvailability = useQuery(
    api.users.checkUsernameAvailability,
    username.trim().length >= 3 ? { username: username.trim() } : 'skip'
  )

  useEffect(() => {
    if (checkUsernameAvailability) {
      setUsernameStatus({
        checking: false,
        available: checkUsernameAvailability.available,
        message: checkUsernameAvailability.reason
      })
    }
  }, [checkUsernameAvailability])

  const handleUsernameChange = (value: string) => {
    setUsername(value)
    
    // Clear previous timeout
    if (usernameCheckTimeout) {
      clearTimeout(usernameCheckTimeout)
    }

    if (value.trim().length >= 3) {
      setUsernameStatus({ checking: true })
      
      // Set a new timeout for debounced checking
      const timeout = setTimeout(() => {
        // The useQuery will automatically run when username changes
      }, 500)
      
      setUsernameCheckTimeout(timeout)
    } else {
      setUsernameStatus({ checking: false })
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (!username.trim() || !displayName.trim()) {
      setError('Username and display name are required')
      return
    }

    if (usernameStatus.available === false) {
      setError(usernameStatus.message || 'Username not available')
      return
    }

    setIsLoading(true)
    setError('')

    try {
      await completeUserSetup({
        username: username.trim(),
        displayName: displayName.trim(),
        bio: bio.trim() || undefined,
        profilePicture: profilePicture || undefined,
      })
      
      onComplete()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to complete setup')
    } finally {
      setIsLoading(false)
    }
  }

  const handleProfilePictureUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      // For now, just create a placeholder URL
      // In a real app, you'd upload to a service like Cloudinary or AWS S3
      setProfilePicture(URL.createObjectURL(file))
    }
  }

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 backdrop-blur-md flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg shadow-xl max-w-md w-full max-h-screen overflow-y-auto">
        <div className="px-6 py-4 border-b border-gray-200">
          <div className="flex items-center space-x-3">
            <TreePine className="h-8 w-8 text-green-600" />
            <div>
              <h2 className="text-xl font-semibold text-gray-900">Welcome to Yggdrasil!</h2>
              <p className="text-sm text-gray-600">Let&apos;s set up your profile</p>
            </div>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-md">
              <p className="text-sm text-red-600">{error}</p>
            </div>
          )}

          {/* Profile Picture */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Profile Picture (Optional)
            </label>
            <div className="flex items-center space-x-4">
              <div className="h-16 w-16 bg-gray-200 rounded-full flex items-center justify-center overflow-hidden">
                {profilePicture ? (
                  <img src={profilePicture} alt="Profile" className="h-full w-full object-cover" />
                ) : (
                  <User className="h-8 w-8 text-gray-400" />
                )}
              </div>
              <label className="cursor-pointer inline-flex items-center px-3 py-2 border border-gray-300 shadow-sm text-sm leading-4 font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50">
                <Upload className="h-4 w-4 mr-2" />
                Upload Photo
                <input
                  type="file"
                  className="sr-only"
                  accept="image/*"
                  onChange={handleProfilePictureUpload}
                />
              </label>
            </div>
          </div>

          {/* Username */}
          <div>
            <label htmlFor="username" className="block text-sm font-medium text-gray-700">
              Username *
            </label>
            <div className="mt-1 relative">
              <input
                type="text"
                id="username"
                value={username}
                onChange={(e) => handleUsernameChange(e.target.value)}
                className="block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-green-500 focus:border-green-500"
                placeholder="your_username"
                required
              />
              {username.length >= 3 && (
                <div className="absolute inset-y-0 right-0 pr-3 flex items-center">
                  {usernameStatus.checking ? (
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-green-600" />
                  ) : usernameStatus.available ? (
                    <Check className="h-4 w-4 text-green-600" />
                  ) : (
                    <X className="h-4 w-4 text-red-500" />
                  )}
                </div>
              )}
            </div>
            {username.length >= 3 && usernameStatus.message && (
              <p className={`mt-1 text-xs ${usernameStatus.available ? 'text-green-600' : 'text-red-500'}`}>
                {usernameStatus.available ? 'Username available!' : usernameStatus.message}
              </p>
            )}
            <p className="mt-1 text-xs text-gray-500">
              3-20 characters. Letters, numbers, underscores, and hyphens only.
            </p>
          </div>

          {/* Display Name */}
          <div>
            <label htmlFor="displayName" className="block text-sm font-medium text-gray-700">
              Display Name *
            </label>
            <input
              type="text"
              id="displayName"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-green-500 focus:border-green-500"
              placeholder="Your Name"
              required
            />
            <p className="mt-1 text-xs text-gray-500">
              This is how your name will appear on your skill trees.
            </p>
          </div>

          {/* Bio */}
          <div>
            <label htmlFor="bio" className="block text-sm font-medium text-gray-700">
              Bio (Optional)
            </label>
            <textarea
              id="bio"
              rows={3}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-green-500 focus:border-green-500"
              placeholder="Tell others a bit about yourself..."
              maxLength={500}
            />
            <p className="mt-1 text-xs text-gray-500">
              {bio.length}/500 characters
            </p>
          </div>

          <div className="flex justify-end space-x-3 pt-4 border-t border-gray-200">
            <button
              type="submit"
              disabled={isLoading || !username.trim() || !displayName.trim() || usernameStatus.available === false}
              className="inline-flex items-center px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-green-600 hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-green-500 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isLoading ? (
                <>
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                  Setting up...
                </>
              ) : (
                'Complete Setup'
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}