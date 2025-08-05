import { query, mutation } from './_generated/server'
import { v } from 'convex/values'

// Add a skilltree to user's learning list
export const addSkilltreeToLearning = mutation({
  args: {
    skilltreeId: v.id('skilltrees'),
  },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity()
    if (!identity) {
      throw new Error('User must be authenticated')
    }

    // Get or create user
    let user = await ctx.db
      .query('users')
      .withIndex('by_clerk_user_id', (q) => q.eq('clerkUserId', identity.subject))
      .unique()

    if (!user) {
      const userId = await ctx.db.insert('users', {
        clerkUserId: identity.subject,
        name: identity.name || 'Anonymous User',
        email: identity.email || '',
      })
      user = await ctx.db.get(userId)
    }

    // Check if already added
    const existing = await ctx.db
      .query('user_skilltrees')
      .withIndex('by_user_skilltree', (q) => 
        q.eq('userId', user!._id).eq('skilltreeId', args.skilltreeId)
      )
      .unique()

    if (existing) {
      return existing._id
    }

    // Add to user's skilltrees
    return await ctx.db.insert('user_skilltrees', {
      userId: user!._id,
      skilltreeId: args.skilltreeId,
      addedAt: Date.now(),
    })
  },
})

// Remove a skilltree from user's learning list
export const removeSkilltreeFromLearning = mutation({
  args: {
    skilltreeId: v.id('skilltrees'),
  },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity()
    if (!identity) {
      throw new Error('User must be authenticated')
    }

    const user = await ctx.db
      .query('users')
      .withIndex('by_clerk_user_id', (q) => q.eq('clerkUserId', identity.subject))
      .unique()

    if (!user) return

    const userSkilltree = await ctx.db
      .query('user_skilltrees')
      .withIndex('by_user_skilltree', (q) => 
        q.eq('userId', user._id).eq('skilltreeId', args.skilltreeId)
      )
      .unique()

    if (userSkilltree) {
      // Remove all progress for this skilltree
      const progress = await ctx.db
        .query('user_progress')
        .withIndex('by_user_skilltree', (q) => 
          q.eq('userId', user._id).eq('skilltreeId', args.skilltreeId)
        )
        .collect()

      for (const p of progress) {
        await ctx.db.delete(p._id)
      }

      await ctx.db.delete(userSkilltree._id)
    }
  },
})

// Update node progress status
export const updateNodeProgress = mutation({
  args: {
    nodeId: v.id('nodes'),
    status: v.string(), // "not-started", "in-progress", "completed"
  },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity()
    if (!identity) {
      throw new Error('User must be authenticated')
    }

    const user = await ctx.db
      .query('users')
      .withIndex('by_clerk_user_id', (q) => q.eq('clerkUserId', identity.subject))
      .unique()

    if (!user) {
      throw new Error('User not found')
    }

    // Get the node to find its skilltree
    const node = await ctx.db.get(args.nodeId)
    if (!node) {
      throw new Error('Node not found')
    }

    // Verify user has added this skilltree to their learning
    const userSkilltree = await ctx.db
      .query('user_skilltrees')
      .withIndex('by_user_skilltree', (q) => 
        q.eq('userId', user._id).eq('skilltreeId', node.skilltreeId)
      )
      .unique()

    if (!userSkilltree) {
      throw new Error('Must add skilltree to learning first')
    }

    // Check if progress already exists
    const existingProgress = await ctx.db
      .query('user_progress')
      .withIndex('by_user_node', (q) => 
        q.eq('userId', user._id).eq('nodeId', args.nodeId)
      )
      .unique()

    if (existingProgress) {
      await ctx.db.patch(existingProgress._id, { status: args.status })
      return existingProgress._id
    } else {
      return await ctx.db.insert('user_progress', {
        userId: user._id,
        skilltreeId: node.skilltreeId,
        nodeId: args.nodeId,
        status: args.status,
      })
    }
  },
})

// Get user's skilltrees
export const getUserSkilltrees = query({
  args: {},
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity()
    if (!identity) {
      return []
    }

    const user = await ctx.db
      .query('users')
      .withIndex('by_clerk_user_id', (q) => q.eq('clerkUserId', identity.subject))
      .unique()

    if (!user) {
      return []
    }

    const userSkilltrees = await ctx.db
      .query('user_skilltrees')
      .withIndex('by_user', (q) => q.eq('userId', user._id))
      .collect()

    // Get the full skilltree data
    const skilltrees = await Promise.all(
      userSkilltrees.map(async (us) => {
        const skilltree = await ctx.db.get(us.skilltreeId)
        return {
          ...skilltree,
          addedAt: us.addedAt,
        }
      })
    )

    return skilltrees.filter(Boolean)
  },
})

// Get user's progress for a specific skilltree
export const getUserProgress = query({
  args: {
    skilltreeId: v.id('skilltrees'),
  },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity()
    if (!identity) {
      return []
    }

    const user = await ctx.db
      .query('users')
      .withIndex('by_clerk_user_id', (q) => q.eq('clerkUserId', identity.subject))
      .unique()

    if (!user) {
      return []
    }

    return await ctx.db
      .query('user_progress')
      .withIndex('by_user_skilltree', (q) => 
        q.eq('userId', user._id).eq('skilltreeId', args.skilltreeId)
      )
      .collect()
  },
})

// Check if user has added skilltree to learning
export const hasAddedToLearning = query({
  args: {
    skilltreeId: v.id('skilltrees'),
  },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity()
    if (!identity) {
      return false
    }

    const user = await ctx.db
      .query('users')
      .withIndex('by_clerk_user_id', (q) => q.eq('clerkUserId', identity.subject))
      .unique()

    if (!user) {
      return false
    }

    const userSkilltree = await ctx.db
      .query('user_skilltrees')
      .withIndex('by_user_skilltree', (q) => 
        q.eq('userId', user._id).eq('skilltreeId', args.skilltreeId)
      )
      .unique()

    return !!userSkilltree
  },
})