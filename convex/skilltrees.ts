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

    // Check if slug already exists
    const existingSlug = await ctx.db
      .query('skilltrees')
      .withIndex('by_slug', (q) => q.eq('slug', args.slug))
      .unique()

    if (existingSlug) {
      throw new Error('Slug already exists')
    }

    return await ctx.db.insert('skilltrees', {
      title: args.title,
      description: args.description,
      userId: user!._id,
      slug: args.slug,
      isPublic: args.isPublic,
    })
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
    return await ctx.db
      .query('skilltrees')
      .withIndex('by_slug', (q) => q.eq('slug', args.slug))
      .unique()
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