import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

export default defineSchema({
  users: defineTable({
    clerkUserId: v.string(),
    name: v.string(),
    email: v.string(),
  }).index("by_clerk_user_id", ["clerkUserId"]),

  skilltrees: defineTable({
    title: v.string(),
    description: v.optional(v.string()),
    userId: v.id("users"),
    slug: v.string(),
    isPublic: v.boolean(),
  })
    .index("by_user_id", ["userId"])
    .index("by_slug", ["slug"]),

  nodes: defineTable({
    skilltreeId: v.id("skilltrees"),
    label: v.string(),
    description: v.optional(v.string()),
    contentUrl: v.optional(v.string()),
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
    status: v.string(), // "not-started", "in-progress", "completed"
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