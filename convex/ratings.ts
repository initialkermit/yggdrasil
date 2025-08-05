import { query, mutation } from './_generated/server'
import { v } from 'convex/values'

export const addOrUpdateRating = mutation({
  args: {
    skilltreeId: v.id('skilltrees'),
    rating: v.number(),
  },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity()
    if (!identity) {
      throw new Error('User must be authenticated')
    }

    // Validate rating is between 1 and 5
    if (args.rating < 1 || args.rating > 5) {
      throw new Error('Rating must be between 1 and 5')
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

    // Check if user already rated this skilltree
    const existingRating = await ctx.db
      .query('ratings')
      .withIndex('by_user_skilltree', (q) => q.eq('userId', user!._id).eq('skilltreeId', args.skilltreeId))
      .unique()

    if (existingRating) {
      // Update existing rating
      await ctx.db.patch(existingRating._id, { rating: args.rating })
      return existingRating._id
    } else {
      // Create new rating
      return await ctx.db.insert('ratings', {
        skilltreeId: args.skilltreeId,
        userId: user!._id,
        rating: args.rating,
      })
    }
  },
})

export const getSkillTreeRatings = query({
  args: { skilltreeId: v.id('skilltrees') },
  handler: async (ctx, args) => {
    const ratings = await ctx.db
      .query('ratings')
      .withIndex('by_skilltree_id', (q) => q.eq('skilltreeId', args.skilltreeId))
      .collect()

    if (ratings.length === 0) {
      return {
        averageRating: 0,
        totalRatings: 0,
        ratingDistribution: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 },
      }
    }

    const totalRating = ratings.reduce((sum, rating) => sum + rating.rating, 0)
    const averageRating = totalRating / ratings.length

    const ratingDistribution = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 }
    ratings.forEach((rating) => {
      ratingDistribution[rating.rating as keyof typeof ratingDistribution]++
    })

    return {
      averageRating: Math.round(averageRating * 100) / 100, // Round to 2 decimal places
      totalRatings: ratings.length,
      ratingDistribution,
    }
  },
})

export const getUserRating = query({
  args: { skilltreeId: v.id('skilltrees') },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity()
    if (!identity) {
      return null
    }

    const user = await ctx.db
      .query('users')
      .withIndex('by_clerk_user_id', (q) => q.eq('clerkUserId', identity.subject))
      .unique()

    if (!user) {
      return null
    }

    const rating = await ctx.db
      .query('ratings')
      .withIndex('by_user_skilltree', (q) => q.eq('userId', user._id).eq('skilltreeId', args.skilltreeId))
      .unique()

    return rating?.rating || null
  },
})

export const removeRating = mutation({
  args: { skilltreeId: v.id('skilltrees') },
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

    const rating = await ctx.db
      .query('ratings')
      .withIndex('by_user_skilltree', (q) => q.eq('userId', user._id).eq('skilltreeId', args.skilltreeId))
      .unique()

    if (rating) {
      await ctx.db.delete(rating._id)
      return rating._id
    }

    return null
  },
})