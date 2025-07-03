import { createPagesBrowserClient } from '@supabase/auth-helpers-nextjs'

// This is a browser client, safe to use in client components
const supabase = createPagesBrowserClient()

export default supabase 