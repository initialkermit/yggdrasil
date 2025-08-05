import { query } from './_generated/server'

export const getForCurrentUser = query({
  args: {},
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity()
    if (identity === null) {
      throw new Error('Not authenticated')
    }
    
    // Get current user
    const user = await ctx.db
      .query('users')
      .withIndex('by_clerk_user_id', (q) => q.eq('clerkUserId', identity.subject))
      .unique()

    if (!user) {
      return []
    }

    // Return user's skilltrees instead of messages
    return await ctx.db
      .query('skilltrees')
      .withIndex('by_user_id', (q) => q.eq('userId', user._id))
      .collect()
  },
})