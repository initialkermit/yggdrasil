import { query, mutation } from './_generated/server'
import { v } from 'convex/values'

export const create = mutation({
  args: {
    title: v.string(),
    description: v.optional(v.string()),
    slug: v.string(),
    isPublic: v.boolean(),
  },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity()
    if (!identity) {
      throw new Error('User must be authenticated')
    }

    // Get or create user using the proper function that handles setup state
    let user = await ctx.db
      .query('users')
      .withIndex('by_clerk_user_id', (q) => q.eq('clerkUserId', identity.subject))
      .unique()

    if (!user) {
      // Use the getOrCreateUser logic inline to maintain proper setup state
      const userId = await ctx.db.insert('users', {
        clerkUserId: identity.subject,
        name: identity.name || 'Anonymous User',
        email: identity.email || '',
        isSetupComplete: false,
      })
      user = await ctx.db.get(userId)
    }

    // Check if slug already exists and generate unique one if needed
    let uniqueSlug = args.slug
    let counter = 1
    
    while (true) {
      const existingSlug = await ctx.db
        .query('skilltrees')
        .withIndex('by_slug', (q) => q.eq('slug', uniqueSlug))
        .unique()
      
      if (!existingSlug) {
        break
      }
      
      uniqueSlug = `${args.slug}-${counter}`
      counter++
      
      // Prevent infinite loop - max 100 attempts
      if (counter > 100) {
        uniqueSlug = `${args.slug}-${Date.now()}`
        break
      }
    }

    const skilltreeId = await ctx.db.insert('skilltrees', {
      title: args.title,
      description: args.description,
      userId: user!._id,
      slug: uniqueSlug,
      isPublic: args.isPublic,
    })

    // Auto-create a root node for the new skilltree
    await ctx.db.insert('nodes', {
      skilltreeId,
      label: 'Getting Started',
      description: 'This is your first skill node. Click to edit and start building your learning path.',
      bodyText: 'Welcome to your new skill tree! This is the root node where your learning journey begins. You can:\n\n• Edit this content by clicking on the node\n• Add new connected skills using the editor tools\n• Customize the title, description, and learning resources\n• Set your progress as you advance through your skills\n\nStart by adding the foundational skills you need to learn, then connect more advanced topics as you progress.',
      x: 400, // Center horizontally
      y: 200, // Start from top with some margin
      status: 'not-started',
    })

    return skilltreeId
  },
})

export const getByUser = query({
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

    return await ctx.db
      .query('skilltrees')
      .withIndex('by_user_id', (q) => q.eq('userId', user._id))
      .collect()
  },
})

export const getBySlug = query({
  args: { slug: v.string() },
  handler: async (ctx, args) => {
    const skilltree = await ctx.db
      .query('skilltrees')
      .withIndex('by_slug', (q) => q.eq('slug', args.slug))
      .unique()
    
    if (!skilltree) {
      return null
    }
    
    // Get author information
    const author = await ctx.db.get(skilltree.userId)
    
    // Get original creator information if this is a fork
    let originalCreator = null
    if (skilltree.originalCreatorId) {
      originalCreator = await ctx.db.get(skilltree.originalCreatorId)
    }
    
    return {
      ...skilltree,
      author: {
        name: author?.name || 'Unknown',
        _id: author?._id,
        slug: author?.slug
      },
      originalCreator: originalCreator ? {
        name: originalCreator.name || 'Unknown',
        _id: originalCreator._id,
        slug: originalCreator.slug
      } : null
    }
  },
})

export const getById = query({
  args: { id: v.id('skilltrees') },
  handler: async (ctx, args) => {
    return await ctx.db.get(args.id)
  },
})

