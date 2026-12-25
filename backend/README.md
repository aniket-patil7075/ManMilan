# ManMilan Matrimony Backend

Node.js + Express + TypeScript + Prisma ORM + PostgreSQL + Supabase backend API for the ManMilan Matrimony mobile app and Next.js admin panel.

## Setup

1. Copy `.env.example` to `.env` and fill in your Supabase PostgreSQL `DATABASE_URL`, `DIRECT_URL`, JWT secrets, and Supabase Storage keys:
   ```bash
   cp .env.example .env
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Generate Prisma Client and push/migrate schema to Supabase PostgreSQL:
   ```bash
   npx prisma generate
   npx prisma db push
   npm run prisma:seed
   ```
4. Start the development server:
   ```bash
   npm run dev
   ```

## Default Seed Accounts
- **Admin Panel Login**: `admin@manmilan.app` / `Admin@123`
- **Member Demo Login**: `ashish@manmilan.app` / `Member@123`

## API Base Path
- Health Check: `GET /health`
- Auth: `/api/v1/auth/*`
- Profiles & Discovery: `/api/v1/profiles/*`
- Matches & Shortlist: `/api/v1/matches/*`
- Chats & Messages: `/api/v1/chats/*`
- Notifications: `/api/v1/notifications/*`
- Reports: `/api/v1/reports/*`
- Admin Panel APIs: `/api/v1/admin/*`
