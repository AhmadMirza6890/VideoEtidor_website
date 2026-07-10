import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: 'Clipline — Video Editor',
  description: 'Browser-based video editing platform',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="dark">
      <body className="bg-background text-foreground antialiased">{children}</body>
    </html>
  )
}
