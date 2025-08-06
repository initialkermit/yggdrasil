'use client'

import { ClerkProvider } from '@clerk/nextjs'
import { dark } from '@clerk/themes'
import { useTheme } from 'next-themes'
import { useEffect, useState } from 'react'

interface ClerkThemeProviderProps {
  children: React.ReactNode
}

export function ClerkThemeProvider({ children }: ClerkThemeProviderProps) {
  const { theme } = useTheme()
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    setMounted(true)
  }, [])

  if (!mounted) {
    return (
      <ClerkProvider
        appearance={{
          variables: {
            colorPrimary: '#059669',
            borderRadius: '0.5rem',
            fontFamily: 'var(--font-geist-sans)'
          }
        }}
      >
        {children}
      </ClerkProvider>
    )
  }

  return (
    <ClerkProvider
      appearance={{
        baseTheme: theme === 'dark' ? dark : undefined,
        variables: {
          colorPrimary: '#059669',
          borderRadius: '0.5rem',
          fontFamily: 'var(--font-geist-sans)'
        },
        elements: {
          rootBox: {
            fontFamily: 'var(--font-geist-sans)'
          },
          headerTitle: {
            fontFamily: 'var(--font-geist-sans)',
            fontSize: '1.5rem',
            fontWeight: '700'
          },
          formButtonPrimary: {
            backgroundColor: '#059669',
            '&:hover': {
              backgroundColor: '#047857'
            },
            '&:focus': {
              backgroundColor: '#047857',
              boxShadow: '0 0 0 2px #10b981'
            }
          },
          footerActionLink: {
            color: '#059669',
            '&:hover': {
              color: '#047857'
            }
          }
        },
        layout: {
          logoImageUrl: undefined,
          showOptionalFields: true
        }
      }}
      localization={{
        signIn: {
          start: {
            title: 'Sign in to Yggdrasil',
            subtitle: 'Access your skill trees and learning progress',
            actionText: "Don't have an account?",
            actionLink: 'Sign up'
          }
        },
        signUp: {
          start: {
            title: 'Create your Yggdrasil account',
            subtitle: 'Start building and sharing skill trees',
            actionText: 'Have an account?',
            actionLink: 'Sign in'
          }
        }
      }}
    >
      {children}
    </ClerkProvider>
  )
}