export const update = mutation({
  args: {
    id: v.id('skilltrees'),
    title: v.optional(v.string()),
    description: v.optional(v.string()),
    isPublic: v.optional(v.boolean()),
  },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity()
    if (!identity) {
      throw new Error('User must be authenticated')
    }

    const skilltree = await ctx.db.get(args.id)
    if (!skilltree) {
      throw new Error('Skilltree not found')
    }

    const user = await ctx.db
      .query('users')
      .withIndex('by_clerk_user_id', (q) => q.eq('clerkUserId', identity.subject))
      .unique()

    if (!user || skilltree.userId !== user._id) {
      throw new Error('Unauthorized')
    }

    const updateData: any = {}
    if (args.title !== undefined) updateData.title = args.title
    if (args.description !== undefined) updateData.description = args.description
    if (args.isPublic !== undefined) updateData.isPublic = args.isPublic

    await ctx.db.patch(args.id, updateData)
    return args.id
  },
})

export const remove = mutation({
  args: { id: v.id('skilltrees') },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity()
    if (!identity) {
      throw new Error('User must be authenticated')
    }

    const skilltree = await ctx.db.get(args.id)
    if (!skilltree) {
      throw new Error('Skilltree not found')
    }

    const user = await ctx.db
      .query('users')
      .withIndex('by_clerk_user_id', (q) => q.eq('clerkUserId', identity.subject))
      .unique()

    if (!user || skilltree.userId !== user._id) {
      throw new Error('Unauthorized')
    }

    // Delete all nodes and edges first
    const nodes = await ctx.db
      .query('nodes')
      .withIndex('by_skilltree_id', (q) => q.eq('skilltreeId', args.id))
      .collect()

    for (const node of nodes) {
      await ctx.db.delete(node._id)
    }

    const edges = await ctx.db
      .query('edges')
      .withIndex('by_skilltree_id', (q) => q.eq('skilltreeId', args.id))
      .collect()

    for (const edge of edges) {
      await ctx.db.delete(edge._id)
    }

    await ctx.db.delete(args.id)
    return args.id
  },
})

export const getPublicSkilltrees = query({
  args: { limit: v.optional(v.number()) },
  handler: async (ctx, args) => {
    const limit = args.limit || 50
    return await ctx.db
      .query('skilltrees')
      .filter((q) => q.eq(q.field('isPublic'), true))
      .order('desc')
      .take(limit)
  },
})

export const getPublicSkilltreesWithStats = query({
  args: { limit: v.optional(v.number()) },
  handler: async (ctx, args) => {
    const limit = args.limit || 50
    const skilltrees = await ctx.db
      .query('skilltrees')
      .filter((q) => q.eq(q.field('isPublic'), true))
      .order('desc')
      .take(limit)

    // Get stats for each skilltree
    const skilltreesWithStats = await Promise.all(
      skilltrees.map(async (tree) => {
        // Get author information
        const author = await ctx.db.get(tree.userId)
        
        // Get rating data
        const ratings = await ctx.db
          .query('ratings')
          .withIndex('by_skilltree_id', (q) => q.eq('skilltreeId', tree._id))
          .collect()

        const averageRating = ratings.length > 0 
          ? ratings.reduce((sum, r) => sum + r.rating, 0) / ratings.length 
          : 0

        // Get learner count
        const learnerCount = await ctx.db
          .query('user_skilltrees')
          .filter((q) => q.eq(q.field('skilltreeId'), tree._id))
          .collect()
          .then(results => results.length)

        return {
          ...tree,
          author: {
            name: author?.name || 'Unknown',
            _id: author?._id,
            slug: author?.slug
          },
          averageRating: Math.round(averageRating * 100) / 100,
          totalRatings: ratings.length,
          learnerCount
        }
      })
    )

    return skilltreesWithStats
  },
})

export const getUserPublicSkilltrees = query({
  args: { userId: v.id('users') },
  handler: async (ctx, args) => {
    return await ctx.db
      .query('skilltrees')
      .withIndex('by_user_id', (q) => q.eq('userId', args.userId))
      .filter((q) => q.eq(q.field('isPublic'), true))
      .order('desc')
      .collect()
  },
})

