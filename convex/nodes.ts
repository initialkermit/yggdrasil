import { query, mutation } from './_generated/server'
import { v } from 'convex/values'

export const create = mutation({
  args: {
    skilltreeId: v.id('skilltrees'),
    label: v.string(),
    description: v.optional(v.string()),
    contentUrl: v.optional(v.string()),
    x: v.number(),
    y: v.number(),
    status: v.optional(v.string()),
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

    return await ctx.db.insert('nodes', {
      skilltreeId: args.skilltreeId,
      label: args.label,
      description: args.description,
      contentUrl: args.contentUrl,
      x: args.x,
      y: args.y,
      status: args.status,
    })
  },
})

export const getBySkillTree = query({
  args: { skilltreeId: v.id('skilltrees') },
  handler: async (ctx, args) => {
    return await ctx.db
      .query('nodes')
      .withIndex('by_skilltree_id', (q) => q.eq('skilltreeId', args.skilltreeId))
      .collect()
  },
})

export const update = mutation({
  args: {
    id: v.id('nodes'),
    label: v.optional(v.string()),
    description: v.optional(v.string()),
    contentUrl: v.optional(v.string()),
    x: v.optional(v.number()),
    y: v.optional(v.number()),
    status: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity()
    if (!identity) {
      throw new Error('User must be authenticated')
    }

    const node = await ctx.db.get(args.id)
    if (!node) {
      throw new Error('Node not found')
    }

    const skilltree = await ctx.db.get(node.skilltreeId)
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
    if (args.label !== undefined) updateData.label = args.label
    if (args.description !== undefined) updateData.description = args.description
    if (args.contentUrl !== undefined) updateData.contentUrl = args.contentUrl
    if (args.x !== undefined) updateData.x = args.x
    if (args.y !== undefined) updateData.y = args.y
    if (args.status !== undefined) updateData.status = args.status

    await ctx.db.patch(args.id, updateData)
    return args.id
  },
})

export const remove = mutation({
  args: { id: v.id('nodes') },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity()
    if (!identity) {
      throw new Error('User must be authenticated')
    }

    const node = await ctx.db.get(args.id)
    if (!node) {
      throw new Error('Node not found')
    }

    const skilltree = await ctx.db.get(node.skilltreeId)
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

    // Delete all edges connected to this node
    const connectedEdges = await ctx.db
      .query('edges')
      .withIndex('by_skilltree_id', (q) => q.eq('skilltreeId', node.skilltreeId))
      .filter((q) => q.or(q.eq(q.field('source'), args.id), q.eq(q.field('target'), args.id)))
      .collect()

    for (const edge of connectedEdges) {
      await ctx.db.delete(edge._id)
    }

    await ctx.db.delete(args.id)
    return args.id
  },
})