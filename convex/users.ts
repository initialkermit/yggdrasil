import { query, mutation } from './_generated/server'
import { v } from 'convex/values'
import { generateSlug } from '../lib/utils'
import { api } from './_generated/api'

export const getCurrentUser = query({
  args: {},
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity()
    if (!identity) {
      return null
    }

    const user = await ctx.db
      .query('users')
      .withIndex('by_clerk_user_id', (q) => q.eq('clerkUserId', identity.subject))
      .unique()

    return user
  },
})

export const createUser = mutation({
  args: {
    clerkUserId: v.string(),
    name: v.string(),
    email: v.string(),
  },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity()
    if (!identity) {
      throw new Error('User must be authenticated')
    }

    const existingUser = await ctx.db
      .query('users')
      .withIndex('by_clerk_user_id', (q) => q.eq('clerkUserId', args.clerkUserId))
      .unique()

    if (existingUser) {
      return existingUser._id
    }

    return await ctx.db.insert('users', {
      clerkUserId: args.clerkUserId,
      name: args.name,
      email: args.email,
    })
  },
})

export const getOrCreateUser = mutation({
  args: {},
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity()
    if (!identity) {
      throw new Error('User must be authenticated')
    }

    const existingUser = await ctx.db
      .query('users')
      .withIndex('by_clerk_user_id', (q) => q.eq('clerkUserId', identity.subject))
      .unique()

    if (existingUser) {
      return existingUser
    }

    const newUser = await ctx.db.insert('users', {
      clerkUserId: identity.subject,
      name: identity.name || 'Anonymous User',
      email: identity.email || '',
      isSetupComplete: false,
    })
    
    return await ctx.db.get(newUser)
  },
})

export const getUserById = query({
  args: { userId: v.id('users') },
  handler: async (ctx, args) => {
    return await ctx.db.get(args.userId)
  },
})

export const getUserByClerkId = query({
  args: { clerkUserId: v.string() },
  handler: async (ctx, args) => {
    return await ctx.db
      .query('users')
      .withIndex('by_clerk_user_id', (q) => q.eq('clerkUserId', args.clerkUserId))
      .unique()
  },
})

export const getUserBySlug = query({
  args: { slug: v.string() },
  handler: async (ctx, args): Promise<any> => {
    // Fetch the user by their slug
    const user = await ctx.db
      .query('users')
      .withIndex('by_slug', (q) => q.eq('slug', args.slug))
      .unique()

    // If no user is found with the given slug, return null
    if (!user) {
      return null
    }

    // Now that we have the user, fetch their profile statistics using their _id
    // We use ctx.runQuery to call another Convex query from within this one.
    const stats: any = await ctx.runQuery(api.users.getUserProfileStats, { userId: user._id })

    // Return the user object combined with their statistics
    return {
      ...user, // Spreads all properties of the user document
      stats    // Adds the calculated statistics as a 'stats' property
    }
  },
})

export const getUserProfileStats = query({
  args: { userId: v.id('users') },
  handler: async (ctx, args) => {
    // Get total trees created
    const treesCreated = await ctx.db
      .query('skilltrees')
      .withIndex('by_user_id', (q) => q.eq('userId', args.userId))
      .collect()
    
    const publicTreesCount = treesCreated.filter(tree => tree.isPublic).length
    
    // Get average rating across all user's public trees
    let totalRating = 0
    let totalRatings = 0
    
    for (const tree of treesCreated.filter(t => t.isPublic)) {
      const ratings = await ctx.db
        .query('ratings')
        .withIndex('by_skilltree_id', (q) => q.eq('skilltreeId', tree._id))
        .collect()
      
      if (ratings.length > 0) {
        totalRating += ratings.reduce((sum, r) => sum + r.rating, 0)
        totalRatings += ratings.length
      }
    }
    
    const averageRating = totalRatings > 0 ? totalRating / totalRatings : 0
    
    // Get learning library count
    const learningLibraryCount = await ctx.db
      .query('user_skilltrees')
      .filter((q) => q.eq(q.field('userId'), args.userId))
      .collect()
      .then(results => results.length)
    
    return {
      treesCreated: treesCreated.length,
      publicTreesCount,
      averageRating: Math.round(averageRating * 100) / 100,
      totalRatings,
      learningLibraryCount
    }
  },
})

