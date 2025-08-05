import { query, mutation } from './_generated/server'
import { v } from 'convex/values'

export const create = mutation({
  args: {
    skilltreeId: v.id('skilltrees'),
    source: v.id('nodes'),
    target: v.id('nodes'),
  },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity()
    if (!identity) {
      throw new Error('User must be authenticated')
    }

    // Verify user owns the skilltree
    const skilltree = await ctx.db.get(args.skilltreeId)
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

    // Verify both nodes belong to this skilltree
    const sourceNode = await ctx.db.get(args.source)
    const targetNode = await ctx.db.get(args.target)

    if (!sourceNode || !targetNode) {
      throw new Error('Source or target node not found')
    }

    if (sourceNode.skilltreeId !== args.skilltreeId || targetNode.skilltreeId !== args.skilltreeId) {
      throw new Error('Nodes must belong to the specified skilltree')
    }

    // Check if edge already exists
    const existingEdge = await ctx.db
      .query('edges')
      .withIndex('by_skilltree_id', (q) => q.eq('skilltreeId', args.skilltreeId))
      .filter((q) => q.and(q.eq(q.field('source'), args.source), q.eq(q.field('target'), args.target)))
      .unique()

    if (existingEdge) {
      throw new Error('Edge already exists')
    }

    return await ctx.db.insert('edges', {
      skilltreeId: args.skilltreeId,
      source: args.source,
      target: args.target,
    })
  },
})

export const getBySkillTree = query({
  args: { skilltreeId: v.id('skilltrees') },
  handler: async (ctx, args) => {
    return await ctx.db
      .query('edges')
      .withIndex('by_skilltree_id', (q) => q.eq('skilltreeId', args.skilltreeId))
      .collect()
  },
})

export const remove = mutation({
  args: { id: v.id('edges') },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity()
    if (!identity) {
      throw new Error('User must be authenticated')
    }

    const edge = await ctx.db.get(args.id)
    if (!edge) {
      throw new Error('Edge not found')
    }

    const skilltree = await ctx.db.get(edge.skilltreeId)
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

    await ctx.db.delete(args.id)
    return args.id
  },
})

export const removeByNodes = mutation({
  args: {
    skilltreeId: v.id('skilltrees'),
    source: v.id('nodes'),
    target: v.id('nodes'),
  },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity()
    if (!identity) {
      throw new Error('User must be authenticated')
    }

    const skilltree = await ctx.db.get(args.skilltreeId)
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

    const edge = await ctx.db
      .query('edges')
      .withIndex('by_skilltree_id', (q) => q.eq('skilltreeId', args.skilltreeId))
      .filter((q) => q.and(q.eq(q.field('source'), args.source), q.eq(q.field('target'), args.target)))
      .unique()

    if (edge) {
      await ctx.db.delete(edge._id)
      return edge._id
    }

    return null
  },
})