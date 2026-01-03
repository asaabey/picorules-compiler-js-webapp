# Picorules Studio

A mini IDE for creating and testing Picorules clinical decision support rules.

## Features

- **Workspace Management**: Organize your rules into workspaces
- **Rule Editor**: Monaco-based editor with Picorules syntax highlighting
- **Live Compilation**: See compiled SQL as you type
- **Mock Data Generation**: Generate synthetic EADV data for testing
- **Execution**: Run rules against Neon PostgreSQL and see results

## Tech Stack

- **Framework**: Next.js 16 with App Router
- **UI**: Tailwind CSS v4 + shadcn/ui
- **Editor**: Monaco Editor
- **Auth**: Clerk
- **Database**: Neon PostgreSQL with Drizzle ORM
- **State**: Zustand

## Getting Started

### Prerequisites

1. Node.js 20+
2. A [Clerk](https://clerk.com) account for authentication
3. A [Neon](https://neon.tech) PostgreSQL database

### Setup

1. Clone and install dependencies:

```bash
cd picorules-compiler-js-webapp
npm install
```

2. Copy the environment template:

```bash
cp .env.example .env.local
```

3. Fill in your environment variables in `.env.local`:

```env
# Clerk
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=pk_...
CLERK_SECRET_KEY=sk_...

# Neon PostgreSQL
PG_HOST=your-project.neon.tech
PG_PORT=5432
PG_DATABASE=neondb
PG_USER=your-user
PG_PASSWORD=your-password
```

4. Push the database schema:

```bash
npm run db:push
```

5. Start the development server:

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) to see the app.

## Project Structure

```
src/
├── app/
│   ├── (auth)/         # Clerk auth pages
│   ├── api/            # API routes
│   │   ├── workspaces/
│   │   ├── rules/
│   │   └── execute/
│   ├── studio/         # Main IDE page
│   └── page.tsx        # Landing page
├── components/
│   ├── editor/         # Monaco editor
│   ├── workspace/      # Workspace & rule lists
│   ├── results/        # Results panel
│   └── ui/             # shadcn/ui components
├── lib/
│   ├── db/             # Drizzle schema & client
│   ├── compiler.ts     # Picorules compiler wrapper
│   └── mocker.ts       # Mock data generator wrapper
├── stores/             # Zustand stores
└── types/              # TypeScript types & Zod schemas
```

## Self-Hosting

### Docker

```bash
docker build -t picorules-studio .
docker run -p 3000:3000 --env-file .env picorules-studio
```

### PM2

```bash
npm run build
pm2 start npm --name "picorules-studio" -- start
```

### Direct Node.js

```bash
npm run build
npm run start
```

## License

MIT
