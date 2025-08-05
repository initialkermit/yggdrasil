# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Description

This project is Yggdrasil, an online platform for creating and sharing skilltrees. Unlike existing learning
applications like Brilliant or Skillshare that have curriculums described as lists, Yggdrasil uses skilltrees
to represent skills—-a navigable graph of interconnected sub-skills that feed into each other. Think
roadmap.sh, but for all sorts of skills, with trees created by users, for users.

Currently, you are working on an MVP for this skilltree application, focusing on the following features:

- User Authentication and Login
- Skilltree creation and editing (where each node of the tree, when clicked, can open up a side window with details) using React Flow
- Skilltree sharing, where each skilltree has its own URL that can be viewed by anyone (think Reddit posts)
- A basic ranking system, where trees can be rated using a 5-star system.
- User profiles, where all the skilltrees a user has made are visible under their profile
- A page to discover and search for new skilltrees, sort by rating, popularity, etc.

## Project Guidelines

- Keep the UI clean and simple
- The site can be dark or light mode, but use a consistent green as the accent color
- Prioritize fast loading and processing

## Development Commands

- `npm run dev` - Start development server with Turbopack
- `npm run build` - Build the application for production
- `npm run start` - Start production server
- `npm run lint` - Run ESLint

## Convex Development

- `npx convex dev` - Start Convex development server and sync functions
- `npx convex dev --once` - Regenerate Convex API types without starting dev server

Always run `npx convex dev --once` after modifying functions in `convex/` to regenerate API types if TypeScript errors occur.

## Architecture

This is a Next.js 15 application using the App Router with the following key integrations:

### Authentication & Database Stack

- **Clerk** for authentication (configured in `middleware.ts` and `app/layout.tsx`)
- **Convex** for real-time database and backend functions
- Authentication flow: Clerk handles auth → Convex receives auth context via `ConvexProviderWithClerk`

### Key Files

- `app/layout.tsx` - Root layout with Clerk and Convex providers
- `components/ConvexClientProvider.tsx` - Convex client setup with Clerk integration
- `convex/auth.config.ts` - Convex authentication configuration for Clerk
- `convex/messages.ts` - Example backend function with user authentication
- `middleware.ts` - Clerk middleware for route protection

### UI & Styling

- **Tailwind CSS v4** for styling
- **shadcn/ui** component library (configured in `components.json`)
- Utility function `cn()` in `lib/utils.ts` for className merging

### Environment Variables Required

- `NEXT_PUBLIC_CONVEX_URL` - Convex deployment URL
- `CLERK_FRONTEND_API_URL` - Clerk frontend API URL (used in Convex auth config)

## Key Patterns

### Convex Functions

Backend functions in `convex/` directory use the pattern:

```typescript
export const functionName = query({
  args: {},
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity();
    // Function logic with authenticated user context
  },
});
```

### Component Authentication

Components use Convex React components for conditional rendering:

```typescript
<Authenticated>
  <UserButton />
  <Content />
</Authenticated>
<Unauthenticated>
  <SignInButton />
</Unauthenticated>
```

### Data Fetching

Use `useQuery(api.moduleName.functionName)` to call Convex functions from React components.