export const getUserPublicProfile = query({
  args: { userId: v.id('users') },
  handler: async (ctx, args) => {
    const user = await ctx.db.get(args.userId)
    if (!user) {
      return null
    }
    
    // Get total trees created
    const treesCreated = await ctx.db
      .query('skilltrees')
      .withIndex('by_user_id', (q) => q.eq('userId', args.userId))
      .collect()
    
    const publicTreesCount = treesCreated.filter(tree => tree.isPublic).length
    
    // Get average rating across all user's public trees
    let totalRating = 0
    let totalRatings = 0
    
    for (const tree of treesCreated.filter(t => t.isPublic)) {
      const ratings = await ctx.db
        .query('ratings')
        .withIndex('by_skilltree_id', (q) => q.eq('skilltreeId', tree._id))
        .collect()
      
      if (ratings.length > 0) {
        totalRating += ratings.reduce((sum, r) => sum + r.rating, 0)
        totalRatings += ratings.length
      }
    }
    
    const averageRating = totalRatings > 0 ? totalRating / totalRatings : 0
    
    // Get learning library count
    const learningLibraryCount = await ctx.db
      .query('user_skilltrees')
      .filter((q) => q.eq(q.field('userId'), args.userId))
      .collect()
      .then(results => results.length)
    
    const stats = {
      treesCreated: treesCreated.length,
      publicTreesCount,
      averageRating: Math.round(averageRating * 100) / 100,
      totalRatings,
      learningLibraryCount
    }
    
    return {
      ...user,
      stats
    }
  },
})

export const updateProfile = mutation({
  args: {
    name: v.optional(v.string()),
    username: v.optional(v.string()),
    bio: v.optional(v.string()),
    profilePicture: v.optional(v.string()),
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

    const updateData: any = {}

    // Check username uniqueness if provided
    if (args.username !== undefined) {
      if (!args.username.trim()) {
        throw new Error('Username cannot be empty')
      }
      
      // Check if username is already taken by another user
      const existingUserWithUsername = await ctx.db
        .query('users')
        .withIndex('by_username', (q) => q.eq('username', args.username!.trim()))
        .unique()
      
      if (existingUserWithUsername && existingUserWithUsername._id !== user._id) {
        throw new Error('Username already taken')
      }

      const slug = generateSlug(args.username)
      const existingSlug = await ctx.db
      .query('users')
      .withIndex('by_slug', (q) => q.eq('slug', slug))
      .unique()

      if (existingSlug && existingSlug._id !== user._id) {
        throw new Error('Generated profile URL is already in use. Please try a slightly different username.')
      }

      updateData.slug = slug
    }

    if (args.name !== undefined) updateData.name = args.name
    if (args.username !== undefined) updateData.username = args.username!.trim()
    if (args.bio !== undefined) updateData.bio = args.bio
    if (args.profilePicture !== undefined) updateData.profilePicture = args.profilePicture

    await ctx.db.patch(user._id, updateData)
    return user._id
  },
})

export const checkUsernameAvailability = query({
  args: { username: v.string() },
  handler: async (ctx, args) => {
    const username = args.username.trim().toLowerCase()
    if (!username || username.length < 3 || username.length > 20) {
      return { available: false, reason: 'Username must be between 3-20 characters' }
    }

    // Check for valid characters (alphanumeric, underscore, hyphen)
    if (!/^[a-zA-Z0-9_-]+$/.test(username)) {
      return { available: false, reason: 'Username can only contain letters, numbers, underscores, and hyphens' }
    }

    const existingUser = await ctx.db
      .query('users')
      .withIndex('by_username', (q) => q.eq('username', username))
      .unique()

    return { 
      available: !existingUser,
      reason: existingUser ? 'Username already taken' : undefined
    }
  },
})

export const completeUserSetup = mutation({
  args: {
    username: v.string(),
    displayName: v.string(),
    bio: v.optional(v.string()),
    profilePicture: v.optional(v.string()),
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

    if (user.isSetupComplete) {
      throw new Error('User setup already completed')
    }

    const slug = generateSlug(args.username)
    const existingSlug = await ctx.db
      .query('users')
      .withIndex('by_slug', (q) => q.eq('slug', slug))
      .unique()

    if (existingSlug) {
      throw new Error('Generated profile URL is already in use. Please try a slightly different username.')
    }


    // Validate username
    const username = args.username.trim().toLowerCase()
    if (!username || username.length < 3 || username.length > 20) {
      throw new Error('Username must be between 3-20 characters')
    }

    if (!/^[a-zA-Z0-9_-]+$/.test(username)) {
      throw new Error('Username can only contain letters, numbers, underscores, and hyphens')
    }

    // Check if username is already taken
    const existingUserWithUsername = await ctx.db
      .query('users')
      .withIndex('by_username', (q) => q.eq('username', username))
      .unique()

    if (existingUserWithUsername) {
      throw new Error('Username already taken')
    }

    // Update user with setup completion
    await ctx.db.patch(user._id, {
      username,
      name: args.displayName,
      bio: args.bio,
      profilePicture: args.profilePicture,
      slug,
      isSetupComplete: true,
    })

    return user._id
  },
})
