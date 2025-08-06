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

## Product design

Main menu bar

- Persists at the top of every page.
- Contains the Yggrdrasil logo, a search bar for searching skilltrees, the dashboard button, the sign in button if the user is logged out, or the create button and clerk profile integration if the user is logged in.

Homepage

- Right now, lists all skilltrees. If this application scales, there will be a recommendation algorithm here, but for now, list everything on the site.
- At the top of this page are controls for users to sort by newest, oldest, highest rated, and popular (most amount of learners).
- Each result should include a tile with the skilltree's title, subtitle, author, post date, amount of learners, and a graphic depicting the tree's rating.
- If a tree is in the user's learning library, it will have an icon next to its name.
- If a tree is one posted by the user, it will have an edit icon next to its name.

Viewing a tree

- Each tree has a header at the top with the tree's title, subtitle, author, post date, amount of learners, and a graphic for the tree's rating.
- Each node in the tree has a title and a subtitle itself, and when the node is clicked on, a side window appears with the title and subtitle at the top, and a body that can include text, images, video, and links or references to other sites. For example, a fully-fleshed out node would have a title and subtitle at the top, a body paragraph or two, a link to a YouTube video, and a link to an academic journal as a reference.
- If a user is signed in, they will have the option to add the tree to their learning library, which will increment the count of the tree's amount of learners.
- If a user is signed in, they will have the option to rate the tree with a button next to the tree's rating. Clicking on this button prompts a popup that allows the user to rate the tree out of 5 stars. Trees' ratings are the average of all ratings received.
- If and only if a user is signed in and the tree is added to their learning library, they can mark each node of the tree as Not Started, In Progress, Skipped, or Completed. All nodes in a tree are Not Started by default. Doing so dynamically updates the outline color of the node and title: grey for not started, yellow for in progress, light grey for skipped, and green for completed. This is only visible of both of those conditions are met, but once they are, is visible regardless of where the user accessed this tree from. For example, if I add Tree X to my learning library and start working on it, my progress will remain visible regardless of if i access it from the homepage or my own library.
- Trees can be forked and edited, in which case the entire tree will be cloned into the editor view. Forked trees should maintain a record of who the original creator(s) were.

Creating a tree (as tree creator)

- Upon creating a new tree, the user is given a dialog box with choices for a title and a subtitle, and an option to make the tree public or private.
- After this dialog box, the user is taken to the tree creation workspace, where a root node will automatically be created for them with some placeholder text.
- A header remains at the top where the user can edit the tree's name, subtitle, and visibility settings.
  Users can create new nodes with a button.
- Each node has a title and subtitle that are displayed in the tree view, though only titles are required.
- Each node can also have separate optional subsections, like body text, images, video, and references.
- When clicking on a node in the editor, the tree creator can fill out these fields, or delete the node.
- When hovering over a node in the editor and pressing shift, a trash can icon appears in the upper right, which allows users to delete nodes quickly.

Viewing a profile

- A user's profile should include their profile picture, username, and an optional brief description about themself, in a twitter sort of way.
- User profiles are accessible by clicking on their username/profile picture on a tree they have created.
- Also in their header, some statistics are available: number of trees created, average tree rating, and number of trees in learning library.
- Below that, a menu allows visitors to choose between "published trees" and "currently learning", where published trees shows all the trees that user has publicly posted, and currently learning shows all the trees that user has added to their library.
- The tree lists in published trees and currently learning are styled identically to the homepage list.

User dashboard (as that user)

- The user dashboard is available via a button in the top menu bar.
- The view of your own profile is similar to viewing someone else's profile, but it allows the profile picture, username, and description to be edited.
- One more menu below is available alongside "published trees" and "currently learning": "private trees".
- Under "published trees", the user has the choice to edit any of their existing trees that have been marked as public.
- Under "private trees", the user has the choice to edit any of their existing trees that have been marked as private.
- Under "currently learning", the user can view any of the trees they've added, as well as remove trees from their "currently learning".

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