export const getUserPrivateSkilltrees = query({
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

    return await ctx.db
      .query('skilltrees')
      .withIndex('by_user_id', (q) => q.eq('userId', user._id))
      .filter((q) => q.eq(q.field('isPublic'), false))
      .order('desc')
      .collect()
  },
})

export const getUserLearningSkilltrees = query({
  args: { userId: v.optional(v.id('users')) },
  handler: async (ctx, args) => {
    let userId = args.userId
    
    if (!userId) {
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
      userId = user._id
    }

    const userSkilltrees = await ctx.db
      .query('user_skilltrees')
      .filter((q) => q.eq(q.field('userId'), userId))
      .collect()

    const skilltrees = await Promise.all(
      userSkilltrees.map(async (userSkilltree) => {
        const skilltree = await ctx.db.get(userSkilltree.skilltreeId)
        return skilltree ? { ...skilltree, addedAt: userSkilltree.addedAt } : null
      })
    )

    return skilltrees.filter((tree): tree is NonNullable<typeof tree> => tree !== null).sort((a, b) => b.addedAt - a.addedAt)
  },
})

export const fork = mutation({
  args: { skilltreeId: v.id('skilltrees') },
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
        isSetupComplete: false,
      })
      user = await ctx.db.get(userId)
    }

    // Get original skilltree
    const originalSkilltree = await ctx.db.get(args.skilltreeId)
    if (!originalSkilltree) {
      throw new Error('Skilltree not found')
    }

    // Get original creator (might be different from immediate parent if this is already a fork)
    const originalCreatorId = originalSkilltree.originalCreatorId || originalSkilltree.userId

    // Generate unique slug for the fork
    let uniqueSlug = `${originalSkilltree.slug}-fork`
    let counter = 1
    
    while (true) {
      const existingSlug = await ctx.db
        .query('skilltrees')
        .withIndex('by_slug', (q) => q.eq('slug', uniqueSlug))
        .unique()
      
      if (!existingSlug) {
        break
      }
      
      uniqueSlug = `${originalSkilltree.slug}-fork-${counter}`
      counter++
      
      if (counter > 100) {
        uniqueSlug = `${originalSkilltree.slug}-fork-${Date.now()}`
        break
      }
    }

    // Create forked skilltree
    const forkedSkilltreeId = await ctx.db.insert('skilltrees', {
      title: `${originalSkilltree.title} (Fork)`,
      description: originalSkilltree.description,
      userId: user!._id,
      slug: uniqueSlug,
      isPublic: false, // Forks start as private
      originalSkilltreeId: args.skilltreeId,
      originalCreatorId: originalCreatorId,
    })

    // Get all nodes from original skilltree
    const originalNodes = await ctx.db
      .query('nodes')
      .withIndex('by_skilltree_id', (q) => q.eq('skilltreeId', args.skilltreeId))
      .collect()

    // Create mapping from old node IDs to new node IDs
    const nodeIdMapping = new Map()

    // Copy all nodes
    for (const node of originalNodes) {
      const newNodeId = await ctx.db.insert('nodes', {
        skilltreeId: forkedSkilltreeId,
        label: node.label,
        description: node.description,
        bodyText: node.bodyText,
        images: node.images,
        videos: node.videos,
        references: node.references,
        contentUrl: node.contentUrl,
        x: node.x,
        y: node.y,
        status: 'not-started', // Reset status for the new owner
      })
      nodeIdMapping.set(node._id, newNodeId)
    }

    // Get all edges from original skilltree
    const originalEdges = await ctx.db
      .query('edges')
      .withIndex('by_skilltree_id', (q) => q.eq('skilltreeId', args.skilltreeId))
      .collect()

    // Copy all edges with updated node IDs
    for (const edge of originalEdges) {
      const newSourceId = nodeIdMapping.get(edge.source)
      const newTargetId = nodeIdMapping.get(edge.target)
      
      if (newSourceId && newTargetId) {
        await ctx.db.insert('edges', {
          skilltreeId: forkedSkilltreeId,
          source: newSourceId,
          target: newTargetId,
        })
      }
    }

    return forkedSkilltreeId
  },
})