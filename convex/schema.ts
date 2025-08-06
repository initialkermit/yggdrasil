import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

export default defineSchema({
  users: defineTable({
    clerkUserId: v.string(),
    name: v.string(),
    username: v.optional(v.string()), // Keep as optional if not everyone needs one immediately
    email: v.string(),
    slug: v.optional(v.string()),
    bio: v.optional(v.string()),
    profilePicture: v.optional(v.string()),
    isSetupComplete: v.optional(v.boolean()),
  })
    .index("by_clerk_user_id", ["clerkUserId"])
    .index("by_username", ["username"])
    .index("by_slug", ["slug"]),

  skilltrees: defineTable({
    title: v.string(),
    description: v.optional(v.string()),
    userId: v.id("users"),
    slug: v.string(),
    isPublic: v.boolean(),
    originalSkilltreeId: v.optional(v.id("skilltrees")),
    originalCreatorId: v.optional(v.id("users")),
  })
    .index("by_user_id", ["userId"])
    .index("by_slug", ["slug"])
    .index("by_original", ["originalSkilltreeId"]),

  nodes: defineTable({
    skilltreeId: v.id("skilltrees"),
    label: v.string(),
    description: v.optional(v.string()),
    bodyText: v.optional(v.string()),
    images: v.optional(v.array(v.string())),
    videos: v.optional(v.array(v.string())),
    references: v.optional(v.array(v.object({
      title: v.string(),
      url: v.string(),
      type: v.optional(v.string()), // "article", "video", "book", "course", etc.
    }))),
    contentUrl: v.optional(v.string()), // Keep for backward compatibility
    x: v.number(),
    y: v.number(),
    status: v.optional(v.string()),
  }).index("by_skilltree_id", ["skilltreeId"]),

  edges: defineTable({
    skilltreeId: v.id("skilltrees"),
    source: v.id("nodes"),
    target: v.id("nodes"),
  }).index("by_skilltree_id", ["skilltreeId"]),

  ratings: defineTable({
    skilltreeId: v.id("skilltrees"),
    userId: v.id("users"),
    rating: v.number(),
  })
    .index("by_skilltree_id", ["skilltreeId"])
    .index("by_user_skilltree", ["userId", "skilltreeId"]),

  user_progress: defineTable({
    userId: v.id("users"),
    skilltreeId: v.id("skilltrees"),
    nodeId: v.id("nodes"),
    status: v.string(), // "not-started", "in-progress", "completed", "skipped"
  })
    .index("by_user_skilltree", ["userId", "skilltreeId"])
    .index("by_user_node", ["userId", "nodeId"]),

  user_skilltrees: defineTable({
    userId: v.id("users"),
    skilltreeId: v.id("skilltrees"),
    addedAt: v.number(),
  })
    .index("by_user", ["userId"])
    .index("by_user_skilltree", ["userId", "skilltreeId"]),
});