import { VideoEditor } from '@/components/video-editor'

export default async function Page() {
  // Check if Supabase is configured; if not, skip auth
  const isSupabaseConfigured =
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY &&
    process.env.NEXT_PUBLIC_SUPABASE_URL !== 'https://placeholder.supabase.co'

  if (isSupabaseConfigured) {
    try {
      const { createClient } = await import('@/lib/supabase/server')
      const supabase = await createClient()
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) {
        const { redirect } = await import('next/navigation')
        redirect('/auth/login')
      }
    } catch {
      // Fall through to editor if Supabase is unavailable
    }
  }

  return <VideoEditor />
}