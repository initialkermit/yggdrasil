import type { Metadata } from 'next'
import { Geist, Geist_Mono } from 'next/font/google'
import './globals.css'
import ConvexClientProvider from '@/components/ConvexClientProvider'
import UserSetupWrapper from '@/components/UserSetupWrapper'
import { ThemeProvider } from '@/components/ThemeProvider'
import { ClerkThemeProvider } from '@/components/ClerkThemeProvider'

const geistSans = Geist({
  variable: '--font-geist-sans',
  subsets: ['latin'],
})

const geistMono = Geist_Mono({
  variable: '--font-geist-mono',
  subsets: ['latin'],
})

export const metadata: Metadata = {
  title: 'Yggdrasil - Interactive Skill Trees',
  description: 'Create and share interactive skill trees for learning and development',
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en">
      <body className={`${geistSans.variable} ${geistMono.variable} antialiased`}>
        <ThemeProvider>
          <ClerkThemeProvider>
            <ConvexClientProvider>
              <UserSetupWrapper>
                {children}
              </UserSetupWrapper>
            </ConvexClientProvider>
          </ClerkThemeProvider>
        </ThemeProvider>
      </body>
    </html>
  )
}