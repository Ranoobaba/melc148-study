export const clerkPublishableKey = process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY || '';
export const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
export const supabasePublishableKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || '';

export const basePath = process.env.NEXT_PUBLIC_BASE_PATH || '';

export const accountsEnabled = Boolean(clerkPublishableKey);
export const syncEnabled = Boolean(clerkPublishableKey && supabaseUrl && supabasePublishableKey);
